import type { Metadata } from "next";
import { headers } from "next/headers";
import { getDB } from "@/lib/env";

const BOT = "https://t.me/haramayaaccessbot?start=halflife";

async function getCard(id: string) {
  try {
    const db = getDB();
    return await db
      .prepare("SELECT label FROM share_cards WHERE id = ?")
      .bind(id)
      .first<{ label: string | null }>();
  } catch {
    return null;
  }
}

async function baseUrl() {
  const h = await headers();
  const host = h.get("host") ?? "halflife-rsvp.naolmid-tg.workers.dev";
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const card = await getCard(id);
  const base = await baseUrl();
  const image = `${base}/api/share-card/${id}.png`;
  const name = card?.label ?? "A friend";
  const title = `${name} is going to Half Life`;
  const description =
    "Joint Half Life Event · Haramaya University CSc & ISy. Tap to RSVP in @haramayaaccessbot.";

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "website",
      images: [{ url: image, width: 720, height: 960, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [image],
    },
  };
}

export default async function SharePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const card = await getCard(id);

  return (
    <main className="share-page">
      <div className="share-shell">
        <p className="flow-kicker">Joint Half Life Event</p>
        <h1 className="flow-title">You&apos;re invited</h1>

        {card ? (
          <img
            className="share-canvas"
            src={`/api/share-card/${id}.png`}
            alt={`${card.label ?? "A friend"} is going to Half Life`}
            width={720}
            height={960}
          />
        ) : (
          <p className="card-copy">This invite has expired. Open the bot to RSVP.</p>
        )}

        <a className="primary-btn share-cta" href={BOT}>
          RSVP in Telegram
        </a>

        <p className="flow-foot">Haramaya University · CSc &amp; ISy</p>
      </div>
    </main>
  );
}
