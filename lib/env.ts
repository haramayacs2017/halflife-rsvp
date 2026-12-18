import type { D1Database } from "@cloudflare/workers-types";
import { getCloudflareContext } from "@opennextjs/cloudflare";

export type AppEnv = CloudflareEnv & {
  DB: D1Database;
  BOT_TOKEN?: string;
  ALLOW_DEV_AUTH?: string;
  DEV_TELEGRAM_ID?: string;
  ADMIN_TELEGRAM_IDS?: string;
};

export function getEnv(): AppEnv {
  const nodeEnv = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process
    ?.env;
  try {
    return { ...(nodeEnv ?? {}), ...getCloudflareContext().env } as AppEnv;
  } catch {
    return (nodeEnv ?? {}) as unknown as AppEnv;
  }
}

export function getDB(): D1Database {
  return getEnv().DB;
}
