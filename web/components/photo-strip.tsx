// A row of a profile's extra photos. Each image comes through /api/photo, which asks the
// database (as the viewer) first; callers pass only ids the database already let them see.
export function PhotoStrip({ profileId, ids, label, size = 96 }: { profileId: string; ids: string[]; label: (n: number) => string; size?: number }) {
  if (ids.length === 0) return null;
  return (
    <ul className="flex flex-wrap gap-2">
      {ids.map((pid, i) => (
        <li key={pid}>
          <a href={`/api/photo/${profileId}?p=${pid}`} target="_blank" rel="noopener" data-lightbox className="block rounded-[10px] overflow-hidden no-underline">
            {/* eslint-disable-next-line @next/next/no-img-element -- private, access-checked image */}
            <img src={`/api/photo/${profileId}?p=${pid}`} alt={label(i + 2)} width={size} height={size} loading="lazy"
              className="object-cover bg-sunken" style={{ width: size, height: size }} />
          </a>
        </li>
      ))}
    </ul>
  );
}
