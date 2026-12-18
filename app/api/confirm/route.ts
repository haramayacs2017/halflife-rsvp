import { getDB } from "@/lib/env";
import { getTelegramUser } from "@/lib/config";
import { getEvent, getAccount, getRsvp, json } from "@/lib/db";

export async function GET(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  const db = getDB();
  const event = await getEvent(db);
  if (!event) return json({ error: "event_not_configured" }, 500);

  const account = await getAccount(db, user.id);
  if (!account) return json({ error: "no_account" }, 409);

  const rsvp = await getRsvp(db, event.id, user.id);
  if (!rsvp || rsvp.status !== "yes") return json({ error: "not_confirmed" }, 404);
  if (!rsvp.confirmation_token) return json({ error: "no_token" }, 404);

  const confirmUrl = `${new URL(req.url).origin}/confirm/${rsvp.confirmation_token}`;

  return json({
    token: rsvp.confirmation_token,
    confirmUrl,
    qrData: confirmUrl,
    name: account.full_name,
    event: event.title,
    venue: event.venue,
    startsAt: event.starts_at,
  });
}