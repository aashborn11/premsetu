// A person's photo, or their initials when there is none or the viewer may not
// see it. Photos always come through /api/photo/<id>, which checks access.

import { clothOf, initialsOf, toneVars } from "./portrait";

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
  // A big square place for a photo gets the same cloth as the cards; small round ones stay plain so the letters read.
  const cloth = rounded === "card" && size >= 56;
  const initials = cloth ? (
    <span aria-hidden="true" data-cloth={clothOf(id)} className="portrait cloth relative overflow-hidden grid place-items-center shrink-0 select-none"
      style={{ ...toneVars(id), width: size, height: size, borderRadius: radius, fontSize: size * 0.34 }}>
      <span className="cloth-face pt-ink font-display leading-none">{initialsOf(name)}</span>
    </span>
  ) : (
    <span
      aria-hidden="true"
      className="portrait pt-ink grid place-items-center font-display font-semibold shrink-0 select-none"
      style={{ ...toneVars(id), width: size, height: size, borderRadius: radius, fontSize: size * 0.36 }}
    >
      {initialsOf(name)}
    </span>
  );
  if (showPhoto) {
    // Initials sit under the photo, so a slow photo shows a face's letters, not an empty circle.
    return (
      <span className="relative inline-grid shrink-0 overflow-hidden" style={{ width: size, height: size, borderRadius: radius }}>
        {initials}
        {/* eslint-disable-next-line @next/next/no-img-element -- private, access-checked image; not for the optimiser */}
        <img
          src={`/api/photo/${id}${version ? `?v=${new Date(version).getTime() || encodeURIComponent(version)}` : ""}`}
          alt={alt ?? `Photo of ${name}`}
          width={size}
          height={size}
          loading="lazy"
          className="absolute inset-0 object-cover"
          style={{ width: size, height: size, borderRadius: radius }}
        />
      </span>
    );
  }
  return initials;
}
