import logoFullDark from '../assets/logos/logo-full-dark.png';
import logoFullLight from '../assets/logos/logo-full-light.png';
import logoSymbol from '../assets/logos/logo-symbol.png';

export type TopicId =
  | 'partial'
  | 'jacobian'
  | 'taylor'
  | 'maxima'
  | 'grad'
  | 'divcurl'
  | 'polar'
  | 'curvilinear'
  | 'echelon'
  | 'linsys'
  | 'eigen'
  | 'subspace'
  | 'linind'
  | 'basis'
  | 'gram'
  | 'lintrans'
  | 'ranknullity';

export interface TopicMeta {
  id: TopicId;
  title: string;
  short: string;
  formula: string;
}

export interface ModuleInfo {
  id: string;
  name: string;
  topics: TopicMeta[];
}

export interface FormulaCard {
  mod: string;
  items: [string, string][];
}

export const LOGO_SYMBOL_URL = logoSymbol;

export const LOGO_BANNER_URL = logoFullLight;
export const LOGO_BANNER_LIGHT_URL = logoFullLight;
export const LOGO_BANNER_DARK_URL = logoFullDark;

export const VTU_MODULES: ModuleInfo[] = [
  {
    id: 'm1',
    name: 'Module 1: Calculus (Multivariable & Series)',
    topics: [
      {
        id: 'partial',
        title: 'Partial Derivatives, Total Differential & Chain Rule',
        short: '∂u/∂x, ∂u/∂y, ∂u/∂z, du, du/dt & 2-var ∂u/∂r, ∂u/∂s',
        formula:
          '∂f/∂x, ∂f/∂y; Chain rule: du/dt = (∂u/∂x)(dx/dt) + (∂u/∂y)(dy/dt); ∂u/∂r = (∂u/∂x)(∂x/∂r) + (∂u/∂y)(∂y/∂r)',
      },
      {
        id: 'jacobian',
        title: 'Jacobians (2D & 3D)',
        short: 'J = ∂(u,v)/∂(x,y) & ∂(u,v,w)/∂(x,y,z)',
        formula:
          'J = det([[ux, uy], [vx, vy]]) for 2 variables; 3×3 determinant of partial derivatives for 3 variables.',
      },
      {
        id: 'taylor',
        title: "Taylor's & Maclaurin's Series (2 Variables)",
        short: 'Expand f(x,y) about (a,b) or (0,0)',
        formula:
          'f(x,y) = f(a,b) + [(x−a)fx + (y−b)fy] + (1/2!)[(x−a)²fxx + 2(x−a)(y−b)fxy + (y−b)²fyy] + ...',
      },
      {
        id: 'maxima',
        title: 'Maxima, Minima & Saddle Points',
        short: 'fx = 0, fy = 0; A = fxx, B = fxy, C = fyy, AC − B² table + 3D graph',
        formula:
          'fx = 0, fy = 0; A = fxx, B = fxy, C = fyy; AC−B² > 0 & A > 0 ⇒ Min, AC−B² > 0 & A < 0 ⇒ Max, AC−B² < 0 ⇒ Saddle.',
      },
    ],
  },
  {
    id: 'm2',
    name: 'Module 2: Vector Calculus & Coordinates',
    topics: [
      {
        id: 'grad',
        title: 'Gradient, Directional Derivative & Angle',
        short: '∇φ, unit normal n̂, D_a φ, angle between surfaces',
        formula:
          '∇φ = (∂φ/∂x)i + (∂φ/∂y)j + (∂φ/∂z)k; Directional derivative = ∇φ · â; cos θ = (∇φ₁ · ∇φ₂)/(|∇φ₁||∇φ₂|)',
      },
      {
        id: 'divcurl',
        title: 'Divergence, Curl & Scalar Potential',
        short: '∇·F (solenoidal), ∇×F (irrotational), φ',
        formula: 'Solenoidal if ∇·F = 0; Irrotational if ∇×F = 0 (then F = ∇φ for scalar potential φ).',
      },
      {
        id: 'polar',
        title: 'Polar Curves: Angle φ & Intersection',
        short: 'tan φ = r / (dr/dθ), angle between two curves',
        formula: 'tan φ = r / (dr/dθ); Angle of intersection between r₁(θ) and r₂(θ) = |φ₁ − φ₂|.',
      },
      {
        id: 'curvilinear',
        title: 'Curvilinear Coordinates (Cylindrical, Spherical & Orthogonality)',
        short: 'Point & symbolic vector transforms, scale factors h₁,h₂,h₃ & orthogonality',
        formula: 'Cylindrical (ρ,φ,z): h = (1, ρ, 1); Spherical (r,θ,φ): h = (1, r, r sin θ).',
      },
    ],
  },
  {
    id: 'm3',
    name: 'Module 3: Linear Equations & Matrix Theory',
    topics: [
      {
        id: 'echelon',
        title: 'Echelon Form (REF, RREF & Rank)',
        short: 'Row operations, pivots, rank & nullity',
        formula: 'Rank ρ(A) = number of non-zero rows in Row Echelon Form (REF). Nullity = n − ρ(A).',
      },
      {
        id: 'linsys',
        title: 'Linear Systems (Gauss, Jordan, AX=B & Traffic Flow)',
        short: 'Consistency test, unique/infinite/no solution',
        formula: 'Consistent iff ρ(A) = ρ([A|B]). Unique solution if ρ(A) = ρ([A|B]) = n; Infinite if < n.',
      },
      {
        id: 'eigen',
        title: 'Eigenvalues, Eigenvectors & Diagonalization',
        short: '|A − λI| = 0, Modal Matrix P, P⁻¹AP = D',
        formula: 'Characteristic eq: |A − λI| = 0; Eigenvectors from (A − λI)X = 0; Diagonalizable if P⁻¹AP = D.',
      },
    ],
  },
  {
    id: 'm4',
    name: 'Module 4: Vector Spaces',
    topics: [
      {
        id: 'subspace',
        title: 'Vector Space & Subspace Test (Exam Format)',
        short: 'Check 0 ∈ W, u + v ∈ W, and k·u ∈ W axioms',
        formula: 'W ⊆ ℝⁿ is a subspace iff: (1) 0 ∈ W, (2) u, v ∈ W ⇒ u + v ∈ W, (3) u ∈ W, k ∈ ℝ ⇒ ku ∈ W.',
      },
      {
        id: 'linind',
        title: 'Linear Combination, Span & Independence (Exam Format)',
        short: 'Solve c₁v₁ + ... + cₖvₖ = 0 or = w step-by-step',
        formula: 'Vectors are linearly independent iff c₁v₁ + ... + cₖvₖ = 0 gives only c₁ = ... = cₖ = 0.',
      },
      {
        id: 'basis',
        title: 'Basis, Dimension, Span Subset, Row/Col Space & [v]_B',
        short: 'Basis of Span(S), Row(A), Col(A), Null(A) & coordinate vector [v]_B',
        formula: 'Row basis = non-zero rows of REF; Col basis = pivot cols of A; [v]_B solves B·c = v.',
      },
      {
        id: 'gram',
        title: 'Inner Product (ℝⁿ, Polynomials, Matrices) & Gram-Schmidt',
        short: '⟨u,v⟩, ∫f·g dt, tr(BᵀA), ||u||, orthogonality & orthonormal basis',
        formula: 'uₖ = vₖ − Σ [⟨vₖ, uⱼ⟩ / ⟨uⱼ, uⱼ⟩] uⱼ, and orthonormal vector eₖ = uₖ / ||uₖ||.',
      },
    ],
  },
  {
    id: 'm5',
    name: 'Module 5: Linear Transformations',
    topics: [
      {
        id: 'lintrans',
        title: 'Linearity, Matrix (Std / Bases X,Y), Images, Algebra & Inverse',
        short: 'Verify T, find T from basis images, M_T = M′, Ker(T), T⁻¹, T₁±T₂, T₂∘T₁',
        formula:
          'Linear iff T(u+v)=T(u)+T(v) and T(cu)=cT(u). Matrix A=[T(e₁) … T(eₙ)]. Composition (T₂∘T₁)(v) = T₂(T₁(v)).',
      },
      {
        id: 'ranknullity',
        title: 'Rank-Nullity Theorem Verification (Exam Format)',
        short: 'Solve T(X)=0 for Ker(T), Range(T), Rank + Nullity = n',
        formula: 'Ker(T) = {v : T(v) = 0}, Range(T) = span{T(eᵢ)}, and Rank(T) + Nullity(T) = dim(Domain).',
      },
    ],
  },
];

export const VTU_FORMULA_CARDS: FormulaCard[] = [
  {
    mod: 'Module 1 · Calculus',
    items: [
      ['Total Derivative', 'du/dt = (∂u/∂x)(dx/dt) + (∂u/∂y)(dy/dt)'],
      ['2-Var Composite', '∂u/∂r = (∂u/∂x)(∂x/∂r) + (∂u/∂y)(∂y/∂r); same for ∂u/∂s'],
      ['2D Jacobian', 'J = ∂(u,v)/∂(x,y) = ux·vy − uy·vx, and J·J′ = 1'],
      ["Taylor's (2 Var)", 'f(a+h, b+k) = f(a,b) + (h fx + k fy) + (1/2!)(h² fxx + 2hk fxy + k² fyy) + …'],
      ['Maxima / Minima', 'fx=0, fy=0; r=fxx, s=fxy, t=fyy; D=rt−s². D>0,r>0 Min; D>0,r<0 Max; D<0 Saddle'],
    ],
  },
  {
    mod: 'Module 2 · Vector Calculus & Coordinates',
    items: [
      ['Gradient & Normal', '∇φ = φx i + φy j + φz k; unit normal n̂ = ∇φ / |∇φ|'],
      ['Directional Deriv.', 'D_a φ = ∇φ · â = ∇φ · (a / |a|)'],
      ['Solenoidal / Irrot.', 'Solenoidal: ∇·F = 0 (zero net flux). Irrotational: ∇×F = 0 (no rotation) ⇒ F = ∇φ'],
      ['Polar Angle φ', 'tan φ = r / (dr/dθ); angle between curves = |φ₁ − φ₂|'],
      ['Scale Factors', 'Cylindrical (ρ,φ,z): h=(1, ρ, 1), dV=ρ dρ dφ dz. Spherical (r,θ,φ): h=(1, r, r sin θ)'],
    ],
  },
  {
    mod: 'Module 3 · Linear Algebra & Matrices',
    items: [
      ['Rank & Consistency', 'Consistent iff ρ(A) = ρ([A|B]). Unique if = n; infinite if < n'],
      ['Characteristic Eq.', '3×3: λ³ − tr(A)λ² + (M₁₁+M₂₂+M₃₃)λ − |A| = 0'],
      ['Diagonalization', 'If A has n linearly independent eigenvectors in P, then P⁻¹AP = D'],
    ],
  },
  {
    mod: 'Module 4 · Vector Spaces',
    items: [
      ['Subspace Axioms', 'W ⊆ V is a subspace iff 0 ∈ W, u+v ∈ W (closure +), and k·u ∈ W (scalar ×)'],
      ['Linear Independence', 'c₁v₁ + … + cₖvₖ = 0 ⇒ c₁ = … = cₖ = 0 (Rank = k)'],
      ['Coordinate Vector', 'If B = {v₁,…,vₙ} is a basis and v = c₁v₁+…+cₙvₙ, then [v]_B = (c₁,…,cₙ)ᵀ'],
      ['Gram-Schmidt', 'uₖ = vₖ − Σ (⟨vₖ,uⱼ⟩/⟨uⱼ,uⱼ⟩) uⱼ; eₖ = uₖ / ||uₖ||'],
    ],
  },
  {
    mod: 'Module 5 · Linear Transformations',
    items: [
      ['Linearity Axioms', 'T(u + v) = T(u) + T(v) and T(cu) = cT(u) [or T(au+bv) = aT(u)+bT(v)]'],
      ['Algebra of T', '(T₁+T₂)(v)=T₁(v)+T₂(v), (cT)(v)=cT(v), (T₂∘T₁)(v)=T₂(T₁(v)) [matrix A₂A₁]'],
      ['Invertibility', 'T: ℝⁿ→ℝⁿ is non-singular / invertible iff |A| ≠ 0 (T⁻¹(X) = A⁻¹X)'],
      ['Rank-Nullity Theorem', 'Ker(T)={v : T(v)=0}; Rank(T) + Nullity(T) = dim(Domain) = n'],
    ],
  },
];

export type FormValues = Record<string, string>;

export const DEFAULT_FORM_VALUES: Record<TopicId, FormValues> = {
  partial: {
    mode: 'partial',
    f: 'x³ + y³ + 3xy',
    pt: '1, -1',
    u: 'x^2 + y^2',
    xt: 'cos(t)',
    yt: 'sin(t)',
    zt: '',
    t0: '',
    xrs: 'r cos(s)',
    yrs: 'r sin(s)',
    zrs: '',
    rs0: '',
  },
  jacobian: {
    dim: '2',
    vars: 'r, theta',
    u: 'r cos(theta)',
    v: 'r sin(theta)',
    w: 'x² + y² + z²',
    pt: '',
  },
  taylor: {
    f: 'exp(x)cos(y)',
    a: '0',
    b: '0',
    order: '3',
    testPt: '',
  },
  maxima: {
    f: 'x³ + y³ - 3xy',
  },
  grad: {
    mode: 'dir',
    phi1: 'x²yz + 4xz²',
    dir: '2, -1, -2',
    phi2: 'xyz - 2',
    pt: '1, -2, -1',
  },
  divcurl: {
    f1: '2xy + z³',
    f2: 'x²',
    f3: '3xz²',
    pt: '1, -2, 1',
  },
  polar: {
    r1: '4(1 + cos(theta))',
    r2: '4(1 - cos(theta))',
    theta: '',
  },
  curvilinear: {
    mode: 'cart2sph',
    pt: '1, 1, sqrt(2)',
    fx: 'z',
    fy: '-2x',
    fz: 'y',
    vars: 'rho, phi, z',
    xu: 'rho*cos(phi)',
    yu: 'rho*sin(phi)',
    zu: 'z',
  },
  echelon: {
    matrix: '1 2 -1 3\n2 4 1 7\n3 6 0 10',
  },
  linsys: {
    method: 'gauss-jordan',
    equations: '2x + y + z = 10\nx + 3y + 2z = 13\nx - y + 4z = 11',
  },
  eigen: {
    matrix: '1 1 3\n1 5 1\n3 1 1',
  },
  subspace: {
    dim: '3',
    cond: 'x + 2y - 3z = 0',
  },
  linind: {
    vectors: '(1, 2, 3)\n(2, -1, 1)\n(4, 3, 7)',
    target: '',
  },
  basis: {
    mode: 'subspaces',
    matrix: '1 2 0 1\n2 4 1 3\n3 6 1 4',
    vectors: '(1, 2, 1, 3)\n(2, 5, -1, 4)\n(3, 7, 0, 7)',
    basis: '(1, 0, 0)\n(1, 1, 0)\n(1, 1, 1)',
    vec: '(2, -1, 4)',
  },
  gram: {
    mode: 'gram',
    vectors: '(1, 1, 1)\n(0, 1, 1)\n(0, 0, 1)',
    uVec: '(2, -1, 3)',
    vVec: '(1, 5, 1)',
    polyF: 't + 2',
    polyG: '3t - 2',
    aLim: '0',
    bLim: '1',
    matA: '1 -2\n0 3',
    matB: '2 1\n-1 0',
  },
  lintrans: {
    mode: 'formula',
    formula: 'T(x, y, z) = (x + 2y - z, 3x - y, 2x + y + 4z)',
    matrix: '1 2 -1\n3 -1 0\n2 1 4',
    images: 'T(1, 2) = (2, 3)\nT(0, 1) = (1, 4)',
    basisX: '',
    basisY: '',
    vec: '',
    t1: 'T1(x, y) = (2x - y, x + 3y)',
    t2: 'T2(x, y) = (x + y, 4x - 2y)',
    scalar: '3',
    scalar2: '2',
  },
  ranknullity: {
    mode: 'formula',
    formula: 'T(x, y, z) = (x + 2y - z, 2x + 4y - 2z, -x - 2y + z)',
    matrix: '1 2 -1\n2 4 -2\n-1 -2 1',
  },
};

export const TOPIC_EXAMPLES: Record<TopicId, FormValues[]> = {
  partial: [
    { mode: 'partial', f: 'x³y + exp(xy)', pt: '1, 0' },
    { mode: 'total', u: 'x² + y² + z²', xt: 'exp(t)', yt: 'exp(t)sin(t)', zt: 'exp(t)cos(t)', t0: '0' },
    { mode: 'composite2', u: 'x² + y²', xrs: 'r + s', yrs: 'r - s', rs0: '2, 1' },
  ],
  jacobian: [
    { dim: '2', vars: 'r, theta', u: 'r cos(theta)', v: 'r sin(theta)', pt: '3, pi/4' },
    { dim: '3', vars: 'x, y, z', u: 'x + y + z', v: 'xy + yz + zx', w: 'x² + y² + z²', pt: '1, 2, -1' },
  ],
  taylor: [
    { f: 'exp(x)cos(y)', a: '0', b: '0', order: '3', testPt: '0.1, 0.2' },
    { f: 'x²y + 3y - 2', a: '1', b: '-2', order: '3', testPt: '1.1, -1.9' },
  ],
  maxima: [
    { f: 'x³ + y³ - 3xy' },
    { f: 'x³ + 3xy² - 15x² - 15y² + 72x' },
  ],
  grad: [
    { mode: 'dir', phi1: 'x²yz + 4xz²', dir: '2, -1, -2', pt: '1, -2, -1' },
    { mode: 'angle', phi1: 'x² + y² + z² - 9', phi2: 'x² + y² - z - 3', pt: '2, -1, 2' },
  ],
  divcurl: [
    { f1: '2xy + z³', f2: 'x²', f3: '3xz²', pt: '1, -2, 1' },
    { f1: 'xy²', f2: '2x²yz', f3: '-3yz²', pt: '1, -1, 1' },
  ],
  polar: [
    { r1: '4(1 + cos(theta))', r2: '4(1 - cos(theta))', theta: '' },
    { r1: '2cos(2theta)', r2: '', theta: 'pi/6' },
  ],
  curvilinear: [
    { mode: 'vec2cyl', pt: '', fx: 'z', fy: '-2x', fz: 'y' },
    { mode: 'vec2sph', pt: '', fx: 'z', fy: '-2x', fz: 'y' },
    { mode: 'ortho', vars: 'r, theta, phi', xu: 'r*sin(theta)*cos(phi)', yu: 'r*sin(theta)*sin(phi)', zu: 'r*cos(theta)' },
    { mode: 'cart2sph', pt: '1, 1, sqrt(2)' },
  ],
  echelon: [
    { matrix: '1 2 -1 3\n2 4 1 7\n3 6 0 10' },
    { matrix: '2 3 -1 -1\n1 -1 -2 -4\n3 1 3 -2\n6 3 0 -7' },
  ],
  linsys: [
    { method: 'gauss-jordan', equations: '2x + y + z = 10\nx + 3y + 2z = 13\nx - y + 4z = 11' },
    { method: 'traffic', equations: 'x1 + x4 = 600\nx1 - x2 = 200\nx2 - x3 = -100\nx3 + x4 = 500' },
  ],
  eigen: [
    { matrix: '1 1 3\n1 5 1\n3 1 1' },
    { matrix: '8 -6 2\n-6 7 -4\n2 -4 3' },
  ],
  subspace: [
    { dim: '3', cond: 'x + 2y - 3z = 0' },
    { dim: '3', cond: '2x - y + z = 4' },
    { dim: '2', cond: 'xy = 0' },
    { dim: 'M22', cond: 'b = c' },
  ],
  linind: [
    { vectors: '(1, 2, 3)\n(2, -1, 1)\n(4, 3, 7)', target: '(3, 1, 4)' },
    { vectors: '(1, 0, 2)\n(0, 1, -1)\n(2, 3, 1)', target: '' },
  ],
  basis: [
    { mode: 'subspaces', matrix: '1 2 0 1\n2 4 1 3\n3 6 1 4' },
    { mode: 'spanbasis', vectors: '(1, 2, 1, 3)\n(2, 5, -1, 4)\n(3, 7, 0, 7)' },
    { mode: 'coord', basis: '(1, 0, 0)\n(1, 1, 0)\n(1, 1, 1)', vec: '(2, -1, 4)' },
  ],
  gram: [
    { mode: 'inner_poly', polyF: 't + 2', polyG: '3t - 2', aLim: '0', bLim: '1' },
    { mode: 'inner_mat', matA: '1 -2\n0 3', matB: '2 1\n-1 0' },
    { mode: 'inner_vec', uVec: '(2, -1, 3)', vVec: '(1, 5, 1)' },
    { mode: 'gram', vectors: '(1, 1, 1)\n(0, 1, 1)\n(0, 0, 1)' },
  ],
  lintrans: [
    { mode: 'formula', formula: 'T(x, y) = (3x + y, -2x + 4y)', basisX: '(1, 1)\n(1, 2)', basisY: '(1, 0)\n(1, 1)', vec: '' },
    { mode: 'fromimages', images: 'T(1, 2) = (2, 3)\nT(0, 1) = (1, 4)', vec: '(2, -3)' },
    { mode: 'verify', formula: 'T(x, y) = (3x + 4y, 10x - 4y + 3)' },
    { mode: 'algebra', t1: 'T1(x, y) = (2x - y, x + 3y)', t2: 'T2(x, y) = (x + y, 4x - 2y)', scalar: '3', scalar2: '2' },
  ],
  ranknullity: [
    { mode: 'formula', formula: 'T(x, y, z) = (x + 2y - z, 2x + 4y - 2z, -x - 2y + z)' },
    { mode: 'formula', formula: 'T(x, y, z, w) = (x + y + z + w, x - y + z - w)' },
  ],
};

export function findTopicMeta(id: TopicId): { mod: ModuleInfo; topic: TopicMeta } | null {
  for (const mod of VTU_MODULES) {
    const topic = mod.topics.find((x) => x.id === id);
    if (topic) return { mod, topic };
  }
  return null;
}

export function buildMergedTopicValues(topicId: TopicId, override?: FormValues): FormValues {
  return { ...DEFAULT_FORM_VALUES[topicId], ...(override || {}) };
}
