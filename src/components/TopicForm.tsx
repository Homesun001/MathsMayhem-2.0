import type { FormValues, TopicId } from '../data/vtuData';

interface TopicFormProps {
  topicId: TopicId;
  values: FormValues;
  onChange: (key: string, value: string) => void;
  onFocusInput: (el: HTMLInputElement | HTMLTextAreaElement) => void;
}

export function TopicForm({ topicId, values, onChange, onFocusInput }: TopicFormProps) {
  const val = (key: string, fallback = '') => values[key] ?? fallback;

  const inputProps = (key: string, fallback = '') => ({
    'data-field': key,
    value: val(key, fallback),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      onChange(key, e.target.value),
    onFocus: (e: React.FocusEvent<HTMLInputElement | HTMLTextAreaElement>) => onFocusInput(e.currentTarget),
  });

  if (topicId === 'partial') {
    const mode = val('mode', 'partial');
    return (
      <div>
        <div className="row">
          <div>
            <label>Mode</label>
            <select value={mode} onChange={(e) => onChange('mode', e.target.value)}>
              <option value="partial">Partial Derivatives f(x, y)</option>
              <option value="total">Total Derivative du/dt (1-Parameter)</option>
              <option value="composite2">Composite Function ∂u/∂r, ∂u/∂s (2-Parameter)</option>
            </select>
          </div>
        </div>
        {mode === 'partial' && (
          <div>
            <label>Function f(x, y, [z]) or u(r, θ) =</label>
            <input {...inputProps('f', 'x³ + y³ + 3xy')} />
            <label>Evaluate at point (optional, e.g. 1, 2 or 1, 2, -1)</label>
            <input placeholder="e.g. 1, 2" {...inputProps('pt', '1, -1')} />
          </div>
        )}
        {mode === 'total' && (
          <div>
            <label>u(x, y, [z]) =</label>
            <input {...inputProps('u', 'x^2 + y^2')} />
            <div className="row">
              <div>
                <label>x(t) =</label>
                <input {...inputProps('xt', 'cos(t)')} />
              </div>
              <div>
                <label>y(t) =</label>
                <input {...inputProps('yt', 'sin(t)')} />
              </div>
              <div>
                <label>z(t) (optional)</label>
                <input {...inputProps('zt', '')} />
              </div>
            </div>
            <label>Evaluate at t = (optional)</label>
            <input placeholder="e.g. pi/4" {...inputProps('t0', '')} />
          </div>
        )}
        {mode === 'composite2' && (
          <div>
            <label>u(x, y, [z]) =</label>
            <input {...inputProps('u', 'x^2 + y^2')} />
            <div className="row">
              <div>
                <label>x(r, s) =</label>
                <input {...inputProps('xrs', 'r cos(s)')} />
              </div>
              <div>
                <label>y(r, s) =</label>
                <input {...inputProps('yrs', 'r sin(s)')} />
              </div>
              <div>
                <label>z(r, s) (optional)</label>
                <input {...inputProps('zrs', '')} />
              </div>
            </div>
            <label>Evaluate at (r, s) (optional, e.g. 2, pi/4)</label>
            <input {...inputProps('rs0', '')} />
          </div>
        )}
      </div>
    );
  }

  if (topicId === 'jacobian') {
    const dim = Number(val('dim', '2'));
    return (
      <div>
        <div className="row">
          <div>
            <label>Dimension</label>
            <select value={String(dim)} onChange={(e) => onChange('dim', e.target.value)}>
              <option value="2">2×2 Jacobian ∂(u,v)/∂(x,y)</option>
              <option value="3">3×3 Jacobian ∂(u,v,w)/∂(x,y,z)</option>
            </select>
          </div>
          <div>
            <label>Independent Variables (comma-separated)</label>
            <input {...inputProps('vars', dim === 3 ? 'x, y, z' : 'r, theta')} />
          </div>
        </div>
        <div className="row">
          <div>
            <label>u =</label>
            <input {...inputProps('u', 'r cos(theta)')} />
          </div>
          <div>
            <label>v =</label>
            <input {...inputProps('v', 'r sin(theta)')} />
          </div>
        </div>
        {dim === 3 && (
          <div>
            <label>w =</label>
            <input {...inputProps('w', 'x² + y² + z²')} />
          </div>
        )}
        <label>Evaluate at point (optional, e.g. 2, pi/4)</label>
        <input {...inputProps('pt', '')} />
      </div>
    );
  }

  if (topicId === 'taylor') {
    return (
      <div>
        <label>Function f(x, y) =</label>
        <input {...inputProps('f', 'exp(x)cos(y)')} />
        <div className="row">
          <div>
            <label>Expansion x₀ = a</label>
            <input {...inputProps('a', '0')} />
          </div>
          <div>
            <label>Expansion y₀ = b</label>
            <input {...inputProps('b', '0')} />
          </div>
          <div>
            <label>Degree</label>
            <select value={val('order', '3')} onChange={(e) => onChange('order', e.target.value)}>
              <option value="2">Up to 2nd Degree</option>
              <option value="3">Up to 3rd Degree</option>
            </select>
          </div>
        </div>
        <label>Approximate f at test point (optional, e.g. 0.1, 0.2)</label>
        <input {...inputProps('testPt', '')} />
      </div>
    );
  }

  if (topicId === 'maxima') {
    return (
      <div>
        <label>Function f(x, y) =</label>
        <input {...inputProps('f', 'x³ + y³ - 3xy')} />
      </div>
    );
  }

  if (topicId === 'grad') {
    const mode = val('mode', 'dir');
    return (
      <div>
        <label>Problem Type</label>
        <select value={mode} onChange={(e) => onChange('mode', e.target.value)}>
          <option value="dir">Gradient, Unit Normal &amp; Directional Derivative</option>
          <option value="angle">Angle Between Two Surfaces φ₁, φ₂</option>
        </select>
        <label>Scalar Field φ₁(x, y, z) =</label>
        <input {...inputProps('phi1', 'x²yz + 4xz²')} />
        {mode === 'dir' ? (
          <div>
            <label>Direction Vector a = (a₁, a₂, a₃)</label>
            <input {...inputProps('dir', '2, -1, -2')} />
          </div>
        ) : (
          <div>
            <label>Second Surface φ₂(x, y, z) =</label>
            <input {...inputProps('phi2', 'xyz - 2')} />
          </div>
        )}
        <label>At Point P(x, y, z)</label>
        <input {...inputProps('pt', '1, -2, -1')} />
      </div>
    );
  }

  if (topicId === 'divcurl') {
    return (
      <div>
        <div className="row">
          <div>
            <label>i-component F₁(x,y,z) =</label>
            <input {...inputProps('f1', '2xy + z³')} />
          </div>
          <div>
            <label>j-component F₂(x,y,z) =</label>
            <input {...inputProps('f2', 'x²')} />
          </div>
          <div>
            <label>k-component F₃(x,y,z) =</label>
            <input {...inputProps('f3', '3xz²')} />
          </div>
        </div>
        <label>Evaluate at Point P (optional, e.g. 1, -2, 1)</label>
        <input {...inputProps('pt', '1, -2, 1')} />
      </div>
    );
  }

  if (topicId === 'polar') {
    return (
      <div>
        <div className="row">
          <div>
            <label>Polar Curve r₁(θ) = (use theta)</label>
            <input {...inputProps('r1', '4(1 + cos(theta))')} />
          </div>
          <div>
            <label>Second Curve r₂(θ) (optional, for angle of intersection)</label>
            <input {...inputProps('r2', '4(1 - cos(theta))')} />
          </div>
        </div>
        <label>Angle θ (e.g. pi/3; leave blank with r₂ to auto-find intersection)</label>
        <input {...inputProps('theta', '')} />
      </div>
    );
  }

  if (topicId === 'curvilinear') {
    const mode = val('mode', 'cart2sph');
    const isVec = mode === 'vec2cyl' || mode === 'vec2sph';
    const isOrtho = mode === 'ortho';
    return (
      <div>
        <div className="row">
          <div>
            <label>Conversion / Coordinate System</label>
            <select value={mode} onChange={(e) => onChange('mode', e.target.value)}>
              <option value="cart2cyl">Point: Cartesian (x, y, z) → Cylindrical (ρ, φ, z)</option>
              <option value="cyl2cart">Point: Cylindrical (ρ, φ, z) → Cartesian (x, y, z)</option>
              <option value="cart2sph">Point: Cartesian (x, y, z) → Spherical (r, θ, φ)</option>
              <option value="sph2cart">Point: Spherical (r, θ, φ) → Cartesian (x, y, z)</option>
              <option value="vec2cyl">Vector Field F → Cylindrical (e_ρ, e_φ, e_z)</option>
              <option value="vec2sph">Vector Field F → Spherical (e_r, e_θ, e_φ)</option>
              <option value="ortho">Scale Factors, Base Vectors &amp; Orthogonality Proof</option>
            </select>
          </div>
          {!isOrtho && (
            <div>
              <label>Point Coordinates (optional for Vector Field modes)</label>
              <input
                placeholder="e.g. 1, 1, sqrt(2) (leave blank for symbolic)"
                {...inputProps('pt', isVec ? '' : '1, 1, sqrt(2)')}
              />
            </div>
          )}
        </div>
        {isVec && (
          <div className="row">
            <div>
              <label>F₁ (i-component)</label>
              <input {...inputProps('fx', 'z')} />
            </div>
            <div>
              <label>F₂ (j-component)</label>
              <input {...inputProps('fy', '-2x')} />
            </div>
            <div>
              <label>F₃ (k-component)</label>
              <input {...inputProps('fz', 'y')} />
            </div>
          </div>
        )}
        {isOrtho && (
          <div>
            <label>Curvilinear Coordinates (3 variables, comma-separated)</label>
            <input {...inputProps('vars', 'rho, phi, z')} />
            <div className="row">
              <div>
                <label>x(u₁, u₂, u₃) =</label>
                <input {...inputProps('xu', 'rho*cos(phi)')} />
              </div>
              <div>
                <label>y(u₁, u₂, u₃) =</label>
                <input {...inputProps('yu', 'rho*sin(phi)')} />
              </div>
              <div>
                <label>z(u₁, u₂, u₃) =</label>
                <input {...inputProps('zu', 'z')} />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (topicId === 'echelon') {
    return (
      <div>
        <label>Matrix A (one row per line; fractions like 1/2 allowed)</label>
        <textarea rows={4} {...inputProps('matrix', '1 2 -1 3\n2 4 1 7\n3 6 0 10')} />
      </div>
    );
  }

  if (topicId === 'linsys') {
    return (
      <div>
        <label>Solution Method</label>
        <select value={val('method', 'gauss-jordan')} onChange={(e) => onChange('method', e.target.value)}>
          <option value="gauss-jordan">Gauss-Jordan Method (RREF [A|B])</option>
          <option value="gauss">Gauss Elimination (REF + Back Substitution)</option>
          <option value="traffic">Traffic Flow Analysis (Gauss-Jordan + Non-Negative Bounds)</option>
          <option value="inverse">Matrix Inversion Method (X = A⁻¹B)</option>
        </select>
        <label>Linear Equations (one per line, with one &quot;=&quot; each)</label>
        <textarea
          rows={4}
          {...inputProps('equations', '2x + y + z = 10\nx + 3y + 2z = 13\nx - y + 4z = 11')}
        />
      </div>
    );
  }

  if (topicId === 'eigen') {
    return (
      <div>
        <label>Square Matrix A (2×2 or 3×3, one row per line)</label>
        <textarea rows={4} {...inputProps('matrix', '1 1 3\n1 5 1\n3 1 1')} />
      </div>
    );
  }

  if (topicId === 'subspace') {
    return (
      <div>
        <div className="row">
          <div>
            <label>Ambient Vector Space</label>
            <select value={val('dim', '3')} onChange={(e) => onChange('dim', e.target.value)}>
              <option value="2">ℝ² (x, y)</option>
              <option value="3">ℝ³ (x, y, z)</option>
              <option value="4">ℝ⁴ (x, y, z, w)</option>
              <option value="M22">M₂ₓ₂ Matrices [[a, b], [c, d]]</option>
            </select>
          </div>
        </div>
        <label>Defining Condition(s) for W (separate multiple with &quot;and&quot; or newline)</label>
        <textarea rows={2} {...inputProps('cond', 'x + 2y - 3z = 0')} />
      </div>
    );
  }

  if (topicId === 'linind') {
    return (
      <div>
        <label>Vectors (one vector per line, e.g. (1, 2, 3))</label>
        <textarea rows={4} {...inputProps('vectors', '(1, 2, 3)\n(2, -1, 1)\n(4, 3, 7)')} />
        <label>Check if target vector w is in Span (optional)</label>
        <input placeholder="e.g. (3, 1, 4)" {...inputProps('target', '')} />
      </div>
    );
  }

  if (topicId === 'basis') {
    const mode = val('mode', 'subspaces');
    return (
      <div>
        <label>Problem Type</label>
        <select value={mode} onChange={(e) => onChange('mode', e.target.value)}>
          <option value="subspaces">Basis &amp; Dimension of Row, Column &amp; Null Space (Matrix A)</option>
          <option value="spanbasis">Basis &amp; Dimension of Span&#123;v₁, v₂, …&#125; (Subset Method)</option>
          <option value="coord">Coordinate Vector [v]_B Relative to Basis B</option>
        </select>
        {mode === 'subspaces' && (
          <div>
            <label>Matrix A (one row per line)</label>
            <textarea rows={4} {...inputProps('matrix', '1 2 0 1\n2 4 1 3\n3 6 1 4')} />
          </div>
        )}
        {mode === 'spanbasis' && (
          <div>
            <label>Spanning Vectors S (one vector per line)</label>
            <textarea rows={4} {...inputProps('vectors', '(1, 2, 1, 3)\n(2, 5, -1, 4)\n(3, 7, 0, 7)')} />
          </div>
        )}
        {mode === 'coord' && (
          <div>
            <label>Ordered Basis B (one vector per line)</label>
            <textarea rows={3} {...inputProps('basis', '(1, 0, 0)\n(1, 1, 0)\n(1, 1, 1)')} />
            <label>Vector v =</label>
            <input {...inputProps('vec', '(2, -1, 4)')} />
          </div>
        )}
      </div>
    );
  }

  if (topicId === 'gram') {
    const mode = val('mode', 'gram');
    return (
      <div>
        <label>Problem Type</label>
        <select value={mode} onChange={(e) => onChange('mode', e.target.value)}>
          <option value="gram">Gram-Schmidt Orthogonal &amp; Orthonormal Basis</option>
          <option value="inner_vec">Inner Product, Norm &amp; Orthogonality in ℝⁿ</option>
          <option value="inner_poly">Polynomial Inner Product ∫ f(t)g(t) dt</option>
          <option value="inner_mat">Matrix Inner Product tr(BᵀA) &amp; Norm</option>
        </select>
        {mode === 'gram' && (
          <div>
            <label>Basis Vectors to Orthogonalize (one per line)</label>
            <textarea rows={4} {...inputProps('vectors', '(1, 1, 1)\n(0, 1, 1)\n(0, 0, 1)')} />
          </div>
        )}
        {mode === 'inner_vec' && (
          <div className="row">
            <div>
              <label>Vector u =</label>
              <input {...inputProps('uVec', '(2, -1, 3)')} />
            </div>
            <div>
              <label>Vector v =</label>
              <input {...inputProps('vVec', '(1, 5, 1)')} />
            </div>
          </div>
        )}
        {mode === 'inner_poly' && (
          <div>
            <div className="row">
              <div>
                <label>f(t) =</label>
                <input {...inputProps('polyF', 't + 2')} />
              </div>
              <div>
                <label>g(t) =</label>
                <input {...inputProps('polyG', '3t - 2')} />
              </div>
            </div>
            <div className="row">
              <div>
                <label>Lower Limit a =</label>
                <input {...inputProps('aLim', '0')} />
              </div>
              <div>
                <label>Upper Limit b =</label>
                <input {...inputProps('bLim', '1')} />
              </div>
            </div>
          </div>
        )}
        {mode === 'inner_mat' && (
          <div className="row">
            <div>
              <label>Matrix A</label>
              <textarea rows={3} {...inputProps('matA', '1 -2\n0 3')} />
            </div>
            <div>
              <label>Matrix B</label>
              <textarea rows={3} {...inputProps('matB', '2 1\n-1 0')} />
            </div>
          </div>
        )}
      </div>
    );
  }

  if (topicId === 'lintrans') {
    const mode = val('mode', 'formula');
    const showBases = mode === 'formula' || mode === 'matrix';
    return (
      <div>
        <label>Problem Mode</label>
        <select value={mode} onChange={(e) => onChange('mode', e.target.value)}>
          <option value="formula">Matrix of T (Std or Bases X, Y), Ker(T) &amp; Inverse T⁻¹</option>
          <option value="verify">Verify Whether T is a Linear Transformation (Exam Proof)</option>
          <option value="fromimages">Find T(x, y, …) from Given Basis Images T(vᵢ) = wᵢ</option>
          <option value="algebra">Algebra &amp; Composition (T₁ ± T₂, c₁T₁−c₂T₂, T₂∘T₁, T₁²)</option>
          <option value="matrix">From Matrix A (Standard or Relative to Bases X, Y)</option>
        </select>
        {(mode === 'formula' || mode === 'verify') && (
          <div>
            <label>Transformation Formula</label>
            <input {...inputProps('formula', 'T(x, y, z) = (x + 2y - z, 3x - y, 2x + y + 4z)')} />
          </div>
        )}
        {mode === 'matrix' && (
          <div>
            <label>Matrix A</label>
            <textarea rows={3} {...inputProps('matrix', '1 2 -1\n3 -1 0\n2 1 4')} />
          </div>
        )}
        {mode === 'fromimages' && (
          <div>
            <label>Basis Images (one per line, e.g. T(1, 2) = (2, 3))</label>
            <textarea rows={3} {...inputProps('images', 'T(1, 2) = (2, 3)\nT(0, 1) = (1, 4)')} />
          </div>
        )}
        {showBases && (
          <div className="row">
            <div>
              <label>Domain Basis X (optional, one vector/line)</label>
              <textarea
                rows={2}
                placeholder="Leave blank for standard basis"
                {...inputProps('basisX', '')}
              />
            </div>
            <div>
              <label>Codomain Basis Y (optional, one vector/line)</label>
              <textarea
                rows={2}
                placeholder="Leave blank for standard basis"
                {...inputProps('basisY', '')}
              />
            </div>
          </div>
        )}
        {(mode === 'formula' || mode === 'matrix' || mode === 'fromimages') && (
          <div>
            <label>Compute Image T(v) at vector v (optional)</label>
            <input placeholder="e.g. (1, -2, 3)" {...inputProps('vec', '')} />
          </div>
        )}
        {mode === 'algebra' && (
          <div>
            <label>First Transformation T₁</label>
            <input {...inputProps('t1', 'T1(x, y) = (2x - y, x + 3y)')} />
            <label>Second Transformation T₂</label>
            <input {...inputProps('t2', 'T2(x, y) = (x + y, 4x - 2y)')} />
            <div className="row">
              <div>
                <label>Scalar c₁ (for c₁·T₁)</label>
                <input {...inputProps('scalar', '3')} />
              </div>
              <div>
                <label>Scalar c₂ (for c₁T₁ − c₂T₂)</label>
                <input {...inputProps('scalar2', '2')} />
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ranknullity
  const mode = val('mode', 'formula');
  return (
    <div>
      <label>Input Type</label>
      <select value={mode} onChange={(e) => onChange('mode', e.target.value)}>
        <option value="formula">Transformation Formula T(x, y, z) = (…)</option>
        <option value="matrix">Matrix A</option>
      </select>
      {mode === 'formula' ? (
        <div>
          <label>Linear Transformation Formula</label>
          <input {...inputProps('formula', 'T(x, y, z) = (x + 2y - z, 2x + 4y - 2z, -x - 2y + z)')} />
        </div>
      ) : (
        <div>
          <label>Matrix A</label>
          <textarea rows={3} {...inputProps('matrix', '1 2 -1\n2 4 -2\n-1 -2 1')} />
        </div>
      )}
    </div>
  );
}
