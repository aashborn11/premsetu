import Image from "next/image";

/** The closing panel of the story pages: the evening the profile gets made, and the one next step. */
export function ClosingPanel({ title, tagline = true, children }: { title: string; tagline?: boolean; children: React.ReactNode }) {
  return (
    <section className="container-page pb-16 md:pb-20">
      <div className="overflow-hidden rounded-[28px] border border-gold/60 bg-sand text-sand-ink md:grid md:grid-cols-[1.15fr_1fr] md:items-center">
        <Image src="/art/scenes/closing-evening.webp" alt="" width={1200} height={800} sizes="(min-width: 768px) 40rem, 100vw" className="block h-full w-full object-cover" />
        <div className="grid justify-items-center gap-4 px-6 py-9 text-center md:justify-items-start md:px-10 md:text-left">
          {tagline && <p className="font-display text-xl text-tagline" lang="hi">रिश्तों का प्रेम सेतु</p>}
          <h2 className="text-3xl lg:text-4xl font-semibold">{title}</h2>
          <div className="flex flex-wrap justify-center gap-3 md:justify-start">{children}</div>
        </div>
      </div>
    </section>
  );
}
