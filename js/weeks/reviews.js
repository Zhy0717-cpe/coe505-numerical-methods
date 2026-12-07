/* Weeks 5, 9, 14 — Exam review workbenches + Numerical Modeling Project builder */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo, useState } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Sel, Seg, Check, Table, Plot } = NM.ui;
  const { Workbench, workbenchSheet, workbenchPython } = NM.views;
  const ri = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (r, arr) => arr[Math.floor(r() * arr.length)];
  const rd = (v, d = 6) => +v.toFixed(d);
  const kv = (S, r, pairs) => { pairs.forEach(([l, v], i) => { S.at(0, r + i, l, { cls: 'label' }); S.at(1, r + i, v, { cls: typeof v === 'string' && v.startsWith('=') ? 'out' : 'input' }); }); return r + pairs.length; };
  const B = (r) => '$B$' + (r + 1); // absolute ref to column B of 0-based row r

  // ======================= PRELIM (W1–W4) =======================
  const PRELIM = [
    { id: 'relerr', topic: 'Error analysis', make(r) {
      const [name, tv, tex] = pick(r, [['π', Math.PI, '\\pi'], ['e', Math.E, 'e'], ['√2', Math.SQRT2, '\\sqrt2'], ['√3', Math.sqrt(3), '\\sqrt3']]); const d = ri(r, 2, 4); const ap = Math.trunc(tv * 10 ** d) / 10 ** d;
      const et = Math.abs((tv - ap) / tv) * 100;
      return { label: 'true percent relative error', q: `\\text{${name} is approximated by } ${ap}.\\ \\text{Find } \\varepsilon_t\\ (\\%).`, answer: et, unit: '%', tol: 0.01,
        steps: [`E_t=${tex}-${ap}=${fmt(tv - ap, 8)}`, `\\varepsilon_t=\\left|\\frac{E_t}{${tex}}\\right|\\times100\\%=${fmt(et, 6)}\\%`, `\\text{Correct to about } ${Math.floor(2 - Math.log10(2 * et))}\\ \\text{significant figures}`],
        excel: (S, r0) => kv(S, r0, [['true', fmt(tv, 15)], ['approx', ap], ['εt (%)', `=ABS((${B(r0)}-${B(r0 + 1)})/${B(r0)})*100`]]), py: `true, approx = ${tv}, ${ap}\nprint("et % =", abs((true - approx)/true)*100)` };
    } },
    { id: 'maclaurin', topic: 'Error analysis', make(r) {
      const x = pick(r, [0.2, 0.3, 0.5, 0.8, 1]); const n = ri(r, 3, 5); let s = 0; const terms = []; for (let k = 0; k < n; k++) { const t = x ** k / [1, 1, 2, 6, 24, 120][k]; s += t; terms.push(fmt(t, 8)); }
      return { label: 'Maclaurin sum', q: `\\text{Estimate } e^{${x}} \\text{ with the first ${n} terms of its Maclaurin series.}`, answer: s, tol: 1e-6,
        steps: [`e^x\\approx\\sum_{k=0}^{${n - 1}}\\frac{x^k}{k!}`, 'terms: ' + terms.join(',\\ '), `\\text{sum}=${fmt(s, 9)},\\ \\varepsilon_t=${fmt(Math.abs((Math.exp(x) - s) / Math.exp(x)) * 100, 4)}\\%`],
        excel: (S, r0) => { S.at(0, r0, 'x', { cls: 'label' }); S.at(1, r0, x, { cls: 'input' }); for (let k = 0; k < n; k++) S.at(2 + k, r0, `=${B(r0)}^${k}/FACT(${k})`); S.at(0, r0 + 1, 'sum', { cls: 'label' }); S.at(1, r0 + 1, `=SUM(C${r0 + 1}:${NM.F.idxToCol(1 + n)}${r0 + 1})`, { cls: 'out' }); return r0 + 2; },
        py: `import math\nx, n = ${x}, ${n}\nprint(sum(x**k/math.factorial(k) for k in range(n)))` };
    } },
    { id: 'bisn', topic: 'Bracketing', make(r) {
      const a = ri(r, 0, 3), b = a + ri(r, 1, 4), E = pick(r, [0.01, 0.001, 0.0005, 0.0001]); const n = Math.ceil(Math.log2((b - a) / E));
      return { label: 'bisection iterations', q: `\\text{How many bisection iterations guarantee }|E_a|\\le ${E}\\text{ starting from }[${a},${b}]?`, answer: n, tol: 0,
        steps: [`n\\ge\\log_2\\frac{\\Delta x^0}{E_{a,d}}=\\log_2\\frac{${b - a}}{${E}}=${fmt(Math.log2((b - a) / E), 5)}`, `n=${n}`],
        excel: (S, r0) => kv(S, r0, [['a', a], ['b', b], ['Ea,d', E], ['n', `=-INT(-LN((${B(r0 + 1)}-${B(r0)})/${B(r0 + 2)})/LN(2))`]]), py: `import math\nprint(math.ceil(math.log2((${b} - ${a})/${E})))` };
    } },
    { id: 'bis3', topic: 'Bracketing', make(r) {
      const c = ri(r, 3, 20); const a = Math.floor(Math.cbrt(c)), b = a + 1; let lo = a, hi = b; const st = []; let xr;
      for (let i = 1; i <= 3; i++) { xr = (lo + hi) / 2; const fx = xr ** 3 - c; st.push(`x_{r${i}}=\\frac{${fmt(lo, 6)}+${fmt(hi, 6)}}2=${fmt(xr, 6)},\\ f(x_r)=${fmt(fx, 5)}`); if ((lo ** 3 - c) * fx < 0) hi = xr; else lo = xr; }
      return { label: 'bisection x_r after 3 iterations', q: `f(x)=x^3-${c}.\\ \\text{Bisection on }[${a},${b}]:\\ \\text{find }x_r\\text{ after 3 iterations.}`, answer: xr, tol: 1e-6, steps: st,
        excel: (S, r0) => { S.hdr(r0, 0, ['i', 'xl', 'xu', 'xr', 'f(xl)·f(xr)']); for (let i = 0; i < 3; i++) { const R = r0 + 2 + i; S.row(R - 1, 0, [i + 1, i ? `=IF(E${R - 1}<0,B${R - 1},D${R - 1})` : a, i ? `=IF(E${R - 1}<0,D${R - 1},C${R - 1})` : b, `=(B${R}+C${R})/2`, `=(B${R}^3-${c})*(D${R}^3-${c})`]); } return r0 + 5; },
        py: `f = lambda x: x**3 - ${c}\nlo, hi = ${a}, ${b}\nfor i in range(3):\n    xr = (lo + hi)/2\n    lo, hi = (lo, xr) if f(lo)*f(xr) < 0 else (xr, hi)\n    print(i + 1, xr)` };
    } },
    { id: 'fp', topic: 'Bracketing', make(r) {
      const c = ri(r, 2, 30); const a = Math.floor(Math.sqrt(c)), b = a + 1; const fa = a * a - c, fb = b * b - c; const xr = b - (fb * (a - b)) / (fa - fb);
      return { label: 'false-position step', q: `f(x)=x^2-${c}\\text{ on }[${a},${b}].\\ \\text{One false-position step: }x_r=?`, answer: xr, tol: 1e-6,
        steps: [`f(x_l)=${fa},\\ f(x_u)=${fb}`, `x_r=x_u-\\frac{f(x_u)(x_l-x_u)}{f(x_l)-f(x_u)}=${b}-\\frac{${fb}(${a - b})}{${fa}-(${fb})}=${fmt(xr, 8)}`],
        excel: (S, r0) => kv(S, r0, [['xl', a], ['xu', b], ['xr', `=${B(r0 + 1)}-(${B(r0 + 1)}^2-${c})*(${B(r0)}-${B(r0 + 1)})/((${B(r0)}^2-${c})-(${B(r0 + 1)}^2-${c}))`]]), py: `f = lambda x: x**2 - ${c}\na, b = ${a}, ${b}\nprint(b - f(b)*(a - b)/(f(a) - f(b)))` };
    } },
    { id: 'newton', topic: 'Open methods', make(r) {
      const c = ri(r, 2, 40), p = pick(r, [2, 3]); const x0 = Math.round(c ** (1 / p)) + 1; let x = x0; const st = [];
      for (let i = 0; i < 2; i++) { const xn = x - (x ** p - c) / (p * x ** (p - 1)); st.push(`x_{${i + 1}}=x_${i}-\\frac{x_${i}^${p}-${c}}{${p}x_${i}^{${p - 1}}}=${fmt(xn, 9)}`); x = xn; }
      return { label: 'Newton–Raphson x₂', q: `\\text{Use Newton–Raphson on } f(x)=x^${p}-${c},\\ x_0=${x0}.\\ \\text{Find }x_2.`, answer: x, tol: 1e-7, steps: [...st, `\\text{true root }=${fmt(c ** (1 / p), 9)}`],
        excel: (S, r0) => { S.hdr(r0, 0, ['i', 'xᵢ']); for (let i = 0; i < 3; i++) S.row(r0 + 1 + i, 0, [i, i ? `=B${r0 + 1 + i}-(B${r0 + 1 + i}^${p}-${c})/(${p}*B${r0 + 1 + i}^${p - 1})` : x0]); return r0 + 4; },
        py: `x = ${x0}\nfor i in range(2):\n    x = x - (x**${p} - ${c})/(${p}*x**${p - 1})\n    print(i + 1, x)` };
    } },
    { id: 'secant', topic: 'Open methods', make(r) {
      const x0 = rd(r() * 0.5, 2), x1 = rd(0.5 + r() * 0.5, 2); const f = (x) => Math.exp(-x) - x; const x2 = x1 - (f(x1) * (x0 - x1)) / (f(x0) - f(x1));
      return { label: 'secant step', q: `f(x)=e^{-x}-x,\\ x_{-1}=${x0},\\ x_0=${x1}.\\ \\text{One secant step: }x_1=?`, answer: x2, tol: 1e-6,
        steps: [`f(x_{-1})=${fmt(f(x0), 7)},\\ f(x_0)=${fmt(f(x1), 7)}`, `x_1=x_0-\\frac{f(x_0)(x_{-1}-x_0)}{f(x_{-1})-f(x_0)}=${fmt(x2, 8)}`],
        excel: (S, r0) => kv(S, r0, [['x₋₁', x0], ['x₀', x1], ['x₁', `=${B(r0 + 1)}-(EXP(-${B(r0 + 1)})-${B(r0 + 1)})*(${B(r0)}-${B(r0 + 1)})/((EXP(-${B(r0)})-${B(r0)})-(EXP(-${B(r0 + 1)})-${B(r0 + 1)}))`]]),
        py: `import math\nf = lambda x: math.exp(-x) - x\nx0, x1 = ${x0}, ${x1}\nprint(x1 - f(x1)*(x0 - x1)/(f(x0) - f(x1)))` };
    } },
    { id: 'det', topic: 'Linear systems', make(r) {
      const A = Array.from({ length: 3 }, () => Array.from({ length: 3 }, () => ri(r, -5, 9))); const d = N.det(A);
      return { label: 'determinant', q: `\\det\\begin{bmatrix}${A.map((x) => x.join('&')).join('\\\\')}\\end{bmatrix}=?`, answer: Math.round(d), tol: 0,
        steps: [`=${A[0][0]}(${A[1][1]}\\cdot${A[2][2]}-${A[1][2]}\\cdot${A[2][1]})-(${A[0][1]})(${A[1][0]}\\cdot${A[2][2]}-${A[1][2]}\\cdot${A[2][0]})+(${A[0][2]})(${A[1][0]}\\cdot${A[2][1]}-${A[1][1]}\\cdot${A[2][0]})`, `=${Math.round(d)}`],
        excel: (S, r0) => { A.forEach((row, i) => row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' }))); S.at(0, r0 + 3, 'MDETERM', { cls: 'label' }); S.at(1, r0 + 3, `=MDETERM(B${r0 + 1}:D${r0 + 3})`, { cls: 'out' }); return r0 + 4; },
        py: `import numpy as np\nprint(round(np.linalg.det(np.array(${JSON.stringify(A)}))))` };
    } },
    { id: 'gauss', topic: 'Linear systems', make(r) {
      const x = [ri(r, -3, 5), ri(r, -3, 5), ri(r, -3, 5)]; let A; do { A = Array.from({ length: 3 }, (_, i) => Array.from({ length: 3 }, (_, j) => (i === j ? ri(r, 4, 9) : ri(r, -3, 3)))); } while (Math.abs(N.det(A)) < 1);
      const b = N.matVec(A, x); const k = ri(r, 0, 2);
      const sys = A.map((row, i) => row.map((v, j) => `${v}x_${j + 1}`).join('+').replace(/\+-/g, '-') + '=' + b[i]).join('\\\\');
      return { label: 'Gaussian elimination', q: `\\text{Solve by Gaussian elimination and give }x_${k + 1}:\\ \\begin{cases}${sys}\\end{cases}`, answer: x[k], tol: 1e-6,
        steps: [...N.gaussSteps(A, b, { pivot: true }).slice(1, -3).map((s) => '\\text{' + s.desc.replace(/←/g, '\\leftarrow ').replace(/↔/g, '\\leftrightarrow ').replace(/−/g, '-').replace(/[^\x20-\x7e\\]/g, '') + '}'), `\\mathbf{x}=(${x.join(',\\ ')})`],
        excel: (S, r0) => { A.forEach((row, i) => { row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' })); S.at(5, r0 + i, b[i], { cls: 'input' }); S.at(6, r0 + i, `=INDEX(MMULT(MINVERSE(B${r0 + 1}:D${r0 + 3}),F${r0 + 1}:F${r0 + 3}),${i + 1},1)`, { cls: 'out' }); }); return r0 + 4; },
        py: `import numpy as np\nprint(np.linalg.solve(np.array(${JSON.stringify(A)}, float), np.array(${JSON.stringify(b)}, float)))` };
    } },
    { id: 'cond', topic: 'Linear systems', make(r) {
      const A = [[ri(r, 1, 9), ri(r, 1, 9)], [ri(r, 1, 9), ri(r, 1, 9)]]; if (Math.abs(N.det(A)) < 1) A[1][1] += 3; const Ai = N.inv(A); const c = N.cond(A);
      return { label: 'condition number (∞-norm)', q: `\\text{cond}_\\infty\\begin{bmatrix}${A[0].join('&')}\\\\${A[1].join('&')}\\end{bmatrix}=?`, answer: c, tol: 1e-4,
        steps: [`\\|A\\|_\\infty=${N.matNorm(A)}`, `A^{-1}=\\begin{bmatrix}${Ai.map((x) => x.map((v) => fmt(v, 5)).join('&')).join('\\\\')}\\end{bmatrix},\\ \\|A^{-1}\\|_\\infty=${fmt(N.matNorm(Ai), 6)}`, `\\text{cond}=${fmt(c, 6)}`],
        excel: (S, r0) => { A.forEach((row, i) => row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' }))); S.at(0, r0 + 2, 'cond∞', { cls: 'label' }); S.at(1, r0 + 2, `=MAX(SUM(ABS(B${r0 + 1}:C${r0 + 1})),SUM(ABS(B${r0 + 2}:C${r0 + 2})))*MAX(ABS(INDEX(MINVERSE(B${r0 + 1}:C${r0 + 2}),1,1))+ABS(INDEX(MINVERSE(B${r0 + 1}:C${r0 + 2}),1,2)),ABS(INDEX(MINVERSE(B${r0 + 1}:C${r0 + 2}),2,1))+ABS(INDEX(MINVERSE(B${r0 + 1}:C${r0 + 2}),2,2)))`, { cls: 'out' }); return r0 + 3; },
        py: `import numpy as np\nprint(np.linalg.cond(np.array(${JSON.stringify(A)}, float), np.inf))` };
    } },
  ];

  // ======================= MIDTERM (W6–W8) =======================
  const MIDTERM = [
    { id: 'gs', topic: 'Iterative methods', make(r) {
      const A = [[ri(r, 8, 12), ri(r, -2, 2), ri(r, -2, 2)], [ri(r, -2, 2), ri(r, 8, 12), ri(r, -2, 2)], [ri(r, -2, 2), ri(r, -2, 2), ri(r, 8, 12)]]; const b = [ri(r, 5, 30), ri(r, -20, 20), ri(r, 5, 40)];
      const h = N.iterSolve(A, b, { method: 'gs', maxIt: 2, tol: 0 }); const x = h[2].x;
      return { label: 'Gauss–Seidel 2 iterations', q: `\\text{Gauss–Seidel from }\\mathbf{x}^{(0)}=\\mathbf 0\\text{, 2 iterations. Give }x_1^{(2)}.\\ A=\\begin{bmatrix}${A.map((q) => q.join('&')).join('\\\\')}\\end{bmatrix},\\ \\mathbf b=(${b.join(',')})`, answer: x[0], tol: 1e-6,
        steps: [`\\mathbf{x}^{(1)}=(${h[1].x.map((v) => fmt(v, 6)).join(',\\ ')})`, `\\mathbf{x}^{(2)}=(${x.map((v) => fmt(v, 6)).join(',\\ ')})`],
        excel: (S, r0) => { A.forEach((row, i) => { row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' })); S.at(4, r0 + i, b[i], { cls: 'input' }); }); const a = (i, j) => `$${'BCD'[j]}$${r0 + 1 + i}`, bb = (i) => `$E$${r0 + 1 + i}`; S.hdr(r0 + 3, 0, ['k', 'x1', 'x2', 'x3']); for (let k = 0; k <= 2; k++) { const R = r0 + 5 + k; S.row(R - 1, 0, [k, ...[0, 1, 2].map((i) => (k === 0 ? 0 : `=(${bb(i)}${[0, 1, 2].filter((j) => j !== i).map((j) => `-${a(i, j)}*${'BCD'[j]}${j < i ? R : R - 1}`).join('')})/${a(i, i)}`))]); } return r0 + 8; },
        py: `import numpy as np\nA = np.array(${JSON.stringify(A)}, float); b = np.array(${JSON.stringify(b)}, float); x = np.zeros(3)\nfor k in range(2):\n    for i in range(3):\n        x[i] = (b[i] - A[i] @ x + A[i, i]*x[i]) / A[i, i]\n    print(k + 1, x)` };
    } },
    { id: 'eig2', topic: 'Eigenvalues', make(r) {
      const a = ri(r, 1, 8), b = ri(r, 1, 4), d = ri(r, 1, 8); const tr = a + d, det = a * d - b * b; const l = (tr + Math.sqrt(tr * tr - 4 * det)) / 2;
      return { label: 'largest eigenvalue', q: `\\text{Largest eigenvalue of }\\begin{bmatrix}${a}&${b}\\\\${b}&${d}\\end{bmatrix}`, answer: l, tol: 1e-6,
        steps: [`\\det(A-\\lambda I)=\\lambda^2-${tr}\\lambda+${det}=0`, `\\lambda=\\frac{${tr}\\pm\\sqrt{${tr}^2-4(${det})}}{2}`, `\\lambda_{max}=${fmt(l, 8)}`],
        excel: (S, r0) => kv(S, r0, [['a', a], ['b', b], ['d', d], ['λmax', `=((${B(r0)}+${B(r0 + 2)})+SQRT((${B(r0)}+${B(r0 + 2)})^2-4*(${B(r0)}*${B(r0 + 2)}-${B(r0 + 1)}^2)))/2`]]), py: `import numpy as np\nprint(max(np.linalg.eigvalsh([[${a}, ${b}], [${b}, ${d}]])))` };
    } },
    { id: 'power', topic: 'Eigenvalues', make(r) {
      const A = [[ri(r, 2, 6), 1, 0], [1, ri(r, 2, 6), 1], [0, 1, ri(r, 2, 6)]]; const rows = N.powerMethod(A, [1, 1, 1], { maxIt: 3, tol: 0 }); const lam = rows[2].lam;
      return { label: 'power method λ after 3 iterations', q: `\\text{Power method on }\\begin{bmatrix}${A.map((q) => q.join('&')).join('\\\\')}\\end{bmatrix},\\ \\mathbf x_0=(1,1,1).\\ \\lambda\\text{ after 3 iterations?}`, answer: lam, tol: 1e-6,
        steps: rows.slice(0, 3).map((q) => `\\mathbf y=(${q.y.map((v) => fmt(v, 5)).join(',')}),\\ \\lambda=${fmt(q.lam, 6)}`),
        excel: (S, r0) => { A.forEach((row, i) => row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' }))); S.hdr(r0 + 3, 0, ['k', 'x1', 'x2', 'x3', 'λ']); for (let k = 0; k < 4; k++) { const R = r0 + 5 + k; const y = (i) => `($B$${r0 + 1 + i}*B${R - 1}+$C$${r0 + 1 + i}*C${R - 1}+$D$${r0 + 1 + i}*D${R - 1})`; S.row(R - 1, 0, [k, ...(k === 0 ? [1, 1, 1, ''] : [`=${y(0)}/E${R}`, `=${y(1)}/E${R}`, `=${y(2)}/E${R}`, `=MAX(${y(0)},${y(1)},${y(2)})`])]); } return r0 + 9; },
        py: `import numpy as np\nA = np.array(${JSON.stringify(A)}, float); x = np.ones(3)\nfor k in range(3):\n    y = A @ x; lam = y[np.argmax(abs(y))]; x = y/lam\n    print(k + 1, lam)` };
    } },
    { id: 'linreg', topic: 'Regression', make(r) {
      const m = rd(0.5 + r() * 3, 1), c = ri(r, -3, 5); const x = [1, 2, 3, 4, 5]; const y = x.map((v) => rd(m * v + c + (r() - 0.5) * 2, 1)); const L = N.linReg(x, y);
      return { label: 'least-squares slope', q: `\\text{Least-squares line through }(x,y)=${x.map((v, i) => `(${v},${y[i]})`).join(',')}.\\ \\text{Find the slope }a_1.`, answer: L.a1, tol: 1e-6,
        steps: [`n=5,\\ \\sum x=${L.sx},\\ \\sum y=${fmt(L.sy_, 6)},\\ \\sum x^2=${L.sxx},\\ \\sum xy=${fmt(L.sxy, 6)}`, `a_1=\\frac{n\\sum xy-\\sum x\\sum y}{n\\sum x^2-(\\sum x)^2}=${fmt(L.a1, 8)}`, `a_0=${fmt(L.a0, 8)},\\ r^2=${fmt(L.r2, 6)}`],
        excel: (S, r0) => { x.forEach((v, i) => { S.at(1 + i, r0, v, { cls: 'input' }); S.at(1 + i, r0 + 1, y[i], { cls: 'input' }); }); S.at(0, r0, 'x', { cls: 'label' }); S.at(0, r0 + 1, 'y', { cls: 'label' }); S.at(0, r0 + 2, 'SLOPE', { cls: 'label' }); S.at(1, r0 + 2, `=SLOPE(B${r0 + 2}:F${r0 + 2},B${r0 + 1}:F${r0 + 1})`, { cls: 'out' }); return r0 + 3; },
        py: `import numpy as np\nprint(np.polyfit(${JSON.stringify(x)}, ${JSON.stringify(y)}, 1))` };
    } },
    { id: 'interp', topic: 'Interpolation', make(r) {
      const x = [ri(r, 0, 2)]; x.push(x[0] + ri(r, 1, 2)); x.push(x[1] + ri(r, 1, 2)); const f = pick(r, [['\\ln', Math.log, 1], ['\\sqrt{\\ }', Math.sqrt, 0]]); const xs = x.map((v) => v + f[2]); const ys = xs.map((v) => rd(f[1](v), 6)); const xe = rd(xs[0] + (xs[2] - xs[0]) * (0.3 + r() * 0.4), 2);
      const T = N.divDiff(xs, ys); const v = N.newtonEval(xs, T, xe);
      return { label: 'quadratic interpolation', q: `\\text{Quadratic interpolation through }${xs.map((q, i) => `(${q},${ys[i]})`).join(',')}\\text{ at }x=${xe}`, answer: v, tol: 1e-6,
        steps: [`b_0=${fmt(T[0][0], 7)},\\ b_1=${fmt(T[1][0], 7)},\\ b_2=${fmt(T[2][0], 7)}`, `f_2(${xe})=b_0+b_1(x-${xs[0]})+b_2(x-${xs[0]})(x-${xs[1]})=${fmt(v, 8)}`],
        excel: (S, r0) => { xs.forEach((q, i) => { S.at(1, r0 + i, q, { cls: 'input' }); S.at(2, r0 + i, ys[i], { cls: 'input' }); }); S.at(0, r0 + 3, 'x', { cls: 'label' }); S.at(1, r0 + 3, xe, { cls: 'input' }); const Lg = (i) => [0, 1, 2].filter((j) => j !== i).map((j) => `($B$${r0 + 4}-B${r0 + 1 + j})/(B${r0 + 1 + i}-B${r0 + 1 + j})`).join('*'); S.at(0, r0 + 4, 'Lagrange f₂(x)', { cls: 'label' }); S.at(1, r0 + 4, '=' + [0, 1, 2].map((i) => `C${r0 + 1 + i}*${Lg(i)}`).join('+'), { cls: 'out' }); return r0 + 5; },
        py: `from scipy.interpolate import lagrange\nprint(lagrange(${JSON.stringify(xs)}, ${JSON.stringify(ys)})(${xe}))` };
    } },
    { id: 'cdiff', topic: 'Differentiation', make(r) {
      const [ft, f, xl] = pick(r, [['e^{x}', Math.exp, (x) => `EXP(${x})`], ['\\sin x', Math.sin, (x) => `SIN(${x})`], ['x^3', (x) => x ** 3, (x) => `${x}^3`], ['\\ln x', Math.log, (x) => `LN(${x})`]]); const x = rd(1 + r(), 2), h = pick(r, [0.1, 0.05, 0.2]); const D = (f(x + h) - f(x - h)) / (2 * h);
      return { label: 'central difference', q: `\\text{Central difference }O(h^2)\\text{ estimate of }f'(${x})\\text{ for }f=${ft},\\ h=${h}`, answer: D, tol: 1e-6,
        steps: [`f(x+h)=${fmt(f(x + h), 8)},\\ f(x-h)=${fmt(f(x - h), 8)}`, `f'\\approx\\frac{f(x+h)-f(x-h)}{2h}=${fmt(D, 8)}`],
        excel: (S, r0) => kv(S, r0, [['x', x], ['h', h], ["f'(x) ≈", `=(${xl(`(${B(r0)}+${B(r0 + 1)})`)}-${xl(`(${B(r0)}-${B(r0 + 1)})`)})/(2*${B(r0 + 1)})`]]), py: `import numpy as np\nf = lambda x: ${NM.F.toPython(xl('x'))}\nx, h = ${x}, ${h}\nprint((f(x + h) - f(x - h))/(2*h))` };
    } },
    { id: 'trap', topic: 'Integration', make(r) {
      const rule = pick(r, ['trap', 'simp13']); const [ft, fx, xl] = pick(r, [['e^{-x^2}', 'EXP(-x^2)'], ['\\frac{1}{1+x^2}', '1/(1+x^2)'], ['x\\,e^{x}', 'x*EXP(x)'], ['\\sqrt{1+x^3}', 'SQRT(1+x^3)']].map((q) => [q[0], NM.F.compile(q[1]), q[1]])); const b = pick(r, [1, 2]); const I = N.quad(fx, 0, b, 4, rule);
      return { label: (rule === 'trap' ? 'trapezoidal' : 'Simpson 1/3') + ' n = 4', q: `\\int_0^{${b}}${ft}\\,dx\\text{ by the composite ${rule === 'trap' ? 'trapezoidal rule' : "Simpson's 1/3 rule"}, } n=4`, answer: I, tol: 1e-6,
        steps: [`h=${b / 4},\\ f_i=${[0, 1, 2, 3, 4].map((i) => fmt(fx((i * b) / 4), 6)).join(',\\ ')}`, rule === 'trap' ? `I\\approx\\frac h2[f_0+2(f_1+f_2+f_3)+f_4]=${fmt(I, 8)}` : `I\\approx\\frac h3[f_0+4f_1+2f_2+4f_3+f_4]=${fmt(I, 8)}`],
        excel: (S, r0) => { const w = rule === 'trap' ? [1, 2, 2, 2, 1] : [1, 4, 2, 4, 1]; S.hdr(r0, 0, ['i', 'x', 'f', 'w']); for (let i = 0; i <= 4; i++) S.row(r0 + 1 + i, 0, [i, (i * b) / 4, '=' + NM.F.toExcel(xl, { x: `B${r0 + 2 + i}` }), w[i]]); S.at(0, r0 + 6, 'I', { cls: 'label' }); S.at(1, r0 + 6, `=${b / 4}/${rule === 'trap' ? 2 : 3}*SUMPRODUCT(C${r0 + 2}:C${r0 + 6},D${r0 + 2}:D${r0 + 6})`, { cls: 'out' }); return r0 + 7; },
        py: `import numpy as np\nfrom scipy import integrate\nx = np.linspace(0, ${b}, 5); f = ${NM.F.toPython(xl)}\nprint(${rule === 'trap' ? 'integrate.trapezoid(f, x)' : 'integrate.simpson(f, x=x)'})` };
    } },
  ];

  // ======================= FINAL (W10–W13) =======================
  const FINAL = [
    { id: 'invlap', topic: 'Laplace', make(r) {
      const a = ri(r, 1, 4), b = a + ri(r, 1, 4), A = ri(r, 1, 9), t = pick(r, [0.5, 1, 2]); const c1 = A / (b - a), c2 = -A / (b - a); const v = c1 * Math.exp(-a * t) + c2 * Math.exp(-b * t);
      return { label: 'inverse Laplace by partial fractions', q: `F(s)=\\frac{${A}}{(s+${a})(s+${b})}.\\ \\text{Find } f(${t}).`, answer: v, tol: 1e-6,
        steps: [`\\frac{${A}}{(s+${a})(s+${b})}=\\frac{${fmt(c1, 5)}}{s+${a}}+\\frac{${fmt(c2, 5)}}{s+${b}}`, `f(t)=${fmt(c1, 5)}e^{-${a}t}${c2 < 0 ? '-' : '+'}${fmt(Math.abs(c2), 5)}e^{-${b}t}`, `f(${t})=${fmt(v, 8)}`],
        excel: (S, r0) => kv(S, r0, [['A', A], ['a', a], ['b', b], ['t', t], ['f(t)', `=${B(r0)}/(${B(r0 + 2)}-${B(r0 + 1)})*(EXP(-${B(r0 + 1)}*${B(r0 + 3)})-EXP(-${B(r0 + 2)}*${B(r0 + 3)}))`]]),
        py: `import sympy as sp\ns, t = sp.symbols('s t', positive=True)\nf = sp.inverse_laplace_transform(${A}/((s + ${a})*(s + ${b})), s, t)\nprint(f, '->', float(f.subs(t, ${t})))` };
    } },
    { id: 'rc', topic: 'Laplace', make(r) {
      const R = pick(r, [1000, 2200, 4700, 10000]), Cc = pick(r, [10e-6, 47e-6, 100e-6]), V = pick(r, [5, 9, 12]), tau = R * Cc, t = rd(tau * (0.5 + r() * 2), 4); const v = V * (1 - Math.exp(-t / tau));
      return { label: 'RC step response', q: `\\text{RC circuit: }R=${R}\\,\\Omega,\\ C=${Cc * 1e6}\\,\\mu F,\\ V_s=${V}\\,V,\\ v_C(0)=0.\\ \\text{Find }v_C(${t}\\,s).`, unit: 'V', answer: v, tol: 1e-5,
        steps: [`RC\\,v'+v=V_s\\Rightarrow V(s)=\\frac{V_s}{s(RCs+1)}`, `v_C(t)=V_s(1-e^{-t/RC}),\\ \\tau=${fmt(tau, 5)}\\,s`, `v_C(${t})=${fmt(v, 7)}\\,V`],
        excel: (S, r0) => kv(S, r0, [['R', R], ['C', Cc], ['Vs', V], ['t', t], ['vC', `=${B(r0 + 2)}*(1-EXP(-${B(r0 + 3)}/(${B(r0)}*${B(r0 + 1)})))`]]), py: `import math\nprint(${V}*(1 - math.exp(-${t}/(${R}*${Cc}))))` };
    } },
    { id: 'euler', topic: 'ODEs', make(r) {
      const k = pick(r, [0.5, 1, 2]), y0 = ri(r, 1, 4), h = pick(r, [0.1, 0.2, 0.25]); const f = (t, y) => t - k * y; let y = y0, t = 0; const st = [];
      for (let i = 0; i < 2; i++) { const yn = y + h * f(t, y); st.push(`y_{${i + 1}}=y_${i}+h(t_${i}-${k}y_${i})=${fmt(y, 6)}+${h}(${fmt(t, 3)}-${k}\\cdot${fmt(y, 6)})=${fmt(yn, 7)}`); y = yn; t += h; }
      return { label: "Euler's method 2 steps", q: `y'=t-${k}y,\\ y(0)=${y0},\\ h=${h}.\\ \\text{Euler: find }y(${rd(2 * h, 3)}).`, answer: y, tol: 1e-6, steps: st,
        excel: (S, r0) => { S.hdr(r0, 0, ['t', 'y']); S.row(r0 + 1, 0, [0, y0]); for (let i = 1; i <= 2; i++) S.row(r0 + 1 + i, 0, [`=A${r0 + 1 + i}+${h}`, `=B${r0 + 1 + i}+${h}*(A${r0 + 1 + i}-${k}*B${r0 + 1 + i})`]); return r0 + 4; },
        py: `t, y, h = 0, ${y0}, ${h}\nfor i in range(2):\n    y += h*(t - ${k}*y); t += h\n    print(t, y)` };
    } },
    { id: 'rk4', topic: 'ODEs', make(r) {
      const a = pick(r, [0.5, 1, 1.5]), y0 = ri(r, 1, 3), h = pick(r, [0.1, 0.2, 0.5]); const f = (t, y) => -a * y + t; const st = N.odeStep.rk4(f, 0, y0, h);
      return { label: 'RK4 one step', q: `y'=-${a}y+t,\\ y(0)=${y0},\\ h=${h}.\\ \\text{One RK4 step: }y(${h})=?`, answer: st.y, tol: 1e-7,
        steps: st.k.map((kk, i) => `k_${i + 1}=${fmt(kk, 8)}`).concat([`y_1=y_0+\\frac h6(k_1+2k_2+2k_3+k_4)=${fmt(st.y, 9)}`]),
        excel: (S, r0) => { const f2 = (t, y) => `(-${a}*(${y})+(${t}))`; S.at(0, r0, 'h', { cls: 'label' }); S.at(1, r0, h, { cls: 'input' }); S.at(0, r0 + 1, 'y0', { cls: 'label' }); S.at(1, r0 + 1, y0, { cls: 'input' }); const H = B(r0), Y = B(r0 + 1);
          S.at(0, r0 + 2, 'k1', { cls: 'label' }); S.at(1, r0 + 2, '=' + f2('0', Y)); S.at(0, r0 + 3, 'k2', { cls: 'label' }); S.at(1, r0 + 3, '=' + f2(`${H}/2`, `${Y}+${H}/2*B${r0 + 3}`)); S.at(0, r0 + 4, 'k3', { cls: 'label' }); S.at(1, r0 + 4, '=' + f2(`${H}/2`, `${Y}+${H}/2*B${r0 + 4}`)); S.at(0, r0 + 5, 'k4', { cls: 'label' }); S.at(1, r0 + 5, '=' + f2(H, `${Y}+${H}*B${r0 + 5}`));
          S.at(0, r0 + 6, 'y1', { cls: 'label' }); S.at(1, r0 + 6, `=${Y}+${H}/6*(B${r0 + 3}+2*B${r0 + 4}+2*B${r0 + 5}+B${r0 + 6})`, { cls: 'out' }); return r0 + 7; },
        py: `f = lambda t, y: -${a}*y + t\nh, y0 = ${h}, ${y0}\nk1 = f(0, y0); k2 = f(h/2, y0 + h/2*k1); k3 = f(h/2, y0 + h/2*k2); k4 = f(h, y0 + h*k3)\nprint(k1, k2, k3, k4, y0 + h/6*(k1 + 2*k2 + 2*k3 + k4))` };
    } },
    { id: 'heat', topic: 'BVP / PDE', make(r) {
      const rr = pick(r, [0.2, 0.25, 0.4, 0.5]); const T = [ri(r, 0, 100), ri(r, 0, 100), ri(r, 0, 100)]; const v = rr * (T[0] + T[2]) + (1 - 2 * rr) * T[1];
      return { label: 'explicit heat-equation step', q: `\\text{Explicit scheme with } r=${rr}:\\ T_{i-1}^{\\ell}=${T[0]},\\ T_i^{\\ell}=${T[1]},\\ T_{i+1}^{\\ell}=${T[2]}.\\ T_i^{\\ell+1}=?`, answer: v, tol: 1e-9,
        steps: [`T_i^{\\ell+1}=rT_{i-1}+(1-2r)T_i+rT_{i+1}`, `=${rr}(${T[0]})+${rd(1 - 2 * rr, 3)}(${T[1]})+${rr}(${T[2]})=${fmt(v, 6)}`, rr <= 0.5 ? '\\text{stable since }r\\le\\tfrac12' : '\\text{unstable}'],
        excel: (S, r0) => kv(S, r0, [['r', rr], ['T(i−1)', T[0]], ['T(i)', T[1]], ['T(i+1)', T[2]], ['T new', `=${B(r0)}*(${B(r0 + 1)}+${B(r0 + 3)})+(1-2*${B(r0)})*${B(r0 + 2)}`]]), py: `r = ${rr}\nprint(r*(${T[0]} + ${T[2]}) + (1 - 2*r)*${T[1]})` };
    } },
    { id: 'zeta', topic: 'Laplace', make(r) {
      const m = pick(r, [1, 2, 0.5]), c = ri(r, 1, 8), k = ri(r, 4, 40); const z = c / (2 * Math.sqrt(m * k));
      return { label: 'damping ratio', q: `${m}y''+${c}y'+${k}y=0.\\ \\text{Find the damping ratio }\\zeta\\text{ and classify.}`, answer: z, tol: 1e-6,
        steps: [`\\omega_n=\\sqrt{k/m}=${fmt(Math.sqrt(k / m), 6)}`, `\\zeta=\\frac{c}{2\\sqrt{mk}}=${fmt(z, 6)}`, z < 1 ? '\\text{underdamped (complex poles)}' : z > 1 ? '\\text{overdamped}' : '\\text{critically damped}'],
        excel: (S, r0) => kv(S, r0, [['m', m], ['c', c], ['k', k], ['ζ', `=${B(r0 + 1)}/(2*SQRT(${B(r0)}*${B(r0 + 2)}))`]]), py: `import numpy as np\nprint(${c}/(2*np.sqrt(${m}*${k})), np.roots([${m}, ${c}, ${k}]))` };
    } },
    { id: 'fourier', topic: 'Fourier', make(r) {
      const A = ri(r, 1, 10), n = pick(r, [1, 3, 5, 7]); const bn = (4 * A) / (n * Math.PI);
      return { label: 'square-wave Fourier coefficient', q: `\\text{Square wave }\\pm${A},\\ \\text{period }2\\pi\\text{ (odd). Find }b_${n}.`, answer: bn, tol: 1e-6,
        steps: [`b_n=\\frac{2}{\\pi}\\int_0^{\\pi}${A}\\sin nt\\,dt=\\frac{2\\cdot${A}}{n\\pi}(1-\\cos n\\pi)`, `n=${n}\\text{ odd}\\Rightarrow b_n=\\frac{4\\cdot${A}}{${n}\\pi}=${fmt(bn, 8)}`],
        excel: (S, r0) => kv(S, r0, [['A', A], ['n', n], ['bn', `=2*${B(r0)}/(${B(r0 + 1)}*PI())*(1-COS(${B(r0 + 1)}*PI()))`]]), py: `import numpy as np\nprint(4*${A}/(${n}*np.pi))` };
    } },
    { id: 'alias', topic: 'Fourier', make(r) {
      const fs = pick(r, [500, 1000, 2000, 8000]), f0 = Math.round(fs * (0.55 + r() * 0.8)); const fa = Math.abs(f0 - Math.round(f0 / fs) * fs);
      return { label: 'aliased frequency', q: `\\text{A ${f0} Hz tone is sampled at } f_s=${fs}\\text{ Hz. At what frequency does it appear?}`, unit: 'Hz', answer: fa, tol: 0,
        steps: [`f_s/2=${fs / 2}\\text{ Hz} < ${f0}\\text{ Hz}\\Rightarrow\\text{aliasing}`, `f_a=|f-k f_s|,\\ k=\\text{round}(f/f_s)=${Math.round(f0 / fs)}`, `f_a=${fa}\\text{ Hz}`],
        excel: (S, r0) => kv(S, r0, [['f', f0], ['fs', fs], ['alias', `=ABS(${B(r0)}-ROUND(${B(r0)}/${B(r0 + 1)},0)*${B(r0 + 1)})`]]), py: `f, fs = ${f0}, ${fs}\nprint(abs(f - round(f/fs)*fs))` };
    } },
  ];

  function mkReview(gens, title) {
    return { id: 'review', title: 'Exam Review Workbench', short: 'Review', blurb: 'Randomized board problems with step-by-step reveal, answer checking, timer and an Excel/Python answer key.',
      defaults: { seed: 2026, count: 8, topics: [] },
      presets: [{ id: 's1', label: 'Problem set A', params: { seed: 2026 } }, { id: 's2', label: 'Problem set B', params: { seed: 505 } }, { id: 's3', label: 'Problem set C', params: { seed: 506 } }],
      View: ({ p, set }) => html`<${Workbench} p=${p} set=${set} gens=${gens} title=${title} />`,
      sheet: (p) => workbenchSheet(gens, p, title), python: (p) => workbenchPython(gens, p, title) };
  }
  function mapLesson(title, blurb, items) {
    return { id: 'map', title: 'Coverage Map', short: 'Coverage', blurb, defaults: {}, presets: [],
      View: () => html`<div class="cols2">${items.map((it) => html`<${Panel} key=${it[0]} title=${it[0]}><ul style=${{ margin: 0, paddingLeft: '1.2rem', lineHeight: 1.7 }}>${it[1].map((x) => html`<li key=${x}>${x}</li>`)}</ul><//>`)}<${Callout} kind="tip" title="How to use in class">Open the review workbench, filter topics, project a problem, let students solve on paper, then reveal each step with the clicker (PgDn / →). Switch to Excel Sheet for an answer key whose formulas recompute, or Python Lab to verify with NumPy/SciPy.<//></div>`,
      sheet: () => { const S = new NM.Sheet.SheetBuilder(); S.title_('A1', title + ' — coverage checklist'); let r = 2; items.forEach(([h, xs]) => { S.at(0, r++, h, { cls: 'hdr' }); xs.forEach((x) => { S.at(0, r, x); S.at(1, r, '☐', { cls: 'input' }); r++; }); }); S.note('Type ✔ in column B as you review each topic.'); return S.build(); },
      python: () => `# ${title}: quick self-check of the core library routines used in this exam\nimport numpy as np\nfrom scipy import optimize, integrate, linalg\nprint("brentq root of x^3-x-2:", optimize.brentq(lambda x: x**3 - x - 2, 1, 2))\nprint("solve 2x2:", np.linalg.solve([[3, 1], [1, 2]], [9, 8]))\nprint("Simpson of x^2 on [0,1]:", integrate.simpson(np.linspace(0, 1, 11)**2, x=np.linspace(0, 1, 11)))\nprint("eigvals:", linalg.eigvals([[2, 1], [1, 2]]))\n` };
  }

  // ======================= PROJECT BUILDER (W14) =======================
  const SYSTEMS = {
    rlc: { name: 'RLC low-pass filter', eq: 'L\\,\\frac{di}{dt}=v_{in}-Ri-v_C,\\ C\\frac{dv_C}{dt}=i', params: { R: 10, L: 0.01, C: 1e-5, Vin: 5 }, f: (P) => (t, Y) => [(P.Vin - P.R * Y[0] - Y[1]) / P.L, Y[0] / P.C], tEnd: (P) => 0.01, labels: ['i (A)', 'v_C (V)'], py: (P) => `R, L, C, Vin = ${P.R}, ${P.L}, ${P.C}, ${P.Vin}\ndef f(t, Y):\n    i, vC = Y\n    return np.array([(Vin - R*i - vC)/L, i/C])\nt_end = 0.01` },
    motor: { name: 'DC motor speed', eq: 'L\\frac{di}{dt}=V-Ri-K\\omega,\\ J\\frac{d\\omega}{dt}=Ki-b\\omega', params: { R: 1, L: 0.5, K: 0.05, J: 0.0002, b: 0.0001, V: 12 }, f: (P) => (t, Y) => [(P.V - P.R * Y[0] - P.K * Y[1]) / P.L, (P.K * Y[0] - P.b * Y[1]) / P.J], tEnd: () => 0.5, labels: ['i (A)', 'ω (rad/s)'], py: (P) => `R, L, K, J, b, V = ${P.R}, ${P.L}, ${P.K}, ${P.J}, ${P.b}, ${P.V}\ndef f(t, Y):\n    i, w = Y\n    return np.array([(V - R*i - K*w)/L, (K*i - b*w)/J])\nt_end = 0.5` },
    thermal: { name: 'PCB / chip thermal model', eq: 'C_{th}\\frac{dT}{dt}=P-\\frac{T-T_a}{R_{th}}', params: { Cth: 5, Rth: 8, P: 3, Ta: 25 }, f: (P) => (t, Y) => [(P.P - (Y[0] - P.Ta) / P.Rth) / P.Cth, 0], tEnd: (P) => 5 * P.Rth * P.Cth, labels: ['T (°C)', '—'], y0: (P) => [P.Ta, 0], py: (P) => `Cth, Rth, Pw, Ta = ${P.Cth}, ${P.Rth}, ${P.P}, ${P.Ta}\ndef f(t, Y):\n    return np.array([(Pw - (Y[0] - Ta)/Rth)/Cth, 0.0])\nt_end = ${5 * P.Rth * P.Cth}` },
    loop: { name: 'PI speed control loop', eq: '\\tau\\dot y=-y+K_pe+K_i\\!\\int e,\\ e=r-y', params: { tau: 0.5, Kp: 2, Ki: 4, r: 1 }, f: (P) => (t, Y) => [(-Y[0] + P.Kp * (P.r - Y[0]) + P.Ki * Y[1]) / P.tau, P.r - Y[0]], tEnd: () => 6, labels: ['y', '∫e'], py: (P) => `tau, Kp, Ki, r = ${P.tau}, ${P.Kp}, ${P.Ki}, ${P.r}\ndef f(t, Y):\n    y, ie = Y\n    return np.array([(-y + Kp*(r - y) + Ki*ie)/tau, r - y])\nt_end = 6` },
  };
  const METHODS = [['rk4', 'RK4 time simulation (own implementation)'], ['solveivp', 'scipy solve_ivp verification'], ['laplace', 'Laplace transform / transfer function'], ['eig', 'Eigenvalues → stability & natural frequencies'], ['fft', 'FFT of the response (spectrum)'], ['fit', 'Curve fit of simulated/measured data'], ['root', 'Root finding (steady state / design value)'], ['integ', 'Numerical integration (energy, RMS)']];
  function notebook(p) {
    const Sx = SYSTEMS[p.sys]; const P = { ...Sx.params, ...(p.over || {}) };
    const md = (s) => ({ cell_type: 'markdown', metadata: {}, source: s.split('\n').map((l, i, a) => l + (i < a.length - 1 ? '\n' : '')) });
    const code = (s) => ({ cell_type: 'code', metadata: {}, execution_count: null, outputs: [], source: s.split('\n').map((l, i, a) => l + (i < a.length - 1 ? '\n' : '')) });
    const cells = [
      md(`# ${p.title || Sx.name}\n**COE506 Numerical Modeling Project** — Team: ${p.team || '(names)'}\n\n## 1. Problem formulation & model\n${Sx.name}: $${Sx.eq}$\n\nParameters, assumptions and units: …`),
      code(`import numpy as np\nimport matplotlib.pyplot as plt\nfrom scipy import integrate, signal, optimize, linalg\n\n${Sx.py(P)}\nY0 = np.array(${JSON.stringify(Sx.y0 ? Sx.y0(P) : [0, 0])}, dtype=float)`),
      md('## 2. Methods\nAt least three methods from the course, each implemented as a reusable function and verified.'),
    ];
    if (p.methods.includes('rk4')) cells.push(code('def rk4(f, t0, Y0, h, n):\n    t = t0 + h*np.arange(n + 1); Y = np.zeros((n + 1, len(Y0))); Y[0] = Y0\n    for i in range(n):\n        k1 = f(t[i], Y[i]); k2 = f(t[i] + h/2, Y[i] + h/2*k1)\n        k3 = f(t[i] + h/2, Y[i] + h/2*k2); k4 = f(t[i] + h, Y[i] + h*k3)\n        Y[i+1] = Y[i] + h/6*(k1 + 2*k2 + 2*k3 + k4)\n    return t, Y\n\nn = 2000\nt, Y = rk4(f, 0.0, Y0, t_end/n, n)\nplt.plot(t, Y[:, 0]); plt.xlabel("t (s)"); plt.grid(alpha=.3); plt.title("RK4 response"); plt.show()'));
    if (p.methods.includes('solveivp')) cells.push(code('ref = integrate.solve_ivp(f, (0, t_end), Y0, rtol=1e-10, atol=1e-12, dense_output=True)\nerr = np.max(np.abs(ref.sol(t)[0] - Y[:, 0])) if "Y" in dir() else None\nprint("max |RK4 - solve_ivp| =", err)\n# step-size study: halve h and confirm 4th-order error reduction'));
    if (p.methods.includes('laplace')) cells.push(code('import sympy as sp\ns = sp.symbols("s")\n# TODO: derive the transfer function H(s) of the model and its step response\n# example: H = sp.Rational(1)/(L*C*s**2 + R*C*s + 1)'));
    if (p.methods.includes('eig')) cells.push(code('h = 1e-6\nJ = np.array([(f(0, Y0 + h*e) - f(0, Y0 - h*e))/(2*h) for e in np.eye(len(Y0))]).T   # Jacobian (linear part)\nlam = np.linalg.eigvals(J)\nprint("eigenvalues:", lam, "-> stable" if np.all(lam.real < 0) else "-> unstable")'));
    if (p.methods.includes('fft')) cells.push(code('x = Y[:, 0] - np.mean(Y[:, 0]); fs = 1/(t[1] - t[0])\nX = np.abs(np.fft.rfft(x))/len(x); fr = np.fft.rfftfreq(len(x), 1/fs)\nplt.semilogy(fr, X + 1e-16); plt.xlabel("Hz"); plt.title("Spectrum of the response"); plt.show()'));
    if (p.methods.includes('fit')) cells.push(code('# fit an exponential / first-order model to the simulated (or measured) response\nmodel = lambda tt, a, tau: a*(1 - np.exp(-tt/tau))\npopt, _ = optimize.curve_fit(model, t, Y[:, 0], p0=[Y[-1, 0], t_end/5], maxfev=20000)\nprint("fitted a, tau =", popt)'));
    if (p.methods.includes('root')) cells.push(code('# steady state: solve f(Y) = 0\nYss = optimize.fsolve(lambda Yv: f(0, Yv), Y[-1])\nprint("steady state:", Yss)'));
    if (p.methods.includes('integ')) cells.push(code('rms = np.sqrt(integrate.trapezoid(Y[:, 0]**2, t)/(t[-1] - t[0]))\nprint("RMS of first state:", rms)'));
    cells.push(md('## 3. Verification & error analysis\nCompare against exact/library results; tabulate error vs step size (log–log).\n\n## 4. Visualization & interpretation\nLabeled plots; what do the results mean for the engineering system?\n\n## 5. Conclusions, ethics & references\nLimitations, responsible use of AI/code sources (cite them), what you learned and would study next.'));
    return { cells, metadata: { kernelspec: { display_name: 'Python 3', language: 'python', name: 'python3' }, language_info: { name: 'python' } }, nbformat: 4, nbformat_minor: 5 };
  }
  function ProjectView({ p, set }) {
    const Sx = SYSTEMS[p.sys]; const P = { ...Sx.params, ...(p.over || {}) };
    const sol = useMemo(() => { const T = Sx.tEnd(P); return N.odeSolve(Sx.f(P), 0, Sx.y0 ? Sx.y0(P) : [0, 0], T / 1500, 1500, 'rk4'); }, [p.sys, JSON.stringify(p.over)]);
    const nOk = p.methods.length >= 3;
    const RUB = [['Problem formulation & model', 'equations, parameters, assumptions, units complete'], ['Method selection & implementation', '≥ 3 methods, clean reusable commented functions'], ['Verification & error analysis', 'vs exact/library; error, convergence, step size quantified'], ['Visualization & interpretation', 'labeled plots, engineering conclusions'], ['Presentation & defense', 'every member explains and answers accurately']];
    return html`<${Two} wide left=${html`
      <${Panel} title="Project setup"><div class="grid-ctl" style=${{ gridTemplateColumns: '1fr' }}>
        <label class="field"><span class="field-l">Project title</span><input class="inp" value=${p.title} onChange=${(e) => set({ title: e.target.value })} /></label>
        <label class="field"><span class="field-l">Team members (2–3)</span><input class="inp" value=${p.team} onChange=${(e) => set({ team: e.target.value })} /></label>
        <${Sel} label="Computer engineering system" value=${p.sys} options=${Object.entries(SYSTEMS).map(([k, v]) => [k, v.name])} onChange=${(v) => set({ sys: v, over: {} })} /></div>
        <div class="eqs"><${Tex} block tex=${Sx.eq} /></div>
        <div class="grid-ctl">${Object.entries(P).map(([k, v]) => html`<${NumIn} key=${k} label=${k} value=${v} onChange=${(x) => set({ over: { ...(p.over || {}), [k]: x } })} />`)}</div><//>
      <${Panel} title=${'Methods (choose at least 3) — ' + p.methods.length + ' selected'}>
        <div style=${{ display: 'grid', gap: '.35rem' }}>${METHODS.map(([k, l]) => html`<${Check} key=${k} label=${l} value=${p.methods.includes(k)} onChange=${(on) => set({ methods: on ? [...p.methods, k] : p.methods.filter((x) => x !== k) })} />`)}</div>
        ${!nOk ? html`<${Callout} kind="warn" title="Rubric requirement">The 20-point rubric requires at least three numerical or analytical methods.<//>` : null}
        <div class="flex gap-2 mt-3 flex-wrap"><button class="btn btn-primary" onClick=${() => NM.download((p.title || 'project').replace(/\W+/g, '_') + '.ipynb', JSON.stringify(notebook(p), null, 1), 'application/json')}>⬇ Download Jupyter notebook template</button></div><//>
    `} right=${html`
      <${Panel} title=${'Model preview (RK4): ' + Sx.name}><${Plot} x=${[0, sol[sol.length - 1].t]} h=${300} xLabel="t (s)" yLabel=${Sx.labels[0]} layers=${[{ type: 'path', pts: sol.map((q) => [q.t, q.y[0]]), color: 'var(--s1)', w: 2.6 }]} />
        <div class="stats"><${Stat} label=${'final ' + Sx.labels[0]} value=${fmt(sol[sol.length - 1].y[0], 6)} /><${Stat} label="peak" value=${fmt(Math.max(...sol.map((q) => q.y[0])), 6)} /></div><//>
      <${Panel} title="20-point Numerical Modeling Project rubric (self-check)">
        <${Table} rows=${RUB.map(([c, d], i) => ({ c: (i + 1) + '. ' + c, d, s: html`<select class="inp inp-sm" value=${(p.score || {})[i] || 0} onChange=${(e) => set({ score: { ...(p.score || {}), [i]: +e.target.value } })}><option value="0">—</option><option value="4">4 Excellent</option><option value="3">3 Good</option><option value="2">2 Developing</option><option value="1">1 Needs impr.</option></select>` }))} cols=${[{ k: 'c', label: 'criterion' }, { k: 'd', label: 'excellent means' }, { k: 's', label: 'score' }]} />
        <div class="stats mt-2"><${Stat} label="self-score" value=${Object.values(p.score || {}).reduce((a, b) => a + b, 0) + ' / 20'} /></div><//>
      <${Callout} kind="def" title="Timeline (COE506)">Week 11 proposal · Week 13 progress check · Week 14 final notebook report + presentation & defense. Cite all code sources and any AI assistance (academic honesty policy).<//>`} />`;
  }
  const project = { id: 'project', title: 'Numerical Modeling Project Builder', short: 'Project', blurb: 'Pick a CpE system and ≥ 3 methods; preview the model and download a ready-to-fill Jupyter notebook.', defaults: { title: 'Step Response of an RLC Low-Pass Filter', team: '', sys: 'rlc', methods: ['rk4', 'solveivp', 'laplace', 'fft'], over: {}, score: {} },
    presets: [{ id: 'rlc', label: 'RLC filter', params: { sys: 'rlc', title: 'Step Response of an RLC Low-Pass Filter', over: {} } }, { id: 'motor', label: 'DC motor', params: { sys: 'motor', title: 'DC Motor Speed Dynamics', over: {} } }, { id: 'thermal', label: 'Board thermal', params: { sys: 'thermal', title: 'Thermal Behaviour of a Voltage Regulator on a PCB', over: {} } }, { id: 'loop', label: 'Control loop', params: { sys: 'loop', title: 'PI Speed Control Loop Tuning', over: {} } }],
    View: ProjectView,
    sheet: (p) => { const Sx = SYSTEMS[p.sys]; const P = { ...Sx.params, ...(p.over || {}) }; const sol = N.odeSolve(Sx.f(P), 0, Sx.y0 ? Sx.y0(P) : [0, 0], Sx.tEnd(P) / 100, 100, 'rk4'); const S = new NM.Sheet.SheetBuilder(); S.title_('A1', 'Project data export: ' + Sx.name + ' (RK4, 100 steps)'); S.hdr(2, 0, ['t', ...Sx.labels]); sol.forEach((q, i) => S.row(3 + i, 0, [fmt(q.t, 8), fmt(q.y[0], 10), fmt(q.y[1], 10)])); S.note('Use Copy Table / CSV to bring the simulated data into your report or a curve-fitting exercise.'); return S.build(); },
    python: (p) => notebook(p).cells.filter((c) => c.cell_type === 'code').map((c) => c.source.join('')).join('\n\n# ----------------------------------------------\n') };

  NM.addWeek({ week: 5, exam: true, clo: 'CLO 1, 2', title: 'Prelim Review & Exam Workbench', outcome: 'Preliminary Examination — error analysis, bracketing & open methods, matrix algebra and direct methods.', lab: 'Prelim Laboratory Examination (hands-on programming)',
    lessons: [mkReview(PRELIM, 'Prelim review (Weeks 1–4)'), mapLesson('Prelim', 'Everything covered by the Prelim, with links back to each lesson.', [['Week 1 — Errors', ['true/approx/relative error, sig figs', 'IEEE 754, machine ε, cancellation', 'Taylor series & truncation error', 'error propagation, convergence order']], ['Weeks 2–3 — Roots', ['incremental search, bisection (iteration count)', 'false position & modified', 'fixed-point, Newton–Raphson, secant', 'polynomial roots, Newton for systems']], ['Week 4 — Linear systems', ['determinant, inverse, rank, Cramer', 'Gaussian elimination with pivoting, Gauss–Jordan', 'LU (Doolittle/Crout), Cholesky', 'norms, condition number']]])] });
  NM.addWeek({ week: 9, exam: true, clo: 'CLO 2, 3', title: 'Midterm Review & Exam Workbench', outcome: 'Midterm Examination — iterative solvers, eigenvalues, curve fitting & interpolation, numerical differentiation & integration.', lab: 'Midterm Laboratory Examination',
    lessons: [mkReview(MIDTERM, 'Midterm review (Weeks 6–8)'), mapLesson('Midterm', 'Everything covered by the Midterm.', [['Week 6', ['Jacobi, Gauss–Seidel, SOR, diagonal dominance', 'eigenvalues, power & inverse power', 'vibration modes, stability']], ['Week 7', ['least squares, r², linearization', 'polynomial & multiple regression', 'Newton & Lagrange interpolation, splines']], ['Week 8', ['finite differences, Richardson', 'rectangle, trapezoid, Simpson rules', 'Romberg, Gauss–Legendre, tabulated data']]])] });
  NM.addWeek({ week: 14, exam: true, clo: 'CLO 4', title: 'Final Review & Project Showcase', outcome: 'Final Examination — Laplace transform, numerical ODEs, BVPs & heat equation, Fourier series & transforms; project presentation & defense.', lab: 'Final Laboratory Examination; Numerical Modeling Project Presentation and Defense',
    lessons: [mkReview(FINAL, 'Final review (Weeks 10–13)'), project] });
})();
