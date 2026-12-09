"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth/client";

export function SignOutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [failed, setFailed] = useState(false);

  async function signOut() {
    setPending(true);
    setFailed(false);
    try {
      const { error } = await authClient.signOut();
      if (error) throw error;
      // replace() keeps Back from returning to the account page. refresh()
      // drops cached server output that was rendered while signed in.
      router.replace("/");
      router.refresh();
    } catch {
      setFailed(true);
      setPending(false);
    }
  }

  return (
    <div className={className}>
      <Button variant="outline" onClick={signOut} disabled={pending} className="w-full">
        {pending ? "Signing Out…" : "Sign Out"}
      </Button>
      {failed && (
        <p role="alert" className="mt-3 text-center text-caption text-destructive">
          Couldn&apos;t sign out. Please try again.
        </p>
      )}
    </div>
  );
}
