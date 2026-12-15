/* BREATH — abstract breathing orb (canvas). Used as the landing hero visual.
 * Layered, softly morphing rings around a glowing core that expands and
 * contracts on a calm 4s-in / 6s-out rhythm. Respects prefers-reduced-motion. */
(function () {
  const B = window.BREATH;

  function orb(canvas, { onPhase } = {}) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, dpr = 1, raf = 0, running = false, t0 = performance.now();
    const still = B.u.reduceMotion();
    const IN = 4000, OUT = 6000, CYCLE = IN + OUT;

    function resize() {
      const r = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = r.width; h = r.height;
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    const ease = (x) => 0.5 - 0.5 * Math.cos(Math.PI * x);
    function breath(ms) { // 0..1, with phase name
      const m = ms % CYCLE;
      return m < IN ? { v: ease(m / IN), phase: 'in' } : { v: 1 - ease((m - IN) / OUT), phase: 'out' };
    }
    let lastPhase = '';

    function frame(now) {
      const ms = now - t0;
      const { v, phase } = still ? { v: 0.5, phase: 'in' } : breath(ms);
      if (onPhase && phase !== lastPhase) { lastPhase = phase; onPhase(phase); }
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, cy = h / 2, base = Math.min(w, h) * 0.5;
      const s = 0.74 + v * 0.26;

      // soft outer glow
      let g = ctx.createRadialGradient(cx, cy, base * 0.1, cx, cy, base * 1.05);
      g.addColorStop(0, 'rgba(119,185,149,' + (0.22 + v * 0.14) + ')');
      g.addColorStop(0.55, 'rgba(119,185,149,0.06)');
      g.addColorStop(1, 'rgba(119,185,149,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

      // morphing rings
      const T = ms / 1000;
      const rings = 7;
      ctx.globalCompositeOperation = 'lighter';
      for (let k = 0; k < rings; k++) {
        const f = k / (rings - 1);
        const r0 = base * (0.42 + f * 0.5) * s;
        ctx.beginPath();
        const N = 140;
        for (let i = 0; i <= N; i++) {
          const a = (i / N) * Math.PI * 2;
          const wob = still ? 0 : (Math.sin(a * 3 + T * 0.55 + k * 0.9) * 0.018 + Math.sin(a * 5 - T * 0.4 + k * 1.7) * 0.012 + Math.sin(a * 2 + T * 0.3 - k) * 0.02) * (0.6 + f);
          const rr = r0 * (1 + wob);
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.closePath();
        ctx.strokeStyle = `rgba(${150 + k * 8},${211 - k * 4},${178 - k * 2},${0.5 - f * 0.34})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        if (k === 1 || k === 3) { ctx.fillStyle = `rgba(119,185,149,${0.035 + v * 0.025})`; ctx.fill(); }
      }
      ctx.globalCompositeOperation = 'source-over';

      // luminous core
      const cr = base * 0.34 * s;
      g = ctx.createRadialGradient(cx - cr * 0.25, cy - cr * 0.3, cr * 0.1, cx, cy, cr);
      g.addColorStop(0, '#E9F7EE'); g.addColorStop(0.45, '#7FE0B0'); g.addColorStop(1, '#4F9A75');
      ctx.beginPath(); ctx.arc(cx, cy, cr, 0, Math.PI * 2); ctx.fillStyle = g;
      ctx.shadowColor = 'rgba(159,211,178,0.55)'; ctx.shadowBlur = 40 + v * 30; ctx.fill(); ctx.shadowBlur = 0;

      // drifting particles
      if (!still) {
        for (let i = 0; i < 18; i++) {
          const a = i * 2.399 + T * 0.06 * (1 + (i % 3) * 0.3);
          const rr = base * (0.55 + ((i * 37) % 50) / 100) * (0.95 + v * 0.1);
          const x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.96;
          ctx.beginPath(); ctx.arc(x, y, 1 + (i % 3) * 0.6, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(216,235,221,${0.15 + 0.35 * Math.abs(Math.sin(T * 0.5 + i))})`; ctx.fill();
        }
      }
      if (running) raf = requestAnimationFrame(frame);
    }

    function start() { if (running) return; running = true; t0 = performance.now(); raf = requestAnimationFrame(frame); }
    function stop() { running = false; cancelAnimationFrame(raf); }
    resize(); frame(performance.now());
    const ro = 'ResizeObserver' in window ? new ResizeObserver(() => { resize(); if (!running) frame(performance.now()); }) : null;
    if (ro) ro.observe(canvas); else window.addEventListener('resize', resize);
    const io = new IntersectionObserver((e) => (e[0].isIntersecting && !still ? start() : stop()));
    io.observe(canvas);
    return { destroy() { stop(); io.disconnect(); ro && ro.disconnect(); } };
  }
  B.orb = orb;
})();
