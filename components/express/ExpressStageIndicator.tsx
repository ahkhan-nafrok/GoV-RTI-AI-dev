import { StepIndicator } from "@/components/ui";

/**
 * Replaces ExpressSiteShell.tsx's bespoke slate/teal header + stepper.
 * Per the locked decision (Option A): Express keeps its own flow
 * (Draft -> Check -> Applicant -> Payment -> Filed) as the functional
 * differentiator, but no longer carries a separate visual identity —
 * it renders inside the same AppShell as Guided and Official, using
 * the same StepIndicator primitive Guided's JourneyProgress already
 * wraps (components/guided/shared/JourneyProgress.tsx). One stepper
 * component, three call sites, not three.
 *
 * "5-stage vs 3-page in spirit" (flagged as open in both status docs)
 * is left as-is here — Applicant/Payment/Filed are real distinct
 * steps, matching JourneyProgress's own precedent of one dot per real
 * stage. Revisit only if you explicitly want to collapse steps, not as
 * a side effect of this unification.
 */

const STAGE_LABELS = ["Draft", "Check", "Applicant", "Payment", "Filed"] as const;

export type ExpressStage = "draft" | "check" | "file" | "payment" | "filed";

const STAGE_TO_INDEX: Record<ExpressStage, number> = {
  draft: 0,
  check: 1,
  file: 2,
  payment: 3,
  filed: 4,
};

export function ExpressStageIndicator({ stage }: { stage: ExpressStage }) {
  return <StepIndicator steps={[...STAGE_LABELS]} active={STAGE_TO_INDEX[stage]} />;
}
