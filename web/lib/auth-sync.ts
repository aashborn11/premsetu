/**
 * Whether the header (rendered by the layout, which client-side navigation keeps) disagrees with the
 * page about who is signed in. The header carries data-signed-in="1" or "0"; anything else is ignored.
 */
export function headerOutOfSync(headerAttr: string | null | undefined, signedIn: boolean): boolean {
  if (headerAttr !== "1" && headerAttr !== "0") return false;
  return (headerAttr === "1") !== signedIn;
}
