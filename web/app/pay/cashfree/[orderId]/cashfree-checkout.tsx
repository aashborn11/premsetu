"use client";

import Script from "next/script";
import { useCallback, useState } from "react";
import { tr, type Strings } from "@/lib/i18n-client";
import type { PAY_KEYS } from "@/lib/i18n-keys";

type CashfreeSdk = (o: { mode: "sandbox" | "production" }) => {
  checkout: (o: { paymentSessionId: string; redirectTarget: "_self" }) => Promise<{ error?: { message?: string } } | undefined>;
};
declare global {
  interface Window { Cashfree?: CashfreeSdk }
}

// Opens Cashfree's hosted checkout in this tab. The script loads on this page only.
// Same component as Guild Press's components/shop/cashfree-checkout.tsx.
export function CashfreeCheckout({ paymentSessionId, mode, s }: { paymentSessionId: string; mode: "sandbox" | "production"; s: Strings<(typeof PAY_KEYS)[number]> }) {
  const t = tr(s);
  const [ready, setReady] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | true | null>(null);

  const open = useCallback(async () => {
    if (!window.Cashfree) return;
    setError(null);
    setOpening(true);
    const r = await window.Cashfree({ mode }).checkout({ paymentSessionId, redirectTarget: "_self" });
    if (r?.error) {
      setError(r.error.message ?? "");
      setOpening(false);
    }
  }, [mode, paymentSessionId]);

  return (
    <div className="grid gap-3">
      <Script
        src="https://sdk.cashfree.com/js/v3/cashfree.js"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
        onError={() => setError(true)}
      />
      <button type="button" className="btn btn-primary btn-lg w-full" disabled={!ready || opening} onClick={open}>
        {opening ? t("pay.opening") : t("pay.go")}
      </button>
      {error !== null && <p role="alert" className="error">{error === true ? t("pay.noLoad") : error || t("pay.noOpen")}</p>}
    </div>
  );
}
