// A person's photo, or their initials when there is none or the viewer may not
// see it. Photos always come through /api/photo/<id>, which checks access.

const TINTS = ["#fbe9ef", "#fdf1dc", "#e6f3ec", "#ece9fb", "#e6f0fb"];
const INKS = ["#7a0f37", "#6b4000", "#14502f", "#3b2f8a", "#16467a"];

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
  const n = [...id].reduce((a, ch) => a + ch.charCodeAt(0), 0) % TINTS.length;
  const initials = name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="grid place-items-center font-semibold shrink-0 select-none"
      style={{ width: size, height: size, borderRadius: radius, background: TINTS[n], color: INKS[n], fontSize: size * 0.34 }}
    >
      {initials}
    </span>
  );
}
