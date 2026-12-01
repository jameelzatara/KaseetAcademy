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
 * Reads Stripe credentials from the STRIPE_* environment variables
 * (STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, STRIPE_WEBHOOK_SECRET).
 */
export async function getStripeCredentials(): Promise<StripeCredentials> {
  const environmentCredentials = credentialsFromEnvironment();
  if (environmentCredentials) return environmentCredentials;
  throw new Error(
    "Stripe credentials are missing. Set STRIPE_SECRET_KEY, STRIPE_PUBLISHABLE_KEY, and STRIPE_WEBHOOK_SECRET.",
  );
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
