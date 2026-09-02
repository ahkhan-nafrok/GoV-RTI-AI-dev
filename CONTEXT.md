# CONTEXT.md — RTI Guidance (Central Government)

**Purpose of this file:** single-source context for an LLM (or a new contributor) to understand the entire current system without needing to read the full codebase first. This reflects the system AS BUILT, including the fix pass documented in AUDIT.md (idempotent Guided submission, server-side re-validation on submit, the CPGRAMS URL fix, the Express PII-check timing fix, and the new official-response submission form). If code and this file ever disagree, the code is the source of truth — update this file, don't trust memory of it.

---

## 1. What this project is

An AI-powered citizen guidance layer for **Central Government RTI** (`rtionline.gov.in` scope only — no State RTI). It does not replace the official RTI portal. It sits *around* the official process and helps a citizen:

1. figure out whether RTI is even the right tool for their problem,
2. identify what recorded information to ask for,
3. find the right public authority,
4. build and check a well-formed request,
5. hand off to the real official portal for actual filing,
6. later, understand a status update and a received response in plain language,
7. get guidance on what to do next.

The official RTI Online portal remains the transaction/source-of-record system. This product is the **understanding, formulation, and interpretation layer**, not a replacement.

Core positioning: *"An AI-powered citizen guidance layer for the RTI lifecycle"* — not "a chatbot that writes RTIs."

---

## 2. Three routes, one sentence each

- **Guided** (`/submit-request`) — for a citizen who doesn't know if RTI is even the right tool. Seven-stage AI-assisted walkthrough from "here's my problem" to a checked, ready-to-file request.
- **Express** (`/express`) — for a citizen who already knows RTI and wants speed. They pick the authority and write their own questions; the only AI involvement is a single "does this authority plausibly fit?" confirmation. No suitability check, no AI-generated questions.
- **Official replica** (`/submit-first-appeal`) — a static, **non-AI** visual replica of the real rtionline.gov.in First Appeal flow (form → payment → confirmation), built for demo contrast. Not wired to any AI layer, not a functional government-portal replacement.

Guided and Express are genuinely different products for different citizens (see §6 for why), not two skins on one form. Government bodies — as filers or as an officer/processing-side product — are **explicitly out of scope** for both routes.

---

## 3. Folder structure (current, accurate)

```
├── app
│   ├── (express)/express/
│   │   ├── check/[id]/page.tsx        Express check page
│   │   ├── draft/[id]/page.tsx        Express draft page (autosave)
│   │   ├── file/[id]/page.tsx         Express file/receipt page
│   │   └── page.tsx                   Express entry (creates empty draft)
│   ├── (guided)/submit-request/page.tsx   Guided entry — mounts <GuidedJourney/>
│   ├── (official)/submit-first-appeal/
│   │   ├── page.tsx                   Gate (reg no + email + fake captcha)
│   │   ├── form/page.tsx              Appeal form
│   │   ├── payment/page.tsx           Fake payment (UX placeholder, see §8)
│   │   └── confirmation/page.tsx      Receipt
│   ├── api/
│   │   ├── case-history/route.ts      GET — full case list (cached AI only)
│   │   ├── case-status/route.ts       GET — single case lookup (live AI)
│   │   ├── express/
│   │   │   ├── draft/route.ts                 POST — create empty draft
│   │   │   ├── draft/[id]/route.ts             GET/PATCH — read/autosave draft
│   │   │   ├── check/[id]/route.ts             POST — run authority-fit check
│   │   │   ├── check/[id]/override/route.ts    POST — log "keep my choice"
│   │   │   └── file/[id]/route.ts              POST — idempotent file
│   │   └── guided/
│   │       ├── suitability/route.ts        POST — Call 1
│   │       ├── authority/route.ts          POST — Call 2
│   │       ├── generate-request/route.ts   POST — Call 3
│   │       ├── validate-request/route.ts   POST — hybrid validation, re-callable
│   │       ├── submit/route.ts             POST — re-validates, then idempotent submit
│   │       ├── status/route.ts             POST — status interpretation
│   │       └── analyze-response/route.ts   POST — response analysis + next action
│   ├── cases/[id]/
│   │   ├── page.tsx                   Overview
│   │   ├── status/page.tsx            Status tab
│   │   ├── response/page.tsx          Response tab (now includes submission form)
│   │   └── next-action/page.tsx       Next-action tab
│   ├── contact-us/, faq/, login/, payment-reconciliation/, policies/,
│   │   user-manual/, view-history/, view-status/    static/utility pages
│   ├── error.tsx, loading.tsx, layout.tsx, globals.css, page.tsx (home)
├── components
│   ├── guided/
│   │   ├── GuidedJourney.tsx           orchestrator (reducer + stage router)
│   │   ├── IntakeStep.tsx              stage 1
│   │   ├── SuitabilityStep.tsx         stage 2 (RTI-appropriate branch only)
│   │   ├── GrievanceRedirectStep.tsx   stage 2 (non-RTI branch)
│   │   ├── AuthorityStep.tsx           stage 3
│   │   ├── DraftAndCheckStep.tsx       stage 4 (generate + edit + re-validate loop)
│   │   ├── HandoffStep.tsx             stage 5 (+ optional status/response preview)
│   │   ├── StatusResponseStep.tsx      stage 6/7 preview display
│   │   ├── types.ts                    state shape, reducer, resume-hint logic
│   │   └── shared/
│   │       ├── AuthorityBrowser.tsx    manual curated-dataset search (used by BOTH routes)
│   │       ├── JourneyProgress.tsx     stepper UI
│   │       ├── ReassuranceBanner.tsx, StageError.tsx, StuckRecovery.tsx
│   ├── official/
│   │   ├── captcha-widget.tsx          fake, client-only string-match captcha
│   │   └── site-shell.tsx              rtionline.gov.in visual replica chrome
│   ├── case-detail.tsx                 shared case-detail server component (all 4 tabs)
│   ├── response-submit-form.tsx        NEW — citizen-facing "paste your response" form
│   ├── site-shell.tsx                  app-wide header/footer/shell
│   └── ui.tsx                          StatusBadge, OfficialSourceCard, AIInterpretationCard,
│                                        AIRecommendationCard, StepIndicator, EmptyState, ErrorState
├── drizzle/                            migrations + snapshots (3 migrations so far)
├── lib
│   ├── ai/                             one file per AI call — see §9
│   ├── authorities/                    curated Central Govt authority dataset (§7)
│   ├── content/                        guided-copy.ts, express-copy.ts, status-labels.ts
│   ├── db/                             index.ts (single DB access point + PII guard), schema.ts
│   ├── grievance-channels/             curated non-RTI redirect dataset (§6.3)
│   ├── services/                       orchestration layer — routes are thin wrappers
│   └── validation/                     schema.ts + validateRequest.ts + validateExpressDraft.ts
├── scripts/
│   ├── seed-demo-cases.ts              seeds 10 synthetic cases w/ cached AI output
│   └── smoke-test.ts                   exercises the full Guided pipeline, no UI needed
├── AGENTS.md                           (exists in repo — not yet reviewed against this file)
├── local.db, local.db-shm, local.db-wal
└── drizzle.config.ts, package.json, tsconfig.json, etc.
```

---

## 4. Architecture principle

Two UX routes over **one shared application, AI, validation, and data-services layer**.

```
CITIZEN EXPERIENCE
    ↓
GUIDED  /  EXPRESS  /  OFFICIAL (non-AI reference)
    ↓
APPLICATION ENGINE (lib/services/*)
    ↓
AI SERVICES (lib/ai/*)  +  VALIDATION (lib/validation/*)  +  DATA (lib/authorities, lib/db)
    ↓
CURATED AUTHORITY DATA  /  OFFICIAL RTI WORKFLOW (external, linked to)
```

**Shared, not duplicated:**
- `lib/authorities/*` — same curated dataset + plain-search fallback, used by both Guided (as AI input + manual fallback) and Express (as the *primary* selection path).
- `lib/db/index.ts` — single data-access point, single PII guard (`assertNoPii`/`redactPii`).
- `lib/services/rateLimit.ts` — same per-route budget mechanism, different ceilings per route.
- `lib/ai/client.ts` — same `generateStructured()` wrapper, same retry/timeout/fail-closed behavior, used by every AI call in the app.
- `components/guided/shared/AuthorityBrowser.tsx` — physically under `guided/` but genuinely shared; Express's draft page imports it directly as its main authority picker.

**Never shared, deliberately separate:**
- DB tables: `journeys` + friends vs `expressJourneys` — the shapes don't overlap enough to justify nullable bridge columns.
- Validation logic: `lib/validation/validateRequest.ts` (Guided) vs `validateExpressDraft.ts` (Express) — same deterministic-then-AI-fail-closed *pattern*, but two separate functions/AI checks. **This is a deliberate deviation from the original spec's Rule 1** ("Guided and Express must use the same `validateRequest()`") — justified because Express never touches citizen wording (no question-quality AI check needed), but it should be stated as a decision, not discovered as a gap.
- State management style: Guided = one client-side reducer over a multi-stage session; Express = three independent server-truth pages (URL-driven, not a single session).
- Copy files: `guided-copy.ts` vs `express-copy.ts`.

---

## 5. Data model

```
Guided:
  journeys              — id, rawProblem, suitabilityJson, timestamps
  authorityMatches       — id, journeyId (nullable FK*), matchResultJson, selectedAuthorityId
  generatedRequests      — id, journeyId (nullable FK*), requestJson, validationJson
  submissions             — id, journeyId (nullable FK*), authorityId, questionsJson,
                              registrationNumber, simulated (bool), submittedAt
  statusEvents            — id, submissionId, officialStatus, officialStatusRaw, interpretationJson
  officialResponses        — id, submissionId, rawText, analysisJson, nextActionJson

Express:
  expressJourneys        — id, authorityId, questionsJson, stage ('draft'|'checked'|'submitted'),
                              authorityFitJson, overridden (bool), registrationNumber, timestamps
```
`*` `journeyId` on `authorityMatches`/`generatedRequests`/`submissions` is nullable at the schema level (was `.notNull()` originally, loosened during an earlier fix pass). Every current code path always supplies a real journeyId, so this isn't causing a live bug — but it's a known, deliberate-but-unresolved integrity gap. Fixing it needs a real Drizzle migration run and tested against the live `local.db`, not a blind schema edit.

**Provenance discipline (Rule 3):** every AI-derived record carries a `source` tag — `"official"` / `"ai_interpretation"` / `"ai_recommendation"` — enforced by `lib/validation/schema.ts`'s `SourceTag` enum, not left implicit in a UI label. The AI-facing Zod schemas (`StatusInterpretation`, `ResponseAnalysis`, `NextAction`) `.omit({ submissionId, source })` before being sent to the model — the model is never asked to invent those fields; `lib/services/responseService.ts` merges them back on after the call.

---

## 6. Guided route — full detail

### 6.1 The seven stages
```
Intake → Suitability → (grievance redirect branch) → Authority →
Draft & check → Handoff → Status/response (optional preview)
```
Orchestrated by `GuidedJourney.tsx` (one `useReducer`, no API calls itself — each stage component owns its own call(s) and pulls copy from `guided-copy.ts`, never a literal string in JSX).

### 6.2 The AI calls
```
POST /api/guided/suitability        Call 1 — suitability + intent + info needs + grievance category
POST /api/guided/authority           Call 2 — authority matching (curated dataset only), persists match
POST /api/guided/generate-request    Call 3 — request generation only (no bundled validation)
POST /api/guided/validate-request    hybrid deterministic+AI check — re-callable on every edit
POST /api/guided/submit              re-validates server-side, then IDEMPOTENT simulated submission
POST /api/guided/status              status interpretation (official status untouched)
POST /api/guided/analyze-response    response analysis + next-action guidance
```
`generate-request` and `validate-request` are deliberately split (draft-and-check needs to re-validate independently of generation). Each route has its own rate-limit budget (`ip:route` keying); `validate-request` gets a higher ceiling (40/60s vs 20/60s default) since it fires on every debounced (~600ms) edit during one editing session.

### 6.3 The hard branch (Rule 4)
`startJourney()` (in `lib/services/requestService.ts`) enforces in **code** — not just prompt instruction — that `not_rti_grievance` and `not_rti_other` verdicts never reach authority matching or request generation. The suitability call also picks a `grievanceCategory` from a fixed enum in the same Call 1 (no extra AI cost). `lib/grievance-channels/search.ts`'s `getChannelByCategory()` resolves that id to a real, curated channel deterministically — it can **never** return `undefined`; an unmatched category always falls back to `general_grievance`. Both non-RTI verdicts render via `GrievanceRedirectStep.tsx`, which always offers a "still want related records?" escape hatch back to intake with the citizen's original text preserved.

### 6.4 Authority selection
`AuthorityStep.tsx` renders exactly one of three states, never a silent default:
- **Single confident match** — shown with reasoning, one deliberate continue click.
- **Multiple candidates** — citizen must actively pick; nothing pre-selected.
- **`noConfidentMatch`** — an honest stop, plus `AuthorityBrowser` (manual, non-AI search over the same curated dataset). A manual pick is tagged `confidence: "low"` with an explicit "you chose this yourself" reason string, so nothing downstream can mistake it for an AI endorsement.

`findAuthority()` filters any AI-returned `authorityId` that doesn't resolve in the curated dataset before persisting or showing it to the citizen — enforced twice (prompt instruction + code-level filter), matching Rule 2.

### 6.5 Draft, check, and fix
`DraftAndCheckStep.tsx` generates the draft once on stage entry, then owns an edit loop: citizen edits any question inline, edits debounce (~600ms) and re-validate the full question set, each flagged issue renders next to its question with a one-click "use this wording" fix.

### 6.6 Submission (fixed — see AUDIT.md §2.1/§2.2)
`POST /api/guided/submit` now:
1. Re-runs the full hybrid `validateRequest()` server-side and refuses with **409** if `readyToSubmit` is false — no longer trusts the client's belief that a request passed validation.
2. Calls `submitJourney()`, which is now **idempotent by journeyId** — a duplicate call (double-click, retry, flaky network) returns the existing submission instead of minting a second registration number.

Every submission is explicitly labelled `simulated: true` in the response — never omitted (P0 requirement: "clearly labelled simulated submission").

### 6.7 Session resume — partial, by design
`GuidedJourney.tsx` persists a resume hint (`journeyId`, `stage`, `rawProblem`) to `sessionStorage`, but only ever restores to the `intake` stage — full mid-journey resume needs a `GET /api/guided/journey/:id` endpoint that **does not exist yet**. A render-time safety net (`isStageRenderable()` in `types.ts`) catches any stage/data mismatch and auto-redirects to a fresh intake rather than rendering a blank screen. "Always restarts safely, never stuck" was the deliberate trade-off.

### 6.8 Handoff + optional previews
`HandoffStep.tsx` shows the simulated registration number, links out to the real `rtionline.gov.in`, and offers two **optional preview** buttons (status explanation, response analysis) using fixed canned demo content — these are previews of the AI layer's capability, not a claim that a real status/response was received. They call the same real `status`/`analyze-response` routes used elsewhere.

---

## 7. Express route — full detail

### 7.1 State machine
```
draft → checked → submitted
```
```
/express/draft/[id]   citizen edits authority + questions, autosaved
/express/check/[id]   read-only AI authority-fit result, override or accept
/express/file/[id]    review + one-shot, idempotent submit
```
`stage` is **server-side truth** (`expressJourneys.stage`), enforced in `lib/services/expressService.ts` — not just assumed by the UI:
- Editing a `"checked"` draft demotes it back to `"draft"` and clears `authorityFit`/`overridden`.
- `"submitted"` is terminal and immutable — no write ever touches `questions`/`authorityId`/`authorityFit` once reached.
- Filing is refused server-side unless `stage === "checked"`.
- `submitExpressDraft()` is idempotent — resubmitting returns the existing `registrationNumber`.

### 7.2 What Express deliberately skips, and why
- **No suitability call** — Express users already know RTI is right for their situation.
- **No AI authority matching** — citizen searches the same curated dataset directly via `AuthorityBrowser` (primary path here, fallback in Guided).
- **No AI request generation** — citizen writes their own questions; this is the real speed differentiator.

### 7.3 The one AI call
`POST /api/express/check/[id]` → `checkAuthorityFit()` — confirms plausibility of the citizen's *already-chosen* authority against the curated dataset's scope text (never the model's general world knowledge). Advisory only: a ⚠ never blocks proceeding; an override is always available and always logged (`overridden: true`).

### 7.4 PII check timing (fixed — see AUDIT.md §2.4)
The PII check (`assertQuestionsClean` → `assertNoPii`) has been **moved off `updateExpressDraft()`** (which fires on every ~600ms autosave keystroke) and now runs **once**, inside `runExpressCheck()`, at the moment the citizen actually tries to proceed past drafting — mirroring how Guided's `startJourney()` already checks PII once, at its own submission boundary, not per keystroke. `app/api/express/check/[id]/route.ts` was updated in the same pass to handle the resulting `PiiRejectedError` with a proper 400 instead of falling through to a generic 500.

### 7.5 Reload behavior
Server row, not client cache, is the source of truth on reload — detected via the Navigation Timing API (`performance.getEntriesByType("navigation")[0].type === "reload"`). Reloading `/express/check/[id]` bounces to `/express/draft/[id]` unless already `"submitted"`. Reloading `/express/file/[id]` before submitting bounces to draft; after submitting, always rebuilds the receipt from the frozen server row.

### 7.6 "Kill switch" filing
Clicking file does **not** delete the DB row — it sets `stage: "submitted"` + generates a synthetic `registrationNumber` (row becomes immutable), then drops client-side draft state. Deleting the row was considered and rejected — a refresh immediately after filing needs something to reconstruct the receipt from.

### 7.7 Known gap
No "resume an in-progress draft" affordance on `/express` — every visit creates a new empty shell. Cheap fix if you want it (store last draft id in `sessionStorage`, offer resume vs. start new) — not yet built.

---

## 8. Official replica (`/submit-first-appeal`)

A deliberate, **non-AI** visual replica of the real rtionline.gov.in First Appeal flow (form → payment → confirmation), styled to match the actual portal's dated look, including a fake client-side captcha (`components/official/captcha-widget.tsx` — preset pool of strings rendered as skewed SVG glyphs, validated with a plain string match, **not** real bot defense).

Built for reference/demo contrast, not a functional government-portal replacement. The gate page (`/submit-first-appeal`) does **not** validate registration number + email against any real record (there is no real backing record) — any combination is accepted, a deliberate scope cut.

**Factual note preserved in code comments:** the real portal does **not** charge a fee for First Appeal at the Central Government level. The payment step here exists anyway as an explicit UX-placeholder decision, clearly labelled "for demonstration purposes only" — don't mistake it for factual accuracy about the real process. BPL applicants skip payment entirely, matching the real portal's fee-exemption rule.

---

## 9. AI layer (`lib/ai/*`)

One file per conceptual AI service, all going through the shared `client.ts` → `generateStructured()` wrapper (OpenAI Responses API against an Azure Foundry v1 endpoint, `json_schema` strict structured output, single retry, hard timeout, fail-closed on exhaustion).

| File | Call | Notes |
|---|---|---|
| `suitability.ts` | Call 1 | Suitability + intent + info needs + grievanceCategory (one call, not two) |
| `authorityMatcher.ts` | Call 2 | Selects only from curated dataset; schema itself only accepts an `authorityId` |
| `requestGenerator.ts` | Call 3 | Transforms real-world problem → 1–6 record-seeking questions; never just rephrases |
| `requestQualityCheck.ts` | AI half of Guided validation | Question-quality issues + informationSeekingIntent |
| `expressAuthorityFit.ts` | Express's one AI call | Plausibility confirmation only, not matching |
| `statusInterpreter.ts` | Status interpretation | Official status echoed for context only, never treated as source of truth |
| `responseAnalyzer.ts` | Response analysis | Cautious/hedged language only; never declares a legal violation |
| `nextAction.ts` | Next-action guidance | Fixed enum of actions; frames appeal as something to weigh, not a directive |

**`client.ts` implementation notes worth knowing:** uses `z.toJSONSchema()` (Zod v4 native, not `zod-to-json-schema`) because OpenAI/Azure strict `json_schema` mode rejects `minLength`/`maxLength`/`minItems`/`maxItems` — every AI-facing schema in `lib/validation/schema.ts` uses `.describe()` for length/count guidance instead of hard Zod constraints; hard enforcement of those limits lives in the deterministic validation layer instead (correct per Rule 6). GPT-5-series requires `temperature` omitted entirely — do not set it.

---

## 10. Validation discipline (shared principle, two implementations)

Both routes follow: **deterministic checks run first and never invoke the model; the AI check only runs if deterministic checks pass; any AI failure fails closed (`readyToSubmit`/proceeding is never true-by-default).**

- Guided: `lib/validation/validateRequest.ts` — deterministic + `checkRequestQuality()`.
- Express: `lib/validation/validateExpressDraft.ts` — deterministic + `checkAuthorityFit()` only (no question-quality check, by design — see §4).

---

## 11. PII handling

`lib/db/index.ts` is the single enforcement point:
- `assertNoPii()` — rejects **citizen input** outright (Aadhaar-shaped 12-digit runs, PAN-shaped, OTP-adjacent patterns) → throws `PiiRejectedError` → routes return 400 with a specific message. **Known limitation:** the Aadhaar-shaped pattern matches *any* 12-digit run, which can false-positive on a legitimate long reference number.
- `redactPii()` — silently strips matches from **AI-generated** text before persistence (status interpretations, response analyses, next-action guidance) — never throws, since AI output can't be "rephrased" by the citizen who received it.

**Where each fires (current, post-fix):**
- Guided: `assertNoPii(rawProblem)` once, at intake submission (`startJourney`); `assertNoPii(responseText)` once, when an official response is submitted for analysis.
- Express: `assertQuestionsClean()` once, in `runExpressCheck()` — **not** on every autosave PATCH anymore (moved there in the latest fix pass; previously fired on every ~600ms keystroke debounce).

---

## 12. Rate limiting

`lib/services/rateLimit.ts` — in-memory `Map`, keyed `${ip}:${route}` (per-route budgets, not one shared IP-wide budget — an earlier fix, so exhausting `validate-request`'s budget during heavy editing can't 429 unrelated endpoints in the same journey). Default 20 req/60s; `validate-request` and `express-draft-patch` get 40/60s since they fire repeatedly per editing session. **Resets on cold start, doesn't work across multiple instances** — fine for a single-instance judging window, needs Upstash Redis (env vars already present but unused: `UPSTASH_REDIS_REST_URL`/`TOKEN`) before any longer-lived or multi-instance deployment.

---

## 13. Authority + grievance datasets (curated, non-AI-invented)

- `lib/authorities/authorities.ts` — **~8 entries currently** (passport, EPFO, scholarship, income tax, IRCTC, railways general, UIDAI, DoPT general fallback). Explicitly flagged in the file's own header as seed data only — expand to cover whatever scenarios your actual demo walks through before relying on it; a `noConfidentMatch` on your own demo problem is the most avoidable failure mode.
- `lib/authorities/search.ts` — plain substring/keyword search, no AI, used as retrieval before AI ranking in Guided and directly (no ranking) in Express.
- `lib/grievance-channels/channels.ts` — 8 curated non-RTI redirect channels (scholarship delay, passport delay, pension, ration card, municipal, police, consumer, general/CPGRAMS fallback). `pension_grievance`'s URL was fixed in the latest pass — previously pointed at a non-resolving domain (`cpenGrams.gov.in`), now points at the same verified CPGRAMS URL (`pgportal.gov.in`) as the general fallback.
- `lib/grievance-channels/search.ts` — deterministic resolution only; `getChannelByCategory()` can never return `undefined`.

---

## 14. Case lookup / View Status / View History / Case Detail

`lib/services/caseLookupService.ts` — **read-only**, never writes, no AI calls of its own:
- `getCaseByRegistrationNumber()` / `getCaseDetailBySubmissionId()` — single-case reads.
- `listAllCases()` — full list for View History; deliberately reads **cached** AI fields (`cachedInterpretation`/`cachedAnalysis`/`cachedNextAction`, populated once at seed time by `scripts/seed-demo-cases.ts`) rather than firing a live model call per row — a 10-row list page firing 10+ live calls per load would be the wrong shape.
- `computeDeadlineInfo()` — pure date math, 30-day reply deadline, `isOverdue` flag. Never AI-derived.

`app/api/case-status/route.ts` — the one place that **does** call AI live (status interpretation or response analysis + next action), because it's a one-at-a-time lookup, not a list. Branch order: deemed-refusal-by-deadline is checked *first* (a pure fact, overrides everything), then response-received (if present), then open-status interpretation — a response having actually arrived always takes priority over the deadline check.

`components/case-detail.tsx` — shared server component powering all four `/cases/[id]/*` tabs (Overview/Status/Response/Next-action). **Updated in the latest pass:** the Response tab's "no response recorded" branch now renders `<ResponseSubmitForm>` (new component, `components/response-submit-form.tsx`) instead of a static message — this closed the previously-confirmed P0 gap where there was no citizen-facing way to actually submit a real official response for analysis anywhere in the app. The form POSTs to the already-fully-built `/api/guided/analyze-response` pipeline; no backend changes were needed, only the missing UI door.

---

## 15. Non-negotiable rules — current status

| # | Rule | Status |
|---|---|---|
| 1 | Guided and Express use the same `validateRequest()` | **Deviated, deliberately** — two separate validators, same pattern. State this as a decision in any write-up. |
| 2 | No hallucinated authorities | ✅ enforced (prompt + code filter, both routes) |
| 3 | No AI-generated official facts | ✅ `source` tagging enforced in schema |
| 4 | RTI suitability is a hard branch | ✅ enforced in code (`startJourney`) |
| 5 | AI output is untrusted, always schema-validated | ✅ every AI call goes through `generateStructured()` + Zod |
| 6 | Deterministic checks stay deterministic | ✅ both validators run deterministic checks with zero LLM calls |
| 7 | Explain uncertainty | ✅ multi-candidate/low-confidence states never fabricate certainty |
| 8 | Guided is the primary route | ✅ Express is explicitly beta, built after Guided |
| 9 | Response analysis is first-class | ✅ fully built end-to-end, and now has a real citizen-facing entry point (see §14) |
| 10 | Preserve the official record | ✅ official/AI fields always kept structurally separate, never overwritten |

---

## 16. Recent fix pass (see AUDIT.md for full detail)

1. **`lib/services/responseService.ts`** — `submitJourney()` is now idempotent by `journeyId` (previously only Express had this guard).
2. **`app/api/guided/submit/route.ts`** — re-runs `validateRequest()` server-side before persisting; 409s if not actually ready, instead of trusting client state.
3. **`lib/grievance-channels/channels.ts`** — fixed the `pension_grievance` dead-domain URL.
4. **`lib/services/expressService.ts`** — PII check moved from every-keystroke autosave to the one-time check-stage boundary.
5. **`app/api/express/check/[id]/route.ts`** — added the `PiiRejectedError` branch needed because of fix #4.
6. **`components/response-submit-form.tsx`** (new) + **`components/case-detail.tsx`** (updated) — built the missing citizen-facing official-response submission form, closing the confirmed P0 gap.

---

## 17. Known gaps still open (not yet fixed, deliberately deferred)

- No `GET /api/guided/journey/:id` — Guided session resume only restores to `intake`.
- `authorityMatches`/`generatedRequests`/`submissions.journeyId` are nullable at the schema level (needs a real, tested Drizzle migration to restore `.notNull()` — deferred because it can't be safely done without running it against the live `local.db`).
- No resume-in-progress-draft affordance on Express's `/express` entry page.
- Authority dataset is ~8 entries — needs expansion to match actual demo scenarios.
- Rate limiting is in-memory only — fine for single-instance judging, not for production.
- **`AGENTS.md` has not yet been reviewed against this file or the codebase** — if it encodes additional rules/conventions, they haven't been cross-checked yet.

---

## 18. Environment / setup

```
AZURE_FOUNDRY_ENDPOINT=<Foundry resource endpoint, no trailing path>
AZURE_FOUNDRY_API_KEY=<key>
AZURE_FOUNDRY_DEPLOYMENT=<deployment name, e.g. gpt-5.4-nano — NOT the base model name>
DATABASE_URL=file:./local.db
UPSTASH_REDIS_REST_URL=      # optional, currently unused by any code
UPSTASH_REDIS_REST_TOKEN=    # optional, currently unused by any code
```
```bash
npm install
cp .env.example .env.local   # fill in the Foundry vars above
npx drizzle-kit generate     # re-run after any schema change
npm run dev
npx tsx scripts/smoke-test.ts   # exercises the full Guided pipeline without the UI
npx tsx scripts/seed-demo-cases.ts   # seeds 10 View Status/History demo cases
```
