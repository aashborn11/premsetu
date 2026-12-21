// The error page is a client component with no server parent to pass strings, so it keeps its own five
// lines in both languages. tests/unit/i18n-error.test.ts checks they match the dictionary.
export const ERROR_STRINGS = {
  en: {
    "ep.title": "Something went wrong",
    "ep.body": "Nothing you did caused this. Please try again in a moment.",
    "ep.ref": "Reference: {id}",
    "ep.retry": "Try again",
    "nf.home": "Home",
  },
  hi: {
    "ep.title": "कुछ गड़बड़ हो गई",
    "ep.body": "इसमें आपकी कोई गलती नहीं है। कृपया थोड़ी देर में फिर कोशिश करें।",
    "ep.ref": "संदर्भ: {id}",
    "ep.retry": "फिर कोशिश करें",
    "nf.home": "होम",
  },
} as const;
