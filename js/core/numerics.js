/* =====================================================================
 * numerics.js — algorithm library (pure functions, no UI)
 * Every iterative routine returns its full history so the lecture view
 * can animate it step by step.
 * ===================================================================== */
(function () {
  const NM = (window.NM = window.NM || {});
  const N = {};
  const abs = Math.abs;

  N.linspace = (a, b, n) => Array.from({ length: n }, (_, i) => a + ((b - a) * i) / (n - 1));
  N.relErr = (xn, xo) => (xn !== 0 ? abs((xn - xo) / xn) * 100 : NaN);
  N.dnum = (f, x, h = 1e-6) => (f(x + h) - f(x - h)) / (2 * h);
  N.scarborough = (n) => 0.5 * 10 ** (2 - n); // εs (%) for n significant figures

  // ---------------- roots: bracketing ----------------
  N.incSearch = (f, a, b, dx) => {
    const out = []; let x = a, fx = f(a), k = 0;
    while (x < b - 1e-12 && k < 5000) {
      const x2 = Math.min(x + dx, b), f2 = f(x2);
      out.push({ i: ++k, x1: x, x2, f1: fx, f2, change: Math.sign(fx) !== Math.sign(f2) && isFinite(fx) && isFinite(f2) });
      x = x2; fx = f2;
    }
    return out;
  };
  N.bisectIterations = (a, b, tol) => Math.ceil(Math.log2((b - a) / tol));

  // method: 'bisection' | 'falsepos' | 'modfalsepos'
  N.bracket = (f, a, b, { method = 'bisection', tol = 1e-4, maxIt = 50 } = {}) => {
    const rows = []; let fa = f(a), fb = f(b), xr = NaN, xold = NaN, ia = 0, ib = 0;
    for (let i = 1; i <= maxIt; i++) {
      let fac = fa, fbc = fb;
      if (method === 'modfalsepos') { if (ia >= 2) fac = fa / 2 ** (ia - 1); if (ib >= 2) fbc = fb / 2 ** (ib - 1); }
      xr = method === 'bisection' ? (a + b) / 2 : b - (fbc * (a - b)) / (fac - fbc);
      const fr = f(xr);
      const ea = i > 1 ? N.relErr(xr, xold) : NaN;
      const test = fa * fr;
      rows.push({ i, a, b, fa, fb, xr, fr, ea, test, width: b - a });
      if (fr === 0 || (i > 1 && ea < tol)) break;
      if (test < 0) { b = xr; fb = fr; ib = 0; ia++; } else { a = xr; fa = fr; ia = 0; ib++; }
      xold = xr;
    }
    return rows;
  };

  // ---------------- roots: open ----------------
  N.fixedPoint = (g, x0, { tol = 1e-6, maxIt = 40 } = {}) => {
    const rows = []; let x = x0;
    for (let i = 1; i <= maxIt; i++) {
      const xn = g(x); const ea = N.relErr(xn, x);
      rows.push({ i, x, xn, ea });
      if (!isFinite(xn) || abs(xn) > 1e12) break;
      x = xn; if (ea < tol) break;
    }
    return rows;
  };
  N.newton = (f, df, x0, { tol = 1e-6, maxIt = 40, m = 1 } = {}) => {
    const rows = []; let x = x0;
    for (let i = 1; i <= maxIt; i++) {
      const fx = f(x), d = df(x); const xn = x - (m * fx) / d; const ea = N.relErr(xn, x);
      rows.push({ i, x, fx, dfx: d, xn, ea });
      if (!isFinite(xn) || abs(xn) > 1e12) break;
      x = xn; if (ea < tol || fx === 0) break;
    }
    return rows;
  };
  N.secant = (f, x0, x1, { tol = 1e-6, maxIt = 40 } = {}) => {
    const rows = [];
    for (let i = 1; i <= maxIt; i++) {
      const f0 = f(x0), f1 = f(x1); const xn = x1 - (f1 * (x0 - x1)) / (f0 - f1); const ea = N.relErr(xn, x1);
      rows.push({ i, x0, x1, f0, f1, xn, ea });
      if (!isFinite(xn) || abs(xn) > 1e12) break;
      x0 = x1; x1 = xn; if (ea < tol) break;
    }
    return rows;
  };
  N.modSecant = (f, x0, delta, { tol = 1e-6, maxIt = 40 } = {}) => {
    const rows = []; let x = x0;
    for (let i = 1; i <= maxIt; i++) {
      const fx = f(x), fxd = f(x + delta * x); const xn = x - (delta * x * fx) / (fxd - fx); const ea = N.relErr(xn, x);
      rows.push({ i, x, fx, fxd, xn, ea });
      if (!isFinite(xn) || abs(xn) > 1e12) break;
      x = xn; if (ea < tol) break;
    }
    return rows;
  };
  // order of convergence estimate from successive iterates around true root
  N.convOrder = (xs, root) => {
    const e = xs.map((x) => abs(x - root));
    return e.map((_, k) => (k >= 2 && e[k] > 0 && e[k - 1] > 0 && e[k - 2] > 0 ? Math.log(e[k] / e[k - 1]) / Math.log(e[k - 1] / e[k - 2]) : NaN));
  };
  // Newton for systems: F returns vector, J returns matrix
  N.newtonSystem = (F, J, x0, { tol = 1e-8, maxIt = 25 } = {}) => {
    const rows = []; let x = x0.slice();
    for (let i = 1; i <= maxIt; i++) {
      const Fx = F(x), Jx = J(x); const dx = N.solve(Jx, Fx.map((v) => -v));
      const xn = x.map((v, k) => v + dx[k]);
      const ea = Math.max(...xn.map((v, k) => N.relErr(v, x[k])));
      rows.push({ i, x: x.slice(), F: Fx, J: Jx, dx, xn, ea, norm: Math.hypot(...Fx) });
      if (!xn.every(isFinite)) break;
      x = xn; if (ea < tol) break;
    }
    return rows;
  };
  N.jacobianNum = (F, x, h = 1e-6) => {
    const f0 = F(x); return f0.map((_, i) => x.map((_, j) => { const xp = x.slice(), xm = x.slice(); xp[j] += h; xm[j] -= h; return (F(xp)[i] - F(xm)[i]) / (2 * h); }));
  };

  // ---------------- complex + polynomial roots ----------------
  const C = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1]], sub: (a, b) => [a[0] - b[0], a[1] - b[1]],
    mul: (a, b) => [a[0] * b[0] - a[1] * b[1], a[0] * b[1] + a[1] * b[0]],
    div: (a, b) => { const d = b[0] * b[0] + b[1] * b[1]; return [(a[0] * b[0] + a[1] * b[1]) / d, (a[1] * b[0] - a[0] * b[1]) / d]; },
    abs: (a) => Math.hypot(a[0], a[1]),
  };
  N.C = C;
  // coefficients highest power first: [a_n, ..., a_0]
  N.polyEvalC = (p, z) => p.reduce((acc, c) => C.add(C.mul(acc, z), [c, 0]), [0, 0]);
  N.polyRoots = (p) => {
    while (p.length > 1 && p[0] === 0) p = p.slice(1);
    const n = p.length - 1; if (n < 1) return [];
    const a = p.map((c) => c / p[0]);
    let z = Array.from({ length: n }, (_, k) => { const r = 1 + Math.max(...a.slice(1).map(abs)); const t = (2 * Math.PI * k) / n + 0.4; return [r * 0.9 * Math.cos(t), r * 0.9 * Math.sin(t)]; });
    for (let it = 0; it < 500; it++) {
      let delta = 0;
      z = z.map((zi, i) => {
        let den = [1, 0]; z.forEach((zj, j) => { if (j !== i) den = C.mul(den, C.sub(zi, zj)); });
        const step = C.div(N.polyEvalC(a, zi), den); delta = Math.max(delta, C.abs(step));
        return C.sub(zi, step);
      });
      if (delta < 1e-14) break;
    }
    return z.map(([re, im]) => [abs(re) < 1e-10 ? 0 : re, abs(im) < 1e-9 ? 0 : im]).sort((u, v) => v[0] - u[0] || v[1] - u[1]);
  };
  N.polyMul = (a, b) => { const r = Array(a.length + b.length - 1).fill(0); a.forEach((x, i) => b.forEach((y, j) => (r[i + j] += x * y))); return r; };
  N.polyEval = (p, x) => p.reduce((acc, c) => acc * x + c, 0);
  N.polyDer = (p) => p.slice(0, -1).map((c, i) => c * (p.length - 1 - i));

  // ---------------- linear algebra ----------------
  N.clone = (A) => A.map((r) => r.slice());
  N.eye = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => +(i === j)));
  N.T = (A) => A[0].map((_, j) => A.map((r) => r[j]));
  N.matMul = (A, B) => A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  N.matVec = (A, x) => A.map((r) => r.reduce((s, v, k) => s + v * x[k], 0));
  N.dot = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
  N.norm2 = (v) => Math.sqrt(N.dot(v, v));
  N.normInf = (v) => Math.max(...v.map(abs));
  N.matNorm = (A, kind = 'inf') => {
    if (kind === 'inf') return Math.max(...A.map((r) => r.reduce((s, v) => s + abs(v), 0)));
    if (kind === '1') return Math.max(...A[0].map((_, j) => A.reduce((s, r) => s + abs(r[j]), 0)));
    return Math.sqrt(A.reduce((s, r) => s + r.reduce((t, v) => t + v * v, 0), 0));
  };
  N.solve = (A, b) => {
    const n = A.length; const M = A.map((r, i) => [...r, b[i]]);
    for (let k = 0; k < n; k++) {
      let p = k; for (let i = k + 1; i < n; i++) if (abs(M[i][k]) > abs(M[p][k])) p = i;
      [M[p], M[k]] = [M[k], M[p]];
      for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; for (let j = k; j <= n; j++) M[i][j] -= f * M[k][j]; }
    }
    const x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; }
    return x;
  };
  N.det = (A) => {
    const n = A.length, M = N.clone(A); let d = 1;
    for (let k = 0; k < n; k++) {
      let p = k; for (let i = k + 1; i < n; i++) if (abs(M[i][k]) > abs(M[p][k])) p = i;
      if (abs(M[p][k]) < 1e-300) return 0;
      if (p !== k) { [M[p], M[k]] = [M[k], M[p]]; d = -d; }
      d *= M[k][k];
      for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; for (let j = k; j < n; j++) M[i][j] -= f * M[k][j]; }
    }
    return d;
  };
  N.inv = (A) => {
    const n = A.length; const M = A.map((r, i) => [...r, ...N.eye(n)[i]]);
    for (let k = 0; k < n; k++) {
      let p = k; for (let i = k + 1; i < n; i++) if (abs(M[i][k]) > abs(M[p][k])) p = i;
      if (abs(M[p][k]) < 1e-14) return null;
      [M[p], M[k]] = [M[k], M[p]]; const pv = M[k][k];
      for (let j = 0; j < 2 * n; j++) M[k][j] /= pv;
      for (let i = 0; i < n; i++) if (i !== k) { const f = M[i][k]; for (let j = 0; j < 2 * n; j++) M[i][j] -= f * M[k][j]; }
    }
    return M.map((r) => r.slice(n));
  };
  N.rank = (A, tol = 1e-10) => {
    const M = N.clone(A); const m = M.length, n = M[0].length; let r = 0;
    for (let c = 0; c < n && r < m; c++) {
      let p = r; for (let i = r + 1; i < m; i++) if (abs(M[i][c]) > abs(M[p][c])) p = i;
      if (abs(M[p][c]) < tol) continue;
      [M[p], M[r]] = [M[r], M[p]];
      for (let i = r + 1; i < m; i++) { const f = M[i][c] / M[r][c]; for (let j = c; j < n; j++) M[i][j] -= f * M[r][j]; }
      r++;
    }
    return r;
  };
  N.cond = (A, kind = 'inf') => { const Ai = N.inv(A); return Ai ? N.matNorm(A, kind) * N.matNorm(Ai, kind) : Infinity; };
  N.hilbert = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => 1 / (i + j + 1)));

  // Gaussian elimination / Gauss-Jordan snapshots for animation
  N.gaussSteps = (A, b, { pivot = true, jordan = false } = {}) => {
    const n = A.length; const M = A.map((r, i) => [...r, b[i]]); const steps = [];
    const snap = (desc, extra = {}) => steps.push({ M: N.clone(M), desc, ...extra });
    snap('Augmented matrix [A | b]');
    for (let k = 0; k < n; k++) {
      if (pivot) {
        let p = k; for (let i = k + 1; i < n; i++) if (abs(M[i][k]) > abs(M[p][k])) p = i;
        if (p !== k) { [M[p], M[k]] = [M[k], M[p]]; snap(`Partial pivoting: swap R${k + 1} ↔ R${p + 1} (largest |a| in column ${k + 1})`, { swap: [k, p], k }); }
      }
      if (abs(M[k][k]) < 1e-14) { snap(`Zero pivot in column ${k + 1} — elimination fails without pivoting`, { k, fail: true }); return steps; }
      if (jordan) {
        const pv = M[k][k]; for (let j = 0; j <= n; j++) M[k][j] /= pv;
        snap(`Normalize: R${k + 1} ← R${k + 1} / ${fmt(pv)}`, { k, row: k });
      }
      for (let i = jordan ? 0 : k + 1; i < n; i++) {
        if (i === k) continue;
        const f = M[i][k] / M[k][k]; if (f === 0) continue;
        for (let j = 0; j <= n; j++) M[i][j] -= f * M[k][j];
        M[i][k] = 0;
        snap(`R${i + 1} ← R${i + 1} − (${fmt(f)})·R${k + 1}`, { k, row: i, factor: f });
      }
    }
    if (!jordan) {
      const x = Array(n).fill(0);
      for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / M[i][i]; snap(`Back substitution: x${i + 1} = ${fmt(x[i])}`, { back: i, x: x.slice() }); }
      steps.x = x;
    } else steps.x = M.map((r) => r[n]);
    return steps;
  };
  const fmt = (v) => NM.fmt ? NM.fmt(v, 5) : String(+v.toPrecision(5));

  N.luDoolittle = (A) => {
    const n = A.length; const L = N.eye(n), U = A.map((r) => r.map(() => 0));
    for (let i = 0; i < n; i++) {
      for (let k = i; k < n; k++) { let s = 0; for (let j = 0; j < i; j++) s += L[i][j] * U[j][k]; U[i][k] = A[i][k] - s; }
      for (let k = i + 1; k < n; k++) { let s = 0; for (let j = 0; j < i; j++) s += L[k][j] * U[j][i]; L[k][i] = (A[k][i] - s) / U[i][i]; }
    }
    return { L, U };
  };
  N.luCrout = (A) => {
    const n = A.length; const L = A.map((r) => r.map(() => 0)), U = N.eye(n);
    for (let j = 0; j < n; j++) {
      for (let i = j; i < n; i++) { let s = 0; for (let k = 0; k < j; k++) s += L[i][k] * U[k][j]; L[i][j] = A[i][j] - s; }
      for (let i = j + 1; i < n; i++) { let s = 0; for (let k = 0; k < j; k++) s += L[j][k] * U[k][i]; U[j][i] = (A[j][i] - s) / L[j][j]; }
    }
    return { L, U };
  };
  N.cholesky = (A) => {
    const n = A.length; const L = A.map((r) => r.map(() => 0));
    for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
      let s = 0; for (let k = 0; k < j; k++) s += L[i][k] * L[j][k];
      if (i === j) { const v = A[i][i] - s; if (v <= 0) return null; L[i][j] = Math.sqrt(v); } else L[i][j] = (A[i][j] - s) / L[j][j];
    }
    return { L, U: N.T(L) };
  };
  N.forwardSub = (L, b) => { const y = []; for (let i = 0; i < b.length; i++) { let s = b[i]; for (let j = 0; j < i; j++) s -= L[i][j] * y[j]; y.push(s / L[i][i]); } return y; };
  N.backSub = (U, y) => { const n = y.length, x = Array(n).fill(0); for (let i = n - 1; i >= 0; i--) { let s = y[i]; for (let j = i + 1; j < n; j++) s -= U[i][j] * x[j]; x[i] = s / U[i][i]; } return x; };
  N.thomas = (a, b, c, d) => { // sub, main, super, rhs
    const n = b.length, cp = Array(n), dp = Array(n), x = Array(n);
    cp[0] = c[0] / b[0]; dp[0] = d[0] / b[0];
    for (let i = 1; i < n; i++) { const m = b[i] - a[i] * cp[i - 1]; cp[i] = (c[i] || 0) / m; dp[i] = (d[i] - a[i] * dp[i - 1]) / m; }
    x[n - 1] = dp[n - 1]; for (let i = n - 2; i >= 0; i--) x[i] = dp[i] - cp[i] * x[i + 1];
    return x;
  };
  N.diagDominant = (A) => A.every((r, i) => abs(r[i]) > r.reduce((s, v, j) => s + (j === i ? 0 : abs(v)), 0));

  // iterative solvers: method 'jacobi' | 'gs' | 'sor'
  N.iterSolve = (A, b, { method = 'gs', w = 1.2, x0, tol = 1e-6, maxIt = 60 } = {}) => {
    const n = A.length; let x = x0 ? x0.slice() : Array(n).fill(0); const hist = [{ k: 0, x: x.slice(), ea: NaN, res: N.normInf(N.matVec(A, x).map((v, i) => b[i] - v)) }];
    for (let k = 1; k <= maxIt; k++) {
      const xo = x.slice(); const xn = method === 'jacobi' ? x.slice() : x;
      for (let i = 0; i < n; i++) {
        let s = b[i]; for (let j = 0; j < n; j++) if (j !== i) s -= A[i][j] * (method === 'jacobi' ? xo[j] : xn[j]);
        const gs = s / A[i][i];
        xn[i] = method === 'sor' ? w * gs + (1 - w) * xo[i] : gs;
      }
      x = xn;
      const ea = Math.max(...x.map((v, i) => N.relErr(v, xo[i])));
      const res = N.normInf(N.matVec(A, x).map((v, i) => b[i] - v));
      hist.push({ k, x: x.slice(), ea, res });
      if (!x.every(isFinite) || res > 1e14) break;
      if (ea < tol) break;
    }
    return hist;
  };

  // eigen
  N.powerMethod = (A, x0, { tol = 1e-6, maxIt = 50, inverse = false, shift = 0 } = {}) => {
    const n = A.length; let B = A;
    if (inverse || shift) { B = A.map((r, i) => r.map((v, j) => v - (i === j ? shift : 0))); }
    const Binv = inverse ? N.inv(B) : null;
    let x = x0 ? x0.slice() : Array(n).fill(1); let lam = 0; const rows = [];
    for (let k = 1; k <= maxIt; k++) {
      const y = inverse ? N.matVec(Binv, x) : N.matVec(B, x);
      let idx = 0; y.forEach((v, i) => { if (abs(v) > abs(y[idx])) idx = i; });
      const ln = y[idx]; const xn = y.map((v) => v / ln);
      const ea = N.relErr(ln, lam);
      const eig = inverse ? 1 / ln + shift : ln + shift;
      rows.push({ k, x: x.slice(), y, lam: ln, eig, xn, ea });
      x = xn; lam = ln; if (ea < tol) break;
    }
    return rows;
  };
  // Faddeev–LeVerrier characteristic polynomial (highest power first, monic, det(λI−A))
  N.charPoly = (A) => {
    const n = A.length; let M = A.map((r) => r.map(() => 0)); const c = [1];
    for (let k = 1; k <= n; k++) {
      const AM = N.matMul(A, M); const Mk = AM.map((r, i) => r.map((v, j) => v + (i === j ? c[k - 1] : 0)));
      const AMk = N.matMul(A, Mk); const tr = AMk.reduce((s, r, i) => s + r[i], 0);
      c.push(-tr / k); M = Mk;
    }
    return c;
  };
  N.eigvals = (A) => N.polyRoots(N.charPoly(A));
  N.nullVec = (A, lam) => { // eigenvector for real λ
    const n = A.length; const B = A.map((r, i) => r.map((v, j) => v - (i === j ? lam : 0)));
    // inverse iteration with tiny perturbation
    const Bp = B.map((r, i) => r.map((v, j) => v + (i === j ? 1e-10 * (1 + abs(lam)) : 0)));
    let x = Array.from({ length: n }, (_, i) => 1 + 0.1 * i);
    for (let k = 0; k < 6; k++) { const y = N.solve(Bp, x); const m = Math.max(...y.map(abs)); let idx = y.findIndex((v) => abs(v) === m); x = y.map((v) => v / y[idx]); }
    return x;
  };
  N.symEig = (A) => { // Jacobi rotation for symmetric matrices
    const n = A.length; let a = N.clone(A); let V = N.eye(n);
    for (let sweep = 0; sweep < 100; sweep++) {
      let off = 0; for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) off += a[i][j] ** 2;
      if (off < 1e-22) break;
      for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) {
        if (abs(a[p][q]) < 1e-15) continue;
        const th = (a[q][q] - a[p][p]) / (2 * a[p][q]); const t = Math.sign(th || 1) / (abs(th) + Math.sqrt(th * th + 1));
        const c = 1 / Math.sqrt(t * t + 1), s = t * c;
        for (let k = 0; k < n; k++) { const akp = a[k][p], akq = a[k][q]; a[k][p] = c * akp - s * akq; a[k][q] = s * akp + c * akq; }
        for (let k = 0; k < n; k++) { const apk = a[p][k], aqk = a[q][k]; a[p][k] = c * apk - s * aqk; a[q][k] = s * apk + c * aqk; }
        for (let k = 0; k < n; k++) { const vkp = V[k][p], vkq = V[k][q]; V[k][p] = c * vkp - s * vkq; V[k][q] = s * vkp + c * vkq; }
      }
    }
    const vals = a.map((r, i) => r[i]); const idx = vals.map((_, i) => i).sort((i, j) => vals[i] - vals[j]);
    return { vals: idx.map((i) => vals[i]), vecs: idx.map((i) => V.map((r) => r[i])) };
  };

  // ---------------- regression & interpolation ----------------
  N.linReg = (x, y) => {
    const n = x.length; const sx = x.reduce((a, b) => a + b, 0), sy = y.reduce((a, b) => a + b, 0);
    const sxx = x.reduce((a, b) => a + b * b, 0), sxy = x.reduce((a, b, i) => a + b * y[i], 0);
    const a1 = (n * sxy - sx * sy) / (n * sxx - sx * sx), a0 = sy / n - (a1 * sx) / n;
    const ybar = sy / n; const St = y.reduce((s, v) => s + (v - ybar) ** 2, 0); const Sr = y.reduce((s, v, i) => s + (v - a0 - a1 * x[i]) ** 2, 0);
    return { a0, a1, St, Sr, r2: (St - Sr) / St, syx: Math.sqrt(Sr / (n - 2)), sy: Math.sqrt(St / (n - 1)), n, sx, sy_: sy, sxx, sxy };
  };
  N.polyFit = (x, y, m) => {
    const n = x.length; const A = Array.from({ length: m + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => x.reduce((s, v) => s + v ** (i + j), 0)));
    const b = Array.from({ length: m + 1 }, (_, i) => x.reduce((s, v, k) => s + v ** i * y[k], 0));
    const a = N.solve(A, b); // a0..am
    const f = (t) => a.reduce((s, c, i) => s + c * t ** i, 0);
    const ybar = y.reduce((s, v) => s + v, 0) / n; const St = y.reduce((s, v) => s + (v - ybar) ** 2, 0); const Sr = y.reduce((s, v, i) => s + (v - f(x[i])) ** 2, 0);
    return { a, f, A, b, r2: 1 - Sr / St, syx: Math.sqrt(Sr / Math.max(1, n - (m + 1))), Sr, St };
  };
  N.multiReg = (X, y) => { // X: rows of [x1,x2,...]
    const Z = X.map((r) => [1, ...r]); const ZT = N.T(Z); const A = N.matMul(ZT, Z); const b = N.matVec(ZT, y); const a = N.solve(A, b);
    const n = y.length, ybar = y.reduce((s, v) => s + v, 0) / n; const yh = Z.map((r) => N.dot(r, a));
    const St = y.reduce((s, v) => s + (v - ybar) ** 2, 0); const Sr = y.reduce((s, v, i) => s + (v - yh[i]) ** 2, 0);
    return { a, r2: 1 - Sr / St, syx: Math.sqrt(Sr / (n - a.length)), A, b };
  };
  N.divDiff = (x, y) => {
    const n = x.length; const T = [y.slice()];
    for (let j = 1; j < n; j++) { const prev = T[j - 1]; T.push(prev.slice(0, n - j).map((_, i) => (prev[i + 1] - prev[i]) / (x[i + j] - x[i]))); }
    return T; // T[j][i] = f[x_i..x_{i+j}]
  };
  N.newtonEval = (x, T, t, order) => { const m = order ?? x.length - 1; let s = 0, p = 1; for (let j = 0; j <= m; j++) { s += T[j][0] * p; p *= t - x[j]; } return s; };
  N.lagrangeL = (x, i, t) => x.reduce((p, xj, j) => (j === i ? p : (p * (t - xj)) / (x[i] - xj)), 1);
  N.lagrange = (x, y, t) => y.reduce((s, yi, i) => s + yi * N.lagrangeL(x, i, t), 0);
  N.findSeg = (x, t) => { let i = 0; while (i < x.length - 2 && t > x[i + 1]) i++; return i; };
  N.linSpline = (x, y) => (t) => { const i = N.findSeg(x, t); return y[i] + ((y[i + 1] - y[i]) / (x[i + 1] - x[i])) * (t - x[i]); };
  N.quadSpline = (x, y) => { // Chapra: a1 = 0 on first interval
    const n = x.length - 1; const a = [], b = [], c = [];
    let bi = (y[1] - y[0]) / (x[1] - x[0]); a.push(0); b.push(bi); c.push(y[0]);
    for (let i = 1; i < n; i++) { const h = x[i + 1] - x[i]; const bn = 2 * a[i - 1] * (x[i] - x[i - 1]) + b[i - 1]; const an = (y[i + 1] - y[i] - bn * h) / (h * h); a.push(an); b.push(bn); c.push(y[i]); }
    return { coef: a.map((ai, i) => [ai, b[i], c[i]]), f: (t) => { const i = N.findSeg(x, t); const d = t - x[i]; return a[i] * d * d + b[i] * d + c[i]; } };
  };
  N.cubicSpline = (x, y) => { // natural
    const n = x.length - 1; const h = x.slice(0, n).map((v, i) => x[i + 1] - v);
    const sub = [0], main = [1], sup = [0], rhs = [0];
    for (let i = 1; i < n; i++) { sub.push(h[i - 1]); main.push(2 * (h[i - 1] + h[i])); sup.push(h[i]); rhs.push(3 * ((y[i + 1] - y[i]) / h[i] - (y[i] - y[i - 1]) / h[i - 1])); }
    sub.push(0); main.push(1); sup.push(0); rhs.push(0);
    const c = N.thomas(sub, main, sup, rhs);
    const b = [], d = [];
    for (let i = 0; i < n; i++) { b.push((y[i + 1] - y[i]) / h[i] - (h[i] * (2 * c[i] + c[i + 1])) / 3); d.push((c[i + 1] - c[i]) / (3 * h[i])); }
    return { h, c, b, d, f: (t) => { const i = N.findSeg(x, t); const s = t - x[i]; return y[i] + b[i] * s + c[i] * s * s + d[i] * s * s * s; } };
  };

  // ---------------- differentiation & integration ----------------
  N.fd = {
    forward: (f, x, h) => (f(x + h) - f(x)) / h,
    backward: (f, x, h) => (f(x) - f(x - h)) / h,
    central: (f, x, h) => (f(x + h) - f(x - h)) / (2 * h),
    forward2: (f, x, h) => (-f(x + 2 * h) + 4 * f(x + h) - 3 * f(x)) / (2 * h),
    backward2: (f, x, h) => (3 * f(x) - 4 * f(x - h) + f(x - 2 * h)) / (2 * h),
    central4: (f, x, h) => (-f(x + 2 * h) + 8 * f(x + h) - 8 * f(x - h) + f(x - 2 * h)) / (12 * h),
    second: (f, x, h) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h),
  };
  N.quad = (f, a, b, n, rule) => {
    const h = (b - a) / n; let s = 0;
    switch (rule) {
      case 'lram': for (let i = 0; i < n; i++) s += f(a + i * h); return s * h;
      case 'rram': for (let i = 1; i <= n; i++) s += f(a + i * h); return s * h;
      case 'mram': for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h); return s * h;
      case 'trap': s = (f(a) + f(b)) / 2; for (let i = 1; i < n; i++) s += f(a + i * h); return s * h;
      case 'simp13': if (n % 2) return NaN; s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3;
      case 'simp38': if (n % 3) return NaN; s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 3 ? 3 : 2) * f(a + i * h); return (3 * h * s) / 8;
    }
    return NaN;
  };
  N.weights = (rule, n) => Array.from({ length: n + 1 }, (_, i) => {
    if (rule === 'trap') return i === 0 || i === n ? 0.5 : 1;
    if (rule === 'simp13') return i === 0 || i === n ? 1 : i % 2 ? 4 : 2;
    if (rule === 'simp38') return i === 0 || i === n ? 1 : i % 3 ? 3 : 2;
    if (rule === 'lram') return i === n ? 0 : 1;
    if (rule === 'rram') return i === 0 ? 0 : 1;
    return 1;
  });
  N.trapData = (x, y) => x.slice(1).reduce((s, xi, i) => s + ((xi - x[i]) * (y[i] + y[i + 1])) / 2, 0);
  N.cumTrap = (x, y) => { const out = [0]; for (let i = 1; i < x.length; i++) out.push(out[i - 1] + ((x[i] - x[i - 1]) * (y[i] + y[i - 1])) / 2); return out; };
  N.romberg = (f, a, b, levels = 5) => {
    const R = [];
    for (let k = 0; k < levels; k++) {
      R.push([N.quad(f, a, b, 2 ** k, 'trap')]);
      for (let j = 1; j <= k; j++) R[k].push((4 ** j * R[k][j - 1] - R[k - 1][j - 1]) / (4 ** j - 1));
    }
    return R;
  };
  N.GL = {
    1: [[0], [2]], 2: [[-0.5773502691896257, 0.5773502691896257], [1, 1]],
    3: [[-0.7745966692414834, 0, 0.7745966692414834], [0.5555555555555556, 0.8888888888888888, 0.5555555555555556]],
    4: [[-0.8611363115940526, -0.3399810435848563, 0.3399810435848563, 0.8611363115940526], [0.3478548451374538, 0.6521451548625461, 0.6521451548625461, 0.3478548451374538]],
    5: [[-0.906179845938664, -0.5384693101056831, 0, 0.5384693101056831, 0.906179845938664], [0.2369268850561891, 0.4786286704993665, 0.5688888888888889, 0.4786286704993665, 0.2369268850561891]],
    6: [[-0.932469514203152, -0.6612093864662645, -0.2386191860831969, 0.2386191860831969, 0.6612093864662645, 0.932469514203152], [0.1713244923791704, 0.3607615730481386, 0.467913934572691, 0.467913934572691, 0.3607615730481386, 0.1713244923791704]],
  };
  N.gaussLegendre = (f, a, b, n) => { const [xs, ws] = N.GL[n]; const c1 = (b - a) / 2, c0 = (b + a) / 2; return c1 * xs.reduce((s, x, i) => s + ws[i] * f(c0 + c1 * x), 0); };
  N.simpsonAdaptive = (f, a, b, n = 2000) => N.quad(f, a, b, n % 2 ? n + 1 : n, 'simp13');

  // ---------------- ODEs ----------------
  // f(t, y) scalar or vector (array) — returns history [{t, y, k?}]
  const axpy = (y, h, k) => (Array.isArray(y) ? y.map((v, i) => v + h * k[i]) : y + h * k);
  N.odeStep = {
    euler: (f, t, y, h) => { const k1 = f(t, y); return { y: axpy(y, h, k1), k: [k1] }; },
    heun: (f, t, y, h) => { const k1 = f(t, y); const k2 = f(t + h, axpy(y, h, k1)); const kk = Array.isArray(y) ? k1.map((v, i) => (v + k2[i]) / 2) : (k1 + k2) / 2; return { y: axpy(y, h, kk), k: [k1, k2], pred: axpy(y, h, k1) }; },
    midpoint: (f, t, y, h) => { const k1 = f(t, y); const k2 = f(t + h / 2, axpy(y, h / 2, k1)); return { y: axpy(y, h, k2), k: [k1, k2] }; },
    rk4: (f, t, y, h) => {
      const k1 = f(t, y), k2 = f(t + h / 2, axpy(y, h / 2, k1)), k3 = f(t + h / 2, axpy(y, h / 2, k2)), k4 = f(t + h, axpy(y, h, k3));
      const kk = Array.isArray(y) ? k1.map((v, i) => (v + 2 * k2[i] + 2 * k3[i] + k4[i]) / 6) : (k1 + 2 * k2 + 2 * k3 + k4) / 6;
      return { y: axpy(y, h, kk), k: [k1, k2, k3, k4] };
    },
  };
  N.odeSolve = (f, t0, y0, h, steps, method = 'rk4') => {
    const out = [{ t: t0, y: y0 }]; let t = t0, y = y0;
    for (let i = 0; i < steps; i++) {
      const r = N.odeStep[method](f, t, y, h); t = t0 + (i + 1) * h; y = r.y; out.push({ t, y, k: r.k, pred: r.pred });
      if (Array.isArray(y) ? !y.every((v) => isFinite(v) && abs(v) < 1e12) : !(isFinite(y) && abs(y) < 1e12)) break;
    }
    return out;
  };
  N.ODE_ORDER = { euler: 1, heun: 2, midpoint: 2, rk4: 4 };

  // ---------------- Fourier ----------------
  N.fft = (re, im) => { // in-place radix-2, length power of 2
    const n = re.length; if (n <= 1) return;
    for (let i = 1, j = 0; i < n; i++) { let bit = n >> 1; for (; j & bit; bit >>= 1) j ^= bit; j ^= bit; if (i < j) { [re[i], re[j]] = [re[j], re[i]]; [im[i], im[j]] = [im[j], im[i]]; } }
    for (let len = 2; len <= n; len <<= 1) {
      const ang = (-2 * Math.PI) / len, wr = Math.cos(ang), wi = Math.sin(ang);
      for (let i = 0; i < n; i += len) { let cr = 1, ci = 0; for (let j = 0; j < len / 2; j++) { const ur = re[i + j], ui = im[i + j]; const vr = re[i + j + len / 2] * cr - im[i + j + len / 2] * ci, vi = re[i + j + len / 2] * ci + im[i + j + len / 2] * cr; re[i + j] = ur + vr; im[i + j] = ui + vi; re[i + j + len / 2] = ur - vr; im[i + j + len / 2] = ui - vi; const ncr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = ncr; } }
    }
  };
  N.dft = (x, inverse = false) => { // generic O(N^2), x real or [re[],im[]]
    const re0 = Array.isArray(x[0]) ? x[0] : x, im0 = Array.isArray(x[0]) ? x[1] : x.map(() => 0); const n = re0.length;
    if ((n & (n - 1)) === 0) { const re = re0.slice(), im = im0.map((v) => (inverse ? -v : v)); N.fft(re, im); return inverse ? [re.map((v) => v / n), im.map((v) => -v / n)] : [re, im]; }
    const re = [], im = []; const s = inverse ? 1 : -1;
    for (let k = 0; k < n; k++) { let a = 0, b = 0; for (let t = 0; t < n; t++) { const ang = (s * 2 * Math.PI * k * t) / n; a += re0[t] * Math.cos(ang) - im0[t] * Math.sin(ang); b += re0[t] * Math.sin(ang) + im0[t] * Math.cos(ang); } re.push(inverse ? a / n : a); im.push(inverse ? b / n : b); }
    return [re, im];
  };

  // ---------------- misc ----------------
  N.seededRandom = (seed = 1) => () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
  N.gaussNoise = (rand) => { const u = Math.max(1e-12, rand()), v = rand(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };

  NM.N = N;
})();
