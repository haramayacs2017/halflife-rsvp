import { getDB } from "@/lib/env";
import { getTelegramUser, normalizeId } from "@/lib/config";
import { getAccountByStudent, json } from "@/lib/db";

export async function POST(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  const body = (await req.json().catch(() => null)) as {
    studentId?: string;
    reason?: string;
  } | null;

  const studentId = String(body?.studentId || "").replace(/\s+/g, " ").trim().slice(0, 40);
  const reason = String(body?.reason || "").replace(/\s+/g, " ").trim().slice(0, 500);
  if (!studentId) return json({ error: "student_id_required" }, 400);
  if (reason.length < 5) return json({ error: "reason_required" }, 400);

  const db = getDB();
  const idNorm = normalizeId(studentId);
  const claimed = await getAccountByStudent(db, idNorm);
  if (!claimed || claimed.telegram_id === user.id) {
    return json({ error: "not_claimed" }, 400);
  }

  const telegramName =
    [user.first_name, user.last_name].filter(Boolean).join(" ").slice(0, 120) || null;

  try {
    await db
      .prepare(
        `INSERT INTO appeals
          (telegram_id, telegram_username, telegram_name, student_id, student_id_norm, reason)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
      .bind(user.id, user.username ?? null, telegramName, studentId, idNorm, reason)
      .run();
  } catch {
    return json({ error: "appeal_pending" }, 409);
  }

  return json({ ok: true });
}