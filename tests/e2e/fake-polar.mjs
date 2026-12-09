// A stand-in for Polar's API and hosted checkout, used only by the Playwright
// tests. It answers the endpoints the app's SDK calls, shows a "Pay" page, and
// delivers signed webhooks to the app exactly as Polar would.
//
//   POST  /v1/products/, PATCH /v1/products/{id}
//   POST  /v1/checkouts/, GET /v1/checkouts/{id}
//   GET   /checkout/{id}            fake hosted checkout with a Pay link
//   GET   /checkout/{id}/pay        marks it paid, sends order.paid, redirects to success_url
//   POST  /v1/customer-sessions/
//   GET   /v1/subscriptions/{id}, PATCH /v1/subscriptions/{id}
//   POST  /__webhook                test hook: sign and deliver any event
//   GET   /__calls                  test hook: what the app asked for
import { createHmac, randomBytes } from "node:crypto";
import { createServer } from "node:http";

const PORT = Number(process.env.FAKE_POLAR_PORT ?? 3102);
const ORIGIN = `http://localhost:${PORT}`;
const APP = process.env.APP_URL ?? "http://localhost:3100";
const SECRET = process.env.POLAR_WEBHOOK_SECRET ?? "";

const products = new Map();
const checkouts = new Map();
const subscriptions = new Map();
const calls = [];
let counter = 0;
const id = (prefix) => `${prefix}_${++counter}_${randomBytes(3).toString("hex")}`;

async function readJson(req) {
  let body = "";
  for await (const chunk of req) body += chunk;
  try {
    return JSON.parse(body || "{}");
  } catch {
    return {};
  }
}
function send(res, status, body, headers = {}) {
  const isJson = typeof body !== "string";
  res.writeHead(status, { "content-type": isJson ? "application/json" : "text/html", ...headers });
  res.end(isJson ? JSON.stringify(body) : body);
}

/** Signs like Polar (Standard Webhooks, HMAC-SHA256) and POSTs to the app. */
export async function deliver(event, deliveryId = id("evt")) {
  const body = JSON.stringify(event);
  const timestamp = Math.floor(Date.now() / 1000);
  const signature = createHmac("sha256", SECRET).update(`${deliveryId}.${timestamp}.${body}`).digest("base64");
  const response = await fetch(`${APP}/api/webhooks/polar`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "webhook-id": deliveryId,
      "webhook-timestamp": String(timestamp),
      "webhook-signature": `v1,${signature}`,
    },
    body,
  });
  return { status: response.status, body: await response.json().catch(() => null), deliveryId };
}

function product(body, existing) {
  const prices = (body.prices ?? []).map((price) =>
    price.id ? existing.prices.find((p) => p.id === price.id) : { id: id("price"), amount_type: "fixed", price_amount: price.price_amount, is_archived: false },
  );
  return { id: existing?.id ?? id("prod"), name: body.name ?? existing?.name, is_recurring: Boolean(body.recurring_interval), prices, metadata: body.metadata ?? {} };
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, ORIGIN);
  const path = url.pathname.replace(/\/+$/, "") || "/";
  const match = (pattern) => path.match(pattern);

  if (path === "/health") return send(res, 200, { ok: true });
  if (path === "/__calls") return send(res, 200, calls);
  if (req.method === "POST" && path === "/__webhook") {
    const { event, deliveryId } = await readJson(req);
    return send(res, 200, await deliver(event, deliveryId));
  }

  if (req.method === "POST" && path === "/v1/products") {
    const created = product(await readJson(req));
    products.set(created.id, created);
    calls.push({ op: "products.create", id: created.id });
    return send(res, 201, created);
  }
  if (req.method === "PATCH" && match(/^\/v1\/products\/([^/]+)$/)) {
    const productId = match(/^\/v1\/products\/([^/]+)$/)[1];
    const updated = product(await readJson(req), products.get(productId) ?? { id: productId, prices: [] });
    products.set(productId, updated);
    calls.push({ op: "products.update", id: productId });
    return send(res, 200, updated);
  }

  if (req.method === "POST" && path === "/v1/checkouts") {
    const body = await readJson(req);
    const checkout = {
      id: id("checkout"),
      status: "open",
      url: "",
      products: body.products,
      metadata: body.metadata ?? {},
      external_customer_id: body.external_customer_id,
      customer_email: body.customer_email,
      success_url: body.success_url,
      return_url: body.return_url,
    };
    checkout.url = `${ORIGIN}/checkout/${checkout.id}`;
    checkouts.set(checkout.id, checkout);
    calls.push({ op: "checkouts.create", id: checkout.id, metadata: checkout.metadata });
    return send(res, 201, checkout);
  }
  if (req.method === "GET" && match(/^\/v1\/checkouts\/([^/]+)$/)) {
    const checkout = checkouts.get(match(/^\/v1\/checkouts\/([^/]+)$/)[1]);
    return checkout ? send(res, 200, checkout) : send(res, 404, { detail: "Not found" });
  }

  if (req.method === "GET" && match(/^\/checkout\/([^/]+)$/)) {
    const checkout = checkouts.get(match(/^\/checkout\/([^/]+)$/)[1]);
    if (!checkout) return send(res, 404, "Unknown checkout");
    return send(res, 200, `<!doctype html><title>Fake Polar checkout</title><h1>Fake Polar checkout</h1><a href="/checkout/${checkout.id}/pay">Pay</a>`);
  }
  if (req.method === "GET" && match(/^\/checkout\/([^/]+)\/pay$/)) {
    const checkout = checkouts.get(match(/^\/checkout\/([^/]+)\/pay$/)[1]);
    if (!checkout) return send(res, 404, "Unknown checkout");
    checkout.status = "succeeded";
    const orderId = id("order");
    const productId = checkout.products[0];
    const prod = products.get(productId);
    const now = new Date().toISOString();
    checkout.orderId = orderId;
    await deliver({
      type: "order.paid",
      timestamp: now,
      data: {
        id: orderId,
        status: "paid",
        paid: true,
        total_amount: prod?.prices?.[0]?.price_amount ?? 2900,
        refunded_amount: 0,
        billing_reason: "purchase",
        product_id: productId,
        customer_id: `cus_${checkout.external_customer_id}`,
        customer: { id: `cus_${checkout.external_customer_id}`, external_id: checkout.external_customer_id },
        metadata: checkout.metadata,
        created_at: now,
        modified_at: now,
      },
    });
    return send(res, 302, "", { location: checkout.success_url.replace("{CHECKOUT_ID}", checkout.id) });
  }

  if (req.method === "POST" && path === "/v1/customer-sessions") {
    const body = await readJson(req);
    calls.push({ op: "customerSessions.create", external_customer_id: body.external_customer_id });
    return send(res, 201, { id: id("session"), customer_portal_url: `${ORIGIN}/portal`, customer_id: "cus_x" });
  }
  if (path === "/portal") return send(res, 200, "<!doctype html><title>Fake portal</title><h1>Fake billing portal</h1>");

  const subMatch = match(/^\/v1\/subscriptions\/([^/]+)$/);
  if (subMatch && req.method === "PATCH") {
    const body = await readJson(req);
    calls.push({ op: "subscriptions.update", id: subMatch[1], body });
    const sub = { ...(subscriptions.get(subMatch[1]) ?? { id: subMatch[1] }), ...body };
    subscriptions.set(subMatch[1], sub);
    return send(res, 200, sub);
  }
  if (subMatch && req.method === "GET") {
    const sub = subscriptions.get(subMatch[1]);
    return sub ? send(res, 200, sub) : send(res, 404, { detail: "Not found" });
  }

  send(res, 404, { detail: `Fake Polar has no route for ${req.method} ${path}` });
});

server.listen(PORT, () => console.log(`Fake Polar on ${ORIGIN}`));
