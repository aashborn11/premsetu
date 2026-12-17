// A person's photo, or their initials when there is none or the viewer may not
// see it. Photos always come through /api/photo/<id>, which checks access.

import { initialsOf, tone } from "./portrait";

export function Avatar({
  id,
  name,
  showPhoto,
  size = 72,
  rounded = "full",
  version,
  alt,
}: {
  id: string;
  name: string;
  showPhoto: boolean;
  size?: number;
  rounded?: "full" | "card";
  version?: string;
  /** Screen-reader text for the photo, in the reader's language. */
  alt?: string;
}) {
  const radius = rounded === "full" ? "9999px" : "var(--radius-card)";
  if (showPhoto) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- private, access-checked image; not for the optimiser
      <img
        src={`/api/photo/${id}${version ? `?v=${encodeURIComponent(version)}` : ""}`}
        alt={alt ?? `Photo of ${name}`}
        width={size}
        height={size}
        loading="lazy"
        className="object-cover bg-sunken shrink-0"
        style={{ width: size, height: size, borderRadius: radius }}
      />
    );
  }
  const [a, b] = tone(id);
  return (
    <span
      aria-hidden="true"
      className="grid place-items-center font-display font-semibold shrink-0 select-none text-white"
      style={{ width: size, height: size, borderRadius: radius, background: `radial-gradient(120% 90% at 20% 10%, ${a}, ${b})`, fontSize: size * 0.36 }}
    >
      {initialsOf(name)}
    </span>
  );
}
