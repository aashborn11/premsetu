"use client";

import { useState } from "react";
import { ImageDown } from "lucide-react";
import { shareBlob } from "./paper";

/** Draws a picture on the phone and opens the share sheet with it (or downloads it). Says so if it could not. */
export function PictureButton({ draw, file, label, busy, failed, className = "btn btn-primary" }: {
  draw: () => Promise<Blob | null>; file: string; label: string; busy: string; failed: string; className?: string;
}) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  async function go() {
    setState("busy");
    try {
      const blob = await draw();
      if (!blob) throw new Error("no picture");
      await shareBlob(blob, file);
      setState("idle");
    } catch (e) {
      console.error("picture failed", e);
      setState("failed");
    }
  }
  return (
    <>
      <button type="button" className={className} onClick={go} disabled={state === "busy"} aria-busy={state === "busy"}>
        <ImageDown size={18} aria-hidden="true" />{state === "busy" ? busy : label}
      </button>
      {state === "failed" && <p role="alert" className="error basis-full">{failed}</p>}
    </>
  );
}
