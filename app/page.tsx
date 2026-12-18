"use client";

import { useRef, useEffect, useState } from "react";
import Link from "next/link";
import { api } from "@/lib/client";

export default function Page() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [hasRsvp, setHasRsvp] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setReducedMotion(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    let alive = true;
    api<{ rsvp: unknown }>("/api/me")
      .then((data) => { if (alive && data.rsvp) setHasRsvp(true); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  function initParticles(canvas: HTMLCanvasElement) {
    const ctx = canvas.getContext("2d", { alpha: true, desynchronized: true })!;

    let raf = 0;
    let w = 0, h = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const particles: Array<{x:number;y:number;r:number;vx:number;vy:number;a:number;life:number}> = [];

    function resize() {
      w = canvas.width = Math.floor(window.innerWidth * dpr);
      h = canvas.height = Math.floor(window.innerHeight * dpr);
      canvas.style.width = window.innerWidth + "px";
      canvas.style.height = window.innerHeight + "px";
    }

    function spawn() {
      if (particles.length < 50 && Math.random() < 0.3) {
        const side = Math.floor(Math.random() * 4);
        let x, y, vx, vy;
        const margin = 80 * dpr;
        if (side === 0) { x = Math.random() * w; y = -margin; vx = (Math.random()-0.5)*0.2; vy = Math.random()*0.15+0.03; }
        else if (side === 1) { x = w + margin; y = Math.random() * h; vx = -(Math.random()*0.15+0.03); vy = (Math.random()-0.5)*0.2; }
        else if (side === 2) { x = Math.random() * w; y = h + margin; vx = (Math.random()-0.5)*0.2; vy = -(Math.random()*0.15+0.03); }
        else { x = -margin; y = Math.random() * h; vx = Math.random()*0.15+0.03; vy = (Math.random()-0.5)*0.2; }
        particles.push({
          x, y, r: (Math.random()*1+0.3)*dpr,
          vx: vx*dpr, vy: vy*dpr,
          a: Math.random()*0.1+0.02,
          life: 0
        });
      }
    }

    function tick() {
      ctx.clearRect(0, 0, w, h);
      spawn();

      const cx = w/2, cy = h/2;
      const maxDist = Math.hypot(w, h) * 0.5;

      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life += 0.005;

        const dx = p.x - cx, dy = p.y - cy;
        const dist = Math.hypot(dx, dy);
        const influence = Math.max(0, 1 - dist / maxDist);

        p.vx -= dx * 0.000015 * influence;
        p.vy -= dy * 0.000015 * influence;

        const alpha = p.a * (0.3 + 0.5 * influence) * (1 - p.life);
        if (alpha <= 0.01 || p.life >= 1 || p.x < -40*dpr || p.x > w+40*dpr || p.y < -40*dpr || p.y > h+40*dpr) {
          particles.splice(i, 1);
          continue;
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * (0.7 + 0.3 * influence), 0, Math.PI * 2);
        ctx.fillStyle = `rgba(110, 198, 144, ${alpha})`;
        ctx.fill();
      }

      raf = requestAnimationFrame(tick);
    }

    resize();
    tick();

    window.addEventListener("resize", resize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || reducedMotion) return;
    return initParticles(canvas);
  }, [reducedMotion]);

  return (
    <main className="page">
      <div className="atmos atmos-1" aria-hidden />
      <div className="atmos atmos-2" aria-hidden />
      <div className="atmos atmos-3" aria-hidden />

      {mounted && !reducedMotion && (
        <canvas ref={canvasRef} className="particles" aria-hidden />
      )}

      <div className="vignette" aria-hidden />
      <div className="grain" aria-hidden />

      <div className="hero-shell">
        <div className="hero-card">
          <div className="logo-wrap">
            <img
              src="/logo.png"
              alt="Haramaya University"
              width={200}
              height={200}
              className="logo"
            />
          </div>

          <p className="eyebrow">
            <span>Haramaya University</span>
            <span className="rule" aria-hidden />
            <span>Csc &amp; ISy</span>
          </p>

          <h1 className="title">
            <span className="main">Half&nbsp;Life</span>
            <span className="sub">Joint Half Life Event</span>
          </h1>

          <div className="meta-row">
            <div className="meta-item">
              <span className="meta-label">Date</span>
              <span className="meta-value">TBD</span>
            </div>
            <div className="meta-divider" aria-hidden />
            <div className="meta-item">
              <span className="meta-label">Venue</span>
              <span className="meta-value">TBD</span>
            </div>
          </div>

          <Link className="rsvp-btn" href="/rsvp">
            {hasRsvp ? "View Your RSVP" : "RSVP Now"}
          </Link>

          <p className="meta">{hasRsvp ? "You're already in" : "Opens in Haramaya Access Bot"}</p>
        </div>
      </div>
    </main>
  );
}