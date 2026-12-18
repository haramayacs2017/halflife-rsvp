"use client";

import { useEffect, useRef } from "react";

export default function ConfirmClient({ token, name, dept, year }: { token: string; name: string; dept: string | null; year: string | null }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    (async () => {
      try {
        const QRCode = (await import("qrcode")).default;
        const confirmUrl = `https://halflife-rsvp.naolmid-tg.workers.dev/confirm/${token}`;
        await QRCode.toCanvas(canvas, confirmUrl, {
          width: 560,
          margin: 2,
          color: { dark: "#060605", light: "#ffffff" },
        });
        canvas.style.removeProperty("width");
        canvas.style.removeProperty("height");
      } catch { /* ignore */ }
    })();
  }, [token]);

  return (
    <main className="confirm-page">
      <div className="confirm-shell">
        <h1 className="confirm-title">Half Life Confirmation</h1>
        <p className="confirm-copy">This QR code verifies your RSVP at entry.</p>

        <div className="confirm-card">
          <div className="confirm-name">{name}</div>
          {dept && year && <div className="confirm-meta">{dept} · {year}</div>}
          <div className="confirm-meta">Half Life</div>
          <div className="confirm-meta">Date: TBD</div>
          <div className="confirm-meta">Venue: TBD</div>
          <div className="confirm-token">Token: <code>{token.slice(0, 8)}…</code></div>
          <div className="qr-frame"><canvas ref={canvasRef} className="qr-canvas" aria-label="Confirmation QR" /></div>
        </div>

        <p className="confirm-copy">Show this screen at the entrance.</p>
        <a className="primary-btn" href="https://t.me/haramayaaccessbot?start=halflife">Back to Bot</a>
      </div>
    </main>
  );
}