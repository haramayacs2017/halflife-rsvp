import type { D1Database } from "@cloudflare/workers-types";

declare global {
  interface CloudflareEnv {
    DB: D1Database;
    BOT_TOKEN?: string;
    ALLOW_DEV_AUTH?: string;
    DEV_TELEGRAM_ID?: string;
    ADMIN_TELEGRAM_IDS?: string;
  }
}

export {};
