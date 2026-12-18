import { useEffect, useRef } from 'react';
import { compileEval } from '../engine/mathSolvers';

interface StationaryPoint {
  x: number;
  y: number;
  z: number;
  r: string;
}

export function Surface3DPlot({
  fnExpr,
  pts,
}: {
  fnExpr: string;
  pts: StationaryPoint[];
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let evaluator: (scope: Record<string, number>) => number;
    try {
      evaluator = compileEval(fnExpr);
    } catch {
      return;
    }

    const W = cv.width;
    const H = cv.height;
    const N = 40;
    const R = 5;
    let az = -60;
    let el = 30;

    const zs: number[][] = [];
    let zl = 1e300;
    let zh = -1e300;
    for (let i = 0; i <= N; i++) {
      const row: number[] = [];
      for (let j = 0; j <= N; j++) {
        let z = NaN;
        try {
          z = evaluator({
            x: -R + (2 * R * i) / N,
            y: -R + (2 * R * j) / N,
          });
        } catch {
          z = NaN;
        }
        const ok = Number.isFinite(z) && Math.abs(z) < 1e6;
        row.push(ok ? z : NaN);
        if (ok) {
          zl = Math.min(zl, z);
          zh = Math.max(zh, z);
        }
      }
      zs.push(row);
    }

    pts.forEach((p) => {
      if (Number.isFinite(p.z)) {
        zl = Math.min(zl, p.z);
        zh = Math.max(zh, p.z);
      }
    });

    if (!Number.isFinite(zl)) {
      zl = -1;
      zh = 1;
    }
    if (zh - zl < 1e-9) {
      zh += 1;
      zl -= 1;
    }

    const zc = (zh + zl) / 2;
    const zk = 1.4 / (zh - zl);
    const stops = [
      [68, 1, 84],
      [59, 82, 139],
      [33, 145, 140],
      [94, 201, 98],
      [253, 231, 37],
    ];
    const vir = (tRaw: number): number[] => {
      const t = Math.min(1, Math.max(0, tRaw)) * 4;
      const k = Math.min(3, Math.floor(t));
      const f = t - k;
      return stops[k].map((v, n) => Math.round(v + (stops[k + 1][n] - v) * f));
    };

    const col: Record<string, string> = {
      'Max point': '#ff3b3b',
      'Min point': '#3ddc97',
      'Saddle point': '#ffa500',
      Inconclusive: '#aaa',
    };

    const project = (x: number, y: number, z: number): [number, number, number] => {
      const u = x / R;
      const v = y / R;
      const w = (z - zc) * zk;
      const a = (az * Math.PI) / 180;
      const e = (el * Math.PI) / 180;
      const c = [Math.cos(a) * Math.cos(e), Math.sin(a) * Math.cos(e), Math.sin(e)];
      const r = [-Math.sin(a), Math.cos(a), 0];
      const up = [-Math.cos(a) * Math.sin(e), -Math.sin(a) * Math.sin(e), Math.cos(e)];
      const S = W * 0.3;
      return [
        W / 2 + S * (u * r[0] + v * r[1]),
        H / 2 + 20 - S * (u * up[0] + v * up[1] + w * up[2]),
        u * c[0] + v * c[1] + w * c[2],
      ];
    };

    const draw = () => {
      ctx.fillStyle = '#1B1014';
      ctx.fillRect(0, 0, W, H);
      const zb = zl;
      const zt = zh;
      const drawLine = (a: [number, number, number], b: [number, number, number]) => {
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      };
      ctx.strokeStyle = '#482B34';
      ctx.lineWidth = 1;
      const cs: [number, number][] = [
        [-R, -R],
        [R, -R],
        [R, R],
        [-R, R],
      ];
      for (let k = 0; k < 4; k++) {
        const a = cs[k];
        const b = cs[(k + 1) % 4];
        drawLine(project(a[0], a[1], zb), project(b[0], b[1], zb));
        drawLine(project(a[0], a[1], zb), project(a[0], a[1], zt));
        drawLine(project(a[0], a[1], zt), project(b[0], b[1], zt));
      }

      const quads: Array<{ pp: [number, number, number][]; d: number; z: number }> = [];
      for (let i = 0; i < N; i++) {
        for (let j = 0; j < N; j++) {
          const zz = [zs[i][j], zs[i + 1][j], zs[i + 1][j + 1], zs[i][j + 1]];
          if (zz.some(Number.isNaN)) continue;
          const xi = [i, i + 1, i + 1, i];
          const yj = [j, j, j + 1, j + 1];
          const pp = zz.map((z, n) => project(-R + (2 * R * xi[n]) / N, -R + (2 * R * yj[n]) / N, z));
          quads.push({
            pp,
            d: (pp[0][2] + pp[1][2] + pp[2][2] + pp[3][2]) / 4,
            z: (zz[0] + zz[1] + zz[2] + zz[3]) / 4,
          });
        }
      }
      quads.sort((a, b) => a.d - b.d);
      quads.forEach((o) => {
        const rgb = vir((o.z - zl) / (zh - zl));
        const s = `rgba(${rgb.join(',')},0.78)`;
        ctx.fillStyle = s;
        ctx.strokeStyle = s;
        ctx.lineWidth = 1;
        ctx.beginPath();
        o.pp.forEach((p, n) => (n ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      });

      ctx.font = '13px system-ui,sans-serif';
      ctx.fillStyle = '#9a9aae';
      [-4, -2, 0, 2, 4].forEach((t) => {
        const px = project(t, -R, zb);
        ctx.fillText(String(t), px[0] - 4, px[1] + 18);
        const py = project(R, t, zb);
        ctx.fillText(String(t), py[0] + 10, py[1] + 14);
      });
      const ax = project(0, -R, zb);
      ctx.fillText('X', ax[0] - 4, ax[1] + 36);
      const ay = project(R, 0, zb);
      ctx.fillText('Y', ay[0] + 32, ay[1] + 20);

      pts.forEach((o, i) => {
        if (Math.abs(o.x) > R || Math.abs(o.y) > R) return;
        const p2 = project(o.x, o.y, o.z);
        ctx.beginPath();
        ctx.arc(p2[0], p2[1], 8, 0, Math.PI * 2);
        ctx.fillStyle = col[o.r] || '#aaa';
        ctx.fill();
        ctx.strokeStyle = '#000';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        ctx.fillStyle = '#fff';
        ctx.fillText('P' + (i + 1), p2[0] + 10, p2[1] - 8);
      });
    };

    draw();

    let dr: [number, number] | null = null;
    const onDown = (e: PointerEvent) => {
      dr = [e.clientX, e.clientY];
      cv.setPointerCapture(e.pointerId);
    };
    const onUp = () => {
      dr = null;
    };
    const onMove = (e: PointerEvent) => {
      if (!dr) return;
      az -= (e.clientX - dr[0]) * 0.5;
      el = Math.min(89, Math.max(-10, el + (e.clientY - dr[1]) * 0.4));
      dr = [e.clientX, e.clientY];
      draw();
    };

    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointermove', onMove);
    return () => {
      cv.removeEventListener('pointerdown', onDown);
      cv.removeEventListener('pointerup', onUp);
      cv.removeEventListener('pointermove', onMove);
    };
  }, [fnExpr, pts]);

  return (
    <div>
      <canvas
        ref={canvasRef}
        width={800}
        height={540}
        style={{ width: '100%', maxWidth: '800px', cursor: 'grab', touchAction: 'none' }}
      />
      <p className="fb-note" style={{ marginTop: 8, marginBottom: 0 }}>
        Drag to rotate 3D surface. Markers: Red = Max, Green = Min, Orange = Saddle.
      </p>
    </div>
  );
}

export function PolarPlot({
  r1Expr,
  r2Expr,
  thMark,
}: {
  r1Expr: string;
  r2Expr: string | null;
  thMark: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const cv = canvasRef.current;
    if (!cv) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;

    let f1: (scope: Record<string, number>) => number;
    let f2: ((scope: Record<string, number>) => number) | null = null;
    try {
      f1 = compileEval(r1Expr);
      if (r2Expr) f2 = compileEval(r2Expr);
    } catch {
      return;
    }

    const W = cv.width;
    const H = cv.height;
    ctx.fillStyle = '#1B1014';
    ctx.fillRect(0, 0, W, H);

    const pts1: [number, number][] = [];
    const pts2: [number, number][] = [];
    let maxR = 1;

    for (let i = 0; i <= 360; i++) {
      const t = (i * Math.PI) / 180;
      try {
        const v1 = f1({ theta: t });
        if (Number.isFinite(v1) && Math.abs(v1) < 100) {
          pts1.push([v1 * Math.cos(t), v1 * Math.sin(t)]);
          maxR = Math.max(maxR, Math.abs(v1));
        }
      } catch {
        // ignore isolated pole
      }
      if (f2) {
        try {
          const v2 = f2({ theta: t });
          if (Number.isFinite(v2) && Math.abs(v2) < 100) {
            pts2.push([v2 * Math.cos(t), v2 * Math.sin(t)]);
            maxR = Math.max(maxR, Math.abs(v2));
          }
        } catch {
          // ignore isolated pole
        }
      }
    }

    const cx = W / 2;
    const cy = H / 2;
    const sc = (Math.min(W, H) * 0.4) / maxR;

    ctx.strokeStyle = '#3E252D';
    ctx.lineWidth = 1;
    [0.5, 1].forEach((k) => {
      ctx.beginPath();
      ctx.arc(cx, cy, k * maxR * sc, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(20, cy);
    ctx.lineTo(W - 20, cy);
    ctx.moveTo(cx, 20);
    ctx.lineTo(cx, H - 20);
    ctx.stroke();

    const drawCurve = (pts: [number, number][], color: string) => {
      if (!pts.length) return;
      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      pts.forEach(([x, y], idx) =>
        idx ? ctx.lineTo(cx + x * sc, cy - y * sc) : ctx.moveTo(cx + x * sc, cy - y * sc)
      );
      ctx.stroke();
    };

    drawCurve(pts1, '#D898A3');
    if (pts2.length) drawCurve(pts2, '#52B788');

    try {
      const rm = f1({ theta: thMark });
      if (Number.isFinite(rm)) {
        const mx = cx + rm * Math.cos(thMark) * sc;
        const my = cy - rm * Math.sin(thMark) * sc;
        ctx.strokeStyle = '#C9A46E';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(mx, my);
        ctx.stroke();
        ctx.fillStyle = '#C9A46E';
        ctx.beginPath();
        ctx.arc(mx, my, 5, 0, Math.PI * 2);
        ctx.fill();
      }
    } catch {
      // ignore invalid thMark
    }
  }, [r1Expr, r2Expr, thMark]);

  return (
    <div>
      <canvas ref={canvasRef} width={600} height={400} style={{ width: '100%', maxWidth: '600px' }} />
      <p className="fb-note" style={{ marginTop: 8, marginBottom: 0 }}>
        Blue: r₁(θ){r2Expr ? ' · Green: r₂(θ)' : ''} · Orange: evaluation angle θ
      </p>
    </div>
  );
}
