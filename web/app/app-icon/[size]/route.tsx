import { ImageResponse } from "next/og";
import { MarkSvg } from "@/app/brand-mark";

// PNG icons for the installed app (manifest). Maskable: the mark sits inside the safe zone.
const SIZES = new Set([192, 512]);
export const dynamic = "force-static";
export function generateStaticParams() { return [...SIZES].map((s) => ({ size: String(s) })); }

export async function GET(_: Request, { params }: { params: Promise<{ size: string }> }) {
  const n = Number((await params).size);
  if (!SIZES.has(n)) return new Response("Not found", { status: 404 });
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        background: "linear-gradient(135deg, #fff5f7 0%, #fdeee6 100%)" }}>
        <MarkSvg size={Math.round(n * 0.62)} />
      </div>
    ),
    { width: n, height: n },
  );
}
