/* Week 10 — The Laplace Transform (CLO 4) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, FnIn, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const C = N.C;

  // ---------------------------------------------------------------- transform table
  const TT = {
    one: { label: '1 (unit step)', f: () => 1, F: (s) => 1 / s, ft: '1', Ft: '\\frac1s', xl: '1', sp: 'sp.Integer(1)', roc: 0 },
    tn: { label: 'tⁿ', f: (t, p) => t ** p.n, F: (s, p) => fact(p.n) / s ** (p.n + 1), ft: 't^{n}', Ft: '\\frac{n!}{s^{n+1}}', xl: 't^{n}', sp: 't**{n}', roc: 0 },
    exp: { label: 'e^{at}', f: (t, p) => Math.exp(p.a * t), F: (s, p) => 1 / (s - p.a), ft: 'e^{at}', Ft: '\\frac1{s-a}', xl: 'EXP({a}*t)', sp: 'sp.exp({a}*t)', roc: (p) => p.a },
    sin: { label: 'sin ωt', f: (t, p) => Math.sin(p.w * t), F: (s, p) => p.w / (s * s + p.w * p.w), ft: '\\sin\\omega t', Ft: '\\frac{\\omega}{s^2+\\omega^2}', xl: 'SIN({w}*t)', sp: 'sp.sin({w}*t)', roc: 0 },
    cos: { label: 'cos ωt', f: (t, p) => Math.cos(p.w * t), F: (s, p) => s / (s * s + p.w * p.w), ft: '\\cos\\omega t', Ft: '\\frac{s}{s^2+\\omega^2}', xl: 'COS({w}*t)', sp: 'sp.cos({w}*t)', roc: 0 },
    esin: { label: 'e^{at} sin ωt', f: (t, p) => Math.exp(p.a * t) * Math.sin(p.w * t), F: (s, p) => p.w / ((s - p.a) ** 2 + p.w ** 2), ft: 'e^{at}\\sin\\omega t', Ft: '\\frac{\\omega}{(s-a)^2+\\omega^2}', xl: 'EXP({a}*t)*SIN({w}*t)', sp: 'sp.exp({a}*t)*sp.sin({w}*t)', roc: (p) => p.a },
    ecos: { label: 'e^{at} cos ωt', f: (t, p) => Math.exp(p.a * t) * Math.cos(p.w * t), F: (s, p) => (s - p.a) / ((s - p.a) ** 2 + p.w ** 2), ft: 'e^{at}\\cos\\omega t', Ft: '\\frac{s-a}{(s-a)^2+\\omega^2}', xl: 'EXP({a}*t)*COS({w}*t)', sp: 'sp.exp({a}*t)*sp.cos({w}*t)', roc: (p) => p.a },
    texp: { label: 't e^{at}', f: (t, p) => t * Math.exp(p.a * t), F: (s, p) => 1 / (s - p.a) ** 2, ft: 'te^{at}', Ft: '\\frac1{(s-a)^2}', xl: 't*EXP({a}*t)', sp: 't*sp.exp({a}*t)', roc: (p) => p.a },
    sinh: { label: 'sinh ωt', f: (t, p) => Math.sinh(p.w * t), F: (s, p) => p.w / (s * s - p.w * p.w), ft: '\\sinh\\omega t', Ft: '\\frac{\\omega}{s^2-\\omega^2}', xl: 'SINH({w}*t)', sp: 'sp.sinh({w}*t)', roc: (p) => Math.abs(p.w) },
  };
  function fact(n) { let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; }
  const sub = (str, p) => str.replace(/\{a\}/g, p.a).replace(/\{w\}/g, p.w).replace(/\{n\}/g, p.n);
  function TableView({ p, set, pkey }) {
    const E = TT[p.fn]; const c = p.shift;
    const f = (t) => (t >= c ? E.f(t - c, p) : 0);
    const Fs = Math.exp(-c * p.s) * E.F(p.s, p);
    const roc = typeof E.roc === 'function' ? E.roc(p) : E.roc; const valid = p.s > roc;
    const Tmax = Math.max(12, c + 30 / Math.max(0.2, p.s - roc));
    const Ts = useMemo(() => Array.from({ length: 41 }, (_, i) => (Tmax * i) / 40), [pkey]);
    const partial = (T) => (T <= 0 ? 0 : N.quad((t) => Math.exp(-p.s * t) * f(t), 0, T, 400, 'simp13'));
    const s = useStepper(Ts.length, pkey, { ms: 200 }); const T = Ts[s.k]; const IT = partial(T);
    const view = Math.min(Tmax, Math.max(8, c + 8));
    return html`<${Two} left=${html`
      <${Panel} title="Pick f(t)"><${Sel} label="Function" value=${p.fn} options=${Object.entries(TT).map(([k, v]) => [k, v.label])} onChange=${(v) => set({ fn: v })} />
        <div class="grid-ctl mt-2"><${NumIn} label="a" value=${p.a} onChange=${(v) => set({ a: v })} /><${NumIn} label="ω" value=${p.w} onChange=${(v) => set({ w: v })} /><${NumIn} label="n" value=${p.n} onChange=${(v) => v >= 0 && set({ n: Math.round(v) })} />
          <${NumIn} label="delay c (2nd shift)" value=${p.shift} onChange=${(v) => v >= 0 && set({ shift: v })} /><${NumIn} label="evaluate at s =" value=${p.s} onChange=${(v) => set({ s: v })} /></div><//>
      <${Panel} title="Transform pair"><div class="eqs">
        <${Tex} block tex="\\mathcal{L}\\{f(t)\\}=F(s)=\\int_0^\\infty e^{-st}f(t)\\,dt" />
        <${Tex} block tex=${(c ? `${E.ft.replace(/t/g, '(t-c)')}\\,u(t-c)` : E.ft) + '\\ \\longleftrightarrow\\ ' + (c ? 'e^{-cs}' : '') + E.Ft} />
        <${Tex} block tex=${`F(${p.s})=${fmt(Fs, 8)}`} /></div>
        <div class="stats"><${Stat} label="∫₀ᵀ e^{-st}f dt" value=${fmt(IT, 8)} /><${Stat} label="T" value=${fmt(T, 3)} /><${Stat} label="formula F(s)" value=${fmt(Fs, 8)} tone=${valid && Math.abs(IT - Fs) < 1e-4 * (1 + Math.abs(Fs)) ? 'good' : ''} /></div><//>
      ${!valid ? html`<${Callout} kind="bad" title="Outside the region of convergence">The integral only converges for s ${'>'} ${fmt(roc, 4)}; here e^{−st}f(t) does not decay, so F(s) at this s is meaningless.<//>` : null}
      <${Callout} kind="def" title="Key properties"><${Tex} tex="\\mathcal{L}\\{e^{at}f\\}=F(s-a)" /> (1st shift) · <${Tex} tex="\\mathcal{L}\\{f(t-c)u(t-c)\\}=e^{-cs}F(s)" /> (2nd shift) · <${Tex} tex="\\mathcal{L}\\{f'\\}=sF-f(0)" /> · <${Tex} tex="\\mathcal{L}\\{\\int_0^tf\\}=F/s" /> · <${Tex} tex="\\mathcal{L}\\{\\delta(t-c)\\}=e^{-cs}" /><//>
    `} right=${html`
      <${Panel} title="Numerical check: the area under e^{−st} f(t) up to T approaches F(s)">
        <${Player} s=${s} label="T" />
        <${Plot} x=${[0, Math.min(Tmax, Math.max(view, T * 1.05))]} h=${290} xLabel="t" legend=${[{ label: 'f(t)', color: 'var(--s1)' }, { label: 'e^{−st} f(t)', color: 'var(--s2)' }]}
          layers=${[{ type: 'path', pts: Array.from({ length: 200 }, (_, i) => { const t = (T * i) / 199; return [t, Math.exp(-p.s * t) * f(t)]; }), color: 'var(--s2)', fillTo: 0, w: 2 }, { type: 'fn', f, color: 'var(--s1)', w: 2.5, noAuto: true }, { type: 'fn', f: (t) => Math.exp(-p.s * t) * f(t), color: 'var(--s2)', w: 2 }, { type: 'vline', x: T, color: 'var(--muted)', label: 'T' }]} />
      <//>
      <${Panel} title="Partial integral vs T"><${Plot} x=${[0, Tmax]} h=${220} xLabel="T" yLabel="∫₀ᵀ" layers=${[{ type: 'hline', y: Fs, color: 'var(--s3)', label: 'F(s)' }, { type: 'path', pts: Ts.slice(0, s.k + 1).map((t) => [t, partial(t)]), color: 'var(--s2)', w: 2.5 }, { type: 'pts', pts: [[T, IT]], color: 'var(--s2)', r: 6 }]} /><//>`} />`;
  }
  function tableSheet(p) {
    const E = TT[p.fn]; const S = new SheetBuilder(); S.title_('A1', 'Numerical Laplace transform by Simpson’s rule: F(s) ≈ ∫₀ᵀ e^{−st} f(t) dt');
    const R = S.params(2, [['s', p.s, 's'], ['T (upper limit)', 40, 'T'], ['n (even)', 200, 'n'], ['h', '=B4/B5', 'h'], ['a', p.a, 'a'], ['ω', p.w, 'w'], ['delay c', p.shift, 'c']]);
    const fx = sub(E.xl, { a: '$B$7', w: '$B$8', n: p.n }).replace(/\bt\b/g, `(A{r}-$B$9)`);
    S.hdr(10, 0, ['t', 'f(t)', 'e^(−st)', 'weight', 'w·e^(−st)·f']);
    for (let i = 0; i <= 200; i++) { const r = 12 + i; S.row(r - 1, 0, [i === 0 ? 0 : `=A${r - 1}+$B$6`, `=IF(A${r}>=$B$9,${fx.replace(/\{r\}/g, r)},0)`, `=EXP(-$B$3*A${r})`, i === 0 || i === 200 ? 1 : i % 2 ? 4 : 2, `=D${r}*C${r}*B${r}`]); }
    S.label('D3', 'numerical F(s)'); S.out('E3', '=$B$6/3*SUM(E12:E212)');
    S.label('D4', 'formula F(s)'); S.out('E4', '=EXP(-$B$9*$B$3)*' + sub({ one: '1/s', tn: `FACT(${p.n})/s^(${p.n}+1)`, exp: '1/(s-{a})', sin: '{w}/(s^2+{w}^2)', cos: 's/(s^2+{w}^2)', esin: '{w}/((s-{a})^2+{w}^2)', ecos: '(s-{a})/((s-{a})^2+{w}^2)', texp: '1/(s-{a})^2', sinh: '{w}/(s^2-{w}^2)' }[p.fn], { a: '$B$7', w: '$B$8', n: p.n }).replace(/\bs\b/g, '$B$3'));
    S.note('The table samples e^(−st)f(t) on [0, T] and applies Simpson 1/3 weights (1-4-2-…-4-1). Increase T if the integrand has not decayed.');
    return S.build();
  }
  function tablePy(p) {
    const E = TT[p.fn];
    return `# Laplace transform with SymPy + numerical verification with SciPy
import sympy as sp
import numpy as np
from scipy import integrate

t, s = sp.symbols('t s', positive=True)
a, w, c = sp.Rational(${p.a}).limit_denominator(1000), sp.Rational(${p.w}).limit_denominator(1000), sp.Rational(${p.shift}).limit_denominator(1000)
f = ${sub(E.sp, { a: 'a', w: 'w', n: p.n })}
F = sp.laplace_transform(f, t, s, noconds=True)
print("f(t) =", f)
print("F(s) =", sp.simplify(F))
Fshift = sp.exp(-c*s) * F                       # second shifting theorem: f(t-c)u(t-c)
print("with delay c =", c, ": F(s) =", Fshift)
print("inverse check:", sp.simplify(sp.inverse_laplace_transform(F, s, t)))

s0 = ${p.s}
fnum = sp.lambdify(t, f, 'numpy')
num, _ = integrate.quad(lambda tt: np.exp(-s0*tt) * fnum(tt - float(c)) * (tt >= float(c)), 0, np.inf, limit=400)
print(f"\\nnumerical integral at s = {s0}: {num:.10f}")
print(f"formula               at s = {s0}: {float(Fshift.subs(s, s0)):.10f}")
`;
  }

  // ---------------------------------------------------------------- IVP by Laplace (2nd order)
  // a y'' + b y' + c y = K·input,  input: step | impulse | ramp | sin
  function laplaceIVP(p) {
    const a = p.a2, b = p.a1, c = p.a0; const den = a !== 0 ? [a, b, c] : [b, c];
    // Y(s) = [K X(s) + a(s y0 + y0') + b y0] / den  ; X(s) = num_x / den_x
    const X = { step: [[1], [1, 0]], impulse: [[1], [1]], ramp: [[1], [1, 0, 0]], sin: [[p.w], [1, 0, p.w * p.w]] }[p.input];
    const ic = a !== 0 ? [a * p.y0, a * p.v0 + b * p.y0] : [b * p.y0];
    // total numerator = K*Xn*1 + ic*Xd ; total den = den*Xd
    const numA = N.polyMul([p.K], X[0]), numB = N.polyMul(ic, X[1]);
    const L = Math.max(numA.length, numB.length); const num = Array.from({ length: L }, (_, i) => (numA[numA.length - L + i] || 0) + (numB[numB.length - L + i] || 0));
    const D = N.polyMul(den, X[1]);
    let poles = N.polyRoots(D.slice());
    // separate repeated poles slightly (numerical residue trick)
    poles = poles.map((z, i) => { for (let j = 0; j < i; j++) if (C.abs(C.sub(z, poles[j])) < 1e-6) return [z[0] * (1 + 1e-7) - 1e-7, z[1]]; return z; });
    const lead = D[0];
    const res = poles.map((pk, k) => { let d = [lead, 0]; poles.forEach((pj, j) => { if (j !== k) d = C.mul(d, C.sub(pk, pj)); }); return C.div(N.polyEvalC(num, pk), d); });
    const y = (t) => res.reduce((acc, r, k) => { const e = Math.exp(poles[k][0] * t); return acc + e * (r[0] * Math.cos(poles[k][1] * t) - r[1] * Math.sin(poles[k][1] * t)); }, 0);
    const chr = N.polyRoots(den.slice()); const zeta = a !== 0 ? b / (2 * Math.sqrt(a * c)) : NaN; const wn = a !== 0 ? Math.sqrt(c / a) : NaN;
    return { num, D, poles, res, y, chr, zeta, wn, den, X };
  }
  const polyTex = (c, v = 's') => c.map((x, i) => { const k = c.length - 1 - i; if (Math.abs(x) < 1e-12) return ''; return (x < 0 ? '-' : '+') + (Math.abs(x) === 1 && k ? '' : fmt(Math.abs(x), 5)) + (k ? v + (k > 1 ? '^{' + k + '}' : '') : ''); }).join('').replace(/^\+/, '') || '0';
  function IVPView({ p, set, pkey }) {
    const R = useMemo(() => laplaceIVP(p), [pkey]);
    const num = useMemo(() => { const f = (t, Y) => (p.a2 !== 0 ? [Y[1], (p.K * inp(t) - p.a1 * Y[1] - p.a0 * Y[0]) / p.a2] : [(p.K * inp(t) - p.a0 * Y[0]) / p.a1, 0]); const inp = (t) => (p.input === 'step' ? 1 : p.input === 'ramp' ? t : p.input === 'sin' ? Math.sin(p.w * t) : 0); const y0 = [p.y0 + 0, p.input === 'impulse' && p.a2 !== 0 ? p.v0 + p.K / p.a2 : p.v0]; const Y0 = p.input === 'impulse' && p.a2 === 0 ? [p.y0 + p.K / p.a1, 0] : y0; const h = p.tEnd / 60; return N.odeSolve(f, 0, Y0, h, 60, 'rk4'); }, [pkey]);
    const s = useStepper(61, pkey, { ms: 90 }); const tc = (p.tEnd * s.k) / 60;
    const kind = p.a2 === 0 ? 'first order' : R.zeta > 1 + 1e-9 ? 'overdamped' : Math.abs(R.zeta - 1) < 1e-9 ? 'critically damped' : R.zeta > 0 ? 'underdamped' : R.zeta === 0 ? 'undamped' : 'unstable';
    const pfTex = R.poles.map((pk, k) => { const r = R.res[k]; const isC = Math.abs(pk[1]) > 1e-9; if (isC && pk[1] < 0) return ''; return isC ? `\\frac{${fmt(r[0], 4)}${r[1] < 0 ? '-' : '+'}${fmt(Math.abs(r[1]), 4)}j}{s-(${fmt(pk[0], 4)}${pk[1] < 0 ? '-' : '+'}${fmt(Math.abs(pk[1]), 4)}j)}+\\text{c.c.}` : `\\frac{${fmt(r[0], 5)}}{s${pk[0] <= 0 ? '+' : '-'}${fmt(Math.abs(pk[0]), 5)}}`; }).filter(Boolean).join('+').replace(/\+-/g, '-');
    const yTex = R.poles.map((pk, k) => { const r = R.res[k]; if (Math.abs(pk[1]) > 1e-9) { if (pk[1] < 0) return ''; const m = 2 * Math.hypot(r[0], r[1]), ph = Math.atan2(r[1], r[0]); return `${fmt(m, 4)}e^{${fmt(pk[0], 4)}t}\\cos(${fmt(pk[1], 4)}t${ph < 0 ? '-' : '+'}${fmt(Math.abs(ph), 4)})`; } return Math.abs(pk[0]) < 1e-9 ? fmt(r[0], 5) : `${fmt(r[0], 5)}e^{${fmt(pk[0], 4)}t}`; }).filter(Boolean).join('+').replace(/\+-/g, '-');
    const inTex = { step: '\\frac1s', impulse: '1', ramp: '\\frac1{s^2}', sin: `\\frac{${p.w}}{s^2+${fmt(p.w * p.w, 4)}}` }[p.input];
    return html`<${Two} left=${html`
      <${Panel} title="ODE  a·y″ + b·y′ + c·y = K·input">
        <div class="grid-ctl"><${NumIn} label="a (y″)" value=${p.a2} onChange=${(v) => set({ a2: v })} /><${NumIn} label="b (y′)" value=${p.a1} onChange=${(v) => set({ a1: v })} /><${NumIn} label="c (y)" value=${p.a0} onChange=${(v) => set({ a0: v })} /><${NumIn} label="K (gain)" value=${p.K} onChange=${(v) => set({ K: v })} />
          <${NumIn} label="y(0)" value=${p.y0} onChange=${(v) => set({ y0: v })} /><${NumIn} label="y′(0)" value=${p.v0} onChange=${(v) => set({ v0: v })} /><${NumIn} label="t end" value=${p.tEnd} onChange=${(v) => v > 0 && set({ tEnd: v })} />${p.input === 'sin' ? html`<${NumIn} label="ω (input)" value=${p.w} onChange=${(v) => set({ w: v })} />` : null}</div>
        <div class="mt-2"><${Seg} value=${p.input} options=${[['step', 'Step u(t)'], ['impulse', 'Impulse δ(t)'], ['ramp', 'Ramp t'], ['sin', 'sin ωt']]} onChange=${(v) => set({ input: v })} /></div>
        ${p.circuit ? html`<div class="mt-2"><${Slider} label="R (Ω) — series RLC: b = R" value=${p.a1} min=${0} max=${Math.max(10, p.a1 * 3)} step=${0.05} onChange=${(v) => set({ a1: v })} dp=${2} /></div>` : null}<//>
      <${Panel} title="Solution by Laplace transform"><div class="eqs">
        <${Tex} block tex=${`(${polyTex(R.den)})Y(s)-\\text{IC terms}=${fmt(p.K, 4)}\\cdot${inTex}`} />
        <${Tex} block tex=${`Y(s)=\\frac{${polyTex(R.num)}}{${polyTex(R.D)}}`} />
        <${Tex} block tex=${'Y(s)=' + (pfTex || '0')} />
        <${Tex} block tex=${'y(t)=' + (yTex || '0')} /></div><//>
      <div class="stats"><${Stat} label="response" value=${kind} tone=${kind === 'unstable' ? 'bad' : 'good'} />${p.a2 !== 0 ? html`<${Stat} label="ζ = b/(2√(ac))" value=${fmt(R.zeta, 4)} /><${Stat} label="ωn = √(c/a)" value=${fmt(R.wn, 4)} />` : html`<${Stat} label="τ = b/c" value=${fmt(p.a1 / p.a0, 4)} />`}<${Stat} label="transfer fn H(s)" value=${'K / (' + R.den.map((v) => fmt(v, 3)).join(', ') + ')'} /></div>
      ${p.circuit ? html`<${Callout} kind="eng" title="Series RLC (charge q, step V)">L q″ + R q′ + q/C = V. Overdamped when R ${'>'} 2√(L/C) — slow, no overshoot; underdamped below — ringing. Here 2√(L/C) = ${fmt(2 * Math.sqrt(p.a2 / p.a0), 4)} Ω.<//>` : null}
    `} right=${html`
      <${Panel} title=${'Response y(t) — exact (Laplace) vs RK4 dots'} right=${html`<div class="stats"><${Stat} label="t" value=${fmt(tc, 4)} /><${Stat} label="y(t)" value=${fmt(R.y(tc), 7)} /></div>`}>
        <${Player} s=${s} label="time" />
        <${Plot} x=${[0, p.tEnd]} h=${320} xLabel="t" yLabel="y(t)" legend=${[{ label: 'Laplace solution', color: 'var(--s1)' }, { label: 'RK4 (numerical)', color: 'var(--s2)' }]}
          layers=${[{ type: 'fn', f: R.y, color: 'var(--muted)', w: 1, dash: true }, { type: 'fn', f: R.y, color: 'var(--s1)', w: 3, domain: [0, Math.max(1e-9, tc)] }, { type: 'pts', pts: num.filter((q) => q.t <= tc + 1e-9).map((q) => [q.t, q.y[0]]), color: 'var(--s2)', r: 3 }, { type: 'vline', x: tc, color: 'var(--s5)' }]} />
      <//>
      <div class="cols2">
        <${Panel} title="Poles in the s-plane (● system, ○ input)"><${Plot} x=${[Math.min(-1, ...R.poles.map((z) => z[0])) * 1.3, Math.max(1, ...R.poles.map((z) => z[0])) * 1.3]} y=${[-Math.max(1, ...R.poles.map((z) => Math.abs(z[1]))) * 1.4, Math.max(1, ...R.poles.map((z) => Math.abs(z[1]))) * 1.4]} h=${240} xLabel="σ" yLabel="jω"
          layers=${[{ type: 'rect', x1: -1e6, x2: 0, y1: -1e6, y2: 1e6, color: 'var(--s3)', opacity: 0.08, sw: 0 }, { type: 'pts', pts: R.chr, color: 'var(--s2)', r: 7 }, { type: 'pts', pts: R.poles.filter((z) => !R.chr.some((q) => C.abs(C.sub(q, z)) < 1e-5)), color: 'var(--s4)', r: 7, hollow: true }]} /><//>
        <${Panel} title="Partial-fraction residues"><${Table} rows=${R.poles.map((z, k) => ({ p: Math.abs(z[1]) > 1e-9 ? `${fmt(z[0], 5)} ${z[1] < 0 ? '−' : '+'} ${fmt(Math.abs(z[1]), 5)}j` : fmt(z[0], 6), r: Math.abs(R.res[k][1]) > 1e-9 ? `${fmt(R.res[k][0], 5)} ${R.res[k][1] < 0 ? '−' : '+'} ${fmt(Math.abs(R.res[k][1]), 5)}j` : fmt(R.res[k][0], 6) }))} cols=${[{ k: 'p', label: 'pole pₖ' }, { k: 'r', label: 'residue rₖ' }]} /><//>
      </div>`} />`;
  }
  function ivpSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Closed-form step/impulse response of a·y″ + b·y′ + c·y = K·u(t) (from Laplace)');
    const R = S.params(2, [['a', p.a2, 'a'], ['b', p.a1, 'b'], ['c', p.a0, 'c'], ['K', p.K, 'K'], ['y(0)', p.y0, 'y0'], ["y'(0)", p.v0, 'v0'], ['input (1=step, 0=impulse)', p.input === 'impulse' ? 0 : 1, 'step']]);
    S.label('D3', 'discriminant b²−4ac'); S.set('E3', '=$B$4^2-4*$B$3*$B$5');
    S.label('D4', 'ζ = b/(2√(ac))'); S.set('E4', '=$B$4/(2*SQRT($B$3*$B$5))');
    S.label('D5', 'case'); S.out('E5', '=IF(E3>1E-12,"overdamped",IF(E3<-1E-12,"underdamped","critical"))');
    S.label('D6', 'y_ss = K/c (step)'); S.set('E6', '=IF($B$9=1,$B$6/$B$5,0)');
    S.label('D7', "y'(0⁺) (impulse adds K/a)"); S.set('E7', '=$B$8+IF($B$9=0,$B$6/$B$3,0)');
    S.label('D8', 's₁ / σ'); S.set('E8', '=IF(E3>=0,(-$B$4+SQRT(MAX(E3,0)))/(2*$B$3),-$B$4/(2*$B$3))');
    S.label('D9', 's₂ / ωd'); S.set('E9', '=IF(E3>=0,(-$B$4-SQRT(MAX(E3,0)))/(2*$B$3),SQRT(-E3)/(2*$B$3))');
    S.label('D10', 'C₁'); S.set('E10', '=IF(E3>1E-12,(E7-E9*($B$7-E6))/(E8-E9),$B$7-E6)');
    S.label('D11', 'C₂'); S.set('E11', '=IF(E3>1E-12,($B$7-E6)-E10,IF(E3<-1E-12,(E7-E8*E10)/E9,E7-E8*E10))');
    S.hdr(12, 0, ['t', 'y(t) closed form']);
    for (let i = 0; i <= 60; i++) { const r = 14 + i; S.row(r - 1, 0, [`=${(p.tEnd * i) / 60}`, `=IF($B$3=0,$E$6+($B$7-$E$6)*EXP(-$B$5/$B$4*A${r}),$E$6+IF($E$3>1E-12,$E$10*EXP($E$8*A${r})+$E$11*EXP($E$9*A${r}),IF($E$3<-1E-12,EXP($E$8*A${r})*($E$10*COS($E$9*A${r})+$E$11*SIN($E$9*A${r})),($E$10+$E$11*A${r})*EXP($E$8*A${r}))))`]); }
    S.note('All three damping cases are handled by IF on the discriminant — the textbook formulas you get after partial fractions + inverse Laplace.');
    S.note('Supports step and impulse inputs with any initial conditions; a = 0 gives the first-order (RC) response y = y_ss + (y₀ − y_ss)e^(−ct/b). Plot columns A:B as an XY chart.');
    return S.build();
  }
  function ivpPy(p) {
    const xs = { step: '1/s', impulse: '1', ramp: '1/s**2', sin: `${p.w}/(s**2 + ${p.w}**2)` }[p.input];
    return `# Solving an IVP with the Laplace transform (SymPy) and checking with scipy.signal
import sympy as sp
import numpy as np
from scipy import signal
import matplotlib.pyplot as plt

t, s = sp.symbols('t s', positive=True)
a, b, c, K = [sp.nsimplify(v) for v in (${p.a2}, ${p.a1}, ${p.a0}, ${p.K})]
y0, v0 = sp.nsimplify(${p.y0}), sp.nsimplify(${p.v0})
X = ${xs}                                       # Laplace transform of the input
# a(s^2 Y - s y0 - v0) + b(s Y - y0) + c Y = K X
Y = (K*X + a*(s*y0 + v0) + b*y0) / (a*s**2 + b*s + c)
print("Y(s) =", sp.simplify(Y))
print("partial fractions:", sp.apart(sp.simplify(Y), s))
y = sp.inverse_laplace_transform(Y, s, t)
print("y(t) =", sp.simplify(y))

# transfer function H(s) = K / (a s^2 + b s + c) and its ${p.input} response (zero ICs)
H = signal.TransferFunction([float(K)], [float(a), float(b), float(c)] if float(a) != 0 else [float(b), float(c)])
print("poles of H(s):", H.poles)
tt = np.linspace(0, ${p.tEnd}, 400)
yf = sp.lambdify(t, y, 'numpy')
plt.plot(tt, np.real(yf(tt)) * np.ones_like(tt), lw=3, label='Laplace solution (with ICs)')
${p.input === 'step' ? "_, ys = signal.step(H, T=tt)\nplt.plot(tt, ys, '--', label='scipy.signal.step (zero ICs)')" : p.input === 'impulse' ? "_, ys = signal.impulse(H, T=tt)\nplt.plot(tt, ys, '--', label='scipy.signal.impulse (zero ICs)')" : `u = ${p.input === 'ramp' ? 'tt' : `np.sin(${p.w}*tt)`}\n_, ys, _ = signal.lsim(H, u, tt)\nplt.plot(tt, ys, '--', label='scipy.signal.lsim (zero ICs)')`}
plt.xlabel('t'); plt.ylabel('y(t)'); plt.legend(); plt.grid(alpha=.3); plt.show()
`;
  }

  // ---------------------------------------------------------------- convolution
  const SIG = { step: ['u(t)', 'IF(t>=0,1,0)'], pulse: ['rect 0≤t≤1', 'IF(AND(t>=0,t<=1),1,0)'], exp: ['e^{−t}u(t)', 'IF(t>=0,EXP(-t),0)'], rc: ['RC impulse resp. (τ=0.5)', 'IF(t>=0,EXP(-t/0.5)/0.5,0)'], tri: ['triangle', 'IF(AND(t>=0,t<=2),1-ABS(t-1),0)'], sin: ['sin(πt) burst', 'IF(AND(t>=0,t<=2),SIN(PI()*t),0)'] };
  function ConvView({ p, set, pkey }) {
    const f = NM.F.compile(SIG[p.f][1], ['t']), g = NM.F.compile(SIG[p.g][1], ['t']);
    const T1 = 6, M = 120; const ts = Array.from({ length: M + 1 }, (_, i) => -1 + ((T1 + 1) * i) / M);
    const conv = (t) => N.quad((tau) => f(tau) * g(t - tau), -0.5, Math.max(-0.5 + 1e-6, t + 0.5), 400, 'trap');
    const yc = useMemo(() => ts.map((t) => [t, conv(t)]), [pkey]);
    const s = useStepper(ts.length, pkey, { ms: 80 }); const t = ts[s.k];
    return html`<${Two} left=${html`
      <${Panel} title="Signals"><div class="grid-ctl"><${Sel} label="input f(t)" value=${p.f} options=${Object.entries(SIG).map(([k, v]) => [k, v[0]])} onChange=${(v) => set({ f: v })} /><${Sel} label="impulse response g(t)" value=${p.g} options=${Object.entries(SIG).map(([k, v]) => [k, v[0]])} onChange=${(v) => set({ g: v })} /></div><//>
      <${Panel} title="Convolution theorem"><div class="eqs"><${Tex} block tex="(f*g)(t)=\\int_0^t f(\\tau)\\,g(t-\\tau)\\,d\\tau" /><${Tex} block tex="\\mathcal{L}\\{f*g\\}=F(s)\\,G(s)" />
        <${Tex} block tex="u(t-c)=\\begin{cases}0&t<c\\\\1&t\\ge c\\end{cases},\\quad \\int\\delta(t-c)\\phi(t)dt=\\phi(c)" /></div><//>
      <${Callout} kind="eng" title="System view">An LTI circuit’s output is its input convolved with its impulse response. Flip g, slide it to t, multiply, integrate — the shaded area is y(t).<//>
    `} right=${html`
      <${Panel} title="Flip, shift, multiply, integrate" right=${html`<div class="stats"><${Stat} label="t" value=${fmt(t, 3)} /><${Stat} label="(f*g)(t)" value=${fmt(yc[s.k][1], 5)} /></div>`}>
        <${Player} s=${s} label="t" />
        <${Plot} x=${[-1, T1]} y=${[-0.3, 2.2]} h=${260} xLabel="τ" legend=${[{ label: 'f(τ)', color: 'var(--s1)' }, { label: 'g(t − τ)', color: 'var(--s2)' }, { label: 'product area', color: 'var(--s3)' }]}
          layers=${[{ type: 'path', pts: Array.from({ length: 300 }, (_, i) => { const tau = -1 + ((T1 + 1) * i) / 299; return [tau, f(tau) * g(t - tau)]; }), color: 'var(--s3)', fillTo: 0, w: 1 }, { type: 'fn', f, color: 'var(--s1)', w: 2.5, n: 600 }, { type: 'fn', f: (tau) => g(t - tau), color: 'var(--s2)', w: 2.5, n: 600 }, { type: 'vline', x: t, color: 'var(--muted)', label: 't' }]} />
        <${Plot} x=${[-1, T1]} h=${200} xLabel="t" yLabel="(f*g)(t)" layers=${[{ type: 'path', pts: yc, color: 'var(--muted)', w: 1, dash: true }, { type: 'path', pts: yc.slice(0, s.k + 1), color: 'var(--s4)', w: 3 }, { type: 'pts', pts: [yc[s.k]], color: 'var(--s4)', r: 6 }]} />
      <//>`} />`;
  }
  function convSheet(p) {
    const S = new SheetBuilder(); S.title_('A1', 'Numerical convolution y(t) = ∫ f(τ) g(t−τ) dτ (rectangle rule, one SUMPRODUCT per row)');
    S.params(2, [['Δ', 0.05, 'd']]);
    S.hdr(4, 0, ['t', 'f(t)', 'y(t) = Δ·Σ f(τ)g(t−τ)']);
    const n = 120; const fxl = SIG[p.f][1], gxl = SIG[p.g][1];
    for (let i = 0; i <= n; i++) {
      const r = 6 + i; const tauR = `$A$6:A${r}`;
      const gArr = NM.F.toExcel(gxl.replace(/AND\(([^)]*)\)/g, (m, inner) => '(' + inner.split(',').map((q) => '(' + q + ')').join('*') + ')'), { t: `(A${r}-${tauR})` });
      S.row(r - 1, 0, [i === 0 ? 0 : `=A${r - 1}+$B$3`, '=' + NM.F.toExcel(fxl, { t: `A${r}` }), `=$B$3*SUMPRODUCT(B$6:B${r},${gArr})`]);
    }
    S.note('Column C uses array arithmetic inside SUMPRODUCT (works in Excel 365; in older Excel confirm with Ctrl+Shift+Enter). AND() is written as a product of conditions so it works element-wise.');
    return S.build();
  }
  function convPy(p) {
    const toNp = (e) => NM.F.toPython(e.replace(/AND\(([^)]*)\)/g, (m, inner) => '(' + inner.split(',').map((q) => '(' + q + ')').join('*') + ')'), { t: 't' });
    return `# Convolution of an input with an impulse response
import numpy as np
import matplotlib.pyplot as plt

dt = 0.005
t = np.arange(0, 6, dt)
f = ${toNp(SIG[p.f][1])} * np.ones_like(t)
g = ${toNp(SIG[p.g][1])} * np.ones_like(t)
y = np.convolve(f, g)[:len(t)] * dt              # discrete approximation of the integral
for tk in (0.5, 1, 2, 3):
    print(f"(f*g)({tk}) = {y[int(tk/dt)]:.5f}")
plt.plot(t, f, label='f(t)'); plt.plot(t, g, label='g(t)'); plt.plot(t, y, lw=3, label='(f*g)(t)')
plt.legend(); plt.grid(alpha=.3); plt.xlabel('t'); plt.show()
`;
  }

  NM.w10 = { laplaceIVP, TT };
  NM.addWeek({
    week: 10, clo: 'CLO 4', title: 'The Laplace Transform',
    outcome: 'Solve linear ODEs and IVPs using the Laplace transform; RC/RLC circuits and transfer functions.',
    lab: 'Lab Activity 8 — Laplace Transform Solutions of RC and RLC Circuits (SymPy, scipy.signal)',
    lessons: [
      { id: 'ltable', title: 'Transforms & Shifting Theorems', short: 'Transform table', blurb: 'Pick f(t), see F(s), and verify numerically that ∫₀^∞ e^{−st}f(t)dt converges to it.', defaults: { fn: 'esin', a: -0.5, w: 2, n: 2, shift: 0, s: 1 },
        presets: [{ id: 'esin', label: 'e^{−0.5t} sin 2t', params: { fn: 'esin', a: -0.5, w: 2, shift: 0, s: 1 } }, { id: 'tn', label: 't² at s = 2', params: { fn: 'tn', n: 2, shift: 0, s: 2 } }, { id: 'step', label: 'Delayed step u(t − 2)', params: { fn: 'one', shift: 2, s: 0.8 } }, { id: 'roc', label: 'e^{2t} with s = 1 (diverges!)', params: { fn: 'exp', a: 2, shift: 0, s: 1 } }],
        View: TableView, sheet: tableSheet, python: tablePy },
      { id: 'livp', title: 'Partial Fractions & IVPs (RC / RLC)', short: 'Laplace IVPs', blurb: 'Transform, partial fractions, invert — and compare with RK4. Damping cases, poles and transfer functions.', defaults: { a2: 1, a1: 2, a0: 5, K: 5, y0: 0, v0: 0, input: 'step', w: 1, tEnd: 8, circuit: false },
        presets: [{ id: 'rlc', label: 'Series RLC step (L=1 H, C=0.25 F)', params: { a2: 1, a1: 1, a0: 4, K: 4, y0: 0, v0: 0, input: 'step', tEnd: 10, circuit: true } }, { id: 'rc', label: 'RC charging (1st order, τ = 0.5 s)', params: { a2: 0, a1: 0.5, a0: 1, K: 5, y0: 0, v0: 0, input: 'step', tEnd: 3, circuit: false } }, { id: 'ic', label: "y″ + 3y′ + 2y = 0, y(0)=1, y′(0)=0", params: { a2: 1, a1: 3, a0: 2, K: 0, y0: 1, v0: 0, input: 'step', tEnd: 6, circuit: false } }, { id: 'msd', label: 'Mass-spring-damper impulse', params: { a2: 1, a1: 0.6, a0: 9, K: 1, y0: 0, v0: 0, input: 'impulse', tEnd: 12, circuit: false } }, { id: 'res', label: 'Resonance: y″ + 4y = sin 2t', params: { a2: 1, a1: 0, a0: 4, K: 1, y0: 0, v0: 0, input: 'sin', w: 2, tEnd: 20, circuit: false } }, { id: 'crit', label: 'Critically damped', params: { a2: 1, a1: 4, a0: 4, K: 4, y0: 0, v0: 0, input: 'step', tEnd: 5, circuit: false } }],
        View: IVPView, sheet: ivpSheet, python: ivpPy },
      { id: 'conv', title: 'Unit Step, Delta & Convolution', short: 'Convolution', blurb: 'Animated flip-and-slide convolution; the convolution theorem L{f*g} = F·G.', defaults: { f: 'pulse', g: 'rc' },
        presets: [{ id: 'rc', label: 'Pulse into RC circuit', params: { f: 'pulse', g: 'rc' } }, { id: 'pp', label: 'Pulse * pulse = triangle', params: { f: 'pulse', g: 'pulse' } }, { id: 'step', label: 'Step * e^{−t} = 1 − e^{−t}', params: { f: 'step', g: 'exp' } }, { id: 'tri', label: 'sin burst * RC', params: { f: 'sin', g: 'rc' } }],
        View: ConvView, sheet: convSheet, python: convPy },
    ],
  });
})();
