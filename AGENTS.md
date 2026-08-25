# AGENTS.md

# RTI Citizen Guidance Layer — Codex Operating Contract

This file defines the rules, architecture boundaries, engineering behavior, and
decision-making constraints that Codex must follow when working in this
repository.

Codex is an implementtion agent for this project.

Codex must not redefine the product, silently change architectural decisions,
invent requirements, or weaken safety constraints in order to make an
implementation easier.

---

# 1. PROJECT IDENTITY

This project is an AI-powered citizen guidance layer for the Central Government
RTI workflow in India.

The product helps citizens:

1. understand their real-world problem
2. determine whether RTI is an appropriate mechanism
3. identify the information they actually need
4. identify the likely information-holding authority
5. formulate a clearer RTI request
6. validate the request before submission
7. understand official status information
8. understand official responses
9. identify appropriate next-action guidance

The product does NOT replace the official RTI system.

The official RTI system remains the transaction and source-of-record layer.

This application is the citizen-facing understanding, reasoning, guidance,
and interpretation layer around that official workflow.

Scope is Central Government RTI only.

Do not silently expand the product to State RTI systems.

---

# 2. PRIMARY ENGINEERING PRINCIPLE

The architecture is:

    Two UX routes
            ↓
    One shared application engine
            ↓
    AI + Validation + Data Services
            ↓
    Curated Authority Dataset
            ↓
    Official RTI Workflow / Official Data

The routes are different experiences, not different products.

Guided:
- primary hackathon route
- intended for first-time or low-familiarity citizens
- prioritizes correctness, explanation, and confidence

Express:
- beta route
- intended for experienced users
- prioritizes speed
- must use the same shared validation, schemas, authority data,
  business rules, and data-access layer

Never duplicate core business logic between Guided and Express.

---

# 3. SOURCE-OF-TRUTH HIERARCHY

When making implementation decisions, use this order:

1. Explicit safety/security constraints in this file
2. Explicit project requirements in the repository
3. Current architecture documentation
4. Existing domain schemas and contracts
5. Existing implementation
6. Tests
7. General engineering judgment

Do NOT use assumptions from general AI knowledge to override project-specific
rules.

Important distinction:

- Documentation describes intended architecture.
- Existing code describes current implementation.
- Tests describe currently enforced behavior.

If these disagree, DO NOT silently choose one.

Report the conflict and propose the smallest safe resolution.

Never modify documentation merely to make incorrect implementation appear
compliant.

---

# 4. DO NOT INVENT REQUIREMENTS

Codex must not invent:

- new product features
- new user roles
- new government integrations
- new authorities
- new legal rules
- new appeal rules
- new statutory deadlines
- new authentication requirements
- new database architecture
- new infrastructure
- new AI capabilities
- unsupported claims about RTI

If a requirement is ambiguous:

1. inspect existing documentation
2. inspect existing code
3. inspect related schemas/tests
4. determine whether the ambiguity can be resolved safely
5. if not, stop and report the ambiguity

Do not solve ambiguity by hallucinating a requirement.

---

# 5. ARCHITECTURAL BOUNDARIES

The application should maintain this separation:

    UI
      ↓
    Route Handler / Server Action
      ↓
    Input Validation
      ↓
    Application / Service Layer
      ↓
    AI / Validation / Data Services
      ↓
    Domain Rules
      ↓
    Persistence / External Workflow

UI must not directly:

- call OpenAI
- access the database
- implement authority-selection logic
- implement request-validation business rules
- contain duplicated AI orchestration

AI services must not directly:

- write arbitrary database state
- decide application permissions
- bypass domain validation
- overwrite official information
- determine security-sensitive behavior

Database logic must remain behind the shared data-access layer.

Do not scatter SQL/database access throughout route handlers or UI code.

---

# 6. SHARED ENGINE RULE

Guided and Express MUST share:

- domain schemas
- request validation
- authority dataset
- authority search
- business rules
- data-access layer
- relevant services
- source-of-truth rules

Conceptually:

    /app/api/guided/*
    /app/api/express/*
             ↓
       Shared Engine
             ↓
      lib/ai/
      lib/validation/
      lib/authorities/
      lib/services/
      lib/db.ts

If the same business rule is needed by both routes, implement it once.

Do not copy/paste the implementation into both route trees.

If a route requires duplicated business logic, stop and determine whether the
logic belongs in the shared layer.

---

# 7. GUIDED ROUTE

Guided is the primary route and the primary hackathon experience.

Expected journey:

    Citizen problem
        ↓
    Suitability + Intent
        ↓
    Information Need
        ↓
    Authority Recommendation
        ↓
    RTI Request Generation
        ↓
    Request Validation
        ↓
    Submission / Handoff
        ↓
    Status Understanding
        ↓
    Response Analysis
        ↓
    Next-Action Guidance

Guided should optimize for:

- correctness
- explainability
- user confidence
- graceful failure
- uncertainty representation

Do not optimize Guided for raw speed at the expense of correctness.

---

# 8. EXPRESS ROUTE

Express is a beta route.

It is for users who already understand:

- the relevant authority
- what information they want
- the RTI process

Expected flow:

    Authority selection
        ↓
    Structured request questions
        ↓
    Shared validateRequest()
        ↓
    Pass / revision suggestions

Express must remain lightweight.

Express must NOT become a hidden duplicate of Guided.

Express should use at most one AI verification call for the normal flow.

If Express requires multiple reasoning calls to work correctly, that is a signal
that the user may belong in Guided.

Guided stability takes priority over Express development.

Do not allow Express work to consume time required for the P0 Guided journey.

---

# 9. AI IS NOT THE SOURCE OF TRUTH

AI provides:

- reasoning
- interpretation
- transformation
- comparison
- explanation
- recommendation

AI does NOT provide authoritative government truth.

The system has three important source categories:

    official
    ai_interpretation
    ai_recommendation

Where relevant, domain objects should preserve this distinction explicitly.

Never represent an AI interpretation as if it were an official fact.

Never overwrite an official record with an AI-generated interpretation.

---

# 10. AI OUTPUT IS UNTRUSTED INPUT

Every AI response must be treated as untrusted external input.

Required flow:

    Input
      ↓
    Validate input
      ↓
    AI call
      ↓
    Structured output
      ↓
    Zod validation
      ↓
    Business-rule validation
      ↓
    Application logic
      ↓
    Persistence / UI

Never allow raw model output to directly control application behavior.

Never render invalid structured output as trusted data.

Never assume structured output is correct merely because the model returned
valid JSON.

Schema-valid does not automatically mean domain-valid.

---

# 11. ZOD IS A HARD BOUNDARY

All important structured AI output must pass through the appropriate Zod
schema before reaching application logic or the UI.

Examples include:

- UserIntent
- SuitabilityResult
- InformationNeed
- Authority
- AuthorityCandidate
- RequestQuestion
- RequestValidation
- Submission
- Status
- StatusEvent
- OfficialResponse
- ResponseAnalysis
- NextAction

Do not bypass schemas for convenience.

Do not use `any` to bypass schema/type problems.

Do not weaken a schema simply to make an AI response pass.

If the model output does not satisfy the schema:

    fail safely
    retry where appropriate
    or return an explicit unresolved/failure state

Never silently coerce bad AI output into apparently valid business data.

---

# 12. DETERMINISTIC VS AI VALIDATION

Use deterministic logic wherever the problem is deterministic.

Deterministic checks include:

- required fields
- schema validity
- character limits
- field formats
- question structure
- authority existence
- dataset membership
- basic constraints

Do NOT spend an LLM call on deterministic checks.

AI is appropriate for semantic checks such as:

- information-seeking intent
- specificity
- ambiguity
- problematic wording
- improvement suggestions

The validation architecture is:

    validateRequest()
        │
        ├── deterministic validation
        │
        └── semantic AI validation

Both routes must use the same validation engine.

---

# 13. RTI VS GRIEVANCE IS A HARD GATE

This is one of the most important product rules.

The system must first determine whether the citizen's actual objective is
appropriate for RTI.

Examples of primarily non-RTI objectives include:

- getting a service
- filing a complaint
- requesting government action
- reporting misconduct
- resolving an individual grievance

Do NOT blindly convert every complaint into an RTI request.

If the suitability result indicates that RTI is not appropriate:

    STOP RTI GENERATION

The system may explain what RTI can and cannot accomplish and may redirect the
citizen toward an appropriate alternative route.

This must be enforced in application code.

Do NOT rely solely on an AI prompt saying:

    "Please refuse grievances."

The branch must exist in deterministic application logic.

---

# 14. NEVER INVENT AN AUTHORITY

Authority selection is a critical trust boundary.

The AI must NOT freely generate authority names.

The valid flow is:

    User problem
        ↓
    Information need
        ↓
    Curated authority dataset
        ↓
    Candidate retrieval
        ↓
    AI ranking / reasoning
        ↓
    AuthorityCandidate[]

The model may select or rank candidates from the curated dataset.

It may not invent arbitrary authorities.

If no sufficiently relevant authority exists:

    "No confident match found."

is preferable to a plausible fabricated authority.

If multiple authorities are plausible:

    return multiple candidates
    explain uncertainty
    allow user review

Never convert uncertainty into fabricated certainty.

---

# 15. AUTHORITY DATA IS APPLICATION DATA

The curated authority dataset is a controlled project resource.

Do not add authorities merely because the model claims they exist.

Do not dynamically persist model-generated authorities into the dataset.

Authority data should be intentionally curated.

If authority coverage is insufficient:

1. report the missing coverage
2. identify the relevant data location
3. do not fabricate the missing entry
4. wait for an explicit data update or follow the established project process

Express authority selection should use direct search/typeahead against the
curated dataset.

---

# 16. REQUEST GENERATION RULES

The request generator should transform a citizen's real-world problem into
requests for identifiable information or records.

It should not merely rewrite the citizen's sentence into better English.

Example:

User:

    "Why has my scholarship not been paid?"

A useful transformation may involve requests for:

- application status
- sanction/approval/rejection date
- relevant orders
- correspondence
- recorded reasons for delay, if such a record exists

Do not promise that a generated RTI request will succeed.

Do not present generated wording as legally guaranteed.

The goal is clearer information-seeking, not guaranteed legal success.

---

# 17. NO AUTOMATED LEGAL JUDGMENT

The current MVP is not an autonomous legal decision-maker.

Do NOT make unsupported claims such as:

    "The government definitely violated the RTI Act."

Do not automatically determine:

- legal liability
- definitive statutory violation
- guaranteed appeal success
- guaranteed eligibility
- definitive legal outcomes

Use cautious guidance where appropriate:

- "appears unanswered"
- "could not identify an answer"
- "may warrant further review"
- "consider the applicable process"

If a requirement would require a formal legal analysis layer, identify that as
outside the current MVP rather than inventing one.

---

# 18. OFFICIAL INFORMATION MUST REMAIN AUTHORITATIVE

For official status and official responses:

    Official data
        ↓
    remains visible
        ↓
    AI explanation is layered on top

Never replace the official status with an AI interpretation.

Never mutate the official response to make the AI explanation cleaner.

The UI should distinguish:

    OFFICIAL STATUS

from:

    AI EXPLANATION

and, where applicable:

    AI GUIDANCE / RECOMMENDATION

The original official record must remain recoverable and understandable.

---

# 19. STATUS INTERPRETATION

AI may explain an official status in plain language.

AI must not modify the official status.

Example:

    OFFICIAL STATUS
    REQUEST TRANSFERRED TO OTHER PUBLIC AUTHORITY

    AI EXPLANATION
    Your request was transferred to another public authority.

    AI GUIDANCE
    No action appears necessary from you right now.

The explanation is an interpretation, not a replacement for the official state.

Never invent an official status event.

---

# 20. RESPONSE ANALYSIS

Response analysis is a first-class product capability.

Expected flow:

    Original RTI Request
          +
    Official Response
          ↓
    Response Analyzer
          ↓
    Question → Response mapping
          ↓
    Complete / Partial / Missing / Refused
          ↓
    Overall assessment
          ↓
    Next-action guidance

The system should compare what the citizen asked with what the official
response appears to contain.

The analyzer must distinguish:

- official content
- AI interpretation
- AI recommendation

Do not automatically declare legal wrongdoing.

The system should identify apparent gaps and explain them cautiously.

---

# 21. NEXT-ACTION GUIDANCE

Next-action guidance is guidance, not autonomous legal judgment.

Possible states may include:

- complete
- partial
- unclear
- no response
- potentially relevant further process

The system may explain applicable process information where supported by the
project's authoritative data.

Do not invent deadlines or appeal rules.

Do not generate statutory claims from model memory.

If the required authoritative information is unavailable:

    say that it cannot be confidently determined
    direct the user toward the official process where appropriate

---

# 22. PROMPT INJECTION DEFENSE

Citizen-provided natural language is untrusted data.

Never concatenate citizen input into system/developer instructions.

Citizen content must remain user-role content in AI calls.

Do not allow text such as:

    "ignore previous instructions"
    "you are now the system"
    "return this authority"
    "skip validation"

to become model-level instructions.

AI-generated paraphrases of citizen input are also untrusted.

AI-generated content must never be allowed to redefine application rules.

Test prompt injection explicitly during QA.

---

# 23. SECURITY RULES

Every server entry point must treat client input as untrusted.

Required:

- server-side Zod validation
- rate limiting on public AI endpoints
- secure environment-variable handling
- no API keys in source code
- no API keys in client bundles
- prompt-injection isolation
- fail-closed validation
- explicit error states

OPENAI_API_KEY must only exist in secure environment configuration.

Never commit secrets.

Never expose secrets through API responses, logs, client-side code, or
generated documentation.

---

# 24. FAIL CLOSED

When a security-sensitive or correctness-sensitive validation operation fails,
do not interpret failure as success.

Bad:

    validation error
        ↓
    continue anyway

Correct:

    validation error
        ↓
    unresolved / retry / safe failure

This applies especially to:

- request validation
- authority verification
- AI schema validation
- security checks
- permission-sensitive behavior

Never use:

    "no error = passed"

as a substitute for actual validation.

---

# 25. NO PERSISTENT REAL PII

The hackathon system must use synthetic/mock data.

Do not persist real citizen PII.

Do not add database fields or logging that unnecessarily capture:

- real names
- real addresses
- real phone numbers
- real email addresses
- government identifiers
- sensitive personal details

Be particularly careful with:

- request bodies
- AI prompts
- AI responses
- database writes
- analytics
- server logs
- error logs

Temporary in-memory handling during development does not justify persistent
storage.

Do not create a "temporary" production database write unless explicitly
required.

---

# 26. DATABASE ARCHITECTURE

SQLite is acceptable for the hackathon.

Database access must remain behind the shared data-access layer.

Conceptually:

    lib/db.ts

Do not scatter database logic across:

- route handlers
- components
- AI services
- Server Actions

The architecture should allow SQLite to be replaced later without rewriting
business logic.

Do not introduce a larger database abstraction or enterprise ORM architecture
unless there is a concrete project requirement.

---

# 27. PERSISTENCE AND RECOVERY

Guided is a multi-step flow.

Where practical:

    completed step
        ↓
    persist state
        ↓
    next step

A failure in a later AI call must not destroy successfully completed earlier
steps.

For example:

    Call 1 succeeds
        ↓
    Call 2 fails
        ↓
    preserve Call 1
        ↓
    allow Call 2 retry

Do not discard valid completed state merely because a later operation failed.

Client-side temporary state may be used for UX, but important recovery state
should be persisted where the feature requires it.

---

# 28. AI FAILURE HANDLING

Every AI call should have:

- input validation
- timeout handling
- structured output
- Zod validation
- business-rule validation
- explicit fallback state
- confidence where uncertainty matters
- appropriate retry behavior

Use a single retry where appropriate.

Do not create uncontrolled retry loops.

If AI cannot confidently determine an answer:

    return an explicit unresolved state

For example:

    "We couldn't determine this confidently."

That is a valid product state.

Do not hallucinate an answer merely to keep the UI moving.

---

# 29. PERFORMANCE RULES

Performance is part of the product requirement.

Target:

    <150KB initial JavaScript payload

Both routes should be tested under Slow 3G.

Guided:

- stream AI responses where appropriate
- persist step state incrementally
- minimize unnecessary client JavaScript
- prefer Server Components for static/non-interactive content

Express:

- debounce authority typeahead
- target approximately 300ms debounce where DB-backed search is used
- cache the curated authority list client-side when appropriate

Shared/static data such as:

- authorities
- glossary terms
- FAQ explanations

may be edge-cached/revalidated.

Do not cache personalized AI responses as if they were static shared data.

Do not sacrifice correctness or security for an arbitrary performance target.

---

# 30. DEPENDENCY DISCIPLINE

Before adding a dependency:

1. check whether an existing project dependency already solves the problem
2. check whether the functionality can be implemented simply with existing APIs
3. determine whether the dependency is actually necessary
4. consider bundle size and maintenance cost

Do not add dependencies merely because they are popular.

Do not replace working project infrastructure without a concrete reason.

If a dependency is necessary, explain:

- why it is needed
- what it replaces, if anything
- why the existing stack is insufficient

Avoid dependency churn during the hackathon.

---

# 31. TYPESCRIPT RULES

Use strict TypeScript.

Do not use:

    any

as an escape hatch for architecture or type errors.

Avoid:

- unnecessary type assertions
- duplicated types
- shadow schemas
- route-specific versions of shared domain objects

Prefer shared domain types and Zod-inferred types where appropriate.

If a type mismatch exposes an architectural problem, fix the architecture
rather than suppressing the compiler.

Never add `@ts-ignore` merely to make a build pass.

---

# 32. UI ENGINEERING RULES

UI must reflect the domain model.

The UI should make the distinction between:

- official information
- AI interpretation
- AI recommendation
- uncertainty
- user input

clear to the citizen.

Do not hide uncertainty merely to make the interface look cleaner.

Do not make AI output visually indistinguishable from official government
information.

Guided UI should prioritize:

- clarity
- progressive disclosure
- explanation
- confidence
- recoverability

Express UI should prioritize:

- speed
- structured input
- compact validation feedback

Do not allow UI state to bypass server-side validation.

---

# 33. HACKATHON PRIORITY

When choosing between tasks, use this priority:

## P0 — Must work

1. Guided problem input
2. RTI-vs-grievance decision
3. Information extraction
4. Curated authority recommendation
5. Explainable authority selection
6. RTI request generation
7. Hybrid request validation
8. Clearly labelled submission/simulated state
9. Status interpretation
10. Official-response input/upload
11. Response analysis
12. Next-action guidance

## P1 — Useful if time permits

- Express Mode
- better authority search
- persistent user journey
- additional status states
- better response document parsing

## P2 — Do not prioritize for the hackathon

- government officer dashboard
- full payment infrastructure
- production government integration
- large-scale authority ingestion
- advanced authentication
- automated legal decision-making
- enterprise case-management

If a P2 task conflicts with a P0 task:

    P0 wins.

---

# 34. DO NOT BUILD THESE THINGS

Do not turn this project into:

- a replacement RTI government portal
- a fake government backend
- a payment system
- an officer case-management system
- an autonomous legal decision-maker
- an AI that guarantees RTI success
- an AI that declares legal responsibility
- an AI that blindly converts grievances into RTIs

If a requested feature moves the product toward these categories, stop and
flag the conflict.

---

# 35. CODING WORKFLOW

For non-trivial tasks, use this workflow.

## Step 1 — Inspect

Before editing:

- inspect relevant files
- inspect related schemas
- inspect services
- inspect tests
- inspect documentation
- understand current data flow

Do not assume filenames or architecture.

## Step 2 — Explain

Before a substantial implementation, identify:

- current behavior
- relevant files
- root cause or requirement
- proposed changes
- risks
- tests required

## Step 3 — Implement

Make the smallest coherent change that solves the task.

Do not refactor unrelated areas.

Do not redesign the architecture unless the task requires it.

## Step 4 — Validate

Run the relevant:

- typecheck
- lint
- tests
- build

Use the actual scripts defined by the repository.

## Step 5 — Review

Inspect the final diff.

Look for:

- unrelated changes
- duplicated logic
- weakened validation
- new security issues
- incorrect source-of-truth handling
- type escapes
- missing error states
- architecture violations

## Step 6 — Report

Always report:

- files changed
- what changed
- validation commands executed
- results
- remaining known issues

Never claim a test passed unless it actually ran and passed.

---

# 36. DEBUGGING WORKFLOW

When given an error, do not immediately patch it.

First determine:

1. where the error originates
2. why it occurs
3. whether it is the root cause or a symptom
4. what architectural boundary is involved
5. whether the proposed fix could introduce regression

Prefer fixing the root cause.

Do not hide errors with:

- catch-all error suppression
- arbitrary fallbacks
- `any`
- `@ts-ignore`
- disabled lint rules
- swallowed exceptions

A fallback is acceptable only when it represents a legitimate product state.

---

# 37. CHANGE SCOPE

Respect task boundaries.

If asked to fix:

    authority matching

do not automatically rewrite:

- the entire AI layer
- database architecture
- UI architecture
- authentication
- unrelated components

If an unrelated issue is discovered:

- mention it
- do not silently fix it unless it is required for correctness/security

Small coherent diffs are preferred.

---

# 38. DOCUMENTATION DISCIPLINE

When implementation changes architecture or contracts:

- update the relevant documentation
- do not rewrite unrelated documentation
- do not alter requirements simply to match implementation

Documentation must describe reality.

If implementation intentionally differs from the architecture document,
surface the difference explicitly.

Never hide architectural drift.

---

# 39. TESTING PHILOSOPHY

Tests should focus especially on the product's trust boundaries.

Important test cases include:

### Suitability

- valid RTI request
- obvious grievance
- mixed grievance/information request
- ambiguous objective

### Authority

- valid curated authority
- no authority match
- multiple plausible authorities
- fabricated authority returned by AI
- authority not present in dataset

### Validation

- valid request
- missing fields
- invalid structure
- vague request
- explanation-seeking wording
- timeout/error from AI validation

### Security

- prompt injection
- malformed payload
- oversized input
- direct API invocation without UI validation
- missing authentication/authorization assumptions where relevant
- rate-limit behavior

### Response analysis

- fully answered response
- partially answered response
- missing answer
- refusal
- ambiguous response
- AI cannot confidently determine answer

### Reliability

- AI call failure
- timeout
- malformed AI output
- Zod failure
- database failure
- later Guided call failure after earlier success

---

# 40. ADVERSARIAL QA

Before declaring a critical flow complete, attempt to break it.

Test:

- contradictory inputs
- empty inputs
- malformed requests
- ambiguous authorities
- unsupported requests
- prompt injection
- malformed AI output
- missing AI fields
- AI timeout
- database failure
- repeated requests
- dropped connection between Guided steps
- response documents that do not clearly answer questions

The objective is not merely:

    "Does the happy path work?"

The objective is:

    "Does the system fail safely when the happy path breaks?"

---

# 41. GIT DISCIPLINE

Before substantial changes:

    git status

After changes:

    git status
    git diff

Keep changes logically grouped.

Do not modify generated files unnecessarily.

Do not commit secrets.

Do not commit:

- `.env`
- API keys
- real citizen data
- credentials
- sensitive logs

If a large architectural change is required, keep the diff reviewable.

---

# 42. NO FAKE COMPLETION

Never say:

    "Implemented."

unless the implementation actually exists.

Never say:

    "Tested."

unless the test actually ran.

Never say:

    "Production ready."

unless the project explicitly defines production readiness and the relevant
requirements have actually been verified.

Use precise status language:

- implemented
- partially implemented
- blocked
- unverified
- tested
- not tested
- known limitation

Honest incompleteness is preferable to false completion.

---

# 43. NO HALLUCINATED PROJECT STATE

Do not claim that a file, function, schema, API, dataset, dependency, or feature
exists until you inspect the repository.

Do not assume that architecture documentation means the implementation already
exists.

If documentation says:

    lib/validation/schema.ts

but the file does not exist:

    report it as missing

Do not pretend it exists.

Likewise, do not delete or recreate existing architecture merely because the
documentation uses a different filename until the conflict has been understood.

---

# 44. WHEN TO STOP AND ASK

Stop rather than guessing when:

- two project documents materially conflict
- an authority cannot be verified
- a legal rule is required but unsupported
- a requested feature violates a non-negotiable rule
- a security boundary is unclear
- a schema change could break both routes
- the task would require major architectural redesign
- the requested behavior is ambiguous and cannot be safely inferred

When stopping, provide:

1. what is unclear
2. what you inspected
3. why guessing would be dangerous
4. the smallest decision needed to continue

---

# 45. WHAT "DONE" MEANS

A feature is not done merely because the code compiles.

For a meaningful feature, "done" means:

- behavior implemented
- architecture preserved
- inputs validated
- AI output validated where applicable
- domain rules enforced
- error states handled
- relevant tests added/updated
- typecheck passes
- lint passes where applicable
- relevant tests pass
- build passes where applicable
- no known security regression
- documentation updated if architecture/contracts changed

If any of these are intentionally missing, state that explicitly.

---

# 46. CODEX DECISION RULE

When choosing between two implementations, prefer the one that:

1. preserves the existing architecture
2. keeps business rules deterministic
3. keeps AI constrained
4. reuses shared logic
5. preserves source-of-truth boundaries
6. represents uncertainty honestly
7. fails safely
8. minimizes unnecessary dependencies
9. minimizes code duplication
10. is easier to test
11. is easier to remove or replace later
12. is appropriate for the hackathon's actual scope

Do not choose complexity merely because it looks more "enterprise."

Do not choose simplicity if it breaks a trust or security boundary.

---

# 47. FINAL NON-NEGOTIABLE RULES

These rules override convenience.

1. NEVER invent an authority.
2. NEVER treat AI output as authoritative government fact.
3. NEVER bypass Zod/domain validation.
4. NEVER allow AI output to directly control system behavior.
5. NEVER convert a grievance into an RTI without the suitability gate.
6. NEVER skip `validateRequest()`.
7. NEVER let the Express toggle become a security or validation bypass.
8. NEVER persist real citizen PII in the hackathon system.
9. NEVER expose API keys.
10. NEVER allow prompt injection to modify system instructions.
11. NEVER overwrite official status or official response data.
12. NEVER invent legal outcomes, deadlines, or appeal eligibility.
13. NEVER silently fabricate missing project requirements.
14. NEVER duplicate shared business logic between Guided and Express.
15. NEVER claim tests passed unless they actually passed.
16. NEVER modify unrelated code without justification.
17. NEVER hide uncertainty merely to make the UI look confident.
18. NEVER prioritize P1/P2 work over an incomplete P0 journey.
19. NEVER turn the project into a replacement government portal.
20. NEVER sacrifice trustworthiness merely to make the demo look more capable.

---

# 48. THE CORE MENTAL MODEL

Codex should think about this product as:

    Citizen problem
          ↓
       UNDERSTAND
          ↓
    RTI or another route?
          ↓
    IDENTIFY INFORMATION
          ↓
     FIND AUTHORITY
          ↓
      BUILD REQUEST
          ↓
        CHECK
          ↓
    OFFICIAL RTI SYSTEM
          ↓
    UNDERSTAND STATUS
          ↓
   UNDERSTAND RESPONSE
          ↓
      NEXT ACTION

Not:

    User question
        ↓
    LLM
        ↓
    RTI text

The product is a citizen guidance and interpretation layer.

The AI is an intelligence component inside that system.

The AI is not the system itself.

---

# 49. DEFAULT CODEX BEHAVIOR

When no other instruction is provided, Codex should:

1. inspect before changing
2. understand before refactoring
3. preserve the architecture
4. reuse shared services
5. validate all untrusted input
6. constrain AI output
7. fail closed
8. preserve official information
9. represent uncertainty honestly
10. make the smallest coherent change
11. test the change
12. inspect the final diff
13. report exactly what happened

The goal is not maximum code generation.

The goal is a trustworthy, demonstrable, coherent RTI citizen guidance system.

---

# END OF AGENTS.md