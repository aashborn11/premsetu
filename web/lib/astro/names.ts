import type { Body } from "./ephem";
import type { Koota } from "./koota";

type Pair = [en: string, hi: string];
const pick = (p: Pair, lang: string) => (lang === "hi" ? p[1] : p[0]);

const SIGNS: Pair[] = [
  ["Mesha (Aries)", "मेष"], ["Vrishabha (Taurus)", "वृषभ"], ["Mithuna (Gemini)", "मिथुन"], ["Karka (Cancer)", "कर्क"],
  ["Simha (Leo)", "सिंह"], ["Kanya (Virgo)", "कन्या"], ["Tula (Libra)", "तुला"], ["Vrishchika (Scorpio)", "वृश्चिक"],
  ["Dhanu (Sagittarius)", "धनु"], ["Makara (Capricorn)", "मकर"], ["Kumbha (Aquarius)", "कुंभ"], ["Meena (Pisces)", "मीन"],
];
const NAKSHATRAS: Pair[] = [
  ["Ashwini", "अश्विनी"], ["Bharani", "भरणी"], ["Krittika", "कृत्तिका"], ["Rohini", "रोहिणी"], ["Mrigashira", "मृगशिरा"],
  ["Ardra", "आर्द्रा"], ["Punarvasu", "पुनर्वसु"], ["Pushya", "पुष्य"], ["Ashlesha", "आश्लेषा"], ["Magha", "मघा"],
  ["Purva Phalguni", "पूर्वा फाल्गुनी"], ["Uttara Phalguni", "उत्तरा फाल्गुनी"], ["Hasta", "हस्त"], ["Chitra", "चित्रा"],
  ["Swati", "स्वाति"], ["Vishakha", "विशाखा"], ["Anuradha", "अनुराधा"], ["Jyeshtha", "ज्येष्ठा"], ["Mula", "मूल"],
  ["Purva Ashadha", "पूर्वाषाढ़ा"], ["Uttara Ashadha", "उत्तराषाढ़ा"], ["Shravana", "श्रवण"], ["Dhanishta", "धनिष्ठा"],
  ["Shatabhisha", "शतभिषा"], ["Purva Bhadrapada", "पूर्वा भाद्रपद"], ["Uttara Bhadrapada", "उत्तरा भाद्रपद"], ["Revati", "रेवती"],
];
const BODY: Record<Body, Pair> = {
  sun: ["Sun", "सूर्य"], moon: ["Moon", "चंद्र"], mars: ["Mars", "मंगल"], mercury: ["Mercury", "बुध"], jupiter: ["Jupiter", "गुरु"],
  venus: ["Venus", "शुक्र"], saturn: ["Saturn", "शनि"], rahu: ["Rahu", "राहु"], ketu: ["Ketu", "केतु"],
};
/** Two-letter marks for the chart drawing. */
export const BODY_SHORT: Record<Body, Pair> = {
  sun: ["Su", "सू"], moon: ["Mo", "चं"], mars: ["Ma", "मं"], mercury: ["Me", "बु"], jupiter: ["Ju", "गु"],
  venus: ["Ve", "शु"], saturn: ["Sa", "श"], rahu: ["Ra", "रा"], ketu: ["Ke", "के"],
};
const KOOTA: Record<Koota["key"], [Pair, Pair]> = {
  varna: [["Varna", "वर्ण"], ["Work and outlook", "काम और सोच"]],
  vashya: [["Vashya", "वश्य"], ["Pull towards each other", "आपसी आकर्षण"]],
  tara: [["Tara", "तारा"], ["Health and luck together", "साथ में सेहत और भाग्य"]],
  yoni: [["Yoni", "योनि"], ["Closeness and nature", "स्वभाव और नज़दीकी"]],
  maitri: [["Graha Maitri", "ग्रह मैत्री"], ["Friendship of minds", "मन की दोस्ती"]],
  gana: [["Gana", "गण"], ["Temperament", "स्वभाव"]],
  bhakoot: [["Bhakoot", "भकूट"], ["Family life and wealth", "पारिवारिक जीवन और धन"]],
  nadi: [["Nadi", "नाड़ी"], ["Health and children", "सेहत और संतान"]],
};
const GANA: Pair[] = [["Deva", "देव"], ["Manushya", "मनुष्य"], ["Rakshasa", "राक्षस"]];
const NADI: Pair[] = [["Adi", "आदि"], ["Madhya", "मध्य"], ["Antya", "अंत्य"]];

export const signName = (i: number, lang: string) => pick(SIGNS[i]!, lang);
export const nakshatraName = (i: number, lang: string) => pick(NAKSHATRAS[i]!, lang);
export const bodyName = (b: Body, lang: string) => pick(BODY[b], lang);
export const bodyShort = (b: Body, lang: string) => pick(BODY_SHORT[b], lang);
export const kootaName = (k: Koota["key"], lang: string) => pick(KOOTA[k][0], lang);
export const kootaMeaning = (k: Koota["key"], lang: string) => pick(KOOTA[k][1], lang);
export const ganaName = (i: number, lang: string) => pick(GANA[i]!, lang);
export const nadiName = (i: number, lang: string) => pick(NADI[i]!, lang);
/** English names only, for the AI prompt. */
export const SIGN_EN = SIGNS.map((s) => s[0]);
export const NAK_EN = NAKSHATRAS.map((s) => s[0]);
