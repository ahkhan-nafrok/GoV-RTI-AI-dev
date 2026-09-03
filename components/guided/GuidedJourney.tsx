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
import { AssessmentStep } from "./AssessmentStep";
import { AuthorityStep } from "./AuthorityStep";
import { HandoffStep } from "./HandoffStep";

/**
 * Round 2 rewrite: 4 stages instead of 7 — Intake -> Assessment ->
 * Authority -> Handoff. SuitabilityStep, GrievanceRedirectStep,
 * DraftAndCheckStep, and StatusResponseStep are gone from this
 * orchestrator (Assessment absorbs the first two; drafting moved to
 * /file-rti; the status/response previews were tied to the submission
 * object Guided no longer creates).
 *
 * Resume behavior unchanged in spirit: only ever restores to Intake,
 * with the same render-time safety net for any other stage/data
 * mismatch. See types.ts's isStageRenderable for the exact rule.
 */
export function GuidedJourney() {
  const [state, dispatch] = useReducer(journeyReducer, initialJourneyState);

  function restart() {
    clearResumeHint();
    dispatch({ type: "RESTART" });
  }

  useEffect(() => {
    const hint = loadResumeHint();
    if (!hint?.journeyId) return;
    if (hint.stage === "intake") {
      dispatch({ type: "HYDRATE", state: { journeyId: hint.journeyId, rawProblem: hint.rawProblem, stage: "intake" } });
    } else {
      clearResumeHint();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    saveResumeHint(state);
  }, [state]);

  useEffect(() => {
    if (!isStageRenderable(state)) restart();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.stage]);

  if (!isStageRenderable(state)) {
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
      {state.stage === "assessment" && <AssessmentStep state={state} dispatch={dispatch} />}
      {state.stage === "authority" && <AuthorityStep state={state} dispatch={dispatch} />}
      {state.stage === "handoff" && <HandoffStep state={state} />}
    </div>
  );
}