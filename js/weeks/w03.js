/* Week 3 — Roots Part 2: Open Methods, Polynomials, Nonlinear Systems (CLO 1) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, FnIn, Table, useStepper, Player, Plot, MatrixView } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const XL = (expr, ref) => NM.F.toExcel(expr, { x: ref });
  const PY = (expr) => NM.F.toPython(expr);

  // zero-level contour by marching squares → points with NaN breaks
  function contour0(f, [x0, x1], [y0, y1], n = 90) {
    const pts = []; const dx = (x1 - x0) / n, dy = (y1 - y0) / n; const V = [];
    for (let i = 0; i <= n; i++) { V.push([]); for (let j = 0; j <= n; j++) V[i].push(f(x0 + i * dx, y0 + j * dy)); }
    const lerp = (xa, ya, va, xb, yb, vb) => { const t = va / (va - vb); return [xa + t * (xb - xa), ya + t * (yb - ya)]; };
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const xa = x0 + i * dx, ya = y0 + j * dy, xb = xa + dx, yb = ya + dy;
      const a = V[i][j], b = V[i + 1][j], c = V[i + 1][j + 1], d = V[i][j + 1];
      if (![a, b, c, d].every(isFinite)) continue;
      const e = [];
      if (a * b < 0) e.push(lerp(xa, ya, a, xb, ya, b)); if (b * c < 0) e.push(lerp(xb, ya, b, xb, yb, c));
      if (c * d < 0) e.push(lerp(xb, yb, c, xa, yb, d)); if (d * a < 0) e.push(lerp(xa, yb, d, xa, ya, a));
      if (e.length >= 2) { pts.push(e[0], e[1], [NaN, NaN]); } if (e.length === 4) pts.push(e[2], e[3], [NaN, NaN]);
    }
    return pts;
  }
  NM.contour0 = contour0;

  // ---------------------------------------------------------------- open methods
  const METH = [['fixedpoint', 'Fixed-point'], ['newton', 'Newton–Raphson'], ['secant', 'Secant'], ['modsecant', 'Modified secant']];
  const OPEN_PRESETS = [
    { id: 'chapra', label: 'e^(−x) − x (x₀ = 0)', params: { f: 'EXP(-x)-x', df: '-EXP(-x)-1', g: 'EXP(-x)', x0: 0, x1: 1, xmin: -0.5, xmax: 1.5, m: 1 } },
    { id: 'diode', label: 'Diode Q-point (Newton)', params: { f: '(5-x)/1000-1E-12*(EXP(x/0.02585)-1)', df: '-1/1000-1E-12/0.02585*EXP(x/0.02585)', g: '0.02585*LN((5-x)/1000/1E-12+1)', x0: 0.6, x1: 0.65, xmin: 0.45, xmax: 0.75, m: 1 } },
    { id: 'sqrt2', label: '√2 via x² − 2', params: { f: 'x^2-2', df: '2*x', g: '(x+2/x)/2', x0: 1, x1: 2, xmin: 0, xmax: 2.5, m: 1 } },
    { id: 'cubic', label: 'x³ − x − 2', params: { f: 'x^3-x-2', df: '3*x^2-1', g: '(x+2)^(1/3)', x0: 1, x1: 2, xmin: 0, xmax: 2.5, m: 1 } },
    { id: 'fpgood', label: 'Fixed-pt converges: g = √(2x+3)', params: { method: 'fixedpoint', f: 'x^2-2*x-3', df: '2*x-2', g: 'SQRT(2*x+3)', x0: 4, x1: 5, xmin: -1, xmax: 6, m: 1 } },
    { id: 'fpbad', label: 'Fixed-pt diverges: g = (x²−3)/2', params: { method: 'fixedpoint', f: 'x^2-2*x-3', df: '2*x-2', g: '(x^2-3)/2', x0: 4, x1: 5, xmin: -2, xmax: 8, m: 1 } },
    { id: 'diverge', label: 'Newton diverges: atan(x), x₀ = 1.5', params: { method: 'newton', f: 'ATAN(x)', df: '1/(1+x^2)', g: 'x-ATAN(x)', x0: 1.5, x1: 1.4, xmin: -8, xmax: 8, m: 1 } },
    { id: 'cycle', label: 'Newton cycles: x³ − 2x + 2, x₀ = 0', params: { method: 'newton', f: 'x^3-2*x+2', df: '3*x^2-2', g: '(x^3+2)/2', x0: 0, x1: 0.5, xmin: -2.5, xmax: 2, m: 1 } },
    { id: 'multi', label: 'Multiple root (x−3)(x−1)², m = 2', params: { method: 'newton', f: '(x-3)*(x-1)^2', df: '(x-1)^2+2*(x-3)*(x-1)', g: 'x-(x-3)*(x-1)/4', x0: 0, x1: 0.5, xmin: -0.5, xmax: 3.5, m: 2 } },
  ];
  // presets for one method: drop any forced method so the lesson's own method is kept
  const pick = (ids) => ids.map((id) => OPEN_PRESETS.find((q) => q.id === id)).filter(Boolean).map((q) => { const { method, ...params } = q.params; return { ...q, params }; });
  function openRun(p, f, df, g) {
    const o = { tol: p.tol, maxIt: p.maxIt };
    switch (p.method) {
      case 'fixedpoint': return N.fixedPoint(g, p.x0, o).map((r) => ({ ...r, x: r.x, xn: r.xn }));
      case 'newton': return N.newton(f, df, p.x0, { ...o, m: p.m });
      case 'secant': return N.secant(f, p.x0, p.x1, o).map((r) => ({ ...r, x: r.x1 }));
      default: return N.modSecant(f, p.x0, p.delta, o);
    }
  }
  function OpenView({ p, set, pkey }) {
    const f = NM.F.compile(p.f); const g = NM.F.compile(p.g);
    const df = p.dfMode === 'numeric' || !p.df ? (x) => N.dnum(f, x) : NM.F.compile(p.df);
    const rows = useMemo(() => openRun(p, f, df, g), [pkey]);
    const last = rows[rows.length - 1] || {};
    const root = useMemo(() => { let x = last.xn; for (let i = 0; i < 60 && isFinite(x); i++) { const d = N.dnum(f, x); const xn = x - f(x) / d; if (!isFinite(xn)) break; if (Math.abs(xn - x) < 1e-15) { x = xn; break; } x = xn; } return Math.abs(f(x)) < 1e-9 ? x : NaN; }, [pkey]);
    const order = useMemo(() => N.convOrder([rows[0] ? rows[0].x : NaN, ...rows.map((r) => r.xn)], root), [rows, root]);
    const s = useStepper(rows.length, pkey, { ms: 1000 });
    const r = rows[s.k] || {};
    const diverged = !isFinite(last.xn) || Math.abs(last.xn) > 1e6 || (rows.length >= p.maxIt && !(last.ea < p.tol));
    const xw = [p.xmin, p.xmax];
    const meths = METH.filter(([m]) => !p.methods || p.methods.includes(m));
    let layers;
    if (p.method === 'fixedpoint') {
      const cob = [[p.x0, 0]]; rows.slice(0, s.k + 1).forEach((q) => { cob.push([q.x, q.xn], [q.xn, q.xn]); });
      const gp = N.dnum(g, r.x);
      layers = [{ type: 'fn', f: (x) => x, color: 'var(--muted)', w: 1.5, dash: true }, { type: 'fn', f: g, color: 'var(--s1)', w: 3 },
        { type: 'path', pts: cob, color: 'var(--s2)', w: 2 }, { type: 'pts', pts: [[r.x, r.xn]], color: 'var(--s2)', r: 6 },
        { type: 'fn', f: (x) => r.xn + gp * (x - r.x), color: 'var(--s4)', w: 1.2, dash: '3 4', noAuto: true, domain: [r.x - (p.xmax - p.xmin) * 0.12, r.x + (p.xmax - p.xmin) * 0.12] }];
    } else {
      const hist = rows.slice(0, s.k).flatMap((q) => [[q.x, f(q.x)], [q.xn, 0], [q.xn, f(q.xn)]]);
      layers = [{ type: 'fn', f, color: 'var(--s1)', w: 3 }, { type: 'path', pts: hist, color: 'var(--muted)', w: 1.2, dash: '4 4' }];
      if (p.method === 'newton') layers.push({ type: 'fn', f: (x) => r.fx + r.dfx * (x - r.x), color: 'var(--s2)', w: 2, noAuto: true }, { type: 'pts', pts: [[r.x, r.fx]], color: 'var(--s2)', r: 6, labels: ['xᵢ'] });
      if (p.method === 'secant') layers.push({ type: 'fn', f: (x) => r.f1 + ((r.f1 - r.f0) / (r.x1 - r.x0)) * (x - r.x1), color: 'var(--s2)', w: 2, noAuto: true }, { type: 'pts', pts: [[r.x0, r.f0], [r.x1, r.f1]], color: 'var(--s2)', r: 6, labels: ['xᵢ₋₁', 'xᵢ'] });
      if (p.method === 'modsecant') layers.push({ type: 'fn', f: (x) => r.fx + ((r.fxd - r.fx) / (p.delta * r.x)) * (x - r.x), color: 'var(--s2)', w: 2, noAuto: true }, { type: 'pts', pts: [[r.x, r.fx], [r.x + p.delta * r.x, r.fxd]], color: 'var(--s2)', r: 6, labels: ['xᵢ', 'xᵢ+δxᵢ'] });
      layers.push({ type: 'vline', x: r.xn, color: 'var(--s4)', dash: '3 3' }, { type: 'pts', pts: [[r.xn, 0]], color: 'var(--s4)', r: 7, labels: ['xᵢ₊₁'] });
    }
    const eq = { fixedpoint: 'x_{i+1}=g(x_i),\\quad \\text{converges if } |g\'(x)|<1', newton: p.m > 1 ? `x_{i+1}=x_i-${p.m}\\frac{f(x_i)}{f'(x_i)}\\ \\ (\\text{modified, } m=${p.m})` : "x_{i+1}=x_i-\\frac{f(x_i)}{f'(x_i)}", secant: 'x_{i+1}=x_i-\\frac{f(x_i)(x_{i-1}-x_i)}{f(x_{i-1})-f(x_i)}', modsecant: 'x_{i+1}=x_i-\\frac{\\delta x_i f(x_i)}{f(x_i+\\delta x_i)-f(x_i)}' }[p.method];
    const cols = { fixedpoint: [{ k: 'x', label: 'xᵢ', dp: 9 }, { label: "g'(xᵢ)", f: (q) => N.dnum(g, q.x), dp: 4 }, { k: 'xn', label: 'xᵢ₊₁=g(xᵢ)', dp: 9 }], newton: [{ k: 'x', label: 'xᵢ', dp: 9 }, { k: 'fx', label: 'f(xᵢ)', dp: 5 }, { k: 'dfx', label: "f'(xᵢ)", dp: 5 }, { k: 'xn', label: 'xᵢ₊₁', dp: 10 }], secant: [{ k: 'x0', label: 'xᵢ₋₁', dp: 8 }, { k: 'x1', label: 'xᵢ', dp: 8 }, { k: 'f1', label: 'f(xᵢ)', dp: 5 }, { k: 'xn', label: 'xᵢ₊₁', dp: 10 }], modsecant: [{ k: 'x', label: 'xᵢ', dp: 9 }, { k: 'fx', label: 'f(xᵢ)', dp: 5 }, { k: 'fxd', label: 'f(xᵢ+δxᵢ)', dp: 5 }, { k: 'xn', label: 'xᵢ₊₁', dp: 10 }] }[p.method];
    return html`<${Two} left=${html`
      <${Panel} title="Method & problem">
        ${meths.length > 1 ? html`<${Seg} value=${p.method} options=${meths} onChange=${(v) => set({ method: v })} />` : null}
        <div class="mt-2"><${FnIn} label="f(x)" value=${p.f} onChange=${(v) => set({ f: v })} texPrefix="f(x)=" /></div>
        ${p.method === 'fixedpoint' ? html`<${FnIn} label="g(x)  (rearranged so x = g(x))" value=${p.g} onChange=${(v) => set({ g: v })} texPrefix="g(x)=" />` : null}
        ${p.method === 'newton' ? html`<${FnIn} label="f′(x) (analytic)" value=${p.df} onChange=${(v) => set({ df: v })} texPrefix="f'(x)=" />
          <div class="flex gap-2 mt-1 items-center"><${Seg} small value=${p.dfMode || 'analytic'} options=${[['analytic', 'analytic f′'], ['numeric', 'numeric f′']]} onChange=${(v) => set({ dfMode: v })} /></div>` : null}
        <div class="grid-ctl mt-2"><${NumIn} label="x₀" value=${p.x0} onChange=${(v) => set({ x0: v })} />
          ${p.method === 'secant' ? html`<${NumIn} label="x₁ (2nd guess)" value=${p.x1} onChange=${(v) => set({ x1: v })} />` : null}
          ${p.method === 'modsecant' ? html`<${NumIn} label="δ (perturbation)" value=${p.delta} onChange=${(v) => set({ delta: v })} />` : null}
          ${p.method === 'newton' ? html`<${NumIn} label="multiplicity m" value=${p.m} onChange=${(v) => v >= 1 && set({ m: v })} />` : null}
          <${NumIn} label="εs (%)" value=${p.tol} onChange=${(v) => v > 0 && set({ tol: v })} /><${NumIn} label="max iter." value=${p.maxIt} onChange=${(v) => v >= 1 && set({ maxIt: Math.round(v) })} />
          <${NumIn} label="plot x min" value=${p.xmin} onChange=${(v) => set({ xmin: v })} /><${NumIn} label="plot x max" value=${p.xmax} onChange=${(v) => set({ xmax: v })} /></div>
      <//>
      <${Panel} title="Iteration formula"><${Tex} block tex=${eq} />
        ${p.method === 'newton' ? html`<${Tex} block tex="E_{t,i+1}\\approx\\frac{-f''(x_r)}{2f'(x_r)}E_{t,i}^2\\quad(\\text{quadratic})" />` : null}<//>
      ${diverged ? html`<${Callout} kind="bad" title="Did not converge">${p.method === 'newton' ? 'Newton–Raphson fails when f′(xᵢ) ≈ 0 (tangent nearly horizontal), when the guess is far from the root (overshoot/divergence), or it can cycle between points. Try a better x₀ or a bracketing method first.' : p.method === 'fixedpoint' ? html`Here |g′(x)| > 1 near the root, so errors are amplified each step. Rearrange f(x) = 0 differently.` : 'Open methods do not guarantee convergence — the secant line can shoot outside the region of interest.'}<//>` : html`<${Callout} kind="ok" title="Converged">Root ≈ <b class="mono">${fmt(last.xn, 12)}</b> in ${rows.length} iterations.<//>`}
      ${p.method === 'newton' && p.m === 1 && /\^2/.test(p.f) && p.id === 'multi' ? null : null}
    `} right=${html`
      <${Panel} title=${html`${METH.find((m) => m[0] === p.method)[1]} — iteration ${r.i || 0}`} right=${html`<div class="stats"><${Stat} label="xᵢ₊₁" value=${fmt(r.xn, 10)} /><${Stat} label="εa %" value=${fmt(r.ea, 4)} tone=${r.ea < p.tol ? 'good' : ''} />${p.method === 'fixedpoint' ? html`<${Stat} label="|g′(xᵢ)|" value=${fmt(Math.abs(N.dnum(g, r.x)), 3)} tone=${Math.abs(N.dnum(g, r.x)) < 1 ? 'good' : 'bad'} />` : null}</div>`}>
        <${Player} s=${s} label="iteration" />
        <${Plot} x=${xw} h=${330} xLabel="x" yLabel=${p.method === 'fixedpoint' ? 'y' : 'f(x)'} layers=${layers} legend=${p.method === 'fixedpoint' ? [{ label: 'y = g(x)', color: 'var(--s1)' }, { label: 'y = x', color: 'var(--muted)', dash: true }, { label: 'cobweb', color: 'var(--s2)' }] : [{ label: 'f(x)', color: 'var(--s1)' }, { label: p.method === 'newton' ? 'tangent' : 'secant line', color: 'var(--s2)' }, { label: 'next estimate', color: 'var(--s4)' }]} />
      <//>
      <div class="cols2">
        <${Panel} title="Iteration table"><${Table} hi=${s.k} onRow=${s.setK} rows=${rows.map((q, i) => ({ ...q, p: order[i + 1] }))} maxH=${260} cols=${[{ k: 'i', label: 'i' }, ...cols, { k: 'ea', label: 'εa %', dp: 5 }, { k: 'p', label: 'order p', dp: 3 }]} /><//>
        <${Panel} title="True error |xᵢ − xr| (log scale)">
          <${Plot} x=${[0, Math.max(3, rows.length)]} y=${[1e-16, 100]} logY h=${250} xLabel="iteration" yLabel="|error|"
            layers=${isFinite(root) ? [{ type: 'path', pts: rows.map((q) => [q.i, Math.max(1e-16, Math.abs(q.xn - root))]), color: 'var(--s2)', w: 2.5 }, { type: 'pts', pts: rows.slice(0, s.k + 1).map((q) => [q.i, Math.max(1e-16, Math.abs(q.xn - root))]), color: 'var(--s2)' }] : [{ type: 'text', x: 0.5, y: 1, text: 'no root found to compare against', color: 'var(--muted)' }]} />
        <//>
      </div>`} />`;
  }
  function openSheet(p) {
    const S = new SheetBuilder(); const name = METH.find((m) => m[0] === p.method)[1];
    S.title_('A1', `${name}  f(x) = ${p.f}`);
    const R = S.params(2, [['x₀', p.x0, 'x0'], ['εs (%)', p.tol, 'tol'], ...(p.method === 'secant' ? [['x₁ (2nd guess)', p.x1, 'x1']] : []), ...(p.method === 'modsecant' ? [['δ', p.delta, 'd']] : []), ...(p.method === 'newton' ? [['m (multiplicity)', p.m, 'm']] : [])]);
    const h0 = 8, n = Math.min(p.maxIt, 30);
    const useNum = p.dfMode === 'numeric' || !p.df;
    if (p.method === 'fixedpoint') {
      S.hdr(h0, 0, ['i', 'xᵢ', 'xᵢ₊₁ = g(xᵢ)', "g'(xᵢ) (num.)", 'εa (%)', 'status']);
      for (let i = 0; i < n; i++) { const rr = h0 + 2 + i; S.row(rr - 1, 0, [i, i === 0 ? '=' + R.x0 : `=C${rr - 1}`, '=' + NM.F.toExcel(p.g, { x: 'B' + rr }), `=(${NM.F.toExcel(p.g, { x: `(B${rr}+1E-6)` })}-(${NM.F.toExcel(p.g, { x: `(B${rr}-1E-6)` })}))/2E-6`, `=ABS((C${rr}-B${rr})/C${rr})*100`, `=IF(E${rr}<${R.tol},"✔ converged",IF(ABS(D${rr})>=1,"|g'|≥1 — may diverge",""))`]); }
    } else if (p.method === 'newton') {
      S.hdr(h0, 0, ['i', 'xᵢ', 'f(xᵢ)', useNum ? "f'(xᵢ) (central diff.)" : "f'(xᵢ)", 'xᵢ₊₁', 'εa (%)', 'status']);
      for (let i = 0; i < n; i++) { const rr = h0 + 2 + i; S.row(rr - 1, 0, [i, i === 0 ? '=' + R.x0 : `=E${rr - 1}`, '=' + XL(p.f, 'B' + rr), useNum ? `=(${XL(p.f, `(B${rr}+1E-6)`)}-(${XL(p.f, `(B${rr}-1E-6)`)}))/2E-6` : '=' + XL(p.df, 'B' + rr), `=B${rr}-${R.m}*C${rr}/D${rr}`, `=ABS((E${rr}-B${rr})/E${rr})*100`, `=IF(F${rr}<${R.tol},"✔ converged","")`]); }
    } else if (p.method === 'secant') {
      S.hdr(h0, 0, ['i', 'xᵢ₋₁', 'xᵢ', 'f(xᵢ₋₁)', 'f(xᵢ)', 'xᵢ₊₁', 'εa (%)', 'status']);
      for (let i = 0; i < n; i++) { const rr = h0 + 2 + i; S.row(rr - 1, 0, [i, i === 0 ? '=' + R.x0 : `=C${rr - 1}`, i === 0 ? '=' + R.x1 : `=F${rr - 1}`, '=' + XL(p.f, 'B' + rr), '=' + XL(p.f, 'C' + rr), `=IF(D${rr}=E${rr},C${rr},C${rr}-E${rr}*(B${rr}-C${rr})/(D${rr}-E${rr}))`, `=ABS((F${rr}-C${rr})/F${rr})*100`, `=IF(G${rr}<${R.tol},"✔ converged","")`]); }
    } else {
      S.hdr(h0, 0, ['i', 'xᵢ', 'f(xᵢ)', 'f(xᵢ+δxᵢ)', 'xᵢ₊₁', 'εa (%)', 'status']);
      for (let i = 0; i < n; i++) { const rr = h0 + 2 + i; S.row(rr - 1, 0, [i, i === 0 ? '=' + R.x0 : `=E${rr - 1}`, '=' + XL(p.f, 'B' + rr), '=' + XL(p.f, `(B${rr}+${R.d}*B${rr})`), `=B${rr}-${R.d}*B${rr}*C${rr}/(D${rr}-C${rr})`, `=ABS((E${rr}-B${rr})/E${rr})*100`, `=IF(F${rr}<${R.tol},"✔ converged","")`]); }
    }
    S.stopAt({ fixedpoint: 5, newton: 6, secant: 7 }[p.method] ?? 6, h0 + 1, h0 + n);
    S.note('Excel tip: Goal Seek (Data ▸ What-If Analysis) solves f(x)=0 for a single cell; Solver handles systems. This sheet shows the iteration explicitly.');
    S.note('Edit x₀ (orange input cell) to explore divergence and convergence live.');
    return S.build();
  }
  function openPy(p) {
    const show = { fixedpoint: ['fixed-point'], newton: ['newton'], secant: ['secant', 'mod. secant'], modsecant: ['secant', 'mod. secant'] }[p.method] || ['newton'];
    return `# ${{ fixedpoint: 'Fixed-point iteration', newton: 'Newton-Raphson method', secant: 'Secant and modified secant methods', modsecant: 'Secant and modified secant methods' }[p.method]}
import numpy as np
import sympy as sp
from scipy import optimize

x = sp.symbols('x')
f_sym = ${PY(p.f).replace(/np\./g, 'sp.').replace(/sp\.abs/g, 'sp.Abs').replace(/sp\.arctan/g, 'sp.atan')}
df_sym = sp.diff(f_sym, x)                       # symbolic derivative with SymPy
print("f(x)  =", f_sym)
print("f'(x) =", df_sym)
np.seterr(all='ignore')
_f  = sp.lambdify(x, f_sym, 'numpy')
_df = sp.lambdify(x, df_sym, 'numpy')
f  = lambda t: _f(np.float64(t))     # float64 -> inf/nan instead of exceptions
df = lambda t: _df(np.float64(t))
${NM.pyFn('g', p.g)}

x0, x1, es, max_it, m, delta = ${p.x0}, ${p.x1}, ${p.tol}, ${p.maxIt}, ${p.m || 1}, ${p.delta}

def fixed_point(g, x0, es, max_it):
    xs = [x0]
    for i in range(max_it):
        xs.append(g(xs[-1]))
        if abs((xs[-1] - xs[-2]) / xs[-1]) * 100 < es: break
    return xs

def newton(f, df, x0, es, max_it, m=1):
    xs = [x0]
    for i in range(max_it):
        xs.append(xs[-1] - m * f(xs[-1]) / df(xs[-1]))
        if abs((xs[-1] - xs[-2]) / xs[-1]) * 100 < es: break
    return xs

def secant(f, x0, x1, es, max_it):
    xs = [x0, x1]
    for i in range(max_it):
        a, b = xs[-2], xs[-1]
        xs.append(b - f(b) * (a - b) / (f(a) - f(b)))
        if abs((xs[-1] - xs[-2]) / xs[-1]) * 100 < es: break
    return xs[1:]

def mod_secant(f, x0, delta, es, max_it):
    xs = [x0]
    for i in range(max_it):
        xi = xs[-1]
        xs.append(xi - delta * xi * f(xi) / (f(xi + delta * xi) - f(xi)))
        if abs((xs[-1] - xs[-2]) / xs[-1]) * 100 < es: break
    return xs

with np.errstate(all='ignore'):
    runs = {"fixed-point": fixed_point(g, x0, es, max_it),
            "newton": newton(f, df, x0, es, max_it, m),
            "secant": secant(f, x0, x1, es, max_it),
            "mod. secant": mod_secant(f, x0, delta, es, max_it)}
try:
    root = optimize.newton(f, runs["newton"][-1], fprime=df, tol=1e-14, maxiter=200)
except Exception:
    root = np.nan
print(f"\\nreference root (scipy.optimize.newton) = {root:.14f}\\n")
show = ${JSON.stringify(show).replace(/"/g, "'")}
for name, xs in runs.items():
    if name not in show: continue
    e = np.abs(np.array(xs) - root)
    p = [np.log(e[k]/e[k-1]) / np.log(e[k-1]/e[k-2]) if k >= 2 and e[k] > 1e-15 and e[k-1] > 1e-15 else np.nan for k in range(len(e))]
    print(f"{name:>12}: {len(xs)-1:2d} iterations -> {xs[-1]:.12f}   estimated order p = {np.nanmean(p[-3:]) if len(p) > 2 else np.nan:.2f}")
`;
  }

  NM.addWeek({
    week: 3, clo: 'CLO 1', title: 'Roots — Open Methods',
    outcome: 'Solve nonlinear equations using open methods (fixed-point iteration, Newton–Raphson and secant), and compare their convergence behavior.',
    lab: 'Lab Activity 3 — Open Methods and Nonlinear Systems (SymPy, fsolve, Excel Goal Seek/Solver)',
    lessons: [
      { id: 'fixedpt', title: 'Fixed-Point Iteration', short: 'Fixed-point', blurb: 'Rewrite f(x) = 0 as x = g(x) and plug the answer back in until it settles — watch the cobweb.',
        defaults: { method: 'fixedpoint', methods: ['fixedpoint'], tol: 1e-6, maxIt: 20, delta: 0.01, dfMode: 'analytic', m: 1 }, presets: pick(['fpgood', 'chapra', 'fpbad', 'cubic', 'sqrt2', 'diode']), View: OpenView, sheet: openSheet, python: openPy },
      { id: 'newton', title: 'Newton–Raphson Method', short: 'Newton', blurb: 'Follow the tangent line to the axis — very fast from a good start, with classic failure cases.',
        defaults: { method: 'newton', methods: ['newton'], tol: 1e-6, maxIt: 20, delta: 0.01, dfMode: 'analytic', m: 1 }, presets: pick(['sqrt2', 'chapra', 'diverge', 'diode', 'cubic', 'cycle', 'multi']), View: OpenView, sheet: openSheet, python: openPy },
      { id: 'secant', title: 'Secant Method', short: 'Secant', blurb: 'Like Newton, but the slope comes from a line through the last two guesses — no derivative needed.',
        defaults: { method: 'secant', methods: ['secant', 'modsecant'], tol: 1e-6, maxIt: 20, delta: 0.01, dfMode: 'analytic', m: 1 }, presets: pick(['cubic', 'chapra', 'diode', 'sqrt2']), View: OpenView, sheet: openSheet, python: openPy },
    ],
  });
})();
