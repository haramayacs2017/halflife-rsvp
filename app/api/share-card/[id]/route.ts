import { getDB } from "@/lib/env";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const id = (await params).id.replace(/\.png$/, "");
  const db = getDB();
  const row = await db
    .prepare("SELECT data FROM share_cards WHERE id = ?")
    .bind(id)
    .first<{ data: string }>();
  if (!row) return new Response("Not found", { status: 404 });

  const bin = atob(row.data);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);

  const download = new URL(req.url).searchParams.has("download");
  return new Response(bytes, {
    headers: {
      "content-type": "image/png",
      "content-disposition": download
        ? 'attachment; filename="half-life.png"'
        : 'inline; filename="half-life.png"',
      "access-control-allow-origin": "*",
      "cache-control": "public, max-age=86400, immutable",
    },
  });
}
