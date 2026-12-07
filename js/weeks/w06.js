/* Week 6 — Iterative Methods & Matrix Eigenvalue Problems (CLO 2) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo, useState, useEffect, useRef } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, Check, MatIn, Table, useStepper, Player, Plot, MatrixView } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const { addr, idxToCol } = NM.F;
  const pyM = (M) => '[' + M.map((r) => '[' + r.join(', ') + ']').join(',\n              ') + ']';
  const texM = (M, dp = 4) => '\\begin{bmatrix}' + M.map((r) => r.map((v) => fmt(Math.abs(v) < 1e-13 ? 0 : v, dp)).join(' & ')).join('\\\\') + '\\end{bmatrix}';
  const lap = (n) => ({ A: Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 2 : Math.abs(i - j) === 1 ? -1 : 0))), b: Array.from({ length: n }, (_, i) => (i === 0 || i === n - 1 ? 1 : 0)) });
  const cplx = (z) => (Math.abs(z[1]) < 1e-12 ? fmt(z[0], 6) : `${fmt(z[0], 5)} ${z[1] < 0 ? '−' : '+'} ${fmt(Math.abs(z[1]), 5)}i`);

  // ---------------------------------------------------------------- Jacobi / GS / SOR
  const ITP = [
    { id: 'chapra', label: 'Diag. dominant 3×3 (x = 3, −2.5, 7)', params: { A: [[3, -0.1, -0.2], [0.1, 7, -0.3], [0.3, -0.2, 10]], b: [7.85, -19.3, 71.4], w: 1.1 } },
    { id: 'two', label: '2×2 — see the path in the plane', params: { A: [[4, 1], [2, 5]], b: [5, 9], w: 1.1 } },
    { id: 'mesh', label: '3-mesh circuit (Week 4)', params: { A: [[30, -20, 0], [-20, 65, -15], [0, -15, 40]], b: [12, 0, -6], w: 1.2 } },
    { id: 'lap', label: 'Resistor ladder / rod, n = 10 (SOR shines)', params: { ...lap(10), w: 1.56 } },
    { id: 'bad', label: 'Not diagonally dominant → diverges', params: { A: [[1, 3], [4, 1]], b: [4, 5], w: 1 } },
    { id: 'swap', label: 'Same system, rows swapped → converges', params: { A: [[4, 1], [1, 3]], b: [5, 4], w: 1 } },
  ];
  const iterMat = (A, method, w) => {
    const n = A.length; const D = A.map((r, i) => r.map((v, j) => (i === j ? v : 0))), L = A.map((r, i) => r.map((v, j) => (j < i ? v : 0))), U = A.map((r, i) => r.map((v, j) => (j > i ? v : 0)));
    if (method === 'jacobi') { const Di = N.inv(D); return N.matMul(Di, L.map((r, i) => r.map((v, j) => -(v + U[i][j])))); }
    const DL = D.map((r, i) => r.map((v, j) => v + w * L[i][j])); const DLi = N.inv(DL); if (!DLi) return null;
    return N.matMul(DLi, D.map((r, i) => r.map((v, j) => (1 - w) * v - w * U[i][j])));
  };
  const specRad = (T) => (T ? Math.max(...N.eigvals(T).map((z) => Math.hypot(z[0], z[1]))) : NaN);
  function IterView({ p, set, pkey }) {
    const n = p.A.length;
    const runs = useMemo(() => Object.fromEntries(['jacobi', 'gs', 'sor'].map((m) => [m, N.iterSolve(p.A, p.b, { method: m, w: p.w, tol: p.tol, maxIt: p.maxIt })])), [pkey]);
    const hist = runs[p.method];
    const s = useStepper(hist.length, pkey, { ms: 700 }); const h = hist[s.k];
    const exact = N.solve(p.A, p.b);
    const rho = useMemo(() => ({ jacobi: specRad(iterMat(p.A, 'jacobi')), gs: specRad(iterMat(p.A, 'gs', 1)), sor: specRad(iterMat(p.A, 'sor', p.w)) }), [pkey]);
    const sweep = useMemo(() => { const out = []; for (let w = 0.1; w < 1.99; w += 0.05) { const r = N.iterSolve(p.A, p.b, { method: 'sor', w, tol: p.tol, maxIt: 400 }); const last = r[r.length - 1]; out.push([w, last.ea < p.tol ? r.length - 1 : NaN]); } return out; }, [p.A, p.b, p.tol]);
    const dd = N.diagDominant(p.A);
    const cols = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)'];
    let main;
    if (n === 2) {
      const [[a, bq], [c, d]] = p.A; const all = [...hist.map((q) => q.x[0]), ...exact.slice(0, 1)], allY = [...hist.map((q) => q.x[1]), exact[1]];
      const pad = 1; const xr = [Math.min(...all.filter(isFinite).slice(0, 12), exact[0]) - pad, Math.max(...all.filter(isFinite).slice(0, 12), exact[0]) + pad]; const yr = [Math.min(...allY.filter(isFinite).slice(0, 12), exact[1]) - pad, Math.max(...allY.filter(isFinite).slice(0, 12), exact[1]) + pad];
      const path = []; hist.slice(0, s.k + 1).forEach((q, i) => { if (i && p.method !== 'jacobi') path.push([q.x[0], hist[i - 1].x[1]]); path.push(q.x); });
      main = html`<${Plot} x=${xr} y=${yr} h=${340} xLabel="x₁" yLabel="x₂" legend=${[{ label: 'equation 1', color: 'var(--s1)' }, { label: 'equation 2', color: 'var(--s2)' }, { label: 'iterates', color: 'var(--s4)' }]} layers=${[
        { type: 'fn', f: (x) => (p.b[0] - a * x) / bq, color: 'var(--s1)', w: 2.5, noAuto: true }, { type: 'fn', f: (x) => (p.b[1] - c * x) / d, color: 'var(--s2)', w: 2.5, noAuto: true },
        { type: 'path', pts: path, color: 'var(--s4)', w: 2 }, { type: 'pts', pts: hist.slice(0, s.k + 1).map((q) => q.x), color: 'var(--s4)', r: 4 }, { type: 'pts', pts: [exact], color: 'var(--s3)', r: 7, hollow: true, labels: ['exact'] }]} />`;
    } else {
      main = html`<${Plot} x=${[0, Math.max(5, hist.length - 1)]} h=${340} xLabel="iteration k" yLabel="xᵢ⁽ᵏ⁾" legend=${exact.slice(0, 6).map((_, i) => ({ label: 'x' + (i + 1), color: cols[i] }))} y=${[Math.min(...exact, 0) - 1, Math.max(...exact, 0) + 1]}
        layers=${[...exact.slice(0, 6).map((v, i) => ({ type: 'hline', y: v, color: cols[i], w: 1 })), ...exact.slice(0, 6).map((_, i) => ({ type: 'path', pts: hist.slice(0, s.k + 1).map((q) => [q.k, q.x[i]]), color: cols[i], w: 2.5 })), ...exact.slice(0, 6).map((_, i) => ({ type: 'pts', pts: [[h.k, h.x[i]]], color: cols[i], r: 5 }))]} />`;
    }
    return html`<${Two} left=${html`
      <${Panel} title="System A x = b" right=${html`<${Seg} small value=${n} options=${[[2, '2×2'], [3, '3×3'], [4, '4×4']]} onChange=${(k) => { k = +k; set({ A: Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (p.A[i] && p.A[i][j] !== undefined ? p.A[i][j] : i === j ? 4 : 1))), b: Array.from({ length: k }, (_, i) => p.b[i] ?? 1) }); }} />`}>
        ${n <= 5 ? html`<${MatIn} M=${p.A} b=${p.b} onChange=${(A) => set({ A })} onB=${(b) => set({ b })} />` : html`<div class="muted">${n}×${n} tridiagonal system [−1 2 −1] (pick a 2–4 size to edit).</div>`}
      <//>
      <${Panel} title="Method"><${Seg} value=${p.method} options=${[['jacobi', 'Jacobi'], ['gs', 'Gauss–Seidel'], ['sor', 'SOR']]} onChange=${(v) => set({ method: v })} />
        ${p.method === 'sor' ? html`<div class="mt-2"><${Slider} label="relaxation ω" value=${p.w} min=${0.05} max=${1.95} step=${0.01} onChange=${(v) => set({ w: v })} dp=${2} /></div>` : null}
        <div class="eqs">${p.method === 'jacobi' ? html`<${Tex} block tex="x_i^{(k+1)}=\\frac{b_i-\\sum_{j\\ne i}a_{ij}x_j^{(k)}}{a_{ii}}" />` : p.method === 'gs' ? html`<${Tex} block tex="x_i^{(k+1)}=\\frac{b_i-\\sum_{j<i}a_{ij}x_j^{(k+1)}-\\sum_{j>i}a_{ij}x_j^{(k)}}{a_{ii}}" />` : html`<${Tex} block tex="x_i^{new}=\\omega\\,x_i^{GS}+(1-\\omega)\\,x_i^{old}" />`}</div>
        <div class="grid-ctl"><${NumIn} label="εs (%)" value=${p.tol} onChange=${(v) => v > 0 && set({ tol: v })} /><${NumIn} label="max iter." value=${p.maxIt} onChange=${(v) => v >= 1 && set({ maxIt: Math.round(v) })} /></div><//>
      <div class="stats"><${Stat} label="diag. dominant" value=${dd ? 'yes ✔' : 'no'} tone=${dd ? 'good' : 'warn'} /><${Stat} label="ρ(T) Jacobi" value=${fmt(rho.jacobi, 4)} tone=${rho.jacobi < 1 ? 'good' : 'bad'} /><${Stat} label="ρ(T) G–S" value=${fmt(rho.gs, 4)} tone=${rho.gs < 1 ? 'good' : 'bad'} /><${Stat} label=${'ρ(T) SOR ω=' + fmt(p.w, 3)} value=${fmt(rho.sor, 4)} tone=${rho.sor < 1 ? 'good' : 'bad'} /></div>
      <${Callout} kind="def" title="Convergence">Guaranteed if A is strictly diagonally dominant (sufficient, not necessary). Exactly: converges ⇔ spectral radius ρ(T) ${'<'} 1 of the iteration matrix; smaller ρ ⇒ faster. Gauss–Seidel uses new values immediately, so it usually beats Jacobi; Jacobi parallelizes better (GPU/FPGA).<//>
      <${Callout} kind="eng" title="Where this is used">Large sparse systems — circuit simulators (thousands of nodes), finite-difference heat maps of a PCB, image processing — where elimination’s O(n³) work and fill-in are too expensive.<//>
    `} right=${html`
      <${Panel} title=${html`${{ jacobi: 'Jacobi', gs: 'Gauss–Seidel', sor: 'SOR' }[p.method]} — iteration ${h.k}`} right=${html`<div class="stats"><${Stat} label="εa max %" value=${fmt(h.ea, 4)} tone=${h.ea < p.tol ? 'good' : ''} /><${Stat} label="‖b − Ax‖∞" value=${fmt(h.res, 3)} /></div>`}>
        <${Player} s=${s} label="k" />${main}<//>
      <div class="cols2">
        <${Panel} title="Residual vs iteration — all three methods">
          <${Plot} x=${[0, Math.max(5, ...Object.values(runs).map((r) => r.length - 1))]} y=${[1e-10, 1e4]} logY h=${240} xLabel="k" yLabel="‖r‖∞" legend=${[{ label: 'Jacobi', color: 'var(--s1)' }, { label: 'Gauss–Seidel', color: 'var(--s2)' }, { label: 'SOR', color: 'var(--s3)' }]}
            layers=${['jacobi', 'gs', 'sor'].map((m, j) => ({ type: 'path', pts: runs[m].map((q) => [q.k, Math.max(1e-12, q.res)]), color: `var(--s${j + 1})`, w: m === p.method ? 3.5 : 1.6 }))} />
        <//>
        <${Panel} title="SOR: iterations to converge vs ω">
          <${Plot} x=${[0, 2]} h=${240} xLabel="ω" yLabel="iterations" layers=${[{ type: 'path', pts: sweep, color: 'var(--s3)', w: 2.5 }, { type: 'pts', pts: sweep.filter((q) => isFinite(q[1])), color: 'var(--s3)', r: 2.5 }, { type: 'vline', x: p.w, color: 'var(--s4)', label: 'ω' }, { type: 'vline', x: 1, color: 'var(--muted)', label: 'G–S' }]} />
        <//>
      </div>
      <${Panel} title="Iterates"><${Table} hi=${s.k} onRow=${s.setK} rows=${hist} maxH=${220} cols=${[{ k: 'k', label: 'k' }, ...exact.slice(0, 6).map((_, i) => ({ label: 'x' + (i + 1), f: (q) => q.x[i], dp: 7 })), { k: 'ea', label: 'εa %', dp: 4 }, { k: 'res', label: '‖r‖∞', dp: 4 }]} /><//>`} />`;
  }
  function iterSheet(p) {
    const A = p.A, b = p.b, n = A.length; const S = new SheetBuilder(); const m = p.method;
    S.title_('A1', `${{ jacobi: 'Jacobi', gs: 'Gauss–Seidel', sor: 'SOR' }[m]} iteration — each row is one sweep`);
    S.label('A3', 'A'); A.forEach((r, i) => r.forEach((v, j) => S.input(addr(1 + j, 2 + i), v))); S.label(addr(n + 2, 2), 'b'); b.forEach((v, i) => S.input(addr(n + 3, 2 + i), v));
    S.label(addr(n + 5, 2), 'ω'); S.input(addr(n + 6, 2), m === 'sor' ? p.w : 1); const W = '$' + idxToCol(n + 6) + '$3';
    S.label(addr(n + 5, 3), 'εs %'); S.input(addr(n + 6, 3), p.tol);
    const a = (i, j) => '$' + idxToCol(1 + j) + '$' + (3 + i), bb = (i) => '$' + idxToCol(n + 3) + '$' + (3 + i);
    const h = 4 + n; S.hdr(h, 0, ['k', ...A.map((_, i) => 'x' + (i + 1)), 'εa max (%)', 'status']); const ES = '$' + idxToCol(n + 6) + '$4';
    const iters = Math.min(p.maxIt, 50);
    for (let k = 0; k <= iters; k++) {
      const R = h + 1 + k, rr = R + 1; const cells = [k];
      for (let i = 0; i < n; i++) {
        if (k === 0) { cells.push(0); continue; }
        let sum = '';
        for (let j = 0; j < n; j++) if (j !== i) { const useNew = m !== 'jacobi' && j < i; sum += `-${a(i, j)}*${addr(1 + j, useNew ? R : R - 1)}`; }
        const gs = `(${bb(i)}${sum})/${a(i, i)}`;
        cells.push(m === 'sor' ? `=${W}*${gs}+(1-${W})*${addr(1 + i, R - 1)}` : '=' + gs);
      }
      cells.push(k === 0 ? '' : '=MAX(' + A.map((_, i) => `ABS((${addr(1 + i, R)}-${addr(1 + i, R - 1)})/${addr(1 + i, R)})`).join(',') + ')*100');
      cells.push(k === 0 ? '' : `=IF(${addr(1 + n, R)}<${ES},"✔ converged","")`);
      S.row(R, 0, cells);
    }
    S.stopAt(n + 2, h + 1, h + 1 + iters);
    S.note(m === 'jacobi' ? 'Jacobi: every xᵢ in a row uses only the previous row.' : 'Gauss–Seidel: xⱼ for j < i comes from the SAME row (the value just computed) — look at the highlighted references in the formula bar.');
    S.note('Change the yellow ω cell to see SOR speed up or slow down. Initial guess x⁽⁰⁾ = 0.');
    return S.build();
  }
  function iterPy(p) {
    return `# Jacobi, Gauss-Seidel and SOR with spectral-radius check
import numpy as np
import matplotlib.pyplot as plt

A = np.array(${pyM(p.A)}, dtype=float)
b = np.array([${p.b.join(', ')}], dtype=float)
omega, es, max_it = ${p.w}, ${p.tol}, ${p.maxIt}

def iterate(A, b, method="gs", w=1.0, es=1e-6, max_it=100):
    n = len(b); x = np.zeros(n); res = []
    for k in range(1, max_it + 1):
        x_old = x.copy()
        for i in range(n):
            src = x_old if method == "jacobi" else x        # GS/SOR use newest values
            s = b[i] - A[i, :i] @ src[:i] - A[i, i+1:] @ src[i+1:]
            x_gs = s / A[i, i]
            x[i] = w * x_gs + (1 - w) * x_old[i] if method == "sor" else x_gs
        res.append(np.linalg.norm(b - A @ x, np.inf))
        ea = np.max(np.abs((x - x_old) / np.where(x == 0, 1, x))) * 100
        if ea < es or not np.all(np.isfinite(x)):
            break
    return x, k, res

D = np.diag(np.diag(A)); L = np.tril(A, -1); U = np.triu(A, 1)
T = {"jacobi": -np.linalg.solve(D, L + U),
     "gs": -np.linalg.solve(D + L, U),
     "sor": np.linalg.solve(D + omega * L, (1 - omega) * D - omega * U)}
print("diagonally dominant:", np.all(2 * np.abs(np.diag(A)) > np.sum(np.abs(A), axis=1)))
for m in ("jacobi", "gs", "sor"):
    x, k, res = iterate(A, b, m, omega, es, max_it)
    rho = max(abs(np.linalg.eigvals(T[m])))
    print(f"{m:>7}: {k:3d} iterations, rho(T) = {rho:.4f},  x = {np.round(x, 6)}")
    plt.semilogy(res, label=f"{m} (rho={rho:.3f})")
print("numpy.linalg.solve:", np.linalg.solve(A, b))
plt.xlabel("iteration"); plt.ylabel("||b - Ax||"); plt.legend(); plt.grid(alpha=.3); plt.title("Convergence of iterative solvers")
plt.show()
`;
  }

  // ---------------------------------------------------------------- Eigenvalues & power method
  const EGP = [
    { id: 'sym2', label: '2×2 symmetric [[2,1],[1,2]]', params: { A: [[2, 1], [1, 2]] } },
    { id: 'chapra', label: '3×3 (Chapra) eigenvalues', params: { A: [[40, -20, 0], [-20, 40, -20], [0, -20, 40]] } },
    { id: 'shear', label: '2×2 non-symmetric [[3,1],[0.5,1.5]]', params: { A: [[3, 1], [0.5, 1.5]] } },
    { id: 'rot', label: 'Complex pair (rotation-like, damped)', params: { A: [[-0.5, -2], [2, -0.5]] } },
    { id: 'unstable', label: 'Unstable system x′ = Ax', params: { A: [[0.5, 1], [1, -1]] } },
    { id: 'close', label: 'Close eigenvalues → slow power method', params: { A: [[5, 0.2, 0], [0.2, 4.8, 0.1], [0, 0.1, 1]] } },
  ];
  function EigView({ p, set, pkey }) {
    const A = p.A, n = A.length;
    const cp = N.charPoly(A); const ev = N.eigvals(A);
    const real = ev.filter((z) => Math.abs(z[1]) < 1e-9).map((z) => z[0]);
    const rows = useMemo(() => N.powerMethod(A, Array(n).fill(1), { inverse: p.method === 'inverse', shift: p.method === 'inverse' ? p.shift : 0, tol: 1e-8, maxIt: 60 }), [pkey]);
    const s = useStepper(rows.length, pkey, { ms: 800 }); const r = rows[s.k] || {};
    const vecs = real.map((l) => N.nullVec(A, l));
    const stable = ev.every((z) => z[0] < 0);
    const charTex = 'p(\\lambda)=\\det(\\lambda I-A)=' + cp.map((c, i) => { const k = cp.length - 1 - i; if (Math.abs(c) < 1e-12 && i) return ''; return (c < 0 ? '-' : i ? '+' : '') + (Math.abs(c) === 1 && k ? '' : fmt(Math.abs(c), 5)) + (k ? '\\lambda' + (k > 1 ? '^{' + k + '}' : '') : ''); }).join('');
    let vis = null;
    if (n === 2) {
      const circ = Array.from({ length: 73 }, (_, i) => [Math.cos((i * Math.PI) / 36), Math.sin((i * Math.PI) / 36)]);
      const ell = circ.map((v) => N.matVec(A, v)); const R = Math.max(2, ...ell.map((v) => Math.hypot(v[0], v[1]))) * 1.15;
      const unit = (v) => { const m = Math.hypot(v[0], v[1]) || 1; return [v[0] / m, v[1] / m]; };
      const xs = rows.slice(0, s.k + 1).map((q) => unit(q.xn));
      vis = html`<${Plot} x=${[-R, R]} y=${[-R * 0.62, R * 0.62]} equal h=${330} xLabel="x₁" yLabel="x₂" legend=${[{ label: 'unit circle', color: 'var(--muted)' }, { label: 'A·(unit circle)', color: 'var(--s1)' }, { label: 'eigen-directions', color: 'var(--s3)' }, { label: 'power iterates', color: 'var(--s2)' }]} layers=${[
        { type: 'path', pts: circ, color: 'var(--muted)', w: 1.2, dash: true }, { type: 'path', pts: ell, color: 'var(--s1)', w: 2.5 },
        ...vecs.map((v) => { const u = unit(v); return { type: 'fn', f: Math.abs(u[0]) > 1e-9 ? (x) => (u[1] / u[0]) * x : () => NaN, color: 'var(--s3)', w: 1.8, noAuto: true }; }),
        ...vecs.map((v, i) => { const u = unit(v); return { type: 'arrow', x1: 0, y1: 0, x2: u[0] * real[i], y2: u[1] * real[i], color: 'var(--s3)', w: 3 }; }),
        ...xs.map((u, i) => ({ type: 'arrow', x1: 0, y1: 0, x2: u[0], y2: u[1], color: 'var(--s2)', w: i === xs.length - 1 ? 3 : 1, opacity: i === xs.length - 1 ? 1 : 0.35 }))]} />`;
    }
    return html`<${Two} left=${html`
      <${Panel} title="Matrix A" right=${html`<${Seg} small value=${n} options=${[[2, '2×2'], [3, '3×3'], [4, '4×4']]} onChange=${(k) => { k = +k; set({ A: Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (A[i] && A[i][j] !== undefined ? A[i][j] : i === j ? 1 : 0))) }); }} />`}>
        <${MatIn} M=${A} onChange=${(M) => set({ A: M })} /><//>
      <${Panel} title="Analytic: characteristic equation"><div class="eqs"><${Tex} block tex=${charTex} /></div>
        <div class="stats">${ev.map((z, i) => html`<${Stat} key=${i} label=${'λ' + (i + 1)} value=${cplx(z)} tone=${z[0] < 0 ? 'good' : 'bad'} />`)}</div>
        <div class="stats mt-2"><${Stat} label="trace = Σλ" value=${fmt(A.reduce((s2, rr, i) => s2 + rr[i], 0), 6)} /><${Stat} label="det = Πλ" value=${fmt(N.det(A), 6)} /></div>
        ${real.length === n && new Set(real.map((v) => v.toFixed(8))).size === n ? html`<div class="eqs"><${Tex} block tex=${'A=PDP^{-1},\\ P=' + texM(N.T(vecs), 3) + ',\\ D=' + texM(real.map((l, i) => real.map((_, j) => (i === j ? l : 0))), 4)} /></div>` : html`<p class="muted" style=${{ fontSize: '.85rem' }}>Repeated or complex eigenvalues — diagonalization over the reals is not available.</p>`}
      <//>
      <${Callout} kind=${stable ? 'ok' : 'bad'} title=${'Stability of x′ = Ax: ' + (stable ? 'stable' : 'unstable')}>All eigenvalues must have negative real part. Complex pairs ⇒ oscillation, frequency = |Im λ|.<//>
    `} right=${html`
      <${Panel} title=${p.method === 'inverse' ? `Inverse power method (shift σ = ${p.shift}) → eigenvalue nearest σ` : 'Power method → dominant eigenvalue'} right=${html`<${Seg} small value=${p.method} options=${[['power', 'Power'], ['inverse', 'Inverse (shifted)']]} onChange=${(v) => set({ method: v })} />${p.method === 'inverse' ? html`<${NumIn} w="5rem" value=${p.shift} onChange=${(v) => set({ shift: v })} />` : null}`}>
        <${Player} s=${s} label="k" />
        <div class="eqs"><${Tex} block tex=${(p.method === 'inverse' ? '\\mathbf{y}=(A-\\sigma I)^{-1}\\mathbf{x}^{(k)},' : '\\mathbf{y}=A\\mathbf{x}^{(k)},') + '\\ \\ \\lambda^{(k)}=\\max_i|y_i|,\\ \\ \\mathbf{x}^{(k+1)}=\\mathbf{y}/\\lambda^{(k)}'} />
          ${r.y ? html`<${Tex} block tex=${`\\mathbf{y}=${texM(r.y.map((v) => [v]), 5)},\\ \\lambda^{(${r.k})}=${fmt(r.lam, 8)}\\Rightarrow \\lambda\\approx ${fmt(r.eig, 9)}`} />` : null}</div>
        ${vis || html`<${Plot} x=${[1, Math.max(3, rows.length)]} h=${280} xLabel="iteration" yLabel="eigenvalue estimate" layers=${[{ type: 'path', pts: rows.map((q) => [q.k, q.eig]), color: 'var(--s2)', w: 2.5 }, { type: 'pts', pts: rows.slice(0, s.k + 1).map((q) => [q.k, q.eig]), color: 'var(--s2)' }, ...real.map((l) => ({ type: 'hline', y: l, color: 'var(--muted)', label: 'λ=' + fmt(l, 4) }))]} />`}
      <//>
      <div class="cols2">
        <${Panel} title="Power-method table"><${Table} hi=${s.k} onRow=${s.setK} rows=${rows} maxH=${240} cols=${[{ k: 'k', label: 'k' }, ...A.map((_, i) => ({ label: 'x' + (i + 1), f: (q) => q.xn[i], dp: 6 })), { k: 'eig', label: 'λ est.', dp: 9 }, { k: 'ea', label: 'εa %', dp: 4 }]} /><//>
        <${Panel} title="Eigenvalues in the complex plane (stability)">
          <${Plot} x=${[Math.min(-1, ...ev.map((z) => z[0])) * 1.3, Math.max(1, ...ev.map((z) => z[0])) * 1.3]} y=${[-Math.max(1, ...ev.map((z) => Math.abs(z[1]))) * 1.4, Math.max(1, ...ev.map((z) => Math.abs(z[1]))) * 1.4]} h=${240} xLabel="Re λ" yLabel="Im λ" layers=${[{ type: 'rect', x1: -1e6, x2: 0, y1: -1e6, y2: 1e6, color: 'var(--s3)', opacity: 0.08, sw: 0 }, { type: 'pts', pts: ev, color: 'var(--s2)', r: 7, labels: ev.map((_, i) => 'λ' + (i + 1)) }]} />
        <//>
      </div>`} />`;
  }
  function eigSheet(p) {
    const A = p.A, n = A.length; const S = new SheetBuilder(); const inv = p.method === 'inverse';
    S.title_('A1', inv ? 'Shifted inverse power method — y = (A − σI)⁻¹x' : 'Power method — dominant eigenvalue and eigenvector');
    S.label('A3', 'A'); A.forEach((r, i) => r.forEach((v, j) => S.input(addr(1 + j, 2 + i), v)));
    S.label(addr(n + 2, 2), 'σ'); S.input(addr(n + 3, 2), inv ? p.shift : 0); const sig = '$' + idxToCol(n + 3) + '$3';
    S.label(addr(n + 5, 2), 'εs %'); S.input(addr(n + 6, 2), p.tol ?? 0.001); const ES = '$' + idxToCol(n + 6) + '$3';
    let B = (i, j) => '$' + idxToCol(1 + j) + '$' + (3 + i);
    let r0 = 3 + n;
    if (inv) {
      S.label('A' + (r0 + 1), '(A−σI)⁻¹');
      const rng = `$B$3:$${idxToCol(n)}$${2 + n}`;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.set(addr(1 + j, r0 + i), `=INDEX(MINVERSE(${rng}-${sig}*${'{I}'}),${i + 1},${j + 1})`);
      // Excel has no identity literal; build A−σI explicitly instead
      S.label(addr(n + 2, r0), 'A − σI');
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.set(addr(n + 3 + j, r0 + i), i === j ? `=${B(i, j)}-${sig}` : `=${B(i, j)}`);
      const rngS = `$${idxToCol(n + 3)}$${r0 + 1}:$${idxToCol(2 * n + 2)}$${r0 + n}`;
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.set(addr(1 + j, r0 + i), `=INDEX(MINVERSE(${rngS}),${i + 1},${j + 1})`);
      const rr0 = r0; B = (i, j) => '$' + idxToCol(1 + j) + '$' + (rr0 + 1 + i); r0 += n + 1;
    }
    const h = r0 + 1; S.hdr(h, 0, ['k', ...A.map((_, i) => 'x' + (i + 1)), ...A.map((_, i) => 'y' + (i + 1)), 'λ (max |y|)', 'eigenvalue', 'εa %', 'status']);
    for (let k = 0; k < 25; k++) {
      const R = h + 1 + k, rr = R + 1; const cells = [k];
      for (let i = 0; i < n; i++) cells.push(k === 0 ? 1 : `=${addr(1 + n + i, R - 1)}/${addr(1 + 2 * n, R - 1)}`);
      for (let i = 0; i < n; i++) cells.push('=' + A.map((_, j) => `${B(i, j)}*${addr(1 + j, R)}`).join('+'));
      const yr = `${addr(1 + n, R)}:${addr(2 * n, R)}`;
      cells.push(`=IF(MAX(${yr})>=-MIN(${yr}),MAX(${yr}),MIN(${yr}))`);
      cells.push(inv ? `=1/${addr(1 + 2 * n, R)}+${sig}` : `=${addr(1 + 2 * n, R)}+${sig}`);
      cells.push(k === 0 ? '' : `=ABS((${addr(2 + 2 * n, R)}-${addr(2 + 2 * n, R - 1)})/${addr(2 + 2 * n, R)})*100`);
      cells.push(k === 0 ? '' : `=IF(${addr(3 + 2 * n, R)}<${ES},"✔ converged","")`);
      S.row(R, 0, cells);
    }
    S.stopAt(4 + 2 * n, h + 1, h + 25);
    S.note('λ is the y-component with the largest magnitude (sign kept): =IF(MAX(y)>=−MIN(y),MAX(y),MIN(y)). Dividing y by it normalizes the next x.');
    S.note('Convergence rate depends on |λ₂/λ₁| — try the "close eigenvalues" preset.');
    return S.build();
  }
  function eigPy(p) {
    return `# Eigenvalues: characteristic polynomial, numpy.linalg.eig, power & inverse power methods
import numpy as np

A = np.array(${pyM(p.A)}, dtype=float)
print("characteristic polynomial coefficients det(lambda I - A):", np.round(np.poly(A), 6))
lam, V = np.linalg.eig(A)
print("eigenvalues :", np.round(lam, 6))
print("eigenvectors (columns):\\n", np.round(V, 5))
print("stable (all Re < 0)? ", np.all(lam.real < 0))

def power(A, x0=None, tol=1e-10, max_it=500, inverse=False, shift=0.0):
    n = len(A); x = np.ones(n) if x0 is None else x0
    B = A - shift * np.eye(n)
    lam_old = 0
    for k in range(1, max_it + 1):
        y = np.linalg.solve(B, x) if inverse else B @ x
        lam_k = y[np.argmax(np.abs(y))]
        x = y / lam_k
        if abs((lam_k - lam_old) / lam_k) < tol: break
        lam_old = lam_k
    est = 1 / lam_k + shift if inverse else lam_k + shift
    return est, x / np.linalg.norm(x), k

l1, v1, k1 = power(A)
print(f"\\npower method        : lambda = {l1:.10f} in {k1} iterations, v = {np.round(v1, 5)}")
ls, vs, ks = power(A, inverse=True, shift=${p.method === 'inverse' ? p.shift : 0})
print(f"inverse power (s=${p.method === 'inverse' ? p.shift : 0}): lambda = {ls:.10f} in {ks} iterations")
`;
  }

  // ---------------------------------------------------------------- Vibration modes
  function vibSystem(p) {
    const n = p.n; const m = p.m.slice(0, n), k = p.k.slice(0, n + 1);
    const K = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => 0));
    for (let i = 0; i < n; i++) { K[i][i] = k[i] + (i < n - 1 || p.fixedRight ? k[i + 1] : 0); if (i < n - 1) { K[i][i + 1] = -k[i + 1]; K[i + 1][i] = -k[i + 1]; } }
    const Ms = m.map(Math.sqrt); const Kt = K.map((r, i) => r.map((v, j) => v / (Ms[i] * Ms[j])));
    const { vals, vecs } = N.symEig(Kt);
    const modes = vals.map((l, idx) => { const v = vecs[idx].map((x, i) => x / Ms[i]); const mx = v.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a), 0); return { w: Math.sqrt(Math.max(0, l)), shape: v.map((x) => x / mx) }; });
    return { K, modes };
  }
  function VibView({ p, set, pkey }) {
    const { K, modes } = useMemo(() => vibSystem(p), [pkey]);
    const [t, setT] = useState(0); const [run, setRun] = useState(true); const raf = useRef();
    useEffect(() => { if (!run) return; let last = performance.now(); const tick = (now) => { setT((x) => x + (now - last) / 1000); last = now; raf.current = requestAnimationFrame(tick); }; raf.current = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf.current); }, [run]);
    const mode = modes[Math.min(p.mode, modes.length - 1)];
    const visW = 2 * Math.PI * 0.6; // visual frequency (slowed)
    const disp = p.mode === -1 ? modes.reduce((acc, md, j) => acc.map((v, i) => v + md.shape[i] * Math.cos(visW * (md.w / modes[0].w) * t) * 0.5), Array(p.n).fill(0)) : mode.shape.map((v) => v * Math.cos(visW * t));
    const W = 820, H = 170, gap = W / (p.n + 1), bw = 60;
    const xs = Array.from({ length: p.n }, (_, i) => gap * (i + 1) + disp[i] * gap * 0.28);
    const spring = (x1, x2, y) => { const nz = 10, pts = [[x1, y]]; const L = x2 - x1; for (let i = 1; i < nz; i++) pts.push([x1 + (L * i) / nz, y + (i % 2 ? -12 : 12)]); pts.push([x2, y]); return pts.map((q) => q.join(',')).join(' '); };
    const y0 = 90;
    return html`<${Two} left=${html`
      <${Panel} title="Mass–spring chain">
        <div class="grid-ctl"><${Sel} label="masses" value=${p.n} options=${[[2, '2 DOF'], [3, '3 DOF']]} onChange=${(v) => set({ n: +v })} /><${Sel} label="right end" value=${p.fixedRight ? 'fixed' : 'free'} options=${[['fixed', 'fixed wall'], ['free', 'free']]} onChange=${(v) => set({ fixedRight: v === 'fixed' })} /></div>
        <div class="grid-ctl mt-2">${Array.from({ length: p.n }, (_, i) => html`<${NumIn} key=${'m' + i} label=${'m' + (i + 1) + ' (kg)'} value=${p.m[i]} onChange=${(v) => { if (v > 0) { const mm = p.m.slice(); mm[i] = v; set({ m: mm }); } }} />`)}
          ${Array.from({ length: p.fixedRight ? p.n + 1 : p.n }, (_, i) => html`<${NumIn} key=${'k' + i} label=${'k' + (i + 1) + ' (N/m)'} value=${p.k[i]} onChange=${(v) => { if (v >= 0) { const kk = p.k.slice(); kk[i] = v; set({ k: kk }); } }} />`)}</div>
      <//>
      <${Panel} title="Eigenvalue problem"><div class="eqs"><${Tex} block tex="M\\ddot{\\mathbf{x}}+K\\mathbf{x}=0,\\ \\ \\mathbf{x}=\\mathbf{v}e^{i\\omega t}\\Rightarrow (K-\\omega^2M)\\mathbf{v}=0" /><${Tex} block tex=${'K=' + texM(K, 4)} /><${Tex} block tex="\\det(K-\\omega^2M)=0" /></div><//>
      <${Callout} kind="eng" title="Why CpE cares">Natural frequencies of a PCB, hard-disk arm, drone frame or MEMS accelerometer must stay away from excitation frequencies (motor speed, fan, clock harmonics) to avoid resonance.<//>
    `} right=${html`
      <${Panel} title="Mode shapes in motion" right=${html`<${Seg} small value=${p.mode} options=${[...modes.map((_, i) => [i, 'Mode ' + (i + 1)]), [-1, 'Superposition']]} onChange=${(v) => set({ mode: +v })} /><button class="btn btn-sm" onClick=${() => setRun(!run)}>${run ? '❚❚ Pause' : '▶ Play'}</button>`}>
        <svg viewBox=${`0 0 ${W} ${H}`} class="anim-canvas">
          <rect x="0" y="30" width="14" height="110" fill="var(--muted)" />${p.fixedRight ? html`<rect x=${W - 14} y="30" width="14" height="110" fill="var(--muted)" />` : null}
          <line x1="0" x2=${W} y1="140" y2="140" stroke="var(--border)" stroke-width="2" />
          ${xs.map((x, i) => html`<polyline key=${'s' + i} points=${spring(i === 0 ? 14 : xs[i - 1] + bw / 2, x - bw / 2, y0)} fill="none" stroke="var(--s6)" stroke-width="3" />`)}
          ${p.fixedRight ? html`<polyline points=${spring(xs[p.n - 1] + bw / 2, W - 14, y0)} fill="none" stroke="var(--s6)" stroke-width="3" />` : null}
          ${xs.map((x, i) => html`<g key=${'m' + i}><rect x=${x - bw / 2} y=${y0 - 30} width=${bw} height="60" rx="6" fill="var(--s1)" /><text x=${x} y=${y0 + 6} text-anchor="middle" fill="#fff" font-weight="800" font-size="18">m${i + 1}</text>
            <line x1=${gap * (i + 1)} x2=${gap * (i + 1)} y1="40" y2="150" stroke="var(--muted)" stroke-dasharray="3 3" /></g>`)}
        </svg>
        <div class="stats mt-2">${modes.map((md, i) => html`<${Stat} key=${i} label=${'mode ' + (i + 1) + ': ω (rad/s) / f (Hz)'} value=${fmt(md.w, 5) + ' / ' + fmt(md.w / (2 * Math.PI), 4)} tone=${i === p.mode ? 'good' : ''} />`)}</div>
      <//>
      <${Panel} title="Mode shape vectors (normalized, max = 1)">
        <${Plot} x=${[0.5, p.n + 0.5]} y=${[-1.3, 1.3]} h=${230} xLabel="mass index" yLabel="relative amplitude" legend=${modes.map((_, i) => ({ label: 'mode ' + (i + 1), color: `var(--s${i + 1})` }))} layers=${modes.flatMap((md, i) => [{ type: 'path', pts: md.shape.map((v, j) => [j + 1, v]), color: `var(--s${i + 1})`, w: i === p.mode ? 3.5 : 1.6 }, { type: 'pts', pts: md.shape.map((v, j) => [j + 1, v]), color: `var(--s${i + 1})` }])} />
      <//>`} />`;
  }
  function vibSheet(p) {
    const n = p.n; const S = new SheetBuilder(); S.title_('A1', `${n}-DOF mass–spring: K matrix and natural frequencies`);
    S.hdr(2, 0, ['i', 'mᵢ (kg)', 'kᵢ (N/m)']);
    for (let i = 0; i <= n; i++) { S.at(0, 3 + i, i + 1); if (i < n) S.input(addr(1, 3 + i), p.m[i]); if (i < n || p.fixedRight) S.input(addr(2, 3 + i), p.k[i]); else S.input(addr(2, 3 + i), 0); }
    const m = (i) => '$B$' + (4 + i), k = (i) => '$C$' + (4 + i);
    const r0 = 5 + n; S.label('A' + (r0 + 1), 'K'); S.label(addr(n + 2, r0), 'A = M⁻¹K');
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const f = i === j ? `=${k(i)}+${k(i + 1)}` : Math.abs(i - j) === 1 ? `=-${k(Math.max(i, j))}` : '0';
      S.set(addr(1 + j, r0 + i), f); S.set(addr(n + 3 + j, r0 + i), `=${addr(1 + j, r0 + i)}/${m(i)}`);
    }
    const rA = `$${idxToCol(n + 3)}$${r0 + 1}:$${idxToCol(2 * n + 2)}$${r0 + n}`;
    let r = r0 + n + 1;
    if (n === 2) {
      S.title_('A' + (r + 1), '2-DOF closed form: ω⁴ − (a₁₁+a₂₂)ω² + det A = 0'); r++;
      S.label('A' + (r + 1), 'tr A'); S.set('B' + (r + 1), `=${addr(n + 3, r0)}+${addr(n + 4, r0 + 1)}`);
      S.label('A' + (r + 2), 'det A'); S.set('B' + (r + 2), `=MDETERM(${rA})`);
      S.label('A' + (r + 3), 'ω₁² , ω₂²'); S.set('B' + (r + 3), `=(B${r + 1}-SQRT(B${r + 1}^2-4*B${r + 2}))/2`); S.set('C' + (r + 3), `=(B${r + 1}+SQRT(B${r + 1}^2-4*B${r + 2}))/2`);
      S.label('A' + (r + 4), 'ω (rad/s)'); S.out('B' + (r + 4), `=SQRT(B${r + 3})`); S.out('C' + (r + 4), `=SQRT(C${r + 3})`);
      S.label('A' + (r + 5), 'f (Hz)'); S.set('B' + (r + 5), `=B${r + 4}/(2*PI())`); S.set('C' + (r + 5), `=C${r + 4}/(2*PI())`);
      r += 6;
    }
    S.title_('A' + (r + 1), 'Inverse power method on A → lowest ω² (fundamental mode)'); r += 1;
    S.label('A' + (r + 1), 'A⁻¹'); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.set(addr(1 + j, r + i), `=INDEX(MINVERSE(${rA}),${i + 1},${j + 1})`);
    const rI = r; const Ai = (i, j) => '$' + idxToCol(1 + j) + '$' + (rI + 1 + i); r += n + 1;
    S.hdr(r, 0, ['k', ...Array.from({ length: n }, (_, i) => 'v' + (i + 1)), 'μ = max', 'ω = 1/√μ']);
    for (let it = 0; it < 15; it++) {
      const R = r + 1 + it; const cells = [it];
      for (let i = 0; i < n; i++) cells.push(it === 0 ? 1 : '=(' + Array.from({ length: n }, (_, j) => `${Ai(i, j)}*${addr(1 + j, R - 1)}`).join('+') + `)/${addr(1 + n, R - 1)}`);
      const yr = Array.from({ length: n }, (_, i) => '(' + Array.from({ length: n }, (_, j) => `${Ai(i, j)}*${addr(1 + j, R)}`).join('+') + ')');
      cells.push(`=MAX(${yr.join(',')})`); cells.push(`=1/SQRT(${addr(1 + n, R)})`);
      S.row(R, 0, cells);
    }
    S.note('Edit masses and spring constants (yellow). K is assembled by the rule Kᵢᵢ = kᵢ + kᵢ₊₁, Kᵢ,ᵢ₊₁ = −kᵢ₊₁.');
    return S.build();
  }
  function vibPy(p) {
    return `# Natural frequencies & mode shapes of a mass-spring chain: generalized eigenproblem K v = w^2 M v
import numpy as np
from scipy.linalg import eigh
import matplotlib.pyplot as plt

m = np.array([${p.m.slice(0, p.n).join(', ')}], dtype=float)
k = np.array([${p.k.slice(0, p.n + 1).map((v, i) => (i === p.n && !p.fixedRight ? 0 : v)).join(', ')}], dtype=float)   # k[n] = 0 -> free right end
n = len(m)
K = np.zeros((n, n))
for i in range(n):
    K[i, i] = k[i] + k[i + 1]
    if i < n - 1:
        K[i, i + 1] = K[i + 1, i] = -k[i + 1]
M = np.diag(m)
print("K =\\n", K)

w2, V = eigh(K, M)              # symmetric generalized eigenvalue problem
w = np.sqrt(w2)
for i in range(n):
    v = V[:, i] / V[np.argmax(np.abs(V[:, i])), i]
    print(f"mode {i+1}: omega = {w[i]:.5f} rad/s, f = {w[i]/(2*np.pi):.5f} Hz, shape = {np.round(v, 4)}")
    plt.plot(range(1, n + 1), v, 'o-', label=f"mode {i+1}: {w[i]/(2*np.pi):.3f} Hz")
plt.axhline(0, color='k', lw=.6); plt.xlabel('mass'); plt.ylabel('relative amplitude'); plt.legend(); plt.title('Mode shapes'); plt.grid(alpha=.3)
plt.show()
`;
  }

  NM.w06 = { vibSystem, iterMat, specRad };
  NM.addWeek({
    week: 6, clo: 'CLO 2', title: 'Iterative Methods & Eigenvalue Problems',
    outcome: 'Solve linear systems using iterative methods, and determine eigenvalues/eigenvectors analytically and numerically.',
    lab: 'Lab Activity 5 — Iterative Solvers and Vibration Mode Analysis',
    lessons: [
      { id: 'iter', title: 'Jacobi, Gauss–Seidel & SOR', short: 'Iterative solvers', blurb: 'Watch iterates walk toward the solution; compare residuals and find the optimal relaxation factor ω.', defaults: { method: 'gs', w: 1.1, tol: 1e-5, maxIt: 50 }, presets: ITP, View: IterView, sheet: iterSheet, python: iterPy },
      { id: 'eig', title: 'Eigenvalues & the Power Method', short: 'Eigenvalues', blurb: 'Characteristic polynomial, diagonalization, the power and shifted inverse power methods, and stability.', defaults: { method: 'power', shift: 0, tol: 0.001 }, presets: EGP, View: EigView, sheet: eigSheet, python: eigPy },
      { id: 'vib', title: 'Vibration Modes of Mass–Spring Systems', short: 'Vibration modes', blurb: 'Natural frequencies and animated mode shapes from (K − ω²M)v = 0.', defaults: { n: 2, m: [1, 1, 1], k: [100, 100, 100, 100], fixedRight: true, mode: 0 },
        presets: [{ id: 'eq2', label: '2 equal masses, both walls', params: { n: 2, m: [1, 1, 1], k: [100, 100, 100, 100], fixedRight: true, mode: 0 } }, { id: 'uneq', label: '2 DOF, unequal (Chapra)', params: { n: 2, m: [40, 40, 1], k: [200, 200, 200, 200], fixedRight: true, mode: 0 } }, { id: 'three', label: '3-storey building (free top)', params: { n: 3, m: [12000, 10000, 8000], k: [3000000, 2400000, 1800000, 0], fixedRight: false, mode: 0 } }, { id: 'pcb', label: '3 DOF PCB stack, both ends fixed', params: { n: 3, m: [0.05, 0.08, 0.05], k: [2000, 3000, 3000, 2000], fixedRight: true, mode: 0 } }],
        View: VibView, sheet: vibSheet, python: vibPy },
    ],
  });
})();
