import type { Metadata } from "next";
import { getDB } from "@/lib/env";
import { getRsvp } from "@/lib/db";
import ConfirmClient from "./ConfirmClient";

export async function generateMetadata({ params }: { params: Promise<{ token: string }> }): Promise<Metadata> {
  const { token } = await params;
  const base = "https://halflife-rsvp.naolmid-tg.workers.dev";
  return {
    title: "Half Life Confirmation",
    description: "Your Half Life RSVP confirmation.",
    openGraph: {
      title: "Half Life Confirmation",
      description: "Your Half Life RSVP confirmation.",
      type: "website",
      images: [{ url: `${base}/logo.png`, width: 511, height: 510 }],
    },
  };
}

export default async function ConfirmPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const db = getDB();
  const rsvp = await db
    .prepare(
      `SELECT r.confirmation_token, r.status, r.updated_at, a.full_name, a.dept, a.year,
              e.title, e.venue, e.starts_at
       FROM rsvps r
       JOIN accounts a ON a.telegram_id = r.telegram_id
       JOIN events e ON e.id = r.event_id
       WHERE r.confirmation_token = ?`,
    )
    .bind(token)
    .first<{
      confirmation_token: string;
      status: "yes" | "no";
      updated_at: string;
      full_name: string;
      dept: string | null;
      year: string | null;
      title: string;
      venue: string | null;
      starts_at: string;
    }>();

  if (!rsvp) {
    return (
      <main className="confirm-page">
        <div className="confirm-shell">
          <h1 className="confirm-title">Invalid Token</h1>
          <p className="confirm-copy">This confirmation token does not exist or has been revoked.</p>
          <a className="primary-btn" href="https://t.me/haramayaaccessbot?start=halflife">Open in Telegram</a>
        </div>
      </main>
    );
  }

  return <ConfirmClient token={rsvp.confirmation_token} name={rsvp.full_name} dept={rsvp.dept} year={rsvp.year} />;
}