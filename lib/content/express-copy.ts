/**
 * Express copy. Deliberately terse — no reassurance banners, no
 * "here's what we understood" framing. Express is for someone who
 * already knows RTI; the tone should read as a filing tool, not a
 * guided conversation. Compare against guided-copy.ts if you want to
 * see the contrast made explicit.
 */
export const expressCopy = {
  entry: {
    heading: "Express Filing",
    subheading: "Pick the authority yourself, write your own request, file it your way.",
    ctaPrimary: "Start draft",
    demoHeading: "Or start from a template",
    demoSubheading: "Pre-fills a draft you can still edit before running the check.",
  },
  draft: {
    heading: "Authority & Request",
    subheading: "Manual authority selection. Write your own questions — nothing is drafted for you.",
    authorityLabel: "Authority",
    questionsLabel: "Questions",
    addQuestion: "Add question",
    removeQuestion: "Remove",
    lastSavedPrefix: "Saved",
    saving: "Saving…",
    ctaPrimary: "Run check",
  },
  check: {
    heading: "Authority Check",
    matchGoodLabel: "Plausible match — proceed",
    matchBadLabel: "May not be the right authority",
    useSuggested: "Use suggested authority",
    keepMine: "Keep my selection",
    keptLabel: "Kept — you can proceed",
    backToDraft: "Back",
    ctaPrimary: "Continue to filing",
  },
  file: {
    heading: "Applicant Details",
    filingWithLabel: "Filing with",
    haveReadyLabel: "Have ready",
    nameLabel: "Applicant Name",
    addressLabel: "Address",
    bplLabel: "Below Poverty Line?",
    bplNote: "Fee waived — attach your BPL certificate below.",
    attachmentsLabel: "Attachments",
    attachmentsNote: "PDF, JPG, or PNG. Demo — not actually uploaded.",
    ctaBpl: "Submit application",
    ctaFee: "Continue to payment",
  },
  payment: {
    heading: "Payment",
    demoNotice: "Demo only — no real payment is processed.",
    feeLabel: "RTI fee",
    ctaPrimary: "Make Payment",
  },
  confirmation: {
    heading: "Filed",
    demoNotice: "Demo record — nothing was actually submitted to the Government of India.",
    registrationLabel: "Reference number",
    trackStatus: "Track Status",
    home: "Home",
  },
} as const;