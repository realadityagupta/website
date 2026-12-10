import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthShell } from "@/components/auth/auth-shell";
import { SocialSignIn } from "@/components/auth/social-sign-in";
import { Accent } from "@/components/ui/section";

export const metadata: Metadata = {
  title: "Sign In",
  robots: { index: false },
};

export default function SignInPage() {
  return (
    <AuthShell icon="login" eyebrow="Sign In">
      <h1 className="mt-5 text-title">
        Welcome <Accent>Back</Accent>
      </h1>
      <p className="mt-3 text-body text-muted-foreground">
        Sign in to pick up your courses where you left off. New here? Your account is created the
        first time you continue.
      </p>
      <div className="mt-8">
        <Suspense>
          <SocialSignIn />
        </Suspense>
      </div>
      <p className="mt-8 border-t border-border pt-6 text-center text-micro text-muted-foreground">
        By continuing, you agree to our{" "}
        <a href="/terms" className="underline underline-offset-2 hover:text-foreground">Terms</a> and{" "}
        <a href="/privacy" className="underline underline-offset-2 hover:text-foreground">Privacy Policy</a>.
      </p>
    </AuthShell>
  );
}
