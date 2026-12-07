/* Week 8 — Numerical Differentiation & Integration (CLO 3) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, Check, FnIn, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const XL = (e, r) => NM.F.toExcel(e, { x: r });
  const parse = (s) => String(s).split(/[,\s]+/).map(Number).filter(isFinite);

  // ---------------------------------------------------------------- finite differences
  const FD = {
    forward: { label: 'Forward O(h)', tex: "f'(x)\\approx\\frac{f(x+h)-f(x)}{h}", ord: 1, xl: (f, x, h) => `(${f(`(${x}+${h})`)}-(${f(x)}))/${h}` },
    backward: { label: 'Backward O(h)', tex: "f'(x)\\approx\\frac{f(x)-f(x-h)}{h}", ord: 1, xl: (f, x, h) => `(${f(x)}-(${f(`(${x}-${h})`)}))/${h}` },
    central: { label: 'Central O(h²)', tex: "f'(x)\\approx\\frac{f(x+h)-f(x-h)}{2h}", ord: 2, xl: (f, x, h) => `(${f(`(${x}+${h})`)}-(${f(`(${x}-${h})`)}))/(2*${h})` },
    forward2: { label: 'Forward O(h²)', tex: "f'(x)\\approx\\frac{-f(x+2h)+4f(x+h)-3f(x)}{2h}", ord: 2 },
    central4: { label: 'Central O(h⁴)', tex: "f'(x)\\approx\\frac{-f(x+2h)+8f(x+h)-8f(x-h)+f(x-2h)}{12h}", ord: 4 },
    second: { label: "Central 2nd deriv. f''", tex: "f''(x)\\approx\\frac{f(x+h)-2f(x)+f(x-h)}{h^2}", ord: 2 },
  };
  function DiffView({ p, set, pkey }) {
    const f = NM.F.compile(p.f); const g = FD[p.rule];
    const exact = p.rule === 'second' ? (f(p.x + 1e-4) - 2 * f(p.x) + f(p.x - 1e-4)) / 1e-8 : N.fd.central4(f, p.x, 1e-3);
    const ex = p.df ? NM.F.compile(p.df)(p.x) : exact;
    const hs = Array.from({ length: 8 }, (_, i) => p.h / 2 ** i);
    const rows = hs.map((h, i) => { const D = N.fd[p.rule](f, p.x, h); return { i, h, D, et: Math.abs((ex - D) / ex) * 100, rich: i ? (4 * D - N.fd[p.rule](f, p.x, hs[i - 1])) / 3 : NaN }; });
    rows.forEach((r) => (r.richErr = Math.abs((ex - r.rich) / ex) * 100));
    const s = useStepper(rows.length, pkey, { ms: 900 }); const r = rows[s.k];
    const sweep = useMemo(() => { const out = {}; ['forward', 'central', 'central4'].forEach((k) => { out[k] = []; for (let e = -1; e >= -14; e -= 0.25) { const h = 10 ** e; out[k].push([h, Math.max(1e-17, Math.abs(N.fd[k](f, p.x, h) - ex))]); } }); return out; }, [pkey]);
    // noisy data
    const rand = N.seededRandom(7); const dt = p.dt; const ts = Array.from({ length: Math.round(2 * Math.PI / dt) + 1 }, (_, i) => i * dt);
    const ys = ts.map((t) => Math.sin(t) + p.noise * N.gaussNoise(rand)); const dy = ts.map((t, i) => (i === 0 || i === ts.length - 1 ? NaN : (ys[i + 1] - ys[i - 1]) / (2 * dt)));
    const xr = [p.x - Math.max(p.h * 2.5, 0.2), p.x + Math.max(p.h * 2.5, 0.2)];
    const isSecond = p.rule === 'second';
    return html`<${Two} left=${html`
      <${Panel} title="Function & formula">
        <${FnIn} label="f(x)" value=${p.f} onChange=${(v) => set({ f: v })} texPrefix="f(x)=" />
        <${FnIn} label="exact f′(x) (optional)" value=${p.df || '0*x'} onChange=${(v) => set({ df: v === '0*x' ? '' : v })} />
        <div class="grid-ctl mt-2"><${NumIn} label="at x =" value=${p.x} onChange=${(v) => set({ x: v })} /><${NumIn} label="starting h" value=${p.h} onChange=${(v) => v > 0 && set({ h: v })} /></div>
        <div class="mt-2"><${Sel} label="Formula" value=${p.rule} options=${Object.entries(FD).map(([k, v]) => [k, v.label])} onChange=${(v) => set({ rule: v })} /></div>
        <div class="eqs"><${Tex} block tex=${g.tex} /><${Tex} block tex="D_{better}=\\frac{4D(h/2)-D(h)}{3}\\quad(\\text{Richardson, }O(h^2)\\to O(h^4))" /></div><//>
      <${Callout} kind="warn" title="Truncation vs round-off">Shrinking h reduces truncation error (∝ hⁿ) but amplifies round-off (∝ ε/h). The log–log plot shows the optimum h ≈ 10⁻⁵…10⁻⁸ — smaller is not always better!<//>
      <${Panel} title="Noisy sampled data: sin t + noise">
        <${Slider} label="noise σ" value=${p.noise} min=${0} max=${0.1} step=${0.002} onChange=${(v) => set({ noise: v })} dp=${3} />
        <${Slider} label="sample spacing Δt" value=${p.dt} min=${0.01} max=${0.5} step=${0.01} onChange=${(v) => set({ dt: v })} dp=${2} />
        <p class="muted" style=${{ fontSize: '.84rem' }}>Differentiation amplifies noise by ~σ/Δt: smaller spacing makes it worse. Smooth (fit/filter) first.</p><//>
    `} right=${html`
      <${Panel} title=${isSecond ? 'Shrinking h' : 'Shrinking h: secant → tangent'} right=${html`<div class="stats"><${Stat} label="h" value=${fmt(r.h, 4)} /><${Stat} label="estimate" value=${fmt(r.D, 9)} /><${Stat} label="exact" value=${fmt(ex, 9)} /><${Stat} label="εt %" value=${fmt(r.et, 3)} /></div>`}>
        <${Player} s=${s} label="h halving" />
        <${Plot} x=${xr} h=${300} xLabel="x" yLabel="f(x)" layers=${[{ type: 'fn', f, color: 'var(--s1)', w: 3 },
          { type: 'fn', f: (t) => f(p.x) + ex * (t - p.x), color: 'var(--s3)', w: 1.8, dash: true, noAuto: true },
          ...(!isSecond ? [{ type: 'fn', f: (t) => f(p.x) + r.D * (t - p.x), color: 'var(--s2)', w: 2.5, noAuto: true }] : []),
          { type: 'pts', pts: [p.rule === 'backward' ? [p.x - r.h, f(p.x - r.h)] : [p.x + r.h, f(p.x + r.h)], ...(p.rule.startsWith('central') || isSecond ? [[p.x - r.h, f(p.x - r.h)]] : []), [p.x, f(p.x)]], color: 'var(--s2)', r: 6 }]}
          legend=${[{ label: 'f', color: 'var(--s1)' }, { label: 'exact tangent', color: 'var(--s3)', dash: true }, { label: 'finite-difference slope', color: 'var(--s2)' }]} />
      <//>
      <div class="cols2">
        <${Panel} title="|error| vs h (log–log) — slope = order"><${Plot} x=${[1e-14, 0.1]} y=${[1e-17, 1]} logX logY h=${250} xLabel="h" yLabel="|error|" legend=${[{ label: 'forward O(h)', color: 'var(--s1)' }, { label: 'central O(h²)', color: 'var(--s2)' }, { label: 'central O(h⁴)', color: 'var(--s3)' }]}
          layers=${[{ type: 'path', pts: sweep.forward, color: 'var(--s1)', w: 2.2 }, { type: 'path', pts: sweep.central, color: 'var(--s2)', w: 2.2 }, { type: 'path', pts: sweep.central4, color: 'var(--s3)', w: 2.2 }]} /><//>
        <${Panel} title="Noisy data and its central-difference derivative"><${Plot} x=${[0, 2 * Math.PI]} y=${[-3, 3]} h=${250} xLabel="t" legend=${[{ label: 'data', color: 'var(--s1)' }, { label: 'numerical dy/dt', color: 'var(--s2)' }, { label: 'exact cos t', color: 'var(--muted)', dash: true }]}
          layers=${[{ type: 'path', pts: ts.map((t, i) => [t, ys[i]]), color: 'var(--s1)', w: 1.5 }, { type: 'path', pts: ts.map((t, i) => [t, dy[i]]), color: 'var(--s2)', w: 1.8 }, { type: 'fn', f: Math.cos, color: 'var(--muted)', dash: true }]} /><//>
      </div>
      <${Panel} title="Step-halving table with Richardson extrapolation"><${Table} hi=${s.k} onRow=${s.setK} rows=${rows} maxH=${220} cols=${[{ k: 'h', label: 'h' }, { k: 'D', label: 'D(h)', dp: 10 }, { k: 'et', label: 'εt %' }, { k: 'rich', label: '(4D(h)−D(2h))/3', dp: 12 }, { k: 'richErr', label: 'εt % Richardson' }]} /><//>`} />`;
  }
  function diffSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', `Finite differences of f(x) = ${p.f}`);
    const R = S.params(2, [['x', p.x, 'x'], ['h₀', p.h, 'h'], ['exact f′(x)', p.df ? '=' + NM.F.toExcel(p.df, { x: '$B$3' }) : fmt(N.fd.central4(NM.F.compile(p.f), p.x, 1e-3), 12), 'ex']]);
    const fx = (r) => XL(p.f, r);
    S.hdr(6, 0, ['k', 'h = h₀/2ᵏ', 'forward', 'backward', 'central', 'εt fwd %', 'εt cen %', 'Richardson (central)', 'εt Rich %', "f'' central"]);
    for (let k = 0; k < 10; k++) {
      const r = 8 + k, h = 'B' + r;
      S.row(r - 1, 0, [k, k === 0 ? '=' + R.h : `=B${r - 1}/2`, '=' + FD.forward.xl(fx, R.x, h), '=' + FD.backward.xl(fx, R.x, h), '=' + FD.central.xl(fx, R.x, h),
        `=ABS((${R.ex}-C${r})/${R.ex})*100`, `=ABS((${R.ex}-E${r})/${R.ex})*100`, k === 0 ? '' : `=(4*E${r}-E${r - 1})/3`, k === 0 ? '' : `=ABS((${R.ex}-H${r})/${R.ex})*100`, `=(${fx(`(${R.x}+${h})`)}-2*(${fx(R.x)})+(${fx(`(${R.x}-${h})`)}))/${h}^2`]);
    }
    S.note('Each halving of h cuts the forward error ≈ ×½ (O(h)) and the central error ≈ ×¼ (O(h²)); Richardson removes the h² term.');
    return S.build();
  }
  function diffPy(p) {
    return `# Finite-difference derivatives: truncation vs round-off, Richardson, noisy data
import numpy as np
import sympy as sp
import matplotlib.pyplot as plt

x = sp.symbols('x')
f_sym = ${NM.F.toPython(p.f).replace(/np\./g, 'sp.').replace(/sp\.abs/g, 'sp.Abs')}
f = sp.lambdify(x, f_sym, 'numpy')
exact = float(sp.diff(f_sym, x).subs(x, ${p.x}))
x0 = ${p.x}
print(f"exact f'({x0}) = {exact:.12f}  (SymPy)")

fwd = lambda h: (f(x0 + h) - f(x0)) / h
cen = lambda h: (f(x0 + h) - f(x0 - h)) / (2*h)
c4  = lambda h: (-f(x0+2*h) + 8*f(x0+h) - 8*f(x0-h) + f(x0-2*h)) / (12*h)

print(f"{'h':>10} {'forward':>16} {'central':>16} {'Richardson':>16}")
h = ${p.h}
for k in range(8):
    rich = (4*cen(h/2) - cen(h)) / 3
    print(f"{h:10.2e} {fwd(h):16.12f} {cen(h):16.12f} {rich:16.12f}")
    h /= 2

H = np.logspace(-14, -1, 200)
for name, D in (("forward O(h)", fwd), ("central O(h^2)", cen), ("central O(h^4)", c4)):
    plt.loglog(H, [abs(D(h) - exact) + 1e-18 for h in H], label=name)
plt.xlabel("h"); plt.ylabel("|error|"); plt.legend(); plt.grid(alpha=.3, which='both')
plt.title("Truncation error falls, round-off error rises as h -> 0")

# noisy data: np.gradient amplifies noise
t = np.arange(0, 2*np.pi, ${p.dt})
y = np.sin(t) + ${p.noise}*np.random.default_rng(7).standard_normal(t.size)
dy = np.gradient(y, t)
print(f"\\nnoisy data: rms error of dy/dt = {np.sqrt(np.mean((dy - np.cos(t))**2)):.4f}")
plt.figure(); plt.plot(t, y, label="data"); plt.plot(t, dy, label="np.gradient"); plt.plot(t, np.cos(t), 'k--', label="exact")
plt.legend(); plt.grid(alpha=.3); plt.show()
`;
  }

  // ---------------------------------------------------------------- Newton–Cotes
  const RULES = { lram: 'Left rectangle (LRAM)', rram: 'Right rectangle (RRAM)', mram: 'Midpoint (MRAM)', trap: 'Trapezoidal', simp13: "Simpson's 1/3", simp38: "Simpson's 3/8" };
  const RTEX = { lram: 'I\\approx h\\sum_{i=0}^{n-1}f(x_i)', rram: 'I\\approx h\\sum_{i=1}^{n}f(x_i)', mram: 'I\\approx h\\sum_{i=0}^{n-1}f\\!\\left(x_i+\\tfrac h2\\right)', trap: 'I\\approx\\frac h2\\Big[f(x_0)+2\\sum_{i=1}^{n-1}f(x_i)+f(x_n)\\Big],\\ E_t=-\\frac{(b-a)h^2}{12}\\bar f\'\'', simp13: 'I\\approx\\frac h3\\Big[f_0+4\\sum_{odd}f_i+2\\sum_{even}f_i+f_n\\Big],\\ E_t=-\\frac{(b-a)h^4}{180}\\bar f^{(4)}', simp38: 'I\\approx\\frac{3h}8\\big[f_0+3f_1+3f_2+2f_3+\\dots+f_n\\big]' };
  const nOK = (rule, n) => (rule === 'simp13' ? n % 2 === 0 : rule === 'simp38' ? n % 3 === 0 : true);
  function QuadView({ p, set, pkey }) {
    const f = NM.F.compile(p.f); const exact = p.exact !== '' && p.exact !== undefined && isFinite(Number(p.exact)) ? Number(p.exact) : N.quad(f, p.a, p.b, 20000, 'simp13');
    const ns = useMemo(() => { const out = []; for (let n = 1; n <= 64 && out.length < 24; n++) if (nOK(p.rule, n)) out.push(n); return out; }, [p.rule]);
    const s = useStepper(ns.length, pkey, { ms: 800 }); const n = ns[s.k];
    const h = (p.b - p.a) / n; const I = N.quad(f, p.a, p.b, n, p.rule);
    const shapes = [];
    for (let i = 0; i < n; i++) {
      const x0 = p.a + i * h, x1 = x0 + h;
      if (p.rule === 'lram' || p.rule === 'rram' || p.rule === 'mram') { const hh = f(p.rule === 'lram' ? x0 : p.rule === 'rram' ? x1 : x0 + h / 2); shapes.push({ type: 'path', pts: [[x0, 0], [x0, hh], [x1, hh], [x1, 0]], closed: true, color: 'var(--s2)', w: 1.2, fill: 'var(--s2)', fillOpacity: 0.18 }); }
      else if (p.rule === 'trap') shapes.push({ type: 'path', pts: [[x0, 0], [x0, f(x0)], [x1, f(x1)], [x1, 0]], closed: true, color: 'var(--s2)', w: 1.2, fill: 'var(--s2)', fillOpacity: 0.18 });
    }
    if (p.rule === 'simp13' || p.rule === 'simp38') {
      const m = p.rule === 'simp13' ? 2 : 3;
      for (let i = 0; i < n; i += m) {
        const xs = Array.from({ length: m + 1 }, (_, k) => p.a + (i + k) * h), ys = xs.map(f);
        const P = (t) => ys.reduce((acc, yk, k) => acc + yk * N.lagrangeL(xs, k, t), 0);
        const pts = Array.from({ length: 31 }, (_, k) => { const t = xs[0] + ((xs[m] - xs[0]) * k) / 30; return [t, P(t)]; });
        shapes.push({ type: 'path', pts: [[xs[0], 0], ...pts, [xs[m], 0]], closed: true, color: 'var(--s2)', w: 1.2, fill: 'var(--s2)', fillOpacity: 0.18 });
      }
    }
    const errs = useMemo(() => Object.keys(RULES).map((rule) => ({ rule, pts: [1, 2, 3, 4, 6, 8, 12, 16, 24, 32, 48, 64, 96, 128].filter((k) => nOK(rule, k)).map((k) => [k, Math.max(1e-16, Math.abs(N.quad(f, p.a, p.b, k, rule) - exact))]) })), [pkey]);
    const pad = (p.b - p.a) * 0.08;
    return html`<${Two} left=${html`
      <${Panel} title="Integral"><${FnIn} label="f(x)" value=${p.f} onChange=${(v) => set({ f: v })} texPrefix="f(x)=" />
        <div class="grid-ctl mt-2"><${NumIn} label="a" value=${p.a} onChange=${(v) => set({ a: v })} /><${NumIn} label="b" value=${p.b} onChange=${(v) => set({ b: v })} /><${NumIn} label="exact (blank = auto)" value=${p.exact === '' ? NaN : p.exact} onChange=${(v) => set({ exact: v })} /></div>
        <div class="mt-2"><${Sel} label="Rule" value=${p.rule} options=${Object.entries(RULES)} onChange=${(v) => set({ rule: v })} /></div>
        <div class="eqs"><${Tex} block tex=${`I=\\int_{${p.a}}^{${p.b}}${NM.F.toTex(p.f)}\\,dx`} /><${Tex} block tex=${RTEX[p.rule]} /></div><//>
      <div class="stats"><${Stat} label="n segments" value=${n} /><${Stat} label="h" value=${fmt(h, 5)} /><${Stat} label="estimate" value=${fmt(I, 10)} /><${Stat} label="exact" value=${fmt(exact, 10)} /><${Stat} label="εt %" value=${fmt(Math.abs((exact - I) / exact) * 100, 4)} tone=${Math.abs((exact - I) / exact) < 1e-4 ? 'good' : ''} /></div>
      <${Callout} kind="tip" title="Constraints">Simpson's 1/3 needs an even number of segments; 3/8 needs a multiple of 3. Combine them (1/3 + 3/8) for odd n. Simpson is exact for cubics — try f = x³.<//>
      ${p.app ? html`<${Callout} kind="eng" title="Engineering meaning">${p.app}<//>` : null}
    `} right=${html`
      <${Panel} title=${RULES[p.rule] + ' — composite with n = ' + n}>
        <${Player} s=${s} label="n" />
        <${Plot} x=${[p.a - pad, p.b + pad]} h=${320} xLabel="x" yLabel="f(x)" layers=${[...shapes, { type: 'fn', f, color: 'var(--s1)', w: 3 }, { type: 'pts', pts: Array.from({ length: n + 1 }, (_, i) => [p.a + i * h, f(p.a + i * h)]).filter(() => n <= 40), color: 'var(--s2)', r: 3.5 }]} />
      <//>
      <div class="cols2">
        <${Panel} title="|error| vs n for every rule (log–log)"><${Plot} x=${[1, 128]} y=${[1e-16, 10]} logX logY h=${250} xLabel="n segments" yLabel="|Eₜ|" legend=${errs.map((e, i) => ({ label: RULES[e.rule].split(' ')[0] + (e.rule.startsWith('simp') ? ' ' + RULES[e.rule].split(' ')[1] : ''), color: `var(--s${i + 1})` }))}
          layers=${[...errs.map((e, i) => ({ type: 'path', pts: e.pts, color: `var(--s${i + 1})`, w: e.rule === p.rule ? 3.5 : 1.6 })), { type: 'vline', x: n, color: 'var(--muted)' }]} /><//>
        <${Panel} title="Convergence table"><${Table} hi=${s.k} onRow=${s.setK} maxH=${250} rows=${ns.map((k) => { const v = N.quad(f, p.a, p.b, k, p.rule); return { n: k, h: (p.b - p.a) / k, I: v, et: Math.abs((exact - v) / exact) * 100 }; })} cols=${[{ k: 'n', label: 'n' }, { k: 'h', label: 'h', dp: 5 }, { k: 'I', label: 'I', dp: 10 }, { k: 'et', label: 'εt %' }]} /><//>
      </div>`} />`;
  }
  function quadSheet(p) {
    const S = new SheetBuilder(); const n = Math.min(Math.max(1, p.n || 8), 60);
    const rule = p.rule; const nn = nOK(rule, n) ? n : rule === 'simp13' ? n + (n % 2) : n + (3 - (n % 3)) % 3;
    S.title_('A1', `${RULES[rule]}: ∫ ${p.f} dx`);
    const R = S.params(2, [['a', p.a, 'a'], ['b', p.b, 'b'], ['n (segments)', nn, 'n'], ['h = (b−a)/n', '=(B4-B3)/B5', 'h']]);
    const mid = rule === 'mram';
    S.hdr(7, 0, ['i', mid ? 'xᵢ + h/2' : 'xᵢ', 'f', 'weight', 'weight·f']);
    for (let i = 0; i <= nn; i++) {
      const r = 9 + i; const wf = { trap: `IF(OR(A${r}=0,A${r}=${R.n}),1,2)`, simp13: `IF(OR(A${r}=0,A${r}=${R.n}),1,IF(MOD(A${r},2)=1,4,2))`, simp38: `IF(OR(A${r}=0,A${r}=${R.n}),1,IF(MOD(A${r},3)=0,2,3))`, lram: `IF(A${r}=${R.n},0,1)`, rram: `IF(A${r}=0,0,1)`, mram: `IF(A${r}=${R.n},0,1)` }[rule];
      S.row(r - 1, 0, [i, mid ? `=${R.a}+(A${r}+0.5)*${R.h}` : `=${R.a}+A${r}*${R.h}`, '=' + XL(p.f, 'B' + r), '=' + wf, `=D${r}*C${r}`]);
    }
    const rs = 10 + nn + 1; const mult = { trap: `${R.h}/2`, simp13: `${R.h}/3`, simp38: `3*${R.h}/8`, lram: R.h, rram: R.h, mram: R.h }[rule];
    S.label('A' + rs, 'Σ weight·f'); S.set('E' + rs, `=SUM(E9:E${9 + nn})`, { cls: 'key' });
    S.label('A' + (rs + 1), 'I ≈ ' + mult.replace(/\$B\$6/g, 'h') + ' · Σ'); S.out('E' + (rs + 1), `=${mult}*E${rs}`);
    if (p.exact !== '' && isFinite(Number(p.exact))) { S.label('A' + (rs + 2), 'exact'); S.input('E' + (rs + 2), p.exact); S.label('A' + (rs + 3), 'εt (%)'); S.set('E' + (rs + 3), `=ABS((E${rs + 2}-E${rs + 1})/E${rs + 2})*100`); }
    S.note('The weight column encodes the rule (1-2-2-…-1 trapezoid, 1-4-2-4-…-1 Simpson 1/3, 1-3-3-2-… 3/8). Change n — but the row count is fixed when built.');
    return S.build();
  }
  function quadPy(p) {
    return `# Newton-Cotes integration: rectangles, trapezoid, Simpson 1/3 and 3/8 + scipy.integrate
import numpy as np
from scipy import integrate
import matplotlib.pyplot as plt
np.seterr(all='ignore')

${NM.pyFn('f', p.f)}
a, b = ${p.a}, ${p.b}
exact, _ = integrate.quad(f, a, b)
print(f"scipy.integrate.quad = {exact:.12f}")

def composite(f, a, b, n, rule):
    x = np.linspace(a, b, n + 1); y = f(x); h = (b - a) / n
    if rule == "lram":  return h * y[:-1].sum()
    if rule == "rram":  return h * y[1:].sum()
    if rule == "mram":  return h * f(x[:-1] + h/2).sum()
    if rule == "trap":  return h/2 * (y[0] + 2*y[1:-1].sum() + y[-1])
    if rule == "simp13":
        assert n % 2 == 0, "Simpson 1/3 needs even n"
        return h/3 * (y[0] + 4*y[1:-1:2].sum() + 2*y[2:-1:2].sum() + y[-1])
    if rule == "simp38":
        assert n % 3 == 0, "Simpson 3/8 needs n multiple of 3"
        w = np.ones(n + 1); w[1:-1] = 3; w[3:-1:3] = 2
        return 3*h/8 * (w * y).sum()

print(f"\\n{'n':>4} " + " ".join(f"{r:>14}" for r in ("lram", "mram", "trap", "simp13", "simp38")))
for n in (6, 12, 24, 48):
    print(f"{n:4d} " + " ".join(f"{composite(f, a, b, n, r):14.10f}" for r in ("lram", "mram", "trap", "simp13", "simp38")))

x = np.linspace(a, b, 13)
print("\\nscipy trapezoid (13 pts):", integrate.trapezoid(f(x), x))
print("scipy simpson   (13 pts):", integrate.simpson(f(x), x=x))

for r in ("lram", "trap", "simp13"):
    ns = [n for n in (2, 4, 8, 16, 32, 64, 128)]
    plt.loglog(ns, [abs(composite(f, a, b, n, r) - exact) + 1e-17 for n in ns], 'o-', label=r)
plt.xlabel("n"); plt.ylabel("|error|"); plt.legend(); plt.grid(alpha=.3, which='both'); plt.title("Error vs number of segments")
plt.show()
`;
  }

  // ---------------------------------------------------------------- tabulated data integration
  const DATAP = [
    { id: 'vel', label: 'Displacement from velocity data', params: { xs: '0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10', ys: '0, 2.1, 4.5, 6.2, 7.4, 8.0, 7.6, 6.5, 4.8, 2.6, 0', xn: 't (s)', yn: 'v (m/s)', qn: 'displacement x (m)', mode: 'cum' } },
    { id: 'power', label: 'Energy from power measurements', params: { xs: '0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4', ys: '0, 12, 35, 48, 52, 50, 41, 20, 4', xn: 't (h)', yn: 'P (W)', qn: 'energy E (Wh)', mode: 'cum' } },
    { id: 'rms', label: 'RMS of a sampled signal', params: { xs: '0, 0.00125, 0.0025, 0.00375, 0.005, 0.00625, 0.0075, 0.00875, 0.01, 0.01125, 0.0125, 0.01375, 0.015, 0.01625, 0.0175, 0.01875, 0.02', ys: '0, 120, 220, 290, 315, 290, 220, 120, 0, -120, -220, -290, -315, -290, -220, -120, 0', xn: 't (s)', yn: 'v (V)', qn: 'RMS', mode: 'rms' } },
    { id: 'uneven', label: 'Unequally spaced data (trapezoid only)', params: { xs: '0, 0.12, 0.22, 0.32, 0.36, 0.40, 0.44, 0.54, 0.64, 0.70, 0.80', ys: '0.2, 1.309, 1.305, 1.743, 2.074, 2.456, 2.843, 3.507, 3.181, 2.363, 0.232', xn: 'x', yn: 'f(x)', qn: 'integral', mode: 'cum' } },
  ];
  function DataQuadView({ p, set, pkey }) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); x.length = y.length = n;
    const yy = p.mode === 'rms' ? y.map((v) => v * v) : y;
    const cum = N.cumTrap(x, yy); const T = cum[n - 1];
    const even = x.every((v, i) => i === 0 || Math.abs(x[i] - x[i - 1] - (x[1] - x[0])) < 1e-9 * (1 + Math.abs(x[1] - x[0])));
    const simp = even && (n - 1) % 2 === 0 ? N.quad((t) => { const i = Math.round((t - x[0]) / (x[1] - x[0])); return yy[i]; }, x[0], x[n - 1], n - 1, 'simp13') : NaN;
    const s = useStepper(n, pkey, { ms: 450 }); const k = s.k;
    const rms = p.mode === 'rms' ? Math.sqrt(T / (x[n - 1] - x[0])) : NaN;
    return html`<${Two} left=${html`
      <${Panel} title="Tabulated data"><label class="field"><span class="field-l">${p.xn}</span><input class="inp mono" value=${p.xs} onChange=${(e) => set({ xs: e.target.value })} /></label>
        <label class="field mt-1"><span class="field-l">${p.yn}</span><input class="inp mono" value=${p.ys} onChange=${(e) => set({ ys: e.target.value })} /></label><//>
      <${Panel} title="Formulas"><div class="eqs"><${Tex} block tex="\\int_{x_0}^{x_n}y\\,dx\\approx\\sum_{i=1}^{n}\\frac{(x_i-x_{i-1})(y_i+y_{i-1})}{2}" />
        ${p.mode === 'rms' ? html`<${Tex} block tex="V_{rms}=\\sqrt{\\frac1T\\int_0^T v^2(t)\\,dt}" />` : null}</div>
        <div class="stats"><${Stat} label="trapezoid total" value=${fmt(T, 8)} />${isFinite(simp) ? html`<${Stat} label="Simpson 1/3" value=${fmt(simp, 8)} />` : html`<${Stat} label="Simpson 1/3" value=${even ? 'needs odd # pts' : 'uneven spacing'} />`}${p.mode === 'rms' ? html`<${Stat} label="RMS" value=${fmt(rms, 6)} tone="good" /><${Stat} label="peak/√2" value=${fmt(Math.max(...y.map(Math.abs)) / Math.SQRT2, 6)} />` : null}</div><//>
      <${Callout} kind="eng" title="Interpretation">${p.mode === 'rms' ? 'RMS voltage is what heats a resistor — for a pure sinusoid it equals Vpeak/√2 (≈ 220 V for a 311-V-peak mains wave).' : 'The running (cumulative) integral turns a rate into an amount: velocity → displacement, power → energy, current → charge. The trapezoid rule works even for unequally spaced samples.'}<//>
    `} right=${html`
      <${Panel} title=${'Accumulating ' + p.qn + ' panel by panel'} right=${html`<div class="stats"><${Stat} label=${'∫ up to ' + fmt(x[k], 4)} value=${fmt(cum[k], 7)} /></div>`}>
        <${Player} s=${s} label="sample" />
        <${Plot} x=${[x[0], x[n - 1]]} h=${280} xLabel=${p.xn} yLabel=${p.mode === 'rms' ? 'v²' : p.yn} layers=${[...x.slice(1, k + 1).map((xi, i) => ({ type: 'path', pts: [[x[i], 0], [x[i], yy[i]], [xi, yy[i + 1]], [xi, 0]], closed: true, color: 'var(--s2)', w: 1, fill: 'var(--s2)', fillOpacity: 0.25 })), { type: 'path', pts: x.map((xi, i) => [xi, yy[i]]), color: 'var(--s1)', w: 2.5 }, { type: 'pts', pts: x.map((xi, i) => [xi, yy[i]]), color: 'var(--s1)', r: 4 }]} />
      <//>
      <div class="cols2">
        <${Panel} title=${'Cumulative ' + p.qn}><${Plot} x=${[x[0], x[n - 1]]} h=${230} xLabel=${p.xn} layers=${[{ type: 'path', pts: x.map((xi, i) => [xi, cum[i]]), color: 'var(--s3)', w: 2.5 }, { type: 'pts', pts: [[x[k], cum[k]]], color: 'var(--s3)', r: 7 }]} /><//>
        <${Panel} title="Table"><${Table} hi=${k} onRow=${s.setK} maxH=${230} rows=${x.map((xi, i) => ({ x: xi, y: y[i], seg: i ? ((xi - x[i - 1]) * (yy[i] + yy[i - 1])) / 2 : 0, cum: cum[i] }))} cols=${[{ k: 'x', label: p.xn }, { k: 'y', label: p.yn }, { k: 'seg', label: 'panel area', dp: 6 }, { k: 'cum', label: 'cumulative', dp: 7 }]} /><//>
      </div>`} />`;
  }
  function dataQuadSheet(p) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); const S = new SheetBuilder(); const rms = p.mode === 'rms';
    S.title_('A1', 'Trapezoidal rule on tabulated data — ' + p.qn);
    S.hdr(2, 0, ['i', p.xn, p.yn, ...(rms ? ['y²'] : []), 'panel area', 'cumulative']);
    const Y = rms ? 'D' : 'C', P = rms ? 'E' : 'D', Cc = rms ? 'F' : 'E';
    for (let i = 0; i < n; i++) { const r = 4 + i; S.row(3 + i, 0, [i, x[i], y[i], ...(rms ? [`=C${r}^2`] : []), i ? `=(B${r}-B${r - 1})*(${Y}${r}+${Y}${r - 1})/2` : 0, i ? `=${Cc}${r - 1}+${P}${r}` : 0], (c) => (c === 1 || c === 2 ? { cls: 'input' } : {})); }
    const r = 5 + n; S.label('A' + r, 'total (trapezoid)'); S.out(Cc + r, `=SUM(${P}4:${P}${3 + n})`);
    S.label('A' + (r + 1), 'one-cell version'); S.set(Cc + (r + 1), `=SUMPRODUCT(B5:B${3 + n}-B4:B${2 + n},(${Y}5:${Y}${3 + n}+${Y}4:${Y}${2 + n})/2)`);
    if (rms) { S.label('A' + (r + 2), 'RMS = √(∫v²dt / T)'); S.out(Cc + (r + 2), `=SQRT(${Cc}${r}/(B${3 + n}-B4))`); }
    S.note('The SUMPRODUCT one-liner is the trapezoid rule for unequal spacing — handy in lab reports.');
    return S.build();
  }
  function dataQuadPy(p) {
    return `# Integrating tabulated (measured) data
import numpy as np
from scipy import integrate
import matplotlib.pyplot as plt

x = np.array([${p.xs}], dtype=float)
y = np.array([${p.ys}], dtype=float)
${p.mode === 'rms' ? 'y2 = y**2\nT = x[-1] - x[0]\nprint("RMS (trapezoid) =", np.sqrt(integrate.trapezoid(y2, x) / T))\nprint("RMS (Simpson)   =", np.sqrt(integrate.simpson(y2, x=x) / T))\nprint("peak/sqrt(2)    =", np.max(np.abs(y)) / np.sqrt(2))\ny = y2' : ''}
total_trap = integrate.trapezoid(y, x)
cum = integrate.cumulative_trapezoid(y, x, initial=0)
print("trapezoid total :", total_trap)
print("simpson total   :", integrate.simpson(y, x=x))
for xi, ci in zip(x, cum):
    print(f"  up to {xi:8.4g}: {ci:12.6f}")
plt.plot(x, y, 'o-', label='${p.yn}'); plt.plot(x, cum, 's-', label='cumulative (${p.qn})')
plt.xlabel('${p.xn}'); plt.legend(); plt.grid(alpha=.3); plt.show()
`;
  }

  // ---------------------------------------------------------------- Romberg & Gauss–Legendre
  function RombergView({ p, set, pkey }) {
    const f = NM.F.compile(p.f); const exact = isFinite(Number(p.exact)) && p.exact !== '' ? Number(p.exact) : N.quad(f, p.a, p.b, 20000, 'simp13');
    const R = useMemo(() => N.romberg(f, p.a, p.b, p.levels), [pkey]);
    const cells = []; R.forEach((row, k) => row.forEach((_, j) => cells.push([k, j]))); cells.sort((u, v) => u[0] - v[0] || u[1] - v[1]);
    const s = useStepper(cells.length, pkey, { ms: 650 }); const [ck, cj] = cells[s.k];
    const shown = (k, j) => cells.findIndex((c) => c[0] === k && c[1] === j) <= s.k;
    const gl = N.GL[p.gn]; const c1 = (p.b - p.a) / 2, c0 = (p.b + p.a) / 2; const IG = N.gaussLegendre(f, p.a, p.b, p.gn);
    const glErr = [1, 2, 3, 4, 5, 6].map((m) => [m, Math.max(1e-16, Math.abs(N.gaussLegendre(f, p.a, p.b, m) - exact))]);
    const trapErr = [1, 2, 3, 4, 5, 6].map((m) => [m, Math.max(1e-16, Math.abs(N.quad(f, p.a, p.b, Math.max(1, m - 1), 'trap') - exact))]);
    const simpErr = [3, 5].map((m) => [m, Math.max(1e-16, Math.abs(N.quad(f, p.a, p.b, m - 1, 'simp13') - exact))]);
    return html`<${Two} left=${html`
      <${Panel} title="Integral"><${FnIn} label="f(x)" value=${p.f} onChange=${(v) => set({ f: v })} texPrefix="f(x)=" />
        <div class="grid-ctl mt-2"><${NumIn} label="a" value=${p.a} onChange=${(v) => set({ a: v })} /><${NumIn} label="b" value=${p.b} onChange=${(v) => set({ b: v })} /><${NumIn} label="exact" value=${Number(p.exact)} onChange=${(v) => set({ exact: v })} />
        <${Slider} label="Romberg levels" value=${p.levels} min=${2} max=${7} step=${1} dp=${0} onChange=${(v) => set({ levels: v })} /></div><//>
      <${Panel} title="Romberg (Richardson on the trapezoid rule)"><div class="eqs"><${Tex} block tex="I_{j,k}=\\frac{4^{k-1}I_{j+1,k-1}-I_{j,k-1}}{4^{k-1}-1}" /></div><//>
      <${Panel} title="Gauss–Legendre quadrature"><${Slider} label="points n" value=${p.gn} min=${1} max=${6} step=${1} dp=${0} onChange=${(v) => set({ gn: v })} />
        <div class="eqs"><${Tex} block tex="\\int_a^b f\\,dx\\approx\\frac{b-a}2\\sum_{i=1}^n w_i f\\!\\left(\\tfrac{b+a}2+\\tfrac{b-a}2x_i\\right)" /></div>
        <div class="stats"><${Stat} label=${'G–L ' + p.gn + '-pt'} value=${fmt(IG, 10)} /><${Stat} label="εt %" value=${fmt(Math.abs((exact - IG) / exact) * 100, 3)} /></div>
        <p class="muted" style=${{ fontSize: '.84rem' }}>n points integrate polynomials of degree 2n − 1 exactly — twice the accuracy of Newton–Cotes for the same function evaluations.</p><//>
    `} right=${html`
      <${Panel} title="Romberg table filling in" right=${html`<div class="stats"><${Stat} label="best estimate" value=${fmt(R[ck][cj], 12)} /><${Stat} label="εt %" value=${fmt(Math.abs((exact - R[ck][cj]) / exact) * 100, 3)} /></div>`}>
        <${Player} s=${s} label="cell" />
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>segments</th>${R.map((_, j) => html`<th key=${j}>O(h${'^' + (2 * j + 2)})</th>`)}</tr></thead>
          <tbody>${R.map((row, k) => html`<tr key=${k}><td>${2 ** k}</td>${R.map((_, j) => html`<td key=${j} class="num" style=${k === ck && j === cj ? { background: 'var(--hl)', color: 'var(--hl-ink)', fontWeight: 800 } : null}>${j <= k && shown(k, j) ? fmt(row[j], 11) : ''}</td>`)}</tr>`)}</tbody></table></div>
      <//>
      <div class="cols2">
        <${Panel} title=${'Gauss points (n = ' + p.gn + ')'}><${Plot} x=${[p.a - (p.b - p.a) * 0.05, p.b + (p.b - p.a) * 0.05]} h=${240} xLabel="x" layers=${[{ type: 'fn', f, color: 'var(--s1)', w: 2.5, domain: [p.a, p.b] }, ...gl[0].map((xi, i) => { const X = c0 + c1 * xi; return { type: 'stem', pts: [[X, f(X)]], color: 'var(--s2)', w: 2 + 6 * gl[1][i] }; })]} /><//>
        <${Panel} title="Error vs function evaluations"><${Plot} x=${[1, 6]} y=${[1e-16, 10]} logY h=${240} xLabel="function evaluations" yLabel="|error|" legend=${[{ label: 'Gauss–Legendre', color: 'var(--s2)' }, { label: 'trapezoid', color: 'var(--s1)' }, { label: 'Simpson', color: 'var(--s3)' }]}
          layers=${[{ type: 'path', pts: glErr, color: 'var(--s2)', w: 2.5 }, { type: 'pts', pts: glErr, color: 'var(--s2)' }, { type: 'path', pts: trapErr.slice(1), color: 'var(--s1)', w: 2.5 }, { type: 'pts', pts: simpErr, color: 'var(--s3)', r: 6 }]} /><//>
      </div>`} />`;
  }
  function rombergSheet(p) {
    const S = new SheetBuilder(); const L = Math.min(p.levels, 6); S.title_('A1', `Romberg integration of ${p.f}`);
    const R = S.params(2, [['a', p.a, 'a'], ['b', p.b, 'b']]);
    S.hdr(5, 0, ['n', 'h', 'trapezoid', ...Array.from({ length: L - 1 }, (_, j) => `O(h^${2 * j + 4})`)]);
    for (let k = 0; k < L; k++) {
      const n = 2 ** k, r = 7 + k; const terms = Array.from({ length: n - 1 }, (_, i) => XL(p.f, `(${R.a}+${i + 1}*B${r})`));
      S.at(0, r - 1, n); S.at(1, r - 1, `=(${R.b}-${R.a})/${n}`);
      S.at(2, r - 1, `=B${r}/2*(${XL(p.f, R.a)}+${terms.length ? '2*(' + terms.join('+') + ')+' : ''}${XL(p.f, R.b)})`);
      for (let j = 1; j <= k; j++) { const c = NM.F.idxToCol(2 + j), cp = NM.F.idxToCol(1 + j); S.at(2 + j, r - 1, `=(4^${j}*${cp}${r}-${cp}${r - 1})/(4^${j}-1)`, j === k ? { cls: 'out' } : {}); }
    }
    const g0 = 9 + L; S.title_('A' + g0, `Gauss–Legendre ${p.gn}-point`); S.hdr(g0, 0, ['i', 'xᵢ (node)', 'wᵢ', 'x mapped', 'f(x)', 'wᵢ·f']);
    const [xs, ws] = N.GL[p.gn];
    xs.forEach((xi, i) => { const r = g0 + 2 + i; S.row(r - 1, 0, [i + 1, xi, ws[i], `=(${R.b}+${R.a})/2+(${R.b}-${R.a})/2*B${r}`, '=' + XL(p.f, 'D' + r), `=C${r}*E${r}`]); });
    const rr = g0 + 2 + xs.length; S.label('A' + rr, 'I ≈ (b−a)/2·Σ'); S.out('F' + rr, `=(${R.b}-${R.a})/2*SUM(F${g0 + 2}:F${rr - 1})`);
    S.note('Each Romberg column cancels the next even power of h from the error: O(h²) → O(h⁴) → O(h⁶)…');
    return S.build();
  }
  function rombergPy(p) {
    return `# Romberg integration and Gauss-Legendre quadrature
import numpy as np
from scipy import integrate
np.seterr(all='ignore')

${NM.pyFn('f', p.f)}
a, b = ${p.a}, ${p.b}
exact, _ = integrate.quad(f, a, b)

def romberg(f, a, b, levels):
    R = np.zeros((levels, levels))
    for k in range(levels):
        n = 2**k; x = np.linspace(a, b, n + 1); h = (b - a) / n
        R[k, 0] = h/2 * (f(x[0]) + 2*np.sum(f(x[1:-1])) + f(x[-1]))
        for j in range(1, k + 1):
            R[k, j] = (4**j * R[k, j-1] - R[k-1, j-1]) / (4**j - 1)
    return R

R = romberg(f, a, b, ${p.levels})
np.set_printoptions(precision=10, suppress=True, linewidth=140)
print("Romberg table:\\n", R)
print(f"best = {R[-1, -1]:.12f}   exact (quad) = {exact:.12f}")

for n in range(1, 7):
    x, w = np.polynomial.legendre.leggauss(n)
    I = (b - a)/2 * np.sum(w * f((b + a)/2 + (b - a)/2 * x))
    print(f"Gauss-Legendre {n}-pt: {I:.12f}   |error| = {abs(I - exact):.2e}")
`;
  }

  const POLY = '0.2+25*x-200*x^2+675*x^3-900*x^4+400*x^5';
  NM.addWeek({
    week: 8, clo: 'CLO 3', title: 'Numerical Differentiation & Integration',
    outcome: 'Approximate derivatives and definite integrals of functions and tabulated data, and estimate their errors.',
    lab: 'Lab Activity 7 — Differentiation and Integration of Accelerometer and Power Data',
    lessons: [
      { id: 'diff', title: 'Finite Differences & Richardson', short: 'Differentiation', blurb: 'Forward, backward and central formulas; truncation vs round-off; Richardson extrapolation; noisy data.', defaults: { rule: 'central', noise: 0.02, dt: 0.1 },
        presets: [{ id: 'chapra', label: 'Chapra polynomial at x = 0.5', params: { f: '-0.1*x^4-0.15*x^3-0.5*x^2-0.25*x+1.2', df: '-0.4*x^3-0.45*x^2-x-0.25', x: 0.5, h: 0.5 } }, { id: 'exp', label: 'eˣ at x = 1', params: { f: 'EXP(x)', df: 'EXP(x)', x: 1, h: 0.4 } }, { id: 'sin', label: 'sin x at π/4', params: { f: 'SIN(x)', df: 'COS(x)', x: 0.785398163, h: 0.5 } }, { id: 'rc', label: 'Capacitor current i = C dv/dt', params: { f: '5*(1-EXP(-x/0.5))', df: '10*EXP(-x/0.5)', x: 0.3, h: 0.2 } }],
        View: DiffView, sheet: diffSheet, python: diffPy },
      { id: 'quad', title: 'Newton–Cotes: Rectangles, Trapezoid, Simpson', short: 'Newton–Cotes', blurb: 'Shaded panels as n grows; LRAM/RRAM/MRAM, trapezoid, Simpson 1/3 & 3/8 with error vs n.', defaults: { rule: 'trap', n: 8, app: '' },
        presets: [{ id: 'poly', label: 'Chapra 5th-degree polynomial [0, 0.8]', params: { f: POLY, a: 0, b: 0.8, exact: 1.640533333, app: '' } }, { id: 'gauss', label: 'e^(−x²) (no closed form)', params: { f: 'EXP(-x^2)', a: 0, b: 2, exact: 0.882081390762, app: 'Bell-curve integrals appear in noise / bit-error probability calculations.' } }, { id: 'sinsq', label: 'Mean of sin² over a period (RMS)', params: { f: 'SIN(x)^2', a: 0, b: 6.283185307, exact: 3.141592654, app: '∫sin² over a period = π → RMS of a unit sine = √(π/2π) = 1/√2.' } }, { id: 'cubic', label: 'x³ — Simpson is exact', params: { f: 'x^3', a: 0, b: 2, exact: 4, app: '' } }, { id: 'charge', label: 'Charge q = ∫ i dt, capacitor current', params: { f: '0.01*EXP(-x/0.002)', a: 0, b: 0.006, exact: 0.0000190043, app: 'Integrating the current through a capacitor gives the charge delivered (C).' } }],
        View: QuadView, sheet: quadSheet, python: quadPy },
      { id: 'qdata', title: 'Integrating Measured Data', short: 'Tabulated data', blurb: 'Displacement from velocity, energy from power, RMS of a sampled waveform — cumulative trapezoid.', defaults: {}, presets: DATAP, View: DataQuadView, sheet: dataQuadSheet, python: dataQuadPy },
      { id: 'romberg', title: 'Romberg & Gauss–Legendre', short: 'Romberg / Gauss', blurb: 'Richardson extrapolation table and optimal-node Gauss quadrature.', defaults: { levels: 5, gn: 3 },
        presets: [{ id: 'poly', label: 'Chapra polynomial', params: { f: POLY, a: 0, b: 0.8, exact: 1.640533333 } }, { id: 'gauss', label: 'e^(−x²) on [0, 2]', params: { f: 'EXP(-x^2)', a: 0, b: 2, exact: 0.882081390762 } }, { id: 'osc', label: 'x·sin x on [0, π]', params: { f: 'x*SIN(x)', a: 0, b: 3.141592654, exact: 3.141592654 } }],
        View: RombergView, sheet: rombergSheet, python: rombergPy },
    ],
  });
})();
