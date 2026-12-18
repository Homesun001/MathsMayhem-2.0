import { useEffect, useRef, useState } from 'react';
import { LOGO_BANNER_DARK_URL, LOGO_BANNER_LIGHT_URL } from '../../data/vtuData';
import type { ViewId } from '../../types';

interface HomeViewProps {
  onNavigate: (view: ViewId) => void;
}

function LiveMathBannerCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [slopeText, setSlopeText] = useState('dy/dx = +0.00');

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    let rafId = 0;
    let lastSlopeUpdate = 0;
    const startTime = performance.now();

    const evalWave = (u: number, t: number) =>
      0.56 * Math.sin(u * 2.2 - t * 1.4) + 0.28 * Math.cos(u * 3.8 + t * 0.85);

    const evalSlope = (u: number, t: number) =>
      0.56 * 2.2 * Math.cos(u * 2.2 - t * 1.4) - 0.28 * 3.8 * Math.sin(u * 3.8 + t * 0.85);

    const drawFrame = (now: number) => {
      const rect = cv.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(280, Math.round(rect.width || 460));
      const h = Math.max(150, Math.round(rect.height || 192));
      if (cv.width !== w * dpr || cv.height !== h * dpr) {
        cv.width = w * dpr;
        cv.height = h * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      const cs = getComputedStyle(document.documentElement);
      const primary = cs.getPropertyValue('--blue-sec').trim() || '#1761A0';
      const accent = cs.getPropertyValue('--ok').trim() || '#15803D';
      const warn = cs.getPropertyValue('--warn').trim() || '#B45309';
      const border = cs.getPropertyValue('--border').trim() || '#DCE2E9';
      const muted = cs.getPropertyValue('--text-muted').trim() || '#94A3B8';

      const t = prefersReduced ? 0 : (now - startTime) * 0.001;
      const padX = 16;
      const midY = h * 0.54;
      const ampY = h * 0.33;

      // Fine coordinate grid
      ctx.strokeStyle = border;
      ctx.lineWidth = 1;
      ctx.globalAlpha = 0.55;
      const cols = 8;
      for (let c = 1; c < cols; c++) {
        const gx = padX + (c / cols) * (w - padX * 2);
        ctx.beginPath();
        ctx.moveTo(gx, 12);
        ctx.lineTo(gx, h - 12);
        ctx.stroke();
      }
      [-0.5, 0.5].forEach((rowFrac) => {
        const gy = midY + rowFrac * ampY * 1.4;
        ctx.beginPath();
        ctx.moveTo(padX, gy);
        ctx.lineTo(w - padX, gy);
        ctx.stroke();
      });

      // Main X/Y axes
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.moveTo(padX, midY);
      ctx.lineTo(w - padX, midY);
      ctx.moveTo(w * 0.5, 10);
      ctx.lineTo(w * 0.5, h - 10);
      ctx.stroke();

      // Secondary phase wave (dashed)
      ctx.save();
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = muted;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      const steps = 96;
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const u = (frac - 0.5) * 3.8;
        const x = padX + frac * (w - padX * 2);
        const y = midY - Math.sin(u * 2.0 + t * 0.9) * ampY * 0.58;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();

      // Soft area fill under live curve
      const grad = ctx.createLinearGradient(0, 14, 0, h - 8);
      grad.addColorStop(0, primary + '36');
      grad.addColorStop(1, primary + '00');

      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const u = (frac - 0.5) * 3.8;
        const x = padX + frac * (w - padX * 2);
        const y = midY - evalWave(u, t) * ampY;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.lineTo(w - padX, h - 6);
      ctx.lineTo(padX, h - 6);
      ctx.closePath();
      ctx.fillStyle = grad;
      ctx.fill();

      // Primary live curve
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const frac = i / steps;
        const u = (frac - 0.5) * 3.8;
        const x = padX + frac * (w - padX * 2);
        const y = midY - evalWave(u, t) * ampY;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = primary;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Vertical projection guide + Moving tangent & normal vectors
      const trackerFrac = 0.5 + 0.36 * Math.sin(t * 0.62);
      const uTrack = (trackerFrac - 0.5) * 3.8;
      const px = padX + trackerFrac * (w - padX * 2);
      const val = evalWave(uTrack, t);
      const py = midY - val * ampY;
      const slope = evalSlope(uTrack, t);

      ctx.save();
      ctx.setLineDash([3, 3]);
      ctx.strokeStyle = accent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(px, midY);
      ctx.lineTo(px, py);
      ctx.stroke();
      ctx.restore();

      const dx = 42;
      const scaleU = 3.8 / (w - padX * 2);
      const dyPx = -slope * ampY * scaleU * dx;

      // Tangent line
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px - dx, py - dyPx);
      ctx.lineTo(px + dx, py + dyPx);
      ctx.stroke();

      // Normal vector tick
      const len = Math.hypot(dx, dyPx) || 1;
      const nx = (-dyPx / len) * 20;
      const ny = (dx / len) * 20;
      ctx.strokeStyle = warn;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + nx, py + ny);
      ctx.stroke();

      // Pulsing halo & tracer dot
      ctx.fillStyle = accent;
      ctx.globalAlpha = 0.22;
      ctx.beginPath();
      ctx.arc(px, py, 9 + Math.sin(t * 4) * 2, 0, Math.PI * 2);
      ctx.fill();

      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(px, py, 4.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();

      if (!prefersReduced && now - lastSlopeUpdate > 120) {
        lastSlopeUpdate = now;
        setSlopeText(`dy/dx = ${slope >= 0 ? '+' : ''}${slope.toFixed(2)}`);
      }

      if (!prefersReduced) {
        rafId = requestAnimationFrame(drawFrame);
      }
    };

    rafId = requestAnimationFrame(drawFrame);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <div className="dash-live-plot" aria-hidden="true">
      <canvas ref={canvasRef} />
      <span className="dash-live-tag">{slopeText}</span>
      <span className="dash-live-subtag">Tangent &amp; Normal Field</span>
    </div>
  );
}

export function HomeView({ onNavigate }: HomeViewProps) {
  const [bannerImgFailed, setBannerImgFailed] = useState(false);

  return (
    <section id="homeView">
      <div className="dash-banner home-anim" style={{ animationDelay: '0ms' }}>
        <div className="dash-ambient" aria-hidden="true">
          <span className="dash-glyph" style={{ top: '12px', left: '28%', fontSize: '34px', animationDelay: '0s' }}>
            ∂
          </span>
          <span className="dash-glyph" style={{ bottom: '10px', left: '42%', fontSize: '32px', animationDelay: '1.2s' }}>
            ∇
          </span>
          <span className="dash-glyph" style={{ top: '16px', left: '52%', fontSize: '28px', animationDelay: '2.4s' }}>
            λ
          </span>
          <span className="dash-glyph" style={{ bottom: '14px', left: '19%', fontSize: '30px', animationDelay: '3.6s' }}>
            ∫
          </span>
        </div>

        <div className="dash-brand">
          <div className="dash-logo-frame">
            {!bannerImgFailed ? (
              <>
                <img
                  src={LOGO_BANNER_LIGHT_URL}
                  alt="Maths Mayhem 2.0 Official Logo"
                  className="dash-logo-light"
                  onError={() => setBannerImgFailed(true)}
                />
                <img
                  src={LOGO_BANNER_DARK_URL}
                  alt="Maths Mayhem 2.0 Official Logo"
                  className="dash-logo-dark"
                  onError={() => setBannerImgFailed(true)}
                />
              </>
            ) : (
              <svg width="76" height="76" viewBox="0 0 64 64" fill="none" aria-label="Maths Mayhem 2.0 Official Logo">
                <rect width="64" height="64" rx="10" fill="#102B49" />
                <text x="32" y="42" textAnchor="middle" fill="#FFFFFF" fontSize="26" fontWeight="700" fontFamily="serif">
                  ∑M
                </text>
              </svg>
            )}
          </div>
          <div className="dash-title-group">
            <h1>Maths Mayhem 2.0</h1>
            <p>Mathematical computing workspace for VTU CSE Semester 1 (1BMATS101)</p>
          </div>
        </div>

        <LiveMathBannerCanvas />
      </div>

      <div className="course-panel home-anim" style={{ animationDelay: '60ms' }}>
        <div>
          <span className="course-code-tag">
            <span className="live-pulse-dot" />
            1BMATS101 · VTU 2025 SCHEME
          </span>
          <h2>Calculus and Linear Algebra</h2>
          <p>VTU CSE Semester 1 · Modules 1 to 5 · 17 step-by-step symbolic and matrix solvers</p>
        </div>
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          <button type="button" className="btn" onClick={() => onNavigate('solverView')}>
            Open Solvers
          </button>
          <button type="button" className="btn alt" onClick={() => onNavigate('syllabusView')}>
            Explore Syllabus
          </button>
        </div>
      </div>

      <div className="quick-grid" style={{ marginBottom: 0 }}>
        <button
          type="button"
          className="quick-tile"
          style={{ animationDelay: '90ms' }}
          onClick={() => onNavigate('solverView')}
        >
          <div className="quick-tile-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="4" y="2" width="16" height="20" rx="2" />
              <line x1="8" y1="6" x2="16" y2="6" />
              <line x1="8" y1="12" x2="16" y2="12" />
              <line x1="8" y1="17" x2="12" y2="17" />
            </svg>
          </div>
          <div>
            <strong>Equation Solvers</strong>
            <span>17 VTU 1BMATS101 step-by-step topics</span>
          </div>
        </button>

        <button
          type="button"
          className="quick-tile"
          style={{ animationDelay: '130ms' }}
          onClick={() => onNavigate('syllabusView')}
        >
          <div className="quick-tile-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z" />
              <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z" />
            </svg>
          </div>
          <div>
            <strong>Semester 1 Syllabus</strong>
            <span>Modules 1 to 5 topic breakdown</span>
          </div>
        </button>

        <button
          type="button"
          className="quick-tile"
          style={{ animationDelay: '170ms' }}
          onClick={() => onNavigate('practiceView')}
        >
          <div className="quick-tile-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 20h9" />
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" />
            </svg>
          </div>
          <div>
            <strong>Practice Problems</strong>
            <span>VTU exam examples with worked steps</span>
          </div>
        </button>

        <button
          type="button"
          className="quick-tile"
          style={{ animationDelay: '210ms' }}
          onClick={() => onNavigate('formulaView')}
        >
          <div className="quick-tile-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          </div>
          <div>
            <strong>Formula Sheet</strong>
            <span>1BMATS101 KaTeX reference &amp; A4 PDF</span>
          </div>
        </button>

        <button
          type="button"
          className="quick-tile"
          style={{ animationDelay: '250ms' }}
          onClick={() => onNavigate('historyView')}
        >
          <div className="quick-tile-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="12" cy="12" r="10" />
              <polyline points="12 6 12 12 16 14" />
            </svg>
          </div>
          <div>
            <strong>Calculation History</strong>
            <span>Revisit saved step-by-step solutions</span>
          </div>
        </button>

        <button
          type="button"
          className="quick-tile"
          style={{ animationDelay: '290ms' }}
          onClick={() => onNavigate('settingsView')}
        >
          <div className="quick-tile-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M12 2L2 7l10 5 10-5-10-5z" />
              <path d="M2 17l10 5 10-5" />
              <path d="M2 12l10 5 10-5" />
            </svg>
          </div>
          <div>
            <strong>Install App &amp; Settings</strong>
            <span>Theme, PWA Android install &amp; offline status</span>
          </div>
        </button>
      </div>
    </section>
  );
}
