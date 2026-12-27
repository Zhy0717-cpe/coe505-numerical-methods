/* =====================================================================
 * landing.js — the home page, built on the CPE322 landing design
 * (same structure, styles and animations; Numerical Methods content).
 * ===================================================================== */
(function () {
  const NM = window.NM;
  const { useState, useEffect, useRef } = React;
  const html = NM.html;

  const META = {
    title: 'Numerical Methods', code: 'COE505 · COE506', institution: 'LPU Davao', college: 'College of Engineering and Aviation',
    program: 'Computer Engineering Program', instructor: 'Engr. Godofredo L. Jipus Jr.',
  };
  const LINE1 = 'When exact is impossible,';
  const WORDS = [['get', false], ['close', true], ['enough', true]];
  const H1_LABEL = 'When exact is impossible, get close enough.';
  const EXAMS = new Set([5, 9, 14]);
  const TERMS = [
    { term: 'Prelim', tone: 'blue', from: 1, to: 5, topic: 'Errors, roots and matrices', blurb: 'How computers round and cut numbers, three ways to find where f(x) = 0, and solving circuits with matrices.' },
    { term: 'Midterm', tone: 'gold', from: 6, to: 9, topic: 'Iterations, curve fitting and calculus', blurb: 'Jacobi and Gauss–Seidel, eigenvalues, lines through data, and slopes and areas from numbers.' },
    { term: 'Final', tone: 'rose', from: 10, to: 14, topic: 'Laplace, ODEs and Fourier', blurb: 'Transforms, step-by-step solutions of differential equations, and signals as frequencies.' },
  ];
  const FAQ = [
    ['Do I need internet?', 'No. The lectures, animations and the Excel workbook all run in your browser, even with no Wi-Fi. Only the Python lab downloads Python the first time you press Run.'],
    ['How do I move through a lecture?', 'Press → or Space for the next step and ← to go back. A presentation clicker works too. Press T to switch between light and dark.'],
    ['Do I still need Microsoft Excel?', 'No. Every Solve Together and Your Turn slide has a workbook that works like Excel: formulas, fill handle, charts and full screen. You can still copy a sheet into real Excel if you like.'],
    ['Where is my seatwork saved?', 'Your Turn worksheets and your own workbook (the Excel button at the top) are saved in this browser, on this device.'],
    ['Can I use it on my phone?', 'Yes. Every page fits a phone screen, so you can review the lectures and redo the examples anywhere.'],
    ['What are Weeks 5, 9 and 14?', 'Exam review weeks. Week 5 is the Prelim Summative Quiz with every answer explained. Weeks 9 and 14 are review workbenches with practice problems and step-by-step answers.'],
  ];
  // bisection on f(x) = x³ − x − 2 over [1, 2]
  const BIS = [[1, 2, 1.5, -0.125], [1.5, 2, 1.75, 1.609], [1.5, 1.75, 1.625, 0.666], [1.5, 1.625, 1.5625, 0.252], [1.5, 1.5625, 1.53125, 0.0591]];
  const f = (x) => x * x * x - x - 2;

  // ---------------- hooks (same behaviour as CPE322) ----------------
  function useReveal() {
    const ref = useRef(null);
    useEffect(() => {
      const el = ref.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
      const items = [...el.querySelectorAll('.lp-reveal')]; el.classList.add('lp-armed');
      const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('lp-in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
      items.forEach((x) => io.observe(x)); return () => io.disconnect();
    }, []);
    return ref;
  }
  function useWave() {
    const ref = useRef(null);
    useEffect(() => {
      const el = ref.current; if (!el) return;
      const set = () => { el.style.setProperty('--hw', `${Math.max(el.offsetWidth, 200)}px`); el.querySelectorAll('.lp-w').forEach((w) => w.style.setProperty('--wx', `${w.offsetLeft - w.offsetTop * 0.35}px`)); };
      set(); const ro = new ResizeObserver(set); ro.observe(el); return () => ro.disconnect();
    }, []);
    return ref;
  }
  const useTick = (n, ms, start = 0) => { const [k, setK] = useState(start); useEffect(() => { const id = setInterval(() => setK((i) => (i + 1) % n), ms); return () => clearInterval(id); }, []); return k; };
  function CountUp({ to }) {
    const ref = useRef(null); const [v, setV] = useState(to);
    useEffect(() => {
      const el = ref.current; if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
      setV(0); let id = 0;
      const io = new IntersectionObserver(([e]) => { if (!(e && e.isIntersecting)) return; io.disconnect(); let k = 0; id = setInterval(() => { k++; setV(k); if (k >= to) clearInterval(id); }, 140); });
      io.observe(el); return () => { io.disconnect(); clearInterval(id); };
    }, [to]);
    return html`<b ref=${ref}>${v}</b>`;
  }
  const spot = (e) => { const c = e.target.closest('.lp-card'); if (!c) return; const r = c.getBoundingClientRect(); c.style.setProperty('--mx', `${e.clientX - r.left}px`); c.style.setProperty('--my', `${e.clientY - r.top}px`); };

  // ---------------- icons ----------------
  const ICO = {
    xl: 'M4 4h16v16H4zM4 9h16M4 14h16M9 4v16M14 4v16',
    graph: 'M4 4v16h16M7 15c2.5 0 3.5-7 6-7s3 4 5 4',
    py: 'M8 4h5a3 3 0 0 1 3 3v3H9a3 3 0 0 0-3 3v1a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM16 20h-5a3 3 0 0 1-3-3v-3h7a3 3 0 0 0 3-3v-1a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3zM10 7h.01M14 17h.01',
    exam: 'M7 3h7l4 4v14H7zM14 3v4h4M10 12h5M10 16h5',
    bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
  };
  const Ico = ({ k }) => html`<svg class="lp-ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${ICO[k]} /></svg>`;

  // ---------------- animated art ----------------
  // a tiny Excel sheet that fills in one bisection row at a time
  function MiniSheet({ rows = 5, small }) {
    const k = useTick(rows + 2, 1300);
    const shown = Math.min(k, rows);
    const fx = shown ? `=(B${shown + 1}+C${shown + 1})/2` : '=(B2+C2)/2';
    return html`<div class=${'lp-xl' + (small ? ' lp-xl-s' : '')} aria-hidden="true">
      <div class="lp-xl-top"><i></i><span>bisection.xlsx</span></div>
      <div class="lp-xl-fx"><b>${shown ? 'D' + (shown + 1) : 'D2'}</b><em>fx</em><span>${fx}</span></div>
      <table><thead><tr><th></th><th>A</th><th>B</th><th>C</th><th>D</th>${small ? null : html`<th>E</th>`}</tr></thead>
        <tbody><tr><th>1</th><td class="h">i</td><td class="h">a</td><td class="h">b</td><td class="h">x</td>${small ? null : html`<td class="h">f(x)</td>`}</tr>
        ${BIS.slice(0, rows).map((r, i) => html`<tr key=${i} class=${i < shown ? (i === shown - 1 ? 'on new' : 'on') : ''}><th>${i + 2}</th><td>${i + 1}</td><td>${r[0]}</td><td>${r[1]}</td><td class="x">${r[2]}</td>${small ? null : html`<td>${r[3]}</td>`}</tr>`)}</tbody></table>
    </div>`;
  }
  // bisection graph: the bracket halves every step
  function BisectGraph() {
    const k = useTick(BIS.length + 1, 1400);
    const W = 320, H = 240, x0 = 0.8, x1 = 2.2, y0 = -3, y1 = 6;
    const X = (x) => 24 + ((x - x0) / (x1 - x0)) * (W - 40), Y = (y) => H - 26 - ((y - y0) / (y1 - y0)) * (H - 46);
    const pts = []; for (let i = 0; i <= 60; i++) { const x = x0 + ((x1 - x0) * i) / 60; pts.push(X(x).toFixed(1) + ',' + Y(f(x)).toFixed(1)); }
    const st = k < BIS.length ? BIS[k] : [1.5, 1.53125, 1.5214, 0];
    return html`<div class="lp-graph" aria-hidden="true"><svg viewBox=${`0 0 ${W} ${H}`}>
      ${[1, 1.5, 2].map((v) => html`<g key=${v}><line x1=${X(v)} x2=${X(v)} y1="14" y2=${H - 26} class="lp-g-grid" /><text x=${X(v)} y=${H - 10} class="lp-g-tick">${v}</text></g>`)}
      <line x1="16" x2=${W - 10} y1=${Y(0)} y2=${Y(0)} class="lp-g-axis" />
      <rect x=${X(st[0])} y="14" width=${X(st[1]) - X(st[0])} height=${H - 40} class="lp-g-band" />
      <line x1=${X(st[0])} x2=${X(st[0])} y1="14" y2=${H - 26} class="lp-g-bound" /><line x1=${X(st[1])} x2=${X(st[1])} y1="14" y2=${H - 26} class="lp-g-bound" />
      <polyline points=${pts.join(' ')} class="lp-g-curve" />
      <circle cx=${X(st[2])} cy=${Y(0)} r="5" class="lp-g-mid" />
      <circle cx=${X(st[2])} cy=${Y(f(st[2]))} r="4.5" class=${'lp-g-f ' + (f(st[2]) < 0 ? 'neg' : 'pos')} />
    </svg><p>${k < BIS.length ? html`<b>Step ${k + 1}:</b> x = ${st[2]}` : html`<b>Root</b> ≈ 1.5214`}</p></div>`;
  }
  // a Python run printing one bisection step at a time
  function PyRun() {
    const k = useTick(BIS.length + 3, 1100);
    const code = [['def', ' f(x): ', 'return', ' x**3 - x - 2'], ['', 'a, b = ', '', '1, 2'], ['for', ' i ', 'in', ' range(5):'], ['', '    x = (a + b) / 2', '', ''], ['', '    print(', '', 'i + 1, x)'], ['', '    if f(a)*f(x) < 0: b = x', '', ''], ['', '    else: a = x', '', '']];
    return html`<div class="lp-py" aria-hidden="true">
      <div class="lp-sim-top"><i></i><i></i><i></i><span>bisection.py</span></div>
      <ol class="lp-py-code">${code.map((l, i) => html`<li key=${i}><b>${l[0]}</b>${l[1]}<b>${l[2]}</b><em>${l[3]}</em></li>`)}</ol>
      <div class="lp-py-out"><span class="lp-py-run">▶ Run</span>${BIS.slice(0, Math.min(k, BIS.length)).map((r, i) => html`<div key=${i} class=${i === k - 1 ? 'new' : ''}>${i + 1}  ${r[2]}</div>`)}</div>
    </div>`;
  }
  // number-line animation for the "Watch it work" card
  const WATCH = [
    [[1, 2], null, 'Start', 'f(1) = −2 and f(2) = +4, so the root is between 1 and 2.'],
    [[1, 2], 1.5, 'Check the middle', 'x = 1.5 gives f = −0.125, still negative.'],
    [[1.5, 2], null, 'Keep the half with the sign change', 'the root is now between 1.5 and 2.'],
    [[1.5, 2], 1.75, 'Middle again', 'x = 1.75 gives f = +1.61, positive.'],
    [[1.5, 1.75], null, 'Keep that half', 'now the root is between 1.5 and 1.75.'],
    [[1.5, 1.75], 1.625, 'Every step halves the error', 'that is the bisection method.'],
  ];
  function WatchArt() {
    const k = useTick(WATCH.length, 1500); const [br, mid, h, t] = WATCH[k];
    const X = (x) => 30 + (x - 1) * 340;
    return html`<div class="lp-queue" aria-hidden="true"><svg viewBox="0 0 400 170">
      <line x1="20" x2="380" y1="95" y2="95" class="lp-q-arrow" />
      ${[1, 1.25, 1.5, 1.75, 2].map((v) => html`<g key=${v}><line x1=${X(v)} x2=${X(v)} y1="89" y2="101" class="lp-q-arrow" /><text x=${X(v)} y="128" class="lp-q-lbl small">${v}</text></g>`)}
      <rect x=${X(br[0])} y="58" width=${X(br[1]) - X(br[0])} height="74" rx="10" class="lp-q-band" />
      <text x=${X(br[0])} y="46" class="lp-q-sign neg">−</text><text x=${X(br[1])} y="46" class="lp-q-sign pos">+</text>
      ${mid ? html`<circle cx=${X(mid)} cy="95" r="8" class="lp-q-dot" /><text x=${X(mid)} y="160" class="lp-q-lbl">x = ${mid}</text>` : null}
    </svg><p><b>${h}:</b> ${t}</p></div>`;
  }
  function SolveLines() {
    const lines = ['x = (1 + 2) / 2 = 1.5', 'f(1.5) = −0.125  (negative)', 'new bracket [1.5, 2]'];
    const [n, setN] = useState(1);
    useEffect(() => { const id = setInterval(() => setN((v) => (v % 4) + 1), 1400); return () => clearInterval(id); }, []);
    return html`<ol class="lp-solve" aria-hidden="true">${lines.map((l, i) => html`<li key=${i} class=${i < n ? (i === n - 1 ? 'on new' : 'on') : ''}><i>${i + 1}</i><span>${l}</span></li>`)}
      <li class=${'lp-solve-ans' + (n > 3 ? ' on new' : '')}><b>Answer</b> root ≈ 1.521</li></ol>`;
  }
  function TimerArt() {
    const [s, setS] = useState(300);
    useEffect(() => { const id = setInterval(() => setS((v) => (v <= 240 ? 300 : v - 1)), 1000); return () => clearInterval(id); }, []);
    const fr = s / 300, C = 2 * Math.PI * 52;
    return html`<div class="lp-timer" aria-hidden="true"><svg viewBox="0 0 128 128">
      ${Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * 2 * Math.PI; return html`<line key=${i} x1=${64 + Math.sin(a) * 60} y1=${64 - Math.cos(a) * 60} x2=${64 + Math.sin(a) * 63} y2=${64 - Math.cos(a) * 63} class="lp-tick" />`; })}
      <circle cx="64" cy="64" r="52" class="lp-ring-bg" /><circle cx="64" cy="64" r="52" class="lp-ring" stroke-dasharray=${`${C * fr} ${C}`} transform="rotate(-90 64 64)" /></svg>
      <span>${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</span></div>`;
  }
  const Head = ({ kicker, title, children, center }) => html`<div class=${'lp-head lp-reveal' + (center ? ' lp-center' : '')}><div class="lp-kicker">${kicker}</div><h2 class="lp-h2">${title}</h2>${children ? html`<p class="lp-lede">${children}</p>` : null}</div>`;

  // ======================================================================
  function Landing({ weeks, openWeek, openSyllabus, openExcel }) {
    const root = useReveal(); const h1 = useWave(); const [q, setQ] = useState(0);
    const first = weeks[0] ? weeks[0].week : 1;
    const strip = weeks.map((w) => html`<button key=${w.week} class=${'lp-wk' + (EXAMS.has(w.week) ? ' lp-isexam' : '')} onClick=${() => openWeek(w.week)} tabIndex="-1"><span class="mono">Week ${String(w.week).padStart(2, '0')}</span><b>${w.title}</b></button>`);
    return html`<div class="lp" ref=${root}>
      <section class="lp-hero">
        <div class="lp-glow" aria-hidden="true"></div>
        <span class="lp-badge lp-rise" style=${{ '--d': '0ms' }}><i></i> ${META.code} · ${META.institution} · ${META.program}</span>
        <h1 ref=${h1} class="lp-h1" aria-label=${H1_LABEL}>
          <span class="lp-w lp-w1" aria-hidden="true">${LINE1}</span><br />
          ${WORDS.map(([w, metal], i) => html`<span key=${w} aria-hidden="true"><span class=${'lp-w lp-stair' + (metal ? ' lp-metal' : '')} style=${{ '--i': i }}>${w}</span>${i < WORDS.length - 1 ? ' ' : ''}</span>`)}<span class="lp-w lp-dot" aria-hidden="true">.</span>
        </h1>
        <p class="lp-sub lp-rise" style=${{ '--d': '600ms' }}>A computer almost never gets the exact answer. In 14 weeks you learn how close you are, how fast you get closer, and when to stop: from errors and roots to ODEs and Fourier.</p>
        <div class="lp-cta lp-rise" style=${{ '--d': '680ms' }}><button class="btn btn-primary lp-big" onClick=${() => openWeek(first)}>Start Week ${first} <span class="lp-arr">→</span></button><button class="btn lp-big" onClick=${openSyllabus}>Browse the syllabus</button></div>
        <p class="lp-note lp-rise" style=${{ '--d': '750ms' }}>Works offline · nothing to install · phone and projector</p>
        <div class="lp-tools lp-rise" style=${{ '--d': '800ms' }}><span>Tools inside</span>
          <button onClick=${openExcel}><${Ico} k="xl" /> Excel workbook</button><button onClick=${() => openWeek(2)}><${Ico} k="graph" /> Animations</button><button onClick=${() => openWeek(5)}><${Ico} k="exam" /> Prelim quiz</button></div>
      </section>

      <section class="lp-show lp-reveal" aria-label="The tools">
        <button class="lp-tile lp-tile-l" onClick=${openExcel}><span class="lp-tile-lbl">Excel workbook</span><div class="lp-tile-art"><${MiniSheet} /></div></button>
        <button class="lp-tile lp-tile-c" onClick=${() => openWeek(2)}><span class="lp-tile-lbl">Watch it work</span><div class="lp-tile-art lp-tile-graph"><${BisectGraph} /></div></button>
        <button class="lp-tile lp-tile-r" onClick=${() => openWeek(2)}><span class="lp-tile-lbl">Python lab</span><div class="lp-tile-art"><${PyRun} /></div></button>
      </section>

      <section class="lp-strip lp-reveal" aria-label="The 14 weeks"><div class="lp-track">${strip}<span aria-hidden="true" class="lp-track-dup">${strip}</span></div></section>

      <section class="lp-sec" id="lp-flow">
        <${Head} kicker="How every lesson flows" title=${html`One idea per screen.<br />Press → to move on.`} />
        <div class="lp-bento" onPointerMove=${spot}>
          <article class="lp-card lp-span2 lp-reveal"><div class="lp-card-art lp-art-row"><${WatchArt} /></div>
            <div class="lp-card-txt"><span class="lp-step">02 · Watch it work</span><h3>See every method working</h3><p>An animation for every topic, with a short explanation at each click. Step back, replay, or zoom into the graph yourself.</p></div></article>
          <article class="lp-card lp-reveal"><div class="lp-card-art"><div class="lp-concept"><span><${Ico} k="bulb" /> Start simple</span><b>Sharing a pizza</b><p>Eat half, then half of what is left. Stop early and a slice is left over: that is truncation error.</p></div></div>
            <div class="lp-card-txt"><span class="lp-step">01 · Concept</span><h3>Starts with something you know</h3><p>An everyday example first, then the idea in plain words and whole numbers.</p></div></article>
          <article class="lp-card lp-reveal"><div class="lp-card-art"><${SolveLines} /></div>
            <div class="lp-card-txt"><span class="lp-step">03 · Method & examples</span><h3>Solved one line at a time</h3><p>Short steps, then worked examples. Each press shows the next line of the solution.</p></div></article>
          <article class="lp-card lp-reveal"><div class="lp-card-art"><${MiniSheet} rows=${4} small /></div>
            <div class="lp-card-txt"><span class="lp-step">04 · Solve together</span><h3>An Excel sheet, row by row</h3><p>The class builds the iteration table together in a workbook that works like Excel.</p></div></article>
          <article class="lp-card lp-reveal"><div class="lp-card-art"><${TimerArt} /></div>
            <div class="lp-card-txt"><span class="lp-step">05 · Your turn</span><h3>Seatwork with a timer</h3><p>A new problem to solve in class, your own worksheet for the formulas, and the answer key.</p></div></article>
          <article class="lp-card lp-span3 lp-reveal">
            <div class="lp-card-txt"><span class="lp-step">Review anywhere</span><h3>The whole course on your phone</h3><p>Every lecture, animation and workbook fits a phone screen. Nothing to install, nothing to sign in to.</p></div>
            <div class="lp-card-art lp-phones" aria-hidden="true"><div class="lp-phone p1"><i></i><i></i><i class="w"></i><b></b></div><div class="lp-phone p2"><i></i><i class="w"></i><i></i><b></b></div><div class="lp-phone p3"><span class="lp-play">▶</span><i></i><i class="w"></i></div></div></article>
        </div>
      </section>

      <section class="lp-sec">
        <${Head} kicker="The course" title="Three terms. Fourteen weeks." center>Each term ends with a review workbench you can practise on as many times as you like.<//>
        <div class="lp-terms">${TERMS.map((t) => {
          const ws = weeks.filter((w) => w.week >= t.from && w.week <= t.to); const lec = ws.find((w) => !EXAMS.has(w.week)); const ex = ws.find((w) => EXAMS.has(w.week));
          return html`<article key=${t.term} class=${'lp-term lp-reveal tone-' + t.tone}>
            <header><h3>${t.term}</h3><span class="lp-pill">Weeks ${t.from}–${t.to}</span></header>
            <div class="lp-term-n"><${CountUp} to=${ws.length} /><span>weeks</span></div>
            <p class="lp-term-topic">${t.topic}</p><p class="lp-term-blurb">${t.blurb}</p>
            <ul>${ws.map((w) => html`<li key=${w.week} class=${EXAMS.has(w.week) ? 'lp-isexam' : ''}><svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="7" /><path d="M5 8.2l2 2 4-4.4" /></svg><span><span class="mono">${String(w.week).padStart(2, '0')}</span> ${w.title}</span></li>`)}</ul>
            ${lec ? html`<button class="lp-term-btn" onClick=${() => openWeek(lec.week)}>Start Week ${lec.week} <span>↗</span></button>` : null}
            ${ex ? html`<button class="lp-term-link" onClick=${() => openWeek(ex.week)}>Open the Week ${ex.week} review</button>` : null}
          </article>`;
        })}</div>
      </section>

      <section class="lp-sec lp-faq-sec">
        <${Head} kicker="Questions" title="Before class." center />
        <div class="lp-faq lp-reveal">${FAQ.map(([qq, a], i) => html`<div key=${qq} class=${'lp-q' + (q === i ? ' open' : '')}><button onClick=${() => setQ(q === i ? null : i)} aria-expanded=${q === i}><span>${qq}</span><i aria-hidden="true">+</i></button><div class="lp-a" role="region"><p>${a}</p></div></div>`)}</div>
      </section>

      <footer class="lp-foot">
        <div class="lp-foot-brand"><span class="lp-foot-mark"><${NM.LogoMark} /></span><div><b>${META.title}</b><p>${META.code} · ${META.program}<br />${META.college}, ${META.institution}</p></div></div>
        <nav>
          <div><h4>Course</h4><button onClick=${openSyllabus}>Syllabus</button><button onClick=${() => openWeek(first)}>Week ${first}</button><button onClick=${() => openWeek(10)}>Week 10 · Laplace</button></div>
          <div><h4>Tools</h4><button onClick=${openExcel}>Excel workbook</button><button onClick=${() => openWeek(2)}>Animations</button><button onClick=${() => openWeek(5)}>Prelim quiz review</button></div>
          <div><h4>Reviews</h4><button onClick=${() => openWeek(5)}>Prelim · Week 5</button><button onClick=${() => openWeek(9)}>Midterm · Week 9</button><button onClick=${() => openWeek(14)}>Final · Week 14</button></div>
        </nav>
        <div class="lp-foot-base"><span>${META.instructor}</span><span class="mono">${META.code} · ${META.institution}</span></div>
      </footer>
    </div>`;
  }
  NM.Landing = Landing;
})();
