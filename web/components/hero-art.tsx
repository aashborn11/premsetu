import Image from "next/image";

// Illustrations in public/art (drawn by scripts/demo-portraits.mjs; fictional people, not members).
/** Two arched windows, one for each family, joined by a gold bridge with the PremSetu mark at its middle. */
export function HeroArt({ className = "" }: { className?: string }) {
  const arch = "relative overflow-hidden rounded-t-full border-[6px] border-surface bg-sunken shadow-[var(--shadow-lift)] outline outline-1 outline-offset-[5px] outline-gold";
  return (
    <figure aria-hidden="true" className={`relative mx-auto w-full max-w-[26rem] lg:max-w-[30rem] animate-rise [animation-delay:120ms] ${className}`}>
      <svg className="absolute left-1/2 top-1/2 -z-0 w-[120%] -translate-x-1/2 -translate-y-1/2 opacity-[0.22]" viewBox="-100 -100 200 200">
        {Array.from({ length: 16 }, (_, i) => <ellipse key={i} rx="9" ry="46" cy="-48" fill="none" stroke="#c9973f" strokeWidth="0.8" transform={`rotate(${i * 22.5})`} />)}
        {Array.from({ length: 12 }, (_, i) => <ellipse key={`b${i}`} rx="6" ry="20" cy="-24" fill="#e9a23b" opacity="0.5" transform={`rotate(${i * 30 + 15})`} />)}
        <circle r="96" fill="none" stroke="#c9973f" strokeWidth="0.6" strokeDasharray="1 3" />
      </svg>
      <div className="relative grid grid-cols-2 items-end gap-10 sm:gap-16 px-3">
        <div className={`${arch} aspect-[3/4.4] -rotate-2`}>
          <Image src="/art/aditi.webp" alt="" fill sizes="(min-width: 1024px) 13rem, 40vw" className="object-cover" priority />
        </div>
        <div className={`${arch} aspect-[3/4.4] rotate-2`}>
          <Image src="/art/arjun.webp" alt="" fill sizes="(min-width: 1024px) 13rem, 40vw" className="object-cover" />
        </div>
        {/* the bridge */}
        <svg className="absolute inset-x-0 bottom-[22%] mx-auto w-[56%] h-16" viewBox="0 0 200 60" fill="none">
          <path d="M4 52 Q100 -8 196 52" stroke="#c9973f" strokeWidth="2.2" strokeDasharray="2 6" strokeLinecap="round" />
          <path d="M14 56 Q100 4 186 56" stroke="#e9a23b" strokeWidth="1.2" opacity="0.6" />
        </svg>
        <div className="absolute left-1/2 bottom-[30%] -translate-x-1/2 grid place-items-center size-16 sm:size-20 rounded-full bg-surface border border-gold shadow-[var(--shadow-lift)]">
          <Image src="/brand/emblem-288.webp" alt="" width={56} height={48} className="ps-mark-auto w-10 sm:w-12 h-auto" />
        </div>
      </div>
    </figure>
  );
}

