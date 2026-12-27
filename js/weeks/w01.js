/* Week 1 — Introduction to Numerical Methods & Error Analysis (CLO 1) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, FnIn, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder, AA } = NM.Sheet;
  const fact = (k) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return f; };

  // ---------------------------------------------------------------- Taylor
  const TF = {
    exp: { label: 'eˣ', tex: 'e^{x}', f: Math.exp, d: (k, a) => Math.exp(a), xl: 'EXP($B$4)', true_: 'EXP($B$3)', py: 'math.exp', dpy: 'math.exp(a)', win: [-3, 3] },
    sin: { label: 'sin x', tex: '\\sin x', f: Math.sin, d: (k, a) => Math.sin(a + (k * Math.PI) / 2), xl: 'SIN($B$4+A{r}*PI()/2)', true_: 'SIN($B$3)', py: 'math.sin', dpy: 'math.sin(a + k*math.pi/2)', win: [-7, 7] },
    cos: { label: 'cos x', tex: '\\cos x', f: Math.cos, d: (k, a) => Math.cos(a + (k * Math.PI) / 2), xl: 'COS($B$4+A{r}*PI()/2)', true_: 'COS($B$3)', py: 'math.cos', dpy: 'math.cos(a + k*math.pi/2)', win: [-7, 7] },
    ln1p: { label: 'ln(1+x)', tex: '\\ln(1+x)', f: (x) => Math.log(1 + x), d: (k, a) => (k === 0 ? Math.log(1 + a) : ((-1) ** (k - 1) * fact(k - 1)) / (1 + a) ** k), xl: 'IF(A{r}=0,LN(1+$B$4),(-1)^(A{r}-1)*FACT(A{r}-1)/(1+$B$4)^A{r})', true_: 'LN(1+$B$3)', py: 'lambda x: math.log(1+x)', dpy: '(math.log(1+a) if k == 0 else (-1)**(k-1)*math.factorial(k-1)/(1+a)**k)', win: [-0.95, 2.5] },
    geo: { label: '1/(1−x)', tex: '\\dfrac{1}{1-x}', f: (x) => 1 / (1 - x), d: (k, a) => fact(k) / (1 - a) ** (k + 1), xl: 'FACT(A{r})/(1-$B$4)^(A{r}+1)', true_: '1/(1-$B$3)', py: 'lambda x: 1/(1-x)', dpy: 'math.factorial(k)/(1-a)**(k+1)', win: [-2, 0.95] },
  };
  function taylorRows(p) {
    const F = TF[p.fn]; const tv = F.f(p.x); const h = p.x - p.a; let sum = 0, prev = NaN; const rows = []; const es = N.scarborough(p.sig);
    for (let k = 0; k <= p.n; k++) {
      const dk = F.d(k, p.a); const term = (dk / fact(k)) * (k === 0 ? 1 : h ** k); sum += term;
      const zero = k > 0 && Math.abs(term) <= 1e-12 * Math.abs(sum); // a zero term leaves the sum unchanged — not a real convergence test
      const et = Math.abs((tv - sum) / tv) * 100, ea = k && !zero ? Math.abs((sum - prev) / sum) * 100 : NaN;
      rows.push({ k, dk, term, sum, et, ea, zero, stop: k > 0 && !zero && ea < es }); prev = sum;
    }
    return { rows, tv, es };
  }
  // Interval of convergence for series with a finite radius (ln(1+x), 1/(1−x)); null = converges for all x.
  function taylorConv(p) {
    const r6 = (v) => +(+v).toFixed(6), h = p.x - p.a;
    if (p.fn === 'ln1p') { const R = 1 + p.a; return { R, ok: h > -R && h <= R, lo: r6(p.a - R), hi: r6(p.a + R), hiIn: true,
      xl: '=IF(AND($B$3-$B$4>-(1+$B$4),$B$3-$B$4<=1+$B$4),"✔ x is inside the interval of convergence — the series converges","✖ |x − a| > 1 + a: x is OUTSIDE the interval of convergence — the series DIVERGES (εa never reaches εs)")' }; }
    if (p.fn === 'geo') { const R = Math.abs(1 - p.a); return { R, ok: Math.abs(h) < R, lo: r6(p.a - R), hi: r6(p.a + R), hiIn: false,
      xl: '=IF(ABS($B$3-$B$4)<ABS(1-$B$4),"✔ x is inside the interval of convergence — the series converges","✖ |x − a| ≥ |1 − a|: x is OUTSIDE the interval of convergence — the series DIVERGES (εa never reaches εs)")' }; }
    return null;
  }
  function TaylorView({ p, set, pkey }) {
    const F = TF[p.fn]; const { rows, tv, es } = useMemo(() => taylorRows(p), [pkey]);
    const s = useStepper(rows.length, pkey);
    const k = s.k; const r = rows[k];
    const poly = (n) => (x) => { let t = 0; for (let j = 0; j <= n; j++) t += (F.d(j, p.a) / fact(j)) * (j ? (x - p.a) ** j : 1); return t; };
    const stopAt = rows.findIndex((q) => q.stop);
    const [w0, w1] = F.win;
    return html`<${Two} left=${html`
      <${Panel} title="Parameters">
        <div class="grid-ctl">
          <${Sel} label="Function f(x)" value=${p.fn} options=${Object.entries(TF).map(([k2, v]) => [k2, v.label])} onChange=${(v) => set({ fn: v })} />
          <${NumIn} label="Expansion point a" value=${p.a} onChange=${(v) => set({ a: v })} />
          <${NumIn} label="Evaluate at x" value=${p.x} onChange=${(v) => set({ x: v })} />
          <${Slider} label="Max order n" value=${p.n} min=${1} max=${20} step=${1} onChange=${(v) => set({ n: v })} dp=${0} />
          <${Slider} label="Sig. figures" value=${p.sig} min=${1} max=${10} step=${1} onChange=${(v) => set({ sig: v })} dp=${0} />
        </div>
      <//>
      <${Panel} title="Key equations"><div class="eqs">
        <${Tex} block tex=${'f(x)\\approx \\sum_{k=0}^{n}\\frac{f^{(k)}(a)}{k!}(x-a)^k + R_n'} />
        <${Tex} block tex=${'R_n=\\frac{f^{(n+1)}(\\xi)}{(n+1)!}h^{n+1}=O(h^{n+1}),\\quad h=x-a'} />
        <${Tex} block tex=${'\\varepsilon_t=\\left|\\frac{\\text{true}-\\text{approx}}{\\text{true}}\\right|100\\%'} />
        <${Tex} block tex=${'\\varepsilon_a=\\left|\\frac{\\text{current}-\\text{previous}}{\\text{current}}\\right|100\\%'} />
        <${Tex} block tex=${`\\varepsilon_s=(0.5\\times10^{2-n})\\% = ${fmt(es, 6)}\\%\\ \\ (n=${p.sig}\\ \\text{sig. figs})`} />
      </div><//>
      <${Callout} kind="tip" title="Stopping criterion">Iterate until <${Tex} tex="\\varepsilon_a<\\varepsilon_s" />; the result is then correct to at least ${p.sig} significant figures (Scarborough). ${stopAt >= 0 ? html`Here it stops at <b>n = ${stopAt}</b>.` : html`<b>Not reached</b> within n = ${p.n} — increase the order.`}<//>
      ${p.fn === 'ln1p' || p.fn === 'geo' ? html`<${Callout} kind="warn" title="Radius of convergence">This series only converges for <${Tex} tex="|x-a|<${p.fn === 'ln1p' ? '|1+a|' : '|1-a|'}" />. Try x beyond it and watch ε<sub>t</sub> grow instead of shrink.<//>` : null}
    `} right=${html`
      <${Panel} title=${html`Adding term n = ${k}`} right=${html`<div class="stats"><${Stat} label="Pₙ(x)" value=${fmt(r.sum, 9)} /><${Stat} label="true f(x)" value=${fmt(tv, 9)} /><${Stat} label="εt %" value=${fmt(r.et, 4)} tone=${r.et < es ? 'good' : ''} /><${Stat} label="εa %" value=${fmt(r.ea, 4)} tone=${r.stop ? 'good' : ''} /></div>`}>
        <${Player} s=${s} label="Order n" />
        <${Plot} x=${[w0, w1]} h=${330} xLabel="x" yLabel="y" legend=${[{ label: 'f(x) = ' + F.label, color: 'var(--s1)' }, { label: `P${k}(x) our answer`, color: 'var(--s2)' }, { label: 'error (gap)', color: 'var(--gold)' }, { label: 'previous terms', color: 'var(--muted)', dash: true }]}
          layers=${[
            ...rows.slice(Math.max(0, k - 3), k).map((q) => ({ type: 'fn', f: poly(q.k), color: 'var(--muted)', w: 1, dash: true, opacity: 0.6, noAuto: true })),
            { type: 'fn', f: F.f, color: 'var(--s1)', w: 2.2 },
            { type: 'fn', f: poly(k), color: 'var(--s2)', w: 2, noAuto: true },
            { type: 'vline', x: p.a, color: 'var(--s3)', label: 'a', w: 1.2 }, { type: 'vline', x: p.x, color: 'var(--s5)', label: 'x', w: 1.2 },
            { type: 'seg', x1: p.x, y1: tv, x2: p.x, y2: r.sum, color: 'var(--gold)', w: 4 },
            { type: 'text', x: p.x, y: (tv + r.sum) / 2, text: Math.abs(tv - r.sum) > 1e-9 ? 'error = ' + fmt(Math.abs(tv - r.sum), 3) : 'error ≈ 0', color: 'var(--gold)', dx: 10, size: 0.95 },
            { type: 'pts', pts: [[p.x, tv]], color: 'var(--s1)', r: 4.5 }, { type: 'pts', pts: [[p.x, r.sum]], color: 'var(--s2)', r: 4.5, hollow: true },
          ]} y=${(() => { const v = [w0, (w0 + w1) / 2, w1].map(F.f).filter(isFinite); const lo = Math.min(...v), hi = Math.max(...v); const pad = (hi - lo) * 0.12 + 0.5; return [lo - pad, hi + pad]; })()}
          focus=${(() => { const d = Math.max(Math.abs(tv - r.sum) * 1.6, 0.06 * Math.abs(tv) + 0.05); const sp = Math.max(0.5, Math.abs(p.x - p.a) * 0.5 + 0.25); return [p.x - sp, p.x + sp, Math.min(tv, r.sum) - d, Math.max(tv, r.sum) + d]; })()} />
      <//>
      <${Panel} title="Iteration table (true and approximate error)">
        <${Table} hi=${k} onRow=${s.setK} rows=${rows} cols=${[{ k: 'k', label: 'n' }, { k: 'dk', label: 'f⁽ⁿ⁾(a)' }, { k: 'term', label: 'term', dp: 8 }, { k: 'sum', label: 'Pₙ(x)', dp: 9 }, { k: 'et', label: 'εt %' }, { k: 'ea', label: 'εa %' }, { label: 'εa<εs?', f: (q) => (q.stop ? '✔ stop' : '') }]} />
      <//>`} />`;
  }
  function taylorSheet(p) {
    const F = TF[p.fn]; const S = new SheetBuilder();
    S.title_('A1', `Taylor series of f(x) = ${F.label} about x = a`);
    S.params(2, [['x (evaluate at)', p.x], ['a (expand about)', p.a], ['n sig. figs', p.sig], ['εs (%) = 0.5·10^(2−n)', '=0.5*10^(2-B5)'], ['true f(x)', '=' + F.true_]]);
    const cv = taylorConv(p); if (cv) S.set('D3', cv.xl, { cls: 'warn' });
    const R = 8; S.hdr(R, 0, ['n', 'f⁽ⁿ⁾(a)', 'term', 'Pₙ(x) = Σ terms', 'εt (%)', 'εa (%)', 'stop?']);
    for (let k = 0; k <= p.n; k++) {
      const r = R + 1 + k, rr = r + 1;
      S.row(r, 0, [k, '=' + F.xl.replace(/\{r\}/g, rr), `=B${rr}/FACT(A${rr})*IF(A${rr}=0,1,($B$3-$B$4)^A${rr})`, k === 0 ? `=C${rr}` : `=D${rr - 1}+C${rr}`, `=ABS(($B$7-D${rr})/$B$7)*100`, k === 0 ? '' : `=IF(ABS(C${rr})<=1E-12*ABS(D${rr}),"",ABS((D${rr}-D${rr - 1})/D${rr})*100)`, k === 0 ? '' : `=IF(F${rr}="","zero term — skip",IF(F${rr}<$B$6,"✔ stop",""))`]);
    }
    S.stopAt(6, R + 1, R + 1 + p.n);
    S.note('Change x, a or the number of significant figures (orange input cells) — every term, sum and error recalculates.');
    S.note('Column B uses the closed-form nth derivative of f at a; column C is f⁽ⁿ⁾(a)/n!·(x−a)ⁿ.');
    return S.build();
  }
  function taylorPy(p) {
    const F = TF[p.fn];
    return `# Taylor series of f(x) = ${F.label} about a, with true & approximate error
import math
import numpy as np
import matplotlib.pyplot as plt

x, a = ${p.x}, ${p.a}          # evaluate at x, expand about a
n_max, n_sig = ${p.n}, ${p.sig}
es = 0.5 * 10**(2 - n_sig)     # Scarborough stopping criterion (%)
f = ${F.py}
true = f(x)

def deriv(k, a):
    """closed-form k-th derivative of f at a"""
    return ${F.dpy}

print(f"true f({x}) = {true:.12f}   es = {es:g} %")
print(f"{'n':>3} {'term':>16} {'P_n(x)':>18} {'et %':>12} {'ea %':>12}")
s, prev = 0.0, None
for k in range(n_max + 1):
    term = deriv(k, a) / math.factorial(k) * (x - a)**k
    s += term
    et = abs((true - s) / true) * 100
    zero = prev is not None and abs(term) <= 1e-12 * abs(s)   # zero term: sum unchanged, skip the test
    ea = abs((s - prev) / s) * 100 if prev is not None and not zero else float('nan')
    print(f"{k:3d} {term:16.10f} {s:18.12f} {et:12.3e} {ea:12.3e}")
    if prev is not None and not zero and ea < es:
        print(f"--> stopping criterion met at n = {k} (ea < es)")
        break
    prev = s

# plot f and a few Taylor polynomials
xs = np.linspace(${F.win[0]}, ${F.win[1]}, 400)
def P(n, t):
    return sum(deriv(k, a) / math.factorial(k) * (t - a)**k for k in range(n + 1))
plt.plot(xs, [f(t) for t in xs], 'k', lw=3, label='f(x)')
for n in (1, 2, 4, min(8, n_max)):
    plt.plot(xs, [P(n, t) for t in xs], '--', label=f'P{n}(x)')
plt.axvline(x, color='orange', ls=':'); plt.ylim(-4, 6); plt.legend(); plt.grid(alpha=.3)
plt.title('Taylor polynomials converge to f near a')
plt.show()
`;
  }

  // ---------------------------------------------------------------- IEEE 754
  function bitsOf(v, single) {
    const buf = new ArrayBuffer(8), dv = new DataView(buf);
    if (single) { dv.setFloat32(0, v); const u = dv.getUint32(0); return u.toString(2).padStart(32, '0'); }
    dv.setFloat64(0, v); return dv.getUint32(0).toString(2).padStart(32, '0') + dv.getUint32(4).toString(2).padStart(32, '0');
  }
  function FloatView({ p, set, pkey }) {
    const single = p.prec === 'single'; const E = single ? 8 : 11, M = single ? 23 : 52, bias = single ? 127 : 1023;
    const bits = bitsOf(p.num, single); const sign = bits[0], expb = bits.slice(1, 1 + E), man = bits.slice(1 + E);
    const e = parseInt(expb, 2); const stored = single ? Math.fround(p.num) : p.num;
    const epsRows = useMemo(() => { const out = []; for (let k = 0; k <= (single ? 26 : 55); k++) { const eps = 2 ** -k; const one = single ? Math.fround(1 + Math.fround(eps)) : 1 + eps; out.push({ k, eps, one, gt: one > 1 }); } return out; }, [p.prec]);
    // simple round-off demo: add 0.10 ten times
    const coins = useMemo(() => { const out = [{ k: 0, s: 0, exact: 0 }]; let t = 0; for (let i = 1; i <= 10; i++) { t += 0.1; out.push({ k: i, s: t, exact: i / 10 }); } return out; }, []);
    const s = useStepper(coins.length, 'coins', { ms: 1100 }); const cr = coins[s.k];
    const exStr = cr.k === 10 ? '1' : String(cr.exact), coStr = String(cr.s); const same = exStr === coStr;
    let cut = 0; while (cut < coStr.length && coStr[cut] === exStr[cut]) cut++;
    const shown = cr.k === 10 ? '1.00' : cr.exact.toFixed(2);
    const meps = single ? 2 ** -23 : Number.EPSILON;
    const cancel = (x) => (1 - Math.cos(x)) / (x * x), stable = (x) => (2 * Math.sin(x / 2) ** 2) / (x * x);
    const relE = (x) => Math.max(1e-17, Math.abs((cancel(x) - stable(x)) / stable(x)));
    const accum = useMemo(() => [1, 2, 3, 4, 5, 6, 7].map((q) => { const n = 10 ** q; let s1 = 0, s32 = 0; for (let i = 0; i < n; i++) { s1 += 0.1; if (q <= 6) s32 = Math.fround(s32 + Math.fround(0.1)); } return { n, s1, true_: n * 0.1, err: Math.abs(s1 - n * 0.1), s32: q <= 6 ? s32 : NaN }; }), []);
    return html`<${Two} left=${html`
      <${Panel} title="IEEE 754 inspector" right=${html`<${Seg} small value=${p.prec} options=${[['double', '64-bit double'], ['single', '32-bit single']]} onChange=${(v) => set({ prec: v })} />`}>
        <${NumIn} label="Type any number" value=${p.num} onChange=${(v) => set({ num: v })} />
        <div class="bits mt-3">${bits.split('').map((b, i) => html`<span key=${i} class=${i === 0 ? 'bit-s' : i <= E ? 'bit-e' : 'bit-m'}>${b}</span>`)}</div>
        <div class="eqs mt-2"><${Tex} block tex=${`(-1)^{${sign}}\\times 1.\\underbrace{${man.slice(0, 12)}\\ldots}_{${M}\\text{ bits}}{}_2\\times 2^{${e}-${bias}=${e - bias}}`} /></div>
        <div class="stats"><${Stat} label="sign" value=${sign} /><${Stat} label="exponent" value=${e + ' − ' + bias} /><${Stat} label="stored value" value=${stored.toPrecision(single ? 9 : 17)} /><${Stat} label="exact in binary?" value=${single ? (stored === p.num ? 'yes' : 'no, err ' + fmt(Math.abs(stored - p.num), 3)) : (stored.toPrecision(60).replace(/\.?0+$/, '') === String(p.num) ? 'yes' : 'no (rounded)')} tone=${(single ? stored === p.num : stored.toPrecision(60).replace(/\.?0+$/, '') === String(p.num)) ? 'good' : 'warn'} /></div>
        <p class="muted" style=${{ fontSize: '.85rem' }}>Exact decimal expansion of the stored binary number: <span class="mono">${stored.toPrecision(single ? 25 : 40).replace(/0+$/, '')}</span></p>
      <//>
      <${Callout} kind="def" title="Machine epsilon"><${Tex} tex=${`\\varepsilon_{mach}=2^{-${M}}\\approx ${fmt(meps, 4)}`} /> — the gap between 1 and the next representable number. The relative round-off of a single operation is at most ε/2.<//>
      <${Callout} kind="warn" title="Subtractive cancellation">Subtracting nearly equal numbers wipes out significant digits. <${Tex} tex="\\tfrac{1-\\cos x}{x^2}" /> loses all accuracy for small x; the algebraically equivalent <${Tex} tex="\\tfrac{2\\sin^2(x/2)}{x^2}" /> does not.<//>
      <${Callout} kind="eng" title="Why CpE cares">0.1 has no finite binary representation — summing 0.1 s of sensor timestamps in float32 drifts (see table). Use integer ticks or Kahan summation in firmware.<//>
    `} right=${html`
      <${Panel} title="Add ₱0.10 ten times — what does the computer get?">
        <${Player} s=${s} label="coin" />
        <div class="ro-coins">${coins.slice(1).map((c) => html`<div key=${c.k} class=${'ro-coin ' + (c.k <= cr.k ? 'on' : '') + (c.k === cr.k ? ' now' : '')}>₱0.10</div>`)}</div>
        <div class="ro-board">
          <div class="ro-row"><span class="ro-lbl">We expect</span><span class="ro-val mono">${cr.k ? exStr : '0'}</span></div>
          <div class="ro-row"><span class="ro-lbl">Computer stores</span><span class="ro-val mono">${cr.k ? html`${coStr.slice(0, cut)}<span class="ro-tail">${coStr.slice(cut)}</span>` : '0'}</span></div>
          <div class="ro-verdict">${cr.k === 0 ? html`Coins added: <b>0</b>. Press Next ▶ to drop in a coin.` : same ? html`<span class="ro-ok">✔ Same</span> — total is ₱${shown}` : html`<span class="ro-no">✘ Not the same!</span> off by <b class="mono">${(() => { const d = Math.abs(cr.s - cr.exact); return d.toFixed(Math.min(20, -Math.floor(Math.log10(d)))); })()}</b>`}</div>
        </div>
        <${Table} hi=${s.k} onRow=${s.setK} maxH=${200} rows=${coins.slice(0, s.k + 1)} cols=${[{ k: 'k', label: 'coins' }, { label: 'we expect', f: (q) => (q.k === 10 ? '1' : String(q.exact)) }, { label: 'computer stores', f: (q) => String(q.s) }, { label: 'same?', f: (q) => (String(q.s) === (q.k === 10 ? '1' : String(q.exact)) ? '✔' : '✘') }]} />
      <//>
      <${Panel} title="Machine epsilon: halve ε until 1 + ε = 1">
        <${Table} maxH=${220} rows=${epsRows} cols=${[{ k: 'k', label: 'k' }, { k: 'eps', label: 'ε = 2^-k' }, { label: '1 + ε (stored)', f: (q) => q.one.toPrecision(single ? 9 : 17) }, { label: '1+ε > 1', f: (q) => (q.gt ? 'TRUE' : 'FALSE') }]} />
      <//>
      <div class="cols2">
        <${Panel} title="Cancellation: relative error vs x (log–log)">
          <${Plot} x=${[1e-9, 1]} y=${[1e-17, 10]} logX logY h=${260} xLabel="x" yLabel="relative error"
            layers=${[{ type: 'fn', f: relE, color: 'var(--s2)', n: 300 }, { type: 'hline', y: meps, color: 'var(--muted)', label: 'ε_mach' }]} />
        <//>
        <${Panel} title="Round-off accumulation: Σ 0.1, n times">
          <${Table} maxH=${260} rows=${accum} cols=${[{ k: 'n', label: 'n' }, { k: 's1', label: 'double sum', dp: 10 }, { k: 'err', label: '|error| double' }, { k: 's32', label: 'float32 sum', dp: 6 }]} />
        <//>
      </div>`} />`;
  }
  function floatSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Machine epsilon by repeated halving (Excel uses IEEE 754 double)');
    S.params(2, [['start ε', 1]]);
    S.hdr(4, 0, ['k', 'ε = start/2^k', '1 + ε', '1+ε > 1 ?', 'ε·2 (last ε with 1+ε>1)']);
    for (let k = 0; k <= 54; k++) { const r = 5 + k, rr = r + 1; S.row(r, 0, [k, `=$B$3/2^A${rr}`, `=1+B${rr}`, `=IF(C${rr}>1,"yes","NO → 1+ε = 1")`, k ? `=IF(AND(D${rr - 1}="yes",C${rr}=1),B${rr - 1},"")` : '']); }
    S.title_('G1', 'Subtractive cancellation');
    S.hdr(4, 6, ['x = 10^-k', '(1−cos x)/x²', '2 sin²(x/2)/x²', 'rel. error']);
    for (let k = 0; k <= 10; k++) { const r = 5 + k, rr = r + 1; S.row(r, 6, [`=10^(-${k})`, `=(1-COS(G${rr}))/G${rr}^2`, `=2*SIN(G${rr}/2)^2/G${rr}^2`, `=ABS((H${rr}-I${rr})/I${rr})`]); }
    S.note('Excel displays 15 significant digits, but stores 53-bit binary mantissas — that is why 1+ε becomes exactly 1 at k = 53.');
    S.note('Column E reports machine epsilon 2^-52 ≈ 2.22E-16 on the row where 1+ε first equals 1.');
    return S.build();
  }
  function floatPy(p) {
    return `# Floating point experiments: IEEE 754 bits, machine epsilon, cancellation, accumulation
import struct
import numpy as np

x = ${p.num}
bits = format(struct.unpack('>Q', struct.pack('>d', x))[0], '064b')
print("double bits :", bits[0], bits[1:12], bits[12:])
print("sign, exp, mantissa ->", int(bits[0]), int(bits[1:12], 2) - 1023, "(unbiased exponent)")
b32 = format(struct.unpack('>I', struct.pack('>f', x))[0], '032b')
print("single bits :", b32[0], b32[1:9], b32[9:])
print(f"stored double = {x:.25f}")
print(f"stored float32= {np.float32(x):.25f}")

# machine epsilon by halving
eps, k = 1.0, 0
while 1.0 + eps / 2 > 1.0:
    eps /= 2; k += 1
print(f"\\nmachine epsilon (loop)  = {eps:.4e}  after k = {k} halvings")
print(f"np.finfo(float).eps     = {np.finfo(float).eps:.4e}")
print(f"np.finfo(np.float32).eps= {np.finfo(np.float32).eps:.4e}")

# subtractive cancellation
print(f"\\n{'x':>8} {'(1-cos x)/x^2':>22} {'2sin^2(x/2)/x^2':>22} {'rel err':>10}")
for k in range(0, 11):
    t = 10.0**(-k)
    a = (1 - np.cos(t)) / t**2
    b = 2 * np.sin(t / 2)**2 / t**2
    print(f"{t:8.0e} {a:22.16f} {b:22.16f} {abs(a-b)/b:10.2e}")

# round-off accumulation
for n in (10, 1000, 100000):
    s = sum(0.1 for _ in range(n))
    s32 = np.float32(0)
    for _ in range(n):
        s32 = np.float32(s32 + np.float32(0.1))
    print(f"sum of 0.1 x {n:>6}: double = {s:.15f}  float32 = {float(s32):.7f}  exact = {n/10}")
`;
  }

  // ---------------------------------------------------------------- Propagation & convergence order
  function PropView({ p, set, pkey }) {
    const f = NM.F.compile(p.f, ['x', 'y']);
    const fx = f(p.x, p.y); const dfx = (f(p.x + 1e-6 * (1 + Math.abs(p.x)), p.y) - f(p.x - 1e-6 * (1 + Math.abs(p.x)), p.y)) / (2e-6 * (1 + Math.abs(p.x)));
    const dfy = (f(p.x, p.y + 1e-6 * (1 + Math.abs(p.y))) - f(p.x, p.y - 1e-6 * (1 + Math.abs(p.y)))) / (2e-6 * (1 + Math.abs(p.y)));
    const df = Math.abs(dfx) * p.dx + Math.abs(dfy) * p.dy;
    const corners = [[-1, -1], [-1, 1], [1, -1], [1, 1]].map(([a, b]) => f(p.x + a * p.dx, p.y + b * p.dy));
    const lo = Math.min(...corners), hi = Math.max(...corners);
    const CN = (p.x * dfx) / fx;
    // convergence order: sqrt(A) by fixed point (linear) vs Newton (quadratic)
    const A = p.A, root = Math.sqrt(A);
    const seq = useMemo(() => {
      const out = []; let xn = p.x0, xf = p.x0, xb = p.x0;
      for (let k = 0; k <= 12; k++) { out.push({ k, xn, en: Math.abs(xn - root), xf, ef: Math.abs(xf - root) }); xn = 0.5 * (xn + A / xn); xf = xf - 0.15 * (xf * xf - A); }
      out.forEach((r, k) => { r.pn = k >= 2 && out[k].en > 1e-15 && out[k - 1].en > 1e-15 && out[k - 2].en > 1e-15 ? Math.log(out[k].en / out[k - 1].en) / Math.log(out[k - 1].en / out[k - 2].en) : NaN; r.pf = k >= 2 && out[k].ef > 1e-15 ? Math.log(out[k].ef / out[k - 1].ef) / Math.log(out[k - 1].ef / out[k - 2].ef) : NaN; });
      return out;
    }, [A, p.x0]);
    const s = useStepper(seq.length, pkey, { ms: 700 });
    const xr = [p.x - Math.max(4 * p.dx, Math.abs(p.x) * 0.5 + 1e-9), p.x + Math.max(4 * p.dx, Math.abs(p.x) * 0.5 + 1e-9)];
    return html`<${Two} left=${html`
      <${Panel} title="Error propagation f(x, y)">
        <${FnIn} label="f(x, y)" value=${p.f} vars=${['x', 'y']} onChange=${(v) => set({ f: v })} texPrefix="f=" />
        <div class="grid-ctl mt-2">
          <${NumIn} label="x̃ (measured)" value=${p.x} onChange=${(v) => set({ x: v })} /><${NumIn} label="Δx̃ (uncertainty)" value=${p.dx} onChange=${(v) => set({ dx: v })} />
          <${NumIn} label="ỹ (measured)" value=${p.y} onChange=${(v) => set({ y: v })} /><${NumIn} label="Δỹ (uncertainty)" value=${p.dy} onChange=${(v) => set({ dy: v })} />
        </div>
        <div class="eqs"><${Tex} block tex=${'\\Delta f(\\tilde x,\\tilde y)\\approx\\left|\\frac{\\partial f}{\\partial x}\\right|\\Delta\\tilde x+\\left|\\frac{\\partial f}{\\partial y}\\right|\\Delta\\tilde y'} />
          <${Tex} block tex=${`=|${fmt(dfx, 5)}|(${p.dx})+|${fmt(dfy, 5)}|(${p.dy}) = ${fmt(df, 5)}`} />
          <${Tex} block tex=${`\\text{Condition number } CN=\\frac{\\tilde x f'(\\tilde x)}{f(\\tilde x)} = ${fmt(CN, 4)}`} /></div>
        <div class="stats"><${Stat} label="f(x̃,ỹ)" value=${fmt(fx, 7)} /><${Stat} label="Δf estimate" value=${'±' + fmt(df, 4)} /><${Stat} label="actual range" value=${fmt(lo, 6) + ' … ' + fmt(hi, 6)} /><${Stat} label="|CN|" value=${fmt(Math.abs(CN), 3)} tone=${Math.abs(CN) > 10 ? 'bad' : 'good'} /></div>
      <//>
      <${Callout} kind="def" title="Error definitions"><${Tex} tex="E_t=\\text{true}-\\text{approx},\\ \\varepsilon_t=\\frac{E_t}{\\text{true}}100\\%" />. Accuracy = closeness to the true value; precision = closeness of repeated values to each other.<//>
      <${Callout} kind="tip" title="Order of convergence">If <${Tex} tex="|e_{k+1}|\\approx C|e_k|^p" />, estimate <${Tex} tex="p\\approx\\frac{\\ln(e_{k+1}/e_k)}{\\ln(e_k/e_{k-1})}" />. Linear (p = 1) gains a fixed number of digits per step; quadratic (p = 2) doubles them.<//>
    `} right=${html`
      <${Panel} title="f(x, ỹ) near x̃: input band ±Δx maps to output band ±Δf">
        <${Plot} x=${xr} h=${250} xLabel="x" yLabel="f(x, ỹ)" layers=${[
          { type: 'band', x1: p.x - p.dx, x2: p.x + p.dx, color: 'var(--s5)', opacity: 0.2 },
          { type: 'rect', x1: xr[0], x2: xr[1], y1: fx - df, y2: fx + df, color: 'var(--s3)', opacity: 0.12, sw: 0 },
          { type: 'fn', f: (x) => f(x, p.y), color: 'var(--s1)', w: 3 },
          { type: 'fn', f: (x) => fx + dfx * (x - p.x), color: 'var(--s2)', dash: true, noAuto: true },
          { type: 'pts', pts: [[p.x, fx]], color: 'var(--s2)', r: 6 }]} legend=${[{ label: 'f', color: 'var(--s1)' }, { label: 'tangent (1st-order estimate)', color: 'var(--s2)', dash: true }, { label: '±Δx', color: 'var(--s5)' }, { label: '±Δf', color: 'var(--s3)' }]} />
      <//>
      <${Panel} title=${html`Convergence order: √${A} by Newton (quadratic) vs fixed-point (linear)`} right=${html`<${NumIn} w="5rem" value=${A} onChange=${(v) => v > 0 && set({ A: v })} /><${NumIn} w="5rem" value=${p.x0} onChange=${(v) => v > 0 && set({ x0: v })} />`}>
        <${Player} s=${s} label="k" />
        <${Plot} x=${[0, 12]} y=${[1e-16, 10]} logY h=${230} xLabel="iteration k" yLabel="|error|" legend=${[{ label: 'Newton xₖ₊₁=½(xₖ+A/xₖ)', color: 'var(--s2)' }, { label: 'fixed point xₖ₊₁=xₖ−0.15(xₖ²−A)', color: 'var(--s1)' }]}
          layers=${[{ type: 'path', pts: seq.slice(0, s.k + 1).map((r) => [r.k, Math.max(r.en, 1e-16)]), color: 'var(--s2)', w: 2.5 }, { type: 'pts', pts: seq.slice(0, s.k + 1).map((r) => [r.k, Math.max(r.en, 1e-16)]), color: 'var(--s2)' },
            { type: 'path', pts: seq.slice(0, s.k + 1).map((r) => [r.k, Math.max(r.ef, 1e-16)]), color: 'var(--s1)', w: 2.5 }, { type: 'pts', pts: seq.slice(0, s.k + 1).map((r) => [r.k, Math.max(r.ef, 1e-16)]), color: 'var(--s1)' }]} />
        <${Table} hi=${s.k} onRow=${s.setK} maxH=${200} rows=${seq} cols=${[{ k: 'k', label: 'k' }, { k: 'xn', label: 'Newton xₖ', dp: 12 }, { k: 'en', label: '|e|' }, { k: 'pn', label: 'p est.', dp: 3 }, { k: 'xf', label: 'Fixed-pt xₖ', dp: 12 }, { k: 'ef', label: '|e|' }, { k: 'pf', label: 'p est.', dp: 3 }]} />
      <//>`} />`;
  }
  function propSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Error propagation  Δf ≈ |∂f/∂x|Δx + |∂f/∂y|Δy');
    const R = S.params(2, [['x̃', p.x, 'x'], ['Δx̃', p.dx, 'dx'], ['ỹ', p.y, 'y'], ['Δỹ', p.dy, 'dy'], ['h (diff. step)', 1e-6, 'h']]);
    const fx = (xs, ys) => '=' + NM.F.toExcel(p.f, { x: xs, y: ys });
    S.label('A8', 'f(x̃, ỹ)'); S.out('B8', fx(R.x, R.y));
    S.label('A9', '∂f/∂x (central diff.)'); S.set('B9', `=(${NM.F.toExcel(p.f, { x: `(${R.x}+${R.h})`, y: R.y })}-(${NM.F.toExcel(p.f, { x: `(${R.x}-${R.h})`, y: R.y })}))/(2*${R.h})`);
    S.label('A10', '∂f/∂y (central diff.)'); S.set('B10', `=(${NM.F.toExcel(p.f, { x: R.x, y: `(${R.y}+${R.h})` })}-(${NM.F.toExcel(p.f, { x: R.x, y: `(${R.y}-${R.h})` })}))/(2*${R.h})`);
    S.label('A11', 'Δf estimate'); S.out('B11', '=ABS(B9)*B4+ABS(B10)*B6');
    S.label('A12', 'f(x̃−Δx, ỹ−Δy)'); S.set('B12', fx(`(${R.x}-${R.dx})`, `(${R.y}-${R.dy})`));
    S.label('A13', 'f(x̃+Δx, ỹ+Δy)'); S.set('B13', fx(`(${R.x}+${R.dx})`, `(${R.y}+${R.dy})`));
    S.label('A14', 'condition number CN'); S.set('B14', '=B3*B9/B8');
    S.title_('D1', `Convergence order for √A (A = ${p.A})`); S.label('D3', 'A'); S.input('E3', p.A); S.label('D4', 'x0'); S.input('E4', p.x0);
    S.hdr(5, 3, ['k', 'Newton xₖ', '|eₖ|', 'p est.', 'Fixed-pt xₖ', '|eₖ|', 'p est.']);
    for (let k = 0; k <= 12; k++) {
      const r = 6 + k, rr = r + 1;
      S.row(r, 3, [k, k === 0 ? '=$E$4' : `=0.5*(E${rr - 1}+$E$3/E${rr - 1})`, `=ABS(E${rr}-SQRT($E$3))`, k >= 2 ? `=IFERROR(LN(F${rr}/F${rr - 1})/LN(F${rr - 1}/F${rr - 2}),"")` : '',
        k === 0 ? '=$E$4' : `=H${rr - 1}-0.15*(H${rr - 1}^2-$E$3)`, `=ABS(H${rr}-SQRT($E$3))`, k >= 2 ? `=IFERROR(LN(I${rr}/I${rr - 1})/LN(I${rr - 1}/I${rr - 2}),"")` : '']);
    }
    S.note('Partial derivatives are approximated with central differences so any f(x,y) you type works in Excel.');
    S.note('The p-estimate column → 2 for Newton (quadratic) and → 1 for fixed-point iteration (linear).');
    return S.build();
  }
  function propPy(p) {
    return `# Error propagation with SymPy + order of convergence
import sympy as sp
import numpy as np

x, y = sp.symbols('x y')
f = ${NM.F.toPython(p.f).replace(/np\./g, 'sp.').replace(/sp\.abs/g, 'sp.Abs').replace(/sp\.arctan/g, 'sp.atan')}
xv, dx, yv, dy = ${p.x}, ${p.dx}, ${p.y}, ${p.dy}

fx, fy = sp.diff(f, x), sp.diff(f, y)
subs = {x: xv, y: yv}
print("f      =", f)
print("df/dx  =", sp.simplify(fx), "   df/dy =", sp.simplify(fy))
F  = float(f.subs(subs))
dF = abs(float(fx.subs(subs))) * dx + abs(float(fy.subs(subs))) * dy
print(f"f(x~,y~) = {F:.6g}  +/- {dF:.4g}   (first-order estimate)")
CN = float((x * fx / f).subs(subs))
print(f"condition number CN = {CN:.4g}")

# order of convergence: Newton vs fixed-point for sqrt(A)
A, x0 = ${p.A}, ${p.x0}
r = np.sqrt(A)
xn, xf = x0, x0
en, ef = [], []
for k in range(10):
    en.append(abs(xn - r)); ef.append(abs(xf - r))
    xn = 0.5 * (xn + A / xn)
    xf = xf - 0.15 * (xf**2 - A)
print("\\n k   |e| Newton      p      |e| fixed-pt     p")
for k in range(10):
    pn = np.log(en[k]/en[k-1]) / np.log(en[k-1]/en[k-2]) if k >= 2 and en[k] > 1e-15 else float('nan')
    pf = np.log(ef[k]/ef[k-1]) / np.log(ef[k-1]/ef[k-2]) if k >= 2 and ef[k] > 1e-15 else float('nan')
    print(f"{k:2d}  {en[k]:12.3e} {pn:6.2f}   {ef[k]:12.3e} {pf:6.2f}")
`;
  }

  NM.w01 = { TF, taylorRows, taylorConv };
  NM.addWeek({
    week: 1, clo: 'CLO 1', title: 'Error Analysis & Computing Tools',
    outcome: 'Mathematical modeling, approximations, round-off & truncation error, error propagation, convergence order.',
    lab: 'Lab Activity 1 — Python, Jupyter & Excel for Numerical Computing; Round-off and Truncation Error Experiments',
    lessons: [
      { id: 'taylor', title: 'Truncation Error', short: 'Truncation error', blurb: 'Build a function term by term and watch true/approximate error fall until the stopping criterion εa < εs is met.',
        defaults: { fn: 'exp', a: 0, x: 0.5, n: 10, sig: 3 },
        presets: [{ id: 'exp', label: 'e^0.5 Maclaurin (3 s.f.)', params: { fn: 'exp', a: 0, x: 0.5, n: 10, sig: 3 } }, { id: 'cos', label: 'cos(π/3) Maclaurin', params: { fn: 'cos', a: 0, x: Math.PI / 3, n: 12, sig: 6 } }, { id: 'sin', label: 'sin x far from a (x=6)', params: { fn: 'sin', a: 0, x: 6, n: 20, sig: 4 } }, { id: 'ln', label: 'ln(1+x) divergence (x=1.5)', params: { fn: 'ln1p', a: 0, x: 1.5, n: 14, sig: 3 } }, { id: 'geo', label: '1/(1−x) about a=0.5', params: { fn: 'geo', a: 0.5, x: 0.7, n: 12, sig: 4 } }],
        View: TaylorView, sheet: taylorSheet, python: taylorPy },
      { id: 'float', title: 'Round-off Error', short: 'Round-off error', blurb: 'Inspect how numbers are stored, find machine epsilon by halving, and see subtractive cancellation and accumulation error.',
        defaults: { num: 0.1, prec: 'double' },
        presets: [{ id: 'p1', label: '0.1 (not exact!)', params: { num: 0.1 } }, { id: 'p2', label: '0.75 (exact)', params: { num: 0.75 } }, { id: 'p3', label: '−118.625 (textbook)', params: { num: -118.625 } }, { id: 'p4', label: 'float32 of π', params: { num: 3.141592653589793, prec: 'single' } }],
        View: FloatView, sheet: floatSheet, python: floatPy },
      { id: 'errprop', title: 'How Errors Grow', short: 'How errors grow', blurb: 'First-order propagation of measurement uncertainty, condition numbers, and measuring linear vs quadratic convergence.',
        defaults: { f: 'x^2/y', x: 12, dx: 0.1, y: 100, dy: 1, A: 2, x0: 1 },
        presets: [{ id: 'pw', label: 'Power P = V²/R (12 V ± 0.1, 100 Ω ± 1)', params: { f: 'x^2/y', x: 12, dx: 0.1, y: 100, dy: 1 } }, { id: 'ill', label: 'Ill-conditioned tan x near π/2', params: { f: 'TAN(x)', x: 1.5, dx: 0.01, y: 0, dy: 0 } }, { id: 'rc', label: 'RC time constant τ = R·C', params: { f: 'x*y', x: 4700, dx: 235, y: 0.0001, dy: 0.00001 } }, { id: 'sq', label: 'Single var √x', params: { f: 'SQRT(x)', x: 2.5, dx: 0.01, y: 0, dy: 0 } }],
        View: PropView, sheet: propSheet, python: propPy },
    ],
  });
})();
