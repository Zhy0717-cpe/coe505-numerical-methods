/* =====================================================================
 * views.js — Excel Sheet view, Python Lab view (Pyodide), Workbench
 * ===================================================================== */
(function () {
  const NM = window.NM;
  const { useState, useEffect, useMemo, useRef, useCallback } = React;
  const html = NM.html;
  const { Tex, Panel, Callout, Seg, Stat, NumIn, Check } = NM.ui;
  const { makeEvaluator, fmtCell, sheetToCSV, sheetToText } = NM.Sheet;
  const { addr, parseAddr, idxToCol, refsOf } = NM.F;

  // ---------------- clipboard + toast ----------------
  async function copyText(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch (e) {
      const ta = document.createElement('textarea'); ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      let ok = false; try { ok = document.execCommand('copy'); } catch (e2) { /* ignore */ } ta.remove(); return ok;
    }
  }
  function download(name, text, type = 'text/plain') {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  NM.copyText = copyText; NM.download = download;
  function useToast() { const [msg, setMsg] = useState(''); useEffect(() => { if (!msg) return; const id = setTimeout(() => setMsg(''), 1800); return () => clearTimeout(id); }, [msg]); return [msg ? html`<div class="toast">${msg}</div>` : null, setMsg]; }

  const PREC_COLORS = ['#3b82f6', '#16a34a', '#a855f7', '#ea580c', '#db2777', '#0891b2'];

  // =====================================================================
  // Excel-style spreadsheet
  // =====================================================================
  // Every sheet in the app is shown in the Excel look-alike workbook (excel.js).
  function SheetView({ lesson, params, pkey, hidden, simple, lead, clean, name, extraSheets, storageKey, className }) {
    const base = useMemo(() => { try { return lesson.sheet(params); } catch (e) { console.error(e); return { cells: { A1: { raw: 'Sheet builder error: ' + e.message } }, nR: 4, nC: 4, notes: [], colW: {} }; } }, [lesson, pkey]);
    const sheetName = (name || lesson.short || lesson.title || 'Sheet1').replace(/[\\/?*:[\]]/g, ' ').slice(0, 28);
    const sheets = useMemo(() => [{ key: 'main', name: sheetName, base, hidden }, ...(extraSheets || [])], [base, hidden, sheetName, extraSheets]);
    const file = (lesson.title || 'Workbook').replace(/[^\w\s-]+/g, '').trim().replace(/\s+/g, '-');
    return html`<${NM.Excel} sheets=${sheets} fileName=${file} simple=${simple || clean} lead=${lead} storageKey=${storageKey} className=${className || ''} />`;
  }

  // =====================================================================
  // Pyodide manager
  // =====================================================================
  const PYODIDE_URL = 'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/';
  const PY = (NM.py = { status: 'idle', msg: '', subs: new Set(), pyodide: null, promise: null });
  PY.set = (status, msg = '') => { PY.status = status; PY.msg = msg; PY.subs.forEach((f) => f({ status, msg })); };
  PY.load = () => {
    if (PY.promise) return PY.promise;
    PY.set('loading', 'Downloading Python runtime…');
    PY.promise = (async () => {
      try {
        if (!window.loadPyodide) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = PYODIDE_URL + 'pyodide.js'; s.onload = res; s.onerror = () => rej(new Error('Cannot reach Pyodide CDN (offline?)')); document.head.appendChild(s); });
        PY.set('loading', 'Starting Python…');
        PY.pyodide = await window.loadPyodide({ indexURL: PYODIDE_URL });
        PY.set('loading', 'Loading NumPy…');
        await PY.pyodide.loadPackage(['numpy']);
        PY.set('ready', 'Python ready');
      } catch (e) { PY.promise = null; PY.set('offline', e.message || String(e)); }
    })();
    return PY.promise;
  };
  PY.run = async (code) => {
    const py = PY.pyodide; const out = []; const imgs = []; const t0 = performance.now();
    py.setStdout({ batched: (s) => out.push({ t: 'out', s }) });
    py.setStderr({ batched: (s) => out.push({ t: 'err', s }) });
    try {
      PY.set('running', 'Loading packages…');
      await py.loadPackagesFromImports(code, { messageCallback: (m) => PY.set('running', m), errorCallback: (m) => out.push({ t: 'err', s: m }) });
      PY.set('running', 'Running…');
      const usesMpl = /matplotlib/.test(code);
      if (usesMpl) await py.runPythonAsync('import matplotlib\nmatplotlib.use("AGG")\nimport warnings\nwarnings.filterwarnings("ignore")\nimport matplotlib.pyplot as plt\nplt.close("all")');
      const ns = py.globals.get('dict')();
      await py.runPythonAsync(code, { globals: ns });
      if (usesMpl) {
        const r = await py.runPythonAsync('import io, base64\nimport matplotlib.pyplot as plt\n_imgs=[]\nfor _n in plt.get_fignums():\n    _f=plt.figure(_n); _b=io.BytesIO(); _f.savefig(_b, format="png", dpi=100, bbox_inches="tight"); _imgs.append(base64.b64encode(_b.getvalue()).decode())\nplt.close("all")\n_imgs');
        imgs.push(...r.toJs()); r.destroy();
      }
      ns.destroy();
    } catch (e) { out.push({ t: 'err', s: String(e.message || e).split('\n').filter((l) => !/^\s+File "\/lib\/python/.test(l) && !/_pyodide|pyodide\/|^\s*\^+$/.test(l)).join('\n') }); }
    PY.set('ready', 'Python ready');
    return { out, imgs, ms: performance.now() - t0 };
  };
  function usePy() { const [s, setS] = useState({ status: PY.status, msg: PY.msg }); useEffect(() => { PY.subs.add(setS); return () => PY.subs.delete(setS); }, []); return s; }
  NM.usePy = usePy;

  // ---------------- code editor with highlight overlay ----------------
  const KW = /\b(def|return|for|in|if|elif|else|while|import|from|as|break|continue|lambda|True|False|None|and|or|not|with|try|except|class|global|pass|raise|yield|is)\b/;
  function highlight(src) {
    const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const re = /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|[rf]?"(?:\\.|[^"\\\n])*"|[rf]?'(?:\\.|[^'\\\n])*')|\b(def|return|for|in|if|elif|else|while|import|from|as|break|continue|lambda|True|False|None|and|or|not|with|try|except|class|global|pass|raise|yield|is)\b|\b(print|range|len|abs|zip|enumerate|float|int|max|min|sum|round|list|dict|str|np|sp|plt|sympy|scipy|numpy|math)\b|(\b\d+\.?\d*(?:[eE][+-]?\d+)?\b)/g;
    let out = '', last = 0, m;
    while ((m = re.exec(src))) {
      out += esc(src.slice(last, m.index));
      const cls = m[1] ? 'hc' : m[2] ? 'hs' : m[3] ? 'hk' : m[4] ? 'hb' : 'hn';
      out += `<span class="${cls}">${esc(m[0])}</span>`; last = re.lastIndex;
    }
    return out + esc(src.slice(last)) + '\n';
  }
  function CodeEditor({ value, onChange, onRun }) {
    const pre = useRef(), ta = useRef(), gut = useRef();
    const lines = value.split('\n').length;
    const sync = () => { if (pre.current) { pre.current.scrollTop = ta.current.scrollTop; pre.current.scrollLeft = ta.current.scrollLeft; } if (gut.current) gut.current.scrollTop = ta.current.scrollTop; };
    const onKey = (e) => {
      e.stopPropagation();
      if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); onRun && onRun(); return; }
      if (e.key === 'Tab') { e.preventDefault(); const t = e.target, s = t.selectionStart, en = t.selectionEnd; const v = value.slice(0, s) + '    ' + value.slice(en); onChange(v); requestAnimationFrame(() => { t.selectionStart = t.selectionEnd = s + 4; }); }
    };
    return html`<div class="code">
      <div class="code-gutter mono" ref=${gut}>${Array.from({ length: lines }, (_, i) => html`<div key=${i}>${i + 1}</div>`)}</div>
      <div class="code-main"><pre class="code-pre mono" ref=${pre} aria-hidden="true" dangerouslySetInnerHTML=${{ __html: highlight(value) }}></pre>
      <textarea class="code-ta mono" ref=${ta} value=${value} spellcheck="false" autocapitalize="off" autocomplete="off" onChange=${(e) => onChange(e.target.value)} onScroll=${sync} onKeyDown=${onKey}></textarea></div></div>`;
  }

  function PythonLab({ lesson, params, pkey }) {
    const tmpl = useMemo(() => { try { return lesson.python(params); } catch (e) { return '# template error: ' + e.message; } }, [lesson, pkey]);
    const [code, setCode] = useState(tmpl); const [dirty, setDirty] = useState(false); const [stale, setStale] = useState(false);
    const [res, setRes] = useState(null); const py = usePy();
    useEffect(() => { if (!dirty) { setCode(tmpl); setStale(false); } else setStale(true); setRes(null); }, [tmpl]);
    useEffect(() => { if (PY.status === 'idle') PY.load(); }, []);
    const fallback = useMemo(() => { try { return sheetToText(lesson.sheet(params)); } catch (e) { return '(no fallback available)'; } }, [lesson, pkey]);
    const [toast, say] = useToast();
    const run = async () => {
      if (PY.status === 'ready') { setRes({ running: true }); const r = await PY.run(code); setRes(r); }
      else { setRes({ fallback: true }); if (PY.status === 'idle' || PY.status === 'offline') PY.load(); }
    };
    const ready = py.status === 'ready';
    return html`<div class="pylab">
      <div class="pylab-tools">
        <button class="btn btn-primary btn-run" onClick=${run} disabled=${py.status === 'running'}>${py.status === 'running' ? '⏳ Running…' : '▶ Run Python'}</button>
        <span class=${'pystat pystat-' + py.status}>${py.status === 'ready' ? '● Pyodide ready' : py.status === 'loading' ? html`<span class="spin"></span> ${py.msg}` : py.status === 'running' ? html`<span class="spin"></span> ${py.msg}` : py.status === 'offline' ? '● Offline — JS fallback' : '○ Python idle'}</span>
        ${py.status === 'offline' ? html`<button class="btn" onClick=${() => PY.load()}>Retry</button>` : null}
        <span class="grow"></span>
        <button class="btn" onClick=${() => { setCode(tmpl); setDirty(false); setStale(false); }} disabled=${!dirty}>↺ Reset code</button>
        <button class="btn" onClick=${async () => say((await copyText(code)) ? 'Code copied' : 'Copy failed')}>⧉ Copy</button>
        <button class="btn" onClick=${() => download((lesson.id || 'lab') + '.py', code)}>⬇ .py</button>
      </div>
      ${stale ? html`<div class="banner">Parameters changed in another view. <button class="btn btn-sm" onClick=${() => { setCode(tmpl); setDirty(false); setStale(false); }}>Load updated template</button></div>` : null}
      <div class="pylab-grid">
        <${CodeEditor} value=${code} onChange=${(v) => { setCode(v); setDirty(true); }} onRun=${run} />
        <div class="pyout">
          <div class="pyout-h">Output ${res && res.ms ? html`<span class="muted">(${(res.ms / 1000).toFixed(2)} s)</span>` : null}<span class="muted pyout-k">⌘/Ctrl + Enter to run</span></div>
          <div class="pyout-b mono">
            ${!res ? html`<div class="muted">Press <b>Run Python</b>. ${ready ? '' : 'The Python engine (Pyodide) is warming up in the background; until it is ready you get instant JS-engine output of the same algorithm.'}</div>` : null}
            ${res && res.running ? html`<div class="muted"><span class="spin"></span> running…</div>` : null}
            ${res && res.fallback ? html`<div><div class="fallback-h">⚡ Instant fallback (JS engine, same algorithm as the Excel view) — Python is ${py.status === 'offline' ? 'offline' : 'still loading'}:</div><pre>${fallback}</pre></div>` : null}
            ${res && res.out ? res.out.map((o, i) => html`<div key=${i} class=${o.t === 'err' ? 'pyerr' : ''}>${o.s}</div>`) : null}
            ${res && res.out && !res.out.length && !res.imgs.length ? html`<div class="muted">(no output)</div>` : null}
            ${res && res.imgs ? res.imgs.map((b, i) => html`<img key=${'i' + i} class="pyimg" src=${'data:image/png;base64,' + b} />`) : null}
          </div>
        </div>
      </div>
      ${toast}
    </div>`;
  }

  // =====================================================================
  // Exam workbench (Weeks 5, 9, 14)
  // generator: { id, topic, make(rand) → { q, answer, unit, tol, steps[], excel(SB,r)→r, py } }
  // =====================================================================
  function makeSet(gens, topics, seed, count) {
    const rand = NM.N.seededRandom(seed * 7919 + 17); const pool = gens.filter((g) => !topics || !topics.length || topics.includes(g.topic));
    const out = []; for (let i = 0; i < count && pool.length; i++) { const g = pool[(i + Math.floor(rand() * 1000)) % pool.length]; out.push({ g, ...g.make(rand) }); }
    return out;
  }
  NM.makeSet = makeSet;
  function Workbench({ p, set, gens, title }) {
    const topics = [...new Set(gens.map((g) => g.topic))];
    const probs = useMemo(() => makeSet(gens, p.topics, p.seed, p.count), [p.seed, p.count, (p.topics || []).join()]);
    const [idx, setIdx] = useState(0); const [ans, setAns] = useState(''); const [verdict, setVerdict] = useState(null);
    const [score, setScore] = useState({ ok: 0, n: 0 }); const [timer, setTimer] = useState(0); const [left, setLeft] = useState(0); const [view, setView] = useState('drill');
    const pr = probs[Math.min(idx, probs.length - 1)];
    const s = NM.ui.useStepper(pr ? pr.steps.length + 1 : 1, p.seed + ':' + idx + ':' + (p.topics || []).join(), { start: 0 });
    useEffect(() => { setAns(''); setVerdict(null); }, [idx, p.seed]);
    useEffect(() => { if (!left) return; const id = setTimeout(() => setLeft((x) => x - 1), 1000); return () => clearTimeout(id); }, [left]);
    const check = () => {
      const v = Number(ans); if (!isFinite(v) || ans.trim() === '') return;
      const ok = Math.abs(v - pr.answer) <= (pr.tol ?? 0.01) * Math.max(1e-9, Math.abs(pr.answer)) || Math.abs(v - pr.answer) < 1e-9;
      setVerdict(ok ? 'ok' : 'bad'); setScore((x) => ({ ok: x.ok + (ok ? 1 : 0), n: x.n + 1 }));
    };
    if (!pr) return html`<div>No problems for the selected topics.</div>`;
    const mm = String(Math.floor(left / 60)).padStart(2, '0') + ':' + String(left % 60).padStart(2, '0');
    return html`<div class="wb">
      <div class="wb-top">
        <div class="presets">${topics.map((t) => { const on = !p.topics || !p.topics.length || p.topics.includes(t); return html`<button key=${t} class=${'chip ' + (on ? 'chip-on' : '')} onClick=${() => { const cur = p.topics && p.topics.length ? p.topics : topics; const nx = cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]; set({ topics: nx.length ? nx : topics }); setIdx(0); }}>${t}</button>`; })}</div>
        <div class="flex gap-2 items-center flex-wrap">
          <${Seg} value=${view} options=${[['drill', 'Drill (one at a time)'], ['set', 'Exam set (board view)'], ['sheet', 'Worksheet']]} onChange=${setView} />
          <button class="btn" onClick=${() => { set({ seed: Math.floor(Math.random() * 99999) }); setIdx(0); }}>🎲 New problem set</button>
          <span class="mono muted">seed ${p.seed}</span>
          <${Stat} label="Score" value=${score.ok + ' / ' + score.n} tone=${score.n && score.ok / score.n >= 0.8 ? 'good' : ''} />
          <select class="inp inp-sm" value=${timer} onChange=${(e) => { const t = +e.target.value; setTimer(t); setLeft(t * 60); }}><option value="0">⏱ timer off</option><option value="2">2 min</option><option value="3">3 min</option><option value="5">5 min</option><option value="10">10 min</option></select>
          ${timer ? html`<span class=${'timer mono ' + (left <= 30 ? 'timer-low' : '')}>${left > 0 ? mm : "TIME'S UP"}</span>` : null}
        </div>
      </div>
      ${view === 'drill' ? html`<div class="wb-main">
        <${Panel} title=${html`Problem ${idx + 1} of ${probs.length} · <span class="chip chip-on">${pr.g.topic}</span>`} right=${html`<button class="btn" disabled=${idx === 0} onClick=${() => setIdx(idx - 1)}>◀ Prev</button><button class="btn" disabled=${idx >= probs.length - 1} onClick=${() => setIdx(idx + 1)}>Next ▶</button>`}>
          <div class="wb-q">${typeof pr.q === 'string' ? html`<${Tex} tex=${pr.q} block />` : pr.q}</div>
          ${pr.text ? html`<p class="wb-text">${pr.text}</p>` : null}
          <div class="flex gap-2 items-end flex-wrap mt-3">
            <label class="field" style=${{ maxWidth: '16rem' }}><span class="field-l">Your answer ${pr.unit ? '(' + pr.unit + ')' : ''}</span><input class="inp mono" value=${ans} onChange=${(e) => setAns(e.target.value)} onKeyDown=${(e) => { e.stopPropagation(); if (e.key === 'Enter') check(); }} /></label>
            <button class="btn btn-primary" onClick=${check}>Check</button>
            ${verdict === 'ok' ? html`<span class="verdict ok">✔ Correct</span>` : verdict === 'bad' ? html`<span class="verdict bad">✘ Not quite — try again or reveal steps</span>` : null}
          </div>
        <//>
        <${Panel} title="Step-by-step solution (reveal one step at a time)">
          <${NM.ui.Player} s=${s} label="Step" />
          <ol class="wb-steps">${pr.steps.slice(0, s.k).map((st, i) => html`<li key=${i} class=${i === s.k - 1 ? 'wb-new' : ''}>${typeof st === 'string' ? html`<${Tex} tex=${st} block />` : st}</li>`)}</ol>
          ${s.k >= pr.steps.length ? html`<div class="wb-ans">Answer: <b class="mono">${NM.fmt(pr.answer, 6)} ${pr.unit || ''}</b></div>` : null}
        <//>
      </div>` : view === 'sheet' ? html`<div class="wb-xl"><div class="wb-xl-q"><span class="chip chip-on">${pr.g.topic}</span> <b>Problem ${idx + 1}:</b> ${typeof pr.q === 'string' ? html`<${Tex} tex=${pr.q} />` : pr.q}
          <span class="grow"></span><button class="btn" disabled=${idx === 0} onClick=${() => setIdx(idx - 1)}>◀ Prev</button><button class="btn" disabled=${idx >= probs.length - 1} onClick=${() => setIdx(idx + 1)}>Next ▶</button></div>
        <${NM.Excel} storageKey=${'review:' + title} fileName=${title.replace(/[^\w]+/g, '-') + '-Worksheet'} blankName="Scratch" /></div>`
      : html`<div class="wb-set">${probs.map((q, i) => html`<${WbCard} key=${p.seed + '-' + i} i=${i} q=${q} />`)}</div>`}
    </div>`;
  }
  function WbCard({ i, q }) {
    const [open, setOpen] = useState(false);
    return html`<div class="panel p-3 wb-card"><div class="flex justify-between items-center"><b>${i + 1}. <span class="chip chip-on">${q.g.topic}</span></b><button class="btn btn-sm" onClick=${() => setOpen(!open)}>${open ? 'Hide' : 'Show'} solution</button></div>
      <div class="wb-q">${typeof q.q === 'string' ? html`<${Tex} tex=${q.q} block />` : q.q}</div>${q.text ? html`<p class="wb-text">${q.text}</p>` : null}
      ${open ? html`<ol class="wb-steps">${q.steps.map((st, k) => html`<li key=${k}>${typeof st === 'string' ? html`<${Tex} tex=${st} block />` : st}</li>`)}</ol><div class="wb-ans">Answer: <b class="mono">${NM.fmt(q.answer, 6)} ${q.unit || ''}</b></div>` : null}</div>`;
  }
  // sheet + python for a workbench lesson
  function workbenchSheet(gens, p, title) {
    const S = new NM.Sheet.SheetBuilder(); S.title_('A1', title + ' — problem set (seed ' + p.seed + ')');
    S.note('Each block recomputes its answer from the orange input (given) values — change a given and the answer updates, just like an exam answer key built in Excel.');
    let r = 2; makeSet(gens, p.topics, p.seed, p.count).forEach((pr, i) => { S.at(0, r, `#${i + 1}  ${pr.g.topic}: ${pr.label || ''}`, { cls: 'hdr' }); r = pr.excel(S, r + 1) + 1; });
    return S.build();
  }
  function workbenchPython(gens, p, title) {
    let code = `# ${title} — answer key generator (seed ${p.seed})\nimport numpy as np\nimport math\n`;
    makeSet(gens, p.topics, p.seed, p.count).forEach((pr, i) => { code += `\n# ---- Problem ${i + 1}: ${pr.g.topic} ----\n${pr.py.trim()}\n`; });
    return code;
  }

  NM.views = { SheetView, PythonLab, Workbench, workbenchSheet, workbenchPython, CodeEditor };
})();
