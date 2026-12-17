import { ImageResponse } from "next/og";
import { MarkSvg } from "@/app/brand-mark";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iPhone home-screen icon.
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center",
        background: "linear-gradient(135deg, #fff5f7 0%, #fdeee6 100%)" }}>
        <MarkSvg size={124} />
      </div>
    ),
    size,
  );
}
