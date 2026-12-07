/* Week 7 — Curve Fitting & Interpolation (CLO 3) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, FnIn, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const { addr, idxToCol } = NM.F;
  const parse = (s) => String(s).split(/[,\s]+/).map(Number).filter((v) => isFinite(v));
  function DataIn({ p, set, xl = 'x data', yl = 'y data' }) {
    return html`<div class="grid-ctl" style=${{ gridTemplateColumns: '1fr' }}>
      <label class="field"><span class="field-l">${xl}</span><input class="inp mono" value=${p.xs} onChange=${(e) => set({ xs: e.target.value })} /></label>
      <label class="field"><span class="field-l">${yl}</span><input class="inp mono" value=${p.ys} onChange=${(e) => set({ ys: e.target.value })} /></label></div>`;
  }
  const span = (a, pad = 0.08) => { const lo = Math.min(...a), hi = Math.max(...a); const d = (hi - lo) * pad || 1; return [lo - d, hi + d]; };

  // ---------------------------------------------------------------- regression
  const MODELS = {
    linear: { label: 'Linear y = a₀ + a₁x', X: (x) => x, Y: (y) => y, back: (a0, a1) => ({ f: (x) => a0 + a1 * x, tex: `y=${fmt(a0, 5)}${a1 < 0 ? '-' : '+'}${fmt(Math.abs(a1), 5)}x` }), xl: 'x', yl: 'y', XL: (c) => c, YL: (c) => c },
    exp: { label: 'Exponential y = α e^{βx}', X: (x) => x, Y: (y) => Math.log(y), back: (a0, a1) => ({ f: (x) => Math.exp(a0) * Math.exp(a1 * x), tex: `y=${fmt(Math.exp(a0), 5)}e^{${fmt(a1, 5)}x}`, a: Math.exp(a0), b: a1 }), xl: 'x', yl: 'ln y', XL: (c) => c, YL: (c) => `LN(${c})`, lin: '\\ln y=\\ln\\alpha+\\beta x' },
    power: { label: 'Power y = α x^β', X: (x) => Math.log10(x), Y: (y) => Math.log10(y), back: (a0, a1) => ({ f: (x) => 10 ** a0 * x ** a1, tex: `y=${fmt(10 ** a0, 5)}x^{${fmt(a1, 5)}}`, a: 10 ** a0, b: a1 }), xl: 'log x', yl: 'log y', XL: (c) => `LOG10(${c})`, YL: (c) => `LOG10(${c})`, lin: '\\log y=\\log\\alpha+\\beta\\log x' },
    sat: { label: 'Saturation y = αx/(β + x)', X: (x) => 1 / x, Y: (y) => 1 / y, back: (a0, a1) => ({ f: (x) => ((1 / a0) * x) / (a1 / a0 + x), tex: `y=\\dfrac{${fmt(1 / a0, 5)}x}{${fmt(a1 / a0, 5)}+x}`, a: 1 / a0, b: a1 / a0 }), xl: '1/x', yl: '1/y', XL: (c) => `1/${c}`, YL: (c) => `1/${c}`, lin: '\\frac1y=\\frac1\\alpha+\\frac\\beta\\alpha\\frac1x' },
    poly: { label: 'Polynomial (degree m)' },
  };
  const REGP = [
    { id: 'lm35', label: 'Temperature sensor calibration (linear)', params: { xs: '0, 10, 20, 30, 40, 50, 60, 70, 80', ys: '0.02, 0.11, 0.19, 0.31, 0.40, 0.52, 0.59, 0.71, 0.80', model: 'linear', xn: 'T (°C)', yn: 'V (V)' } },
    { id: 'chapra', label: 'Chapra linear 7 points', params: { xs: '1, 2, 3, 4, 5, 6, 7', ys: '0.5, 2.5, 2, 4, 3.5, 6, 5.5', model: 'linear', xn: 'x', yn: 'y' } },
    { id: 'rc', label: 'Capacitor discharge (exponential)', params: { xs: '0, 1, 2, 3, 4, 5, 6', ys: '5.0, 3.1, 1.9, 1.15, 0.72, 0.44, 0.27', model: 'exp', xn: 't (ms)', yn: 'V (V)' } },
    { id: 'power', label: 'Power-law data', params: { xs: '1, 2, 3, 4, 5', ys: '0.5, 1.7, 3.4, 5.7, 8.4', model: 'power', xn: 'x', yn: 'y' } },
    { id: 'sat', label: 'Saturation-growth (sensor response)', params: { xs: '0.75, 2, 3, 4, 6, 8, 8.5', ys: '1.2, 1.95, 2, 2.4, 2.4, 2.7, 2.6', model: 'sat', xn: 'x', yn: 'y' } },
    { id: 'quad', label: 'Polynomial m = 2', params: { xs: '0, 1, 2, 3, 4, 5', ys: '2.1, 7.7, 13.6, 27.2, 40.9, 61.1', model: 'poly', m: 2, xn: 'x', yn: 'y' } },
    { id: 'diode', label: 'Diode I–V (exponential)', params: { xs: '0.50, 0.55, 0.60, 0.65, 0.70', ys: '0.00012, 0.00085, 0.0061, 0.043, 0.30', model: 'exp', xn: 'V (V)', yn: 'I (A)' } },
  ];
  function fitOf(p, x, y) {
    if (p.model === 'poly') { const P = N.polyFit(x, y, p.m); return { f: P.f, r2: P.r2, syx: P.syx, a: P.a, St: P.St, Sr: P.Sr, tex: 'y=' + P.a.map((c, i) => (i ? (c < 0 ? '-' : '+') + fmt(Math.abs(c), 5) + 'x' + (i > 1 ? '^{' + i + '}' : '') : fmt(c, 5))).join('') }; }
    const M = MODELS[p.model]; const X = x.map(M.X), Y = y.map(M.Y); const L = N.linReg(X, Y); const B = M.back(L.a0, L.a1);
    const ybar = y.reduce((a, b) => a + b, 0) / y.length; const Sr = y.reduce((s, v, i) => s + (v - B.f(x[i])) ** 2, 0); const St = y.reduce((s, v) => s + (v - ybar) ** 2, 0);
    return { ...B, L, X, Y, r2lin: L.r2, r2: 1 - Sr / St, syx: Math.sqrt(Sr / (x.length - 2)), Sr, St };
  }
  function RegView({ p, set, pkey }) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); x.length = y.length = n;
    const F = useMemo(() => fitOf(p, x, y), [pkey]);
    const s = useStepper(21, pkey, { ms: 120 }); const t = s.k / 20;
    const ybar = y.reduce((a, b) => a + b, 0) / n;
    const cur = (xx) => (1 - t) * ybar + t * F.f(xx);
    const SSE = y.reduce((acc, v, i) => acc + (v - cur(x[i])) ** 2, 0);
    const xr = span(x), M = MODELS[p.model];
    return html`<${Two} left=${html`
      <${Panel} title="Data & model">
        <${DataIn} p=${p} set=${set} xl=${'x = ' + (p.xn || 'x')} yl=${'y = ' + (p.yn || 'y')} />
        <div class="mt-2"><${Sel} label="Model" value=${p.model} options=${Object.entries(MODELS).map(([k, v]) => [k, v.label])} onChange=${(v) => set({ model: v })} /></div>
        ${p.model === 'poly' ? html`<div class="mt-2"><${Slider} label="degree m" value=${p.m} min=${1} max=${Math.min(6, n - 1)} step=${1} dp=${0} onChange=${(v) => set({ m: v })} /></div>` : null}
      <//>
      <${Panel} title="Least squares"><div class="eqs">
        <${Tex} block tex="S_r=\\sum_{i=1}^{n}(y_i-a_0-a_1x_i)^2\\to\\min" />
        <${Tex} block tex="a_1=\\frac{n\\sum x_iy_i-\\sum x_i\\sum y_i}{n\\sum x_i^2-(\\sum x_i)^2},\\ \\ a_0=\\bar y-a_1\\bar x" />
        ${M && M.lin ? html`<${Tex} block tex=${'\\text{Linearize: }' + M.lin} />` : null}
        <${Tex} block tex="r^2=\\frac{S_t-S_r}{S_t},\\quad s_{y/x}=\\sqrt{\\frac{S_r}{n-2}}" />
        <${Tex} block tex=${F.tex} />
      </div>
      <div class="stats"><${Stat} label="r²" value=${fmt(F.r2, 6)} tone=${F.r2 > 0.95 ? 'good' : F.r2 > 0.8 ? 'warn' : 'bad'} /><${Stat} label="s_y/x" value=${fmt(F.syx, 5)} /><${Stat} label="Sr" value=${fmt(F.Sr, 5)} /><${Stat} label="St" value=${fmt(F.St, 5)} />${F.r2lin !== undefined && p.model !== 'linear' ? html`<${Stat} label="r² (linearized)" value=${fmt(F.r2lin, 6)} />` : null}</div><//>
      <${Callout} kind="warn" title="Linearization caveat">Fitting ln y (or log y, 1/y) minimizes error in the transformed space, not in y itself — it over-weights small y values. scipy.optimize.curve_fit (Python view) fits y directly for comparison.<//>
      <${Callout} kind="eng" title="Sensor calibration">The fitted line converts raw sensor output to engineering units in firmware: e.g. T = (V − a₀)/a₁. s<sub>y/x</sub> is the calibration’s typical error band.<//>
    `} right=${html`
      <${Panel} title="Fit (Play morphs the mean line into the least-squares fit — watch Sr shrink)" right=${html`<div class="stats"><${Stat} label="Σ residual² now" value=${fmt(SSE, 5)} tone=${s.k === 20 ? 'good' : ''} /></div>`}>
        <${Player} s=${s} label="morph" />
        <${Plot} x=${xr} h=${330} xLabel=${p.xn || 'x'} yLabel=${p.yn || 'y'} legend=${[{ label: 'data', color: 'var(--s1)' }, { label: 'model', color: 'var(--s2)' }, { label: 'residual² (squares)', color: 'var(--s5)' }]}
          layers=${[...(p.model === 'linear' || p.model === 'poly' ? x.map((xi, i) => { const r = y[i] - cur(xi); const sz = Math.abs(r) * ((xr[1] - xr[0]) / (span(y)[1] - span(y)[0])) * 0.6; return { type: 'rect', x1: xi, x2: xi + (r > 0 ? -sz : sz), y1: cur(xi), y2: y[i], color: 'var(--s5)', opacity: 0.15 }; }) : []),
            ...x.map((xi, i) => ({ type: 'seg', x1: xi, y1: y[i], x2: xi, y2: cur(xi), color: 'var(--s5)', w: 1.5, dash: '3 3' })),
            { type: 'fn', f: cur, color: 'var(--s2)', w: 3, noAuto: true }, { type: 'pts', pts: x.map((xi, i) => [xi, y[i]]), color: 'var(--s1)', r: 5.5 }]} />
      <//>
      <div class="cols2">
        ${p.model !== 'linear' && p.model !== 'poly' ? html`<${Panel} title=${`Linearized: ${M.yl} vs ${M.xl}`}><${Plot} x=${span(F.X)} h=${230} xLabel=${M.xl} yLabel=${M.yl} layers=${[{ type: 'fn', f: (X) => F.L.a0 + F.L.a1 * X, color: 'var(--s2)', w: 2.5, noAuto: true }, { type: 'pts', pts: F.X.map((X, i) => [X, F.Y[i]]), color: 'var(--s1)', r: 5 }]} /><//>` : html`<${Panel} title="Residuals eᵢ = yᵢ − ŷᵢ (should look random)"><${Plot} x=${xr} h=${230} xLabel=${p.xn || 'x'} yLabel="residual" layers=${[{ type: 'stem', pts: x.map((xi, i) => [xi, y[i] - F.f(xi)]), color: 'var(--s5)' }]} /><//>`}
        <${Panel} title="Data table"><${Table} maxH=${230} rows=${x.map((xi, i) => ({ i: i + 1, x: xi, y: y[i], yh: F.f(xi), e: y[i] - F.f(xi) }))} cols=${[{ k: 'i', label: 'i' }, { k: 'x', label: 'x' }, { k: 'y', label: 'y' }, { k: 'yh', label: 'ŷ (model)', dp: 5 }, { k: 'e', label: 'residual', dp: 5 }]} /><//>
      </div>`} />`;
  }
  function regSheet(p) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); const S = new SheetBuilder();
    if (p.model === 'poly') {
      const m = Math.min(p.m, 4); S.title_('A1', `Polynomial regression (degree ${m}) via normal equations`);
      S.hdr(2, 0, ['i', 'x', 'y']); for (let i = 0; i < n; i++) S.row(3 + i, 0, [i + 1, x[i], y[i]], (c) => (c ? { cls: 'input' } : {}));
      const xr = `$B$4:$B$${3 + n}`, yr = `$C$4:$C$${3 + n}`; const r0 = 5 + n;
      S.label('A' + (r0 + 1), 'Normal-equation matrix Σxⁱ⁺ʲ'); S.label(addr(m + 3, r0), 'Σxⁱy');
      for (let i = 0; i <= m; i++) { for (let j = 0; j <= m; j++) S.set(addr(1 + j, r0 + i), i + j === 0 ? `=COUNT(${xr})` : `=SUMPRODUCT(${xr}^${i + j})`); S.set(addr(m + 4, r0 + i), i === 0 ? `=SUM(${yr})` : `=SUMPRODUCT(${xr}^${i},${yr})`); }
      const A = `$B$${r0 + 1}:$${idxToCol(m + 1)}$${r0 + m + 1}`, B = `$${idxToCol(m + 4)}$${r0 + 1}:$${idxToCol(m + 4)}$${r0 + m + 1}`;
      const r1 = r0 + m + 2; S.hdr(r1, 0, ['coef', 'value']);
      for (let i = 0; i <= m; i++) { S.at(0, r1 + 1 + i, 'a' + i, { cls: 'label' }); S.at(1, r1 + 1 + i, `=INDEX(MMULT(MINVERSE(${A}),${B}),${i + 1},1)`, { cls: 'out' }); }
      const coef = (i) => `$B$${r1 + 2 + i}`;
      for (let i = 0; i < n; i++) S.at(3, 3 + i, '=' + Array.from({ length: m + 1 }, (_, k) => `${coef(k)}*B${4 + i}^${k}`).join('+'));
      S.at(3, 2, 'ŷ', { cls: 'hdr' }); S.at(4, 2, '(y−ŷ)²', { cls: 'hdr' }); S.at(5, 2, '(y−ȳ)²', { cls: 'hdr' });
      for (let i = 0; i < n; i++) { S.at(4, 3 + i, `=(C${4 + i}-D${4 + i})^2`); S.at(5, 3 + i, `=(C${4 + i}-AVERAGE(${yr}))^2`); }
      const r2 = r1 + m + 3; S.label('A' + (r2 + 1), 'r²'); S.out('B' + (r2 + 1), `=1-SUM(E4:E${3 + n})/SUM(F4:F${3 + n})`);
      S.label('A' + (r2 + 2), 's_y/x'); S.set('B' + (r2 + 2), `=SQRT(SUM(E4:E${3 + n})/(${n}-${m + 1}))`);
      S.note('Σxᵏ sums use SUMPRODUCT(range^k); coefficients solve the normal equations with MMULT(MINVERSE(·),·). Excel’s trendline (Polynomial, order ' + m + ') gives the same numbers.');
      return S.build();
    }
    const M = MODELS[p.model]; S.title_('A1', `Least-squares fit: ${M.label}${p.model !== 'linear' ? ' (linearized)' : ''}`);
    S.hdr(2, 0, ['i', 'x', 'y', 'X = ' + M.xl, 'Y = ' + M.yl, 'X²', 'X·Y', '(Y − Ȳ)²', '(Y − a₀ − a₁X)²']);
    for (let i = 0; i < n; i++) { const r = 4 + i; S.row(3 + i, 0, [i + 1, x[i], y[i], '=' + M.XL('B' + r), '=' + M.YL('C' + r), `=D${r}^2`, `=D${r}*E${r}`, `=(E${r}-$E$${6 + n})^2`, `=(E${r}-$B$${9 + n}-$B$${8 + n}*D${r})^2`], (c) => (c === 1 || c === 2 ? { cls: 'input' } : {})); }
    const sr = 5 + n; S.at(0, sr - 1, 'Σ', { cls: 'hdr' }); ['D', 'E', 'F', 'G', 'H', 'I'].forEach((c) => S.set(`${c}${sr}`, `=SUM(${c}4:${c}${3 + n})`, { cls: 'key' }));
    S.label('A' + (sr + 1), 'mean'); S.set('D' + (sr + 1), `=D${sr}/${n}`); S.set('E' + (sr + 1), `=E${sr}/${n}`);
    S.label('A' + (sr + 3), 'a₁ (slope)'); S.out('B' + (sr + 3), `=(${n}*G${sr}-D${sr}*E${sr})/(${n}*F${sr}-D${sr}^2)`);
    S.label('A' + (sr + 4), 'a₀ (intercept)'); S.out('B' + (sr + 4), `=E${sr + 1}-B${sr + 3}*D${sr + 1}`);
    S.label('A' + (sr + 5), 'r² (in X–Y)'); S.set('B' + (sr + 5), `=(H${sr}-I${sr})/H${sr}`);
    S.label('A' + (sr + 6), 's_y/x'); S.set('B' + (sr + 6), `=SQRT(I${sr}/(${n}-2))`);
    S.label('A' + (sr + 7), 'check: SLOPE / INTERCEPT / RSQ'); S.set('B' + (sr + 7), `=SLOPE(E4:E${3 + n},D4:D${3 + n})`); S.set('C' + (sr + 7), `=INTERCEPT(E4:E${3 + n},D4:D${3 + n})`); S.set('D' + (sr + 7), `=RSQ(E4:E${3 + n},D4:D${3 + n})`);
    if (p.model !== 'linear') {
      S.label('A' + (sr + 9), 'back-transform α'); S.out('B' + (sr + 9), p.model === 'exp' ? `=EXP(B${sr + 4})` : p.model === 'power' ? `=10^B${sr + 4}` : `=1/B${sr + 4}`);
      S.label('A' + (sr + 10), 'back-transform β'); S.out('B' + (sr + 10), p.model === 'sat' ? `=B${sr + 3}/B${sr + 4}` : `=B${sr + 3}`);
    }
    S.note('Columns D–E transform the data so the model becomes a straight line; the classic sums table then gives a₀ and a₁.');
    S.note('Excel shortcut: insert a scatter chart ▸ Add Trendline (' + (p.model === 'exp' ? 'Exponential' : p.model === 'power' ? 'Power' : 'Linear') + ') ▸ Display equation & R². LINEST(y, x) returns {slope, intercept}.');
    return S.build();
  }
  function regPy(p) {
    const lin = { linear: 'lambda x, a0, a1: a0 + a1*x', exp: 'lambda x, a, b: a*np.exp(b*x)', power: 'lambda x, a, b: a*x**b', sat: 'lambda x, a, b: a*x/(b + x)' }[p.model];
    return `# Least-squares regression: ${MODELS[p.model].label}
import numpy as np
from scipy.optimize import curve_fit
import matplotlib.pyplot as plt

x = np.array([${p.xs}], dtype=float)
y = np.array([${p.ys}], dtype=float)
n = len(x)

def stats(y, yhat, n_par):
    Sr = np.sum((y - yhat)**2); St = np.sum((y - y.mean())**2)
    return 1 - Sr/St, np.sqrt(Sr/(len(y) - n_par))
${p.model === 'poly' ? `
m = ${p.m}
a = np.polyfit(x, y, m)                 # highest power first
f = np.poly1d(a)
r2, syx = stats(y, f(x), m + 1)
print("polynomial coefficients (a_m ... a_0):", np.round(a, 6))
print(f"r^2 = {r2:.6f}   s_y/x = {syx:.5f}")
xs = np.linspace(x.min(), x.max(), 200)
plt.plot(xs, f(xs), 'r', label=f'degree {m} fit')` : `
X, Y = ${{ linear: 'x, y', exp: 'x, np.log(y)', power: 'np.log10(x), np.log10(y)', sat: '1/x, 1/y' }[p.model]}       # linearize
a1 = (n*np.sum(X*Y) - X.sum()*Y.sum()) / (n*np.sum(X**2) - X.sum()**2)
a0 = Y.mean() - a1*X.mean()
print(f"linearized fit: a0 = {a0:.6f}, a1 = {a1:.6f}")
alpha, beta = ${{ linear: 'a0, a1', exp: 'np.exp(a0), a1', power: '10**a0, a1', sat: '1/a0, a1/a0' }[p.model]}
model = ${lin}
r2, syx = stats(y, model(x, alpha, beta), 2)
print(f"back-transformed: alpha = {alpha:.6g}, beta = {beta:.6g},  r^2 (in y) = {r2:.6f}, s_y/x = {syx:.4g}")

# direct nonlinear least squares for comparison
popt, _ = curve_fit(model, x, y, p0=[alpha, beta], maxfev=10000)
r2c, _ = stats(y, model(x, *popt), 2)
print(f"scipy curve_fit : alpha = {popt[0]:.6g}, beta = {popt[1]:.6g},  r^2 = {r2c:.6f}")
xs = np.linspace(x.min(), x.max(), 200)
plt.plot(xs, model(xs, alpha, beta), 'r', label='linearized LS')
plt.plot(xs, model(xs, *popt), 'g--', label='curve_fit')`}
plt.plot(x, y, 'ko', label='data'); plt.xlabel('${p.xn || 'x'}'); plt.ylabel('${p.yn || 'y'}'); plt.legend(); plt.grid(alpha=.3)
plt.show()
`;
  }

  // ---------------------------------------------------------------- multiple linear regression
  function MultiView({ p, set, pkey }) {
    const x1 = parse(p.x1), x2 = parse(p.x2), y = parse(p.ys); const n = Math.min(x1.length, x2.length, y.length);
    const R = useMemo(() => N.multiReg(Array.from({ length: n }, (_, i) => [x1[i], x2[i]]), y.slice(0, n)), [pkey]);
    const yh = Array.from({ length: n }, (_, i) => R.a[0] + R.a[1] * x1[i] + R.a[2] * x2[i]);
    return html`<${Two} left=${html`
      <${Panel} title="Data y = a₀ + a₁x₁ + a₂x₂">
        ${[['x1', 'x₁'], ['x2', 'x₂'], ['ys', 'y']].map(([k, l]) => html`<label key=${k} class="field mt-1"><span class="field-l">${l}</span><input class="inp mono" value=${p[k]} onChange=${(e) => set({ [k]: e.target.value })} /></label>`)}
      <//>
      <${Panel} title="Normal equations  (ZᵀZ) a = Zᵀy"><${Tex} block tex=${'\\begin{bmatrix}' + R.A.map((r) => r.map((v) => fmt(v, 5)).join('&')).join('\\\\') + '\\end{bmatrix}\\begin{bmatrix}a_0\\\\a_1\\\\a_2\\end{bmatrix}=\\begin{bmatrix}' + R.b.map((v) => fmt(v, 5)).join('\\\\') + '\\end{bmatrix}'} />
        <${Tex} block tex=${`y=${fmt(R.a[0], 5)}${R.a[1] < 0 ? '-' : '+'}${fmt(Math.abs(R.a[1]), 5)}x_1${R.a[2] < 0 ? '-' : '+'}${fmt(Math.abs(R.a[2]), 5)}x_2`} />
        <div class="stats"><${Stat} label="r²" value=${fmt(R.r2, 6)} tone=${R.r2 > 0.95 ? 'good' : ''} /><${Stat} label="s_y/x" value=${fmt(R.syx, 5)} /></div><//>
      <${Callout} kind="eng" title="Example">Battery-powered node: current draw y (mA) depends on CPU clock x₁ (MHz) and radio duty cycle x₂ (%). The coefficients are the per-unit costs of each factor.<//>
    `} right=${html`
      <${Panel} title="Predicted vs measured (perfect fit = diagonal)"><${Plot} x=${span([...y, ...yh])} y=${span([...y, ...yh])} h=${330} xLabel="measured y" yLabel="predicted ŷ" layers=${[{ type: 'fn', f: (t) => t, color: 'var(--muted)', dash: true, noAuto: true }, { type: 'pts', pts: y.slice(0, n).map((v, i) => [v, yh[i]]), color: 'var(--s1)', r: 6 }]} /><//>
      <${Panel} title="Table"><${Table} rows=${y.slice(0, n).map((v, i) => ({ i: i + 1, x1: x1[i], x2: x2[i], y: v, yh: yh[i], e: v - yh[i] }))} cols=${[{ k: 'i', label: 'i' }, { k: 'x1', label: 'x₁' }, { k: 'x2', label: 'x₂' }, { k: 'y', label: 'y' }, { k: 'yh', label: 'ŷ', dp: 5 }, { k: 'e', label: 'residual', dp: 5 }]} /><//>`} />`;
  }
  function multiSheet(p) {
    const x1 = parse(p.x1), x2 = parse(p.x2), y = parse(p.ys); const n = Math.min(x1.length, x2.length, y.length); const S = new SheetBuilder();
    S.title_('A1', 'Multiple linear regression: a = (ZᵀZ)⁻¹Zᵀy with Excel array functions');
    S.hdr(2, 0, ['1', 'x₁', 'x₂', 'y', 'ŷ', '(y−ŷ)²', '(y−ȳ)²']);
    const Z = `$A$4:$C$${3 + n}`, Y = `$D$4:$D$${3 + n}`;
    for (let i = 0; i < n; i++) { const r = 4 + i; S.row(3 + i, 0, [1, x1[i], x2[i], y[i], `=$I$4+$I$5*B${r}+$I$6*C${r}`, `=(D${r}-E${r})^2`, `=(D${r}-AVERAGE(${Y}))^2`], (c) => (c >= 1 && c <= 3 ? { cls: 'input' } : {})); }
    S.hdr(2, 7, ['coef', 'value']);
    for (let k = 0; k < 3; k++) { S.at(7, 3 + k, 'a' + k, { cls: 'label' }); S.at(8, 3 + k, `=INDEX(MMULT(MINVERSE(MMULT(TRANSPOSE(${Z}),${Z})),MMULT(TRANSPOSE(${Z}),${Y})),${k + 1},1)`, { cls: 'out' }); }
    S.at(7, 7, 'r²', { cls: 'label' }); S.at(8, 7, `=1-SUM(F4:F${3 + n})/SUM(G4:G${3 + n})`, { cls: 'out' });
    S.note('Column A of ones carries the intercept. Excel’s LINEST(D4:D' + (3 + n) + ', B4:C' + (3 + n) + ') returns the same coefficients (in reverse order).');
    return S.build();
  }
  function multiPy(p) {
    return `# Multiple linear regression y = a0 + a1 x1 + a2 x2
import numpy as np

x1 = np.array([${p.x1}], dtype=float)
x2 = np.array([${p.x2}], dtype=float)
y  = np.array([${p.ys}], dtype=float)
Z = np.column_stack([np.ones_like(x1), x1, x2])
a = np.linalg.solve(Z.T @ Z, Z.T @ y)            # normal equations
a_lstsq = np.linalg.lstsq(Z, y, rcond=None)[0]   # numerically preferred (QR/SVD)
yhat = Z @ a
r2 = 1 - np.sum((y - yhat)**2) / np.sum((y - y.mean())**2)
print("normal equations:", np.round(a, 6))
print("numpy lstsq     :", np.round(a_lstsq, 6))
print(f"r^2 = {r2:.6f}")
`;
  }

  // ---------------------------------------------------------------- interpolation
  const INTP = [
    { id: 'ln', label: 'Estimate ln 2 from ln-table', params: { xs: '1, 4, 6, 5', ys: '0, 1.386294, 1.791759, 1.609438', xe: 2, truef: 'LN(x)' } },
    { id: 'therm', label: 'Thermistor R–T table (kΩ)', params: { xs: '0, 10, 20, 30, 40', ys: '32.65, 19.90, 12.49, 8.06, 5.33', xe: 25, truef: '' } },
    { id: 'runge', label: 'Runge 1/(1+25x²), 11 points', params: { xs: '-1,-0.8,-0.6,-0.4,-0.2,0,0.2,0.4,0.6,0.8,1', ys: '0.0385,0.0588,0.1,0.2,0.5,1,0.5,0.2,0.1,0.0588,0.0385', xe: 0.9, truef: '1/(1+25*x^2)' } },
    { id: 'sin', label: 'sin x samples', params: { xs: '0, 1, 2, 3, 4', ys: '0, 0.841471, 0.909297, 0.141120, -0.756802', xe: 2.5, truef: 'SIN(x)' } },
  ];
  function InterpView({ p, set, pkey }) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); x.length = y.length = n;
    const T = useMemo(() => N.divDiff(x, y), [pkey]);
    const truef = p.truef ? NM.F.compile(p.truef) : null;
    const s = useStepper(n, pkey, { ms: 1100 }); const ord = s.k;
    const Pn = (t) => N.newtonEval(x, T, t, ord);
    const terms = Array.from({ length: n }, (_, j) => T[j][0]);
    const est = Pn(p.xe); const nextTerm = ord < n - 1 ? T[ord + 1][0] * x.slice(0, ord + 1).reduce((a, xi) => a * (p.xe - xi), 1) : NaN;
    const xr = span([...x, p.xe], 0.1);
    const basisCols = ['var(--s1)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s6)', 'var(--s7)'];
    return html`<${Two} left=${html`
      <${Panel} title="Data points (any order)"><${DataIn} p=${p} set=${set} />
        <div class="grid-ctl mt-2"><${NumIn} label="interpolate at x =" value=${p.xe} onChange=${(v) => set({ xe: v })} /></div>
        <div class="mt-2"><${FnIn} label="true f(x) (optional, for error)" value=${p.truef || '0*x'} onChange=${(v) => set({ truef: v === '0*x' ? '' : v })} /></div>
        <div class="mt-2"><${Seg} value=${p.method} options=${[['newton', 'Newton divided differences'], ['lagrange', 'Lagrange']]} onChange=${(v) => set({ method: v })} /></div><//>
      <${Panel} title="Formulas"><div class="eqs">${p.method === 'newton' ? html`
        <${Tex} block tex="f_n(x)=b_0+b_1(x-x_0)+\\dots+b_n(x-x_0)\\cdots(x-x_{n-1})" />
        <${Tex} block tex="b_k=f[x_k,\\dots,x_0],\\quad f[x_i,x_j]=\\frac{f(x_i)-f(x_j)}{x_i-x_j}" />
        <${Tex} block tex="R_n\\approx f[x_{n+1},\\dots,x_0](x-x_0)\\cdots(x-x_n)" />` : html`
        <${Tex} block tex="f_n(x)=\\sum_{i=0}^{n}L_i(x)f(x_i),\\quad L_i(x)=\\prod_{j\\ne i}\\frac{x-x_j}{x_i-x_j}" />`}</div>
        <div class="stats"><${Stat} label=${'f' + ord + '(' + p.xe + ')'} value=${fmt(est, 8)} />${truef ? html`<${Stat} label="true" value=${fmt(truef(p.xe), 8)} /><${Stat} label="εt %" value=${fmt(Math.abs((truef(p.xe) - est) / truef(p.xe)) * 100, 4)} />` : null}<${Stat} label="error estimate Rₙ" value=${fmt(nextTerm, 4)} /></div><//>
      <${Callout} kind="warn" title="Runge phenomenon">High-order polynomials through equally spaced points oscillate wildly near the ends (try the Runge preset at order 10). Use low order near the point of interest, Chebyshev nodes, or splines.<//>
    `} right=${html`
      <${Panel} title=${`Order ${ord} interpolating polynomial (uses x₀ … x${ord})`}>
        <${Player} s=${s} label="order" />
        <${Plot} x=${xr} h=${330} xLabel="x" yLabel="y" legend=${[{ label: 'data', color: 'var(--text)' }, { label: 'fₙ(x)', color: 'var(--s2)' }, ...(truef ? [{ label: 'true f', color: 'var(--muted)', dash: true }] : []), ...(p.method === 'lagrange' ? [{ label: 'Lᵢ(x)·f(xᵢ) terms', color: 'var(--s1)' }] : [])]}
          y=${span([...y, ...(truef ? [] : [])], 0.5)}
          layers=${[...(truef ? [{ type: 'fn', f: truef, color: 'var(--muted)', dash: true, w: 1.5, noAuto: true }] : []),
            ...(p.method === 'lagrange' ? x.slice(0, ord + 1).map((_, i) => ({ type: 'fn', f: (t) => y[i] * N.lagrangeL(x.slice(0, ord + 1), i, t), color: basisCols[i % 6], w: 1.2, dash: '4 3', noAuto: true })) : []),
            { type: 'fn', f: Pn, color: 'var(--s2)', w: 3, noAuto: true },
            { type: 'pts', pts: x.map((xi, i) => [xi, y[i]]), color: 'var(--muted)', r: 5, hollow: true }, { type: 'pts', pts: x.slice(0, ord + 1).map((xi, i) => [xi, y[i]]), color: 'var(--text)', r: 5.5 },
            { type: 'vline', x: p.xe, color: 'var(--s5)', label: 'x' }, { type: 'pts', pts: [[p.xe, est]], color: 'var(--s5)', r: 7 }]} />
      <//>
      <${Panel} title="Divided-difference table (top diagonal = Newton coefficients bₖ)">
        <${Table} rows=${x.map((xi, i) => ({ i, xi, ...Object.fromEntries(T.map((col, j) => ['d' + j, col[i]])) }))} cols=${[{ k: 'i', label: 'i' }, { k: 'xi', label: 'xᵢ' }, ...T.map((_, j) => ({ label: j === 0 ? 'f[xᵢ]' : j === 1 ? 'f[xᵢ,xᵢ₊₁]' : `${j}th`, f: (r) => (r['d' + j] === undefined ? '' : r['d' + j]), dp: 6 }))]} hi=${0} />
        <div class="eqs"><${Tex} block tex=${'f_{' + ord + '}(x)=' + terms.slice(0, ord + 1).map((b, j) => (j ? (b < 0 ? '-' : '+') : '') + fmt(j ? Math.abs(b) : b, 5) + x.slice(0, j).map((xi) => `(x${xi < 0 ? '+' : '-'}${fmt(Math.abs(xi), 4)})`).join('')).join('')} /></div>
      <//>`} />`;
  }
  function interpSheet(p) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); const S = new SheetBuilder();
    S.title_('A1', "Newton's divided differences + Lagrange — interpolate at x");
    S.label('A3', 'x (target)'); S.input('B3', p.xe);
    S.hdr(4, 0, ['i', 'xᵢ', 'f[xᵢ]', ...Array.from({ length: n - 1 }, (_, j) => `${j + 1}st/nd/th DD`.replace('1st/nd/th', '1st').replace('2st/nd/th', '2nd').replace('3st/nd/th', '3rd').replace(/(\d)st\/nd\/th/, '$1th'))]);
    for (let i = 0; i < n; i++) { S.at(0, 5 + i, i); S.input(addr(1, 5 + i), x[i]); S.input(addr(2, 5 + i), y[i]); }
    for (let j = 1; j < n; j++) for (let i = 0; i < n - j; i++) S.set(addr(2 + j, 5 + i), `=(${addr(1 + j, 6 + i)}-${addr(1 + j, 5 + i)})/(B${6 + i + j}-B${6 + i})`);
    const r0 = 6 + n; S.hdr(r0, 0, ['order n', 'bₙ', 'Π(x − xⱼ)', 'term', 'fₙ(x)']);
    for (let k = 0; k < n; k++) { const R = r0 + 2 + k; S.row(R - 1, 0, [k, '=' + addr(2 + k, 5), k === 0 ? 1 : `=C${R - 1}*($B$3-B${5 + k})`, `=B${R}*C${R}`, k === 0 ? `=D${R}` : `=E${R - 1}+D${R}`]); }
    const r1 = r0 + n + 2; S.hdr(r1, 0, ['i', 'Lᵢ(x)', 'Lᵢ(x)·f(xᵢ)']);
    for (let i = 0; i < n; i++) { const R = r1 + 2 + i; const prod = Array.from({ length: n }, (_, j) => (j === i ? null : `($B$3-B${6 + j})/(B${6 + i}-B${6 + j})`)).filter(Boolean).join('*'); S.row(R - 1, 0, [i, '=' + prod, `=B${R}*C${6 + i}`]); }
    S.label('A' + (r1 + n + 3), 'Lagrange fₙ(x)'); S.out('C' + (r1 + n + 3), `=SUM(C${r1 + 2}:C${r1 + 1 + n})`);
    S.note('Column E shows the Newton estimate improving as each order is added; the last value equals the Lagrange sum.');
    return S.build();
  }
  function interpPy(p) {
    return `# Newton divided-difference and Lagrange interpolation
import numpy as np
from scipy.interpolate import lagrange, BarycentricInterpolator
import matplotlib.pyplot as plt

x = np.array([${p.xs}], dtype=float)
y = np.array([${p.ys}], dtype=float)
xe = ${p.xe}

def divided_diff(x, y):
    n = len(x); T = np.zeros((n, n)); T[:, 0] = y
    for j in range(1, n):
        T[:n-j, j] = (T[1:n-j+1, j-1] - T[:n-j, j-1]) / (x[j:] - x[:n-j])
    return T

def newton_eval(x, b, t, order):
    s, prod = 0.0, 1.0
    for k in range(order + 1):
        s += b[k] * prod
        prod *= (t - x[k])
    return s

T = divided_diff(x, y)
b = T[0]
print("Newton coefficients b_k:", np.round(b, 6))
for order in range(len(x)):
    print(f"order {order}: f({xe}) = {newton_eval(x, b, xe, order):.8f}")
${p.truef ? `true = ${NM.F.toPython(p.truef, { x: 'xe' })}\nprint(f"true value = {true:.8f}")\n` : ''}
print("scipy lagrange          :", lagrange(x, y)(xe))
print("BarycentricInterpolator :", BarycentricInterpolator(x, y)(xe))
xs = np.linspace(x.min(), x.max(), 300)
plt.plot(xs, BarycentricInterpolator(x, y)(xs), label=f'degree {len(x)-1} polynomial')
plt.plot(x, y, 'ko'); plt.plot(xe, newton_eval(x, b, xe, len(x)-1), 'rs', label='estimate')
plt.legend(); plt.grid(alpha=.3); plt.show()
`;
  }

  // ---------------------------------------------------------------- splines
  function SplineView({ p, set, pkey }) {
    const x0 = parse(p.xs), y0 = parse(p.ys); const idx = x0.map((_, i) => i).sort((a, b) => x0[a] - x0[b]); const x = idx.map((i) => x0[i]), y = idx.map((i) => y0[i]); const n = Math.min(x.length, y.length);
    const sp = useMemo(() => ({ linear: { f: N.linSpline(x, y) }, quad: N.quadSpline(x, y), cubic: N.cubicSpline(x, y) }), [pkey]);
    const T = useMemo(() => N.divDiff(x, y), [pkey]);
    const S = sp[p.kind]; const truef = p.truef ? NM.F.compile(p.truef) : null;
    const s = useStepper(n - 1, pkey, { ms: 700 }); const seg = s.k;
    const segF = (i) => (t) => (t >= x[i] && t <= x[i + 1] ? S.f(t) : NaN);
    const xr = span(x, 0.04);
    return html`<${Two} left=${html`
      <${Panel} title="Knots (x sorted automatically)"><${DataIn} p=${p} set=${set} />
        <div class="mt-2"><${Seg} value=${p.kind} options=${[['linear', 'Linear'], ['quad', 'Quadratic'], ['cubic', 'Natural cubic']]} onChange=${(v) => set({ kind: v })} /></div>
        <div class="grid-ctl mt-2"><${NumIn} label="look up at x =" value=${p.xe} onChange=${(v) => set({ xe: v })} /><${Stat} label="spline value" value=${fmt(S.f(p.xe), 7)} /></div>
        <label class="chk mt-2"><input type="checkbox" checked=${!!p.showPoly} onChange=${(e) => set({ showPoly: e.target.checked })} /> overlay single high-degree polynomial</label><//>
      <${Panel} title="Conditions"><div class="eqs">${p.kind === 'cubic' ? html`
        <${Tex} block tex="s_i(x)=a_i+b_i(x-x_i)+c_i(x-x_i)^2+d_i(x-x_i)^3" />
        <${Tex} block tex="h_{i-1}c_{i-1}+2(h_{i-1}+h_i)c_i+h_ic_{i+1}=3\\left(\\tfrac{\\Delta y_i}{h_i}-\\tfrac{\\Delta y_{i-1}}{h_{i-1}}\\right)" />
        <div class="muted" style=${{ fontSize: '.85rem' }}>Continuous value, slope and curvature at every knot; natural ends c₀ = cₙ = 0 → a tridiagonal system (Thomas algorithm).</div>` : p.kind === 'quad' ? html`<${Tex} block tex="s_i(x)=a_i(x-x_i)^2+b_i(x-x_i)+c_i,\\ \\ a_0=0" /><div class="muted" style=${{ fontSize: '.85rem' }}>Continuous value and slope; curvature jumps at knots.</div>` : html`<${Tex} block tex="s_i(x)=y_i+\\frac{y_{i+1}-y_i}{x_{i+1}-x_i}(x-x_i)" /><div class="muted" style=${{ fontSize: '.85rem' }}>Exactly what a firmware lookup table does — cheap, but slope jumps at knots.</div>`}</div><//>
      <${Callout} kind="eng" title="Lookup tables in embedded systems">Store a few calibration points in flash; at run time find the segment (binary search / MATCH) and evaluate a low-order piece. Cubic splines give smooth, overshoot-free curves for thermistors, gamma correction and motor maps.<//>
    `} right=${html`
      <${Panel} title=${'Building the spline segment by segment — segment ' + (seg + 1) + ' of ' + (n - 1)}>
        <${Player} s=${s} label="segment" />
        <${Plot} x=${xr} h=${340} xLabel="x" yLabel="y" legend=${[{ label: 'spline', color: 'var(--s2)' }, ...(p.showPoly ? [{ label: `degree ${n - 1} polynomial`, color: 'var(--s4)', dash: true }] : []), ...(truef ? [{ label: 'true f', color: 'var(--muted)', dash: true }] : [])]}
          y=${span(y, 0.35)} layers=${[...(truef ? [{ type: 'fn', f: truef, color: 'var(--muted)', dash: true, w: 1.4 }] : []), ...(p.showPoly ? [{ type: 'fn', f: (t) => N.newtonEval(x, T, t), color: 'var(--s4)', dash: true, w: 2, noAuto: true }] : []),
            { type: 'band', x1: x[seg], x2: x[seg + 1], color: 'var(--s5)', opacity: 0.12 },
            ...Array.from({ length: seg + 1 }, (_, i) => ({ type: 'fn', f: segF(i), color: i === seg ? 'var(--s2)' : 'var(--s1)', w: i === seg ? 4 : 2.6, n: 120, domain: [x[i], x[i + 1]] })),
            { type: 'pts', pts: x.map((xi, i) => [xi, y[i]]), color: 'var(--text)', r: 5 }, { type: 'vline', x: p.xe, color: 'var(--s5)' }, { type: 'pts', pts: [[p.xe, S.f(p.xe)]], color: 'var(--s5)', r: 7 }]} />
      <//>
      ${p.kind !== 'linear' ? html`<${Panel} title="Segment coefficients"><${Table} hi=${seg} onRow=${s.setK} maxH=${220} rows=${x.slice(0, -1).map((xi, i) => p.kind === 'cubic' ? { i, int: `[${fmt(xi, 4)}, ${fmt(x[i + 1], 4)}]`, a: y[i], b: S.b[i], c: S.c[i], d: S.d[i] } : { i, int: `[${fmt(xi, 4)}, ${fmt(x[i + 1], 4)}]`, a: S.coef[i][0], b: S.coef[i][1], c: S.coef[i][2] })} cols=${p.kind === 'cubic' ? [{ k: 'i', label: 'i' }, { k: 'int', label: 'interval' }, { k: 'a', label: 'aᵢ', dp: 6 }, { k: 'b', label: 'bᵢ', dp: 6 }, { k: 'c', label: 'cᵢ', dp: 6 }, { k: 'd', label: 'dᵢ', dp: 6 }] : [{ k: 'i', label: 'i' }, { k: 'int', label: 'interval' }, { k: 'a', label: 'aᵢ (x²)', dp: 6 }, { k: 'b', label: 'bᵢ (x)', dp: 6 }, { k: 'c', label: 'cᵢ', dp: 6 }]} /><//>` : null}`} />`;
  }
  function splineSheet(p) {
    const x0 = parse(p.xs), y0 = parse(p.ys); const idx = x0.map((_, i) => i).sort((a, b) => x0[a] - x0[b]); const x = idx.map((i) => x0[i]), y = idx.map((i) => y0[i]); const n = x.length;
    const S = new SheetBuilder(); S.title_('A1', 'Natural cubic spline (Thomas algorithm) + linear lookup table');
    S.hdr(2, 0, ['i', 'xᵢ', 'yᵢ', 'hᵢ', 'sub', 'diag', 'super', 'rhs', "c' (sweep)", "d' (sweep)", 'cᵢ', 'bᵢ', 'dᵢ']);
    for (let i = 0; i < n; i++) {
      const r = 4 + i; const last = i === n - 1, first = i === 0;
      S.row(3 + i, 0, [i, x[i], y[i], last ? '' : `=B${r + 1}-B${r}`,
        first || last ? 0 : `=D${r - 1}`, first || last ? 1 : `=2*(D${r - 1}+D${r})`, first || last ? 0 : `=D${r}`, first || last ? 0 : `=3*((C${r + 1}-C${r})/D${r}-(C${r}-C${r - 1})/D${r - 1})`,
        first ? `=G${r}/F${r}` : `=G${r}/(F${r}-E${r}*I${r - 1})`, first ? `=H${r}/F${r}` : `=(H${r}-E${r}*J${r - 1})/(F${r}-E${r}*I${r - 1})`,
        last ? `=J${r}` : `=J${r}-I${r}*K${r + 1}`, last ? '' : `=(C${r + 1}-C${r})/D${r}-D${r}*(2*K${r}+K${r + 1})/3`, last ? '' : `=(K${r + 1}-K${r})/(3*D${r})`], (c) => (c === 1 || c === 2 ? { cls: 'input' } : {}));
    }
    const r0 = 6 + n; S.title_('A' + r0, 'Lookup at x'); S.input('B' + r0, p.xe);
    const xr = `$B$4:$B$${3 + n}`;
    S.label('A' + (r0 + 1), 'segment k = MATCH(x, xᵢ)'); S.set('B' + (r0 + 1), `=MIN(MATCH(B${r0},${xr},1),${n - 1})`);
    const k = `B${r0 + 1}`; const I = (col) => `INDEX($${col}$4:$${col}$${3 + n},${k})`;
    S.label('A' + (r0 + 2), 's = x − xₖ'); S.set('B' + (r0 + 2), `=B${r0}-${I('B')}`);
    S.label('A' + (r0 + 3), 'cubic spline value'); S.out('B' + (r0 + 3), `=${I('C')}+${I('L')}*B${r0 + 2}+${I('K')}*B${r0 + 2}^2+${I('M')}*B${r0 + 2}^3`);
    S.label('A' + (r0 + 4), 'linear lookup value'); S.out('B' + (r0 + 4), `=${I('C')}+(INDEX($C$4:$C$${3 + n},${k}+1)-${I('C')})/(INDEX($B$4:$B$${3 + n},${k}+1)-${I('B')})*B${r0 + 2}`);
    S.note('Columns E–H hold the tridiagonal system for cᵢ; I–J are the Thomas forward sweep, K is back substitution.');
    S.note('MATCH(x, knots, 1) finds the segment — the same binary search a firmware lookup table performs.');
    return S.build();
  }
  function splinePy(p) {
    return `# Splines and lookup tables
import numpy as np
from scipy.interpolate import CubicSpline, interp1d
import matplotlib.pyplot as plt

x = np.array([${p.xs}], dtype=float); y = np.array([${p.ys}], dtype=float)
o = np.argsort(x); x, y = x[o], y[o]
xe = ${p.xe}
cs = CubicSpline(x, y, bc_type='natural')
lin = interp1d(x, y)
quad = interp1d(x, y, kind='quadratic')
print(f"linear lookup     s({xe}) = {float(lin(xe)):.8f}")
print(f"quadratic spline  s({xe}) = {float(quad(xe)):.8f}  (scipy's not-a-knot variant)")
print(f"natural cubic     s({xe}) = {float(cs(xe)):.8f}")
print("\\ncubic coefficients per segment [d, c, b, a] (highest power first):")
print(np.round(cs.c.T, 6))
xs = np.linspace(x.min(), x.max(), 400)
plt.plot(xs, lin(xs), label='linear'); plt.plot(xs, cs(xs), label='natural cubic')
plt.plot(xs, np.polyval(np.polyfit(x, y, len(x) - 1), xs), '--', label=f'degree {len(x)-1} polynomial')
plt.plot(x, y, 'ko'); plt.ylim(y.min() - 0.5*np.ptp(y), y.max() + 0.5*np.ptp(y)); plt.legend(); plt.grid(alpha=.3)
plt.show()
`;
  }

  NM.w07 = { fitOf, MODELS };
  NM.addWeek({
    week: 7, clo: 'CLO 3', title: 'Curve Fitting & Interpolation',
    outcome: 'Fit models to data using least-squares regression, and estimate intermediate values using interpolating polynomials and splines.',
    lab: 'Lab Activity 6 — Calibration Curve of a Sensor Using Regression and Spline Interpolation',
    lessons: [
      { id: 'reg', title: 'Least-Squares Regression & Linearization', short: 'Regression', blurb: 'Fit linear, exponential, power, saturation-growth and polynomial models; r², standard error, residuals.', defaults: { m: 2, model: 'linear' }, presets: REGP, View: RegView, sheet: regSheet, python: regPy },
      { id: 'multireg', title: 'Multiple Linear Regression', short: 'Multiple regression', blurb: 'y = a₀ + a₁x₁ + a₂x₂ via the normal equations.', defaults: {},
        presets: [{ id: 'power', label: 'IoT node current vs clock & radio duty', params: { x1: '8, 16, 16, 32, 32, 48, 48, 64', x2: '5, 5, 20, 10, 30, 15, 40, 25', ys: '4.1, 6.0, 9.2, 10.1, 14.6, 13.0, 19.5, 18.4' } }, { id: 'chapra', label: 'Chapra exact plane', params: { x1: '0, 2, 2.5, 1, 4, 7', x2: '0, 1, 2, 3, 6, 2', ys: '5, 10, 9, 0, 3, 27' } }],
        View: MultiView, sheet: multiSheet, python: multiPy },
      { id: 'interp', title: 'Newton & Lagrange Interpolation', short: 'Interpolation', blurb: 'Add one order at a time; divided differences, Lagrange basis polynomials and the interpolation error.', defaults: { method: 'newton' }, presets: INTP, View: InterpView, sheet: interpSheet, python: interpPy },
      { id: 'spline', title: 'Splines & Lookup Tables', short: 'Splines', blurb: 'Linear, quadratic and natural cubic splines vs. one high-degree polynomial; firmware lookup tables.', defaults: { kind: 'cubic', showPoly: true },
        presets: [{ id: 'runge', label: 'Runge data — spline vs polynomial', params: { xs: '-1,-0.8,-0.6,-0.4,-0.2,0,0.2,0.4,0.6,0.8,1', ys: '0.0385,0.0588,0.1,0.2,0.5,1,0.5,0.2,0.1,0.0588,0.0385', xe: 0.9, truef: '1/(1+25*x^2)' } }, { id: 'therm', label: 'Thermistor lookup table', params: { xs: '0, 10, 20, 30, 40, 50', ys: '32.65, 19.90, 12.49, 8.06, 5.33, 3.60', xe: 25, truef: '' } }, { id: 'chapra', label: 'Chapra 4 knots', params: { xs: '3, 4.5, 7, 9', ys: '2.5, 1, 2.5, 0.5', xe: 5, truef: '' } }, { id: 'gamma', label: 'Display gamma curve (8 knots)', params: { xs: '0, 32, 64, 96, 128, 160, 192, 255', ys: '0, 3, 13, 31, 56, 90, 133, 255', xe: 100, truef: '' } }],
        View: SplineView, sheet: splineSheet, python: splinePy },
    ],
  });
})();
