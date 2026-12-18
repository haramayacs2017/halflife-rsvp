import { getDB } from "@/lib/env";
import { getTelegramUser } from "@/lib/config";
import { getEvent, json } from "@/lib/db";

export async function GET(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  const db = getDB();
  const event = await getEvent(db);
  if (!event) return json({ error: "event_not_configured" }, 500);

  const { results } = await db
    .prepare(
      `SELECT 
         COUNT(*) as total,
         SUM(CASE WHEN status = 'yes' THEN 1 ELSE 0 END) as yes_count,
         SUM(CASE WHEN status = 'no' THEN 1 ELSE 0 END) as no_count
       FROM rsvps WHERE event_id = ?`,
    )
    .bind(event.id)
    .all<{ total: number; yes_count: number; no_count: number }>();

  const stats = results?.[0] || { total: 0, yes_count: 0, no_count: 0 };
  const yesPercent = stats.total > 0 ? Math.round((stats.yes_count / stats.total) * 100) : 0;

  return json({
    total: stats.total,
    yes: stats.yes_count,
    no: stats.no_count,
    yesPercent,
  });
}