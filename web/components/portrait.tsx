// What shows in place of a photo: a soft gradient with the person's initials, the same
// colours every time for the same person. Decorative only (aria-hidden); the name is
// always written next to it.

const GRADIENTS = [
  ["#f7c1d2", "#d94a78"],
  ["#fcd6ad", "#e9802f"],
  ["#bfe5da", "#358c77"],
  ["#d9d0f6", "#7158cf"],
  ["#c6daf5", "#3f73c0"],
  ["#f6cdc0", "#c8553d"],
] as const;

export function tone(id: string) {
  const n = [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % GRADIENTS.length;
  return GRADIENTS[n]!;
}

export function initialsOf(name: string) {
  return name.split(" ").filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
}

export function Portrait({ id, name, className = "", textSize = "text-5xl", children }: {
  id: string;
  name: string;
  className?: string;
  textSize?: string;
  children?: React.ReactNode;
}) {
  const [a, b] = tone(id);
  return (
    <div
      className={`overflow-hidden grid place-items-center select-none ${className || "relative"}`}
      style={{ background: `radial-gradient(120% 90% at 20% 10%, ${a} 0%, ${b} 100%)` }}
    >
      <svg aria-hidden="true" viewBox="0 0 200 200" className="absolute -right-10 -bottom-10 w-[85%] opacity-25" fill="none" stroke="#fff" strokeWidth="1.5">
        <circle cx="100" cy="100" r="30" />
        <circle cx="100" cy="100" r="52" />
        <circle cx="100" cy="100" r="74" />
        <circle cx="100" cy="100" r="96" />
      </svg>
      <span aria-hidden="true" className={`relative font-display font-semibold text-white/95 drop-shadow-[0_2px_8px_rgb(0_0_0/0.18)] ${textSize}`}>
        {initialsOf(name)}
      </span>
      {children}
    </div>
  );
}
