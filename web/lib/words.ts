// Cities and kinds of work: suggestions while typing, one spelling in the database, and Hindi on Hindi pages.
// Both fields stay free text, so anything not listed is kept and shown as written. Server side only: the edit
// form gets the two lists of names as props, so browsers do not download the Hindi or the coordinates.
import { CITIES } from "./astro/cities";
import { stateLabel } from "./fields";
import { STATE_OF } from "./city-state";

type Lang = "en" | "hi";
const key = (s: string) => s.trim().toLowerCase().normalize("NFC").replace(/[\s.-]+/g, " ");

const CITY = new Map<string, readonly [string, string]>();
for (const c of CITIES) for (const k of [c.name, c.hi, c.id]) CITY.set(key(k), [c.name, c.hi]);
for (const [old, now] of [["bangalore", "Bengaluru"], ["gurgaon", "Gurugram"], ["bombay", "Mumbai"], ["calcutta", "Kolkata"], ["madras", "Chennai"], ["new delhi", "Delhi"],
  ["banaras", "Varanasi"], ["benares", "Varanasi"], ["trivandrum", "Thiruvananthapuram"], ["baroda", "Vadodara"], ["mysore", "Mysuru"], ["cochin", "Kochi"], ["vizag", "Visakhapatnam"]] as const) {
  const c = CITY.get(key(now));
  if (c && !CITY.has(old)) CITY.set(old, c);
}
export const CITY_NAMES = CITIES.map((c) => c.name).sort();

/** "bangalore" and "बेंगलुरु" are both stored as "Bengaluru". Unknown towns stay as typed. */
export const cleanCity = (s: string) => CITY.get(key(s))?.[0] ?? s.trim();
export const cityText = (lang: Lang, s: string | null | undefined) => (s && lang === "hi" ? CITY.get(key(s))?.[1] ?? s : s ?? null);

/** The state of a town we know ("bangalore" → "Karnataka"), or null. */
export const stateOf = (city: string | null | undefined): string | null => (city ? STATE_OF[cleanCity(city).toLowerCase()] ?? null : null);
/** For the form: every way of writing a town we know, with its state. */
export const CITY_STATES: Record<string, string> = Object.fromEntries([...CITY].flatMap(([k, [en]]) => (STATE_OF[en.toLowerCase()] ? [[k, STATE_OF[en.toLowerCase()]!]] : [])));

/** A city or a state on its own ("Both in पुणे"). */
export const placeName = (lang: Lang, s: string) => (CITY.has(key(s)) ? cityText(lang, s)! : stateLabel(lang, s));

/** "Pune, Maharashtra" / "पुणे, महाराष्ट्र"; just "Chandigarh" or "Delhi" when the city and the state have the same name. */
export function placeText(city?: string | null, state?: string | null, lang: Lang = "en"): string {
  const c = city?.trim() || "", s = state?.trim() || "";
  if (c && s && c.toLowerCase() === s.toLowerCase()) return cityText(lang, c)!;
  return [cityText(lang, c), s ? stateLabel(lang, s) : ""].filter(Boolean).join(", ");
}

const WORK: readonly (readonly [string, string])[] = [
  ["Accountant", "अकाउंटेंट"], ["Actor", "अभिनेता"], ["Advocate", "अधिवक्ता"], ["Architect", "आर्किटेक्ट"], ["Army officer", "सेना अधिकारी"], ["Artist", "कलाकार"],
  ["Bank manager", "बैंक मैनेजर"], ["Bank officer", "बैंक अधिकारी"], ["Beautician", "ब्यूटीशियन"], ["Business owner", "अपना व्यवसाय"], ["Runs a family business", "पारिवारिक व्यवसाय"],
  ["Chartered accountant", "चार्टर्ड अकाउंटेंट"], ["Chef", "शेफ़"], ["Civil engineer", "सिविल इंजीनियर"], ["Civil servant", "प्रशासनिक अधिकारी"], ["Clerk", "क्लर्क"], ["Consultant", "सलाहकार"],
  ["Data analyst", "डेटा एनालिस्ट"], ["Dentist", "दंत चिकित्सक"], ["Designer", "डिज़ाइनर"], ["Doctor", "डॉक्टर"], ["Driver", "ड्राइवर"], ["Electrician", "इलेक्ट्रीशियन"], ["Engineer", "इंजीनियर"],
  ["Farmer", "किसान"], ["Fashion designer", "फ़ैशन डिज़ाइनर"], ["Government employee", "सरकारी कर्मचारी"], ["Homemaker", "गृहिणी"], ["HR manager", "एचआर मैनेजर"], ["Journalist", "पत्रकार"],
  ["Lawyer", "वकील"], ["Lecturer", "व्याख्याता"], ["Manager", "मैनेजर"], ["Marketing manager", "मार्केटिंग मैनेजर"], ["Mechanical engineer", "मैकेनिकल इंजीनियर"], ["Musician", "संगीतकार"],
  ["Not working", "अभी काम नहीं"], ["Nurse", "नर्स"], ["Operations lead", "ऑपरेशंस लीड"], ["Pharmacist", "फ़ार्मासिस्ट"], ["Photographer", "फ़ोटोग्राफ़र"], ["Pilot", "पायलट"], ["Police officer", "पुलिस अधिकारी"],
  ["Product manager", "प्रोडक्ट मैनेजर"], ["Professor", "प्रोफ़ेसर"], ["Psychologist", "मनोवैज्ञानिक"], ["Railway employee", "रेलवे कर्मचारी"], ["Sales manager", "सेल्स मैनेजर"], ["School teacher", "स्कूल शिक्षक"],
  ["Scientist", "वैज्ञानिक"], ["Shop owner", "दुकानदार"], ["Social worker", "समाजसेवी"], ["Software engineer", "सॉफ़्टवेयर इंजीनियर"], ["Student", "विद्यार्थी"], ["Teacher", "शिक्षक"], ["Writer", "लेखक"],
  ["Textile designer", "टेक्सटाइल डिज़ाइनर"], ["Pastry chef", "पेस्ट्री शेफ़"], ["Human rights lawyer", "मानवाधिकार वकील"], ["Museum curator", "संग्रहालय क्यूरेटर"],
  ["Runs a homestay", "होमस्टे का काम"], ["Runs a stationery business", "स्टेशनरी का कारोबार"], ["Stationery business", "स्टेशनरी का कारोबार"],
  ["Runs the homestay", "होमस्टे का काम"], ["Diamond merchant", "हीरा व्यापारी"], ["Sugarcane farmer", "गन्ना किसान"], ["Bookseller", "पुस्तक विक्रेता"],
  ["Dance teacher", "नृत्य शिक्षक"], ["Singer", "गायक"], ["Retired professor", "सेवानिवृत्त प्रोफ़ेसर"], ["Retired army", "सेवानिवृत्त सैनिक"], ["Retired teacher", "सेवानिवृत्त शिक्षक"],
  ["Retired from the forest department", "वन विभाग से सेवानिवृत्त"],
  ["Runs a hardware shop", "हार्डवेयर की दुकान"], ["Retired bank officer", "सेवानिवृत्त बैंक अधिकारी"], ["Retired", "सेवानिवृत्त"],
];
const JOB = new Map(WORK.flatMap(([en, hi]) => [[key(en), [en, hi] as const], [key(hi), [en, hi] as const]]));
export const WORK_NAMES = WORK.map(([en]) => en).filter((x) => !/^(Actor|Runs (?!a family).*|Retired .*|Stationery business|Operations lead)$/.test(x)).sort();
/** "शिक्षक" and "teacher" are both stored as "Teacher". Anything not listed stays as typed. */
export const cleanWork = (s: string) => JOB.get(key(s))?.[0] ?? s.trim();
export const workText = (lang: Lang, s: string | null | undefined) => (s && lang === "hi" ? JOB.get(key(s))?.[1] ?? s : s ?? null);

// Communities as families write them, so a Hindi page reads in Hindi. Only names we are sure of; anything else stays as typed.
const COMMUNITY: readonly (readonly [string, string, ...string[]])[] = [
  ["Agarwal", "अग्रवाल", "Aggarwal", "Agrawal"], ["Ansari", "अंसारी"], ["Arora", "अरोड़ा"], ["Baniya", "बनिया", "Bania"], ["Bhumihar", "भूमिहार"], ["Brahmin", "ब्राह्मण"],
  ["Catholic", "कैथोलिक"], ["Digambar", "दिगंबर"], ["Ezhava", "एझवा"], ["Garhwali", "गढ़वाली"], ["Goyal", "गोयल"], ["Gujarati", "गुजराती"], ["Gupta", "गुप्ता"], ["Gurjar", "गुर्जर", "Gujjar"],
  ["Iyengar", "अयंगर"], ["Iyer", "अय्यर"], ["Jain", "जैन"], ["Jat", "जाट"], ["Jat Sikh", "जाट सिख"], ["Jatav", "जाटव"], ["Kamma", "कम्मा"], ["Kashyap", "कश्यप"], ["Kayastha", "कायस्थ"], ["Khatri", "खत्री"], ["Kshatriya", "क्षत्रिय"], ["Kumaoni", "कुमाऊँनी"], ["Kumhar", "कुम्हार"],
  ["Kunbi", "कुनबी"], ["Kurmi", "कुर्मी"], ["Kushwaha", "कुशवाहा"], ["Lingayat", "लिंगायत"], ["Lodhi", "लोधी"], ["Maheshwari", "माहेश्वरी"], ["Maratha", "मराठा"], ["Marwari", "मारवाड़ी"], ["Meena", "मीणा"], ["Nair", "नायर"], ["Oswal", "ओसवाल"], ["Pal", "पाल"], ["Patel", "पटेल"], ["Pathan", "पठान"], ["Patidar", "पाटीदार"],
  ["Protestant", "प्रोटेस्टेंट"], ["Punjabi", "पंजाबी"], ["Qureshi", "क़ुरैशी"], ["Rajput", "राजपूत"], ["Reddy", "रेड्डी"], ["Roman Catholic", "रोमन कैथोलिक"], ["Saini", "सैनी"], ["Sheikh", "शेख़", "Shaikh"], ["Shia", "शिया"], ["Shwetambar", "श्वेतांबर"], ["Sindhi", "सिंधी"], ["Soni", "सोनी"], ["Sunni", "सुन्नी"], ["Syed", "सैयद", "Sayyid"], ["Syrian Christian", "सीरियाई ईसाई"],
  ["Tyagi", "त्यागी"], ["Vaishya", "वैश्य"], ["Valmiki", "वाल्मीकि"], ["Yadav", "यादव"],
];
const COMM = new Map<string, readonly [string, string]>(COMMUNITY.flatMap(([en, hi, ...more]) => [en, hi, ...more].map((x) => [key(x), [en, hi] as const] as const)));
export const cleanCommunity = (s: string) => COMM.get(key(s))?.[0] ?? s.trim();
export const communityText = (lang: Lang, s: string | null | undefined) => (s && lang === "hi" ? COMM.get(key(s))?.[1] ?? s : s ?? null);
