// Shared by the server check (lib/validation.ts) and the live checklist on sign-up (no zod here).

/** Common passwords that still pass the letter and number rules, like "Password1" or "India@123". */
const COMMON_WORDS = new Set([
  "password", "passw0rd", "qwerty", "qwertyuiop", "asdfgh", "zxcvbn", "abcdef", "abcd", "abc", "welcome", "admin", "login",
  "iloveyou", "india", "bharat", "hindustan", "premsetu", "matrimony", "shaadi", "shadi", "jeevansathi", "love", "lover",
  "monkey", "dragon", "sunshine", "princess", "football", "cricket", "sachin", "virat", "dhoni", "krishna", "ganesh",
  "jaishreeram", "jaimatadi", "omsairam", "radhe", "radhekrishna", "hanuman", "mahadev", "waheguru", "allah", "jesus",
  "baby", "babu", "sweety", "sweetheart", "angel", "superman", "batman", "master", "secret", "changeme", "letmein", "test",
]);
const RUNS = /^(?:0?1234567890?|1234567?8?9?0?|0123456789|9876543210?|(?:19|20)\d\d|(\d)\1+|123)?$/;
export function isCommonPassword(pw: string) {
  const low = pw.toLowerCase();
  const m = low.match(/^([a-z0-9]*?[a-z])[^a-z]*$/);
  if (!m) return false;
  const word = m[1] ?? "";
  const tail = low.slice(word.length).replace(/[^0-9]/g, "");
  return COMMON_WORDS.has(word) && (tail.length <= 4 || RUNS.test(tail));
}
