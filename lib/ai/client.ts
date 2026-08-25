/**
 * Shared model client + generateStructured() wrapper.
 *
 * REWRITE, replacing the previous @ai-sdk/azure-based implementation.
 *
 * ROOT CAUSE OF THE 502s (keep this note until the fix is confirmed in
 * production, then it can go):
 *   1. @ai-sdk/azure was resolving requests to
 *      "{endpoint}/api/projects/{project}/responses" — the Foundry
 *      *project* routing path, which still requires "?api-version=".
 *      We never had a project api-version configured, hence:
 *      "Missing required query parameter: api-version".
 *   2. Separately, `model` was still hardcoded to "gpt-4.1-mini" — not
 *      the actual Foundry deployment ("gpt-5.4-nano"). This would have
 *      failed differently (deployment not found) even after fixing #1.
 *
 * FIX: call the `openai` package directly against the Foundry v1
 * endpoint — `{AZURE_FOUNDRY_ENDPOINT}/openai/v1/` — with a plain API
 * key. This is the exact pattern Microsoft's own docs show working, and
 * it needs no api-version param at all (that's the whole point of the
 * v1 GA surface). See:
 * https://learn.microsoft.com/en-us/azure/foundry/openai/how-to/responses
 *
 * Every other file in lib/ai/ imports only `generateStructured` and
 * `AiServiceError`/`AiConfigurationError` from this file — their code
 * does not change.
 */

import OpenAI from "openai";
import { z } from "zod";

const DEFAULT_TIMEOUT_MS = 15_000;
const RETRY_BACKOFF_MS = 750;

export class AiServiceError extends Error {
  constructor(
    message: string,
    public readonly cause?: unknown,
  ) {
    super(message);
    this.name = "AiServiceError";
  }
}

/** A deployment/configuration problem, not a citizen-input or model failure. */
export class AiConfigurationError extends Error {
  constructor(message = "AI guidance is not configured.") {
    super(message);
    this.name = "AiConfigurationError";
  }
}

function hasExhaustedCredits(error: unknown): boolean {
  return error instanceof Error && /credit_balance_exhausted|insufficient_quota|429/i.test(error.message);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------------------------------------------------------------------------
// Client — built lazily so a missing env var surfaces as AiConfigurationError
// on first real call, not as a crash at module-import time (which would take
// down every route that transitively imports this file, including ones that
// don't need AI yet).
// ---------------------------------------------------------------------------

let _client: OpenAI | null = null;

function getClient(): OpenAI {
  if (_client) return _client;

  const endpoint = process.env.AZURE_FOUNDRY_ENDPOINT;
  const apiKey = process.env.AZURE_FOUNDRY_API_KEY;

  if (!endpoint || !apiKey) {
    throw new AiConfigurationError(
      "AZURE_FOUNDRY_ENDPOINT and AZURE_FOUNDRY_API_KEY must both be set in .env.local. " +
        'Endpoint should look like "https://YOUR-RESOURCE-NAME.services.ai.azure.com" ' +
        "(no trailing path — /openai/v1/ is appended here).",
    );
  }

  _client = new OpenAI({
    baseURL: `${endpoint.replace(/\/+$/, "")}/openai/v1/`,
    apiKey,
  });
  return _client;
}

function getDeployment(): string {
  const deployment = process.env.AZURE_FOUNDRY_DEPLOYMENT;
  if (!deployment) {
    throw new AiConfigurationError(
      'AZURE_FOUNDRY_DEPLOYMENT must be set in .env.local (e.g. "gpt-5.4-nano") — ' +
        "this is your deployment NAME from the Foundry portal, which may differ from the base model name.",
    );
  }
  return deployment;
}

// ---------------------------------------------------------------------------
// generateStructured — same public signature as before.
// ---------------------------------------------------------------------------

/**
 * Calls the model for a structured (schema-validated) output via the
 * Responses API's json_schema output format, with a single retry on
 * failure and a hard timeout. Throws AiServiceError on exhaustion —
 * callers must handle this and render an explicit "we couldn't
 * determine this confidently" state.
 */
export async function generateStructured<T>(args: {
  schema: z.ZodType<T>;
  system: string;
  prompt: string;
  timeoutMs?: number;
}): Promise<T> {
  const { schema, system, prompt, timeoutMs = DEFAULT_TIMEOUT_MS } = args;

  // Throws AiConfigurationError before consuming any retry budget if
  // env vars are missing — same intent as the previous implementation.
  const client = getClient();
  const deployment = getDeployment();

  // Zod v4 native conversion — NOT the zod-to-json-schema package.
  // z.toJSONSchema()'s default output already sets additionalProperties:
  // false and a full `required` array on every z.object() node, which is
  // exactly what Azure/OpenAI strict json_schema mode requires. Do not
  // pass `target: "openapi-3.0"` here — that target emits `nullable: true`
  // for .nullable() fields, which strict mode rejects; the default target
  // emits `type: ["null", "string"]` instead, which is what this repo's
  // AI-facing schemas (see lib/validation/schema.ts comments on
  // .nullable() vs .optional()) are designed around.
  const jsonSchema = z.toJSONSchema(schema);

  const attempt = async (): Promise<T> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await client.responses.create(
        {
          model: deployment,
          instructions: system,
          // Citizen free text goes in `input` only — never concatenated
          // into `instructions`. Same boundary the old code enforced.
          input: prompt,
          text: {
            format: {
              type: "json_schema",
              name: "structured_output",
              schema: jsonSchema,
              strict: true,
            },
          },
          // GPT-5-series requires temperature omitted or ===1 — do not
          // set it. (This matches the previous code, which also left it
          // undefined — do not "fix" this by adding a temperature value.)
        },
        { signal: controller.signal },
      );

      const raw = response.output_text;
      if (!raw) {
        throw new Error("Model response had no output_text to parse.");
      }

      const parsed: unknown = JSON.parse(raw);
      return schema.parse(parsed);
    } finally {
      clearTimeout(timer);
    }
  };

  try {
    return await attempt();
  } catch (firstError) {
    if (hasExhaustedCredits(firstError)) {
      throw new AiServiceError("AI service is unavailable because its API quota is exhausted.", firstError);
    }
    await sleep(RETRY_BACKOFF_MS);
    try {
      return await attempt();
    } catch (secondError) {
      throw new AiServiceError(
        "AI structured call failed after one retry.",
        secondError ?? firstError,
      );
    }
  }
}