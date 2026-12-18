"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { api, ApiError, telegram, useTelegram } from "@/lib/client";

type Student = { name: string; dept: string | null; year: string | null; campus: string | null };

type Lookup = {
  found: boolean;
  student?: Student;
  eligible?: boolean;
  claimed?: boolean;
  reason?: string;
};

type Account = {
  student_id: string | null;
  full_name: string;
  dept: string | null;
  section: string | null;
  year: string | null;
  verified: number;
};

type Rsvp = {
  status: "yes" | "no";
  plus_ones: number;
  note: string | null;
  confirmation_token: string | null;
  updated_at: string;
};

type EventInfo = {
  title: string;
  subtitle: string | null;
  starts_at: string;
  venue: string | null;
  capacity: number | null;
};

type Me = {
  user: { id: number; first_name?: string; username?: string };
  admin: boolean;
  event: EventInfo;
  account: Account | null;
  rsvp: Rsvp | null;
};

type Step =
  | "loading"
  | "unauthorized"
  | "id"
  | "confirm"
  | "blocked"
  | "claimed"
  | "appeal_done"
  | "manual"
  | "rsvp"
  | "confirming"
  | "done"
  | "share";

type Stats = {
  total: number;
  yes: number;
  no: number;
  yesPercent: number;
};

const STATUS_LABEL = {
  yes: "You're in",
  no: "Can't make it",
};

export default function RsvpPage() {
  useTelegram();

  const [me, setMe] = useState<Me | null>(null);
  const [step, setStep] = useState<Step>("loading");
  const [stepKey, setStepKey] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [studentId, setStudentId] = useState("");
  const [lookup, setLookup] = useState<Lookup | null>(null);
  const [manual, setManual] = useState({ name: "", dept: "CSc", year: "" });
  const [reason, setReason] = useState("");

  const [status, setStatus] = useState<"yes" | "no">("yes");
  const [note, setNote] = useState("");
  const [saved, setSaved] = useState<Rsvp | null>(null);
  const [stats, setStats] = useState<Stats | null>(null);

  const qrCanvasRef = useRef<HTMLCanvasElement>(null);
  const [shareImg, setShareImg] = useState<string | null>(null);
  const [shareMeta, setShareMeta] = useState<{ url: string; pageUrl: string } | null>(null);
  const [saveBusy, setSaveBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    let alive = true;
    api<Me>("/api/me")
      .then((data) => {
        if (!alive) return;
        setMe(data);
        if (data.rsvp) {
          setSaved(data.rsvp);
          if (data.rsvp.status === "yes" && data.rsvp.confirmation_token) {
            setStep("done");
          } else if (data.rsvp.status === "no") {
            setStep("done");
          } else {
            setStep("rsvp");
          }
        } else {
          setStep(data.account ? "rsvp" : "id");
        }
        setStepKey(Date.now());
      })
      .catch((err) => {
        if (!alive) return;
        setStep(err instanceof ApiError && err.status === 401 ? "unauthorized" : "id");
        setStepKey(Date.now());
        if (!(err instanceof ApiError && err.status === 401)) {
          setError("Could not reach the RSVP service. Try again.");
        }
      });
    return () => { alive = false; };
  }, []);

  async function loadStats() {
    try {
      const data = await api<Stats>("/api/stats");
      setStats(data);
    } catch { /* ignore */ }
  }

  async function run<T>(fn: () => Promise<T>) {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (err) {
      const code = err instanceof ApiError ? String(err.data?.error ?? "") : "";
      setError(
        {
          claimed: "That student ID is already linked to another Telegram account.",
          out_of_scope: "This event is for CSc & ISy students only.",
          appeal_pending: "You already have an appeal waiting for review.",
          event_closed: "RSVP is closed.",
          unauthorized: "Open this inside Telegram.",
          rate_limited: "Too many requests. Please wait a moment.",
          event_full: "Event is at capacity. Only \"Can't make it\" is available.",
          year_invalid: "Year must be 1st, 2nd, 3rd, 4th, or 5th.",
          student_id_invalid: "Invalid student ID format.",
          student_id_required: "Student ID is required.",
          dept_required: "Department must be CSc or ISy.",
          name_required: "Name is required.",
          reason_required: "Please provide a reason (at least 5 characters).",
          not_claimed: "That student ID is not linked to another account.",
          no_account: "Please verify your student ID first.",
          event_not_configured: "Event not configured. Contact admin.",
          status_invalid: "Invalid RSVP status.",
        }[code] ?? "Something went wrong. Try again.",
      );
      throw err;
    } finally {
      setBusy(false);
    }
  }

  async function doLookup(e: React.FormEvent) {
    e.preventDefault();
    try {
      const result = await run(() =>
        api<Lookup>("/api/lookup", { method: "POST", body: JSON.stringify({ studentId }) }),
      );
      setLookup(result);
      if (!result.found) setStep("manual");
      else if (!result.eligible) setStep("blocked");
      else if (result.claimed) setStep("claimed");
      else setStep("confirm");
      setStepKey(Date.now());
    } catch { /* handled */ }
  }

  async function createAccount(payload: Record<string, string>) {
    const { account } = await run(() =>
      api<{ account: Account }>("/api/account", { method: "POST", body: JSON.stringify(payload) }),
    );
    setMe((prev) => (prev ? { ...prev, account } : prev));
    setStep("rsvp");
    setStepKey(Date.now());
  }

  async function confirmIdentity() {
    try {
      await createAccount({ studentId });
    } catch { /* handled */ }
  }

  async function submitManual(e: React.FormEvent) {
    e.preventDefault();
    try {
      await createAccount({ studentId, fullName: manual.name, dept: manual.dept, year: manual.year });
    } catch { /* handled */ }
  }

  async function submitAppeal(e: React.FormEvent) {
    e.preventDefault();
    try {
      await run(() => api("/api/appeals", { method: "POST", body: JSON.stringify({ studentId, reason }) }));
      setStep("appeal_done");
      setStepKey(Date.now());
    } catch { /* handled */ }
  }

  async function submitRsvp(e: React.FormEvent) {
    e.preventDefault();
    try {
      setStep("confirming");
      setStepKey(Date.now());
      const { rsvp } = await run(() =>
        api<{ rsvp: Rsvp }>("/api/rsvp", { method: "POST", body: JSON.stringify({ status, note }) }),
      );
      setSaved(rsvp);
      if (status === "yes") {
        await loadStats();
        setStep("done");
      } else {
        setStep("done");
      }
      setStepKey(Date.now());
    } catch { /* handled */ }
  }

  async function drawQrCode() {
    const canvas = qrCanvasRef.current;
    if (!canvas || !saved?.confirmation_token) return;
    try {
      const QRCode = (await import("qrcode")).default;
      const confirmUrl = `${window.location.origin}/confirm/${saved.confirmation_token}`;
      await QRCode.toCanvas(canvas, confirmUrl, {
        width: 560,
        margin: 2,
        color: { dark: "#060605", light: "#ffffff" },
      });
      canvas.style.removeProperty("width");
      canvas.style.removeProperty("height");
    } catch { /* QR generation failed */ }
  }

  async function buildShareCard(): Promise<string | null> {
    const account = me?.account;
    if (!account) return null;
    const W = 720, H = 960, dpr = Math.min(window.devicePixelRatio || 1, 2);
    const canvas = document.createElement("canvas");
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.scale(dpr, dpr);

    const rootStyle = getComputedStyle(document.documentElement);
    const serif = rootStyle.getPropertyValue("--font-serif").trim() || "Georgia, serif";
    const sans = rootStyle.getPropertyValue("--font-sans").trim() || "system-ui, sans-serif";
    const INK = "#f4f1e9", MUTED = "#9a9485", GREEN = "#6ec690";
    const setTracking = (px: number) => {
      try { (ctx as unknown as { letterSpacing?: string }).letterSpacing = `${px}px`; } catch { /* ignore */ }
    };

    const loadImage = (src: string) =>
      new Promise<HTMLImageElement | null>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null);
        img.src = src;
      });

    try { await document.fonts.ready; } catch { /* ignore */ }
    const logo = await loadImage("/logo.png");

    // Background with soft green glow
    ctx.fillStyle = "#050706";
    ctx.fillRect(0, 0, W, H);
    const glow = ctx.createRadialGradient(360, 150, 20, 360, 150, 520);
    glow.addColorStop(0, "rgba(110,198,144,0.16)");
    glow.addColorStop(0.55, "rgba(110,198,144,0.04)");
    glow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
    const bottomGlow = ctx.createRadialGradient(360, 940, 20, 360, 940, 420);
    bottomGlow.addColorStop(0, "rgba(110,198,144,0.07)");
    bottomGlow.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = bottomGlow;
    ctx.fillRect(0, 0, W, H);

    // Frosted outer card
    const cardGrad = ctx.createLinearGradient(0, 20, 0, H - 20);
    cardGrad.addColorStop(0, "rgba(255,255,255,0.065)");
    cardGrad.addColorStop(1, "rgba(255,255,255,0.02)");
    roundRect(ctx, 20, 20, W - 40, H - 40, 44);
    ctx.fillStyle = cardGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    roundRect(ctx, 20.5, 20.5, W - 41, H - 41, 44);
    ctx.stroke();

    // Logo — same presentation as the landing page
    if (logo) {
      const lw = 124, lh = 124, lx = (W - lw) / 2, ly = 56;
      ctx.save();
      ctx.shadowColor = "rgba(0,0,0,0.55)";
      ctx.shadowBlur = 28;
      ctx.shadowOffsetY = 10;
      ctx.drawImage(logo, lx, ly, lw, lh);
      ctx.restore();
    }

    // Eyebrow
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    ctx.fillStyle = MUTED;
    ctx.font = `600 16px ${sans}`;
    setTracking(3.2);
    ctx.fillText("HARAMAYA UNIVERSITY  ·  CSC & ISY", W / 2, 200);
    setTracking(0);

    // Title
    ctx.save();
    ctx.shadowColor = "rgba(110,198,144,0.32)";
    ctx.shadowBlur = 34;
    ctx.fillStyle = "#eef3ef";
    ctx.font = `italic 400 148px ${serif}`;
    ctx.fillText("Half Life", W / 2, 236);
    ctx.restore();

    // Going pill
    ctx.font = `700 24px ${sans}`;
    setTracking(1);
    const badge = "I'M GOING";
    const bw = ctx.measureText(badge).width + 72;
    const bx = (W - bw) / 2, by = 420, bh = 58;
    const pillGrad = ctx.createLinearGradient(0, by, 0, by + bh);
    pillGrad.addColorStop(0, "#93ecb8");
    pillGrad.addColorStop(1, "#5fc48c");
    ctx.save();
    ctx.shadowColor = "rgba(110,198,144,0.42)";
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 8;
    roundRect(ctx, bx, by, bw, bh, 29);
    ctx.fillStyle = pillGrad;
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = "#04130a";
    ctx.textBaseline = "middle";
    ctx.fillText(badge, W / 2, by + bh / 2 + 1);
    setTracking(0);

    // Attendee panel
    const px = 64, py = 504, pw = W - 128, ph = 150;
    const panelGrad = ctx.createLinearGradient(0, py, 0, py + ph);
    panelGrad.addColorStop(0, "rgba(255,255,255,0.07)");
    panelGrad.addColorStop(1, "rgba(255,255,255,0.025)");
    roundRect(ctx, px, py, pw, ph, 30);
    ctx.fillStyle = panelGrad;
    ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,0.12)";
    ctx.lineWidth = 1;
    roundRect(ctx, px + 0.5, py + 0.5, pw - 1, ph - 1, 30);
    ctx.stroke();

    ctx.textBaseline = "top";
    let namePx = 42;
    do {
      ctx.font = `700 ${namePx}px ${sans}`;
      if (ctx.measureText(account.full_name).width <= pw - 56) break;
      namePx -= 2;
    } while (namePx > 20);
    ctx.fillStyle = INK;
    ctx.fillText(account.full_name, W / 2, py + 28);

    ctx.fillStyle = GREEN;
    ctx.font = `600 22px ${sans}`;
    ctx.fillText([account.dept, account.year].filter(Boolean).join("  ·  "), W / 2, py + 86);
    ctx.fillStyle = MUTED;
    ctx.font = `500 18px ${sans}`;
    ctx.fillText("Date: TBD  ·  Venue: TBD", W / 2, py + 118);

    // Stats
    const cells = [
      { label: "GOING", value: stats ? String(stats.yes) : "—", accent: true },
      { label: "YES RATE", value: stats ? `${stats.yesPercent}%` : "—", accent: false },
      { label: "TOTAL RSVPS", value: stats ? String(stats.total) : "—", accent: false },
    ];
    const gap = 12, cellW = (pw - gap * 2) / 3, cellY = 678, cellH = 112;
    cells.forEach((c, i) => {
      const x = px + i * (cellW + gap);
      roundRect(ctx, x, cellY, cellW, cellH, 24);
      ctx.fillStyle = c.accent ? "rgba(110,198,144,0.12)" : "rgba(255,255,255,0.045)";
      ctx.fill();
      ctx.strokeStyle = c.accent ? "rgba(110,198,144,0.32)" : "rgba(255,255,255,0.09)";
      roundRect(ctx, x + 0.5, cellY + 0.5, cellW - 1, cellH - 1, 24);
      ctx.stroke();
      ctx.fillStyle = INK;
      ctx.font = `700 40px ${sans}`;
      ctx.fillText(c.value, x + cellW / 2, cellY + 24);
      ctx.fillStyle = MUTED;
      ctx.font = `600 12px ${sans}`;
      setTracking(1.2);
      ctx.fillText(c.label, x + cellW / 2, cellY + 78);
      setTracking(0);
    });

    // Footer: QR + handle
    try {
      const QRCode = (await import("qrcode")).default;
      const qrUrl = await QRCode.toDataURL("https://t.me/haramayaaccessbot", {
        width: 300, margin: 1, color: { dark: "#060706", light: "#ffffff" },
      });
      const qrImg = await loadImage(qrUrl);
      if (qrImg) {
        roundRect(ctx, 64, 812, 112, 112, 24);
        ctx.fillStyle = "#ffffff";
        ctx.fill();
        ctx.drawImage(qrImg, 72, 820, 96, 96);
      }
    } catch { /* ignore */ }

    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    setTracking(1.4);
    ctx.fillStyle = GREEN;
    ctx.font = `700 17px ${sans}`;
    ctx.fillText("SCAN TO RSVP", 202, 822);
    setTracking(0);
    ctx.fillStyle = INK;
    ctx.font = `700 30px ${sans}`;
    ctx.fillText("@haramayaaccessbot", 202, 848);
    ctx.fillStyle = MUTED;
    ctx.font = `500 18px ${sans}`;
    ctx.fillText("Invite your friends to Half Life", 202, 896);

    return canvas.toDataURL("image/png");
  }

  async function uploadShareCard(dataUrl: string) {
    const label = [account?.full_name, account?.dept && account?.year ? `${account.dept} · ${account.year}` : account?.dept]
      .filter(Boolean)
      .join(" · ");
    return api<{ id: string; url: string; pageUrl: string }>("/api/share-card", {
      method: "POST",
      body: JSON.stringify({ dataUrl, label }),
    });
  }

  async function shareLink() {
    const pageUrl = shareMeta?.pageUrl ?? "https://t.me/haramayaaccessbot";
    const text = "I'm going to the Half Life Event 🎉 Join me and RSVP in @haramayaaccessbot";
    const url = `https://t.me/share/url?url=${encodeURIComponent(pageUrl)}&text=${encodeURIComponent(text)}`;
    const tg = (window as unknown as { Telegram?: { WebApp?: { openTelegramLink?: (u: string) => void } } }).Telegram?.WebApp;
    if (tg?.openTelegramLink) tg.openTelegramLink(url);
    else window.open(url, "_blank", "noopener");
  }

  async function sendCardToChat() {
    if (!shareImg || saveBusy) return;
    setSaveBusy(true);
    setSent(false);
    try {
      await api<{ ok: true }>("/api/share-card/send", {
        method: "POST",
        body: JSON.stringify({ dataUrl: shareImg }),
      });
      setSent(true);
    } catch {
      setError("Couldn't send the card to chat. Try again.");
    } finally {
      setSaveBusy(false);
    }
  }

  useEffect(() => { if (step === "done") drawQrCode(); }, [step, saved?.confirmation_token]);
  useEffect(() => {
    if (step !== "share") return;
    let alive = true;
    setShareImg(null);
    setShareMeta(null);
    setSent(false);
    buildShareCard().then(async (url) => {
      if (!alive || !url) return;
      setShareImg(url);
      try {
        const meta = await uploadShareCard(url);
        if (alive) setShareMeta(meta);
      } catch { /* share still works without preview */ }
    });
    return () => { alive = false; };
  }, [step, stats]);
  useEffect(() => { if (saved?.status === "yes" && !stats) loadStats(); }, [saved?.status]);

  const event = me?.event;
  const account = me?.account;

  // If already RSVPed yes, show done immediately
  // If already RSVPed no, show done
  // Otherwise flow through steps

  return (
    <main className="flow-page">
      <div className="atmos atmos-1" aria-hidden />
      <div className="atmos atmos-2" aria-hidden />
      <div className="vignette" aria-hidden />

      <div className="flow-shell">
        <header className="flow-head">
          {step !== "loading" && step !== "unauthorized" && step !== "confirming" && step !== "done" && step !== "share" && (
            <Link href="/" className="flow-back" aria-label="Back">←</Link>
          )}
          <div>
            <p className="flow-kicker">Joint Half Life Event</p>
            <h1 className="flow-title">Half Life</h1>
          </div>
          {me?.admin && <Link href="/admin" className="flow-admin">Admin</Link>}
        </header>

        <div className="event-strip">
          <span>Date: TBD</span>
          <span className="dot" aria-hidden />
          <span>Venue: TBD</span>
        </div>

        {error && <p className="notice notice-error">{error}</p>}

        {step === "loading" && (
          <section className="card card-loading"><div className="loader"></div><p className="card-copy">Checking your account…</p></section>
        )}

        {step === "unauthorized" && (
          <section className="card"><h2 className="card-title">Open in Telegram</h2>
            <p className="card-copy">This RSVP lives inside the Haramaya Access bot. Open the bot and tap the RSVP button.</p>
          </section>
        )}

        {step === "id" && (
          <section className="card">
            <h2 className="card-title">Find your student record</h2>
            <p className="card-copy">Enter your Haramaya University student ID. We&apos;ll match it against the student records.</p>
            <form onSubmit={doLookup} className="flow-form">
              <label className="field"><span className="field-label">Student ID</span>
                <input className="input" value={studentId} onChange={(e) => setStudentId(e.target.value)} placeholder="e.g. 1175/15 or 428316" autoComplete="off" required />
              </label>
              <button className="primary-btn" disabled={busy}>{busy ? "Looking up…" : "Continue"}</button>
            </form>
          </section>
        )}

        {step === "confirm" && lookup?.student && (
          <section className="card card-confirm">
            <div className="identity">
              <div className="identity-avatar">{lookup.student.name.charAt(0)}</div>
              <p className="identity-name">{lookup.student.name}</p>
              <p className="identity-meta">{[lookup.student.dept, lookup.student.year, lookup.student.campus].filter(Boolean).join(" · ")}</p>
              <p className="identity-id">ID {studentId}</p>
            </div>
            <div className="flow-actions">
              <button className="primary-btn" onClick={confirmIdentity} disabled={busy}>{busy ? "Saving…" : "Yes, that's me"}</button>
              <button type="button" className="ghost-btn" onClick={() => { setStep("id"); setStepKey(Date.now()); }} disabled={busy}>Not me</button>
            </div>
          </section>
        )}

        {step === "blocked" && (
          <section className="card card-alert"><h2 className="card-title">Not eligible</h2>
            <p className="card-copy">This record is in {lookup?.student?.dept ?? "another department"}. The Half Life event is for CSc &amp; ISy students only.</p>
            <button type="button" className="ghost-btn" onClick={() => { setStep("id"); setStepKey(Date.now()); }}>Try another ID</button>
          </section>
        )}

        {step === "claimed" && (
          <section className="card card-alert"><h2 className="card-title">ID already linked</h2>
            <p className="card-copy">{lookup?.student?.name ?? "That student ID"} is already linked to another Telegram account. If that&apos;s yours (old account, lost access), appeal and an admin will review it.</p>
            <form onSubmit={submitAppeal} className="flow-form">
              <label className="field"><span className="field-label">Why should this ID be linked to you?</span>
                <textarea className="input textarea" value={reason} onChange={(e) => setReason(e.target.value)} rows={3} required minLength={5} maxLength={500} placeholder="Tell us why this ID belongs to you…" />
              </label>
              <div className="flow-actions">
                <button className="primary-btn" disabled={busy}>{busy ? "Sending…" : "Submit appeal"}</button>
                <button type="button" className="ghost-btn" onClick={() => { setStep("id"); setStepKey(Date.now()); }} disabled={busy}>Back</button>
              </div>
            </form>
          </section>
        )}

        {step === "appeal_done" && (
          <section className="card card-success"><div className="celebrate">✓</div><h2 className="card-title">Appeal sent</h2>
            <p className="card-copy">An admin will review it. Check back here later — if it&apos;s approved, your ID will be linked to this account.</p>
            <div className="flow-actions"><Link href="/" className="ghost-btn" onClick={() => setStepKey(Date.now())}>Back to event</Link></div>
          </section>
        )}

        {step === "manual" && (
          <section className="card"><h2 className="card-title">We couldn&apos;t find that ID</h2>
            <p className="card-copy">No problem. Enter your details and we&apos;ll set up your account. ID {studentId} will be kept for the admin to verify.</p>
            <form onSubmit={submitManual} className="flow-form">
              <label className="field"><span className="field-label">Full name</span>
                <input className="input" value={manual.name} onChange={(e) => setManual({ ...manual, name: e.target.value })} required minLength={2} maxLength={120} autoComplete="name" />
              </label>
              <div className="field-row">
                <label className="field"><span className="field-label">Department</span>
                  <select className="input" value={manual.dept} onChange={(e) => setManual({ ...manual, dept: e.target.value })}>
                    <option value="CSc">CSc</option><option value="ISY">ISy</option>
                  </select>
                </label>
                <label className="field"><span className="field-label">Year</span>
                  <select className="input" value={manual.year} onChange={(e) => setManual({ ...manual, year: e.target.value })} required>
                    <option value="" disabled>Select your year</option>
                    <option value="1st">1st year</option>
                    <option value="2nd">2nd year</option>
                    <option value="3rd">3rd year</option>
                    <option value="4th">4th year</option>
                    <option value="5th">5th year</option>
                  </select>
                </label>
              </div>
              <div className="flow-actions">
                <button className="primary-btn" disabled={busy}>{busy ? "Saving…" : "Continue"}</button>
                <button type="button" className="ghost-btn" onClick={() => { setStep("id"); setStepKey(Date.now()); }} disabled={busy}>Back</button>
              </div>
            </form>
          </section>
        )}

        {step === "rsvp" && account && (
          <section className="card card-rsvp">
            <div className="account-chip">
              <div className="account-avatar">{account.full_name.charAt(0)}</div>
              <div>
                <span className="account-name">{account.full_name}</span>
                <span className="account-meta">{[account.dept, account.year, account.section && `Section ${account.section}`].filter(Boolean).join(" · ")}{account.student_id ? ` · ${account.student_id}` : ""}</span>
              </div>
              <span className={`verified ${account.verified ? "verified-on" : ""}`}>{account.verified ? "Verified" : "Pending verification"}</span>
            </div>
            <h2 className="card-title">Are you coming?</h2>
            <form onSubmit={submitRsvp} className="flow-form">
              <div className="choice-group" role="radiogroup" aria-label="Attendance">
                {(["yes", "no"] as const).map((value) => (
                  <label className={`choice ${status === value ? "choice-on" : ""}`} key={value}>
                    <input type="radio" name="status" value={value} checked={status === value} onChange={() => setStatus(value)} />
                    <div className="choice-badge">{value === "yes" ? "✓" : "✕"}</div>
                    <span className="choice-label">{value === "yes" ? "I'm coming" : "Can't make it"}</span>
                    <span className="choice-hint">{value === "yes" ? "Count me in" : "Sit this one out"}</span>
                  </label>
                ))}
              </div>
              <label className="field"><span className="field-label">Note (optional)</span>
                <textarea className="input textarea" value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={200} placeholder="Anything we should know?" />
              </label>
              <button className="primary-btn" disabled={busy}>{busy ? "Confirming…" : "Confirm RSVP"}</button>
            </form>
          </section>
        )}

        {step === "confirming" && (
          <section className="card card-loading" style={{textAlign: "center"}}>
            <div className="loader" style={{margin: "0 auto 16px"}}></div>
            <p className="card-copy">Saving your RSVP…</p>
          </section>
        )}

        {step === "done" && saved && (
          <section className={`card card-success ${saved.status === "yes" ? "has-qr" : ""}`}>
            <div className="celebrate big">{saved.status === "yes" ? "🎉" : "✓"}</div>
            <p className="done-kicker">RSVP saved</p>
            <h2 className="card-title">{STATUS_LABEL[saved.status]}</h2>
            <p className="card-copy">
              {saved.status === "yes" && `See you there!`}
              {saved.status === "no" && "No hard feelings. The door stays open if plans change."}
            </p>

            {saved.status === "yes" && saved.confirmation_token && (
              <div className="confirmation-block">
                <h3 className="confirm-title">Your Confirmation</h3>
                <p className="confirm-desc">Show this QR code at entry. It&apos;s unique to you — don&apos;t share it.</p>
                <div className="qr-frame"><canvas ref={qrCanvasRef} className="qr-canvas" aria-label="Your private confirmation QR code" /></div>
                <p className="token-hint">Token: <code>{saved.confirmation_token.slice(0, 8)}…</code></p>
              </div>
            )}

            <div className="flow-actions">
              {saved.status === "yes" && (
                <button type="button" className="primary-btn" onClick={() => { setStep("share"); setStepKey(Date.now()); }}>
                  Share / Invite
                </button>
              )}
              <button type="button" className="ghost-btn" onClick={() => { setStep("rsvp"); setStepKey(Date.now()); }}>Edit RSVP</button>
              <button
                type="button"
                className="primary-btn"
                onClick={() => {
                  const tg = telegram() as (ReturnType<typeof telegram> & { close?: () => void }) | undefined;
                  if (tg?.initData && tg.close) tg.close();
                  else window.location.href = "/";
                }}
              >
                Done
              </button>
            </div>
          </section>
        )}

        {step === "share" && (
          <section className="card card-success">
            <h2 className="card-title">Invite your friends</h2>
            <p className="card-copy">Post this card or send it to friends — they&apos;ll see you&apos;re going and can RSVP in the bot.</p>
            {shareImg ? (
              <img className="share-canvas" src={shareImg} alt="Half Life share card" />
            ) : (
              <div className="card-loading" style={{ padding: 24 }}><div className="loader"></div></div>
            )}
            <p className="confirm-desc">
              {shareMeta ? "The link preview shows your card. Send it to friends." : "Send the card to your chat or share the invite link."}
            </p>
            <div className="flow-actions" style={{ marginTop: 0 }}>
              <button type="button" className="primary-btn" onClick={shareLink} disabled={!shareImg}>
                Share link
              </button>
              <button type="button" className="ghost-btn" onClick={sendCardToChat} disabled={!shareImg || saveBusy}>
                {saveBusy ? "Sending…" : sent ? "Sent to chat ✓" : "Send card to chat"}
              </button>
              <button type="button" className="ghost-btn" onClick={() => { setStep("done"); setStepKey(Date.now()); }}>Back</button>
            </div>
            <p className="confirm-desc">
              {sent ? "Check the bot chat — long-press the image to save it to your gallery." : "The bot sends the card to this chat so you can save it from there."}
            </p>
          </section>
        )}

        <p className="flow-foot">Half Life · Haramaya University</p>
      </div>
    </main>
  );
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
