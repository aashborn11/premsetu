import { Toran } from "./festive";

/** The top of a content page: a soft toran, a small label and one headline. No lead paragraph. */
export function PageHero({ eyebrow, title, id, children }: { eyebrow?: string; title: string; id: string; children?: React.ReactNode }) {
  return (
    <div className="bg-glow">
      <Toran id={`${id}-toran`} className="opacity-80" />
      <div className="container-page pt-6 md:pt-10 pb-2 grid gap-2 justify-items-start">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="text-4xl md:text-5xl font-semibold max-w-3xl">{title}</h1>
        {children}
      </div>
    </div>
  );
}
