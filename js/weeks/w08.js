/* Week 8 — Numerical Differentiation & Integration (CLO 3)
 * Kept deliberately simple: easy functions, small n, and a side-by-side comparison of
 * LRAM, RRAM, MRAM, Trapezoid and Simpson so students can see which is most accurate. */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Seg, FnIn, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const { idxToCol } = NM.F;
  const XL = (e, r) => NM.F.toExcel(e, { x: r });
  const parse = (s) => String(s).split(/[,\s]+/).filter((v) => v !== '').map(Number).filter(isFinite);
  const pct = (ex, v) => Math.abs((ex - v) / ex) * 100;

  // ---------------------------------------------------------------- finite differences
  const FD = {
    forward: { label: 'Forward', tex: "f'(x)\\approx\\frac{f(x+h)-f(x)}{h}" },
    backward: { label: 'Backward', tex: "f'(x)\\approx\\frac{f(x)-f(x-h)}{h}" },
    central: { label: 'Central', tex: "f'(x)\\approx\\frac{f(x+h)-f(x-h)}{2h}" },
  };
  const DIFFP = [
    { id: 'cube', label: 'f = x³ at x = 2 (exact slope 12)', params: { f: 'x^3', df: '3*x^2', x: 2, h: 0.5 } },
    { id: 'square', label: 'f = x² at x = 3 (exact slope 6)', params: { f: 'x^2', df: '2*x', x: 3, h: 1 } },
    { id: 'exp', label: 'f = eˣ at x = 1', params: { f: 'EXP(x)', df: 'EXP(x)', x: 1, h: 0.2 } },
    { id: 'car', label: 'Car position s = 2t² + t → speed at t = 3 s', params: { f: '2*x^2+x', df: '4*x+1', x: 3, h: 1 } },
  ];
  const diffRows = (p) => { const f = NM.F.compile(p.f); const ex = NM.F.compile(p.df || '0')(p.x); return Array.from({ length: 5 }, (_, k) => { const h = p.h / 2 ** k; const o = { k, h }; Object.keys(FD).forEach((r) => { o[r] = N.fd[r](f, p.x, h); o[r + 'E'] = pct(ex, o[r]); }); return o; }); };
  function DiffView({ p, set, pkey }) {
    const f = NM.F.compile(p.f); const ex = NM.F.compile(p.df || '0')(p.x);
    const rows = useMemo(() => diffRows(p), [pkey]);
    const s = useStepper(rows.length, pkey, { ms: 1000 }); const r = rows[s.k]; const h = r.h, x = p.x;
    const plug = { forward: `\\frac{f(${fmt(x + h, 5)})-f(${fmt(x, 5)})}{${fmt(h, 5)}}=\\frac{${fmt(f(x + h), 6)}-${fmt(f(x), 6)}}{${fmt(h, 5)}}`, backward: `\\frac{f(${fmt(x, 5)})-f(${fmt(x - h, 5)})}{${fmt(h, 5)}}=\\frac{${fmt(f(x), 6)}-${fmt(f(x - h), 6)}}{${fmt(h, 5)}}`, central: `\\frac{f(${fmt(x + h, 5)})-f(${fmt(x - h, 5)})}{2(${fmt(h, 5)})}=\\frac{${fmt(f(x + h), 6)}-${fmt(f(x - h), 6)}}{${fmt(2 * h, 5)}}` }[p.rule];
    const pts = p.rule === 'forward' ? [[x, f(x)], [x + h, f(x + h)]] : p.rule === 'backward' ? [[x - h, f(x - h)], [x, f(x)]] : [[x - h, f(x - h)], [x + h, f(x + h)]];
    const span = Math.max(p.h * 1.6, 0.3);
    return html`<${Two} left=${html`
      <${Panel} title="The function">
        <${FnIn} label="f(x)" value=${p.f} onChange=${(v) => set({ f: v })} texPrefix="f(x)=" />
        <${FnIn} label="exact f′(x) (to measure the error)" value=${p.df || '0*x'} onChange=${(v) => set({ df: v })} />
        <div class="grid-ctl mt-2"><${NumIn} label="at x =" value=${p.x} onChange=${(v) => set({ x: v })} /><${NumIn} label="step h" value=${p.h} onChange=${(v) => v > 0 && set({ h: v })} /></div><//>
      <${Panel} title="Slope between two nearby points" right=${html`<${Seg} small value=${p.rule} options=${Object.entries(FD).map(([k, v]) => [k, v.label])} onChange=${(v) => set({ rule: v })} />`}><div class="eqs">
        <${Tex} block tex=${FD[p.rule].tex} /><${Tex} block tex=${plug + '=' + fmt(r[p.rule], 7)} /></div>
        <div class="stats">${Object.keys(FD).map((k) => html`<${Stat} key=${k} label=${FD[k].label + ' error'} value=${fmt(r[k + 'E'], 4) + ' %'} tone=${k === 'central' ? 'good' : ''} />`)}</div><//>
      <${Callout} kind="tip" title="Which one is best?">Central uses one point on <b>each side</b>, so its mistakes cancel. Halve h → forward and backward errors get about <b>2×</b> smaller, central gets about <b>4×</b> smaller.<//>
    `} right=${html`
      <${Panel} title=${`${FD[p.rule].label} difference with h = ${fmt(h, 5)}`} right=${html`<div class="stats"><${Stat} label="estimate" value=${fmt(r[p.rule], 7)} /><${Stat} label="exact" value=${fmt(ex, 7)} /></div>`}>
        <${Player} s=${s} label="halve h" />
        <${Plot} x=${[x - span, x + span]} h=${310} xLabel="x" yLabel="f(x)" legend=${[{ label: 'f(x)', color: 'var(--s1)' }, { label: 'exact tangent', color: 'var(--s3)', dash: true }, { label: 'our slope', color: 'var(--s2)' }]}
          layers=${[{ type: 'fn', f, color: 'var(--s1)', w: 3 }, { type: 'fn', f: (t) => f(x) + ex * (t - x), color: 'var(--s3)', w: 1.8, dash: true, noAuto: true },
            { type: 'fn', f: (t) => pts[0][1] + r[p.rule] * (t - pts[0][0]), color: 'var(--s2)', w: 2.5, noAuto: true }, { type: 'pts', pts, color: 'var(--s2)', r: 6 }, { type: 'pts', pts: [[x, f(x)]], color: 'var(--s3)', r: 5, hollow: true }]} />
      <//>
      <${Panel} title="Compare all three as h gets smaller (error %)"><${Table} hi=${s.k} onRow=${s.setK} rows=${rows} maxH=${230} cols=${[{ k: 'h', label: 'h', dp: 5 }, { k: 'forward', label: 'forward', dp: 6 }, { k: 'forwardE', label: 'error %', dp: 4 }, { k: 'backward', label: 'backward', dp: 6 }, { k: 'backwardE', label: 'error %', dp: 4 }, { k: 'central', label: 'central', dp: 6 }, { k: 'centralE', label: 'error %', dp: 4 }]} /><//>`} />`;
  }
  function diffSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', `Forward, backward and central differences of f(x) = ${p.f}`);
    const R = S.params(2, [['x', p.x, 'x'], ['first h', p.h, 'h'], ['exact f′(x)', p.df ? '=' + XL(p.df, '$B$3') : 0, 'ex']]);
    const fx = (a) => XL(p.f, a);
    S.hdr(6, 0, ['k', 'h', 'f(x − h)', 'f(x)', 'f(x + h)', 'forward', 'backward', 'central', 'error fwd %', 'error bwd %', 'error cen %']);
    for (let k = 0; k < 5; k++) {
      const r = 8 + k;
      S.row(r - 1, 0, [k, k === 0 ? '=' + R.h : `=B${r - 1}/2`, '=' + fx(`(${R.x}-B${r})`), '=' + fx(R.x), '=' + fx(`(${R.x}+B${r})`), `=(E${r}-D${r})/B${r}`, `=(D${r}-C${r})/B${r}`, `=(E${r}-C${r})/(2*B${r})`,
        `=ABS((${R.ex}-F${r})/${R.ex})*100`, `=ABS((${R.ex}-G${r})/${R.ex})*100`, `=ABS((${R.ex}-H${r})/${R.ex})*100`]);
    }
    S.note('Each row halves h. Watch the error columns: forward and backward halve, central drops to about one quarter.');
    return S.build();
  }
  function diffPy(p) {
    return `# Forward, backward and central differences
import numpy as np

${NM.pyFn('f', p.f)}
${NM.pyFn('df', p.df || '0*x')}
x, h = ${p.x}, ${p.h}
exact = df(x)
print(f"exact f'({x}) = {exact:.6f}")
print(f"{'h':>8} {'forward':>12} {'backward':>12} {'central':>12}")
for k in range(5):
    fwd = (f(x + h) - f(x)) / h
    bwd = (f(x) - f(x - h)) / h
    cen = (f(x + h) - f(x - h)) / (2*h)
    print(f"{h:8.4f} {fwd:12.6f} {bwd:12.6f} {cen:12.6f}")
    h /= 2
`;
  }

  // ---------------------------------------------------------------- integration: rectangles, trapezoid, Simpson
  const RULES = { lram: 'Left rectangles (LRAM)', rram: 'Right rectangles (RRAM)', mram: 'Midpoint rectangles (MRAM)', trap: 'Trapezoid', simp13: "Simpson's 1/3" };
  const SHORT = { lram: 'LRAM', rram: 'RRAM', mram: 'MRAM', trap: 'Trapezoid', simp13: 'Simpson' };
  const ALL = ['lram', 'rram', 'mram', 'trap', 'simp13'];
  const RTEX = {
    lram: 'I\\approx h\\,\\big[f(x_0)+f(x_1)+\\dots+f(x_{n-1})\\big]\\quad\\text{(left edge of each strip)}',
    rram: 'I\\approx h\\,\\big[f(x_1)+f(x_2)+\\dots+f(x_n)\\big]\\quad\\text{(right edge of each strip)}',
    mram: 'I\\approx h\\,\\big[f(m_1)+f(m_2)+\\dots+f(m_n)\\big]\\quad\\text{(middle of each strip)}',
    trap: 'I\\approx\\frac h2\\,\\big[f_0+2f_1+2f_2+\\dots+2f_{n-1}+f_n\\big]',
    simp13: 'I\\approx\\frac h3\\,\\big[f_0+4f_1+2f_2+4f_3+\\dots+4f_{n-1}+f_n\\big]\\quad(n\\text{ even})',
  };
  const NS = [2, 4, 8, 16];
  const exactOf = (p, f) => (p.exact !== '' && p.exact !== undefined && isFinite(Number(p.exact)) ? Number(p.exact) : N.quad(f, p.a, p.b, 20000, 'simp13'));
  const RECT = ['lram', 'rram', 'mram'];
  const listOf = (p) => ((p.rules || []).includes('lram') ? RECT : ALL);
  const compareAt = (f, p, n, ex, list = ALL) => list.map((rule) => { const I = N.quad(f, p.a, p.b, n, rule); const e = isFinite(I) ? pct(ex, I) : NaN; return { rule, name: RULES[rule], I, err: e < 1e-6 ? 0 : e }; });
  const bestOf = (rows) => rows.filter((r) => isFinite(r.err)).reduce((m, r) => (r.err < m.err ? r : m));
  const INTP = [
    { id: 'sq', label: '∫₀² x² dx  (exact 8/3 = 2.6667)', params: { f: 'x^2', a: 0, b: 2, exact: 2.666666666667 } },
    { id: 'inv', label: '∫₁³ 1/x dx  (exact ln 3 = 1.0986)', params: { f: '1/x', a: 1, b: 3, exact: 1.098612289 } },
    { id: 'sin', label: '∫₀^π sin x dx  (exact 2)', params: { f: 'SIN(x)', a: 0, b: 3.141592654, exact: 2 } },
    { id: 'car', label: 'Distance from speed v = 3t² + 2 over 0–4 s (exact 72 m)', params: { f: '3*x^2+2', a: 0, b: 4, exact: 72 } },
  ];
  function stripShapes(f, p, n, rule) {
    const h = (p.b - p.a) / n; const out = []; const st = { color: 'var(--s2)', w: 1.2, fill: 'var(--s2)', fillOpacity: 0.2, closed: true };
    if (rule === 'simp13') {
      if (n % 2) return out;
      for (let i = 0; i < n; i += 2) {
        const xs = [0, 1, 2].map((k) => p.a + (i + k) * h), ys = xs.map(f); const P = (t) => ys.reduce((acc, yk, k) => acc + yk * N.lagrangeL(xs, k, t), 0);
        out.push({ type: 'path', ...st, pts: [[xs[0], 0], ...Array.from({ length: 31 }, (_, k) => { const t = xs[0] + ((xs[2] - xs[0]) * k) / 30; return [t, P(t)]; }), [xs[2], 0]] });
      }
      return out;
    }
    for (let i = 0; i < n; i++) {
      const x0 = p.a + i * h, x1 = x0 + h;
      if (rule === 'trap') out.push({ type: 'path', ...st, pts: [[x0, 0], [x0, f(x0)], [x1, f(x1)], [x1, 0]] });
      else { const hh = f(rule === 'lram' ? x0 : rule === 'rram' ? x1 : x0 + h / 2); out.push({ type: 'path', ...st, pts: [[x0, 0], [x0, hh], [x1, hh], [x1, 0]] }); if (rule === 'mram') out.push({ type: 'pts', pts: [[x0 + h / 2, hh]], color: 'var(--s5)', r: 4 }); }
    }
    return out;
  }
  function QuadView({ p, set, pkey }) {
    const f = NM.F.compile(p.f); const ex = exactOf(p, f); const rules = p.rules || ALL; const isRect = rules.includes('lram');
    const s = useStepper(NS.length, pkey, { ms: 1100 }); const n = NS[s.k]; const h = (p.b - p.a) / n;
    const list = listOf(p); const cmp = compareAt(f, p, n, ex, list); const best = bestOf(cmp); const mine = cmp.find((r) => r.rule === p.rule);
    const grid = useMemo(() => NS.map((k) => ({ n: k, ...Object.fromEntries(compareAt(f, p, k, ex, list).map((r) => [r.rule, r.err])) })), [pkey]);
    const pad = (p.b - p.a) * 0.06;
        return html`<${Two} left=${html`
      <${Panel} title="The integral"><${FnIn} label="f(x)" value=${p.f} onChange=${(v) => set({ f: v })} texPrefix="f(x)=" />
        <div class="grid-ctl mt-2"><${NumIn} label="from a =" value=${p.a} onChange=${(v) => set({ a: v })} /><${NumIn} label="to b =" value=${p.b} onChange=${(v) => set({ b: v })} /><${NumIn} label="exact value" value=${Number(p.exact)} onChange=${(v) => set({ exact: v })} /></div>
        <div class="eqs"><${Tex} block tex=${`I=\\int_{${fmt(p.a, 5)}}^{${fmt(p.b, 5)}}${NM.F.toTex(p.f)}\\,dx,\\qquad h=\\frac{b-a}{n}`} /></div><//>
      <${Panel} title="Method" right=${html`<${Seg} small value=${p.rule} options=${rules.map((r) => [r, SHORT[r]])} onChange=${(v) => set({ rule: v })} />`}>
        <div class="eqs"><${Tex} block tex=${RTEX[p.rule]} /></div>
        <div class="stats"><${Stat} label=${SHORT[p.rule] + ' with n = ' + n} value=${fmt(mine.I, 7)} /><${Stat} label="exact" value=${fmt(ex, 7)} /><${Stat} label="error" value=${fmt(mine.err, 4) + ' %'} tone=${mine.rule === best.rule ? 'good' : ''} /></div><//>
      <${Panel} title=${`Compare ${isRect ? 'LRAM, RRAM and MRAM' : 'all five methods'} with n = ${n} strips`}>
        <${Table} hi=${list.indexOf(best.rule)} rows=${cmp} cols=${[{ k: 'name', label: 'method' }, { k: 'I', label: 'estimate', dp: 7 }, { k: 'err', label: 'error %', dp: 4 }, { label: '', f: (r) => (r.rule === best.rule ? '★ most accurate' : r.rule === p.rule ? '← selected' : '') }]} /><//>
      <${Callout} kind="tip" title=${isRect ? 'Left, right or middle?' : 'Why is Simpson so good?'}>${isRect ? 'When the curve goes up, left rectangles sit below it (too small) and right rectangles stick out above it (too big). The midpoint rectangle is too big on one half of the strip and too small on the other half — the two mistakes almost cancel, so MRAM wins.' : 'Rectangles use flat tops, trapezoids use straight slanted tops, and Simpson uses curved (parabola) tops that bend with the function. It needs an even number of strips, and it is exact for x² and x³.'}<//>
    `} right=${html`
      <${Panel} title=${`${RULES[p.rule]} — ${n} strips, h = ${fmt(h, 5)}`}>
        <${Player} s=${s} label="strips" />
        <${Plot} x=${[p.a - pad, p.b + pad]} h=${320} xLabel="x" yLabel="f(x)" layers=${[...stripShapes(f, p, n, p.rule), { type: 'fn', f, color: 'var(--s1)', w: 3 }, { type: 'pts', pts: Array.from({ length: n + 1 }, (_, i) => [p.a + i * h, f(p.a + i * h)]).filter(() => n <= 16 && p.rule !== 'mram'), color: 'var(--s2)', r: 3.5 }]} />
      <//>
      <${Panel} title="Error % of every method as the strips double"><${Table} hi=${s.k} onRow=${s.setK} rows=${grid} cols=${[{ k: 'n', label: 'n' }, ...list.map((r) => ({ k: r, label: SHORT[r], dp: 4 }))]} />
        <p class="muted" style=${{ margin: '.4rem 0 0', fontSize: '.85rem' }}>${isRect ? 'Double n → LRAM and RRAM errors get about 2× smaller, MRAM about 4× smaller.' : 'Double n → LRAM and RRAM errors get about 2× smaller, MRAM and Trapezoid about 4× smaller, Simpson about 16× smaller.'}</p><//>`} />`;
  }
  function quadSheet(p) {
    const S = new SheetBuilder(); const rules = p.rules || ALL; const full = rules.includes('simp13');
    let n = Math.min(Math.max(2, Math.round(p.n || 4)), 40); if (full && n % 2) n++;
    S.title_('A1', `${full ? 'Trapezoid & Simpson vs rectangles' : 'Left, right and midpoint rectangles'}: ∫ ${p.f} dx`);
    const R = S.params(2, [['a', p.a, 'a'], ['b', p.b, 'b'], ['n (strips)', n, 'n'], ['h = (b − a)/n', '=(B4-B3)/B5', 'h']]);
    S.hdr(7, 0, ['i', 'xᵢ', 'f(xᵢ)', 'midpoint mᵢ', 'f(mᵢ)', ...(full ? ['trap weight', 'Simpson weight'] : [])]);
    const r0 = 9, rN = 9 + n;
    for (let i = 0; i <= n; i++) {
      const r = r0 + i, last = i === n;
      S.row(r - 1, 0, [i, `=${R.a}+A${r}*${R.h}`, '=' + XL(p.f, 'B' + r), last ? '' : `=B${r}+${R.h}/2`, last ? '' : '=' + XL(p.f, 'D' + r), ...(full ? [i === 0 || last ? 1 : 2, i === 0 || last ? 1 : i % 2 ? 4 : 2] : [])]);
    }
    const C = `C${r0}:C${rN}`;
    const res = [['lram', 'LRAM = h·(f₀ + … + fₙ₋₁)', `=${R.h}*(SUM(${C})-C${rN})`], ['rram', 'RRAM = h·(f₁ + … + fₙ)', `=${R.h}*(SUM(${C})-C${r0})`], ['mram', 'MRAM = h·(f(m₁) + … + f(mₙ))', `=${R.h}*SUM(E${r0}:E${rN - 1})`],
      ...(full ? [['trap', 'Trapezoid = h/2·Σ weight·f', `=${R.h}/2*SUMPRODUCT(${C},F${r0}:F${rN})`], ['simp13', 'Simpson = h/3·Σ weight·f', `=${R.h}/3*SUMPRODUCT(${C},G${r0}:G${rN})`]] : [])];
    const t = rN + 2; S.hdr(t - 1, 0, ['method', 'estimate', 'error %', 'how']);
    S.label('F' + t, 'exact'); S.input('G' + t, Number(p.exact)); const EX = `$G$${t}`;
    res.forEach(([rule, label, fml], i) => { const r = t + 1 + i; S.label('A' + r, SHORT[rule]); S.label('D' + r, label); S.out('B' + r, fml); S.set('C' + r, `=ABS((${EX}-B${r})/${EX})*100`); });
    const e0 = t + 1, e1 = t + res.length;
    S.label('A' + (e1 + 2), 'most accurate'); S.out('B' + (e1 + 2), `=INDEX(A${e0}:A${e1},MATCH(MIN(C${e0}:C${e1}),C${e0}:C${e1},0))`);
    S.note('Change f(x), a or b and every method updates. (The number of rows is fixed at n = ' + n + (full ? '; Simpson needs n even' : '') + '.)');
    S.note(full ? 'Trapezoid weights 1, 2, 2, …, 2, 1.  Simpson weights 1, 4, 2, 4, …, 4, 1.' : 'LRAM skips the last height, RRAM skips the first, MRAM uses the heights in the middle of each strip.');
    return S.build();
  }
  function quadPy(p) {
    return `# Compare LRAM, RRAM, MRAM, Trapezoid and Simpson's 1/3
import numpy as np

${NM.pyFn('f', p.f)}
a, b = ${p.a}, ${p.b}
exact = ${Number(p.exact)}

def integrate(f, a, b, n, rule):
    h = (b - a) / n
    x = a + h * np.arange(n + 1)        # strip edges x0 ... xn
    y = f(x)
    if rule == "LRAM":      return h * y[:-1].sum()             # left edges
    if rule == "RRAM":      return h * y[1:].sum()              # right edges
    if rule == "MRAM":      return h * f(x[:-1] + h/2).sum()    # middles
    if rule == "Trapezoid": return h/2 * (y[0] + 2*y[1:-1].sum() + y[-1])
    if rule == "Simpson":   return h/3 * (y[0] + 4*y[1:-1:2].sum() + 2*y[2:-1:2].sum() + y[-1])

rules = ["LRAM", "RRAM", "MRAM", "Trapezoid", "Simpson"]
for n in (2, 4, 8, 16):
    print(f"n = {n}")
    for r in rules:
        I = integrate(f, a, b, n, r)
        print(f"   {r:10s} {I:12.6f}   error = {abs((exact - I)/exact)*100:9.4f} %")
`;
  }

  // ---------------------------------------------------------------- integrating measured data
  const DATAP = [
    { id: 'car', label: 'Car speed every second → distance', params: { xs: '0, 1, 2, 3, 4, 5', ys: '0, 4, 8, 10, 10, 6', xn: 't (s)', yn: 'v (m/s)', qn: 'distance (m)' } },
    { id: 'power', label: 'Solar panel power every hour → energy', params: { xs: '0, 1, 2, 3, 4, 5, 6', ys: '0, 2, 3, 4, 3, 1, 0', xn: 't (h)', yn: 'P (kW)', qn: 'energy (kWh)' } },
    { id: 'uneven', label: 'Unequal spacing (trapezoid still works)', params: { xs: '0, 1, 3, 4', ys: '2, 4, 8, 6', xn: 'x', yn: 'y', qn: 'area' } },
  ];
  const dataOf = (p) => { const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); x.length = y.length = n; return { x, y, n }; };
  const simpData = (x, y) => { const n = x.length - 1; const h = x[1] - x[0]; const even = x.every((v, i) => !i || Math.abs(v - x[i - 1] - h) < 1e-9 * (1 + Math.abs(h))); if (!even || n % 2 || n < 2) return NaN; return (h / 3) * y.reduce((s, v, i) => s + (i === 0 || i === n ? 1 : i % 2 ? 4 : 2) * v, 0); };
  function DataQuadView({ p, set, pkey }) {
    const { x, y, n } = dataOf(p);
    const cum = N.cumTrap(x, y); const T = cum[n - 1]; const simp = simpData(x, y);
    const s = useStepper(n, pkey, { ms: 600 }); const k = s.k;
    return html`<${Two} left=${html`
      <${Panel} title="The measurements"><label class="field"><span class="field-l">${p.xn}</span><input class="inp mono" value=${p.xs} onChange=${(e) => set({ xs: e.target.value })} /></label>
        <label class="field mt-1"><span class="field-l">${p.yn}</span><input class="inp mono" value=${p.ys} onChange=${(e) => set({ ys: e.target.value })} /></label><//>
      <${Panel} title="One trapezoid between each pair of readings"><div class="eqs"><${Tex} block tex="\\text{area}=\\text{width}\\times\\frac{\\text{left height}+\\text{right height}}{2}=(x_i-x_{i-1})\\,\\frac{y_{i-1}+y_i}{2}" /></div>
        <div class="stats"><${Stat} label=${'total ' + p.qn} value=${fmt(T, 6)} tone="good" /><${Stat} label="Simpson's 1/3 check" value=${isFinite(simp) ? fmt(simp, 6) : 'needs equal steps & even strips'} /></div><//>
      <${Callout} kind="tip" title="Rate × time = amount">Speed × time = distance, power × time = energy. When the rate keeps changing, add up the small trapezoids. Unequal spacing is fine — each trapezoid just uses its own width.<//>
    `} right=${html`
      <${Panel} title=${'Adding up the ' + p.qn + ' one trapezoid at a time'} right=${html`<div class="stats"><${Stat} label=${'total so far (up to ' + fmt(x[k], 4) + ')'} value=${fmt(cum[k], 6)} /></div>`}>
        <${Player} s=${s} label="reading" />
        <${Plot} x=${[x[0], x[n - 1]]} h=${300} xLabel=${p.xn} yLabel=${p.yn} layers=${[...x.slice(1, k + 1).map((xi, i) => ({ type: 'path', pts: [[x[i], 0], [x[i], y[i]], [xi, y[i + 1]], [xi, 0]], closed: true, color: 'var(--s2)', w: 1, fill: 'var(--s2)', fillOpacity: 0.25 })), { type: 'path', pts: x.map((xi, i) => [xi, y[i]]), color: 'var(--s1)', w: 2.5 }, { type: 'pts', pts: x.map((xi, i) => [xi, y[i]]), color: 'var(--s1)', r: 4.5 }]} />
      <//>
      <${Panel} title="Table"><${Table} hi=${k} onRow=${s.setK} maxH=${230} rows=${x.map((xi, i) => ({ x: xi, y: y[i], seg: i ? ((xi - x[i - 1]) * (y[i] + y[i - 1])) / 2 : 0, cum: cum[i] }))} cols=${[{ k: 'x', label: p.xn }, { k: 'y', label: p.yn }, { k: 'seg', label: 'trapezoid area', dp: 6 }, { k: 'cum', label: 'running total', dp: 6 }]} /><//>`} />`;
  }
  function dataQuadSheet(p) {
    const { x, y, n } = dataOf(p); const S = new SheetBuilder();
    S.title_('A1', 'Trapezoids on measured data — ' + p.qn);
    S.hdr(2, 0, ['i', p.xn, p.yn, 'width', 'trapezoid area', 'running total']);
    for (let i = 0; i < n; i++) { const r = 4 + i; S.row(3 + i, 0, [i, x[i], y[i], i ? `=B${r}-B${r - 1}` : '', i ? `=D${r}*(C${r - 1}+C${r})/2` : 0, i ? `=F${r - 1}+E${r}` : 0], (c) => (c === 1 || c === 2 ? { cls: 'input' } : {})); }
    const r = 5 + n; S.label('A' + r, 'total ' + p.qn); S.out('F' + r, `=SUM(E4:E${3 + n})`);
    S.note('Each trapezoid = width × (average of the two heights). The running total grows row by row.');
    return S.build();
  }
  function dataQuadPy(p) {
    return `# Area under measured data with trapezoids
import numpy as np

x = np.array([${p.xs}], dtype=float)   # ${p.xn}
y = np.array([${p.ys}], dtype=float)   # ${p.yn}

total = 0.0
for i in range(1, len(x)):
    area = (x[i] - x[i-1]) * (y[i-1] + y[i]) / 2
    total += area
    print(f"trapezoid {i}: area = {area:.4f}   running total = {total:.4f}")
print("total ${p.qn} =", total)
print("check with numpy:", np.trapezoid(y, x) if hasattr(np, "trapezoid") else np.trapz(y, x))
`;
  }

  NM.w08 = { RULES, SHORT, ALL, RECT, listOf, exactOf, compareAt, bestOf, NS };
  NM.addWeek({
    week: 8, clo: 'CLO 3', title: 'Numerical Differentiation & Integration',
    outcome: 'Estimate slopes with finite differences, and areas with rectangle methods (LRAM, RRAM, MRAM), the trapezoid rule and Simpson’s rule — and decide which is most accurate.',
    lab: 'Lab Activity 7 — Differentiation and Integration of Accelerometer and Power Data',
    lessons: [
      { id: 'diff', title: 'Numerical Differentiation (Forward, Backward, Central)', short: 'Differentiation', blurb: 'Slope from two nearby points; central is the most accurate.', defaults: { rule: 'central' }, presets: DIFFP, View: DiffView, sheet: diffSheet, python: diffPy },
      { id: 'rect', title: 'Rectangle Methods: LRAM, RRAM, MRAM', short: 'Rectangles', blurb: 'Left, right and midpoint rectangles under a curve — which one is closest?', defaults: { rule: 'lram', rules: ['lram', 'rram', 'mram'], n: 4 }, presets: INTP, View: QuadView, sheet: quadSheet, python: quadPy },
      { id: 'quad', title: 'Trapezoid & Simpson’s Rule — Which Is Most Accurate?', short: 'Trapezoid & Simpson', blurb: 'Slanted and curved tops; compare all five methods side by side.', defaults: { rule: 'simp13', rules: ['trap', 'simp13'], n: 4 }, presets: INTP, View: QuadView, sheet: quadSheet, python: quadPy },
      { id: 'qdata', title: 'Integrating Measured Data', short: 'Measured data', blurb: 'Distance from speed readings, energy from power readings — add up trapezoids.', defaults: {}, presets: DATAP, View: DataQuadView, sheet: dataQuadSheet, python: dataQuadPy },
    ],
  });
})();
