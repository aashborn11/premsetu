"use client";

import { useEffect, useRef, useState } from "react";
import { ImagePlus, Move } from "lucide-react";
import type { Key } from "@/lib/i18n-dict";
import { trKeys } from "@/lib/i18n-client";

// Cards show photos at 4:5. The crop is drawn at this size and sent as a JPEG: small enough for any
// upload limit (a phone photo is often 3–6 MB), and it carries no EXIF data such as GPS location.
const OUT_W = 960;
const OUT_H = 1200;
const RATIO = OUT_H / OUT_W; // frame height in frame widths
const MAX_ZOOM = 3;

type Crop = { z: number; left: number; top: number }; // left/top in frame widths, ≤ 0

/** Draw the crop as a JPEG and put it in the file input in place of the original. */
function putCrop(box: HTMLInputElement | null, el: HTMLImageElement | null, s: { name: string; w: number; h: number }, c: Crop) {
  if (!box || !el || !s.w) return;
  try {
    const k = Math.max(1 / s.w, RATIO / s.h) * c.z; // frame widths per image pixel
    const canvas = document.createElement("canvas");
    canvas.width = OUT_W;
    canvas.height = OUT_H;
    const g = canvas.getContext("2d");
    if (!g) return;
    g.fillStyle = "#fff"; // transparent PNGs become white, not black
    g.fillRect(0, 0, OUT_W, OUT_H);
    g.imageSmoothingQuality = "high";
    g.drawImage(el, -c.left / k, -c.top / k, 1 / k, RATIO / k, 0, 0, OUT_W, OUT_H);
    const data = canvas.toDataURL("image/jpeg", 0.88);
    const bytes = Uint8Array.from(atob(data.slice(data.indexOf(",") + 1)), (ch) => ch.charCodeAt(0));
    const dt = new DataTransfer();
    dt.items.add(new File([bytes], s.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" }));
    box.files = dt.files;
  } catch {
    // Older browsers: the original file stays in the input.
  }
}

/**
 * A file input that looks like a drop zone. After a photo is chosen, a 4:5 frame lets the person
 * drag it into place and zoom; the cropped JPEG then replaces the chosen file in the input, so the
 * upload is still the same plain form post. Without JavaScript (or if the browser cannot swap
 * the file) the original file is sent as before.
 */
export function PhotoPicker({ id, name, strings, invalid, describedBy }: {
  id: string;
  name: string;
  strings: Partial<Record<Key, string>>;
  invalid?: boolean;
  describedBy?: string;
}) {
  const t = trKeys<Key>(strings);
  const input = useRef<HTMLInputElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement | null>(null);
  const drag = useRef<{ x: number; y: number; start: Crop } | null>(null);
  const [src, setSrc] = useState<{ url: string; name: string; w: number; h: number } | null>(null);
  const [crop, setCrop] = useState<Crop>({ z: 1, left: 0, top: 0 });
  useEffect(() => () => { if (src) URL.revokeObjectURL(src.url); }, [src]);

  // Size of the image in frame widths at a zoom level (covers the frame at zoom 1).
  const size = (z: number) => {
    if (!src) return { w: 1, h: RATIO };
    const s = Math.max(1 / src.w, RATIO / src.h) * z;
    return { w: src.w * s, h: src.h * s };
  };
  const clamp = (c: Crop): Crop => {
    const { w, h } = size(c.z);
    return { z: c.z, left: Math.min(0, Math.max(1 - w, c.left)), top: Math.min(0, Math.max(RATIO - h, c.top)) };
  };

  const commit = (c: Crop) => { if (src) putCrop(input.current, img.current, src, c); };
  const update = (c: Crop, save = false) => {
    const next = clamp(c);
    setCrop(next);
    if (save) commit(next);
  };
  const zoomTo = (z: number, save = false) => {
    const a = size(crop.z), b = size(z);
    // Keep the point in the middle of the frame where it is.
    const cx = (0.5 - crop.left) / a.w, cy = (RATIO / 2 - crop.top) / a.h;
    update({ z, left: 0.5 - cx * b.w, top: RATIO / 2 - cy * b.h }, save);
  };

  const shown = size(crop.z);
  return (
    <div className="grid gap-4">
      <label
        htmlFor={id}
        className="relative flex items-center gap-4 cursor-pointer rounded-2xl border-2 border-dashed border-line-strong bg-page p-4 transition-colors hover:border-rose hover:bg-blush has-[input:focus-visible]:outline has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-rose"
      >
        <input
          ref={input}
          id={id}
          name={name}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(e) => {
            const f = e.target.files?.[0];
            img.current = null;
            if (!f) return setSrc(null);
            const url = URL.createObjectURL(f);
            const el = new Image();
            el.onload = () => {
              img.current = el;
              const s = { url, name: f.name, w: el.naturalWidth, h: el.naturalHeight };
              setSrc(s);
              // Start centred, filling the frame.
              const k = Math.max(1 / s.w, RATIO / s.h);
              const c = { z: 1, left: (1 - s.w * k) / 2, top: (RATIO - s.h * k) / 2 };
              setCrop(c);
              putCrop(input.current, el, s, c);
            };
            el.onerror = () => setSrc({ url, name: f.name, w: 0, h: 0 });
            el.src = url;
          }}
        />
        <span className="grid place-items-center size-16 rounded-xl bg-rose-soft text-rose shrink-0" aria-hidden="true"><ImagePlus size={26} /></span>
        <span className="grid gap-0.5 min-w-0">
          <span className="font-bold truncate">{src ? t("ed.chosen", { name: src.name }) : t("ed.pick")}</span>
          {src ? <span className="text-sm text-muted">{t("crop.another")}</span> : <span className="text-sm text-muted hidden sm:block">{t("ed.pickOr")}</span>}
        </span>
      </label>

      {src && src.w > 0 && (
        <div className="grid gap-3 justify-items-center sm:justify-items-start">
          <div
            ref={frame}
            role="group"
            tabIndex={0}
            aria-label={t("crop.area")}
            className="relative w-full max-w-[16rem] aspect-[4/5] overflow-hidden rounded-2xl bg-sunken touch-none select-none cursor-grab active:cursor-grabbing shadow-[var(--shadow-card)] focus-visible:outline-3 focus-visible:outline-rose"
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, start: crop };
            }}
            onPointerMove={(e) => {
              const d = drag.current, fw = frame.current?.clientWidth;
              if (!d || !fw) return;
              update({ z: d.start.z, left: d.start.left + (e.clientX - d.x) / fw, top: d.start.top + (e.clientY - d.y) / fw });
            }}
            onPointerUp={() => { if (drag.current) { drag.current = null; commit(crop); } }}
            onPointerCancel={() => { drag.current = null; }}
            onKeyDown={(e) => {
              const step = 0.03;
              const moves: Record<string, [number, number]> = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
              const m = moves[e.key];
              if (!m) return;
              e.preventDefault();
              update({ ...crop, left: crop.left + m[0], top: crop.top + m[1] }, true);
            }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- a local preview (blob:), never uploaded from here */}
            <img
              src={src.url}
              alt=""
              draggable={false}
              className="absolute max-w-none pointer-events-none"
              style={{ width: `${shown.w * 100}%`, left: `${crop.left * 100}%`, top: `${(crop.top / RATIO) * 100}%` }}
            />
            {/* Rule-of-thirds guide while positioning */}
            <span aria-hidden="true" className="absolute inset-0 pointer-events-none bg-[linear-gradient(to_right,transparent_33.2%,rgb(255_255_255/0.45)_33.3%,transparent_33.5%,transparent_66.5%,rgb(255_255_255/0.45)_66.6%,transparent_66.8%),linear-gradient(to_bottom,transparent_33.2%,rgb(255_255_255/0.45)_33.3%,transparent_33.5%,transparent_66.5%,rgb(255_255_255/0.45)_66.6%,transparent_66.8%)]" />
            <span aria-hidden="true" className="absolute bottom-2 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 rounded-full bg-black/55 text-white text-xs font-semibold px-2.5 py-1 whitespace-nowrap">
              <Move size={13} />{t("crop.drag")}
            </span>
          </div>
          <div className="field w-full max-w-[16rem]">
            <label htmlFor={`${id}-zoom`} className="text-sm">{t("crop.zoom")}</label>
            <input
              id={`${id}-zoom`}
              type="range"
              min={1}
              max={MAX_ZOOM}
              step={0.01}
              value={crop.z}
              className="w-full accent-[var(--color-action)]"
              onChange={(e) => zoomTo(Number(e.target.value))}
              onPointerUp={() => commit(crop)}
              onKeyUp={() => commit(crop)}
              onBlur={() => commit(crop)}
            />
          </div>
        </div>
      )}
    </div>
  );

}
