/* =====================================================================
 * app.js — presentation shell
 * Routes: #home (syllabus) · #w=3&s=5 (week 3, slide 5 of its deck)
 * Keys:   → / PgDn   next build, then next slide
 *         ← / PgUp   previous build, then previous slide
 *         Space play/pause animation · T theme · H/Esc syllabus
 * ===================================================================== */
(function () {
  const NM = window.NM;
  const { useState, useEffect, useMemo, Component } = React;
  const html = NM.html;
  const D = NM.deck; const { defaultsOf } = NM.deckUtil;

  const store = { get() { try { return JSON.parse(localStorage.getItem('nm-hub2') || '{}'); } catch (e) { return {}; } }, set(v) { try { localStorage.setItem('nm-hub2', JSON.stringify(v)); } catch (e) { /* ignore */ } } };

  class Boundary extends Component {
    constructor(p) { super(p); this.state = { err: null }; }
    static getDerivedStateFromError(err) { return { err }; }
    componentDidUpdate(prev) { if (prev.k !== this.props.k && this.state.err) this.setState({ err: null }); }
    render() { return this.state.err ? html`<div class="page"><div class="err-box"><b>Something went wrong on this slide.</b><pre class="mono">${String((this.state.err && this.state.err.stack) || this.state.err)}</pre><button class="btn" onClick=${() => this.setState({ err: null })}>Retry</button></div></div>` : this.props.children; }
  }

  function deckOf(week) {
    const s = [{ type: 'overview' }];
    week.lessons.forEach((les, li) => { if (NM.content[les.id]) [2, 3, 4, 5, 6].forEach((stage) => s.push({ type: 'topic', li, stage })); else s.push({ type: 'tool', li }); });
    return s;
  }
  NM.deckOf = deckOf;
  function parseHash() { try { const h = new URLSearchParams(location.hash.slice(1)); const r = h.has('w') ? { wk: +h.get('w'), slide: +(h.get('s') || 0) } : { wk: 0, slide: 0, page: h.has('syllabus') ? 'syllabus' : 'landing' }; if (h.get('p')) r.p = h.get('p') === '1'; if (h.get('t')) r.t = h.get('t'); return r; } catch (e) { return null; } }

  function App() {
    const weeks = NM.weeks.slice().sort((a, b) => a.week - b.week);
    const saved = useMemo(() => store.get(), []);
    const init = useMemo(() => parseHash(), []);
    const [route, setRoute] = useState(() => (init ? { wk: init.wk, slide: init.slide, page: init.page } : { wk: 0, slide: 0, page: 'landing' }));
    const projector = false;
    const [theme, setTheme] = useState((init && init.t) || saved.theme || 'dark');
    const [paramsMap, setParamsMap] = useState({});
    const [xlOpen, setXlOpen] = useState(false);
    const py = NM.usePy();

    const week = weeks.find((w) => w.week === route.wk);
    const deck = useMemo(() => (week ? deckOf(week) : []), [week]);
    const slide = week ? deck[Math.min(route.slide, deck.length - 1)] : null;
    const les = slide && slide.li !== undefined ? week.lessons[slide.li] : null;
    const key = les ? week.week + ':' + les.id : '';
    const params = les ? paramsMap[key] || defaultsOf(les) : null;
    const pkey = JSON.stringify(params);
    const set = (patch) => setParamsMap((m) => { const cur = m[key] || defaultsOf(les); return { ...m, [key]: { ...cur, ...(typeof patch === 'function' ? patch(cur) : patch) } }; });

    useEffect(() => { store.set({ theme }); }, [theme]);
    useEffect(() => { document.documentElement.classList.remove('projector'); }, []);
    useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);
    useEffect(() => { const t = setTimeout(() => NM.py.status === 'idle' && NM.py.load(), 3000); return () => clearTimeout(t); }, []);
    useEffect(() => {
      try { history.replaceState(null, '', week ? `#w=${week.week}&s=${route.slide}` : route.page === 'syllabus' ? '#syllabus' : '#home'); } catch (e) { /* ignore */ }
      document.title = week ? `W${week.week} · ${les ? les.title : week.title}` : 'Numerical Methods — COE505/506';
      window.scrollTo(0, 0);
    }, [route.wk, route.slide, route.page]);

    const go = (wk, sl) => setRoute({ wk, slide: sl, page: wk ? '' : 'syllabus' });
    const goHome = () => setRoute({ wk: 0, slide: 0, page: 'landing' });
    const next = () => {
      if (!week) { go(weeks[0].week, 0); return; }
      if (route.slide < deck.length - 1) go(week.week, route.slide + 1);
      else { const i = weeks.indexOf(week); if (i < weeks.length - 1) go(weeks[i + 1].week, 0); }
    };
    const prev = () => {
      if (!week) return;
      if (route.slide > 0) go(week.week, route.slide - 1);
      else { const i = weeks.indexOf(week); if (i > 0) go(weeks[i - 1].week, deckOf(weeks[i - 1]).length - 1); else go(0, 0); }
    };

    useEffect(() => {
      const onKey = (e) => {
        const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
        if (e.metaKey || e.ctrlKey || e.altKey || NM.drawerOpen) return;
        if (t && t.classList && t.classList.contains('xgrid-wrap')) return; // the spreadsheet uses arrow keys itself
        if (xlOpen || NM.xlMax || (t && t.closest && t.closest('.xl'))) return;
        const k = e.key;
        if (k === 'ArrowRight' || k === 'PageDown') { e.preventDefault(); if (!(NM.build && NM.build.next())) next(); }
        else if (k === 'ArrowLeft' || k === 'PageUp') { e.preventDefault(); if (!(NM.build && NM.build.prev())) prev(); }
        else if (k === ' ') { const st = NM.activeStepper && NM.activeStepper.get(); if (st) { e.preventDefault(); st.toggle(); } }
        else if (k === 't' || k === 'T') setTheme((x) => (x === 'dark' ? 'light' : 'dark'));
        else if (k === 'h' || k === 'H' || k === 'Escape') go(0, 0);
      };
      window.addEventListener('keydown', onKey); return () => window.removeEventListener('keydown', onKey);
    }, [route, deck, xlOpen]);

    const topicSlides = slide && slide.type === 'topic' ? deck.map((s, i) => [s, i]).filter(([s]) => s.type === 'topic' && s.li === slide.li) : [];
    const c = les ? NM.content[les.id] : null;

    let body;
    const nTopics = weeks.reduce((a, w) => a + w.lessons.filter((l) => NM.content[l.id]).length, 0);
    if (!week && route.page !== 'syllabus') body = html`<${D.Landing} weeks=${weeks} stats=${[[weeks.length, 'weeks'], [nTopics, 'topics'], ['Excel + Python', 'built in']]} openSyllabus=${() => go(0, 0)} openWeek=${(n) => go(n, 0)} />`;
    else if (!week) body = html`<${D.Syllabus} weeks=${weeks} open=${(n) => go(n, 0)} />`;
    else if (slide.type === 'overview') body = html`<${D.WeekOverview} week=${week} goTopic=${(i) => go(week.week, deck.findIndex((s) => s.li === i))} />`;
    else if (slide.type === 'tool') body = html`<${D.ToolSlide} les=${les} params=${params} set=${set} pkey=${pkey} />`;
    else if (slide.stage === 2) body = html`<${D.ConceptSlide} les=${les} c=${c} />`;
    else if (slide.stage === 3) body = html`<${D.WatchSlide} les=${les} c=${c} params=${params} set=${set} pkey=${pkey} />`;
    else if (slide.stage === 4) body = html`<${D.MethodSlide} key=${key} les=${les} c=${c} />`;
    else if (slide.stage === 5) body = html`<${D.SolveSlide} key=${key} les=${les} c=${c} />`;
    else body = html`<${D.SeatSlide} key=${key} les=${les} c=${c} />`;

    return html`<${NM.Ctx.Provider} value=${{ projector, theme }}>
      <header class="bar">
        <button class="brand" onClick=${goHome} title="Home"><span class="brand-logo"><${NM.LogoMark} /></span><span class="brand-txt"><b>Numerical Methods</b><small>COE505 · COE506</small></span></button>
        <nav class="crumbs" aria-label="Breadcrumb">
          <button class=${!week && route.page === 'syllabus' ? 'cur' : ''} onClick=${() => go(0, 0)}>Syllabus</button>
          ${week ? html`<span class="sep">›</span><button class=${slide.type === 'overview' ? 'cur' : ''} onClick=${() => go(week.week, 0)}>Week ${week.week}</button>` : null}
          ${les ? html`<span class="sep">›</span><button class=${slide.type === 'tool' ? 'cur' : ''} onClick=${() => go(week.week, deck.findIndex((s) => s.li === slide.li))}>${les.title}</button>` : null}
          ${slide && slide.type === 'topic' ? html`<span class="sep">›</span><span class="cur">${NM.STAGES[slide.stage]}</span>` : null}
        </nav>
        <span class="grow"></span>
        <div class="bar-nav">
        <span class=${'pydot pydot-' + py.status} title=${'Python: ' + (py.msg || py.status)}></span>
        <button class="btn btn-ghost xl-open-btn" onClick=${() => setXlOpen(true)} title="Open your own Excel workbook (saved in this browser)"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 4h16v16H4zM4 10h16M4 15h16M10 4v16" /></svg>Excel</button>
        <button class="btn btn-ghost theme-btn" onClick=${() => setTheme(theme === 'dark' ? 'light' : 'dark')} title="Switch light / dark (T)">${theme === 'dark' ? html`<i>☀</i>Light` : html`<i>☾</i>Dark`}</button>
        </div>
      </header>
      <main class="stage"><${Boundary} k=${route.wk + ':' + route.slide}><div key=${route.wk + ':' + route.slide} class="slide-in">${body}</div><//></main>
      ${xlOpen ? html`<div class="xl-overlay" onMouseDown=${(e) => { if (e.target === e.currentTarget) setXlOpen(false); }}><${NM.Excel} storageKey="scratch" fileName="My-Workbook" onClose=${() => setXlOpen(false)} /></div>` : null}
      ${week ? html`<footer class="slidebar">
        <button class="btn btn-ghost" onClick=${prev}>← Previous</button>
        <div class="slidebar-mid">
          ${topicSlides.length ? html`<nav class="stage-tabs">${topicSlides.map(([s, i]) => html`<button key=${i} class=${i === route.slide ? 'on' : ''} onClick=${() => go(week.week, i)}>${NM.STAGES[s.stage]}</button>`)}</nav>` : html`<span class="muted">${slide.type === 'overview' ? 'Week overview' : les.title}</span>`}
        </div>
        <span class="muted mono slide-count">${route.slide + 1} / ${deck.length}</span>
        <button class="btn btn-primary" onClick=${next}>Next <span class="arr">→</span></button>
      </footer>` : null}
    <//>`;
  }

  ReactDOM.createRoot(document.getElementById('root')).render(html`<${App} />`);
})();
