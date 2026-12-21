import { markTile } from "@/lib/watermark";

/** The faint repeated "PremSetu · PS10045" over a photo (see lib/watermark). Decoration only. */
export function PhotoMark({ text, className = "" }: { text: string; className?: string }) {
  const bg = markTile(text);
  if (!bg) return null;
  return <span aria-hidden="true" className={`pointer-events-none absolute inset-0 ${className}`} style={{ backgroundImage: bg, backgroundRepeat: "repeat" }} />;
}
