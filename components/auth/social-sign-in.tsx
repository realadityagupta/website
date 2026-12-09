"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { AFTER_SIGN_IN_PATH, authClient, type SocialProvider } from "@/lib/auth/client";
import { START_FAILED, signInErrorMessage } from "@/lib/auth/errors";
import { safeReturnPath } from "@/modules/payments/rules";

const providers: { id: SocialProvider; label: string; icon: React.ReactNode }[] = [
  {
    id: "google",
    label: "Continue with Google",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5">
        <path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h5.9a5 5 0 0 1-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.8 3.3-8.1Z" />
        <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.7l-3.5-2.7c-1 .7-2.3 1-3.8 1-2.9 0-5.4-2-6.3-4.6H2v2.8A11 11 0 0 0 12 23Z" />
        <path fill="#FBBC05" d="M5.7 14c-.2-.7-.4-1.3-.4-2s.2-1.3.4-2V7.2H2A11 11 0 0 0 1 12c0 1.8.4 3.4 1.2 4.8L5.7 14Z" />
        <path fill="#EA4335" d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.2-3.2A11 11 0 0 0 2 7.2L5.7 10c.9-2.6 3.4-4.6 6.3-4.6Z" />
      </svg>
    ),
  },
  {
    id: "github",
    label: "Continue with GitHub",
    icon: (
      <svg viewBox="0 0 24 24" aria-hidden="true" className="size-5 fill-current">
        <path d="M12 1a11 11 0 0 0-3.5 21.4c.6.1.8-.2.8-.5v-2c-3.1.7-3.7-1.4-3.7-1.4-.5-1.3-1.2-1.6-1.2-1.6-1-.7.1-.7.1-.7 1.1.1 1.7 1.1 1.7 1.1 1 1.7 2.6 1.2 3.2.9.1-.7.4-1.2.7-1.5-2.4-.3-5-1.2-5-5.4 0-1.2.4-2.2 1.1-3-.1-.3-.5-1.4.1-2.9 0 0 .9-.3 3 1.1a10.5 10.5 0 0 1 5.5 0c2.1-1.4 3-1.1 3-1.1.6 1.5.2 2.6.1 2.9.7.8 1.1 1.8 1.1 3 0 4.2-2.6 5.1-5 5.4.4.3.8 1 .8 2v3c0 .3.2.6.8.5A11 11 0 0 0 12 1Z" />
      </svg>
    ),
  },
];

export function SocialSignIn() {
  const searchParams = useSearchParams();
  const [pending, setPending] = useState<SocialProvider | null>(null);
  // Set when a provider sends people back with ?error=..., e.g. after "Cancel" on the consent screen.
  const [error, setError] = useState(() => signInErrorMessage(searchParams.get("error")));

  useEffect(() => {
    // Drop ?error from the address bar, so a refresh or shared link starts clean.
    if (searchParams.has("error")) {
      const url = new URL(window.location.href);
      url.searchParams.delete("error");
      url.searchParams.delete("error_description");
      window.history.replaceState(null, "", url);
    }

    // Pressing Back from the provider can restore this page from the browser's
    // cache with the buttons still disabled. Re-enable them.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(null);
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, [searchParams]);

  async function signIn(provider: SocialProvider) {
    setPending(provider);
    setError(null);
    const fail = () => {
      setError(signInErrorMessage(START_FAILED));
      setPending(null);
    };
    try {
      // Absolute URLs, because the provider returns to Neon's domain first.
      const { error } = await authClient.signIn.social({
        provider,
        // Back to where the visitor was heading (e.g. a checkout), if it's a path the proxy covers.
        callbackURL: `${window.location.origin}${safeReturnPath(searchParams.get("next")) ?? AFTER_SIGN_IN_PATH}`,
        errorCallbackURL: `${window.location.origin}/auth/sign-in`,
      });
      if (error) fail();
    } catch {
      // Neon's client throws on network and server errors instead of returning them.
      fail();
    }
  }

  return (
    <div>
      <div className="space-y-3">
        {providers.map((provider) => (
          <Button
            key={provider.id}
            variant="outline"
            size="lg"
            disabled={pending !== null}
            onClick={() => signIn(provider.id)}
            className="w-full gap-3"
          >
            {provider.icon}
            {pending === provider.id ? "Redirecting…" : provider.label}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="mt-4 text-center text-caption text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
