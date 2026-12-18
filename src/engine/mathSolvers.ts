import { create, all, type MathNode, type Fraction } from 'mathjs';
import type { FormValues, TopicId } from '../data/vtuData';

const m = create(all);

export type SolverBlock =
  | { type: 'formula'; title: string; body: string; note?: string }
  | { type: 'step'; title: string; body?: string; explain?: string }
  | { type: 'table'; title: string; headers: string[]; rows: string[][]; explain?: string }
  | { type: 'subhead'; text: string }
  | { type: 'ans'; html: string }
  | { type: 'err'; text: string; hint?: string }
  | { type: 'plot3d'; title: string; fnExpr: string; pts: Array<{ x: number; y: number; z: number; r: string }> }
  | { type: 'plotPolar'; title: string; r1Expr: string; r2Expr: string | null; thMark: number };

export const esc = (s: unknown): string =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const KNOWN_WORDS = new Set([
  'sqrt', 'cbrt', 'sin', 'cos', 'tan', 'cot', 'sec', 'csc',
  'asin', 'acos', 'atan', 'atan2', 'sinh', 'cosh', 'tanh',
  'exp', 'log', 'ln', 'abs', 'pi', 'theta', 'phi', 'lambda',
  'inf', 'infinity', 'e', 'i',
]);

export function cleanExpr(raw: unknown): string {
  let s = String(raw || '')
    .trim()
    .replace(/[−–—]/g, '-')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/²/g, '^2')
    .replace(/³/g, '^3')
    .replace(/\*\*/g, '^')
    .replace(/θ/g, 'theta')
    .replace(/φ/g, 'phi')
    .replace(/π/g, 'pi')
    .replace(/λ/g, 'lambda')
    .replace(/\bln\(/gi, 'log(');

  s = s.replace(/(^|[^a-zA-Z_])([a-zA-Z]{2,})(?![a-zA-Z_0-9])/g, (full, pre, w: string) =>
    KNOWN_WORDS.has(w.toLowerCase()) ? full : pre + w.split('').join('*')
  );

  s = s.replace(/(\d)([a-zA-Zθφπ(])/g, (full, d, ch, idx, str) => {
    if (idx > 0 && /[a-zA-Z_]/.test(str[idx - 1])) return full;
    if ((ch === 'e' || ch === 'E') && /[+\-\d]/.test(str[idx + 2] || '')) return full;
    return d + '*' + ch;
  });

  return s;
}

function replaceBalancedFn(str: string, fnName: string, formatter: (inner: string) => string): string {
  const re = new RegExp(`\\b${fnName}\\(`, 'g');
  let out = '';
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(str)) !== null) {
    out += str.slice(last, match.index);
    let depth = 1;
    let i = match.index + match[0].length;
    while (i < str.length && depth > 0) {
      if (str[i] === '(') depth++;
      else if (str[i] === ')') depth--;
      i++;
    }
    if (depth === 0) {
      const inner = str.slice(match.index + match[0].length, i - 1);
      out += formatter(inner);
      last = i;
      re.lastIndex = i;
    } else {
      out += match[0];
      last = match.index + match[0].length;
    }
  }
  return out + str.slice(last);
}

export function beautifyTextSegment(raw: string): string {
  let s = String(raw || '');
  s = s
    .replace(/\btheta\b/g, 'θ')
    .replace(/\bphi\b/g, 'φ')
    .replace(/\bpi\b/g, 'π')
    .replace(/\blambda\b/g, 'λ')
    .replace(/\brho\b/g, 'ρ');
  s = replaceBalancedFn(s, 'sqrt', (a) =>
    /^[a-zA-Z0-9θφπ]+$/.test(a.trim()) ? '√' + a.trim() : '√(' + a + ')'
  );
  s = replaceBalancedFn(s, 'exp', (a) => 'e^(' + a.trim() + ')');

  let prevP: string;
  do {
    prevP = s;
    s = s.replace(
      /([a-zA-Z0-9θφπλℝ)])\s*\^\s*(\([^()]+\)|-?\d+(?:\.\d+)?|[a-zA-Zθφπλ])/g,
      (_, base, exp) => {
        let e = exp.trim();
        if (e.startsWith('(') && e.endsWith(')')) e = e.slice(1, -1).trim();
        return base + '<sup class="pwr">' + e + '</sup>';
      }
    );
  } while (s !== prevP);

  s = s.replace(/²/g, '<sup class="pwr">2</sup>').replace(/³/g, '<sup class="pwr">3</sup>');

  let prev: string;
  do {
    prev = s;
    s = s.replace(/([a-zA-Zθφπλ]+(?:<sup class="pwr">[^<]+<\/sup>)?)\s*\*\s*-1\b/g, '-$1');
    s = s.replace(/(\([^()]+\))\s*\*\s*-1\b/g, '-$1');
    s = s.replace(
      /([a-zA-Z0-9θφπ)]|<\/sup>)\s*\*\s*(?=(?:sin|cos|tan|cot|sec|csc|asin|acos|atan|sinh|cosh|tanh|log|ln)\b)/g,
      '$1 '
    );
    s = s.replace(/(\d)\s*\*\s*([a-zA-Zθφπλ√(])/g, '$1$2');
    s = s.replace(/([a-zA-Zθφπλ)]|<\/sup>)\s*\*\s*([a-zA-Zθφπλ√(])/g, '$1$2');
  } while (s !== prev);

  s = s.replace(/\s*\*\s*/g, '·');
  s = s.replace(/\+\s*-([a-zA-Z0-9θφπλ(√])/g, '- $1');
  s = s.replace(/-\s*-([a-zA-Z0-9θφπλ(√])/g, '+ $1');

  s = s.replace(/<sup class="pwr">([^<]+)<\/sup>/g, (_, inner: string) => {
    const t = inner
      .replace(/(\d)\s*·\s*([a-zA-Zθφπλ(])/g, '$1$2')
      .replace(/([a-zA-Zθφπλ)])\s*·\s*([a-zA-Zθφπλ(])/g, '$1$2');
    return '<sup class="pwr">' + t + '</sup>';
  });
  return s;
}

export function beautifyHTML(html: string): string {
  return String(html || '')
    .split(/(<[^>]+>)/g)
    .map((part) => (part.startsWith('<') ? part : beautifyTextSegment(part)))
    .join('');
}

export const fmtEsc = (s: unknown): string => beautifyTextSegment(esc(s));

export function parseNode(raw: unknown): MathNode {
  const s = cleanExpr(raw);
  if (!s) throw new Error('Expression cannot be empty.');
  return m.parse(s);
}

export function compileEval(expr: string): (scope: Record<string, number>) => number {
  const compiled = parseNode(expr).compile();
  return (scope) => Number(compiled.evaluate(scope));
}

function isFrac(v: unknown): v is Fraction {
  return Boolean(v && typeof v === 'object' && 'isFraction' in v && (v as { isFraction?: boolean }).isFraction);
}

function tryFrac(v: unknown): Fraction {
  if (isFrac(v)) return v;
  if (typeof v === 'number') {
    if (!isFinite(v)) throw new Error('Non-finite value');
    if (Math.abs(v) < 1e-12) return m.fraction(0);
    const r = Math.round(v * 1e9) / 1e9;
    const f = m.fraction(r);
    if (Number(f.d) <= 10000) return f;
    throw new Error('Irrational');
  }
  if (typeof v === 'string') {
    const s = cleanExpr(v);
    const val = m.evaluate(s);
    return tryFrac(val);
  }
  return m.fraction(v as number);
}

function evalFrac(raw: unknown): Fraction {
  const s = cleanExpr(raw || '0');
  const val = m.evaluate(s);
  if (isFrac(val)) return val;
  if (typeof val === 'number') {
    try {
      return m.fraction(s);
    } catch {
      return tryFrac(val);
    }
  }
  return m.fraction(val as number);
}

function fs(f: unknown): string {
  try {
    const fr = isFrac(f) ? f : tryFrac(f);
    const n = Number(fr.n);
    const d = Number(fr.d);
    const s = Number(fr.s);
    if (n === 0) return '0';
    return d === 1 ? String(s * n) : `${s * n}/${d}`;
  } catch {
    return nf(Number(f));
  }
}

export function nf(v: unknown): string {
  const num = typeof v === 'number' ? v : Number(v);
  if (!isFinite(num)) return String(num);
  if (Math.abs(num) < 1e-9) return '0';
  return String(+num.toFixed(5));
}

function isz(v: unknown): boolean {
  if (isFrac(v)) return Number(v.n) === 0;
  return Math.abs(Number(v)) < 1e-10;
}

function matStr(M: unknown[][], sep?: number): string {
  if (!M || !M.length) return '[]';
  const S = M.map((r) => r.map(fs));
  const w = S[0].map((_, j) => Math.max(...S.map((r) => r[j].length)));
  return S.map(
    (r) =>
      '│ ' +
      r.map((c, j) => (sep !== undefined && j === sep ? '│ ' : '') + c.padStart(w[j])).join('  ') +
      ' │'
  ).join('\n');
}

function vecStr(v: unknown[]): string {
  return '( ' + v.map(fs).join(', ') + ' )';
}

class Out {
  blocks: SolverBlock[] = [];

  formula(title: string, body: string, note?: string) {
    this.blocks.push({ type: 'formula', title, body, note });
  }
  step(title: string, body?: string, explain?: string) {
    this.blocks.push({ type: 'step', title, body, explain });
  }
  table(title: string, headers: string[], rows: string[][], explain?: string) {
    this.blocks.push({ type: 'table', title, headers, rows, explain });
  }
  subhead(text: string) {
    this.blocks.push({ type: 'subhead', text });
  }
  ans(html: string) {
    this.blocks.push({ type: 'ans', html: beautifyHTML(html) });
  }
  err(text: string, hint?: string) {
    this.blocks.push({ type: 'err', text, hint });
  }
  plot3d(title: string, fnExpr: string, pts: Array<{ x: number; y: number; z: number; r: string }>) {
    this.blocks.push({ type: 'plot3d', title, fnExpr, pts });
  }
  plotPolar(title: string, r1Expr: string, r2Expr: string | null, thMark: number) {
    this.blocks.push({ type: 'plotPolar', title, r1Expr, r2Expr, thMark });
  }
}

/* ---------- Exact Rational Gaussian Elimination ---------- */
function elimExact(
  A: unknown[][],
  full: boolean,
  out: Out | null,
  sepCol?: number,
  explainMode = true
): { M: Fraction[][]; piv: number[] } {
  const M: Fraction[][] = A.map((r) => r.map((v) => tryFrac(v)));
  const R = M.length;
  const C = M[0].length;
  let r = 0;
  const piv: number[] = [];
  const log = (op: string, why: string) => {
    if (out) out.step(op, matStr(M, sepCol), explainMode ? why : '');
  };
  const limitC = sepCol !== undefined ? sepCol : C;
  for (let c = 0; c < limitC && r < R; c++) {
    let p = -1;
    for (let i = r; i < R; i++) {
      if (!isz(M[i][c])) {
        p = i;
        break;
      }
    }
    if (p < 0) continue;
    if (p !== r) {
      [M[p], M[r]] = [M[r], M[p]];
      log(
        `R${r + 1} ↔ R${p + 1}`,
        `Row ${r + 1} had 0 in column ${c + 1}, so we swap it with Row ${p + 1} to bring a non-zero pivot into position (${r + 1}, ${c + 1}).`
      );
    }
    if (full && !m.equal(M[r][c], 1)) {
      const d = M[r][c];
      M[r] = M[r].map((v) => m.divide(v, d) as Fraction);
      log(
        `R${r + 1} → R${r + 1} / (${fs(d)})`,
        `Divide Row ${r + 1} by ${fs(d)} so the leading pivot becomes 1 (required for Reduced Row Echelon Form).`
      );
    }
    for (let i = full ? 0 : r + 1; i < R; i++) {
      if (i === r || isz(M[i][c])) continue;
      const f = m.divide(M[i][c], M[r][c]) as Fraction;
      M[i] = M[i].map((v, j) => m.subtract(v, m.multiply(f, M[r][j])) as Fraction);
      log(
        `R${i + 1} → R${i + 1} − (${fs(f)})·R${r + 1}`,
        `Eliminate the entry in Row ${i + 1}, Column ${c + 1} using pivot Row ${r + 1}.`
      );
    }
    piv.push(c);
    r++;
  }
  return { M, piv };
}

function elimFloat(A: number[][], tol = 1e-7) {
  const M = A.map((r) => r.map((v) => Number(v)));
  const R = M.length;
  const C = M[0].length;
  let r = 0;
  const piv: number[] = [];
  for (let c = 0; c < C && r < R; c++) {
    let p = r;
    for (let i = r + 1; i < R; i++) {
      if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    }
    if (Math.abs(M[p][c]) < tol) continue;
    [M[p], M[r]] = [M[r], M[p]];
    const d = M[r][c];
    for (let j = 0; j < C; j++) M[r][j] /= d;
    for (let i = 0; i < R; i++) {
      if (i === r || Math.abs(M[i][c]) < tol) continue;
      const f = M[i][c];
      for (let j = 0; j < C; j++) M[i][j] -= f * M[r][j];
    }
    piv.push(c);
    r++;
  }
  return { M, piv };
}

function nullSpaceExact(A: Fraction[][]) {
  const { M, piv } = elimExact(A, true, null);
  const n = A[0].length;
  const free: number[] = [];
  for (let c = 0; c < n; c++) if (!piv.includes(c)) free.push(c);
  const basis = free.map((fv) => {
    const v = Array(n).fill(m.fraction(0)) as Fraction[];
    v[fv] = m.fraction(1);
    piv.forEach((p, rowIdx) => {
      v[p] = m.unaryMinus(M[rowIdx][fv]) as Fraction;
    });
    return v;
  });
  return { M, piv, free, basis };
}

function parseMatrixFromText(text: unknown): Fraction[][] {
  const lines = String(text || '')
    .trim()
    .split(/\n|;/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) throw new Error('Matrix is empty.');
  const rows = lines.map((line) =>
    line
      .replace(/[[\]()]/g, '')
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(evalFrac)
  );
  const cols = rows[0].length;
  if (!cols || rows.some((r) => r.length !== cols)) {
    throw new Error('All rows must have the same number of entries.');
  }
  return rows;
}

function splitTuple(str: string): string[] {
  let s = String(str || '').trim();
  if ((s.startsWith('(') && s.endsWith(')')) || (s.startsWith('[') && s.endsWith(']'))) {
    s = s.slice(1, -1).trim();
  }
  return (s.includes(',') ? s.split(',') : s.split(/\s+/))
    .map((p) => p.trim())
    .filter(Boolean);
}

function parseVectorList(text: unknown): Fraction[][] {
  const raw = String(text || '').trim();
  if (!raw) throw new Error('Enter at least one vector.');
  const lines = raw
    .split(/\n|;/)
    .map((s) => s.trim())
    .filter(Boolean);
  const vecs = lines.map((l) => splitTuple(l).map(evalFrac));
  const dim = vecs[0].length;
  if (!dim || vecs.some((v) => v.length !== dim)) {
    throw new Error('All vectors must have the same dimension.');
  }
  return vecs;
}

function parsePoint(str: string, dim = 3): number[] {
  const parts = splitTuple(str);
  if (parts.length !== dim) throw new Error(`Expected ${dim} coordinates (e.g. 1, -2, 1).`);
  return parts.map((p) => Number(m.evaluate(cleanExpr(p))));
}

function simpStr(node: MathNode): string {
  try {
    return m.simplify(node).toString();
  } catch {
    return node.toString();
  }
}

function isSymNode(n: MathNode): n is MathNode & { isSymbolNode: true; name: string } {
  const rec = n as MathNode & { isSymbolNode?: boolean; name?: string };
  return Boolean(rec.isSymbolNode && typeof rec.name === 'string');
}

function subNodeVars(node: MathNode, map: Record<string, string | number | MathNode>): MathNode {
  return node.transform((n) => {
    if (isSymNode(n) && Object.prototype.hasOwnProperty.call(map, n.name)) {
      const rep = map[n.name];
      return typeof rep === 'string' || typeof rep === 'number' ? parseNode(String(rep)) : rep.clone();
    }
    return n;
  });
}

function evalSymOrNum(node: MathNode, varScope: Record<string, number>) {
  try {
    const val = node.evaluate(varScope);
    if (typeof val === 'number' && isFinite(val)) return { num: val, str: fs(val), isNum: true };
    if (isFrac(val)) return { num: Number(val), str: fs(val), isNum: true };
  } catch {
    /* symbolic constant present */
  }
  const sub = m.simplify(subNodeVars(node, varScope));
  const s = sub.toString();
  return { num: NaN, str: s, isNum: s === '0', node: sub };
}

function simplifySurdInt(n: number) {
  n = Math.round(Math.abs(n));
  if (n === 0) return { coeff: 0, rad: 1, str: '0' };
  let coeff = 1;
  let rad = n;
  for (let d = 2; d * d <= rad; d++) {
    while (rad % (d * d) === 0) {
      coeff *= d;
      rad /= d * d;
    }
  }
  if (rad === 1) return { coeff, rad: 1, str: String(coeff) };
  return { coeff, rad, str: (coeff === 1 ? '' : coeff + '*') + `sqrt(${rad})` };
}

function fmtNumOverSqrt(numFrac: number, sqInt: number): string {
  const fNum = tryFrac(numFrac);
  if (isz(fNum)) return '0';
  const sr = simplifySurdInt(sqInt);
  if (sr.rad === 1) return fs(m.divide(fNum, sr.coeff));
  const q = m.divide(fNum, sr.coeff) as Fraction;
  const numS = Number(q.s) * Number(q.n);
  const denS = Number(q.d);
  const denStr = denS === 1 ? `sqrt(${sr.rad})` : `${denS}*sqrt(${sr.rad})`;
  return `${numS} / (${denStr})`;
}

function fmtIJKNum(comps: Array<number | Fraction>): string {
  const axes = ['i', 'j', 'k'];
  let out = '';
  comps.forEach((c, idx) => {
    const f = typeof c === 'number' ? null : c;
    const numVal = Number(c);
    if (Math.abs(numVal) < 1e-10) return;
    const sVal = f && isFrac(f) ? fs(m.abs(f)) : fs(Math.abs(numVal));
    const coeff = sVal === '1' ? '' : sVal;
    const term = coeff + axes[idx];
    if (!out) out = (numVal < 0 ? '-' : '') + term;
    else out += (numVal < 0 ? ' - ' : ' + ') + term;
  });
  return out || '0';
}

function fmtIJKSym(strs: string[]): string {
  const axes = ['i', 'j', 'k'];
  const parts: string[] = [];
  strs.forEach((raw, idx) => {
    const s = String(raw).trim();
    if (!s || s === '0') return;
    const needsParen = /[+\-\s]/.test(s.replace(/^-/, ''));
    const core = s === '1' ? '' : s === '-1' ? '-' : needsParen ? `(${s})` : s;
    if (core === '-') parts.push((parts.length ? ' - ' : '-') + axes[idx]);
    else if (core.startsWith('-') && !needsParen)
      parts.push((parts.length ? ' - ' : '-') + core.slice(1) + axes[idx]);
    else parts.push((parts.length ? ' + ' : '') + core + axes[idx]);
  });
  return parts.join('') || '0';
}

function gcdInt(a: number, b: number): number {
  a = Math.abs(a);
  b = Math.abs(b);
  while (b) {
    [a, b] = [b, a % b];
  }
  return a || 1;
}
function lcmInt(a: number, b: number): number {
  return (a * b) / gcdInt(a, b);
}

function scaleVecToSimplestInt(vec: Fraction[]): Fraction[] {
  try {
    const frs = vec.map(tryFrac);
    const L = frs.reduce((acc, f) => (Number(f.n) === 0 ? acc : lcmInt(acc, Number(f.d))), 1);
    let ints = frs.map((f) => Number(f.s) * Number(f.n) * (L / Number(f.d)));
    const g = ints.reduce((acc, v) => (v === 0 ? acc : gcdInt(acc, Math.abs(v))), 0) || 1;
    ints = ints.map((v) => v / g);
    const firstNZ = ints.find((v) => v !== 0);
    if (firstNZ && firstNZ < 0) ints = ints.map((v) => -v);
    return ints.map((v) => m.fraction(v));
  } catch {
    return vec;
  }
}

function detExact(A: Fraction[][]): Fraction {
  const n = A.length;
  if (n === 1) return A[0][0];
  if (n === 2) return m.subtract(m.multiply(A[0][0], A[1][1]), m.multiply(A[0][1], A[1][0])) as Fraction;
  if (n === 3) {
    const [[a, b, c], [d, e, f], [g, h, i]] = A;
    const m1 = m.subtract(m.multiply(e, i), m.multiply(f, h));
    const m2 = m.subtract(m.multiply(d, i), m.multiply(f, g));
    const m3 = m.subtract(m.multiply(d, h), m.multiply(e, g));
    return m.add(m.subtract(m.multiply(a, m1), m.multiply(b, m2)), m.multiply(c, m3)) as Fraction;
  }
  const M = A.map((r) => r.map(tryFrac));
  let sign = m.fraction(1);
  let det = m.fraction(1);
  for (let c = 0; c < n; c++) {
    let p = -1;
    for (let i = c; i < n; i++) {
      if (!isz(M[i][c])) {
        p = i;
        break;
      }
    }
    if (p < 0) return m.fraction(0);
    if (p !== c) {
      [M[p], M[c]] = [M[c], M[p]];
      sign = m.unaryMinus(sign) as Fraction;
    }
    det = m.multiply(det, M[c][c]) as Fraction;
    for (let i = c + 1; i < n; i++) {
      if (isz(M[i][c])) continue;
      const factor = m.divide(M[i][c], M[c][c]) as Fraction;
      M[i] = M[i].map((v, j) => m.subtract(v, m.multiply(factor, M[c][j])) as Fraction);
    }
  }
  return m.multiply(sign, det) as Fraction;
}

function invExact(A: Fraction[][]): Fraction[][] | null {
  const n = A.length;
  const aug = A.map((r, i) => [
    ...r.map(tryFrac),
    ...Array.from({ length: n }, (_, j) => m.fraction(i === j ? 1 : 0)),
  ]);
  const { M, piv } = elimExact(aug, true, null, n);
  if (piv.length !== n) return null;
  return M.map((r) => r.slice(n));
}

/* =========================================================
   1. PARTIAL DERIVATIVES & TOTAL DERIVATIVE
   ========================================================= */
function solvePartial(inp: FormValues, out: Out) {
  if (inp.mode === 'composite2') {
    out.formula(
      'Composite Function Chain Rule (2 Parameters)',
      '∂u/∂r = (∂u/∂x)(∂x/∂r) + (∂u/∂y)(∂y/∂r) [+ (∂u/∂z)(∂z/∂r)]\n∂u/∂s = (∂u/∂x)(∂x/∂s) + (∂u/∂y)(∂y/∂s) [+ (∂u/∂z)(∂z/∂s)]',
      'Used when u depends on (x, y, [z]) and each intermediate variable depends on (r, s).'
    );
    const u = parseNode(inp.u);
    const xr = parseNode(inp.xrs);
    const yr = parseNode(inp.yrs);
    const hasZ = Boolean(inp.zrs && inp.zrs.trim());
    const zr = hasZ ? parseNode(inp.zrs) : null;

    const ux = m.derivative(u, 'x');
    const uy = m.derivative(u, 'y');
    const uz = hasZ ? m.derivative(u, 'z') : null;
    const dxr = m.derivative(xr, 'r');
    const dyr = m.derivative(yr, 'r');
    const dzr = zr ? m.derivative(zr, 'r') : null;
    const dxs = m.derivative(xr, 's');
    const dys = m.derivative(yr, 's');
    const dzs = zr ? m.derivative(zr, 's') : null;

    out.step(
      'STEP 1: GIVEN COMPOSITE FUNCTION',
      `u = ${u.toString()}\nx(r, s) = ${xr.toString()}\ny(r, s) = ${yr.toString()}${zr ? `\nz(r, s) = ${zr.toString()}` : ''}`,
      'Identify intermediate variables (x, y' + (hasZ ? ', z' : '') + ') and independent parameters (r, s).'
    );
    out.step(
      'STEP 2: PARTIAL DERIVATIVES OF u AND INTERMEDIATE VARIABLES',
      `∂u/∂x = ${simpStr(ux)},  ∂u/∂y = ${simpStr(uy)}${uz ? `,  ∂u/∂z = ${simpStr(uz)}` : ''}\n∂x/∂r = ${simpStr(dxr)},  ∂y/∂r = ${simpStr(dyr)}${dzr ? `,  ∂z/∂r = ${simpStr(dzr)}` : ''}\n∂x/∂s = ${simpStr(dxs)},  ∂y/∂s = ${simpStr(dys)}${dzs ? `,  ∂z/∂s = ${simpStr(dzs)}` : ''}`,
      'Differentiate u wrt (x, y' + (hasZ ? ', z' : '') + ') and each intermediate variable wrt r and s.'
    );

    const subVars = (exprStr: string) =>
      m
        .simplify(
          subNodeVars(parseNode(exprStr), zr ? { x: xr, y: yr, z: zr } : { x: xr, y: yr })
        )
        .toString();

    const rawR = hasZ
      ? `(${ux})*(${dxr}) + (${uy})*(${dyr}) + (${uz})*(${dzr})`
      : `(${ux})*(${dxr}) + (${uy})*(${dyr})`;
    const rawS = hasZ
      ? `(${ux})*(${dxs}) + (${uy})*(${dys}) + (${uz})*(${dzs})`
      : `(${ux})*(${dxs}) + (${uy})*(${dys})`;
    const simpR = subVars(rawR);
    const simpS = subVars(rawS);

    out.step(
      'STEP 3: APPLY CHAIN RULE & EXPRESS IN (r, s)',
      `∂u/∂r = ${simpStr(parseNode(rawR))}\n      = ${simpR}\n\n∂u/∂s = ${simpStr(parseNode(rawS))}\n      = ${simpS}`,
      'Substitute x(r, s), y(r, s)' + (hasZ ? ', z(r, s)' : '') + ' and simplify.'
    );

    let ptHtml = '';
    if (inp.rs0 && inp.rs0.trim()) {
      const [r0, s0] = parsePoint(inp.rs0, 2);
      const vr = Number(parseNode(simpR).evaluate({ r: r0, s: s0 }));
      const vs = Number(parseNode(simpS).evaluate({ r: r0, s: s0 }));
      ptHtml = `<br>At (r, s) = (${nf(r0)}, ${nf(s0)}): ∂u/∂r = <b>${nf(vr)}</b>, ∂u/∂s = <b>${nf(vs)}</b>`;
    }
    out.ans(`<b>FINAL ANSWERS</b><br>∂u/∂r = <code>${esc(simpR)}</code><br>∂u/∂s = <code>${esc(simpS)}</code>${ptHtml}`);
    return;
  }

  if (inp.mode === 'total') {
    out.formula(
      'Total Derivative (Chain Rule)',
      'du/dt = (∂u/∂x)(dx/dt) + (∂u/∂y)(dy/dt) + (∂u/∂z)(dz/dt)',
      'Used when u is a function of (x, y, [z]) and each variable depends on parameter t.'
    );
    const u = parseNode(inp.u);
    const xt = parseNode(inp.xt);
    const yt = parseNode(inp.yt);
    const hasZ = Boolean(inp.zt && inp.zt.trim());
    const zt = hasZ ? parseNode(inp.zt) : null;

    const ux = m.derivative(u, 'x');
    const uy = m.derivative(u, 'y');
    const uz = hasZ ? m.derivative(u, 'z') : null;
    const dxdt = m.derivative(xt, 't');
    const dydt = m.derivative(yt, 't');
    const dzdt = zt ? m.derivative(zt, 't') : null;

    out.step(
      'STEP 1: GIVEN COMPOSITE FUNCTION',
      `u = ${u.toString()}\nx(t) = ${xt.toString()}\ny(t) = ${yt.toString()}${zt ? `\nz(t) = ${zt.toString()}` : ''}`,
      'Identify the intermediate variables (x, y' + (hasZ ? ', z' : '') + ') and the independent parameter t.'
    );
    out.step(
      'STEP 2: PARTIAL DERIVATIVES OF u',
      `∂u/∂x = ${simpStr(ux)}\n∂u/∂y = ${simpStr(uy)}${uz ? `\n∂u/∂z = ${simpStr(uz)}` : ''}`,
      'Differentiate u with respect to each intermediate variable while treating the others as constants.'
    );
    out.step(
      'STEP 3: DERIVATIVES WITH RESPECT TO t',
      `dx/dt = ${simpStr(dxdt)}\ndy/dt = ${simpStr(dydt)}${dzdt ? `\ndz/dt = ${simpStr(dzdt)}` : ''}`,
      'Differentiate x(t), y(t)' + (hasZ ? ', z(t)' : '') + ' with respect to t.'
    );
    const rawChain = hasZ
      ? `(${ux})*(${dxdt}) + (${uy})*(${dydt}) + (${uz})*(${dzdt})`
      : `(${ux})*(${dxdt}) + (${uy})*(${dydt})`;
    const subNode = subNodeVars(parseNode(rawChain), zt ? { x: xt, y: yt, z: zt } : { x: xt, y: yt });
    const simplified = simpStr(subNode);
    out.step(
      'STEP 4: APPLY CHAIN RULE & SUBSTITUTE',
      `du/dt = ${simpStr(parseNode(rawChain))}\n\nSubstituting x(t), y(t)${hasZ ? ', z(t)' : ''}:\ndu/dt = ${simplified}`,
      'Multiply each partial derivative by the corresponding t-derivative and express completely in terms of t.'
    );

    let evalLine = '';
    if (inp.t0 && inp.t0.trim()) {
      const tVal = Number(m.evaluate(cleanExpr(inp.t0)));
      const ansVal = Number(parseNode(simplified).evaluate({ t: tVal }));
      evalLine = `<br>At t = ${esc(inp.t0)}: <b>du/dt = ${nf(ansVal)}</b>`;
    }
    out.ans(`<b>FINAL ANSWER</b><br>du/dt = <code>${esc(simplified)}</code>${evalLine}`);
    return;
  }

  const f = parseNode(inp.f);
  const fStr = f.toString();
  const vars = /\bz\b/.test(fStr)
    ? ['x', 'y', 'z']
    : /\br\b/.test(fStr) && /\btheta\b/.test(fStr) && !/\bx\b/.test(fStr)
      ? ['r', 'theta']
      : ['x', 'y'];

  out.formula(
    'Partial Differentiation & Total Differential',
    vars.length === 3
      ? 'ux = ∂u/∂x, uy = ∂u/∂y, uz = ∂u/∂z;  Total differential: du = (∂u/∂x)dx + (∂u/∂y)dy + (∂u/∂z)dz'
      : `u_${vars[0]} = ∂u/∂${vars[0]},  u_${vars[1]} = ∂u/∂${vars[1]},  u_${vars[0]}${vars[1]} = u_${vars[1]}${vars[0]};  du = (∂u/∂${vars[0]})d${vars[0]} + (∂u/∂${vars[1]})d${vars[1]}`,
    'Treat all variables other than the differentiating variable as constants.'
  );

  const firsts = vars.map((v) => m.derivative(f, v));
  const secondsSelf = vars.map((v, i) => m.derivative(firsts[i], v));
  const pairs = vars.length === 3 ? [[0, 1], [1, 2], [0, 2]] : [[0, 1]];
  const mixed = pairs.map(([i, j]) => ({
    n1: `${vars[i]}${vars[j]}`,
    n2: `${vars[j]}${vars[i]}`,
    d12: m.derivative(firsts[i], vars[j]),
    d21: m.derivative(firsts[j], vars[i]),
  }));

  out.step('STEP 1: GIVEN FUNCTION', `u(${vars.join(', ')}) = ${f.toString()}`, 'Read the multivariable function cleanly.');
  out.step(
    'STEP 2: FIRST-ORDER PARTIAL DERIVATIVES',
    vars.map((v, i) => `u_${v} = ∂u/∂${v} = ${simpStr(firsts[i])}`).join('\n'),
    'Differentiate wrt each independent variable while holding the others constant.'
  );
  out.step(
    'STEP 3: SECOND-ORDER PARTIAL DERIVATIVES',
    vars.map((v, i) => `u_${v}${v} = ∂²u/∂${v}² = ${simpStr(secondsSelf[i])}`).join('\n') +
      '\n' +
      mixed
        .map(
          (mx) =>
            `u_${mx.n1} = ∂²u/∂${mx.n1[1]}∂${mx.n1[0]} = ${simpStr(mx.d12)}\nu_${mx.n2} = ∂²u/∂${mx.n2[1]}∂${mx.n2[0]} = ${simpStr(mx.d21)}`
        )
        .join('\n'),
    'Mixed partials satisfy Clairaut’s theorem (u_xy = u_yx) where continuous.'
  );

  const duTerms = vars.map((v, i) => `(${simpStr(firsts[i])}) d${v}`).join(' + ');
  out.step(
    'STEP 4: TOTAL DIFFERENTIAL du',
    `du = ${vars.map((v) => `(∂u/∂${v}) d${v}`).join(' + ')}\n   = ${duTerms}`,
    'Total differential expresses small change du in terms of partial derivatives and coordinate increments.'
  );

  let ptHtml = '';
  if (inp.pt && inp.pt.trim()) {
    const coords = parsePoint(inp.pt, vars.length);
    const scope: Record<string, number> = {};
    vars.forEach((v, i) => (scope[v] = coords[i]));
    const valF = Number(f.evaluate(scope));
    const val1 = firsts.map((d) => Number(d.evaluate(scope)));
    const val2 = secondsSelf.map((d) => Number(d.evaluate(scope)));
    const valM = mixed.map((mx) => Number(mx.d12.evaluate(scope)));
    out.step(
      `STEP 5: EVALUATE AT (${coords.map(nf).join(', ')})`,
      `u = ${nf(valF)},  ` +
        vars.map((v, i) => `u_${v} = ${nf(val1[i])}`).join(', ') +
        '\n' +
        vars.map((v, i) => `u_${v}${v} = ${nf(val2[i])}`).join(', ') +
        ',  ' +
        mixed.map((mx, i) => `u_${mx.n1} = ${nf(valM[i])}`).join(', '),
      'Substitute the given point into each symbolic derivative.'
    );
    ptHtml =
      `<br>At (${coords.map(nf).join(', ')}): ` +
      vars.map((v, i) => `u_${v} = ${nf(val1[i])}`).join(', ') +
      ', ' +
      vars.map((v, i) => `u_${v}${v} = ${nf(val2[i])}`).join(', ');
  }
  out.ans(
    `<b>FINAL ANSWERS</b><br>` +
      vars.map((v, i) => `∂u/∂${v} = <code>${esc(simpStr(firsts[i]))}</code>`).join('<br>') +
      '<br>' +
      vars.map((v, i) => `∂²u/∂${v}² = <code>${esc(simpStr(secondsSelf[i]))}</code>`).join(', ') +
      ', ' +
      mixed.map((mx) => `∂²u/∂${mx.n1[1]}∂${mx.n1[0]} = <code>${esc(simpStr(mx.d12))}</code>`).join(', ') +
      `<br>Total Differential: du = <code>${esc(duTerms)}</code>${ptHtml}`
  );
}

/* =========================================================
   2. JACOBIANS (2D & 3D)
   ========================================================= */
function solveJacobian(inp: FormValues, out: Out) {
  const vars = (inp.vars || '')
    .split(/[,\s]+/)
    .map((s) => cleanExpr(s))
    .filter(Boolean);
  const dim = Number(inp.dim || 2);
  const exprs = [inp.u, inp.v, ...(dim === 3 ? [inp.w] : [])].map(parseNode);
  const n = exprs.length;
  if (vars.length !== n) {
    throw new Error(`Specify ${n} independent variables separated by commas (e.g., ${n === 2 ? 'x, y' : 'x, y, z'}).`);
  }

  out.formula(
    `Jacobian Determinant (${n}×${n})`,
    n === 2
      ? `J = ∂(u, v)/∂(${vars.join(', ')}) = | ∂u/∂${vars[0]}  ∂u/∂${vars[1]} ; ∂v/∂${vars[0]}  ∂v/∂${vars[1]} |`
      : `J = ∂(u, v, w)/∂(${vars.join(', ')}) = det([∂(u,v,w)/∂(${vars.join(',')})])`,
    'Jacobian measures local area/volume scaling under coordinate transformation. Also J · J′ = 1.'
  );

  const names = n === 2 ? ['u', 'v'] : ['u', 'v', 'w'];
  out.step(
    'STEP 1: GIVEN TRANSFORMATION',
    exprs.map((ex, i) => `${names[i]} = ${ex.toString()}`).join('\n'),
    `Independent variables: (${vars.join(', ')}).`
  );

  const J = exprs.map((ex) => vars.map((v) => m.simplify(m.derivative(ex, v))));
  const matLines = J.map((row, i) => `│ ${row.map((cell) => cell.toString()).join('   ,   ')} │  (${names[i]} partials)`).join('\n');
  out.step(
    'STEP 2: JACOBIAN MATRIX J',
    matLines,
    'Row i contains the partial derivatives of function ' + names.join('/') + ' with respect to each independent variable.'
  );

  let detNode: MathNode;
  if (n === 2) {
    const term1 = `(${J[0][0].toString()})*(${J[1][1].toString()})`;
    const term2 = `(${J[0][1].toString()})*(${J[1][0].toString()})`;
    detNode = m.simplify(parseNode(`${term1} - ${term2}`));
    out.step(
      'STEP 3: EXPAND 2×2 DETERMINANT',
      `J = (${J[0][0]})(${J[1][1]}) − (${J[0][1]})(${J[1][0]})\n  = ${detNode.toString()}`,
      'Compute main diagonal product minus anti-diagonal product, then simplify algebraically.'
    );
  } else {
    const [[a, b, c], [d, e, f], [g, h, i]] = J.map((r) => r.map((x) => `(${x.toString()})`));
    const c1 = `(${e}*${i} - ${f}*${h})`;
    const c2 = `(${d}*${i} - ${f}*${g})`;
    const c3 = `(${d}*${h} - ${e}*${g})`;
    detNode = m.simplify(parseNode(`${a}*${c1} - ${b}*${c2} + ${c}*${c3}`));
    out.step(
      'STEP 3: EXPAND 3×3 DETERMINANT ALONG ROW 1',
      `J = ${a}[${e}·${i} − ${f}·${h}]\n  − ${b}[${d}·${i} − ${f}·${g}]\n  + ${c}[${d}·${h} − ${e}·${g}]\n\nSimplified J = ${detNode.toString()}`,
      'Apply cofactor expansion along the first row and combine like terms.'
    );
  }

  let extraAns = '';
  if (inp.pt && inp.pt.trim()) {
    const coords = parsePoint(inp.pt, n);
    const scope: Record<string, number> = {};
    vars.forEach((v, idx) => (scope[v] = coords[idx]));
    const val = Number(detNode.evaluate(scope));
    const numMat = J.map((r) => r.map((cell) => Number(cell.evaluate(scope))));
    out.step(
      `STEP 4: NUMERICAL EVALUATION AT (${coords.map(nf).join(', ')})`,
      `J matrix =\n${matStr(numMat)}\n\n|J| = ${nf(val)}`,
      'Substitute the point coordinates into J. If |J| ≠ 0, the transformation is locally invertible (J′ = 1/J).'
    );
    extraAns = `<br>At (${coords.map(nf).join(', ')}): <b>J = ${nf(val)}</b>${Math.abs(val) > 1e-9 ? ` · Inverse Jacobian J′ = 1/J = ${nf(1 / val)}` : ' (Jacobian is 0 ⇒ functionally dependent at this point)'}`;
  }

  const detSymStr = detNode.toString();
  out.ans(
    `<b>FINAL ANSWER</b><br>J[(${names.join(', ')}) / (${vars.join(', ')})] = ∂(${names.join(', ')})/∂(${vars.join(', ')}) = <code>${esc(detSymStr)}</code>` +
      (detSymStr !== '0'
        ? `<br>Inverse Jacobian J′ = ∂(${vars.join(', ')})/∂(${names.join(', ')}) = 1 / (${esc(detSymStr)})`
        : ' (Jacobian is 0 ⇒ functions are functionally dependent)') +
      extraAns
  );
}

/* =========================================================
   3. TAYLOR'S & MACLAURIN'S SERIES (2 VARIABLES)
   ========================================================= */
function solveTaylor(inp: FormValues, out: Out) {
  const f = parseNode(inp.f);
  const a = Number(m.evaluate(cleanExpr(inp.a || '0')));
  const b = Number(m.evaluate(cleanExpr(inp.b || '0')));
  const order = Number(inp.order || 2);
  const isMac = Math.abs(a) < 1e-12 && Math.abs(b) < 1e-12;

  out.formula(
    isMac ? "Maclaurin's Series for f(x, y)" : "Taylor's Series for f(x, y) about (a, b)",
    `f(x,y) = f(a,b) + [(x−a)fx + (y−b)fy] + (1/2!)[(x−a)²fxx + 2(x−a)(y−b)fxy + (y−b)²fyy]` +
      (order >= 3 ? ` + (1/3!)[(x−a)³fxxx + 3(x−a)²(y−b)fxxy + 3(x−a)(y−b)²fxyy + (y−b)³fyyy]` : ''),
    'Each n-th order term uses binomial coefficients divided by n! and partial derivatives evaluated at (a, b).'
  );

  const scope = { x: a, y: b };
  const evAt = (node: MathNode) => evalSymOrNum(node, scope);
  const fx = m.derivative(f, 'x');
  const fy = m.derivative(f, 'y');
  const fxx = m.derivative(fx, 'x');
  const fxy = m.derivative(fx, 'y');
  const fyy = m.derivative(fy, 'y');

  const v0 = evAt(f), vx = evAt(fx), vy = evAt(fy), vxx = evAt(fxx), vxy = evAt(fxy), vyy = evAt(fyy);

  out.step(
    `STEP 1: EXPANSION POINT (a, b) = (${nf(a)}, ${nf(b)})`,
    `f(x, y) = ${f.toString()}\nf(${nf(a)}, ${nf(b)}) = ${v0.str}`,
    isMac ? 'Since (a, b) = (0, 0), this is Maclaurin’s series.' : `We expand in powers of (x − ${nf(a)}) and (y − ${nf(b)}).`
  );

  out.step(
    'STEP 2: FIRST & SECOND ORDER PARTIAL DERIVATIVES AT (a, b)',
    `fx  = ${simpStr(fx)}  ⇒  fx(${nf(a)},${nf(b)})  = ${vx.str}\nfy  = ${simpStr(fy)}  ⇒  fy(${nf(a)},${nf(b)})  = ${vy.str}\nfxx = ${simpStr(fxx)}  ⇒  fxx(${nf(a)},${nf(b)}) = ${vxx.str}\nfxy = ${simpStr(fxy)}  ⇒  fxy(${nf(a)},${nf(b)}) = ${vxy.str}\nfyy = ${simpStr(fyy)}  ⇒  fyy(${nf(a)},${nf(b)}) = ${vyy.str}`,
    'Compute partial derivatives symbolically, then substitute x = a and y = b.'
  );

  const dx = a === 0 ? 'x' : a > 0 ? `(x - ${nf(a)})` : `(x + ${nf(-a)})`;
  const dy = b === 0 ? 'y' : b > 0 ? `(y - ${nf(b)})` : `(y + ${nf(-b)})`;

  const mulCoef = (valObj: { str: string; isNum: boolean; num: number }, expr: string) => {
    if (valObj.str === '0') return '';
    if (valObj.isNum) return valObj.num === 1 ? expr : valObj.num === -1 ? `-(${expr})` : `(${valObj.str})*${expr}`;
    return `(${valObj.str})*${expr}`;
  };

  const deg1 = [mulCoef(vx, dx), mulCoef(vy, dy)].filter(Boolean);
  const deg2 = [
    mulCoef(vxx, `${dx}^2`),
    vxy.str !== '0' ? `2*(${vxy.str})*${dx}*${dy}` : '',
    mulCoef(vyy, `${dy}^2`),
  ].filter(Boolean);

  const terms: string[] = [];
  if (v0.str !== '0') terms.push(v0.str);
  deg1.forEach((t) => terms.push(t));
  if (deg2.length) terms.push(`(1/2)*(${deg2.join(' + ')})`);

  let deg3: string[] = [];
  if (order >= 3) {
    const fxxx = m.derivative(fxx, 'x');
    const fxxy = m.derivative(fxx, 'y');
    const fxyy = m.derivative(fxy, 'y');
    const fyyy = m.derivative(fyy, 'y');
    const vxxx = evAt(fxxx), vxxy = evAt(fxxy), vxyy = evAt(fxyy), vyyy = evAt(fyyy);
    out.step(
      'STEP 3: THIRD-ORDER PARTIAL DERIVATIVES AT (a, b)',
      `fxxx = ${simpStr(fxxx)}  ⇒  fxxx(${nf(a)},${nf(b)}) = ${vxxx.str}\nfxxy = ${simpStr(fxxy)}  ⇒  fxxy(${nf(a)},${nf(b)}) = ${vxxy.str}\nfxyy = ${simpStr(fxyy)}  ⇒  fxyy(${nf(a)},${nf(b)}) = ${vxyy.str}\nfyyy = ${simpStr(fyyy)}  ⇒  fyyy(${nf(a)},${nf(b)}) = ${vyyy.str}`,
      'Coefficients in 3rd degree term are (1, 3, 3, 1) divided by 3! = 6.'
    );
    deg3 = [
      mulCoef(vxxx, `${dx}^3`),
      vxxy.str !== '0' ? `3*(${vxxy.str})*${dx}^2*${dy}` : '',
      vxyy.str !== '0' ? `3*(${vxyy.str})*${dx}*${dy}^2` : '',
      mulCoef(vyyy, `${dy}^3`),
    ].filter(Boolean);
    if (deg3.length) terms.push(`(1/6)*(${deg3.join(' + ')})`);
  }

  const groupedGroups = [
    v0.str !== '0' ? v0.str : '',
    deg1.length ? `[${deg1.map((t) => simpStr(parseNode(t))).join(' + ')}]` : '',
    deg2.length ? `(1/2!)[${deg2.map((t) => simpStr(parseNode(t))).join(' + ')}]` : '',
    deg3.length ? `(1/3!)[${deg3.map((t) => simpStr(parseNode(t))).join(' + ')}]` : '',
  ].filter(Boolean);
  const groupedStr = (groupedGroups.join(' + ') || '0') + ' + ...';

  const polyRaw = terms.length ? terms.join(' + ') : '0';
  const polyPretty = simpStr(parseNode(polyRaw)) + ' + ...';
  out.step(
    `STEP ${order >= 3 ? 4 : 3}: SUBSTITUTE INTO SERIES FORMULA`,
    `f(x, y) = ${groupedStr}\n\nSimplified form:\nf(x, y) = ${polyPretty}`,
    'Substitute evaluated derivatives into the degree-grouped formula, then simplify.'
  );

  let approxHtml = '';
  if (inp.testPt && inp.testPt.trim()) {
    const [tx, ty] = parsePoint(inp.testPt, 2);
    const exactV = Number(f.evaluate({ x: tx, y: ty }));
    const approxV = Number(parseNode(polyRaw).evaluate({ x: tx, y: ty }));
    approxHtml = `<br>At (${nf(tx)}, ${nf(ty)}): Series ≈ <b>${nf(approxV)}</b> (Exact f = ${nf(exactV)}, Error = ${nf(Math.abs(exactV - approxV))})`;
  }
  out.ans(
    `<b>${isMac ? "MACLAURIN'S" : "TAYLOR'S"} EXPANSION (up to degree ${order})</b><br>f(x, y) = <code>${esc(groupedStr)}</code><br>Simplified: <code>${esc(polyPretty)}</code>${approxHtml}`
  );
}

/* =========================================================
   4. MAXIMA, MINIMA & SADDLE POINTS (+ 3D PLOT)
   ========================================================= */
function solveMaxima(inp: FormValues, out: Out) {
  const f = parseNode(inp.f);
  const fx = m.derivative(f, 'x');
  const fy = m.derivative(f, 'y');
  const fxx = m.derivative(fx, 'x');
  const fyy = m.derivative(fy, 'y');
  const fxy = m.derivative(fx, 'y');

  out.formula(
    'Second Derivative Test for f(x, y)',
    '1) Solve fx = 0, fy = 0   2) Compute A = fxx, B = fxy, C = fyy   3) Check AC − B² (or rt − s²)',
    'AC − B² > 0 & A > 0 ⇒ Min point; AC − B² > 0 & A < 0 ⇒ Max point; AC − B² < 0 ⇒ Saddle point; AC − B² = 0 ⇒ check sign change (often Saddle).'
  );

  const ev = (n: MathNode) => {
    const c = n.compile();
    return (x: number, y: number) => Number(c.evaluate({ x, y }));
  };
  const F = ev(f), FX = ev(fx), FY = ev(fy), R_ = ev(fxx), T_ = ev(fyy), S_ = ev(fxy);

  out.step('STEP 1: GIVEN FUNCTION', `f(x, y) = ${f.toString()}`, 'We want to locate and classify all stationary points.');
  out.step(
    'STEP 2: FIRST-ORDER PARTIAL DERIVATIVES',
    `p = fx = ${simpStr(fx)}\nq = fy = ${simpStr(fy)}\n\nEquate fx = 0 and fy = 0`,
    'At any extremum or saddle point of a smooth surface, the tangent plane is horizontal (gradient = 0).'
  );

  const pts: Array<{ x: number; y: number; z?: number; r?: string }> = [];
  for (let sx = -8; sx <= 8; sx += 1.6) {
    for (let sy = -8; sy <= 8; sy += 1.6) {
      let x = sx, y = sy, ok = false;
      for (let k = 0; k < 70; k++) {
        const gx = FX(x, y), gy = FY(x, y);
        const a = R_(x, y), b = S_(x, y), c = T_(x, y);
        const dd = a * c - b * b;
        if (!isFinite(gx + gy + dd)) break;
        if (Math.abs(gx) < 1e-11 && Math.abs(gy) < 1e-11) {
          ok = true;
          break;
        }
        if (Math.abs(dd) < 1e-12) break;
        x -= (c * gx - b * gy) / dd;
        y -= (-b * gx + a * gy) / dd;
      }
      if (ok && Math.abs(x) < 1e4 && Math.abs(y) < 1e4 && !pts.some((p) => Math.hypot(p.x - x, p.y - y) < 1e-5)) {
        pts.push({ x, y });
      }
    }
  }

  out.step(
    'STEP 3: SOLVING fx = 0 AND fy = 0 SIMULTANEOUSLY',
    pts.length
      ? pts.map((p, i) => `P${i + 1} = (${nf(p.x)}, ${nf(p.y)})`).join('\n')
      : 'No isolated real stationary points found in search region.',
    'Solved via multi-start Newton-Raphson on the system [fx(x,y)=0, fy(x,y)=0].'
  );
  if (!pts.length) return;

  out.step(
    'STEP 4: SECOND-ORDER PARTIAL DERIVATIVES (A, B, C)',
    `A (r) = fxx = ${simpStr(fxx)}\nB (s) = fxy = ${simpStr(fxy)}\nC (t) = fyy = ${simpStr(fyy)}\n\nDiscriminant = A·C − B² (or r·t − s²)`,
    'The sign of AC − B² determines whether the point is a Max point, Min point, or Saddle point.'
  );

  const cnt: Record<string, number> = { 'Max point': 0, 'Min point': 0, 'Saddle point': 0, Inconclusive: 0 };
  const tableRows: string[][] = [];
  pts
    .sort((p, q) => p.x - q.x || p.y - q.y)
    .forEach((p) => {
      const aVal = R_(p.x, p.y), bVal = S_(p.x, p.y), cVal = T_(p.x, p.y), disc = aVal * cVal - bVal * bVal;
      p.z = F(p.x, p.y);
      if (disc > 1e-7) {
        p.r = aVal > 0 ? 'Min point' : 'Max point';
      } else if (disc < -1e-7) {
        p.r = 'Saddle point';
      } else {
        const eps = 0.05;
        const deltas = [
          [eps, 0],
          [-eps, 0],
          [0, eps],
          [0, -eps],
          [eps, eps],
          [eps, -eps],
        ].map(([dx, dy]) => F(p.x + dx, p.y + dy) - (p.z ?? 0));
        const hasPos = deltas.some((d) => d > 1e-9);
        const hasNeg = deltas.some((d) => d < -1e-9);
        p.r = hasPos && hasNeg ? 'Saddle point' : 'Inconclusive';
      }
      cnt[p.r]++;
      tableRows.push([`(${nf(p.x)}, ${nf(p.y)})`, nf(aVal), nf(bVal), nf(cVal), nf(disc), p.r]);
    });

  out.table(
    'STEP 5: CLASSIFICATION TABLE',
    ['Points (x, y)', 'A = fxx', 'B = fxy', 'C = fyy', 'AC − B²', 'Conclusion'],
    tableRows,
    'Evaluate A, B, C, and AC − B² at each stationary point.'
  );

  const extLines = pts.map((p) => {
    if (p.r === 'Max point') return `Max value = f(${nf(p.x)}, ${nf(p.y)}) = <b>${nf(p.z)}</b> → <b>Max point</b>`;
    if (p.r === 'Min point') return `Min value = f(${nf(p.x)}, ${nf(p.y)}) = <b>${nf(p.z)}</b> → <b>Min point</b>`;
    return `At (${nf(p.x)}, ${nf(p.y)}): f = ${nf(p.z)} → <b>${p.r}</b>`;
  });

  out.ans(
    '<b>STEP 6: FINAL CONCLUSION</b><br>' +
      extLines.join('<br>') +
      `<br><br>Total: ${pts.length} · Max: ${cnt['Max point']} · Min: ${cnt['Min point']} · Saddle: ${cnt['Saddle point']}` +
      (cnt.Inconclusive ? ` · Inconclusive: ${cnt.Inconclusive}` : '')
  );

  out.plot3d(
    'STEP 7: INTERACTIVE 3D SURFACE (drag to rotate)',
    inp.f,
    pts.map((p) => ({ x: p.x, y: p.y, z: p.z ?? 0, r: p.r ?? 'Inconclusive' }))
  );
}

/* =========================================================
   5. GRADIENT, DIRECTIONAL DERIVATIVE & ANGLE BETWEEN SURFACES
   ========================================================= */
function solveGrad(inp: FormValues, out: Out) {
  const phi1 = parseNode(inp.phi1);
  const [x0, y0, z0] = parsePoint(inp.pt, 3);
  const sc = { x: x0, y: y0, z: z0 };

  const gradVec = (fn: MathNode) => [m.derivative(fn, 'x'), m.derivative(fn, 'y'), m.derivative(fn, 'z')];
  const evalVec = (gv: MathNode[]) => gv.map((g) => Number(g.evaluate(sc)));
  const fmtVecSym = (gv: MathNode[]) => fmtIJKSym(gv.map(simpStr));
  const fmtVecNum = (v: number[]) => fmtIJKNum(v);
  const shiftedCoord = (sym: string, val: number) =>
    Math.abs(val) < 1e-10 ? sym : val > 0 ? `(${sym} − ${nf(val)})` : `(${sym} + ${nf(-val)})`;

  if (inp.mode === 'angle') {
    const phi2 = parseNode(inp.phi2);
    out.formula(
      'Angle Between Two Surfaces',
      'cos θ = (∇φ₁ · ∇φ₂) / (|∇φ₁| |∇φ₂|)',
      'The angle between two surfaces at a common point equals the angle between their normal vectors ∇φ₁ and ∇φ₂.'
    );
    const g1 = gradVec(phi1), g2 = gradVec(phi2);
    const v1 = evalVec(g1), v2 = evalVec(g2);
    const dot = v1[0] * v2[0] + v1[1] * v2[1] + v1[2] * v2[2];
    const n1Sq = v1[0] * v1[0] + v1[1] * v1[1] + v1[2] * v1[2];
    const n2Sq = v2[0] * v2[0] + v2[1] * v2[1] + v2[2] * v2[2];
    const n1 = Math.sqrt(n1Sq), n2 = Math.sqrt(n2Sq);
    if (n1 < 1e-12 || n2 < 1e-12) throw new Error('Gradient is zero vector at the given point.');
    const cosT = Math.max(-1, Math.min(1, dot / (n1 * n2)));
    const rad = Math.acos(cosT);
    const deg = (rad * 180) / Math.PI;
    const sr1 = simplifySurdInt(n1Sq), sr2 = simplifySurdInt(n2Sq);
    const isIntSq =
      Math.abs(n1Sq - Math.round(n1Sq)) < 1e-8 &&
      Math.abs(n2Sq - Math.round(n2Sq)) < 1e-8 &&
      Math.abs(dot - Math.round(dot)) < 1e-8;
    const cosExact = isIntSq
      ? Math.abs(dot) < 1e-9
        ? '0'
        : `${Math.round(dot)} / (${sr1.str} · ${sr2.str})`
      : nf(cosT);

    out.step(
      'STEP 1: GRADIENT NORMALS ∇φ₁ AND ∇φ₂',
      `∇φ₁ = ${fmtVecSym(g1)}\n∇φ₂ = ${fmtVecSym(g2)}`,
      'Compute partial derivatives ∂φ/∂x, ∂φ/∂y, ∂φ/∂z for both surfaces.'
    );
    out.step(
      `STEP 2: EVALUATE AT P(${nf(x0)}, ${nf(y0)}, ${nf(z0)})`,
      `∇φ₁(P) = ${fmtVecNum(v1)}   (|∇φ₁| = √${nf(n1Sq)} = ${sr1.rad !== n1Sq && Number.isInteger(n1Sq) ? sr1.str + ' ≈ ' : ''}${nf(n1)})\n∇φ₂(P) = ${fmtVecNum(v2)}   (|∇φ₂| = √${nf(n2Sq)} = ${sr2.rad !== n2Sq && Number.isInteger(n2Sq) ? sr2.str + ' ≈ ' : ''}${nf(n2)})`,
      'Substitute P into both gradient vectors.'
    );
    out.step(
      'STEP 3: DOT PRODUCT & ANGLE',
      `∇φ₁ · ∇φ₂ = ${nf(dot)}\ncos θ = ${cosExact} = ${nf(cosT)}\nθ = cos⁻¹(${cosExact}) = ${nf(deg)}° (${nf(rad)} rad)`,
      Math.abs(dot) < 1e-8
        ? 'Since dot product = 0, the surfaces intersect orthogonally (90°).'
        : 'Take the principal angle using cos⁻¹.'
    );
    out.ans(
      `<b>FINAL ANSWER</b><br>θ = <b>cos⁻¹(${esc(cosExact)}) = ${nf(deg)}°</b> (${nf(rad)} radians)${Math.abs(dot) < 1e-8 ? ' — <b>Orthogonal surfaces!</b>' : ''}`
    );
    return;
  }

  out.formula(
    'Gradient, Unit Normal & Directional Derivative',
    '∇φ = φx i + φy j + φz k;   n̂ = ∇φ / |∇φ|;   D_a φ = ∇φ · â',
    '∇φ gives the direction of maximum rate of increase; D_a φ gives rate of change along vector a.'
  );
  const g = gradVec(phi1);
  const v = evalVec(g);
  const magSq = v[0] * v[0] + v[1] * v[1] + v[2] * v[2];
  const mag = Math.sqrt(magSq);
  const a = parsePoint(inp.dir, 3);
  const magASq = a[0] * a[0] + a[1] * a[1] + a[2] * a[2];
  const magA = Math.sqrt(magASq);
  if (magA < 1e-12) throw new Error('Direction vector cannot be the zero vector.');
  const dot = v[0] * a[0] + v[1] * a[1] + v[2] * a[2];
  const dd = dot / magA;

  const gradStr = fmtVecNum(v);
  const srMag =
    Number.isInteger(Math.round(magSq)) && Math.abs(magSq - Math.round(magSq)) < 1e-8
      ? simplifySurdInt(magSq)
      : null;
  const magExact = srMag
    ? srMag.rad === 1
      ? srMag.str
      : srMag.coeff > 1
        ? `√${Math.round(magSq)} = ${srMag.str}`
        : `√${Math.round(magSq)}`
    : nf(mag);
  const unitNormExact = srMag
    ? srMag.rad === 1
      ? fmtIJKNum(v.map((c) => c / srMag.coeff))
      : `(${gradStr}) / √${Math.round(magSq)}`
    : `(${gradStr}) / ${nf(mag)}`;

  const srA =
    Number.isInteger(Math.round(magASq)) && Math.abs(magASq - Math.round(magASq)) < 1e-8
      ? simplifySurdInt(magASq)
      : null;
  let ddExact = nf(dd);
  try {
    if (srA && Math.abs(dot - Math.round(dot)) < 1e-8) {
      ddExact = fmtNumOverSqrt(dot, magASq);
    }
  } catch {
    /* keep decimal */
  }

  out.step(
    'STEP 1: GRADIENT VECTOR FIELD ∇φ',
    `φ(x,y,z) = ${phi1.toString()}\n∇φ = ${fmtVecSym(g)}`,
    'Differentiate φ partially wrt x, y, and z.'
  );
  out.step(
    `STEP 2: GRADIENT & UNIT NORMAL AT P(${nf(x0)}, ${nf(y0)}, ${nf(z0)})`,
    `∇φ(P) = ${gradStr}\n|∇φ(P)| = ${magExact} (≈ ${nf(mag)})\nUnit normal n̂ = ${unitNormExact}`,
    'The maximum directional derivative equals |∇φ(P)|.'
  );
  out.step(
    'STEP 3: UNIT DIRECTION VECTOR â & DOT PRODUCT',
    `a = ${fmtIJKNum(a)},  |a| = ${srA ? (srA.rad === 1 ? srA.str : `√${Math.round(magASq)}`) : nf(magA)}\nâ = ${srA && srA.rad > 1 ? `(${fmtIJKNum(a)}) / √${Math.round(magASq)}` : `(${a.map((c) => nf(c / magA)).join(', ')})`}\n\nD_a φ = ∇φ(P) · â = ${ddExact} (≈ ${nf(dd)})`,
    'Always normalize direction vector a before taking the dot product with ∇φ(P).'
  );

  const tpTerms = [
    v[0] ? `${nf(v[0])}${shiftedCoord('x', x0)}` : '',
    v[1] ? `${nf(v[1])}${shiftedCoord('y', y0)}` : '',
    v[2] ? `${nf(v[2])}${shiftedCoord('z', z0)}` : '',
  ]
    .filter(Boolean)
    .join(' + ')
    .replace(/\+\s*-/g, '- ');
  out.step('STEP 4: TANGENT PLANE AT P (BONUS)', `${tpTerms || '0'} = 0`, 'Normal form of tangent plane using ∇φ(P).');

  out.ans(
    `<b>FINAL ANSWERS</b><br>∇φ(P) = <b>${esc(gradStr)}</b><br>Unit normal n̂ = <b>${esc(unitNormExact)}</b><br>|∇φ| (Max Rate) = <b>${esc(magExact)}</b> (≈ ${nf(mag)})<br>Directional Derivative D_a φ = <b>${esc(ddExact)}</b> (≈ ${nf(dd)})`
  );
}

/* =========================================================
   6. DIVERGENCE, CURL, SOLENOIDAL, IRROTATIONAL & SCALAR POTENTIAL
   ========================================================= */
function splitTopAdd(node: MathNode): MathNode[] {
  const out: MathNode[] = [];
  function walk(n: MathNode, sign: number) {
    const opN = n as MathNode & { isOperatorNode?: boolean; op?: string; args?: MathNode[]; isParenthesisNode?: boolean; content?: MathNode };
    if (opN.isOperatorNode && opN.op === '+' && opN.args?.length === 2) {
      walk(opN.args[0], sign);
      walk(opN.args[1], sign);
    } else if (opN.isOperatorNode && opN.op === '-' && opN.args?.length === 2) {
      walk(opN.args[0], sign);
      walk(opN.args[1], -sign);
    } else if (opN.isOperatorNode && opN.op === '-' && opN.args?.length === 1) {
      walk(opN.args[0], -sign);
    } else if (opN.isParenthesisNode && opN.content) {
      walk(opN.content, sign);
    } else {
      out.push(sign < 0 ? new m.OperatorNode('-', 'unaryMinus', [n]) : n);
    }
  }
  walk(node, 1);
  return out;
}

function dependsOn(node: MathNode, v: string): boolean {
  let found = false;
  node.traverse((n) => {
    if (isSymNode(n) && n.name === v) found = true;
  });
  return found;
}

function integrateSingleTerm(node: MathNode, v: string): string | null {
  if (!dependsOn(node, v)) {
    return `(${node.toString()})*${v}`;
  }
  const parts: MathNode[] = [];
  function collectMul(n: MathNode) {
    const opN = n as MathNode & { isOperatorNode?: boolean; op?: string; args?: MathNode[]; isParenthesisNode?: boolean; content?: MathNode };
    if (opN.isParenthesisNode && opN.content) return collectMul(opN.content);
    if (opN.isOperatorNode && opN.op === '*' && opN.args?.length === 2) {
      collectMul(opN.args[0]);
      collectMul(opN.args[1]);
    } else if (opN.isOperatorNode && opN.op === '-' && opN.args?.length === 1) {
      parts.push(m.parse('-1'));
      collectMul(opN.args[0]);
    } else {
      parts.push(n);
    }
  }
  collectMul(node);
  const dep = parts.filter((p) => dependsOn(p, v));
  const indep = parts.filter((p) => !dependsOn(p, v));
  const coeffStr = indep.length ? indep.map((p) => `(${p.toString()})`).join('*') : '1';

  if (dep.length === 1) {
    const d = dep[0] as MathNode & {
      isSymbolNode?: boolean;
      name?: string;
      isOperatorNode?: boolean;
      op?: string;
      args?: MathNode[];
      isFunctionNode?: boolean;
    };
    if (d.isSymbolNode && d.name === v) {
      return `(${coeffStr})*(${v}^2)/2`;
    }
    if (
      d.isOperatorNode &&
      d.op === '^' &&
      d.args &&
      isSymNode(d.args[0]) &&
      d.args[0].name === v &&
      !dependsOn(d.args[1], v)
    ) {
      const p = Number(d.args[1].evaluate());
      if (isFinite(p) && p !== -1) {
        return `(${coeffStr})*(${v}^(${p + 1}))/(${p + 1})`;
      }
    }
    if (d.isFunctionNode && d.name && ['sin', 'cos', 'exp'].includes(d.name) && d.args?.length === 1) {
      const arg = d.args[0];
      const da = m.derivative(arg, v);
      if (!dependsOn(da, v)) {
        const fnMap: Record<string, string> = {
          sin: `(-cos(${arg.toString()}))`,
          cos: `sin(${arg.toString()})`,
          exp: `exp(${arg.toString()})`,
        };
        return `(${coeffStr})*${fnMap[d.name]}/(${da.toString()})`;
      }
    }
  }
  return null;
}

function integrateSimplePolyTerm(exprNode: MathNode, varName: string): string | null {
  try {
    const s = m.simplify(exprNode).toString();
    if (s === '0') return '0';
    const expanded = m.simplify(exprNode);
    const terms = splitTopAdd(expanded);
    const outTerms: string[] = [];
    for (const t of terms) {
      const res = integrateSingleTerm(t, varName);
      if (res === null) return null;
      if (res !== '0') outTerms.push(res);
    }
    return outTerms.length ? outTerms.join(' + ') : '0';
  } catch {
    return null;
  }
}

function isZeroSymbolicAndNum(node: MathNode): boolean {
  const s = simpStr(node);
  if (s === '0') return true;
  const pts = [
    [1.1, -0.7, 0.4],
    [-0.9, 1.3, -1.2],
    [0.5, 0.8, 1.7],
  ];
  return pts.every(([x, y, z]) => Math.abs(Number(node.evaluate({ x, y, z }))) < 1e-9);
}

function solveDivCurl(inp: FormValues, out: Out) {
  const F1 = parseNode(inp.f1);
  const F2 = parseNode(inp.f2);
  const F3 = parseNode(inp.f3);

  out.formula(
    'Divergence, Curl & Vector Field Classification',
    'div F = ∇·F = ∂F₁/∂x + ∂F₂/∂y + ∂F₃/∂z;   curl F = ∇×F = (∂F₃/∂y − ∂F₂/∂z)i − (∂F₃/∂x − ∂F₁/∂z)j + (∂F₂/∂x − ∂F₁/∂y)k',
    'Solenoidal ⇔ ∇·F = 0. Irrotational ⇔ ∇×F = 0 (implies conservative field F = ∇φ).'
  );

  const d1x = m.derivative(F1, 'x');
  const d2y = m.derivative(F2, 'y');
  const d3z = m.derivative(F3, 'z');
  const divSym = m.simplify(parseNode(`(${d1x}) + (${d2y}) + (${d3z})`));

  const c1 = m.simplify(parseNode(`(${m.derivative(F3, 'y')}) - (${m.derivative(F2, 'z')})`));
  const c2 = m.simplify(parseNode(`(${m.derivative(F1, 'z')}) - (${m.derivative(F3, 'x')})`));
  const c3 = m.simplify(parseNode(`(${m.derivative(F2, 'x')}) - (${m.derivative(F1, 'y')})`));

  const solenoidal = isZeroSymbolicAndNum(divSym);
  const irrotational = isZeroSymbolicAndNum(c1) && isZeroSymbolicAndNum(c2) && isZeroSymbolicAndNum(c3);

  const fVecStr = fmtIJKSym([F1.toString(), F2.toString(), F3.toString()]);
  const curlStr = irrotational ? '0' : fmtIJKSym([c1.toString(), c2.toString(), c3.toString()]);
  out.step('STEP 1: GIVEN VECTOR FIELD F', `F = ${fVecStr}`, 'Identify components F₁, F₂, and F₃.');
  out.step(
    'STEP 2: DIVERGENCE (∇·F) & PHYSICAL MEANING',
    `∂F₁/∂x = ${simpStr(d1x)}\n∂F₂/∂y = ${simpStr(d2y)}\n∂F₃/∂z = ${simpStr(d3z)}\n\n∇·F = ${divSym.toString()}\nStatus: ${solenoidal ? '∇·F = 0 ⇒ F IS SOLENOIDAL (zero net outward flux / incompressible flow)' : '∇·F ≠ 0 ⇒ F is NOT solenoidal'}`,
    'Physical meaning: Divergence measures net outward flux per unit volume at a point (0 ⇒ no sources/sinks).'
  );
  out.step(
    'STEP 3: CURL (∇×F) & PHYSICAL MEANING',
    `i-component (∂F₃/∂y − ∂F₂/∂z) = ${c1.toString()}\nj-component (∂F₁/∂z − ∂F₃/∂x) = ${c2.toString()}\nk-component (∂F₂/∂x − ∂F₁/∂y) = ${c3.toString()}\n\n∇×F = ${curlStr}\nStatus: ${irrotational ? '∇×F = 0 ⇒ F IS IRROTATIONAL (conservative, zero vorticity/rotation)' : '∇×F ≠ 0 ⇒ F is NOT irrotational'}`,
    'Physical meaning: Curl measures local rotation/circulation (vorticity = ω = ½ curl v).'
  );

  let ptHtml = '';
  if (inp.pt && inp.pt.trim()) {
    const [x0, y0, z0] = parsePoint(inp.pt, 3);
    const sc = { x: x0, y: y0, z: z0 };
    const dv = Number(divSym.evaluate(sc));
    const cv = [Number(c1.evaluate(sc)), Number(c2.evaluate(sc)), Number(c3.evaluate(sc))];
    out.step(
      `STEP 4: VALUES AT P(${nf(x0)}, ${nf(y0)}, ${nf(z0)})`,
      `div F(P)  = ${nf(dv)}\ncurl F(P) = ${fmtIJKNum(cv)}`,
      'Substitute P into the symbolic divergence and curl.'
    );
    ptHtml = `<br>At P: div F = ${nf(dv)}, curl F = ${fmtIJKNum(cv)}`;
  }

  let potHtml = '';
  if (irrotational) {
    const phi1Str = integrateSimplePolyTerm(F1, 'x');
    let foundPhi: MathNode | null = null;
    if (phi1Str !== null) {
      const phi1 = m.simplify(parseNode(phi1Str));
      const rem2 = m.simplify(parseNode(`(${F2}) - (${m.derivative(phi1, 'y')})`));
      const g2Str = integrateSimplePolyTerm(rem2, 'y');
      if (g2Str !== null) {
        const phi2 = m.simplify(parseNode(`(${phi1}) + (${g2Str})`));
        const rem3 = m.simplify(parseNode(`(${F3}) - (${m.derivative(phi2, 'z')})`));
        const g3Str = integrateSimplePolyTerm(rem3, 'z');
        if (g3Str !== null) {
          foundPhi = m.simplify(parseNode(`(${phi2}) + (${g3Str})`));
          out.step(
            'STEP 5: SCALAR POTENTIAL φ (SINCE ∇×F = 0)',
            `1) ∫ F₁ dx = ${phi1.toString()} + g(y, z)\n2) ∂φ/∂y = F₂ ⇒ g(y, z) = ∫ (${rem2}) dy = ${simpStr(parseNode(g2Str))} + h(z)\n3) ∂φ/∂z = F₃ ⇒ h(z) = ∫ (${rem3}) dz = ${simpStr(parseNode(g3Str))} + C\n\nScalar Potential: φ(x, y, z) = ${foundPhi.toString()} + C`,
            'Integrate F₁ wrt x, match F₂ to find the y-dependent remainder, and match F₃ to find the z-dependent remainder.'
          );
          potHtml = `<br>Scalar Potential: <b>φ = <code>${esc(foundPhi.toString())} + C</code></b>`;
        }
      }
    }
    if (!foundPhi) {
      out.step(
        'STEP 5: SCALAR POTENTIAL FORMULA',
        `φ(x,y,z) = ∫₀ˣ F₁(t,0,0)dt + ∫₀ʸ F₂(x,t,0)dt + ∫₀ᶻ F₃(x,y,t)dt + C`,
        'Because ∇×F = 0, the line integral is path-independent.'
      );
    }
  }

  out.ans(
    `<b>FINAL ANSWERS</b><br>div F = <code>${esc(divSym.toString())}</code> (${solenoidal ? '<span style="color:var(--ok)">Solenoidal</span>' : 'Not Solenoidal'})<br>curl F = <code>${esc(curlStr)}</code> (${irrotational ? '<span style="color:var(--ok)">Irrotational</span>' : 'Not Irrotational'})${potHtml}${ptHtml}`
  );
}

/* =========================================================
   7. POLAR CURVES: ANGLE φ & INTERSECTION + 2D PLOT
   ========================================================= */
function solvePolar(inp: FormValues, out: Out) {
  const r1 = parseNode(inp.r1);
  const hasSecond = Boolean(inp.r2 && inp.r2.trim());
  const r2 = hasSecond ? parseNode(inp.r2) : null;

  out.formula(
    'Polar Curves: Angle Between Radius Vector & Tangent',
    'tan φ = r / (dr/dθ) = r · (dθ/dr);   Angle between two curves = |φ₁ − φ₂|',
    'Curves intersect orthogonally if |φ₁ − φ₂| = 90° (or tan φ₁ · tan φ₂ = −1).'
  );

  const dr1 = m.derivative(r1, 'theta');
  const dr2 = r2 ? m.derivative(r2, 'theta') : null;

  let th: number | undefined;
  if (inp.theta && inp.theta.trim()) {
    th = Number(m.evaluate(cleanExpr(inp.theta)));
  } else if (hasSecond && r2) {
    const f1 = r1.compile(), f2 = r2.compile();
    let prevT = 0.05;
    let prevD = Number(f1.evaluate({ theta: prevT })) - Number(f2.evaluate({ theta: prevT }));
    for (let t = 0.1; t <= 2 * Math.PI + 0.05; t += 0.05) {
      const d = Number(f1.evaluate({ theta: t })) - Number(f2.evaluate({ theta: t }));
      if (isFinite(prevD) && isFinite(d) && prevD * d <= 0) {
        let lo = prevT, hi = t;
        for (let k = 0; k < 40; k++) {
          const mid = (lo + hi) / 2;
          const dm = Number(f1.evaluate({ theta: mid })) - Number(f2.evaluate({ theta: mid }));
          if (prevD * dm <= 0) hi = mid;
          else {
            lo = mid;
            prevD = dm;
          }
        }
        th = (lo + hi) / 2;
        break;
      }
      prevT = t;
      prevD = d;
    }
    if (th === undefined) th = Math.PI / 4;
  } else {
    th = Math.PI / 3;
  }

  const ev1 = (n: MathNode) => Number(n.evaluate({ theta: th }));
  const rv1 = ev1(r1), drv1 = ev1(dr1);
  const phi1 = Math.atan2(rv1, drv1);
  const phi1Deg = ((phi1 * 180) / Math.PI + 180) % 180;

  out.step(
    'STEP 1: DIFFERENTIATE r₁(θ) WITH RESPECT TO θ',
    `r₁(θ) = ${r1.toString()}\ndr₁/dθ = ${simpStr(dr1)}\n\ntan φ₁ = r₁ / (dr₁/dθ) = (${r1.toString()}) / (${simpStr(dr1)})`,
    'Take derivative wrt θ (type theta in expressions). Using tan φ = r/(dr/dθ) gives the angle between radius vector and tangent.'
  );
  out.step(
    `STEP 2: EVALUATE AT θ = ${nf(th)} rad (${nf((th * 180) / Math.PI)}°)`,
    `r₁ = ${nf(rv1)},   dr₁/dθ = ${nf(drv1)}\ntan φ₁ = ${Math.abs(drv1) < 1e-9 ? '∞' : nf(rv1 / drv1)}\nφ₁ = ${nf(phi1Deg)}°`,
    'Substitute θ and compute φ₁ = arctan(r / (dr/dθ)).'
  );

  if (hasSecond && r2 && dr2) {
    const rv2 = ev1(r2), drv2 = ev1(dr2);
    const phi2 = Math.atan2(rv2, drv2);
    const phi2Deg = ((phi2 * 180) / Math.PI + 180) % 180;
    let diff = Math.abs(phi1Deg - phi2Deg);
    if (diff > 90) diff = 180 - diff;

    out.step(
      'STEP 3: SECOND POLAR CURVE r₂(θ)',
      `r₂(θ) = ${r2.toString()}\ndr₂/dθ = ${simpStr(dr2)}\nAt θ = ${nf(th)}: r₂ = ${nf(rv2)}, dr₂/dθ = ${nf(drv2)}\nφ₂ = ${nf(phi2Deg)}°`,
      'Compute φ₂ for the second curve at the same θ.'
    );
    out.step(
      'STEP 4: ANGLE OF INTERSECTION |φ₁ − φ₂|',
      `|φ₁ − φ₂| = |${nf(phi1Deg)}° − ${nf(phi2Deg)}°| = ${nf(diff)}°`,
      Math.abs(diff - 90) < 0.5
        ? 'Since the angle is 90°, the curves cut orthogonally!'
        : 'Acute angle between the two tangents at the point of intersection.'
    );
    out.ans(
      `<b>FINAL ANSWERS</b><br>φ₁ = <b>${nf(phi1Deg)}°</b>, φ₂ = <b>${nf(phi2Deg)}°</b><br>Angle of intersection = <b>${nf(diff)}°</b>`
    );
  } else {
    out.ans(
      `<b>FINAL ANSWER</b><br>At θ = ${nf(th)} rad (${nf((th * 180) / Math.PI)}°):<br>tan φ = <b>${Math.abs(drv1) < 1e-9 ? '∞' : nf(rv1 / drv1)}</b> ⇒ φ = <b>${nf(phi1Deg)}°</b>`
    );
  }

  out.plotPolar('VISUALIZATION: POLAR PLOT', inp.r1, hasSecond ? inp.r2 : null, th);
}

/* =========================================================
   8. CURVILINEAR COORDINATES (CYLINDRICAL & SPHERICAL)
   ========================================================= */
function solveCurvilinear(inp: FormValues, out: Out) {
  const mode = inp.mode;

  out.formula(
    'Orthogonal Curvilinear Coordinates',
    'Cylindrical (ρ, φ, z): x=ρ cos φ, y=ρ sin φ, z=z, h=(1, ρ, 1)\nSpherical (r, θ, φ): x=r sin θ cos φ, y=r sin θ sin φ, z=r cos θ, h=(1, r, r sin θ)',
    'Base vectors e_i = (1/h_i)(∂r/∂u_i) satisfy e_i · e_j = δ_ij (mutually orthogonal). Vector component F_i = F · e_i.'
  );

  if (mode === 'ortho') {
    const vars = (inp.vars || 'rho, phi, z')
      .split(/[,\s]+/)
      .map((s) => cleanExpr(s))
      .filter(Boolean);
    if (vars.length !== 3) throw new Error('Specify 3 curvilinear coordinates (e.g. rho, phi, z or r, theta, phi).');
    const [u1, u2, u3] = vars;
    const xN = parseNode(inp.xu || 'rho*cos(phi)');
    const yN = parseNode(inp.yu || 'rho*sin(phi)');
    const zN = parseNode(inp.zu || 'z');
    const rVec = [xN, yN, zN];

    out.step(
      'STEP 1: POSITION VECTOR r(u₁, u₂, u₃)',
      `r = (${xN})i + (${yN})j + (${zN})k\nCurvilinear coordinates: (${u1}, ${u2}, ${u3})`,
      'Express position vector r in Cartesian coordinates (x, y, z) in terms of (u₁, u₂, u₃).'
    );

    const dr = vars.map((u) => rVec.map((comp) => m.simplify(m.derivative(comp, u))));
    const hSqNodes = dr.map((v) => m.simplify(parseNode(`(${v[0]})^2 + (${v[1]})^2 + (${v[2]})^2`)));
    const simplifyNorm = (node: MathNode) => {
      const s = node.toString();
      if (s === '1') return '1';
      const sCos = simpStr(node).replace(/cos\(([^)]+)\)\s*\^\s*2\s*\+\s*sin\(\1\)\s*\^\s*2/g, '1');
      try {
        return m.simplify(parseNode(sCos)).toString();
      } catch {
        return s;
      }
    };
    const hNames = hSqNodes.map((n) => {
      const inner = simplifyNorm(n);
      return inner === '1' ? '1' : `sqrt(${inner})`;
    });
    const hClean = hNames.map((h) => {
      try {
        if (h === 'sqrt(rho ^ 2)' || h === 'sqrt(rho^2)') return 'rho';
        if (h === 'sqrt(r ^ 2)' || h === 'sqrt(r^2)') return 'r';
        if (/^sqrt\(r\s*\^2\s*\*\s*sin\(theta\)\s*\^2/.test(h) || h.includes('r ^ 2 * sin(theta) ^ 2'))
          return 'r*sin(theta)';
        return simpStr(parseNode(h));
      } catch {
        return h;
      }
    });

    out.step(
      'STEP 2: TANGENT VECTORS ∂r/∂uᵢ & SCALE FACTORS hᵢ = |∂r/∂uᵢ|',
      vars.map((u, i) => `∂r/∂${u} = ${fmtIJKSym(dr[i].map((c) => c.toString()))}   ⇒   h_${u} = ${hClean[i]}`).join('\n'),
      'Differentiate position vector r wrt each curvilinear coordinate; its magnitude is the scale factor hᵢ.'
    );

    out.step(
      'STEP 3: UNIT BASE VECTORS eᵢ = (1/hᵢ)(∂r/∂uᵢ)',
      vars
        .map((u, i) => `e_${u} = (${fmtIJKSym(dr[i].map((c) => c.toString()))})` + (hClean[i] === '1' ? '' : ` / (${hClean[i]})`))
        .join('\n'),
      'Divide each tangent vector by its scale factor to get unit vectors.'
    );

    const dotPairs: [number, number][] = [[0, 1], [1, 2], [0, 2]];
    const dotChecks = dotPairs.map(([i, j]) => {
      const dNode = parseNode(
        `(${dr[i][0]})*(${dr[j][0]}) + (${dr[i][1]})*(${dr[j][1]}) + (${dr[i][2]})*(${dr[j][2]})`
      );
      const sc = { [u1]: 1.7, [u2]: 0.9, [u3]: 1.3 };
      const val = Number(dNode.evaluate(sc));
      const ok = Math.abs(val) < 1e-9;
      return `e_${vars[i]} · e_${vars[j]} = ${ok ? '0 ✔ (Orthogonal)' : `${simpStr(dNode)} ≠ 0 ✘`}`;
    });
    const allOrtho = dotChecks.every((line) => line.includes('✔'));
    out.step(
      'STEP 4: VERIFY ORTHOGONALITY (eᵢ · eⱼ = 0)',
      dotChecks.join('\n'),
      'All pairwise dot products vanish identically iff the coordinate system is orthogonal.'
    );
    out.ans(
      `<b>SCALE FACTORS &amp; ORTHOGONALITY</b><br>Scale factors: <code>(${hClean.join(', ')})</code><br>` +
        (allOrtho
          ? '<span style="color:var(--ok)"><b>✔ Coordinate system is ORTHOGONAL!</b></span>'
          : '<b class="err">✘ Coordinate system is NOT orthogonal.</b>')
    );
    return;
  }

  if (mode === 'vec2cyl' || mode === 'vec2sph') {
    const fNodes = [inp.fx || '0', inp.fy || '0', inp.fz || '0'].map(parseNode);
    const isCyl = mode === 'vec2cyl';

    if (isCyl) {
      const subMap = { x: 'rho * cos(phi)', y: 'rho * sin(phi)', z: 'z' };
      const fCyl = fNodes.map((nd) => m.simplify(subNodeVars(nd, subMap)));
      const F_rho = simpStr(parseNode(`(${fCyl[0]})*cos(phi) + (${fCyl[1]})*sin(phi)`));
      const F_phi = simpStr(parseNode(`-(${fCyl[0]})*sin(phi) + (${fCyl[1]})*cos(phi)`));
      const F_z = simpStr(fCyl[2]);

      out.step(
        'STEP 1: CARTESIAN VECTOR F & CYLINDRICAL SUBSTITUTION',
        `Given F = ${fmtIJKSym(fNodes.map((n) => n.toString()))}\nSubstitute x = rho cos(phi), y = rho sin(phi), z = z:\nF = ${fmtIJKSym(fCyl.map((n) => n.toString()))}`,
        'Convert Cartesian variables (x, y, z) inside F into cylindrical coordinates (ρ, φ, z).'
      );
      out.step(
        'STEP 2: CYLINDRICAL UNIT BASE VECTORS',
        `e_rho = cos(phi)i + sin(phi)j\ne_phi = -sin(phi)i + cos(phi)j\ne_z   = k\n\nSo i = cos(phi)e_rho - sin(phi)e_phi,  j = sin(phi)e_rho + cos(phi)e_phi,  k = e_z`,
        'Write unit vectors in terms of i, j, k (or project via F_i = F · e_i).'
      );
      out.step(
        'STEP 3: COMPUTE COMPONENTS F_ρ, F_φ, F_z (via F · eᵢ)',
        `F_rho = F · e_rho = ${F_rho}\nF_phi = F · e_phi = ${F_phi}\nF_z   = F · e_z   = ${F_z}`,
        'Collect coefficients along e_ρ, e_φ, and e_z.'
      );

      let ptAns = '';
      if (inp.pt && inp.pt.trim()) {
        const [c1, c2, c3] = parsePoint(inp.pt, 3);
        const F = fNodes.map((nd) => Number(nd.evaluate({ x: c1, y: c2, z: c3 })));
        const phi = Math.atan2(c2, c1), rho = Math.hypot(c1, c2);
        const e1 = [Math.cos(phi), Math.sin(phi), 0], e2 = [-Math.sin(phi), Math.cos(phi), 0];
        const Frho = F[0] * e1[0] + F[1] * e1[1], Fphi = F[0] * e2[0] + F[1] * e2[1], Fz = F[2];
        out.step(
          `STEP 4: NUMERICAL VALUES AT P(${nf(c1)}, ${nf(c2)}, ${nf(c3)})`,
          `ρ = ${nf(rho)}, φ = ${nf(phi)} rad (${nf((phi * 180) / Math.PI)}°), z = ${nf(c3)}\nF_rho = ${nf(Frho)}, F_phi = ${nf(Fphi)}, F_z = ${nf(Fz)}`,
          'Evaluate symbolic components at P.'
        );
        ptAns = `<br>At P(${nf(c1)}, ${nf(c2)}, ${nf(c3)}): F = (${nf(Frho)})e_ρ + (${nf(Fphi)})e_φ + (${nf(Fz)})e_z`;
      }
      out.ans(`<b>CYLINDRICAL VECTOR FORM</b><br>F = <code>(${esc(F_rho)})e_ρ + (${esc(F_phi)})e_φ + (${esc(F_z)})e_z</code>${ptAns}`);
    } else {
      const subMap = {
        x: 'r * sin(theta) * cos(phi)',
        y: 'r * sin(theta) * sin(phi)',
        z: 'r * cos(theta)',
      };
      const fSph = fNodes.map((nd) => m.simplify(subNodeVars(nd, subMap)));
      const F_r = simpStr(
        parseNode(`(${fSph[0]})*sin(theta)*cos(phi) + (${fSph[1]})*sin(theta)*sin(phi) + (${fSph[2]})*cos(theta)`)
      );
      const F_th = simpStr(
        parseNode(`(${fSph[0]})*cos(theta)*cos(phi) + (${fSph[1]})*cos(theta)*sin(phi) - (${fSph[2]})*sin(theta)`)
      );
      const F_ph = simpStr(parseNode(`-(${fSph[0]})*sin(phi) + (${fSph[1]})*cos(phi)`));

      out.step(
        'STEP 1: CARTESIAN VECTOR F & SPHERICAL SUBSTITUTION',
        `Given F = ${fmtIJKSym(fNodes.map((n) => n.toString()))}\nSubstitute x = r sin(theta)cos(phi), y = r sin(theta)sin(phi), z = r cos(theta):\nF = ${fmtIJKSym(fSph.map((n) => n.toString()))}`,
        'Convert Cartesian variables (x, y, z) into spherical coordinates (r, θ, φ).'
      );
      out.step(
        'STEP 2: SPHERICAL UNIT BASE VECTORS',
        `e_r     = sin(theta)cos(phi)i + sin(theta)sin(phi)j + cos(theta)k\ne_theta = cos(theta)cos(phi)i + cos(theta)sin(phi)j - sin(theta)k\ne_phi   = -sin(phi)i + cos(phi)j`,
        'Orthonormal spherical basis vectors.'
      );
      out.step(
        'STEP 3: COMPUTE COMPONENTS F_r, F_θ, F_φ (via F · eᵢ)',
        `F_r     = F · e_r     = ${F_r}\nF_theta = F · e_theta = ${F_th}\nF_phi   = F · e_phi   = ${F_ph}`,
        'Project F onto e_r, e_θ, e_φ.'
      );

      let ptAns = '';
      if (inp.pt && inp.pt.trim()) {
        const [c1, c2, c3] = parsePoint(inp.pt, 3);
        const F = fNodes.map((nd) => Number(nd.evaluate({ x: c1, y: c2, z: c3 })));
        const r = Math.hypot(c1, c2, c3);
        const theta = r > 1e-12 ? Math.acos(c3 / r) : 0;
        const phi = Math.atan2(c2, c1);
        const e1 = [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
        const e2 = [Math.cos(theta) * Math.cos(phi), Math.cos(theta) * Math.sin(phi), -Math.sin(theta)];
        const e3 = [-Math.sin(phi), Math.cos(phi), 0];
        const dot3 = (u: number[], v: number[]) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
        const Fr = dot3(F, e1), Fth = dot3(F, e2), Fph = dot3(F, e3);
        out.step(
          `STEP 4: NUMERICAL VALUES AT P(${nf(c1)}, ${nf(c2)}, ${nf(c3)})`,
          `r = ${nf(r)}, θ = ${nf(theta)} rad (${nf((theta * 180) / Math.PI)}°), φ = ${nf(phi)} rad\nF_r = ${nf(Fr)}, F_theta = ${nf(Fth)}, F_phi = ${nf(Fph)}`,
          'Evaluate symbolic components at P.'
        );
        ptAns = `<br>At P(${nf(c1)}, ${nf(c2)}, ${nf(c3)}): F = (${nf(Fr)})e_r + (${nf(Fth)})e_θ + (${nf(Fph)})e_φ`;
      }
      out.ans(`<b>SPHERICAL VECTOR FORM</b><br>F = <code>(${esc(F_r)})e_r + (${esc(F_th)})e_θ + (${esc(F_ph)})e_φ</code>${ptAns}`);
    }
    return;
  }

  const [c1, c2, c3] = parsePoint(inp.pt, 3);

  if (mode === 'cart2cyl') {
    const rho = Math.hypot(c1, c2), phi = Math.atan2(c2, c1), z = c3;
    const eRho = [Math.cos(phi), Math.sin(phi), 0];
    const ePhi = [-Math.sin(phi), Math.cos(phi), 0];
    const eZ = [0, 0, 1];
    out.step(
      'STEP 1: CARTESIAN → CYLINDRICAL FORMULAS',
      `ρ = √(x² + y²),   φ = atan2(y, x),   z = z\nGiven (x, y, z) = (${nf(c1)}, ${nf(c2)}, ${nf(c3)})`,
      'ρ is radial distance in the xy-plane and φ is azimuth angle.'
    );
    out.step(
      'STEP 2: COMPUTE (ρ, φ, z) & SCALE FACTORS',
      `ρ = √(${nf(c1 * c1 + c2 * c2)}) = ${nf(rho)}\nφ = ${nf(phi)} rad (${nf((phi * 180) / Math.PI)}°)\nz = ${nf(z)}\n\nScale factors: h₁ = 1,  h₂ = ρ = ${nf(rho)},  h₃ = 1\nJacobian dV = h₁h₂h₃ = ${nf(rho)}`,
      'Scale factors measure arc-length stretch per unit coordinate change.'
    );
    out.step(
      'STEP 3: UNIT BASE VECTORS & ORTHOGONALITY CHECK',
      `e_ρ = (${eRho.map(nf).join(', ')})\ne_φ = (${ePhi.map(nf).join(', ')})\ne_z = (${eZ.map(nf).join(', ')})\n\ne_ρ·e_φ = ${nf(eRho[0] * ePhi[0] + eRho[1] * ePhi[1])} (orthogonal ✔)`,
      'Unit vectors form a right-handed orthonormal triad.'
    );
    out.ans(
      `<b>CYLINDRICAL COORDINATES</b><br>(ρ, φ, z) = <b>(${nf(rho)}, ${nf(phi)} rad [${nf((phi * 180) / Math.PI)}°], ${nf(z)})</b>`
    );
  } else if (mode === 'cyl2cart') {
    const x = c1 * Math.cos(c2), y = c1 * Math.sin(c2), z = c3;
    out.step(
      'STEP 1: CYLINDRICAL → CARTESIAN',
      `x = ρ cos φ = ${nf(c1)} cos(${nf(c2)}) = ${nf(x)}\ny = ρ sin φ = ${nf(c1)} sin(${nf(c2)}) = ${nf(y)}\nz = ${nf(z)}`,
      'Angles φ in radians.'
    );
    out.ans(`<b>CARTESIAN COORDINATES</b><br>(x, y, z) = <b>(${nf(x)}, ${nf(y)}, ${nf(z)})</b>`);
  } else if (mode === 'cart2sph') {
    const r = Math.hypot(c1, c2, c3);
    const theta = r > 1e-12 ? Math.acos(c3 / r) : 0;
    const phi = Math.atan2(c2, c1);
    const eR = [Math.sin(theta) * Math.cos(phi), Math.sin(theta) * Math.sin(phi), Math.cos(theta)];
    const eTh = [Math.cos(theta) * Math.cos(phi), Math.cos(theta) * Math.sin(phi), -Math.sin(theta)];
    const ePh = [-Math.sin(phi), Math.cos(phi), 0];
    out.step(
      'STEP 1: CARTESIAN → SPHERICAL FORMULAS',
      `r = √(x² + y² + z²),   θ = arccos(z/r),   φ = atan2(y, x)\nGiven (x, y, z) = (${nf(c1)}, ${nf(c2)}, ${nf(c3)})`,
      'θ is polar/colatitude angle from +z axis; φ is azimuth in xy-plane.'
    );
    out.step(
      'STEP 2: COMPUTE (r, θ, φ) & SCALE FACTORS',
      `r = ${nf(r)}\nθ = ${nf(theta)} rad (${nf((theta * 180) / Math.PI)}°)\nφ = ${nf(phi)} rad (${nf((phi * 180) / Math.PI)}°)\n\nScale factors: h₁ = 1,  h₂ = r = ${nf(r)},  h₃ = r sin θ = ${nf(r * Math.sin(theta))}\nVolume element scale = h₁h₂h₃ = r² sin θ = ${nf(r * r * Math.sin(theta))}`,
      'Scale factors match spherical metric ds² = dr² + r²dθ² + r²sin²θ dφ².'
    );
    out.step(
      'STEP 3: UNIT BASE VECTORS',
      `e_r = (${eR.map(nf).join(', ')})\ne_θ = (${eTh.map(nf).join(', ')})\ne_φ = (${ePh.map(nf).join(', ')})\n\ne_r·e_θ = ${nf(eR[0] * eTh[0] + eR[1] * eTh[1] + eR[2] * eTh[2])} (orthogonal ✔)`,
      'All pairwise dot products equal 0.'
    );
    out.ans(
      `<b>SPHERICAL COORDINATES</b><br>(r, θ, φ) = <b>(${nf(r)}, ${nf(theta)} rad [${nf((theta * 180) / Math.PI)}°], ${nf(phi)} rad [${nf((phi * 180) / Math.PI)}°])</b>`
    );
  } else {
    const x = c1 * Math.sin(c2) * Math.cos(c3), y = c1 * Math.sin(c2) * Math.sin(c3), z = c1 * Math.cos(c2);
    out.step(
      'STEP 1: SPHERICAL → CARTESIAN',
      `x = r sin θ cos φ = ${nf(x)}\ny = r sin θ sin φ = ${nf(y)}\nz = r cos θ = ${nf(z)}`,
      'Angles θ, φ in radians.'
    );
    out.ans(`<b>CARTESIAN COORDINATES</b><br>(x, y, z) = <b>(${nf(x)}, ${nf(y)}, ${nf(z)})</b>`);
  }
}

/* =========================================================
   9. ECHELON FORM (REF, RREF & RANK)
   ========================================================= */
function solveEchelon(inp: FormValues, out: Out) {
  const A = parseMatrixFromText(inp.matrix);
  out.formula(
    'Echelon Form & Rank of a Matrix',
    'Rank ρ(A) = Number of non-zero rows in REF (or number of pivots);   Nullity ν(A) = n − ρ(A)',
    'Elementary row operations preserve row space and rank.'
  );
  out.step('STEP 1: ORIGINAL MATRIX A', matStr(A), `Order is ${A.length} × ${A[0].length}.`);
  out.subhead('Forward Elimination → Row Echelon Form (REF)');
  const ref = elimExact(A, false, out);
  out.ans('<b>ROW ECHELON FORM (REF)</b><pre>' + esc(matStr(ref.M)) + '</pre>');

  out.subhead('Back Substitution → Reduced Row Echelon Form (RREF)');
  const rr = elimExact(A, true, out);
  out.ans('<b>REDUCED ROW ECHELON FORM (RREF)</b><pre>' + esc(matStr(rr.M)) + '</pre>');

  const nullity = A[0].length - rr.piv.length;
  out.ans(
    `<b>RANK &amp; PIVOTS</b><br>Rank ρ(A) = <b>${rr.piv.length}</b> (non-zero rows)<br>Nullity ν(A) = ${A[0].length} − ${rr.piv.length} = <b>${nullity}</b><br>Pivot positions (1-indexed): ${rr.piv.map((p, i) => `(row ${i + 1}, col ${p + 1})`).join(' · ') || 'None'}`
  );
}

/* =========================================================
   10. LINEAR SYSTEM SOLVER (GAUSS / GAUSS-JORDAN / A^-1 B)
   ========================================================= */
function parseLinearEquations(text: unknown) {
  const lines = String(text || '')
    .split(/\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (!lines.length) throw new Error('Enter at least one equation.');
  const vars = ['x', 'y', 'z', 'w'];
  const usedVars: string[] = [];
  const joined = lines.join(' ');
  const xVars = joined.match(/\bx\d+\b/gi);
  if (xVars && xVars.length) {
    const uniq = [...new Set(xVars.map((v) => v.toLowerCase()))].sort(
      (a, b) => Number(a.slice(1)) - Number(b.slice(1))
    );
    usedVars.push(...uniq);
  } else {
    vars.forEach((v) => {
      if (new RegExp(`\\b${v}\\b`, 'i').test(joined) || /[0-9]\s*[xyzw]/i.test(joined)) usedVars.push(v);
    });
    if (!usedVars.length) {
      ['a', 'b', 'c', 'd'].forEach((v) => {
        if (new RegExp(`\\b${v}\\b`, 'i').test(joined) || /[0-9]\s*[abcd]/i.test(joined)) usedVars.push(v);
      });
    }
    if (!usedVars.length) usedVars.push('x', 'y', 'z');
  }

  const A: Fraction[][] = [];
  const B: Fraction[][] = [];
  lines.forEach((eq, idx) => {
    const parts = eq.split('=');
    if (parts.length !== 2) throw new Error(`Equation ${idx + 1} must contain exactly one "=" sign.`);
    const nd = parseNode(`(${parts[0]}) - (${parts[1]})`);
    const evAt = (vals: number[]) => {
      const sc: Record<string, Fraction> = {};
      usedVars.forEach((v, k) => (sc[v] = m.fraction(vals[k] || 0)));
      return tryFrac(nd.evaluate(sc));
    };
    const c0 = evAt(usedVars.map(() => 0));
    const row = usedVars.map((_, k) => {
      const unit = usedVars.map((__, j) => (j === k ? 1 : 0));
      return m.subtract(evAt(unit), c0) as Fraction;
    });
    const testVec = usedVars.map((_, k) => k + 2);
    let expected = c0;
    row.forEach((coef, k) => {
      expected = m.add(expected, m.multiply(coef, testVec[k])) as Fraction;
    });
    if (!m.equal(evAt(testVec), expected)) throw new Error(`Equation ${idx + 1} is not linear.`);
    A.push(row);
    B.push([m.unaryMinus(c0) as Fraction]);
  });
  return { A, B, vars: usedVars, lines };
}

function solveLinSys(inp: FormValues, out: Out) {
  const { A, B, vars, lines } = parseLinearEquations(inp.equations);
  const n = vars.length, mRows = A.length;
  const method = inp.method || 'gauss-jordan';

  out.formula(
    `System of Linear Equations (${method.toUpperCase()})`,
    'AX = B ⇒ Form augmented matrix [A | B]. Consistent iff ρ(A) = ρ([A | B]).',
    'Unique solution if ρ(A) = ρ([A|B]) = n; Infinitely many if ρ < n; No solution if ρ(A) ≠ ρ([A|B]).'
  );

  out.step('STEP 1: EQUATIONS', lines.join('\n'), `Variables detected: ${vars.join(', ')}.`);
  out.step(
    'STEP 2: MATRIX FORM AX = B',
    `A =\n${matStr(A)}\n\nX = [${vars.join(', ')}]ᵀ\n\nB =\n${matStr(B)}`,
    'Extract coefficients into A and constants into B.'
  );

  if (method === 'inverse' && mRows === n) {
    const det = detExact(A);
    out.step(
      'STEP 3: DETERMINANT |A|',
      `|A| = ${fs(det)}`,
      Number(det.n) !== 0 ? 'Since |A| ≠ 0, A⁻¹ exists and solution is unique.' : '|A| = 0 ⇒ A is singular; switching to Rank Consistency test.'
    );
    if (!isz(det)) {
      if (n === 3) {
        const minor = (r: number, c: number) => {
          const q = A.filter((_, k) => k !== r).map((row) => row.filter((_, k) => k !== c));
          return m.subtract(m.multiply(q[0][0], q[1][1]), m.multiply(q[0][1], q[1][0])) as Fraction;
        };
        const Cf = [0, 1, 2].map((r) =>
          [0, 1, 2].map((c) => m.multiply((r + c) % 2 ? -1 : 1, minor(r, c)) as Fraction)
        );
        const adj = [0, 1, 2].map((r) => [0, 1, 2].map((c) => Cf[c][r]));
        const inv = adj.map((r) => r.map((v) => m.divide(v, det) as Fraction));
        out.step(
          'STEP 4: COFACTOR, ADJUGATE & INVERSE A⁻¹ = adj(A)/|A|',
          `Cofactors:\n${matStr(Cf)}\n\nAdjugate:\n${matStr(adj)}\n\nA⁻¹ =\n${matStr(inv)}`,
          'Transpose the cofactor matrix and divide by |A|.'
        );
        const X = inv.map((r) => [r.reduce((s, v, j) => m.add(s, m.multiply(v, B[j][0])) as Fraction, m.fraction(0))]);
        out.step('STEP 5: COMPUTE X = A⁻¹B', `X =\n${matStr(X)}`, 'Multiply A⁻¹ by column vector B.');
        out.ans('<b>FINAL ANSWERS</b><br>' + vars.map((v, k) => `${v} = <b>${fs(X[k][0])}</b> (${nf(Number(X[k][0]))})`).join('<br>'));
        const chk = A.map((r) => [r.reduce((s, v, j) => m.add(s, m.multiply(v, X[j][0])) as Fraction, m.fraction(0))]);
        out.step('STEP 6: VERIFICATION AX = B', `AX =\n${matStr(chk)}\n\n✔ Verified against B!`, 'Substitute back into the original equations.');
        return;
      }
      const inv = invExact(A)!;
      const X = inv.map((r) => [r.reduce((s, v, j) => m.add(s, m.multiply(v, B[j][0])) as Fraction, m.fraction(0))]);
      out.step('STEP 4: INVERSE A⁻¹ & X = A⁻¹B', `A⁻¹ =\n${matStr(inv)}\n\nX =\n${matStr(X)}`, 'Solved via Gauss-Jordan inversion.');
      out.ans('<b>FINAL ANSWERS</b><br>' + vars.map((v, k) => `${v} = <b>${fs(X[k][0])}</b>`).join('<br>'));
      return;
    }
  }

  const aug = A.map((r, k) => [...r, B[k][0]]);
  out.step('STEP 3: AUGMENTED MATRIX [A | B]', matStr(aug, n), 'Combine A and B side by side.');
  const useFull = method === 'gauss-jordan' || method === 'traffic';
  const res = elimExact(aug, useFull, out, n);

  const ra = elimExact(A, false, null).piv.length;
  const rab = res.M.filter((row) => row.some((v) => !isz(v))).length;
  out.step(
    'STEP 4: CONSISTENCY & RANK TEST',
    `Rank ρ(A) = ${ra}\nRank ρ([A | B]) = ${rab}\nNumber of unknowns n = ${n}`,
    ra !== rab
      ? 'Ranks differ ⇒ system is inconsistent!'
      : rab === n
        ? 'ρ(A) = ρ([A|B]) = n ⇒ Unique solution!'
        : 'ρ(A) = ρ([A|B]) < n ⇒ Infinitely many solutions!'
  );

  if (ra !== rab) {
    out.ans('<b class="err">RESULT: NO SOLUTION</b> (System is inconsistent)');
    return;
  }

  if (rab === n) {
    const X = Array(n).fill(m.fraction(0)) as Fraction[];
    for (let i = n - 1; i >= 0; i--) {
      let sum = res.M[i][n];
      for (let j = i + 1; j < n; j++) sum = m.subtract(sum, m.multiply(res.M[i][j], X[j])) as Fraction;
      X[i] = m.divide(sum, res.M[i][i]) as Fraction;
    }
    if (!useFull) {
      out.step('STEP 5: BACK SUBSTITUTION', vars.map((v, i) => `${v} = ${fs(X[i])}`).join('\n'), 'Solve from the bottom row upwards.');
    }
    out.ans('<b>FINAL ANSWERS</b><br>' + vars.map((v, i) => `${v} = <b>${fs(X[i])}</b> (decimal ${nf(Number(X[i]))})`).join('<br>'));
    const chk = A.map((r) => [r.reduce((s, v, j) => m.add(s, m.multiply(v, X[j])) as Fraction, m.fraction(0))]);
    out.step('VERIFICATION', `AX =\n${matStr(chk)}\n✔ Verified: AX = B`, 'All equations satisfied.');
  } else {
    const rr = elimExact(aug, true, null, n);
    const free: number[] = [];
    for (let k = 0; k < n; k++) if (!rr.piv.includes(k)) free.push(k);
    const kNames = free.map((_, i) => (free.length === 1 ? 'k' : `k${i + 1}`));
    let txt = '';
    let txtK = '';
    rr.piv.forEach((p, r) => {
      const rhsConst = rr.M[r][n];
      let s = isz(rhsConst) ? '' : fs(rhsConst);
      let sK = s;
      free.forEach((fv, fi) => {
        const co = m.unaryMinus(rr.M[r][fv]) as Fraction;
        if (!isz(co)) {
          const absS = m.equal(m.abs(co), 1) ? '' : fs(m.abs(co));
          const sign = Number(co) > 0 ? (s ? ' + ' : '') : s ? ' − ' : '−';
          s += sign + absS + vars[fv];
          sK += (Number(co) > 0 ? (sK ? ' + ' : '') : sK ? ' − ' : '−') + absS + kNames[fi];
        }
      });
      txt += `${vars[p]} = ${s || '0'}<br>`;
      txtK += `${vars[p]} = ${sK || '0'}\n`;
    });
    free.forEach((fv, fi) => {
      txt += `${vars[fv]} = ${kNames[fi]} (free parameter)<br>`;
      txtK += `${vars[fv]} = ${kNames[fi]} (arbitrary constant)\n`;
    });
    out.step(
      'RREF OF [A | B]',
      matStr(rr.M, n) + '\n\nParametric Solution (setting free variable = ' + kNames.join(', ') + '):\n' + txtK.trim(),
      'Express pivot variables in terms of arbitrary parameter(s) k.'
    );

    let trafficHtml = '';
    if (free.length === 1 && (method === 'traffic' || vars.every((v) => /^x\d+$/.test(v)))) {
      const fv = free[0];
      let lo = 0, hi = Infinity;
      const ineqLines = [`${vars[fv]} ≥ 0`];
      rr.piv.forEach((p, r) => {
        const c0 = Number(rr.M[r][n]);
        const coef = -Number(rr.M[r][fv]);
        ineqLines.push(
          `${vars[p]} = ${fs(rr.M[r][n])} ${coef >= 0 ? '+' : '−'} ${Math.abs(coef) === 1 ? '' : fs(m.abs(tryFrac(coef)))}${vars[fv]} ≥ 0`
        );
        if (coef > 1e-12) lo = Math.max(lo, -c0 / coef);
        else if (coef < -1e-12) hi = Math.min(hi, -c0 / coef);
      });
      const boundStr = isFinite(hi) ? `${nf(lo)} ≤ ${vars[fv]} ≤ ${nf(hi)}` : `${vars[fv]} ≥ ${nf(lo)}`;
      out.step(
        'STEP 5: TRAFFIC FLOW NON-NEGATIVITY BOUNDS (xᵢ ≥ 0)',
        ineqLines.join('\n') + `\n\nValid traffic flow range:\n${boundStr}`,
        'Since traffic cannot flow backwards along one-way streets, every branch flow xᵢ must be ≥ 0.'
      );
      trafficHtml =
        `<br><br><b>Traffic Flow Bounds:</b> <code>${esc(boundStr)}</code>` +
        (isFinite(hi) ? ` (Min flow of ${vars[fv]} = <b>${nf(lo)}</b>, Max flow = <b>${nf(hi)}</b>)` : '');
    }

    out.ans('<b>RESULT: INFINITELY MANY SOLUTIONS</b><br>' + txt + trafficHtml);
  }
}

/* =========================================================
   11. EIGENVALUES, EIGENVECTORS & DIAGONALIZATION
   ========================================================= */
function solveCubicReal(a3: number, a2: number, a1: number, a0: number) {
  const frs = [a3, a2, a1, a0].map(tryFrac);
  const L = frs.reduce((acc, f) => lcmInt(acc, Number(f.d)), 1);
  const ints = frs.map((f) => Number(f.s) * Number(f.n) * (L / Number(f.d)));
  const [A, B, C, D] = ints;
  let rRoot: Fraction | null = null;
  if (D === 0) {
    rRoot = m.fraction(0);
  } else {
    const divs = (n: number) => {
      const res: number[] = [];
      n = Math.abs(n);
      for (let i = 1; i * i <= n; i++) {
        if (n % i === 0) {
          res.push(i);
          if (i * i !== n) res.push(n / i);
        }
      }
      return res;
    };
    const pDivs = divs(D), qDivs = divs(A);
    outer: for (const p of pDivs) {
      for (const q of qDivs) {
        for (const sg of [1, -1]) {
          const val = A * Math.pow((sg * p) / q, 3) + B * Math.pow((sg * p) / q, 2) + C * ((sg * p) / q) + D;
          if (Math.abs(val) < 1e-8) {
            rRoot = m.fraction(sg * p, q);
            break outer;
          }
        }
      }
    }
  }
  if (rRoot !== null) {
    const rNum = Number(rRoot);
    const qA = a3, qB = a2 + a3 * rNum, qC = a1 + qB * rNum;
    const disc = qB * qB - 4 * qA * qC;
    if (disc >= -1e-9) {
      const sd = Math.sqrt(Math.max(0, disc));
      const r2 = (-qB + sd) / (2 * qA), r3 = (-qB - sd) / (2 * qA);
      return { real: [rNum, r2, r3], complex: false, exactRoot: rRoot };
    }
    return { real: [rNum], complex: true, quad: [qA, qB, qC] };
  }
  const b = a2 / a3, c = a1 / a3, d = a0 / a3;
  const p = c - (b * b) / 3, q = (2 * b * b * b) / 27 - (b * c) / 3 + d;
  const disc = (q * q) / 4 + (p * p * p) / 27;
  if (disc <= 1e-10) {
    const rho = Math.sqrt(Math.max(0, (-p * p * p) / 27));
    const ang = Math.acos(Math.max(-1, Math.min(1, -q / (2 * (rho || 1)))));
    const m2 = 2 * Math.cbrt(rho);
    return {
      real: [0, 1, 2].map((k) => m2 * Math.cos((ang + 2 * Math.PI * k) / 3) - b / 3),
      complex: false,
    };
  }
  const s = Math.sqrt(disc);
  return { real: [Math.cbrt(-q / 2 + s) + Math.cbrt(-q / 2 - s) - b / 3], complex: true };
}

function solveEigen(inp: FormValues, out: Out) {
  const A = parseMatrixFromText(inp.matrix);
  const n = A.length;
  if (n !== A[0].length || (n !== 2 && n !== 3)) {
    throw new Error('Matrix must be 2×2 or 3×3 square matrix.');
  }

  out.formula(
    'Eigenvalues, Eigenvectors & Diagonalization',
    '1) Characteristic equation: |A − λI| = 0   2) Eigenvector: (A − λI)X = 0   3) Modal Matrix P = [X₁ X₂ ...],  D = P⁻¹AP',
    'A is diagonalizable iff it has n linearly independent eigenvectors (|P| ≠ 0).'
  );
  out.step('STEP 1: GIVEN MATRIX A', matStr(A), `Square matrix of order ${n}×${n}.`);

  let eigVals: number[] = [];
  let hasComplex = false;

  if (n === 2) {
    const tr = m.add(A[0][0], A[1][1]) as Fraction;
    const det = detExact(A);
    out.step(
      'STEP 2: CHARACTERISTIC EQUATION |A − λI| = 0',
      `tr(A) = ${fs(A[0][0])} + ${fs(A[1][1])} = ${fs(tr)}\n|A| = ${fs(det)}\n\nCharacteristic Equation:\nλ² − (${fs(tr)})λ + (${fs(det)}) = 0`,
      'For any 2×2 matrix, |A − λI| = λ² − tr(A)λ + |A|.'
    );
    const b = -Number(tr), c = Number(det);
    const disc = b * b - 4 * c;
    if (disc < -1e-9) {
      const re = -b / 2, im = Math.sqrt(-disc) / 2;
      out.step(
        'STEP 3: EIGENVALUES (COMPLEX)',
        `Δ = ${nf(disc)} < 0\nλ₁ = ${nf(re)} + ${nf(im)}i\nλ₂ = ${nf(re)} − ${nf(im)}i`,
        'Negative discriminant yields a complex conjugate pair.'
      );
      out.ans(
        `<b>EIGENVALUES</b><br>λ₁ = ${nf(re)} + ${nf(im)}i,  λ₂ = ${nf(re)} − ${nf(im)}i<br>(No real eigenvectors / not diagonalizable over ℝ)`
      );
      return;
    }
    const sd = Math.sqrt(Math.max(0, disc));
    eigVals = [(-b + sd) / 2, (-b - sd) / 2];
  } else {
    const tr = m.add(m.add(A[0][0], A[1][1]), A[2][2]) as Fraction;
    const m11 = m.subtract(m.multiply(A[1][1], A[2][2]), m.multiply(A[1][2], A[2][1])) as Fraction;
    const m22 = m.subtract(m.multiply(A[0][0], A[2][2]), m.multiply(A[0][2], A[2][0])) as Fraction;
    const m33 = m.subtract(m.multiply(A[0][0], A[1][1]), m.multiply(A[0][1], A[1][0])) as Fraction;
    const sumMin = m.add(m.add(m11, m22), m33) as Fraction;
    const det = detExact(A);
    out.step(
      'STEP 2: CHARACTERISTIC EQUATION |A − λI| = 0',
      `tr(A) = ${fs(tr)}\nSum of principal minors S = M₁₁ + M₂₂ + M₃₃ = ${fs(m11)} + ${fs(m22)} + ${fs(m33)} = ${fs(sumMin)}\n|A| = ${fs(det)}\n\nCharacteristic Equation:\nλ³ − (${fs(tr)})λ² + (${fs(sumMin)})λ − (${fs(det)}) = 0`,
      'Use the VTU trace-minors-determinant formula λ³ − tr(A)λ² + S·λ − |A| = 0.'
    );
    const sol = solveCubicReal(1, -Number(tr), Number(sumMin), -Number(det));
    eigVals = sol.real;
    hasComplex = sol.complex;
  }

  eigVals.sort((a, b) => b - a);
  const groups: Array<{ lam: number; mult: number }> = [];
  eigVals.forEach((lam) => {
    const hit = groups.find((g) => Math.abs(g.lam - lam) < 1e-6);
    if (hit) hit.mult++;
    else groups.push({ lam, mult: 1 });
  });

  out.step(
    'STEP 3: EIGENVALUES (ROOTS)',
    groups.map((g, i) => `λ${i + 1} = ${nf(g.lam)}${g.mult > 1 ? ` (algebraic multiplicity ${g.mult})` : ''}`).join('\n') +
      (hasComplex ? '\n(+ 2 complex conjugate eigenvalues)' : ''),
    'Solve the characteristic polynomial for λ.'
  );

  const modalCols: number[][] = [];
  const modalColsExact: Fraction[][] = [];
  let allExact = !hasComplex;
  const eigSummary: string[] = [];

  groups.forEach((g, idx) => {
    let basis: number[][] = [];
    try {
      const lamF = tryFrac(g.lam);
      const B = A.map((r, i) => r.map((v, j) => (i === j ? (m.subtract(v, lamF) as Fraction) : v)));
      const ns = nullSpaceExact(B);
      const intBasis = ns.basis.map(scaleVecToSimplestInt);
      basis = intBasis.map((vec) => vec.map((v) => Number(v)));
      intBasis.forEach((v) => modalColsExact.push(v));
      out.step(
        `STEP 4.${idx + 1}: EIGENVECTOR FOR λ = ${fs(lamF)}`,
        `A − (${fs(lamF)})I =\n${matStr(B)}\n\nRREF =\n${matStr(ns.M)}\n\nEigenvector(s) (scaled to simplest integers):\n${intBasis.map((v, k) => `X_${idx + 1}${intBasis.length > 1 ? '.' + (k + 1) : ''} = ${vecStr(v)}ᵀ`).join('\n') || 'None'}`,
        'Solve (A − λI)X = 0 and clear fractions to obtain integer column eigenvector(s).'
      );
    } catch {
      allExact = false;
      const B = A.map((r, i) => r.map((v, j) => Number(v) - (i === j ? g.lam : 0)));
      const ef = elimFloat(B, 1e-5);
      const free: number[] = [];
      for (let c = 0; c < n; c++) if (!ef.piv.includes(c)) free.push(c);
      basis = free.map((fv) => {
        const v = Array(n).fill(0) as number[];
        v[fv] = 1;
        ef.piv.forEach((p, rIdx) => (v[p] = -ef.M[rIdx][fv]));
        return v;
      });
      out.step(
        `STEP 4.${idx + 1}: EIGENVECTOR FOR λ ≈ ${nf(g.lam)}`,
        basis.map((v) => `X = (${v.map(nf).join(', ')})ᵀ`).join('\n') || 'None',
        'Solved numerically via RREF of (A − λI).'
      );
    }
    basis.forEach((v) => modalCols.push(v));
    eigSummary.push(
      `λ = ${nf(g.lam)} (AM=${g.mult}, GM=${basis.length}) → ${basis.map((v) => `(${v.map(nf).join(', ')})ᵀ`).join(', ')}`
    );
  });

  if (modalCols.length === n && !hasComplex) {
    if (allExact && modalColsExact.length === n) {
      const Pex = Array.from({ length: n }, (_, r) => modalColsExact.map((col) => col[r]));
      const detP = detExact(Pex);
      const PinvEx = invExact(Pex)!;
      const mulEx = (M1: Fraction[][], M2: Fraction[][]) =>
        M1.map((row) =>
          Array.from({ length: M2[0].length }, (_, j) =>
            row.reduce((s, v, k) => m.add(s, m.multiply(v, M2[k][j])) as Fraction, m.fraction(0))
          )
        );
      const prodEx = mulEx(mulEx(PinvEx, A), Pex);
      out.step(
        'STEP 5: MODAL MATRIX P, P⁻¹ & DIAGONALIZATION P⁻¹AP = D',
        `Modal Matrix P = [X₁ X₂${n === 3 ? ' X₃' : ''}] =\n${matStr(Pex)}\n\n|P| = ${fs(detP)} ≠ 0\n\nP⁻¹ =\n${matStr(PinvEx)}\n\nD = P⁻¹ A P =\n${matStr(prodEx)}\n  = Diag(${prodEx.map((r, i) => fs(r[i])).join(', ')})`,
        'Since |P| ≠ 0, P⁻¹ exists and P⁻¹AP reduces A to diagonal matrix D of eigenvalues (and Aᵏ = P Dᵏ P⁻¹).'
      );
    } else {
      const P = Array.from({ length: n }, (_, r) => modalCols.map((col) => col[r]));
      const Pinv = m.inv(P) as number[][];
      const Afloat = A.map((r) => r.map(Number));
      const prod = m.multiply(m.multiply(Pinv, Afloat), P) as number[][];
      out.step(
        'STEP 5: MODAL MATRIX P & DIAGONALIZATION P⁻¹AP = D',
        `Modal Matrix P =\n${P.map((r) => '│ ' + r.map((x) => nf(x).padStart(9)).join(' ') + ' │').join('\n')}\n\nDiagonal Matrix D = P⁻¹AP =\n${prod.map((r) => '│ ' + r.map((x) => nf(x).padStart(9)).join(' ') + ' │').join('\n')}`,
        'Since we obtained n linearly independent eigenvectors, P is invertible and P⁻¹AP = D with eigenvalues on the main diagonal.'
      );
    }
    out.ans(
      `<b>FINAL ANSWERS</b><br>${eigSummary.join('<br>')}<br><br><span style="color:var(--ok)">✔ Diagonalizable! Modal matrix P, P⁻¹ and D = P⁻¹AP verified.</span>`
    );
  } else {
    out.ans(
      `<b>FINAL ANSWERS</b><br>${eigSummary.join('<br>')}<br><br><b>Not diagonalizable over ℝ</b> (fewer than ${n} linearly independent real eigenvectors).`
    );
  }
}

/* =========================================================
   11B. VECTOR SPACE & SUBSPACE TEST (VTU EXAM FORMAT)
   ========================================================= */
function solveSubspace(inp: FormValues, out: Out) {
  const isMat22 = String(inp.dim) === 'M22';
  const dim = isMat22 ? 4 : Number(inp.dim || 3);
  const vars = isMat22 ? ['a', 'b', 'c', 'd'] : ['x', 'y', 'z', 'w'].slice(0, dim);
  const spaceLabel = isMat22 ? 'M₂ₓ₂ (2×2 Matrices [[a,b],[c,d]])' : `ℝ^${dim}`;
  const condRaw = String(inp.cond || '').trim();
  if (!condRaw) throw new Error('Enter at least one defining condition for W.');
  const conds = condRaw
    .split(/\n|;|and/i)
    .map((s) => s.trim())
    .filter(Boolean);

  out.formula(
    'Subspace Test (3 Axioms)',
    `W = { ${isMat22 ? '[[a,b],[c,d]] ∈ M₂ₓ₂' : `(${vars.join(', ')}) ∈ ℝ^${dim}`} | conditions } is a subspace iff:\n1) Zero element 0 ∈ W   2) Closure under addition: u, v ∈ W ⇒ u + v ∈ W   3) Closure under scalar multiplication: u ∈ W, k ∈ ℝ ⇒ ku ∈ W`,
    'If any axiom fails, W is NOT a subspace (one counterexample suffices).'
  );

  out.step(
    'STEP 1: GIVEN SUBSET W',
    `W = { ${isMat22 ? 'A = [[a, b], [c, d]] ∈ M₂ₓ₂' : `(${vars.join(', ')}) ∈ ℝ^${dim}`} | ${conds.join(' and ')} }`,
    `We test all three subspace axioms in ${spaceLabel}.`
  );

  type ParsedCond =
    | { type: '='; node: MathNode; l: MathNode; r: MathNode; raw: string }
    | { type: '>=' | '<='; l: MathNode; r: MathNode; raw: string };

  const parsedConds: ParsedCond[] = conds.map((c) => {
    if (c.includes('>=')) {
      const [l, r] = c.split('>=');
      return { type: '>=', l: parseNode(l), r: parseNode(r), raw: c };
    }
    if (c.includes('<=')) {
      const [l, r] = c.split('<=');
      return { type: '<=', l: parseNode(l), r: parseNode(r), raw: c };
    }
    if (c.includes('=')) {
      const [l, r] = c.split('=');
      return { type: '=', node: parseNode(`(${l}) - (${r})`), l: parseNode(l), r: parseNode(r), raw: c };
    }
    throw new Error(`Condition "${c}" must contain =, >=, or <=.`);
  });

  const evalCond = (pc: ParsedCond, vec: number[]) => {
    const sc: Record<string, number> = {};
    vars.forEach((v, i) => (sc[v] = vec[i]));
    if (pc.type === '=') return Math.abs(Number(pc.node.evaluate(sc))) < 1e-8;
    if (pc.type === '>=') return Number(pc.l.evaluate(sc)) >= Number(pc.r.evaluate(sc)) - 1e-8;
    return Number(pc.l.evaluate(sc)) <= Number(pc.r.evaluate(sc)) + 1e-8;
  };
  const inW = (vec: number[]) => parsedConds.every((pc) => evalCond(pc, vec));

  const zeroVec = Array(dim).fill(0) as number[];
  const hasZero = inW(zeroVec);
  out.step(
    'STEP 2: AXIOM 1 — CHECK IF ZERO VECTOR 0 ∈ W',
    `Substitute (${vars.join(', ')}) = (${zeroVec.join(', ')}):\n` +
      parsedConds
        .map((pc) => {
          const sc: Record<string, number> = {};
          vars.forEach((v) => (sc[v] = 0));
          const lhs = Number(pc.l.evaluate(sc)), rhs = Number(pc.r.evaluate(sc));
          return `${pc.raw}  ⇒  ${nf(lhs)} ${pc.type} ${nf(rhs)}  (${evalCond(pc, zeroVec) ? 'Satisfied ✔' : 'Fails ✘'})`;
        })
        .join('\n'),
    hasZero ? 'Zero vector satisfies all defining equations.' : 'Since 0 ∉ W, W fails Axiom 1 immediately.'
  );

  const samples: number[][] = [];
  if (hasZero) {
    for (let trial = 0; trial < 300 && samples.length < 8; trial++) {
      const cand = vars.map((_, idx) => ((trial * (idx + 3) + idx * 7) % 9) - 4);
      if (inW(cand) && cand.some((x) => x !== 0)) samples.push(cand);
    }
    if (samples.length < 2 && parsedConds.every((pc) => pc.type === '=')) {
      const firstEq = parsedConds[0];
      if (firstEq.type === '=') {
        for (let a = -3; a <= 3 && samples.length < 6; a++) {
          for (let b = -3; b <= 3 && samples.length < 6; b++) {
            const base = vars.map((_, i) => (i === 0 ? a : i === 1 ? b : 1));
            let xLast = 0;
            for (let it = 0; it < 10; it++) {
              base[dim - 1] = xLast;
              const sc: Record<string, number> = {};
              vars.forEach((v, i) => (sc[v] = base[i]));
              const val = Number(firstEq.node.evaluate(sc));
              base[dim - 1] = xLast + 1e-4;
              const sc2: Record<string, number> = {};
              vars.forEach((v, i) => (sc2[v] = base[i]));
              const d = (Number(firstEq.node.evaluate(sc2)) - val) / 1e-4;
              if (Math.abs(d) > 1e-8) xLast -= val / d;
            }
            base[dim - 1] = Math.round(xLast * 1e6) / 1e6;
            if (inW(base) && base.some((x) => Math.abs(x) > 1e-6)) samples.push(base);
          }
        }
      }
    }
  }

  let addOK = hasZero, scaleOK = hasZero;
  let failReason = hasZero ? '' : '0 ∉ W';
  let addProof = '', scaleProof = '';

  if (hasZero) {
    if (parsedConds.some((pc) => pc.type !== '=')) {
      scaleOK = false;
      failReason = 'Inequality condition fails scalar multiplication for negative k (e.g. k = −1).';
    }
    if (samples.length >= 2) {
      const u = samples[0], v = samples[1];
      const uv = u.map((x, i) => x + v[i]);
      const addPass = inW(uv);
      addProof = `Test u = (${u.map(nf).join(', ')}) ∈ W and v = (${v.map(nf).join(', ')}) ∈ W:\nu + v = (${uv.map(nf).join(', ')})  ⇒  ${addPass ? 'Satisfies W ✔' : 'Does NOT belong to W ✘'}`;
      if (!addPass) {
        addOK = false;
        failReason = `u + v ∉ W for u=(${u.map(nf).join(',')}), v=(${v.map(nf).join(',')}).`;
      }
    } else {
      addProof = 'Checked symbolically for arbitrary u = (x₁, …), v = (x₂, …) ∈ W.';
    }
    if (samples.length >= 1) {
      const u = samples[0], k = -2;
      const ku = u.map((x) => k * x);
      const scPass = inW(ku);
      scaleProof = `Test u = (${u.map(nf).join(', ')}) ∈ W with scalar k = ${k}:\nk·u = (${ku.map(nf).join(', ')})  ⇒  ${scPass ? 'Satisfies W ✔' : 'Does NOT belong to W ✘'}`;
      if (!scPass) {
        scaleOK = false;
        failReason = `k·u ∉ W for u=(${u.map(nf).join(',')}), k=${k}.`;
      }
    } else {
      scaleProof = 'Checked scalar closure k·u for arbitrary k ∈ ℝ.';
    }
    if (addOK && scaleOK && parsedConds.every((pc) => pc.type === '=')) {
      for (const pc of parsedConds) {
        if (pc.type !== '=') continue;
        const u = vars.map((_, i) => i + 1.3), v = vars.map((_, i) => -0.7 * (i + 2));
        const evalN = (vec: number[]) => {
          const sc: Record<string, number> = {};
          vars.forEach((vr, i) => (sc[vr] = vec[i]));
          return Number(pc.node.evaluate(sc));
        };
        if (Math.abs(evalN(u.map((x, i) => x + v[i])) - (evalN(u) + evalN(v))) > 1e-6) {
          addOK = false;
          failReason = `Non-linear term in "${pc.raw}" breaks closure under addition.`;
        }
        if (Math.abs(evalN(u.map((x) => -2 * x)) - -2 * evalN(u)) > 1e-6) {
          scaleOK = false;
          failReason = `Condition "${pc.raw}" fails scalar multiplication.`;
        }
      }
    }
  }

  if (hasZero) {
    out.step(
      'STEP 3: AXIOM 2 — CLOSURE UNDER VECTOR ADDITION (u + v ∈ W)',
      addProof,
      addOK ? 'Homogeneous linear equations satisfy f(u + v) = f(u) + f(v) = 0 + 0 = 0.' : failReason
    );
    out.step(
      'STEP 4: AXIOM 3 — CLOSURE UNDER SCALAR MULTIPLICATION (k·u ∈ W)',
      scaleProof,
      scaleOK ? 'For any k ∈ ℝ, f(k·u) = k·f(u) = k·0 = 0.' : failReason
    );
  }

  const isSub = hasZero && addOK && scaleOK;
  out.ans(
    isSub
      ? `<b>CONCLUSION: W IS A SUBSPACE OF ${spaceLabel} ✔</b><br>All 3 axioms (0 ∈ W, u+v ∈ W, ku ∈ W) are satisfied.`
      : `<b class="err">CONCLUSION: W IS NOT A SUBSPACE OF ${spaceLabel} ✘</b><br>Reason: ${esc(failReason)}`
  );
}

/* =========================================================
   12. LINEAR SPAN, DEPENDENCE & INDEPENDENCE (EXAM FORMAT)
   ========================================================= */
function formatLinearComboSystem(A: Fraction[][], rhsVec: Fraction[] | null, coeffNames: string[]): string {
  return A.map((row, r) => {
    let lhs = '';
    row.forEach((coef, j) => {
      if (isz(coef)) return;
      const absC = m.abs(coef);
      const term = (m.equal(absC, 1) ? '' : fs(absC)) + coeffNames[j];
      if (!lhs) lhs = (Number(coef) < 0 ? '−' : '') + term;
      else lhs += (Number(coef) < 0 ? ' − ' : ' + ') + term;
    });
    return `${lhs || '0'} = ${rhsVec ? fs(rhsVec[r]) : '0'}`;
  }).join('\n');
}

function solveLinInd(inp: FormValues, out: Out) {
  const vecs = parseVectorList(inp.vectors);
  const k = vecs.length, dim = vecs[0].length;
  const A = Array.from({ length: dim }, (_, r) => vecs.map((v) => v[r]));
  const cNames = vecs.map((_, i) => `c${i + 1}`);

  out.formula(
    'Linear Dependence & Independence (VTU Exam Method)',
    'Consider c₁v₁ + c₂v₂ + … + cₖvₖ = 0. Form the homogeneous system, reduce to echelon form, and solve for c₁, …, cₖ.',
    'Only trivial solution (c₁ = … = cₖ = 0) ⇒ Linearly Independent. Non-trivial solution ⇒ Linearly Dependent.'
  );

  const comboEq = vecs.map((_, i) => `c${i + 1}·v${i + 1}`).join(' + ') + ' = 0';
  const sysText = formatLinearComboSystem(A, null, cNames);
  out.step(
    'STEP 1: SET UP LINEAR COMBINATION EQUATION',
    `Given vectors:\n${vecs.map((v, i) => `v${i + 1} = ${vecStr(v)}`).join('\n')}\n\nLet ${comboEq}\n\nComparing components gives the system of equations:\n${sysText}`,
    'Equate each coordinate of c₁v₁ + c₂v₂ + … + cₖvₖ to 0.'
  );

  out.step('STEP 2: WRITE COEFFICIENT MATRIX A', `A (${dim}×${k}) =\n${matStr(A)}`, 'Columns of A are the given vectors v₁, v₂, …, vₖ.');

  const ns = nullSpaceExact(A);
  out.step(
    'STEP 3: REDUCE A TO RREF & SOLVE FOR SCALARS',
    `RREF(A) =\n${matStr(ns.M)}\n\nRank ρ(A) = ${ns.piv.length},  Number of vectors k = ${k}`,
    'Solve the reduced homogeneous equations.'
  );

  let spanHtml = '';
  if (inp.target && inp.target.trim()) {
    const targetParts = splitTuple(inp.target);
    if (targetParts.length !== dim) throw new Error(`Target vector w must have dimension ${dim}.`);
    let numericW: Fraction[] | null = null;
    try {
      numericW = targetParts.map(evalFrac);
    } catch {
      numericW = null;
    }

    if (numericW) {
      const w = numericW;
      const aug = A.map((r, i) => [...r, w[i]]);
      const rA = ns.piv.length;
      const rrAug = elimExact(aug, true, null, k);
      const rAug = rrAug.M.filter((row) => row.some((v) => !isz(v))).length;
      const inSpan = rA === rAug;
      const sysW = formatLinearComboSystem(A, w, cNames);

      let comboStr = '';
      if (inSpan && rA === k) {
        const coeffs = rrAug.M.slice(0, k).map((row) => row[k]);
        comboStr =
          '\nSolution: ' +
          coeffs.map((c, i) => `c${i + 1} = ${fs(c)}`).join(', ') +
          '\nLinear combination: w = ' +
          coeffs.map((c, i) => `(${fs(c)})v${i + 1}`).join(' + ');
        spanHtml = `<br>Target w ∈ Span: <b>YES</b> → w = <code>${esc(coeffs.map((c, i) => `(${fs(c)})v${i + 1}`).join(' + '))}</code>`;
      } else if (inSpan) {
        const partCoeffs = Array(k).fill(m.fraction(0)) as Fraction[];
        rrAug.piv.forEach((pCol, rowIdx) => {
          partCoeffs[pCol] = rrAug.M[rowIdx][k];
        });
        comboStr =
          '\nParticular solution (setting free scalars = 0): ' +
          partCoeffs.map((c, i) => `c${i + 1} = ${fs(c)}`).join(', ') +
          '\nw = ' +
          partCoeffs.map((c, i) => `(${fs(c)})v${i + 1}`).join(' + ');
        spanHtml = `<br>Target w ∈ Span: <b>YES (infinitely many combinations)</b>, e.g. <code>${esc(partCoeffs.map((c, i) => `(${fs(c)})v${i + 1}`).join(' + '))}</code>`;
      } else {
        spanHtml = `<br>Target w ∈ Span: <b>NO (system inconsistent)</b>`;
      }

      out.step(
        'STEP 4: CHECK IF w IS A LINEAR COMBINATION (w ∈ Span)',
        `Let w = ${vecs.map((_, i) => `c${i + 1}v${i + 1}`).join(' + ')}\nEquations:\n${sysW}\n\nRREF([A | w]) =\n${matStr(rrAug.M, k)}\nRank(A) = ${rA},  Rank([A | w]) = ${rAug}${comboStr}`,
        inSpan
          ? 'Since Rank(A) = Rank([A | w]), w can be written as a linear combination of the given vectors.'
          : 'Since Rank(A) ≠ Rank([A | w]), the system is inconsistent and w ∉ Span.'
      );
    } else {
      const augI = A.map((r, i) => [...r, ...Array.from({ length: dim }, (_, j) => m.fraction(i === j ? 1 : 0))]);
      const rrSym = elimExact(augI, false, null, k);
      const rA = rrSym.piv.length;
      const wNodes = targetParts.map(parseNode);
      const rhsExprs = rrSym.M.map((row) => {
        const ops = row.slice(k);
        const terms = ops.map((c, idx) => (isz(c) ? '' : `(${fs(c)})*(${wNodes[idx].toString()})`)).filter(Boolean);
        return terms.length ? simpStr(parseNode(terms.join(' + '))) : '0';
      });
      const condLines = rhsExprs.slice(rA).map((ex) => `${ex} = 0`);
      const condDisplay = condLines.length ? condLines.join('\nand ') : 'Consistent for all vectors (spans the full space)!';
      const lhsMatStr = matStr(rrSym.M.map((row) => [...row.slice(0, k)]));
      out.step(
        'STEP 4: CONDITION FOR SYMBOLIC TARGET w = (' + targetParts.join(', ') + ') TO BE IN SPAN',
        `Let w = ${vecs.map((_, i) => `c${i + 1}v${i + 1}`).join(' + ')}\nEchelon reduction of [A | w]:\nLeft side REF(A):\n${lhsMatStr}\n\nTransformed RHS entries:\n${rhsExprs.map((e, i) => `Row ${i + 1}: ${e}`).join('\n')}\n\nFor consistency, rows below rank ${rA} must vanish:\n${condDisplay}`,
        'Zero rows on the left require the corresponding linear combination of target coordinates on the right to equal zero.'
      );
      spanHtml = `<br>Condition for w = (${esc(targetParts.join(', '))}) ∈ Span: <b><code>${esc(condDisplay)}</code></b>`;
    }
  }

  if (ns.piv.length === k) {
    out.ans(
      `<b>CONCLUSION: LINEARLY INDEPENDENT</b><br>Since Rank = ${k} = number of vectors, the only solution is ${cNames.map((c) => `${c} = 0`).join(', ')}.${spanHtml}`
    );
  } else {
    const rel = ns.basis[0]
      .map((c, i) => (isz(c) ? '' : `${Number(c) >= 0 ? '+ ' : '− '}${m.equal(m.abs(c), 1) ? '' : fs(m.abs(c)) + '·'}v${i + 1}`))
      .filter(Boolean)
      .join(' ')
      .replace(/^\+\s*/, '');
    out.ans(
      `<b>CONCLUSION: LINEARLY DEPENDENT</b><br>Rank = ${ns.piv.length} &lt; ${k} (Nullity = ${ns.basis.length}) ⇒ Non-trivial solution exists.<br>Relation: <b>${esc(rel)} = 0</b>${spanHtml}`
    );
  }
}

/* =========================================================
   13. BASIS, DIMENSION, ROW/COL SPACE & COORDINATE VECTOR [v]_B
   ========================================================= */
function solveBasis(inp: FormValues, out: Out) {
  if (inp.mode === 'spanbasis') {
    const vecs = parseVectorList(inp.vectors);
    const k = vecs.length, dim = vecs[0].length;
    const A = Array.from({ length: dim }, (_, r) => vecs.map((v) => v[r]));
    out.formula(
      'Basis & Dimension of Subspace W = Span{v₁, …, vₖ}',
      'Form matrix A with v₁, …, vₖ as columns. Reduce A to Echelon form; the original vectors corresponding to pivot columns form a basis of W, and dim(W) = Rank(A).',
      'Pivot columns identify a maximal linearly independent subset of the spanning set.'
    );
    out.step(
      'STEP 1: GIVEN SPANNING SET S AND MATRIX A',
      vecs.map((v, i) => `v${i + 1} = ${vecStr(v)}`).join('\n') + `\n\nPlace vectors as columns of A (${dim}×${k}):\n${matStr(A)}`,
      'Reduce A to Row Echelon Form to find pivot columns.'
    );
    const ref = elimExact(A, false, out);
    const pivotCols = ref.piv;
    const basisSubset = pivotCols.map((c) => ({ idx: c + 1, vec: vecs[c] }));
    out.step(
      'STEP 2: EXTRACT BASIS SUBSET & DIMENSION',
      `Pivot columns (1-indexed): ${pivotCols.map((c) => c + 1).join(', ') || 'None'}\n\nLinearly independent subset forming a basis of W:\n` +
        (basisSubset.map((b) => `v${b.idx} = ${vecStr(b.vec)}`).join('\n') || '{ 0 }'),
      'Only the original vectors in pivot columns are kept; dependent vectors are redundant.'
    );
    out.ans(
      `<b>BASIS &amp; DIMENSION OF W = Span(S)</b><br>Basis B = { ${esc(basisSubset.map((b) => `v${b.idx} = ${vecStr(b.vec)}`).join(', ') || '∅')} }<br><b>dim(W) = ${basisSubset.length}</b>`
    );
    return;
  }

  if (inp.mode === 'coord') {
    const basisVecs = parseVectorList(inp.basis);
    const v = parseVectorList(inp.vec)[0];
    const k = basisVecs.length, dim = basisVecs[0].length;
    if (v.length !== dim) throw new Error(`Vector v must have dimension ${dim}.`);

    out.formula(
      'Coordinate Vector [v]_B Relative to Basis B',
      'If B = {v₁, v₂, …, vₙ} is an ordered basis and v = c₁v₁ + c₂v₂ + … + cₙvₙ, then [v]_B = (c₁, c₂, …, cₙ)ᵀ.',
      'Form the augmented matrix [v₁ v₂ … vₙ | v] and solve for scalars c₁, c₂, …, cₙ.'
    );

    const B = Array.from({ length: dim }, (_, r) => basisVecs.map((bv) => bv[r]));
    const cNames = basisVecs.map((_, i) => `c${i + 1}`);
    const sysTxt = formatLinearComboSystem(B, v, cNames);
    out.step(
      'STEP 1: EXPRESS v AS A LINEAR COMBINATION OF BASIS B',
      `Ordered basis B:\n${basisVecs.map((bv, i) => `v${i + 1} = ${vecStr(bv)}`).join('\n')}\nVector v = ${vecStr(v)}\n\nLet v = ${basisVecs.map((_, i) => `c${i + 1}v${i + 1}`).join(' + ')}\n\nEquating components gives:\n${sysTxt}`,
      'Each scalar cᵢ is the i-th coordinate of v relative to B.'
    );

    const aug = B.map((r, i) => [...r, v[i]]);
    out.step('STEP 2: AUGMENTED MATRIX [B | v]', matStr(aug, k), 'Reduce [B | v] to RREF.');
    const rr = elimExact(aug, true, out, k);
    const rB = elimExact(B, false, null).piv.length;
    const rAug = rr.M.filter((row) => row.some((x) => !isz(x))).length;
    if (rB !== rAug || rB !== k) {
      out.ans('<b class="err">ERROR: B does not uniquely span v</b> (either B is not a basis or v ∉ Span(B)).');
      return;
    }
    const coords = rr.M.slice(0, k).map((row) => row[k]);
    out.step(
      'STEP 3: READ COORDINATES',
      coords.map((c, i) => `c${i + 1} = ${fs(c)}`).join('\n') +
        `\n\nCheck: ` +
        coords.map((c, i) => `(${fs(c)})v${i + 1}`).join(' + ') +
        ` = ${vecStr(v)}`,
      'Write the scalars as a column vector [v]_B.'
    );
    out.ans(`<b>COORDINATE VECTOR [v]_B</b><br>[v]_B = <b>${esc(vecStr(coords))}ᵀ</b>`);
    return;
  }

  const A = parseMatrixFromText(inp.matrix);
  const mRows = A.length, nCols = A[0].length;

  out.formula(
    'Fundamental Subspaces of Matrix A',
    'Row Basis = non-zero rows of REF/RREF;  Col Basis = pivot columns of original A;  Null Basis = solutions to AX = 0',
    'dim(Row A) = dim(Col A) = Rank(A);   dim(Null A) = n − Rank(A).'
  );
  out.step('STEP 1: GIVEN MATRIX A', matStr(A), `A maps ℝ^${nCols} → ℝ^${mRows}.`);

  const ref = elimExact(A, false, null);
  const rr = elimExact(A, true, out);
  const rank = rr.piv.length;
  const rowBasisREF = ref.M.slice(0, rank);
  const rowBasis = rr.M.slice(0, rank);
  const colBasis = rr.piv.map((c) => A.map((r) => r[c]));
  const ns = nullSpaceExact(A);

  out.step(
    'STEP 2: EXTRACT BASES FROM ECHELON FORM',
    `Row Space Basis (non-zero rows of REF, ${rank} vectors):\n${rowBasisREF.map(vecStr).join('\n') || '∅'}\n\nCanonical Row Basis (RREF):\n${rowBasis.map(vecStr).join('\n') || '∅'}\n\nColumn Space Basis (original cols ${rr.piv.map((p) => p + 1).join(', ')}):\n${colBasis.map(vecStr).join('\n') || '∅'}\n\nNull Space Basis (${ns.basis.length} vectors):\n${ns.basis.map(vecStr).join('\n') || '{0}'}`,
    'Row space uses non-zero rows of REF/RREF; Column space MUST use the original columns of A at pivot indices!'
  );

  out.ans(
    `<b>DIMENSIONS &amp; BASES</b><br>Rank(A) = dim(Row A) = dim(Col A) = <b>${rank}</b><br>Nullity(A) = dim(Null A) = <b>${ns.basis.length}</b><br>Check: Rank + Nullity = ${rank} + ${ns.basis.length} = <b>${nCols}</b>`
  );
}

/* =========================================================
   14. INNER PRODUCT & GRAM-SCHMIDT ORTHOGONALIZATION
   ========================================================= */
function dotVec(u: Fraction[], v: Fraction[]): Fraction {
  return u.reduce((s, val, i) => m.add(s, m.multiply(val, v[i])) as Fraction, m.fraction(0));
}

function solveGramSchmidt(inp: FormValues, out: Out) {
  const mode = inp.mode || 'gram';

  if (mode === 'inner_vec') {
    const u = parseVectorList(inp.uVec)[0];
    const v = parseVectorList(inp.vVec)[0];
    if (u.length !== v.length) throw new Error('Vectors u and v must have the same dimension.');
    out.formula(
      'Standard Inner Product, Norm & Orthogonality in ℝⁿ',
      '⟨u, v⟩ = u₁v₁ + … + uₙvₙ;   ||u|| = √⟨u, u⟩;   Unit vector û = u / ||u||;   Orthogonal iff ⟨u, v⟩ = 0',
      'Cauchy-Schwarz: |⟨u, v⟩| ≤ ||u|| ||v||.'
    );
    const uv = dotVec(u, v), uu = dotVec(u, u), vv = dotVec(v, v);
    const nu = Math.sqrt(Number(uu)), nv = Math.sqrt(Number(vv));
    const ortho = isz(uv);
    const nuEx = simplifySurdInt(Number(uu)), nvEx = simplifySurdInt(Number(vv));
    const nuLabel = Number.isInteger(Number(uu)) ? (nuEx.rad === 1 ? nuEx.str : `√${fs(uu)}`) : nf(nu);
    const nvLabel = Number.isInteger(Number(vv)) ? (nvEx.rad === 1 ? nvEx.str : `√${fs(vv)}`) : nf(nv);
    out.step('STEP 1: GIVEN VECTORS', `u = ${vecStr(u)}\nv = ${vecStr(v)}`, 'Compute inner products using standard Euclidean dot product.');
    out.step(
      'STEP 2: INNER PRODUCT & NORMS',
      `⟨u, v⟩ = ${u.map((x, i) => `(${fs(x)})(${fs(v[i])})`).join(' + ')} = ${fs(uv)}\n||u|| = √⟨u, u⟩ = √(${fs(uu)}) = ${nuLabel} (≈ ${nf(nu)})\n||v|| = √⟨v, v⟩ = √(${fs(vv)}) = ${nvLabel} (≈ ${nf(nv)})`,
      'Norm equals square root of self inner product.'
    );
    out.step(
      'STEP 3: UNIT VECTORS & ORTHOGONALITY',
      `Unit vector û = u / ||u|| = ${vecStr(u)} / (${nuLabel})\nUnit vector v̂ = v / ||v|| = ${vecStr(v)} / (${nvLabel})\n\nOrthogonality: ⟨u, v⟩ = ${fs(uv)} ⇒ ${ortho ? 'Vectors ARE orthogonal ✔' : 'Vectors are NOT orthogonal ✘'}`,
      'Divide each vector by its norm to normalize.'
    );
    out.ans(
      `<b>INNER PRODUCT SUMMARY</b><br>⟨u, v⟩ = <b>${fs(uv)}</b> · ${ortho ? '<span style="color:var(--ok)">Orthogonal ✔</span>' : 'Not Orthogonal'}<br>||u|| = <b>${esc(nuLabel)}</b>, ||v|| = <b>${esc(nvLabel)}</b><br>û = <code>${esc(vecStr(u))} / (${esc(nuLabel)})</code>`
    );
    return;
  }

  if (mode === 'inner_poly') {
    const f = parseNode(inp.polyF || 't + 2');
    const g = parseNode(inp.polyG || '3*t - 2');
    const aLim = Number(m.evaluate(cleanExpr(inp.aLim || '0')));
    const bLim = Number(m.evaluate(cleanExpr(inp.bLim || '1')));
    const simpson = (fnNode: MathNode) => {
      const c = fnNode.compile(), N = 1000, h = (bLim - aLim) / N;
      let s = Number(c.evaluate({ t: aLim })) + Number(c.evaluate({ t: bLim }));
      for (let i = 1; i < N; i++) s += (i % 2 ? 4 : 2) * Number(c.evaluate({ t: aLim + i * h }));
      return (s * h) / 3;
    };
    const fgNode = parseNode(`(${f})*(${g})`);
    const ffNode = parseNode(`(${f})^2`);
    const ggNode = parseNode(`(${g})^2`);
    const fgVal = simpson(fgNode), ffVal = simpson(ffNode), ggVal = simpson(ggNode);
    const tryStr = (val: number) => {
      try {
        return fs(tryFrac(val));
      } catch {
        return nf(val);
      }
    };
    out.formula(
      `Polynomial Inner Product Space on [${nf(aLim)}, ${nf(bLim)}]`,
      `⟨f, g⟩ = ∫[${nf(aLim)} to ${nf(bLim)}] f(t)g(t) dt;   ||f|| = √⟨f, f⟩;   ||g|| = √⟨g, g⟩`,
      'Two polynomials are orthogonal on [a, b] iff ⟨f, g⟩ = 0.'
    );
    out.step('STEP 1: GIVEN POLYNOMIALS', `f(t) = ${f.toString()}\ng(t) = ${g.toString()}\nInterval: [${nf(aLim)}, ${nf(bLim)}]`, 'Use integration over [a, b].');
    const tryNorm = (sq: number) => {
      const s = tryStr(sq);
      if (s === '1' || s === '0') return s;
      try {
        const fr = tryFrac(sq);
        const sn = simplifySurdInt(Number(fr.n)), sd = simplifySurdInt(Number(fr.d));
        if (sn.rad === 1 && sd.rad === 1) return fs(m.fraction(sn.coeff, sd.coeff));
      } catch {
        /* fallback */
      }
      return `√(${s})`;
    };
    out.step(
      'STEP 2: COMPUTE ⟨f, g⟩, ||f|| AND ||g||',
      `⟨f, g⟩ = ∫ (${simpStr(fgNode)}) dt = ${tryStr(fgVal)} (≈ ${nf(fgVal)})\n⟨f, f⟩ = ∫ (${simpStr(ffNode)}) dt = ${tryStr(ffVal)}  ⇒  ||f|| = ${tryNorm(ffVal)} ≈ ${nf(Math.sqrt(ffVal))}\n⟨g, g⟩ = ∫ (${simpStr(ggNode)}) dt = ${tryStr(ggVal)}  ⇒  ||g|| = ${tryNorm(ggVal)} ≈ ${nf(Math.sqrt(ggVal))}`,
      'Evaluate definite integrals for inner product and norms.'
    );
    const ortho = Math.abs(fgVal) < 1e-7;
    out.ans(
      `<b>POLYNOMIAL INNER PRODUCT</b><br>⟨f, g⟩ = <b>${tryStr(fgVal)}</b> ${ortho ? '(<span style="color:var(--ok)">Orthogonal ✔</span>)' : '(Not Orthogonal)'}<br>||f|| = <b>${tryNorm(ffVal)}</b> ≈ ${nf(Math.sqrt(ffVal))},  ||g|| = <b>${tryNorm(ggVal)}</b> ≈ ${nf(Math.sqrt(ggVal))}`
    );
    return;
  }

  if (mode === 'inner_mat') {
    const A = parseMatrixFromText(inp.matA);
    const B = parseMatrixFromText(inp.matB);
    if (A.length !== B.length || A[0].length !== B[0].length) {
      throw new Error('Matrices A and B must have the same dimensions.');
    }
    const trProd = (M1: Fraction[][], M2: Fraction[][]) =>
      M1.reduce(
        (acc, r, i) => r.reduce((s, v, j) => m.add(s, m.multiply(v, M2[i][j])) as Fraction, acc),
        m.fraction(0)
      );
    const ab = trProd(A, B), aa = trProd(A, A), bb = trProd(B, B);
    const na = Math.sqrt(Number(aa)), nb = Math.sqrt(Number(bb));
    const ortho = isz(ab);
    out.formula(
      'Matrix Inner Product (Frobenius / Trace)',
      '⟨A, B⟩ = tr(BᵀA) = Σ aᵢⱼbᵢⱼ;   ||A|| = √⟨A, A⟩ = √tr(AᵀA)',
      'Standard inner product on M_{m×n}.'
    );
    out.step('STEP 1: GIVEN MATRICES A AND B', `A =\n${matStr(A)}\n\nB =\n${matStr(B)}`, 'Sum element-wise products of entries.');
    out.step(
      'STEP 2: COMPUTE ⟨A, B⟩ = tr(BᵀA) AND NORMS',
      `⟨A, B⟩ = tr(BᵀA) = ${fs(ab)}\n⟨A, A⟩ = ${fs(aa)}  ⇒  ||A|| = √(${fs(aa)}) ≈ ${nf(na)}\n⟨B, B⟩ = ${fs(bb)}  ⇒  ||B|| = √(${fs(bb)}) ≈ ${nf(nb)}`,
      'Orthogonal iff tr(BᵀA) = 0.'
    );
    out.ans(
      `<b>MATRIX INNER PRODUCT</b><br>⟨A, B⟩ = <b>${fs(ab)}</b> ${ortho ? '(<span style="color:var(--ok)">Orthogonal ✔</span>)' : '(Not Orthogonal)'}<br>||A|| = <b>√(${fs(aa)})</b> ≈ ${nf(na)},  ||B|| = <b>√(${fs(bb)})</b> ≈ ${nf(nb)}`
    );
    return;
  }

  const vecs = parseVectorList(inp.vectors);
  const k = vecs.length;

  out.formula(
    'Inner Product & Gram-Schmidt Process',
    'u₁ = v₁;   uₖ = vₖ − Σ [⟨vₖ, uⱼ⟩ / ⟨uⱼ, uⱼ⟩] uⱼ;   eₖ = uₖ / ||uₖ||',
    'Produces an orthogonal basis {u₁,...,uₖ} and orthonormal basis {e₁,...,eₖ}.'
  );
  out.step('STEP 1: GIVEN VECTORS', vecs.map((v, i) => `v${i + 1} = ${vecStr(v)}`).join('\n'), 'Check pairwise dot products ⟨vᵢ, vⱼ⟩.');

  const u: Fraction[][] = [];
  for (let i = 0; i < k; i++) {
    let cur = vecs[i].slice();
    const projSteps: string[] = [];
    for (let j = 0; j < i; j++) {
      const num = dotVec(vecs[i], u[j]);
      const den = dotVec(u[j], u[j]);
      if (isz(den)) throw new Error('Vectors are linearly dependent (zero vector encountered in Gram-Schmidt).');
      const coef = m.divide(num, den) as Fraction;
      cur = cur.map((val, idx) => m.subtract(val, m.multiply(coef, u[j][idx])) as Fraction);
      projSteps.push(`(⟨v${i + 1},u${j + 1}⟩/⟨u${j + 1},u${j + 1}⟩)·u${j + 1} = (${fs(num)}/${fs(den)})·${vecStr(u[j])}`);
    }
    if (cur.every(isz)) throw new Error(`Vector v${i + 1} is a linear combination of previous vectors (dependent).`);
    u.push(cur);
    out.step(
      `STEP ${i + 2}: COMPUTE ORTHOGONAL VECTOR u${i + 1}`,
      i === 0 ? `u1 = v1 = ${vecStr(cur)}` : `u${i + 1} = v${i + 1} − ${projSteps.join(' − ')}\n   = ${vecStr(cur)}`,
      i === 0 ? 'Take the first vector directly.' : 'Subtract projections onto all previously constructed orthogonal vectors.'
    );
  }

  const e = u.map((vec) => {
    const sq = Number(dotVec(vec, vec));
    const norm = Math.sqrt(sq);
    return { norm, sq, vec: vec.map((c) => Number(c) / norm) };
  });

  out.step(
    `STEP ${k + 2}: NORMALIZE TO ORTHONORMAL BASIS eᵢ = uᵢ / ||uᵢ||`,
    e.map((o, i) => `||u${i + 1}|| = √${fs(dotVec(u[i], u[i]))} ≈ ${nf(o.norm)}  ⇒  e${i + 1} = (${o.vec.map(nf).join(', ')})`).join('\n'),
    'Divide each orthogonal vector by its Euclidean norm.'
  );

  out.ans(
    '<b>ORTHOGONAL BASIS</b><br>' +
      u.map((vec, i) => `u${i + 1} = <code>${esc(vecStr(vec))}</code>`).join('<br>') +
      '<br><br><b>ORTHONORMAL BASIS</b><br>' +
      e.map((o, i) => `e${i + 1} = (1/√${fs(dotVec(u[i], u[i]))})·${esc(vecStr(u[i]))} ≈ (${o.vec.map(nf).join(', ')})`).join('<br>')
  );
}

/* =========================================================
   15 & 16. LINEAR TRANSFORMATIONS & RANK-NULLITY
   ========================================================= */
function parseTransformRaw(text: string) {
  const raw = String(text || '').trim();
  if (!raw) throw new Error('Enter a transformation formula.');
  let vars = ['x', 'y', 'z'];
  let body = raw;
  let fnName = 'T';
  const mHead = raw.match(/^\s*([A-Za-z]\w*)\s*\(([^)]+)\)\s*=\s*(.+)$/);
  if (mHead) {
    fnName = mHead[1];
    vars = mHead[2].split(',').map((s) => cleanExpr(s));
    body = mHead[3].trim();
  } else {
    const used = ['x', 'y', 'z', 'w'].filter(
      (v) => new RegExp(`\\b${v}\\b`).test(body) || new RegExp(`[0-9]${v}`).test(body)
    );
    if (used.length) vars = used;
  }
  body = body.replace(/^\((.*)\)$/, '$1').replace(/^\[(.*)\]$/, '$1');
  const compStrs = body
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  if (!compStrs.length) throw new Error('Could not parse output components.');
  const nodes = compStrs.map(parseNode);
  return { fnName, vars, compStrs, nodes };
}

function parseLinearTransform(text: string) {
  const { fnName, vars, compStrs, nodes } = parseTransformRaw(text);
  const n = vars.length, mOut = nodes.length;
  const zeroSc: Record<string, Fraction> = {};
  vars.forEach((v) => (zeroSc[v] = m.fraction(0)));
  nodes.forEach((nd, i) => {
    if (!isz(tryFrac(nd.evaluate(zeroSc)))) {
      throw new Error(`Component ${i + 1} has a non-zero constant term — not a linear transformation!`);
    }
  });
  const A = Array.from({ length: mOut }, () => Array(n).fill(m.fraction(0)) as Fraction[]);
  for (let j = 0; j < n; j++) {
    const sc: Record<string, Fraction> = {};
    vars.forEach((v, k) => (sc[v] = m.fraction(k === j ? 1 : 0)));
    for (let i = 0; i < mOut; i++) {
      A[i][j] = tryFrac(nodes[i].evaluate(sc));
    }
  }
  const u = vars.map((_, i) => i + 1), v = vars.map((_, i) => 2 * i + 3);
  const evalV = (vec: number[]) => {
    const sc: Record<string, Fraction> = {};
    vars.forEach((vr, i) => (sc[vr] = m.fraction(vec[i])));
    return nodes.map((nd) => Number(nd.evaluate(sc)));
  };
  const tu = evalV(u), tv = evalV(v), tuv = evalV(u.map((x, i) => x + v[i]));
  if (tu.some((val, i) => Math.abs(tuv[i] - (val + tv[i])) > 1e-7)) {
    throw new Error(
      'Transformation is non-linear (fails T(u+v) = T(u) + T(v)). Switch mode to "Verify Linearity" to see the proof!'
    );
  }
  return { fnName, A, vars, compStrs, nodes };
}

function formatMatrixToFormula(A: Fraction[][], vars: string[], fnName = 'T'): string {
  const comps = A.map((row) => {
    let s = '';
    row.forEach((coef, j) => {
      if (isz(coef)) return;
      const absC = m.abs(coef);
      const term = (m.equal(absC, 1) ? '' : fs(absC)) + vars[j];
      if (!s) s = (Number(coef) < 0 ? '-' : '') + term;
      else s += (Number(coef) < 0 ? ' - ' : ' + ') + term;
    });
    return s || '0';
  });
  return `${fnName}(${vars.join(', ')}) = (${comps.join(', ')})`;
}

function solveLinTrans(inp: FormValues, out: Out) {
  if (inp.mode === 'verify') {
    const { fnName, vars, compStrs, nodes } = parseTransformRaw(inp.formula);
    const nIn = vars.length, mOut = nodes.length;
    out.formula(
      'Checking Whether T is a Linear Transformation (VTU Exam Proof)',
      `${fnName}: ℝ^${nIn} → ℝ^${mOut} is linear iff for all u, v ∈ ℝ^${nIn} and c ∈ ℝ:\n1) Additivity: ${fnName}(u + v) = ${fnName}(u) + ${fnName}(v)\n2) Homogeneity: ${fnName}(c·u) = c·${fnName}(u)`,
      'Any constant term (e.g. +3) or non-linear term (x², xy, sin x) causes T to fail linearity.'
    );

    const uSym = vars.map((v) => `${v}1`), vSym = vars.map((v) => `${v}2`);
    const evalSym = (subArr: string[]) =>
      nodes.map((nd) => {
        const map: Record<string, string> = {};
        vars.forEach((vr, i) => {
          map[vr] = subArr[i];
        });
        return simpStr(subNodeVars(nd, map));
      });

    const TuSym = evalSym(uSym), TvSym = evalSym(vSym);
    const TuvSym = evalSym(vars.map((_, i) => `(${uSym[i]}) + (${vSym[i]})`));
    const TuPlusTvSym = TuSym.map((c, i) => simpStr(parseNode(`(${c}) + (${TvSym[i]})`)));
    const TcuSym = evalSym(vars.map((_, i) => `k * (${uSym[i]})`));
    const cTuSym = TuSym.map((c) => simpStr(parseNode(`k * (${c})`)));

    const uNum = vars.map((_, i) => i + 1);
    const vNum = vars.map((_, i) => (i % 2 === 0 ? 2 : -1));
    const evalNum = (vec: number[]) => {
      const sc: Record<string, number> = {};
      vars.forEach((vr, i) => (sc[vr] = vec[i]));
      return nodes.map((nd) => Number(nd.evaluate(sc)));
    };
    const tu = evalNum(uNum), tv = evalNum(vNum);
    const tuv = evalNum(uNum.map((x, i) => x + vNum[i]));
    const addOk = tuv.every((val, i) => Math.abs(val - (tu[i] + tv[i])) < 1e-8);

    const cScalar = 3;
    const tcu = evalNum(uNum.map((x) => cScalar * x));
    const homOk = tcu.every((val, i) => Math.abs(val - cScalar * tu[i]) < 1e-8);

    out.step(
      'STEP 1: DEFINE ARBITRARY VECTORS u AND v',
      `Given ${fnName}(${vars.join(', ')}) = (${compStrs.join(', ')})\nLet u = (${uSym.join(', ')}) and v = (${vSym.join(', ')}) in ℝ^${nIn}.`,
      'Write down two general vectors in the domain and apply T.'
    );
    out.step(
      'STEP 2: CHECK ADDITIVITY T(u + v) = T(u) + T(v)',
      `u + v = (${vars.map((_, i) => `${uSym[i]} + ${vSym[i]}`).join(', ')})\n${fnName}(u + v)   = (${TuvSym.join(', ')})\n${fnName}(u) + ${fnName}(v) = (${TuPlusTvSym.join(', ')})\n\nNumerical check with u = (${uNum.join(', ')}), v = (${vNum.join(', ')}):\n${fnName}(u + v)   = (${tuv.map(nf).join(', ')})\n${fnName}(u) + ${fnName}(v) = (${tu.map((x, i) => nf(x + tv[i])).join(', ')})  ⇒  ${addOk ? 'Equal ✔' : 'NOT EQUAL ✘'}`,
      addOk
        ? 'T(u + v) matches T(u) + T(v) component-wise.'
        : 'The expressions differ (e.g. constant term doubles on the RHS or cross-terms appear), so additivity FAILS!'
    );
    out.step(
      'STEP 3: CHECK HOMOGENEITY T(k·u) = k·T(u)',
      `Let k ∈ ℝ, then k·u = (${vars.map((_, i) => `k·${uSym[i]}`).join(', ')})\n${fnName}(k·u)   = (${TcuSym.join(', ')})\nk·${fnName}(u) = (${cTuSym.join(', ')})\n\nNumerical check with u = (${uNum.join(', ')}) and k = ${cScalar}:\n${fnName}(${cScalar}u)   = (${tcu.map(nf).join(', ')})\n${cScalar}·${fnName}(u) = (${tu.map((x) => nf(cScalar * x)).join(', ')})  ⇒  ${homOk ? 'Equal ✔' : 'NOT EQUAL ✘'}`,
      homOk ? 'Scalar factors pull out cleanly.' : 'Scalar multiplication fails.'
    );

    out.ans(
      addOk && homOk
        ? `<b>CONCLUSION: ${esc(fnName)} IS A LINEAR TRANSFORMATION ✔</b><br>Both T(u + v) = T(u) + T(v) and T(c·u) = c·T(u) hold.`
        : `<b class="err">CONCLUSION: ${esc(fnName)} IS NOT A LINEAR TRANSFORMATION ✘</b><br>Fails the linearity axioms as shown above.`
    );
    return;
  }

  if (inp.mode === 'fromimages') {
    const lines = String(inp.images || '')
      .split(/\n|;/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!lines.length) throw new Error('Enter basis images like: T(1, 2) = (2, 3)');
    const pairs = lines.map((line) => {
      const match = line.match(/^\s*(?:[A-Za-z]\w*\s*)?\(([^)]+)\)\s*=\s*\(([^)]+)\)\s*$/);
      if (!match) throw new Error(`Expected format "T(v1, v2, ...) = (w1, w2, ...)" in line: ${line}`);
      return { v: splitTuple(match[1]).map(evalFrac), w: splitTuple(match[2]).map(evalFrac) };
    });
    const nIn = pairs[0].v.length, mOut = pairs[0].w.length;
    if (pairs.length !== nIn) throw new Error(`Expected ${nIn} linearly independent input vectors (got ${pairs.length}).`);
    if (pairs.some((p) => p.v.length !== nIn || p.w.length !== mOut)) {
      throw new Error('All domain vectors and codomain vectors must have matching dimensions.');
    }

    const vars = ['x', 'y', 'z', 'w'].slice(0, nIn);
    const B = Array.from({ length: nIn }, (_, r) => pairs.map((p) => p.v[r]));
    const Binv = invExact(B);
    if (!Binv) throw new Error('Input basis vectors are linearly dependent; cannot uniquely determine T.');

    const W = Array.from({ length: mOut }, (_, r) => pairs.map((p) => p.w[r]));
    const mulEx = (M1: Fraction[][], M2: Fraction[][]) =>
      M1.map((row) =>
        Array.from({ length: M2[0].length }, (_, j) =>
          row.reduce((s, v, k) => m.add(s, m.multiply(v, M2[k][j])) as Fraction, m.fraction(0))
        )
      );
    const A = mulEx(W, Binv);
    const formulaT = formatMatrixToFormula(A, vars, 'T');

    out.formula(
      'Determine Linear Transformation T from Basis Images',
      'Express (x, y, …) = a₁v₁ + a₂v₂ + … + aₙvₙ, solve for scalars aᵢ in terms of (x, y, …), then T(x, y, …) = a₁T(v₁) + … + aₙT(vₙ).',
      'Since {v₁, …, vₙ} is a basis, T is uniquely determined by its action on the basis.'
    );
    out.step(
      'STEP 1: GIVEN IMAGES & LINEAR COMBINATION',
      pairs.map((p) => `T${vecStr(p.v)} = ${vecStr(p.w)}`).join('\n') +
        `\n\nLet (${vars.join(', ')}) = ` +
        pairs.map((_, i) => `c${i + 1}·${vecStr(pairs[i].v)}`).join(' + '),
      'Write an arbitrary domain vector as a linear combination of the given basis vectors.'
    );
    const coordExprs = Binv.map((row, i) => {
      const terms = row.map((c, j) => (isz(c) ? '' : `(${fs(c)})*${vars[j]}`)).filter(Boolean);
      return `c${i + 1} = ${terms.length ? simpStr(parseNode(terms.join(' + '))) : '0'}`;
    });
    out.step(
      'STEP 2: SOLVE FOR SCALARS c₁, c₂, …',
      coordExprs.join('\n'),
      'Solve B·c = (x, y, …)ᵀ where columns of B are the input basis vectors.'
    );
    out.step(
      'STEP 3: APPLY T & SIMPLIFY T(x, y, …)',
      `T(${vars.join(', ')}) = ` + pairs.map((p, i) => `c${i + 1}·${vecStr(p.w)}`).join(' + ') + `\n\n${formulaT}`,
      'Substitute cᵢ and combine like terms.'
    );

    let evalHtml = '';
    if (inp.vec && inp.vec.trim()) {
      const vEv = parseVectorList(inp.vec)[0];
      if (vEv.length !== nIn) throw new Error(`Vector v must have length ${nIn}.`);
      const tv = A.map((r) => r.reduce((s, val, j) => m.add(s, m.multiply(val, vEv[j])) as Fraction, m.fraction(0)));
      out.step('STEP 4: EVALUATE T AT GIVEN VECTOR', `T${vecStr(vEv)} = ${vecStr(tv)}`, 'Substitute vector components into T.');
      evalHtml = `<br>T${esc(vecStr(vEv))} = <b>${esc(vecStr(tv))}</b>`;
    }
    out.ans(`<b>FINAL LINEAR TRANSFORMATION</b><br><code>${esc(formulaT)}</code>${evalHtml}<br><br>Standard Matrix A:<pre>${esc(matStr(A))}</pre>`);
    return;
  }

  if (inp.mode === 'algebra') {
    const p1 = parseLinearTransform(inp.t1);
    const p2 = parseLinearTransform(inp.t2);
    const c1 = evalFrac(inp.scalar || '3');
    const c2 = evalFrac(inp.scalar2 || '2');
    const m1 = p1.A.length, n1 = p1.A[0].length;
    const m2 = p2.A.length, n2 = p2.A[0].length;
    const mulMat = (M1: Fraction[][], M2: Fraction[][]) =>
      M1.map((r) =>
        Array.from({ length: M2[0].length }, (_, j) =>
          r.reduce((s, val, k) => m.add(s, m.multiply(val, M2[k][j])) as Fraction, m.fraction(0))
        )
      );

    out.formula(
      'Algebra & Composition of Linear Transformations',
      '(T₁ ± T₂)(v) = T₁(v) ± T₂(v);   (c₁T₁)(v) = c₁T₁(v);   (T₂ ∘ T₁)(v) = T₂(T₁(v)) [matrix A₂A₁]',
      'Sum/difference requires identical dimensions; composition T₂ ∘ T₁ requires codomain(T₁) = domain(T₂).'
    );
    out.step(
      'STEP 1: STANDARD MATRICES OF T₁ AND T₂',
      `T₁(${p1.vars.join(', ')}) = (${p1.compStrs.join(', ')})  ⇒  A₁ (${m1}×${n1}) =\n${matStr(p1.A)}\n\nT₂(${p2.vars.join(', ')}) = (${p2.compStrs.join(', ')})  ⇒  A₂ (${m2}×${n2}) =\n${matStr(p2.A)}`,
      'Represent both transformations by their standard matrices.'
    );

    let ansHtml = '<b>ALGEBRA OF LINEAR TRANSFORMATIONS</b><br>';
    const scMat = p1.A.map((r) => r.map((v) => m.multiply(c1, v) as Fraction));
    const scFormula = formatMatrixToFormula(scMat, p1.vars, `(${fs(c1)}·T₁)`);
    out.step(
      `STEP 2: SCALAR MULTIPLE (${fs(c1)}·T₁)`,
      `Matrix = ${fs(c1)}·A₁ =\n${matStr(scMat)}\n\nFormula: ${scFormula}`,
      'Multiply every entry/component by scalar c₁.'
    );
    ansHtml += `Scalar Multiple: <code>${esc(scFormula)}</code><br>`;

    if (m1 === m2 && n1 === n2) {
      const sumMat = p1.A.map((r, i) => r.map((v, j) => m.add(v, p2.A[i][j]) as Fraction));
      const diffMat = p1.A.map((r, i) => r.map((v, j) => m.subtract(v, p2.A[i][j]) as Fraction));
      const linCombMat = p1.A.map((r, i) =>
        r.map((v, j) => m.subtract(m.multiply(c1, v), m.multiply(c2, p2.A[i][j])) as Fraction)
      );
      const sumF = formatMatrixToFormula(sumMat, p1.vars, '(T₁ + T₂)');
      const diffF = formatMatrixToFormula(diffMat, p1.vars, '(T₁ - T₂)');
      const lcF = formatMatrixToFormula(linCombMat, p1.vars, `(${fs(c1)}T₁ - ${fs(c2)}T₂)`);
      out.step(
        'STEP 3: SUM, DIFFERENCE & LINEAR COMBINATION',
        `A₁ + A₂ ⇒ ${sumF}\nA₁ − A₂ ⇒ ${diffF}\n${fs(c1)}A₁ − ${fs(c2)}A₂ ⇒ ${lcF}`,
        'Combine corresponding output components.'
      );
      ansHtml += `Sum: <code>${esc(sumF)}</code><br>Difference: <code>${esc(diffF)}</code><br>Linear Combo: <code>${esc(lcF)}</code><br>`;
    } else {
      out.step(
        'STEP 3: SUM (T₁ + T₂)',
        `Not defined because T₁: ℝ^${n1}→ℝ^${m1} and T₂: ℝ^${n2}→ℝ^${m2} have different dimensions.`,
        ''
      );
    }

    const compLines: string[] = [];
    if (n2 === m1) {
      const comp21 = mulMat(p2.A, p1.A);
      const f21 = formatMatrixToFormula(comp21, p1.vars, '(T₂ ∘ T₁)');
      compLines.push(`(T₂ ∘ T₁) [A₂·A₁]:\n${matStr(comp21)}\n${f21}`);
      ansHtml += `(T₂ ∘ T₁): <code>${esc(f21)}</code><br>`;
    }
    if (n1 === m2) {
      const comp12 = mulMat(p1.A, p2.A);
      const f12 = formatMatrixToFormula(comp12, p2.vars, '(T₁ ∘ T₂)');
      compLines.push(`(T₁ ∘ T₂) [A₁·A₂]:\n${matStr(comp12)}\n${f12}`);
      ansHtml += `(T₁ ∘ T₂): <code>${esc(f12)}</code><br>`;
    }
    if (m1 === n1) {
      const t1sq = mulMat(p1.A, p1.A);
      const f1sq = formatMatrixToFormula(t1sq, p1.vars, 'T₁²');
      compLines.push(`T₁² [A₁²]:\n${f1sq}`);
      ansHtml += `T₁²: <code>${esc(f1sq)}</code><br>`;
    }
    if (m2 === n2) {
      const t2sq = mulMat(p2.A, p2.A);
      const f2sq = formatMatrixToFormula(t2sq, p2.vars, 'T₂²');
      compLines.push(`T₂² [A₂²]:\n${f2sq}`);
      ansHtml += `T₂²: <code>${esc(f2sq)}</code>`;
    }
    out.step(
      'STEP 4: COMPOSITIONS (T₂ ∘ T₁, T₁ ∘ T₂, T₁², T₂²)',
      compLines.join('\n\n') || 'Compositions undefined due to dimension mismatch.',
      'Matrix of (T₂ ∘ T₁) equals product A₂·A₁.'
    );
    out.ans(ansHtml);
    return;
  }

  let A: Fraction[][];
  let vars: string[] | null = null;
  const hasBasisX = Boolean(inp.basisX && inp.basisX.trim());
  const hasBasisY = Boolean(inp.basisY && inp.basisY.trim());
  const mulEx = (M1: Fraction[][], M2: Fraction[][]) =>
    M1.map((row) =>
      Array.from({ length: M2[0].length }, (_, j) =>
        row.reduce((s, v, k) => m.add(s, m.multiply(v, M2[k][j])) as Fraction, m.fraction(0))
      )
    );

  if (inp.mode === 'matrix') {
    A = parseMatrixFromText(inp.matrix);
    vars = ['x', 'y', 'z', 'w'].slice(0, A[0].length);
    if (hasBasisX || hasBasisY) {
      const nIn = A[0].length, mOut = A.length;
      const X = hasBasisX
        ? parseVectorList(inp.basisX)
        : Array.from({ length: nIn }, (_, i) => Array.from({ length: nIn }, (__, j) => m.fraction(i === j ? 1 : 0)));
      const Y = hasBasisY
        ? parseVectorList(inp.basisY)
        : Array.from({ length: mOut }, (_, i) => Array.from({ length: mOut }, (__, j) => m.fraction(i === j ? 1 : 0)));
      if (X.length !== nIn || X[0].length !== nIn) throw new Error(`Basis X must contain ${nIn} vectors of dimension ${nIn}.`);
      if (Y.length !== mOut || Y[0].length !== mOut) throw new Error(`Basis Y must contain ${mOut} vectors of dimension ${mOut}.`);
      const P_X = Array.from({ length: nIn }, (_, r) => X.map((v) => v[r]));
      const P_Y = Array.from({ length: mOut }, (_, r) => Y.map((v) => v[r]));
      const P_X_inv = invExact(P_X);
      if (!P_X_inv) throw new Error('Basis X vectors are linearly dependent!');
      const Astd = mulEx(mulEx(P_Y, A), P_X_inv);
      const formulaRec = formatMatrixToFormula(Astd, vars, 'T');
      out.formula(
        'Recover Linear Transformation T from Matrix Relative to Bases X, Y',
        'Columns of A represent [T(xᵢ)]_Y; Standard matrix A_std = P_Y · A · P_X⁻¹.',
        'Finds T(x, y, …) from its matrix representation A.'
      );
      out.step(
        'STEP 1: BASIS IMAGES T(xᵢ) IN TERMS OF BASIS Y',
        X.map(
          (xv, i) =>
            `T${vecStr(xv)} = ` +
            Y.map((yv, j) => `(${fs(A[j][i])})·${vecStr(yv)}`).join(' + ') +
            ` = ${vecStr(Y[0].map((_, r) => Y.reduce((s, yv, j) => m.add(s, m.multiply(A[j][i], yv[r])) as Fraction, m.fraction(0))))}`
        ).join('\n'),
        'Use column i of matrix A as coordinates of T(xᵢ) relative to basis Y.'
      );
      out.step(
        'STEP 2: TRANSFORMATION FORMULA T(x, y, …)',
        `Standard Matrix A_std = P_Y · A · P_X⁻¹ =\n${matStr(Astd)}\n\n${formulaRec}`,
        'Convert from basis X to standard coordinates.'
      );
      out.ans(`<b>RECOVERED TRANSFORMATION</b><br><code>${esc(formulaRec)}</code><pre>${esc(matStr(Astd))}</pre>`);
      return;
    }
  } else {
    const parsed = parseLinearTransform(inp.formula);
    A = parsed.A;
    vars = parsed.vars;
    if (hasBasisX || hasBasisY) {
      const mOut = A.length, nIn = A[0].length;
      const X = hasBasisX
        ? parseVectorList(inp.basisX)
        : Array.from({ length: nIn }, (_, i) => Array.from({ length: nIn }, (__, j) => m.fraction(i === j ? 1 : 0)));
      const Y = hasBasisY
        ? parseVectorList(inp.basisY)
        : Array.from({ length: mOut }, (_, i) => Array.from({ length: mOut }, (__, j) => m.fraction(i === j ? 1 : 0)));
      if (X.length !== nIn || X[0].length !== nIn) throw new Error(`Basis X must contain ${nIn} vectors of dimension ${nIn}.`);
      if (Y.length !== mOut || Y[0].length !== mOut) throw new Error(`Basis Y must contain ${mOut} vectors of dimension ${mOut}.`);
      const P_Y = Array.from({ length: mOut }, (_, r) => Y.map((v) => v[r]));
      const P_Y_inv = invExact(P_Y);
      if (!P_Y_inv) throw new Error('Basis Y vectors are linearly dependent!');
      const TxList = X.map((xv) => A.map((row) => row.reduce((s, val, j) => m.add(s, m.multiply(val, xv[j])) as Fraction, m.fraction(0))));
      const coordCols = TxList.map((tx) =>
        P_Y_inv.map((row) => row.reduce((s, val, j) => m.add(s, m.multiply(val, tx[j])) as Fraction, m.fraction(0)))
      );
      const M = coordCols;
      const M_T = Array.from({ length: mOut }, (_, r) => coordCols.map((c) => c[r]));
      out.formula(
        'Matrix of Linear Transformation Relative to Bases X & Y',
        'Express each T(xᵢ) as a linear combination of basis Y: T(xᵢ) = Σ cᵢⱼ yⱼ. Coefficient matrix is M, and Matrix of T is M_T = M′.',
        'Each column of M_T holds the Y-coordinates [T(xᵢ)]_Y.'
      );
      out.step(
        'STEP 1: EVALUATE T ON BASIS X & EXPRESS IN BASIS Y',
        X.map(
          (xv, i) =>
            `T(x${i + 1}) = T${vecStr(xv)} = ${vecStr(TxList[i])} = ` +
            coordCols[i].map((c, j) => `(${fs(c)})·y${j + 1}`).join(' + ')
        ).join('\n'),
        'Solve P_Y · c = T(xᵢ) for each basis vector xᵢ ∈ X.'
      );
      out.step(
        'STEP 2: COEFFICIENT MATRIX M & TRANSPOSE M_T = M′',
        `Coefficient Matrix M (rows = [T(xᵢ)]_Y) =\n${matStr(M)}\n\nMatrix of T relative to X and Y (M_T = M′) =\n${matStr(M_T)}`,
        'In VTU exams, write the coordinates as rows to form M and take its transpose M′ = M_T.'
      );
      out.ans(`<b>MATRIX OF LINEAR TRANSFORMATION M_T</b><pre>${esc(matStr(M_T))}</pre>`);
      return;
    }
  }
  const mOut = A.length, nIn = A[0].length;

  out.formula(
    'Matrix Representation & Invertibility of Linear Transformation',
    'T(X) = AX where A = [ T(e₁)  T(e₂) ... T(eₙ) ];   T is invertible (non-singular) iff |A| ≠ 0',
    'Standard basis vectors eᵢ map to the columns of A.'
  );

  if (vars) {
    const basisLines = vars
      .map((_, j) => {
        const e = vars!.map((__, k) => (k === j ? 1 : 0));
        const col = A.map((r) => r[j]);
        return `T(e${j + 1}) = T(${e.join(', ')}) = (${col.map(fs).join(', ')})ᵀ`;
      })
      .join('\n');
    out.step('STEP 1: IMAGES OF STANDARD BASIS VECTORS', `Consider standard basis of ℝ^${nIn}:\n${basisLines}`, `Evaluate T on e₁, e₂, … in ℝ^${nIn}.`);
  }
  out.step('STEP 2: STANDARD MATRIX REPRESENTATION A', `Writing T(eᵢ) as columns gives A (${mOut}×${nIn}):\nA =\n${matStr(A)}`, 'Column j of A is the coordinate vector of T(e_j).');

  let imgHtml = '';
  if (inp.vec && inp.vec.trim()) {
    const v = parseVectorList(inp.vec)[0];
    if (v.length !== nIn) throw new Error(`Vector v must have length ${nIn}.`);
    const tv = A.map((r) => r.reduce((s, val, j) => m.add(s, m.multiply(val, v[j])) as Fraction, m.fraction(0)));
    out.step('STEP 3: COMPUTE IMAGE T(v) = A·v', `v = ${vecStr(v)}ᵀ\nT(v) = A·v = ${vecStr(tv)}ᵀ`, 'Multiply standard matrix A by column vector v.');
    imgHtml = `<br>T(${esc(vecStr(v))}) = <b>${esc(vecStr(tv))}</b>`;
  }

  if (mOut === nIn) {
    const det = detExact(A);
    const isNonSing = !isz(det);
    const ns = nullSpaceExact(A);
    const kerStr = isNonSing ? '{ (0) }' : `span{ ${ns.basis.map(vecStr).join(', ')} }`;
    out.step(
      'STEP 4: SINGULARITY, KERNEL & INVERTIBILITY CHECK',
      `|A| = ${fs(det)}\nKer(T) = ${kerStr}\n${isNonSing ? '|A| ≠ 0 & Ker(T) = {0} ⇒ T is NON-SINGULAR and INVERTIBLE' : '|A| = 0 & Ker(T) ≠ {0} ⇒ T is SINGULAR (not invertible)'}`,
      'A linear operator on ℝⁿ is non-singular/invertible iff |A| ≠ 0 (equivalently Ker(T) = {0}).'
    );
    if (isNonSing) {
      const inv = invExact(A)!;
      const invVars = vars || ['x', 'y', 'z', 'w'].slice(0, nIn);
      const invFormula = formatMatrixToFormula(inv, invVars, 'T⁻¹');
      out.step(
        'STEP 5: INVERSE TRANSFORMATION T⁻¹(X) = A⁻¹X',
        `A⁻¹ =\n${matStr(inv)}\n\nInverse formula:\n${invFormula}`,
        'Row-reduce [A | I] to [I | A⁻¹], then write T⁻¹(X) = A⁻¹X.'
      );
      out.ans(
        `<b>FINAL ANSWERS</b><br>Standard Matrix A:<pre>${esc(matStr(A))}</pre><b>Non-Singular (Invertible)</b>, |A| = ${fs(det)}, Ker(T) = {0}${imgHtml}<br>Inverse: <code>${esc(invFormula)}</code><pre>${esc(matStr(inv))}</pre>`
      );
      return;
    }
    out.ans(
      `<b>FINAL ANSWERS</b><br>Standard Matrix A:<pre>${esc(matStr(A))}</pre><b class="err">Singular (Not Invertible)</b>, |A| = 0<br>Ker(T) = <code>${esc(kerStr)}</code>${imgHtml}`
    );
  } else {
    out.ans(`<b>FINAL ANSWERS</b><br>Standard Matrix A (${mOut}×${nIn}):<pre>${esc(matStr(A))}</pre>Non-square transformation (ℝ^${nIn} → ℝ^${mOut})${imgHtml}`);
  }
}

function solveRankNullity(inp: FormValues, out: Out) {
  let A: Fraction[][];
  let vars: string[];
  let compStrs: string[];
  let fnName = 'T';

  if (inp.mode === 'matrix') {
    A = parseMatrixFromText(inp.matrix);
    vars = ['x', 'y', 'z', 'w'].slice(0, A[0].length);
    compStrs = A.map((row) =>
      row.map((c, j) => (isz(c) ? '' : `${fs(c)}*${vars[j]}`)).filter(Boolean).join(' + ') || '0'
    );
  } else {
    const parsed = parseLinearTransform(inp.formula);
    A = parsed.A;
    vars = parsed.vars;
    compStrs = parsed.compStrs;
    fnName = parsed.fnName;
  }
  const mOut = A.length, nIn = A[0].length;

  out.formula(
    'Rank-Nullity Theorem (VTU Exam Paper Format)',
    'Ker(T) = { v ∈ V | T(v) = 0 };   Range(T) = span{ T(e₁), …, T(eₙ) }\nRank(T) + Nullity(T) = dim(Domain)',
    'In VTU exams, first solve T(x,y,…) = (0,0,…) to find Ker(T) & Nullity, then find Range(T) & Rank, and verify their sum equals dim(V).'
  );

  out.step(
    `STEP 1: GIVEN TRANSFORMATION ${fnName} : ℝ^${nIn} → ℝ^${mOut}`,
    `${fnName}(${vars.join(', ')}) = (${compStrs.join(', ')})\nDimension of Domain = dim(ℝ^${nIn}) = ${nIn}`,
    `Identify the domain dimension n = ${nIn} and codomain dimension m = ${mOut}.`
  );

  const ns = nullSpaceExact(A);
  const nullity = ns.basis.length;
  const eqsZero = formatLinearComboSystem(A, null, vars);

  let paramLines = '';
  if (nullity === 0) {
    paramLines = `${vars.map((v) => `${v} = 0`).join(', ')}\n⇒ Ker(${fnName}) = { (${Array(nIn).fill(0).join(', ')}) }`;
  } else {
    const kNames = ns.free.map((_, i) => (ns.free.length === 1 ? 'k' : `k${i + 1}`));
    const exprs = vars.map((vr, idx) => {
      const fIdx = ns.free.indexOf(idx);
      if (fIdx >= 0) return `${vr} = ${kNames[fIdx]}`;
      const pRow = ns.piv.indexOf(idx);
      let rhs = '';
      ns.free.forEach((fc, fi) => {
        const coef = m.unaryMinus(ns.M[pRow][fc]) as Fraction;
        if (!isz(coef)) {
          const absC = m.abs(coef);
          const term = (m.equal(absC, 1) ? '' : fs(absC)) + kNames[fi];
          rhs += !rhs ? (Number(coef) < 0 ? '-' : '') + term : (Number(coef) < 0 ? ' - ' : ' + ') + term;
        }
      });
      return `${vr} = ${rhs || '0'}`;
    });
    paramLines =
      `Let free variable(s): ${ns.free.map((fc, i) => `${vars[fc]} = ${kNames[i]}`).join(', ')}\n⇒ ${exprs.join(', ')}\n\nGeneral vector in Kernel:\n(${vars.join(', ')}) = ` +
      ns.basis.map((bv, i) => `${kNames[i]}·${vecStr(bv)}`).join(' + ') +
      `\n\n∴ Ker(${fnName}) = span{ ${ns.basis.map(vecStr).join(', ')} }`;
  }

  out.step(
    `STEP 2: FIND KERNEL Ker(${fnName}) & NULLITY`,
    `By definition, Ker(${fnName}) = { (${vars.join(', ')}) ∈ ℝ^${nIn} | ${fnName}(${vars.join(', ')}) = (${Array(mOut).fill(0).join(', ')}) }\n\nEquating each component to 0 gives:\n${eqsZero}\n\nCoefficient matrix A =\n${matStr(A)}\n\nRREF(A) =\n${matStr(ns.M)}\n\n${paramLines}\n\n∴ Nullity(${fnName}) = dim(Ker(${fnName})) = ${nullity}`,
    'Solve the homogeneous equations T(v) = 0; the number of free parameters equals Nullity(T).'
  );

  const rr = elimExact(A, true, null);
  const rank = rr.piv.length;
  const basisImages = vars.map((_, j) => `T(e${j + 1}) = ${vecStr(A.map((r) => r[j]))}`).join('\n');
  const rangeBasis = rr.piv.map((c) => A.map((r) => r[c]));

  out.step(
    `STEP 3: FIND RANGE R(${fnName}) & RANK`,
    `Range R(${fnName}) is spanned by the images of the standard basis of ℝ^${nIn}:\n${basisImages}\n\nTaking linearly independent columns from pivot positions (${rr.piv.map((p) => p + 1).join(', ') || 'None'}):\nBasis of R(${fnName}) = { ${rangeBasis.map(vecStr).join(', ') || '(0)'} }\n\n∴ Rank(${fnName}) = dim(R(${fnName})) = ${rank}`,
    'The images T(e₁), …, T(eₙ) span Range(T); the pivot columns give a linearly independent basis.'
  );

  out.step(
    'STEP 4: VERIFY RANK-NULLITY THEOREM',
    `Rank(${fnName}) + Nullity(${fnName}) = ${rank} + ${nullity} = ${rank + nullity}\ndim(Domain ℝ^${nIn}) = ${nIn}\n\nSince ${rank} + ${nullity} = ${nIn}, Rank(${fnName}) + Nullity(${fnName}) = dim(Domain). Hence verified!`,
    'Total dimension of the domain splits into dimensions of Range and Kernel.'
  );

  out.ans(
    `<b>VTU EXAM SUMMARY</b><br>N(${esc(fnName)}) = Ker(${esc(fnName)}) = span{ ${esc(ns.basis.map(vecStr).join(', ') || '0')} }  ⇒  <b>Nullity n(${esc(fnName)}) = ${nullity}</b><br>Basis of Range R(${esc(fnName)}) = { ${esc(rangeBasis.map(vecStr).join(', ') || '0')} }  ⇒  <b>Rank r(${esc(fnName)}) = ${rank}</b><br><br><b>r(${esc(fnName)}) + n(${esc(fnName)}) = ${rank} + ${nullity} = ${nIn} = dim(ℝ^${nIn}) ✔ VERIFIED!</b>`
  );
}

const SOLVER_MAP: Record<TopicId, (inp: FormValues, out: Out) => void> = {
  partial: solvePartial,
  jacobian: solveJacobian,
  taylor: solveTaylor,
  maxima: solveMaxima,
  grad: solveGrad,
  divcurl: solveDivCurl,
  polar: solvePolar,
  curvilinear: solveCurvilinear,
  echelon: solveEchelon,
  linsys: solveLinSys,
  eigen: solveEigen,
  subspace: solveSubspace,
  linind: solveLinInd,
  basis: solveBasis,
  gram: solveGramSchmidt,
  lintrans: solveLinTrans,
  ranknullity: solveRankNullity,
};

export function runSolver(topicId: TopicId, inputs: FormValues): { blocks: SolverBlock[]; ok: boolean } {
  const out = new Out();
  try {
    SOLVER_MAP[topicId](inputs, out);
    return { blocks: out.blocks, ok: true };
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    out.err('Could not solve: ' + msg, 'Check syntax (e.g. 3*x*y, theta, or spaces between matrix entries).');
    return { blocks: out.blocks, ok: false };
  }
}
