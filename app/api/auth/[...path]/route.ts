import { auth } from "@/lib/auth/server";

// Proxies every Better Auth request from the browser to Neon Auth.
export const { GET, POST, PUT, PATCH, DELETE } = auth.handler();
