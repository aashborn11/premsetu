// Mother tongues, as suggestions while typing and to show them in Hindi. The field stays free text (India has
// many more languages than any list), so anything not here is kept and shown as written.
// [stored name, Hindi name, other spellings people type]
const LIST: readonly (readonly [string, string, ...string[]])[] = [
  ["Hindi", "हिन्दी", "हिंदी"], ["Assamese", "असमिया"], ["Awadhi", "अवधी"], ["Bengali", "बांग्ला", "bangla", "बंगाली"], ["Bhojpuri", "भोजपुरी"],
  ["Bundeli", "बुंदेली", "bundelkhandi"], ["Chhattisgarhi", "छत्तीसगढ़ी", "chattisgarhi"], ["Dogri", "डोगरी"], ["English", "अंग्रेज़ी"], ["Garhwali", "गढ़वाली", "gadhwali"],
  ["Gujarati", "गुजराती", "gujrati"], ["Haryanvi", "हरियाणवी"], ["Himachali", "हिमाचली"], ["Kannada", "कन्नड़"], ["Kashmiri", "कश्मीरी"],
  ["Khasi", "खासी"], ["Konkani", "कोंकणी"], ["Kumaoni", "कुमाऊँनी", "kumauni"], ["Kutchi", "कच्छी", "kachchhi"], ["Magahi", "मगही"],
  ["Maithili", "मैथिली"], ["Malayalam", "मलयालम"], ["Manipuri", "मणिपुरी", "meitei"], ["Marathi", "मराठी"], ["Marwari", "मारवाड़ी"],
  ["Mizo", "मिज़ो"], ["Nepali", "नेपाली"], ["Odia", "ओड़िया", "oriya", "उड़िया"], ["Punjabi", "पंजाबी", "panjabi"], ["Rajasthani", "राजस्थानी"],
  ["Santali", "संताली", "santhali"], ["Sindhi", "सिंधी"], ["Tamil", "तमिल"], ["Telugu", "तेलुगु"], ["Tulu", "तुलु"], ["Urdu", "उर्दू"],
];

export const TONGUES = LIST.map(([en]) => en);
const FIND = new Map(LIST.flatMap(([en, hi, ...more]) => [en.toLowerCase(), hi, ...more].map((k) => [k.normalize("NFC"), [en, hi] as const])));
const known = (word: string) => FIND.get(word.trim().toLowerCase().normalize("NFC"));
const each = (text: string, f: (word: string) => string) => text.split(/(\s*(?:,|\/|&|\band\b|और)\s*)/i).map((w, i) => (i % 2 ? w : f(w))).join("");

/** One spelling for storing and searching: "हिंदी", "hindi " and "HINDI" are all "Hindi". Unknown words stay as typed. */
export function cleanTongue(text: string): string {
  return each(text.trim(), (w) => known(w)?.[0] ?? w);
}

/** The name in the reader's language: "Gujarati" / "गुजराती". */
export function tongueText(lang: string, text: string | null | undefined): string | null {
  if (!text) return null;
  return lang === "hi" ? each(text, (w) => known(w)?.[1] ?? w) : text;
}
