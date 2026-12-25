/* Week 10 — The Laplace Transform (CLO 4)
 * Kept deliberately simple: a short table, whole-number partial fractions, and easy convolution pairs. */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Sel, Seg, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const C = N.C;

  // ---------------------------------------------------------------- transform table
  function fact(n) { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; }
  const co = (a) => (a === 1 ? '' : a === -1 ? '-' : fmt(a, 4)); // coefficient in an exponent: e^{-t}, e^{2t}
  const sa = (a) => (a === 0 ? 's' : a < 0 ? `s+${fmt(-a, 4)}` : `s-${fmt(a, 4)}`); // s − a written nicely
  const pa = (s, a) => (a === 0 ? `${s}` : a < 0 ? `${s}+${fmt(-a, 4)}` : `${s}-${fmt(a, 4)}`); // number s − a, before simplifying
  const TT = {
    one: { label: '1 (constant / unit step)', uses: [], f: () => 1, F: (s) => 1 / s, ft: '1', Ft: '\\frac1s', ftn: () => '1', Fn: () => '\\frac1s', at: (p, s) => `\\frac1{${s}}`, xl: '1', sp: 'sp.Integer(1)', roc: 0 },
    tn: { label: 'tⁿ (ramp t, t², t³ …)', uses: ['n'], f: (t, p) => t ** p.n, F: (s, p) => fact(p.n) / s ** (p.n + 1), ft: 't^n', Ft: '\\frac{n!}{s^{n+1}}', ftn: (p) => (p.n === 1 ? 't' : `t^{${p.n}}`), Fn: (p) => `\\frac{${fact(p.n)}}{s^{${p.n + 1}}}`, at: (p, s) => `\\frac{${fact(p.n)}}{${s}^{${p.n + 1}}}`, xl: 't^{n}', sp: 't**{n}', roc: 0 },
    exp: { label: 'e^{at} (growth or decay)', uses: ['a'], f: (t, p) => Math.exp(p.a * t), F: (s, p) => 1 / (s - p.a), ft: 'e^{at}', Ft: '\\frac1{s-a}', ftn: (p) => `e^{${co(p.a)}t}`, Fn: (p) => `\\frac1{${sa(p.a)}}`, at: (p, s) => `\\frac1{${pa(s, p.a)}}`, xl: 'EXP({a}*t)', sp: 'sp.exp({a}*t)', roc: (p) => p.a },
    sin: { label: 'sin ωt', uses: ['w'], f: (t, p) => Math.sin(p.w * t), F: (s, p) => p.w / (s * s + p.w * p.w), ft: '\\sin\\omega t', Ft: '\\frac{\\omega}{s^2+\\omega^2}', ftn: (p) => `\\sin ${co(p.w)}t`, Fn: (p) => `\\frac{${fmt(p.w, 4)}}{s^2+${fmt(p.w * p.w, 4)}}`, at: (p, s) => `\\frac{${fmt(p.w, 4)}}{${s}^2+${fmt(p.w * p.w, 4)}}`, xl: 'SIN({w}*t)', sp: 'sp.sin({w}*t)', roc: 0 },
    cos: { label: 'cos ωt', uses: ['w'], f: (t, p) => Math.cos(p.w * t), F: (s, p) => s / (s * s + p.w * p.w), ft: '\\cos\\omega t', Ft: '\\frac{s}{s^2+\\omega^2}', ftn: (p) => `\\cos ${co(p.w)}t`, Fn: (p) => `\\frac{s}{s^2+${fmt(p.w * p.w, 4)}}`, at: (p, s) => `\\frac{${s}}{${s}^2+${fmt(p.w * p.w, 4)}}`, xl: 'COS({w}*t)', sp: 'sp.cos({w}*t)', roc: 0 },
    esin: { label: 'e^{at} sin ωt (shifted sine)', uses: ['a', 'w'], f: (t, p) => Math.exp(p.a * t) * Math.sin(p.w * t), F: (s, p) => p.w / ((s - p.a) ** 2 + p.w ** 2), ft: 'e^{at}\\sin\\omega t', Ft: '\\frac{\\omega}{(s-a)^2+\\omega^2}', ftn: (p) => `e^{${co(p.a)}t}\\sin ${co(p.w)}t`, Fn: (p) => `\\frac{${fmt(p.w, 4)}}{(${sa(p.a)})^2+${fmt(p.w * p.w, 4)}}`, at: (p, s) => `\\frac{${fmt(p.w, 4)}}{(${pa(s, p.a)})^2+${fmt(p.w * p.w, 4)}}`, xl: 'EXP({a}*t)*SIN({w}*t)', sp: 'sp.exp({a}*t)*sp.sin({w}*t)', roc: (p) => p.a },
    texp: { label: 't·e^{at}', uses: ['a'], f: (t, p) => t * Math.exp(p.a * t), F: (s, p) => 1 / (s - p.a) ** 2, ft: 'te^{at}', Ft: '\\frac1{(s-a)^2}', ftn: (p) => `te^{${co(p.a)}t}`, Fn: (p) => `\\frac1{(${sa(p.a)})^2}`, at: (p, s) => `\\frac1{(${pa(s, p.a)})^2}`, xl: 't*EXP({a}*t)', sp: 't*sp.exp({a}*t)', roc: (p) => p.a },
  };
  const rocOf = (E, p) => (typeof E.roc === 'function' ? E.roc(p) : E.roc);
  const TABLE_TEX = '\\begin{array}{c|c}f(t)&F(s)\\\\\\hline 1&\\dfrac1s\\\\[4pt] t&\\dfrac1{s^2}\\\\[4pt] t^n&\\dfrac{n!}{s^{n+1}}\\\\[4pt] e^{at}&\\dfrac1{s-a}\\\\[4pt] \\sin\\omega t&\\dfrac{\\omega}{s^2+\\omega^2}\\\\[4pt] \\cos\\omega t&\\dfrac{s}{s^2+\\omega^2}\\end{array}';
  const sub = (str, p) => str.replace(/\{a\}/g, p.a).replace(/\{w\}/g, p.w).replace(/\{n\}/g, p.n);
  function TableView({ p, set, pkey }) {
    const E = TT[p.fn] || TT.one; const c = p.shift || 0;
    const f = (t) => (t >= c ? E.f(t - c, p) : 0);
    const Fs = Math.exp(-c * p.s) * E.F(p.s, p);
    const roc = rocOf(E, p); const valid = p.s > roc;
    const Tmax = Math.max(12, c + 30 / Math.max(0.2, p.s - roc));
    const Ts = useMemo(() => Array.from({ length: 41 }, (_, i) => (Tmax * i) / 40), [pkey]);
    const partial = (T) => (T <= 0 ? 0 : N.quad((t) => Math.exp(-p.s * t) * f(t), 0, T, 400, 'simp13'));
    const s = useStepper(Ts.length, pkey, { ms: 200 }); const T = Ts[s.k]; const IT = partial(T);
    const view = Math.min(Tmax, Math.max(8, c + 8));
    const ftTex = c ? `\\big[${E.ftn(p).replace(/t/g, `(t-${fmt(c, 4)})`)}\\big]\\,u(t-${fmt(c, 4)})` : E.ftn(p);
    return html`<${Two} left=${html`
      <${Panel} title="1. Pick the signal f(t)"><${Sel} label="Signal" value=${p.fn} options=${Object.entries(TT).map(([k, v]) => [k, v.label])} onChange=${(v) => set({ fn: v })} />
        <div class="grid-ctl mt-2">${E.uses.includes('a') ? html`<${NumIn} label="a" value=${p.a} onChange=${(v) => set({ a: v })} />` : null}${E.uses.includes('w') ? html`<${NumIn} label="ω" value=${p.w} onChange=${(v) => set({ w: v })} />` : null}${E.uses.includes('n') ? html`<${NumIn} label="n" value=${p.n} onChange=${(v) => v >= 0 && set({ n: Math.round(v) })} />` : null}
          <${NumIn} label="switch-on delay c" value=${c} onChange=${(v) => v >= 0 && set({ shift: v })} /><${NumIn} label="evaluate at s =" value=${p.s} onChange=${(v) => set({ s: v })} /></div><//>
      <${Panel} title="2. Read the answer from the table"><div class="eqs">
        <${Tex} block tex=${`f(t)=${ftTex}`} />
        <${Tex} block tex=${`F(s)=${c ? `e^{-${fmt(c, 4)}s}\\cdot` : ''}${E.Fn(p)}`} />
        <${Tex} block tex=${`F(${fmt(p.s, 4)})=${c ? `e^{-${fmt(c * p.s, 4)}}\\cdot` : ''}${E.at(p, fmt(p.s, 4))}=${fmt(Fs, 6)}`} /></div>
        <div class="stats"><${Stat} label="area up to T (computer)" value=${fmt(IT, 6)} /><${Stat} label="table answer F(s)" value=${valid ? fmt(Fs, 6) : 'none'} tone=${valid && Math.abs(IT - Fs) < 1e-4 * (1 + Math.abs(Fs)) ? 'good' : ''} /></div><//>
      ${!valid ? html`<${Callout} kind="bad" title="s is too small here">The table only works when s ${'>'} ${fmt(roc, 4)}. Here e^{−st}f(t) does not die out, so the area keeps growing and there is no answer.<//>` : null}
      <${Panel} title="The Laplace table (memorize these six)"><div class="eqs"><${Tex} block tex=${TABLE_TEX} /></div>
        <p class="muted" style=${{ margin: '.3rem 0 0', fontSize: '.86rem' }}><b>Shift rule 1:</b> multiplied by e^{at} → replace s with (s − a). <b>Shift rule 2:</b> switched on at t = c → multiply by e^{−cs}.</p><//>
    `} right=${html`
      <${Panel} title="Why the table is true: the area under e^{−st}·f(t) settles to F(s)">
        <${Player} s=${s} label="T" />
        <${Plot} x=${[0, Math.min(Tmax, Math.max(view, T * 1.05))]} h=${290} xLabel="t" legend=${[{ label: 'f(t)', color: 'var(--s1)' }, { label: 'e^{−st}·f(t)', color: 'var(--s2)' }]}
          layers=${[{ type: 'path', pts: Array.from({ length: 200 }, (_, i) => { const t = (T * i) / 199; return [t, Math.exp(-p.s * t) * f(t)]; }), color: 'var(--s2)', fillTo: 0, w: 2 }, { type: 'fn', f, color: 'var(--s1)', w: 2.5, noAuto: true }, { type: 'fn', f: (t) => Math.exp(-p.s * t) * f(t), color: 'var(--s2)', w: 2 }, { type: 'vline', x: T, color: 'var(--muted)', label: 'T' }]} />
      <//>
      <${Panel} title="Shaded area as T grows"><${Plot} x=${[0, Tmax]} h=${220} xLabel="T" yLabel="area" layers=${[...(valid ? [{ type: 'hline', y: Fs, color: 'var(--s3)', label: 'F(s) from the table' }] : []), { type: 'path', pts: Ts.slice(0, s.k + 1).map((t) => [t, partial(t)]), color: 'var(--s2)', w: 2.5 }, { type: 'pts', pts: [[T, IT]], color: 'var(--s2)', r: 6 }]} /><//>`} />`;
  }
  function tableSheet(p) {
    const E = TT[p.fn] || TT.one; const S = new SheetBuilder(); S.title_('A1', 'Laplace transform checked with Simpson’s rule: F(s) ≈ area under e^(−st)·f(t)');
    S.params(2, [['s', p.s, 's'], ['T (upper limit)', 40, 'T'], ['n (even)', 200, 'n'], ['h', '=B4/B5', 'h'], ['a', p.a, 'a'], ['ω', p.w, 'w'], ['delay c', p.shift || 0, 'c']]);
    const fx = sub(E.xl, { a: '$B$7', w: '$B$8', n: p.n }).replace(/\bt\b/g, `(A{r}-$B$9)`);
    S.hdr(10, 0, ['t', 'f(t)', 'e^(−st)', 'Simpson weight', 'weight·e^(−st)·f']);
    for (let i = 0; i <= 200; i++) { const r = 12 + i; S.row(r - 1, 0, [i === 0 ? 0 : `=A${r - 1}+$B$6`, `=IF(A${r}>=$B$9,${fx.replace(/\{r\}/g, r)},0)`, `=EXP(-$B$3*A${r})`, i === 0 || i === 200 ? 1 : i % 2 ? 4 : 2, `=D${r}*C${r}*B${r}`]); }
    S.label('D3', 'area (Simpson)'); S.out('E3', '=$B$6/3*SUM(E12:E212)');
    S.label('D4', 'table formula F(s)'); S.out('E4', '=EXP(-$B$9*$B$3)*' + sub({ one: '1/s', tn: `FACT(${p.n})/s^(${p.n}+1)`, exp: '1/(s-{a})', sin: '{w}/(s^2+{w}^2)', cos: 's/(s^2+{w}^2)', esin: '{w}/((s-{a})^2+{w}^2)', texp: '1/(s-{a})^2' }[p.fn] || '1/s', { a: '$B$7', w: '$B$8', n: p.n }).replace(/\bs\b/g, '$B$3'));
    S.note('The two outputs should agree: the table formula and the area computed by Simpson’s rule.');
    return S.build();
  }
  function tablePy(p) {
    const E = TT[p.fn] || TT.one;
    return `# Laplace transform with SymPy, checked by numerical integration
import sympy as sp
import numpy as np
from scipy import integrate

t, s = sp.symbols('t s', positive=True)
a, w, c = sp.nsimplify(${p.a}), sp.nsimplify(${p.w}), sp.nsimplify(${p.shift || 0})
f = ${sub(E.sp, { a: 'a', w: 'w', n: p.n })}
F = sp.laplace_transform(f, t, s, noconds=True)
print("f(t) =", f)
print("F(s) =", sp.simplify(F))
F = sp.exp(-c*s) * F                    # delay c: multiply by e^(-cs)

s0 = ${p.s}
fnum = sp.lambdify(t, f, 'numpy')
area, _ = integrate.quad(lambda tt: np.exp(-s0*tt) * fnum(tt - float(c)) * (tt >= float(c)), 0, np.inf, limit=400)
print(f"table answer F({s0}) = {float(F.subs(s, s0)):.6f}")
print(f"area under e^(-st) f(t) = {area:.6f}")
`;
  }

  // ---------------------------------------------------------------- IVP by Laplace
  // a y'' + b y' + c y = K·input  (input: step | impulse); a = 0 gives a first-order equation
  function laplaceIVP(p) {
    const a = p.a2, b = p.a1, c = p.a0; const den = a !== 0 ? [a, b, c] : [b, c];
    const X = p.K === 0 ? [[0], [1]] : ({ step: [[1], [1, 0]], impulse: [[1], [1]], ramp: [[1], [1, 0, 0]], sin: [[p.w], [1, 0, p.w * p.w]] }[p.input] || [[1], [1, 0]]);
    const ic = a !== 0 ? [a * p.y0, a * p.v0 + b * p.y0] : [b * p.y0];
    const numA = N.polyMul([p.K], X[0]), numB = N.polyMul(ic, X[1]);
    const L = Math.max(numA.length, numB.length); let num = Array.from({ length: L }, (_, i) => (numA[numA.length - L + i] || 0) + (numB[numB.length - L + i] || 0));
    while (num.length > 1 && Math.abs(num[0]) < 1e-12) num = num.slice(1);
    const D = N.polyMul(den, X[1]);
    let poles = N.polyRoots(D.slice()).map((z) => [Math.abs(z[0]) < 1e-9 ? 0 : z[0], Math.abs(z[1]) < 1e-9 ? 0 : z[1]]);
    poles = poles.map((z, i) => { for (let j = 0; j < i; j++) if (C.abs(C.sub(z, poles[j])) < 1e-6) return [z[0] * (1 + 1e-7) - 1e-7, z[1]]; return z; });
    poles.sort((u, v) => v[0] - u[0] || v[1] - u[1]);
    const lead = D[0];
    const res = poles.map((pk, k) => { let d = [lead, 0]; poles.forEach((pj, j) => { if (j !== k) d = C.mul(d, C.sub(pk, pj)); }); const r = C.div(N.polyEvalC(num, pk), d); return [Math.abs(r[0]) < 1e-9 ? 0 : r[0], Math.abs(r[1]) < 1e-9 ? 0 : r[1]]; });
    const y = (t) => res.reduce((acc, r, k) => { const e = Math.exp(poles[k][0] * t); return acc + e * (r[0] * Math.cos(poles[k][1] * t) - r[1] * Math.sin(poles[k][1] * t)); }, 0);
    const chr = N.polyRoots(den.slice()); const zeta = a !== 0 ? b / (2 * Math.sqrt(a * c)) : NaN;
    const complex = poles.some((z) => Math.abs(z[1]) > 1e-9); const unstable = poles.some((z) => z[0] > 1e-9);
    return { num, D, poles, res, y, chr, zeta, den, X, complex, unstable, lead };
  }
  const polyTex = (c, v = 's') => c.map((x, i) => { const k = c.length - 1 - i; if (Math.abs(x) < 1e-12) return ''; return (x < 0 ? '-' : '+') + (Math.abs(x) === 1 && k ? '' : fmt(Math.abs(x), 5)) + (k ? v + (k > 1 ? '^{' + k + '}' : '') : ''); }).join('').replace(/^\+/, '') || '0';
  // denominator written as factors: s(s+1)(s+2) — complex pairs stay as a quadratic
  const factTex = (R) => { const real = R.poles.filter((z) => Math.abs(z[1]) < 1e-9); const cpx = R.poles.filter((z) => z[1] > 1e-9); const lead = Math.abs(R.lead - 1) < 1e-12 ? '' : fmt(R.lead, 4);
    return lead + real.map((z) => (Math.abs(z[0]) < 1e-9 ? 's' : `(s${z[0] < 0 ? '+' : '-'}${fmt(Math.abs(z[0]), 4)})`)).join('') + cpx.map((z) => `(${polyTex([1, -2 * z[0], z[0] * z[0] + z[1] * z[1]])})`).join(''); };
  const pfTex = (R) => R.poles.map((pk, k) => { const r = R.res[k]; const isC = Math.abs(pk[1]) > 1e-9; if (isC && pk[1] < 0) return ''; if (isC) return `\\frac{${fmt(r[0], 4)}${r[1] < 0 ? '-' : '+'}${fmt(Math.abs(r[1]), 4)}j}{s-(${fmt(pk[0], 4)}+${fmt(pk[1], 4)}j)}+\\text{(its pair)}`; if (Math.abs(r[0]) < 1e-12) return ''; return `\\frac{${fmt(r[0], 5)}}{${Math.abs(pk[0]) < 1e-9 ? 's' : `s${pk[0] < 0 ? '+' : '-'}${fmt(Math.abs(pk[0]), 5)}`}}`; }).filter(Boolean).join('+').replace(/\+\\frac\{-/g, '-\\frac{') || '0';
  const yTex = (R) => R.poles.map((pk, k) => { const r = R.res[k]; if (Math.abs(pk[1]) > 1e-9) { if (pk[1] < 0) return ''; const m = 2 * Math.hypot(r[0], r[1]), ph = Math.atan2(r[1], r[0]); return `${fmt(m, 4)}e^{${co(+fmt(pk[0], 4))}t}\\cos(${co(+fmt(pk[1], 4))}t${ph < 0 ? '-' : '+'}${fmt(Math.abs(ph), 4)})`; } if (Math.abs(r[0]) < 1e-12) return ''; return Math.abs(pk[0]) < 1e-9 ? fmt(r[0], 5) : `${co(+fmt(r[0], 5))}e^{${co(+fmt(pk[0], 5))}t}`; }).filter(Boolean).join('+').replace(/\+-/g, '-') || '0';
  const odeTex = (p) => `${p.a2 ? (p.a2 === 1 ? '' : fmt(p.a2, 4)) + "y''" : ''}${p.a1 ? (p.a2 ? '+' : '') + (p.a1 === 1 ? '' : fmt(p.a1, 4)) + "y'" : ''}+${fmt(p.a0, 4)}y=${p.K === 0 ? '0' : fmt(p.K, 4) + (p.input === 'impulse' ? '\\,\\delta(t)' : '')}`.replace(/\+-/g, '-');
  const kindOf = (R) => (R.unstable ? 'grows without limit (unstable)' : R.complex ? 'rings, then settles' : 'smooth, no ringing');
  function IVPView({ p, set, pkey }) {
    const R = useMemo(() => laplaceIVP(p), [pkey]);
    const num = useMemo(() => { const inp = p.input === 'step' ? 1 : 0; const f = (t, Y) => (p.a2 !== 0 ? [Y[1], (p.K * inp - p.a1 * Y[1] - p.a0 * Y[0]) / p.a2] : [(p.K * inp - p.a0 * Y[0]) / p.a1, 0]); const Y0 = p.input === 'impulse' && p.K ? (p.a2 !== 0 ? [p.y0, p.v0 + p.K / p.a2] : [p.y0 + p.K / p.a1, 0]) : [p.y0, p.v0]; return N.odeSolve(f, 0, Y0, p.tEnd / 60, 60, 'rk4'); }, [pkey]);
    const s = useStepper(61, pkey, { ms: 90 }); const tc = (p.tEnd * s.k) / 60;
    const inTex = p.K === 0 ? '0' : p.input === 'impulse' ? fmt(p.K, 4) : `\\frac{${fmt(p.K, 4)}}{s}`;
    const icTex = p.a2 ? `${fmt(p.a2, 4)}(s^2Y-${fmt(p.y0, 4)}s-${fmt(p.v0, 4)})+${fmt(p.a1, 4)}(sY-${fmt(p.y0, 4)})+${fmt(p.a0, 4)}Y` : `${fmt(p.a1, 4)}(sY-${fmt(p.y0, 4)})+${fmt(p.a0, 4)}Y`;
    return html`<${Two} left=${html`
      <${Panel} title="The equation  a·y″ + b·y′ + c·y = K">
        <div class="grid-ctl"><${NumIn} label="a (y″)" value=${p.a2} onChange=${(v) => set({ a2: v })} /><${NumIn} label="b (y′)" value=${p.a1} onChange=${(v) => set({ a1: v })} /><${NumIn} label="c (y)" value=${p.a0} onChange=${(v) => set({ a0: v })} /><${NumIn} label="K (input size)" value=${p.K} onChange=${(v) => set({ K: v })} />
          <${NumIn} label="y(0)" value=${p.y0} onChange=${(v) => set({ y0: v })} />${p.a2 ? html`<${NumIn} label="y′(0)" value=${p.v0} onChange=${(v) => set({ v0: v })} />` : null}<${NumIn} label="t end" value=${p.tEnd} onChange=${(v) => v > 0 && set({ tEnd: v })} /></div>
        <div class="mt-2"><${Seg} value=${p.input === 'impulse' ? 'impulse' : 'step'} options=${[['step', 'Switch on (step)'], ['impulse', 'Quick kick (impulse)']]} onChange=${(v) => set({ input: v })} /></div><//>
      <${Panel} title="Solve with Laplace in 4 steps"><div class="eqs">
        <${Tex} block tex=${`\\text{1. Transform: }${icTex}=${inTex}`.replace(/-0s/g, '').replace(/-0\)/g, ')').replace(/\+-/g, '-')} />
        <${Tex} block tex=${`\\text{2. Solve for }Y:\\ Y(s)=\\frac{${polyTex(R.num)}}{${factTex(R)}}`} />
        <${Tex} block tex=${'\\text{3. Split: }Y(s)=' + pfTex(R)} />
        <${Tex} block tex=${'\\text{4. Back to time: }y(t)=' + yTex(R)} /></div><//>
      <div class="stats"><${Stat} label="poles (bottom roots)" value=${R.poles.map((z) => (Math.abs(z[1]) > 1e-9 ? `${fmt(z[0], 3)}${z[1] < 0 ? '−' : '+'}${fmt(Math.abs(z[1]), 3)}j` : fmt(z[0], 4))).join(', ')} /><${Stat} label="response" value=${kindOf(R)} tone=${R.unstable ? 'bad' : 'good'} /><${Stat} label="final value" value=${R.unstable ? '∞' : fmt(R.y(p.tEnd * 6), 5)} /></div>
      <${Callout} kind="tip" title="The poles tell the story">Real negative poles → a smooth rise or decay. Complex poles → the answer <b>rings</b> before it settles. A pole on the right (positive) → it grows and blows up.<//>
    `} right=${html`
      <${Panel} title=${'Answer y(t) — Laplace formula (line) vs computer simulation (dots)'} right=${html`<div class="stats"><${Stat} label="t" value=${fmt(tc, 4)} /><${Stat} label="y(t)" value=${fmt(R.y(tc), 6)} /></div>`}>
        <${Player} s=${s} label="time" />
        <${Plot} x=${[0, p.tEnd]} h=${320} xLabel="t" yLabel="y(t)" legend=${[{ label: 'Laplace answer', color: 'var(--s1)' }, { label: 'RK4 simulation', color: 'var(--s2)' }]}
          layers=${[{ type: 'fn', f: R.y, color: 'var(--muted)', w: 1, dash: true }, { type: 'fn', f: R.y, color: 'var(--s1)', w: 3, domain: [0, Math.max(1e-9, tc)] }, { type: 'pts', pts: num.filter((q) => q.t <= tc + 1e-9).map((q) => [q.t, q.y[0]]), color: 'var(--s2)', r: 3 }, { type: 'vline', x: tc, color: 'var(--s5)' }]} />
      <//>
      <div class="cols2">
        <${Panel} title="Poles on the s-plane"><${Plot} x=${[Math.min(-1, ...R.poles.map((z) => z[0])) * 1.3, Math.max(1, ...R.poles.map((z) => z[0])) * 1.3]} y=${[-Math.max(1, ...R.poles.map((z) => Math.abs(z[1]))) * 1.4, Math.max(1, ...R.poles.map((z) => Math.abs(z[1]))) * 1.4]} h=${230} xLabel="real part" yLabel="imaginary part"
          layers=${[{ type: 'rect', x1: -1e6, x2: 0, y1: -1e6, y2: 1e6, color: 'var(--s3)', opacity: 0.08, sw: 0 }, { type: 'pts', pts: R.poles, color: 'var(--s2)', r: 7 }]} />
          <p class="muted" style=${{ margin: '.3rem 0 0', fontSize: '.82rem' }}>Green side (left) = settles down.</p><//>
        <${Panel} title="Partial fractions"><${Table} rows=${R.poles.map((z, k) => ({ p: Math.abs(z[1]) > 1e-9 ? `${fmt(z[0], 4)} ${z[1] < 0 ? '−' : '+'} ${fmt(Math.abs(z[1]), 4)}j` : fmt(z[0], 5), r: Math.abs(R.res[k][1]) > 1e-9 ? `${fmt(R.res[k][0], 4)} ${R.res[k][1] < 0 ? '−' : '+'} ${fmt(Math.abs(R.res[k][1]), 4)}j` : fmt(R.res[k][0], 5) }))} cols=${[{ k: 'p', label: 'pole' }, { k: 'r', label: 'coefficient' }]} /><//>
      </div>`} />`;
  }
  function ivpSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Answer of a·y″ + b·y′ + c·y = K (switch-on or kick), from the Laplace method');
    S.params(2, [['a', p.a2, 'a'], ['b', p.a1, 'b'], ['c', p.a0, 'c'], ['K', p.K, 'K'], ['y(0)', p.y0, 'y0'], ["y'(0)", p.v0, 'v0'], ['input (1 = step, 0 = kick)', p.input === 'impulse' ? 0 : 1, 'step']]);
    S.label('D3', 'b² − 4ac'); S.set('E3', '=$B$4^2-4*$B$3*$B$5');
    S.label('D4', 'type'); S.out('E4', '=IF($B$3=0,"first order",IF(E3>1E-12,"two real poles: smooth",IF(E3<-1E-12,"complex poles: rings","repeated pole: smooth")))');
    S.label('D6', 'final value K/c'); S.set('E6', '=IF($B$9=1,$B$6/$B$5,0)');
    S.label('D7', "y'(0⁺)"); S.set('E7', '=$B$8+IF(AND($B$9=0,$B$3<>0),$B$6/$B$3,0)');
    S.label('D8', 'pole 1 / real part'); S.set('E8', '=IF($B$3=0,-$B$5/$B$4,IF(E3>=0,(-$B$4+SQRT(MAX(E3,0)))/(2*$B$3),-$B$4/(2*$B$3)))');
    S.label('D9', 'pole 2 / imag. part'); S.set('E9', '=IF($B$3=0,0,IF(E3>=0,(-$B$4-SQRT(MAX(E3,0)))/(2*$B$3),SQRT(-E3)/(2*$B$3)))');
    S.label('D10', 'C₁'); S.set('E10', '=IF($B$3=0,0,IF(E3>1E-12,(E7-E9*($B$7-E6))/(E8-E9),$B$7-E6))');
    S.label('D11', 'C₂'); S.set('E11', '=IF($B$3=0,0,IF(E3>1E-12,($B$7-E6)-E10,IF(E3<-1E-12,(E7-E8*E10)/E9,E7-E8*E10)))');
    S.hdr(12, 0, ['t', 'y(t)']);
    for (let i = 0; i <= 60; i++) { const r = 14 + i; S.row(r - 1, 0, [`=${(p.tEnd * i) / 60}`, `=IF($B$3=0,IF($B$9=1,$E$6,0)+($B$7+IF($B$9=0,$B$6/$B$4,0)-IF($B$9=1,$E$6,0))*EXP(-$B$5/$B$4*A${r}),$E$6+IF($E$3>1E-12,$E$10*EXP($E$8*A${r})+$E$11*EXP($E$9*A${r}),IF($E$3<-1E-12,EXP($E$8*A${r})*($E$10*COS($E$9*A${r})+$E$11*SIN($E$9*A${r})),($E$10+$E$11*A${r})*EXP($E$8*A${r}))))`]); }
    S.note('Change a, b, c, K or the starting values and the whole answer column updates. Plot columns A:B as an XY chart.');
    return S.build();
  }
  function ivpPy(p) {
    const xs = p.K === 0 ? '0' : p.input === 'impulse' ? '1' : '1/s';
    return `# Solving an ODE with the Laplace transform (SymPy)
import sympy as sp
import numpy as np
import matplotlib.pyplot as plt

t, s = sp.symbols('t s', positive=True)
a, b, c, K = [sp.nsimplify(v) for v in (${p.a2}, ${p.a1}, ${p.a0}, ${p.K})]
y0, v0 = sp.nsimplify(${p.y0}), sp.nsimplify(${p.v0})
X = ${xs}                                   # Laplace transform of the input
# step 1-2: a(s^2 Y - s y0 - v0) + b(s Y - y0) + c Y = K X   ->  solve for Y
Y = (K*X + a*(s*y0 + v0) + b*y0) / (a*s**2 + b*s + c)
print("Y(s) =", sp.factor(Y))
print("partial fractions:", sp.apart(sp.simplify(Y), s))       # step 3
y = sp.inverse_laplace_transform(Y, s, t)                     # step 4
print("y(t) =", sp.simplify(y))

tt = np.linspace(0, ${p.tEnd}, 300)
yf = sp.lambdify(t, y, 'numpy')
plt.plot(tt, np.real(yf(tt)) * np.ones_like(tt), lw=3)
plt.xlabel('t'); plt.ylabel('y(t)'); plt.grid(alpha=.3); plt.show()
`;
  }

  // ---------------------------------------------------------------- unit step, impulse & convolution
  const SIG = { step: ['step u(t)', 'IF(t>=0,1,0)', '1'], pulse: ['1-second pulse', 'IF(AND(t>=0,t<=1),1,0)', '1\\ (0\\le t\\le1)'], exp: ['decay e^{−t}', 'IF(t>=0,EXP(-t),0)', 'e^{-t}'], rc: ['RC filter echo (τ = 0.5)', 'IF(t>=0,EXP(-t/0.5)/0.5,0)', '2e^{-2t}'] };
  // known answers for the easy pairs (order does not matter)
  const CLOSED = { 'step|step': ['t', (t) => Math.max(0, t)], 'pulse|pulse': ['\\text{triangle: }t\\text{ for }0\\le t\\le1,\\ 2-t\\text{ for }1\\le t\\le2', (t) => (t < 0 ? 0 : t <= 1 ? t : t <= 2 ? 2 - t : 0)], 'exp|step': ['1-e^{-t}', (t) => (t < 0 ? 0 : 1 - Math.exp(-t))], 'pulse|step': ['t\\text{ for }t\\le1,\\ \\text{then }1', (t) => (t < 0 ? 0 : Math.min(t, 1))] };
  const closedOf = (p) => CLOSED[[p.f, p.g].sort().join('|')];
  function ConvView({ p, set, pkey }) {
    const f = NM.F.compile(SIG[p.f][1], ['t']), g = NM.F.compile(SIG[p.g][1], ['t']);
    const T1 = 5, M = 120; const ts = Array.from({ length: M + 1 }, (_, i) => -1 + ((T1 + 1) * i) / M);
    const conv = (t) => N.quad((tau) => f(tau) * g(t - tau), -0.5, Math.max(-0.5 + 1e-6, t + 0.5), 400, 'trap');
    const yc = useMemo(() => ts.map((t) => [t, conv(t)]), [pkey]);
    const s = useStepper(ts.length, pkey, { ms: 80 }); const t = ts[s.k]; const cl = closedOf(p);
    return html`<${Two} left=${html`
      <${Panel} title="Signals"><div class="grid-ctl"><${Sel} label="input f(t)" value=${p.f} options=${Object.entries(SIG).map(([k, v]) => [k, v[0]])} onChange=${(v) => set({ f: v })} /><${Sel} label="circuit echo g(t)" value=${p.g} options=${Object.entries(SIG).map(([k, v]) => [k, v[0]])} onChange=${(v) => set({ g: v })} /></div><//>
      <${Panel} title="Convolution: flip, slide, multiply, add up"><div class="eqs"><${Tex} block tex="(f*g)(t)=\\int_0^t f(\\tau)\\,g(t-\\tau)\\,d\\tau" /><${Tex} block tex="\\mathcal{L}\\{f*g\\}=F(s)\\cdot G(s)" />${cl ? html`<${Tex} block tex=${'(f*g)(t)=' + cl[0]} />` : null}</div><//>
      <${Panel} title="Two special signals"><div class="eqs"><${Tex} block tex="u(t-c)=\\begin{cases}0&t<c\\\\1&t\\ge c\\end{cases}\\ \\longleftrightarrow\\ \\frac{e^{-cs}}{s}" /><${Tex} block tex="\\delta(t)\\ (\\text{a sudden kick})\\ \\longleftrightarrow\\ 1" /></div><//>
      <${Callout} kind="tip" title="In the s-world it is easy">Convolution in time is just <b>multiplication</b> in s: Y(s) = F(s)·G(s). Example: step × step → (1/s)(1/s) = 1/s² → t.<//>
    `} right=${html`
      <${Panel} title="Flip g, slide it to t, multiply by f — the green area is the answer at t" right=${html`<div class="stats"><${Stat} label="t" value=${fmt(t, 3)} /><${Stat} label="(f*g)(t)" value=${fmt(yc[s.k][1], 4)} /></div>`}>
        <${Player} s=${s} label="t" />
        <${Plot} x=${[-1, T1]} y=${[-0.3, 2.2]} h=${260} xLabel="τ" legend=${[{ label: 'f(τ)', color: 'var(--s1)' }, { label: 'g(t − τ), flipped', color: 'var(--s2)' }, { label: 'overlap area', color: 'var(--s3)' }]}
          layers=${[{ type: 'path', pts: Array.from({ length: 300 }, (_, i) => { const tau = -1 + ((T1 + 1) * i) / 299; return [tau, f(tau) * g(t - tau)]; }), color: 'var(--s3)', fillTo: 0, w: 1 }, { type: 'fn', f, color: 'var(--s1)', w: 2.5, n: 600 }, { type: 'fn', f: (tau) => g(t - tau), color: 'var(--s2)', w: 2.5, n: 600 }, { type: 'vline', x: t, color: 'var(--muted)', label: 't' }]} />
        <${Plot} x=${[-1, T1]} h=${200} xLabel="t" yLabel="(f*g)(t)" layers=${[{ type: 'path', pts: yc, color: 'var(--muted)', w: 1, dash: true }, { type: 'path', pts: yc.slice(0, s.k + 1), color: 'var(--s4)', w: 3 }, { type: 'pts', pts: [yc[s.k]], color: 'var(--s4)', r: 6 }]} />
      <//>`} />`;
  }
  function convSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Convolution y(t) = Σ f(τ)·g(t−τ)·Δ (rectangle rule, one SUMPRODUCT per row)');
    S.params(2, [['Δ', 0.05, 'd']]);
    S.hdr(4, 0, ['t', 'f(t)', 'y(t) = Δ·Σ f(τ)g(t−τ)']);
    const n = 100; const fxl = SIG[p.f][1], gxl = SIG[p.g][1];
    for (let i = 0; i <= n; i++) {
      const r = 6 + i; const tauR = `$A$6:A${r}`;
      const gArr = NM.F.toExcel(gxl.replace(/AND\(([^)]*)\)/g, (m, inner) => '(' + inner.split(',').map((q) => '(' + q + ')').join('*') + ')'), { t: `(A${r}-${tauR})` });
      S.row(r - 1, 0, [i === 0 ? 0 : `=A${r - 1}+$B$3`, '=' + NM.F.toExcel(fxl, { t: `A${r}` }), `=$B$3*SUMPRODUCT(B$6:B${r},${gArr})`]);
    }
    S.note('Each row adds up f(τ)·g(t − τ) for all earlier τ — that sum is the overlap area. A smaller Δ gives a smoother answer.');
    return S.build();
  }
  function convPy(p) {
    const toNp = (e) => NM.F.toPython(e.replace(/AND\(([^)]*)\)/g, (m, inner) => '(' + inner.split(',').map((q) => '(' + q + ')').join('*') + ')'), { t: 't' });
    return `# Convolution of an input with a circuit's echo (impulse response)
import numpy as np
import matplotlib.pyplot as plt

dt = 0.005
t = np.arange(0, 5, dt)
f = ${toNp(SIG[p.f][1])} * np.ones_like(t)
g = ${toNp(SIG[p.g][1])} * np.ones_like(t)
y = np.convolve(f, g)[:len(t)] * dt       # flip, slide, multiply, add up
for tk in (0.5, 1, 2):
    print(f"(f*g)({tk}) = {y[int(round(tk/dt))]:.4f}")
plt.plot(t, f, label='f(t)'); plt.plot(t, g, label='g(t)'); plt.plot(t, y, lw=3, label='(f*g)(t)')
plt.legend(); plt.grid(alpha=.3); plt.xlabel('t'); plt.show()
`;
  }

  NM.w10 = { laplaceIVP, TT, fact, co, sa, pa, factTex, pfTex, yTex, polyTex, odeTex, kindOf, SIG, closedOf, rocOf };
  NM.addWeek({
    week: 10, clo: 'CLO 4', title: 'The Laplace Transform',
    outcome: 'Use a Laplace table to turn ODEs into algebra, solve them with partial fractions, and apply this to RC and RLC circuits.',
    lab: 'Lab Activity 8 — Laplace Transform Solutions of RC and RLC Circuits (SymPy, scipy.signal)',
    lessons: [
      { id: 'ltable', title: 'The Laplace Table & Shift Rules', short: 'Transform table', blurb: 'Look up F(s) in a short table; shift rules for e^{at} and delays.', defaults: { fn: 'exp', a: -2, w: 2, n: 2, shift: 0, s: 1 },
        presets: [{ id: 'one', label: 'f(t) = 1 at s = 2', params: { fn: 'one', shift: 0, s: 2 } }, { id: 'exp', label: 'f(t) = e^{−2t} at s = 1', params: { fn: 'exp', a: -2, shift: 0, s: 1 } }, { id: 'tn', label: 'f(t) = t² at s = 2', params: { fn: 'tn', n: 2, shift: 0, s: 2 } }, { id: 'sin', label: 'f(t) = sin 2t at s = 2', params: { fn: 'sin', w: 2, shift: 0, s: 2 } }, { id: 'esin', label: 'Shift rule: e^{−t} sin 2t at s = 1', params: { fn: 'esin', a: -1, w: 2, shift: 0, s: 1 } }, { id: 'step', label: 'Delay rule: switch on at t = 2', params: { fn: 'one', shift: 2, s: 1 } }, { id: 'roc', label: 'e^{2t} at s = 1 (no answer!)', params: { fn: 'exp', a: 2, shift: 0, s: 1 } }],
        View: TableView, sheet: tableSheet, python: tablePy },
      { id: 'livp', title: 'Solving ODEs with Laplace & Partial Fractions', short: 'Laplace IVPs', blurb: 'Transform, solve for Y(s), split into simple fractions, read y(t) from the table — RC and RLC circuits.', defaults: { a2: 0, a1: 1, a0: 2, K: 4, y0: 0, v0: 0, input: 'step', w: 1, tEnd: 3 },
        presets: [{ id: 'first', label: "y′ + 2y = 4,  y(0) = 0", params: { a2: 0, a1: 1, a0: 2, K: 4, y0: 0, v0: 0, input: 'step', tEnd: 3 } }, { id: 'rc', label: 'RC charging: v′ + 2v = 20 (10 V, RC = 0.5 s)', params: { a2: 0, a1: 1, a0: 2, K: 20, y0: 0, v0: 0, input: 'step', tEnd: 3 } }, { id: 'free', label: "y″ + 3y′ + 2y = 0,  y(0) = 1, y′(0) = 0", params: { a2: 1, a1: 3, a0: 2, K: 0, y0: 1, v0: 0, input: 'step', tEnd: 6 } }, { id: 'step2', label: 'y″ + 5y′ + 6y = 12 (switch on)', params: { a2: 1, a1: 5, a0: 6, K: 12, y0: 0, v0: 0, input: 'step', tEnd: 4 } }, { id: 'ring', label: 'RLC that rings: y″ + 2y′ + 5y = 5', params: { a2: 1, a1: 2, a0: 5, K: 5, y0: 0, v0: 0, input: 'step', tEnd: 6 } }],
        View: IVPView, sheet: ivpSheet, python: ivpPy },
      { id: 'conv', title: 'Unit Step, Impulse & Convolution', short: 'Convolution', blurb: 'Flip, slide, multiply, add up — and why it is just F(s)·G(s).', defaults: { f: 'pulse', g: 'pulse' },
        presets: [{ id: 'ss', label: 'Step * step = ramp t', params: { f: 'step', g: 'step' } }, { id: 'pp', label: 'Pulse * pulse = triangle', params: { f: 'pulse', g: 'pulse' } }, { id: 'step', label: 'Step * e^{−t} = 1 − e^{−t}', params: { f: 'step', g: 'exp' } }, { id: 'rc', label: 'Pulse into an RC filter', params: { f: 'pulse', g: 'rc' } }],
        View: ConvView, sheet: convSheet, python: convPy },
    ],
  });
})();