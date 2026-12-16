import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { currentViewer } from "@/lib/session";
import { RegisterForm } from "./register-form";

export const metadata: Metadata = { title: "Create a free profile" };

export default async function RegisterPage() {
  if (await currentViewer()) redirect("/me");
  return (
    <div className="container-narrow py-12 grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold">Create a free profile</h1>
        <p className="text-muted">Start with the basics. You can add the rest, and a photo, on the next page.</p>
      </div>
      <div className="card p-5 md:p-7">
        <RegisterForm />
      </div>
    </div>
  );
}
