/* Week 11 — Numerical Solutions of ODEs Part 1: One-Step Methods (CLO 4)
 * Kept deliberately simple: easy equations with known answers, and a side-by-side comparison of
 * Euler, Heun, Midpoint and RK4 so students can see which is most accurate. */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Seg, FnIn, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const M = { euler: 'Euler', heun: 'Heun', midpoint: 'Midpoint', rk4: 'RK4' };
  const METHODS = ['euler', 'heun', 'midpoint', 'rk4'];
  const MT = {
    euler: 'y_{i+1}=y_i+h\\cdot f(t_i,y_i)\\qquad\\text{(one slope, at the start)}',
    heun: 'k_1=f(t_i,y_i),\\ \\ k_2=f(t_i+h,\\ y_i+hk_1),\\ \\ y_{i+1}=y_i+h\\cdot\\frac{k_1+k_2}{2}\\qquad\\text{(average of start and end slopes)}',
    midpoint: 'k_1=f(t_i,y_i),\\ \\ k_2=f(t_i+\\tfrac h2,\\ y_i+\\tfrac h2k_1),\\ \\ y_{i+1}=y_i+h\\cdot k_2\\qquad\\text{(slope in the middle)}',
    rk4: 'y_{i+1}=y_i+h\\cdot\\frac{k_1+2k_2+2k_3+k_4}{6}\\qquad\\text{(weighted average of four slopes)}',
  };
  const RK4K = 'k_1=f(t_i,y_i),\\ k_2=f(t_i+\\tfrac h2,y_i+\\tfrac h2k_1),\\ k_3=f(t_i+\\tfrac h2,y_i+\\tfrac h2k_2),\\ k_4=f(t_i+h,y_i+hk_3)';
  const ODEP = [
    { id: 'ramp', label: "y′ = 2t, y(0) = 1  (exact y = t² + 1)", params: { f: '2*t', exact: 't^2+1', t0: 0, y0: 1, h: 0.5, tEnd: 2, yn: 'y', tn: 't' } },
    { id: 'cool', label: 'Cooling coffee: T′ = −0.5(T − 20), T(0) = 100 °C', params: { f: '-0.5*(y-20)', exact: '20+80*EXP(-0.5*t)', t0: 0, y0: 100, h: 1, tEnd: 4, yn: 'T (°C)', tn: 't (min)' } },
    { id: 'grow', label: 'Growth: y′ = y, y(0) = 1  (exact eᵗ)', params: { f: 'y', exact: 'EXP(t)', t0: 0, y0: 1, h: 0.5, tEnd: 2, yn: 'y', tn: 't' } },
    { id: 'rc', label: 'RC charging: v′ = (10 − v)/2, v(0) = 0', params: { f: '(10-y)/2', exact: '10*(1-EXP(-t/2))', t0: 0, y0: 0, h: 0.5, tEnd: 4, yn: 'v (V)', tn: 't (s)' } },
    { id: 'chapra', label: "Textbook: y′ = −2t³ + 12t² − 20t + 8.5, y(0) = 1", params: { f: '-2*t^3+12*t^2-20*t+8.5', exact: '-0.5*t^4+4*t^3-10*t^2+8.5*t+1', t0: 0, y0: 1, h: 0.5, tEnd: 4, yn: 'y', tn: 't' } },
  ];
  const pct = (ex, v) => (Math.abs(ex) > 1e-12 ? Math.abs((ex - v) / ex) * 100 : Math.abs(ex - v) * 100);
  const nSteps = (p, h = p.h) => Math.max(1, Math.round((p.tEnd - p.t0) / h));
  const refOf = (p) => { const f = NM.F.compile(p.f, ['t', 'y']); if (p.exact) { const ex = NM.F.compile(p.exact, ['t']); return ex(p.tEnd); } const r = N.odeSolve(f, p.t0, p.y0, (p.tEnd - p.t0) / 4000, 4000, 'rk4'); return r[r.length - 1].y; };
  // final values of all four methods at step h, with error % and the winner
  const compareODE = (p, h = p.h) => { const f = NM.F.compile(p.f, ['t', 'y']); const ref = refOf(p); return METHODS.map((m) => { const sol = N.odeSolve(f, p.t0, p.y0, h, nSteps(p, h), m); const y = sol[sol.length - 1].y; const e = pct(ref, y); return { m, name: M[m], y, ref, err: e < 1e-7 ? 0 : e }; }); };
  const bestODE = (rows) => rows.filter((r) => isFinite(r.err)).reduce((b, r) => (r.err < b.err - 1e-12 ? r : b));

  function ODEView({ p, set, pkey }) {
    const f = NM.F.compile(p.f, ['t', 'y']); const ex = p.exact ? NM.F.compile(p.exact, ['t']) : null;
    const steps = nSteps(p);
    const all = useMemo(() => Object.fromEntries(METHODS.map((m) => [m, N.odeSolve(f, p.t0, p.y0, p.h, steps, m)])), [pkey]);
    const cmp = useMemo(() => compareODE(p), [pkey]); const best = bestODE(cmp);
    const grid = useMemo(() => [1, 2, 4].map((d) => ({ h: p.h / d, ...Object.fromEntries(compareODE(p, p.h / d).map((r) => [r.m, r.err])) })), [pkey]);
    const sol = all[p.method]; const s = useStepper(sol.length, pkey, { ms: 800 }); const k = s.k;
    const cur = sol[Math.max(0, k - 1)], nxt = sol[k];
    const ys = METHODS.flatMap((m) => all[m].map((q) => q.y)).concat(ex ? Array.from({ length: 30 }, (_, i) => ex(p.t0 + ((p.tEnd - p.t0) * i) / 29)) : []).filter(isFinite);
    const yr = [Math.min(...ys), Math.max(...ys)]; const pad = (yr[1] - yr[0]) * 0.12 || 1; const Y = [yr[0] - pad, yr[1] + pad]; const Tx = [p.t0, p.tEnd];
    const field = []; const nx = 20, ny = 12; const sx = (Tx[1] - Tx[0]) / nx, sy = (Y[1] - Y[0]) / ny; const scaleY = sy / sx;
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) { const t = Tx[0] + i * sx, y = Y[0] + j * sy; const m = f(t, y); if (!isFinite(m)) continue; const ang = Math.atan(m / scaleY); const dx = 0.35 * sx * Math.cos(ang), dy = 0.35 * sx * Math.sin(ang) * scaleY; field.push({ type: 'seg', x1: t - dx, y1: y - dy, x2: t + dx, y2: y + dy, color: 'var(--grid)', w: 1.4 }); }
    const probes = [];
    if (k > 0) {
      const h = p.h, t = cur.t, y = cur.y; const ks = nxt.k || [];
      const pts = { euler: [[t, y]], heun: [[t, y], [t + h, y + h * ks[0]]], midpoint: [[t, y], [t + h / 2, y + (h / 2) * ks[0]]], rk4: [[t, y], [t + h / 2, y + (h / 2) * ks[0]], [t + h / 2, y + (h / 2) * ks[1]], [t + h, y + h * ks[2]]] }[p.method];
      pts.forEach((q, i) => { const L = h * 0.45; probes.push({ type: 'seg', x1: q[0] - L, y1: q[1] - L * ks[i], x2: q[0] + L, y2: q[1] + L * ks[i], color: `var(--s${i + 3})`, w: 2.5 }, { type: 'pts', pts: [q], color: `var(--s${i + 3})`, r: 4.5, labels: ['k' + (i + 1)] }); });
      probes.push({ type: 'arrow', x1: t, y1: y, x2: nxt.t, y2: nxt.y, color: 'var(--s2)', w: 3 });
    }
    const kc = { euler: 1, heun: 2, midpoint: 2, rk4: 4 }[p.method];
    const stepRows = sol.map((q, i) => ({ i, t: q.t, y: q.y, ex: ex ? ex(q.t) : NaN, ...Object.fromEntries(Array.from({ length: kc }, (_, j) => ['k' + (j + 1), q.k ? q.k[j] : NaN])) }));
    return html`<${Two} left=${html`
      <${Panel} title="The problem  y′ = f(t, y)"><${FnIn} label="slope f(t, y)" value=${p.f} vars=${['t', 'y']} onChange=${(v) => set({ f: v })} texPrefix="y'=" />
        <${FnIn} label="exact answer y(t) (to measure the error)" value=${p.exact || '0*t'} vars=${['t']} onChange=${(v) => set({ exact: v === '0*t' ? '' : v })} />
        <div class="grid-ctl mt-2"><${NumIn} label="start t₀" value=${p.t0} onChange=${(v) => set({ t0: v })} /><${NumIn} label="start y₀" value=${p.y0} onChange=${(v) => set({ y0: v })} /><${NumIn} label="step h" value=${p.h} onChange=${(v) => v > 0 && set({ h: v })} /><${NumIn} label="end t" value=${p.tEnd} onChange=${(v) => v > p.t0 && set({ tEnd: v })} /></div><//>
      <${Panel} title="Method" right=${html`<${Seg} small value=${p.method} options=${METHODS.map((m) => [m, M[m]])} onChange=${(v) => set({ method: v })} />`}>
        <div class="eqs"><${Tex} block tex=${MT[p.method]} />${p.method === 'rk4' ? html`<${Tex} block tex=${RK4K} />` : null}</div><//>
      <${Panel} title=${`Compare all four at t = ${fmt(p.tEnd, 4)} (h = ${fmt(p.h, 4)})`}>
        <${Table} hi=${METHODS.indexOf(best.m)} rows=${cmp} cols=${[{ k: 'name', label: 'method' }, { k: 'y', label: 'answer', dp: 6 }, { k: 'ref', label: 'exact', dp: 6 }, { k: 'err', label: 'error %', dp: 4 }, { label: '', f: (r) => (r.err <= best.err + 1e-9 ? '★ most accurate' : r.m === p.method ? '← selected' : '') }]} /><//>
      <${Panel} title="Make the step smaller: error % of each method"><${Table} rows=${grid} cols=${[{ k: 'h', label: 'h', dp: 5 }, ...METHODS.map((m) => ({ k: m, label: M[m], dp: 5 }))]} />
        <p class="muted" style=${{ margin: '.4rem 0 0', fontSize: '.85rem' }}>Halve h → Euler’s error halves, Heun and Midpoint get about 4× smaller, RK4 about 16× smaller.</p><//>
    `} right=${html`
      <${Panel} title=${M[p.method] + ' — step ' + k + ' of ' + (sol.length - 1)} right=${html`<div class="stats"><${Stat} label="t" value=${fmt(nxt.t, 4)} /><${Stat} label="y" value=${fmt(nxt.y, 6)} />${ex ? html`<${Stat} label="exact" value=${fmt(ex(nxt.t), 6)} />` : null}</div>`}>
        <${Player} s=${s} label="step" />
        <${Plot} x=${Tx} y=${Y} h=${320} xLabel=${p.tn || 't'} yLabel=${p.yn || 'y'} legend=${[{ label: 'exact', color: 'var(--s1)' }, { label: M[p.method], color: 'var(--s2)' }, { label: 'slopes k₁…k₄', color: 'var(--s3)' }]}
          layers=${[...field, ...(ex ? [{ type: 'fn', f: ex, color: 'var(--s1)', w: 2.5 }] : []), { type: 'path', pts: sol.slice(0, k + 1).map((q) => [q.t, q.y]), color: 'var(--s2)', w: 2.5 }, { type: 'pts', pts: sol.slice(0, k + 1).map((q) => [q.t, q.y]), color: 'var(--s2)', r: 4 }, ...probes]} />
      <//>
      <div class="cols2">
        <${Panel} title="All four methods vs exact"><${Plot} x=${Tx} y=${Y} h=${240} xLabel=${p.tn || 't'} legend=${METHODS.map((m, i) => ({ label: M[m], color: `var(--s${i + 2})` }))}
          layers=${[...(ex ? [{ type: 'fn', f: ex, color: 'var(--s1)', w: 3 }] : []), ...METHODS.map((m, i) => ({ type: 'path', pts: all[m].map((q) => [q.t, q.y]), color: `var(--s${i + 2})`, w: m === p.method ? 3 : 1.6 }))]} /><//>
        <${Panel} title=${M[p.method] + ' step table'}><${Table} hi=${k} onRow=${s.setK} rows=${stepRows} maxH=${240} cols=${[{ k: 'i', label: 'i' }, { k: 't', label: 't', dp: 4 }, ...Array.from({ length: kc }, (_, j) => ({ k: 'k' + (j + 1), label: 'k' + (j + 1), dp: 5 })), { k: 'y', label: 'y', dp: 6 }, ...(ex ? [{ k: 'ex', label: 'exact', dp: 6 }] : [])]} /><//>
      </div>`} />`;
  }
  const FX = (p, t, y) => NM.F.toExcel(p.f, { t, y });
  function odeSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', `Euler, Heun, Midpoint and RK4 side by side for y′ = ${p.f}`);
    const R = S.params(2, [['t₀', p.t0, 't0'], ['y₀', p.y0, 'y0'], ['h', p.h, 'h']]);
    const steps = Math.min(100, nSteps(p)); const h = R.h;
    S.hdr(6, 0, ['i', 't', 'Euler', 'Heun', 'Midpoint', 'RK4', 'exact']);
    // helper columns with the slopes (H…O) so every number can be checked
    S.hdr(6, 8, ['Heun k1', 'Heun k2', 'Mid k1', 'Mid k2', 'RK4 k1', 'RK4 k2', 'RK4 k3', 'RK4 k4']);
    for (let i = 0; i <= steps; i++) {
      const r = 8 + i, pr = r - 1, B = 'B' + r;
      S.row(r - 1, 0, [i, i === 0 ? '=' + R.t0 : `=B${pr}+${h}`,
        i === 0 ? '=' + R.y0 : `=C${pr}+${h}*(${FX(p, 'B' + pr, 'C' + pr)})`,
        i === 0 ? '=' + R.y0 : `=D${pr}+${h}*(I${pr}+J${pr})/2`,
        i === 0 ? '=' + R.y0 : `=E${pr}+${h}*L${pr}`,
        i === 0 ? '=' + R.y0 : `=F${pr}+${h}*(M${pr}+2*N${pr}+2*O${pr}+P${pr})/6`,
        p.exact ? '=' + NM.F.toExcel(p.exact, { t: B }) : '']);
      S.row(r - 1, 8, ['=' + FX(p, B, 'D' + r), '=' + FX(p, `(${B}+${h})`, `(D${r}+${h}*I${r})`), '=' + FX(p, B, 'E' + r), '=' + FX(p, `(${B}+${h}/2)`, `(E${r}+${h}/2*K${r})`),
        '=' + FX(p, B, 'F' + r), '=' + FX(p, `(${B}+${h}/2)`, `(F${r}+${h}/2*M${r})`), '=' + FX(p, `(${B}+${h}/2)`, `(F${r}+${h}/2*N${r})`), '=' + FX(p, `(${B}+${h})`, `(F${r}+${h}*O${r})`)]);
    }
    const last = 8 + steps, t = last + 2;
    S.hdr(t - 1, 0, ['method', 'answer', 'error %']);
    ['Euler', 'Heun', 'Midpoint', 'RK4'].forEach((m, j) => { const r = t + 1 + j; const col = 'CDEF'[j]; S.label('A' + r, m); S.out('B' + r, `=${col}${last}`); if (p.exact) S.set('C' + r, `=ABS((G${last}-B${r})/G${last})*100`); });
    if (p.exact) { S.label('A' + (t + 6), 'most accurate'); S.out('B' + (t + 6), `=INDEX(A${t + 1}:A${t + 4},MATCH(MIN(C${t + 1}:C${t + 4}),C${t + 1}:C${t + 4},0))`); }
    S.note('Columns C–F march the four methods forward from the same start. The slope columns (I–P) show every k.');
    return S.build();
  }
  function odePy(p) {
    return `# Euler, Heun, Midpoint and RK4 compared with the exact answer
import numpy as np
import matplotlib.pyplot as plt

${NM.pyFn('f', p.f, ['t', 'y'])}
${p.exact ? NM.pyFn('exact', p.exact, ['t']) : 'exact = None'}
t0, y0, h, t_end = ${p.t0}, ${p.y0}, ${p.h}, ${p.tEnd}

def euler(t, y, h):    return y + h*f(t, y)
def heun(t, y, h):
    k1 = f(t, y); k2 = f(t + h, y + h*k1)
    return y + h*(k1 + k2)/2
def midpoint(t, y, h):
    k1 = f(t, y); k2 = f(t + h/2, y + h/2*k1)
    return y + h*k2
def rk4(t, y, h):
    k1 = f(t, y); k2 = f(t + h/2, y + h/2*k1); k3 = f(t + h/2, y + h/2*k2); k4 = f(t + h, y + h*k3)
    return y + h*(k1 + 2*k2 + 2*k3 + k4)/6

n = int(round((t_end - t0)/h))
for name, step in (("Euler", euler), ("Heun", heun), ("Midpoint", midpoint), ("RK4", rk4)):
    t, y = t0, y0
    ts, ys = [t], [y]
    for i in range(n):
        y = step(t, y, h); t += h
        ts.append(t); ys.append(y)
    err = abs((exact(t) - y)/exact(t))*100 if exact else float('nan')
    print(f"{name:9s} y({t:g}) = {y:12.6f}   error = {err:9.5f} %")
    plt.plot(ts, ys, 'o-', ms=3, label=name)
if exact:
    tt = np.linspace(t0, t_end, 200); plt.plot(tt, exact(tt), 'k', lw=2, label='exact')
plt.xlabel('${p.tn || 't'}'); plt.ylabel('${p.yn || 'y'}'); plt.legend(); plt.grid(alpha=.3); plt.show()
`;
  }

  // ---------------------------------------------------------------- step size & stability
  const STABP = [
    { id: 'ok', label: 'λ = 10, h = 0.05 → multiplier 0.5 (smooth)', params: { lam: 10, h: 0.05 } },
    { id: 'osc', label: 'λ = 10, h = 0.15 → multiplier −0.5 (flips sign)', params: { lam: 10, h: 0.15 } },
    { id: 'edge', label: 'λ = 10, h = 0.2 → multiplier −1 (bounces forever)', params: { lam: 10, h: 0.2 } },
    { id: 'boom', label: 'λ = 10, h = 0.25 → multiplier −1.5 (explodes)', params: { lam: 10, h: 0.25 } },
  ];
  const HS = [0.5, 0.25, 0.125, 0.0625];
  function StabView({ p, set, pkey }) {
    const lam = p.lam; const ex = (t) => Math.exp(-lam * t); const r = 1 - p.h * lam;
    const steps = Math.max(1, Math.min(60, Math.round(p.tEnd / p.h)));
    const eul = useMemo(() => Array.from({ length: steps + 1 }, (_, i) => ({ i, t: i * p.h, y: r ** i, ex: ex(i * p.h) })), [pkey]);
    const conv = useMemo(() => { const g = (t, y) => y; return HS.map((h) => ({ h, ...Object.fromEntries(['euler', 'heun', 'rk4'].map((m) => { const s = N.odeSolve(g, 0, 1, h, Math.round(1 / h), m); return [m, Math.abs(Math.E - s[s.length - 1].y)]; })) })).map((row, i, a) => ({ ...row, re: i ? a[i - 1].euler / row.euler : NaN, rh: i ? a[i - 1].heun / row.heun : NaN, rr: i ? a[i - 1].rk4 / row.rk4 : NaN })); }, []);
    const s = useStepper(steps + 1, pkey, { ms: 450 });
    const lim = Math.max(1.2, Math.min(30, Math.max(...eul.slice(0, s.k + 1).map((q) => Math.abs(q.y))) * 1.15));
    const verdict = Math.abs(r) < 1 ? (r < 0 ? 'stable, but flips sign each step' : 'stable and smooth') : Math.abs(r) === 1 ? 'on the edge: never settles' : 'UNSTABLE: grows every step';
    return html`<${Two} left=${html`
      <${Panel} title="Test problem: y′ = −λy, y(0) = 1  (exact y = e^{−λt}, always shrinks)">
        <div class="grid-ctl"><${NumIn} label="λ (how fast it decays)" value=${p.lam} onChange=${(v) => v > 0 && set({ lam: v })} /><${NumIn} label="step h" value=${p.h} onChange=${(v) => v > 0 && set({ h: v })} /><${NumIn} label="end t" value=${p.tEnd} onChange=${(v) => v > 0 && set({ tEnd: v })} /></div>
        <div class="eqs"><${Tex} block tex="\\text{Euler: }y_{i+1}=y_i+h(-\\lambda y_i)=(1-h\\lambda)\\,y_i" /><${Tex} block tex=${`\\text{multiplier }1-h\\lambda=1-(${fmt(p.h, 4)})(${fmt(lam, 4)})=${fmt(r, 4)}`} /></div>
        <div class="stats"><${Stat} label="multiplier" value=${fmt(r, 4)} tone=${Math.abs(r) < 1 ? 'good' : 'bad'} /><${Stat} label="verdict" value=${verdict} tone=${Math.abs(r) < 1 ? 'good' : 'bad'} /><${Stat} label="safe if h <" value=${fmt(2 / lam, 4)} /></div><//>
      <${Callout} kind="tip" title="The rule">Every Euler step multiplies y by (1 − hλ). If that number is between −1 and 1, y shrinks like the real answer. If its size is bigger than 1, y grows every step and the simulation <b>explodes</b>. So Euler needs <b>h &lt; 2/λ</b>.<//>
      <${Panel} title="Accuracy: halve h on y′ = y from 0 to 1 (exact e)"><${Table} rows=${conv} cols=${[{ k: 'h', label: 'h', dp: 4 }, { k: 'euler', label: 'Euler error', dp: 6 }, { k: 're', label: '÷', dp: 1 }, { k: 'heun', label: 'Heun error', dp: 7 }, { k: 'rh', label: '÷', dp: 1 }, { k: 'rk4', label: 'RK4 error', dp: 9 }, { k: 'rr', label: '÷', dp: 1 }]} />
        <p class="muted" style=${{ margin: '.4rem 0 0', fontSize: '.85rem' }}>Each time h is halved: Euler’s error ÷ 2, Heun’s ÷ 4, RK4’s ÷ 16. That is what “order 1, 2, 4” means.</p><//>
    `} right=${html`
      <${Panel} title="Euler (red dots) vs the real answer (blue)" right=${html`<div class="stats"><${Stat} label="step" value=${s.k} /><${Stat} label="Euler y" value=${fmt(eul[s.k].y, 5)} /><${Stat} label="real y" value=${fmt(eul[s.k].ex, 5)} /></div>`}>
        <${Player} s=${s} label="step" />
        <${Plot} x=${[0, steps * p.h]} y=${[-lim, lim]} h=${300} xLabel="t" yLabel="y" legend=${[{ label: 'real answer e^{−λt}', color: 'var(--s1)' }, { label: 'Euler', color: 'var(--s2)' }]}
          layers=${[{ type: 'hline', y: 0, color: 'var(--muted)' }, { type: 'fn', f: ex, color: 'var(--s1)', w: 3 }, { type: 'path', pts: eul.slice(0, s.k + 1).map((q) => [q.t, q.y]), color: 'var(--s2)', w: 2.2 }, { type: 'pts', pts: eul.slice(0, s.k + 1).map((q) => [q.t, q.y]), color: 'var(--s2)', r: 4.5 }]} />
      <//>
      <${Panel} title="Step by step: y is multiplied by the same number each time"><${Table} hi=${s.k} onRow=${s.setK} maxH=${250} rows=${eul} cols=${[{ k: 'i', label: 'step' }, { k: 't', label: 't', dp: 4 }, { k: 'y', label: 'Euler y', dp: 6 }, { k: 'ex', label: 'real y', dp: 6 }]} /><//>`} />`;
  }
  function stabSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Is Euler stable? y′ = −λy: each step multiplies y by (1 − hλ)');
    S.params(2, [['λ', p.lam, 'lam'], ['h', p.h, 'h'], ['safe limit 2/λ', '=2/B3', 'lim'], ['multiplier 1 − hλ', '=1-B4*B3', 'amp']]);
    S.label('D3', 'verdict'); S.out('E3', '=IF(ABS(B6)<1,"stable",IF(ABS(B6)=1,"never settles","UNSTABLE — grows"))');
    S.hdr(7, 0, ['step', 't', 'Euler y', 'real y = e^(−λt)']);
    for (let i = 0; i <= 30; i++) { const r = 9 + i; S.row(r - 1, 0, [i, i ? `=B${r - 1}+$B$4` : 0, i ? `=C${r - 1}*$B$6` : 1, `=EXP(-$B$3*B${r})`]); }
    S.note('Try h = 0.05, 0.15, 0.2 and 0.25 with λ = 10 and watch column C.');
    return S.build();
  }
  function stabPy(p) {
    return `# Euler on y' = -lambda*y: stable only if |1 - h*lambda| < 1
import numpy as np
import matplotlib.pyplot as plt

lam, h, t_end = ${p.lam}, ${p.h}, ${p.tEnd}
r = 1 - h*lam
print(f"multiplier 1 - h*lambda = {r:.3f}  ->", "stable" if abs(r) < 1 else "UNSTABLE")
print(f"safe step: h < 2/lambda = {2/lam:.4f}")
n = int(round(t_end/h))
t = h*np.arange(n + 1)
y = r**np.arange(n + 1)                # Euler: multiply by r every step
plt.plot(t, y, 'o-', label='Euler'); tt = np.linspace(0, t_end, 300); plt.plot(tt, np.exp(-lam*tt), lw=2, label='exact')
plt.legend(); plt.grid(alpha=.3); plt.xlabel('t'); plt.show()

# accuracy: halve h on y' = y, y(0) = 1, up to t = 1 (exact e)
def run(step, h):
    y, t = 1.0, 0.0
    for i in range(int(round(1/h))): y = step(t, y, h); t += h
    return abs(np.e - y)
f = lambda t, y: y
euler = lambda t, y, h: y + h*f(t, y)
heun  = lambda t, y, h: y + h/2*(f(t, y) + f(t + h, y + h*f(t, y)))
def rk4(t, y, h):
    k1 = f(t, y); k2 = f(t+h/2, y+h/2*k1); k3 = f(t+h/2, y+h/2*k2); k4 = f(t+h, y+h*k3)
    return y + h*(k1 + 2*k2 + 2*k3 + k4)/6
for hh in (0.5, 0.25, 0.125):
    print(f"h = {hh:6.4f}: Euler {run(euler, hh):.2e}   Heun {run(heun, hh):.2e}   RK4 {run(rk4, hh):.2e}")
`;
  }

  NM.w11 = { M, METHODS, MT, compareODE, bestODE, nSteps, pct };
  NM.addWeek({
    week: 11, clo: 'CLO 4', title: 'Numerical ODEs I — One-Step Methods',
    outcome: 'Solve initial value problems with Euler, Heun, Midpoint and RK4, compare them with the exact answer, and choose a safe step size.',
    lab: 'Lab Activity 9 — ODE Solvers for Engineering Models; Numerical Modeling Project Proposal',
    lessons: [
      { id: 'ode1', title: 'Euler, Heun, Midpoint & RK4 — Which Is Most Accurate?', short: 'One-step methods', blurb: 'Step forward in time using slopes; compare the four methods side by side.', defaults: { method: 'euler', tn: 't', yn: 'y' }, presets: ODEP, View: ODEView, sheet: odeSheet, python: odePy },
      { id: 'odestab', title: 'Step Size & Stability', short: 'Stability', blurb: 'Why a too-big step makes a simulation explode, and how the error shrinks as h gets smaller.', defaults: { lam: 10, h: 0.05, tEnd: 2 }, presets: STABP, View: StabView, sheet: stabSheet, python: stabPy },
    ],
  });
})();