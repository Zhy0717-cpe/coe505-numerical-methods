/* Week 6 — Gauss–Jacobi, Gauss–Seidel, Eigenvalues & the Power Method (CLO 2)
 * Kept deliberately simple: small systems with whole-number answers, plain words. */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Seg, MatIn, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const { addr, idxToCol } = NM.F;
  const pyM = (M) => '[' + M.map((r) => '[' + r.join(', ') + ']').join(',\n              ') + ']';
  const texM = (M, dp = 4) => '\\begin{bmatrix}' + M.map((r) => r.map((v) => fmt(Math.abs(v) < 1e-13 ? 0 : v, dp)).join(' & ')).join('\\\\') + '\\end{bmatrix}';
  const cplx = (z) => (Math.abs(z[1]) < 1e-12 ? fmt(z[0], 6) : `${fmt(z[0], 5)} ${z[1] < 0 ? '−' : '+'} ${fmt(Math.abs(z[1]), 5)}i`);
  const NAME = { jacobi: 'Gauss–Jacobi', gs: 'Gauss–Seidel' };

  // ---------------------------------------------------------------- Gauss–Jacobi & Gauss–Seidel
  const ITP = [
    { id: 'two', label: '2 equations (answer x₁ = 2, x₂ = 1)', params: { A: [[4, 1], [1, 3]], b: [9, 5] } },
    { id: 'three', label: '3 equations (answer 1, 2, 3)', params: { A: [[10, -1, 2], [-1, 11, -1], [2, -1, 10]], b: [14, 18, 30] } },
    { id: 'chapra', label: 'Textbook 3×3 (answer 3, −2.5, 7)', params: { A: [[3, -0.1, -0.2], [0.1, 7, -0.3], [0.3, -0.2, 10]], b: [7.85, -19.3, 71.4] } },
    { id: 'mesh', label: 'Circuit: 3 loop currents', params: { A: [[30, -20, 0], [-20, 65, -15], [0, -15, 40]], b: [12, 0, -6] } },
    { id: 'bad', label: 'Small diagonal → fails', params: { A: [[1, 3], [4, 1]], b: [4, 5] } },
    { id: 'swap', label: 'Same equations, rows swapped → works', params: { A: [[4, 1], [1, 3]], b: [5, 4] } },
  ];
  // the update rule for unknown i, with the real numbers:  x1 = (9 − 1·x2) / 4
  const ruleTex = (A, b, i) => {
    let num = fmt(b[i], 5);
    A[i].forEach((v, j) => { if (j === i || !v) return; num += `${v > 0 ? '-' : '+'}${Math.abs(v) === 1 ? '' : fmt(Math.abs(v), 4)}\\,x_${j + 1}`; });
    return `x_${i + 1}=\\dfrac{${num}}{${fmt(A[i][i], 4)}}`;
  };
  function IterView({ p, set, pkey }) {
    const n = p.A.length; const methods = p.methods || [p.method];
    const runs = useMemo(() => Object.fromEntries(['jacobi', 'gs'].map((m) => [m, N.iterSolve(p.A, p.b, { method: m, tol: p.tol, maxIt: p.maxIt })])), [pkey]);
    const hist = runs[p.method];
    const s = useStepper(hist.length, pkey, { ms: 900 }); const h = hist[s.k];
    const exact = N.solve(p.A, p.b) || p.A.map(() => 0);
    const dd = N.diagDominant(p.A);
    const ok = (r) => { const L = r[r.length - 1]; return isFinite(L.ea) && L.ea < p.tol; };
    const cols = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)'];
    let main;
    if (n === 2) {
      const [[a, bq], [c, d]] = p.A; const xs = [...hist.slice(0, 12).map((q) => q.x[0]), exact[0]].filter(isFinite), ys = [...hist.slice(0, 12).map((q) => q.x[1]), exact[1]].filter(isFinite);
      const xr = [Math.min(...xs, 0) - 1, Math.max(...xs, 0) + 1], yr = [Math.min(...ys, 0) - 1, Math.max(...ys, 0) + 1];
      const path = []; hist.slice(0, s.k + 1).forEach((q, i) => { if (i && p.method === 'gs') path.push([q.x[0], hist[i - 1].x[1]]); path.push(q.x); });
      main = html`<${Plot} x=${xr} y=${yr} h=${340} xLabel="x₁" yLabel="x₂" legend=${[{ label: 'equation 1', color: 'var(--s1)' }, { label: 'equation 2', color: 'var(--s2)' }, { label: 'our guesses', color: 'var(--s4)' }]} layers=${[
        { type: 'fn', f: (x) => (p.b[0] - a * x) / bq, color: 'var(--s1)', w: 2.5, noAuto: true }, { type: 'fn', f: (x) => (p.b[1] - c * x) / d, color: 'var(--s2)', w: 2.5, noAuto: true },
        { type: 'path', pts: path, color: 'var(--s4)', w: 2 }, { type: 'pts', pts: hist.slice(0, s.k + 1).map((q) => q.x), color: 'var(--s4)', r: 4 }, { type: 'pts', pts: [exact], color: 'var(--s3)', r: 7, hollow: true, labels: ['answer'] }]} />`;
    } else {
      main = html`<${Plot} x=${[0, Math.max(5, hist.length - 1)]} h=${340} xLabel="round" yLabel="value" legend=${exact.map((_, i) => ({ label: 'x' + (i + 1), color: cols[i % 4] }))} y=${[Math.min(...exact, 0) - 1, Math.max(...exact, 0) + 1]}
        layers=${[...exact.map((v, i) => ({ type: 'hline', y: v, color: cols[i % 4], w: 1 })), ...exact.map((_, i) => ({ type: 'path', pts: hist.slice(0, s.k + 1).map((q) => [q.k, q.x[i]]), color: cols[i % 4], w: 2.5 })), ...exact.map((_, i) => ({ type: 'pts', pts: [[h.k, h.x[i]]], color: cols[i % 4], r: 5 }))]} />`;
    }
    const resize = (k) => { k = +k; set({ A: Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (p.A[i] && p.A[i][j] !== undefined ? p.A[i][j] : i === j ? 4 : 1))), b: Array.from({ length: k }, (_, i) => p.b[i] ?? 1) }); };
    return html`<${Two} left=${html`
      <${Panel} title="The equations" right=${html`<${Seg} small value=${n} options=${[[2, '2 eq.'], [3, '3 eq.']]} onChange=${resize} />`}>
        <${MatIn} M=${p.A} b=${p.b} onChange=${(A) => set({ A })} onB=${(b) => set({ b })} /><//>
      <${Panel} title="Solve each equation for its own unknown" right=${methods.length > 1 ? html`<${Seg} small value=${p.method} options=${methods.map((m) => [m, NAME[m]])} onChange=${(v) => set({ method: v })} />` : null}>
        <div class="eqs">${p.A.map((_, i) => html`<${Tex} key=${i} block tex=${ruleTex(p.A, p.b, i)} />`)}</div>
        <p class="muted" style=${{ margin: '.4rem 0 0' }}>${p.method === 'jacobi' ? 'Gauss–Jacobi: every formula uses the values from the LAST round.' : 'Gauss–Seidel: as soon as a new value is found, use it right away in the next formula.'}</p>
        <div class="grid-ctl"><${NumIn} label="stop when change < εs (%)" value=${p.tol} onChange=${(v) => v > 0 && set({ tol: v })} /></div><//>
      <div class="stats"><${Stat} label="diagonal numbers big enough?" value=${dd ? 'yes ✔' : 'no ✖'} tone=${dd ? 'good' : 'warn'} />${methods.length > 1 ? html`<${Stat} label="rounds — Jacobi" value=${ok(runs.jacobi) ? runs.jacobi.length - 1 : 'fails'} /><${Stat} label="rounds — Seidel" value=${ok(runs.gs) ? runs.gs.length - 1 : 'fails'} tone="good" />` : null}</div>
      <${Callout} kind=${dd ? 'ok' : 'warn'} title="Will it work?">In every row, the diagonal number should be bigger than the other numbers in that row added together (ignore the signs). ${dd ? 'That is true here, so the guesses are sure to settle on the answer.' : 'That is NOT true here. Try swapping the rows so the big numbers sit on the diagonal.'}<//>
    `} right=${html`
      <${Panel} title=${`${NAME[p.method]} — round ${h.k}`} right=${html`<div class="stats"><${Stat} label="change (εa)" value=${h.k ? fmt(h.ea, 4) + ' %' : '—'} tone=${h.k && h.ea < p.tol ? 'good' : ''} /></div>`}>
        <${Player} s=${s} label="round" />${main}<//>
      <${Panel} title="Every round"><${Table} hi=${s.k} onRow=${s.setK} rows=${hist} maxH=${240} cols=${[{ k: 'k', label: 'round' }, ...exact.map((_, i) => ({ label: 'x' + (i + 1), f: (q) => q.x[i], dp: 6 })), { label: 'change εa %', f: (q) => (q.k ? q.ea : NaN), dp: 4 }]} /><//>`} />`;
  }
  function iterSheet(p) {
    const A = p.A, b = p.b, n = A.length; const S = new SheetBuilder(); const m = p.method;
    S.title_('A1', `${NAME[m]} — each row is one round`);
    S.label('A3', 'A'); A.forEach((r, i) => r.forEach((v, j) => S.input(addr(1 + j, 2 + i), v))); S.label(addr(n + 2, 2), 'b'); b.forEach((v, i) => S.input(addr(n + 3, 2 + i), v));
    S.label(addr(n + 5, 2), 'εs %'); S.input(addr(n + 6, 2), p.tol); const ES = '$' + idxToCol(n + 6) + '$3';
    const a = (i, j) => '$' + idxToCol(1 + j) + '$' + (3 + i), bb = (i) => '$' + idxToCol(n + 3) + '$' + (3 + i);
    const h = 4 + n; S.hdr(h, 0, ['round', ...A.map((_, i) => 'x' + (i + 1)), 'εa max (%)', 'status']);
    const iters = Math.min(p.maxIt, 50);
    for (let k = 0; k <= iters; k++) {
      const R = h + 1 + k; const cells = [k];
      for (let i = 0; i < n; i++) {
        if (k === 0) { cells.push(0); continue; }
        let sum = '';
        for (let j = 0; j < n; j++) if (j !== i) { const useNew = m === 'gs' && j < i; sum += `-${a(i, j)}*${addr(1 + j, useNew ? R : R - 1)}`; }
        cells.push(`=(${bb(i)}${sum})/${a(i, i)}`);
      }
      cells.push(k === 0 ? '' : '=MAX(' + A.map((_, i) => `IF(${addr(1 + i, R)}=0,0,ABS((${addr(1 + i, R)}-${addr(1 + i, R - 1)})/${addr(1 + i, R)}))`).join(',') + ')*100');
      cells.push(k === 0 ? '' : `=IF(${addr(1 + n, R)}<${ES},"✔ converged","")`);
      S.row(R, 0, cells);
    }
    S.stopAt(n + 2, h + 1, h + 1 + iters);
    S.note('Round 0 is the starting guess: all zeros.');
    S.note(m === 'jacobi' ? 'Gauss–Jacobi: every x in a row uses only the row above (the last round).' : 'Gauss–Seidel: x₂, x₃ … already use the new x₁ from the SAME row — click a cell to see which cells it uses.');
    return S.build();
  }
  function iterPy(p) {
    return `# ${NAME[p.method]} — solve A x = b by improving a guess, round by round
import numpy as np

A = np.array(${pyM(p.A)}, dtype=float)
b = np.array([${p.b.join(', ')}], dtype=float)
es = ${p.tol}          # stop when the biggest change is below es (%)
use_newest = ${p.method === 'gs' ? 'True    # Gauss-Seidel' : 'False   # Gauss-Jacobi'}

x = np.zeros(len(b))   # round 0: all zeros
for k in range(1, ${p.maxIt} + 1):
    old = x.copy()
    for i in range(len(b)):
        src = x if use_newest else old
        others = sum(A[i, j] * src[j] for j in range(len(b)) if j != i)
        x[i] = (b[i] - others) / A[i, i]
    ea = max(abs((x - old) / x)) * 100
    print(f"round {k:2d}: x = {np.round(x, 6)}   change = {ea:.4f} %")
    if ea < es:
        break

print("answer:", np.round(x, 6))
print("check with numpy:", np.linalg.solve(A, b))
`;
  }

  // ---------------------------------------------------------------- Eigenvalues & power method
  const EGP = [
    { id: 'easy2', label: '2×2: λ = 5 and 2', params: { A: [[4, 2], [1, 3]] } },
    { id: 'fast2', label: '2×2: λ = 6 and 1', params: { A: [[5, 4], [1, 2]] } },
    { id: 'chapra', label: '3×3 (textbook)', params: { A: [[40, -20, 0], [-20, 40, -20], [0, -20, 40]] } },
  ];
  const powRows = (p) => N.powerMethod(p.A, Array(p.A.length).fill(1), { tol: p.tol ?? 0.001, maxIt: 60 });
  // λ² − (a+d)λ + (ad − bc) = 0 written with the actual numbers
  const char2 = (A) => { const t = A[0][0] + A[1][1], d = A[0][0] * A[1][1] - A[0][1] * A[1][0]; return `\\lambda^2-(${fmt(A[0][0], 4)}+${fmt(A[1][1], 4)})\\lambda+(${fmt(A[0][0], 4)}\\cdot${fmt(A[1][1], 4)}-${fmt(A[0][1], 4)}\\cdot${fmt(A[1][0], 4)})=\\lambda^2-${fmt(t, 5)}\\lambda+${fmt(d, 5)}=0`.replace(/\+-/g, '-').replace(/--/g, '+'); };
  function EigView({ p, set, pkey }) {
    const A = p.A, n = A.length;
    const ev = N.eigvals(A); const cp = N.charPoly(A);
    const rows = useMemo(() => powRows(p), [pkey]);
    const s = useStepper(rows.length, pkey, { ms: 900 }); const r = rows[s.k] || {};
    const big = ev.reduce((m, z) => (Math.hypot(z[0], z[1]) > Math.hypot(m[0], m[1]) ? z : m), ev[0]);
    const charTex = n === 2 ? char2(A) : '\\det(\\lambda I-A)=' + cp.map((c, i) => { const k = cp.length - 1 - i; if (Math.abs(c) < 1e-12 && i) return ''; return (c < 0 ? '-' : i ? '+' : '') + (Math.abs(c) === 1 && k ? '' : fmt(Math.abs(c), 5)) + (k ? '\\lambda' + (k > 1 ? '^{' + k + '}' : '') : ''); }).join('') + '=0';
    let vis;
    if (n === 2 && Math.abs(big[1]) < 1e-9) {
      const v = N.nullVec(A, big[0]); const m = Math.hypot(v[0], v[1]) || 1; const u = [v[0] / m, v[1] / m];
      const unit = (q) => { const k = Math.hypot(q[0], q[1]) || 1; return [q[0] / k, q[1] / k]; };
      const xs = [[1 / Math.SQRT2, 1 / Math.SQRT2], ...rows.slice(0, s.k + 1).map((q) => unit(q.xn))];
      vis = html`<${Plot} x=${[-1.3, 1.3]} y=${[-1.1, 1.1]} equal h=${320} xLabel="x₁" yLabel="x₂" legend=${[{ label: 'special direction (eigenvector)', color: 'var(--s3)' }, { label: 'our arrow x', color: 'var(--s2)' }]} layers=${[
        { type: 'fn', f: Math.abs(u[0]) > 1e-9 ? (x) => (u[1] / u[0]) * x : () => NaN, color: 'var(--s3)', w: 2, noAuto: true, dash: true },
        ...xs.map((q, i) => ({ type: 'arrow', x1: 0, y1: 0, x2: q[0], y2: q[1], color: 'var(--s2)', w: i === xs.length - 1 ? 3.5 : 1.2, opacity: i === xs.length - 1 ? 1 : 0.3 }))]} />`;
    } else {
      vis = html`<${Plot} x=${[1, Math.max(3, rows.length)]} h=${300} xLabel="round" yLabel="λ estimate" layers=${[{ type: 'hline', y: big[0], color: 'var(--s3)', label: 'true λ = ' + fmt(big[0], 5) }, { type: 'path', pts: rows.slice(0, s.k + 1).map((q) => [q.k, q.eig]), color: 'var(--s2)', w: 2.5 }, { type: 'pts', pts: rows.slice(0, s.k + 1).map((q) => [q.k, q.eig]), color: 'var(--s2)' }]} />`;
    }
    return html`<${Two} left=${html`
      <${Panel} title="Matrix A" right=${html`<${Seg} small value=${n} options=${[[2, '2×2'], [3, '3×3']]} onChange=${(k) => { k = +k; set({ A: Array.from({ length: k }, (_, i) => Array.from({ length: k }, (_, j) => (A[i] && A[i][j] !== undefined ? A[i][j] : i === j ? 1 : 0))) }); }} />`}>
        <${MatIn} M=${A} onChange=${(M) => set({ A: M })} /><//>
      <${Panel} title="Way 1 — by hand: solve det(λI − A) = 0"><div class="eqs"><${Tex} block tex=${charTex} /></div>
        <div class="stats">${ev.map((z, i) => html`<${Stat} key=${i} label=${'λ' + (i + 1)} value=${cplx(z)} tone=${z === big ? 'good' : ''} />`)}</div><//>
      <${Callout} kind="tip" title="Which one does the power method find?">The eigenvalue that is biggest in size (the <b>dominant</b> one): here λ = ${cplx(big)}. Good for big matrices, where solving the equation by hand is impossible.<//>
    `} right=${html`
      <${Panel} title=${`Way 2 — power method, round ${r.k || 1}`} right=${html`<div class="stats"><${Stat} label="λ estimate" value=${fmt(r.eig, 7)} /><${Stat} label="change (εa)" value=${r.k > 1 ? fmt(r.ea, 4) + ' %' : '—'} tone=${r.k > 1 && r.ea < (p.tol ?? 0.001) ? 'good' : ''} /></div>`}>
        <${Player} s=${s} label="round" />
        <div class="eqs">${r.y ? html`<${Tex} block tex=${`A\\mathbf x=${texM(r.y.map((v) => [v]), 5)}\\ \\Rightarrow\\ \\lambda\\approx${fmt(r.lam, 7)},\\quad \\mathbf x_{new}=\\frac{A\\mathbf x}{${fmt(r.lam, 5)}}=${texM(r.xn.map((v) => [v]), 5)}`} />` : null}</div>
        ${vis}<//>
      <${Panel} title="Every round"><${Table} hi=${s.k} onRow=${s.setK} rows=${rows} maxH=${220} cols=${[{ k: 'k', label: 'round' }, ...A.map((_, i) => ({ label: 'x' + (i + 1), f: (q) => q.xn[i], dp: 6 })), { k: 'eig', label: 'λ estimate', dp: 7 }, { label: 'change εa %', f: (q) => (q.k > 1 ? q.ea : NaN), dp: 4 }]} /><//>`} />`;
  }
  function eigSheet(p) {
    const A = p.A, n = A.length; const S = new SheetBuilder();
    S.title_('A1', 'Power method — biggest eigenvalue λ and its eigenvector');
    S.label('A3', 'A'); A.forEach((r, i) => r.forEach((v, j) => S.input(addr(1 + j, 2 + i), v)));
    S.label(addr(n + 2, 2), 'εs %'); S.input(addr(n + 3, 2), p.tol ?? 0.001); const ES = '$' + idxToCol(n + 3) + '$3';
    const B = (i, j) => '$' + idxToCol(1 + j) + '$' + (3 + i);
    const h = 3 + n + 1; S.hdr(h, 0, ['round', ...A.map((_, i) => 'x' + (i + 1)), ...A.map((_, i) => '(Ax)' + (i + 1)), 'λ = biggest', 'εa %', 'status']);
    for (let k = 0; k < 25; k++) {
      const R = h + 1 + k; const cells = [k + 1];
      for (let i = 0; i < n; i++) cells.push(k === 0 ? 1 : `=${addr(1 + n + i, R - 1)}/${addr(1 + 2 * n, R - 1)}`);
      for (let i = 0; i < n; i++) cells.push('=' + A.map((_, j) => `${B(i, j)}*${addr(1 + j, R)}`).join('+'));
      const yr = `${addr(1 + n, R)}:${addr(2 * n, R)}`;
      cells.push(`=IF(MAX(${yr})>=-MIN(${yr}),MAX(${yr}),MIN(${yr}))`);
      cells.push(k === 0 ? '' : `=ABS((${addr(1 + 2 * n, R)}-${addr(1 + 2 * n, R - 1)})/${addr(1 + 2 * n, R)})*100`);
      cells.push(k === 0 ? '' : `=IF(${addr(2 + 2 * n, R)}<${ES},"✔ converged","")`);
      S.row(R, 0, cells);
    }
    S.stopAt(3 + 2 * n, h + 1, h + 25);
    S.note('Start with x = (1, 1, …). Multiply A·x, take the biggest number as λ, divide by it to get the next x.');
    S.note('λ keeps its sign: =IF(MAX(y)>=−MIN(y),MAX(y),MIN(y)) picks the number that is biggest in size.');
    return S.build();
  }
  function eigPy(p) {
    return `# Eigenvalues two ways: numpy (exact) and the power method (by hand)
import numpy as np

A = np.array(${pyM(p.A)}, dtype=float)
print("all eigenvalues (numpy):", np.round(np.linalg.eigvals(A), 6))

es = ${p.tol ?? 0.001}          # stop when lambda changes by less than es (%)
x = np.ones(len(A))   # start with (1, 1, ...)
lam_old = 0
for k in range(1, 61):
    y = A @ x
    lam = y[np.argmax(np.abs(y))]     # biggest number (keep its sign)
    x = y / lam
    ea = abs((lam - lam_old) / lam) * 100
    print(f"round {k:2d}: lambda = {lam:.7f}   x = {np.round(x, 5)}   change = {ea:.4f} %")
    if k > 1 and ea < es:
        break
    lam_old = lam

print("biggest eigenvalue:", round(lam, 6), "  eigenvector:", np.round(x, 5))
`;
  }

  NM.addWeek({
    week: 6, clo: 'CLO 2', title: 'Gauss–Jacobi, Gauss–Seidel & Eigenvalues',
    outcome: 'Solve linear systems by Gauss–Jacobi and Gauss–Seidel iteration, and find eigenvalues by hand and with the power method.',
    lab: 'Lab Activity 5 — Gauss–Jacobi, Gauss–Seidel and the Power Method',
    lessons: [
      { id: 'jacobi', title: 'Gauss–Jacobi Method', short: 'Gauss–Jacobi', blurb: 'Guess, solve each equation for its own unknown using last round’s values, repeat until nothing changes.', defaults: { method: 'jacobi', methods: ['jacobi'], tol: 0.01, maxIt: 40 }, presets: ITP, View: IterView, sheet: iterSheet, python: iterPy },
      { id: 'gseidel', title: 'Gauss–Seidel Method', short: 'Gauss–Seidel', blurb: 'Like Gauss–Jacobi, but use each new value right away — so it finishes in fewer rounds.', defaults: { method: 'gs', methods: ['gs', 'jacobi'], tol: 0.01, maxIt: 40 }, presets: ITP, View: IterView, sheet: iterSheet, python: iterPy },
      { id: 'eig', title: 'Eigenvalues & the Power Method', short: 'Eigenvalues', blurb: 'Find eigenvalues by hand for a 2×2, then let the power method find the biggest one by repeated multiplying.', defaults: { tol: 0.001 }, presets: EGP, View: EigView, sheet: eigSheet, python: eigPy },
    ],
  });
})();
