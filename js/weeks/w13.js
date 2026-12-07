/* Week 13 — Fourier Series & Transforms, DFT/FFT (CLO 4) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, Check, Table, useStepper, Player, Plot } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const PI = Math.PI;

  // waveforms on one period [-T/2, T/2), amplitude A
  const WAVES = {
    square: { label: 'Square wave', f: (t, T, A) => (((t % T) + T) % T < T / 2 ? A : -A), tex: 'f(t)=\\frac{4A}{\\pi}\\sum_{n\\ odd}\\frac{\\sin n\\omega_0t}{n}', xl: (t, T, A) => `IF(MOD(${t},${T})<${T}/2,${A},-${A})`, sym: 'odd → only bₙ' },
    saw: { label: 'Sawtooth', f: (t, T, A) => { const u = ((((t + T / 2) % T) + T) % T) / T; return A * (2 * u - 1); }, tex: 'f(t)=\\frac{2A}{\\pi}\\sum_{n=1}^{\\infty}\\frac{(-1)^{n+1}}{n}\\sin n\\omega_0t', xl: (t, T, A) => `${A}*(2*MOD(${t}+${T}/2,${T})/${T}-1)`, sym: 'odd → only bₙ' },
    tri: { label: 'Triangle', f: (t, T, A) => { const u = ((t % T) + T) % T / T; return A * (1 - 4 * Math.abs(u - 0.5)) * -1; }, tex: 'f(t)=-\\frac{8A}{\\pi^2}\\sum_{n\\ odd}\\frac{\\cos n\\omega_0t}{n^2}', xl: (t, T, A) => `-${A}*(1-4*ABS(MOD(${t},${T})/${T}-0.5))`, sym: 'even → only aₙ (a₀ = 0)' },
    half: { label: 'Half-wave rectified sine', f: (t, T, A) => Math.max(0, A * Math.sin((2 * PI * t) / T)), tex: 'f(t)=\\frac A\\pi+\\frac A2\\sin\\omega_0t-\\frac{2A}{\\pi}\\sum_{n\\ even}\\frac{\\cos n\\omega_0t}{n^2-1}', xl: (t, T, A) => `MAX(0,${A}*SIN(2*PI()*${t}/${T}))`, sym: 'neither — has DC' },
    full: { label: 'Full-wave rectified sine', f: (t, T, A) => Math.abs(A * Math.sin((PI * t) / (T / 2) / 2 * 2 / 2 * 2)) , tex: 'f(t)=\\frac{2A}\\pi-\\frac{4A}{\\pi}\\sum_{n=1}^\\infty\\frac{\\cos 2n\\omega_1 t}{4n^2-1}', xl: (t, T, A) => `ABS(${A}*SIN(2*PI()*${t}/${T}))`, sym: 'even, DC = 2A/π' },
    pulse: { label: 'Pulse train (duty d)', f: (t, T, A, d) => (Math.abs((((t + T / 2) % T) + T) % T - T / 2) < (d * T) / 2 ? A : 0), tex: 'a_n=\\frac{2Ad}{1}\\,\\frac{\\sin(n\\pi d)}{n\\pi d}', xl: (t, T, A, d) => `IF(ABS(MOD(${t}+${T}/2,${T})-${T}/2)<${d}*${T}/2,${A},0)`, sym: 'even (centered) → aₙ, sinc envelope' },
  };
  WAVES.full.f = (t, T, A) => Math.abs(A * Math.sin((2 * PI * t) / T));
  function coeffs(w, T, A, d, K) { // numeric Fourier coefficients by composite Simpson over one period
    const f = (t) => WAVES[w].f(t, T, A, d); const M = 2000; const a = [], b = [];
    for (let n = 0; n <= K; n++) { a.push((2 / T) * N.quad((t) => f(t) * Math.cos((2 * PI * n * t) / T), -T / 2, T / 2, M, 'simp13')); b.push(n ? (2 / T) * N.quad((t) => f(t) * Math.sin((2 * PI * n * t) / T), -T / 2, T / 2, M, 'simp13') : 0); }
    return { a: a.map((v) => (Math.abs(v) < 1e-9 ? 0 : v)), b: b.map((v) => (Math.abs(v) < 1e-9 ? 0 : v)) };
  }
  function SeriesView({ p, set, pkey }) {
    const W = WAVES[p.wave]; const T = p.T, A = p.A;
    const C = useMemo(() => coeffs(p.wave, T, A, p.duty, 60), [p.wave, T, A, p.duty]);
    const s = useStepper(p.Nmax, pkey, { ms: 450 }); const Nn = s.k + 1;
    const S = (t, K) => C.a[0] / 2 + Array.from({ length: K }, (_, i) => i + 1).reduce((acc, n) => acc + C.a[n] * Math.cos((2 * PI * n * t) / T) + C.b[n] * Math.sin((2 * PI * n * t) / T), 0);
    const f = (t) => W.f(t, T, A, p.duty);
    const peak = useMemo(() => { let m = -Infinity; for (let i = 0; i <= 2000; i++) { const t = -T / 2 + (T * i) / 2000; m = Math.max(m, S(t, Nn)); } return m; }, [pkey, Nn]);
    const fmax = Math.max(...Array.from({ length: 200 }, (_, i) => f(-T / 2 + (T * i) / 199)));
    const fmin = Math.min(...Array.from({ length: 200 }, (_, i) => f(-T / 2 + (T * i) / 199)));
    const over = ((peak - fmax) / (fmax - fmin)) * 100;
    const mags = Array.from({ length: 30 }, (_, i) => i + 1).map((n) => [n, Math.hypot(C.a[n], C.b[n])]);
    // epicycles at time cursor
    const t0 = p.tc;
    return html`<${Two} left=${html`
      <${Panel} title="Periodic signal"><${Sel} label="Waveform" value=${p.wave} options=${Object.entries(WAVES).map(([k, v]) => [k, v.label])} onChange=${(v) => set({ wave: v })} />
        <div class="grid-ctl mt-2"><${NumIn} label="period T" value=${T} onChange=${(v) => v > 0 && set({ T: v })} /><${NumIn} label="amplitude A" value=${A} onChange=${(v) => set({ A: v })} />${p.wave === 'pulse' ? html`<${NumIn} label="duty d" value=${p.duty} onChange=${(v) => v > 0 && v < 1 && set({ duty: v })} />` : null}
          <${Slider} label="max harmonics" value=${p.Nmax} min=${5} max=${60} step=${1} dp=${0} onChange=${(v) => set({ Nmax: v })} /></div><//>
      <${Panel} title="Euler formulas"><div class="eqs"><${Tex} block tex="f(t)=\\frac{a_0}{2}+\\sum_{n=1}^{\\infty}\\left(a_n\\cos n\\omega_0t+b_n\\sin n\\omega_0t\\right),\\ \\omega_0=\\frac{2\\pi}{T}" />
        <${Tex} block tex="a_n=\\frac2T\\int_{-T/2}^{T/2}f(t)\\cos n\\omega_0t\\,dt,\\quad b_n=\\frac2T\\int_{-T/2}^{T/2}f(t)\\sin n\\omega_0t\\,dt" />
        <${Tex} block tex="c_n=\\tfrac12(a_n-jb_n),\\quad f(t)=\\sum_{n=-\\infty}^{\\infty}c_ne^{jn\\omega_0t}" />
        <${Tex} block tex=${W.tex} /></div>
        <div class="stats"><${Stat} label="symmetry" value=${W.sym} /><${Stat} label="a₀/2 (DC)" value=${fmt(C.a[0] / 2, 5)} /></div><//>
      <${Callout} kind="warn" title="Gibbs phenomenon">Near a jump the partial sums overshoot by ≈ 9 % of the jump no matter how many terms you add — the overshoot just gets narrower. Current overshoot: <b>${fmt(over, 3)} %</b>.<//>
      <${Callout} kind="eng" title="Harmonic analysis">A square clock signal contains only odd harmonics falling as 1/n — the source of EMI at 3f, 5f, 7f… Low-pass filtering a square wave leaves mostly the fundamental sine.<//>
    `} right=${html`
      <${Panel} title=${'Partial sum with N = ' + Nn + ' harmonics'} right=${html`<div class="stats"><${Stat} label="N" value=${Nn} /><${Stat} label="peak" value=${fmt(peak, 5)} /><${Stat} label="overshoot %" value=${fmt(over, 3)} tone=${over > 5 ? 'warn' : ''} /></div>`}>
        <${Player} s=${s} label="N" />
        <${Plot} x=${[-T, T]} h=${310} xLabel="t" yLabel="f(t)" legend=${[{ label: 'f(t)', color: 'var(--muted)' }, { label: 'S_N(t)', color: 'var(--s2)' }, { label: 'newest harmonic', color: 'var(--s3)' }]}
          layers=${[{ type: 'fn', f, color: 'var(--muted)', w: 2, n: 800 }, { type: 'fn', f: (t) => C.a[Nn] * Math.cos((2 * PI * Nn * t) / T) + C.b[Nn] * Math.sin((2 * PI * Nn * t) / T), color: 'var(--s3)', w: 1.3, n: 800, noAuto: true }, { type: 'fn', f: (t) => S(t, Nn), color: 'var(--s2)', w: 2.8, n: 1200 }]} />
      <//>
      <div class="cols2">
        <${Panel} title="Line spectrum |cₙ| ∝ √(aₙ² + bₙ²)"><${Plot} x=${[0, 31]} y=${[0, Math.max(...mags.map((q) => q[1]), 1e-9) * 1.15]} h=${230} xLabel="harmonic n" yLabel="amplitude" layers=${[{ type: 'stem', pts: mags, color: 'var(--muted)' }, { type: 'stem', pts: mags.slice(0, Nn), color: 'var(--s1)' }]} /><//>
        <${Panel} title="Coefficients (numerical integration)"><${Table} hi=${Nn} maxH=${230} rows=${C.a.slice(0, 21).map((a, n) => ({ n, a, b: C.b[n], m: Math.hypot(a, C.b[n]) }))} cols=${[{ k: 'n', label: 'n' }, { k: 'a', label: 'aₙ', dp: 6 }, { k: 'b', label: 'bₙ', dp: 6 }, { k: 'm', label: 'magnitude', dp: 6 }]} /><//>
      </div>`} />`;
  }
  function seriesSheet(p) {
    const S = new SheetBuilder(); const W = WAVES[p.wave]; S.title_('A1', `Fourier coefficients of a ${W.label.toLowerCase()} by the trapezoidal rule (M samples per period)`);
    S.params(2, [['T', p.T, 'T'], ['A', p.A, 'A'], ['duty d', p.duty, 'd'], ['M samples', 64, 'M'], ['Δt = T/M', '=B3/B6', 'dt'], ['N terms in sum', 9, 'N']]);
    const M = 64; S.hdr(9, 0, ['k', 't', 'f(t)']);
    for (let k = 0; k < M; k++) { const r = 11 + k; S.row(r - 1, 0, [k, `=-$B$3/2+A${r}*$B$7`, '=' + W.xl(`B${r}`, '$B$3', '$B$4', '$B$5')]); }
    const t = `$B$11:$B$${10 + M}`, f = `$C$11:$C$${10 + M}`;
    S.hdr(9, 4, ['n', 'aₙ', 'bₙ', '|cₙ|·2']);
    for (let n = 0; n <= 15; n++) { const r = 11 + n; S.row(r - 1, 4, [n, `=2/$B$6*SUMPRODUCT(${f},COS(2*PI()*E${r}*${t}/$B$3))`, `=2/$B$6*SUMPRODUCT(${f},SIN(2*PI()*E${r}*${t}/$B$3))`, `=SQRT(F${r}^2+G${r}^2)`]); }
    S.hdr(9, 9, ['t', `S_N(t)`]);
    for (let k = 0; k <= 40; k++) { const r = 11 + k; S.row(r - 1, 9, [`=-$B$3+${k}*2*$B$3/40`, `=$F$11/2+SUMPRODUCT(($E$12:$E$26<=$B$8)*($F$12:$F$26*COS(2*PI()*$E$12:$E$26*J${r}/$B$3)+$G$12:$G$26*SIN(2*PI()*$E$12:$E$26*J${r}/$B$3)))`]); }
    S.note('For periodic signals the trapezoidal rule over one full period is spectrally accurate — that is exactly why the DFT works.');
    S.note('Change N (yellow) to add harmonics to the partial sum in columns J:K and chart it.');
    return S.build();
  }
  function seriesPy(p) {
    return `# Fourier series: coefficients by numerical integration, partial sums & Gibbs phenomenon
import numpy as np
from scipy import integrate, signal
import matplotlib.pyplot as plt

T, A, d = ${p.T}, ${p.A}, ${p.duty}
w0 = 2*np.pi/T
def f(t):
    t = np.asarray(t, dtype=float)
    ${{ square: 'return A*signal.square(w0*t)', saw: 'return A*signal.sawtooth(w0*(t + T/2))', tri: 'return -A*(1 - 4*np.abs(np.mod(t, T)/T - 0.5))', half: 'return np.maximum(0, A*np.sin(w0*t))', full: 'return np.abs(A*np.sin(w0*t))', pulse: 'return np.where(np.abs(np.mod(t + T/2, T) - T/2) < d*T/2, A, 0.0)' }[p.wave]}

N = ${p.Nmax}
a = [2/T*integrate.quad(lambda t: f(t)*np.cos(n*w0*t), -T/2, T/2, limit=200)[0] for n in range(N + 1)]
b = [2/T*integrate.quad(lambda t: f(t)*np.sin(n*w0*t), -T/2, T/2, limit=200)[0] for n in range(N + 1)]
print(" n        a_n         b_n")
for n in range(min(N, 10) + 1):
    print(f"{n:2d} {a[n]:11.6f} {b[n]:11.6f}")

t = np.linspace(-T, T, 4000)
def S(K): return a[0]/2 + sum(a[n]*np.cos(n*w0*t) + b[n]*np.sin(n*w0*t) for n in range(1, K + 1))
plt.plot(t, f(t), 'k', lw=1, label='f(t)')
for K in (1, 3, 9, N):
    plt.plot(t, S(K), label=f'N = {K}')
jump = f(t).max() - f(t).min()
print(f"\\nGibbs overshoot with N = {N}: {(S(N).max() - f(t).max())/jump*100:.2f} % of the jump")
plt.legend(); plt.grid(alpha=.3); plt.title('Fourier partial sums'); plt.show()
`;
  }

  // ---------------------------------------------------------------- DFT / FFT
  function DFTView({ p, set, pkey }) {
    const Nn = p.N, fs = p.fs; const rand = N.seededRandom(3);
    const comps = [[p.f1, p.A1], [p.f2, p.A2], [p.f3, p.A3]].filter((c) => c[1]);
    const sig = (t) => p.dc + comps.reduce((acc, [fq, A]) => acc + A * Math.sin(2 * PI * fq * t), 0);
    const x = useMemo(() => Array.from({ length: Nn }, (_, n) => sig(n / fs) + p.noise * N.gaussNoise(rand)), [pkey]);
    const X = useMemo(() => N.dft(x), [pkey]); const mag = X[0].map((re, k) => Math.hypot(re, X[1][k]));
    const half = Math.floor(Nn / 2); const df = fs / Nn;
    const single = mag.slice(0, half + 1).map((m, k) => [k * df, (k === 0 || k === Nn / 2 ? 1 : 2) * m / Nn]);
    const s = useStepper(half + 1, pkey, { ms: 220 }); const kk = s.k;
    const probe = (t) => Math.cos(2 * PI * kk * df * t);
    // filtering
    const Xf = [X[0].map((v, k) => (Math.min(k, Nn - k) * df <= p.fc ? v : 0)), X[1].map((v, k) => (Math.min(k, Nn - k) * df <= p.fc ? v : 0))];
    const xf = N.dft(Xf, true)[0];
    const alias = comps.map(([fq]) => { const fa = Math.abs(fq - Math.round(fq / fs) * fs); return [fq, fa]; });
    const T = Nn / fs;
    return html`<${Two} left=${html`
      <${Panel} title="Signal builder: x(t) = DC + Σ Aᵢ sin(2π fᵢ t) + noise">
        <div class="grid-ctl">${[1, 2, 3].map((i) => html`<${React.Fragment} key=${i}><${NumIn} label=${'f' + i + ' (Hz)'} value=${p['f' + i]} onChange=${(v) => set({ ['f' + i]: v })} /><${NumIn} label=${'A' + i} value=${p['A' + i]} onChange=${(v) => set({ ['A' + i]: v })} /><//>`)}
          <${NumIn} label="DC" value=${p.dc} onChange=${(v) => set({ dc: v })} /><${NumIn} label="noise σ" value=${p.noise} onChange=${(v) => v >= 0 && set({ noise: v })} /></div>
        <div class="grid-ctl mt-2"><${NumIn} label="sampling rate fs (Hz)" value=${fs} onChange=${(v) => v > 0 && set({ fs: v })} /><${Sel} label="N samples" value=${Nn} options=${[16, 32, 64, 128, 256, 512, 1024].map((v) => [v, String(v)])} onChange=${(v) => set({ N: +v })} /></div><//>
      <div class="stats"><${Stat} label="Δf = fs/N" value=${fmt(df, 4) + ' Hz'} /><${Stat} label="Nyquist fs/2" value=${fmt(fs / 2, 4) + ' Hz'} /><${Stat} label="record T = N/fs" value=${fmt(T, 4) + ' s'} /><${Stat} label="FFT cost" value=${(Nn & (Nn - 1)) === 0 ? 'N log₂N = ' + Nn * Math.log2(Nn) : 'N² = ' + Nn * Nn} /></div>
      ${alias.some(([fq, fa]) => fq > fs / 2) ? html`<${Callout} kind="bad" title="Aliasing!">${alias.filter(([fq]) => fq > fs / 2).map(([fq, fa]) => html`<div key=${fq}>${fq} Hz is above Nyquist (${fs / 2} Hz) and appears at <b>${fmt(fa, 4)} Hz</b>.</div>`)} Sample at least twice the highest frequency, and use an anti-aliasing filter before the ADC.<//>` : null}
      <${Panel} title="DFT"><div class="eqs"><${Tex} block tex="X_k=\\sum_{n=0}^{N-1}x_ne^{-j2\\pi kn/N},\\quad f_k=k\\frac{f_s}{N}" /><${Tex} block tex="|X_k|=\\sqrt{\\Big(\\sum x_n\\cos\\tfrac{2\\pi kn}N\\Big)^2+\\Big(\\sum x_n\\sin\\tfrac{2\\pi kn}N\\Big)^2}" /></div><//>
      <${Panel} title="Simple frequency-domain low-pass filter"><${Slider} label="cutoff fc (Hz)" value=${p.fc} min=${0} max=${fs / 2} step=${fs / 200} onChange=${(v) => set({ fc: v })} dp=${2} /><p class="muted" style=${{ fontSize: '.84rem' }}>Zero every bin above fc, inverse FFT — removes noise and high harmonics.</p><//>
    `} right=${html`
      <${Panel} title=${'Correlating the samples with bin k = ' + kk + ' (' + fmt(kk * df, 4) + ' Hz) probe'} right=${html`<div class="stats"><${Stat} label="|X_k| (single-sided)" value=${fmt(single[kk][1], 5)} /></div>`}>
        <${Player} s=${s} label="bin k" />
        <${Plot} x=${[0, T]} h=${230} xLabel="t (s)" legend=${[{ label: 'x(t) samples', color: 'var(--s1)' }, { label: 'cos probe at f_k', color: 'var(--s5)' }]}
          layers=${[{ type: 'fn', f: sig, color: 'var(--muted)', w: 1, n: 1500, dash: true, noAuto: true }, { type: 'fn', f: (t) => probe(t) * Math.max(...x.map(Math.abs)), color: 'var(--s5)', w: 1.4, n: 1500, noAuto: true }, { type: 'stem', pts: x.map((v, n) => [n / fs, v]), color: 'var(--s1)', w: 1.2, dot: Nn <= 128 }]} />
      <//>
      <${Panel} title="Single-sided magnitude spectrum"><${Plot} x=${[0, fs / 2]} y=${[0, Math.max(...single.map((q) => q[1])) * 1.15 + 1e-9]} h=${230} xLabel="frequency (Hz)" yLabel="amplitude"
        layers=${[{ type: 'stem', pts: single, color: 'var(--muted)', w: 1.6, dot: Nn <= 128 }, { type: 'stem', pts: single.slice(0, kk + 1), color: 'var(--s2)', w: 2.2, dot: Nn <= 128 }, { type: 'vline', x: p.fc, color: 'var(--s3)', label: 'fc' }, ...comps.map(([fq]) => ({ type: 'vline', x: fq <= fs / 2 ? fq : NaN, color: 'var(--s4)', dash: '2 4' }))]} /><//>
      <${Panel} title="Filtered vs original"><${Plot} x=${[0, T]} h=${210} xLabel="t (s)" legend=${[{ label: 'original', color: 'var(--s1)' }, { label: 'low-pass filtered', color: 'var(--s3)' }]} layers=${[{ type: 'path', pts: x.map((v, n) => [n / fs, v]), color: 'var(--s1)', w: 1.2 }, { type: 'path', pts: xf.map((v, n) => [n / fs, v]), color: 'var(--s3)', w: 2.6 }]} /><//>`} />`;
  }
  function dftSheet(p) {
    const Nn = 16; const S = new SheetBuilder(); S.title_('A1', 'DFT of 16 samples with SUMPRODUCT — X_k = Σ xₙ e^(−j2πkn/N)');
    S.params(2, [['fs (Hz)', p.fs > 64 ? 16 : p.fs, 'fs'], ['f1 (Hz)', Math.min(p.f1, 7), 'f1'], ['A1', p.A1, 'A1'], ['f2 (Hz)', Math.min(p.f2, 7), 'f2'], ['A2', p.A2, 'A2'], ['DC', p.dc, 'dc']]);
    S.hdr(9, 0, ['n', 'tₙ = n/fs', 'xₙ']);
    for (let n = 0; n < Nn; n++) { const r = 11 + n; S.row(r - 1, 0, [n, `=A${r}/$B$3`, `=$B$8+$B$5*SIN(2*PI()*$B$4*B${r})+$B$7*SIN(2*PI()*$B$6*B${r})`]); }
    const xr = `$C$11:$C$${10 + Nn}`, nr = `$A$11:$A$${10 + Nn}`;
    S.hdr(9, 4, ['k', 'f_k (Hz)', 'Re X_k', 'Im X_k', '|X_k|', 'amplitude (single-sided)']);
    for (let k = 0; k < Nn; k++) { const r = 11 + k; S.row(r - 1, 4, [k, `=E${r}*$B$3/${Nn}`, `=SUMPRODUCT(${xr},COS(2*PI()*E${r}*${nr}/${Nn}))`, `=-SUMPRODUCT(${xr},SIN(2*PI()*E${r}*${nr}/${Nn}))`, `=SQRT(G${r}^2+H${r}^2)`, k <= Nn / 2 ? `=IF(OR(E${r}=0,E${r}=${Nn / 2}),1,2)*I${r}/${Nn}` : '']); }
    S.note('With N = 16 and fs = 16 Hz the bins are 1 Hz apart. Set f1 = 10 Hz (above Nyquist = 8 Hz) to watch it alias to 6 Hz.');
    S.note('Excel also has Data Analysis ▸ Fourier Analysis (radix-2 FFT, outputs complex text) — this sheet shows what it computes.');
    return S.build();
  }
  function dftPy(p) {
    return `# DFT/FFT spectrum, frequency resolution, aliasing and a simple low-pass filter
import numpy as np
import matplotlib.pyplot as plt

fs, N = ${p.fs}, ${p.N}
t = np.arange(N) / fs
rng = np.random.default_rng(3)
x = ${p.dc} + ${p.A1}*np.sin(2*np.pi*${p.f1}*t) + ${p.A2}*np.sin(2*np.pi*${p.f2}*t) + ${p.A3}*np.sin(2*np.pi*${p.f3}*t) + ${p.noise}*rng.standard_normal(N)

X = np.fft.fft(x)
f = np.fft.fftfreq(N, 1/fs)
amp = np.abs(X[:N//2 + 1]) / N; amp[1:-1] *= 2          # single-sided amplitude
fpos = np.abs(f[:N//2 + 1])
print(f"frequency resolution df = fs/N = {fs/N:.4g} Hz, Nyquist = {fs/2:g} Hz")
for i in np.argsort(amp)[::-1][:4]:
    print(f"  peak at {fpos[i]:8.3f} Hz, amplitude {amp[i]:.4f}")
for f0 in (${p.f1}, ${p.f2}, ${p.f3}):
    if f0 > fs/2:
        print(f"  {f0} Hz aliases to {abs(f0 - round(f0/fs)*fs):g} Hz")

# naive O(N^2) DFT for verification
n = np.arange(N); Xd = np.array([np.sum(x*np.exp(-2j*np.pi*k*n/N)) for k in range(N)])
print("max |FFT - DFT| =", np.max(np.abs(X - Xd)))

fc = ${p.fc}
Xf = X.copy(); Xf[np.abs(f) > fc] = 0
xf = np.real(np.fft.ifft(Xf))
fig, ax = plt.subplots(2, 1, figsize=(10, 6))
ax[0].stem(fpos, amp); ax[0].set_xlabel('Hz'); ax[0].set_title('single-sided spectrum')
ax[1].plot(t, x, label='original'); ax[1].plot(t, xf, lw=2, label=f'low-pass fc={fc} Hz'); ax[1].legend(); ax[1].set_xlabel('t (s)')
plt.tight_layout(); plt.show()
`;
  }

  NM.w13 = { coeffs, WAVES };
  NM.addWeek({
    week: 13, clo: 'CLO 4', title: 'Fourier Series & Transforms (DFT/FFT)',
    outcome: 'Represent periodic functions using Fourier series, and compute the frequency content of sampled signals using the DFT.',
    lab: 'Lab Activity 11 — Spectrum Analysis of Audio and Sensor Signals; Project Progress Check',
    lessons: [
      { id: 'fseries', title: 'Fourier Series & Gibbs Phenomenon', short: 'Fourier series', blurb: 'Add harmonics one at a time; even/odd symmetry, the line spectrum and the 9 % Gibbs overshoot.', defaults: { wave: 'square', T: 2 * PI, A: 1, duty: 0.25, Nmax: 25, tc: 0 },
        presets: [{ id: 'sq', label: 'Square wave (clock signal)', params: { wave: 'square', T: 2 * PI, A: 1 } }, { id: 'saw', label: 'Sawtooth', params: { wave: 'saw', T: 2 * PI, A: 1 } }, { id: 'tri', label: 'Triangle (fast convergence)', params: { wave: 'tri', T: 2 * PI, A: 1 } }, { id: 'half', label: 'Half-wave rectifier output', params: { wave: 'half', T: 2 * PI, A: 1 } }, { id: 'full', label: 'Full-wave rectifier output', params: { wave: 'full', T: 2 * PI, A: 1 } }, { id: 'pwm', label: 'PWM pulse train, duty 25 %', params: { wave: 'pulse', T: 1, A: 1, duty: 0.25 } }],
        View: SeriesView, sheet: seriesSheet, python: seriesPy },
      { id: 'dft', title: 'DFT, FFT, Aliasing & Filtering', short: 'DFT / FFT', blurb: 'Sample a signal, sweep the DFT bin by bin, read the spectrum, watch aliasing and filter in the frequency domain.', defaults: { f1: 50, A1: 1, f2: 120, A2: 0.5, f3: 0, A3: 0, dc: 0, noise: 0, fs: 1000, N: 256, fc: 500 },
        presets: [{ id: 'two', label: '50 Hz + 120 Hz tones', params: { f1: 50, A1: 1, f2: 120, A2: 0.5, f3: 0, A3: 0, dc: 0, noise: 0, fs: 1000, N: 256, fc: 500 } }, { id: 'noisy', label: 'Noisy sensor + low-pass', params: { f1: 5, A1: 1, f2: 0, A2: 0, f3: 0, A3: 0, dc: 2, noise: 0.6, fs: 200, N: 256, fc: 12 } }, { id: 'alias', label: 'Aliasing: 700 Hz sampled at 1 kHz', params: { f1: 100, A1: 1, f2: 700, A2: 0.8, f3: 0, A3: 0, dc: 0, noise: 0, fs: 1000, N: 128, fc: 500 } }, { id: 'res', label: 'Resolution: 100 & 104 Hz, N = 64 vs 1024', params: { f1: 100, A1: 1, f2: 104, A2: 1, f3: 0, A3: 0, dc: 0, noise: 0, fs: 1000, N: 64, fc: 500 } }, { id: 'small', label: 'Board demo N = 16 (matches sheet)', params: { f1: 2, A1: 1, f2: 5, A2: 0.5, f3: 0, A3: 0, dc: 0.5, noise: 0, fs: 16, N: 16, fc: 8 } }],
        View: DFTView, sheet: dftSheet, python: dftPy },
    ],
  });
})();
