import Countdown from "@/components/Countdown";
import GuestTable from "@/components/GuestTable";
import { EVENT, GUESTS, stats } from "@/lib/guests";

export default function Page() {
  const s = stats(GUESTS);
  const depts = ["CSc", "ISY", "SWE", "IT"] as const;
  const feed = GUESTS.slice(0, 5);

  return (
    <div className="shell">
      <div className="scan" aria-hidden />

      <header className="topbar">
        <div className="brand">
          <span className="lambda">λ</span>
          <div>
            <div className="brand-name">BLACK MESA // RSVP</div>
            <div className="brand-sub">Haramaya University · CS &amp; IS</div>
          </div>
        </div>
        <div className="topbar-right">
          <span className="live"><i /> LIVE</span>
          <a className="btn btn-primary" href={EVENT.bot} target="_blank" rel="noreferrer">
            Open the bot
          </a>
        </div>
      </header>

      <section className="hero">
        <div className="hero-left">
          <p className="kicker">Anomalous materials division presents</p>
          <h1>
            HALF<span className="dash">—</span>LIFE
            <span className="hero-sub">{EVENT.subtitle}</span>
          </h1>
          <p className="hero-copy">
            One transmission. One response. Confirm your seat before the resonance cascade hits the
            exam schedule.
          </p>
          <div className="hero-meta">
            <div>
              <span className="meta-label">Date</span>
              <span className="meta-value">
                {new Date(EVENT.date).toLocaleDateString("en-GB", {
                  weekday: "short",
                  day: "2-digit",
                  month: "short",
                  year: "numeric",
                })}
                {" · "}
                {new Date(EVENT.date).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" })}
              </span>
            </div>
            <div>
              <span className="meta-label">Venue</span>
              <span className="meta-value">{EVENT.venue}</span>
            </div>
          </div>
        </div>

        <div className="hero-right">
          <span className="meta-label">Transmission in</span>
          <Countdown date={EVENT.date} />
          <div className="capacity">
            <div className="capacity-top">
              <span>Hall capacity</span>
              <span>
                <b>{s.headcount}</b> / {EVENT.capacity}
              </span>
            </div>
            <div className="bar">
              <span style={{ width: `${Math.min(100, s.fill)}%` }} />
            </div>
            <div className="capacity-foot">{s.fill}% of seats claimed</div>
          </div>
        </div>
      </section>

      <section className="stats">
        <Stat label="Confirmed" value={s.yes} tone="yes" sub={`${s.headcount} seats incl. +1s`} />
        <Stat label="No reply" value={s.pending} tone="pending" sub="bot will nudge" />
        <Stat label="Maybe" value={s.maybe} tone="maybe" sub="needs a follow-up" />
        <Stat label="Declined" value={s.no} tone="no" sub="removed from headcount" />
      </section>

      <div className="grid">
        <GuestTable guests={GUESTS} />

        <aside className="side">
          <section className="panel">
            <div className="panel-head"><h2>By department</h2></div>
            <ul className="dept-list">
              {depts.map((d) => {
                const n = GUESTS.filter((g) => g.dept === d).length;
                const pct = Math.round((n / GUESTS.length) * 100);
                return (
                  <li key={d}>
                    <span className="dept">{d}</span>
                    <span className="dept-bar"><i style={{ width: `${pct}%` }} /></span>
                    <span className="muted">{n}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <section className="panel">
            <div className="panel-head"><h2>Last transmissions</h2></div>
            <ul className="feed">
              {feed.map((g) => (
                <li key={g.id}>
                  <span className={`dot dot-${g.status}`} />
                  <div>
                    <div className="feed-name">{g.name}</div>
                    <div className="feed-sub">{LABEL(g.status)} · {g.at}</div>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <footer className="foot">
        <span>RSVP bot · <code>/start</code> → student ID → confirm identity → respond</span>
        <span className="muted">demo data · UI preview</span>
      </footer>
    </div>
  );
}

const LABELS: Record<string, string> = { yes: "Confirmed", no: "Declined", maybe: "Maybe", pending: "No reply" };

function LABEL(status: string) {
  return LABELS[status] ?? status;
}

function Stat({ label, value, sub, tone }: { label: string; value: number; sub: string; tone: string }) {
  return (
    <div className={`stat stat-${tone}`}>
      <span className="stat-label">{label}</span>
      <span className="stat-value">{String(value).padStart(2, "0")}</span>
      <span className="stat-sub">{sub}</span>
    </div>
  );
}
