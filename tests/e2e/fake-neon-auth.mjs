// A stand-in for Neon Auth and the Google/GitHub consent screens, used only by
// the Playwright tests. It speaks the endpoints the @neon/auth SDK calls, so
// the real app code (route handler, proxy, getSession) runs unchanged.
//
//   POST {base}/sign-in/social  -> sets the challenge cookie, returns the consent URL
//   GET  /authorize             -> fake consent screen with Allow and Deny
//   GET  {base}/get-session     -> exchanges the verifier for a session, or reads one
//   POST {base}/sign-out        -> ends the session and clears the cookie
import { randomBytes } from "node:crypto";
import { createServer } from "node:http";

const PORT = Number(process.env.FAKE_AUTH_PORT ?? 3101);
const ORIGIN = `http://localhost:${PORT}`;
const BASE = "/neondb/auth";
const COOKIE = "__Secure-neon-auth";

const users = {
  google: { id: "0b3c6a52-6f0e-4c1d-9b8a-1f2e3d4c5b6a", name: "Grace Google", email: "grace@example.test" },
  github: { id: "7d9e8f10-2a3b-4c5d-8e6f-7a8b9c0d1e2f", name: "Gil Hubbard", email: "gil@example.test" },
};

const verifiers = new Map(); // verifier -> { provider, challenge }
const sessions = new Map(); // token -> user

const id = () => randomBytes(12).toString("hex");
const cookieAttrs = "Path=/; HttpOnly; Secure; SameSite=Lax";

function readCookies(req) {
  return Object.fromEntries(
    (req.headers.cookie ?? "")
      .split(";")
      .map((part) => part.trim().split("="))
      .filter(([name]) => name)
      .map(([name, ...rest]) => [name, decodeURIComponent(rest.join("="))]),
  );
}

async function readJson(req) {
  let body = "";
  for await (const chunk of req) body += chunk;
  try {
    return JSON.parse(body || "{}");
  } catch {
    return {};
  }
}

function sessionJson(token, user) {
  const now = new Date();
  const expires = new Date(now.getTime() + 60 * 60 * 1000);
  return {
    session: {
      id: `session-${token.slice(0, 6)}`,
      token,
      userId: user.id,
      expiresAt: expires.toISOString(),
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    },
    user: { ...user, emailVerified: true, image: null, createdAt: now.toISOString(), updatedAt: now.toISOString() },
  };
}

function send(res, status, body, headers = {}) {
  const isJson = typeof body !== "string";
  res.writeHead(status, { "content-type": isJson ? "application/json" : "text/html", ...headers });
  res.end(isJson ? JSON.stringify(body) : body);
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, ORIGIN);
  const cookies = readCookies(req);

  if (req.method === "POST" && url.pathname === `${BASE}/sign-in/social`) {
    const { provider, callbackURL, errorCallbackURL } = await readJson(req);
    if (!users[provider]) return send(res, 400, { code: "PROVIDER_NOT_FOUND", message: "Unknown provider" });
    const challenge = id();
    const consent = new URL("/authorize", ORIGIN);
    consent.search = new URLSearchParams({ provider, challenge, callbackURL, errorCallbackURL }).toString();
    return send(res, 200, { url: consent.toString(), redirect: true }, {
      "set-cookie": `${COOKIE}.session_challenge=${challenge}; ${cookieAttrs}; Max-Age=600`,
    });
  }

  if (req.method === "GET" && url.pathname === "/authorize") {
    const q = url.searchParams;
    const link = (choice) => `/authorize/${choice}?${q.toString()}`;
    return send(
      res,
      200,
      `<!doctype html><title>Fake ${q.get("provider")} consent</title>
       <h1>Fake ${q.get("provider")} consent</h1>
       <a href="${link("allow")}">Allow</a> <a href="${link("deny")}">Deny</a>`,
    );
  }

  if (req.method === "GET" && url.pathname === "/authorize/allow") {
    const q = url.searchParams;
    const verifier = id();
    verifiers.set(verifier, { provider: q.get("provider"), challenge: q.get("challenge") });
    const back = new URL(q.get("callbackURL"));
    back.searchParams.set("neon_auth_session_verifier", verifier);
    return send(res, 302, "", { location: back.toString() });
  }

  if (req.method === "GET" && url.pathname === "/authorize/deny") {
    const back = new URL(url.searchParams.get("errorCallbackURL"));
    back.searchParams.set("error", "access_denied");
    return send(res, 302, "", { location: back.toString() });
  }

  if (req.method === "GET" && url.pathname === `${BASE}/get-session`) {
    const verifier = url.searchParams.get("neon_auth_session_verifier");
    const pending = verifier && verifiers.get(verifier);
    if (pending && pending.challenge === cookies[`${COOKIE}.session_challenge`]) {
      verifiers.delete(verifier);
      const token = id();
      const user = users[pending.provider];
      sessions.set(token, user);
      res.setHeader("set-cookie", [
        `${COOKIE}.session_token=${token}; ${cookieAttrs}; Max-Age=3600`,
        `${COOKIE}.session_challenge=; ${cookieAttrs}; Max-Age=0`,
      ]);
      return send(res, 200, sessionJson(token, user));
    }
    const token = cookies[`${COOKIE}.session_token`];
    const user = token && sessions.get(token);
    return send(res, 200, user ? sessionJson(token, user) : null);
  }

  if (req.method === "POST" && url.pathname === `${BASE}/sign-out`) {
    sessions.delete(cookies[`${COOKIE}.session_token`]);
    return send(res, 200, { success: true }, {
      "set-cookie": `${COOKIE}.session_token=; ${cookieAttrs}; Max-Age=0`,
    });
  }

  if (url.pathname === "/health") return send(res, 200, { ok: true });
  return send(res, 404, { message: `Fake Neon Auth has no route for ${req.method} ${url.pathname}` });
});

server.listen(PORT, () => console.log(`Fake Neon Auth on ${ORIGIN}${BASE}`));
