/**
 * lib/i18n/translations.ts
 *
 * Lightweight, client-side, no routing — per product decision. This is
 * NOT a general i18n framework: it's a plain dictionary scoped to the
 * homepage hero + query card only. If more of the site needs
 * translation later, this file grows; it does not need to be replaced
 * with next-intl unless you decide you want locale-prefixed routes.
 *
 * Kannada/Hindi glyphs render through --font-noto-devanagari /
 * --font-noto-kannada, already wired into the Rich-mode body font
 * stack in globals.css — no font changes needed here.
 *
 * IMPORTANT: hi/kn strings below are AI-translated, not reviewed by a
 * native speaker. Get them checked before this ships — RTI guidance is
 * civic/legal-adjacent content where a wrong word matters.
 */

export type Lang = "en" | "hi" | "kn";

export const LANGUAGES: { code: Lang; label: string }[] = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "kn", label: "ಕನ್ನಡ" },
];

export const translations = {
  en: {
    hero: {
      eyebrow: "Right to Information",
      title: "Know what information you can ask for.",
      subtitle:
        "We help you understand who to ask, what you can ask for, and how to draft your RTI request the right way.",
      trustLine: "Guidance in simple language. Built for every Indian citizen.",
    },
    queryCard: {
      heading: "What information are you looking for?",
      subheading: "Describe your issue in your own words, or pick an example below.",
      placeholder:
        "Example: I want to know why the road in my area has not been repaired even though the work was approved last year…",
      ctaButton: "Get RTI Guidance",
      notSure: "Not sure what to ask?",
      categories: [
        {
          title: "Roads & Infrastructure",
          example: "How much money was spent on road repairs in my area?",
        },
        {
          title: "Pension & Benefits",
          example: "Why is my pension application still pending?",
        },
        {
          title: "Education",
          example: "How much funding did my local school receive last year?",
        },
        {
          title: "Water & Sanitation",
          example: "Who is responsible for water supply in my locality?",
        },
        {
          title: "Public Services",
          example: "How can I get records of birth/death registrations?",
        },
        {
          title: "Other Issues",
          example: "I have another issue not listed here.",
        },
      ],
    },
  },
  hi: {
    hero: {
      eyebrow: "सूचना का अधिकार",
      title: "जानें आप किस जानकारी के लिए आवेदन कर सकते हैं।",
      subtitle:
        "हम आपकी मदद करते हैं यह समझने में कि किससे पूछें, क्या पूछ सकते हैं, और अपना RTI आवेदन सही तरीके से कैसे लिखें।",
      trustLine: "सरल भाषा में मार्गदर्शन। हर भारतीय नागरिक के लिए।",
    },
    queryCard: {
      heading: "आप कौन सी जानकारी खोज रहे हैं?",
      subheading: "अपनी समस्या अपने शब्दों में बताएं, या नीचे दिए गए उदाहरण में से कोई एक चुनें।",
      placeholder:
        "उदाहरण: मैं जानना चाहता हूँ कि मेरे क्षेत्र की सड़क की मरम्मत क्यों नहीं हुई, जबकि पिछले साल इसे मंज़ूरी मिल चुकी थी…",
      ctaButton: "RTI मार्गदर्शन प्राप्त करें",
      notSure: "समझ नहीं आ रहा क्या पूछें?",
      categories: [
        {
          title: "सड़क एवं अवसंरचना",
          example: "मेरे क्षेत्र में सड़क मरम्मत पर कितना पैसा खर्च हुआ?",
        },
        {
          title: "पेंशन एवं लाभ",
          example: "मेरी पेंशन आवेदन अभी भी लंबित क्यों है?",
        },
        {
          title: "शिक्षा",
          example: "मेरे स्थानीय स्कूल को पिछले साल कितनी फंडिंग मिली?",
        },
        {
          title: "जल एवं स्वच्छता",
          example: "मेरे इलाके में जल आपूर्ति की ज़िम्मेदारी किसकी है?",
        },
        {
          title: "सार्वजनिक सेवाएं",
          example: "जन्म/मृत्यु पंजीकरण के रिकॉर्ड मुझे कैसे मिल सकते हैं?",
        },
        {
          title: "अन्य मुद्दे",
          example: "मेरी समस्या यहां सूचीबद्ध नहीं है।",
        },
      ],
    },
  },
  kn: {
    hero: {
      eyebrow: "ಮಾಹಿತಿ ಹಕ್ಕು",
      title: "ನೀವು ಯಾವ ಮಾಹಿತಿಯನ್ನು ಕೇಳಬಹುದು ಎಂಬುದನ್ನು ತಿಳಿಯಿರಿ.",
      subtitle:
        "ಯಾರನ್ನು ಕೇಳಬೇಕು, ಏನನ್ನು ಕೇಳಬಹುದು ಮತ್ತು ನಿಮ್ಮ RTI ಮನವಿಯನ್ನು ಸರಿಯಾದ ರೀತಿಯಲ್ಲಿ ಹೇಗೆ ಬರೆಯಬೇಕು ಎಂಬುದನ್ನು ಅರ್ಥಮಾಡಿಕೊಳ್ಳಲು ನಾವು ಸಹಾಯ ಮಾಡುತ್ತೇವೆ.",
      trustLine: "ಸರಳ ಭಾಷೆಯಲ್ಲಿ ಮಾರ್ಗದರ್ಶನ. ಪ್ರತಿಯೊಬ್ಬ ಭಾರತೀಯ ಪ್ರಜೆಗಾಗಿ.",
    },
    queryCard: {
      heading: "ನೀವು ಯಾವ ಮಾಹಿತಿಯನ್ನು ಹುಡುಕುತ್ತಿದ್ದೀರಿ?",
      subheading: "ನಿಮ್ಮ ಸಮಸ್ಯೆಯನ್ನು ನಿಮ್ಮ ಸ್ವಂತ ಮಾತುಗಳಲ್ಲಿ ವಿವರಿಸಿ, ಅಥವಾ ಕೆಳಗಿನ ಉದಾಹರಣೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ.",
      placeholder:
        "ಉದಾಹರಣೆ: ಕಳೆದ ವರ್ಷ ಅನುಮೋದನೆ ಸಿಕ್ಕಿದ್ದರೂ ನನ್ನ ಪ್ರದೇಶದ ರಸ್ತೆ ಏಕೆ ದುರಸ್ತಿಯಾಗಿಲ್ಲ ಎಂದು ತಿಳಿಯಬೇಕಿದೆ…",
      ctaButton: "RTI ಮಾರ್ಗದರ್ಶನ ಪಡೆಯಿರಿ",
      notSure: "ಏನು ಕೇಳಬೇಕೆಂದು ಗೊತ್ತಿಲ್ಲವೇ?",
      categories: [
        {
          title: "ರಸ್ತೆಗಳು ಮತ್ತು ಮೂಲಸೌಕರ್ಯ",
          example: "ನನ್ನ ಪ್ರದೇಶದ ರಸ್ತೆ ದುರಸ್ತಿಗೆ ಎಷ್ಟು ಹಣ ಖರ್ಚಾಗಿದೆ?",
        },
        {
          title: "ಪಿಂಚಣಿ ಮತ್ತು ಸೌಲಭ್ಯಗಳು",
          example: "ನನ್ನ ಪಿಂಚಣಿ ಅರ್ಜಿ ಇನ್ನೂ ಏಕೆ ಬಾಕಿ ಇದೆ?",
        },
        {
          title: "ಶಿಕ್ಷಣ",
          example: "ಕಳೆದ ವರ್ಷ ನನ್ನ ಸ್ಥಳೀಯ ಶಾಲೆಗೆ ಎಷ್ಟು ಅನುದಾನ ಸಿಕ್ಕಿತು?",
        },
        {
          title: "ನೀರು ಮತ್ತು ನೈರ್ಮಲ್ಯ",
          example: "ನನ್ನ ಪ್ರದೇಶದಲ್ಲಿ ನೀರು ಸರಬರಾಜಿಗೆ ಯಾರು ಜವಾಬ್ದಾರರು?",
        },
        {
          title: "ಸಾರ್ವಜನಿಕ ಸೇವೆಗಳು",
          example: "ಜನನ/ಮರಣ ನೋಂದಣಿ ದಾಖಲೆಗಳನ್ನು ನಾನು ಹೇಗೆ ಪಡೆಯಬಹುದು?",
        },
        {
          title: "ಇತರ ಸಮಸ್ಯೆಗಳು",
          example: "ಇಲ್ಲಿ ಪಟ್ಟಿ ಮಾಡದ ಇನ್ನೊಂದು ಸಮಸ್ಯೆ ನನಗಿದೆ.",
        },
      ],
    },
  },
} as const;