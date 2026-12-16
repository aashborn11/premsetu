import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { z } from "zod";
import { mfaEnroll, mfaState, mfaVerify } from "@/lib/auth";
import { requireViewer } from "@/lib/session";
import { SubmitButton } from "@/components/submit-button";

export const metadata: Metadata = { title: "Admin sign-in check", robots: { index: false } };
export const dynamic = "force-dynamic";

async function verifyAction(fd: FormData) {
  "use server";
  const v = await requireViewer("/admin");
  if (!v.isAdmin) redirect("/me");
  const factorId = z.string().uuid().safeParse(fd.get("factorId"));
  const code = z.string().regex(/^\d{6}$/).safeParse(fd.get("code"));
  if (!factorId.success || !code.success) redirect("/admin/mfa?error=1");
  const ok = await mfaVerify(factorId.data, code.data);
  redirect(ok ? "/admin" : `/admin/mfa?error=1${fd.get("enrolling") ? `&enroll=${factorId.data}` : ""}`);
}

export default async function MfaPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const v = await requireViewer("/admin");
  if (!v.isAdmin) redirect("/me");
  const state = await mfaState();
  if (state.mode === "local" || state.level === "aal2") redirect("/admin");

  // First time: set up an authenticator app. After that: just ask for the code.
  const enrol = state.factorId ? null : await mfaEnroll();
  const factorId = state.factorId ?? (enrol && "factorId" in enrol ? enrol.factorId : null);

  return (
    <div className="container-narrow max-w-md py-12 grid gap-6">
      <h1 className="text-2xl font-semibold">{state.factorId ? "Enter your admin code" : "Set up two-step sign-in"}</h1>
      {error && <p className="notice notice-bad" role="alert">That code didn&apos;t work. Codes change every 30 seconds; try the newest one.</p>}
      {enrol && "error" in enrol && <p className="notice notice-bad">{enrol.error}</p>}
      {enrol && "qrSvg" in enrol && (
        <div className="card p-5 grid gap-3 justify-items-center text-center">
          <p>Scan this with Google Authenticator, Microsoft Authenticator or a similar app.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL from Supabase */}
          <img src={enrol.qrSvg} alt="QR code for your authenticator app" width={200} height={200} />
          <p className="text-sm text-muted">Can&apos;t scan? Enter this key: <code className="break-all">{enrol.secret}</code></p>
        </div>
      )}
      {factorId && (
        <form action={verifyAction} className="card p-5 grid gap-3">
          <input type="hidden" name="factorId" value={factorId} />
          {!state.factorId && <input type="hidden" name="enrolling" value="1" />}
          <div className="field">
            <label htmlFor="code">6-digit code from the app</label>
            <input id="code" name="code" className="input text-2xl tracking-[0.3em]" inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} required />
          </div>
          <SubmitButton pending="Checking…">Continue</SubmitButton>
        </form>
      )}
    </div>
  );
}
