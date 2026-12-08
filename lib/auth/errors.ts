/** Raised by the sign-in page itself when the request to start sign-in fails. */
export const START_FAILED = "start_failed";

const messages: Record<string, string> = {
  access_denied:
    "Sign-in was cancelled or access wasn't granted. You can try again, or choose another provider.",
  account_not_linked:
    "This email is already linked to a different sign-in method. Try the provider you used before.",
  email_not_found:
    "Your provider didn't share an email address. Make one available in that account, then try again.",
  state_mismatch: "Sign-in took too long or was opened in another tab. Please start again.",
  please_restart_the_process: "Sign-in took too long or was opened in another tab. Please start again.",
  [START_FAILED]: "Couldn't start sign-in. Check your connection and try again.",
};

const fallback = "Sign-in didn't complete. Please try again.";

/**
 * Turns an error code from the OAuth callback (`?error=...`) into a sentence
 * for people. Unknown codes get a generic message rather than raw text.
 */
export function signInErrorMessage(code: string | null | undefined): string | null {
  if (!code) return null;
  return messages[code.trim().toLowerCase()] ?? fallback;
}
