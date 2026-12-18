import { VTU_MODULES, type ModuleInfo, type TopicId, type TopicMeta } from './vtuData';

export type FormulaCategory =
  | 'definition'
  | 'identity'
  | 'theorem'
  | 'derivative'
  | 'integration'
  | 'matrix'
  | 'vector'
  | 'property';

export type HandbookCoverageStatus = 'covered' | 'partial' | 'missing';

export interface FormulaEntry {
  id: string;
  name: string;
  category: FormulaCategory;
  latex: string;
  plainText: string;
  variables: string;
  conditions?: string;
  example?: string;
  handbookRef?: string;
}

export interface TopicFormulaSpec {
  topicId: TopicId;
  handbookStatus: HandbookCoverageStatus;
  handbookPages: string;
  comparisonNote: string;
  formulas: FormulaEntry[];
}

export interface HandbookSupplementGroup {
  id: string;
  title: string;
  handbookPages: string;
  note: string;
  formulas: FormulaEntry[];
}

export interface ResolvedTopicFormulas {
  module: ModuleInfo;
  moduleNumber: number;
  topic: TopicMeta;
  availableInWebsite: true;
  handbookStatus: HandbookCoverageStatus;
  handbookPages: string;
  comparisonNote: string;
  formulas: FormulaEntry[];
}

export const CATEGORY_LABELS: Record<FormulaCategory, string> = {
  definition: 'Definition',
  identity: 'Identity',
  theorem: 'Theorem',
  derivative: 'Derivative',
  integration: 'Integration',
  matrix: 'Matrix',
  vector: 'Vector',
  property: 'Property',
};

export const HANDBOOK_STATUS_META: Record<
  HandbookCoverageStatus,
  { label: string; badge: string; description: string }
> = {
  covered: {
    label: 'Covered by Handbook',
    badge: 'In Handbook',
    description: 'Core formulas appear in the uploaded VTU MATDIP Handbook (2002–2018 schemes).',
  },
  partial: {
    label: 'Requires Verification',
    badge: 'Partial / Verify',
    description:
      'Partially present in the older handbook (e.g. 1-variable or Gauss only); 1BMATS101 extends the scope.',
  },
  missing: {
    label: 'Missing from Handbook',
    badge: 'Not in Handbook',
    description:
      'Added in VTU 2025 Scheme (1BMATS101) and supported in website solvers; absent from the older handbook.',
  },
};

const TOPIC_FORMULA_SPECS: Record<TopicId, TopicFormulaSpec> = {
  /* =========================================================
     MODULE 1: CALCULUS (MULTIVARIABLE & SERIES)
     ========================================================= */
  partial: {
    topicId: 'partial',
    handbookStatus: 'covered',
    handbookPages: 'Handbook pp. 3–5',
    comparisonNote:
      'Covered in Handbook p. 5 (Composite Functions & Euler’s Theorem) and pp. 3–4 (Standard nth Derivatives). Website also computes total differential du and numerical evaluations.',
    formulas: [
      {
        id: 'partial-first',
        name: 'First-Order Partial Derivatives & Clairaut Symmetry',
        category: 'derivative',
        latex: String.raw`f_x = \frac{\partial f}{\partial x}, \quad f_y = \frac{\partial f}{\partial y}, \quad \frac{\partial^2 f}{\partial x \partial y} = \frac{\partial^2 f}{\partial y \partial x}`,
        plainText: 'fx = ∂f/∂x, fy = ∂f/∂y; mixed partials: ∂²f/(∂x∂y) = ∂²f/(∂y∂x)',
        variables: 'f(x, y): multivariable scalar function; treat non-differentiated variables as constants.',
        conditions: 'Clairaut’s symmetry f_xy = f_yx holds when second partial derivatives are continuous.',
        example: 'For f(x,y) = x³y + 3xy: f_x = 3x²y + 3y, f_y = x³ + 3x.',
        handbookRef: '1BMATS101 Solver #1',
      },
      {
        id: 'partial-total-diff',
        name: 'Total Differential & Total Derivative (Chain Rule)',
        category: 'derivative',
        latex: String.raw`du = \frac{\partial u}{\partial x}dx + \frac{\partial u}{\partial y}dy + \frac{\partial u}{\partial z}dz, \qquad \frac{du}{dt} = \frac{\partial u}{\partial x}\frac{dx}{dt} + \frac{\partial u}{\partial y}\frac{dy}{dt} + \frac{\partial u}{\partial z}\frac{dz}{dt}`,
        plainText: 'du = (∂u/∂x)dx + (∂u/∂y)dy + (∂u/∂z)dz; du/dt = (∂u/∂x)(dx/dt) + (∂u/∂y)(dy/dt) + (∂u/∂z)(dz/dt)',
        variables: 'u = f(x,y,z) with x = x(t), y = y(t), z = z(t) differentiable in parameter t.',
        conditions: 'All first-order partial derivatives of u and derivatives wrt t must exist and be continuous.',
        example: 'If u = x²+y², x = cos t, y = sin t ⇒ du/dt = 2x(−sin t) + 2y(cos t) = 0.',
        handbookRef: 'Handbook p. 5',
      },
      {
        id: 'partial-composite-2var',
        name: '2-Variable Composite Chain Rule',
        category: 'derivative',
        latex: String.raw`\frac{\partial u}{\partial r} = \frac{\partial u}{\partial x}\frac{\partial x}{\partial r} + \frac{\partial u}{\partial y}\frac{\partial y}{\partial r}, \qquad \frac{\partial u}{\partial s} = \frac{\partial u}{\partial x}\frac{\partial x}{\partial s} + \frac{\partial u}{\partial y}\frac{\partial y}{\partial s}`,
        plainText: '∂u/∂r = (∂u/∂x)(∂x/∂r) + (∂u/∂y)(∂y/∂r); ∂u/∂s = (∂u/∂x)(∂x/∂s) + (∂u/∂y)(∂y/∂s)',
        variables: 'u = f(x,y) where x = φ(r,s) and y = ψ(r,s).',
        conditions: 'Extends linearly to 3 intermediate variables (r,s,t) as shown in Handbook p. 5.',
        example: 'With x = r+s, y = r−s: ∂u/∂r = u_x + u_y and ∂u/∂s = u_x − u_y.',
        handbookRef: 'Handbook p. 5',
      },
      {
        id: 'partial-euler',
        name: "Euler's Theorem on Homogeneous Functions & Corollaries",
        category: 'theorem',
        latex: String.raw`x\frac{\partial u}{\partial x} + y\frac{\partial u}{\partial y} = n u, \qquad x^2\frac{\partial^2 u}{\partial x^2} + 2xy\frac{\partial^2 u}{\partial x\partial y} + y^2\frac{\partial^2 u}{\partial y^2} = n(n-1)u`,
        plainText: 'x(∂u/∂x) + y(∂u/∂y) = nu; x²u_xx + 2xy u_xy + y²u_yy = n(n−1)u',
        variables: 'u(x,y): homogeneous function of degree n, meaning u(kx, ky) = kⁿ u(x,y).',
        conditions: 'If f(u) is homogeneous of degree n, then x u_x + y u_y = n · f(u) / f′(u).',
        example: 'For u = (x²+y²)/(x+y), degree n = 2 − 1 = 1 ⇒ x u_x + y u_y = u.',
        handbookRef: 'Handbook p. 5 (typo 2xyy² corrected to 2xy)',
      },
      {
        id: 'partial-std-derivs',
        name: 'Standard Derivatives & Trigonometric nth-Derivative Rules',
        category: 'derivative',
        latex: String.raw`\begin{gathered} \frac{d}{dx}\!\left(e^{ax}\right)=a e^{ax}, \qquad D^n[\sin(ax+b)] = a^n\sin\!\left(ax+b+\frac{n\pi}{2}\right) \\ D^n[\cos(ax+b)] = a^n\cos\!\left(ax+b+\frac{n\pi}{2}\right) \end{gathered}`,
        plainText: 'D^n[sin(ax+b)] = a^n sin(ax+b + nπ/2); D^n[cos(ax+b)] = a^n cos(ax+b + nπ/2)',
        variables: 'a, b ∈ ℝ constants; n ∈ ℕ order of differentiation; D = d/dx.',
        conditions: 'Also D^n[e^{ax}sin(bx+c)] = (a²+b²)^{n/2} e^{ax} sin(bx+c + n tan⁻¹(b/a)).',
        handbookRef: 'Handbook pp. 3–4',
      },
    ],
  },

  jacobian: {
    topicId: 'jacobian',
    handbookStatus: 'covered',
    handbookPages: 'Handbook p. 6',
    comparisonNote:
      '2D and 3D Jacobian determinants are directly covered on Handbook p. 6. Website additionally evaluates inverse property J·J′ = 1 and point substitutions.',
    formulas: [
      {
        id: 'jac-2d',
        name: '2D Jacobian Determinant',
        category: 'definition',
        latex: String.raw`J = \frac{\partial(u,v)}{\partial(x,y)} = \begin{vmatrix} \frac{\partial u}{\partial x} & \frac{\partial u}{\partial y} \\[6pt] \frac{\partial v}{\partial x} & \frac{\partial v}{\partial y} \end{vmatrix} = \frac{\partial u}{\partial x}\frac{\partial v}{\partial y} - \frac{\partial u}{\partial y}\frac{\partial v}{\partial x}`,
        plainText: 'J = ∂(u,v)/∂(x,y) = (∂u/∂x)(∂v/∂y) − (∂u/∂y)(∂v/∂x)',
        variables: 'u(x,y), v(x,y): differentiable functions of two independent variables (x, y).',
        conditions: 'If J ≡ 0 identically, u and v are functionally dependent.',
        example: 'For x = r cos θ, y = r sin θ: ∂(x,y)/∂(r,θ) = r(cos²θ + sin²θ) = r.',
        handbookRef: 'Handbook p. 6',
      },
      {
        id: 'jac-3d',
        name: '3D Jacobian Determinant',
        category: 'definition',
        latex: String.raw`J = \frac{\partial(u,v,w)}{\partial(x,y,z)} = \begin{vmatrix} u_x & u_y & u_z \\ v_x & v_y & v_z \\ w_x & w_y & w_z \end{vmatrix}`,
        plainText: 'J = ∂(u,v,w)/∂(x,y,z) = det([[ux, uy, uz], [vx, vy, vz], [wx, wy, wz]])',
        variables: 'u, v, w: scalar functions of (x, y, z); subscript denotes partial differentiation.',
        conditions: 'Spherical transform gives J = r² sin θ; Cylindrical transform gives J = ρ.',
        example: 'For u=x+y+z, v=xy+yz+zx, w=x²+y²+z², J = 0 (since u² − 2v − w = 0).',
        handbookRef: 'Handbook p. 6',
      },
      {
        id: 'jac-inverse-chain',
        name: 'Inverse & Chain Properties of Jacobians',
        category: 'property',
        latex: String.raw`\frac{\partial(u,v)}{\partial(x,y)} \cdot \frac{\partial(x,y)}{\partial(u,v)} = 1, \qquad \frac{\partial(u,v)}{\partial(r,s)} = \frac{\partial(u,v)}{\partial(x,y)} \cdot \frac{\partial(x,y)}{\partial(r,s)}`,
        plainText: 'J · J′ = [∂(u,v)/∂(x,y)] · [∂(x,y)/∂(u,v)] = 1',
        variables: 'J and J′ are mutually inverse Jacobians of an invertible coordinate map.',
        conditions: 'Valid wherever J ≠ 0 (Inverse Function Theorem).',
        handbookRef: '1BMATS101 Solver #2',
      },
    ],
  },

  taylor: {
    topicId: 'taylor',
    handbookStatus: 'partial',
    handbookPages: 'Handbook pp. 4–5 (1-Var only)',
    comparisonNote:
      'Requires verification: Uploaded Handbook (pp. 4–5) only states 1-variable Taylor/Maclaurin series y(x). Website solver computes 2-variable expansion f(x, y) about (a, b).',
    formulas: [
      {
        id: 'taylor-2var',
        name: "Taylor's Series Expansion (2 Variables)",
        category: 'theorem',
        latex: String.raw`\begin{aligned} f(x,y) &= f(a,b) + \big[h f_x + k f_y\big]_{(a,b)} + \frac{1}{2!}\big[h^2 f_{xx} + 2hk f_{xy} + k^2 f_{yy}\big]_{(a,b)} \\ &\quad + \frac{1}{3!}\big[h^3 f_{xxx} + 3h^2k f_{xxy} + 3hk^2 f_{xyy} + k^3 f_{yyy}\big]_{(a,b)} + \cdots \end{aligned}`,
        plainText: 'f(a+h, b+k) = f(a,b) + (h fx + k fy) + (1/2!)(h²fxx + 2hk fxy + k²fyy) + (1/3!)(h³fxxx + 3h²k fxxy + 3hk² fxyy + k³fyyy) + ...',
        variables: 'h = x − a, k = y − b; partial derivatives are evaluated at the center (a, b).',
        conditions: 'f(x, y) must be infinitely differentiable (or Cⁿ⁺¹) in a neighborhood of (a, b).',
        example: 'eˣ cos y about (0,0): 1 + x + (x² − y²)/2 + (x³ − 3xy²)/6 + ⋯',
        handbookRef: '1BMATS101 Solver #3 (Not 2-var in Handbook)',
      },
      {
        id: 'taylor-maclaurin-2var',
        name: "Maclaurin's Series Expansion (2 Variables at Origin)",
        category: 'identity',
        latex: String.raw`f(x,y) = f(0,0) + \big[x f_x + y f_y\big]_{(0,0)} + \frac{1}{2!}\big[x^2 f_{xx} + 2xy f_{xy} + y^2 f_{yy}\big]_{(0,0)} + \cdots`,
        plainText: 'f(x,y) = f(0,0) + (x fx + y fy)_(0,0) + (1/2!)(x²fxx + 2xy fxy + y²fyy)_(0,0) + ...',
        variables: 'Special case of Taylor’s series centered at (a, b) = (0, 0), so h = x, k = y.',
        conditions: 'Equivalent operator notation: Σ_{m=0}^∞ (1/m!)(x ∂/∂x + y ∂/∂y)^m f |_{(0,0)}.',
        handbookRef: '1BMATS101 Solver #3',
      },
      {
        id: 'taylor-1var-hb',
        name: "1-Variable Taylor's & Maclaurin's Series (Handbook Reference)",
        category: 'identity',
        latex: String.raw`y(x) = y(a) + \frac{x-a}{1!}y'(a) + \frac{(x-a)^2}{2!}y''(a) + \cdots, \qquad y(x) = y(0) + \frac{x}{1!}y'(0) + \frac{x^2}{2!}y''(0) + \cdots`,
        plainText: 'y(x) = y(a) + ((x−a)/1!)y′(a) + ((x−a)²/2!)y″(a) + ...',
        variables: 'y(x): single-variable smooth function expanded around x = a (or x = 0 for Maclaurin).',
        conditions: 'Included from Handbook pp. 4–5 for comparison with the 2-variable 1BMATS101 form.',
        handbookRef: 'Handbook pp. 4–5',
      },
    ],
  },

  maxima: {
    topicId: 'maxima',
    handbookStatus: 'missing',
    handbookPages: 'Not in Handbook',
    comparisonNote:
      'Missing from uploaded 2002–2018 Handbook. Full 2-variable stationary point, Hessian discriminant (AC − B²), and 3D surface solver are in the 1BMATS101 website.',
    formulas: [
      {
        id: 'max-stationary',
        name: 'Stationary (Critical) Points Condition',
        category: 'definition',
        latex: String.raw`f_x(x, y) = 0 \quad \text{and} \quad f_y(x, y) = 0`,
        plainText: 'fx(x, y) = 0 and fy(x, y) = 0',
        variables: 'f_x = ∂f/∂x, f_y = ∂f/∂y: first-order partial derivatives.',
        conditions: 'Every smooth local extremum (maximum or minimum) occurs at a stationary point.',
        example: 'For f(x,y) = x³ + y³ − 3xy: 3x² − 3y = 0 and 3y² − 3x = 0 ⇒ (0,0) and (1,1).',
        handbookRef: '1BMATS101 Solver #4',
      },
      {
        id: 'max-hessian',
        name: 'Second-Derivative Discriminant (Hessian Test)',
        category: 'theorem',
        latex: String.raw`A = r = f_{xx}, \quad B = s = f_{xy}, \quad C = t = f_{yy}, \qquad D = AC - B^2 = rt - s^2`,
        plainText: 'A = r = fxx, B = s = fxy, C = t = fyy; D = AC − B² = rt − s²',
        variables: 'A, B, C evaluated at each stationary point (x₀, y₀); D is the Hessian determinant.',
        conditions:
          'D > 0 & A > 0 ⇒ Local Minimum; D > 0 & A < 0 ⇒ Local Maximum; D < 0 ⇒ Saddle Point; D = 0 ⇒ Inconclusive.',
        example: 'For x³+y³−3xy: at (1,1), A=6, B=−3, C=6 ⇒ D=27>0, A>0 (Minimum); at (0,0), D=−9<0 (Saddle).',
        handbookRef: '1BMATS101 Solver #4',
      },
    ],
  },

  /* =========================================================
     MODULE 2: VECTOR CALCULUS & COORDINATES
     ========================================================= */
  grad: {
    topicId: 'grad',
    handbookStatus: 'covered',
    handbookPages: 'Handbook p. 9',
    comparisonNote:
      'Gradient, unit surface normal, directional derivative, and angle between two surfaces match Handbook p. 9 directly.',
    formulas: [
      {
        id: 'grad-def',
        name: 'Gradient of a Scalar Field & Unit Normal',
        category: 'vector',
        latex: String.raw`\nabla \phi = \frac{\partial \phi}{\partial x}\hat{i} + \frac{\partial \phi}{\partial y}\hat{j} + \frac{\partial \phi}{\partial z}\hat{k}, \qquad \hat{n} = \frac{\nabla \phi}{|\nabla \phi|}`,
        plainText: '∇φ = (∂φ/∂x)i + (∂φ/∂y)j + (∂φ/∂z)k; n̂ = ∇φ / |∇φ|',
        variables: 'φ(x,y,z): differentiable scalar field; n̂: unit vector normal to level surface φ = c.',
        conditions: 'Requires |∇φ| ≠ 0 at the point of evaluation.',
        example: 'For φ = x² + y² + z² at (1,2,2): ∇φ = 2i + 4j + 4k, |∇φ| = 6, n̂ = (i + 2j + 2k)/3.',
        handbookRef: 'Handbook p. 9',
      },
      {
        id: 'grad-dd',
        name: 'Directional Derivative',
        category: 'vector',
        latex: String.raw`D_{\hat{a}}\phi = \nabla\phi \cdot \hat{a} = \nabla\phi \cdot \frac{\vec{a}}{|\vec{a}|}, \qquad \max\left(D_{\hat{a}}\phi\right) = |\nabla\phi|`,
        plainText: 'D_a φ = ∇φ · â = ∇φ · (a / |a|); max directional derivative = |∇φ|',
        variables: 'a: direction vector; â = a/|a| is the corresponding unit vector.',
        conditions: 'Maximum rate of increase occurs along the direction of ∇φ.',
        handbookRef: 'Handbook p. 9',
      },
      {
        id: 'grad-angle',
        name: 'Angle Between Two Surfaces',
        category: 'vector',
        latex: String.raw`\cos\theta = \frac{\nabla\phi_1 \cdot \nabla\phi_2}{|\nabla\phi_1|\,|\nabla\phi_2|}, \qquad \text{Orthogonal} \iff \nabla\phi_1 \cdot \nabla\phi_2 = 0`,
        plainText: 'cos θ = (∇φ₁ · ∇φ₂) / (|∇φ₁| |∇φ₂|); orthogonal iff ∇φ₁ · ∇φ₂ = 0',
        variables: 'φ₁(x,y,z)=c₁ and φ₂(x,y,z)=c₂: intersecting surfaces; θ: angle between normals at intersection point.',
        conditions: 'Evaluate both gradients at the common point (x₀, y₀, z₀).',
        handbookRef: 'Handbook p. 9',
      },
    ],
  },

  divcurl: {
    topicId: 'divcurl',
    handbookStatus: 'covered',
    handbookPages: 'Handbook pp. 9–10',
    comparisonNote:
      'Divergence, curl, solenoidal/irrotational tests, and 4 vector identities match Handbook pp. 9–10. Website solver also recovers scalar potential φ when ∇×F = 0.',
    formulas: [
      {
        id: 'divcurl-div',
        name: 'Divergence & Solenoidal Vector Field',
        category: 'vector',
        latex: String.raw`\operatorname{div}\vec{F} = \nabla \cdot \vec{F} = \frac{\partial F_1}{\partial x} + \frac{\partial F_2}{\partial y} + \frac{\partial F_3}{\partial z}, \qquad \text{Solenoidal} \iff \nabla \cdot \vec{F} = 0`,
        plainText: 'div F = ∇·F = ∂F₁/∂x + ∂F₂/∂y + ∂F₃/∂z; Solenoidal iff ∇·F = 0',
        variables: 'F = F₁i + F₂j + F₃k: continuously differentiable vector field.',
        conditions: 'Divergence produces a scalar field measuring net outward flux per unit volume.',
        handbookRef: 'Handbook p. 9',
      },
      {
        id: 'divcurl-curl',
        name: 'Curl, Irrotational Field & Scalar Potential',
        category: 'vector',
        latex: String.raw`\operatorname{curl}\vec{F} = \nabla \times \vec{F} = \begin{vmatrix} \hat{i} & \hat{j} & \hat{k} \\ \frac{\partial}{\partial x} & \frac{\partial}{\partial y} & \frac{\partial}{\partial z} \\ F_1 & F_2 & F_3 \end{vmatrix}, \qquad \nabla \times \vec{F} = \mathbf{0} \implies \vec{F} = \nabla\phi`,
        plainText: 'curl F = ∇×F = det([[i,j,k],[∂x,∂y,∂z],[F1,F2,F3]]); Irrotational iff ∇×F = 0 ⇒ F = ∇φ',
        variables: 'φ(x,y,z): scalar potential satisfying ∂φ/∂x = F₁, ∂φ/∂y = F₂, ∂φ/∂z = F₃.',
        conditions: 'Scalar potential exists on simply connected domains iff ∇×F = 0 identically.',
        example: 'For F = (2xy+z³)i + x²j + 3xz²k: ∇×F = 0 ⇒ φ = x²y + xz³ + C.',
        handbookRef: 'Handbook p. 9 + Website Scalar Potential',
      },
      {
        id: 'divcurl-identities',
        name: 'Standard Vector Calculus Identities',
        category: 'identity',
        latex: String.raw`\begin{gathered} \nabla \times (\nabla\phi) = \mathbf{0}, \qquad \nabla \cdot (\nabla \times \vec{F}) = 0 \\ \nabla \cdot (\phi\vec{F}) = \phi(\nabla\cdot\vec{F}) + \nabla\phi\cdot\vec{F}, \qquad \nabla \times (\phi\vec{F}) = \phi(\nabla\times\vec{F}) + \nabla\phi\times\vec{F} \end{gathered}`,
        plainText: 'curl(grad φ) = 0; div(curl F) = 0; div(φF) = φ div F + ∇φ·F; curl(φF) = φ curl F + ∇φ×F',
        variables: 'φ: twice-differentiable scalar field; F: twice-differentiable vector field.',
        conditions: 'Requires continuous second partial derivatives (Clairaut’s theorem).',
        handbookRef: 'Handbook p. 10',
      },
    ],
  },

  polar: {
    topicId: 'polar',
    handbookStatus: 'covered',
    handbookPages: 'Handbook p. 4',
    comparisonNote:
      'Angle φ between radius vector and tangent, angle of intersection, and orthogonality condition match Handbook p. 4 directly.',
    formulas: [
      {
        id: 'polar-angle',
        name: 'Angle Between Radius Vector and Tangent',
        category: 'definition',
        latex: String.raw`\tan\phi = r\,\frac{d\theta}{dr} = \frac{r}{dr/d\theta}, \qquad \cot\phi = \frac{1}{r}\frac{dr}{d\theta}`,
        plainText: 'tan φ = r / (dr/dθ) = r(dθ/dr); cot φ = (1/r)(dr/dθ)',
        variables: 'r = f(θ): polar curve; φ: angle measured from radius vector OP to tangent at P(r,θ).',
        conditions: 'Valid where r ≠ 0 and dr/dθ exists (if dr/dθ = 0, φ = π/2).',
        example: 'For cardioid r = a(1 + cos θ): dr/dθ = −a sin θ ⇒ tan φ = −cot(θ/2) ⇒ φ = π/2 + θ/2.',
        handbookRef: 'Handbook p. 4',
      },
      {
        id: 'polar-intersection',
        name: 'Angle of Intersection & Orthogonality of Two Polar Curves',
        category: 'identity',
        latex: String.raw`\begin{gathered} |\phi_1 - \phi_2| = \tan^{-1}\!\left|\frac{\tan\phi_1 - \tan\phi_2}{1 + \tan\phi_1\tan\phi_2}\right| \\ \text{Orthogonal} \iff |\phi_1 - \phi_2| = \frac{\pi}{2} \;\text{ or }\; \tan\phi_1\tan\phi_2 = -1 \end{gathered}`,
        plainText: '|φ₁ − φ₂| = tan⁻¹(|(tan φ₁ − tan φ₂)/(1 + tan φ₁ tan φ₂)|); orthogonal iff tan φ₁ tan φ₂ = −1',
        variables: 'φ₁, φ₂: tangent-radius angles of r₁(θ) and r₂(θ) evaluated at their intersection θ₀.',
        conditions: 'First solve r₁(θ) = r₂(θ) to locate intersection angle(s) θ₀.',
        handbookRef: 'Handbook p. 4',
      },
    ],
  },

  curvilinear: {
    topicId: 'curvilinear',
    handbookStatus: 'missing',
    handbookPages: 'Not in Handbook',
    comparisonNote:
      'Missing from uploaded 2002–2018 Handbook. Cylindrical, spherical, and general orthogonal curvilinear transforms & scale factors are part of 1BMATS101.',
    formulas: [
      {
        id: 'curv-cyl',
        name: 'Cylindrical Coordinates (ρ, φ, z)',
        category: 'vector',
        latex: String.raw`\begin{gathered} x = \rho\cos\phi, \quad y = \rho\sin\phi, \quad z = z \\ (h_\rho, h_\phi, h_z) = (1,\, \rho,\, 1), \qquad dV = \rho\,d\rho\,d\phi\,dz \end{gathered}`,
        plainText: 'x = ρ cos φ, y = ρ sin φ, z = z; scale factors h = (1, ρ, 1); dV = ρ dρ dφ dz',
        variables: 'ρ ≥ 0 radial distance from z-axis, φ ∈ [0, 2π) azimuth, z height.',
        conditions: 'Inverse: ρ = √(x²+y²), φ = atan2(y, x).',
        handbookRef: '1BMATS101 Solver #8',
      },
      {
        id: 'curv-sph',
        name: 'Spherical Coordinates (r, θ, φ)',
        category: 'vector',
        latex: String.raw`\begin{gathered} x = r\sin\theta\cos\phi, \quad y = r\sin\theta\sin\phi, \quad z = r\cos\theta \\ (h_r, h_\theta, h_\phi) = (1,\, r,\, r\sin\theta), \qquad dV = r^2\sin\theta\,dr\,d\theta\,d\phi \end{gathered}`,
        plainText: 'x = r sin θ cos φ, y = r sin θ sin φ, z = r cos θ; scale factors h = (1, r, r sin θ)',
        variables: 'r ≥ 0 radius, θ ∈ [0, π] polar angle from +z-axis, φ ∈ [0, 2π) azimuth.',
        conditions: 'Inverse: r = √(x²+y²+z²), θ = cos⁻¹(z/r), φ = atan2(y, x).',
        handbookRef: '1BMATS101 Solver #8',
      },
      {
        id: 'curv-ortho',
        name: 'General Scale Factors, Unit Base Vectors & Orthogonality',
        category: 'definition',
        latex: String.raw`h_i = \left|\frac{\partial \vec{r}}{\partial u_i}\right|, \qquad \hat{e}_i = \frac{1}{h_i}\frac{\partial \vec{r}}{\partial u_i}, \qquad \hat{e}_i \cdot \hat{e}_j = \delta_{ij}, \qquad F_i = \vec{F}\cdot\hat{e}_i`,
        plainText: 'h_i = |∂r/∂u_i|; e_i = (1/h_i)(∂r/∂u_i); orthogonal iff e_i · e_j = δ_ij; F_i = F · e_i',
        variables: 'r(u₁,u₂,u₃): position vector; δ_ij: Kronecker delta (1 if i=j, 0 if i≠j).',
        conditions: 'Coordinate system is orthogonal iff e_i · e_j = 0 for all i ≠ j.',
        handbookRef: '1BMATS101 Solver #8',
      },
    ],
  },

  /* =========================================================
     MODULE 3: LINEAR EQUATIONS & MATRIX THEORY
     ========================================================= */
  echelon: {
    topicId: 'echelon',
    handbookStatus: 'covered',
    handbookPages: 'Handbook p. 10',
    comparisonNote:
      'Rank via row echelon form, normal form, and matrix inverse via adjoint are covered on Handbook p. 10. Website solver also computes RREF and nullity.',
    formulas: [
      {
        id: 'ech-rank',
        name: 'Rank of a Matrix via Echelon Form (REF / RREF)',
        category: 'matrix',
        latex: String.raw`\rho(A) = \text{number of non-zero rows (pivots) in REF}(A) = \operatorname{rank}(A), \qquad \operatorname{Nullity}(A) = n - \rho(A)`,
        plainText: 'Rank ρ(A) = number of non-zero rows in Row Echelon Form (REF); Nullity = n − ρ(A)',
        variables: 'A: m × n matrix; n: number of columns; ρ(A) ≤ min(m, n).',
        conditions: 'Elementary row operations (swap, non-zero scaling, row replacement) leave ρ(A) unchanged.',
        handbookRef: 'Handbook p. 10',
      },
      {
        id: 'ech-normal',
        name: 'Normal (Canonical) Form & Matrix Inverse',
        category: 'matrix',
        latex: String.raw`P A Q = \begin{bmatrix} I_r & 0 \\ 0 & 0 \end{bmatrix}, \qquad A^{-1} = \frac{\operatorname{adj}(A)}{|A|} \;\; (|A| \neq 0)`,
        plainText: 'PAQ = [[I_r, 0], [0, 0]]; A⁻¹ = adj(A) / |A| for |A| ≠ 0',
        variables: 'r = ρ(A); I_r: r × r identity matrix; P, Q: invertible matrices of row/col operations.',
        conditions: 'Square matrix A of order n is invertible iff |A| ≠ 0 ⇔ ρ(A) = n.',
        handbookRef: 'Handbook p. 10',
      },
    ],
  },

  linsys: {
    topicId: 'linsys',
    handbookStatus: 'partial',
    handbookPages: 'Handbook p. 10 (Gauss only)',
    comparisonNote:
      'Requires verification: Handbook p. 10 briefly mentions Gauss Elimination only. 1BMATS101 solver additionally uses Rouché–Capelli rank consistency, Gauss-Jordan RREF, and Traffic Flow networks.',
    formulas: [
      {
        id: 'linsys-rouche',
        name: 'Rouché–Capelli Consistency Theorem (AX = B)',
        category: 'theorem',
        latex: String.raw`AX = B \text{ is consistent} \iff \rho(A) = \rho([A \mid B])`,
        plainText: 'AX = B is consistent iff ρ(A) = ρ([A|B])',
        variables: 'A: m × n coefficient matrix; [A | B]: augmented matrix; X: n × 1 unknown vector.',
        conditions:
          'Unique solution if ρ(A) = ρ([A|B]) = n; Infinitely many (n − r parameters) if ρ(A) = ρ([A|B]) = r < n; Inconsistent (no solution) if ρ(A) < ρ([A|B]).',
        example: 'Homogeneous AX = 0 is always consistent (trivial X = 0 always exists; non-trivial iff ρ(A) < n).',
        handbookRef: '1BMATS101 Solver #10 (Extended beyond Handbook)',
      },
      {
        id: 'linsys-methods',
        name: 'Gauss Elimination, Gauss-Jordan & Network Flow Conservation',
        category: 'matrix',
        latex: String.raw`\begin{gathered} [A \mid B] \xrightarrow{\text{Gauss}} [U \mid B'] \;\;(\text{back-sub}), \qquad [A \mid B] \xrightarrow{\text{Gauss-Jordan}} [\operatorname{RREF}(A) \mid B''] \\ \text{Traffic Flow Conservation: } \sum f_{\text{in}} = \sum f_{\text{out}} \end{gathered}`,
        plainText: 'Gauss: [A|B] → upper triangular + back-substitution; Gauss-Jordan: [A|B] → RREF; Traffic: Σ inflow = Σ outflow',
        variables: 'U: upper-triangular row-echelon matrix; f_in, f_out: traffic flows at each intersection node.',
        conditions: 'In traffic flow networks, unknown branch flows must also satisfy f_i ≥ 0.',
        handbookRef: 'Handbook p. 10 (Gauss) + 1BMATS101',
      },
    ],
  },

  eigen: {
    topicId: 'eigen',
    handbookStatus: 'covered',
    handbookPages: 'Handbook pp. 10–11',
    comparisonNote:
      'Characteristic equation, eigenvectors, diagonalization D = P⁻¹AP, and Quadratic Forms classification are all covered on Handbook pp. 10–11.',
    formulas: [
      {
        id: 'eigen-char',
        name: 'Characteristic Equation & Trace/Determinant Identities',
        category: 'matrix',
        latex: String.raw`|A - \lambda I| = 0, \qquad \lambda^3 - \operatorname{tr}(A)\lambda^2 + (M_{11}+M_{22}+M_{33})\lambda - |A| = 0`,
        plainText: '|A − λI| = 0; 3×3: λ³ − tr(A)λ² + (M₁₁+M₂₂+M₃₃)λ − |A| = 0',
        variables: 'λ: eigenvalue; tr(A) = Σ a_ii; M_ii: principal 2×2 cofactors/minors of A.',
        conditions: 'Properties: Σ λ_i = tr(A) and Π λ_i = |A| (counted with algebraic multiplicity).',
        handbookRef: 'Handbook p. 10',
      },
      {
        id: 'eigen-vec',
        name: 'Eigenvector Equation & Modal Diagonalization',
        category: 'matrix',
        latex: String.raw`(A - \lambda I)X = \mathbf{0}\;\;(X \neq \mathbf{0}), \qquad D = P^{-1} A P = \begin{bmatrix} \lambda_1 & 0 & 0 \\ 0 & \lambda_2 & 0 \\ 0 & 0 & \lambda_3 \end{bmatrix}`,
        plainText: '(A − λI)X = 0 (X ≠ 0); D = P⁻¹AP = diag(λ₁, λ₂, ..., λₙ)',
        variables: 'P = [X₁ X₂ … Xₙ]: modal matrix of linearly independent eigenvectors; D: diagonal matrix.',
        conditions: 'A is diagonalizable iff algebraic multiplicity = geometric multiplicity for every eigenvalue (guaranteed if all λ_i are distinct or A is real symmetric).',
        handbookRef: 'Handbook p. 11 (typo |A−λI|x=0 corrected to (A−λI)x=0)',
      },
      {
        id: 'eigen-quad',
        name: 'Quadratic Forms: Nature, Rank, Index & Signature',
        category: 'property',
        latex: String.raw`Q(X) = X^T A X = \lambda_1 y_1^2 + \lambda_2 y_2^2 + \dots + \lambda_n y_n^2, \qquad \text{Signature } s = p - q`,
        plainText: 'Q(X) = XᵀAX = Σ λ_i y_i²; Rank r = non-zero λ_i; Index p = positive λ_i; Signature = p − q',
        variables: 'A: real symmetric matrix; p: count of positive eigenvalues; q: count of negative eigenvalues.',
        conditions:
          'All λ_i > 0: Positive-definite; λ_i ≥ 0 (some 0): Positive semi-definite; All λ_i < 0: Negative-definite; Mixed signs: Indefinite.',
        handbookRef: 'Handbook p. 11',
      },
    ],
  },

  /* =========================================================
     MODULE 4: VECTOR SPACES (NEW IN 2025 1BMATS101)
     ========================================================= */
  subspace: {
    topicId: 'subspace',
    handbookStatus: 'missing',
    handbookPages: 'Not in Handbook',
    comparisonNote:
      'Missing from uploaded 2002–2018 Handbook. Vector Space & Subspace Axiom verifier is part of Module 4 in 1BMATS101.',
    formulas: [
      {
        id: 'sub-axioms',
        name: 'Three-Axiom Subspace Test',
        category: 'theorem',
        latex: String.raw`W \subseteq V \text{ is a subspace} \iff \begin{cases} (1)\;\mathbf{0} \in W \\ (2)\; u, v \in W \implies u + v \in W \\ (3)\; u \in W,\; k \in \mathbb{R} \implies ku \in W \end{cases}`,
        plainText: 'W ⊆ V is a subspace iff: (1) 0 ∈ W, (2) u+v ∈ W, (3) ku ∈ W for all u,v ∈ W, k ∈ ℝ',
        variables: 'V: ambient vector space (e.g., ℝⁿ or M₂ₓ₂); W: non-empty subset under test.',
        conditions: 'Equivalent one-step test: W ≠ ∅ and au + bv ∈ W for all u, v ∈ W and scalars a, b ∈ ℝ.',
        example: 'W = {(x,y,z) : x+2y−3z = 0} is a subspace; W′ = {(x,y,z) : 2x−y+z = 4} fails 0 ∈ W′.',
        handbookRef: '1BMATS101 Solver #12',
      },
      {
        id: 'sub-homog',
        name: 'Homogeneous Linear Condition Property',
        category: 'property',
        latex: String.raw`W = \{X \in \mathbb{R}^n : AX = \mathbf{0}\} \text{ is always a subspace of } \mathbb{R}^n`,
        plainText: 'W = {X ∈ ℝⁿ : AX = 0} is always a subspace of ℝⁿ',
        variables: 'A: coefficient matrix of linear homogeneous constraints.',
        conditions: 'Non-zero constant terms (AX = B ≠ 0) or nonlinear terms (xy = 0, x² + y = 0) violate closure/zero axioms.',
        handbookRef: '1BMATS101 Solver #12',
      },
    ],
  },

  linind: {
    topicId: 'linind',
    handbookStatus: 'missing',
    handbookPages: 'Not in Handbook',
    comparisonNote:
      'Missing from uploaded 2002–2018 Handbook. Linear combinations, spanning test, and linear independence are part of Module 4 in 1BMATS101.',
    formulas: [
      {
        id: 'linind-comb',
        name: 'Linear Combination & Span of Vectors',
        category: 'definition',
        latex: String.raw`w = c_1 v_1 + c_2 v_2 + \dots + c_k v_k, \qquad \operatorname{Span}(S) = \left\{\sum_{i=1}^k c_i v_i \;\middle|\; c_i \in \mathbb{R}\right\}`,
        plainText: 'w = c₁v₁ + c₂v₂ + ... + cₖvₖ; Span(S) = set of all linear combinations',
        variables: 'v₁, …, vₖ ∈ V; c₁, …, cₖ ∈ ℝ scalar weights; w ∈ Span(S) iff system [v₁ … vₖ]c = w is consistent.',
        conditions: 'Solve augmented matrix [v₁ … vₖ | w] to find scalars cᵢ.',
        handbookRef: '1BMATS101 Solver #13',
      },
      {
        id: 'linind-test',
        name: 'Linear Independence Condition & Rank Criterion',
        category: 'theorem',
        latex: String.raw`c_1 v_1 + c_2 v_2 + \dots + c_k v_k = \mathbf{0} \implies c_1 = c_2 = \dots = c_k = 0 \iff \rho\big([v_1\; v_2\; \cdots\; v_k]\big) = k`,
        plainText: 'c₁v₁ + ... + cₖvₖ = 0 ⇒ c₁ = ... = cₖ = 0 ⇔ ρ([v₁ ... vₖ]) = k',
        variables: 'k: number of vectors in ℝⁿ; ρ: rank of matrix formed by placing vectors as columns.',
        conditions: 'If k > n in ℝⁿ, vectors are always linearly dependent. For k = n square matrix, independent iff det ≠ 0.',
        handbookRef: '1BMATS101 Solver #13',
      },
    ],
  },

  basis: {
    topicId: 'basis',
    handbookStatus: 'missing',
    handbookPages: 'Not in Handbook',
    comparisonNote:
      'Missing from uploaded 2002–2018 Handbook. Basis, Dimension, Row/Col/Null Space bases, and Coordinate Vector [v]_B are in Module 4 of 1BMATS101.',
    formulas: [
      {
        id: 'basis-def',
        name: 'Basis & Dimension of a Vector Space',
        category: 'definition',
        latex: String.raw`B = \{v_1, \dots, v_n\} \text{ is a basis of } V \iff B \text{ is linearly independent and } \operatorname{Span}(B) = V, \qquad \dim(V) = n`,
        plainText: 'B = {v₁,...,vₙ} is a basis of V iff linearly independent AND Span(B) = V; dim(V) = n',
        variables: 'n = dim(V): unique number of vectors in every basis of finite-dimensional V.',
        conditions: 'Any n linearly independent vectors in an n-dimensional space automatically form a basis.',
        handbookRef: '1BMATS101 Solver #14',
      },
      {
        id: 'basis-subspaces',
        name: 'Bases for Row(A), Col(A), Null(A) & Span(S)',
        category: 'matrix',
        latex: String.raw`\dim\operatorname{Row}(A) = \dim\operatorname{Col}(A) = \rho(A), \qquad \dim\operatorname{Null}(A) = n - \rho(A)`,
        plainText: 'Row basis = non-zero rows of REF(A); Col basis = pivot cols of A; dim Null(A) = n − ρ(A)',
        variables: 'A: m × n matrix; pivot columns must be taken from the original matrix A, not REF(A).',
        conditions: 'To extract a basis of Span{v₁,…,vₖ}, place vectors as columns and keep pivot columns.',
        handbookRef: '1BMATS101 Solver #14',
      },
      {
        id: 'basis-coord',
        name: 'Coordinate Vector Relative to an Ordered Basis',
        category: 'definition',
        latex: String.raw`v = c_1 v_1 + c_2 v_2 + \dots + c_n v_n \implies [v]_B = \begin{bmatrix} c_1 \\ c_2 \\ \vdots \\ c_n \end{bmatrix} = P_B^{-1} v`,
        plainText: 'If v = c₁v₁ + ... + cₙvₙ, then [v]_B = (c₁,...,cₙ)ᵀ solving [v₁ ... vₙ]c = v',
        variables: 'B = (v₁,…,vₙ): ordered basis; P_B = [v₁ … vₙ]: change-of-basis matrix.',
        conditions: 'Coordinates [v]_B are unique for a fixed ordered basis B.',
        handbookRef: '1BMATS101 Solver #14',
      },
    ],
  },

  gram: {
    topicId: 'gram',
    handbookStatus: 'missing',
    handbookPages: 'Not in Handbook',
    comparisonNote:
      'Missing from uploaded 2002–2018 Handbook. Inner products on ℝⁿ, polynomials, matrices, and Gram-Schmidt orthonormalization are in Module 4 of 1BMATS101.',
    formulas: [
      {
        id: 'gram-ips',
        name: 'Standard Inner Products (ℝⁿ, Polynomials Pₙ, Matrices Mₘₓₙ)',
        category: 'integration',
        latex: String.raw`\begin{gathered} \langle u,v \rangle_{\mathbb{R}^n} = \sum_{i=1}^n u_i v_i, \qquad \langle f,g \rangle_{[a,b]} = \int_a^b f(t)g(t)\,dt \\ \langle A,B \rangle_F = \operatorname{tr}(B^T A) = \sum_{i,j} a_{ij} b_{ij} \end{gathered}`,
        plainText: '⟨u,v⟩ = Σ uᵢvᵢ; ⟨f,g⟩ = ∫_a^b f(t)g(t) dt; ⟨A,B⟩ = tr(BᵀA) = Σ aᵢⱼbᵢⱼ',
        variables: 'u,v ∈ ℝⁿ; f,g continuous polynomials on [a,b]; A,B ∈ M_{m×n}(ℝ).',
        conditions: 'Two elements are orthogonal iff their inner product equals 0.',
        handbookRef: '1BMATS101 Solver #15',
      },
      {
        id: 'gram-norm-cs',
        name: 'Norm, Unit Vector & Cauchy–Schwarz Inequality',
        category: 'property',
        latex: String.raw`\|u\| = \sqrt{\langle u, u \rangle}, \qquad \hat{u} = \frac{u}{\|u\|}, \qquad |\langle u, v \rangle| \le \|u\|\,\|v\|`,
        plainText: '||u|| = √⟨u, u⟩; û = u / ||u||; Cauchy–Schwarz: |⟨u, v⟩| ≤ ||u|| ||v||',
        variables: 'û: normalized unit vector (||û|| = 1) when u ≠ 0.',
        conditions: 'Equality in Cauchy–Schwarz holds iff u and v are linearly dependent.',
        handbookRef: '1BMATS101 Solver #15',
      },
      {
        id: 'gram-process',
        name: 'Gram–Schmidt Orthonormalization Process',
        category: 'theorem',
        latex: String.raw`u_1 = v_1, \qquad u_k = v_k - \sum_{j=1}^{k-1} \frac{\langle v_k, u_j \rangle}{\langle u_j, u_j \rangle}\,u_j, \qquad e_k = \frac{u_k}{\|u_k\|}`,
        plainText: 'u₁ = v₁; uₖ = vₖ − Σ [⟨vₖ,uⱼ⟩/⟨uⱼ,uⱼ⟩] uⱼ; eₖ = uₖ / ||uₖ||',
        variables: '{v₁,…,vₖ}: linearly independent input basis; {u₁,…,uₖ}: orthogonal basis; {e₁,…,eₖ}: orthonormal basis.',
        conditions: 'Fails if input vectors are linearly dependent (produces uₖ = 0).',
        example: 'From v₁=(1,1,1), v₂=(0,1,1): u₁=(1,1,1), u₂=(0,1,1) − (2/3)(1,1,1) = (−2/3, 1/3, 1/3).',
        handbookRef: '1BMATS101 Solver #15',
      },
    ],
  },

  /* =========================================================
     MODULE 5: LINEAR TRANSFORMATIONS (NEW IN 2025 1BMATS101)
     ========================================================= */
  lintrans: {
    topicId: 'lintrans',
    handbookStatus: 'missing',
    handbookPages: 'Not in Handbook',
    comparisonNote:
      'Missing from uploaded 2002–2018 Handbook. Linearity proofs, matrix wrt bases (X, Y), images, algebra, and inverse are in Module 5 of 1BMATS101.',
    formulas: [
      {
        id: 'lt-axioms',
        name: 'Linearity Axioms (Additivity & Homogeneity)',
        category: 'definition',
        latex: String.raw`T(u + v) = T(u) + T(v) \quad \text{and} \quad T(c u) = c T(u) \quad \forall\, u,v \in V,\; c \in \mathbb{R}`,
        plainText: 'T(u + v) = T(u) + T(v) and T(cu) = cT(u) [or T(au+bv) = aT(u)+bT(v)]',
        variables: 'T: V → W mapping between vector spaces; c ∈ ℝ scalar.',
        conditions: 'Necessary condition: T(0) = 0. Any constant shift (+k) or nonlinear term (x², xy, sin x) breaks linearity.',
        handbookRef: '1BMATS101 Solver #16',
      },
      {
        id: 'lt-matrix-bases',
        name: 'Matrix Representation (Standard & Relative to Bases X, Y)',
        category: 'matrix',
        latex: String.raw`\begin{gathered} A_{\text{std}} = \big[\,T(e_1)\;\; T(e_2)\;\; \cdots\;\; T(e_n)\,\big], \qquad M_T = \big[\,[T(x_1)]_Y\;\; \cdots\;\; [T(x_n)]_Y\,\big] \\ A_{\text{std}} = P_Y M_T P_X^{-1} \end{gathered}`,
        plainText: 'A_std = [T(e₁) ... T(eₙ)]; columns of M_T are [T(xⱼ)]_Y; A_std = P_Y · M_T · P_X⁻¹',
        variables: 'X = {x₁,…,xₙ}: domain basis; Y = {y₁,…,yₘ}: codomain basis; P_X, P_Y: basis-column matrices.',
        conditions: 'For any vector v, [T(v)]_Y = M_T [v]_X.',
        handbookRef: '1BMATS101 Solver #16',
      },
      {
        id: 'lt-algebra-inv',
        name: 'Algebra, Composition & Invertibility of Linear Maps',
        category: 'property',
        latex: String.raw`\begin{gathered} (T_1 \pm T_2)(v) = T_1(v) \pm T_2(v), \qquad (T_2 \circ T_1)(v) = T_2(T_1(v)) \;\leftrightarrow\; A_2 A_1 \\ T^{-1}(X) = A^{-1}X \;\;(|A| \neq 0) \end{gathered}`,
        plainText: '(T₁±T₂)(v)=T₁(v)±T₂(v); (T₂∘T₁)(v)=T₂(T₁(v)) with matrix A₂A₁; T invertible iff |A| ≠ 0',
        variables: 'A₁, A₂: standard matrices of T₁, T₂; T₂ ∘ T₁ requires codomain(T₁) = domain(T₂).',
        conditions: 'T: ℝⁿ → ℝⁿ is bijective (non-singular) iff |A| ≠ 0 ⇔ ρ(A) = n.',
        handbookRef: '1BMATS101 Solver #16',
      },
    ],
  },

  ranknullity: {
    topicId: 'ranknullity',
    handbookStatus: 'missing',
    handbookPages: 'Not in Handbook',
    comparisonNote:
      'Missing from uploaded 2002–2018 Handbook. Kernel, Range, and Rank-Nullity Theorem verification are in Module 5 of 1BMATS101.',
    formulas: [
      {
        id: 'rn-ker-range',
        name: 'Kernel (Null Space) and Range (Image Space)',
        category: 'definition',
        latex: String.raw`\operatorname{Ker}(T) = \{v \in V : T(v) = \mathbf{0}\}, \qquad \operatorname{Range}(T) = \operatorname{Span}\{T(e_1), \dots, T(e_n)\} = \operatorname{Col}(A)`,
        plainText: 'Ker(T) = {v ∈ V : T(v) = 0}; Range(T) = span{T(eᵢ)} = Col(A)',
        variables: 'T: V → W with matrix A; Ker(T) is a subspace of V, Range(T) is a subspace of W.',
        conditions: 'T is one-to-one (injective) iff Ker(T) = {0} (Nullity = 0); onto (surjective) iff Rank(T) = dim(W).',
        handbookRef: '1BMATS101 Solver #17',
      },
      {
        id: 'rn-theorem',
        name: 'Rank–Nullity Theorem',
        category: 'theorem',
        latex: String.raw`\operatorname{Rank}(T) + \operatorname{Nullity}(T) = \dim(\operatorname{Range}(T)) + \dim(\operatorname{Ker}(T)) = \dim(\text{Domain}) = n`,
        plainText: 'Rank(T) + Nullity(T) = dim(Domain) = n',
        variables: 'Rank(T) = ρ(A); Nullity(T) = n − ρ(A); n = dimension of domain V.',
        conditions: 'Holds for every linear transformation on a finite-dimensional vector space.',
        example: 'For T(x,y,z) = (x+2y−z, 2x+4y−2z, −x−2y+z): Rank = 1, Nullity = 2 ⇒ 1 + 2 = 3.',
        handbookRef: '1BMATS101 Solver #17',
      },
    ],
  },
};

export const HANDBOOK_SUPPLEMENT_GROUPS: HandbookSupplementGroup[] = [
  {
    id: 'hb-reduction-beta-gamma',
    title: 'Reduction Formulae, Multiple Integrals & Beta–Gamma Functions',
    handbookPages: 'Handbook pp. 6–7',
    note: 'Present in the uploaded VTU MATDIP Handbook (pp. 6–7) as integral foundations; not among the 17 symbolic/linear-algebra solvers in 1BMATS101.',
    formulas: [
      {
        id: 'hb-wallis-sin-cos',
        name: 'Reduction Formulae (Wallis Integrals on [0, π/2])',
        category: 'integration',
        latex: String.raw`\int_0^{\pi/2} \sin^n x\,dx = \int_0^{\pi/2} \cos^n x\,dx = \begin{cases} \dfrac{(n-1)(n-3)\cdots 1}{n(n-2)\cdots 2}\,\dfrac{\pi}{2}, & n \text{ even} \\[10pt] \dfrac{(n-1)(n-3)\cdots 2}{n(n-2)\cdots 3}\cdot 1, & n \text{ odd} \end{cases}`,
        plainText: '∫[0..π/2] cos^n x dx = [(n−1)(n−3)... / n(n−2)...] · (π/2 if n even, 1 if n odd)',
        variables: 'n ∈ ℕ positive integer; also ∫[0..π/2] sin^m x cos^n x dx uses m, n product reduction.',
        conditions: 'Factor π/2 appears only when both exponents (or n alone) are even.',
        handbookRef: 'Handbook p. 6',
      },
      {
        id: 'hb-beta-gamma',
        name: 'Gamma Function, Beta Function & Relation',
        category: 'integration',
        latex: String.raw`\Gamma(n) = \int_0^\infty e^{-x}x^{n-1}\,dx, \quad \beta(m,n) = \int_0^1 x^{m-1}(1-x)^{n-1}\,dx = \frac{\Gamma(m)\Gamma(n)}{\Gamma(m+n)}, \quad \Gamma\!\left(\tfrac{1}{2}\right) = \sqrt{\pi}`,
        plainText: 'Γ(n) = ∫[0..∞] e^(−x) x^(n−1) dx; β(m,n) = Γ(m)Γ(n)/Γ(m+n); Γ(1/2) = √π',
        variables: 'm, n > 0; for positive integer n, Γ(n) = (n − 1)! and Γ(n + 1) = n Γ(n).',
        conditions: 'Trigonometric form: β(m,n) = 2 ∫_0^{π/2} sin^{2m−1}θ cos^{2n−1}θ dθ (symmetrical in m, n).',
        handbookRef: 'Handbook pp. 6–7',
      },
      {
        id: 'hb-multiple-integrals',
        name: 'Area & Volume by Multiple Integrals',
        category: 'integration',
        latex: String.raw`A = \iint_R dx\,dy = \iint_R r\,dr\,d\theta, \qquad V = \iiint_D dx\,dy\,dz = \iint_R z\,dx\,dy`,
        plainText: 'Area A = ∬ dx dy = ∬ r dr dθ; Volume V = ∭ dx dy dz = ∬ z dx dy',
        variables: 'r dr dθ: polar area element (Jacobian J = r); R: planar region; D: 3D solid.',
        handbookRef: 'Handbook p. 6',
      },
    ],
  },
  {
    id: 'hb-complex',
    title: 'Complex Numbers & Argand Plane',
    handbookPages: 'Handbook pp. 2–3',
    note: 'Included in the uploaded MATDIP III/IV Semester Handbook (pp. 2–3); outside the 1BMATS101 Semester 1 syllabus.',
    formulas: [
      {
        id: 'hb-complex-ops',
        name: 'Polar Form, Conjugate, Modulus & Multiplicative Inverse',
        category: 'definition',
        latex: String.raw`z = a + ib = r(\cos\theta + i\sin\theta), \quad \bar{z} = a - ib, \quad |z| = \sqrt{a^2+b^2}, \quad z^{-1} = \frac{a - ib}{a^2 + b^2}`,
        plainText: 'z = a+ib = r(cos θ + i sin θ); z̄ = a−ib; |z| = √(a²+b²); z⁻¹ = (a−ib)/(a²+b²)',
        variables: 'a = Re(z), b = Im(z), i² = −1, r = |z|.',
        conditions: 'Multiplicative inverse z⁻¹ exists whenever z ≠ 0 (a² + b² ≠ 0).',
        handbookRef: 'Handbook pp. 2–3',
      },
    ],
  },
];

export function getResolvedFormulaCatalog(): ResolvedTopicFormulas[] {
  const result: ResolvedTopicFormulas[] = [];
  VTU_MODULES.forEach((mod, idx) => {
    mod.topics.forEach((topic) => {
      const spec = TOPIC_FORMULA_SPECS[topic.id];
      result.push({
        module: mod,
        moduleNumber: idx + 1,
        topic,
        availableInWebsite: true,
        handbookStatus: spec.handbookStatus,
        handbookPages: spec.handbookPages,
        comparisonNote: spec.comparisonNote,
        formulas: spec.formulas,
      });
    });
  });
  return result;
}

export function getFormulaCoverageSummary() {
  const catalog = getResolvedFormulaCatalog();
  const totalTopics = catalog.length;
  const totalTopicFormulas = catalog.reduce((sum, item) => sum + item.formulas.length, 0);
  const totalSupplementFormulas = HANDBOOK_SUPPLEMENT_GROUPS.reduce(
    (sum, g) => sum + g.formulas.length,
    0
  );
  const coveredTopics = catalog.filter((t) => t.handbookStatus === 'covered');
  const partialTopics = catalog.filter((t) => t.handbookStatus === 'partial');
  const missingTopics = catalog.filter((t) => t.handbookStatus === 'missing');

  return {
    totalTopics,
    totalTopicFormulas,
    totalSupplementFormulas,
    totalFormulas: totalTopicFormulas + totalSupplementFormulas,
    availableInWebsiteCount: catalog.filter((t) => t.availableInWebsite).length,
    coveredTopics,
    partialTopics,
    missingTopics,
  };
}
