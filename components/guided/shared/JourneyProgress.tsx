import { StepIndicator } from "@/components/ui";
import type { GuidedStage } from "../types";

const STEP_LABELS = ["Describe", "Understand", "Find the office", "File"];

const STAGE_TO_INDEX: Record<GuidedStage, number> = {
  intake: 0,
  assessment: 1,
  authority: 2,
  handoff: 3,
};

export function JourneyProgress({ stage }: { stage: GuidedStage }) {
  return <StepIndicator steps={STEP_LABELS} active={STAGE_TO_INDEX[stage]} />;
}