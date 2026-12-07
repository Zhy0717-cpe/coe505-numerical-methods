/* Week 11 — Numerical Solutions of ODEs Part 1: One-Step Methods (CLO 4) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, FnIn, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const M = { euler: 'Euler', heun: 'Heun (improved Euler)', midpoint: 'Midpoint', rk4: 'RK4' };
  const MT = {
    euler: 'y_{i+1}=y_i+f(t_i,y_i)\\,h',
    heun: 'k_1=f(t_i,y_i),\\ k_2=f(t_i+h,\\,y_i+k_1h),\\ y_{i+1}=y_i+\\tfrac{h}{2}(k_1+k_2)',
    midpoint: 'k_1=f(t_i,y_i),\\ k_2=f(t_i+\\tfrac h2,\\,y_i+k_1\\tfrac h2),\\ y_{i+1}=y_i+k_2h',
    rk4: 'y_{i+1}=y_i+\\tfrac h6(k_1+2k_2+2k_3+k_4)',
  };
  const ODEP = [
    { id: 'rc', label: 'RC charging: v′ = (Vs − v)/RC', params: { f: '(12-y)/(1000*0.0005)', exact: '12*(1-EXP(-t/0.5))', t0: 0, y0: 0, h: 0.25, tEnd: 3, yn: 'v (V)', tn: 't (s)' } },
    { id: 'chapra', label: "Chapra: y′ = −2t³ + 12t² − 20t + 8.5", params: { f: '-2*t^3+12*t^2-20*t+8.5', exact: '-0.5*t^4+4*t^3-10*t^2+8.5*t+1', t0: 0, y0: 1, h: 0.5, tEnd: 4, yn: 'y', tn: 't' } },
    { id: 'cool', label: "Newton's cooling: T′ = −k(T − Ta)", params: { f: '-0.1*(y-25)', exact: '25+(90-25)*EXP(-0.1*t)', t0: 0, y0: 90, h: 2, tEnd: 40, yn: 'T (°C)', tn: 't (min)' } },
    { id: 'logistic', label: 'Population growth (logistic)', params: { f: '0.026*(1-y/12000)*y', exact: '12000*2555/(2555+(12000-2555)*EXP(-0.026*t))', t0: 0, y0: 2555, h: 10, tEnd: 150, yn: 'P (millions)', tn: 't (yr)' } },
    { id: 'motor', label: 'DC motor speed: Jω′ = Kt·i − bω', params: { f: '(0.05*2-0.001*y)/0.0002', exact: '100*(1-EXP(-5*t))', t0: 0, y0: 0, h: 0.1, tEnd: 1.2, yn: 'ω (rad/s)', tn: 't (s)' } },
    { id: 'burden', label: 'Burden: y′ = y − t² + 1', params: { f: 'y-t^2+1', exact: '(t+1)^2-0.5*EXP(t)', t0: 0, y0: 0.5, h: 0.2, tEnd: 2, yn: 'y', tn: 't' } },
  ];

  function ODEView({ p, set, pkey }) {
    const f = NM.F.compile(p.f, ['t', 'y']); const ex = p.exact ? NM.F.compile(p.exact, ['t']) : null;
    const steps = Math.max(1, Math.round((p.tEnd - p.t0) / p.h));
    const all = useMemo(() => Object.fromEntries(Object.keys(M).map((m) => [m, N.odeSolve(f, p.t0, p.y0, p.h, steps, m)])), [pkey]);
    const sol = all[p.method]; const s = useStepper(sol.length, pkey, { ms: 700 }); const k = s.k;
    const cur = sol[Math.max(0, k - 1)], nxt = sol[k];
    const ys = sol.map((q) => q.y).concat(ex ? Array.from({ length: 30 }, (_, i) => ex(p.t0 + ((p.tEnd - p.t0) * i) / 29)) : []).filter(isFinite);
    const yr = [Math.min(...ys), Math.max(...ys)]; const pad = (yr[1] - yr[0]) * 0.12 || 1; const Y = [yr[0] - pad, yr[1] + pad]; const Tx = [p.t0, p.tEnd];
    // direction field
    const field = []; const nx = 22, ny = 13; const sx = (Tx[1] - Tx[0]) / nx, sy = (Y[1] - Y[0]) / ny; const scaleY = sy / sx;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const t = Tx[0] + i * sx, y = Y[0] + j * sy; const m = f(t, y); if (!isFinite(m)) continue; const ang = Math.atan(m / scaleY); const dx = 0.35 * sx * Math.cos(ang), dy = 0.35 * sx * Math.sin(ang) * scaleY; field.push({ type: 'seg', x1: t - dx, y1: y - dy, x2: t + dx, y2: y + dy, color: 'var(--grid)', w: 1.4 }); }
    // slope probes for current step
    const probes = [];
    if (k > 0) {
      const h = p.h, t = cur.t, y = cur.y; const ks = nxt.k || [];
      const pts = { euler: [[t, y]], heun: [[t, y], [t + h, y + h * ks[0]]], midpoint: [[t, y], [t + h / 2, y + (h / 2) * ks[0]]], rk4: [[t, y], [t + h / 2, y + (h / 2) * ks[0]], [t + h / 2, y + (h / 2) * ks[1]], [t + h, y + h * ks[2]]] }[p.method];
      pts.forEach((q, i) => { const L = h * 0.45; probes.push({ type: 'seg', x1: q[0] - L, y1: q[1] - L * ks[i], x2: q[0] + L, y2: q[1] + L * ks[i], color: `var(--s${i + 3})`, w: 2.5 }, { type: 'pts', pts: [q], color: `var(--s${i + 3})`, r: 4.5, labels: ['k' + (i + 1)] }); });
      probes.push({ type: 'arrow', x1: t, y1: y, x2: nxt.t, y2: nxt.y, color: 'var(--s2)', w: 3 });
    }
    const errRows = sol.map((q, i) => ({ i, t: q.t, y: q.y, ex: ex ? ex(q.t) : NaN, et: ex ? Math.abs((ex(q.t) - q.y) / ex(q.t)) * 100 : NaN, k1: q.k ? q.k[0] : NaN }));
    return html`<${Two} left=${html`
      <${Panel} title="Initial value problem"><${FnIn} label="dy/dt = f(t, y)" value=${p.f} vars=${['t', 'y']} onChange=${(v) => set({ f: v })} texPrefix="y'=" />
        <${FnIn} label="exact y(t) (optional)" value=${p.exact || '0*t'} vars=${['t']} onChange=${(v) => set({ exact: v === '0*t' ? '' : v })} />
        <div class="grid-ctl mt-2"><${NumIn} label="t₀" value=${p.t0} onChange=${(v) => set({ t0: v })} /><${NumIn} label="y(t₀)" value=${p.y0} onChange=${(v) => set({ y0: v })} /><${NumIn} label="step h" value=${p.h} onChange=${(v) => v > 0 && set({ h: v })} /><${NumIn} label="t end" value=${p.tEnd} onChange=${(v) => v > p.t0 && set({ tEnd: v })} /></div>
        <div class="mt-2"><${Seg} value=${p.method} options=${Object.entries(M).map(([a, b]) => [a, b.split(' ')[0]])} onChange=${(v) => set({ method: v })} /></div>
        <div class="eqs"><${Tex} block tex=${MT[p.method]} />${p.method === 'rk4' ? html`<${Tex} block tex="k_1=f(t_i,y_i),\\ k_2=f(t_i+\\tfrac h2,y_i+\\tfrac h2k_1),\\ k_3=f(t_i+\\tfrac h2,y_i+\\tfrac h2k_2),\\ k_4=f(t_i+h,y_i+hk_3)" />` : null}</div><//>
      <div class="stats"><${Stat} label="steps" value=${steps} /><${Stat} label=${'y(' + fmt(p.tEnd, 4) + ')'} value=${fmt(sol[sol.length - 1].y, 8)} />${ex ? html`<${Stat} label="exact" value=${fmt(ex(p.tEnd), 8)} /><${Stat} label="global εt %" value=${fmt(errRows[errRows.length - 1].et, 4)} />` : null}<${Stat} label="order" value=${'O(h' + (N.ODE_ORDER[p.method] > 1 ? '^' + N.ODE_ORDER[p.method] : '') + ')'} /></div>
      <${Callout} kind="def" title="Local vs global truncation error">Each step makes a local error O(h^{n+1}); summed over (b−a)/h steps the global error is O(hⁿ). Euler: n = 1, Heun/midpoint: n = 2, RK4: n = 4 — halve h and RK4’s error drops 16×.<//>
    `} right=${html`
      <${Panel} title=${M[p.method] + ' on the direction field — step ' + k} right=${html`<div class="stats"><${Stat} label="tᵢ" value=${fmt(nxt.t, 5)} /><${Stat} label="yᵢ" value=${fmt(nxt.y, 8)} /></div>`}>
        <${Player} s=${s} label="step" />
        <${Plot} x=${Tx} y=${Y} h=${330} xLabel=${p.tn || 't'} yLabel=${p.yn || 'y'} legend=${[{ label: 'exact', color: 'var(--s1)' }, { label: M[p.method], color: 'var(--s2)' }, { label: 'slope samples k₁…k₄', color: 'var(--s3)' }]}
          layers=${[...field, ...(ex ? [{ type: 'fn', f: ex, color: 'var(--s1)', w: 2.5 }] : []), { type: 'path', pts: sol.slice(0, k + 1).map((q) => [q.t, q.y]), color: 'var(--s2)', w: 2.5 }, { type: 'pts', pts: sol.slice(0, k + 1).map((q) => [q.t, q.y]), color: 'var(--s2)', r: 4 }, ...probes]} />
      <//>
      <div class="cols2">
        <${Panel} title="All four methods vs exact"><${Plot} x=${Tx} y=${Y} h=${240} xLabel=${p.tn || 't'} legend=${Object.keys(M).map((m, i) => ({ label: M[m].split(' ')[0], color: `var(--s${i + 2})` }))}
          layers=${[...(ex ? [{ type: 'fn', f: ex, color: 'var(--s1)', w: 3 }] : []), ...Object.keys(M).map((m, i) => ({ type: 'path', pts: all[m].map((q) => [q.t, q.y]), color: `var(--s${i + 2})`, w: m === p.method ? 3 : 1.6 }))]} /><//>
        <${Panel} title="Step table with true error"><${Table} hi=${k} onRow=${s.setK} rows=${errRows} maxH=${240} cols=${[{ k: 'i', label: 'i' }, { k: 't', label: 't' }, { k: 'y', label: 'yᵢ', dp: 8 }, { k: 'ex', label: 'exact', dp: 8 }, { k: 'et', label: 'εt %', dp: 4 }]} /><//>
      </div>`} />`;
  }
  const FX = (p, t, y) => NM.F.toExcel(p.f, { t, y });
  function odeSheet(p) {
    const S = new SheetBuilder(); const m = p.method; S.title_('A1', `${M[m]} for y′ = ${p.f}`);
    const R = S.params(2, [['t₀', p.t0, 't0'], ['y₀', p.y0, 'y0'], ['h', p.h, 'h']]);
    const cols = { euler: ['k₁'], heun: ['k₁', 'k₂ (predictor slope)'], midpoint: ['k₁', 'k₂ (midpoint slope)'], rk4: ['k₁', 'k₂', 'k₃', 'k₄'] }[m];
    S.hdr(6, 0, ['i', 't', 'y', ...cols, 'exact', 'εt (%)']);
    const steps = Math.min(200, Math.max(1, Math.round((p.tEnd - p.t0) / p.h)));
    const ec = 3 + cols.length;
    for (let i = 0; i <= steps; i++) {
      const r = 8 + i, B = 'B' + r, Cc = 'C' + r, h = R.h; const kc = (j) => NM.F.idxToCol(3 + j) + r;
      const ks = { euler: ['=' + FX(p, B, Cc)], heun: ['=' + FX(p, B, Cc), '=' + FX(p, `(${B}+${h})`, `(${Cc}+${kc(0)}*${h})`)], midpoint: ['=' + FX(p, B, Cc), '=' + FX(p, `(${B}+${h}/2)`, `(${Cc}+${kc(0)}*${h}/2)`)], rk4: ['=' + FX(p, B, Cc), '=' + FX(p, `(${B}+${h}/2)`, `(${Cc}+${kc(0)}*${h}/2)`), '=' + FX(p, `(${B}+${h}/2)`, `(${Cc}+${kc(1)}*${h}/2)`), '=' + FX(p, `(${B}+${h})`, `(${Cc}+${kc(2)}*${h})`)] }[m];
      const pr = r - 1, kp = (j) => NM.F.idxToCol(3 + j) + pr;
      const yNext = { euler: `=C${pr}+${kp(0)}*${h}`, heun: `=C${pr}+(${kp(0)}+${kp(1)})/2*${h}`, midpoint: `=C${pr}+${kp(1)}*${h}`, rk4: `=C${pr}+(${kp(0)}+2*${kp(1)}+2*${kp(2)}+${kp(3)})/6*${h}` }[m];
      S.row(r - 1, 0, [i, i === 0 ? '=' + R.t0 : `=B${pr}+${h}`, i === 0 ? '=' + R.y0 : yNext, ...ks, p.exact ? '=' + NM.F.toExcel(p.exact, { t: B }) : '', p.exact ? `=IFERROR(ABS((${NM.F.idxToCol(ec)}${r}-C${r})/${NM.F.idxToCol(ec)}${r})*100,"")` : '']);
    }
    S.note('Each row computes the slopes from the current (t, y), then the next row’s y uses them. Change h (yellow) — but the number of rows was set when the sheet was built.');
    return S.build();
  }
  function odePy(p) {
    return `# One-step ODE solvers vs exact solution and scipy.integrate.solve_ivp
import numpy as np
from scipy.integrate import solve_ivp
import matplotlib.pyplot as plt

${NM.pyFn('f', p.f, ['t', 'y'])}
${p.exact ? NM.pyFn('exact', p.exact, ['t']) : 'exact = None'}
t0, y0, h, t_end = ${p.t0}, ${p.y0}, ${p.h}, ${p.tEnd}

def euler(f, t, y, h):    return y + h*f(t, y)
def heun(f, t, y, h):
    k1 = f(t, y); k2 = f(t + h, y + h*k1); return y + h*(k1 + k2)/2
def midpoint(f, t, y, h): return y + h*f(t + h/2, y + h/2*f(t, y))
def rk4(f, t, y, h):
    k1 = f(t, y); k2 = f(t + h/2, y + h/2*k1); k3 = f(t + h/2, y + h/2*k2); k4 = f(t + h, y + h*k3)
    return y + h*(k1 + 2*k2 + 2*k3 + k4)/6

def solve(step, f, t0, y0, h, t_end):
    n = int(round((t_end - t0)/h)); t = t0 + h*np.arange(n + 1); y = np.empty(n + 1); y[0] = y0
    for i in range(n): y[i+1] = step(f, t[i], y[i], h)
    return t, y

print(f"{'method':>9} {'y(t_end)':>16} {'|global error|':>15}")
for name, step in (("euler", euler), ("heun", heun), ("midpoint", midpoint), ("rk4", rk4)):
    t, y = solve(step, f, t0, y0, h, t_end)
    err = abs(y[-1] - exact(t[-1])) if exact else float('nan')
    print(f"{name:>9} {y[-1]:16.10f} {err:15.3e}")
    plt.plot(t, y, 'o-', ms=3, label=name)
ref = solve_ivp(f, (t0, t_end), [y0], method='RK45', rtol=1e-10, atol=1e-12, dense_output=True)
print(f"solve_ivp RK45 (adaptive, {ref.t.size} steps): {ref.y[0, -1]:.10f}")
tt = np.linspace(t0, t_end, 300)
plt.plot(tt, exact(tt) if exact else ref.sol(tt)[0], 'k', lw=2, label='exact')
plt.xlabel('${p.tn || 't'}'); plt.ylabel('${p.yn || 'y'}'); plt.legend(); plt.grid(alpha=.3); plt.show()
`;
  }

  // ---------------------------------------------------------------- error vs h & stability
  function StabView({ p, set, pkey }) {
    const lam = p.lam; const f = (t, y) => -lam * y; const ex = (t) => Math.exp(-lam * t);
    const steps = Math.max(1, Math.round(p.tEnd / p.h));
    const sols = useMemo(() => Object.fromEntries(Object.keys(M).map((m) => [m, N.odeSolve(f, 0, 1, p.h, steps, m)])), [pkey]);
    const hs = [0.4, 0.2, 0.1, 0.05, 0.025, 0.0125, 0.00625];
    const conv = useMemo(() => { const g = NM.F.compile('y-t^2+1', ['t', 'y']); const exg = (t) => (t + 1) ** 2 - 0.5 * Math.exp(t); return Object.fromEntries(Object.keys(M).map((m) => [m, hs.map((h) => { const r = N.odeSolve(g, 0, 0.5, h, Math.round(2 / h), m); return [h, Math.max(1e-16, Math.abs(r[r.length - 1].y - exg(2)))]; })])); }, []);
    const R = { euler: (z) => [1 + z[0], z[1]], heun: (z) => { const z2 = N.C.mul(z, z); return [1 + z[0] + z2[0] / 2, z[1] + z2[1] / 2]; }, rk4: (z) => { const z2 = N.C.mul(z, z), z3 = N.C.mul(z2, z), z4 = N.C.mul(z3, z); return [1 + z[0] + z2[0] / 2 + z3[0] / 6 + z4[0] / 24, z[1] + z2[1] / 2 + z3[1] / 6 + z4[1] / 24]; } };
    const regions = useMemo(() => Object.fromEntries(Object.entries(R).map(([k, Rf]) => [k, NM.contour0((x, y) => N.C.abs(Rf([x, y])) - 1, [-4, 1], [-3, 3], 120)])), []);
    const s = useStepper(steps + 1, pkey, { ms: 250 });
    const z = -lam * p.h; const amp = { euler: Math.abs(1 + z), heun: Math.abs(1 + z + (z * z) / 2), midpoint: Math.abs(1 + z + (z * z) / 2), rk4: Math.abs(1 + z + (z * z) / 2 + z ** 3 / 6 + z ** 4 / 24) };
    return html`<${Two} left=${html`
      <${Panel} title="Stiffness test: y′ = −λy, y(0) = 1">
        <${Slider} label="λ (decay rate)" value=${p.lam} min=${1} max=${50} step=${0.5} onChange=${(v) => set({ lam: v })} dp=${1} />
        <${Slider} label="step h" value=${p.h} min=${0.005} max=${0.5} step=${0.005} onChange=${(v) => set({ h: v })} dp=${3} />
        <div class="eqs"><${Tex} block tex="y_{i+1}=R(h\\lambda)\\,y_i,\\ \\ R_{Euler}(z)=1+z" /><${Tex} block tex=${`z=-\\lambda h=${fmt(z, 4)}\\qquad \\text{Euler stable iff } h<\\tfrac{2}{\\lambda}=${fmt(2 / lam, 4)}`} /></div>
        <div class="stats">${Object.entries(amp).map(([m, a]) => html`<${Stat} key=${m} label=${'|R| ' + M[m].split(' ')[0]} value=${fmt(a, 4)} tone=${a <= 1 ? 'good' : 'bad'} />`)}</div><//>
      <${Callout} kind="warn" title="Step-size selection">Accuracy and stability both limit h. An RC circuit with τ = 1 µs simulated with h = 5 µs explodes with Euler even though the true answer just decays. Implicit methods or adaptive solvers (solve_ivp ’Radau’/’LSODA’) handle such stiff systems.<//>
    `} right=${html`
      <${Panel} title="Numerical solutions vs exact e^{−λt}">
        <${Player} s=${s} label="step" />
        <${Plot} x=${[0, p.tEnd]} y=${[-1.5, 1.5]} h=${260} xLabel="t" yLabel="y" legend=${[{ label: 'exact', color: 'var(--s1)' }, ...Object.keys(M).map((m, i) => ({ label: M[m].split(' ')[0], color: `var(--s${i + 2})` }))]}
          layers=${[{ type: 'fn', f: ex, color: 'var(--s1)', w: 3 }, ...Object.keys(M).map((m, i) => ({ type: 'path', pts: sols[m].slice(0, s.k + 1).map((q) => [q.t, q.y]), color: `var(--s${i + 2})`, w: m === 'euler' ? 2.6 : 1.6 })), ...Object.keys(M).map((m, i) => ({ type: 'pts', pts: sols[m].slice(0, s.k + 1).map((q) => [q.t, q.y]), color: `var(--s${i + 2})`, r: 2.5 }))]} />
      <//>
      <div class="cols2">
        <${Panel} title="Global error vs h (y′ = y − t² + 1 at t = 2)"><${Plot} x=${[0.005, 0.5]} y=${[1e-14, 10]} logX logY h=${250} xLabel="h" yLabel="|error|" legend=${Object.keys(M).map((m, i) => ({ label: M[m].split(' ')[0] + ' O(h' + (N.ODE_ORDER[m] > 1 ? '^' + N.ODE_ORDER[m] : '') + ')', color: `var(--s${i + 2})` }))}
          layers=${Object.keys(M).flatMap((m, i) => [{ type: 'path', pts: conv[m], color: `var(--s${i + 2})`, w: 2.2 }, { type: 'pts', pts: conv[m], color: `var(--s${i + 2})`, r: 3 }])} /><//>
        <${Panel} title="Stability regions |R(z)| ≤ 1 in the complex hλ-plane"><${Plot} x=${[-4, 1]} y=${[-3, 3]} equal h=${250} xLabel="Re(hλ)" yLabel="Im(hλ)" legend=${[{ label: 'Euler', color: 'var(--s2)' }, { label: 'Heun/RK2', color: 'var(--s3)' }, { label: 'RK4', color: 'var(--s5)' }, { label: 'current z', color: 'var(--s4)' }]}
          layers=${[{ type: 'path', pts: regions.euler, color: 'var(--s2)', w: 2.2 }, { type: 'path', pts: regions.heun, color: 'var(--s3)', w: 2.2 }, { type: 'path', pts: regions.rk4, color: 'var(--s5)', w: 2.2 }, { type: 'pts', pts: [[z, 0]], color: 'var(--s4)', r: 7 }]} /><//>
      </div>`} />`;
  }
  function stabSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Euler vs RK4 on y′ = −λy: stability depends on h·λ');
    S.params(2, [['λ', p.lam, 'lam'], ['h', p.h, 'h'], ['2/λ (Euler limit)', '=2/B3', 'lim'], ['amplification |1 − hλ|', '=ABS(1-B4*B3)', 'amp']]);
    S.hdr(7, 0, ['i', 't', 'Euler y', 'RK4 y', 'exact e^(−λt)', 'Euler stable?']);
    const z = '(-$B$3*$B$4)';
    for (let i = 0; i <= 60; i++) { const r = 9 + i; S.row(r - 1, 0, [i, i ? `=B${r - 1}+$B$4` : 0, i ? `=C${r - 1}*(1-$B$4*$B$3)` : 1, i ? `=D${r - 1}*(1+${z}+${z}^2/2+${z}^3/6+${z}^4/24)` : 1, `=EXP(-$B$3*B${r})`, i ? '' : '=IF($B$4<$B$5,"yes","NO — oscillates & grows")']); }
    S.note('For y′ = −λy each Euler step multiplies y by (1 − hλ); RK4 by the 4th-order Taylor polynomial of e^(−hλ). |factor| > 1 ⇒ blow-up.');
    return S.build();
  }
  function stabPy(p) {
    return `# Order of accuracy (log-log slopes) and stability of Euler vs RK4
import numpy as np
import matplotlib.pyplot as plt

def solve(step, f, t0, y0, h, t_end):
    n = int(round((t_end - t0)/h)); y = y0; t = t0
    for i in range(n): y = step(f, t, y, h); t += h
    return y
euler = lambda f, t, y, h: y + h*f(t, y)
heun  = lambda f, t, y, h: y + h/2*(f(t, y) + f(t + h, y + h*f(t, y)))
def rk4(f, t, y, h):
    k1 = f(t, y); k2 = f(t+h/2, y+h/2*k1); k3 = f(t+h/2, y+h/2*k2); k4 = f(t+h, y+h*k3)
    return y + h*(k1 + 2*k2 + 2*k3 + k4)/6

f = lambda t, y: y - t**2 + 1
exact = (2 + 1)**2 - 0.5*np.exp(2)
H = np.array([0.4, 0.2, 0.1, 0.05, 0.025, 0.0125])
for name, st in (("euler", euler), ("heun", heun), ("rk4", rk4)):
    E = np.array([abs(solve(st, f, 0, 0.5, h, 2) - exact) for h in H])
    slope = np.polyfit(np.log(H), np.log(E), 1)[0]
    print(f"{name:>6}: observed order = {slope:.2f}")
    plt.loglog(H, E, 'o-', label=f"{name} (slope {slope:.1f})")
plt.xlabel('h'); plt.ylabel('global error'); plt.legend(); plt.grid(alpha=.3, which='both')

lam, h = ${p.lam}, ${p.h}
g = lambda t, y: -lam*y
print(f"\\nlambda = {lam}, h = {h}: Euler factor |1-h*lam| = {abs(1 - h*lam):.3f}  (stable if < 1, i.e. h < {2/lam:.4f})")
print("Euler y(2) =", solve(euler, g, 0, 1.0, h, 2), "   RK4 y(2) =", solve(rk4, g, 0, 1.0, h, 2), "   exact =", np.exp(-2*lam))
plt.show()
`;
  }

  NM.addWeek({
    week: 11, clo: 'CLO 4', title: 'Numerical ODEs I — One-Step Methods',
    outcome: 'Solve IVPs with one-step methods and compare with exact solutions to evaluate accuracy and step-size effects.',
    lab: 'Lab Activity 9 — ODE Solvers for Engineering Models; Numerical Modeling Project Proposal',
    lessons: [
      { id: 'ode1', title: 'Euler, Heun, Midpoint & RK4', short: 'One-step methods', blurb: 'Step along the direction field; see where each method samples the slope (k₁…k₄).', defaults: { method: 'rk4', tn: 't', yn: 'y' }, presets: ODEP, View: ODEView, sheet: odeSheet, python: odePy },
      { id: 'odestab', title: 'Error, Step Size & Stability', short: 'Stability', blurb: 'Observed order from log–log slopes, the stability limit h < 2/λ, and stability regions.', defaults: { lam: 10, h: 0.15, tEnd: 2 },
        presets: [{ id: 'ok', label: 'λ = 10, h = 0.15 (Euler stable)', params: { lam: 10, h: 0.15 } }, { id: 'osc', label: 'λ = 10, h = 0.19 (Euler oscillates)', params: { lam: 10, h: 0.19 } }, { id: 'boom', label: 'λ = 10, h = 0.25 (Euler explodes)', params: { lam: 10, h: 0.25 } }, { id: 'stiff', label: 'Stiff: λ = 50, h = 0.05', params: { lam: 50, h: 0.05 } }],
        View: StabView, sheet: stabSheet, python: stabPy },
    ],
  });
})();
