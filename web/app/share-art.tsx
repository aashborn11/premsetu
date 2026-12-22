/* eslint-disable @next/next/no-img-element -- next/og draws plain <img>, not next/image */
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { brandArt } from "@/app/brand-mark";

export const SHARE_SIZE = { width: 1200, height: 630 };

/** What a link preview drawn on request is made of: the garlanded card as the whole picture, the site's
    heading font, and the emblem. (The home and Guna Milan previews are fixed files: scripts/art/share.mjs.) */
export async function shareKit() {
  const at = (...p: string[]) => readFile(join(process.cwd(), "public", ...p));
  const [pic, heading, regular, bold, brand] = await Promise.all([
    at("art", "scenes", "share-card.jpg"), at("fonts", "fraunces-latin-600-normal.woff"),
    at("fonts", "noto-sans-latin-400-normal.woff"), at("fonts", "noto-sans-latin-700-normal.woff"), brandArt(),
  ]);
  return {
    emblem: brand.emblem,
    back: <img src={`data:image/jpeg;base64,${pic.toString("base64")}`} width={1200} height={630} alt="" style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630 }} />,
    options: {
      ...SHARE_SIZE,
      fonts: [
        { name: "Heading", data: heading, weight: 600 as const, style: "normal" as const },
        { name: "Text", data: regular, weight: 400 as const, style: "normal" as const },
        { name: "Text", data: bold, weight: 700 as const, style: "normal" as const },
      ],
    },
  };
}

/** The emblem on a white tile with the name beside it. */
export function ShareName({ emblem }: { emblem: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", width: 76, height: 76, borderRadius: 20, background: "#ffffff" }}>
        <img src={emblem} width={62} height={53} alt="" style={{ width: 62, height: 53 }} />
      </div>
      <div style={{ display: "flex", fontFamily: "Heading", fontSize: 40, color: "#5e1a27" }}>PremSetu</div>
    </div>
  );
}
