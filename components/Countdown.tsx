"use client";

import { useEffect, useState } from "react";

function parts(ms: number) {
  const s = Math.max(0, Math.floor(ms / 1000));
  return {
    d: Math.floor(s / 86400),
    h: Math.floor((s % 86400) / 3600),
    m: Math.floor((s % 3600) / 60),
    s: s % 60,
  };
}

export default function Countdown({ date }: { date: string }) {
  const [left, setLeft] = useState<number | null>(null);

  useEffect(() => {
    const target = new Date(date).getTime();
    const tick = () => setLeft(target - Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [date]);

  const p = left === null ? null : parts(left);

  return (
    <div className="countdown" aria-live="polite">
      {(["d", "h", "m", "s"] as const).map((k) => (
        <div className="cd-cell" key={k}>
          <span className="cd-value">
            {p ? String(p[k]).padStart(2, "0") : "--"}
          </span>
          <span className="cd-label">{k}</span>
        </div>
      ))}
    </div>
  );
}
