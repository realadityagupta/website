"use client";

import { useActionState, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { DeleteAccountState } from "@/modules/account/actions";
import { CONFIRM_WORD } from "@/modules/account/confirm";

/**
 * "Delete Account": a quiet link that opens a confirmation dialog explaining
 * what's deleted and what's kept. If an All-Access subscription would still
 * renew, it points to Manage Billing first. The server re-checks everything.
 */
export function DeleteAccount({
  action,
  renewingSubscription,
  paymentRecordYears,
}: {
  action: (state: DeleteAccountState, formData: FormData) => Promise<DeleteAccountState>;
  renewingSubscription: boolean;
  paymentRecordYears: number;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const [state, formAction, pending] = useActionState(action, {});

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        className="text-caption text-muted-foreground underline decoration-border underline-offset-4 transition-colors hover:text-destructive hover:decoration-destructive"
      >
        Delete Account
      </button>

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-title"
        className="m-auto w-[min(28rem,calc(100vw-2rem))] rounded-[14px] border border-border bg-popover p-0 text-popover-foreground shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm"
        onClose={() => setTyped("")}
      >
        <div className="p-6">
          <h2 id="delete-title" className="text-heading">
            Delete Your Account?
          </h2>

          {renewingSubscription ? (
            <>
              <p className="mt-3 text-body text-muted-foreground">
                Your All-Access subscription is still set to renew. Cancel it in <strong className="font-medium text-foreground">Manage Billing</strong> first, so you aren&apos;t charged again. Then come back here.
              </p>
              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <Button variant="outline" onClick={() => dialogRef.current?.close()}>
                  Not Now
                </Button>
                {/* A full page load: the billing portal is a redirect off-site. */}
                <a href="/api/billing/portal" className="inline-flex h-11 items-center rounded-full bg-primary px-5 text-caption font-medium text-primary-foreground hover:opacity-85">
                  Manage Billing
                </a>
              </div>
            </>
          ) : (
            <form action={formAction}>
              <p className="mt-3 text-body text-muted-foreground">This happens straight away and can&apos;t be undone.</p>
              <div className="mt-5 grid gap-4 text-caption">
                <div>
                  <p className="font-medium text-foreground">Deleted now</p>
                  <ul className="mt-2 grid gap-1.5 text-muted-foreground">
                    {["Your profile and sign-in", "Your learning progress", "Your Ask AI questions and answers", "Your access to the courses you bought (this isn't a refund)"].map((item) => (
                      <li key={item} className="flex gap-2.5">
                        <span aria-hidden="true" className="mt-[0.55em] size-1.5 shrink-0 rounded-full bg-destructive" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="font-medium text-foreground">Kept</p>
                  <p className="mt-2 text-muted-foreground">Payment records, for {paymentRecordYears} years, because tax law requires it.</p>
                </div>
              </div>

              <label htmlFor="delete-confirm" className="mt-6 block text-caption">
                Type <span className="font-mono font-medium text-foreground">{CONFIRM_WORD}</span> to confirm
              </label>
              <input
                id="delete-confirm"
                name="confirm"
                autoComplete="off"
                spellCheck={false}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                aria-invalid={state.error ? true : undefined}
                aria-describedby={state.error ? "delete-error" : undefined}
                className="mt-2 h-11 w-full rounded-full border border-input bg-transparent px-4 font-mono text-body outline-none focus:border-destructive"
              />
              {state.error && (
                <p id="delete-error" role="alert" className="mt-3 text-caption text-destructive">
                  {state.error}
                </p>
              )}

              <div className="mt-6 flex flex-wrap justify-end gap-3">
                <Button variant="outline" onClick={() => dialogRef.current?.close()} disabled={pending}>
                  Cancel
                </Button>
                <button
                  type="submit"
                  disabled={pending || typed.trim() !== CONFIRM_WORD}
                  className="inline-flex h-11 items-center rounded-full bg-destructive px-5 text-caption font-medium text-background transition-opacity hover:opacity-90 disabled:opacity-40"
                >
                  {pending ? "Deleting…" : "Delete My Account"}
                </button>
              </div>
            </form>
          )}
        </div>
      </dialog>
    </>
  );
}
