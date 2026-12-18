import { getEnv } from "@/lib/env";
import { getTelegramUser } from "@/lib/config";
import { json } from "@/lib/db";

export async function POST(req: Request) {
  const user = await getTelegramUser(req);
  if (!user) return json({ error: "unauthorized" }, 401);

  const body = (await req.json().catch(() => null)) as { dataUrl?: string } | null;
  const dataUrl = String(body?.dataUrl ?? "");
  const prefix = "data:image/png;base64,";
  if (!dataUrl.startsWith(prefix)) return json({ error: "invalid_image" }, 400);
  const data = dataUrl.slice(prefix.length);
  if (data.length > 3_000_000) return json({ error: "image_too_large" }, 413);

  const token = getEnv().BOT_TOKEN;
  if (!token) return json({ error: "bot_unavailable" }, 503);

  const bin = atob(data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  const form = new FormData();
  form.append("chat_id", String(user.id));
  form.append("caption", "Your Half Life card 🎉 Long-press the image to save it.");
  form.append("photo", new File([bytes], "half-life.png", { type: "image/png" }));

  const res = await fetch(`https://api.telegram.org/bot${token}/sendPhoto`, {
    method: "POST",
    body: form,
  });
  const result = (await res.json().catch(() => null)) as { ok?: boolean; description?: string } | null;
  if (!res.ok || !result?.ok) {
    return json({ error: result?.description ?? "send_failed" }, 502);
  }
  return json({ ok: true });
}