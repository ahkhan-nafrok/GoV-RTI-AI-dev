/**
 * Run with: npx tsx scripts/smoke-test.ts
 * (add "tsx" as a devDependency if you want this convenience script —
 * not included by default to keep the dependency list minimal.)
 *
 * Exercises the full Guided pipeline against real OpenAI calls, without
 * needing the UI built yet. Requires AZURE_FOUNDRY_ENDPOINT,
 * AZURE_FOUNDRY_API_KEY, and AZURE_FOUNDRY_DEPLOYMENT in .env.local.
 *
 * UPDATED: rewritten against the current requestService.ts API —
 * buildRequest() no longer exists (it was split into
 * generateJourneyRequest() + validateJourneyRequest(), see BUGFIX #4
 * in that file), and findAuthority() now takes {journeyId,
 * informationNeeds} instead of a bare string array, since it persists
 * to authorityMatches and needs journeyId for that row.
 */

import {
  startJourney,
  findAuthority,
  generateJourneyRequest,
  validateJourneyRequest,
  RtiNotApplicableError,
} from "../lib/services/requestService";
import { submitJourney, recordStatus, processOfficialResponse } from "../lib/services/responseService";

const SAMPLE_PROBLEM =
  "I applied for my passport 45 days ago and want to know why it hasn't been issued.";

async function main() {
  console.log("1. Suitability check...");
  let journeyId: string;
  let suitability: Awaited<ReturnType<typeof startJourney>>["suitability"];
  try {
    ({ journeyId, suitability } = await startJourney(SAMPLE_PROBLEM));
  } catch (err) {
    if (err instanceof RtiNotApplicableError) {
      console.log("RTI not applicable for this sample problem — this is a valid outcome:");
      console.log(err.suitability);
      return;
    }
    throw err;
  }
  console.log(suitability);

  console.log("\n2. Authority matching...");
  const match = await findAuthority({
    journeyId,
    informationNeeds: suitability.informationNeeds,
  });
  console.log(match);

  const authorityId = match.candidates[0]?.authorityId;
  if (!authorityId) {
    console.log("No confident authority match — stopping smoke test here (this is a valid outcome).");
    return;
  }

  console.log("\n3. Request generation...");
  const { requestId, request } = await generateJourneyRequest({
    journeyId,
    matchId: match.matchId,
    rawProblem: SAMPLE_PROBLEM,
    informationNeeds: suitability.informationNeeds,
    authorityId,
  });
  console.log(request);

  console.log("\n3b. Request validation...");
  const validation = await validateJourneyRequest({
    requestId,
    authorityId,
    questions: request.questions,
  });
  console.log(validation);

  console.log("\n4. Simulated submission...");
  const submission = await submitJourney({
    journeyId,
    authorityId,
    questions: request.questions,
  });
  console.log(submission);

  console.log("\n5. Status interpretation...");
  const status = await recordStatus({
    submissionId: submission.submissionId,
    officialStatus: "transferred",
    officialStatusRaw: "REQUEST TRANSFERRED TO OTHER PUBLIC AUTHORITY",
  });
  console.log(status);

  console.log("\n6. Response analysis (mock official response)...");
  const analysis = await processOfficialResponse({
    submissionId: submission.submissionId,
    questions: request.questions,
    responseText:
      "Your passport application is currently under police verification. " +
      "No further records are available at this time.",
  });
  console.log(JSON.stringify(analysis, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});