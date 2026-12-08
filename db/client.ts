import "server-only";
import { neonConfig, Pool } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-serverless";
import ws from "ws";
import * as schema from "@/db/schema";

// The WebSocket driver, not HTTP, because reordering and payments need real transactions.
neonConfig.webSocketConstructor = ws;

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");

const globalForDb = globalThis as unknown as { pool?: Pool };
// Reuse one pool across hot reloads in development.
const pool = globalForDb.pool ?? new Pool({ connectionString: url });
if (process.env.NODE_ENV !== "production") globalForDb.pool = pool;

export const db = drizzle({ client: pool, schema });
