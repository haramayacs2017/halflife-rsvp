"use client";

import { useMemo, useState } from "react";
import type { Guest, Status } from "@/lib/guests";

const FILTERS: { key: "all" | Status; label: string }[] = [
  { key: "all", label: "All" },
  { key: "yes", label: "Confirmed" },
  { key: "maybe", label: "Maybe" },
  { key: "pending", label: "No reply" },
  { key: "no", label: "Declined" },
];

const NEXT: Record<Status, Status> = { yes: "maybe", maybe: "no", no: "yes", pending: "yes" };
const LABEL: Record<Status, string> = { yes: "Confirmed", maybe: "Maybe", no: "Declined", pending: "No reply" };

function initials(name: string) {
  const [a, b = ""] = name.split(" ");
  return (a[0] + b[0]).toUpperCase();
}

export default function GuestTable({ guests: initial }: { guests: Guest[] }) {
  const [guests, setGuests] = useState(initial);
  const [filter, setFilter] = useState<"all" | Status>("all");
  const [q, setQ] = useState("");

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return guests.filter(
      (g) =>
        (filter === "all" || g.status === filter) &&
        (!needle ||
          g.name.toLowerCase().includes(needle) ||
          g.dept.toLowerCase().includes(needle) ||
          g.handle.toLowerCase().includes(needle)),
    );
  }, [guests, filter, q]);

  function cycle(id: number) {
    setGuests((prev) => prev.map((g) => (g.id === id ? { ...g, status: NEXT[g.status] } : g)));
  }

  function exportCsv() {
    const head = "name,handle,dept,year,status,plus,note";
    const body = rows
      .map((g) => [g.name, g.handle, g.dept, g.year, LABEL[g.status], g.plus, g.note].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([head + "\n" + body], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "halflife-rsvp.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <section className="panel table-panel">
      <div className="panel-head">
        <h2>Guest manifest</h2>
        <div className="table-tools">
          <input
            id="guest-search"
            name="q"
            className="search"
            placeholder="Search name, dept, @handle…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            aria-label="Search guests"
          />
          <button className="ghost-btn" onClick={exportCsv}>{rows.length} · Export CSV</button>
        </div>
      </div>

      <div className="chips">
        {FILTERS.map((f) => {
          const n = f.key === "all" ? guests.length : guests.filter((g) => g.status === f.key).length;
          return (
            <button
              key={f.key}
              className={`chip ${filter === f.key ? "chip-on" : ""}`}
              onClick={() => setFilter(f.key)}
            >
              {f.label} <b>{n}</b>
            </button>
          );
        })}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Guest</th>
              <th>Dept</th>
              <th>Year</th>
              <th>Status</th>
              <th className="num">+Guests</th>
              <th>Note</th>
              <th className="num">When</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((g) => (
              <tr key={g.id}>
                <td>
                  <div className="who">
                    <span className={`avatar av-${g.dept.toLowerCase()}`}>{initials(g.name)}</span>
                    <div>
                      <div className="who-name">{g.name}</div>
                      <div className="who-handle">@{g.handle}</div>
                    </div>
                  </div>
                </td>
                <td><span className="dept">{g.dept}</span></td>
                <td className="muted">{g.year}</td>
                <td>
                  <button
                    className={`pill pill-${g.status}`}
                    title="Click to cycle status"
                    onClick={() => cycle(g.id)}
                  >
                    {LABEL[g.status]}
                  </button>
                </td>
                <td className="num">{g.plus ? `+${g.plus}` : "—"}</td>
                <td className="note">{g.note || <span className="muted">—</span>}</td>
                <td className="num muted">{g.at}</td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="empty">No guests match that filter.</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
