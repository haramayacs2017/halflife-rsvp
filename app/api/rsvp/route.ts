import { getDB } from "@/lib/env";
import { getTelegramUser } from "@/lib/config";
import { getAccount, getEvent, getRsvp, json } from "@/lib/db";

const STATUSES = ["yes", "no"] as const;

function generateToken() {
  const array = new Uint8Array(16);
  crypto.getRandomValues(array);
  return Array.from(array, (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function POST(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  const db = getDB();
  const account = await getAccount(db, user.id);
  if (!account) return json({ error: "no_account" }, 409);

  const event = await getEvent(db);
  if (!event) return json({ error: "event_not_configured" }, 500);
  if (event.status !== "open") return json({ error: "event_closed" }, 403);

  const body = (await req.json().catch(() => null)) as {
    status?: string;
    note?: string;
  } | null;

  const status = String(body?.status || "") as (typeof STATUSES)[number];
  if (!STATUSES.includes(status)) return json({ error: "status_invalid" }, 400);

  const note = String(body?.note ?? "").replace(/\s+/g, " ").trim().slice(0, 200) || null;
  const token = status === "yes" ? generateToken() : null;

  const existing = await db
    .prepare("SELECT status FROM rsvps WHERE event_id = ? AND telegram_id = ?")
    .bind(event.id, user.id)
    .first<{ status: "yes" | "no" }>();

  if (status === "yes") {
    const yesCount = await db
      .prepare("SELECT COUNT(*) AS c FROM rsvps WHERE event_id = ? AND status = 'yes'")
      .bind(event.id)
      .first<{ c: number }>();
    if (yesCount && yesCount.c >= (event.capacity ?? 9999)) {
      if (!existing || existing.status !== "yes") {
        return json({ error: "event_full" }, 403);
      }
    }
  }

  await db
    .prepare(
      `INSERT INTO rsvps (event_id, telegram_id, status, plus_ones, note, confirmation_token, updated_at)
       VALUES (?, ?, ?, 0, ?, ?, datetime('now'))
       ON CONFLICT(event_id, telegram_id) DO UPDATE SET
         status = excluded.status,
         plus_ones = 0,
         note = excluded.note,
         confirmation_token = excluded.confirmation_token,
         updated_at = datetime('now')`,
    )
    .bind(event.id, user.id, status, note, token)
    .run();

  const rsvp = await getRsvp(db, event.id, user.id);
  return json({ rsvp });
}