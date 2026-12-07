/* Presentation content — Weeks 6–8 (CLO 2, CLO 3) */
(function () {
  const NM = window.NM, N = NM.N, F = (v, d = 6) => NM.fmt(v, d), T = (e) => NM.F.toTex(e);
  const st = (h, m) => ({ h, m });
  const C = (NM.content = NM.content || {});
  const texM = (M, d = 4) => '\\begin{bmatrix}' + M.map((r) => r.map((v) => F(Math.abs(v) < 1e-12 ? 0 : v, d)).join('&')).join('\\\\') + '\\end{bmatrix}';
  const parse = (s) => String(s).split(/[,\s]+/).map(Number).filter(isFinite);
  const sysTex = (A, b) => '\\begin{cases}' + A.map((r, i) => r.map((v, j) => (v === 0 ? '' : (v < 0 ? '-' : j ? '+' : '') + (Math.abs(v) === 1 ? '' : F(Math.abs(v), 4)) + 'x_' + (j + 1))).join('') + '=' + F(b[i], 5)).join('\\\\') + '\\end{cases}';
  const pts = (x, y) => x.map((v, i) => `(${v},\\,${y[i]})`).join(',\\ ');

  // ------------------------------------------------------------------ W6 iterative solvers
  C.iter = {
    tag: 'Solve large sparse systems by successive improvement.',
    what: 'Instead of eliminating, **iterative methods** start from a guess and repeatedly solve each equation for its diagonal unknown. Gauss–Seidel uses the newest values immediately; SOR over-relaxes the update by a factor $\\omega$ to converge even faster.',
    formula: 'x_i^{(k+1)}=\\frac{b_i-\\sum_{j<i}a_{ij}x_j^{(k+1)}-\\sum_{j>i}a_{ij}x_j^{(k)}}{a_{ii}},\\qquad x^{new}=\\omega x^{GS}+(1-\\omega)x^{old}',
    why: ['Circuit and heat-map systems have thousands of unknowns but few non-zeros per row.', 'Memory stays small — no fill-in like elimination.', 'Convergence is guaranteed for diagonally dominant matrices.'],
    app: ['Thermal map of a PCB', 'A 100×100 finite-difference grid of a circuit board gives 10 000 equations with 5 non-zeros each; Gauss–Seidel/SOR solves it with a few kilobytes of memory.'],
    method: ['Check diagonal dominance $|a_{ii}|>\\sum_{j\\ne i}|a_{ij}|$ (reorder rows if needed).', 'Start with $\\mathbf x^{(0)}=\\mathbf 0$.', 'Sweep $i=1\\dots n$, solving equation $i$ for $x_i$ (newest values for GS).', 'For SOR blend: $x_i=\\omega x_i^{GS}+(1-\\omega)x_i^{old}$.', 'Stop when the largest $\\varepsilon_a$ is below $\\varepsilon_s$.'],
    ex: ['two', 'chapra', 'mesh'],
    prob: (p) => ({ t: `Solve by **${{ jacobi: 'Jacobi', gs: 'Gauss–Seidel', sor: `SOR (ω = ${p.w})` }[p.method || 'gs']}** from $\\mathbf x^{(0)}=\\mathbf 0$ until $\\varepsilon_a<\\varepsilon_s=${F(p.tol || 1e-5, 6)}\\%$:`, m: sysTex(p.A, p.b) }),
    walk(p) {
      const m = p.method || 'gs'; const h = N.iterSolve(p.A, p.b, { method: m, w: p.w, tol: p.tol || 1e-5, maxIt: 60 });
      const s = [st(`Diagonally dominant? ${N.diagDominant(p.A) ? 'Yes — convergence is guaranteed.' : 'No — convergence is not guaranteed.'}`)];
      const n = p.A.length; s.push(st('Iteration formulas:', p.A.map((r, i) => `x_${i + 1}=\\frac{${F(p.b[i], 5)}${r.map((v, j) => (j === i || !v ? '' : `${v > 0 ? '-' : '+'}${F(Math.abs(v), 4)}x_${j + 1}`)).join('')}}{${F(r[i], 4)}}`).join(',\\quad ')));
      h.slice(1, 6).forEach((q) => s.push(st(`Sweep ${q.k}:`, q.x.map((v, i) => `x_${i + 1}=${F(v, 7)}`).join(',\\ ') + `,\\ \\varepsilon_a=${F(q.ea, 4)}\\%`)));
      const L = h[h.length - 1];
      s.push(st(L.ea < (p.tol || 1e-5) ? `Answer: $\\mathbf x\\approx(${L.x.map((v) => F(v, 7)).join(',\\ ')})$ after ${L.k} sweeps.` : 'Answer: the iterates do not settle — the method diverges for this ordering. Rearrange rows to make the matrix diagonally dominant.'));
      void n; return s;
    },
    seat: { preset: 'swap', params: { method: 'gs', A: [[10, 2, -1], [-3, -6, 2], [1, 1, 5]], b: [27, -61.5, -21.5] }, title: 'Gauss–Seidel by hand', ask: 'Perform 3 Gauss–Seidel sweeps from zero. Is the matrix diagonally dominant?' },
    hint: 'Solve row 1 for $x_1$, row 2 for $x_2$ (using the new $x_1$), row 3 for $x_3$. The exact answer is $(0.5,\\,8,\\,-6)$.',
  };

  // ------------------------------------------------------------------ W6 eigen
  C.eig = {
    tag: 'Special directions a matrix only stretches — and what they tell us.',
    what: 'An **eigenvector** keeps its direction under $A$; the **eigenvalue** is its stretch factor. They come from $\\det(A-\\lambda I)=0$ analytically, or numerically from the **power method**, which repeatedly multiplies and normalizes to find the dominant one.',
    formula: 'A\\mathbf v=\\lambda\\mathbf v,\\quad\\det(A-\\lambda I)=0,\\qquad \\mathbf y=A\\mathbf x^{(k)},\\ \\mathbf x^{(k+1)}=\\mathbf y/\\max|y_i|',
    why: ['Stability: $\\dot{\\mathbf x}=A\\mathbf x$ is stable iff every $\\text{Re}\\,\\lambda<0$.', 'Natural frequencies of structures are eigenvalues.', 'Google PageRank and PCA are power-method/eigen problems.'],
    app: ['Stability of a control loop', 'Linearizing a drone\u2019s attitude dynamics gives $\\dot{\\mathbf x}=A\\mathbf x$; one eigenvalue with positive real part means the drone flips over.'],
    method: ['Form $\\det(A-\\lambda I)=0$ and solve the characteristic polynomial (small matrices).', 'Power method: start with $\\mathbf x=(1,\\dots,1)$.', 'Multiply $\\mathbf y=A\\mathbf x$; the largest component estimates $\\lambda$.', 'Normalize $\\mathbf x=\\mathbf y/\\lambda$ and repeat until $\\lambda$ settles.', 'Inverse power on $(A-\\sigma I)^{-1}$ finds the eigenvalue nearest $\\sigma$.'],
    ex: ['sym2', 'chapra', 'close'],
    prob: (p) => ({ t: `Find the eigenvalues of $A$ and the dominant eigenvalue by the power method ($\\varepsilon_s=${F(p.tol ?? 0.001, 6)}\\%$, start from $\\mathbf x=\\mathbf 1$):`, m: 'A=' + texM(p.A, 4) }),
    walk(p) {
      const cp = N.charPoly(p.A), ev = N.eigvals(p.A); const s = [st('Characteristic polynomial:', '\\det(\\lambda I-A)=' + cp.map((c, i) => { const k = cp.length - 1 - i; return (c < 0 ? '-' : i ? '+' : '') + F(Math.abs(c), 5) + (k ? '\\lambda' + (k > 1 ? '^' + k : '') : ''); }).join('')), st('Its roots are the eigenvalues:', ev.map((z, i) => `\\lambda_${i + 1}=${Math.abs(z[1]) < 1e-9 ? F(z[0], 7) : F(z[0], 5) + (z[1] < 0 ? '-' : '+') + F(Math.abs(z[1]), 5) + 'j'}`).join(',\\ '))];
      const rows = N.powerMethod(p.A, Array(p.A.length).fill(1), { tol: p.tol ?? 0.001, maxIt: 60 });
      rows.slice(0, 4).forEach((r) => s.push(st(`Power iteration ${r.k}:`, `\\mathbf y=(${r.y.map((v) => F(v, 5)).join(',\\ ')}),\\ \\lambda\\approx${F(r.lam, 7)}`)));
      const L = rows[rows.length - 1];
      s.push(st(`Answer: dominant $\\lambda\\approx${F(L.eig, 8)}$ (${rows.length} iterations), eigenvector $\\propto(${L.xn.map((v) => F(v, 5)).join(',\\ ')})$.`));
      return s;
    },
    seat: { preset: 'sym2', params: { A: [[4, 1], [2, 3]] }, title: 'Eigenvalues of a 2×2', ask: 'Find both eigenvalues of $\\begin{bmatrix}4&1\\\\2&3\\end{bmatrix}$ analytically, then do 3 power-method iterations.' },
    hint: '$\\lambda^2-7\\lambda+10=0$ gives $\\lambda=5$ and $2$. The power method approaches 5 with ratio $2/5$ per step.',
  };

  // ------------------------------------------------------------------ W6 vibration
  C.vib = {
    tag: 'Natural frequencies and mode shapes from an eigenvalue problem.',
    what: 'A chain of masses and springs vibrates in **modes**: patterns where every mass moves at the same frequency. Substituting $\\mathbf x=\\mathbf v\\sin\\omega t$ into $M\\ddot{\\mathbf x}+K\\mathbf x=0$ gives an eigenvalue problem for $\\omega^2$.',
    formula: '(K-\\omega^2M)\\mathbf v=0\\ \\Rightarrow\\ \\det(K-\\omega^2M)=0,\\quad f=\\frac{\\omega}{2\\pi}',
    why: ['Resonance destroys hardware when an excitation matches a natural frequency.', 'Shows eigenvalues as physical, measurable quantities.', 'Same math models coupled LC circuits.'],
    app: ['PCB and hard-disk-drive vibration', 'A cooling fan at 3 000 rpm (50 Hz) must not excite a board mode near 50 Hz — engineers compute the modes before tooling.'],
    method: ['Write $M=\\text{diag}(m_i)$ and assemble $K$: $K_{ii}=k_i+k_{i+1}$, $K_{i,i+1}=-k_{i+1}$.', 'Set $\\det(K-\\omega^2M)=0$.', 'Solve for $\\omega^2$ (quadratic for 2 DOF).', 'Back-substitute each $\\omega^2$ to get the mode shape $\\mathbf v$.', 'Convert to hertz: $f=\\omega/2\\pi$.'],
    ex: ['eq2', 'uneq', 'pcb'],
    prob: (p) => ({ t: `Find the natural frequencies of the ${p.n}-mass chain with $m=(${p.m.slice(0, p.n).join(',\\ ')})$ kg and $k=(${p.k.slice(0, p.n + (p.fixedRight ? 1 : 0)).join(',\\ ')})$ N/m.` }),
    walk(p) {
      const { K, modes } = NM.w06.vibSystem(p); const s = [st('Stiffness and mass matrices:', `K=${texM(K, 5)},\\quad M=${texM(p.m.slice(0, p.n).map((m, i) => p.m.slice(0, p.n).map((_, j) => (i === j ? m : 0))), 5)}`), st('Characteristic equation:', '\\det(K-\\omega^2M)=0')];
      if (p.n === 2) { const [m1, m2] = p.m, a = m1 * m2, b = -(K[0][0] * m2 + K[1][1] * m1), c = K[0][0] * K[1][1] - K[0][1] ** 2; s.push(st('Expanding for 2 DOF gives a quadratic in $\\omega^2$:', `${F(a, 5)}\\omega^4${b < 0 ? '-' : '+'}${F(Math.abs(b), 6)}\\omega^2+${F(c, 7)}=0`)); }
      modes.forEach((md, i) => s.push(st(`Mode ${i + 1}: $\\omega_${i + 1}=${F(md.w, 6)}$ rad/s, $f_${i + 1}=${F(md.w / (2 * Math.PI), 5)}$ Hz`, `\\mathbf v_${i + 1}=(${md.shape.map((v) => F(v, 4)).join(',\\ ')})`)));
      s.push(st(`Answer: ${modes.map((md, i) => `$f_${i + 1}=${F(md.w / (2 * Math.PI), 4)}$ Hz`).join(', ')}.`));
      return s;
    },
    seat: { preset: 'eq2', params: { m: [2, 1, 1], k: [200, 100, 100, 0], fixedRight: false }, title: 'Two-mass chain, free end', ask: '$m_1=2$, $m_2=1$ kg, $k_1=200$, $k_2=100$ N/m, right end free. Find both natural frequencies and mode shapes.' },
    hint: '$K=\\begin{bmatrix}300&-100\\\\-100&100\\end{bmatrix}$. Expand $\\det(K-\\omega^2M)=2\\omega^4-500\\omega^2+20000=0$.',
  };

  // ------------------------------------------------------------------ W7 regression
  C.reg = {
    tag: 'Best-fit models for noisy measurements.',
    what: '**Least-squares regression** chooses the model parameters that minimize the sum of squared vertical errors $S_r$. Nonlinear models (exponential, power, saturation) are fitted by **linearizing** with logs or reciprocals first.',
    formula: 'a_1=\\frac{n\\sum x_iy_i-\\sum x_i\\sum y_i}{n\\sum x_i^2-(\\sum x_i)^2},\\ a_0=\\bar y-a_1\\bar x,\\quad r^2=\\frac{S_t-S_r}{S_t}',
    why: ['Real data is noisy — interpolation would chase the noise.', 'Calibration converts raw ADC counts into engineering units.', '$r^2$ and $s_{y/x}$ quantify how trustworthy the model is.'],
    app: ['Calibrating an LM35 temperature sensor', 'Fit $V=a_0+a_1T$ to measured points; firmware then computes $T=(V-a_0)/a_1$ for every ADC reading.'],
    method: ['(Nonlinear models) transform: $\\ln y$, $\\log y$ or $1/y$.', 'Tabulate $\\sum x,\\ \\sum y,\\ \\sum x^2,\\ \\sum xy$.', 'Compute slope $a_1$ and intercept $a_0$.', 'Compute $S_t$, $S_r$, $r^2$ and $s_{y/x}$.', 'Back-transform the parameters to the original model.'],
    ex: ['chapra', 'rc', 'lm35'],
    prob: (p) => ({ t: `Fit a **${{ linear: 'linear', exp: 'exponential $y=\\alpha e^{\\beta x}$', power: 'power $y=\\alpha x^{\\beta}$', sat: 'saturation-growth', poly: `degree-${p.m} polynomial` }[p.model]}** model to:`, m: pts(parse(p.xs), parse(p.ys)) }),
    walk(p) {
      const x = parse(p.xs), y = parse(p.ys), n = Math.min(x.length, y.length);
      if (p.model === 'poly') { const P = N.polyFit(x, y, p.m); return [st('Normal equations $\\sum x^{i+j}a_j=\\sum x^iy$:', texM(P.A, 5) + '\\mathbf a=' + texM(P.b.map((v) => [v]), 6)), st('Solve:', P.a.map((c, i) => `a_${i}=${F(c, 7)}`).join(',\\ ')), st(`Answer: $r^2=${F(P.r2, 6)}$, $s_{y/x}=${F(P.syx, 5)}$`)]; }
      const tr = { linear: [(v) => v, (v) => v, 'x', 'y'], exp: [(v) => v, Math.log, 'x', '\\ln y'], power: [Math.log10, Math.log10, '\\log x', '\\log y'], sat: [(v) => 1 / v, (v) => 1 / v, '1/x', '1/y'] }[p.model];
      const X = x.slice(0, n).map(tr[0]), Y = y.slice(0, n).map(tr[1]); const L = N.linReg(X, Y);
      const s = [];
      if (p.model !== 'linear') s.push(st(`Linearize with $X=${tr[2]}$, $Y=${tr[3]}$:`, `X=(${X.map((v) => F(v, 4)).join(',')}),\\ Y=(${Y.map((v) => F(v, 4)).join(',')})`));
      s.push(st('Sums:', `n=${n},\\ \\sum X=${F(L.sx, 6)},\\ \\sum Y=${F(L.sy_, 6)},\\ \\sum X^2=${F(L.sxx, 6)},\\ \\sum XY=${F(L.sxy, 6)}`));
      s.push(st('Slope and intercept:', `a_1=\\frac{${n}(${F(L.sxy, 5)})-(${F(L.sx, 5)})(${F(L.sy_, 5)})}{${n}(${F(L.sxx, 5)})-(${F(L.sx, 5)})^2}=${F(L.a1, 7)},\\quad a_0=${F(L.a0, 7)}`));
      s.push(st('Goodness of fit:', `S_t=${F(L.St, 6)},\\ S_r=${F(L.Sr, 6)},\\ r^2=${F(L.r2, 6)},\\ s_{y/x}=${F(L.syx, 5)}`));
      const back = { linear: `y=${F(L.a0, 5)}+${F(L.a1, 5)}x`, exp: `y=${F(Math.exp(L.a0), 5)}e^{${F(L.a1, 5)}x}`, power: `y=${F(10 ** L.a0, 5)}x^{${F(L.a1, 5)}}`, sat: `y=\\frac{${F(1 / L.a0, 5)}x}{${F(L.a1 / L.a0, 5)}+x}` }[p.model];
      s.push(st(`Answer: $${back}$`));
      return s;
    },
    seat: { preset: 'chapra', params: { xs: '1, 2, 3, 4, 5, 6', ys: '2.4, 4.1, 6.3, 7.9, 10.2, 11.8', model: 'linear' }, title: 'Fit a straight line', ask: 'Fill the table of $x,\\ y,\\ x^2,\\ xy$, find $a_0$, $a_1$ and $r^2$.' },
    hint: '$\\sum x=21$, $\\sum x^2=91$. The slope is close to 1.9.',
  };

  C.multireg = {
    tag: 'Fitting a response that depends on two or more inputs.',
    what: '**Multiple linear regression** fits $y=a_0+a_1x_1+a_2x_2$ by least squares. Setting the partial derivatives of $S_r$ to zero gives the **normal equations** $(Z^TZ)\\mathbf a=Z^T\\mathbf y$.',
    formula: '(Z^TZ)\\mathbf a=Z^T\\mathbf y,\\qquad Z=[\\mathbf 1\\ \\mathbf x_1\\ \\mathbf x_2]',
    why: ['Real outputs depend on several factors at once.', 'Each coefficient is the marginal effect of one input.', 'Same structure as polynomial regression — one framework.'],
    app: ['Battery life of an IoT node', 'Current draw depends on CPU clock and radio duty cycle; the fitted coefficients tell firmware engineers which knob saves more energy.'],
    method: ['Build $Z$ with a column of ones.', 'Form $Z^TZ$ and $Z^T\\mathbf y$ (sums of products).', 'Solve the 3×3 system for $a_0,a_1,a_2$.', 'Compute $r^2$ from residuals.'],
    ex: ['chapra', 'power'],
    prob: (p) => ({ t: 'Fit $y=a_0+a_1x_1+a_2x_2$ to the data:', m: `x_1=(${p.x1}),\\ x_2=(${p.x2}),\\ y=(${p.ys})` }),
    walk(p) {
      const x1 = parse(p.x1), x2 = parse(p.x2), y = parse(p.ys); const n = Math.min(x1.length, x2.length, y.length);
      const R = N.multiReg(Array.from({ length: n }, (_, i) => [x1[i], x2[i]]), y.slice(0, n));
      return [st('Normal equations:', texM(R.A, 5) + '\\begin{bmatrix}a_0\\\\a_1\\\\a_2\\end{bmatrix}=' + texM(R.b.map((v) => [v]), 6)), st('Solve (Gaussian elimination):', R.a.map((c, i) => `a_${i}=${F(c, 7)}`).join(',\\ ')), st(`Answer: $y=${F(R.a[0], 5)}+${F(R.a[1], 5)}x_1+${F(R.a[2], 5)}x_2$, $r^2=${F(R.r2, 6)}$`)];
    },
    seat: { preset: 'chapra', params: { x1: '0, 1, 2, 3, 4', x2: '1, 0, 2, 1, 3', ys: '4, 5, 10, 9, 15' }, title: 'Plane through data', ask: 'Set up and solve the normal equations.' },
    hint: 'The data fit $y=2+2x_1+2x_2$ exactly — check one point.',
  };

  // ------------------------------------------------------------------ W7 interpolation
  C.interp = {
    tag: 'A polynomial that passes exactly through tabulated points.',
    what: 'When data is exact (tables, datasheets), we want a curve **through** every point. Newton\u2019s divided differences build the polynomial one order at a time; Lagrange writes it as a weighted sum of basis polynomials. Same polynomial, two forms.',
    formula: 'f_n(x)=b_0+b_1(x-x_0)+\\dots+b_n\\prod_{j<n}(x-x_j),\\quad f_n(x)=\\sum_iL_i(x)f(x_i)',
    why: ['Reading between rows of a datasheet table.', 'Foundation of numerical differentiation and integration formulas.', 'High orders oscillate (Runge) — know when to stop.'],
    app: ['Thermistor resistance table', 'A datasheet lists R at every 10 °C; firmware needs R at 25 °C — a quadratic through 20, 30, 40 °C is far better than a straight line.'],
    method: ['Order the points (nearest to the target first is best).', 'Build the divided-difference table column by column.', 'Read the top diagonal as $b_0,b_1,\\dots$', 'Evaluate $f_n(x)$ adding one term at a time.', 'The next term estimates the error.'],
    ex: ['ln', 'therm', 'runge'],
    prob: (p) => ({ t: `Interpolate at $x=${p.xe}$ using the points:`, m: pts(parse(p.xs), parse(p.ys)) }),
    walk(p) {
      const x = parse(p.xs), y = parse(p.ys); const Tt = N.divDiff(x, y); const s = [];
      Tt.slice(1).forEach((col, j) => s.push(st(`${j + 1}${['st', 'nd', 'rd'][j] || 'th'} divided differences:`, col.map((v, i) => `f[x_{${i}}..x_{${i + j + 1}}]=${F(v, 6)}`).join(',\\ '))));
      let prod = 1, sum = 0; const terms = [];
      Tt.forEach((col, j) => { sum += col[0] * prod; terms.push(`f_{${j}}=${F(sum, 8)}`); prod *= p.xe - x[j]; });
      s.push(st(`Evaluate at $x=${p.xe}$ order by order:`, terms.join(',\\ ')));
      const tf = p.truef ? NM.F.compile(p.truef)(p.xe) : NaN;
      s.push(st(`Answer: $f(${p.xe})\\approx${F(sum, 8)}$${isFinite(tf) ? ` (true ${F(tf, 8)}, $\\varepsilon_t=${F(Math.abs((tf - sum) / tf) * 100, 4)}\\%$)` : ''}`));
      return s;
    },
    seat: { preset: 'ln', params: { xs: '1, 4, 6', ys: '0, 1.386294, 1.791759', xe: 2 }, title: 'ln 2 by quadratic interpolation', ask: 'Use the three points to estimate $\\ln2$. Compare with the true 0.693147.' },
    hint: '$b_1=(1.386294-0)/(4-1)=0.462098$; $b_2=-0.051873$.',
  };

  C.spline = {
    tag: 'Smooth piecewise curves — the cure for wiggly polynomials.',
    what: 'A **spline** joins low-order pieces between knots. Linear splines are lookup tables; **natural cubic splines** match value, slope and curvature at every knot, giving a smooth curve that never oscillates wildly.',
    formula: 's_i(x)=a_i+b_i(x-x_i)+c_i(x-x_i)^2+d_i(x-x_i)^3,\\quad h_{i-1}c_{i-1}+2(h_{i-1}+h_i)c_i+h_ic_{i+1}=3\\Big(\\tfrac{\\Delta y_i}{h_i}-\\tfrac{\\Delta y_{i-1}}{h_{i-1}}\\Big)',
    why: ['Firmware lookup tables are linear splines.', 'Cubic splines model calibration curves, gamma, motor maps smoothly.', 'They avoid Runge oscillation of high-degree polynomials.'],
    app: ['Display gamma correction', 'An LCD controller stores 8 gamma knots and interpolates the other 248 levels with a cubic spline for smooth gradients.'],
    method: ['Sort knots; compute $h_i=x_{i+1}-x_i$.', 'Set up the tridiagonal system for $c_i$ (natural: $c_0=c_n=0$).', 'Solve (Thomas algorithm).', 'Compute $b_i$ and $d_i$ from $c_i$.', 'Find the segment containing $x$ and evaluate.'],
    ex: ['chapra', 'therm', 'runge'],
    prob: (p) => ({ t: `Natural cubic spline through the knots; evaluate at $x=${p.xe}$:`, m: pts(parse(p.xs), parse(p.ys)) }),
    walk(p) {
      const x0 = parse(p.xs), y0 = parse(p.ys); const o = x0.map((_, i) => i).sort((a, b) => x0[a] - x0[b]); const x = o.map((i) => x0[i]), y = o.map((i) => y0[i]);
      const S = N.cubicSpline(x, y); const k = N.findSeg(x, p.xe); const d = p.xe - x[k];
      return [st('Interval widths:', S.h.map((h, i) => `h_${i}=${F(h, 5)}`).join(',\\ ')), st('Solve the tridiagonal system (natural ends):', S.c.map((c, i) => `c_${i}=${F(c, 6)}`).join(',\\ ')),
        st('Then $b_i$ and $d_i$:', S.b.map((b, i) => `b_${i}=${F(b, 5)},\\,d_${i}=${F(S.d[i], 5)}`).join(';\\ ')),
        st(`$x=${p.xe}$ lies in segment ${k} $[${x[k]},${x[k + 1]}]$:`, `s_${k}(${p.xe})=${F(y[k], 5)}+${F(S.b[k], 5)}(${F(d, 4)})+${F(S.c[k], 5)}(${F(d, 4)})^2+${F(S.d[k], 5)}(${F(d, 4)})^3`), st(`Answer: $s(${p.xe})=${F(S.f(p.xe), 8)}$`)];
    },
    seat: { preset: 'chapra', params: { xs: '0, 1, 2, 3', ys: '1, 3, 2, 4', xe: 1.5 }, title: 'Cubic spline through 4 knots', ask: 'Find $c_1$, $c_2$ and the spline value at $x=1.5$.' },
    hint: 'With $h=1$: $4c_1+c_2=3(-1-2)=-9$ and $c_1+4c_2=3(2+1)=9$.',
  };

  // ------------------------------------------------------------------ W8 differentiation
  C.diff = {
    tag: 'Derivatives from function values or sampled data.',
    what: '**Finite differences** replace the derivative with a slope between nearby points. Central differences cancel the first error term and are $O(h^2)$; **Richardson extrapolation** combines two step sizes to reach $O(h^4)$.',
    formula: "f'(x)\\approx\\frac{f(x+h)-f(x-h)}{2h},\\qquad D=\\frac{4D(h/2)-D(h)}{3}",
    why: ['Velocity and acceleration from position sensors.', 'Current through a capacitor: $i=C\\,dv/dt$ from sampled voltage.', 'Too-small $h$ amplifies round-off and noise.'],
    app: ['Capacitor current from a scope trace', 'An oscilloscope samples $v_C(t)$; firmware estimates $i=C\\,dv/dt$ with central differences to detect inrush current.'],
    method: ['Choose $h$ (not too small!).', 'Evaluate $f$ at the needed points.', 'Apply forward, backward or central formula.', 'Halve $h$ and repeat; Richardson: $(4D_{h/2}-D_h)/3$.', 'Compare the true error with the expected order.'],
    ex: ['chapra', 'exp', 'rc'],
    prob: (p) => ({ t: `Estimate $f'(${F(p.x, 6)})$ for $f(x)=${T(p.f)}$ with $h=${p.h}$; refine with Richardson.` }),
    walk(p) {
      const f = NM.F.compile(p.f); const ex = p.df ? NM.F.compile(p.df)(p.x) : N.fd.central4(f, p.x, 1e-3); const h = p.h, x = p.x;
      const fw = N.fd.forward(f, x, h), bw = N.fd.backward(f, x, h), c1 = N.fd.central(f, x, h), c2 = N.fd.central(f, x, h / 2), R = (4 * c2 - c1) / 3; const e = (v) => F(Math.abs((ex - v) / ex) * 100, 4);
      return [st('Function values:', `f(x-h)=${F(f(x - h), 8)},\\ f(x)=${F(f(x), 8)},\\ f(x+h)=${F(f(x + h), 8)}`), st(`Forward: ${''}`, `\\frac{f(x+h)-f(x)}{h}=${F(fw, 8)}\\ (\\varepsilon_t=${e(fw)}\\%)`), st('Backward:', `\\frac{f(x)-f(x-h)}{h}=${F(bw, 8)}\\ (\\varepsilon_t=${e(bw)}\\%)`), st('Central:', `\\frac{f(x+h)-f(x-h)}{2h}=${F(c1, 8)}\\ (\\varepsilon_t=${e(c1)}\\%)`),
        st(`Central with $h/2=${h / 2}$:`, `D(h/2)=${F(c2, 9)}`), st('Richardson extrapolation:', `D=\\frac{4(${F(c2, 8)})-${F(c1, 8)}}{3}=${F(R, 10)}\\ (\\varepsilon_t=${e(R)}\\%)`), st(`Answer: $f'(${F(x, 5)})\\approx${F(R, 9)}$ (exact ${F(ex, 9)})`)];
    },
    seat: { preset: 'chapra', params: { x: 0.5, h: 0.25 }, title: 'Derivative of the Chapra polynomial', ask: 'With $h=0.25$ compute forward, backward and central estimates of $f\'(0.5)$ and their true errors (exact $-0.9125$).' },
    hint: 'Central error should be about 4× smaller than with $h=0.5$; forward about 2× smaller.',
  };

  C.quad = {
    tag: 'Area under a curve from a handful of function values.',
    what: '**Newton–Cotes** rules replace the integrand with simple shapes: rectangles, trapezoids (straight lines) or parabolas (Simpson). Composite rules split $[a,b]$ into $n$ panels; Simpson\u2019s 1/3 rule is $O(h^4)$ and exact for cubics.',
    formula: 'I\\approx\\frac h2\\Big[f_0+2\\sum f_i+f_n\\Big],\\qquad I\\approx\\frac h3\\Big[f_0+4\\sum_{odd}f_i+2\\sum_{even}f_i+f_n\\Big]',
    why: ['Most real integrands have no antiderivative ($e^{-x^2}$).', 'Energy, charge and RMS values are integrals of measured signals.', 'Error formulas let you choose $n$ for a target accuracy.'],
    app: ['Charge delivered by a capacitor discharge', '$q=\\int i\\,dt$ of an exponential current pulse, evaluated by Simpson on a handful of samples.'],
    method: ['Choose $n$ (even for Simpson 1/3, multiple of 3 for 3/8); $h=(b-a)/n$.', 'Tabulate $x_i=a+ih$ and $f_i$.', 'Assign weights (1-2-2-…-1 or 1-4-2-4-…-1).', 'Sum weights × values and multiply by $h/2$ or $h/3$.', 'Compare with the exact value: $\\varepsilon_t$.'],
    ex: ['poly', 'gauss', 'charge'],
    prob: (p) => ({ t: `Evaluate with the **${{ lram: 'left rectangle', rram: 'right rectangle', mram: 'midpoint', trap: 'trapezoidal', simp13: "Simpson's 1/3", simp38: "Simpson's 3/8" }[p.rule]}** rule, $n=${p.n || 4}$:`, m: `I=\\int_{${F(p.a, 6)}}^{${F(p.b, 6)}}${T(p.f)}\\,dx` }),
    walk(p) {
      const f = NM.F.compile(p.f); let n = p.n || 4; if (p.rule === 'simp13' && n % 2) n++; if (p.rule === 'simp38' && n % 3) n += 3 - (n % 3);
      const h = (p.b - p.a) / n; const xs = Array.from({ length: n + 1 }, (_, i) => p.a + i * h); const w = N.weights(p.rule, n);
      const I = N.quad(f, p.a, p.b, n, p.rule); const ex = isFinite(Number(p.exact)) && p.exact !== '' ? Number(p.exact) : N.quad(f, p.a, p.b, 20000, 'simp13');
      return [st(`Panel width $h=\\frac{${F(p.b, 5)}-${F(p.a, 5)}}{${n}}=${F(h, 6)}$`), st('Function values:', xs.map((x, i) => `f_${i}=${F(f(p.rule === 'mram' ? x + h / 2 : x), 6)}`).join(',\\ ')), st('Weights:', w.join(',\\ ')),
        st('Weighted sum:', `\\sum w_if_i=${F(xs.reduce((s, x, i) => s + w[i] * f(p.rule === 'mram' ? x + h / 2 : x), 0), 8)}`), st(`Answer: $I\\approx${F(I, 9)}$ (exact ${F(ex, 9)}, $\\varepsilon_t=${F(Math.abs((ex - I) / ex) * 100, 4)}\\%$)`)];
    },
    seat: { preset: 'gauss', params: { rule: 'simp13', n: 4, a: 0, b: 1, exact: 0.746824132812 }, title: '∫₀¹ e^(−x²) dx', ask: 'Use Simpson\u2019s 1/3 rule with $n=4$, then the trapezoidal rule with $n=4$. Which is more accurate?' },
    hint: '$h=0.25$; $f_0=1,\\ f_1=0.939413,\\ f_2=0.778801,\\ f_3=0.569783,\\ f_4=0.367879$.',
  };

  C.qdata = {
    tag: 'Integrating measured samples: rate → amount.',
    what: 'Measured data comes as a table, often unevenly spaced. The **trapezoidal rule** works on any spacing; accumulating panel by panel gives the running (cumulative) integral — velocity to displacement, power to energy.',
    formula: '\\int y\\,dx\\approx\\sum_{i=1}^n\\frac{(x_i-x_{i-1})(y_i+y_{i-1})}2,\\qquad V_{rms}=\\sqrt{\\tfrac1T\\int_0^Tv^2dt}',
    why: ['Sensors give samples, not formulas.', 'Energy meters integrate power; IMUs integrate acceleration.', 'RMS values need the integral of the square.'],
    app: ['Smart energy meter', 'A smart plug samples power every 30 minutes; the trapezoidal sum over a day is the kWh on your bill.'],
    method: ['List $(x_i,y_i)$ (square $y$ first for RMS).', 'Compute each panel area $\\frac{(x_i-x_{i-1})(y_i+y_{i-1})}2$.', 'Accumulate the running total.', 'Report the total (or $\\sqrt{\\text{total}/T}$ for RMS).'],
    ex: ['power', 'vel', 'rms'],
    prob: (p) => ({ t: `Integrate the tabulated ${p.yn} over ${p.xn} to get the ${p.qn}:`, m: pts(parse(p.xs), parse(p.ys)) }),
    walk(p) {
      const x = parse(p.xs), y0 = parse(p.ys); const y = p.mode === 'rms' ? y0.map((v) => v * v) : y0; const cum = N.cumTrap(x, y); const s = [];
      if (p.mode === 'rms') s.push(st('Square every sample: $v_i^2$.'));
      x.slice(1, 7).forEach((xi, i) => s.push(st(`Panel ${i + 1}:`, `\\frac{(${xi}-${x[i]})(${F(y[i + 1], 5)}+${F(y[i], 5)})}2=${F(cum[i + 1] - cum[i], 6)},\\ \\text{running}=${F(cum[i + 1], 6)}`)));
      if (x.length > 7) s.push(st('… continue for the remaining panels.'));
      const T = cum[cum.length - 1];
      s.push(st(p.mode === 'rms' ? `Answer: $V_{rms}=\\sqrt{${F(T, 6)}/${F(x[x.length - 1] - x[0], 5)}}=${F(Math.sqrt(T / (x[x.length - 1] - x[0])), 6)}$` : `Answer: total ${p.qn} $\\approx${F(T, 7)}$`));
      return s;
    },
    seat: { preset: 'vel', params: { xs: '0, 2, 4, 6, 8, 10', ys: '0, 3, 5, 6, 4, 0' }, title: 'How far did the robot travel?', ask: 'A line-following robot\u2019s speed (m/s) is logged every 2 s. Find the distance travelled.' },
    hint: 'Six samples → five trapezoids, each $2\\times\\frac{v_i+v_{i+1}}2$.',
  };

  C.romberg = {
    tag: 'Higher accuracy for the same effort: extrapolation and optimal points.',
    what: '**Romberg integration** applies Richardson extrapolation to trapezoid results with $h, h/2, h/4,\\dots$, removing one error term per column. **Gauss–Legendre** picks optimal sample points: $n$ points integrate polynomials of degree $2n-1$ exactly.',
    formula: 'I_{j,k}=\\frac{4^{k-1}I_{j+1,k-1}-I_{j,k-1}}{4^{k-1}-1},\\qquad\\int_a^bf\\approx\\frac{b-a}2\\sum w_if\\!\\left(\\tfrac{b+a}2+\\tfrac{b-a}2x_i\\right)',
    why: ['Reaches 10+ digit accuracy from very few function evaluations.', 'Gauss quadrature is what `scipy.integrate.quad` builds on.', 'Shows the power of error-term cancellation.'],
    app: ['Expensive simulations', 'When each function evaluation is a full circuit simulation, 3-point Gauss beats 20-point trapezoid.'],
    method: ['Compute trapezoid estimates with 1, 2, 4, 8 panels.', 'Combine adjacent rows: $(4I_{fine}-I_{coarse})/3$.', 'Repeat with $16$, $64$ weights for later columns.', 'Gauss: map nodes $x_i$ to $[a,b]$, weight and sum.'],
    ex: ['poly', 'gauss', 'osc'],
    prob: (p) => ({ t: 'Evaluate by Romberg integration and by 3-point Gauss–Legendre:', m: `I=\\int_{${F(p.a, 6)}}^{${F(p.b, 6)}}${T(p.f)}\\,dx` }),
    walk(p) {
      const f = NM.F.compile(p.f); const R = N.romberg(f, p.a, p.b, Math.min(p.levels || 4, 4)); const s = [];
      R.forEach((row, k) => s.push(st(`Row ${k + 1} (${2 ** k} panels):`, row.map((v, j) => `I_{${k + 1},${j + 1}}=${F(v, 9)}`).join(',\\ '))));
      const [xs, ws] = N.GL[3]; const c1 = (p.b - p.a) / 2, c0 = (p.b + p.a) / 2;
      s.push(st('Gauss–Legendre 3-point nodes mapped to $[a,b]$:', xs.map((x, i) => `x=${F(c0 + c1 * x, 6)},\\,w=${F(ws[i], 6)}`).join(';\\ ')));
      s.push(st(`Answer: Romberg $\\approx${F(R[R.length - 1][R.length - 1], 10)}$; Gauss 3-pt $\\approx${F(N.gaussLegendre(f, p.a, p.b, 3), 10)}$`));
      return s;
    },
    seat: { preset: 'gauss', params: { a: 0, b: 1, exact: 0.746824132812 }, title: 'Romberg table for e^(−x²)', ask: 'Build the first three rows of the Romberg table on $[0,1]$.' },
    hint: '$I_{1,1}=0.683940$, $I_{2,1}=0.731370$; then $I_{2,2}=(4(0.731370)-0.683940)/3$.',
  };
})();
