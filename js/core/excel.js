/* =====================================================================
 * excel.js — an Excel look-alike workbook used everywhere a sheet appears
 *   title bar · ribbon (File / Home / Insert / Formulas / View) · name box +
 *   formula bar · grid with range select, fill handle, in-cell editing,
 *   point-mode references, copy / cut / paste, undo / redo, cell styles,
 *   number formats, charts · sheet tabs (+ new sheets) · status bar with
 *   Sum / Average / Count and a zoom slider · full screen.
 * Formulas run on the same engine as the rest of the app (formula.js).
 * ===================================================================== */
(function () {
  const NM = window.NM;
  const { useState, useEffect, useMemo, useRef, useLayoutEffect, useCallback } = React;
  const html = NM.html;
  const { makeEvaluator, fmtCell } = NM.Sheet;
  const { addr, parseAddr, idxToCol, colToIdx, refsOf } = NM.F;

  // ---------------------------------------------------------------- helpers
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const REF_Y = /(\$?)([A-Z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/y;

  // Move the relative parts of every reference by (dc, dr) — what Excel does on copy / fill.
  function shiftFormula(raw, dc, dr) {
    if (typeof raw !== 'string' || raw[0] !== '=' || (!dc && !dr)) return raw;
    let out = '', i = 0; const s = raw;
    while (i < s.length) {
      const ch = s[i];
      if (ch === '"') { const j = s.indexOf('"', i + 1); const e = j < 0 ? s.length : j + 1; out += s.slice(i, e); i = e; continue; }
      const prev = i ? s[i - 1] : '';
      if (/[A-Z$]/.test(ch) && !/[A-Za-z0-9_.]/.test(prev)) {
        REF_Y.lastIndex = i; const m = REF_Y.exec(s);
        if (m) {
          let c = colToIdx(m[2]), r = +m[4] - 1;
          if (!m[1]) c += dc; if (!m[3]) r += dr;
          out += c < 0 || r < 0 ? '#REF!' : m[1] + idxToCol(c) + m[3] + (r + 1);
          i += m[0].length; continue;
        }
        const w = /^[A-Za-z_$][A-Za-z0-9_.$]*/.exec(s.slice(i))[0]; out += w; i += w.length; continue;
      }
      out += ch; i++;
    }
    return out;
  }
  // Excel tidies what you type: upper-case names/refs, close open brackets, 50% → 0.5
  function normalizeInput(t) {
    if (typeof t !== 'string') return { raw: t };
    const s = t.trim();
    if (s[0] === '=' && s.length > 1) {
      let out = '', inStr = false;
      for (const ch of s) { if (ch === '"') inStr = !inStr; out += inStr ? ch : ch.toUpperCase(); }
      const open = (out.match(/\(/g) || []).length - (out.match(/\)/g) || []).length;
      if (open > 0) out += ')'.repeat(open);
      return { raw: out };
    }
    const pm = /^([-+]?\d*\.?\d+(?:[eE][-+]?\d+)?)\s*%$/.exec(s);
    if (pm) return { raw: String(+pm[1] / 100), style: { nf: 'pct' } };
    return { raw: t };
  }
  function fmtValue(v, st) {
    if (typeof v === 'number' && isFinite(v) && st) {
      if (st.nf === 'pct') return (v * 100).toFixed(st.dec ?? 2) + '%';
      if (st.nf === 'sci') return v.toExponential(st.dec ?? 2).toUpperCase().replace(/E\+?(-?)(\d)$/, 'E$1+0$2').replace('E+-', 'E-');
      if (st.nf === 'num' || st.dec !== undefined) return v.toFixed(st.dec ?? 2);
    }
    const t = fmtCell(v, st && st.dp);
    // Excel writes 2.5e-5 as 2.50E-05
    return typeof v === 'number' ? t.replace(/^(-?[\d.]+)e([-+]?)(\d+)$/, (m, a, sg, d) => a + 'E' + (sg === '-' ? '-' : '+') + d.padStart(2, '0')) : t;
  }
  const tsvCell = (s) => (/[\t\n"]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s);
  function parseTSV(text) {
    const rows = []; let row = [], cur = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (q) { if (ch === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
      else if (ch === '"' && cur === '') q = true;
      else if (ch === '\t') { row.push(cur); cur = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
      else cur += ch;
    }
    if (cur !== '' || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  // Short help for the function list (Insert Function + autocomplete)
  const FN_INFO = {
    SUM: ['Math', 'SUM(number1, [number2], …)', 'Adds all the numbers.'],
    ABS: ['Math', 'ABS(number)', 'Size of a number without its sign.'],
    SQRT: ['Math', 'SQRT(number)', 'Square root.'],
    POWER: ['Math', 'POWER(number, power)', 'A number raised to a power. Same as number^power.'],
    EXP: ['Math', 'EXP(number)', 'e raised to the number.'],
    LN: ['Math', 'LN(number)', 'Natural logarithm (base e).'],
    LOG10: ['Math', 'LOG10(number)', 'Logarithm base 10.'],
    LOG: ['Math', 'LOG(number, [base])', 'Logarithm to the base you choose (10 if left out).'],
    ROUND: ['Math', 'ROUND(number, digits)', 'Rounds to the given number of decimal places.'],
    INT: ['Math', 'INT(number)', 'Rounds down to a whole number.'],
    MOD: ['Math', 'MOD(number, divisor)', 'Remainder after division.'],
    SIGN: ['Math', 'SIGN(number)', '1 if positive, −1 if negative, 0 if zero.'],
    PI: ['Math', 'PI()', 'The number π = 3.14159…'],
    FACT: ['Math', 'FACT(number)', 'Factorial n! = 1·2·…·n.'],
    COMBIN: ['Math', 'COMBIN(n, k)', 'Number of ways to choose k items from n.'],
    SUMPRODUCT: ['Math', 'SUMPRODUCT(array1, array2, …)', 'Multiplies matching items, then adds them up.'],
    SUMSQ: ['Math', 'SUMSQ(number1, …)', 'Sum of the squares.'],
    SIN: ['Trig', 'SIN(angle)', 'Sine of an angle in radians.'], COS: ['Trig', 'COS(angle)', 'Cosine of an angle in radians.'], TAN: ['Trig', 'TAN(angle)', 'Tangent of an angle in radians.'],
    ASIN: ['Trig', 'ASIN(number)', 'Inverse sine (answer in radians).'], ACOS: ['Trig', 'ACOS(number)', 'Inverse cosine (answer in radians).'], ATAN: ['Trig', 'ATAN(number)', 'Inverse tangent (answer in radians).'],
    ATAN2: ['Trig', 'ATAN2(x, y)', 'Angle of the point (x, y) in radians.'],
    SINH: ['Trig', 'SINH(number)', 'Hyperbolic sine.'], COSH: ['Trig', 'COSH(number)', 'Hyperbolic cosine.'], TANH: ['Trig', 'TANH(number)', 'Hyperbolic tangent.'],
    DEGREES: ['Trig', 'DEGREES(angle)', 'Radians → degrees.'], RADIANS: ['Trig', 'RADIANS(angle)', 'Degrees → radians.'],
    IF: ['Logical', 'IF(test, value_if_true, value_if_false)', 'Picks one of two values depending on a test.'],
    IFERROR: ['Logical', 'IFERROR(value, value_if_error)', 'Shows something else when a formula gives an error.'],
    AND: ['Logical', 'AND(test1, test2, …)', 'TRUE only if every test is TRUE.'], OR: ['Logical', 'OR(test1, test2, …)', 'TRUE if any test is TRUE.'], NOT: ['Logical', 'NOT(test)', 'Flips TRUE and FALSE.'],
    AVERAGE: ['Statistical', 'AVERAGE(number1, …)', 'The mean of the numbers.'], MAX: ['Statistical', 'MAX(number1, …)', 'The largest number.'], MIN: ['Statistical', 'MIN(number1, …)', 'The smallest number.'],
    COUNT: ['Statistical', 'COUNT(value1, …)', 'How many cells hold numbers.'],
    SLOPE: ['Statistical', "SLOPE(known_y's, known_x's)", 'Slope of the best-fit straight line.'], INTERCEPT: ['Statistical', "INTERCEPT(known_y's, known_x's)", 'Where the best-fit line crosses the y-axis.'],
    RSQ: ['Statistical', "RSQ(known_y's, known_x's)", 'r² of the best-fit line (1 = perfect fit).'], STEYX: ['Statistical', "STEYX(known_y's, known_x's)", 'Standard error of the fit.'],
    FORECAST: ['Statistical', "FORECAST(x, known_y's, known_x's)", 'Predicts y at x from the best-fit line.'], LINEST: ['Statistical', "LINEST(known_y's, known_x's)", 'Slope and intercept of the best-fit line.'],
    INDEX: ['Lookup', 'INDEX(array, row, [column])', 'The value at a row and column of a range.'], MATCH: ['Lookup', 'MATCH(value, range, [type])', 'Position of a value in a range.'],
    ROWS: ['Lookup', 'ROWS(array)', 'Number of rows in a range.'], COLUMNS: ['Lookup', 'COLUMNS(array)', 'Number of columns in a range.'],
    MMULT: ['Matrix', 'MMULT(array1, array2)', 'Matrix product.'], MINVERSE: ['Matrix', 'MINVERSE(array)', 'Inverse matrix.'], MDETERM: ['Matrix', 'MDETERM(array)', 'Determinant of a square matrix.'], TRANSPOSE: ['Matrix', 'TRANSPOSE(array)', 'Swaps rows and columns.'],
  };
  const fnNames = () => (NM.FN_NAMES || Object.keys(FN_INFO)).slice().sort();
  const FN_CATS = ['Most used', 'Math', 'Trig', 'Logical', 'Statistical', 'Lookup', 'Matrix'];
  const MOST_USED = ['SUM', 'ABS', 'IF', 'SQRT', 'EXP', 'AVERAGE', 'MAX', 'MIN', 'ROUND', 'POWER'];

  // Excel's built-in cell styles (Home ▸ Cell Styles)
  const CELL_STYLES = [
    ['Normal', null], ['Input', 'input'], ['Calculation', 'calc'], ['Output', 'outst'], ['Good', 'good'], ['Bad', 'bad'], ['Neutral', 'neutral'], ['Note', 'note2'], ['Heading', 'head'],
  ];
  const FILLS = ['', '#FFFF00', '#FFC000', '#92D050', '#00B0F0', '#FFC7CE', '#C6EFCE', '#FFEB9C', '#D9E1F2', '#F2F2F2', '#BFBFBF'];
  const FONTC = ['', '#C00000', '#FF0000', '#00B050', '#0070C0', '#7030A0', '#808080', '#000000'];

  // ---------------------------------------------------------------- icons
  const P = {
    paste: 'M9 3h6v3H9zM8 5H5v16h14V5h-3M8 12h8M8 16h5', cut: 'M6 7a2.5 2.5 0 1 0 .01 0M6 17a2.5 2.5 0 1 0 .01 0M8 8.5L20 19M8 15.5L20 5',
    copy: 'M9 9h11v11H9zM5 15V4h11', alignL: 'M4 6h16M4 10h10M4 14h16M4 18h10', alignC: 'M4 6h16M7 10h10M4 14h16M7 18h10', alignR: 'M4 6h16M10 10h10M4 14h16M10 18h10',
    sum: 'M17 5H7l6 7-6 7h10', down: 'M12 4v14M6 12l6 6 6-6', right: 'M4 12h14M12 6l6 6-6 6', clear: 'M4 18l8-8 6 6-2 2H6zM12 10l4-4 5 5-4 4', chart: 'M4 20V4M4 20h16M7 15l4-5 3 3 5-6',
    scatter: 'M4 20V4M4 20h16M8 15h.01M11 11h.01M14 13h.01M17 7h.01', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', unfull: 'M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5',
    undo: 'M9 14L4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3', redo: 'M15 14l5-5-5-5M20 9H10a6 6 0 0 0 0 12h3', save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
    grid: 'M4 4h16v16H4zM4 10h16M4 15h16M10 4v16M15 4v16', dl: 'M12 4v11M7 10l5 5 5-5M5 20h14', plus: 'M12 5v14M5 12h14', reset: 'M4 12a8 8 0 1 0 3-6.3M4 4v4h4',
    fx: 'M14 4h-2a2 2 0 0 0-2 2v12a2 2 0 0 1-2 2H6M7 10h7M14 13l5 5M19 13l-5 5', trace: 'M5 6h4v4H5zM15 14h4v4h-4zM9 8c4 0 6 2 6 8', eye: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 .01 0',
    fill: 'M5 11l7-7 7 7-7 7zM19 15s2 2.2 2 3.5a2 2 0 0 1-4 0c0-1.3 2-3.5 2-3.5', font: 'M6 19l6-15 6 15M8.5 13h7', table: 'M4 5h16v14H4zM4 10h16M10 10v9', zin: 'M11 4a7 7 0 1 0 .01 0M20 20l-4.5-4.5M8 11h6M11 8v6', zout: 'M11 4a7 7 0 1 0 .01 0M20 20l-4.5-4.5M8 11h6',
    x: 'M6 6l12 12M18 6L6 18', check: 'M5 12l5 5 9-10', sheet: 'M5 3h10l4 4v14H5zM15 3v4h4M8 11h8M8 15h8M12 11v8',
  };
  const Ic = ({ n, s }) => html`<svg class="xl-ic" viewBox="0 0 24 24" width=${s || 16} height=${s || 16} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d=${P[n]} /></svg>`;
  const XLogo = () => html`<svg class="xl-logo" viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><rect x="2" y="3" width="20" height="18" rx="3.5" fill="#fff" fill-opacity=".18" /><rect x="11" y="6" width="9" height="12" rx="1.5" fill="#fff" fill-opacity=".9" /><path d="M13 9.5h5M13 12h5M13 14.5h5" stroke="#107C41" stroke-width="1.3" /><rect x="3.5" y="6.5" width="9" height="11" rx="2" fill="#0B5A2E" /><path d="M6 9.5l4 5M10 9.5l-4 5" stroke="#fff" stroke-width="1.8" stroke-linecap="round" /></svg>`;

  // ---------------------------------------------------------------- storage
  const loadStore = (k) => { if (!k) return null; try { return JSON.parse(localStorage.getItem('nm-xl:' + k) || 'null'); } catch (e) { return null; } };
  const saveStore = (k, v) => { if (!k) return; try { localStorage.setItem('nm-xl:' + k, JSON.stringify(v)); } catch (e) { /* full */ } };
  const ZKEY = 'nm-xzoom';
  const loadZoom = () => { try { const v = +localStorage.getItem(ZKEY); return v >= 0.5 && v <= 2 ? v : 1; } catch (e) { return 1; } };
  const EMPTY = { cells: {}, nR: 0, nC: 0, colW: {}, notes: [] };
  const NO_SHEETS = [];
  const blankData = () => ({ edits: {}, styles: {}, colW: {}, charts: [] });

  // ---------------------------------------------------------------- chart
  const SERIES = ['#4472C4', '#ED7D31', '#A5A5A5', '#FFC000', '#5B9BD5', '#70AD47'];
  function niceTicks(lo, hi, n = 5) {
    if (!(hi > lo)) { hi = lo + 1; lo = lo - 1; }
    const raw = (hi - lo) / n, p = 10 ** Math.floor(Math.log10(raw)); const step = [1, 2, 2.5, 5, 10].map((k) => k * p).find((k) => k >= raw) || raw;
    const a = Math.floor(lo / step) * step, out = []; for (let v = a; v <= hi + step * 0.001; v += step) out.push(+v.toFixed(10)); return out;
  }
  function chartData(ch, ev) {
    const { c1, r1, c2, r2 } = ch.range; const cols = []; for (let c = c1; c <= c2; c++) cols.push(c);
    const num = (v) => (typeof v === 'number' && isFinite(v) ? v : null);
    let r0 = r1; const names = [];
    if (cols.some((c) => typeof ev.value(addr(c, r1)) === 'string')) { r0 = r1 + 1; cols.forEach((c) => names.push(String(ev.value(addr(c, r1)) ?? ''))); }
    const single = cols.length === 1;
    const xs = [], ys = (single ? cols : cols.slice(1)).map(() => []);
    for (let r = r0; r <= r2; r++) {
      const x = single ? r - r0 + 1 : num(ev.value(addr(cols[0], r)));
      if (x === null) continue;
      xs.push(x); (single ? cols : cols.slice(1)).forEach((c, k) => ys[k].push(num(ev.value(addr(c, r)))));
    }
    const sn = (single ? cols : cols.slice(1)).map((c, k) => names[single ? k : k + 1] || 'Column ' + idxToCol(c));
    return { xs, ys, sn, xName: single ? 'Point' : names[0] || 'Column ' + idxToCol(cols[0]) };
  }
  function Chart({ ch, ev, onClose, onMove, onType }) {
    const d = chartData(ch, ev); const W = 460, H = 280, L = 52, R = 14, T = 34, B = 40;
    const ally = d.ys.flat().filter((v) => v !== null);
    const xt = niceTicks(Math.min(...d.xs), Math.max(...d.xs)), yt = niceTicks(ch.type === 'col' ? Math.min(0, ...ally) : Math.min(...ally), Math.max(...ally));
    const X = (v) => L + ((v - xt[0]) / (xt[xt.length - 1] - xt[0] || 1)) * (W - L - R);
    const Y = (v) => H - B - ((v - yt[0]) / (yt[yt.length - 1] - yt[0] || 1)) * (H - T - B);
    const drag = (e) => { e.preventDefault(); const sx = e.clientX, sy = e.clientY, ox = ch.x, oy = ch.y; const mv = (m) => onMove(ox + m.clientX - sx, oy + m.clientY - sy); const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); }; window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up); };
    const ok = d.xs.length > 0 && ally.length > 0;
    const bw = d.xs.length ? Math.max(3, ((W - L - R) / d.xs.length / Math.max(1, d.ys.length)) * 0.7) : 0;
    return html`<div class="xl-chart" style=${{ left: ch.x + 'px', top: ch.y + 'px' }} onMouseDown=${(e) => e.stopPropagation()}>
      <div class="xl-chart-h" onMouseDown=${drag}><span>${ch.title || 'Chart'}</span>
        <select value=${ch.type} onMouseDown=${(e) => e.stopPropagation()} onChange=${(e) => onType(e.target.value)}><option value="line">Scatter with lines</option><option value="dots">Scatter (dots)</option><option value="col">Column</option></select>
        <button onMouseDown=${(e) => e.stopPropagation()} onClick=${onClose} aria-label="Delete chart"><${Ic} n="x" s=${14} /></button></div>
      ${ok ? html`<svg viewBox=${`0 0 ${W} ${H}`} width=${W} height=${H}>
        ${yt.map((v) => html`<g key=${'y' + v}><line x1=${L} x2=${W - R} y1=${Y(v)} y2=${Y(v)} class="xl-ch-grid" /><text x=${L - 6} y=${Y(v) + 4} text-anchor="end" class="xl-ch-tick">${NM.fmt(v, 4)}</text></g>`)}
        ${xt.map((v) => html`<text key=${'x' + v} x=${X(v)} y=${H - B + 16} text-anchor="middle" class="xl-ch-tick">${NM.fmt(v, 4)}</text>`)}
        <line x1=${L} x2=${W - R} y1=${H - B} y2=${H - B} class="xl-ch-axis" />
        ${d.ys.map((ys, k) => {
          const pts = d.xs.map((x, i) => [x, ys[i]]).filter((p) => p[1] !== null);
          const col = SERIES[k % SERIES.length];
          if (ch.type === 'col') return html`<g key=${k}>${pts.map(([x, y], i) => html`<rect key=${i} x=${X(x) - (bw * d.ys.length) / 2 + k * bw} width=${bw} y=${Math.min(Y(y), Y(Math.max(yt[0], 0)))} height=${Math.abs(Y(y) - Y(Math.max(yt[0], 0)))} fill=${col} />`)}</g>`;
          return html`<g key=${k}>${ch.type === 'line' ? html`<polyline fill="none" stroke=${col} stroke-width="2.2" points=${pts.map(([x, y]) => X(x) + ',' + Y(y)).join(' ')} />` : null}
            ${pts.map(([x, y], i) => html`<circle key=${i} cx=${X(x)} cy=${Y(y)} r=${ch.type === 'dots' ? 3.6 : 2.6} fill=${col} />`)}</g>`;
        })}
        <text x=${(L + W - R) / 2} y=${H - 6} text-anchor="middle" class="xl-ch-lbl">${d.xName}</text>
        ${d.sn.map((n, k) => html`<g key=${'l' + k} transform=${`translate(${L + 4 + k * 120},14)`}><rect width="12" height="4" y="-4" fill=${SERIES[k % SERIES.length]} /><text x="16" y="0" class="xl-ch-leg">${n.slice(0, 16)}</text></g>`)}
      </svg>` : html`<div class="xl-chart-empty">Select numbers first (x in the first column, y in the next).</div>`}
    </div>`;
  }

  // ======================================================================
  // Workbook
  // props: sheets [{key, name, base, hidden?}], fileName, storageKey,
  //        simple (ribbon starts collapsed), lead (controls shown above),
  //        height (css), allowNew (default true), startBlank
  // ======================================================================
  function Excel(props) {
    const { sheets = NO_SHEETS, fileName = 'Book1', storageKey, simple, lead, allowNew = true, className = '', focusKey, onClose, blankName = 'Sheet1' } = props;
    const stored = useMemo(() => loadStore(storageKey), [storageKey]);
    const [userTabs, setUserTabs] = useState(() => (stored && stored.tabs) || (sheets.length ? [] : [{ key: 'u1', name: blankName, user: true }]));
    const [data, setData] = useState(() => (stored && stored.data) || {});
    const tabs = useMemo(() => [...sheets.map((s) => ({ ...s, user: false })), ...userTabs], [sheets, userTabs]);
    const [ti, setTi] = useState(() => Math.max(0, focusKey ? tabs.findIndex((t) => t.key === focusKey) : 0));
    useEffect(() => { if (!focusKey) return; const i = tabs.findIndex((t) => t.key === focusKey); if (i >= 0) setTi(i); }, [focusKey, tabs.length]);
    const tab = tabs[Math.min(ti, tabs.length - 1)] || { key: 'u1', name: 'Sheet1', user: true };
    const base = tab.base || EMPTY;
    const D = useMemo(() => data[tab.key] || blankData(), [data, tab.key]);

    const [sel, setSel] = useState({ c: 0, r: 0 }); const [anc, setAnc] = useState({ c: 0, r: 0 });
    const [edit, setEdit] = useState(null); // { text, where:'cell'|'bar', fresh }
    const [ac, setAc] = useState(0);       // autocomplete highlight
    const [showF, setShowF] = useState(false);
    const [trace, setTrace] = useState(true);
    const [zoom, setZoomS] = useState(loadZoom);
    const [rtab, setRtab] = useState('home'); const [ribbon, setRibbon] = useState(!simple);
    const [grid, setGrid] = useState(true); const [heads, setHeads] = useState(true); const [fbarOn, setFbarOn] = useState(true);
    const [max, setMax] = useState(false);
    const [menu, setMenu] = useState(null); // 'file' | 'fill' | 'font' | 'styles' | 'fn'
    const [dlg, setDlg] = useState(null);   // insert-function dialog {cat, pick}
    const [fillTo, setFillTo] = useState(null);
    const [clip, setClip] = useState(null);
    const [hist, setHist] = useState([]); const [fut, setFut] = useState([]);
    const [toast, setToast] = useState('');
    const [renaming, setRenaming] = useState(null);
    const rootRef = useRef(), wrapRef = useRef(), tblRef = useRef(), cellInRef = useRef(), barRef = useRef(), dragRef = useRef(null), pointRef = useRef(null);
    const [box, setBox] = useState(null); const [, force] = useState(0);

    useEffect(() => { if (!toast) return; const id = setTimeout(() => setToast(''), 1800); return () => clearTimeout(id); }, [toast]);
    // first input cell gets the cursor, like the old sheet
    useEffect(() => {
      const first = Object.keys(base.cells).find((a) => base.cells[a].cls === 'input');
      const p = first ? parseAddr(first) : { c: 0, r: 0 }; setSel(p); setAnc(p); setEdit(null);
    }, [tab.key, base]);
    // keep user sheets between visits
    useEffect(() => { if (!storageKey) return; const keep = {}; [...userTabs, ...sheets.filter((t) => t.persist)].forEach((t) => { if (data[t.key]) keep[t.key] = data[t.key]; }); saveStore(storageKey, { tabs: userTabs, data: keep }); }, [userTabs, data, storageKey]);

    // ------------------------------------------------ cells + evaluation
    const cells = useMemo(() => {
      const c = { ...base.cells };
      for (const [a, raw] of Object.entries(D.edits)) c[a] = { ...(c[a] || {}), raw, edited: true };
      for (const [a, st] of Object.entries(D.styles)) c[a] = { ...(c[a] || { raw: '' }), st };
      return c;
    }, [base, D]);
    const ev = useMemo(() => makeEvaluator(cells), [cells]);
    const cut = useMemo(() => { try { return NM.Sheet.cutRows({ ...base, cells }, ev); } catch (e) { return new Set(); } }, [ev, base]);
    const hidden = tab.hidden || null;
    const isHid = (c, r) => { if (!hidden || !hidden.has(r)) return false; const cl = cells[addr(c, r)]; return !!(cl && cl.cls !== 'input' && cl.raw && String(cl.raw)[0] === '='); };

    // grid extent: like Excel, there is always room to keep going
    const used = useMemo(() => { let mr = base.nR, mc = base.nC; Object.keys(cells).forEach((a) => { const p = parseAddr(a); if (p) { mr = Math.max(mr, p.r + 1); mc = Math.max(mc, p.c + 1); } }); return { mr, mc }; }, [cells, base]);
    const [fit, setFit] = useState({ w: 0, h: 0 });
    useEffect(() => { const el = wrapRef.current; if (!el || !window.ResizeObserver) return; const ro = new ResizeObserver(() => setFit({ w: el.clientWidth, h: el.clientHeight })); ro.observe(el); return () => ro.disconnect(); }, []);
    const fszF = 14 * zoom;
    const fitR = fit.h ? Math.ceil(fit.h / (1.55 * fszF)) + 2 : 0;
    const nR = Math.max(used.mr + (tab.user ? 30 : 12), tab.user ? 60 : 30, Math.min(sel.r, anc.r) + 6, fitR);
    const nC0 = Math.max(used.mc + 3, 14, Math.min(sel.c, anc.c) + 3);
    const rowsVis = useMemo(() => { const a = []; for (let r = 0; r < nR; r++) if (!cut.has(r)) a.push(r); return a; }, [nR, cut]);

    const widths0 = useMemo(() => {
      const nC = nC0; const w = Array(nC).fill(9);
      for (const [a, cell] of Object.entries(base.cells)) {
        const p = parseAddr(a); if (!p || p.c >= nC) continue;
        const s = showF ? cell.raw : fmtValue(ev.value(a), cell);
        const span = cell.cls === 'title' || cell.cls === 'note' || cell.cls === 'warn' ? 0 : String(s).length;
        w[p.c] = Math.max(w[p.c], Math.min(cell.cls === 'label' || cell.cls === 'hdr' ? 18 : showF ? 34 : 22, span + 2));
      }
      Object.entries(base.colW || {}).forEach(([c, v]) => { if (+c < nC) w[+c] = v; });
      Object.entries(D.colW || {}).forEach(([c, v]) => { if (+c < nC) w[+c] = v; });
      return w;
    }, [base, ev, showF, nC0, D.colW]);
    // like Excel, columns keep going to the right edge of the window
    const widths = useMemo(() => {
      if (!fit.w) return widths0; const chPx = fszF * 0.56; const w = widths0.slice(); let tot = w.reduce((a, b) => a + b, 0) * chPx + (heads ? 3.3 * fszF : 0);
      while (tot < fit.w + 9 * chPx) { const c = w.length; const v = (D.colW && D.colW[c]) || 9; w.push(v); tot += v * chPx; }
      return w;
    }, [widths0, fit.w, fszF, heads, D.colW]);
    const nC = widths.length;

    // ------------------------------------------------ mutations (with undo)
    const mutate = (fn, key = tab.key) => {
      setData((all) => {
        const cur = all[key] || blankData();
        setHist((h) => [...h.slice(-99), { key, snap: cur }]); setFut([]);
        return { ...all, [key]: fn(cur) };
      });
    };
    const undo = () => { if (!hist.length) return; const last = hist[hist.length - 1]; setHist(hist.slice(0, -1)); setData((all) => { setFut((f) => [...f, { key: last.key, snap: all[last.key] || blankData() }]); return { ...all, [last.key]: last.snap }; }); };
    const redo = () => { if (!fut.length) return; const nx = fut[fut.length - 1]; setFut(fut.slice(0, -1)); setData((all) => { setHist((h) => [...h, { key: nx.key, snap: all[nx.key] || blankData() }]); return { ...all, [nx.key]: nx.snap }; }); };
    const setRaw = (map, styles) => mutate((cur) => {
      const edits = { ...cur.edits }; const st = { ...cur.styles };
      for (const [a, raw] of Object.entries(map)) { const b = base.cells[a]; if (b && b.raw === raw) delete edits[a]; else edits[a] = raw; }
      if (styles) for (const [a, s] of Object.entries(styles)) st[a] = { ...(st[a] || {}), ...s };
      return { ...cur, edits, styles: st };
    });
    const R = useMemo(() => ({ c1: Math.min(anc.c, sel.c), r1: Math.min(anc.r, sel.r), c2: Math.max(anc.c, sel.c), r2: Math.max(anc.r, sel.r) }), [anc, sel]);
    const eachSel = (f) => { for (let r = R.r1; r <= R.r2; r++) for (let c = R.c1; c <= R.c2; c++) if (!cut.has(r)) f(addr(c, r), c, r); };
    const styleSel = (patch) => mutate((cur) => { const st = { ...cur.styles }; eachSel((a) => { const s = { ...(st[a] || {}), ...(typeof patch === 'function' ? patch(st[a] || {}, cells[a]) : patch) }; Object.keys(s).forEach((k) => s[k] === undefined && delete s[k]); st[a] = s; }); return { ...cur, styles: st }; });
    const clearSel = (what = 'contents') => mutate((cur) => {
      const edits = { ...cur.edits }, st = { ...cur.styles };
      eachSel((a) => { if (what !== 'formats') { if (base.cells[a] && base.cells[a].raw !== '') edits[a] = ''; else delete edits[a]; } if (what !== 'contents') delete st[a]; });
      return { ...cur, edits, styles: st };
    });
    const resetSheet = () => { mutate(() => blankData()); setToast('Sheet reset to the original'); };

    // ------------------------------------------------ selection + movement
    const nextVisible = (r, dir) => { let x = r + dir; while (x >= 0 && x < nR && cut.has(x)) x += dir; return clamp(x, 0, nR - 1); };
    const revealRef = useRef(false);
    const go = (c, r, extend) => { const p = { c: clamp(c, 0, nC + 50), r: clamp(r, 0, nR + 200) }; setSel(p); if (!extend) setAnc(p); revealRef.current = true; };
    const move = (dc, dr, extend) => { const o = extend ? sel : anc; const r = dr ? (Math.abs(dr) > 1 ? clamp(o.r + dr, 0, nR - 1) : nextVisible(o.r, dr)) : o.r; go(o.c + dc, r, extend); };
    const filled = (c, r) => { const cl = cells[addr(c, r)]; return !!(cl && cl.raw !== '' && cl.raw !== undefined); };
    const jump = (dc, dr, extend) => { // Ctrl + arrow
      const o = extend ? sel : anc; let c = o.c, r = o.r; const inData = filled(c, r) && filled(c + dc, r + dr);
      const lim = (x, y) => x >= 0 && y >= 0 && x < nC && y < nR;
      if (inData) { while (lim(c + dc, r + dr) && filled(c + dc, r + dr)) { c += dc; r += dr; } }
      else { c += dc; r += dr; while (lim(c, r) && !filled(c, r)) { if (!lim(c + dc, r + dr)) break; c += dc; r += dr; } }
      go(clamp(c, 0, nC - 1), clamp(r, 0, nR - 1), extend);
    };
    const selA = addr(anc.c, anc.r);          // the active cell (where the selection started)
    const selCell = cells[selA];
    const selHidden = isHid(anc.c, anc.r);
    const rawOf = (a) => (cells[a] ? String(cells[a].raw ?? '') : '');

    // ------------------------------------------------ editing
    const startEdit = (text, where = 'cell', fresh = false) => { setEdit({ text, where, fresh }); setAc(0); setMenu(null); };
    useEffect(() => { if (!edit) return; const el = edit.where === 'bar' ? barRef.current : cellInRef.current; if (el && document.activeElement !== el) { el.focus(); const n = el.value.length; try { el.setSelectionRange(n, n); } catch (e) {} } }, [edit && edit.where, !!edit]);
    const focusGrid = () => wrapRef.current && wrapRef.current.focus({ preventScroll: true });
    const commit = (dc = 0, dr = 0) => {
      if (!edit) return;
      const { raw, style } = normalizeInput(edit.text);
      if (raw !== rawOf(selA) || style) setRaw({ [selA]: raw }, style ? { [selA]: style } : null);
      setEdit(null); pointRef.current = null;
      if (dc || dr) { const r = dr ? nextVisible(anc.r, dr) : anc.r; go(anc.c + dc, r); } else setSel(anc);
      setTimeout(focusGrid, 0);
    };
    const cancel = () => { setEdit(null); pointRef.current = null; setTimeout(focusGrid, 0); };
    const activeInput = () => (edit && edit.where === 'bar' ? barRef.current : cellInRef.current);
    const canPoint = () => {
      if (!edit || edit.text[0] !== '=') return false;
      const el = activeInput(); const pos = el ? el.selectionStart : edit.text.length;
      const before = edit.text.slice(0, pos).trimEnd();
      return /[=(,+\-*/^:<>&]$/.test(before) || (pointRef.current && pointRef.current.end === pos);
    };
    const insertRef = (refText, extendFrom) => {
      const el = activeInput(); const t = edit.text;
      let s, e;
      if (pointRef.current && (extendFrom || pointRef.current.end === (el ? el.selectionStart : t.length))) { s = pointRef.current.start; e = pointRef.current.end; }
      else { s = el ? el.selectionStart : t.length; e = el ? el.selectionEnd : t.length; }
      const nt = t.slice(0, s) + refText + t.slice(e);
      pointRef.current = { start: s, end: s + refText.length, anchor: (pointRef.current && extendFrom) ? pointRef.current.anchor : null };
      setEdit({ ...edit, text: nt, fresh: false });
      requestAnimationFrame(() => { const x = activeInput(); if (x) { x.focus(); x.setSelectionRange(s + refText.length, s + refText.length); } });
    };

    // autocomplete for function names while typing a formula
    const acList = useMemo(() => {
      if (!edit || edit.text[0] !== '=') return [];
      const m = /([A-Za-z][A-Za-z0-9.]*)$/.exec(edit.text); if (!m) return [];
      const pre = edit.text.slice(0, edit.text.length - m[1].length);
      if (!/[=(,+\-*/^<>&\s]$/.test(pre)) return [];
      const q = m[1].toUpperCase(); if (/^[A-Z]{1,3}\d+$/.test(q)) return [];
      return fnNames().filter((n) => n.startsWith(q)).slice(0, 8);
    }, [edit && edit.text]);
    const pickFn = (name) => { const m = /([A-Za-z][A-Za-z0-9.]*)$/.exec(edit.text); const t = edit.text.slice(0, edit.text.length - (m ? m[1].length : 0)) + name + '('; setEdit({ ...edit, text: t, fresh: false }); setAc(0); requestAnimationFrame(() => { const x = activeInput(); if (x) { x.focus(); x.setSelectionRange(t.length, t.length); } }); };
    // signature hint for the innermost open function
    const sig = useMemo(() => {
      if (!edit || edit.text[0] !== '=') return null;
      let depth = 0; const t = edit.text;
      for (let i = t.length - 1; i >= 0; i--) { if (t[i] === ')') depth++; else if (t[i] === '(') { if (depth) depth--; else { const m = /([A-Za-z][A-Za-z0-9.]*)$/.exec(t.slice(0, i)); return m && FN_INFO[m[1].toUpperCase()] ? FN_INFO[m[1].toUpperCase()][1] : null; } } }
      return null;
    }, [edit && edit.text]);

    const onEditKey = (e) => {
      e.stopPropagation();
      const k = e.key;
      if (acList.length && (k === 'ArrowDown' || k === 'ArrowUp')) { e.preventDefault(); setAc((a) => (a + (k === 'ArrowDown' ? 1 : -1) + acList.length) % acList.length); return; }
      if (acList.length && k === 'Tab') { e.preventDefault(); pickFn(acList[ac] || acList[0]); return; }
      if (k === 'Enter') { e.preventDefault(); commit(0, e.shiftKey ? -1 : 1); return; }
      if (k === 'Tab') { e.preventDefault(); commit(e.shiftKey ? -1 : 1, 0); return; }
      if (k === 'Escape') { e.preventDefault(); cancel(); return; }
      if (k === 'F4') { // cycle $ on the reference at the caret
        e.preventDefault(); const el = e.target, pos = el.selectionStart, t = edit.text;
        const re = /\$?[A-Z]{1,3}\$?\d+/g; let m;
        while ((m = re.exec(t))) { if (pos >= m.index && pos <= m.index + m[0].length) { const p = /^(\$?)([A-Z]+)(\$?)(\d+)$/.exec(m[0]); const st = (p[1] ? 2 : 0) + (p[3] ? 1 : 0); const nx = [3, 0, 1, 2][st]; const rep = (nx & 2 ? '$' : '') + p[2] + (nx & 1 ? '$' : '') + p[4]; const nt = t.slice(0, m.index) + rep + t.slice(m.index + m[0].length); setEdit({ ...edit, text: nt }); requestAnimationFrame(() => el.setSelectionRange(m.index + rep.length, m.index + rep.length)); break; } }
        return;
      }
      if (edit.fresh && edit.where === 'cell' && edit.text[0] !== '=' && /^Arrow/.test(k)) { e.preventDefault(); commit(k === 'ArrowLeft' ? -1 : k === 'ArrowRight' ? 1 : 0, k === 'ArrowUp' ? -1 : k === 'ArrowDown' ? 1 : 0); }
    };

    // ------------------------------------------------ clipboard
    const rangeTSV = (rg, formulas) => { const lines = []; for (let r = rg.r1; r <= rg.r2; r++) { if (cut.has(r)) continue; const row = []; for (let c = rg.c1; c <= rg.c2; c++) { const a = addr(c, r); row.push(tsvCell(formulas ? rawOf(a) : cells[a] && !isHid(c, r) ? fmtValue(ev.value(a), cells[a].st || cells[a]) : '')); } lines.push(row.join('\t')); } return lines.join('\n'); };
    const doCopy = (isCut) => {
      const grid2 = []; for (let r = R.r1; r <= R.r2; r++) { const row = []; for (let c = R.c1; c <= R.c2; c++) { const a = addr(c, r); row.push({ raw: isHid(c, r) ? '' : rawOf(a), st: (cells[a] && cells[a].st) || null }); } grid2.push(row); }
      const text = rangeTSV(R, true);
      setClip({ grid: grid2, src: { c: R.c1, r: R.r1 }, rg: { ...R }, cut: !!isCut, text, key: tab.key });
      return text;
    };
    const pasteGrid = (g, src, isCut) => {
      const map = {}, sty = {}; const h = g.length, w = g[0] ? g[0].length : 0;
      // paste a single cell into a larger selection = fill it (Excel does this)
      const reps = h === 1 && w === 1 ? { rows: R.r2 - R.r1 + 1, cols: R.c2 - R.c1 + 1 } : { rows: h, cols: w };
      for (let i = 0; i < reps.rows; i++) for (let j = 0; j < reps.cols; j++) {
        const cell = g[i % h][j % w]; const c = R.c1 + j, r = R.r1 + i; const a = addr(c, r);
        map[a] = src && !isCut ? shiftFormula(cell.raw, c - (src.c + (j % w)), r - (src.r + (i % h))) : cell.raw;
        if (cell.st) sty[a] = cell.st;
      }
      if (isCut && clip) { for (let r = clip.rg.r1; r <= clip.rg.r2; r++) for (let c = clip.rg.c1; c <= clip.rg.c2; c++) { const a = addr(c, r); if (!(a in map)) map[a] = ''; } setClip(null); }
      setRaw(map, sty); setAnc({ c: R.c1, r: R.r1 }); setSel({ c: R.c1 + reps.cols - 1, r: R.r1 + reps.rows - 1 });
    };
    const pasteText = (text) => {
      if (clip && text !== undefined && text.replace(/\r/g, '') === clip.text) return pasteGrid(clip.grid, clip.src, clip.cut);
      if (text === undefined) { if (clip) pasteGrid(clip.grid, clip.src, clip.cut); return; }
      const rows = parseTSV(text.replace(/\n$/, '')); if (!rows.length) return;
      pasteGrid(rows.map((r) => r.map((s) => ({ raw: normalizeInput(s).raw, st: null }))), null, false);
    };
    useEffect(() => {
      const mine = () => { const a = document.activeElement; return a && a === wrapRef.current; };
      const onCopy = (e) => { if (!mine()) return; e.preventDefault(); e.clipboardData.setData('text/plain', doCopy(false)); setToast('Copied — paste here or into Excel'); };
      const onCut = (e) => { if (!mine()) return; e.preventDefault(); e.clipboardData.setData('text/plain', doCopy(true)); };
      const onPaste = (e) => { if (!mine()) return; e.preventDefault(); pasteText(e.clipboardData.getData('text/plain')); };
      document.addEventListener('copy', onCopy); document.addEventListener('cut', onCut); document.addEventListener('paste', onPaste);
      return () => { document.removeEventListener('copy', onCopy); document.removeEventListener('cut', onCut); document.removeEventListener('paste', onPaste); };
    });
    const btnCopy = async (isCut) => { const t = doCopy(isCut); try { await navigator.clipboard.writeText(t); } catch (e) { /* internal only */ } setToast(isCut ? 'Cut — pick a cell, then Paste' : 'Copied'); focusGrid(); };
    const btnPaste = async () => { let t; try { t = await navigator.clipboard.readText(); } catch (e) { t = undefined; } pasteText(t); focusGrid(); };

    // ------------------------------------------------ fill (handle, Ctrl+D, Ctrl+R)
    const fillRange = (from, to) => {
      const map = {}, sty = {}; const h = from.r2 - from.r1 + 1, w = from.c2 - from.c1 + 1;
      for (let r = to.r1; r <= to.r2; r++) for (let c = to.c1; c <= to.c2; c++) {
        if (r >= from.r1 && r <= from.r2 && c >= from.c1 && c <= from.c2) continue;
        const sr = from.r1 + (((r - from.r1) % h) + h) % h, sc = from.c1 + (((c - from.c1) % w) + w) % w; const sa = addr(sc, sr);
        let raw = rawOf(sa);
        // a single number filled with a 2-cell pattern continues the series (1, 2 → 3, 4 …)
        if (raw[0] !== '=' && h >= 2 && w === 1 && c === sc && to.r2 > from.r2) {
          const a0 = Number(rawOf(addr(sc, from.r1))), a1 = Number(rawOf(addr(sc, from.r1 + 1)));
          if (rawOf(addr(sc, from.r1)) !== '' && isFinite(a0) && isFinite(a1) && rawOf(addr(sc, from.r1 + 1)) !== '') raw = String(+(a0 + (a1 - a0) * (r - from.r1)).toPrecision(12));
        }
        map[addr(c, r)] = shiftFormula(raw, c - sc, r - sr);
        if (cells[sa] && cells[sa].st) sty[addr(c, r)] = cells[sa].st;
      }
      setRaw(map, sty);
    };
    const fillDown = () => { if (R.r2 > R.r1) fillRange({ ...R, r2: R.r1 }, R); else if (R.r1 > 0) { fillRange({ c1: R.c1, c2: R.c2, r1: R.r1 - 1, r2: R.r1 - 1 }, { ...R, r1: R.r1 - 1 }); } };
    const fillRight = () => { if (R.c2 > R.c1) fillRange({ ...R, c2: R.c1 }, R); else if (R.c1 > 0) fillRange({ r1: R.r1, r2: R.r2, c1: R.c1 - 1, c2: R.c1 - 1 }, { ...R, c1: R.c1 - 1 }); };

    // ------------------------------------------------ AutoSum
    const autoSum = (fn = 'SUM') => {
      const s0 = anc; let r = s0.r - 1; while (r >= 0 && typeof ev.value(addr(s0.c, r)) === 'number') r--;
      let rg = r < s0.r - 1 ? `${addr(s0.c, r + 1)}:${addr(s0.c, s0.r - 1)}` : null;
      if (!rg) { let c = s0.c - 1; while (c >= 0 && typeof ev.value(addr(c, s0.r)) === 'number') c--; if (c < s0.c - 1) rg = `${addr(c + 1, s0.r)}:${addr(s0.c - 1, s0.r)}`; }
      setSel(s0); startEdit(`=${fn}(${rg || ''}`, 'cell', false);
    };

    // ------------------------------------------------ charts
    const addChart = (type) => {
      const rg = R.r2 > R.r1 ? { ...R } : null;
      if (!rg) { setToast('Select the columns to chart first (x then y)'); return; }
      const td = tblRef.current && tblRef.current.querySelector(`[data-a="${addr(Math.min(rg.c2 + 1, nC - 1), rg.r1)}"]`);
      const x = td ? td.offsetLeft + 12 : 80, y = td ? td.offsetTop : 40;
      const title = (() => { const h = rg.c2 > rg.c1 ? ev.value(addr(rg.c1 + 1, rg.r1)) : ev.value(addr(rg.c1, rg.r1)); return typeof h === 'string' ? h : 'Chart'; })();
      mutate((cur) => ({ ...cur, charts: [...(cur.charts || []), { id: Date.now(), range: rg, type, x, y, title }] }));
    };
    const chartOp = (id, patch) => setData((all) => { const cur = all[tab.key] || blankData(); return { ...all, [tab.key]: { ...cur, charts: patch === null ? cur.charts.filter((c) => c.id !== id) : cur.charts.map((c) => (c.id === id ? { ...c, ...patch } : c)) } }; });

    // ------------------------------------------------ sheets
    const newSheet = () => { let n = tabs.length + 1; const names = new Set(tabs.map((t) => t.name)); while (names.has('Sheet' + n)) n++; const t = { key: 'u' + Date.now(), name: 'Sheet' + n, user: true }; setUserTabs((u) => [...u, t]); setTi(tabs.length); };
    const delSheet = (k) => { if (!confirm('Delete this sheet? This cannot be undone.')) return; setUserTabs((u) => u.filter((t) => t.key !== k)); setData((d) => { const x = { ...d }; delete x[k]; return x; }); setTi(0); };
    const renameSheet = (k, name) => { setUserTabs((u) => u.map((t) => (t.key === k ? { ...t, name: name.trim() || t.name } : t))); setRenaming(null); };

    // ------------------------------------------------ full screen + zoom
    const setZoom = (z) => { const v = clamp(Math.round(z * 100) / 100, 0.5, 2); setZoomS(v); try { localStorage.setItem(ZKEY, v); } catch (e) {} };
    const toggleMax = () => {
      if (!max) { setMax(true); const el = rootRef.current; try { const p = el.requestFullscreen ? el.requestFullscreen() : el.webkitRequestFullscreen && el.webkitRequestFullscreen(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* CSS fallback */ } }
      else { setMax(false); try { if (document.fullscreenElement) document.exitFullscreen(); else if (document.webkitFullscreenElement) document.webkitExitFullscreen(); } catch (e) {} }
      setTimeout(focusGrid, 50);
    };
    useEffect(() => { const f = () => { if (!document.fullscreenElement && !document.webkitFullscreenElement) setMax(false); }; document.addEventListener('fullscreenchange', f); document.addEventListener('webkitfullscreenchange', f); return () => { document.removeEventListener('fullscreenchange', f); document.removeEventListener('webkitfullscreenchange', f); }; }, []);
    useEffect(() => { NM.xlMax = max; document.documentElement.classList.toggle('xl-maxed', max); return () => document.documentElement.classList.remove('xl-maxed'); }, [max]);
    useEffect(() => { const el = wrapRef.current; if (!el) return; let t = 0; const f = (e) => { if (!(e.ctrlKey || e.metaKey)) return; e.preventDefault(); const now = Date.now(); if (now - t < 80) return; t = now; setZoomS((z) => { const v = clamp(Math.round((z + (e.deltaY < 0 ? 0.1 : -0.1)) * 10) / 10, 0.5, 2); try { localStorage.setItem(ZKEY, v); } catch (er) {} return v; }); }; el.addEventListener('wheel', f, { passive: false }); return () => el.removeEventListener('wheel', f); }, []);
    // close menus on outside click; commit edit when leaving the workbook
    useEffect(() => { const f = (e) => { if (!rootRef.current) return; if (!rootRef.current.contains(e.target)) { setMenu(null); if (edit) commit(); } else if (!e.target.closest('.xl-menu, .xl-menu-btn')) setMenu(null); }; document.addEventListener('mousedown', f); return () => document.removeEventListener('mousedown', f); });

    // ------------------------------------------------ grid keyboard
    const onGridKey = (e) => {
      if (e.target !== wrapRef.current) return;
      const k = e.key, mod = e.ctrlKey || e.metaKey;
      const stop = () => { e.preventDefault(); e.stopPropagation(); };
      if (mod) {
        const lk = k.toLowerCase();
        if (lk === 'c' || lk === 'x' || lk === 'v') { e.stopPropagation(); return; } // native copy / cut / paste events
        if (lk === 'z') { stop(); e.shiftKey ? redo() : undo(); return; }
        if (lk === 'y') { stop(); redo(); return; }
        if (lk === 'b') { stop(); styleSel((s) => ({ b: !s.b || undefined })); return; }
        if (lk === 'i') { stop(); styleSel((s) => ({ i: !s.i || undefined })); return; }
        if (lk === 'u') { stop(); styleSel((s) => ({ u: !s.u || undefined })); return; }
        if (lk === 'd') { stop(); fillDown(); return; }
        if (lk === 'r') { stop(); fillRight(); return; }
        if (lk === 'a') { stop(); setAnc({ c: 0, r: 0 }); setSel({ c: Math.max(0, used.mc - 1), r: Math.max(0, used.mr - 1) }); return; }
        if (k === '`') { stop(); setShowF((v) => !v); return; }
        if (k === 'Home') { stop(); go(0, 0, e.shiftKey); return; }
        if (k === 'End') { stop(); go(Math.max(0, used.mc - 1), Math.max(0, used.mr - 1), e.shiftKey); return; }
        if (k === 'ArrowUp') { stop(); jump(0, -1, e.shiftKey); return; } if (k === 'ArrowDown') { stop(); jump(0, 1, e.shiftKey); return; }
        if (k === 'ArrowLeft') { stop(); jump(-1, 0, e.shiftKey); return; } if (k === 'ArrowRight') { stop(); jump(1, 0, e.shiftKey); return; }
        e.stopPropagation(); return;
      }
      if (e.altKey && k === '=') { stop(); autoSum(); return; }
      if (k === 'ArrowUp') { stop(); move(0, -1, e.shiftKey); } else if (k === 'ArrowDown') { stop(); move(0, 1, e.shiftKey); }
      else if (k === 'ArrowLeft') { stop(); move(-1, 0, e.shiftKey); } else if (k === 'ArrowRight') { stop(); move(1, 0, e.shiftKey); }
      else if (k === 'Tab') { stop(); move(e.shiftKey ? -1 : 1, 0); }
      else if (k === 'Enter') { stop(); move(0, e.shiftKey ? -1 : 1); }
      else if (k === 'PageDown') { stop(); move(0, 15, e.shiftKey); } else if (k === 'PageUp') { stop(); move(0, -15, e.shiftKey); }
      else if (k === 'Home') { stop(); go(0, anc.r, e.shiftKey); }
      else if (k === 'F2') { stop(); if (!selHidden) startEdit(rawOf(selA), 'cell', false); }
      else if (k === 'Delete' || k === 'Backspace') { stop(); clearSel('contents'); }
      else if (k === 'Escape') { if (clip) { stop(); setClip(null); } else if (max) { stop(); toggleMax(); } }
      else if (k.length === 1 && !e.altKey) { stop(); startEdit(k, 'cell', true); }
      else e.stopPropagation();
    };

    // ------------------------------------------------ mouse on grid
    const cellFromEvent = (e) => { const td = e.target.closest && e.target.closest('td[data-a]'); return td ? parseAddr(td.dataset.a) : null; };
    const onCellDown = (e) => {
      if (e.button !== 0) return;
      const p = cellFromEvent(e); if (!p) return;
      if (edit && canPoint()) { e.preventDefault(); pointRef.current = { ...(pointRef.current || {}), anchor: p }; insertRef(addr(p.c, p.r), false); dragRef.current = { mode: 'point', from: p }; return; }
      if (edit) commit();
      e.preventDefault(); focusGrid();
      if (e.shiftKey) setSel(p); else { setSel(p); setAnc(p); }
      dragRef.current = { mode: 'sel' };
    };
    const onCellEnter = (e) => {
      const d = dragRef.current; if (!d) return; const p = cellFromEvent(e); if (!p) return;
      if (d.mode === 'sel') setSel(p);
      else if (d.mode === 'point') { const a = d.from; const t = a.c === p.c && a.r === p.r ? addr(a.c, a.r) : addr(Math.min(a.c, p.c), Math.min(a.r, p.r)) + ':' + addr(Math.max(a.c, p.c), Math.max(a.r, p.r)); insertRef(t, true); }
      else if (d.mode === 'fill') {
        const f = d.from; let to;
        const dRow = p.r > f.r2 ? p.r - f.r2 : p.r < f.r1 ? p.r - f.r1 : 0, dCol = p.c > f.c2 ? p.c - f.c2 : p.c < f.c1 ? p.c - f.c1 : 0;
        if (Math.abs(dRow) >= Math.abs(dCol)) to = { c1: f.c1, c2: f.c2, r1: Math.min(f.r1, p.r), r2: Math.max(f.r2, p.r) };
        else to = { r1: f.r1, r2: f.r2, c1: Math.min(f.c1, p.c), c2: Math.max(f.c2, p.c) };
        setFillTo(to);
      }
    };
    useEffect(() => { const up = () => { const d = dragRef.current; dragRef.current = null; if (d && d.mode === 'fill') { setFillTo((to) => { if (to) { fillRange(d.from, to); setAnc({ c: to.c1, r: to.r1 }); setSel({ c: to.c2, r: to.r2 }); } return null; }); } }; window.addEventListener('mouseup', up); return () => window.removeEventListener('mouseup', up); });
    const onDbl = (e) => { const p = cellFromEvent(e); if (!p || isHid(p.c, p.r)) return; setSel(p); setAnc(p); startEdit(rawOf(addr(p.c, p.r)), 'cell', false); };
    const selCol = (c, e) => { if (edit) commit(); if (e.shiftKey) setSel({ c, r: nR - 1 }); else { setAnc({ c, r: 0 }); setSel({ c, r: nR - 1 }); } focusGrid(); };
    const selRow = (r, e) => { if (edit) commit(); if (e.shiftKey) setSel({ c: nC - 1, r }); else { setAnc({ c: 0, r }); setSel({ c: nC - 1, r }); } focusGrid(); };
    const resizeCol = (c, e) => {
      e.preventDefault(); e.stopPropagation(); const th = e.target.parentElement; const px = th.offsetWidth, w0 = widths[c]; const per = px / w0; const sx = e.clientX;
      const mv = (m) => { const nw = clamp(Math.round((w0 + (m.clientX - sx) / per) * 2) / 2, 2, 80); setData((all) => { const cur = all[tab.key] || blankData(); return { ...all, [tab.key]: { ...cur, colW: { ...(cur.colW || {}), [c]: nw } } }; }); };
      const up = () => { window.removeEventListener('mousemove', mv); window.removeEventListener('mouseup', up); };
      window.addEventListener('mousemove', mv); window.addEventListener('mouseup', up);
    };

    // ------------------------------------------------ overlay boxes (selection, fill, refs)
    const rectOf = useCallback((rg) => {
      const t = tblRef.current; if (!t) return null;
      let r1 = rg.r1, r2 = rg.r2; while (cut.has(r1) && r1 < r2) r1++; while (cut.has(r2) && r2 > r1) r2--;
      const a = t.querySelector(`[data-a="${addr(rg.c1, r1)}"]`), b = t.querySelector(`[data-a="${addr(rg.c2, r2)}"]`);
      if (!a || !b) return null; return { left: a.offsetLeft, top: a.offsetTop, width: b.offsetLeft + b.offsetWidth - a.offsetLeft, height: b.offsetTop + b.offsetHeight - a.offsetTop };
    }, [cut]);
    const refBoxes = useMemo(() => {
      const src = edit ? edit.text : selCell && !selHidden && trace ? String(selCell.raw || '') : '';
      if (!src || src[0] !== '=') return [];
      return refsOf(src).map((r, i) => ({ ...r, color: SERIES[i % SERIES.length] }));
    }, [edit && edit.text, selA, cells, trace]);
    useLayoutEffect(() => {
      const visR = { ...R, r2: Math.min(R.r2, nR - 1), c2: Math.min(R.c2, nC - 1) };
      setBox({ sel: rectOf(visR), act: rectOf({ c1: anc.c, c2: anc.c, r1: anc.r, r2: anc.r }), end: rectOf({ c1: sel.c, c2: sel.c, r1: sel.r, r2: sel.r }), fill: fillTo ? rectOf(fillTo) : null, clip: clip && clip.key === tab.key ? rectOf(clip.rg) : null, refs: refBoxes.map((b) => ({ ...b, rect: rectOf({ c1: b.c1, c2: Math.min(b.c2, nC - 1), r1: b.r1, r2: Math.min(b.r2, nR - 1) }) })) });
    }, [R, sel, anc, fillTo, clip, refBoxes, widths, zoom, nR, nC, tab.key, showF, heads, cut]);
    // keep the active cell in view
    useEffect(() => { const w = wrapRef.current, b = box && box.end; if (!w || !b || !revealRef.current) return; revealRef.current = false; const hh = 26 * zoom, rw = heads ? 46 * zoom : 0;
      if (b.top - hh < w.scrollTop) w.scrollTop = b.top - hh; else if (b.top + b.height > w.scrollTop + w.clientHeight) w.scrollTop = b.top + b.height - w.clientHeight + 4;
      if (b.left - rw < w.scrollLeft) w.scrollLeft = b.left - rw; else if (b.left + b.width > w.scrollLeft + w.clientWidth) w.scrollLeft = b.left + b.width - w.clientWidth + 4; }, [box]);

    // ------------------------------------------------ status bar numbers
    const stats = useMemo(() => {
      if (R.r1 === R.r2 && R.c1 === R.c2) return null;
      let n = 0, s = 0, cnt = 0; for (let r = R.r1; r <= Math.min(R.r2, nR - 1); r++) { if (cut.has(r)) continue; for (let c = R.c1; c <= Math.min(R.c2, nC - 1); c++) { if (isHid(c, r)) continue; const v = ev.value(addr(c, r)); if (v !== null && v !== '') cnt++; if (typeof v === 'number' && isFinite(v)) { n++; s += v; } } }
      return cnt ? { n, s, cnt } : null;
    }, [R, ev, cut, hidden]);

    // ------------------------------------------------ render pieces
    const st0 = (selCell && selCell.st) || {};
    const RB = ({ icon, label, onClick, on, big, title, dis, cls = '' }) => html`<button class=${'xl-rb ' + (big ? 'xl-rb-big ' : '') + (on ? 'on ' : '') + cls} title=${title || label} disabled=${dis} onMouseDown=${(e) => e.preventDefault()} onClick=${(e) => { if (edit) commit(); onClick(e); }}>${icon ? html`<${Ic} n=${icon} s=${big ? 24 : 16} />` : null}${label ? html`<span>${label}</span>` : null}</button>`;
    const Group = ({ name, children }) => html`<div class="xl-grp"><div class="xl-grp-b">${children}</div><div class="xl-grp-n">${name}</div></div>`;
    const swatches = (list, key) => html`<div class="xl-menu xl-sw">${list.map((c) => html`<button key=${c || 'none'} class="xl-swb" style=${{ background: c || 'transparent' }} title=${c || 'None'} onMouseDown=${(e) => e.preventDefault()} onClick=${() => { styleSel({ [key]: c || undefined }); setMenu(null); focusGrid(); }}>${c ? '' : '∅'}</button>`)}</div>`;
    const nfSel = html`<select class="xl-nf" value=${st0.nf || (st0.dec !== undefined ? 'num' : 'gen')} onChange=${(e) => { const v = e.target.value; styleSel(v === 'gen' ? { nf: undefined, dec: undefined } : { nf: v }); focusGrid(); }}><option value="gen">General</option><option value="num">Number</option><option value="pct">Percentage</option><option value="sci">Scientific</option></select>`;
    const decOf = (a) => { const c = cells[a]; const s = c && c.st; if (s && s.dec !== undefined) return s.dec; const v = ev.value(a); if (typeof v !== 'number') return 2; const t = fmtValue(v, c); const m = /\.(\d+)/.exec(t); return m ? m[1].length : 0; };
    const decBtn = (d) => styleSel((s, c) => ({ dec: clamp((s.dec !== undefined ? s.dec : decOf(selA)) + d, 0, 12), nf: s.nf || 'num' }));

    const ribbonBody = {
      home: html`
        <${Group} name="Clipboard"><${RB} big icon="paste" label="Paste" onClick=${btnPaste} /><div class="xl-col"><${RB} icon="cut" label="Cut" onClick=${() => btnCopy(true)} /><${RB} icon="copy" label="Copy" onClick=${() => btnCopy(false)} /></div><//>
        <${Group} name="Font"><div class="xl-col"><div class="xl-row">
            <${RB} label="B" cls="xl-b" title="Bold (Ctrl+B)" on=${st0.b} onClick=${() => styleSel((s) => ({ b: !s.b || undefined }))} />
            <${RB} label="I" cls="xl-i" title="Italic (Ctrl+I)" on=${st0.i} onClick=${() => styleSel((s) => ({ i: !s.i || undefined }))} />
            <${RB} label="U" cls="xl-u" title="Underline (Ctrl+U)" on=${st0.u} onClick=${() => styleSel((s) => ({ u: !s.u || undefined }))} /></div>
          <div class="xl-row"><span class="xl-split"><${RB} icon="fill" title="Fill colour" onClick=${() => setMenu(menu === 'fill' ? null : 'fill')} cls="xl-menu-btn" /><i class="xl-bar" style=${{ background: st0.fill || '#FFFF00' }}></i>${menu === 'fill' ? swatches(FILLS, 'fill') : null}</span>
            <span class="xl-split"><${RB} icon="font" title="Font colour" onClick=${() => setMenu(menu === 'font' ? null : 'font')} cls="xl-menu-btn" /><i class="xl-bar" style=${{ background: st0.fc || '#C00000' }}></i>${menu === 'font' ? swatches(FONTC, 'fc') : null}</span></div></div><//>
        <${Group} name="Alignment"><div class="xl-row"><${RB} icon="alignL" title="Align left" on=${st0.al === 'l'} onClick=${() => styleSel({ al: 'l' })} /><${RB} icon="alignC" title="Center" on=${st0.al === 'c'} onClick=${() => styleSel({ al: 'c' })} /><${RB} icon="alignR" title="Align right" on=${st0.al === 'r'} onClick=${() => styleSel({ al: 'r' })} /></div><//>
        <${Group} name="Number"><div class="xl-col">${nfSel}<div class="xl-row"><${RB} label="%" title="Percent style" onClick=${() => styleSel({ nf: 'pct', dec: 0 })} /><${RB} label=".0←" title="Increase decimal" onClick=${() => decBtn(1)} /><${RB} label="→.0" title="Decrease decimal" onClick=${() => decBtn(-1)} /></div></div><//>
        <${Group} name="Styles"><span class="xl-split"><${RB} big icon="table" label="Cell Styles" cls="xl-menu-btn" onClick=${() => setMenu(menu === 'styles' ? null : 'styles')} />
          ${menu === 'styles' ? html`<div class="xl-menu xl-styles">${CELL_STYLES.map(([n, k]) => html`<button key=${n} class=${'xl-cs xl-k-' + (k || 'normal')} onMouseDown=${(e) => e.preventDefault()} onClick=${() => { styleSel({ k: k || undefined }); setMenu(null); focusGrid(); }}>${n}</button>`)}</div>` : null}</span><//>
        <${Group} name="Editing"><div class="xl-col"><${RB} icon="sum" label="AutoSum" title="AutoSum (Alt+=)" onClick=${() => autoSum()} /><${RB} icon="down" label="Fill Down" title="Fill Down (Ctrl+D)" onClick=${fillDown} /><${RB} icon="clear" label="Clear" onClick=${() => clearSel('all')} /></div>
          <div class="xl-col"><${RB} icon="undo" label="Undo" dis=${!hist.length} onClick=${undo} /><${RB} icon="redo" label="Redo" dis=${!fut.length} onClick=${redo} /><${RB} icon="reset" label="Reset" title="Put the sheet back the way it started" onClick=${resetSheet} /></div><//>`,
      insert: html`
        <${Group} name="Charts"><${RB} big icon="chart" label="Line" title="Scatter with lines — select x and y columns first" onClick=${() => addChart('line')} /><${RB} big icon="scatter" label="Scatter" onClick=${() => addChart('dots')} /><${RB} big icon="table" label="Column" onClick=${() => addChart('col')} /><//>
        <${Group} name="Function"><${RB} big icon="fx" label="Insert Function" onClick=${() => setDlg({ cat: 'Most used', pick: 'SUM' })} /><//>
        <${Group} name="Sheets"><${RB} big icon="sheet" label="New Sheet" dis=${!allowNew} onClick=${newSheet} /><//>
        <div class="xl-hint">Tip: select the x column and the y column(s) — headers included — then pick a chart. It redraws when the numbers change.</div>`,
      formulas: html`
        <${Group} name="Function Library"><${RB} big icon="fx" label="Insert Function" onClick=${() => setDlg({ cat: 'Most used', pick: 'SUM' })} /><${RB} big icon="sum" label="AutoSum" onClick=${() => autoSum()} />
          ${['Math', 'Trig', 'Logical', 'Statistical', 'Matrix'].map((c) => html`<${RB} key=${c} big icon="fx" label=${c} onClick=${() => setDlg({ cat: c, pick: Object.keys(FN_INFO).find((k) => FN_INFO[k][0] === c) })} />`)}<//>
        <${Group} name="Formula Auditing"><div class="xl-col"><${RB} icon="trace" label="Trace Precedents" on=${trace} title="Colour the cells a formula uses" onClick=${() => setTrace(!trace)} /><${RB} icon="eye" label="Show Formulas" on=${showF} title="Show formulas (Ctrl+\`)" onClick=${() => setShowF(!showF)} /></div><//>
        <div class="xl-hint">Type = to start a formula. Click cells to add them. F4 cycles $ (absolute). Drag the small square at the corner of the selection to copy a formula down.</div>`,
      view: html`
        <${Group} name="Show"><div class="xl-col"><label class="xl-chk"><input type="checkbox" checked=${grid} onChange=${() => setGrid(!grid)} /> Gridlines</label><label class="xl-chk"><input type="checkbox" checked=${heads} onChange=${() => setHeads(!heads)} /> Headings</label><label class="xl-chk"><input type="checkbox" checked=${fbarOn} onChange=${() => setFbarOn(!fbarOn)} /> Formula Bar</label></div><//>
        <${Group} name="Zoom"><${RB} big icon="zin" label="Zoom In" onClick=${() => setZoom(zoom + 0.1)} /><${RB} big icon="zout" label="Zoom Out" onClick=${() => setZoom(zoom - 0.1)} /><${RB} big label="100%" icon="grid" onClick=${() => setZoom(1)} /><//>
        <${Group} name="Window"><${RB} big icon=${max ? 'unfull' : 'full'} label=${max ? 'Exit Full Screen' : 'Full Screen'} onClick=${toggleMax} /><//>`,
    };

    // ---- grid rows
    const fsz = 14 * zoom;
    const multi = R.r1 !== R.r2 || R.c1 !== R.c2;
    const trs = rowsVis.map((r) => {
      const tds = [];
      for (let c = 0; c < nC; c++) {
        const a = addr(c, r); const cell = cells[a];
        const inR = multi && !edit && r >= R.r1 && r <= R.r2 && c >= R.c1 && c <= R.c2 && !(c === anc.c && r === anc.r);
        if (isHid(c, r)) { tds.push(html`<td key=${a} data-a=${a} class=${'xl-c xl-hidden' + (inR ? ' xl-inr' : '')}></td>`); continue; }
        if (!cell || (cell.raw === '' && !cell.st && !cell.cls)) { tds.push(html`<td key=${a} data-a=${a} class=${inR ? 'xl-c xl-inr' : 'xl-c'}></td>`); continue; }
        const v = ev.value(a); const isF = cell.raw && String(cell.raw)[0] === '=';
        const st = cell.st || {};
        const text = showF && isF ? cell.raw : fmtValue(v, { ...st, dp: cell.dp });
        const num = typeof v === 'number' && !(showF && isF);
        const nextEmpty = !num && (() => { const n = cells[addr(c + 1, r)]; return !n || n.raw === '' || n.raw === undefined; })();
        const cls = 'xl-c' + (cell.cls ? ' xl-k-' + cell.cls : '') + (st.k ? ' xl-k-' + st.k : '') + (num ? ' xl-num' : '') + (v && v.err ? ' xl-err' : '') + (typeof v === 'boolean' ? ' xl-bool' : '') + (isF ? ' xl-f' : '') + (cell.edited ? ' xl-ed' : '') + (nextEmpty && text ? ' xl-ov' : '') + (showF && isF ? ' xl-ftext' : '') + (inR ? ' xl-inr' : '');
        const sty = {}; if (st.b) sty.fontWeight = 700; if (st.i) sty.fontStyle = 'italic'; if (st.u) sty.textDecoration = 'underline'; if (st.fill) sty.background = st.fill; if (st.fc) sty.color = st.fc; if (st.al) sty.textAlign = { l: 'left', c: 'center', r: 'right' }[st.al];
        tds.push(html`<td key=${a} data-a=${a} class=${cls} style=${sty}>${text}</td>`);
      }
      const rOn = r >= R.r1 && r <= R.r2;
      return html`<tr key=${r} style=${{ height: 1.55 * fsz + 'px' }}>${heads ? html`<th class=${'xl-rh' + (rOn ? ' on' : '') + (R.c1 === 0 && R.c2 >= nC - 1 && rOn ? ' all' : '')} onMouseDown=${(e) => selRow(r, e)}>${r + 1}</th>` : null}${tds}</tr>`;
    });
    const nameBox = R.c1 === R.c2 && R.r1 === R.r2 ? selA : `${addr(R.c1, R.r1)}:${addr(R.c2, R.r2)}`;
    const barVal = edit ? edit.text : selHidden ? '' : rawOf(selA);
    const mode = edit ? (canPoint() ? 'Point' : edit.fresh ? 'Enter' : 'Edit') : clip ? (clip.cut ? 'Select destination and press Enter or Paste' : 'Ready') : 'Ready';

    const actBox = box && box.act;
    const editW = actBox ? Math.max(actBox.width, Math.min(520, ((edit && edit.text.length) || 0) * fsz * 0.62 + 16)) : 0;
    const dlgFns = dlg ? (dlg.cat === 'Most used' ? MOST_USED : Object.keys(FN_INFO).filter((k) => FN_INFO[k][0] === dlg.cat)) : [];

    return html`<div class=${'xl-wrap ' + className}>
      ${lead ? html`<div class="xl-lead">${lead}</div>` : null}
      <div ref=${rootRef} class=${'xl' + (max ? ' xl-max' : '') + (grid ? '' : ' xl-nogrid')}>
        <div class="xl-title">
          <${XLogo} />
          <div class="xl-qat"><button title="Saved automatically" onMouseDown=${(e) => e.preventDefault()} onClick=${() => setToast(storageKey ? 'Your sheets are saved in this browser' : 'Changes stay until you leave this slide')}><${Ic} n="save" /></button><button title="Undo (Ctrl+Z)" disabled=${!hist.length} onMouseDown=${(e) => e.preventDefault()} onClick=${undo}><${Ic} n="undo" /></button><button title="Redo (Ctrl+Y)" disabled=${!fut.length} onMouseDown=${(e) => e.preventDefault()} onClick=${redo}><${Ic} n="redo" /></button></div>
          <div class="xl-fname">${fileName}.xlsx<span> · ${storageKey ? 'Saved to this browser' : 'Worksheet'}</span></div>
          ${onClose ? html`<button class="xl-fs" onMouseDown=${(e) => e.preventDefault()} onClick=${() => { if (max) toggleMax(); onClose(); }} title="Close the workbook"><${Ic} n="x" /><span>Close</span></button>` : null}
          <button class="xl-fs" onMouseDown=${(e) => e.preventDefault()} onClick=${toggleMax} title=${max ? 'Exit full screen (Esc)' : 'Full screen'}><${Ic} n=${max ? 'unfull' : 'full'} /><span>${max ? 'Exit full screen' : 'Full screen'}</span></button>
        </div>
        <div class="xl-tabs">
          <span class="xl-menu-wrap"><button class="xl-tab xl-file xl-menu-btn" onMouseDown=${(e) => e.preventDefault()} onClick=${() => setMenu(menu === 'file' ? null : 'file')}>File</button>
            ${menu === 'file' ? html`<div class="xl-menu xl-filemenu">
              <button onClick=${async () => { const t = rangeTSV({ c1: 0, r1: 0, c2: Math.max(0, used.mc - 1), r2: Math.max(0, used.mr - 1) }, true); try { await navigator.clipboard.writeText(t); setToast('Copied — paste into cell A1 of real Excel'); } catch (e) { setToast('Copy failed'); } setMenu(null); }}><${Ic} n="copy" /> Copy whole sheet for Excel <small>formulas keep working</small></button>
              <button onClick=${() => { const t = rangeTSV({ c1: 0, r1: 0, c2: Math.max(0, used.mc - 1), r2: Math.max(0, used.mr - 1) }, false).split('\n').map((l) => l.split('\t').map((s) => (/[",]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s)).join(',')).join('\n'); NM.download((fileName + '-' + tab.name).replace(/[^\w-]+/g, '_') + '.csv', t, 'text/csv'); setMenu(null); }}><${Ic} n="dl" /> Download as CSV <small>values</small></button>
              ${allowNew ? html`<button onClick=${() => { newSheet(); setMenu(null); }}><${Ic} n="plus" /> New blank sheet</button>` : null}
              <button onClick=${() => { resetSheet(); setMenu(null); }}><${Ic} n="reset" /> Reset this sheet</button>
              <button onClick=${() => { toggleMax(); setMenu(null); }}><${Ic} n=${max ? 'unfull' : 'full'} /> ${max ? 'Exit full screen' : 'Full screen'}</button>
            </div>` : null}</span>
          ${[['home', 'Home'], ['insert', 'Insert'], ['formulas', 'Formulas'], ['view', 'View']].map(([k, n]) => html`<button key=${k} class=${'xl-tab' + (rtab === k && ribbon ? ' on' : rtab === k ? ' sel' : '')} onMouseDown=${(e) => e.preventDefault()} onClick=${() => { if (rtab === k) setRibbon(!ribbon); else { setRtab(k); setRibbon(true); } }}>${n}</button>`)}
          <span class="grow"></span>
          <button class="xl-collapse" title=${ribbon ? 'Collapse the ribbon' : 'Show the ribbon'} onMouseDown=${(e) => e.preventDefault()} onClick=${() => setRibbon(!ribbon)}>${ribbon ? '⌃' : '⌄'}</button>
        </div>
        ${ribbon ? html`<div class="xl-ribbon">${ribbonBody[rtab]}</div>` : null}
        ${fbarOn ? html`<div class="xl-fbar">
          <div class="xl-namebox mono">${nameBox}</div>
          <div class="xl-fbtns"><button title="Cancel (Esc)" disabled=${!edit} onMouseDown=${(e) => e.preventDefault()} onClick=${cancel}><${Ic} n="x" s=${14} /></button><button title="Enter" disabled=${!edit} onMouseDown=${(e) => e.preventDefault()} onClick=${() => commit()}><${Ic} n="check" s=${14} /></button><button class="xl-fxb" title="Insert Function" onMouseDown=${(e) => e.preventDefault()} onClick=${() => setDlg({ cat: 'Most used', pick: 'SUM' })}><i>fx</i></button></div>
          <input ref=${barRef} class="xl-fin mono" value=${barVal} spellcheck="false" autocomplete="off"
            onFocus=${() => { if (!edit && !selHidden) startEdit(rawOf(selA), 'bar', false); else if (edit && edit.where !== 'bar') setEdit({ ...edit, where: 'bar' }); }}
            onChange=${(e) => setEdit({ ...(edit || {}), text: e.target.value, where: 'bar', fresh: false })} onKeyDown=${onEditKey} />
        </div>` : null}
        <div class="xl-body">
          <div class="xl-gridwrap xgrid-wrap" ref=${wrapRef} tabindex="0" onKeyDown=${onGridKey}>
            <div class="xl-sheet" style=${{ fontSize: fsz + 'px' }}>
              <table ref=${tblRef} class="xl-grid" style=${{ width: `calc(${widths.reduce((a, b) => a + b, 0)}ch + ${heads ? 3.3 : 0}em)` }} onMouseDown=${onCellDown} onMouseOver=${onCellEnter} onDblClick=${onDbl}>
                <colgroup>${heads ? html`<col style=${{ width: '3.3em' }} />` : null}${widths.map((w, i) => html`<col key=${i} style=${{ width: w + 'ch' }} />`)}</colgroup>
                ${heads ? html`<thead><tr style=${{ height: 1.55 * fsz + 'px' }}><th class="xl-corner" onMouseDown=${() => { setAnc({ c: 0, r: 0 }); setSel({ c: nC - 1, r: nR - 1 }); focusGrid(); }}><i></i></th>${widths.map((_, c) => html`<th key=${c} class=${'xl-ch' + (c >= R.c1 && c <= R.c2 ? ' on' : '') + (R.r1 === 0 && R.r2 >= nR - 1 && c >= R.c1 && c <= R.c2 ? ' all' : '')} onMouseDown=${(e) => selCol(c, e)}>${idxToCol(c)}<span class="xl-rsz" onMouseDown=${(e) => resizeCol(c, e)}></span></th>`)}</tr></thead>` : null}
                <tbody>${trs}</tbody>
              </table>
              ${box && box.refs.map((b, i) => (b.rect ? html`<div key=${'r' + i} class="xl-refbox" style=${{ ...b.rect, borderColor: b.color, background: b.color + '1f' }}></div>` : null))}
              ${box && box.clip ? html`<div class="xl-clipbox" style=${box.clip}></div>` : null}
              ${box && box.sel && !edit ? html`<div class="xl-selbox" style=${box.sel}><span class="xl-handle" title="Drag to fill" onMouseDown=${(e) => { e.stopPropagation(); e.preventDefault(); dragRef.current = { mode: 'fill', from: { ...R } }; }}></span></div>` : null}
              ${box && box.sel && edit ? html`<div class="xl-selbox xl-selbox-ed" style=${box.act}></div>` : null}
              ${box && box.fill ? html`<div class="xl-fillbox" style=${box.fill}></div>` : null}
              ${edit && edit.where === 'cell' && actBox ? html`<div class="xl-cellin-wrap" style=${{ left: actBox.left, top: actBox.top, minWidth: editW, height: actBox.height }}>
                <input ref=${cellInRef} class="xl-cellin" value=${edit.text} spellcheck="false" autocomplete="off" style=${{ fontSize: fsz + 'px' }}
                  onChange=${(e) => setEdit({ ...edit, text: e.target.value, fresh: edit.fresh })} onKeyDown=${onEditKey} />
                ${acList.length ? html`<div class="xl-ac">${acList.map((n, i) => html`<button key=${n} class=${i === ac ? 'on' : ''} onMouseDown=${(e) => { e.preventDefault(); pickFn(n); }}><b>${n}</b><span>${FN_INFO[n] ? FN_INFO[n][2] : ''}</span></button>`)}</div>` : sig ? html`<div class="xl-sig">${sig}</div>` : null}
              </div>` : null}
              ${(D.charts || []).map((ch) => html`<${Chart} key=${ch.id} ch=${ch} ev=${ev} onClose=${() => chartOp(ch.id, null)} onMove=${(x, y) => chartOp(ch.id, { x: Math.max(0, x), y: Math.max(0, y) })} onType=${(t) => chartOp(ch.id, { type: t })} />`)}
            </div>
          </div>
        </div>
        <div class="xl-sheets">
          <span class="xl-nav"><button onClick=${() => setTi(Math.max(0, ti - 1))}>◀</button><button onClick=${() => setTi(Math.min(tabs.length - 1, ti + 1))}>▶</button></span>
          ${tabs.map((t, i) => html`<span key=${t.key} class=${'xl-stab' + (i === ti ? ' on' : '')} onMouseDown=${() => { if (edit) commit(); setTi(i); }} onDblClick=${() => t.user && setRenaming(t.key)} title=${t.user ? 'Double-click to rename' : t.name}>
            ${renaming === t.key ? html`<input class="xl-ren" defaultValue=${t.name} autoFocus onKeyDown=${(e) => { e.stopPropagation(); if (e.key === 'Enter') renameSheet(t.key, e.target.value); if (e.key === 'Escape') setRenaming(null); }} onBlur=${(e) => renameSheet(t.key, e.target.value)} />` : t.name}
            ${t.user && i === ti && tabs.length > 1 ? html`<button class="xl-sdel" title="Delete sheet" onMouseDown=${(e) => e.stopPropagation()} onClick=${() => delSheet(t.key)}>×</button>` : null}</span>`)}
          ${allowNew ? html`<button class="xl-snew" title="New sheet" onClick=${newSheet}><${Ic} n="plus" s=${14} /></button>` : null}
          <span class="grow"></span>
          ${base.notes && base.notes.length ? html`<span class="xl-note" title=${base.notes.join('\n')}>ⓘ ${base.notes[0]}</span>` : null}
        </div>
        <div class="xl-status">
          <span>${mode}</span>
          <span class="grow"></span>
          ${stats ? html`${stats.n ? html`<span>Average: ${NM.fmt(stats.s / stats.n, 6)}</span>` : null}<span>Count: ${stats.cnt}</span>${stats.n ? html`<span>Sum: ${NM.fmt(stats.s, 6)}</span>` : null}` : null}
          <span class="xl-zoom"><button onClick=${() => setZoom(zoom - 0.1)} aria-label="Zoom out">−</button><input type="range" min="50" max="200" step="10" value=${Math.round(zoom * 100)} onInput=${(e) => setZoom(+e.target.value / 100)} /><button onClick=${() => setZoom(zoom + 0.1)} aria-label="Zoom in">+</button><b onClick=${() => setZoom(1)}>${Math.round(zoom * 100)}%</b></span>
        </div>
        ${dlg ? html`<div class="xl-dlg-scrim" onMouseDown=${() => setDlg(null)}><div class="xl-dlg" onMouseDown=${(e) => e.stopPropagation()}>
          <div class="xl-dlg-h">Insert Function<button onClick=${() => setDlg(null)}><${Ic} n="x" /></button></div>
          <label class="xl-dlg-l">Category <select value=${dlg.cat} onChange=${(e) => setDlg({ cat: e.target.value, pick: null })}>${FN_CATS.map((c) => html`<option key=${c}>${c}</option>`)}</select></label>
          <div class="xl-dlg-list">${dlgFns.map((n) => html`<button key=${n} class=${dlg.pick === n ? 'on' : ''} onClick=${() => setDlg({ ...dlg, pick: n })} onDblClick=${() => { setDlg(null); startEdit('=' + n + '(', 'cell'); }}>${n}</button>`)}</div>
          ${dlg.pick && FN_INFO[dlg.pick] ? html`<div class="xl-dlg-info"><b class="mono">${FN_INFO[dlg.pick][1]}</b><p>${FN_INFO[dlg.pick][2]}</p></div>` : null}
          <div class="xl-dlg-f"><button class="xl-btn" onClick=${() => setDlg(null)}>Cancel</button><button class="xl-btn xl-btn-p" disabled=${!dlg.pick} onClick=${() => { const n = dlg.pick; setDlg(null); startEdit((edit && edit.text[0] === '=' ? edit.text : '=') + n + '(', 'cell'); }}>OK</button></div>
        </div></div>` : null}
        ${toast ? html`<div class="xl-toast">${toast}</div>` : null}
      </div>
    </div>`;
  }

  NM.Excel = Excel;
  NM.xl = { shiftFormula, normalizeInput, parseTSV, fmtValue };
})();
