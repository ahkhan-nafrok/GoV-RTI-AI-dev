"use client";

import { useEffect, useReducer } from "react";
import {
  journeyReducer,
  initialJourneyState,
  saveResumeHint,
  loadResumeHint,
  clearResumeHint,
  isStageRenderable,
} from "./types";
import { JourneyProgress } from "./shared/JourneyProgress";
import { StuckRecovery } from "./shared/StuckRecovery";
import { IntakeStep } from "./IntakeStep";
import { SuitabilityStep } from "./SuitabilityStep";
import { GrievanceRedirectStep } from "./GrievanceRedirectStep";
import { AuthorityStep } from "./AuthorityStep";
import { DraftAndCheckStep } from "./DraftAndCheckStep";
import { HandoffStep } from "./HandoffStep";
import { StatusResponseStep } from "./StatusResponseStep";

/**
 * Orchestrator only. No API calls, no citizen-facing copy — each stage
 * component owns its own call(s) and pulls copy from guided-copy.ts.
 *
 * All seven stages are wired: Intake → Suitability → (grievance redirect
 * branch) → Authority → Draft & check → Handoff → Status/response.
 *
 * FIXED (this revision): the resume hint only ever saves
 * journeyId/stage/rawProblem — never suitability/candidates/questions/
 * submission. The previous hydration effect restored `hint.stage`
 * unconditionally (the old ternary here was a no-op — both branches
 * evaluated to hint.stage either way), so a refresh or a
 * navigate-away-and-back on any stage past intake landed on a stage
 * whose required data was never persisted. Every stage component
 * null-guards on missing data (`if (!state.submission) return null`,
 * etc.), so the result was exactly the reported bug: a blank screen
 * that looked stuck, with no way forward.
 *
 * Two-part fix:
 *  1. Hydration now only restores when the saved stage is "intake" —
 *     the only stage that's actually safe to resume with just
 *     rawProblem. Anything else clears the stale hint and starts clean.
 *  2. A render-time safety net (isStageRenderable) catches ANY other
 *     path that could land on a stage without its data — not just the
 *     resume path — and auto-redirects to a fresh intake instead of
 *     rendering nothing. This is the actual guarantee against blank
 *     screens; #1 just means it should rarely need to fire.
 *
 * KNOWN GAP (unchanged): this means resume is now "safe" rather than
 * "complete" — a refresh mid-journey always restarts at intake instead
 * of picking back up at authority/draft/etc. True mid-journey resume
 * needs a GET /api/guided/journey/:id endpoint that doesn't exist yet
 * — see architecture doc §6. Restarting-but-never-stuck was judged the
 * better trade-off for a hackathon demo than silently-broken partial
 * resume.
 */
export function GuidedJourney() {
  const [state, dispatch] = useReducer(journeyReducer, initialJourneyState);

  function restart() {
    clearResumeHint();
    dispatch({ type: "RESTART" });
  }

  // Hydration — only ever restores to intake. See fix #1 above.
  useEffect(() => {
    const hint = loadResumeHint();
    if (!hint?.journeyId) return;
    if (hint.stage === "intake") {
      dispatch({
        type: "HYDRATE",
        state: { journeyId: hint.journeyId, rawProblem: hint.rawProblem, stage: "intake" },
      });
    } else {
      // Nothing safe to restore from a hint alone at this stage —
      // clear it rather than leave a stale pointer to a stage we can't
      // actually render.
      clearResumeHint();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    saveResumeHint(state);
  }, [state]);

  // Safety net — see fix #2 above. Catches any stage/data mismatch,
  // not just the resume path, and redirects instead of going blank.
  useEffect(() => {
    if (!isStageRenderable(state)) {
      restart();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.stage]);

  if (!isStageRenderable(state)) {
    // Visible for at most one render cycle before the effect above
    // fires — never a blank screen, even momentarily.
    return (
      <div className="mt-8 max-w-4xl">
        <JourneyProgress stage="intake" />
        <StuckRecovery onRestart={restart} />
      </div>
    );
  }

  return (
    <div className="mt-8 max-w-4xl rounded-[1.75rem] border border-[color:var(--color-border-warm)] bg-[color:var(--color-paper)] p-5 sm:p-8">
      <JourneyProgress stage={state.stage} />

      {state.stage === "intake" && <IntakeStep state={state} dispatch={dispatch} />}

      {state.stage === "suitability" && <SuitabilityStep state={state} dispatch={dispatch} />}

      {state.stage === "grievance_redirect" && (
        <GrievanceRedirectStep state={state} dispatch={dispatch} onRestart={restart} />
      )}

      {state.stage === "authority" && <AuthorityStep state={state} dispatch={dispatch} />}

      {state.stage === "draft_and_check" && <DraftAndCheckStep state={state} dispatch={dispatch} />}

      {state.stage === "handoff" && <HandoffStep state={state} dispatch={dispatch} />}

      {state.stage === "status_response" && <StatusResponseStep state={state} dispatch={dispatch} />}
    </div>
  );
}