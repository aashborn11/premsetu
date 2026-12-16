import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentViewer } from "@/lib/session";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const safe = next && next.startsWith("/") && !next.startsWith("//") ? next : "/me";
  if (await currentViewer()) redirect(safe);
  return (
    <div className="container-narrow max-w-md py-14 grid gap-6">
      <h1 className="text-3xl font-semibold">Log in</h1>
      <div className="card p-5 md:p-7">
        <LoginForm next={safe} />
      </div>
    </div>
  );
}
