/**
 * Run with: npx tsx scripts/smoke-test.ts
 * Requires AZURE_FOUNDRY_ENDPOINT, AZURE_FOUNDRY_API_KEY,
 * AZURE_FOUNDRY_DEPLOYMENT, and AUTH_SECRET in .env.local.
 *
 * REWRITTEN to match the current API surface — the previous version
 * imported generateJourneyRequest/validateJourneyRequest from
 * requestService.ts, which have not existed since request drafting
 * moved to /file-rti. This now exercises the ACTUAL live pipeline:
 * suitability -> authority match -> confirm selection ->
 * fileRtiService.getFilingContext -> reference questions (advisory) ->
 * wording check (advisory) -> demo citizen -> submitFiling ->
 * recordStatus -> processOfficialResponse.
 *
 * Not wired into next build, not imported by any route.
 */

import { config } from "dotenv";
config({ path: ".env.local" });

import { startJourney, findAuthority, confirmAuthoritySelection } from "../lib/services/requestService";
import { getFilingContext, generateReferenceQuestions, checkApplicationText, submitFiling } from "../lib/services/fileRtiService";
import { findOrCreateCitizen } from "../lib/services/citizenService";
import { recordStatus, processOfficialResponse } from "../lib/services/responseService";
import { personas } from "../lib/auth/personas";

const SAMPLE_PROBLEM =
  "I applied for my passport 45 days ago and want to know why it hasn't been issued.";

async function main() {
  console.log("1. Suitability check...");
  const { journeyId, suitability, rtiApplicable } = await startJourney(SAMPLE_PROBLEM);
  console.log({ suitability, rtiApplicable });

  if (!rtiApplicable) {
    console.log("RTI not applicable — valid outcome. Stopping here.");
    return;
  }

  console.log("\n2. Authority matching...");
  const match = await findAuthority({ journeyId, informationNeeds: suitability.informationNeeds });
  console.log(match);

  const authorityId = match.candidates[0]?.authorityId;
  if (!authorityId) {
    console.log("No confident authority match — valid outcome. Stopping here.");
    return;
  }

  console.log("\n3. Confirm authority selection...");
  await confirmAuthoritySelection({ matchId: match.matchId, authorityId });

  console.log("\n4. Filing context (what /file-rti reads)...");
  const context = await getFilingContext(journeyId);
  console.log(context);

  console.log("\n5. Reference questions (advisory)...");
  console.log(await generateReferenceQuestions(journeyId));

  const applicationText =
    "Please provide the current status of my passport application, including the date police " +
    "verification was initiated, if applicable, and any recorded reason for the delay.";

  console.log("\n6. Wording check (advisory)...");
  console.log(await checkApplicationText(applicationText));

  console.log("\n7. Demo citizen + simulated filing...");
  const citizen = await findOrCreateCitizen({ persona: personas[0], source: "demo" });
  const filing = await submitFiling({ journeyId, citizenId: citizen.id, applicationText });
  console.log(filing);

  console.log("\n8. Status interpretation...");
  console.log(
    await recordStatus({
      submissionId: filing.submissionId,
      officialStatus: "transferred",
      officialStatusRaw: "REQUEST TRANSFERRED TO OTHER PUBLIC AUTHORITY",
    }),
  );

  console.log("\n9. Response analysis...");
  console.log(
    JSON.stringify(
      await processOfficialResponse({
        submissionId: filing.submissionId,
        // FIX: RequestQuestion requires preservesUserIntent + source
        // (lib/validation/schema.ts) — this literal only had
        // seeksRecordedInformation, which is the tsc error at line 86.
        // Same type-fit reasoning as fileRtiService.ts's own
        // "application" question: this is smoke-test-authored text,
        // not literally AI output, but the schema has no
        // "test_authored" variant.
        questions: [
          {
            id: "application",
            text: applicationText,
            seeksRecordedInformation: true,
            preservesUserIntent: true,
            source: "ai_recommendation",
          },
        ],
        responseText:
          "Your passport application is currently under police verification. No further records are available at this time.",
      }),
      null,
      2,
    ),
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});