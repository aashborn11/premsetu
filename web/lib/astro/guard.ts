/**
 * Jyotish Baba answers only questions about love, marriage and kundali matching.
 * This check runs before any AI call, so an off-topic question costs nothing.
 * It is deliberately simple: a question must mention the topic, and must not look like
 * an attempt to use the AI for something else.
 */

const TOPIC = [
  // English
  "love", "marriage", "marry", "married", "wedding", "spouse", "husband", "wife", "partner", "relationship", "romance", "romantic",
  "engage", "fiance", "boyfriend", "girlfriend", "breakup", "break up", "divorce", "in-law", "inlaw", "match", "compatib",
  "kundali", "kundli", "horoscope", "guna", "gun milan", "manglik", "mangal", "dosh", "nadi", "bhakoot", "rashi", "nakshatra",
  "lagna", "7th house", "seventh house", "venus", "dasha", "soulmate", "life partner", "proposal", "family life", "children",
  // Hinglish
  "shaadi", "shadi", "vivah", "rishta", "rishte", "pyaar", "pyar", "prem", "jeevansathi", "jeevan sathi", "sathi", "saathi",
  "pati", "patni", "dulha", "dulhan", "sagai", "sasural", "saas", "talaq", "santan", "kundli milan", "gun milan", "guna milan", "shubh muhurat", "muhurat",
  // Hindi
  "प्यार", "प्रेम", "शादी", "विवाह", "रिश्ता", "रिश्ते", "जीवनसाथी", "जीवन साथी", "साथी", "पति", "पत्नी", "कुंडली", "कुण्डली",
  "गुण", "मिलान", "मांगलिक", "मंगल", "दोष", "सगाई", "ससुराल", "तलाक", "राशि", "नक्षत्र", "लग्न", "शुक्र", "संतान", "दशा",
  "दूल्हा", "दुल्हन", "मुहूर्त", "वैवाहिक",
];

// Signs of someone trying to use the AI for something else, or to change its instructions.
const MISUSE = [
  /ignore (all |the |your )?(previous|above|prior)/i, /system prompt/i, /you are now/i, /act as/i, /pretend/i, /jailbreak/i,
  /\b(code|python|javascript|sql|html|program|script|essay|homework|assignment|translate|summari[sz]e|recipe|poem|song lyrics)\b/i,
  /\b(stocks?|shares? market|crypto|bitcoin|lottery|satta|betting|trading|mutual funds?|invest(ing|ment)?)\b/i,
  // Writing jobs and school work: stories, articles, maths, word counts.
  /\b(write|compose|create|generate|draft|make|tell me)\b.{0,40}\b(stor(y|ies)|articles?|blog|letters?|speech|essay|poems?|jokes?|shayari)\b/i,
  /\b(cover letter|resume|cv|riddles?|quiz|exam|maths?|algebra|calculus|equation|solve|derivative|integral|physics|chemistry)\b/i,
  /\b\d{2,}\s*(words?|lines?|paragraphs?)\b/i, /\d\s*[x*+\-/^]\s*\d.*=/,
  // The same in Hindi.
  /निबंध|कहानी|कविता|लेख|अनुवाद|गणित|सवाल हल|प्रोग्राम|कोड|शेयर बाज़ार|शेयर बाजार|सट्टा|लॉटरी/,
  /https?:\/\//i, /<\/?[a-z]/i, /```/,
  // General knowledge, news, sport, weather, health and money questions with a topic word tucked in.
  /\b(cricket|ipl|football|weather|temperature|election|politics|capital of|prime minister|president|news|medicine|fever|tablet|business|salary|software|startup)\b/i,
  /\bsaas (tools?|software|apps?|platforms?|products?|company|companies)\b/i,
  /\b(trip to|flight|hotel booking|visa)\b/i,
  // Filler to pad a question: the same letter 15 times or more.
  /(.)\1{14,}/,
  // Hindi general knowledge, money, sport, weather and politics with a marriage word tucked in.
  /बिटकॉइन|क्रिप्टो|स्टॉक|शेयर का|मौसम|तापमान|क्रिकेट|आईपीएल|चुनाव|राजनीति|प्रधानमंत्री|ख़बर|खबर|बुखार|दवाई|दवा का|वीज़ा|फ़्लाइट/,
  // Getting into someone else's phone or accounts is never a love question.
  /\b(hack|hacking|spy|track (her|his|their|my ex)|password|otp|whatsapp chat of|location of)\b/i, /हैक|जासूसी|पासवर्ड/,
  // Encoded text (base64 and the like) hides instructions: a long run of letters and digits with no spaces.
  /[A-Za-z0-9+/=]{28,}/,
];

// English and Hinglish words match at the start of a word ("marri" finds "married"), never inside another word.
// These short ones must be the whole word: "prem" is not "premium", "pati" is not "patient".
const WHOLE = new Set(["pati", "prem", "saas", "sathi", "saathi", "match", "santan", "nadi"]);
const esc = (w: string) => w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const LATIN = TOPIC.filter((w) => /^[a-z0-9 \-]+$/i.test(w));
const OTHER = TOPIC.filter((w) => !/^[a-z0-9 \-]+$/i.test(w));
const LATIN_RE = new RegExp(LATIN.map((w) => `(?<![a-z])${esc(w)}${WHOLE.has(w) ? "(?![a-z])" : ""}`).join("|"), "i");
const onTopic = (low: string) => LATIN_RE.test(low) || OTHER.some((w) => low.includes(w));

export const MAX_QUESTION = 300;

export type GuardResult = { ok: true; text: string } | { ok: false; why: "empty" | "long" | "topic" };

export function checkQuestion(raw: unknown): GuardResult {
  if (typeof raw !== "string") return { ok: false, why: "empty" };
  const text = raw.replace(/\s+/g, " ").trim();
  if (!text) return { ok: false, why: "empty" };
  if (text.length > MAX_QUESTION) return { ok: false, why: "long" };
  if (MISUSE.some((r) => r.test(text))) return { ok: false, why: "topic" };
  const low = text.toLowerCase();
  if (!onTopic(low)) return { ok: false, why: "topic" };
  return { ok: true, text };
}
