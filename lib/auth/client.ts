"use client";

import { createAuthClient } from "@neon/auth/next";

/** Browser-side auth: social sign-in, sign-out and the useSession hook. */
export const authClient = createAuthClient();

export type SocialProvider = "google" | "github";

/** Where people land after signing in. */
export const AFTER_SIGN_IN_PATH = "/account";
