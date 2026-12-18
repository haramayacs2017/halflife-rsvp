import { getDB } from "@/lib/env";
import { getTelegramUser } from "@/lib/config";
import { json } from "@/lib/db";

export async function POST(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  const body = (await req.json().catch(() => null)) as { dataUrl?: string; label?: string } | null;
  const dataUrl = String(body?.dataUrl ?? "");
  const prefix = "data:image/png;base64,";
  if (!dataUrl.startsWith(prefix)) return json({ error: "invalid_image" }, 400);
  const data = dataUrl.slice(prefix.length);
  if (data.length > 3_000_000) return json({ error: "image_too_large" }, 413);
  const label = String(body?.label ?? "").replace(/\s+/g, " ").trim().slice(0, 80) || null;

  const db = getDB();
  const id = crypto.randomUUID();
  await db
    .prepare("INSERT INTO share_cards (id, data, label) VALUES (?, ?, ?)")
    .bind(id, data, label)
    .run();

  const origin = new URL(req.url).origin;
  return json({
    id,
    url: `${origin}/api/share-card/${id}.png`,
    pageUrl: `${origin}/s/${id}`,
  });
}