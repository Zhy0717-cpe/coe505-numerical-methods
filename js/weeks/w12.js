/* Week 12 — ODE Systems, Boundary Value Problems & the Heat Equation (CLO 4) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, FnIn, Table, useStepper, Player, Plot, Heatmap, ColorBar } = NM.ui;
  const { SheetBuilder } = NM.Sheet;

  // ---------------------------------------------------------------- ODE systems
  const SYSP = [
    { id: 'rlc', label: 'Series RLC: i, v_C (R=2 Ω, L=1 H, C=0.25 F, 10 V step)', params: { f1: '(10-2*x-y)/1', f2: 'x/0.25', x0: 0, y0: 0, h: 0.05, tEnd: 10, xn: 'i (A)', yn: 'v_C (V)' } },
    { id: 'msd', label: 'Mass–spring–damper: x″ + 0.5x′ + 4x = 0', params: { f1: 'y', f2: '-4*x-0.5*y', x0: 1, y0: 0, h: 0.05, tEnd: 15, xn: 'x (m)', yn: 'v (m/s)' } },
    { id: 'motor', label: 'DC motor: i, ω (armature + mechanics)', params: { f1: '(12-1*x-0.05*y)/0.5', f2: '(0.05*x-0.0001*y)/0.0002', x0: 0, y0: 0, h: 0.002, tEnd: 0.5, xn: 'i (A)', yn: 'ω (rad/s)' } },
    { id: 'vdp', label: 'Van der Pol oscillator (μ = 1)', params: { f1: 'y', f2: '1*(1-x^2)*y-x', x0: 0.5, y0: 0, h: 0.05, tEnd: 30, xn: 'x', yn: 'x′' } },
    { id: 'lv', label: 'Predator–prey (Lotka–Volterra)', params: { f1: '1.2*x-0.6*x*y', f2: '-0.8*y+0.3*x*y', x0: 2, y0: 1, h: 0.05, tEnd: 30, xn: 'prey', yn: 'predator' } },
  ];
  function SysView({ p, set, pkey }) {
    const f1 = NM.F.compile(p.f1, ['t', 'x', 'y']), f2 = NM.F.compile(p.f2, ['t', 'x', 'y']);
    const F = (t, Y) => [f1(t, Y[0], Y[1]), f2(t, Y[0], Y[1])];
    const n = Math.min(4000, Math.max(1, Math.round(p.tEnd / p.h)));
    const sol = useMemo(() => N.odeSolve(F, 0, [p.x0, p.y0], p.h, n, p.method), [pkey]);
    const frames = Math.min(160, sol.length); const s = useStepper(frames, pkey, { ms: 60 });
    const upto = Math.round((s.k / Math.max(1, frames - 1)) * (sol.length - 1)); const cur = sol[upto];
    const xs = sol.map((q) => q.y[0]), ys = sol.map((q) => q.y[1]);
    const rng = (a) => { const lo = Math.min(...a), hi = Math.max(...a); const d = (hi - lo) * 0.1 || 1; return [lo - d, hi + d]; };
    const XR = rng(xs), YR = rng(ys);
    const field = []; for (let i = 0; i <= 16; i++) for (let j = 0; j <= 11; j++) { const x = XR[0] + ((XR[1] - XR[0]) * i) / 16, y = YR[0] + ((YR[1] - YR[0]) * j) / 11; const d = F(0, [x, y]); const L = Math.hypot(d[0] / (XR[1] - XR[0]), d[1] / (YR[1] - YR[0])) || 1; const sc = 0.025 / L; field.push({ type: 'arrow', x1: x, y1: y, x2: x + d[0] * sc, y2: y + d[1] * sc, color: 'var(--grid)', w: 1.3 }); }
    return html`<${Two} left=${html`
      <${Panel} title="First-order system  x′ = f₁(t,x,y),  y′ = f₂(t,x,y)">
        <${FnIn} label="x′ = f₁" value=${p.f1} vars=${['t', 'x', 'y']} onChange=${(v) => set({ f1: v })} texPrefix="x'=" />
        <${FnIn} label="y′ = f₂" value=${p.f2} vars=${['t', 'x', 'y']} onChange=${(v) => set({ f2: v })} texPrefix="y'=" />
        <div class="grid-ctl mt-2"><${NumIn} label="x(0)" value=${p.x0} onChange=${(v) => set({ x0: v })} /><${NumIn} label="y(0)" value=${p.y0} onChange=${(v) => set({ y0: v })} /><${NumIn} label="h" value=${p.h} onChange=${(v) => v > 0 && set({ h: v })} /><${NumIn} label="t end" value=${p.tEnd} onChange=${(v) => v > 0 && set({ tEnd: v })} /></div>
        <div class="mt-2"><${Seg} value=${p.method} options=${[['euler', 'Euler'], ['heun', 'Heun'], ['rk4', 'RK4']]} onChange=${(v) => set({ method: v })} /></div><//>
      <${Panel} title="Higher order → first-order system"><div class="eqs"><${Tex} block tex="my''+cy'+ky=F(t)\\ \\Rightarrow\\ \\begin{cases}x_1'=x_2\\\\x_2'=\\frac{F-cx_2-kx_1}{m}\\end{cases}" />
        <${Tex} block tex="\\text{RLC: }L\\frac{di}{dt}=V-Ri-v_C,\\quad C\\frac{dv_C}{dt}=i" />
        <${Tex} block tex="\\mathbf{k}_1=\\mathbf{f}(t,\\mathbf{y}),\\ \\dots,\\ \\mathbf{y}_{i+1}=\\mathbf{y}_i+\\tfrac h6(\\mathbf{k}_1+2\\mathbf{k}_2+2\\mathbf{k}_3+\\mathbf{k}_4)" /></div><//>
      <${Callout} kind="tip" title="Try this">Switch the mass–spring preset to Euler: the phase-plane spiral grows outward — Euler adds energy to oscillators. RK4 keeps the orbit.<//>
    `} right=${html`
      <div class="cols2">
        <${Panel} title="Time response" right=${html`<div class="stats"><${Stat} label="t" value=${fmt(cur.t, 4)} /><${Stat} label=${p.xn} value=${fmt(cur.y[0], 5)} /><${Stat} label=${p.yn} value=${fmt(cur.y[1], 5)} /></div>`}>
          <${Player} s=${s} label="frame" />
          <${Plot} x=${[0, p.tEnd]} h=${300} xLabel="t" legend=${[{ label: p.xn, color: 'var(--s1)' }, { label: p.yn, color: 'var(--s2)' }]} y=${[Math.min(XR[0], YR[0]), Math.max(XR[1], YR[1])]}
            layers=${[{ type: 'path', pts: sol.slice(0, upto + 1).map((q) => [q.t, q.y[0]]), color: 'var(--s1)', w: 2.5 }, { type: 'path', pts: sol.slice(0, upto + 1).map((q) => [q.t, q.y[1]]), color: 'var(--s2)', w: 2.5 }, { type: 'vline', x: cur.t, color: 'var(--muted)' }]} />
        <//>
        <${Panel} title="Phase plane"><${Plot} x=${XR} y=${YR} h=${370} xLabel=${p.xn} yLabel=${p.yn} layers=${[...field, { type: 'path', pts: sol.slice(0, upto + 1).map((q) => q.y), color: 'var(--s4)', w: 2.5 }, { type: 'pts', pts: [cur.y], color: 'var(--s2)', r: 7 }, { type: 'pts', pts: [[p.x0, p.y0]], color: 'var(--s3)', r: 5, hollow: true, labels: ['start'] }]} /><//>
      </div>`} />`;
  }
  function sysSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'RK4 for a 2-equation system — every k is a formula');
    S.label('A2', "x′ = " + p.f1); S.label('A3', "y′ = " + p.f2);
    const R = S.params(4, [['h', p.h, 'h'], ['x(0)', p.x0, 'x0'], ['y(0)', p.y0, 'y0']]);
    S.hdr(8, 0, ['t', 'x', 'y', 'k1x', 'k1y', 'k2x', 'k2y', 'k3x', 'k3y', 'k4x', 'k4y']);
    const E = (e, t, x, y) => NM.F.toExcel(e, { t, x, y }); const h = R.h;
    const n = Math.min(200, Math.round(p.tEnd / p.h));
    for (let i = 0; i <= n; i++) {
      const r = 10 + i, pr = r - 1; const T = 'A' + r, X = 'B' + r, Y = 'C' + r;
      const st = (kx, ky, c) => [`(${T}+${c}*${h})`, `(${X}+${c}*${h}*${kx})`, `(${Y}+${c}*${h}*${ky})`];
      S.row(r - 1, 0, [i === 0 ? 0 : `=A${pr}+${h}`, i === 0 ? '=' + R.x0 : `=B${pr}+${h}/6*(D${pr}+2*F${pr}+2*H${pr}+J${pr})`, i === 0 ? '=' + R.y0 : `=C${pr}+${h}/6*(E${pr}+2*G${pr}+2*I${pr}+K${pr})`,
        '=' + E(p.f1, T, X, Y), '=' + E(p.f2, T, X, Y), '=' + E(p.f1, ...st('D' + r, 'E' + r, 0.5)), '=' + E(p.f2, ...st('D' + r, 'E' + r, 0.5)), '=' + E(p.f1, ...st('F' + r, 'G' + r, 0.5)), '=' + E(p.f2, ...st('F' + r, 'G' + r, 0.5)), '=' + E(p.f1, ...st('H' + r, 'I' + r, 1)), '=' + E(p.f2, ...st('H' + r, 'I' + r, 1))]);
    }
    S.note('Plot columns B and C against A for the time response, or C against B for the phase plane.');
    return S.build();
  }
  function sysPy(p) {
    return `# RK4 for a system of ODEs (state vector) + scipy solve_ivp, time response and phase plane
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

def F(t, Y):
    x, y = Y
    return np.array([${NM.F.toPython(p.f1)}, ${NM.F.toPython(p.f2)}], dtype=float)

def rk4_system(F, t0, Y0, h, n):
    t = t0 + h*np.arange(n + 1); Y = np.zeros((n + 1, len(Y0))); Y[0] = Y0
    for i in range(n):
        k1 = F(t[i], Y[i]); k2 = F(t[i] + h/2, Y[i] + h/2*k1)
        k3 = F(t[i] + h/2, Y[i] + h/2*k2); k4 = F(t[i] + h, Y[i] + h*k3)
        Y[i+1] = Y[i] + h/6*(k1 + 2*k2 + 2*k3 + k4)
    return t, Y

h, t_end = ${p.h}, ${p.tEnd}
t, Y = rk4_system(F, 0.0, np.array([${p.x0}, ${p.y0}], float), h, int(round(t_end/h)))
ref = solve_ivp(F, (0, t_end), [${p.x0}, ${p.y0}], rtol=1e-9, atol=1e-12)
print(f"RK4      at t = {t[-1]:.4g}: {Y[-1]}")
print(f"solve_ivp at t = {ref.t[-1]:.4g}: {ref.y[:, -1]}")
fig, ax = plt.subplots(1, 2, figsize=(11, 4))
ax[0].plot(t, Y[:, 0], label='${p.xn}'); ax[0].plot(t, Y[:, 1], label='${p.yn}'); ax[0].set_xlabel('t'); ax[0].legend(); ax[0].grid(alpha=.3)
ax[1].plot(Y[:, 0], Y[:, 1]); ax[1].set_xlabel('${p.xn}'); ax[1].set_ylabel('${p.yn}'); ax[1].set_title('phase plane'); ax[1].grid(alpha=.3)
plt.show()
`;
  }

  // ---------------------------------------------------------------- BVP
  // y'' = P y + Q on [0, L], y(0)=ya, y(L)=yb  (linear: exact available when P>0)
  function bvpExact(p) {
    const k = Math.sqrt(p.P), ys = -p.Q / p.P; // particular
    const A = p.ya - ys; const B = (p.yb - ys - A * Math.cosh(k * p.L)) / Math.sinh(k * p.L);
    return (x) => ys + A * Math.cosh(k * x) + B * Math.sinh(k * x);
  }
  function BVPView({ p, set, pkey }) {
    const ex = p.P > 0 ? bvpExact(p) : null;
    const F = (x, Y) => [Y[1], p.P * Y[0] + p.Q];
    const shoot = (z) => N.odeSolve(F, 0, [p.ya, z], p.L / 100, 100, 'rk4');
    const shots = useMemo(() => { const z1 = p.z1, z2 = p.z2; const s1 = shoot(z1), s2 = shoot(z2); const e1 = s1[100].y[0], e2 = s2[100].y[0]; const z3 = z1 + ((z2 - z1) * (p.yb - e1)) / (e2 - e1); return [{ z: z1, sol: s1, end: e1 }, { z: z2, sol: s2, end: e2 }, { z: z3, sol: shoot(z3), end: shoot(z3)[100].y[0] }]; }, [pkey]);
    const fd = useMemo(() => { const n = p.n, dx = p.L / (n + 1); const a = Array(n).fill(1), b = Array(n).fill(-(2 + p.P * dx * dx)), c = Array(n).fill(1), d = Array(n).fill(p.Q * dx * dx); d[0] -= p.ya; d[n - 1] -= p.yb; const y = N.thomas(a, b, c, d); return { dx, pts: [[0, p.ya], ...y.map((v, i) => [(i + 1) * dx, v]), [p.L, p.yb]], a, b, c, d }; }, [pkey]);
    const s = useStepper(4, pkey, { ms: 1300 });
    const cols = ['var(--s5)', 'var(--s4)', 'var(--s2)'];
    const ys = [...shots.flatMap((q) => q.sol.map((r) => r.y[0])), p.ya, p.yb]; const lo = Math.min(...ys), hi = Math.max(...ys); const pad = (hi - lo) * 0.1 || 1;
    return html`<${Two} left=${html`
      <${Panel} title="Linear BVP  y″ = P·y + Q"><div class="grid-ctl"><${NumIn} label="P" value=${p.P} onChange=${(v) => set({ P: v })} /><${NumIn} label="Q" value=${p.Q} onChange=${(v) => set({ Q: v })} /><${NumIn} label="L" value=${p.L} onChange=${(v) => v > 0 && set({ L: v })} />
        <${NumIn} label="y(0)" value=${p.ya} onChange=${(v) => set({ ya: v })} /><${NumIn} label="y(L)" value=${p.yb} onChange=${(v) => set({ yb: v })} /><${NumIn} label="guess z₁ = y′(0)" value=${p.z1} onChange=${(v) => set({ z1: v })} /><${NumIn} label="guess z₂" value=${p.z2} onChange=${(v) => set({ z2: v })} />
        <${Slider} label="FD interior nodes n" value=${p.n} min=${2} max=${40} step=${1} dp=${0} onChange=${(v) => set({ n: v })} /></div>
        ${p.ctx ? html`<p class="muted" style=${{ fontSize: '.85rem' }}>${p.ctx}</p>` : null}<//>
      <${Panel} title="Shooting method"><div class="eqs"><${Tex} block tex="z_3=z_1+\\frac{z_2-z_1}{y_2(L)-y_1(L)}\\big(y_b-y_1(L)\\big)" /></div>
        <div class="stats">${shots.map((q, i) => html`<${Stat} key=${i} label=${'shot ' + (i + 1) + ': z = ' + fmt(q.z, 5)} value=${'y(L) = ' + fmt(q.end, 6)} tone=${i === 2 ? 'good' : ''} />`)}</div><//>
      <${Panel} title="Finite-difference method"><div class="eqs"><${Tex} block tex="\\frac{y_{i-1}-2y_i+y_{i+1}}{\\Delta x^2}=Py_i+Q" /><${Tex} block tex=${`y_{i-1}-(2+P\\Delta x^2)y_i+y_{i+1}=Q\\Delta x^2,\\ \\Delta x=${fmt(fd.dx, 5)}`} /></div>
        ${ex ? html`<div class="stats"><${Stat} label="max |FD − exact|" value=${fmt(Math.max(...fd.pts.map((q) => Math.abs(q[1] - ex(q[0])))), 4)} /></div>` : null}<//>
    `} right=${html`
      <${Panel} title=${['Shot 1 with guessed slope z₁', 'Shot 2 with slope z₂', 'Interpolated slope z₃ hits the target (linear ODE ⇒ exact)', 'Compare: finite-difference solution'][s.k]}>
        <${Player} s=${s} label="stage" />
        <${Plot} x=${[0, p.L]} y=${[lo - pad, hi + pad]} h=${340} xLabel="x" yLabel="y" legend=${[...(ex ? [{ label: 'exact', color: 'var(--s1)', dash: true }] : []), { label: 'shots', color: 'var(--s4)' }, { label: 'finite difference', color: 'var(--s3)' }]}
          layers=${[...(ex ? [{ type: 'fn', f: ex, color: 'var(--s1)', w: 2, dash: true }] : []), ...shots.slice(0, Math.min(3, s.k + 1)).map((q, i) => ({ type: 'path', pts: q.sol.map((r) => [r.t, r.y[0]]), color: cols[i], w: i === 2 ? 3.5 : 2 })),
            ...(s.k === 3 ? [{ type: 'path', pts: fd.pts, color: 'var(--s3)', w: 2 }, { type: 'pts', pts: fd.pts, color: 'var(--s3)', r: 4.5 }] : []), { type: 'pts', pts: [[0, p.ya], [p.L, p.yb]], color: 'var(--text)', r: 7, labels: ['y(0)', 'target y(L)'] }]} />
      <//>
      <${Panel} title="Finite-difference nodes"><${Table} maxH=${220} rows=${fd.pts.map((q) => ({ x: q[0], y: q[1], ex: ex ? ex(q[0]) : NaN }))} cols=${[{ k: 'x', label: 'x' }, { k: 'y', label: 'FD yᵢ', dp: 7 }, { k: 'ex', label: 'exact', dp: 7 }]} /><//>`} />`;
  }
  function bvpSheet(p) {
    const n = Math.min(p.n, 30); const S = new SheetBuilder(); S.title_('A1', 'Finite-difference BVP: tridiagonal system solved with the Thomas algorithm');
    const R = S.params(2, [['P', p.P, 'P'], ['Q', p.Q, 'Q'], ['L', p.L, 'L'], ['y(0)', p.ya, 'ya'], ['y(L)', p.yb, 'yb'], ['n interior', n, 'n'], ['Δx', `=B5/(B8+1)`, 'dx']]);
    S.hdr(10, 0, ['i', 'xᵢ', 'sub a', 'diag b', 'super c', 'rhs d', "c'", "d'", 'yᵢ (FD)']);
    for (let i = 1; i <= n; i++) {
      const r = 11 + i, first = i === 1, last = i === n;
      S.row(r - 1, 0, [i, `=A${r}*$B$9`, first ? 0 : 1, '=-(2+$B$3*$B$9^2)', last ? 0 : 1, `=$B$4*$B$9^2${first ? '-$B$6' : ''}${last ? '-$B$7' : ''}`,
        first ? `=E${r}/D${r}` : `=E${r}/(D${r}-C${r}*G${r - 1})`, first ? `=F${r}/D${r}` : `=(F${r}-C${r}*H${r - 1})/(D${r}-C${r}*G${r - 1})`, last ? `=H${r}` : `=H${r}-G${r}*I${r + 1}`]);
    }
    S.note('Rows are the discretized equations yᵢ₋₁ − (2 + PΔx²)yᵢ + yᵢ₊₁ = QΔx²; boundary values move to the right-hand side.');
    return S.build();
  }
  function bvpPy(p) {
    return `# Boundary value problem y'' = P y + Q: shooting (RK4/solve_ivp) and finite differences
import numpy as np
from scipy.integrate import solve_ivp
from scipy.linalg import solve_banded
import matplotlib.pyplot as plt

P, Q, L, ya, yb, n = ${p.P}, ${p.Q}, ${p.L}, ${p.ya}, ${p.yb}, ${p.n}
F = lambda x, Y: [Y[1], P*Y[0] + Q]
end = lambda z: solve_ivp(F, (0, L), [ya, z], rtol=1e-10, atol=1e-12).y[0, -1]

z1, z2 = ${p.z1}, ${p.z2}
e1, e2 = end(z1), end(z2)
z3 = z1 + (z2 - z1) * (yb - e1) / (e2 - e1)     # linear interpolation on the slope
print(f"shot 1: z={z1} -> y(L)={e1:.6f};  shot 2: z={z2} -> y(L)={e2:.6f};  z3={z3:.8f} -> y(L)={end(z3):.6f}")

dx = L / (n + 1); x = np.linspace(0, L, n + 2)
ab = np.zeros((3, n)); ab[0, 1:] = 1; ab[1, :] = -(2 + P*dx**2); ab[2, :-1] = 1
d = np.full(n, Q*dx**2); d[0] -= ya; d[-1] -= yb
y = np.concatenate([[ya], solve_banded((1, 1), ab, d), [yb]])
sh = solve_ivp(F, (0, L), [ya, z3], dense_output=True)
print("max |FD - shooting| =", np.max(np.abs(y - sh.sol(x)[0])))
xx = np.linspace(0, L, 200)
plt.plot(xx, sh.sol(xx)[0], label='shooting'); plt.plot(x, y, 'o', label=f'finite difference (n={n})')
plt.xlabel('x'); plt.ylabel('y'); plt.legend(); plt.grid(alpha=.3); plt.show()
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
    const s = useStepper(rows.length, pkey, { ms: 60 }); const T = rows[s.k];
    const lo = Math.min(p.TL, p.TR, ...rows[0]), hi = Math.max(p.TL, p.TR, ...rows[0]);
    const stable = r <= 0.5;
    const disc = p.B * p.B - 4 * p.A * p.C; const cls = disc < 0 ? 'elliptic' : disc === 0 ? 'parabolic' : 'hyperbolic';
    return html`<${Two} left=${html`
      <${Panel} title="1D heat equation  ∂T/∂t = α ∂²T/∂x²">
        <div class="grid-ctl"><${NumIn} label="rod length L" value=${p.L} onChange=${(v) => v > 0 && set({ L: v })} /><${NumIn} label="α (diffusivity)" value=${p.alpha} onChange=${(v) => v > 0 && set({ alpha: v })} /><${NumIn} label="T left" value=${p.TL} onChange=${(v) => set({ TL: v })} /><${NumIn} label="T right" value=${p.TR} onChange=${(v) => set({ TR: v })} /></div>
        <${Slider} label="segments nx" value=${p.nx} min=${4} max=${60} step=${1} dp=${0} onChange=${(v) => set({ nx: v })} />
        <${Slider} label="time step Δt" value=${p.dt} min=${0.001} max=${Math.max(0.05, p.dt * 2)} step=${0.0005} dp=${4} onChange=${(v) => set({ dt: v })} />
        <${Slider} label="time steps" value=${p.steps} min=${10} max=${600} step=${10} dp=${0} onChange=${(v) => set({ steps: v })} />
        <div class="mt-1"><${FnIn} label="initial T(x, 0)" value=${p.init} onChange=${(v) => set({ init: v })} /></div><//>
      <${Panel} title="Explicit (FTCS) scheme"><div class="eqs"><${Tex} block tex="T_i^{\\ell+1}=T_i^\\ell+r\\left(T_{i+1}^\\ell-2T_i^\\ell+T_{i-1}^\\ell\\right),\\quad r=\\frac{\\alpha\\Delta t}{\\Delta x^2}" />
        <${Tex} block tex=${`r=\\frac{${p.alpha}\\times${p.dt}}{${fmt(dx, 4)}^2}=${fmt(r, 4)}`} /></div>
        <div class="stats"><${Stat} label="r" value=${fmt(r, 4)} tone=${stable ? 'good' : 'bad'} /><${Stat} label="stability" value=${stable ? 'r ≤ ½ stable' : 'UNSTABLE r > ½'} tone=${stable ? 'good' : 'bad'} /><${Stat} label="max Δt allowed" value=${fmt((0.5 * dx * dx) / p.alpha, 4)} /></div><//>
      ${!stable ? html`<${Callout} kind="bad" title="Stability violated">With r ${'>'} 0.5 the coefficient (1 − 2r) is negative: errors flip sign and grow each step — watch the saw-tooth explode. Reduce Δt or use fewer segments.<//>` : null}
      <${Panel} title="PDE classification  A u_xx + B u_xy + C u_yy + … = 0"><div class="grid-ctl"><${NumIn} label="A" value=${p.A} onChange=${(v) => set({ A: v })} /><${NumIn} label="B" value=${p.B} onChange=${(v) => set({ B: v })} /><${NumIn} label="C" value=${p.C} onChange=${(v) => set({ C: v })} /></div>
        <div class="stats mt-2"><${Stat} label="B² − 4AC" value=${fmt(disc, 4)} /><${Stat} label="type" value=${cls} tone="good" /></div>
        <p class="muted" style=${{ fontSize: '.84rem' }}>Elliptic: Laplace (steady temperature in a plate) · Parabolic: heat/diffusion · Hyperbolic: wave equation (transmission lines).</p><//>
    `} right=${html`
      <${Panel} title=${'Temperature profile — t = ' + fmt(s.k * p.dt, 4)}>
        <${Player} s=${s} label="time step" />
        <${Plot} x=${[0, p.L]} y=${[lo - (hi - lo) * 0.15 - 1, hi + (hi - lo) * 0.15 + 1]} h=${260} xLabel="x" yLabel="T" layers=${[{ type: 'path', pts: rows[0].map((v, i) => [i * dx, v]), color: 'var(--muted)', w: 1, dash: true }, { type: 'path', pts: T.map((v, i) => [i * dx, v]), color: stable ? 'var(--s2)' : 'var(--s5)', w: 3 }, { type: 'pts', pts: T.map((v, i) => [i * dx, v]), color: stable ? 'var(--s2)' : 'var(--s5)', r: 3 }]} />
      <//>
      <${Panel} title="Heat map T(x, t)  (time ↑, cyan line = current step)">
        <${Heatmap} data=${rows} vmin=${lo} vmax=${hi} h=${260} hiRow=${s.k} xLabel="x →" yLabel="t →" />
        <${ColorBar} lo=${lo} hi=${hi} label="T" />
      <//>`} />`;
  }
  function heatSheet(p) {
    const nx = Math.min(p.nx, 20), steps = Math.min(p.steps, 80); const S = new SheetBuilder(); S.title_('A1', 'Explicit finite differences for the heat equation — the classic Excel grid');
    S.params(2, [['α', p.alpha, 'a'], ['L', p.L, 'L'], ['nx', nx, 'nx'], ['Δx', '=B4/B5', 'dx'], ['Δt', p.dt, 'dt'], ['r = αΔt/Δx²', '=B3*B7/B6^2', 'r'], ['stable?', '=IF(B8<=0.5,"yes (r ≤ 0.5)","NO — r > 0.5")', 's']]);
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
    S.note('Every interior cell is r·(left + right) + (1 − 2r)·(cell above) — fill right & down. Apply a color-scale conditional format to see the heat map. Try Δt that makes r > 0.5.');
    return S.build();
  }
  function heatPy(p) {
    return `# 1D heat equation, explicit FTCS scheme, with stability check
import numpy as np
import matplotlib.pyplot as plt

L, alpha, nx, dt, steps = ${p.L}, ${p.alpha}, ${p.nx}, ${p.dt}, ${p.steps}
TL, TR = ${p.TL}, ${p.TR}
dx = L / nx
r = alpha * dt / dx**2
print(f"r = {r:.4f}  ->", "stable" if r <= 0.5 else "UNSTABLE (r > 0.5)")
x = np.linspace(0, L, nx + 1)
T = ${NM.F.toPython(p.init)} * np.ones_like(x)
T[0], T[-1] = TL, TR
hist = [T.copy()]
for k in range(steps):
    T[1:-1] = T[1:-1] + r * (T[2:] - 2*T[1:-1] + T[:-2])     # vectorized update
    hist.append(T.copy())
hist = np.array(hist)
print("T at final time:", np.round(T, 3))
fig, ax = plt.subplots(1, 2, figsize=(11, 4))
for k in np.linspace(0, steps, 6).astype(int):
    ax[0].plot(x, hist[k], label=f"t = {k*dt:.3g}")
ax[0].set_xlabel('x'); ax[0].set_ylabel('T'); ax[0].legend(); ax[0].grid(alpha=.3)
im = ax[1].imshow(np.clip(hist, min(TL, TR, hist[0].min()), max(TL, TR, hist[0].max())), aspect='auto', origin='lower', extent=[0, L, 0, steps*dt], cmap='inferno')
ax[1].set_xlabel('x'); ax[1].set_ylabel('t'); fig.colorbar(im, ax=ax[1], label='T')
plt.show()
`;
  }

  NM.w12 = { heatRun, bvpExact };
  NM.addWeek({
    week: 12, clo: 'CLO 4', title: 'ODE Systems, BVPs & Intro to PDEs',
    outcome: 'Solve systems of ODEs, higher-order ODEs, boundary value problems, and the 1D heat equation numerically.',
    lab: 'Lab Activity 10 — Simulation of ODE Systems and Heat Conduction',
    lessons: [
      { id: 'odesys', title: 'Systems & Higher-Order ODEs (RK4)', short: 'ODE systems', blurb: 'RLC circuits, mass–spring–damper and DC motor as first-order systems; time response and phase plane.', defaults: { method: 'rk4' }, presets: SYSP, View: SysView, sheet: sysSheet, python: sysPy },
      { id: 'bvp', title: 'Boundary Value Problems', short: 'BVP', blurb: 'Shooting with slope interpolation vs. the finite-difference tridiagonal system.', defaults: { n: 4, z1: 10, z2: 20 },
        presets: [{ id: 'rod', label: 'Heated rod (Chapra): T″ + 0.01(20 − T) = 0', params: { P: 0.01, Q: -0.2, L: 10, ya: 40, yb: 200, z1: 10, z2: 20, n: 4, ctx: "Rod 10 m long, ends held at 40 °C and 200 °C, convective loss h′ = 0.01 to 20 °C air." } }, { id: 'fin', label: 'Cooling fin / heat sink pin', params: { P: 4, Q: -100, L: 1, ya: 85, yb: 30, z1: -50, z2: 0, n: 8, ctx: 'Heat-sink pin: base at 85 °C (transistor case), tip at 30 °C, ambient 25 °C (Q = −P·T∞).' } }, { id: 'cable', label: 'Transmission-line voltage (lossy DC)', params: { P: 0.5, Q: 0, L: 4, ya: 12, yb: 2, z1: -5, z2: 0, n: 10, ctx: 'Telegrapher DC steady state: V″ = (RG)V; sending end 12 V, receiving end 2 V.' } }],
        View: BVPView, sheet: bvpSheet, python: bvpPy },
      { id: 'heat', title: '1D Heat Equation (Explicit) & PDE Types', short: 'Heat equation', blurb: 'Watch a heat map evolve; push r = αΔt/Δx² past ½ to see the instability. Classify PDEs.', defaults: { A: 1, B: 0, C: 0 },
        presets: [{ id: 'rod', label: 'Rod 1 m, ends 100 °C / 50 °C, r = 0.4', params: { L: 1, alpha: 0.01, nx: 10, dt: 0.4, steps: 300, TL: 100, TR: 50, init: '0*x+20' } }, { id: 'unstable', label: 'Same rod, r = 0.52 (unstable!)', params: { L: 1, alpha: 0.01, nx: 10, dt: 0.52, steps: 120, TL: 100, TR: 50, init: '0*x+20' } }, { id: 'pcb', label: 'PCB trace hot spot cooling (sine initial)', params: { L: 0.1, alpha: 0.0001, nx: 20, dt: 0.1, steps: 400, TL: 25, TR: 25, init: '25+60*SIN(PI()*x/0.1)' } }, { id: 'fine', label: 'Fine grid nx = 40 (needs small Δt)', params: { L: 1, alpha: 0.01, nx: 40, dt: 0.03, steps: 600, TL: 100, TR: 0, init: '0*x' } }],
        View: HeatView, sheet: heatSheet, python: heatPy },
    ],
  });
})();
