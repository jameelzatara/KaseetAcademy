import express, { type Express } from "express";
import compression from "compression";
import cors from "cors";
import cookieParser from "cookie-parser";
import session from "express-session";
import pinoHttp from "pino-http";
import { clerkMiddleware } from "@clerk/express";
import { publishableKeyFromHost } from "@clerk/shared/keys";
import { verifyStripeWebhook, processWebhookEvent } from "./routes/checkout.js";
import router from "./routes/index.js";
import seoRouter from "./routes/seo.js";
import { logger } from "./lib/logger.js";
import { mountStaticSite, createCourseChecker } from "./lib/staticSite.js";
import { courseReads } from "./lib/courseReads.js";
import { rateCounter } from "./lib/rateLimit.js";
import { clientIp } from "./lib/clientIp.js";
import { PostgresSessionStore } from "./lib/postgresSessionStore.js";
import {
  CLERK_PROXY_PATH,
  clerkProxyMiddleware,
  getClerkProxyHost,
} from "./middlewares/clerkProxyMiddleware.js";

const app: Express = express();
app.use(compression());

// ── Trust the host's TLS-terminating proxy (Render) ──────
app.set("trust proxy", 1);

// Replit keeps the generated project domain attached to every published app.
// Keep Stripe's endpoint available on the legacy host, but send all browser
// and API traffic to the canonical custom domain so the old brand is not
// presented to visitors.
const LEGACY_REPLIT_HOST = "wajeez-hero.replit.app";
app.use((req, res, next) => {
  if (
    req.hostname.toLowerCase() === LEGACY_REPLIT_HOST &&
    req.path !== "/api/stripe/webhook"
  ) {
    const canonicalUrl = new URL(req.originalUrl, "https://kaseet.com");
    res.redirect(308, canonicalUrl.toString());
    return;
  }
  next();
});

// ── Website (prerendered static pages) ────────────────────
// Mounted before logging, session and Clerk so page/asset requests stay cheap,
// and before the API security headers, matching the old standalone serve.mjs.
// Courses created from the admin have no prerendered page: /courses/<slug> is
// 200 only for an active course (same rule as GET /api/courses), 404 when the
// database has no such course, and 503 when the database cannot be asked.
// The look-up runs on the small public pool (lib/courseReads.ts), never on the
// connections checkout and the dashboard use; 60 checks a minute per visitor.
const courseCheckLimit = rateCounter({ windowMs: 60_000, max: 60 });
mountStaticSite(app, {
  courseExists: createCourseChecker((slug) => courseReads().courseExists(slug), { timeoutMs: 4_000 }),
  limitCourseChecks: (req) => courseCheckLimit(clientIp(req)),
});

// ── Logging ───────────────────────────────────────────────
app.use(
  pinoHttp({
    logger,
    serializers: {
      req(req) {
        return { id: req.id, method: req.method, url: req.url?.split("?")[0] };
      },
      res(res) {
        return { statusCode: res.statusCode };
      },
    },
  }),
);

// ── CORS ──────────────────────────────────────────────────
// ⛔ Never reflect arbitrary origins when credentials are allowed.
// Only the production domain and the host's own public URL are permitted
// (localhost only outside production). Shared hosting domains such as
// *.replit.dev are NOT trusted: anyone can publish a page there.
// Unknown origins receive no Access-Control-Allow-Origin header → browser blocks the request.
const ALLOWED_ORIGIN_RE = /^https:\/\/(?:kaseet\.com|www\.kaseet\.com)$/;
const IS_PRODUCTION = process.env.NODE_ENV === "production";

// Render exposes the service's own URL (e.g. https://kaseet-academy.onrender.com),
// so the site and admin work there before DNS points kaseet.com at it.
const HOST_ORIGIN = (() => {
  try {
    const raw = process.env.RENDER_EXTERNAL_URL;
    return raw ? new URL(raw).origin : null;
  } catch {
    return null;
  }
})();

function isTrustedOrigin(origin: string | undefined): boolean {
  if (!origin) return false;
  if (!IS_PRODUCTION && (origin === "http://localhost:5173" || origin === "http://localhost:3000")) return true;
  if (HOST_ORIGIN && origin === HOST_ORIGIN) return true;
  return ALLOWED_ORIGIN_RE.test(origin);
}

app.use(
  cors({
    origin(requestOrigin, callback) {
      if (isTrustedOrigin(requestOrigin)) {
        callback(null, requestOrigin);      // echo back the exact trusted origin
      } else {
        callback(null, false);              // deny — no ACAO header
      }
    },
    credentials: true,
  }),
);

// Clerk's browser API must be proxied before any body parser consumes its stream.
app.use(CLERK_PROXY_PATH, clerkProxyMiddleware());

// ── ⛔ Stripe webhook MUST come BEFORE express.json() ─────
// Needs raw Buffer body for signature verification
app.post(
  "/api/stripe/webhook",
  express.raw({ type: "application/json" }),
  async (req, res) => {
    const sig = req.headers["stripe-signature"];
    if (!sig) {
      res.status(400).json({ error: "Missing stripe-signature header" });
      return;
    }
    const signature = Array.isArray(sig) ? sig[0] : sig;
    let event: Awaited<ReturnType<typeof verifyStripeWebhook>>;
    try {
      event = await verifyStripeWebhook(req.body as Buffer, signature);
    } catch (err: any) {
      logger.error({ err }, "Stripe webhook signature error");
      res.status(400).json({ error: "invalid signature" });
      return;
    }
    // Process BEFORE answering: if saving the order fails (DB blip, restart
    // mid-deploy) Stripe gets a 500 and retries the event for up to 3 days.
    // Every handler is idempotent, so a retry never creates a second order.
    try {
      await processWebhookEvent(event);
      res.json({ received: true });
    } catch (err) {
      logger.error({ err, eventType: event.type, eventId: event.id }, "Webhook processing failed — Stripe will retry");
      res.status(500).json({ error: "processing failed" });
    }
  },
);

// ── Body / cookie parsers (AFTER webhook route) ───────────
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Session ───────────────────────────────────────────────
if (!process.env.SESSION_SECRET) {
  throw new Error("SESSION_SECRET env var is required");
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
(app as any).use(
  session({
    name: "kaseet.sid",
    store: new PostgresSessionStore(),
    secret: process.env.SESSION_SECRET as string,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: true,
      // Lax: the panel and the site share one origin, so the cookie is never
      // needed on cross-site requests — and other sites can no longer ride it.
      sameSite: "lax",
      maxAge: 3 * 24 * 60 * 60 * 1000,
    },
  }),
);

// Student identity is owned by Clerk. Existing admin/session authentication
// remains separate and is still used exclusively by /api/admin routes.
app.use(
  clerkMiddleware((req) => ({
    publishableKey: publishableKeyFromHost(
      getClerkProxyHost(req) ?? "",
      process.env.CLERK_PUBLISHABLE_KEY,
    ),
  })),
);

// ── ⑧ ترويسات الأمان ─────────────────────────────────────
app.use((_req, res, next) => {
  // Content-Security-Policy
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' https://js.stripe.com https://www.instagram.com https://cloud.umami.is",
      "frame-src https://js.stripe.com https://hooks.stripe.com https://www.instagram.com",
      "img-src 'self' data: https:",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com",
      "connect-src 'self' https://api.stripe.com https://cloud.umami.is",
    ].join("; "),
  );
  res.setHeader("X-Frame-Options",          "SAMEORIGIN");
  res.setHeader("X-Content-Type-Options",   "nosniff");
  res.setHeader("Referrer-Policy",          "strict-origin-when-cross-origin");
  res.setHeader("Strict-Transport-Security","max-age=31536000; includeSubDomains");
  // ⛔ microphone=(self) إلزامي — صفحة «سمّعنا صوتك» تحتاجه
  res.setHeader("Permissions-Policy",       "microphone=(self), camera=(), geolocation=()");
  next();
});

// ── Routes ────────────────────────────────────────────────
// ── CSRF protection for admin mutations ───────────────────
// Defence in depth on top of the SameSite=Lax cookie.
// Browsers always send an Origin header on cross-site POST — reject untrusted
// origins on any state-changing /api/admin request. (Requests without an
// Origin header — curl, server-to-server — are not browser CSRF vectors.)
app.use("/api/admin", (req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) { next(); return; }
  const origin = req.headers.origin;
  if (origin && !isTrustedOrigin(origin)) {
    res.status(403).json({ error: "مصدر الطلب غير موثوق" });
    return;
  }
  next();
});

app.use(seoRouter);
app.use("/api", router);

export default app;
