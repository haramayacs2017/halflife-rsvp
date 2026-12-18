import { getDB } from "@/lib/env";
import { getTelegramUser, inScope, normalizeId } from "@/lib/config";
import { findStudent, getAccount, getAccountByStudent, json } from "@/lib/db";

const clean = (v: unknown, max: number) => String(v ?? "").replace(/\s+/g, " ").trim().slice(0, max);

export async function POST(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  const db = getDB();
  const existing = await getAccount(db, user.id);
  if (existing) return json({ account: existing });

  const body = (await req.json().catch(() => null)) as {
    studentId?: string;
    fullName?: string;
    dept?: string;
    section?: string;
    year?: string;
  } | null;

  const studentIdRaw = clean(body?.studentId, 40);
  if (!studentIdRaw) return json({ error: "student_id_required" }, 400);
  const idNorm = normalizeId(studentIdRaw);
  if (!idNorm) return json({ error: "student_id_invalid" }, 400);

  const claimed = await getAccountByStudent(db, idNorm);
  if (claimed && claimed.telegram_id !== user.id) {
    return json({ error: "claimed" }, 409);
  }

  const student = await findStudent(db, idNorm);
  const section = clean(body?.section, 20) || null;
  const yearInput = clean(body?.year, 20) || null;

  let studentId: string;
  let fullName: string;
  let dept: string;
  let year: string | null;
  let verified: number;

  if (student) {
    if (!inScope(student.dept)) {
      return json({ error: "out_of_scope", dept: student.dept }, 403);
    }
    studentId = student.id;
    fullName = student.name;
    dept = student.dept ?? "";
    year = student.year ?? yearInput;
    verified = 1;
  } else {
    const manualName = clean(body?.fullName, 120);
    const manualDept = clean(body?.dept, 20);
    if (manualName.length < 2) return json({ error: "name_required" }, 400);
    if (!inScope(manualDept)) return json({ error: "dept_required" }, 400);
    studentId = studentIdRaw;
    fullName = manualName;
    dept = manualDept.toLowerCase() === "csc" ? "CSc" : "ISy";
    year = yearInput;
    verified = 0;
  }

  const validYears = ["1st", "2nd", "3rd", "4th", "5th"];
  if (year && !validYears.includes(year)) {
    return json({ error: "year_invalid" }, 400);
  }

  const telegramName = clean(
    [user.first_name, user.last_name].filter(Boolean).join(" "),
    120,
  ) || fullName;

  await db
    .prepare(
      `INSERT INTO accounts
        (telegram_id, telegram_username, telegram_name, student_id, student_id_norm,
         full_name, dept, section, year, verified, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(telegram_id) DO UPDATE SET
        telegram_username = excluded.telegram_username,
        telegram_name = excluded.telegram_name,
        student_id = excluded.student_id,
        student_id_norm = excluded.student_id_norm,
        full_name = excluded.full_name,
        dept = excluded.dept,
        section = excluded.section,
        year = excluded.year,
        verified = excluded.verified,
        updated_at = datetime('now')`,
    )
    .bind(
      user.id,
      user.username ?? null,
      telegramName,
      studentId,
      idNorm,
      fullName,
      dept,
      section,
      year,
      verified,
    )
    .run();

  const account = await getAccount(db, user.id);
  return json({ account });
}