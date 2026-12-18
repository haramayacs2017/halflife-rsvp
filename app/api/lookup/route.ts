import { getDB } from "@/lib/env";
import { getTelegramUser, inScope, normalizeId } from "@/lib/config";
import { findStudent, getAccountByStudent, json } from "@/lib/db";

export async function POST(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  const body = (await req.json().catch(() => null)) as { studentId?: string } | null;
  const studentId = String(body?.studentId || "").trim();
  if (!studentId) return json({ error: "student_id_required" }, 400);
  if (studentId.length > 40) return json({ error: "student_id_invalid" }, 400);

  const db = getDB();
  const idNorm = normalizeId(studentId);
  const student = await findStudent(db, idNorm);

  if (!student) return json({ found: false });

  const base = {
    found: true,
    student: {
      name: student.name,
      dept: student.dept,
      year: student.year,
      campus: student.campus,
    },
  };

  if (!inScope(student.dept)) {
    return json({ ...base, eligible: false, reason: "out_of_scope" });
  }

  const claimed = await getAccountByStudent(db, idNorm);
  if (claimed && claimed.telegram_id !== user.id) {
    return json({ ...base, eligible: true, claimed: true });
  }

  return json({ ...base, eligible: true, claimed: false });
}