/* Week 2 — Roots of Equations Part 1: Bracketing Methods (CLO 1) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, FnIn, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const X = (expr, ref) => NM.F.toExcel(expr, { x: ref });
  const PY = (expr) => NM.F.toPython(expr);

  const PRESETS = [
    { id: 'diode', label: 'Diode operating point (5 V, 1 kΩ)', desc: '(Vs−V)/R = Is(e^{V/nVT}−1)', params: { f: '(5-x)/1000-1E-12*(EXP(x/0.02585)-1)', a: 0.4, b: 0.8, xmin: 0.3, xmax: 0.85, tol: 0.01, dx: 0.02, unit: 'V' } },
    { id: 'breakeven', label: 'Break-even: 30x − 0.02x² − 2000', desc: 'profit = revenue − cost', params: { f: '30*x-0.02*x^2-2000', a: 0, b: 200, xmin: -10, xmax: 1500, tol: 0.01, dx: 50, unit: 'units' } },
    { id: 'classic', label: 'x³ − x − 2 (textbook)', params: { f: 'x^3-x-2', a: 1, b: 2, xmin: -2, xmax: 3, tol: 0.001, dx: 0.25, unit: '' } },
    { id: 'chapra', label: 'e^(−x) − x', params: { f: 'EXP(-x)-x', a: 0, b: 1, xmin: -1, xmax: 2, tol: 0.001, dx: 0.1, unit: '' } },
    { id: 'slowfp', label: 'Pitfall: x¹⁰ − 1 (slow false position)', params: { f: 'x^10-1', a: 0, b: 1.3, xmin: -0.1, xmax: 1.4, tol: 0.01, dx: 0.1, unit: '' } },
    { id: 'disc', label: 'Pitfall: 1/(x−1) discontinuity', params: { f: '1/(x-1)', a: 0, b: 3, xmin: -0.5, xmax: 3.5, tol: 0.01, dx: 0.25, unit: '' } },
    { id: 'double', label: 'Pitfall: (x−1)²(x−3) double root', params: { f: '(x-1)^2*(x-3)', a: 0, b: 2, xmin: -0.5, xmax: 3.5, tol: 0.01, dx: 0.3, unit: '' } },
    { id: 'close', label: 'Pitfall: close roots missed by Δx', params: { f: '(x-1.0)*(x-1.15)*(x-3)', a: 0, b: 2, xmin: 0, xmax: 3.5, tol: 0.01, dx: 0.4, unit: '' } },
  ];

  // ---------------------------------------------------------------- incremental search
  function IncView({ p, set, pkey }) {
    const f = NM.F.compile(p.f);
    const rows = useMemo(() => N.incSearch(f, p.xmin, p.xmax, p.dx), [pkey]);
    const s = useStepper(rows.length + 1, pkey, { ms: 350 });
    const done = rows.slice(0, s.k); const cur = rows[Math.min(s.k, rows.length - 1)];
    const found = done.filter((r) => r.change);
    return html`<${Two} left=${html`
      <${Panel} title="Graphical method & incremental search">
        <${FnIn} label="f(x)" value=${p.f} onChange=${(v) => set({ f: v })} texPrefix="f(x)=" />
        <div class="grid-ctl mt-2"><${NumIn} label="search from" value=${p.xmin} onChange=${(v) => set({ xmin: v })} /><${NumIn} label="search to" value=${p.xmax} onChange=${(v) => set({ xmax: v })} />
          <${NumIn} label="increment Δx" value=${p.dx} onChange=${(v) => v > 0 && set({ dx: v })} /></div>
      <//>
      <${Callout} kind="def" title="Idea">March along x in steps Δx; a sign change <${Tex} tex="f(x_i)\\,f(x_{i+1})<0" /> brackets at least one root, which a bracketing method then refines.<//>
      <${Callout} kind="warn" title="Choose Δx carefully">Too large: two close roots (or a double root that just touches the axis) produce <b>no</b> sign change and are missed. Too small: expensive. A singularity also produces a sign change without a root!<//>
      <div class="stats"><${Stat} label="intervals scanned" value=${done.length + ' / ' + rows.length} /><${Stat} label="brackets found" value=${found.length} tone=${found.length ? 'good' : ''} /></div>
      <${Panel} title="Brackets found">${found.length ? found.map((r) => html`<div key=${r.i} class="mono">[${fmt(r.x1, 6)}, ${fmt(r.x2, 6)}]</div>`) : html`<span class="muted">none yet — press Play</span>`}<//>
    `} right=${html`
      <${Panel} title="Scanning for sign changes">
        <${Player} s=${s} label="interval" />
        <${Plot} x=${[p.xmin, p.xmax]} h=${360} xLabel="x" yLabel="f(x)" layers=${[
          ...found.map((r) => ({ type: 'band', x1: r.x1, x2: r.x2, color: 'var(--s3)', opacity: 0.25 })),
          ...(s.k < rows.length && cur ? [{ type: 'band', x1: cur.x1, x2: cur.x2, color: cur.change ? 'var(--s3)' : 'var(--s5)', opacity: 0.35 }] : []),
          { type: 'fn', f, color: 'var(--s1)', w: 3 },
          { type: 'pts', pts: done.flatMap((r) => [[r.x1, r.f1]]).concat(done.length ? [[done[done.length - 1].x2, done[done.length - 1].f2]] : []), color: 'var(--s2)', r: 3.5 }]} />
      <//>
      <${Panel} title="Search table"><${Table} hi=${Math.min(s.k, rows.length) - 1} onRow=${(i) => s.setK(i + 1)} rows=${rows} maxH=${240} cols=${[{ k: 'i', label: 'i' }, { k: 'x1', label: 'xᵢ' }, { k: 'x2', label: 'xᵢ₊₁' }, { k: 'f1', label: 'f(xᵢ)' }, { k: 'f2', label: 'f(xᵢ₊₁)' }, { label: 'sign change?', f: (r) => (r.change ? '✔ bracket' : '') }]} /><//>
    `} />`;
  }
  function incSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Incremental search  f(x) = ' + p.f);
    const R = S.params(2, [['x start', p.xmin, 'a'], ['x end', p.xmax, 'b'], ['Δx', p.dx, 'dx']]);
    S.hdr(6, 0, ['i', 'xᵢ', 'f(xᵢ)', 'f(xᵢ)·f(xᵢ₊₁)', 'bracket?']);
    const n = Math.min(200, Math.ceil((p.xmax - p.xmin) / p.dx));
    for (let i = 0; i <= n; i++) {
      const r = 7 + i, rr = r + 1;
      S.row(r, 0, [i, i === 0 ? '=' + R.a : `=MIN(B${rr - 1}+${R.dx},${R.b})`, '=' + X(p.f, 'B' + rr), i < n ? `=C${rr}*C${rr + 1}` : '', i < n ? `=IF(D${rr}<0,"root in ["&ROUND(B${rr},6)&", "&ROUND(B${rr + 1},6)&"]","")` : '']);
    }
    S.note('Column E flags every interval with a sign change. Make Δx larger to see brackets get missed.');
    return S.build();
  }
  function incPy(p) {
    return `# Incremental search for sign changes, refined with scipy.optimize.brentq
import numpy as np
from scipy.optimize import brentq
import matplotlib.pyplot as plt
np.seterr(all='ignore')

${NM.pyFn('f', p.f)}

a, b, dx = ${p.xmin}, ${p.xmax}, ${p.dx}

def incremental_search(f, a, b, dx):
    x = np.arange(a, b + dx/2, dx)
    y = f(x)
    idx = np.where(np.sign(y[:-1]) * np.sign(y[1:]) < 0)[0]
    return [(x[i], x[i + 1]) for i in idx]

brackets = incremental_search(f, a, b, dx)
print(f"{len(brackets)} bracket(s) found with dx = {dx}")
for (xl, xu) in brackets:
    r = brentq(f, xl, xu)
    note = "  <-- |f| large: singularity, not a root!" if abs(f(r)) > 1 else ""
    print(f"  [{xl:.6g}, {xu:.6g}]  ->  brentq root = {r:.10g},  f(root) = {f(r):.2e}{note}")

xs = np.linspace(a, b, 800)
plt.plot(xs, f(xs), lw=2); plt.axhline(0, color='k', lw=.8)
for (xl, xu) in brackets:
    plt.axvspan(xl, xu, color='green', alpha=.25)
plt.title('Incremental search: shaded = sign change'); plt.xlabel('x'); plt.grid(alpha=.3)
plt.show()
`;
  }

  // ---------------------------------------------------------------- bisection / false position
  const METH = [['bisection', 'Bisection'], ['falsepos', 'False position'], ['modfalsepos', 'Modified false position']];
  function BracketView({ p, set, pkey }) {
    const f = NM.F.compile(p.f);
    const fa = f(p.a), fb = f(p.b); const ok = fa * fb < 0;
    const all = useMemo(() => Object.fromEntries(METH.map(([m]) => [m, ok ? N.bracket(f, p.a, p.b, { method: m, tol: p.tol, maxIt: p.maxIt }) : []])), [pkey]);
    const rows = all[p.method];
    const meths = METH.filter(([m]) => !p.methods || p.methods.includes(m)); const onlyBis = p.method === 'bisection' && meths.length === 1;
    const cmp = onlyBis ? meths : METH;
    const s = useStepper(rows.length, pkey, { ms: 900 });
    const r = rows[s.k] || {};
    const nPred = N.bisectIterations(p.b - p.a, 0 + p.ead);
    const blowup = rows.length > 3 && Math.abs(rows[rows.length - 1].fr) > Math.abs(rows[0].fr) * 10;
    const xr0 = Math.min(p.a, p.b), xr1 = Math.max(p.a, p.b); const pad = (xr1 - xr0) * 0.15;
    const xw = [Math.min(p.xmin ?? xr0 - pad, xr0 - pad), Math.max(p.xmax ?? xr1 + pad, xr1 + pad)];
    const zoom = p.zoom && rows.length ? [r.a - (r.b - r.a) * 0.6, r.b + (r.b - r.a) * 0.6] : xw;
    const layers = ok ? [
      { type: 'band', x1: r.a, x2: r.b, color: 'var(--s5)', opacity: 0.18 },
      { type: 'fn', f, color: 'var(--s1)', w: 2.4 },
      ...(p.method !== 'bisection' ? [{ type: 'seg', x1: r.a, y1: r.fa, x2: r.b, y2: r.fb, color: 'var(--s4)', w: 1.8, dash: true }] : []),
      { type: 'vline', x: r.a, color: 'var(--s3)' }, { type: 'vline', x: r.b, color: 'var(--s2)' },
      { type: 'pts', pts: [[r.a, r.fa]], color: 'var(--s3)', r: 5, labels: ['xl'], side: 'left' }, { type: 'pts', pts: [[r.b, r.fb]], color: 'var(--s2)', r: 5, labels: ['xu'], side: 'right' },
      { type: 'pts', pts: [[r.xr, 0]], color: 'var(--s4)', r: 5.5, labels: ['xr'], side: r.fr < 0 ? 'above' : 'below' }, { type: 'pts', pts: [[r.xr, r.fr]], color: 'var(--s4)', r: 3.5, hollow: true },
    ] : [{ type: 'fn', f, color: 'var(--s1)', w: 2.4 }, { type: 'vline', x: p.a, color: 'var(--s3)', label: 'xl' }, { type: 'vline', x: p.b, color: 'var(--s2)', label: 'xu' }];
    return html`<${Two} left=${html`
      <${Panel} title="Method & problem">
        ${meths.length > 1 ? html`<${Seg} value=${p.method} options=${meths} onChange=${(v) => set({ method: v })} />` : null}
        <div class="mt-2"><${FnIn} label="f(x)" value=${p.f} onChange=${(v) => set({ f: v })} texPrefix="f(x)=" /></div>
        <div class="grid-ctl mt-2"><${NumIn} label="xl (lower)" value=${p.a} onChange=${(v) => set({ a: v })} /><${NumIn} label="xu (upper)" value=${p.b} onChange=${(v) => set({ b: v })} />
          <${NumIn} label="εs (%)" value=${p.tol} onChange=${(v) => v > 0 && set({ tol: v })} /><${NumIn} label="max iterations" value=${p.maxIt} onChange=${(v) => v >= 1 && set({ maxIt: Math.round(v) })} /></div>
        <label class="chk mt-2"><input type="checkbox" checked=${!!p.zoom} onChange=${(e) => set({ zoom: e.target.checked })} /> auto-zoom on bracket</label>
      <//>
      ${!ok ? html`<${Callout} kind="bad" title="No sign change: f(xl)·f(xu) = ${fmt(fa * fb, 4)} ≥ 0">A bracketing method cannot start. Either there is no root in [xl, xu] or there is an even number of roots (e.g. a double root that touches the axis). Plot first, then choose a new bracket.<//>` : null}
      <${Panel} title="Formulas"><div class="eqs">
        ${p.method === 'bisection' ? html`<${Tex} block tex="x_r=\\frac{x_l+x_u}{2}" />` : html`<${Tex} block tex="x_r=x_u-\\frac{f(x_u)(x_l-x_u)}{f(x_l)-f(x_u)}" />`}
        ${p.method === 'modfalsepos' ? html`<div class="muted" style=${{ fontSize: '.85rem' }}>If the same end stays fixed for 2+ iterations, its function value is halved — stops the one-sided stagnation.</div>` : null}
        <${Tex} block tex="f(x_l)f(x_r)<0\\Rightarrow x_u=x_r;\\quad >0\\Rightarrow x_l=x_r" />
        ${p.method === 'bisection' ? html`<${Tex} block tex=${'n\\ge\\log_2\\frac{\\Delta x^0}{E_{a,d}}'} />` : null}
      </div>
      ${p.method === 'bisection' ? html`<div class="grid-ctl"><${NumIn} label="desired abs. error Eₐ,d" value=${p.ead} onChange=${(v) => v > 0 && set({ ead: v })} /><${Stat} label="bisection iterations needed" value=${nPred} /></div>` : null}<//>
      ${blowup ? html`<${Callout} kind="bad" title="Converging to a singularity!">|f(xr)| is growing while the bracket shrinks — the "root" is a discontinuity (pole), not a zero. Always check f(xr).<//>` : null}
      <${Callout} kind="eng" title="Engineering interpretation">${p.unit === 'V' ? 'The root is the diode voltage at which resistor current equals diode current — the circuit’s DC operating point (Q-point).' : p.unit === 'units' ? 'The root is the production quantity where profit = 0 (break-even). Below it the product loses money.' : 'A root is where the model output crosses zero — e.g. a balance of currents, forces, or costs.'}<//>
    `} right=${html`
      <${Panel} title=${html`${METH.find((m) => m[0] === p.method)[1]} — iteration ${r.i || 0}`} right=${html`<div class="stats"><${Stat} label="xr" value=${fmt(r.xr, 9) + (p.unit ? ' ' + p.unit : '')} /><${Stat} label="f(xr)" value=${fmt(r.fr, 4)} /><${Stat} label="εa %" value=${fmt(r.ea, 4)} tone=${r.ea < p.tol ? 'good' : ''} /><${Stat} label="bracket width" value=${fmt(r.width, 4)} /></div>`}>
        <${Player} s=${s} label="iteration" />
        <${Plot} x=${zoom} h=${330} xLabel="x" yLabel="f(x)" layers=${layers} legend=${[{ label: 'f(x)', color: 'var(--s1)' }, { label: 'bracket [xl, xu]', color: 'var(--s5)' }, { label: 'new estimate xr', color: 'var(--s4)' }]} />
      <//>
      <div class="cols2">
        <${Panel} title="Iteration table"><${Table} hi=${s.k} onRow=${s.setK} rows=${rows} maxH=${270} cols=${[{ k: 'i', label: 'i' }, { k: 'a', label: 'xl' }, { k: 'b', label: 'xu' }, { k: 'xr', label: 'xr', dp: 8 }, { k: 'fr', label: 'f(xr)', dp: 5 }, { k: 'ea', label: 'εa %', dp: 5 }]} /><//>
        <${Panel} title=${onlyBis ? 'Convergence (εa vs iteration)' : 'Convergence vs bisection (εa vs iteration)'}>
          <${Plot} x=${[1, Math.max(4, ...cmp.map(([m]) => all[m].length))]} y=${[1e-6, 200]} logY h=${250} xLabel="iteration" yLabel="εa (%)" legend=${[{ label: 'Bisection', color: 'var(--s1)' }, { label: 'False pos.', color: 'var(--s2)' }, { label: 'Mod. false pos.', color: 'var(--s3)' }].slice(0, cmp.length)}
            layers=${[...cmp.map(([m], j) => ({ type: 'path', pts: all[m].filter((q) => q.ea > 0).map((q) => [q.i, q.ea]), color: `var(--s${j + 1})`, w: m === p.method ? 3.5 : 1.8 })), { type: 'hline', y: p.tol, color: 'var(--muted)', label: 'εs' }, { type: 'pts', pts: r.ea > 0 ? [[r.i, r.ea]] : [], color: 'var(--s4)', r: 6 }]} />
        <//>
      </div>`} />`;
  }
  function bracketSheet(p) {
    const S = new SheetBuilder(); const name = METH.find((m) => m[0] === p.method)[1];
    S.title_('A1', `${name}  f(x) = ${p.f}`);
    const R = S.params(2, [['xl (initial)', p.a, 'a'], ['xu (initial)', p.b, 'b'], ['εs (%)', p.tol, 'tol']]);
    const mod = p.method === 'modfalsepos';
    S.hdr(6, 0, ['i', 'xl', 'xu', 'xr', 'f(xl)', 'f(xu)', 'f(xr)', 'f(xl)·f(xr)', 'εa (%)', 'status', ...(mod ? ['xl stuck', 'xu stuck'] : [])]);
    const n = Math.min(p.maxIt, 40);
    for (let i = 1; i <= n; i++) {
      const r = 6 + i, rr = r + 1, pv = rr - 1;
      const xl = i === 1 ? '=' + R.a : `=IF(H${pv}<0,B${pv},D${pv})`;
      const xu = i === 1 ? '=' + R.b : `=IF(H${pv}<0,D${pv},C${pv})`;
      const fl = mod ? `(E${rr}/2^MAX(0,K${rr}-1))` : `E${rr}`, fu = mod ? `(F${rr}/2^MAX(0,L${rr}-1))` : `F${rr}`;
      const xr = p.method === 'bisection' ? `=(B${rr}+C${rr})/2` : `=C${rr}-${fu}*(B${rr}-C${rr})/(${fl}-${fu})`;
      S.row(r, 0, [i, xl, xu, xr, '=' + X(p.f, 'B' + rr), '=' + X(p.f, 'C' + rr), '=' + X(p.f, 'D' + rr), `=E${rr}*G${rr}`, i === 1 ? '' : `=ABS((D${rr}-D${pv})/D${rr})*100`, i === 1 ? '' : `=IF(I${rr}<${R.tol},"✔ converged",IF(H${rr}<0,"root in [xl,xr]","root in [xr,xu]"))`,
        ...(mod ? [i === 1 ? 0 : `=IF(H${pv}<0,K${pv}+1,0)`, i === 1 ? 0 : `=IF(H${pv}<0,0,L${pv}+1)`] : [])]);
    }
    S.stopAt(9, 7, 6 + n);
    S.label('A' + (8 + n), 'iterations needed (bisection, Ea,d):'); S.input('E' + (8 + n), p.ead); S.out('F' + (8 + n), `=ROUNDUP_LOG`.replace('ROUNDUP_LOG', `-INT(-LN((${R.b}-${R.a})/E${8 + n})/LN(2))`));
    S.note('Each row reuses the previous row: if f(xl)·f(xr) < 0 the root is in [xl, xr] so xu ← xr, otherwise xl ← xr.');
    if (mod) S.note('Columns K/L count how many iterations an end has stayed fixed; its f value is divided by 2^(count−1) when count ≥ 2.');
    return S.build();
  }
  function bracketPy(p) {
    const bis = p.method === 'bisection' && p.methods && p.methods.length === 1;
    return `# ${bis ? 'Bisection method' : 'False position (regula falsi) and modified false position, compared with bisection'}
import numpy as np
from scipy import optimize
import matplotlib.pyplot as plt
np.seterr(all='ignore')

${NM.pyFn('f', p.f)}

xl, xu, es, max_it = ${p.a}, ${p.b}, ${p.tol}, ${p.maxIt}   # es in percent

def bracket(f, xl, xu, method="bisection", es=1e-3, max_it=50):
    fl, fu = f(xl), f(xu)
    if fl * fu > 0:
        raise ValueError("f(xl) and f(xu) must have opposite signs")
    il = iu = 0
    xr_old, hist = None, []
    for i in range(1, max_it + 1):
        if method == "bisection":
            xr = (xl + xu) / 2
        else:
            flm, fum = fl, fu
            if method == "modified":           # halve the stagnant end
                if il >= 2: flm = fl / 2**(il - 1)
                if iu >= 2: fum = fu / 2**(iu - 1)
            xr = xu - fum * (xl - xu) / (flm - fum)
        fr = f(xr)
        ea = abs((xr - xr_old) / xr) * 100 if xr_old is not None else np.nan
        hist.append((i, xl, xu, xr, fr, ea))
        if fr == 0 or (xr_old is not None and ea < es):
            break
        if fl * fr < 0:
            xu, fu = xr, fr; iu = 0; il += 1
        else:
            xl, fl = xr, fr; il = 0; iu += 1
        xr_old = xr
    return xr, hist

for m in ${bis ? '("bisection",)' : '("falsepos", "modified", "bisection")'}:
    try:
        root, h = bracket(f, xl, xu, m, es, max_it)
    except ValueError as err:
        print("Cannot bracket:", err, f"  (f(xl) = {f(xl):.4g}, f(xu) = {f(xu):.4g})")
        break
    print(f"\\n{m:>10}: root = {root:.10f} after {len(h)} iterations")
    print(f"{'i':>3} {'xl':>12} {'xu':>12} {'xr':>14} {'f(xr)':>11} {'ea %':>10}")
    for (i, a, b, r, fr, ea) in h[:12]:
        print(f"{i:3d} {a:12.6f} {b:12.6f} {r:14.9f} {fr:11.3e} {ea:10.4f}")
    plt.semilogy([q[0] for q in h[1:]], [q[5] for q in h[1:]], 'o-', label=m)

# verification with SciPy library routines
if f(xl) * f(xu) < 0:
    r = optimize.brentq(f, xl, xu)
    print("\\nscipy.optimize.brentq :", r, "  f(r) =", f(r), "  <-- huge |f|: a pole, not a root!" if abs(f(r)) > 1 else "")
    print("scipy.optimize.bisect :", optimize.bisect(f, xl, xu, xtol=1e-12))
n = int(np.ceil(np.log2((xu - xl) / ${p.ead})))
print(f"bisection iterations for Ea,d = ${p.ead}: n = {n}")

plt.axhline(es, color='gray', ls='--', label='es'); plt.xlabel('iteration'); plt.ylabel('ea (%)')
plt.legend(); plt.grid(alpha=.3); plt.title('${bis ? 'Convergence of bisection' : 'False position vs bisection'}'); plt.show()
`;
  }

  NM.addWeek({
    week: 2, clo: 'CLO 1', title: 'Roots — Bracketing Methods',
    outcome: 'Locate roots using graphical and bracketing methods, and determine iterations needed for a required accuracy.',
    lab: 'Lab Activity 2 — Bracketing Methods for Circuit Operating Points',
    lessons: [
      { id: 'incsearch', title: 'Graphical & Incremental Search', short: 'Incremental search', blurb: 'Scan an interval for sign changes to find brackets — and see how a bad Δx misses roots.',
        defaults: {}, presets: PRESETS.map((q) => ({ ...q, params: { ...q.params, xmin: q.params.xmin, xmax: q.params.xmax } })), View: IncView, sheet: incSheet, python: incPy },
      { id: 'bisect', title: 'Bisection Method', short: 'Bisection', blurb: 'Cut the bracket in half again and again, keeping the half where the sign changes.',
        defaults: { method: 'bisection', methods: ['bisection'], maxIt: 30, ead: 0.0001, zoom: false },
        presets: PRESETS.filter((q) => q.id !== 'slowfp'), View: BracketView, sheet: bracketSheet, python: bracketPy },
      { id: 'falsepos', title: 'False Position Method', short: 'False position', blurb: 'Cut where the straight line between the ends crosses zero; fix one-sided stalling with the modified version.',
        defaults: { method: 'falsepos', methods: ['falsepos', 'modfalsepos'], maxIt: 30, ead: 0.0001, zoom: false },
        presets: PRESETS, View: BracketView, sheet: bracketSheet, python: bracketPy },
    ],
  });
})();
