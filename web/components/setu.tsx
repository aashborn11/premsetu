import type { ReactNode } from "react";

/**
 * The bridge (setu) between two people, built as things move forward: a span from this side, a span from that side, and
 * the last one in the middle, where they meet. The site's name as something you can see. Drawn here in the site's own
 * colours (light and dark), so it needs no picture. Decorative: whatever it stands for is always written next to it.
 */
const W = 620, H = 214, X0 = 60, SPAN = 100, BASE = 190, MID = W / 2;
const deck = (x: number) => 122 + ((x - MID) / MID) ** 2 * 30;
const f = (n: number) => Math.round(n * 10) / 10;
const along = (a: number, b: number, dy = 0) =>
  Array.from({ length: 9 }, (_, i) => { const x = a + ((b - a) * i) / 8; return `${i ? "L" : "M"}${f(x)} ${f(deck(x) + dy)}`; }).join(" ");
const arch = (cx: number, w: number, h: number) =>
  `M${f(cx - w / 2)} ${BASE} V${f(BASE - h * 0.45)} C${f(cx - w / 2)} ${f(BASE - h * 0.8)} ${f(cx - w * 0.16)} ${f(BASE - h * 0.84)} ${f(cx)} ${f(BASE - h)} C${f(cx + w * 0.16)} ${f(BASE - h * 0.84)} ${f(cx + w / 2)} ${f(BASE - h * 0.8)} ${f(cx + w / 2)} ${f(BASE - h * 0.45)} V${BASE} Z`;

/** Five spans; each finished step adds one: this side, that side, this side, that side, and the middle. */
export function setuSpans(n: number): { left: number; right: number; mid: boolean } {
  const k = Math.max(0, Math.min(5, n));
  return { left: Math.ceil(Math.min(k, 4) / 2), right: Math.floor(Math.min(k, 4) / 2), mid: k === 5 };
}

export function Setu({ left, right, mid, a, b, className = "" }: {
  /** Spans built from each side, 0 to 2, and whether the middle one is in place. */
  left: number; right: number; mid: boolean;
  /** Who stands on each side (small round pictures). */
  a: ReactNode; b: ReactNode;
  className?: string;
}) {
  const built = [left >= 1, left >= 2, mid, right >= 2, right >= 1];
  const at = (n: number) => (mid ? 272 : n === 0 ? 30 : X0 + SPAN * n - 32);
  const xa = at(left), xb = W - at(right);
  const spot = (x: number) => ({ left: `${f((x / W) * 100)}%`, top: `${f(((deck(x) - 2) / H) * 100)}%` });
  return (
    <div aria-hidden="true" className={`setu ${className}`}>
      <svg viewBox={`0 0 ${W} ${H}`}>
        <path className="setu-water" d={`M0 ${BASE - 2} H${W} V${H - 8} Q${W} ${H} ${W - 10} ${H} H10 Q0 ${H} 0 ${H - 8} Z`} />
        <path className="setu-ripple" d={`M40 ${BASE + 9} h70 M170 ${BASE + 15} h110 M330 ${BASE + 8} h80 M450 ${BASE + 15} h100`} />
        <path className="setu-bank" d={`M0 ${f(deck(0))} Q30 ${f(deck(20))} ${X0} ${f(deck(X0))} V${BASE + 3} H0 Z M${W} ${f(deck(W))} Q${W - 30} ${f(deck(W - 20))} ${W - X0} ${f(deck(W - X0))} V${BASE + 3} H${W} Z`} />
        {built.map((on, i) => {
          const x = X0 + i * SPAN, cx = x + SPAN / 2, h = BASE - deck(cx) - 24;
          return (
            <g key={i}>
              <g className="setu-todo" data-on={on ? "" : undefined}><path d={along(x + 5, x + SPAN - 5)} /><path d={arch(cx, 62, h)} /></g>
              <g className="setu-span" data-on={on ? "" : undefined}>
                <path className="setu-stone" fillRule="evenodd" d={`${along(x, x + SPAN)} L${x + SPAN} ${BASE} H${x} Z ${arch(cx, 62, h)}`} />
                <path className="setu-edge" d={along(x, x + SPAN)} />
                <path className="setu-arch" d={arch(cx, 62, h)} />
                {Array.from({ length: 7 }, (_, k) => {
                  const u = (k + 1) / 8, gx = x + SPAN * u;
                  return <circle key={k} cx={f(gx)} cy={f(deck(gx) + 5 + Math.sin(u * Math.PI) * 11)} r="4.8" fill={k % 2 ? "#ef9f2f" : "#e5771f"} />;
                })}
                {[x, x + SPAN].map((px) => <g key={px}><path className="setu-post" d={`M${px - 5} ${f(deck(px) + 2)} v-14 h10 v14 Z`} /><circle cx={px} cy={f(deck(px) - 16)} r="5" fill="#e3a23a" /></g>)}
              </g>
            </g>
          );
        })}
      </svg>
      <span className="setu-who" style={spot(xa)}>{a}</span>
      <span className="setu-who" style={spot(xb)}>{b}</span>
    </div>
  );
}
