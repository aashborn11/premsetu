"use client";

import Script from "next/script";
import { useCallback, useState } from "react";

type CashfreeSdk = (o: { mode: "sandbox" | "production" }) => {
  checkout: (o: { paymentSessionId: string; redirectTarget: "_self" }) => Promise<{ error?: { message?: string } } | undefined>;
};
declare global {
  interface Window { Cashfree?: CashfreeSdk }
}

// Opens Cashfree's hosted checkout in this tab. The script loads on this page only.
// Same component as Guild Press's components/shop/cashfree-checkout.tsx.
export function CashfreeCheckout({ paymentSessionId, mode }: { paymentSessionId: string; mode: "sandbox" | "production" }) {
  const [ready, setReady] = useState(false);
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = useCallback(async () => {
    if (!window.Cashfree) return;
    setError(null);
    setOpening(true);
    const r = await window.Cashfree({ mode }).checkout({ paymentSessionId, redirectTarget: "_self" });
    if (r?.error) {
      setError(r.error.message ?? "Could not open the payment page. Please try again.");
      setOpening(false);
    }
  }, [mode, paymentSessionId]);

  return (
    <div className="grid gap-3">
      <Script
        src="https://sdk.cashfree.com/js/v3/cashfree.js"
        strategy="afterInteractive"
        onReady={() => setReady(true)}
        onError={() => setError("The payment page could not load. Check your connection and try again.")}
      />
      <button type="button" className="btn btn-primary h-12" disabled={!ready || opening} onClick={open}>
        {opening ? "Opening payment page…" : "Pay securely"}
      </button>
      {error && <p role="alert" className="error">{error}</p>}
    </div>
  );
}
