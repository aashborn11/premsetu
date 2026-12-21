/** The AI is asked for plain text; if a stray **bold**, # heading or "- " list slips in, show it cleanly. */
export function plain(text: string) {
  return text
    .replace(/\*\*(.+?)\*\*/g, "$1").replace(/__(.+?)__/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "").replace(/^\s*[-*]\s+/gm, "• ");
}
