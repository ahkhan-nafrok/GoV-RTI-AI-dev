/**
 * Centralized citizen-facing copy for the Guided route.
 *
 * Rule for every Guided stage component: no literal citizen-facing
 * string in JSX. Everything pulls from this file. This is what makes a
 * jargon audit a structural constraint instead of a one-time pass, and
 * what makes a future translation (e.g. Hindi) a new file instead of a
 * rewrite of every component.
 *
 * Nothing in here mentions: suitability, deterministic, candidate,
 * journeyId, handoff, schema, validation, AI call, endpoint, or any
 * other engineering noun. If you're about to add one, it belongs in a
 * code comment, not a copy string.
 */

export const guidedCopy = {
  shared: {
    reassuranceBanner:
      "Nothing is submitted anywhere until you review and approve it.",
    genericError:
      "We couldn't work this out confidently. You can try again, or come back to this later — nothing you've entered is lost.",
    retry: "Try again",
    continue: "Continue",
    back: "Back",
  },

  intake: {
    heading: "Tell us what happened",
    subheading:
      "Describe the situation in your own words — what happened, and what you're trying to find out.",
    placeholder:
      "Example: I applied for a passport 45 days ago and I want to know what's happening with it.",
    ctaPrimary: "Continue",
    loadingLabel: "Understanding your situation…",
  },

  suitability: {
    reflectingHeading: "Here's what we understood",
    fitHeading: "This looks like something an information request can help with",
    fitBody:
      "Based on what you described, you can ask for specific records that a government office holds — not a promise of action, but a clear picture of what's on file.",
    notFitHeading: "This needs a different kind of help",
    notFitBody:
      "What you're describing is best solved by direct action, not by asking for records. Here's a channel that can actually act on it:",
    continueToInfoNeeds: "See what information you can ask for",
  },

  grievanceRedirect: {
    heading: "Here's where this actually goes",
    subheading:
      "An information request only gets you records — it can't make anything happen. The channel below is built to act on this directly.",
    whereToGoLabel: "What to do",
    visitLinkLabel: "Open this channel",
    narrowerOfferHeading: "Still want related records?",
    narrowerOfferBody:
      "If part of what you want is still a record — like a status update or a copy of a decision — you can continue with a narrower request for that instead.",
    narrowerOfferCta: "Continue with a narrower request",
    returnHome: "Return home",
  },

  authority: {
    heading: "Who holds this information",
    singleMatchBody:
      "Based on what you're asking about, this is the office that's most likely to hold it.",
    multiMatchHeading: "Choose the office that best matches your situation",
    multiMatchBody:
      "More than one office could plausibly hold this information. Pick the one that best fits — you can see why each was suggested below.",
    noMatchHeading: "We couldn't confidently identify the right office",
    noMatchBody:
      "Rather than guess, we're stopping here. Our support team can help you figure out where to direct this.",
    noMatchCta: "Get help",
    browseHeading: "Or choose the office yourself",
    browseBody:
      "You can search our directory of central government offices and pick the one that best fits your situation. This isn't an AI guess — it's your own choice from the same curated list.",
    searchPlaceholder: "Search by department, ministry, or topic",
    searchEmpty: "No offices match that search — try a broader term.",
    manualPickReason: "You chose this office yourself from the directory.",
    reasonLabel: "Why this office",
    confidenceHigh: "Strong match",
    confidenceMedium: "Possible match",
    confidenceLow: "Uncertain match",
    ctaPrimary: "Use this office and draft my request",
  },

  draftAndCheck: {
    heading: "Your request, in your words",
    subheading:
      "These are the specific questions we've drafted based on your situation. You can edit any of them — we'll re-check automatically.",
    editHint: "Tap any question to edit it.",
    checkingLabel: "Checking your latest edit…",
    readyBanner: "This looks ready to submit.",
    notReadyBanner:
      "A couple of questions need a small fix before this is ready — see the notes below.",
    // Shown when validation fails with zero per-question issues — i.e.
    // the set as a whole reads as a complaint rather than an
    // information request. The per-question banner above would be
    // misleading here since there's nothing specific to click on.
    notReadyIntentBanner:
      "As a set, these read more like a complaint than a request for records. Try rephrasing to ask for something recorded — a status, a date, or a copy of a decision.",
    useSuggestion: "Use this wording",
    ctaPrimary: "Continue",
  },

  handoff: {
    heading: "Ready to file",
    demoNoticeHeading: "This is a demo record",
    demoNoticeBody:
      "Nothing has actually been submitted to the Government of India. For a real filing, use the official RTI Online portal below.",
    registrationLabel: "Reference number",
    officialCta: "Continue to the official RTI Online portal",
    optionalStatusCta: "See how status updates would be explained",
    optionalResponseCta: "See how a response would be analyzed",
  },

  recovery: {
    heading: "Let's start again",
    body: "We lost track of where you were in this request. Nothing has been submitted — you can start fresh right away.",
    cta: "Start again",
  },

  statusResponse: {
    statusHeading: "What this status means",
    responseHeading: "What this response covers",
    perQuestionHeading: "Question by question",
    nextActionHeading: "What to do next",
  },
} as const;

export type GuidedCopy = typeof guidedCopy;