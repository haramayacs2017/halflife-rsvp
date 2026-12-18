import { getDB } from "@/lib/env";
import { getTelegramUser, isAdmin } from "@/lib/config";
import { findStudent, json } from "@/lib/db";

type AppealRow = {
  id: number;
  telegram_id: number;
  telegram_username: string | null;
  telegram_name: string | null;
  student_id: string;
  student_id_norm: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
};

export async function GET(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);
  if (!isAdmin(user)) return json({ error: "forbidden" }, 403);

  const db = getDB();
  const { results } = await db
    .prepare(
      `SELECT * FROM appeals
       ORDER BY CASE status WHEN 'pending' THEN 0 ELSE 1 END, created_at DESC`,
    )
    .all<AppealRow>();

  return json({ appeals: results ?? [] });
}

export async function PATCH(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);
  if (!isAdmin(user)) return json({ error: "forbidden" }, 403);

  const body = (await req.json().catch(() => null)) as {
    id?: number;
    action?: string;
    note?: string;
  } | null;

  const id = Number(body?.id);
  const action = body?.action === "approve" ? "approve" : body?.action === "reject" ? "reject" : null;
  const note = String(body?.note ?? "").replace(/\s+/g, " ").trim().slice(0, 300) || null;
  if (!id || !action) return json({ error: "invalid_request" }, 400);

  const db = getDB();
  const appeal = await db
    .prepare("SELECT * FROM appeals WHERE id = ?")
    .bind(id)
    .first<AppealRow>();
  if (!appeal) return json({ error: "not_found" }, 404);
  if (appeal.status !== "pending") return json({ error: "already_resolved" }, 409);

  if (action === "reject") {
    await db
      .prepare(
        "UPDATE appeals SET status = 'rejected', admin_note = ?, resolved_at = datetime('now') WHERE id = ?",
      )
      .bind(note, id)
      .run();
    return json({ ok: true });
  }

  const student = await findStudent(db, appeal.student_id_norm);
  if (!student) return json({ error: "student_missing" }, 400);

  await db.batch([
    db
      .prepare(
        `UPDATE accounts SET student_id = NULL, student_id_norm = NULL, verified = 0,
                updated_at = datetime('now')
         WHERE student_id_norm = ? AND telegram_id <> ?`,
      )
      .bind(appeal.student_id_norm, appeal.telegram_id),
    db
      .prepare(
        `INSERT INTO accounts
          (telegram_id, telegram_username, telegram_name, student_id, student_id_norm,
           full_name, dept, verified, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, 1, datetime('now'))
         ON CONFLICT(telegram_id) DO UPDATE SET
           telegram_username = excluded.telegram_username,
           telegram_name = excluded.telegram_name,
           student_id = excluded.student_id,
           student_id_norm = excluded.student_id_norm,
           full_name = excluded.full_name,
           dept = excluded.dept,
           verified = 1,
           updated_at = datetime('now')`,
      )
      .bind(
        appeal.telegram_id,
        appeal.telegram_username,
        appeal.telegram_name ?? student.name,
        student.id,
        appeal.student_id_norm,
        student.name,
        student.dept,
      ),
    db
      .prepare(
        "UPDATE appeals SET status = 'approved', admin_note = ?, resolved_at = datetime('now') WHERE id = ?",
      )
      .bind(note, id),
  ]);

  return json({ ok: true });
}
