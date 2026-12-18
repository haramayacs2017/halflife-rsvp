"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { api, ApiError, useTelegram } from "@/lib/client";

type Guest = {
  telegram_id: number;
  telegram_username: string | null;
  student_id: string | null;
  full_name: string;
  dept: string | null;
  section: string | null;
  year: string | null;
  verified: number;
  created_at: string;
  status: "yes" | "no" | null;
  plus_ones: number | null;
  note: string | null;
  updated_at: string | null;
  confirmation_token: string | null;
  appeal_status: "pending" | "approved" | "rejected" | null;
};

type Stats = {
  total: number;
  yes: number;
  no: number;
  pending: number;
  headcount: number;
  capacity: number;
};

type Appeal = {
  id: number;
  telegram_id: number;
  telegram_username: string | null;
  telegram_name: string | null;
  student_id: string;
  reason: string;
  status: "pending" | "approved" | "rejected";
  admin_note: string | null;
  created_at: string;
  resolved_at: string | null;
};

const STATUS_OPTS = ["all", "yes", "no", "pending"] as const;
const STATUS_TEXT: Record<string, string> = {
  all: "All",
  yes: "Yes",
  no: "No",
  pending: "Pending",
};

function csvCell(value: unknown) {
  const s = String(value ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

export default function AdminPage() {
  useTelegram();

  const [tab, setTab] = useState<"guests" | "appeals">("guests");
  const [guests, setGuests] = useState<Guest[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [appeals, setAppeals] = useState<Appeal[]>([]);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof STATUS_OPTS)[number]>("all");
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [denied, setDenied] = useState(false);
  const [busy, setBusy] = useState(false);

  async function loadAll() {
    setError(null);
    try {
      const [g, a] = await Promise.all([
        api<{ guests: Guest[]; stats: Stats }>("/api/admin/guests"),
        api<{ appeals: Appeal[] }>("/api/admin/appeals"),
      ]);
      setGuests(g.guests);
      setStats(g.stats);
      setAppeals(a.appeals);
    } catch (err) {
      if (err instanceof ApiError && (err.status === 403 || err.status === 401)) {
        setDenied(true);
      } else {
        setError("Could not load admin data.");
      }
    }
  }

  useEffect(() => {
    loadAll();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return guests.filter((g) => {
      const status = g.status ?? "pending";
      if (filter !== "all" && status !== filter) return false;
      if (!q) return true;
      return [g.full_name, g.student_id, g.telegram_username, g.dept, g.section, g.year, String(g.telegram_id)]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q));
    });
  }, [guests, query, filter]);

  async function saveSection(guest: Guest, section: string) {
    const next = section.trim();
    if ((guest.section ?? "") === next) return;
    setGuests((prev) =>
      prev.map((g) => (g.telegram_id === guest.telegram_id ? { ...g, section: next || null } : g)),
    );
    try {
      await api("/api/admin/guests", {
        method: "PATCH",
        body: JSON.stringify({ telegramId: guest.telegram_id, section: next }),
      });
    } catch {
      setError("Could not save section.");
      loadAll();
    }
  }

  async function saveYear(guest: Guest, year: string) {
    const next = year.trim();
    const validYears = ["1st", "2nd", "3rd", "4th", "5th"];
    if (next && !validYears.includes(next)) return;
    if ((guest.year ?? "") === next) return;
    setGuests((prev) =>
      prev.map((g) => (g.telegram_id === guest.telegram_id ? { ...g, year: next || null } : g)),
    );
    try {
      await api("/api/admin/guests", {
        method: "PATCH",
        body: JSON.stringify({ telegramId: guest.telegram_id, year: next }),
      });
    } catch {
      setError("Could not save year.");
      loadAll();
    }
  }

  async function resolveAppeal(appeal: Appeal, action: "approve" | "reject") {
    setBusy(true);
    setError(null);
    try {
      await api("/api/admin/appeals", {
        method: "PATCH",
        body: JSON.stringify({ id: appeal.id, action, note: notes[appeal.id] ?? "" }),
      });
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiError && err.data?.error === "student_missing"
          ? "That student ID is not in the student dataset."
          : "Could not resolve appeal.",
      );
    } finally {
      setBusy(false);
    }
  }

  function exportCsv() {
    const head = [
      "telegram_id",
      "username",
      "full_name",
      "student_id",
      "dept",
      "section",
      "year",
      "verified",
      "status",
      "appeal_status",
      "note",
    ];
    const rows = filtered.map((g) =>
      [
        g.telegram_id,
        g.telegram_username ?? "",
        g.full_name,
        g.student_id ?? "",
        g.dept ?? "",
        g.section ?? "",
        g.year ?? "",
        g.verified ? "yes" : "no",
        g.status ?? "pending",
        g.appeal_status ?? "",
        g.note ?? "",
      ]
        .map(csvCell)
        .join(","),
    );
    const blob = new Blob([[head.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "halflife-guests.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const pendingAppeals = appeals.filter((a) => a.status === "pending").length;

  return (
    <main className="flow-page">
      <div className="atmos atmos-1" aria-hidden />
      <div className="atmos atmos-2" aria-hidden />
      <div className="vignette" aria-hidden />

      <div className="flow-shell" style={{ maxWidth: 880 }}>
        <header className="flow-head">
          <Link href="/rsvp" className="flow-back" aria-label="Back to RSVP">
            ←
          </Link>
          <div>
            <p className="flow-kicker">Half Life · Organizers</p>
            <h1 className="flow-title">Admin</h1>
          </div>
        </header>

        {error && <p className="notice notice-error">{error}</p>}

        {denied && (
          <section className="card">
            <h2 className="card-title">Admins only</h2>
            <p className="card-copy">This page is restricted to the event organizers.</p>
          </section>
        )}

        {!denied && (
          <>
            <div className="flow-actions">
              <button
                type="button"
                className={tab === "guests" ? "primary-btn" : "ghost-btn"}
                onClick={() => setTab("guests")}
              >
                Guests {stats ? `(${stats.total})` : ""}
              </button>
              <button
                type="button"
                className={tab === "appeals" ? "primary-btn" : "ghost-btn"}
                onClick={() => setTab("appeals")}
              >
                Appeals {pendingAppeals ? `(${pendingAppeals})` : ""}
              </button>
            </div>

            {tab === "guests" && (
              <>
                {stats && (
                  <section className="card">
                    <div className="admin-stats">
                      <div><strong>{stats.yes}</strong><span>Yes</span></div>
                      <div><strong>{stats.no}</strong><span>No</span></div>
                      <div><strong>{stats.pending}</strong><span>No reply</span></div>
                      <div><strong>{stats.headcount}</strong><span>Headcount{stats.capacity ? ` / ${stats.capacity}` : ""}</span></div>
                    </div>
                  </section>
                )}

                <section className="card">
                  <div className="admin-tools">
                    <input
                      className="input"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search name, ID, @username…"
                      aria-label="Search guests"
                    />
                    <div className="admin-chips" role="group" aria-label="Filter by status">
                      {STATUS_OPTS.map((s) => (
                        <button
                          type="button"
                          key={s}
                          className={`chip ${filter === s ? "chip-on" : ""}`}
                          onClick={() => setFilter(s)}
                        >
                          {STATUS_TEXT[s]}
                        </button>
                      ))}
                    </div>
                    <button type="button" className="ghost-btn" onClick={exportCsv}>
                      Export CSV
                    </button>
                  </div>
                </section>

                <section className="card">
                  {filtered.length === 0 && <p className="card-copy">No guests match.</p>}
                  <div className="admin-list">
                    {filtered.map((g) => (
                      <article className="admin-row" key={g.telegram_id}>
                        <div className="admin-row-main">
                          <p className="admin-row-name">
                            {g.full_name}
                            {g.verified ? (
                              <span className="verified verified-on">Verified</span>
                            ) : (
                              <span className="verified">Unverified</span>
                            )}
                            <span className={`status-pill status-${g.status ?? "pending"}`}>
                              {g.status ?? "pending"}
                            </span>
                          </p>
                          <p className="admin-row-meta">
                            {[
                              g.student_id ?? "no ID",
                              g.dept,
                              g.year,
                              g.telegram_username ? `@${g.telegram_username}` : `tg ${g.telegram_id}`,
                            ]
                              .filter(Boolean)
                              .join(" · ")}
                          </p>
                          {g.note && <p className="admin-row-note">“{g.note}”</p>}
                        </div>
                        <label className="admin-section">
                          <span className="field-label">Section</span>
                          <input
                            className="input"
                            defaultValue={g.section ?? ""}
                            placeholder="—"
                            maxLength={20}
                            onBlur={(e) => saveSection(g, e.target.value)}
                            aria-label={`Section for ${g.full_name}`}
                          />
                        </label>
                        <label className="admin-section">
                          <span className="field-label">Year</span>
                          <input
                            className="input"
                            defaultValue={g.year ?? ""}
                            placeholder="1st–5th"
                            maxLength={10}
                            onBlur={(e) => saveYear(g, e.target.value)}
                            aria-label={`Year for ${g.full_name}`}
                          />
                        </label>
                        {g.appeal_status && (
                          <span className={`status-pill status-${g.appeal_status}`} style={{ marginTop: 8 }}>
                            Appeal: {g.appeal_status}
                          </span>
                        )}
                      </article>
                    ))}
                  </div>
                </section>
              </>
            )}

            {tab === "appeals" && (
              <section className="card">
                {appeals.length === 0 && <p className="card-copy">No appeals yet.</p>}
                <div className="admin-list">
                  {appeals.map((a) => (
                    <article className="admin-row admin-appeal" key={a.id}>
                      <div className="admin-row-main">
                        <p className="admin-row-name">
                          {a.telegram_name ?? `tg ${a.telegram_id}`}
                          <span className={`status-pill status-${a.status}`}>{a.status}</span>
                        </p>
                        <p className="admin-row-meta">
                          {[
                            `wants ID ${a.student_id}`,
                            a.telegram_username ? `@${a.telegram_username}` : `tg ${a.telegram_id}`,
                            a.created_at,
                          ]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        <p className="admin-row-note">“{a.reason}”</p>
                        {a.admin_note && <p className="admin-row-meta">Note: {a.admin_note}</p>}
                        {a.status === "pending" && (
                          <>
                            <input
                              className="input"
                              value={notes[a.id] ?? ""}
                              onChange={(e) => setNotes({ ...notes, [a.id]: e.target.value })}
                              placeholder="Admin note (optional)"
                              style={{ marginTop: 10 }}
                            />
                            <div className="flow-actions" style={{ marginTop: 10 }}>
                              <button
                                type="button"
                                className="primary-btn"
                                disabled={busy}
                                onClick={() => resolveAppeal(a, "approve")}
                              >
                                Approve & link
                              </button>
                              <button
                                type="button"
                                className="ghost-btn"
                                disabled={busy}
                                onClick={() => resolveAppeal(a, "reject")}
                              >
                                Reject
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
