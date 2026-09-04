/**
 * Rewritten for Round 2: Intake -> Assessment -> Authority -> Handoff.
 * SuitabilityStep, GrievanceRedirectStep, and DraftAndCheckStep are
 * gone — Assessment absorbs the first two (same SuitabilityResult data,
 * one screen, two boxes); request drafting/editing is removed from
 * Guided entirely and moved to /file-rti.
 *
 * matchId is still needed (authorityMatches row) — AuthorityStep now
 * writes selectedAuthorityId onto that row the moment the citizen
 * confirms a choice, instead of waiting for a generation step that no
 * longer exists.
 */

import type { SuitabilityResult, AuthorityCandidate } from "@/lib/validation/schema";

export type GuidedStage = "intake" | "assessment" | "authority" | "handoff";

export type JourneyState = {
  stage: GuidedStage;
  journeyId: string | null;
  rawProblem: string;
  suitability: SuitabilityResult | null;
  rtiApplicable: boolean;
  matchId: string | null;
  candidates: AuthorityCandidate[];
  noConfidentMatch: boolean;
  selectedAuthority: AuthorityCandidate | null;
  stageError: string | null;
  loading: boolean;
};

export const initialJourneyState: JourneyState = {
  stage: "intake",
  journeyId: null,
  rawProblem: "",
  suitability: null,
  rtiApplicable: true,
  matchId: null,
  candidates: [],
  noConfidentMatch: false,
  selectedAuthority: null,
  stageError: null,
  loading: false,
};

export type JourneyAction =
  | { type: "LOADING_START" }
  | { type: "STAGE_ERROR"; message: string }
  | { type: "CLEAR_ERROR" }
  | { type: "SET_RAW_PROBLEM"; value: string }
  | { type: "SUITABILITY_RESOLVED"; journeyId: string; suitability: SuitabilityResult; rtiApplicable: boolean }
  | { type: "CONTINUE_TO_AUTHORITY" }
  | { type: "RESTART_INTAKE" }
  | { type: "AUTHORITY_RESOLVED"; matchId: string; candidates: AuthorityCandidate[]; noConfidentMatch: boolean }
  | { type: "AUTHORITY_SELECTED"; candidate: AuthorityCandidate }
  | { type: "GO_TO_STAGE"; stage: GuidedStage }
  | { type: "RESTART" }
  | { type: "HYDRATE"; state: Partial<JourneyState> };

export function journeyReducer(state: JourneyState, action: JourneyAction): JourneyState {
  switch (action.type) {
    case "LOADING_START":
      return { ...state, loading: true, stageError: null };
    case "STAGE_ERROR":
      return { ...state, loading: false, stageError: action.message };
    case "CLEAR_ERROR":
      return { ...state, stageError: null };
    case "SET_RAW_PROBLEM":
      return { ...state, rawProblem: action.value };
    case "SUITABILITY_RESOLVED":
      return {
        ...state,
        loading: false,
        stageError: null,
        journeyId: action.journeyId,
        suitability: action.suitability,
        rtiApplicable: action.rtiApplicable,
        stage: "assessment",
      };
    case "CONTINUE_TO_AUTHORITY":
      return { ...state, stage: "authority" };
    case "RESTART_INTAKE":
      // The "still want related records?" escape hatch from a
      // not-applicable verdict — same override concept as the old
      // GrievanceRedirectStep, now just a button back to Intake.
      return { ...initialJourneyState };
    case "AUTHORITY_RESOLVED":
      return {
        ...state,
        loading: false,
        stageError: null,
        matchId: action.matchId,
        candidates: action.candidates,
        noConfidentMatch: action.noConfidentMatch,
      };
    case "AUTHORITY_SELECTED":
      return { ...state, selectedAuthority: action.candidate, stage: "handoff" };
    case "GO_TO_STAGE":
      return { ...state, stage: action.stage, stageError: null };
    case "RESTART":
      return { ...initialJourneyState };
    case "HYDRATE":
      return { ...state, ...action.state };
    default:
      return state;
  }
}

export type JourneyResumeHint = Pick<JourneyState, "journeyId" | "stage" | "rawProblem">;

const STORAGE_KEY = "rti-guided-journey";

export function saveResumeHint(state: JourneyState) {
  if (typeof window === "undefined") return;
  const hint: JourneyResumeHint = { journeyId: state.journeyId, stage: state.stage, rawProblem: state.rawProblem };
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(hint));
  } catch {
    // sessionStorage can throw in private-browsing contexts — resume is
    // a convenience, not a requirement.
  }
}

export function loadResumeHint(): JourneyResumeHint | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as JourneyResumeHint) : null;
  } catch {
    return null;
  }
}

export function clearResumeHint() {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // no-op
  }
}

/**
 * FIX (P1 / AUDIT.md): the "authority" branch previously also required
 * state.rtiApplicable to be true. That check was redundant AND wrong —
 * both the normal path (Assessment's "Let's file RTI") and the override
 * path (Assessment's "Still file RTI") already made their decision
 * before dispatching CONTINUE_TO_AUTHORITY; the dispatch itself is the
 * authorization. rtiApplicable stays false forever on an overridden
 * not-applicable verdict (correctly — the underlying verdict didn't
 * change), so re-checking it here meant isStageRenderable returned
 * false the instant the citizen used the app's own explicit override
 * button, and GuidedJourney's effect wiped the entire journey back to
 * a blank Intake with no explanation. The two real preconditions for
 * rendering "authority" are just: we have a suitability result, and we
 * have a journeyId to act against. Both are still enforced below.
 */
export function isStageRenderable(state: JourneyState): boolean {
  switch (state.stage) {
    case "intake":
      return true;
    case "assessment":
      return state.suitability !== null;
    case "authority":
      return state.suitability !== null && state.journeyId !== null;
    case "handoff":
      return state.selectedAuthority !== null && state.journeyId !== null;
    default:
      return false;
  }
}