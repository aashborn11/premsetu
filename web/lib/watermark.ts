// A faint, repeated mark over member photos: "PremSetu · PS10045", the ID of the person looking.
// A screenshot shared outside PremSetu then shows who took it. Drawn as an SVG tile in a data
// address (allowed by our CSP's img-src), so it costs no request. Pure: tested in tests/unit.

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

/** CSS background-image value for the tile, or undefined when there is no text. */
export function markTile(text: string): string | undefined {
  const t = text.trim().slice(0, 40);
  if (!t) return undefined;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="220" height="140"><g transform="rotate(-24 110 70)" font-family="sans-serif" font-size="13" font-weight="700" text-anchor="middle"><text x="110" y="74" fill="#000" fill-opacity="0.16">${esc(t)}</text><text x="110" y="73" fill="#fff" fill-opacity="0.34">${esc(t)}</text></g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}

/** The words of the mark for a viewer, or "" when they have no ID yet. */
export function markText(ref: number | null | undefined): string {
  return ref ? `PremSetu · PS${ref}` : "";
}
