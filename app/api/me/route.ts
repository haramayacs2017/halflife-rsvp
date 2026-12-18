import { getDB } from "@/lib/env";
import { getTelegramUser, isAdmin } from "@/lib/config";
import { getAccount, getEvent, getRsvp, json } from "@/lib/db";

export async function GET(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  const db = getDB();
  const event = await getEvent(db);
  if (!event) return json({ error: "event_not_configured" }, 500);

  const account = await getAccount(db, user.id);
  const rsvp = account ? await getRsvp(db, event.id, user.id) : null;

  return json({
    user: { id: user.id, first_name: user.first_name, username: user.username },
    admin: isAdmin(user),
    event,
    account,
    rsvp,
  });
}
