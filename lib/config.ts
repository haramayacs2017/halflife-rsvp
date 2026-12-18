import { getEnv } from "./env";

export const EVENT_SLUG = "half-life-2026";
export const SCOPE_DEPTS = ["csc", "isy"];
const DEFAULT_ADMIN_IDS = [6941320246];

export type TelegramUser = {
  id: number;
  first_name?: string;
  last_name?: string;
  username?: string;
};

export function isAdmin(user: TelegramUser): boolean {
  const env = getEnv();
  const ids = env.ADMIN_TELEGRAM_IDS
    ? env.ADMIN_TELEGRAM_IDS.split(",").map((v) => Number(v.trim())).filter(Boolean)
    : DEFAULT_ADMIN_IDS;
  return ids.includes(user.id);
}

function hex(bytes: ArrayBuffer) {
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function constantTimeEqual(a: string, b: string) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function hmac(key: CryptoKey, data: string) {
  const enc = new TextEncoder();
  return crypto.subtle.sign("HMAC", key, enc.encode(data));
}

export async function verifyInitData(initData: string, botToken: string): Promise<TelegramUser | null> {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get("hash");
  if (!hash) return null;
  params.delete("hash");

  const dataCheck = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join("\n");

  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    "raw",
    enc.encode("WebAppData"),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const secret = await hmac(baseKey, botToken);
  const dataKey = await crypto.subtle.importKey(
    "raw",
    secret,
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = hex(await hmac(dataKey, dataCheck));
  if (!constantTimeEqual(signature, hash)) return null;

  const authDate = Number(params.get("auth_date") || 0);
  if (!authDate || Date.now() / 1000 - authDate > 86400) return null;

  try {
    const user = JSON.parse(params.get("user") || "null") as TelegramUser | null;
    return user?.id ? user : null;
  } catch {
    return null;
  }
}

export async function getTelegramUser(req: Request): Promise<TelegramUser | null> {
  const env = getEnv();
  const initData = req.headers.get("x-telegram-init-data") || "";
  if (initData) return verifyInitData(initData, env.BOT_TOKEN || "");
  if (env.ALLOW_DEV_AUTH === "1") {
    return {
      id: Number(env.DEV_TELEGRAM_ID || DEFAULT_ADMIN_IDS[0]),
      first_name: "Dev",
      username: "dev",
    };
  }
  return null;
}

export function normalizeId(id: string) {
  return String(id || "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase()
    .replace(/^ugpr/, "");
}

export function inScope(dept: string | null | undefined) {
  return SCOPE_DEPTS.includes(String(dept || "").toLowerCase());
}
