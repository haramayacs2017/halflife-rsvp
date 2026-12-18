import { getDB } from "@/lib/env";
import { getTelegramUser, isAdmin } from "@/lib/config";
import { getEvent, json } from "@/lib/db";

type GuestRow = {
  telegram_id: number;
  telegram_username: string | null;
  student_id: string | null;
  full_name: string;
  dept: string | null;
  section: string | null;
  year: string | null;
  verified: number;
  created_at: string;
  status: "yes" | "no" | null;
  plus_ones: number | null;
  note: string | null;
  updated_at: string | null;
  confirmation_token: string | null;
  appeal_status: "pending" | "approved" | "rejected" | null;
};

export async function GET(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);
  if (!isAdmin(user)) return json({ error: "forbidden" }, 403);

  const db = getDB();
  const event = await getEvent(db);
  if (!event) return json({ error: "event_not_configured" }, 500);

  const { results } = await db
    .prepare(
      `SELECT a.telegram_id, a.telegram_username, a.student_id, a.full_name, a.dept,
              a.section, a.year, a.verified, a.created_at,
              r.status, r.plus_ones, r.note, r.confirmation_token, r.updated_at,
              ap.status as appeal_status
       FROM accounts a
       LEFT JOIN rsvps r ON r.telegram_id = a.telegram_id AND r.event_id = ?
       LEFT JOIN (
         SELECT student_id_norm, status
         FROM appeals
         WHERE status IN ('pending', 'approved', 'rejected')
       ) ap ON ap.student_id_norm = a.student_id_norm
       ORDER BY a.created_at DESC`,
    )
    .bind(event.id)
    .all<GuestRow>();

  const guests = results ?? [];
  const yes = guests.filter((g) => g.status === "yes");
  const stats = {
    total: guests.length,
    yes: yes.length,
    no: guests.filter((g) => g.status === "no").length,
    pending: guests.filter((g) => !g.status).length,
    headcount: yes.length,
    capacity: event.capacity ?? 0,
  };

  return json({ event, guests, stats });
}

export async function PATCH(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);
  if (!isAdmin(user)) return json({ error: "forbidden" }, 403);

  const body = (await req.json().catch(() => null)) as {
    telegramId?: number;
    section?: string;
    year?: string;
  } | null;
  const telegramId = Number(body?.telegramId);
  const section = String(body?.section ?? "").replace(/\s+/g, " ").trim().slice(0, 20) || null;
  const year = String(body?.year ?? "").replace(/\s+/g, " ").trim().slice(0, 20) || null;
  if (!telegramId) return json({ error: "telegram_id_required" }, 400);

  const validYears = ["1st", "2nd", "3rd", "4th", "5th"];
  if (year && !validYears.includes(year)) {
    return json({ error: "year_invalid" }, 400);
  }

  const db = getDB();
  const result = await db
    .prepare("UPDATE accounts SET section = ?, year = ?, updated_at = datetime('now') WHERE telegram_id = ?")
    .bind(section, year, telegramId)
    .run();

  if (!result.meta.changes) return json({ error: "not_found" }, 404);
  return json({ ok: true, section, year });
}