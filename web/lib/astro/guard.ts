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
  "pati", "patni", "dulha", "dulhan", "sagai", "sasural", "saas", "talaq", "santan", "milan", "kundli milan", "shubh muhurat", "muhurat",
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
  // Filler to pad a question: the same letter 15 times or more.
  /(.)\1{14,}/,
];

export const MAX_QUESTION = 300;

export type GuardResult = { ok: true; text: string } | { ok: false; why: "empty" | "long" | "topic" };

export function checkQuestion(raw: unknown): GuardResult {
  if (typeof raw !== "string") return { ok: false, why: "empty" };
  const text = raw.replace(/\s+/g, " ").trim();
  if (!text) return { ok: false, why: "empty" };
  if (text.length > MAX_QUESTION) return { ok: false, why: "long" };
  if (MISUSE.some((r) => r.test(text))) return { ok: false, why: "topic" };
  const low = text.toLowerCase();
  if (!TOPIC.some((w) => low.includes(w))) return { ok: false, why: "topic" };
  return { ok: true, text };
}
