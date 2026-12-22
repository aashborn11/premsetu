import { Lock } from "lucide-react";
import { Mark, type MarkName } from "@/components/mark";
import { rupees } from "@/lib/fields";
import type { Key, T } from "@/lib/i18n-dict";

const ART: Record<string, MarkName> = { registration: "checked", silver: "silver", gold: "gold", setu_sathi: "sathi" };

/** What is being paid for, on the payment pages: the plan's picture, its name and the exact amount. */
export function PaySummary({ product, paise, t }: { product: string; paise: number; t: T }) {
  const known = product in ART;
  return (
    <div className="grid justify-items-center gap-2 text-center">
      <Mark name={ART[product] ?? "key"} className="size-28" eager />
      <h1 className="text-2xl font-semibold">{!known ? t("me.membership") : product === "registration" ? t("pl.regTitle") : t(`pl.${product}` as Key)}</h1>
      <p className="font-display text-5xl font-semibold leading-none">{rupees(paise)}</p>
      <p className="flex items-center gap-1.5 text-sm text-muted"><Lock size={14} aria-hidden="true" />{t("pay.once")}</p>
    </div>
  );
}
