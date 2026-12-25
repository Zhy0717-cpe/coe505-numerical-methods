/* Week 12 — ODE Systems, Boundary Value Problems & the Heat Equation (CLO 4)
 * Kept deliberately simple: springs and an RLC circuit, BVPs whose answers are whole numbers,
 * and a 4-segment rod for the heat equation so every number can be done by hand. */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Seg, FnIn, Table, useStepper, Player, Plot, Heatmap, ColorBar } = NM.ui;
  const { SheetBuilder } = NM.Sheet;

  // ---------------------------------------------------------------- ODE systems
  const SYSP = [
    { id: 'spring', label: 'Spring: x″ + 4x = 0, x(0) = 1, v(0) = 0  (exact cos 2t)', params: { f1: 'y', f2: '-4*x', x0: 1, y0: 0, h: 0.1, tEnd: 10, xn: 'x (m)', yn: 'v (m/s)', exact: 'COS(2*t)' } },
    { id: 'damped', label: 'Spring with friction: x″ + 2x′ + 5x = 0', params: { f1: 'y', f2: '-5*x-2*y', x0: 1, y0: 0, h: 0.1, tEnd: 8, xn: 'x (m)', yn: 'v (m/s)', exact: 'EXP(-t)*(COS(2*t)+0.5*SIN(2*t))' } },
    { id: 'rlc', label: 'Series RLC: R = 2 Ω, L = 1 H, C = 0.25 F, 10 V switched on', params: { f1: '10-2*x-y', f2: '4*x', x0: 0, y0: 0, h: 0.05, tEnd: 8, xn: 'i (A)', yn: 'v_C (V)', exact: '' } },
    { id: 'lv', label: 'Predator–prey: rabbits and foxes', params: { f1: '1.2*x-0.6*x*y', f2: '-0.8*y+0.3*x*y', x0: 2, y0: 1, h: 0.05, tEnd: 20, xn: 'rabbits', yn: 'foxes', exact: '' } },
  ];
  const SM = { euler: 'Euler', heun: 'Heun', rk4: 'RK4' };
  const sysF = (p) => { const f1 = NM.F.compile(p.f1, ['t', 'x', 'y']), f2 = NM.F.compile(p.f2, ['t', 'x', 'y']); return (t, Y) => [f1(t, Y[0], Y[1]), f2(t, Y[0], Y[1])]; };
  const sysCompare = (p) => { const F = sysF(p); const n = Math.min(4000, Math.max(1, Math.round(p.tEnd / p.h))); const ex = p.exact ? NM.F.compile(p.exact, ['t']) : null;
    return Object.keys(SM).map((m) => { const s = N.odeSolve(F, 0, [p.x0, p.y0], p.h, n, m); const L = s[s.length - 1]; const e = ex ? Math.abs(L.y[0] - ex(L.t)) : NaN; return { m, name: SM[m], x: L.y[0], y: L.y[1], t: L.t, ex: ex ? ex(L.t) : NaN, err: e }; }); };
  function SysView({ p, set, pkey }) {
    const F = sysF(p); const ex = p.exact ? NM.F.compile(p.exact, ['t']) : null;
    const n = Math.min(4000, Math.max(1, Math.round(p.tEnd / p.h)));
    const sol = useMemo(() => N.odeSolve(F, 0, [p.x0, p.y0], p.h, n, p.method), [pkey]);
    const cmp = useMemo(() => sysCompare(p), [pkey]); const best = ex ? cmp.reduce((b, r) => (r.err < b.err ? r : b)) : null;
    const frames = Math.min(160, sol.length); const s = useStepper(frames, pkey, { ms: 60 });
    const upto = Math.round((s.k / Math.max(1, frames - 1)) * (sol.length - 1)); const cur = sol[upto];
    const clip = (v) => Math.max(-1e3, Math.min(1e3, v));
    const xs = sol.map((q) => clip(q.y[0])), ys = sol.map((q) => clip(q.y[1]));
    const rng = (a) => { const lo = Math.min(...a), hi = Math.max(...a); const d = (hi - lo) * 0.1 || 1; return [lo - d, hi + d]; };
    const XR = rng(xs), YR = rng(ys);
    return html`<${Two} left=${html`
      <${Panel} title="Two equations that depend on each other">
        <${FnIn} label="x′ =" value=${p.f1} vars=${['t', 'x', 'y']} onChange=${(v) => set({ f1: v })} texPrefix="x'=" />
        <${FnIn} label="y′ =" value=${p.f2} vars=${['t', 'x', 'y']} onChange=${(v) => set({ f2: v })} texPrefix="y'=" />
        <div class="grid-ctl mt-2"><${NumIn} label="x(0)" value=${p.x0} onChange=${(v) => set({ x0: v })} /><${NumIn} label="y(0)" value=${p.y0} onChange=${(v) => set({ y0: v })} /><${NumIn} label="step h" value=${p.h} onChange=${(v) => v > 0 && set({ h: v })} /><${NumIn} label="end t" value=${p.tEnd} onChange=${(v) => v > 0 && set({ tEnd: v })} /></div>
        <div class="mt-2"><${Seg} value=${p.method} options=${Object.entries(SM)} onChange=${(v) => set({ method: v })} /></div><//>
      <${Panel} title="Second order → two first-order equations"><div class="eqs"><${Tex} block tex="x''+cx'+kx=0\\ \\Rightarrow\\ \\begin{cases}x'=v\\\\v'=-kx-cv\\end{cases}" />
        <${Tex} block tex="\\text{Euler on both: }x_{new}=x+h\\,x',\\quad v_{new}=v+h\\,v'" /></div><//>
      <${Panel} title=${`Compare methods at t = ${fmt(p.tEnd, 4)}`}><${Table} hi=${best ? Object.keys(SM).indexOf(best.m) : -1} rows=${cmp} cols=${[{ k: 'name', label: 'method' }, { k: 'x', label: p.xn, dp: 5 }, { k: 'y', label: p.yn, dp: 5 }, ...(ex ? [{ k: 'ex', label: 'exact x', dp: 5 }, { k: 'err', label: '|error|', dp: 5 }, { label: '', f: (r) => (r.m === best.m ? '★ most accurate' : '') }] : [])]} /><//>
      <${Callout} kind="tip" title="Try this">Pick the spring and switch to <b>Euler</b>: the circle in the phase plane spirals <b>outward</b> — Euler adds energy that is not really there. RK4 stays on the circle.<//>
    `} right=${html`
      <div class="cols2">
        <${Panel} title="Both values against time" right=${html`<div class="stats"><${Stat} label="t" value=${fmt(cur.t, 3)} /><${Stat} label=${p.xn} value=${fmt(cur.y[0], 4)} /><${Stat} label=${p.yn} value=${fmt(cur.y[1], 4)} /></div>`}>
          <${Player} s=${s} label="frame" />
          <${Plot} x=${[0, p.tEnd]} h=${300} xLabel="t" legend=${[{ label: p.xn, color: 'var(--s1)' }, { label: p.yn, color: 'var(--s2)' }, ...(ex ? [{ label: 'exact x', color: 'var(--muted)', dash: true }] : [])]} y=${[Math.min(XR[0], YR[0]), Math.max(XR[1], YR[1])]}
            layers=${[...(ex ? [{ type: 'fn', f: ex, color: 'var(--muted)', w: 1.5, dash: true, noAuto: true }] : []), { type: 'path', pts: sol.slice(0, upto + 1).map((q) => [q.t, clip(q.y[0])]), color: 'var(--s1)', w: 2.5 }, { type: 'path', pts: sol.slice(0, upto + 1).map((q) => [q.t, clip(q.y[1])]), color: 'var(--s2)', w: 2.5 }, { type: 'vline', x: cur.t, color: 'var(--muted)' }]} />
        <//>
        <${Panel} title="Phase plane (one value against the other)"><${Plot} x=${XR} y=${YR} h=${370} xLabel=${p.xn} yLabel=${p.yn} layers=${[{ type: 'path', pts: sol.slice(0, upto + 1).map((q) => [clip(q.y[0]), clip(q.y[1])]), color: 'var(--s4)', w: 2.5 }, { type: 'pts', pts: [[clip(cur.y[0]), clip(cur.y[1])]], color: 'var(--s2)', r: 7 }, { type: 'pts', pts: [[p.x0, p.y0]], color: 'var(--s3)', r: 5, hollow: true, labels: ['start'] }]} /><//>
      </div>`} />`;
  }
  function sysSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Euler and RK4 for two equations side by side');
    S.label('A2', 'x′ = ' + p.f1); S.label('A3', 'y′ = ' + p.f2);
    const R = S.params(4, [['h', p.h, 'h'], ['x(0)', p.x0, 'x0'], ['y(0)', p.y0, 'y0']]);
    S.hdr(8, 0, ['t', 'Euler x', 'Euler y', 'RK4 x', 'RK4 y', 'k1x', 'k1y', 'k2x', 'k2y', 'k3x', 'k3y', 'k4x', 'k4y']);
    const E = (e, t, x, y) => NM.F.toExcel(e, { t, x, y }); const h = R.h;
    const n = Math.min(200, Math.round(p.tEnd / p.h));
    for (let i = 0; i <= n; i++) {
      const r = 10 + i, pr = r - 1; const T = 'A' + r, X = 'D' + r, Y = 'E' + r;
      const st = (kx, ky, c) => [`(${T}+${c}*${h})`, `(${X}+${c}*${h}*${kx})`, `(${Y}+${c}*${h}*${ky})`];
      S.row(r - 1, 0, [i === 0 ? 0 : `=A${pr}+${h}`,
        i === 0 ? '=' + R.x0 : `=B${pr}+${h}*(${E(p.f1, 'A' + pr, 'B' + pr, 'C' + pr)})`, i === 0 ? '=' + R.y0 : `=C${pr}+${h}*(${E(p.f2, 'A' + pr, 'B' + pr, 'C' + pr)})`,
        i === 0 ? '=' + R.x0 : `=D${pr}+${h}/6*(F${pr}+2*H${pr}+2*J${pr}+L${pr})`, i === 0 ? '=' + R.y0 : `=E${pr}+${h}/6*(G${pr}+2*I${pr}+2*K${pr}+M${pr})`,
        '=' + E(p.f1, T, X, Y), '=' + E(p.f2, T, X, Y), '=' + E(p.f1, ...st('F' + r, 'G' + r, 0.5)), '=' + E(p.f2, ...st('F' + r, 'G' + r, 0.5)), '=' + E(p.f1, ...st('H' + r, 'I' + r, 0.5)), '=' + E(p.f2, ...st('H' + r, 'I' + r, 0.5)), '=' + E(p.f1, ...st('J' + r, 'K' + r, 1)), '=' + E(p.f2, ...st('J' + r, 'K' + r, 1))]);
    }
    S.note('Columns B–C: Euler (one slope). Columns D–E: RK4 (four slopes, F–M). Chart x against t to compare them.');
    return S.build();
  }
  function sysPy(p) {
    return `# Euler and RK4 for a system of two ODEs
import numpy as np
import matplotlib.pyplot as plt

def F(t, Y):
    x, y = Y
    return np.array([${NM.F.toPython(p.f1)}, ${NM.F.toPython(p.f2)}], dtype=float)

def solve(method, h, n, Y0):
    t = h*np.arange(n + 1); Y = np.zeros((n + 1, 2)); Y[0] = Y0
    for i in range(n):
        if method == "euler":
            Y[i+1] = Y[i] + h*F(t[i], Y[i])
        else:   # RK4: four slopes, each a vector
            k1 = F(t[i], Y[i]); k2 = F(t[i] + h/2, Y[i] + h/2*k1)
            k3 = F(t[i] + h/2, Y[i] + h/2*k2); k4 = F(t[i] + h, Y[i] + h*k3)
            Y[i+1] = Y[i] + h/6*(k1 + 2*k2 + 2*k3 + k4)
    return t, Y

h, t_end = ${p.h}, ${p.tEnd}
n = int(round(t_end/h))
fig, ax = plt.subplots(1, 2, figsize=(11, 4))
for m in ("euler", "rk4"):
    t, Y = solve(m, h, n, [${p.x0}, ${p.y0}])
    print(f"{m:6s} at t = {t[-1]:g}: ${p.xn} = {Y[-1, 0]:.5f}, ${p.yn} = {Y[-1, 1]:.5f}")
    ax[0].plot(t, Y[:, 0], label=m); ax[1].plot(Y[:, 0], Y[:, 1], label=m)
ax[0].set_xlabel('t'); ax[0].set_ylabel('${p.xn}'); ax[1].set_xlabel('${p.xn}'); ax[1].set_ylabel('${p.yn}')
for a in ax: a.legend(); a.grid(alpha=.3)
plt.show()
`;
  }

  // ---------------------------------------------------------------- BVP: y'' = P·y + Q on [0, L]
  function bvpExact(p) {
    if (Math.abs(p.P) < 1e-12) { const B = (p.yb - p.ya - (p.Q * p.L * p.L) / 2) / p.L; return (x) => (p.Q * x * x) / 2 + B * x + p.ya; }
    if (p.P < 0) return null;
    const k = Math.sqrt(p.P), ys = -p.Q / p.P; const A = p.ya - ys; const B = (p.yb - ys - A * Math.cosh(k * p.L)) / Math.sinh(k * p.L);
    return (x) => ys + A * Math.cosh(k * x) + B * Math.sinh(k * x);
  }
  const bvpShoot = (p, z, steps = 200) => N.odeSolve((x, Y) => [Y[1], p.P * Y[0] + p.Q], 0, [p.ya, z], p.L / steps, steps, 'rk4');
  const bvpShots = (p) => { const s1 = bvpShoot(p, p.z1), s2 = bvpShoot(p, p.z2); const e1 = s1[s1.length - 1].y[0], e2 = s2[s2.length - 1].y[0]; const z3 = p.z1 + ((p.z2 - p.z1) * (p.yb - e1)) / (e2 - e1); const s3 = bvpShoot(p, z3); return [{ z: p.z1, sol: s1, end: e1 }, { z: p.z2, sol: s2, end: e2 }, { z: z3, sol: s3, end: s3[s3.length - 1].y[0] }]; };
  const bvpFD = (p) => { const n = p.n, dx = p.L / (n + 1); const diag = 2 + p.P * dx * dx, rhs = p.Q * dx * dx; const a = Array(n).fill(1), b = Array(n).fill(-diag), c = Array(n).fill(1), d = Array(n).fill(rhs); d[0] -= p.ya; d[n - 1] -= p.yb; const y = N.thomas(a, b, c, d); return { dx, diag, rhs, d, y, pts: [[0, p.ya], ...y.map((v, i) => [(i + 1) * dx, v]), [p.L, p.yb]] }; };
  const fdMatrixTex = (p, fd) => { const n = p.n; if (n > 6) return ''; const rows = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? fmt(-fd.diag, 5) : Math.abs(i - j) === 1 ? '1' : '0')).join('&')); return `\\begin{bmatrix}${rows.join('\\\\')}\\end{bmatrix}\\begin{bmatrix}${Array.from({ length: n }, (_, i) => `y_${i + 1}`).join('\\\\')}\\end{bmatrix}=\\begin{bmatrix}${fd.d.map((v) => fmt(v, 5)).join('\\\\')}\\end{bmatrix}`; };
  function BVPView({ p, set, pkey }) {
    const ex = bvpExact(p);
    const shots = useMemo(() => bvpShots(p), [pkey]);
    const fd = useMemo(() => bvpFD(p), [pkey]);
    const s = useStepper(4, pkey, { ms: 1300 });
    const cols = ['var(--s5)', 'var(--s4)', 'var(--s2)'];
    const ys = [...shots.flatMap((q) => q.sol.map((r) => r.y[0])), p.ya, p.yb]; const lo = Math.min(...ys), hi = Math.max(...ys); const pad = (hi - lo) * 0.1 || 1;
    const mat = fdMatrixTex(p, fd);
    return html`<${Two} left=${html`
      <${Panel} title="Known at both ends:  y″ = P·y + Q"><div class="grid-ctl"><${NumIn} label="P" value=${p.P} onChange=${(v) => set({ P: v })} /><${NumIn} label="Q" value=${p.Q} onChange=${(v) => set({ Q: v })} /><${NumIn} label="length L" value=${p.L} onChange=${(v) => v > 0 && set({ L: v })} />
        <${NumIn} label="y(0)" value=${p.ya} onChange=${(v) => set({ ya: v })} /><${NumIn} label="y(L)" value=${p.yb} onChange=${(v) => set({ yb: v })} /><${NumIn} label="1st slope guess" value=${p.z1} onChange=${(v) => set({ z1: v })} /><${NumIn} label="2nd slope guess" value=${p.z2} onChange=${(v) => set({ z2: v })} />
        <${Slider} label="inside points n" value=${p.n} min=${2} max=${20} step=${1} dp=${0} onChange=${(v) => set({ n: v })} /></div>
        ${p.ctx ? html`<p class="muted" style=${{ fontSize: '.85rem' }}>${p.ctx}</p>` : null}<//>
      <${Panel} title="Method 1 — Shooting (aim, miss, adjust)"><div class="eqs"><${Tex} block tex="z_3=z_1+\\frac{z_2-z_1}{y_2(L)-y_1(L)}\\big(\\text{target}-y_1(L)\\big)" /></div>
        <div class="stats">${shots.map((q, i) => html`<${Stat} key=${i} label=${(i === 2 ? 'adjusted slope ' : 'guess ') + fmt(q.z, 5)} value=${'lands at ' + fmt(q.end, 5)} tone=${i === 2 ? 'good' : ''} />`)}</div><//>
      <${Panel} title="Method 2 — Finite differences (one equation per inside point)"><div class="eqs"><${Tex} block tex=${`y_{i-1}-${fmt(fd.diag, 5)}\\,y_i+y_{i+1}=${fmt(fd.rhs, 5)},\\qquad \\Delta x=${fmt(fd.dx, 5)}`} />${mat ? html`<${Tex} block tex=${mat} />` : null}</div>
        <div class="stats"><${Stat} label="answers" value=${fd.y.slice(0, 6).map((v) => fmt(v, 4)).join(', ') + (fd.y.length > 6 ? ' …' : '')} tone="good" /></div><//>
    `} right=${html`
      <${Panel} title=${['Guess 1: try a starting slope', 'Guess 2: try another slope', 'Adjust the slope in proportion — it hits the target', 'Same curve from finite differences'][s.k]}>
        <${Player} s=${s} label="stage" />
        <${Plot} x=${[0, p.L]} y=${[lo - pad, hi + pad]} h=${340} xLabel="x" yLabel="y" legend=${[...(ex ? [{ label: 'exact', color: 'var(--s1)', dash: true }] : []), { label: 'shots', color: 'var(--s4)' }, { label: 'finite differences', color: 'var(--s3)' }]}
          layers=${[...(ex ? [{ type: 'fn', f: ex, color: 'var(--s1)', w: 2, dash: true }] : []), ...shots.slice(0, Math.min(3, s.k + 1)).map((q, i) => ({ type: 'path', pts: q.sol.map((r) => [r.t, r.y[0]]), color: cols[i], w: i === 2 ? 3.5 : 2 })),
            ...(s.k === 3 ? [{ type: 'path', pts: fd.pts, color: 'var(--s3)', w: 2 }, { type: 'pts', pts: fd.pts, color: 'var(--s3)', r: 5 }] : []), { type: 'pts', pts: [[0, p.ya], [p.L, p.yb]], color: 'var(--text)', r: 7, labels: ['start', 'target'] }]} />
      <//>
      <${Panel} title="Finite-difference points"><${Table} maxH=${220} rows=${fd.pts.map((q) => ({ x: q[0], y: q[1], ex: ex ? ex(q[0]) : NaN }))} cols=${[{ k: 'x', label: 'x', dp: 4 }, { k: 'y', label: 'finite difference', dp: 6 }, ...(ex ? [{ k: 'ex', label: 'exact', dp: 6 }] : [])]} /><//>`} />`;
  }
  function bvpSheet(p) {
    const n = Math.min(p.n, 20); const S = new SheetBuilder(); S.title_('A1', 'Finite differences for y″ = P·y + Q: one equation per inside point, solved with MINVERSE');
    S.params(2, [['P', p.P, 'P'], ['Q', p.Q, 'Q'], ['L', p.L, 'L'], ['y(0)', p.ya, 'ya'], ['y(L)', p.yb, 'yb'], ['Δx', `=B5/${n + 1}`, 'dx'], ['middle number 2 + PΔx²', '=2+B3*B8^2', 'dg']]);
    const r0 = 11; S.label('A' + r0, 'coefficient matrix'); S.label(NM.F.idxToCol(n + 2) + r0, 'right side');
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) S.at(1 + j, r0 + i, i === j ? '=-$B$9' : Math.abs(i - j) === 1 ? 1 : 0);
      S.at(n + 2, r0 + i, `=$B$4*$B$8^2${i === 0 ? '-$B$6' : ''}${i === n - 1 ? '-$B$7' : ''}`);
    }
    const A = `B${r0 + 1}:${NM.F.idxToCol(n)}${r0 + n}`, b = `${NM.F.idxToCol(n + 2)}${r0 + 1}:${NM.F.idxToCol(n + 2)}${r0 + n}`;
    const t = r0 + n + 2; S.hdr(t - 1, 0, ['point', 'x', 'y (finite difference)']);
    S.row(t, 0, [0, 0, '=$B$6']);
    for (let i = 0; i < n; i++) { const r = t + 2 + i; S.row(r - 1, 0, [i + 1, `=${i + 1}*$B$8`, `=INDEX(MMULT(MINVERSE(${A}),${b}),${i + 1},1)`], (c) => (c === 2 ? { cls: 'out' } : {})); }
    S.row(t + 1 + n, 0, [n + 1, '=$B$5', '=$B$7']);
    S.note('Each row of the matrix is y(i−1) − (2 + PΔx²)·y(i) + y(i+1) = QΔx². The known end values move to the right side.');
    return S.build();
  }
  function bvpPy(p) {
    return `# Boundary value problem y'' = P*y + Q: shooting and finite differences
import numpy as np
from scipy.integrate import solve_ivp

P, Q, L, ya, yb, n = ${p.P}, ${p.Q}, ${p.L}, ${p.ya}, ${p.yb}, ${p.n}
F = lambda x, Y: [Y[1], P*Y[0] + Q]
land = lambda z: solve_ivp(F, (0, L), [ya, z], rtol=1e-10, atol=1e-12).y[0, -1]

# shooting: two guesses, then adjust in proportion
z1, z2 = ${p.z1}, ${p.z2}
e1, e2 = land(z1), land(z2)
z3 = z1 + (z2 - z1) * (yb - e1) / (e2 - e1)
print(f"guess {z1} lands at {e1:.4f}; guess {z2} lands at {e2:.4f}; adjusted slope {z3:.4f} lands at {land(z3):.4f}")

# finite differences: one equation per inside point
dx = L / (n + 1)
A = np.zeros((n, n)); b = np.full(n, Q*dx**2)
for i in range(n):
    A[i, i] = -(2 + P*dx**2)
    if i > 0: A[i, i-1] = 1
    if i < n-1: A[i, i+1] = 1
b[0] -= ya; b[-1] -= yb
y = np.linalg.solve(A, b)
print("inside points:", np.round(y, 4))
`;
  }

  // ---------------------------------------------------------------- heat equation
  function heatRun(p) {
    const nx = p.nx; const dx = p.L / nx; const r = (p.alpha * p.dt) / (dx * dx);
    const init = NM.F.compile(p.init, ['x']);
    let T = Array.from({ length: nx + 1 }, (_, i) => (i === 0 ? p.TL : i === nx ? p.TR : init(i * dx)));
    const rows = [T.slice()];
    for (let k = 1; k <= p.steps; k++) { const Tn = T.slice(); for (let i = 1; i < nx; i++) Tn[i] = r * (T[i - 1] + T[i + 1]) + (1 - 2 * r) * T[i]; Tn[0] = p.TL; Tn[nx] = p.TR; T = Tn.map((v) => (Math.abs(v) > 1e6 ? Math.sign(v) * 1e6 : v)); rows.push(T.slice()); }
    return { rows, r, dx };
  }
  function HeatView({ p, set, pkey }) {
    const { rows, r, dx } = useMemo(() => heatRun(p), [pkey]);
    const s = useStepper(rows.length, pkey, { ms: 120 }); const T = rows[s.k];
    const lo = Math.min(p.TL, p.TR, ...rows[0]), hi = Math.max(p.TL, p.TR, ...rows[0]);
    const stable = r <= 0.5 + 1e-12;
    const show = p.nx <= 10;
    return html`<${Two} left=${html`
      <${Panel} title="A rod: ends held at fixed temperatures">
        <div class="grid-ctl"><${NumIn} label="rod length L" value=${p.L} onChange=${(v) => v > 0 && set({ L: v })} /><${NumIn} label="α (how fast heat spreads)" value=${p.alpha} onChange=${(v) => v > 0 && set({ alpha: v })} /><${NumIn} label="left end T" value=${p.TL} onChange=${(v) => set({ TL: v })} /><${NumIn} label="right end T" value=${p.TR} onChange=${(v) => set({ TR: v })} />
          <${NumIn} label="segments" value=${p.nx} onChange=${(v) => v >= 2 && set({ nx: Math.round(v) })} /><${NumIn} label="time step Δt" value=${p.dt} onChange=${(v) => v > 0 && set({ dt: v })} /><${NumIn} label="time steps" value=${p.steps} onChange=${(v) => v >= 1 && set({ steps: Math.min(800, Math.round(v)) })} /></div>
        <div class="mt-1"><${FnIn} label="starting temperature inside T(x, 0)" value=${p.init} onChange=${(v) => set({ init: v })} /></div><//>
      <${Panel} title="The update rule"><div class="eqs"><${Tex} block tex="T_{new}=r\\,(T_{left}+T_{right})+(1-2r)\\,T_{old},\\qquad r=\\frac{\\alpha\\,\\Delta t}{\\Delta x^2}" />
        <${Tex} block tex=${`\\Delta x=\\frac{${fmt(p.L, 4)}}{${p.nx}}=${fmt(dx, 4)},\\qquad r=\\frac{${fmt(p.alpha, 4)}\\times${fmt(p.dt, 4)}}{${fmt(dx, 4)}^2}=${fmt(r, 4)}`} /></div>
        <div class="stats"><${Stat} label="r" value=${fmt(r, 4)} tone=${stable ? 'good' : 'bad'} /><${Stat} label="safe?" value=${stable ? 'yes, r ≤ 0.5' : 'NO — r > 0.5'} tone=${stable ? 'good' : 'bad'} /><${Stat} label="largest safe Δt" value=${fmt((0.5 * dx * dx) / p.alpha, 4)} /></div>
        ${Math.abs(r - 0.5) < 1e-9 ? html`<p class="muted" style=${{ margin: '.3rem 0 0', fontSize: '.86rem' }}>With r = 0.5 the rule is simply: <b>new T = average of the two neighbours</b>.</p>` : null}<//>
      ${!stable ? html`<${Callout} kind="bad" title="Unstable!">With r ${'>'} 0.5 the number (1 − 2r) is negative, so each update overshoots. A zig-zag appears and grows. Use a smaller Δt.<//>` : null}
      <${Callout} kind="def" title="Three kinds of PDE">Heat spreading (this one) is <b>parabolic</b>. Steady temperature in a plate (Laplace) is <b>elliptic</b>. Waves on a string or a cable are <b>hyperbolic</b>. Test: for A·u_xx + B·u_xy + C·u_yy, B² − 4AC is &lt; 0, = 0 or &gt; 0.<//>
    `} right=${html`
      <${Panel} title=${'Temperature along the rod — time step ' + s.k + ' (t = ' + fmt(s.k * p.dt, 4) + ')'}>
        <${Player} s=${s} label="time step" />
        <${Plot} x=${[0, p.L]} y=${[lo - (hi - lo) * 0.15 - 1, hi + (hi - lo) * 0.15 + 1]} h=${250} xLabel="x" yLabel="T" layers=${[{ type: 'path', pts: rows[0].map((v, i) => [i * dx, v]), color: 'var(--muted)', w: 1, dash: true }, { type: 'path', pts: T.map((v, i) => [i * dx, v]), color: stable ? 'var(--s2)' : 'var(--s5)', w: 3 }, { type: 'pts', pts: T.map((v, i) => [i * dx, v]), color: stable ? 'var(--s2)' : 'var(--s5)', r: 4, labels: show ? T.map((v) => fmt(v, 3)) : undefined }]} />
      <//>
      ${show ? html`<${Panel} title="The numbers (each row is one time step)"><${Table} hi=${s.k} onRow=${s.setK} maxH=${210} rows=${rows.slice(0, 40).map((row, k) => ({ k, ...Object.fromEntries(row.map((v, i) => ['T' + i, v])) }))} cols=${[{ k: 'k', label: 'step' }, ...rows[0].map((_, i) => ({ k: 'T' + i, label: 'T' + i, dp: 3 }))]} /><//>` : null}
      <${Panel} title="Heat map (time goes up)">
        <${Heatmap} data=${rows} vmin=${lo} vmax=${hi} h=${show ? 180 : 260} hiRow=${s.k} xLabel="x →" yLabel="t →" />
        <${ColorBar} lo=${lo} hi=${hi} label="T" />
      <//>`} />`;
  }
  function heatSheet(p) {
    const nx = Math.min(p.nx, 20), steps = Math.min(p.steps, 60); const S = new SheetBuilder(); S.title_('A1', 'Heat equation, explicit method — every inside cell = r·(left + right) + (1 − 2r)·(cell above)');
    S.params(2, [['α', p.alpha, 'a'], ['L', p.L, 'L'], ['segments', nx, 'nx'], ['Δx', '=B4/B5', 'dx'], ['Δt', p.dt, 'dt'], ['r = αΔt/Δx²', '=B3*B7/B6^2', 'r'], ['safe?', '=IF(B8<=0.5,"yes (r ≤ 0.5)","NO — r > 0.5")', 's']]);
    const init = (x) => NM.F.toExcel(p.init, { x });
    S.at(0, 10, 'x →', { cls: 'hdr' }); for (let i = 0; i <= nx; i++) S.at(1 + i, 10, `=${i}*$B$6`, { cls: 'hdr' });
    S.at(0, 11, 't ↓', { cls: 'hdr' });
    for (let k = 0; k <= steps; k++) {
      const r = 13 + k; S.at(0, r - 1, `=${k}*$B$7`, { cls: 'label' });
      for (let i = 0; i <= nx; i++) {
        const c = NM.F.idxToCol(1 + i), cl = NM.F.idxToCol(i), cr = NM.F.idxToCol(2 + i);
        let f;
        if (i === 0) f = k === 0 ? String(p.TL) : `=${c}${r - 1}`; else if (i === nx) f = k === 0 ? String(p.TR) : `=${c}${r - 1}`;
        else f = k === 0 ? '=' + init(`${c}$11`) : `=$B$8*(${cl}${r - 1}+${cr}${r - 1})+(1-2*$B$8)*${c}${r - 1}`;
        S.at(1 + i, r - 1, f, k === 0 && (i === 0 || i === nx) ? { cls: 'input', dp: 3 } : { dp: 3 });
      }
    }
    S.note('Fill right and down. Add a color-scale format to see the heat spread. Change Δt so that r > 0.5 and watch the zig-zag grow.');
    return S.build();
  }
  function heatPy(p) {
    return `# Heat equation in a rod, explicit method
import numpy as np
import matplotlib.pyplot as plt

L, alpha, nx, dt, steps = ${p.L}, ${p.alpha}, ${p.nx}, ${p.dt}, ${p.steps}
TL, TR = ${p.TL}, ${p.TR}
dx = L / nx
r = alpha * dt / dx**2
print(f"r = {r:.4f}  ->", "safe" if r <= 0.5 else "UNSTABLE (r > 0.5)")
x = np.linspace(0, L, nx + 1)
T = ${NM.F.toPython(p.init)} * np.ones_like(x)
T[0], T[-1] = TL, TR
for k in range(1, steps + 1):
    T[1:-1] = r*(T[:-2] + T[2:]) + (1 - 2*r)*T[1:-1]     # every inside point at once
    if k <= 3 or k == steps:
        print(f"step {k}:", np.round(T, 3))
    if k in (1, 5, 20, steps):
        plt.plot(x, T, 'o-', label=f"step {k}")
plt.xlabel('x'); plt.ylabel('T'); plt.legend(); plt.grid(alpha=.3); plt.show()
`;
  }

  NM.w12 = { heatRun, bvpExact, bvpShots, bvpFD, sysF, sysCompare, SM };
  NM.addWeek({
    week: 12, clo: 'CLO 4', title: 'ODE Systems, BVPs & Intro to PDEs',
    outcome: 'Solve systems of ODEs (springs, RLC circuits), boundary value problems, and the 1D heat equation numerically.',
    lab: 'Lab Activity 10 — Simulation of ODE Systems and Heat Conduction',
    lessons: [
      { id: 'odesys', title: 'Systems & Second-Order ODEs', short: 'ODE systems', blurb: 'Springs and RLC circuits as two first-order equations; Euler vs RK4 side by side.', defaults: { method: 'rk4', exact: '' }, presets: SYSP, View: SysView, sheet: sysSheet, python: sysPy },
      { id: 'bvp', title: 'Boundary Value Problems: Shooting & Finite Differences', short: 'BVP', blurb: 'Values known at both ends: aim-and-adjust shooting, or one equation per point.', defaults: { n: 3, z1: 0, z2: 10, ctx: '' },
        presets: [{ id: 'line', label: 'Plain heat conduction: y″ = 0, ends 10 and 30', params: { P: 0, Q: 0, L: 4, ya: 10, yb: 30, z1: 0, z2: 10, n: 3, ctx: 'A rod with no heat loss: the temperature is a straight line between the ends.' } }, { id: 'sag', label: 'Hanging cable: y″ = −2, ends at 0', params: { P: 0, Q: -2, L: 4, ya: 0, yb: 0, z1: 0, z2: 10, n: 3, ctx: 'A cable or wire heated evenly along its length: the curve bulges in the middle.' } }, { id: 'rod', label: 'Textbook rod with heat loss: T″ = 0.01(T − 20)', params: { P: 0.01, Q: -0.2, L: 10, ya: 40, yb: 200, z1: 10, z2: 20, n: 4, ctx: 'Rod 10 m long, ends held at 40 °C and 200 °C, losing heat to 20 °C air.' } }],
        View: BVPView, sheet: bvpSheet, python: bvpPy },
      { id: 'heat', title: '1D Heat Equation (Explicit Method)', short: 'Heat equation', blurb: 'Every point moves toward the average of its neighbours; r must stay at or below ½.', defaults: { L: 4, alpha: 1, nx: 4, dt: 0.25, steps: 40, TL: 100, TR: 0, init: '0*x' },
        presets: [{ id: 'rod', label: 'Rod in 4 pieces, ends 100° and 0°, r = 0.25', params: { L: 4, alpha: 1, nx: 4, dt: 0.25, steps: 40, TL: 100, TR: 0, init: '0*x' } }, { id: 'half', label: 'Same rod, r = 0.5 (new T = average of neighbours)', params: { L: 4, alpha: 1, nx: 4, dt: 0.5, steps: 20, TL: 100, TR: 0, init: '0*x' } }, { id: 'unstable', label: 'Same rod, r = 0.75 (unstable!)', params: { L: 4, alpha: 1, nx: 4, dt: 0.75, steps: 20, TL: 100, TR: 0, init: '0*x' } }, { id: 'fine', label: 'Hot middle cooling down (8 pieces)', params: { L: 4, alpha: 1, nx: 8, dt: 0.1, steps: 80, TL: 0, TR: 0, init: 'IF(ABS(x-2)<0.6,100,0)' } }],
        View: HeatView, sheet: heatSheet, python: heatPy },
    ],
  });
})();