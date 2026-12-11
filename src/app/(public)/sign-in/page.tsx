import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { NOINDEX } from "@/lib/constants";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in", robots: NOINDEX };

export default function SignInPage() {
  return (
    <AuthShell title="Sign in or sign up">
      <Suspense>
        <SignInForm />
      </Suspense>
    </AuthShell>
  );
}
