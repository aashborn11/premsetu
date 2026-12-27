import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import { Avatar } from "@/components/avatar";
import type { AwayMatch } from "@/lib/data";
import type { T } from "@/lib/i18n-dict";
import { whatsappLink } from "@/lib/fields";

/** A match whose profile is not open right now. The two of you still have each other's number. */
export function AwayPage({ m, phone, t }: { m: AwayMatch; phone: string | undefined; t: T }) {
  return (
    <div className="container-narrow max-w-lg py-12 md:py-16 grid gap-5 justify-items-center text-center">
      <Avatar id={m.id} name={m.name} showPhoto={false} size={112} rounded="card" alt="" />
      <h1 className="text-3xl sm:text-4xl [overflow-wrap:anywhere]">{t(m.updating ? "aw.updatingT" : "aw.closedT", { name: m.name })}</h1>
      <p className="text-lg text-muted">{t(m.updating ? "aw.updatingB" : "aw.closedB")}</p>
      {phone && (
        <div className="flex flex-wrap justify-center gap-3">
          <a href={`tel:${phone}`} className="btn btn-primary"><Phone size={18} aria-hidden="true" />{t("mt.call", { name: m.name })}</a>
          <a href={whatsappLink(phone, t("wa.hello", { name: m.name }))} target="_blank" rel="noopener noreferrer" className="btn btn-secondary" aria-label={t("wa.label", { name: m.name })}>
            <MessageCircle size={17} aria-hidden="true" />WhatsApp
          </a>
        </div>
      )}
      <Link href="/me#matches-h" className="font-semibold">{t("aw.back")}</Link>
    </div>
  );
}
