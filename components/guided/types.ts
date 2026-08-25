/**
 * Shared state shape and reducer for the Guided journey.
 *
 * One reducer, one source of truth — replaces the old component's 12+
 * independent useState calls. Each stage component receives this state
 * plus dispatch, not a scattered prop tree.
 *
 * CHANGED this revision: added matchId (authorityMatches row, from
 * findAuthority) and requestId (generatedRequests row, from
 * generateJourneyRequest) — both required now that requestService keys
 * updates by primary key instead of journeyId, to avoid the
 * multi-row-update bug described in requestService.ts BUGFIX #4.
 * Also added noConfidentMatch for the authority stage's empty state.
 */

import type {
  SuitabilityResult,
  AuthorityCandidate,
  RequestQuestion,
  RequestValidation,
} from "@/lib/validation/schema";

export type GuidedStage =
  | "intake"
  | "suitability"
  | "grievance_redirect"
  | "authority"
  | "draft_and_check"
  | "handoff"
  | "status_response";

type StatusExplanation = { explanation: string; whatToDoNow: string };
type ResponseAnalysisView = {
  overallAssessment: string;
  perQuestion: { questionId: string; outcome: string; explanation: string }[];
  nextActionExplanation: string;
};

export type JourneyState = {
  stage: GuidedStage;
  journeyId: string | null;
  rawProblem: string;
  suitability: SuitabilityResult | null;
  matchId: string | null;
  candidates: AuthorityCandidate[];
  noConfidentMatch: boolean;
  selectedAuthority: AuthorityCandidate | null;
  requestId: string | null;
  questions: RequestQuestion[];
  validation: RequestValidation | null;
  submission: { submissionId: string; registrationNumber: string } | null;
  statusExplanation: StatusExplanation | null;
  responseAnalysis: ResponseAnalysisView | null;
  stageError: string | null;
  loading: boolean;
};

export const initialJourneyState: JourneyState = {
  stage: "intake",
  journeyId: null,
  rawProblem: "",
  suitability: null,
  matchId: null,
  candidates: [],
  noConfidentMatch: false,
  selectedAuthority: null,
  requestId: null,
  questions: [],
  validation: null,
  submission: null,
  statusExplanation: null,
  responseAnalysis: null,
  stageError: null,
  loading: false,
};

export type JourneyAction =
  | { type: "LOADING_START" }
  | { type: "LOADING_END" }
  | { type: "STAGE_ERROR"; message: string }
  | { type: "CLEAR_ERROR" }
  | { type: "SET_RAW_PROBLEM"; value: string }
  | {
      type: "SUITABILITY_RESOLVED";
      journeyId: string;
      suitability: SuitabilityResult;
      rtiApplicable: boolean;
    }
  | { type: "CONTINUE_TO_AUTHORITY" }
  | { type: "AUTHORITY_RESOLVED"; matchId: string; candidates: AuthorityCandidate[]; noConfidentMatch: boolean }
  | { type: "AUTHORITY_SELECTED"; candidate: AuthorityCandidate }
  | { type: "DRAFT_GENERATED"; requestId: string; questions: RequestQuestion[] }
  | { type: "VALIDATION_UPDATED"; validation: RequestValidation }
  | { type: "QUESTIONS_EDITED"; questions: RequestQuestion[] }
  | { type: "SUBMITTED"; submissionId: string; registrationNumber: string }
  | { type: "STATUS_EXPLAINED"; explanation: string; whatToDoNow: string }
  | {
      type: "RESPONSE_ANALYZED";
      overallAssessment: string;
      perQuestion: { questionId: string; outcome: string; explanation: string }[];
      nextActionExplanation: string;
    }
  | { type: "GO_TO_STAGE"; stage: GuidedStage }
  | { type: "RESTART" }
  | { type: "HYDRATE"; state: Partial<JourneyState> };

export function journeyReducer(state: JourneyState, action: JourneyAction): JourneyState {
  switch (action.type) {
    case "LOADING_START":
      return { ...state, loading: true, stageError: null };
    case "LOADING_END":
      return { ...state, loading: false };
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
        stage: action.rtiApplicable ? "suitability" : "grievance_redirect",
      };
    case "CONTINUE_TO_AUTHORITY":
      return { ...state, stage: "authority" };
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
      return { ...state, selectedAuthority: action.candidate, stage: "draft_and_check" };
    case "DRAFT_GENERATED":
      return { ...state, loading: false, stageError: null, requestId: action.requestId, questions: action.questions };
    case "VALIDATION_UPDATED":
      return { ...state, validation: action.validation };
    case "QUESTIONS_EDITED":
      return { ...state, questions: action.questions };
    case "SUBMITTED":
      return {
        ...state,
        loading: false,
        stageError: null,
        submission: { submissionId: action.submissionId, registrationNumber: action.registrationNumber },
        stage: "handoff",
      };
    case "STATUS_EXPLAINED":
      return {
        ...state,
        statusExplanation: { explanation: action.explanation, whatToDoNow: action.whatToDoNow },
      };
    case "RESPONSE_ANALYZED":
      return {
        ...state,
        responseAnalysis: {
          overallAssessment: action.overallAssessment,
          perQuestion: action.perQuestion,
          nextActionExplanation: action.nextActionExplanation,
        },
      };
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

/**
 * The resume hint only ever carries journeyId/stage/rawProblem — never
 * suitability/candidates/questions/submission (see saveResumeHint
 * below). That means restoring to any stage past "intake" leaves every
 * stage component's own null-guard (`if (!state.submission) return
 * null`, `if (state.questions.length === 0) return null`, etc.)
 * rendering nothing — which is exactly the "stuck blank screen" bug.
 *
 * This is the single check that prevents it: a stage is only
 * considered renderable if the state it actually needs is present.
 * Used both to decide whether a resume hint is safe to restore, and as
 * a render-time safety net in GuidedJourney for any other path that
 * might land on a stage without its data (e.g. a future dispatch bug).
 */
export function isStageRenderable(state: JourneyState): boolean {
  switch (state.stage) {
    case "intake":
      return true;
    case "suitability":
    case "grievance_redirect":
      return state.suitability !== null;
    case "authority":
      return state.suitability !== null && state.journeyId !== null;
    case "draft_and_check":
      return state.selectedAuthority !== null && state.journeyId !== null && state.matchId !== null;
    case "handoff":
    case "status_response":
      return state.submission !== null;
    default:
      return false;
  }
}

export type JourneyResumeHint = Pick<JourneyState, "journeyId" | "stage" | "rawProblem">;

const STORAGE_KEY = "rti-guided-journey";

export function saveResumeHint(state: JourneyState) {
  if (typeof window === "undefined") return;
  const hint: JourneyResumeHint = {
    journeyId: state.journeyId,
    stage: state.stage,
    rawProblem: state.rawProblem,
  };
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