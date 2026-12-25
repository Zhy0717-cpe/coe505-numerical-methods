/* Week 7 — Curve Fitting & Interpolation (CLO 3)
 * Kept deliberately simple: small data sets with whole-number answers, plain words. */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Seg, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const { addr, idxToCol } = NM.F;
  const parse = (s) => String(s).split(/[,\s]+/).filter((v) => v !== '').map(Number).filter((v) => isFinite(v));
  const sum = (a) => a.reduce((s, v) => s + v, 0);
  const sorted = (xs, ys) => { const x0 = parse(xs), y0 = parse(ys); const n = Math.min(x0.length, y0.length); const o = Array.from({ length: n }, (_, i) => i).sort((a, b) => x0[a] - x0[b]); return { x: o.map((i) => x0[i]), y: o.map((i) => y0[i]) }; };
  function DataIn({ p, set, xl = 'x data', yl = 'y data' }) {
    return html`<div class="grid-ctl" style=${{ gridTemplateColumns: '1fr' }}>
      <label class="field"><span class="field-l">${xl}</span><input class="inp mono" value=${p.xs} onChange=${(e) => set({ xs: e.target.value })} /></label>
      <label class="field"><span class="field-l">${yl}</span><input class="inp mono" value=${p.ys} onChange=${(e) => set({ ys: e.target.value })} /></label></div>`;
  }
  const span = (a, pad = 0.08) => { const lo = Math.min(...a), hi = Math.max(...a); const d = (hi - lo) * pad || 1; return [lo - d, hi + d]; };
  const sgn = (v, d = 5) => (v < 0 ? '-' : '+') + fmt(Math.abs(v), d);

  // ---------------------------------------------------------------- least-squares regression (best-fit line)
  const REGP = [
    { id: 'study', label: 'Hours studied vs quiz score (answer y = 1 + 2x)', params: { xs: '1, 2, 3, 4, 5', ys: '3, 6, 6, 8, 12', model: 'linear', xn: 'hours', yn: 'score' } },
    { id: 'sensor', label: 'Temperature sensor: °C → mV (answer V = 10T)', params: { xs: '0, 10, 20, 30, 40', ys: '0, 102, 198, 298, 402', model: 'linear', xn: 'T (°C)', yn: 'V (mV)' } },
    { id: 'rc', label: 'Capacitor discharging — curved data (take ln y)', params: { xs: '0, 1, 2, 3, 4', ys: '10, 6.1, 3.6, 2.2, 1.4', model: 'exp', xn: 't (s)', yn: 'V (volts)' } },
  ];
  // the fit: a straight line through (x, y), or through (x, ln y) for the curved model
  function fitOf(p, x, y) {
    const ex = p.model === 'exp' && y.every((v) => v > 0);
    const Y = ex ? y.map(Math.log) : y.slice(); const L = N.linReg(x, Y);
    const f = ex ? (t) => Math.exp(L.a0 + L.a1 * t) : (t) => L.a0 + L.a1 * t;
    const tex = ex ? `y=${fmt(Math.exp(L.a0), 5)}\\,e^{${fmt(L.a1, 5)}x}` : Math.abs(L.a0) < 1e-9 ? `y=${fmt(L.a1, 5)}x` : `y=${fmt(L.a0, 5)}${sgn(L.a1)}x`;
    return { L, Y, f, tex, r2: L.r2, ex };
  }
  function RegView({ p, set, pkey }) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); x.length = y.length = n;
    const F = useMemo(() => fitOf(p, x, y), [pkey]); const L = F.L, Y = F.Y, ex = F.ex;
    const s = useStepper(21, pkey, { ms: 120 }); const t = s.k / 20;
    const ybar = sum(y) / n; const cur = (xx) => (1 - t) * ybar + t * F.f(xx);
    const SSE = y.reduce((acc, v, i) => acc + (v - cur(x[i])) ** 2, 0);
    const yy = ex ? 'Y' : 'y';
    const rows = [...x.map((xi, i) => ({ i: i + 1, x: xi, y: y[i], Y: Y[i], xx: xi * xi, xy: xi * Y[i] })), { i: 'Σ', x: L.sx, y: sum(y), Y: L.sy_, xx: L.sxx, xy: L.sxy }];
    return html`<${Two} left=${html`
      <${Panel} title="The data" right=${html`<${Seg} small value=${p.model === 'exp' ? 'exp' : 'linear'} options=${[['linear', 'Straight line'], ['exp', 'Curve (use ln y)']]} onChange=${(v) => set({ model: v })} />`}>
        <${DataIn} p=${p} set=${set} xl=${'x = ' + (p.xn || 'x')} yl=${'y = ' + (p.yn || 'y')} />
        ${p.model === 'exp' && !ex ? html`<p class="x-warn">ln y needs every y to be positive — showing the straight line instead.</p>` : null}<//>
      <${Panel} title=${'Step 1 — the sums table' + (ex ? ' (Y = ln y)' : '')}>
        <${Table} maxH=${220} rows=${rows} hi=${n} cols=${[{ k: 'i', label: '' }, { k: 'x', label: 'x', dp: 4 }, { k: 'y', label: 'y', dp: 4 }, ...(ex ? [{ k: 'Y', label: 'Y = ln y', dp: 4 }] : []), { k: 'xx', label: 'x²', dp: 4 }, { k: 'xy', label: 'x·' + yy, dp: 4 }]} /><//>
      <${Panel} title="Step 2 — slope and intercept"><div class="eqs">
        <${Tex} block tex=${`a_1=\\frac{n\\sum x${yy}-\\sum x\\sum ${yy}}{n\\sum x^2-(\\sum x)^2}=\\frac{${n}(${fmt(L.sxy, 5)})-(${fmt(L.sx, 5)})(${fmt(L.sy_, 5)})}{${n}(${fmt(L.sxx, 5)})-(${fmt(L.sx, 5)})^2}=${fmt(L.a1, 6)}`} />
        <${Tex} block tex=${`a_0=\\bar ${yy}-a_1\\bar x=${fmt(L.sy_ / n, 5)}-${L.a1 < 0 ? '(' + fmt(L.a1, 5) + ')' : fmt(L.a1, 5)}(${fmt(L.sx / n, 5)})=${fmt(L.a0, 6)}`} />
        ${ex ? html`<${Tex} block tex=${`a=e^{a_0}=${fmt(Math.exp(L.a0), 6)},\\quad b=a_1=${fmt(L.a1, 6)}`} />` : null}
        <${Tex} block tex=${F.tex} /></div>
        <div class="stats"><${Stat} label="slope a₁" value=${fmt(L.a1, 6)} /><${Stat} label="intercept a₀" value=${fmt(L.a0, 6)} /><${Stat} label="r² (1 = perfect)" value=${fmt(F.r2, 4)} tone=${F.r2 > 0.9 ? 'good' : 'warn'} /></div><//>
      <${Callout} kind="tip" title=${ex ? 'Curved data? Take ln y' : 'What does r² tell us?'}>${ex ? 'y = a·eᵇˣ is a curve, but ln y = ln a + b·x is a straight line. So fit a line to (x, ln y), then undo the log: a = e^(a₀), b = a₁.' : 'r² is a score from 0 to 1. Close to 1 means the line passes close to all the points. Close to 0 means a line is a bad model for this data.'}<//>
    `} right=${html`
      <${Panel} title="Play: the flat line turns into the best-fit line" right=${html`<div class="stats"><${Stat} label="total squared error" value=${fmt(SSE, 5)} tone=${s.k === 20 ? 'good' : ''} /></div>`}>
        <${Player} s=${s} label="turn" />
        <${Plot} x=${span(x)} h=${330} xLabel=${p.xn || 'x'} yLabel=${p.yn || 'y'} legend=${[{ label: 'data', color: 'var(--s1)' }, { label: 'line', color: 'var(--s2)' }, { label: 'error', color: 'var(--s5)' }]}
          layers=${[...x.map((xi, i) => ({ type: 'seg', x1: xi, y1: y[i], x2: xi, y2: cur(xi), color: 'var(--s5)', w: 1.5, dash: '3 3' })),
            { type: 'fn', f: cur, color: 'var(--s2)', w: 3, noAuto: true }, { type: 'pts', pts: x.map((xi, i) => [xi, y[i]]), color: 'var(--s1)', r: 5.5 }]} />
      <//>
      <${Panel} title="Errors: how far each point is from the line"><${Table} maxH=${200} rows=${x.map((xi, i) => ({ x: xi, y: y[i], yh: F.f(xi), e: y[i] - F.f(xi) }))} cols=${[{ k: 'x', label: 'x' }, { k: 'y', label: 'y measured' }, { k: 'yh', label: 'ŷ on the line', dp: 4 }, { k: 'e', label: 'error y − ŷ', dp: 4 }]} /><//>`} />`;
  }
  function regSheet(p) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); const S = new SheetBuilder();
    const ex = p.model === 'exp' && y.slice(0, n).every((v) => v > 0);
    S.title_('A1', ex ? 'Best-fit curve y = a·e^(bx): fit a line to (x, ln y)' : 'Best-fit line y = a₀ + a₁x (least squares)');
    const Yc = ex ? 'D' : 'C'; const c0 = ex ? 4 : 3; const col = (k) => idxToCol(c0 + k); // x², x·Y, Ŷ, (Y−Ŷ)², (Y−Ȳ)²
    const last = 3 + n, sr = 5 + n; const a1 = `$B$${sr + 2}`, a0 = `$B$${sr + 3}`;
    S.hdr(2, 0, ['i', 'x', 'y', ...(ex ? ['Y = ln y'] : []), 'x²', ex ? 'x·Y' : 'x·y', ex ? 'Ŷ = a₀ + a₁x' : 'ŷ = a₀ + a₁x', ex ? '(Y − Ŷ)²' : '(y − ŷ)²', ex ? '(Y − Ȳ)²' : '(y − ȳ)²']);
    for (let i = 0; i < n; i++) {
      const r = 4 + i;
      S.row(3 + i, 0, [i + 1, x[i], y[i], ...(ex ? [`=LN(C${r})`] : []), `=B${r}^2`, `=B${r}*${Yc}${r}`, `=${a0}+${a1}*B${r}`, `=(${Yc}${r}-${col(2)}${r})^2`, `=(${Yc}${r}-AVERAGE($${Yc}$4:$${Yc}$${last}))^2`], (c) => (c === 1 || c === 2 ? { cls: 'input' } : {}));
    }
    S.at(0, sr - 1, 'Σ', { cls: 'hdr' });
    ['B', Yc, col(0), col(1), col(3), col(4)].forEach((c) => S.set(`${c}${sr}`, `=SUM(${c}4:${c}${last})`, { cls: 'key' }));
    S.label('A' + (sr + 2), 'a₁ (slope)'); S.out('B' + (sr + 2), `=(${n}*${col(1)}${sr}-B${sr}*${Yc}${sr})/(${n}*${col(0)}${sr}-B${sr}^2)`);
    S.label('A' + (sr + 3), 'a₀ (intercept)'); S.out('B' + (sr + 3), `=${Yc}${sr}/${n}-B${sr + 2}*B${sr}/${n}`);
    S.label('A' + (sr + 4), 'r²'); S.out('B' + (sr + 4), `=1-${col(3)}${sr}/${col(4)}${sr}`);
    S.label('A' + (sr + 5), 'check: SLOPE, INTERCEPT'); S.set('B' + (sr + 5), `=SLOPE(${Yc}4:${Yc}${last},B4:B${last})`); S.set('C' + (sr + 5), `=INTERCEPT(${Yc}4:${Yc}${last},B4:B${last})`);
    if (ex) { S.label('A' + (sr + 7), 'a = e^(a₀)'); S.out('B' + (sr + 7), `=EXP(B${sr + 3})`); S.label('A' + (sr + 8), 'b = a₁'); S.out('B' + (sr + 8), `=B${sr + 2}`); }
    S.note('Fill the table, add each column (row Σ), then put the sums into the slope formula.');
    S.note('Excel shortcut: make a scatter chart ▸ Add Trendline (' + (ex ? 'Exponential' : 'Linear') + ') ▸ Display equation and R².');
    return S.build();
  }
  function regPy(p) {
    const ex = p.model === 'exp';
    return `# Best-fit ${ex ? 'curve y = a e^(bx)  (fit a line to x and ln y)' : 'line y = a0 + a1 x'} by least squares
import numpy as np
import matplotlib.pyplot as plt

x = np.array([${p.xs}], dtype=float)
y = np.array([${p.ys}], dtype=float)
${ex ? 'Y = np.log(y)          # the trick: ln y is a straight line in x\n' : 'Y = y\n'}n = len(x)

# the sums table
Sx, SY, Sxx, SxY = x.sum(), Y.sum(), (x**2).sum(), (x*Y).sum()
print("sum x =", Sx, " sum Y =", SY, " sum x^2 =", Sxx, " sum xY =", SxY)

a1 = (n*SxY - Sx*SY) / (n*Sxx - Sx**2)    # slope
a0 = SY/n - a1*Sx/n                        # intercept
r2 = 1 - ((Y - (a0 + a1*x))**2).sum() / ((Y - Y.mean())**2).sum()
print(f"a1 = {a1:.6f}   a0 = {a0:.6f}   r^2 = {r2:.4f}")
${ex ? 'a, b = np.exp(a0), a1\nprint(f"y = {a:.5f} e^({b:.5f} x)")\nmodel = lambda t: a*np.exp(b*t)' : 'print(f"y = {a0:.5f} + {a1:.5f} x")\nmodel = lambda t: a0 + a1*t'}
print("check with numpy.polyfit:", np.polyfit(x, Y, 1))   # [slope, intercept]

xs = np.linspace(x.min(), x.max(), 200)
plt.plot(x, y, 'o', label='data'); plt.plot(xs, model(xs), label='best fit')
plt.xlabel('${p.xn || 'x'}'); plt.ylabel('${p.yn || 'y'}'); plt.legend(); plt.grid(alpha=.3); plt.show()
`;
  }

  // ---------------------------------------------------------------- multiple linear regression
  const MRP = [
    { id: 'easy', label: '5 points (answer y = 1 + 2x₁ + 3x₂)', params: { x1: '0, 1, 0, 1, 2', x2: '0, 0, 1, 1, 1', ys: '1, 3, 4, 6, 8' } },
    { id: 'noisy', label: '6 points with noise', params: { x1: '0, 1, 2, 0, 1, 2', x2: '0, 0, 0, 1, 1, 1', ys: '2, 3, 5, 4, 6, 7' } },
    { id: 'power', label: 'IoT node: current vs CPU clock & radio time', params: { x1: '8, 16, 16, 32, 32, 48, 48, 64', x2: '5, 5, 20, 10, 30, 15, 40, 25', ys: '4.1, 6.0, 9.2, 10.1, 14.6, 13.0, 19.5, 18.4' } },
  ];
  const mData = (p) => { const x1 = parse(p.x1), x2 = parse(p.x2), y = parse(p.ys); const n = Math.min(x1.length, x2.length, y.length); x1.length = x2.length = y.length = n; return { x1, x2, y, n }; };
  const normTex = (R, d = 5) => '\\begin{bmatrix}' + R.A.map((r) => r.map((v) => fmt(v, d)).join('&')).join('\\\\') + '\\end{bmatrix}\\begin{bmatrix}a_0\\\\a_1\\\\a_2\\end{bmatrix}=\\begin{bmatrix}' + R.b.map((v) => fmt(v, d)).join('\\\\') + '\\end{bmatrix}';
  function MultiView({ p, set, pkey }) {
    const { x1, x2, y, n } = mData(p);
    const R = useMemo(() => N.multiReg(Array.from({ length: n }, (_, i) => [x1[i], x2[i]]), y), [pkey]);
    const yh = y.map((_, i) => R.a[0] + R.a[1] * x1[i] + R.a[2] * x2[i]);
    return html`<${Two} left=${html`
      <${Panel} title="The data: y depends on x₁ and x₂">
        ${[['x1', 'x₁'], ['x2', 'x₂'], ['ys', 'y']].map(([k, l]) => html`<label key=${k} class="field mt-1"><span class="field-l">${l}</span><input class="inp mono" value=${p[k]} onChange=${(e) => set({ [k]: e.target.value })} /></label>`)}
      <//>
      <${Panel} title="Step 1 — the normal equations (just sums)"><div class="eqs">
        <${Tex} block tex="\\begin{bmatrix}n&\\sum x_1&\\sum x_2\\\\\\sum x_1&\\sum x_1^2&\\sum x_1x_2\\\\\\sum x_2&\\sum x_1x_2&\\sum x_2^2\\end{bmatrix}\\begin{bmatrix}a_0\\\\a_1\\\\a_2\\end{bmatrix}=\\begin{bmatrix}\\sum y\\\\\\sum x_1y\\\\\\sum x_2y\\end{bmatrix}" />
        <${Tex} block tex=${normTex(R)} /></div><//>
      <${Panel} title="Step 2 — solve the 3 equations (Gauss elimination, Week 4)"><div class="eqs">
        <${Tex} block tex=${`y=${fmt(R.a[0], 5)}${sgn(R.a[1])}x_1${sgn(R.a[2])}x_2`} /></div>
        <div class="stats">${R.a.map((v, i) => html`<${Stat} key=${i} label=${'a' + i} value=${fmt(v, 6)} />`)}<${Stat} label="r²" value=${fmt(R.r2, 4)} tone=${R.r2 > 0.9 ? 'good' : 'warn'} /></div><//>
      <${Callout} kind="tip" title="Reading the answer">a₁ = how much y goes up when x₁ goes up by 1 (x₂ fixed). a₂ = the same for x₂.<//>
    `} right=${html`
      <${Panel} title="Measured vs predicted (perfect = on the dashed line)"><${Plot} x=${span([...y, ...yh])} y=${span([...y, ...yh])} h=${320} xLabel="measured y" yLabel="predicted ŷ" layers=${[{ type: 'fn', f: (t) => t, color: 'var(--muted)', dash: true, noAuto: true }, { type: 'pts', pts: y.map((v, i) => [v, yh[i]]), color: 'var(--s1)', r: 6 }]} /><//>
      <${Panel} title="Table"><${Table} maxH=${230} rows=${y.map((v, i) => ({ i: i + 1, x1: x1[i], x2: x2[i], y: v, yh: yh[i], e: v - yh[i] }))} cols=${[{ k: 'i', label: 'i' }, { k: 'x1', label: 'x₁' }, { k: 'x2', label: 'x₂' }, { k: 'y', label: 'y' }, { k: 'yh', label: 'ŷ', dp: 4 }, { k: 'e', label: 'error', dp: 4 }]} /><//>`} />`;
  }
  function multiSheet(p) {
    const { x1, x2, y, n } = mData(p); const S = new SheetBuilder();
    S.title_('A1', 'Multiple regression y = a₀ + a₁x₁ + a₂x₂ — sums table and normal equations');
    S.hdr(2, 0, ['x₁', 'x₂', 'y', 'x₁²', 'x₂²', 'x₁·x₂', 'x₁·y', 'x₂·y', 'ŷ', 'error']);
    const last = 3 + n, sr = 5 + n, m0 = sr + 2; // normal-equation block starts at Excel row m0+1
    for (let i = 0; i < n; i++) { const r = 4 + i; S.row(3 + i, 0, [x1[i], x2[i], y[i], `=A${r}^2`, `=B${r}^2`, `=A${r}*B${r}`, `=A${r}*C${r}`, `=B${r}*C${r}`, `=$B$${m0 + 6}+$B$${m0 + 7}*A${r}+$B$${m0 + 8}*B${r}`, `=C${r}-I${r}`], (c) => (c <= 2 ? { cls: 'input' } : {})); }
    'ABCDEFGH'.split('').forEach((c) => S.set(`${c}${sr}`, `=SUM(${c}4:${c}${last})`, { cls: 'key' }));
    S.label('I' + sr, '← Σ');
    S.title_('A' + (m0 + 1), 'Normal equations');
    const M = [[String(n), `=A${sr}`, `=B${sr}`], [`=A${sr}`, `=D${sr}`, `=F${sr}`], [`=B${sr}`, `=F${sr}`, `=E${sr}`]], B = [`=C${sr}`, `=G${sr}`, `=H${sr}`];
    M.forEach((row, i) => { row.forEach((v, j) => S.set(addr(j, m0 + 1 + i), v.startsWith('=') ? v : +v)); S.set(addr(4, m0 + 1 + i), B[i], { cls: 'key' }); });
    S.label(addr(3, m0 + 1), '→ right side');
    ['a₀', 'a₁', 'a₂'].forEach((l, k) => { S.label('A' + (m0 + 6 + k), l); S.out('B' + (m0 + 6 + k), `=INDEX(MMULT(MINVERSE($A$${m0 + 2}:$C$${m0 + 4}),$E$${m0 + 2}:$E$${m0 + 4}),${k + 1},1)`); });
    S.label('A' + (m0 + 9), 'r²'); S.out('B' + (m0 + 9), `=1-SUMSQ(J4:J${last})/(SUMSQ(C4:C${last})-C${sr}^2/${n})`);
    S.note('Each box of the 3×3 matrix is just one of the column sums. MMULT(MINVERSE(matrix), right side) solves the 3 equations.');
    S.note('Excel shortcut: LINEST(C4:C' + last + ', A4:B' + last + ') gives the same numbers (in the order a₂, a₁, a₀).');
    return S.build();
  }
  function multiPy(p) {
    return `# Multiple regression y = a0 + a1 x1 + a2 x2
import numpy as np

x1 = np.array([${p.x1}], dtype=float)
x2 = np.array([${p.x2}], dtype=float)
y  = np.array([${p.ys}], dtype=float)
n = len(y)

# normal equations: every entry is a sum
A = np.array([[n,         x1.sum(),       x2.sum()],
              [x1.sum(),  (x1*x1).sum(),  (x1*x2).sum()],
              [x2.sum(),  (x1*x2).sum(),  (x2*x2).sum()]])
b = np.array([y.sum(), (x1*y).sum(), (x2*y).sum()])
print(A); print(b)

a0, a1, a2 = np.linalg.solve(A, b)
yhat = a0 + a1*x1 + a2*x2
r2 = 1 - ((y - yhat)**2).sum() / ((y - y.mean())**2).sum()
print(f"y = {a0:.5f} + {a1:.5f} x1 + {a2:.5f} x2     r^2 = {r2:.4f}")
`;
  }

  // ---------------------------------------------------------------- Newton & Lagrange interpolation
  const INTP = [
    { id: 'squares', label: '3 points of y = x² (answer at x = 3 is 9)', params: { xs: '1, 2, 4', ys: '1, 4, 16', xe: 3, truef: 'x^2' } },
    { id: 'temp', label: 'Temperature at 1 pm from readings at 12, 2 and 4 pm', params: { xs: '0, 2, 4', ys: '20, 28, 30', xe: 1, truef: '' } },
    { id: 'ln', label: 'Estimate ln 2 from a table', params: { xs: '1, 4, 6', ys: '0, 1.386294, 1.791759', xe: 2, truef: 'LN(x)' } },
    { id: 'cube', label: '4 points of y = x³ + 1 (cubic)', params: { xs: '0, 1, 2, 3', ys: '1, 2, 9, 28', xe: 1.5, truef: 'x^3+1' } },
  ];
  const ddName = (j) => (j === 0 ? 'f[xᵢ]' : j === 1 ? '1st' : j === 2 ? '2nd' : j === 3 ? '3rd' : j + 'th');
  function InterpView({ p, set, pkey }) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); x.length = y.length = n;
    const T = useMemo(() => N.divDiff(x, y), [pkey]);
    const truef = p.truef ? NM.F.compile(p.truef) : null;
    const s = useStepper(n, pkey, { ms: 1100 }); const ord = s.k;
    const Pn = (t) => N.newtonEval(x, T, t, ord);
    const est = Pn(p.xe); const xr = span([...x, p.xe], 0.12);
    const bs = T.map((col) => col[0]);
    const newtonTex = 'f(x)=' + bs.slice(0, ord + 1).map((b, j) => (j ? (b < 0 ? '-' : '+') : '') + fmt(j ? Math.abs(b) : b, 5) + x.slice(0, j).map((xi) => `(x${xi < 0 ? '+' : '-'}${fmt(Math.abs(xi), 4)})`).join('')).join('');
    const basisCols = ['var(--s1)', 'var(--s3)', 'var(--s4)', 'var(--s6)'];
    return html`<${Two} left=${html`
      <${Panel} title="The points"><${DataIn} p=${p} set=${set} />
        <div class="grid-ctl mt-2"><${NumIn} label="estimate y at x =" value=${p.xe} onChange=${(v) => set({ xe: v })} /></div>
        <div class="mt-2"><${Seg} value=${p.method} options=${[['newton', 'Newton'], ['lagrange', 'Lagrange']]} onChange=${(v) => set({ method: v })} /></div><//>
      ${p.method === 'newton' ? html`
      <${Panel} title="Newton: the divided-difference table (top row = b₀, b₁, b₂ …)">
        <${Table} maxH=${200} hi=${0} rows=${x.map((xi, i) => ({ xi, ...Object.fromEntries(T.map((col, j) => ['d' + j, col[i]])) }))} cols=${[{ k: 'xi', label: 'xᵢ' }, ...T.map((_, j) => ({ label: ddName(j), f: (r) => (r['d' + j] === undefined ? '' : r['d' + j]), dp: 6 }))]} />
        <div class="eqs"><${Tex} block tex="\\text{divided difference}=\\frac{\\text{difference of the column on the left}}{\\text{difference of the }x\\text{'s}}" /><${Tex} block tex=${newtonTex} /></div><//>` : html`
      <${Panel} title="Lagrange: one weight Lᵢ for each point"><div class="eqs">
        <${Tex} block tex="f(x)=L_0\\,y_0+L_1\\,y_1+L_2\\,y_2+\\dots,\\qquad L_i=\\prod_{j\\ne i}\\frac{x-x_j}{x_i-x_j}" />
        <${Tex} block tex=${x.slice(0, ord + 1).map((_, i) => `L_${i}=${fmt(N.lagrangeL(x.slice(0, ord + 1), i, p.xe), 6)}`).join(',\\ ')} /></div><//>`}
      <div class="stats"><${Stat} label=${'estimate with ' + (ord + 1) + ' point' + (ord ? 's' : '')} value=${fmt(est, 6)} tone="good" />${truef ? html`<${Stat} label="true value" value=${fmt(truef(p.xe), 6)} />` : null}</div>
      <${Callout} kind="tip" title="Newton or Lagrange?">Both give the <b>same</b> curve through the same points — they are two ways of writing it. Newton is handy because adding one more point just adds one more term.<//>
    `} right=${html`
      <${Panel} title=${`Using ${ord + 1} point${ord ? 's' : ''}: ${['a flat line', 'a straight line', 'a parabola', 'a cubic curve'][ord] || 'degree ' + ord + ' curve'}`}>
        <${Player} s=${s} label="points used" />
        <${Plot} x=${xr} h=${340} xLabel="x" yLabel="y" y=${span([...y, est], 0.25)} legend=${[{ label: 'points', color: 'var(--text)' }, { label: 'curve through them', color: 'var(--s2)' }, ...(truef ? [{ label: 'true f', color: 'var(--muted)', dash: true }] : []), { label: 'estimate', color: 'var(--s5)' }]}
          layers=${[...(truef ? [{ type: 'fn', f: truef, color: 'var(--muted)', dash: true, w: 1.5, noAuto: true }] : []),
            ...(p.method === 'lagrange' ? x.slice(0, ord + 1).map((_, i) => ({ type: 'fn', f: (t) => y[i] * N.lagrangeL(x.slice(0, ord + 1), i, t), color: basisCols[i % 4], w: 1.1, dash: '4 3', noAuto: true })) : []),
            { type: 'fn', f: Pn, color: 'var(--s2)', w: 3, noAuto: true },
            { type: 'pts', pts: x.map((xi, i) => [xi, y[i]]), color: 'var(--muted)', r: 5, hollow: true }, { type: 'pts', pts: x.slice(0, ord + 1).map((xi, i) => [xi, y[i]]), color: 'var(--text)', r: 5.5 },
            { type: 'vline', x: p.xe, color: 'var(--s5)' }, { type: 'pts', pts: [[p.xe, est]], color: 'var(--s5)', r: 7 }]} />
      <//>
      <${Panel} title="The estimate as we use more points"><${Table} hi=${ord} onRow=${s.setK} rows=${x.map((_, k) => ({ k: k + 1, v: N.newtonEval(x, T, p.xe, k) }))} cols=${[{ k: 'k', label: 'points used' }, { k: 'v', label: `estimate at x = ${p.xe}`, dp: 6 }]} /><//>`} />`;
  }
  function interpSheet(p) {
    const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); const S = new SheetBuilder();
    S.title_('A1', "Newton's divided differences and Lagrange — estimate y at x");
    S.label('A3', 'x (target)'); S.input('B3', p.xe);
    S.hdr(4, 0, ['i', 'xᵢ', 'f[xᵢ]', ...Array.from({ length: n - 1 }, (_, j) => ddName(j + 1) + ' div. diff.')]);
    for (let i = 0; i < n; i++) { S.at(0, 5 + i, i); S.input(addr(1, 5 + i), x[i]); S.input(addr(2, 5 + i), y[i]); }
    for (let j = 1; j < n; j++) for (let i = 0; i < n - j; i++) S.set(addr(2 + j, 5 + i), `=(${addr(1 + j, 6 + i)}-${addr(1 + j, 5 + i)})/(B${6 + i + j}-B${6 + i})`);
    const r0 = 6 + n; S.hdr(r0, 0, ['term', 'bₖ (top row)', '(x − x₀)…(x − xₖ₋₁)', 'bₖ × product', 'running total']);
    for (let k = 0; k < n; k++) { const R = r0 + 2 + k; S.row(R - 1, 0, [k, '=' + addr(2 + k, 5), k === 0 ? 1 : `=C${R - 1}*($B$3-B${5 + k})`, `=B${R}*C${R}`, k === 0 ? `=D${R}` : `=E${R - 1}+D${R}`]); }
    S.label('F' + (r0 + 1 + n), '← Newton answer');
    const r1 = r0 + n + 2; S.hdr(r1, 0, ['i', 'Lᵢ(x)', 'Lᵢ × yᵢ']);
    for (let i = 0; i < n; i++) { const R = r1 + 2 + i; const prod = Array.from({ length: n }, (_, j) => (j === i ? null : `($B$3-B${6 + j})/(B${6 + i}-B${6 + j})`)).filter(Boolean).join('*'); S.row(R - 1, 0, [i, '=' + prod, `=B${R}*C${6 + i}`]); }
    S.label('A' + (r1 + n + 3), 'Lagrange answer'); S.out('C' + (r1 + n + 3), `=SUM(C${r1 + 2}:C${r1 + 1 + n})`);
    S.note('Column E is the Newton estimate growing one term at a time; its last value equals the Lagrange answer.');
    return S.build();
  }
  function interpPy(p) {
    return `# Newton's divided differences (and a Lagrange check)
import numpy as np

x = np.array([${p.xs}], dtype=float)
y = np.array([${p.ys}], dtype=float)
xe = ${p.xe}           # where we want the estimate
n = len(x)

# divided-difference table: column j holds the j-th differences
T = np.zeros((n, n)); T[:, 0] = y
for j in range(1, n):
    for i in range(n - j):
        T[i, j] = (T[i+1, j-1] - T[i, j-1]) / (x[i+j] - x[i])
b = T[0]               # top row = Newton coefficients
print("b =", np.round(b, 6))

total, prod = 0.0, 1.0
for k in range(n):
    total += b[k] * prod
    print(f"using {k+1} points: estimate = {total:.6f}")
    prod *= (xe - x[k])

# Lagrange gives the same answer
L = sum(y[i] * np.prod([(xe - x[j]) / (x[i] - x[j]) for j in range(n) if j != i]) for i in range(n))
print("Lagrange:", round(L, 6))
`;
  }

  // ---------------------------------------------------------------- splines
  const SPP = [
    { id: 'three', label: '3 points (only one unknown c₁)', params: { xs: '0, 1, 2', ys: '1, 3, 2', xe: 0.5 } },
    { id: 'four', label: '4 points', params: { xs: '0, 1, 2, 3', ys: '1, 3, 2, 4', xe: 2.5 } },
    { id: 'therm', label: 'Thermistor lookup table (kΩ vs °C)', params: { xs: '0, 10, 20, 30, 40', ys: '32.7, 19.9, 12.5, 8.1, 5.3', xe: 25 } },
  ];
  function SplineView({ p, set, pkey }) {
    const { x, y } = sorted(p.xs, p.ys); const n = x.length; const kind = p.kind === 'linear' ? 'linear' : 'cubic';
    const C = useMemo(() => N.cubicSpline(x, y), [pkey]); const lin = N.linSpline(x, y);
    const f = kind === 'cubic' ? C.f : lin;
    const s = useStepper(n - 1, pkey, { ms: 800 }); const seg = s.k;
    const segF = (i) => (t) => (t >= x[i] && t <= x[i + 1] ? f(t) : NaN);
    const k = N.findSeg(x, p.xe);
    return html`<${Two} left=${html`
      <${Panel} title="The points (sorted for you)" right=${html`<${Seg} small value=${kind} options=${[['linear', 'Straight pieces'], ['cubic', 'Smooth cubic']]} onChange=${(v) => set({ kind: v })} />`}><${DataIn} p=${p} set=${set} />
        <div class="grid-ctl mt-2"><${NumIn} label="look up y at x =" value=${p.xe} onChange=${(v) => set({ xe: v })} /><${Stat} label="spline value" value=${fmt(f(p.xe), 6)} tone="good" /></div><//>
      <${Panel} title=${kind === 'cubic' ? 'How the smooth pieces are found' : 'Each piece is a straight line'}><div class="eqs">${kind === 'cubic' ? html`
        <${Tex} block tex="s_i(x)=y_i+b_i(x-x_i)+c_i(x-x_i)^2+d_i(x-x_i)^3" />
        <${Tex} block tex="h_{i-1}c_{i-1}+2(h_{i-1}+h_i)\\,c_i+h_i\\,c_{i+1}=3\\Big(\\frac{y_{i+1}-y_i}{h_i}-\\frac{y_i-y_{i-1}}{h_{i-1}}\\Big)" />
        <p class="muted" style=${{ margin: '.2rem 0' }}>Write one such equation for every middle point. The two ends are straight: c₀ = 0 and cₙ = 0 (a “natural” spline). Solve for the c’s, then b and d follow.</p>
        <${Tex} block tex=${C.c.map((c, i) => `c_${i}=${fmt(c, 5)}`).join(',\\ ')} />` : html`
        <${Tex} block tex="s_i(x)=y_i+\\frac{y_{i+1}-y_i}{x_{i+1}-x_i}\\,(x-x_i)" />
        <p class="muted" style=${{ margin: '.2rem 0' }}>Just join neighbouring points with straight lines — like a lookup table in a device. Simple, but there is a sharp corner at every point.</p>`}</div><//>
      <${Callout} kind="tip" title="Why not one big curve?">One high-degree curve through many points can wiggle wildly between them. Small pieces stay calm, and the cubic pieces join with the same slope, so there are no corners.<//>
    `} right=${html`
      <${Panel} title=${`Building the spline piece by piece — piece ${seg + 1} of ${n - 1}`}>
        <${Player} s=${s} label="piece" />
        <${Plot} x=${span(x, 0.05)} h=${330} xLabel="x" yLabel="y" y=${span(y, 0.35)} legend=${[{ label: 'finished pieces', color: 'var(--s1)' }, { label: 'current piece', color: 'var(--s2)' }, { label: 'look-up', color: 'var(--s5)' }]}
          layers=${[{ type: 'band', x1: x[seg], x2: x[seg + 1], color: 'var(--s5)', opacity: 0.1 },
            ...Array.from({ length: seg + 1 }, (_, i) => ({ type: 'fn', f: segF(i), color: i === seg ? 'var(--s2)' : 'var(--s1)', w: i === seg ? 4 : 2.6, n: 120, domain: [x[i], x[i + 1]] })),
            { type: 'pts', pts: x.map((xi, i) => [xi, y[i]]), color: 'var(--text)', r: 5 }, { type: 'vline', x: p.xe, color: 'var(--s5)' }, { type: 'pts', pts: [[p.xe, f(p.xe)]], color: 'var(--s5)', r: 7 }]} />
      <//>
      <${Panel} title=${`The pieces (x = ${p.xe} is in piece ${k + 1})`}><${Table} hi=${seg} onRow=${s.setK} maxH=${200} rows=${x.slice(0, -1).map((xi, i) => ({ i: i + 1, int: `${fmt(xi, 4)} to ${fmt(x[i + 1], 4)}`, a: y[i], m: (y[i + 1] - y[i]) / (x[i + 1] - xi), b: C.b[i], c: C.c[i], d: C.d[i] }))}
        cols=${kind === 'cubic' ? [{ k: 'i', label: 'piece' }, { k: 'int', label: 'from x to x' }, { k: 'a', label: 'yᵢ', dp: 5 }, { k: 'b', label: 'bᵢ', dp: 5 }, { k: 'c', label: 'cᵢ', dp: 5 }, { k: 'd', label: 'dᵢ', dp: 5 }] : [{ k: 'i', label: 'piece' }, { k: 'int', label: 'from x to x' }, { k: 'a', label: 'yᵢ', dp: 5 }, { k: 'm', label: 'slope', dp: 5 }]} /><//>`} />`;
  }
  function splineSheet(p) {
    const { x, y } = sorted(p.xs, p.ys); const n = x.length; const S = new SheetBuilder();
    S.title_('A1', 'Natural cubic spline — solve for c, then b and d, then look up');
    S.hdr(2, 0, ['i', 'xᵢ', 'yᵢ', 'hᵢ = xᵢ₊₁ − xᵢ', 'slope (yᵢ₊₁ − yᵢ)/hᵢ', 'cᵢ', 'bᵢ', 'dᵢ']);
    const last = 3 + n, m0 = 5 + n; // matrix block starts at Excel row m0 + 2
    const mr = (i) => m0 + 2 + i; const Mrange = `$A$${mr(0)}:$${idxToCol(n - 1)}$${mr(n - 1)}`, Rcol = idxToCol(n + 1), Rrange = `$${Rcol}$${mr(0)}:$${Rcol}$${mr(n - 1)}`;
    for (let i = 0; i < n; i++) {
      const r = 4 + i, end = i === n - 1;
      S.row(3 + i, 0, [i, x[i], y[i], end ? '' : `=B${r + 1}-B${r}`, end ? '' : `=(C${r + 1}-C${r})/D${r}`, `=INDEX(MMULT(MINVERSE(${Mrange}),${Rrange}),${i + 1},1)`, end ? '' : `=E${r}-D${r}*(2*F${r}+F${r + 1})/3`, end ? '' : `=(F${r + 1}-F${r})/(3*D${r})`], (c) => (c === 1 || c === 2 ? { cls: 'input' } : {}));
    }
    S.title_('A' + (m0 + 1), 'Equations for c (first and last rows: natural ends c = 0)'); S.label(addr(n + 1, m0), 'right side');
    for (let i = 0; i < n; i++) {
      const r = 4 + i;
      for (let j = 0; j < n; j++) {
        let v = 0;
        if (i === 0 || i === n - 1) v = i === j ? 1 : 0;
        else if (j === i - 1) v = `=D${r - 1}`; else if (j === i) v = `=2*(D${r - 1}+D${r})`; else if (j === i + 1) v = `=D${r}`;
        S.set(addr(j, mr(i) - 1), v);
      }
      S.set(addr(n + 1, mr(i) - 1), i === 0 || i === n - 1 ? 0 : `=3*(E${r}-E${r - 1})`, { cls: 'key' });
    }
    const r0 = mr(n - 1) + 2; S.title_('A' + r0, 'Look up at x'); S.input('B' + r0, p.xe);
    S.label('A' + (r0 + 1), 'piece k = MATCH(x, xᵢ)'); S.set('B' + (r0 + 1), `=MIN(MATCH(B${r0},$B$4:$B$${last},1),${n - 1})`);
    const K = `B${r0 + 1}`; const I = (c) => `INDEX($${c}$4:$${c}$${last},${K})`;
    S.label('A' + (r0 + 2), 's = x − xₖ'); S.set('B' + (r0 + 2), `=B${r0}-${I('B')}`);
    S.label('A' + (r0 + 3), 'smooth cubic value'); S.out('B' + (r0 + 3), `=${I('C')}+${I('G')}*B${r0 + 2}+${I('F')}*B${r0 + 2}^2+${I('H')}*B${r0 + 2}^3`);
    S.label('A' + (r0 + 4), 'straight-line value'); S.out('B' + (r0 + 4), `=${I('C')}+${I('E')}*B${r0 + 2}`);
    S.note('Each middle row of the box says: h·c(before) + 2(h + h)·c(here) + h·c(after) = 3 × (change in slope).');
    S.note('MMULT(MINVERSE(box), right side) solves all the c’s at once; b and d then come straight from the formulas.');
    return S.build();
  }
  function splinePy(p) {
    return `# Splines: straight pieces and smooth (natural cubic) pieces
import numpy as np
from scipy.interpolate import CubicSpline
import matplotlib.pyplot as plt

x = np.array([${p.xs}], dtype=float)
y = np.array([${p.ys}], dtype=float)
o = np.argsort(x); x, y = x[o], y[o]
xe = ${p.xe}

cs = CubicSpline(x, y, bc_type='natural')     # natural: straight at both ends
print(f"straight pieces : {np.interp(xe, x, y):.6f}")
print(f"smooth cubic    : {float(cs(xe)):.6f}")
print("c for each point:", np.round(np.append(cs.c[1], 0.0), 6))

xs = np.linspace(x.min(), x.max(), 300)
plt.plot(xs, np.interp(xs, x, y), '--', label='straight pieces')
plt.plot(xs, cs(xs), label='smooth cubic')
plt.plot(x, y, 'ko'); plt.legend(); plt.grid(alpha=.3); plt.show()
`;
  }

  NM.w07 = { fitOf };
  NM.addWeek({
    week: 7, clo: 'CLO 3', title: 'Curve Fitting & Interpolation',
    outcome: 'Fit a best line to measured data with least squares, and estimate values between table points using interpolation and splines.',
    lab: 'Lab Activity 6 — Calibration Curve of a Sensor Using Regression and Spline Interpolation',
    lessons: [
      { id: 'reg', title: 'Least-Squares Regression (Best-Fit Line)', short: 'Regression', blurb: 'Draw the line closest to all the points; take ln y for curved data.', defaults: { model: 'linear' }, presets: REGP, View: RegView, sheet: regSheet, python: regPy },
      { id: 'multireg', title: 'Multiple Linear Regression', short: 'Multiple regression', blurb: 'When y depends on two inputs: y = a₀ + a₁x₁ + a₂x₂.', defaults: {}, presets: MRP, View: MultiView, sheet: multiSheet, python: multiPy },
      { id: 'interp', title: 'Newton & Lagrange Interpolation', short: 'Interpolation', blurb: 'A curve through every point — read values between the rows of a table.', defaults: { method: 'newton', truef: '' }, presets: INTP, View: InterpView, sheet: interpSheet, python: interpPy },
      { id: 'spline', title: 'Splines', short: 'Splines', blurb: 'Small pieces between neighbouring points — straight or smooth cubic, no wiggles.', defaults: { kind: 'cubic' }, presets: SPP, View: SplineView, sheet: splineSheet, python: splinePy },
    ],
  });
})();
