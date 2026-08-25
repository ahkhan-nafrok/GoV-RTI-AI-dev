import { StepIndicator } from "@/components/ui";
import type { GuidedStage } from "../types";

/**
 * Wraps the existing StepIndicator (components/ui.tsx) rather than
 * replacing it — same visual language as the rest of the app, just
 * citizen-facing labels instead of engineering stage names, and a
 * mapping that collapses grievance_redirect (a branch, not a numbered
 * step) into the "Understand" position instead of adding a phantom
 * extra step to the count.
 */
const STEP_LABELS = ["Describe", "Understand", "Find the office", "Draft & check", "File"];

const STAGE_TO_INDEX: Record<GuidedStage, number> = {
  intake: 0,
  suitability: 1,
  grievance_redirect: 1,
  authority: 2,
  draft_and_check: 3,
  handoff: 4,
  status_response: 4,
};

export function JourneyProgress({ stage }: { stage: GuidedStage }) {
  return <StepIndicator steps={STEP_LABELS} active={STAGE_TO_INDEX[stage]} />;
}