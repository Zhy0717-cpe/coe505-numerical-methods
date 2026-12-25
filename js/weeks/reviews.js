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
        steps: [...N.gaussSteps(A, b, { pivot: true }).slice(1, -3).map((s) => s.desc.replace(/−/g, '-').split(/(←|↔)/).map((t) => (t === '←' ? '\\leftarrow ' : t === '↔' ? '\\leftrightarrow ' : '\\text{' + t.replace(/[^\x20-\x7e]/g, '') + '}')).join('')), `\\mathbf{x}=(${x.join(',\\ ')})`],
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
    { id: 'fixedpt', topic: 'Open methods', make(r) {
      const c = ri(r, 1, 6); const g = (x) => Math.sqrt(x + c); const xs = [1]; for (let i = 0; i < 3; i++) xs.push(g(xs[i]));
      return { label: 'fixed-point x₃', q: `\\text{Fixed-point iteration }x_{i+1}=\\sqrt{x_i+${c}}\\text{ from }x_0=1.\\\\ \\text{Find }x_3.`, answer: xs[3], tol: 1e-6,
        steps: [1, 2, 3].map((i) => `x_${i}=\\sqrt{${fmt(xs[i - 1], 6)}+${c}}=${fmt(xs[i], 6)}`),
        excel: (S, r0) => { S.hdr(r0, 0, ['i', 'xᵢ']); for (let i = 0; i < 4; i++) S.row(r0 + 1 + i, 0, [i, i ? `=SQRT(B${r0 + 1 + i}+${c})` : 1]); return r0 + 5; },
        py: `import math\nx = 1\nfor i in range(3):\n    x = math.sqrt(x + ${c})\n    print(i + 1, x)` };
    } },
    { id: 'cramer', topic: 'Linear systems', make(r) {
      const x = [ri(r, -3, 5), ri(r, -3, 5)]; let A; do { A = [[ri(r, 1, 6), ri(r, -3, 4)], [ri(r, -3, 4), ri(r, 1, 6)]]; } while (Math.abs(N.det(A)) < 1);
      const b = N.matVec(A, x); const k = ri(r, 0, 1); const D = N.det(A); const Ak = A.map((row, i) => row.map((v, j) => (j === k ? b[i] : v))); const Dk = N.det(Ak);
      return { label: "Cramer's rule", q: `\\text{Use Cramer's rule to find }x_${k + 1}:\\ \\begin{cases}${A.map((row, i) => `${row[0]}x_1${row[1] < 0 ? '-' : '+'}${Math.abs(row[1])}x_2=${b[i]}`).join('\\\\')}\\end{cases}`, answer: x[k], tol: 1e-9,
        steps: [`D=\\begin{vmatrix}${A[0].join('&')}\\\\${A[1].join('&')}\\end{vmatrix}=${Math.round(D)}`, `D_${k + 1}=\\begin{vmatrix}${Ak[0].join('&')}\\\\${Ak[1].join('&')}\\end{vmatrix}=${Math.round(Dk)}`, `x_${k + 1}=\\frac{D_${k + 1}}{D}=\\frac{${Math.round(Dk)}}{${Math.round(D)}}=${x[k]}`],
        excel: (S, r0) => { A.forEach((row, i) => { row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' })); S.at(3, r0 + i, b[i], { cls: 'input' }); Ak[i].forEach((v, j) => S.at(5 + j, r0 + i, v)); }); S.at(0, r0 + 2, 'x' + (k + 1), { cls: 'label' }); S.at(1, r0 + 2, `=MDETERM(F${r0 + 1}:G${r0 + 2})/MDETERM(B${r0 + 1}:C${r0 + 2})`, { cls: 'out' }); return r0 + 3; },
        py: `import numpy as np\nA = np.array(${JSON.stringify(A)}, float); Ak = np.array(${JSON.stringify(Ak)}, float)\nprint(np.linalg.det(Ak)/np.linalg.det(A))` };
    } },
    { id: 'lu', topic: 'Linear systems', make(r) {
      const l21 = ri(r, -2, 2), l31 = ri(r, -2, 2), l32 = ri(r, -2, 2); const U = [[ri(r, 1, 4), ri(r, -3, 3), ri(r, -3, 3)], [0, ri(r, 1, 4), ri(r, -3, 3)], [0, 0, ri(r, 1, 5)]];
      const L = [[1, 0, 0], [l21, 1, 0], [l31, l32, 1]]; const A = N.matMul(L, U);
      return { label: 'LU (Doolittle) u₃₃', q: `\\text{Doolittle LU of }A=\\begin{bmatrix}${A.map((q) => q.join('&')).join('\\\\')}\\end{bmatrix}.\\\\ \\text{Find }u_{33}.`, answer: U[2][2], tol: 1e-9,
        steps: [`\\text{row 1 of }U=\\text{row 1 of }A:\\ (${U[0].join(',\\ ')});\\quad l_{21}=\\frac{${A[1][0]}}{${A[0][0]}}=${l21},\\ l_{31}=\\frac{${A[2][0]}}{${A[0][0]}}=${l31}`, `u_{22}=${A[1][1]}-(${l21})(${U[0][1]})=${U[1][1]},\\ u_{23}=${A[1][2]}-(${l21})(${U[0][2]})=${U[1][2]},\\ l_{32}=\\frac{${A[2][1]}-(${l31})(${U[0][1]})}{${U[1][1]}}=${l32}`, `u_{33}=${A[2][2]}-(${l31})(${U[0][2]})-(${l32})(${U[1][2]})=${U[2][2]}`, `L=\\begin{bmatrix}${L.map((q) => q.join('&')).join('\\\\')}\\end{bmatrix},\\ U=\\begin{bmatrix}${U.map((q) => q.join('&')).join('\\\\')}\\end{bmatrix}`],
        excel: (S, r0) => { A.forEach((row, i) => row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' }))); const a = (i, j) => `${'BCD'[j]}${r0 + 1 + i}`; S.at(0, r0 + 3, 'l21', { cls: 'label' }); S.at(1, r0 + 3, `=${a(1, 0)}/${a(0, 0)}`); S.at(0, r0 + 4, 'l31', { cls: 'label' }); S.at(1, r0 + 4, `=${a(2, 0)}/${a(0, 0)}`); S.at(0, r0 + 5, 'u22', { cls: 'label' }); S.at(1, r0 + 5, `=${a(1, 1)}-B${r0 + 4}*${a(0, 1)}`); S.at(0, r0 + 6, 'u23', { cls: 'label' }); S.at(1, r0 + 6, `=${a(1, 2)}-B${r0 + 4}*${a(0, 2)}`); S.at(0, r0 + 7, 'l32', { cls: 'label' }); S.at(1, r0 + 7, `=(${a(2, 1)}-B${r0 + 5}*${a(0, 1)})/B${r0 + 6}`); S.at(0, r0 + 8, 'u33', { cls: 'label' }); S.at(1, r0 + 8, `=${a(2, 2)}-B${r0 + 5}*${a(0, 2)}-B${r0 + 8}*B${r0 + 7}`, { cls: 'out' }); return r0 + 9; },
        py: `import numpy as np\nfrom scipy.linalg import lu\nA = np.array(${JSON.stringify(A)}, float)\n# Doolittle without pivoting\nn = 3; L = np.eye(n); U = np.zeros((n, n))\nfor i in range(n):\n    for j in range(i, n): U[i, j] = A[i, j] - L[i, :i] @ U[:i, j]\n    for j in range(i + 1, n): L[j, i] = (A[j, i] - L[j, :i] @ U[:i, i]) / U[i, i]\nprint(U)` };
    } },
  ];

  // ======================= MIDTERM (W6–W8) — simple numbers, same methods as the lessons =======================
  const XE = (e, ref) => '(' + NM.F.toExcel(e, { x: ref }) + ')'; const PY = (e) => NM.F.toPython(e); const TX = (e) => NM.F.toTex(e);
  const vec = (v, d = 6) => '(' + v.map((q) => fmt(q, d)).join(',\\ ') + ')';
  function iterGen(method) {
    const NAME = method === 'gs' ? 'Gauss–Seidel' : 'Gauss–Jacobi';
    return { id: method === 'gs' ? 'gs' : 'jacobi', topic: 'Iterative methods', make(r) {
      const xt = [ri(r, 1, 3), ri(r, 1, 3), ri(r, 1, 3)];
      const A = [0, 1, 2].map((i) => [0, 1, 2].map((j) => (i === j ? ri(r, 8, 10) : ri(r, -2, 2))));
      const b = N.matVec(A, xt); const h = N.iterSolve(A, b, { method, maxIt: 2, tol: 0 }); const x = h[2].x; const k = ri(r, 0, 2);
      const rule = (i) => `x_${i + 1}=\\frac{${b[i]}${[0, 1, 2].filter((j) => j !== i).map((j) => (A[i][j] ? `${A[i][j] > 0 ? '-' : '+'}${Math.abs(A[i][j]) === 1 ? '' : Math.abs(A[i][j])}x_${j + 1}` : '')).join('')}}{${A[i][i]}}`;
      return { label: `${NAME}, 2 rounds`, q: `\\text{${NAME} from }(0,0,0)\\text{, 2 rounds. Give }x_${k + 1}\\text{ after round 2.}\\\\ A=\\begin{bmatrix}${A.map((q) => q.join('&')).join('\\\\')}\\end{bmatrix},\\ \\mathbf b=(${b.join(',')})`, answer: x[k], tol: 1e-6,
        steps: [`${rule(0)},\\quad ${rule(1)},\\quad ${rule(2)}`, `\\text{round 1 (${method === 'gs' ? 'use each new value right away' : 'put in the old values'}): }\\mathbf x=${vec(h[1].x)}`, `\\text{round 2: }\\mathbf x=${vec(x)}`, `\\text{(the exact answer is }${vec(xt, 4)}\\text{ — more rounds get closer)}`],
        excel: (S, r0) => { A.forEach((row, i) => { row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' })); S.at(4, r0 + i, b[i], { cls: 'input' }); }); const a = (i, j) => `$${'BCD'[j]}$${r0 + 1 + i}`, bb = (i) => `$E$${r0 + 1 + i}`; S.hdr(r0 + 3, 0, ['round', 'x1', 'x2', 'x3']); for (let q = 0; q <= 2; q++) { const R = r0 + 5 + q; S.row(R - 1, 0, [q, ...[0, 1, 2].map((i) => (q === 0 ? 0 : `=(${bb(i)}${[0, 1, 2].filter((j) => j !== i).map((j) => `-${a(i, j)}*${'BCD'[j]}${method === 'gs' && j < i ? R : R - 1}`).join('')})/${a(i, i)}`))]); } return r0 + 8; },
        py: `import numpy as np\nA = np.array(${JSON.stringify(A)}, float); b = np.array(${JSON.stringify(b)}, float); x = np.zeros(3)\nfor k in range(2):\n    old = x.copy()\n    for i in range(3):\n        src = x if ${method === 'gs' ? 'True' : 'False'} else old\n        x[i] = (b[i] - sum(A[i, j]*src[j] for j in range(3) if j != i)) / A[i, i]\n    print("round", k + 1, x)` };
    } };
  }
  // a 2×2 matrix with whole-number eigenvalues λ1 > λ2 and positive entries
  const eigMat = (r) => { const l2 = ri(r, 1, 4), l1 = l2 + ri(r, 2, 5), a = ri(r, l2 + 1, l1 - 1); return { A: [[a, l1 - a], [a - l2, l1 + l2 - a]], l1, l2 }; };
  const MIDTERM = [
    iterGen('jacobi'), iterGen('gs'),
    { id: 'eig2', topic: 'Eigenvalues', make(r) {
      const { A, l1, l2 } = eigMat(r); const [[a, b], [c, d]] = A;
      return { label: 'biggest eigenvalue (by hand)', q: `\\text{Find both eigenvalues of }A=\\begin{bmatrix}${a}&${b}\\\\${c}&${d}\\end{bmatrix}.\\\\ \\text{Enter the biggest one.}`, answer: l1, tol: 1e-9,
        steps: [`\\lambda^2-(a+d)\\lambda+(ad-bc)=\\lambda^2-${a + d}\\lambda+${a * d - b * c}=0`, `(\\lambda-${l1})(\\lambda-${l2})=0`, `\\lambda_1=${l1},\\quad\\lambda_2=${l2}`],
        excel: (S, r0) => kv(S, r0, [['a', a], ['b', b], ['c', c], ['d', d], ['λ biggest', `=((${B(r0)}+${B(r0 + 3)})+SQRT((${B(r0)}+${B(r0 + 3)})^2-4*(${B(r0)}*${B(r0 + 3)}-${B(r0 + 1)}*${B(r0 + 2)})))/2`]]),
        py: `import numpy as np\nprint(np.linalg.eigvals([[${a}, ${b}], [${c}, ${d}]]))` };
    } },
    { id: 'power', topic: 'Eigenvalues', make(r) {
      const { A, l1 } = eigMat(r); const rows = N.powerMethod(A, [1, 1], { maxIt: 3, tol: 0 }); let x = [1, 1];
      const steps = rows.slice(0, 3).map((q) => { const s = `\\text{round ${q.k}: }A${vec(x, 5)}=${vec(q.y, 5)}\\Rightarrow\\lambda\\approx${fmt(q.lam, 6)},\\ \\mathbf x=${vec(q.xn, 5)}`; x = q.xn; return s; });
      return { label: 'power method, 3 rounds', q: `\\text{Power method on }A=\\begin{bmatrix}${A[0].join('&')}\\\\${A[1].join('&')}\\end{bmatrix}\\text{ from }\\mathbf x=(1,1).\\\\ \\lambda\\text{ after 3 rounds?}`, answer: rows[2].lam, tol: 1e-6,
        steps: [...steps, `\\text{(the true biggest eigenvalue is }${l1})`],
        excel: (S, r0) => { A.forEach((row, i) => row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' }))); S.hdr(r0 + 2, 0, ['round', 'x1', 'x2', 'λ = biggest of Ax']); for (let k = 0; k < 4; k++) { const R = r0 + 4 + k; const y = (i) => `($B$${r0 + 1 + i}*B${R - 1}+$C$${r0 + 1 + i}*C${R - 1})`; S.row(R - 1, 0, [k, ...(k === 0 ? [1, 1, ''] : [`=${y(0)}/D${R}`, `=${y(1)}/D${R}`, `=MAX(${y(0)},${y(1)})`])]); } return r0 + 8; },
        py: `import numpy as np\nA = np.array(${JSON.stringify(A)}, float); x = np.ones(2)\nfor k in range(3):\n    y = A @ x; lam = y[np.argmax(abs(y))]; x = y/lam\n    print("round", k + 1, lam)` };
    } },
    { id: 'linreg', topic: 'Regression', make(r) {
      const a1 = ri(r, 1, 4), a0 = ri(r, 0, 5); const R = pick(r, [[0, 1, -1, -1, 1], [1, -1, -1, 1, 0], [1, -2, 0, 2, -1], [-1, 1, 1, -1, 0], [0, -1, 1, 1, -1]]);
      const x = [1, 2, 3, 4, 5], y = x.map((v, i) => a0 + a1 * v + R[i]); const L = N.linReg(x, y); const ask = pick(r, ['a1', 'a0']);
      return { label: ask === 'a1' ? 'best-fit slope a₁' : 'best-fit intercept a₀', q: `\\text{Best-fit line }y=a_0+a_1x\\text{ through:}\\\\ ${x.map((v, i) => `(${v},${y[i]})`).join(',')}.\\\\ \\text{Find }${ask === 'a1' ? 'a_1' : 'a_0'}.`, answer: ask === 'a1' ? L.a1 : L.a0, tol: 1e-6,
        steps: [`n=5,\\ \\sum x=${L.sx},\\ \\sum y=${L.sy_},\\ \\sum x^2=${L.sxx},\\ \\sum xy=${L.sxy}`, `a_1=\\frac{5(${L.sxy})-(${L.sx})(${L.sy_})}{5(${L.sxx})-(${L.sx})^2}=\\frac{${5 * L.sxy - L.sx * L.sy_}}{${5 * L.sxx - L.sx * L.sx}}=${fmt(L.a1, 6)}`, `a_0=\\bar y-a_1\\bar x=${fmt(L.sy_ / 5, 5)}-${fmt(L.a1, 5)}(3)=${fmt(L.a0, 6)}`, `y=${fmt(L.a0, 5)}+${fmt(L.a1, 5)}x,\\quad r^2=${fmt(L.r2, 4)}`],
        excel: (S, r0) => { x.forEach((v, i) => { S.at(1 + i, r0, v, { cls: 'input' }); S.at(1 + i, r0 + 1, y[i], { cls: 'input' }); }); S.at(0, r0, 'x', { cls: 'label' }); S.at(0, r0 + 1, 'y', { cls: 'label' }); S.at(0, r0 + 2, 'a₁ = SLOPE', { cls: 'label' }); S.at(1, r0 + 2, `=SLOPE(B${r0 + 2}:F${r0 + 2},B${r0 + 1}:F${r0 + 1})`, { cls: 'out' }); S.at(0, r0 + 3, 'a₀ = INTERCEPT', { cls: 'label' }); S.at(1, r0 + 3, `=INTERCEPT(B${r0 + 2}:F${r0 + 2},B${r0 + 1}:F${r0 + 1})`, { cls: 'out' }); return r0 + 4; },
        py: `import numpy as np\na1, a0 = np.polyfit(${JSON.stringify(x)}, ${JSON.stringify(y)}, 1)\nprint("a1 =", a1, " a0 =", a0)` };
    } },
    { id: 'interp', topic: 'Interpolation', make(r) {
      const pa = ri(r, 1, 2), pb = ri(r, -3, 3), pc = ri(r, 0, 5); const f = (t) => pa * t * t + pb * t + pc;
      const x0 = ri(r, 0, 2), x1 = x0 + ri(r, 1, 2), x2 = x1 + 2; const xs = [x0, x1, x2], ys = xs.map(f); const xe = x1 + 1;
      const T = N.divDiff(xs, ys); const v = N.newtonEval(xs, T, xe);
      return { label: 'Newton interpolation (3 points)', q: `\\text{Newton's divided differences through:}\\\\ ${xs.map((q, i) => `(${q},${ys[i]})`).join(',\\ ')}.\\\\ \\text{Estimate }y\\text{ at }x=${xe}.`, answer: v, tol: 1e-9,
        steps: [`\\text{1st: }\\frac{${ys[1]}-${ys[0]}}{${x1}-${x0}}=${fmt(T[1][0], 6)},\\quad\\frac{${ys[2]}-${ys[1]}}{${x2}-${x1}}=${fmt(T[1][1], 6)}`, `\\text{2nd: }\\frac{${fmt(T[1][1], 6)}-${fmt(T[1][0], 6)}}{${x2}-${x0}}=${fmt(T[2][0], 6)}`, `b_0=${ys[0]},\\ b_1=${fmt(T[1][0], 6)},\\ b_2=${fmt(T[2][0], 6)}`, `f(${xe})=${ys[0]}+${fmt(T[1][0], 6)}(${xe}-${x0})+${fmt(T[2][0], 6)}(${xe}-${x0})(${xe}-${x1})=${fmt(v, 6)}`.replace(/\+-/g, '-')],
        excel: (S, r0) => { xs.forEach((q, i) => { S.at(1, r0 + i, q, { cls: 'input' }); S.at(2, r0 + i, ys[i], { cls: 'input' }); }); S.at(0, r0 + 3, 'x', { cls: 'label' }); S.at(1, r0 + 3, xe, { cls: 'input' }); const Lg = (i) => [0, 1, 2].filter((j) => j !== i).map((j) => `($B$${r0 + 4}-B${r0 + 1 + j})/(B${r0 + 1 + i}-B${r0 + 1 + j})`).join('*'); S.at(0, r0 + 4, 'estimate (Lagrange)', { cls: 'label' }); S.at(1, r0 + 4, '=' + [0, 1, 2].map((i) => `C${r0 + 1 + i}*${Lg(i)}`).join('+'), { cls: 'out' }); return r0 + 5; },
        py: `from scipy.interpolate import lagrange\nprint(lagrange(${JSON.stringify(xs)}, ${JSON.stringify(ys)})(${xe}))` };
    } },
    { id: 'spline', topic: 'Splines', make(r) {
      const h = pick(r, [1, 2]); const xs = [0, h, 2 * h]; const ys = [ri(r, 0, 6), ri(r, 0, 6), ri(r, 0, 6)]; if (ys[0] - 2 * ys[1] + ys[2] === 0) ys[1] += 2;
      const s0 = (ys[1] - ys[0]) / h, s1 = (ys[2] - ys[1]) / h; const c1 = (3 * (s1 - s0)) / (4 * h);
      return { label: 'natural cubic spline c₁', q: `\\text{Natural cubic spline through:}\\\\ ${xs.map((q, i) => `(${q},${ys[i]})`).join(',\\ ')}.\\\\ \\text{Find }c_1.`, answer: c1, tol: 1e-9,
        steps: [`h=${h},\\ \\text{slopes: }\\frac{${ys[1]}-${ys[0]}}{${h}}=${fmt(s0, 5)},\\ \\frac{${ys[2]}-${ys[1]}}{${h}}=${fmt(s1, 5)}`, `\\text{natural ends: }c_0=c_2=0`, `h\\,c_0+2(h+h)\\,c_1+h\\,c_2=3(\\text{slope}_1-\\text{slope}_0)\\Rightarrow ${4 * h}c_1=3(${fmt(s1, 5)}-(${fmt(s0, 5)}))=${fmt(3 * (s1 - s0), 5)}`, `c_1=${fmt(c1, 6)}`],
        excel: (S, r0) => kv(S, r0, [['h', h], ['y0', ys[0]], ['y1', ys[1]], ['y2', ys[2]], ['c₁', `=3*((${B(r0 + 3)}-${B(r0 + 2)})/${B(r0)}-(${B(r0 + 2)}-${B(r0 + 1)})/${B(r0)})/(4*${B(r0)})`]]),
        py: `from scipy.interpolate import CubicSpline\ncs = CubicSpline(${JSON.stringify(xs)}, ${JSON.stringify(ys)}, bc_type='natural')\nprint("c1 =", cs.c[1][1])` };
    } },
    { id: 'diff', topic: 'Differentiation', make(r) {
      const [fe, de] = pick(r, [['x^2', '2*x'], ['x^3', '3*x^2'], ['2*x^2+x', '4*x+1'], ['x^3-x', '3*x^2-1']]); const f = NM.F.compile(fe), df = NM.F.compile(de);
      const x = ri(r, 1, 3), h = pick(r, [0.5, 1]); const rule = pick(r, ['forward', 'backward', 'central']);
      const a = f(x - h), m = f(x), c = f(x + h); const val = { forward: (c - m) / h, backward: (m - a) / h, central: (c - a) / (2 * h) };
      return { label: rule + ' difference', q: `\\text{${rule[0].toUpperCase() + rule.slice(1)} difference estimate of }f'(${x})\\text{ for }f(x)=${TX(fe)},\\ h=${h}`, answer: val[rule], tol: 1e-9,
        steps: [`f(${x - h})=${fmt(a, 6)},\\ f(${x})=${fmt(m, 6)},\\ f(${x + h})=${fmt(c, 6)}`, `\\text{forward}=\\frac{${fmt(c, 6)}-${fmt(m, 6)}}{${h}}=${fmt(val.forward, 6)},\\ \\text{backward}=\\frac{${fmt(m, 6)}-${fmt(a, 6)}}{${h}}=${fmt(val.backward, 6)},\\ \\text{central}=\\frac{${fmt(c, 6)}-${fmt(a, 6)}}{${2 * h}}=${fmt(val.central, 6)}`, `\\text{exact }f'(${x})=${fmt(df(x), 6)}\\text{ — central is closest}`],
        excel: (S, r0) => kv(S, r0, [['x', x], ['h', h], [rule, { forward: `=(${XE(fe, `(${B(r0)}+${B(r0 + 1)})`)}-${XE(fe, B(r0))})/${B(r0 + 1)}`, backward: `=(${XE(fe, B(r0))}-${XE(fe, `(${B(r0)}-${B(r0 + 1)})`)})/${B(r0 + 1)}`, central: `=(${XE(fe, `(${B(r0)}+${B(r0 + 1)})`)}-${XE(fe, `(${B(r0)}-${B(r0 + 1)})`)})/(2*${B(r0 + 1)})` }[rule]]]),
        py: `f = lambda x: ${PY(fe)}\nx, h = ${x}, ${h}\nprint("forward ", (f(x + h) - f(x))/h)\nprint("backward", (f(x) - f(x - h))/h)\nprint("central ", (f(x + h) - f(x - h))/(2*h))` };
    } },
  ];
  // integration: LRAM, RRAM, MRAM, Trapezoid, Simpson (n = 4)
  const QF = [['x^2', 0, 2, 8 / 3], ['x^3', 0, 2, 4], ['1/x', 1, 3, Math.log(3)], ['EXP(x)', 0, 1, Math.E - 1], ['3*x^2+2', 0, 4, 72]];
  const QNAME = { lram: 'LRAM (left rectangles)', rram: 'RRAM (right rectangles)', mram: 'MRAM (midpoint rectangles)', trap: 'Trapezoid rule', simp13: "Simpson's 1/3 rule" };
  const quadGen = (id, rules) => ({ id, topic: 'Integration', make(r) {
    const [fe, a, b, ex] = pick(r, QF); const rule = pick(r, rules); const n = 4, h = (b - a) / n; const f = NM.F.compile(fe);
    const xs = [0, 1, 2, 3, 4].map((i) => a + i * h); const ys = xs.map(f); const I = N.quad(f, a, b, n, rule);
    const all = ['lram', 'rram', 'mram', 'trap', 'simp13'].map((q) => `\\text{${q === 'simp13' ? 'Simpson' : q === 'trap' ? 'Trap' : q.toUpperCase()}}=${fmt(N.quad(f, a, b, n, q), 6)}`).join(',\\ ');
    const how = { lram: `h[f_0+f_1+f_2+f_3]=${h}(${ys.slice(0, 4).map((v) => fmt(v, 5)).join('+')})`, rram: `h[f_1+f_2+f_3+f_4]=${h}(${ys.slice(1).map((v) => fmt(v, 5)).join('+')})`, mram: `h[f(m_1)+\\dots+f(m_4)]=${h}(${xs.slice(0, 4).map((x) => fmt(f(x + h / 2), 5)).join('+')})`, trap: `\\frac h2[f_0+2f_1+2f_2+2f_3+f_4]`, simp13: `\\frac h3[f_0+4f_1+2f_2+4f_3+f_4]` }[rule];
    const w = { lram: [1, 1, 1, 1, 0], rram: [0, 1, 1, 1, 1], trap: [1, 2, 2, 2, 1], simp13: [1, 4, 2, 4, 1] }[rule]; const mult = { lram: h, rram: h, mram: h, trap: h / 2, simp13: h / 3 }[rule];
    return { label: QNAME[rule] + ', n = 4', q: `\\int_{${a}}^{${b}}${TX(fe)}\\,dx\\text{ by ${QNAME[rule]} with }n=4`, answer: I, tol: 1e-6,
      steps: [`h=\\frac{${b}-${a}}{4}=${h};\\quad ${xs.map((x, i) => `f(${fmt(x, 4)})=${fmt(ys[i], 6)}`).join(',\\ ')}`, `${how}=${fmt(I, 6)}`, `\\text{exact}=${fmt(ex, 6)},\\ \\text{error}=${fmt(Math.abs((ex - I) / ex) * 100, 4)}\\%`, `\\text{compare (n = 4): }${all}`],
      excel: (S, r0) => { S.hdr(r0, 0, ['i', rule === 'mram' ? 'midpoint' : 'x', 'f', 'weight']); for (let i = 0; i <= 4; i++) { const R = r0 + 2 + i; S.row(R - 1, 0, [i, rule === 'mram' ? (i < 4 ? xs[i] + h / 2 : '') : xs[i], rule === 'mram' && i === 4 ? '' : '=' + XE(fe, `B${R}`), rule === 'mram' ? (i < 4 ? 1 : 0) : w[i]]); } S.at(0, r0 + 6, 'I ≈', { cls: 'label' }); S.at(1, r0 + 6, `=${mult}*SUMPRODUCT(C${r0 + 2}:C${r0 + 5 + (rule === 'mram' ? 0 : 1)},D${r0 + 2}:D${r0 + 5 + (rule === 'mram' ? 0 : 1)})`, { cls: 'out' }); return r0 + 7; },
      py: `import numpy as np\nf = lambda x: ${PY(fe)}\na, b, n = ${a}, ${b}, 4\nh = (b - a)/n; x = a + h*np.arange(n + 1); y = f(x)\nprint("LRAM", h*y[:-1].sum()); print("RRAM", h*y[1:].sum()); print("MRAM", h*f(x[:-1] + h/2).sum())\nprint("Trap", h/2*(y[0] + 2*y[1:-1].sum() + y[-1])); print("Simpson", h/3*(y[0] + 4*y[1:-1:2].sum() + 2*y[2:-1:2].sum() + y[-1]))` };
  } });
  MIDTERM.push(quadGen('rect', ['lram', 'rram', 'mram']), quadGen('simp', ['trap', 'simp13']),
    { id: 'qdata', topic: 'Integration', make(r) {
      const dt = pick(r, [1, 2]); const t = [0, 1, 2, 3, 4, 5].map((i) => i * dt); const v = [0, ...[1, 2, 3, 4].map(() => ri(r, 2, 12)), ri(r, 0, 6)]; const cum = N.cumTrap(t, v); const T = cum[5];
      return { label: 'distance from speed readings', q: `\\text{Speed readings (m/s):}\\\\ ${t.map((q, i) => `v(${q})=${v[i]}`).join(',\\ ')}.\\\\ \\text{Distance by trapezoids?}`, answer: T, tol: 1e-9,
        steps: [t.slice(1).map((q, i) => `${dt}\\cdot\\frac{${v[i]}+${v[i + 1]}}{2}=${fmt(cum[i + 1] - cum[i], 5)}`).join(',\\ '), `\\text{total}=${fmt(T, 6)}\\text{ m}`],
        excel: (S, r0) => { S.hdr(r0, 0, ['t', 'v']); t.forEach((q, i) => S.row(r0 + 1 + i, 0, [q, v[i]], () => ({ cls: 'input' }))); S.at(0, r0 + 7, 'distance', { cls: 'label' }); S.at(1, r0 + 7, `=SUMPRODUCT(A${r0 + 3}:A${r0 + 7}-A${r0 + 2}:A${r0 + 6},(B${r0 + 3}:B${r0 + 7}+B${r0 + 2}:B${r0 + 6})/2)`, { cls: 'out' }); return r0 + 8; },
        py: `import numpy as np\nt = np.array(${JSON.stringify(t)}, float); v = np.array(${JSON.stringify(v)}, float)\nprint(np.sum((t[1:] - t[:-1])*(v[1:] + v[:-1])/2))` };
    } });

  // ======================= FINAL (W10–W13) — simple numbers, same methods as the lessons =======================
  const fe = (v, d = 6) => fmt(v, d);
  const FINAL = [
    { id: 'ltab', topic: 'Laplace', make(r) {
      const kind = pick(r, ['exp', 'sin', 'cos', 'tn']); const s = ri(r, 1, 4); let q, F, steps, xl, py;
      if (kind === 'exp') { const a = ri(r, 1, 4), K = ri(r, 1, 6); F = K / (s + a); q = `\\mathcal L\\{${K === 1 ? '' : K}e^{-${a === 1 ? '' : a}t}\\}`; steps = [`e^{at}\\to\\frac1{s-a}\\Rightarrow F(s)=\\frac{${K}}{s+${a}}`, `F(${s})=\\frac{${K}}{${s}+${a}}=${fe(F)}`]; xl = `=${K}/(${s}+${a})`; py = `print(${K}/(${s}+${a}))`; }
      else if (kind === 'tn') { const n = ri(r, 1, 3); const f = [1, 1, 2, 6][n]; F = f / s ** (n + 1); q = `\\mathcal L\\{t^{${n}}\\}`; steps = [`t^n\\to\\frac{n!}{s^{n+1}}\\Rightarrow F(s)=\\frac{${f}}{s^{${n + 1}}}`, `F(${s})=\\frac{${f}}{${s}^{${n + 1}}}=${fe(F)}`]; xl = `=FACT(${n})/${s}^${n + 1}`; py = `import math\nprint(math.factorial(${n})/${s}**${n + 1})`; }
      else { const w = ri(r, 1, 4); const top = kind === 'sin' ? w : s; F = top / (s * s + w * w); q = `\\mathcal L\\{\\${kind} ${w === 1 ? '' : w}t\\}`; steps = [`\\${kind}\\,\\omega t\\to\\frac{${kind === 'sin' ? '\\omega' : 's'}}{s^2+\\omega^2}\\Rightarrow F(s)=\\frac{${kind === 'sin' ? w : 's'}}{s^2+${w * w}}`, `F(${s})=\\frac{${top}}{${s * s}+${w * w}}=${fe(F)}`]; xl = `=${top}/(${s}^2+${w}^2)`; py = `print(${top}/(${s}**2 + ${w}**2))`; }
      return { label: 'Laplace table', q: `\\text{Use the table: find }${q}\\text{ and evaluate it at }s=${s}.`, answer: F, tol: 1e-6, steps, excel: (S, r0) => kv(S, r0, [['F(s)', xl]]), py };
    } },
    { id: 'pfrac', topic: 'Laplace', make(r) {
      const a = ri(r, 1, 3), b = a + ri(r, 1, 3), k = ri(r, 1, 4), A = k * (b - a), t = pick(r, [0.5, 1, 2]); const v = k * (Math.exp(-a * t) - Math.exp(-b * t));
      return { label: 'inverse Laplace by partial fractions', q: `F(s)=\\frac{${A}}{(s+${a})(s+${b})}.\\\\ \\text{Split into simple fractions, find }f(t)\\text{ and }f(${t}).`, answer: v, tol: 1e-6,
        steps: [`\\text{cover-up at }s=-${a}:\\ \\frac{${A}}{-${a}+${b}}=${k};\\quad\\text{at }s=-${b}:\\ \\frac{${A}}{-${b}+${a}}=-${k}`, `F(s)=\\frac{${k}}{s+${a}}-\\frac{${k}}{s+${b}}\\ \\Rightarrow\\ f(t)=${k === 1 ? '' : k}e^{-${a === 1 ? '' : a}t}-${k === 1 ? '' : k}e^{-${b}t}`, `f(${t})=${fe(v, 8)}`],
        excel: (S, r0) => kv(S, r0, [['k', k], ['a', a], ['b', b], ['t', t], ['f(t)', `=${B(r0)}*(EXP(-${B(r0 + 1)}*${B(r0 + 3)})-EXP(-${B(r0 + 2)}*${B(r0 + 3)}))`]]),
        py: `import sympy as sp\ns, t = sp.symbols('s t', positive=True)\nF = ${A}/((s + ${a})*(s + ${b}))\nprint(sp.apart(F, s))\nf = sp.inverse_laplace_transform(F, s, t)\nprint(f, '->', float(f.subs(t, ${t})))` };
    } },
    { id: 'ivp', topic: 'Laplace', make(r) {
      const a = ri(r, 1, 4), K = a * ri(r, 1, 5), t = pick(r, [0.5, 1, 2]); const ss = K / a; const v = ss * (1 - Math.exp(-a * t));
      return { label: 'first-order ODE by Laplace', q: `y'+${a === 1 ? '' : a}y=${K},\\ y(0)=0.\\\\ \\text{Solve with the Laplace transform and find }y(${t}).`, answer: v, tol: 1e-6,
        steps: [`sY+${a}Y=\\frac{${K}}{s}\\Rightarrow Y=\\frac{${K}}{s(s+${a})}`, `Y=\\frac{${fe(ss, 4)}}{s}-\\frac{${fe(ss, 4)}}{s+${a}}\\Rightarrow y(t)=${fe(ss, 4)}-${fe(ss, 4)}e^{-${a === 1 ? '' : a}t}`, `y(${t})=${fe(v, 8)}`],
        excel: (S, r0) => kv(S, r0, [['a', a], ['K', K], ['t', t], ['y(t)', `=${B(r0 + 1)}/${B(r0)}*(1-EXP(-${B(r0)}*${B(r0 + 2)}))`]]), py: `import math\nprint(${K}/${a}*(1 - math.exp(-${a}*${t})))` };
    } },
    { id: 'euler', topic: 'ODEs', make(r) {
      const c = ri(r, 1, 3), y0 = ri(r, 1, 4), h = pick(r, [0.5, 0.25]); const f = (t, y) => t + c * y; let y = y0, t = 0; const stps = [];
      for (let i = 0; i < 3; i++) { const k = f(t, y); const yn = y + h * k; stps.push(`y_{${i + 1}}=${fe(y)}+${h}(${fe(t, 3)}+${c === 1 ? '' : c}\\cdot${fe(y)})=${fe(yn)}`); y = yn; t += h; }
      return { label: "Euler's method, 3 steps", q: `y'=t+${c === 1 ? '' : c}y,\\ y(0)=${y0},\\ h=${h}.\\ \\text{Use Euler to find }y(${3 * h}).`, answer: y, tol: 1e-6, steps: stps,
        excel: (S, r0) => { S.hdr(r0, 0, ['t', 'y']); S.row(r0 + 1, 0, [0, y0]); for (let i = 1; i <= 3; i++) S.row(r0 + 1 + i, 0, [`=A${r0 + 1 + i}+${h}`, `=B${r0 + 1 + i}+${h}*(A${r0 + 1 + i}+${c}*B${r0 + 1 + i})`]); return r0 + 5; },
        py: `t, y, h = 0, ${y0}, ${h}\nfor i in range(3):\n    y += h*(t + ${c}*y); t += h\n    print(t, y)` };
    } },
    { id: 'heun', topic: 'ODEs', make(r) {
      const a = ri(r, 1, 3), y0 = ri(r, 1, 5), h = pick(r, [0.5, 0.25, 0.1]); const sgn = pick(r, [1, -1]); const f = (t, y) => sgn * a * y; const s1 = N.odeStep.heun(f, 0, y0, h);
      const L = `${sgn < 0 ? '-' : ''}${a === 1 ? '' : a}y`;
      return { label: 'Heun, one step', q: `y'=${L},\\ y(0)=${y0},\\ h=${h}.\\ \\text{One Heun step: }y(${h})=?`, answer: s1.y, tol: 1e-7,
        steps: [`k_1=f(0,${y0})=${fe(s1.k[0])}`, `k_2=f(${h},\\ ${y0}+${h}(${fe(s1.k[0])}))=${fe(s1.k[1])}`, `y_1=${y0}+${h}\\cdot\\frac{${fe(s1.k[0])}+${fe(s1.k[1])}}{2}=${fe(s1.y, 8)}`],
        excel: (S, r0) => kv(S, r0, [['h', h], ['y0', y0], ['k1', `=${sgn * a}*${B(r0 + 1)}`], ['k2', `=${sgn * a}*(${B(r0 + 1)}+${B(r0)}*${B(r0 + 2)})`], ['y1', `=${B(r0 + 1)}+${B(r0)}*(${B(r0 + 2)}+${B(r0 + 3)})/2`]]),
        py: `f = lambda t, y: ${sgn * a}*y\nh, y0 = ${h}, ${y0}\nk1 = f(0, y0); k2 = f(h, y0 + h*k1)\nprint(k1, k2, y0 + h*(k1 + k2)/2)` };
    } },
    { id: 'rk4', topic: 'ODEs', make(r) {
      const a = ri(r, 1, 2), y0 = ri(r, 1, 3), h = pick(r, [0.5, 0.2, 0.1]); const f = (t, y) => t - a * y; const s1 = N.odeStep.rk4(f, 0, y0, h);
      return { label: 'RK4, one step', q: `y'=t-${a === 1 ? '' : a}y,\\ y(0)=${y0},\\ h=${h}.\\ \\text{One RK4 step: }y(${h})=?`, answer: s1.y, tol: 1e-7,
        steps: s1.k.map((kk, i) => `k_${i + 1}=${fe(kk, 7)}`).concat([`y_1=y_0+\\frac h6(k_1+2k_2+2k_3+k_4)=${fe(s1.y, 8)}`]),
        excel: (S, r0) => { const f2 = (t, y) => `((${t})-${a}*(${y}))`; S.at(0, r0, 'h', { cls: 'label' }); S.at(1, r0, h, { cls: 'input' }); S.at(0, r0 + 1, 'y0', { cls: 'label' }); S.at(1, r0 + 1, y0, { cls: 'input' }); const H = B(r0), Y = B(r0 + 1);
          S.at(0, r0 + 2, 'k1', { cls: 'label' }); S.at(1, r0 + 2, '=' + f2('0', Y)); S.at(0, r0 + 3, 'k2', { cls: 'label' }); S.at(1, r0 + 3, '=' + f2(`${H}/2`, `${Y}+${H}/2*B${r0 + 3}`)); S.at(0, r0 + 4, 'k3', { cls: 'label' }); S.at(1, r0 + 4, '=' + f2(`${H}/2`, `${Y}+${H}/2*B${r0 + 4}`)); S.at(0, r0 + 5, 'k4', { cls: 'label' }); S.at(1, r0 + 5, '=' + f2(H, `${Y}+${H}*B${r0 + 5}`));
          S.at(0, r0 + 6, 'y1', { cls: 'label' }); S.at(1, r0 + 6, `=${Y}+${H}/6*(B${r0 + 3}+2*B${r0 + 4}+2*B${r0 + 5}+B${r0 + 6})`, { cls: 'out' }); return r0 + 7; },
        py: `f = lambda t, y: t - ${a}*y\nh, y0 = ${h}, ${y0}\nk1 = f(0, y0); k2 = f(h/2, y0 + h/2*k1); k3 = f(h/2, y0 + h/2*k2); k4 = f(h, y0 + h*k3)\nprint(k1, k2, k3, k4, y0 + h/6*(k1 + 2*k2 + 2*k3 + k4))` };
    } },
    { id: 'stab', topic: 'ODEs', make(r) {
      const lam = pick(r, [4, 5, 10, 20]), h = pick(r, [0.05, 0.1, 0.15, 0.25]); const m = 1 - h * lam;
      return { label: 'Euler stability', q: `y'=-${lam}y\\text{ with Euler, step }h=${h}.\\\\ \\text{Find the multiplier }1-h\\lambda\\text{. Is it stable?}`, answer: m, tol: 1e-9,
        steps: [`1-h\\lambda=1-(${h})(${lam})=${fe(m, 4)}`, `\\text{safe limit }h<\\frac2\\lambda=${fe(2 / lam, 4)}`, Math.abs(m) < 1 ? `|${fe(m, 4)}|<1\\Rightarrow\\text{stable}${m < 0 ? '\\text{ (flips sign)}' : ''}` : `|${fe(m, 4)}|\\ge1\\Rightarrow\\text{unstable}`],
        excel: (S, r0) => kv(S, r0, [['λ', lam], ['h', h], ['multiplier', `=1-${B(r0 + 1)}*${B(r0)}`], ['stable?', `=IF(ABS(${B(r0 + 2)})<1,"yes","no")`]]), py: `lam, h = ${lam}, ${h}\nm = 1 - h*lam\nprint(m, "stable" if abs(m) < 1 else "unstable")` };
    } },
    { id: 'sys', topic: 'Systems / BVP / PDE', make(r) {
      const k = ri(r, 1, 4), x0 = ri(r, 1, 3), h = pick(r, [0.5, 0.25]); let x = x0, v = 0; const stps = [];
      for (let i = 1; i <= 2; i++) { const xn = x + h * v, vn = v - h * k * x; stps.push(`\\text{step ${i}: }x=${fe(x)}+${h}(${fe(v)})=${fe(xn)},\\ \\ v=${fe(v)}+${h}(-${k}\\cdot${fe(x)})=${fe(vn)}`); x = xn; v = vn; }
      return { label: 'spring system, 2 Euler steps', q: `x''+${k === 1 ? '' : k}x=0,\\ x(0)=${x0},\\ x'(0)=0.\\\\ \\text{Write }x'=v,\\ v'=-${k === 1 ? '' : k}x\\text{ and take two Euler steps with }h=${h}.\\\\ x(${2 * h})=?`, answer: x, tol: 1e-9, steps: stps,
        excel: (S, r0) => { S.hdr(r0, 0, ['t', 'x', 'v']); S.row(r0 + 1, 0, [0, x0, 0]); for (let i = 1; i <= 2; i++) { const R = r0 + 1 + i; S.row(R, 0, [`=A${R}+${h}`, `=B${R}+${h}*C${R}`, `=C${R}-${h}*${k}*B${R}`]); } return r0 + 4; },
        py: `x, v, h = ${x0}, 0.0, ${h}\nfor i in range(2):\n    x, v = x + h*v, v - h*${k}*x\n    print(x, v)` };
    } },
    { id: 'bvp', topic: 'Systems / BVP / PDE', make(r) {
      const Q = -2 * ri(r, 1, 3), ya = ri(r, 0, 10), yb = ri(r, 0, 10); const L = 4, n = 3; const Bc = (yb - ya - (Q * L * L) / 2) / L; const y = (x) => (Q * x * x) / 2 + Bc * x + ya; const ans = y(2);
      return { label: 'BVP by finite differences', q: `y''=${Q},\\ y(0)=${ya},\\ y(4)=${yb}.\\\\ \\text{Use 3 inside points }(\\Delta x=1).\\ \\text{Find the middle value }y_2.`, answer: ans, tol: 1e-9,
        steps: [`\\text{each row: }y_{i-1}-2y_i+y_{i+1}=${Q}`, `-2y_1+y_2=${Q - ya},\\quad y_1-2y_2+y_3=${Q},\\quad y_2-2y_3=${Q - yb}`, `y_1=${fe(y(1))},\\ y_2=${fe(y(2))},\\ y_3=${fe(y(3))}`],
        excel: (S, r0) => { [[-2, 1, 0, Q - ya], [1, -2, 1, Q], [0, 1, -2, Q - yb]].forEach((row, i) => row.forEach((v, j) => S.at(1 + j, r0 + i, v, { cls: 'input' }))); S.at(0, r0 + 3, 'y1..y3', { cls: 'label' }); for (let i = 0; i < 3; i++) S.at(1 + i, r0 + 3, `=INDEX(MMULT(MINVERSE(B${r0 + 1}:D${r0 + 3}),E${r0 + 1}:E${r0 + 3}),${i + 1},1)`, { cls: 'out' }); return r0 + 4; },
        py: `import numpy as np\nA = np.array([[-2, 1, 0], [1, -2, 1], [0, 1, -2]], float)\nb = np.array([${Q - ya}, ${Q}, ${Q - yb}], float)\nprint(np.linalg.solve(A, b))` };
    } },
    { id: 'heat', topic: 'Systems / BVP / PDE', make(r) {
      const rr = pick(r, [0.25, 0.5]); const T = [ri(r, 0, 10) * 10, ri(r, 0, 10) * 10, ri(r, 0, 10) * 10]; const v = rr * (T[0] + T[2]) + (1 - 2 * rr) * T[1];
      return { label: 'heat equation, one step', q: `\\text{Explicit heat method with } r=${rr}:\\\\ T_{left}=${T[0]},\\ T_{old}=${T[1]},\\ T_{right}=${T[2]}.\\ T_{new}=?`, answer: v, tol: 1e-9,
        steps: [`T_{new}=r(T_{left}+T_{right})+(1-2r)T_{old}`, `=${rr}(${T[0]}+${T[2]})+${1 - 2 * rr}(${T[1]})=${fe(v)}`, rr === 0.5 ? '\\text{with }r=0.5\\text{ this is just the average of the neighbours}' : '\\text{safe, since }r\\le0.5'],
        excel: (S, r0) => kv(S, r0, [['r', rr], ['T left', T[0]], ['T old', T[1]], ['T right', T[2]], ['T new', `=${B(r0)}*(${B(r0 + 1)}+${B(r0 + 3)})+(1-2*${B(r0)})*${B(r0 + 2)}`]]), py: `r = ${rr}\nprint(r*(${T[0]} + ${T[2]}) + (1 - 2*r)*${T[1]})` };
    } },
    { id: 'fourier', topic: 'Fourier', make(r) {
      const A = ri(r, 1, 5), n = pick(r, [1, 2, 3, 5]); const bn = n % 2 ? (4 * A) / (n * Math.PI) : 0;
      return { label: 'square-wave Fourier coefficient', q: `\\text{Square wave }\\pm${A},\\ \\text{period }2\\pi\\text{ (odd). Find }b_${n}.`, answer: bn, tol: 1e-6,
        steps: [`\\text{odd signal}\\Rightarrow\\text{only sine terms}`, `b_n=\\frac{4A}{n\\pi}\\text{ for odd }n,\\ \\ 0\\text{ for even }n`, n % 2 ? `b_${n}=\\frac{4\\cdot${A}}{${n}\\pi}=${fe(bn, 8)}` : `n=${n}\\text{ is even}\\Rightarrow b_${n}=0`],
        excel: (S, r0) => kv(S, r0, [['A', A], ['n', n], ['bn', `=2*${B(r0)}/(${B(r0 + 1)}*PI())*(1-COS(${B(r0 + 1)}*PI()))`]]), py: `import numpy as np\nn, A = ${n}, ${A}\nprint(2*A/(n*np.pi)*(1 - np.cos(n*np.pi)))` };
    } },
    { id: 'bin', topic: 'Fourier', make(r) {
      const fs = pick(r, [100, 200, 1000]), N0 = pick(r, [50, 100, 200]); const df = fs / N0; const f0 = df * ri(r, 1, Math.floor(N0 / 2) - 1); const k = f0 / df;
      return { label: 'DFT bar number', q: `\\text{A ${f0} Hz tone is sampled at }f_s=${fs}\\text{ Hz with }N=${N0}.\\\\ \\text{Which bar }k\\text{ shows the peak?}`, answer: k, tol: 0,
        steps: [`\\Delta f=\\frac{f_s}{N}=\\frac{${fs}}{${N0}}=${fe(df)}\\text{ Hz}`, `${f0}<\\frac{f_s}{2}=${fs / 2}\\text{ Hz, so no aliasing}`, `k=\\frac{${f0}}{${fe(df)}}=${k}`],
        excel: (S, r0) => kv(S, r0, [['f', f0], ['fs', fs], ['N', N0], ['k', `=${B(r0)}/(${B(r0 + 1)}/${B(r0 + 2)})`]]), py: `f, fs, N = ${f0}, ${fs}, ${N0}\nprint(f/(fs/N))` };
    } },
    { id: 'alias', topic: 'Fourier', make(r) {
      const fs = pick(r, [100, 500, 1000]), f0 = Math.round((fs * (55 + ri(r, 0, 40))) / 100); const fa = Math.abs(f0 - Math.round(f0 / fs) * fs);
      return { label: 'aliased frequency', q: `\\text{A ${f0} Hz tone is sampled at } f_s=${fs}\\text{ Hz. At what frequency does it appear?}`, unit: 'Hz', answer: fa, tol: 0,
        steps: [`\\frac{f_s}{2}=${fs / 2}\\text{ Hz} < ${f0}\\text{ Hz}\\Rightarrow\\text{aliasing}`, `f_{fake}=|f-f_s|=|${f0}-${fs}|=${fa}\\text{ Hz}`],
        excel: (S, r0) => kv(S, r0, [['f', f0], ['fs', fs], ['alias', `=ABS(${B(r0)}-ROUND(${B(r0)}/${B(r0 + 1)},0)*${B(r0 + 1)})`]]), py: `f, fs = ${f0}, ${fs}\nprint(abs(f - round(f/fs)*fs))` };
    } },
  ];

  NM.reviewGens = { PRELIM, MIDTERM, FINAL };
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
    lessons: [mkReview(PRELIM, 'Prelim review (Weeks 1–4)'), mapLesson('Prelim', 'Everything covered by the Prelim, with links back to each lesson.', [['Week 1 — Errors', ['true / approximate / relative error, significant figures', 'round-off error: how computers store numbers, cancellation', 'truncation error: Taylor & Maclaurin series', 'how errors grow (error propagation)']], ['Week 2 — Bracketing methods', ['graphical & incremental search', 'bisection (and how many iterations you need)', 'false position']], ['Week 3 — Open methods', ['fixed-point iteration', 'Newton–Raphson', 'secant']], ['Week 4 — Linear systems', ['matrix algebra: determinant, inverse, Cramer’s rule', 'Gaussian elimination with partial pivoting', 'LU (Doolittle) and Cholesky decomposition', 'norms and condition number']]])] });
  NM.addWeek({ week: 9, exam: true, clo: 'CLO 2, 3', title: 'Midterm Review & Exam Workbench', outcome: 'Midterm Examination — iterative solvers, eigenvalues, curve fitting & interpolation, numerical differentiation & integration.', lab: 'Midterm Laboratory Examination',
    lessons: [mkReview(MIDTERM, 'Midterm review (Weeks 6–8)'), mapLesson('Midterm', 'Everything covered by the Midterm.', [['Week 6', ['Gauss–Jacobi and Gauss–Seidel, diagonal dominance', 'eigenvalues of a 2×2 by hand', 'power method for the biggest eigenvalue']], ['Week 7', ['best-fit line by least squares, r²; curved data with ln y', 'multiple regression (normal equations)', 'Newton & Lagrange interpolation, linear & cubic splines']], ['Week 8', ['forward, backward and central differences', 'LRAM, RRAM, MRAM, trapezoid and Simpson — which is most accurate', 'integrating measured data with trapezoids']]])] });
  NM.addWeek({ week: 14, exam: true, clo: 'CLO 4', title: 'Final Review & Project Showcase', outcome: 'Final Examination — Laplace transform, numerical ODEs (Euler to RK4), systems, BVPs & the heat equation, Fourier series & the DFT; project presentation & defense.', lab: 'Final Laboratory Examination; Numerical Modeling Project Presentation and Defense',
    lessons: [mkReview(FINAL, 'Final review (Weeks 10–13)'), mapLesson('Final', 'Everything covered by the Final.', [['Week 10 — Laplace transform', ['the Laplace table and the two shift rules', 'solving ODEs: transform, solve for Y(s), partial fractions, back to time', 'poles: smooth vs ringing; unit step, impulse and convolution']], ['Week 11 — One-step ODE methods', ['Euler, Heun, Midpoint and RK4 — which is most accurate', 'step size: halving h and the error', 'stability: Euler multiplier 1 − hλ, safe step h < 2/λ']], ['Week 12 — Systems, BVPs, heat', ['second-order ODE → two first-order equations (springs, RLC)', 'boundary value problems: shooting and finite differences', 'heat equation, explicit method, r ≤ ½']], ['Week 13 — Fourier', ['Fourier series: aₙ, bₙ, symmetry shortcuts', 'DFT/FFT: bar spacing fs/N, bar number, Nyquist limit fs/2', 'aliasing and simple filtering']]]), project] });
})();
