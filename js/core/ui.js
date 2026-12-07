/* =====================================================================
 * ui.js — shared React components (htm templates, no build step)
 * ===================================================================== */
(function () {
  const NM = (window.NM = window.NM || {});
  const { useState, useEffect, useMemo, useRef, useContext, createContext, useId } = React;
  const html = htm.bind(React.createElement);
  const Ctx = createContext({ projector: false });
  NM.html = html; NM.Ctx = Ctx;
  const fmt = (v, d) => NM.fmt(v, d);
  NM.stepSubs = NM.stepSubs || new Set();

  // ---------------- KaTeX ----------------
  function Tex({ tex, block, className }) {
    const s = useMemo(() => { try { return katex.renderToString(String(tex), { throwOnError: false, displayMode: !!block, strict: false }); } catch (e) { return String(tex); } }, [tex, block]);
    return html`<span class=${(block ? 'tex-block ' : 'tex-inline ') + (className || '')} dangerouslySetInnerHTML=${{ __html: s }}></span>`;
  }

  // ---------------- small layout bits ----------------
  function Panel({ title, right, children, className, pad = true }) {
    return html`<section class=${'panel ' + (className || '')}>
      ${title || right ? html`<header class="panel-h"><h3>${title}</h3><div class="flex gap-2 items-center flex-wrap">${right}</div></header>` : null}
      <div class=${pad ? 'p-3' : ''}>${children}</div></section>`;
  }
  function Callout({ kind = 'tip', title, children }) {
    const icon = { tip: '💡', warn: '⚠️', eng: '⚙️', def: '📘', ok: '✅', bad: '⛔' }[kind];
    return html`<div class=${'callout callout-' + kind}><div class="callout-t">${icon} ${title}</div><div class="callout-b">${children}</div></div>`;
  }
  function Stat({ label, value, tone }) {
    return html`<div class=${'stat ' + (tone ? 'stat-' + tone : '')}><div class="stat-l">${label}</div><div class="stat-v">${value}</div></div>`;
  }
  function Two({ left, right, wide }) {
    return html`<div class=${'two ' + (wide ? 'two-wide' : '')}><div class="two-l">${left}</div><div class="two-r">${right}</div></div>`;
  }
  function Legend({ items }) {
    return html`<div class="legend">${items.map((it) => html`<span key=${it.label}><i style=${{ background: it.color, borderTop: it.dash ? '2px dashed ' + it.color : '', height: it.dash ? 0 : '' }}></i>${it.label}</span>`)}</div>`;
  }

  // ---------------- form controls ----------------
  function Field({ label, children, hint }) {
    return html`<label class="field"><span class="field-l">${label}</span>${children}${hint ? html`<span class="field-h">${hint}</span>` : null}</label>`;
  }
  function NumIn({ label, value, onChange, step = 'any', hint, w }) {
    const [s, setS] = useState(String(value));
    useEffect(() => { if (Number(s) !== value) setS(String(value)); }, [value]);
    const inp = html`<input class="inp" style=${w ? { width: w } : null} type="text" inputmode="decimal" value=${s} onChange=${(e) => { setS(e.target.value); const v = Number(e.target.value); if (e.target.value.trim() !== '' && isFinite(v)) onChange(v); }} />`;
    return label ? html`<${Field} label=${label} hint=${hint}>${inp}<//>` : inp;
  }
  function Slider({ label, value, min, max, step = 0.01, onChange, unit, dp, hint }) {
    return html`<${Field} label=${html`<span class="flex justify-between w-full"><span>${label}</span><b class="mono">${fmt(value, dp ?? 4)}${unit ? ' ' + unit : ''}</b></span>`} hint=${hint}>
      <input class="rng" type="range" min=${min} max=${max} step=${step} value=${value} onInput=${(e) => onChange(Number(e.target.value))} onChange=${(e) => onChange(Number(e.target.value))} /><//>`;
  }
  function Sel({ label, value, options, onChange, hint }) {
    const s = html`<select class="inp" value=${value} onChange=${(e) => onChange(e.target.value)}>${options.map((o) => (Array.isArray(o) ? html`<option key=${o[0]} value=${o[0]}>${o[1]}</option>` : html`<option key=${o} value=${o}>${o}</option>`))}</select>`;
    return label ? html`<${Field} label=${label} hint=${hint}>${s}<//>` : s;
  }
  function Seg({ value, options, onChange, small }) {
    return html`<div class=${'seg ' + (small ? 'seg-sm' : '')}>${options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return html`<button key=${v} class=${value === v ? 'on' : ''} onClick=${() => onChange(v)}>${l}</button>`; })}</div>`;
  }
  function Check({ label, value, onChange }) {
    return html`<label class="chk"><input type="checkbox" checked=${!!value} onChange=${(e) => onChange(e.target.checked)} /> <span>${label}</span></label>`;
  }
  function FnIn({ label, value, onChange, vars = ['x'], hint, texPrefix }) {
    const [s, setS] = useState(value);
    useEffect(() => setS(value), [value]);
    const err = NM.F.check(s, vars);
    return html`<${Field} label=${label} hint=${hint}>
      <input class=${'inp mono ' + (err ? 'inp-bad' : '')} value=${s} spellcheck="false" onChange=${(e) => { setS(e.target.value); if (!NM.F.check(e.target.value, vars)) onChange(e.target.value); }} />
      ${err ? html`<span class="field-err">${err}</span>` : html`<span class="fn-prev"><${Tex} tex=${(texPrefix || '') + NM.F.toTex(s)} /></span>`}
    <//>`;
  }
  function MatIn({ M, onChange, b, onB, labels }) {
    const n = M.length;
    const setA = (i, j, v) => { const C = M.map((r) => r.slice()); C[i][j] = v; onChange(C); };
    return html`<div class="matin" style=${{ gridTemplateColumns: `repeat(${M[0].length}, minmax(3.2rem,1fr))${b ? ' 0.6rem minmax(3.2rem,1fr)' : ''}` }}>
      ${M.map((r, i) => html`<${React.Fragment} key=${i}>${r.map((v, j) => html`<${NumIn} key=${j} value=${v} onChange=${(x) => setA(i, j, x)} />`)}
        ${b ? html`<span class="matin-bar"></span><${NumIn} value=${b[i]} onChange=${(x) => { const c = b.slice(); c[i] = x; onB(c); }} />` : null}<//>`)}
    </div>`;
  }

  // ---------------- data table ----------------
  function Table({ cols, rows, hi, maxH = 320, onRow }) {
    const ref = useRef();
    useEffect(() => {
      const wrap = ref.current; const el = wrap && wrap.querySelector('tr.hi'); if (!el) return;
      const wr = wrap.getBoundingClientRect(), er = el.getBoundingClientRect(); const head = wrap.querySelector('thead'); const hh = head ? head.getBoundingClientRect().height : 0;
      if (er.top < wr.top + hh || er.bottom > wr.bottom) wrap.scrollTop += er.top - wr.top - hh - wr.height / 3;
    }, [hi]);
    return html`<div class="tbl-wrap" style=${{ maxHeight: maxH }} ref=${ref}><table class="tbl">
      <thead><tr>${cols.map((c) => html`<th key=${c.k || c.label}>${c.tex ? html`<${Tex} tex=${c.label} />` : c.label}</th>`)}</tr></thead>
      <tbody>${rows.map((r, i) => html`<tr key=${i} class=${(i === hi ? 'hi ' : '') + (hi !== undefined && i > hi ? 'future' : '')} onClick=${onRow ? () => onRow(i) : null}>
        ${cols.map((c) => { const v = c.f ? c.f(r, i) : r[c.k]; return html`<td key=${c.k || c.label} class=${typeof v === 'number' ? 'num' : ''}>${typeof v === 'number' ? fmt(v, c.dp ?? 6) : v}</td>`; })}</tr>`)}</tbody></table></div>`;
  }
  function MatrixView({ M, aug, hiRow, pivotRow, pivotCol, swap, dp = 4, label, hiCells }) {
    return html`<div class="mat-wrap">${label ? html`<div class="mat-label"><${Tex} tex=${label} /></div>` : null}<div class="mat">
      <table><tbody>${M.map((r, i) => html`<tr key=${i} class=${(i === hiRow ? 'mrow-hi ' : '') + (i === pivotRow ? 'mrow-piv ' : '') + (swap && swap.includes(i) ? 'mrow-swap' : '')}>
        ${r.map((v, j) => html`<td key=${j} class=${(aug !== undefined && j === aug ? 'aug ' : '') + (j === pivotCol && i === pivotRow ? 'piv ' : '') + (hiCells && hiCells(i, j) ? 'mcell-hi' : '')}>${fmt(Math.abs(v) < 1e-13 ? 0 : v, dp)}</td>`)}</tr>`)}</tbody></table></div></div>`;
  }

  // ---------------- animation stepper ----------------
  function useStepper(total, key, { ms = 800, start = 0 } = {}) {
    const [k, setK] = useState(start); const [playing, setPlaying] = useState(false); const [speed, setSpeed] = useState(ms);
    useEffect(() => { setK(start); setPlaying(false); }, [key]);
    const kk = Math.max(0, Math.min(k, Math.max(0, total - 1)));
    useEffect(() => {
      if (!playing) return;
      if (kk >= total - 1) { setPlaying(false); return; }
      const id = setTimeout(() => setK((x) => Math.min(x + 1, total - 1)), speed);
      return () => clearTimeout(id);
    }, [playing, kk, total, speed]);
    const api = {
      k: kk, total, playing, speed, setSpeed, setK,
      play: () => { if (kk >= total - 1) setK(0); setPlaying(true); },
      pause: () => setPlaying(false),
      toggle: () => { if (playing) setPlaying(false); else api.play(); },
      step: () => { setPlaying(false); setK((x) => Math.min(x + 1, total - 1)); },
      back: () => { setPlaying(false); setK((x) => Math.max(x - 1, 0)); },
      reset: () => { setPlaying(false); setK(0); },
      end: () => { setPlaying(false); setK(total - 1); },
    };
    return api;
  }
  function Player({ s, label }) {
    const ref = useRef(s); ref.current = s;
    useEffect(() => { const h = { get: () => ref.current }; NM.activeStepper = h; return () => { if (NM.activeStepper === h) NM.activeStepper = null; }; }, []);
    useEffect(() => { NM.stepNow = { k: s.k, total: s.total }; NM.stepSubs.forEach((f) => f(NM.stepNow)); }, [s.k, s.total]);
    const pct = s.total > 1 ? (100 * s.k) / (s.total - 1) : 100;
    return html`<div class="player">
      <div class="player-btns">
        <button class="btn pbtn" title="Back to the start" onClick=${s.reset}><i>⏮</i>Reset</button>
        <button class="btn pbtn" title="One step back (←)" onClick=${s.back}><i>◀</i>Back</button>
        <button class="btn btn-primary pbtn player-play" title="Play / Pause (Space)" onClick=${s.toggle}>${s.playing ? html`<i>❚❚</i>Pause` : html`<i>▶</i>Play`}</button>
        <button class="btn pbtn" title="One step forward (→)" onClick=${s.step}>Next<i>▶</i></button>
        <button class="btn pbtn" title="Jump to the last step" onClick=${s.end}>End<i>⏭</i></button>
      </div>
    </div>`;
  }

  // ---------------- SVG plot ----------------
  function niceStep(range, n) { const raw = range / n; const p = 10 ** Math.floor(Math.log10(raw)); const m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; }
  function ticks(lo, hi, n = 6) { if (!(hi > lo)) return [lo]; const st = niceStep(hi - lo, n); const out = []; for (let v = Math.ceil(lo / st) * st; v <= hi + st * 1e-9; v += st) out.push(Math.abs(v) < st * 1e-9 ? 0 : v); return out; }
  function tickFmt(v, st) { if (v === 0) return '0'; const a = Math.abs(v); if (a >= 1e5 || a < 1e-3) return v.toExponential(1).replace('e+', 'e'); const d = Math.max(0, -Math.floor(Math.log10(st) + 1e-9)); return v.toFixed(Math.min(d, 6)); }

  function Plot({ x, y, layers = [], h = 340, xLabel, yLabel, logY, logX, title, legend, equal, onClick, overlay, zoom = true, focus }) {
    const { projector } = useContext(Ctx);
    const uid = useId().replace(/:/g, '');
    const [view, setView] = useState(null); const svgRef = useRef(); const zref = useRef({}); const drag = useRef(null);
    const xKey = x ? x.map((v) => +(+v).toPrecision(6)).join(',') : '';
    useEffect(() => { setView(null); }, [xKey]);
    const { tall } = useContext(Ctx);
    const boxRef = useRef(); const [fit, setFit] = useState(null);
    useEffect(() => {
      if (!tall) return;
      const measure = () => { const el = boxRef.current; if (!el) return; const r = el.getBoundingClientRect(); const top = r.top + window.scrollY; setFit({ w: r.width, avail: window.innerHeight - top - 175 }); };
      measure(); const ro = new ResizeObserver(measure); if (boxRef.current) ro.observe(boxRef.current); window.addEventListener('resize', measure);
      return () => { ro.disconnect(); window.removeEventListener('resize', measure); };
    }, [tall]);
    const W = 820;
    const H = !tall ? h : fit && fit.w > 0 ? Math.round(Math.max(h * 0.75, Math.min(h * 1.45, (820 * fit.avail) / fit.w))) : h;
    const m = { l: 60, r: 16, t: 12, b: 40 };
    const tx = (v) => (logX ? Math.log10(v) : v), ty = (v) => (logY ? Math.log10(v) : v);
    // domains
    let [x0, x1] = x || [0, 1];
    if (!x) { const xs = []; layers.forEach((L) => (L.pts || []).forEach((p) => xs.push(p[0]))); if (xs.length) { x0 = Math.min(...xs); x1 = Math.max(...xs); } }
    let y0, y1;
    if (y) [y0, y1] = y; else {
      const ys = [];
      layers.forEach((L) => {
        if (L.type === 'fn' && !L.noAuto) for (let i = 0; i <= 120; i++) { const xv = x0 + ((x1 - x0) * i) / 120; const v = L.f(xv); if (isFinite(v) && (!logY || v > 0)) ys.push(v); }
        if (L.pts && !L.noAuto) L.pts.forEach((p) => isFinite(p[1]) && (!logY || p[1] > 0) && ys.push(p[1]));
        if (L.type === 'stem') L.pts.forEach((p) => ys.push(0));
      });
      if (!ys.length) { y0 = -1; y1 = 1; } else {
        ys.sort((a, b) => a - b); const q = (p) => ys[Math.min(ys.length - 1, Math.max(0, Math.floor(p * (ys.length - 1))))];
        y0 = q(0.0); y1 = q(1.0);
        const span = q(0.95) - q(0.05); if (y1 - y0 > 40 * (span || 1) && ys.length > 30) { y0 = q(0.03); y1 = q(0.97); }
        if (y0 === y1) { y0 -= 1; y1 += 1; }
        if (!logY) { const pad = (y1 - y0) * 0.08; y0 -= pad; y1 += pad; } else { y0 /= 2; y1 *= 2; }
      }
    }
    if (view) [x0, x1, y0, y1] = view;
    const X0 = tx(x0), X1 = tx(x1), Y0 = ty(y0), Y1 = ty(y1);
    if (equal && !view) { /* keep aspect: expand y */ const sx = (W - m.l - m.r) / (X1 - X0), sy = (H - m.t - m.b) / (Y1 - Y0); if (sy > sx) { const c = (Y0 + Y1) / 2, half = ((H - m.t - m.b) / sx) / 2; y0 = c - half; y1 = c + half; } }
    const YY0 = ty(y0), YY1 = ty(y1);
    const sx = (v) => m.l + ((tx(v) - X0) / (X1 - X0)) * (W - m.l - m.r);
    const sy = (v) => H - m.b - ((ty(v) - YY0) / (YY1 - YY0)) * (H - m.t - m.b);
    const lw = projector ? 1.1 : 0.78; const fs = projector ? 15 : 12.5; const rs = projector ? 0.8 : 0.62;
    const inv = (px, py) => { const X = X0 + ((px - m.l) / (W - m.l - m.r)) * (X1 - X0); const Y = YY0 + ((H - m.b - py) / (H - m.t - m.b)) * (YY1 - YY0); return [logX ? 10 ** X : X, logY ? 10 ** Y : Y]; };

    const xt = logX ? decades(x0, x1) : ticks(x0, x1, 8), yt = logY ? decades(y0, y1) : ticks(y0, y1, 6);
    const xst = xt.length > 1 ? xt[1] - xt[0] : 1, yst = yt.length > 1 ? yt[1] - yt[0] : 1;
    const clamp = (v) => Math.max(-1e5, Math.min(1e5, v));
    const pathOf = (pts, breakJump) => {
      let d = '', pen = false; const lim = (YY1 - YY0) * 30;
      pts.forEach(([a, b], i) => {
        const ok = isFinite(a) && isFinite(b) && (!logY || b > 0) && (!logX || a > 0) && Math.abs(ty(b) - (YY0 + YY1) / 2) < lim;
        if (!ok) { pen = false; return; }
        if (pen && breakJump && i > 0 && Math.abs(ty(b) - ty(pts[i - 1][1])) > (YY1 - YY0) * 3) pen = false;
        d += (pen ? 'L' : 'M') + clamp(sx(a)).toFixed(1) + ',' + clamp(sy(b)).toFixed(1); pen = true;
      });
      return d;
    };
    const els = layers.map((L, idx) => {
      const col = L.color || 'var(--s1)'; const w = (L.w || 2) * lw; const dash = L.dash ? (L.dash === true ? '7 5' : L.dash) : null; const op = L.opacity ?? 1;
      switch (L.type) {
        case 'fn': { const [a, b] = L.domain || [x0, x1]; const n = L.n || 400; const pts = []; for (let i = 0; i <= n; i++) { const xv = logX ? 10 ** (tx(a) + ((tx(b) - tx(a)) * i) / n) : a + ((b - a) * i) / n; pts.push([xv, L.f(xv)]); } return html`<path key=${idx} d=${pathOf(pts, true)} fill="none" stroke=${col} stroke-width=${w} stroke-dasharray=${dash} opacity=${op} />`; }
        case 'path': {
          const d = pathOf(L.pts, false);
          if (L.fillTo !== undefined && L.pts.length) { const f = `M${sx(L.pts[0][0])},${sy(L.fillTo)}` + d.replace(/^M/, 'L') + `L${sx(L.pts[L.pts.length - 1][0])},${sy(L.fillTo)}Z`; return html`<g key=${idx}><path d=${f} fill=${L.fill || col} opacity=${L.fillOpacity ?? 0.18} stroke="none" />${L.noLine ? null : html`<path d=${d} fill="none" stroke=${col} stroke-width=${w} stroke-dasharray=${dash} />`}</g>`; }
          return html`<path key=${idx} d=${d + (L.closed ? 'Z' : '')} fill=${L.fill || 'none'} fill-opacity=${L.fillOpacity ?? 0.2} stroke=${col} stroke-width=${w} stroke-dasharray=${dash} opacity=${op} />`;
        }
        case 'pts': return html`<g key=${idx}>${L.pts.map((p, i) => isFinite(p[1]) && isFinite(p[0]) ? html`<g key=${i}><circle cx=${clamp(sx(p[0]))} cy=${clamp(sy(p[1]))} r=${(L.r || 4.5) * rs} fill=${L.hollow ? 'var(--panel)' : col} stroke=${L.stroke || col} stroke-width=${1.8 * lw} opacity=${op} />
          ${L.labels ? html`<text x=${sx(p[0]) + (L.side === 'left' ? -8 : L.side === 'below' || L.side === 'above' ? 0 : 7)} y=${sy(p[1]) + (L.side === 'below' ? fs + 4 : L.side === 'above' ? -9 : L.side ? 4 : -8)} text-anchor=${L.side === 'left' ? 'end' : L.side === 'below' || L.side === 'above' ? 'middle' : 'start'} class="plot-lbl" fill=${col} font-size=${fs * 0.9}>${L.labels[i]}</text>` : null}</g>` : null)}</g>`;
        case 'seg': case 'arrow': return html`<line key=${idx} x1=${clamp(sx(L.x1))} y1=${clamp(sy(L.y1))} x2=${clamp(sx(L.x2))} y2=${clamp(sy(L.y2))} stroke=${col} stroke-width=${w} stroke-dasharray=${dash} opacity=${op} marker-end=${L.type === 'arrow' ? `url(#ah${uid})` : null} />`;
        case 'vline': return isFinite(L.x) ? html`<g key=${idx}><line x1=${sx(L.x)} x2=${sx(L.x)} y1=${m.t} y2=${H - m.b} stroke=${col} stroke-width=${w} stroke-dasharray=${dash ?? '6 4'} opacity=${op} />${L.label ? html`<text x=${sx(L.x) + 4} y=${H - m.b - 6} fill=${col} font-size=${fs * 0.9} class="plot-lbl">${L.label}</text>` : null}</g>` : null;
        case 'hline': return isFinite(L.y) ? html`<g key=${idx}><line y1=${sy(L.y)} y2=${sy(L.y)} x1=${m.l} x2=${W - m.r} stroke=${col} stroke-width=${w} stroke-dasharray=${dash ?? '6 4'} opacity=${op} />${L.label ? html`<text x=${W - m.r - 4} y=${sy(L.y) - 5} text-anchor="end" fill=${col} font-size=${fs * 0.9} class="plot-lbl">${L.label}</text>` : null}</g>` : null;
        case 'band': return html`<rect key=${idx} x=${Math.min(sx(L.x1), sx(L.x2))} width=${Math.abs(sx(L.x2) - sx(L.x1))} y=${m.t} height=${H - m.t - m.b} fill=${col} opacity=${L.opacity ?? 0.15} />`;
        case 'rect': { const a = sx(L.x1), b = sx(L.x2), c = sy(L.y1), d = sy(L.y2); return html`<rect key=${idx} x=${Math.min(a, b)} y=${clamp(Math.min(c, d))} width=${Math.abs(b - a)} height=${Math.min(1e5, Math.abs(d - c))} fill=${L.fill || col} fill-opacity=${L.opacity ?? 0.25} stroke=${L.stroke || col} stroke-width=${(L.sw ?? 1) * lw} />`; }
        case 'stem': return html`<g key=${idx}>${L.pts.map((p, i) => html`<g key=${i}><line x1=${sx(p[0])} x2=${sx(p[0])} y1=${sy(logY ? y0 : 0)} y2=${clamp(sy(p[1]))} stroke=${col} stroke-width=${(L.w || 2.5) * lw} />${L.dot === false ? null : html`<circle cx=${sx(p[0])} cy=${clamp(sy(p[1]))} r=${3 * lw} fill=${col} />`}</g>`)}</g>`;
        case 'text': return html`<text key=${idx} x=${sx(L.x) + (L.dx || 0)} y=${sy(L.y) + (L.dy || 0)} fill=${col} font-size=${fs * (L.size || 1)} text-anchor=${L.anchor || 'start'} class="plot-lbl">${L.text}</text>`;
        case 'svg': return html`<g key=${idx}>${L.render({ sx, sy, W, H, m, lw, fs })}</g>`;
      }
      return null;
    });
    // ---------- zoom & pan ----------
    const fT = (A, lg) => (lg ? 10 ** A : A);
    const setT = (A0, A1, B0, B1) => setView([fT(A0, logX), fT(A1, logX), fT(B0, logY), fT(B1, logY)]);
    const toPx = (cx, cy) => { const r = svgRef.current.getBoundingClientRect(); return [((cx - r.left) / r.width) * W, ((cy - r.top) / r.height) * H]; };
    const zoomAtPx = (px, py, f) => { const Xc = X0 + ((px - m.l) / (W - m.l - m.r)) * (X1 - X0), Yc = YY0 + ((H - m.b - py) / (H - m.t - m.b)) * (YY1 - YY0); setT(Xc + (X0 - Xc) / f, Xc + (X1 - Xc) / f, Yc + (YY0 - Yc) / f, Yc + (YY1 - Yc) / f); };
    zref.current = { zoomAtPx };
    useEffect(() => {
      const el = svgRef.current; if (!el || !zoom) return;
      const h = (e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const [px, py] = toPx(e.clientX, e.clientY); zref.current.zoomAtPx(px, py, Math.exp(-e.deltaY * (e.ctrlKey && Math.abs(e.deltaY) < 30 ? 0.03 : 0.0025))); };
      el.addEventListener('wheel', h, { passive: false }); return () => el.removeEventListener('wheel', h);
    }, [zoom]);
    const onDown = zoom ? (e) => { if (e.button !== 0) return; const [px, py] = toPx(e.clientX, e.clientY); drag.current = { px, py, d: [X0, X1, YY0, YY1], moved: false }; } : null;
    const onMove = zoom ? (e) => { const g = drag.current; if (!g) return; const [px, py] = toPx(e.clientX, e.clientY); if (!g.moved && Math.hypot(px - g.px, py - g.py) < 5) return; if (!g.moved) { g.moved = true; try { svgRef.current.setPointerCapture(e.pointerId); } catch (er) { /* ignore */ } }
      const [A0, A1, B0, B1] = g.d; const dX = (-(px - g.px) / (W - m.l - m.r)) * (A1 - A0), dY = ((py - g.py) / (H - m.t - m.b)) * (B1 - B0); setT(A0 + dX, A1 + dX, B0 + dY, B1 + dY); } : null;
    const onUp = zoom ? () => { setTimeout(() => { drag.current = null; }, 0); } : null;
    const zc = (f) => zoomAtPx((W + m.l - m.r) / 2, (H - m.b + m.t) / 2, f);
    const onSvgClick = onClick ? (e) => { if (drag.current && drag.current.moved) return; const r = e.currentTarget.getBoundingClientRect(); const px = ((e.clientX - r.left) / r.width) * W, py = ((e.clientY - r.top) / r.height) * H; onClick(...inv(px, py)); } : null;
    const zoomUI = zoom ? html`<div class="zoom-ui">
      ${focus ? html`<button class="zbtn zbtn-focus" title="Focus on the important spot" aria-label="Focus" onClick=${() => setView(focus)}><i>◎</i></button>` : null}
      <button class="zbtn" title="Zoom in (or pinch / Ctrl+scroll)" aria-label="Zoom in" onClick=${() => zc(1.6)}><i>＋</i></button>
      <button class="zbtn" title="Zoom out" aria-label="Zoom out" onClick=${() => zc(1 / 1.6)}><i>−</i></button>
      <button class="zbtn" title="Show the whole graph again" disabled=${!view} aria-label="Reset view" onClick=${() => setView(null)}><i>⟲</i></button></div>` : null;
    return html`<div class="plot">
      ${title || legend ? html`<div class="plot-head">${title ? html`<div class="plot-title">${title}</div>` : html`<span></span>`}${legend ? html`<${Legend} items=${legend} />` : null}</div>` : null}
      <div class="plot-box" ref=${boxRef}>
      ${zoomUI}
      <svg ref=${svgRef} viewBox=${`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" onClick=${onSvgClick} onPointerDown=${onDown} onPointerMove=${onMove} onPointerUp=${onUp} onPointerLeave=${onUp} style=${{ cursor: onClick ? 'crosshair' : zoom ? 'grab' : 'default', touchAction: zoom ? 'none' : 'auto' }}>
        <defs><clipPath id=${'c' + uid}><rect x=${m.l} y=${m.t} width=${W - m.l - m.r} height=${H - m.t - m.b} /></clipPath>
          <marker id=${'ah' + uid} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="context-stroke" /></marker></defs>
        <rect x=${m.l} y=${m.t} width=${W - m.l - m.r} height=${H - m.t - m.b} class="plot-bg" />
        ${yt.map((v) => html`<g key=${'y' + v}><line x1=${m.l} x2=${W - m.r} y1=${sy(v)} y2=${sy(v)} class="grid" /><text x=${m.l - 8} y=${sy(v) + fs * 0.35} text-anchor="end" class="tick" font-size=${fs}>${logY ? pow10(v) : tickFmt(v, yst)}</text></g>`)}
        ${xt.map((v) => html`<g key=${'x' + v}><line y1=${m.t} y2=${H - m.b} x1=${sx(v)} x2=${sx(v)} class="grid" /><text y=${H - m.b + fs + 6} x=${sx(v)} text-anchor="middle" class="tick" font-size=${fs}>${logX ? pow10(v) : tickFmt(v, xst)}</text></g>`)}
        ${!logY && y0 < 0 && y1 > 0 ? html`<line x1=${m.l} x2=${W - m.r} y1=${sy(0)} y2=${sy(0)} class="axis0" />` : null}
        ${!logX && x0 < 0 && x1 > 0 ? html`<line y1=${m.t} y2=${H - m.b} x1=${sx(0)} x2=${sx(0)} class="axis0" />` : null}
        <g clip-path=${`url(#c${uid})`}>${els}</g>
        ${xLabel ? html`<text x=${(W + m.l) / 2} y=${H - 6} text-anchor="middle" class="axis-lbl" font-size=${fs}>${xLabel}</text>` : null}
        ${yLabel ? html`<text transform=${`translate(14 ${(H - m.b + m.t) / 2}) rotate(-90)`} text-anchor="middle" class="axis-lbl" font-size=${fs}>${yLabel}</text>` : null}
      </svg>${overlay || null}</div></div>`;
  }
  function decades(a, b) { const e0 = Math.ceil(Math.log10(a) - 1e-9), e1 = Math.floor(Math.log10(b) + 1e-9); const st = Math.max(1, Math.ceil((e1 - e0 + 1) / 8)); const out = []; for (let e = e0; e <= e1; e += st) out.push(10 ** e); return out; }
  function pow10(v) { const e = Math.round(Math.log10(v)); return e === 0 ? '1' : e === 1 ? '10' : '1e' + e; }

  // ---------------- heatmap (canvas) ----------------
  function colormap(t) { // perceptual-ish "inferno"-like ramp
    t = Math.max(0, Math.min(1, t));
    const stops = [[0, [10, 7, 34]], [0.25, [87, 16, 110]], [0.5, [188, 55, 84]], [0.75, [249, 142, 9]], [1, [252, 255, 164]]];
    for (let i = 1; i < stops.length; i++) if (t <= stops[i][0]) { const [a, ca] = stops[i - 1], [b, cb] = stops[i]; const u = (t - a) / (b - a); return ca.map((v, k) => Math.round(v + (cb[k] - v) * u)); }
    return stops[4][1];
  }
  NM.colormap = colormap;
  function Heatmap({ data, vmin, vmax, h = 260, hiRow, xLabel, yLabel, diverging }) {
    const ref = useRef();
    useEffect(() => {
      const cv = ref.current; if (!cv || !data.length) return;
      const R = data.length, Cc = data[0].length; cv.width = Cc; cv.height = R;
      const ctx = cv.getContext('2d'); const img = ctx.createImageData(Cc, R);
      const lo = vmin ?? Math.min(...data.flat().filter(isFinite)), hi = vmax ?? Math.max(...data.flat().filter(isFinite));
      for (let i = 0; i < R; i++) for (let j = 0; j < Cc; j++) {
        const v = data[R - 1 - i][j]; const t = isFinite(v) ? (v - lo) / (hi - lo || 1) : 0;
        const c = isFinite(v) ? (diverging ? divmap(t) : colormap(t)) : [255, 0, 255]; const o = 4 * (i * Cc + j); img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    }, [data, vmin, vmax]);
    return html`<div class="heat"><div class="heat-y">${yLabel}</div><div class="heat-main"><canvas ref=${ref} style=${{ height: h }}></canvas>
      ${hiRow !== undefined ? html`<div class="heat-hi" style=${{ bottom: (100 * hiRow) / Math.max(1, data.length) + '%', height: Math.max(0.5, 100 / Math.max(1, data.length)) + '%' }}></div>` : null}</div><div class="heat-x">${xLabel}</div></div>`;
  }
  function divmap(t) { const a = [33, 102, 172], m = [247, 247, 247], b = [178, 24, 43]; return t < 0.5 ? a.map((v, k) => Math.round(v + (m[k] - v) * t * 2)) : m.map((v, k) => Math.round(v + (b[k] - v) * (t - 0.5) * 2)); }
  function ColorBar({ lo, hi, label }) {
    const grad = 'linear-gradient(90deg,' + [0, 0.25, 0.5, 0.75, 1].map((t) => `rgb(${colormap(t).join(',')}) ${t * 100}%`).join(',') + ')';
    return html`<div class="cbar"><span>${fmt(lo, 3)}</span><i style=${{ background: grad }}></i><span>${fmt(hi, 3)}</span>${label ? html`<em>${label}</em>` : null}</div>`;
  }

  // ---------------- convenience: preset row ----------------
  function Presets({ presets, active, onPick }) {
    return html`<div class="presets">${presets.map((p) => html`<button key=${p.id} class=${'chip ' + (active === p.id ? 'chip-on' : '')} onClick=${() => onPick(p)} title=${p.desc || ''}>${p.label}</button>`)}</div>`;
  }

  NM.ui = { Tex, Panel, Callout, Stat, Two, Legend, Field, NumIn, Slider, Sel, Seg, Check, FnIn, MatIn, Table, MatrixView, useStepper, Player, Plot, Heatmap, ColorBar, Presets, ticks };
})();
