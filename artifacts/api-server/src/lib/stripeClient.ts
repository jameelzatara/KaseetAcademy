import Stripe from "stripe";
import { StripeSync } from "stripe-replit-sync";

export interface StripeCredentials {
  secretKey: string;
  publishableKey?: string;
  webhookSecret?: string;
}

function keyMode(key: string | undefined): "test" | "live" | null {
  if (key?.startsWith("sk_test_") || key?.startsWith("pk_test_")) return "test";
  if (key?.startsWith("sk_live_") || key?.startsWith("pk_live_")) return "live";
  return null;
}

function credentialsFromEnvironment(): StripeCredentials | null {
  const secretKey = process.env.STRIPE_SECRET_KEY?.trim();
  const publishableKey = process.env.STRIPE_PUBLISHABLE_KEY?.trim();
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET?.trim();

  if (!secretKey && !publishableKey && !webhookSecret) return null;
  if (!secretKey) {
    throw new Error("STRIPE_SECRET_KEY is required when Stripe environment secrets are configured");
  }

  const secretMode = keyMode(secretKey);
  const publishableMode = keyMode(publishableKey);
  if (secretMode && publishableMode && secretMode !== publishableMode) {
    throw new Error(`Stripe key modes do not match (${secretMode} secret, ${publishableMode} publishable)`);
  }

  return { secretKey, publishableKey, webhookSecret };
}

/**
 * Reads Stripe credentials from Replit Secrets first.
 * The connector fallback remains for older workspaces that have not migrated
 * their Stripe keys to STRIPE_* environment secrets yet.
 */
export async function getStripeCredentials(): Promise<StripeCredentials> {
  const environmentCredentials = credentialsFromEnvironment();
  if (environmentCredentials) return environmentCredentials;

  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY
    ? "repl " + process.env.REPL_IDENTITY
    : process.env.WEB_REPL_RENEWAL
      ? "depl " + process.env.WEB_REPL_RENEWAL
      : null;

  if (!hostname || !xReplitToken) {
    throw new Error(
      "Stripe credentials are missing. Set STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, and STRIPE_WEBHOOK_SECRET in Secrets.",
    );
  }

  const resp = await fetch(
    `https://${hostname}/api/v2/connection?include_secrets=true&connector_names=stripe`,
    {
      headers: { Accept: "application/json", X_REPLIT_TOKEN: xReplitToken },
      signal: AbortSignal.timeout(10_000),
    },
  );

  if (!resp.ok) {
    throw new Error(
      `Failed to fetch Stripe credentials: ${resp.status} ${resp.statusText}`,
    );
  }

  const data = await resp.json() as { items?: Array<{ settings?: Record<string, string> }> };
  const settings = data.items?.[0]?.settings;

  // Legacy connector names are retained for workspaces that still use the
  // Stripe integration instead of STRIPE_* environment secrets.
  const secretKey = settings?.secret_key ?? settings?.secret;
  if (!secretKey) {
    throw new Error(
      "Stripe integration not connected or missing secret key. Connect Stripe via Integrations.",
    );
  }

  const publishableKey = settings?.publishable_key ?? settings?.publishable;
  const webhookSecret = settings?.webhook_secret ?? settings?.webhook_signing_secret;

  return { secretKey, publishableKey, webhookSecret };
}

/**
 * Returns a fresh authenticated Stripe client.
 */
export async function getUncachableStripeClient(): Promise<Stripe> {
  const { secretKey } = await getStripeCredentials();
  return new Stripe(secretKey, { apiVersion: "2026-07-29.dahlia" });
}

/**
 * Returns a StripeSync instance for webhook management and data sync.
 */
export async function getStripeSync(): Promise<StripeSync> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) throw new Error("DATABASE_URL is required");

  const { secretKey, webhookSecret } = await getStripeCredentials();
  return new StripeSync({
    poolConfig: { connectionString: databaseUrl },
    stripeSecretKey: secretKey,
    stripeWebhookSecret: webhookSecret ?? "",
  });
}
