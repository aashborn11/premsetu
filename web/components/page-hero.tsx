import { Toran } from "./festive";
import { Mark, type MarkName } from "./mark";

/** The top of a content page: the garland, a small label, one headline and a small picture beside it. */
export function PageHero({ eyebrow, title, lead, art, narrow = false, children }: {
  eyebrow?: string;
  title: string;
  /** One short line under the headline, where the page needs it. */
  lead?: React.ReactNode;
  art?: MarkName;
  /** Line up with pages set in the narrow reading column. */
  narrow?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-glow">
      <Toran />
      <div className={`${narrow ? "container-narrow max-w-3xl" : "container-page"} flex items-center justify-between gap-4 pt-3 pb-2 md:gap-10 md:pt-5`}>
        <div className="grid min-w-0 gap-2 justify-items-start">
          {eyebrow && <p className="eyebrow">{eyebrow}</p>}
          <h1 className="text-[2.1rem] sm:text-4xl md:text-5xl font-semibold max-w-3xl">{title}</h1>
          {lead && <div className="text-muted text-lg max-w-xl">{lead}</div>}
          {children}
        </div>
        {art && <Mark name={art} eager className="size-24 sm:size-32 md:size-44" />}
      </div>
    </div>
  );
}
