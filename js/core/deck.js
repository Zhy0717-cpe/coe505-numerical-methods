/* =====================================================================
 * deck.js — presentation-first lecture flow
 *   Syllabus → Week overview → per topic: Concept · Method · Solve · Your Turn
 * ===================================================================== */
(function () {
  const NM = window.NM;
  const { useState, useEffect, useMemo, useRef } = React;
  const html = NM.html; const fmt = (v, d) => NM.fmt(v, d);
  const { Tex, Plot } = NM.ui;
  const { SheetView, PythonLab, CodeEditor } = NM.views;
  NM.content = NM.content || {};
  const STAGES = { 2: 'Concept', 3: 'Watch it work', 4: 'Method & Examples', 5: 'Solve Together', 6: 'Your Turn' };
  NM.STAGES = STAGES;

  // ---------- rich text: "plain $math$ plain" ----------
  function Md({ s, block }) {
    if (s === undefined || s === null) return null;
    const parts = String(s).split('$');
    const bold = (t, i) => t.split('**').map((q, j) => (j % 2 ? html`<b key=${i + '-' + j}>${q}</b>` : q));
    // Tall math (fractions, sums, integrals) goes on its own line; short math never breaks
    // and keeps touching punctuation like "(", ")." on the same line.
    const tall = (t) => /\\(d?frac|sum|int|begin|prod)/.test(t);
    const pre = {}, post = {};
    for (let i = 1; i < parts.length; i += 2) {
      const before = parts[i - 1], after = parts[i + 1] || '';
      if (tall(parts[i])) {
        const m = after.match(/^[.,;:]/); if (m) { post[i] = m[0]; parts[i + 1] = after.slice(1); }
        continue;
      }
      const mb = before.match(/[^\s]*$/), ma = after.match(/^[^\s$]*/);
      pre[i] = mb ? mb[0] : ''; post[i] = ma ? ma[0] : '';
      parts[i - 1] = before.slice(0, before.length - pre[i].length); parts[i + 1] = after.slice(post[i].length);
    }
    const out = parts.map((p, i) => {
      if (i % 2) return tall(p) ? html`<${Tex} key=${i} block className="md-disp" tex=${p + (post[i] ? '\\,' + post[i] : '')} />`
        : html`<span key=${i} class="md-nw">${pre[i]}<${Tex} tex=${p} />${post[i]}</span>`;
      return p ? html`<span key=${i}>${bold(p, i)}</span>` : null;
    });
    return block ? html`<p class="md">${out}</p>` : html`<span class="md">${out}</span>`;
  }
  NM.Md = Md;


  // ---------- logo: a curve crossing zero, root marked in gold ----------
  function LogoMark() {
    return html`<svg class="logo-svg" viewBox="0 0 40 40" aria-hidden="true">
      <defs><linearGradient id="lgMar" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#B42A33" /><stop offset="1" stop-color="#7A1414" /></linearGradient>
        <radialGradient id="lgShine" cx=".32" cy=".25" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".28" /><stop offset=".6" stop-color="#fff" stop-opacity="0" /></radialGradient></defs>
      <circle cx="20" cy="20" r="15.5" fill="url(#lgMar)" />
      <circle cx="20" cy="20" r="15.5" fill="url(#lgShine)" />
      <line x1="8.5" y1="21.5" x2="31.5" y2="21.5" stroke="#fff" stroke-opacity=".35" stroke-width="1.4" stroke-linecap="round" />
      <path class="logo-curve" d="M9.5 28.5 C 14 28.5, 15.5 23, 18.6 21.5 S 25 13.5, 30.5 11.5" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round" />
      <circle class="logo-root" cx="18.6" cy="21.5" r="3" fill="#F2C14E" stroke="#fff" stroke-width="1.2" />
    </svg>`;
  }
  NM.LogoMark = LogoMark;

  // ---------- presets → params ----------
  const firstPreset = (les) => { const c = NM.content[les.id]; const id = c && c.ex && c.ex[0]; return (les.presets || []).find((q) => q.id === id) || (les.presets || [])[0]; };
  const defaultsOf = (les) => ({ ...(les.defaults || {}), ...((firstPreset(les) || {}).params || {}) });
  const presetParams = (les, id) => { const p = (les.presets || []).find((q) => q.id === id) || (les.presets || [])[0]; return { ...defaultsOf(les), ...(p ? p.params : {}) }; };
  const presetLabel = (les, id) => ((les.presets || []).find((q) => q.id === id) || {}).label || id;
  NM.deckUtil = { defaultsOf, presetParams, presetLabel };

  // ---------- build registry (→ reveals builds before changing slide) ----------
  function useBuild(api, deps) {
    const ref = useRef(api); ref.current = api;
    useEffect(() => { const h = { next: () => ref.current.next(), prev: () => ref.current.prev() }; NM.build = h; return () => { if (NM.build === h) NM.build = null; }; }, deps || []);
  }

  // ---------- drawer ----------
  function Drawer({ open, title, onClose, children, wide }) {
    useEffect(() => { if (!open) return; const k = (e) => { if (e.key === 'Escape') { onClose(); e.stopPropagation(); } }; window.addEventListener('keydown', k, true); NM.drawerOpen = true; return () => { window.removeEventListener('keydown', k, true); NM.drawerOpen = false; }; }, [open]);
    if (!open) return null;
    return html`<div class="drawer-scrim" onMouseDown=${onClose}></div>
      <aside class=${'drawer ' + (wide ? 'drawer-wide' : '')} role="dialog" aria-label=${title}>
        <header class="drawer-h"><h3>${title}</h3><button class="btn btn-ghost" onClick=${onClose} title="Close (Esc)">✕</button></header>
        <div class="drawer-b">${children}</div></aside>`;
  }
  NM.Drawer = Drawer;

  // ---------- timer ----------
  function Timer() {
    const [len, setLen] = useState(0); const [left, setLeft] = useState(0); const [run, setRun] = useState(false);
    useEffect(() => { if (!run || left <= 0) return; const id = setTimeout(() => setLeft((x) => x - 1), 1000); return () => clearTimeout(id); }, [run, left]);
    const start = (m) => { setLen(m); setLeft(m * 60); setRun(true); };
    const mm = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
    return html`<div class="timer-box">
      ${len ? html`<span class=${'timer-big mono ' + (left <= 30 ? 'timer-low' : '') + (left <= 0 ? ' timer-done' : '')}>${left > 0 ? mm : "Time's up"}</span>
        <button class="btn btn-ghost" onClick=${() => setRun(!run)}>${run ? 'Pause' : 'Resume'}</button><button class="btn btn-ghost" onClick=${() => { setLen(0); setRun(false); }}>Stop</button>`
        : html`<span class="muted">Timer</span><button class="btn" onClick=${() => start(3)}>3 min</button><button class="btn" onClick=${() => start(5)}>5 min</button><button class="btn" onClick=${() => start(10)}>10 min</button>`}</div>`;
  }

  // ---------- small parts ----------
  function Chips({ items, value, onPick }) {
    if (items.length < 2) return null;
    return html`<label class="ex-pick"><span class="ex-pick-l">Example</span><select class="ex-sel" value=${value} onChange=${(e) => { onPick(e.target.value); e.target.blur(); }}>
      ${items.map(([v, l], i) => html`<option key=${v} value=${v}>${i + 1}. ${l}</option>`)}</select></label>`;
  }
  function Steps({ steps, shown }) {
    return html`<ol class="steps">${steps.slice(0, shown).map((s, i) => html`<li key=${i} class=${i === shown - 1 ? 'is-new' : ''}>
      <div class="step-h"><${Md} s=${s.h} /></div>${s.m ? html`<${Tex} block tex=${s.m} />` : null}</li>`)}</ol>`;
  }
  function Problem({ c, p }) {
    const pr = c.prob(p);
    return html`<div class="problem"><${Md} s=${pr.t} block />${pr.m ? html`<${Tex} block tex=${pr.m} />` : null}</div>`;
  }

  // =====================================================================
  // Stage 0 — syllabus overview
  // =====================================================================
  const MILESTONES = { 4: ['Problem Set #1', 'Prelim Summative Quiz'], 5: ['Prelim Exam'], 8: ['Problem Set #2', 'Midterm Summative Quiz'], 9: ['Midterm Exam'], 11: ['Project Proposal'], 13: ['Problem Set #3', 'Project Progress', 'Final Summative Quiz'], 14: ['Final Exam', 'Project Defense'] };
  const WEEK_DESC = {
    1: 'Why computer answers are never exact: rounding, Taylor series and how to measure error.',
    2: 'Find where a function equals zero by trapping the answer: halve the interval, or cut where a straight line crosses zero.',
    3: 'Faster root finding from a single guess: fixed-point iteration, Newton–Raphson and the secant method.',
    4: 'Write circuit equations as matrices and solve them with elimination and LU.',
    5: 'Review weeks 1–4 with practice problems and step-by-step solutions.',
    6: 'Solve equations by guessing and improving (Gauss–Jacobi, Gauss–Seidel), and find eigenvalues with the power method.',
    7: 'Draw the best line through noisy data, and fill in values between table points.',
    8: 'Slopes from nearby points, and areas with LRAM, RRAM, MRAM, trapezoid and Simpson — which is most accurate?',
    9: 'Review weeks 6–8 with practice problems and step-by-step solutions.',
    10: 'Turn circuit equations into algebra with a Laplace table, then split into simple fractions.',
    11: 'Step through time with Euler, Heun, Midpoint and RK4 — which is most accurate?',
    12: 'Springs and RLC circuits as systems, values fixed at both ends, and heat spreading in a rod.',
    13: 'Build any repeating signal from sine waves, and find the frequencies inside data (FFT).',
    14: 'Review weeks 10–13 and build your team\u2019s numerical modeling project.',
  };
  function Syllabus({ weeks, open }) {
    const terms = [['Prelim', [1, 2, 3, 4, 5]], ['Midterm', [6, 7, 8, 9]], ['Finals', [10, 11, 12, 13, 14]]];
    return html`<div class="page page-wide">
      <div class="hero hero-split"><div><div class="eyebrow">LPU Davao · College of Engineering and Aviation · Computer Engineering</div>
        <h1>Numerical Methods</h1>
        <p class="lede">COE505 Numerical Methods Lecture · COE506 Numerical Methods Laboratory. Choose a week to open its lecture deck.</p></div>
        <div class="clo-legend">${[['CLO 1', 'Errors & nonlinear equations'], ['CLO 2', 'Linear systems & eigenvalues'], ['CLO 3', 'Fitting, differentiation & integration'], ['CLO 4', 'Laplace, ODE/PDE & Fourier']].map(([a, b]) => html`<span key=${a}><b class="badge">${a}</b>${b}</span>`)}</div></div>
      ${terms.map(([name, ws]) => html`<section key=${name} class="term"><div class="term-h">${name}</div><div class="wk-grid">
        ${ws.map((n) => { const w = weeks.find((x) => x.week === n); if (!w) return null; return html`<button key=${n} class=${'wk-card ' + (w.exam ? 'wk-exam' : '')} onClick=${() => open(n)}>
          <div class="wk-top"><span class="wk-num">Week ${String(n).padStart(2, '0')}</span><span class=${'badge ' + (w.exam ? 'badge-gold' : '')}>${w.clo}</span></div>
          <div class="wk-title">${w.title}</div>
          <div class="wk-desc">${WEEK_DESC[n] || ''}</div>
          <div class="wk-meta">${w.lessons.length} ${w.exam ? 'activities' : 'topics'}</div>
          ${MILESTONES[n] ? html`<div class="wk-ms">${MILESTONES[n].map((m) => html`<span key=${m}>${m}</span>`)}</div>` : null}</button>`; })}</div></section>`)}
    </div>`;
  }

  // =====================================================================
  // Stage 1 — week overview
  // =====================================================================
  function WeekOverview({ week, goTopic }) {
    return html`<div class="page">
      <div class="eyebrow">Week ${week.week} <span class=${'badge ' + (week.exam ? 'badge-gold' : '')}>${week.clo}</span></div>
      <h1 class="slide-title">${week.title}</h1>
      <div class="wo-split"><div class="outcome"><div class="label">Objectives</div><p>${week.outcome}</p>
        ${week.lab ? html`<div class="label mt-4">COE506 laboratory</div><p class="muted">${week.lab}</p>` : null}</div>
      <div><div class="label wo-lbl">${week.exam ? 'Activities' : 'Topics this week'}</div>
      <div class="topic-grid">${week.lessons.map((les, i) => html`<button key=${les.id} class="topic-card" onClick=${() => goTopic(i)}>
        <span class="topic-n">${i + 1}</span><div><div class="topic-t">${les.title}</div><div class="topic-d">${(NM.content[les.id] && NM.content[les.id].tag) || les.blurb}</div>
        ${NM.content[les.id] ? html`<div class="topic-stages">${Object.values(STAGES).map((s) => html`<span key=${s}>${s}</span>`)}</div>` : null}</div><span class="topic-go">→</span></button>`)}</div></div></div>
    </div>`;
  }

  // =====================================================================
  // Stage 2 — concept (easy example first, then the idea)
  // =====================================================================
  function ConceptSlide({ les, c }) {
    return html`<div class="page page-read">
      <h1 class="slide-title">${les.title}</h1>
      <div class="concept-split"><div class="concept-l">
      ${c.easy ? html`<section class="easy-card"><div class="label">Start simple</div><div class="easy-t">${c.easy[0]}</div><${Md} s=${c.easy[1]} block />${c.easy[2] ? html`<${Tex} block tex=${c.easy[2]} />` : null}</section>` : null}
      <section class="concept-sec"><div class="label">The idea</div><${Md} s=${c.what} block />${c.formula ? html`<div class="formula"><${Tex} block tex=${'\\begin{gathered}' + c.formula.split(/,?\\qquad\s*/).join('\\\\[6pt]') + '\\end{gathered}'} /></div>` : null}</section>
      </div><div class="concept-two">
        <section class="concept-sec"><div class="label">Why we learn it</div><ul class="why">${c.why.map((w, i) => html`<li key=${i}><${Md} s=${w} /></li>`)}</ul></section>
        <section class="app-card"><div class="label">Where engineers use it</div><div class="app-t">${c.app[0]}</div><${Md} s=${c.app[1]} block /></section>
      </div></div></div>`;
  }

  // =====================================================================
  // Stage 3 — watch it work: animation + step-by-step narration
  // =====================================================================
  function WatchSlide({ les, c, params, set, pkey }) {
    const View = les.View; const ctx = React.useContext(NM.Ctx);
    const [st, setSt] = useState(NM.stepNow || { k: 0, total: 1 });
    useEffect(() => { const f = (v) => setSt({ ...v }); NM.stepSubs.add(f); if (NM.stepNow) f(NM.stepNow); return () => NM.stepSubs.delete(f); }, []);
    const isStatic = !c.narrate || c.narrate.static;
    useBuild({
      next: () => { if (isStatic) return false; const s = NM.activeStepper && NM.activeStepper.get(); if (s && s.k < s.total - 1) { s.step(); return true; } return false; },
      prev: () => { if (isStatic) return false; const s = NM.activeStepper && NM.activeStepper.get(); if (s && s.k > 0) { s.back(); return true; } return false; },
    }, []);
    const n = useMemo(() => { if (!c.narrate) return null; try { const r = c.narrate(params, st.k, st.total); return typeof r === 'string' ? { t: r } : r; } catch (e) { return { t: 'Watch the picture as it changes.' }; } }, [pkey, st.k, st.total]);
    const last = !isStatic && st.k >= st.total - 1;
    const given = useMemo(() => { try { return c.watchProb ? c.watchProb : c.prob ? c.prob(params) : null; } catch (e) { return null; } }, [pkey]);
    const picker = html`<select class="inp given-pick" value="" onChange=${(e) => { const p = les.presets.find((q) => q.id === e.target.value); if (p) set(presetParams(les, p.id)); }}><option value="">Try another example…</option>${(les.presets || []).map((p) => html`<option key=${p.id} value=${p.id}>${p.label}</option>`)}</select>`;
    return html`<div class="page page-max">
      <div class="watch">
        <div class="watch-col">
          <div class="given-bar"><span class="given-lbl">Problem</span><div class="given-txt">${given ? html`<${Md} s=${given.t} />${given.m ? html`<${Tex} block tex=${given.m} />` : null}` : les.title}</div>${c.watchProb ? null : picker}</div>
          <div class="compact watch-anim"><${NM.Ctx.Provider} value=${{ ...ctx, tall: true }}><${View} key=${les.id} p=${params} set=${set} pkey=${pkey} /><//></div>
        </div>
        <aside class="narr">
          ${isStatic ? html`<div class="narr-k">What you are seeing</div>` : html`<div class="narr-k">Step ${st.k + 1} <span>of ${st.total}</span></div><div class="narr-bar"><i style=${{ width: (100 * (st.k + 1)) / Math.max(1, st.total) + '%' }}></i></div>`}
          ${n ? html`<div class="narr-t" key=${st.k}>${n.h ? html`<div class="narr-h"><${Md} s=${n.h} /></div>` : null}<${Md} s=${n.t} block />${n.m ? html`<${Tex} block tex=${n.m} />` : null}</div>` : null}
          <div class="narr-foot">${isStatic ? 'Use the controls on the picture to explore.' : last ? html`Finished. Press <kbd>→</kbd> to go to the method.` : html`Press <kbd>→</kbd> (or Next ▶) for the next step · <kbd>Space</kbd> to play`}</div>
        </aside>
      </div></div>`;
  }

  // =====================================================================
  // Stage 3 — method & worked examples
  // =====================================================================
  function MethodSlide({ les, c }) {
    const [ex, setEx] = useState(c.ex[0]);
    const p = useMemo(() => presetParams(les, ex), [ex]);
    const steps = useMemo(() => { try { return c.walk(p); } catch (e) { return [{ h: 'Could not generate steps: ' + e.message }]; } }, [ex]);
    const [shown, setShown] = useState(0);
    useEffect(() => setShown(0), [ex]);
    useBuild({ next: () => { if (shown < steps.length) { setShown(shown + 1); return true; } return false; }, prev: () => { if (shown > 0) { setShown(shown - 1); return true; } return false; } }, [shown, steps]);
    return html`<div class="page page-wide"><div class="method">
      <aside class="method-algo"><div class="label">The method</div><ol class="algo">${c.method.map((m, i) => html`<li key=${i}><${Md} s=${m} /></li>`)}</ol></aside>
      <section class="method-ex">
        <div class="ex-h ex-h-row"><div class="label">Worked example</div><${Chips} items=${c.ex.map((id) => [id, presetLabel(les, id)])} value=${ex} onPick=${setEx} /></div>
        <${Problem} c=${c} p=${p} />
        <${Steps} steps=${steps} shown=${shown} />
        <div class="reveal-bar"><button class="btn btn-primary" disabled=${shown >= steps.length} onClick=${() => setShown(shown + 1)}>${shown === 0 ? 'Start solution' : 'Next step'} <kbd>→</kbd></button>
          <button class="btn btn-ghost" disabled=${shown >= steps.length} onClick=${() => setShown(steps.length)}>Show all</button>
          <button class="btn btn-ghost" disabled=${!shown} onClick=${() => setShown(0)}>Reset</button><span class="muted mono">${shown} / ${steps.length}</span></div>
      </section></div></div>`;
  }

  // =====================================================================
  // Stage 4 — let's solve together (guided spreadsheet)
  // =====================================================================
  function SolveSlide({ les, c }) {
    const opts = c.solve ? [c.solve, ...c.ex.filter((x) => x !== c.solve)] : c.ex.slice().reverse();
    const [ex, setEx] = useState(opts[0]);
    const p = useMemo(() => presetParams(les, ex), [ex]); const pkey = JSON.stringify(p);
    const rows = useMemo(() => { try { return NM.Sheet.revealRows(les.sheet(p)); } catch (e) { return []; } }, [ex]);
    const [n, setN] = useState(0); useEffect(() => setN(0), [ex]);
    const hidden = useMemo(() => new Set(rows.slice(n)), [rows, n]);
    useBuild({ next: () => { if (n < rows.length) { setN(n + 1); return true; } return false; }, prev: () => { if (n > 0) { setN(n - 1); return true; } return false; } }, [n, rows]);
    const lead = html`<button class="btn btn-primary" disabled=${n >= rows.length} onClick=${() => setN(n + 1)}>Reveal next row <kbd>→</kbd></button>
      <button class="btn btn-ghost" disabled=${n >= rows.length} onClick=${() => setN(rows.length)}>Show all</button>
      <button class="btn btn-ghost" disabled=${!n} onClick=${() => setN(0)}>Hide all</button>
      <span class="solve-count mono">${n} / ${rows.length}</span>`;
    return html`<div class="page page-full solve-page">
      <div class="given-bar"><span class="given-lbl">Problem</span><div class="given-txt">${((g) => html`<${Md} s=${g.t} />${g.m ? html`<${Tex} block tex=${g.m} />` : null}`)((() => { try { return c.prob(p); } catch (e) { return { t: les.title }; } })())}</div>
        ${opts.length > 1 ? html`<select class="inp given-pick" value=${ex} onChange=${(e) => { setEx(e.target.value); e.target.blur(); }}>${opts.map((id, i) => html`<option key=${id} value=${id}>${i + 1}. ${presetLabel(les, id)}</option>`)}</select>` : null}</div>
      <${SheetView} key=${les.id + ex} lesson=${les} params=${p} pkey=${pkey} hidden=${hidden} simple lead=${lead} />
    </div>`;
  }

  // =====================================================================
  // Stage 5 — your turn
  // =====================================================================
  // A student's starting sheet: the labels, headers and given values of the answer key, with every formula left blank.
  function templateOf(base, title) {
    const cells = {};
    for (const [a, cl] of Object.entries(base.cells || {})) {
      const raw = String(cl.raw ?? '');
      if (raw[0] === '=') { if (cl.cls === 'out' || cl.cls === 'key') cells[a] = { raw: '', cls: cl.cls }; continue; }
      cells[a] = { ...cl };
    }
    if (cells.A1 && cells.A1.cls === 'title') cells.A1 = { ...cells.A1, raw: title };
    return { cells, nR: base.nR, nC: base.nC, colW: base.colW || {}, notes: ['Type the formulas yourself: start with =, click cells to use them, then drag the small square to copy a formula down.'] };
  }
  NM.templateOf = templateOf;

  function SeatSlide({ les, c }) {
    const p = useMemo(() => ({ ...presetParams(les, c.seat.preset), ...(c.seat.params || {}) }), [les.id]); const pkey = JSON.stringify(p);
    const steps = useMemo(() => { try { return c.walk(p); } catch (e) { return []; } }, [les.id]);
    const [ans, setAns] = useState(false);
    useBuild({ next: () => { if (!ans) { setAns(true); return true; } return false; }, prev: () => { if (ans) { setAns(false); return true; } return false; } }, [ans]);
    const final = steps[steps.length - 1];
    const finalTxt = final ? String(final.h).replace(/^\s*(\*\*)?Answer:?(\*\*)?\s*/i, '') : '';
    const key = useMemo(() => { try { return les.sheet(p); } catch (e) { return null; } }, [les.id]);
    const sheets = useMemo(() => {
      const out = [];
      if (key) out.push({ key: 'work', name: 'My work', base: templateOf(key, 'Your turn — ' + (les.short || les.title)), persist: true });
      else out.push({ key: 'work', name: 'My work', base: null, persist: true });
      if (ans && key) out.push({ key: 'ans', name: 'Answer key', base: key });
      return out;
    }, [key, ans]);
    return html`<div class=${'page seat-page' + (ans ? ' is-ans' : '')}>
      <div class="seat-head"><div class="eyebrow">Your turn · seatwork</div><${Timer} /></div>
      <div class="seat-split">
        <div class="seat-l"><div class="seat-card seat-given-only"><div class="seat-given"><span class="label">Given problem</span><${Problem} c=${c} p=${p} /></div></div></div>
        ${ans && final ? html`<section class="ans-card"><div class="ans-h"><span class="ans-tag">✓ Final answer</span><button class="btn btn-ghost" onClick=${() => setAns(false)}>Hide</button></div>
            <div class="ans-body"><${Md} s=${finalTxt} block />${final.m ? html`<${Tex} block tex=${final.m} />` : null}</div></section>`
          : html`<button class="ans-reveal" onClick=${() => setAns(true)}><span class="ans-q">?</span><span class="ans-rt">Show the final answer</span><span class="ans-rs">and the answer-key sheet · press <kbd>→</kbd></span></button>`}
      </div>
      <section class="ans-table seat-xl">
        <${NM.Excel} key=${'seat' + les.id} sheets=${sheets} focusKey=${ans ? 'ans' : 'work'} storageKey=${'seat:' + les.id} fileName=${'Your-Turn-' + (les.short || les.title).replace(/[^\w]+/g, '-')} simple
          lead=${html`<div class="label">Worksheet — solve it here${ans ? ', then compare with the Answer key tab' : ''}</div>`} />
      </section>
    </div>`;
  }

  // =====================================================================
  // tool slide (review workbench, project builder, coverage map)
  // =====================================================================
  function ToolSlide({ les, params, set, pkey }) {
    const [tab, setTab] = useState(null); const View = les.View;
    return html`<div class="page page-wide">
      <div class="tool-h"><h1 class="slide-title">${les.title}</h1><div class="flex gap-2"><button class="btn btn-ghost" onClick=${() => setTab('sheet')}>Answer key (Excel)</button><button class="btn btn-ghost" onClick=${() => setTab('python')}>Python</button></div></div>
      <p class="lede">${les.blurb}</p>
      <${View} key=${les.id} p=${params} set=${set} pkey=${pkey} />
      <${Drawer} open=${!!tab} title=${tab === 'sheet' ? 'Answer key — Excel' : 'Python'} onClose=${() => setTab(null)} wide>
        ${tab === 'sheet' ? html`<${SheetView} lesson=${les} params=${params} pkey=${pkey} />` : tab === 'python' ? html`<${PythonLab} lesson=${les} params=${params} pkey=${pkey} />` : null}<//>
    </div>`;
  }


  // =====================================================================
  // Landing page (neumorphic)
  // =====================================================================
  const ICONS = {
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
    play: 'M8 5.5v13l11-6.5z',
    list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
    grid: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16M15 4v16',
    pen: 'M4 20l4-1 11-11-3-3L5 16l-1 4zM14 6l3 3',
  };
  function Icon({ name }) { return html`<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d=${ICONS[name]} /></svg>`; }
  // Real bisection on f(x) = x³ − x − 2, animated round by round.
  const HERO = (() => {
    const f = (x) => x * x * x - x - 2; const rounds = []; let a = 1, b = 2, prev = NaN;
    for (let i = 1; i <= 6; i++) { const m = (a + b) / 2, fm = f(m); const ea = i > 1 ? Math.abs((m - prev) / m) * 100 : NaN; const left = f(a) * fm < 0; rounds.push({ i, a, b, m, fm, ea, left, na: left ? a : m, nb: left ? m : b }); prev = m; if (left) b = m; else a = m; }
    const W = 360, H = 210, X0 = 0.7, X1 = 2.3, Y0 = -3.4, Y1 = 8.4, padL = 26, padB = 22;
    const sx = (x) => padL + ((x - X0) / (X1 - X0)) * (W - padL - 8), sy = (y) => H - padB - ((y - Y0) / (Y1 - Y0)) * (H - padB - 8);
    let d = ''; for (let k = 0; k <= 120; k++) { const x = X0 + ((X1 - X0) * k) / 120; d += (k ? 'L' : 'M') + sx(x).toFixed(1) + ',' + sy(f(x)).toFixed(1); }
    return { f, rounds, W, H, sx, sy, d, X0, X1 };
  })();
  function HeroArt() {
    const { f, rounds, W, H, sx, sy, d } = HERO;
    const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
    const total = rounds.length * 4 + 2; // 4 phases per round + final hold
    const [t, setT] = useState(reduce ? total - 1 : 0);
    useEffect(() => { if (reduce) return; const id = setTimeout(() => setT((x) => (x + 1) % total), t >= total - 2 ? 2600 : t % 4 === 0 ? 1500 : 1150); return () => clearTimeout(id); }, [t]);
    const done = t >= rounds.length * 4; const r = rounds[Math.min(rounds.length - 1, Math.floor(t / 4))]; const ph = done ? 4 : t % 4;
    const a = ph === 3 || done ? r.na : r.a, b = ph === 3 || done ? r.nb : r.b;
    const fmt2 = (v, n = 4) => (+v.toFixed(n)).toString();
    const caption = done ? html`<b>Root ≈ ${fmt2(rounds[rounds.length - 1].m, 3)}</b> — the bracket is tiny, so we stop.`
      : ph === 0 ? html`<b>Round ${r.i}:</b> the root is between ${fmt2(r.a)} and ${fmt2(r.b)}.`
      : ph === 1 ? html`<b>Cut it in half:</b> x = (${fmt2(r.a)} + ${fmt2(r.b)}) / 2 = ${fmt2(r.m)}`
      : ph === 2 ? html`<b>f(${fmt2(r.m)}) = ${fmt2(r.fm, 3)}</b> is ${r.fm < 0 ? 'negative' : 'positive'}.`
      : html`<b>Keep the ${r.left ? 'left' : 'right'} half</b> — the sign still changes there.`;
    const ticks = [1, 1.5, 2];
    const ea = done ? rounds[rounds.length - 1].ea : r.ea;
    return html`<div class="hero-art" aria-hidden="true">
      <div class="art-ring"></div>
      <div class="art-device">
        <div class="art-top"><span></span><span></span><span></span><b>Bisection · f(x) = x³ − x − 2</b></div>
        <svg viewBox=${`0 0 ${W} ${H}`} class="art-plot">
          ${ticks.map((v) => html`<g key=${v}><line x1=${sx(v)} x2=${sx(v)} y1="8" y2=${H - 22} class="art-grid" /><text x=${sx(v)} y=${H - 7} class="art-tick">${v}</text></g>`)}
          <line x1="26" x2=${W - 8} y1=${sy(0)} y2=${sy(0)} class="art-axis" /><text x="14" y=${sy(0) + 3.5} class="art-tick">0</text>
          <rect x="0" y="8" width="1" height=${H - 30} class="art-band" style=${{ transform: `translateX(${sx(a)}px) scaleX(${sx(b) - sx(a)})` }} />
          <line x1="0" x2="0" y1="8" y2=${H - 22} class="art-bound" style=${{ transform: `translateX(${sx(a)}px)` }} />
          <line x1="0" x2="0" y1="8" y2=${H - 22} class="art-bound" style=${{ transform: `translateX(${sx(b)}px)` }} />
          <path d=${d} class="art-curve" />
          ${!done && ph >= 1 && ph <= 2 ? html`<line x1=${sx(r.m)} x2=${sx(r.m)} y1="8" y2=${H - 22} class="art-mid" />` : null}
          ${!done && ph >= 1 && ph <= 2 ? html`<circle cx=${sx(r.m)} cy=${sy(0)} r="3.2" class="art-xdot" />` : null}
          ${!done && ph === 2 ? html`<line x1=${sx(r.m)} x2=${sx(r.m)} y1=${sy(0)} y2=${sy(r.fm)} class=${'art-drop ' + (r.fm < 0 ? 'neg' : 'pos')} /><circle cx=${sx(r.m)} cy=${sy(r.fm)} r="4" class=${'art-fdot ' + (r.fm < 0 ? 'neg' : 'pos')} />` : null}
          ${done ? html`<circle cx=${sx(rounds[rounds.length - 1].m)} cy=${sy(0)} r="4.2" class="art-root" />` : null}
        </svg>
        <div class="art-caption" key=${t}>${caption}</div>
      </div>
      <div class=${'art-chip art-chip-1 ' + (done ? 'ok' : '')}>${done ? html`ε<sub>a</sub> ${'<'} ε<sub>s</sub> ✓` : html`ε<sub>a</sub> = ${isFinite(ea) ? fmt2(ea, 2) + ' %' : '—'}`}</div>
      <div class="art-chip art-chip-2">${done ? 'Done ✓' : `Step ${r.i} of ${rounds.length}`}</div>
      <div class="art-knob"><i></i></div>
    </div>`;
  }
  function Landing({ weeks, stats, openSyllabus, openWeek }) {
    const flow = [['bulb', 'Concept', 'An everyday example first, then the idea in plain words.'], ['play', 'Watch it work', 'An animation that explains every step as you click.'], ['list', 'Method & examples', 'Short steps and worked examples, easiest first.'], ['grid', 'Solve together', 'A real Excel-style workbook, revealed row by row on the projector.'], ['pen', 'Your turn', 'Seatwork with a timer and a worksheet to type your own formulas.']];
    const clos = [['CLO 1', 'Errors & roots of equations', 'How computers approximate, and how to find where f(x) = 0.', 1], ['CLO 2', 'Linear systems & eigenvalues', 'Solve circuits with matrices, iterations and eigenvalues.', 4], ['CLO 3', 'Curve fitting & calculus', 'Fit sensor data, interpolate, differentiate and integrate.', 7], ['CLO 4', 'Laplace, ODEs & Fourier', 'Simulate circuits over time and see signals as frequencies.', 10]];
    const SECS = ['Welcome', 'Lesson flow', 'Outcomes', 'Clicker'];
    const rootRef = useRef(null); const [act, setAct] = useState(0);
    useEffect(() => {
      const de = document.documentElement; de.classList.add('snap-landing');
      const secs = rootRef.current ? [...rootRef.current.querySelectorAll('.l-snap')] : [];
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) setAct(secs.indexOf(e.target)); }), { threshold: 0.55 });
      secs.forEach((x) => io.observe(x));
      return () => { de.classList.remove('snap-landing'); io.disconnect(); };
    }, []);
    const jump = (i) => { const x = rootRef.current && rootRef.current.querySelectorAll('.l-snap')[i]; if (x) x.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
    return html`<div class="landing" ref=${rootRef}>
      <nav class="l-dots" aria-label="Page sections">${SECS.map((n, i) => html`<button key=${n} class=${i === act ? 'on' : ''} onClick=${() => jump(i)} aria-label=${n} aria-current=${i === act ? 'true' : undefined}><i></i><span>${n}</span></button>`)}</nav>
      <section class="l-hero l-snap">
        <div class="l-glow" aria-hidden="true"></div>
        <div class="l-hero-txt">
          <div class="l-eyebrow"><span class="neu-dot"></span>COE505 · COE506 · LPU Davao</div>
          <h1>Numerical methods,<br /><span>one step at a time</span><em>.</em></h1>
          <p class="l-lede">A simple lecture deck for Computer Engineering. Every topic starts with an everyday example, then animates the method step by step, with an explanation at every click. An Excel workbook is built in, so there is no separate file to open.</p>
          <div class="l-cta"><button class="neu-btn neu-primary" onClick=${() => openWeek(1)}>Start Week 1 <span class="arr">→</span></button><button class="neu-btn" onClick=${openSyllabus}>Browse the syllabus</button></div>
          <p class="l-tools"><span>Tools inside</span><b>▦ Excel workbook</b><b>⌘ Python lab</b><b>◐ Light / dark</b></p>
        </div>
        <${HeroArt} />
      </section>

      <section class="l-sec l-snap">
        <div class="l-sec-h"><div class="l-kicker">How every lesson flows</div><h2>Five calm slides per topic</h2><p>One idea per screen. Press → to move forward, just like PowerPoint.</p></div>
        <div class="l-flow">${flow.map(([ic, t, d], i) => html`<div key=${t} class="l-card"><div class="l-icon"><${Icon} name=${ic} /></div><div class="l-num">0${i + 1}</div><h3>${t}</h3><p>${d}</p></div>`)}</div>
      </section>

      <section class="l-sec l-snap">
        <div class="l-sec-h"><div class="l-kicker">Course learning outcomes</div><h2>Four outcomes, fourteen weeks</h2></div>
        <div class="l-clo">${clos.map(([b, t, d, w]) => html`<button key=${b} class="l-card l-card-btn" onClick=${() => openWeek(w)}><span class="badge">${b}</span><h3>${t}</h3><p>${d}</p><span class="l-go">Open Week ${w} →</span></button>`)}</div>
      </section>

      <section class="l-sec l-keys-sec l-snap">
        <div class="l-keys-txt"><div class="l-kicker">Made for the projector</div><h2>Teach with a clicker</h2><p>No mouse needed. Each click reveals the next step of the animation, the next worked-example line, or the next spreadsheet row, then moves to the next slide.</p>
          <button class="neu-btn neu-primary mt-4" onClick=${openSyllabus}>Open the syllabus</button></div>
        <div class="l-keys">${[['→', 'next step'], ['←', 'back'], ['Space', 'play / pause'], ['T', 'light / dark'], ['H', 'syllabus']].map(([k, l]) => html`<div key=${k} class="l-key"><kbd>${k}</kbd><span>${l}</span></div>`)}</div>
      </section>

      <footer class="l-foot">LPU Davao · College of Engineering and Aviation · Computer Engineering Program — COE505 Numerical Methods & COE506 Numerical Methods Laboratory</footer>
    </div>`;
  }

  NM.deck = { Landing, Syllabus, WeekOverview, ConceptSlide, WatchSlide, MethodSlide, SolveSlide, SeatSlide, ToolSlide, Drawer, Md };
})();
