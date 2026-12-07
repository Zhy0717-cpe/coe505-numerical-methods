/* =====================================================================
 * sheet.js — spreadsheet model + builder + recalculation
 * Cells: { raw, cls, dp }  raw starting with "=" is a formula.
 * cls: title | hdr | label | input | out | note | key
 * ===================================================================== */
(function () {
  const NM = (window.NM = window.NM || {});
  const { parseCached, evaluate, XLError, addr, parseAddr, idxToCol } = NM.F;

  class SheetBuilder {
    constructor(title) { this.cells = {}; this.nR = 0; this.nC = 0; this.notes = []; this.colW = {}; this.title = title || ''; }
    set(a, raw, st = {}) {
      const p = parseAddr(a); this.cells[a] = { raw: raw === null || raw === undefined ? '' : String(raw), ...st };
      this.nR = Math.max(this.nR, p.r + 1); this.nC = Math.max(this.nC, p.c + 1); return this;
    }
    at(c, r, raw, st) { return this.set(addr(c, r), raw, st); }        // 0-based
    title_(a, text) { return this.set(a, text, { cls: 'title' }); }
    label(a, text) { return this.set(a, text, { cls: 'label' }); }
    input(a, v) { return this.set(a, v, { cls: 'input' }); }
    out(a, raw, st = {}) { return this.set(a, raw, { cls: 'out', ...st }); }
    note(text) { this.notes.push(text); return this; }
    // header labels starting at 0-based col c0 on 0-based row r
    hdr(r, c0, labels) { labels.forEach((l, i) => this.at(c0 + i, r, l, { cls: 'hdr' })); return this; }
    row(r, c0, raws, st = {}) { raws.forEach((v, i) => { if (v !== undefined && v !== null) this.at(c0 + i, r, v, typeof st === 'function' ? st(i) : st); }); return this; }
    // parameter block: [[label, value], ...] → returns map name→absolute ref
    params(r0, list, c0 = 0) {
      const refs = {};
      list.forEach(([label, v, key], i) => {
        this.at(c0, r0 + i, label, { cls: 'label' });
        this.at(c0 + 1, r0 + i, v, { cls: typeof v === 'string' && v.startsWith('=') ? 'out' : 'input' });
        refs[key || label] = '$' + idxToCol(c0 + 1) + '$' + (r0 + i + 1);
      });
      return refs;
    }
    width(col, px) { this.colW[col] = px; return this; }
    // Iteration block: rows r0..r1 (0-based); column c holds the status text. Rows after the first
    // status starting with "✔" (εa < εs) are not shown or exported — the iteration stops there.
    stopAt(c, r0, r1) { this.stop = { c, r0, r1 }; return this; }
    build() { return { cells: this.cells, nR: Math.max(this.nR + 1, 12), nC: Math.max(this.nC + 1, 6), notes: this.notes, colW: this.colW, title: this.title, stop: this.stop || null }; }
  }
  const A = (c, r) => addr(c, r);              // relative "B7" (0-based)
  const AA = (c, r) => '$' + idxToCol(c) + '$' + (r + 1); // absolute

  // Evaluate whole sheet lazily with memo + cycle detection
  function makeEvaluator(cells) {
    const memo = new Map(), busy = new Set();
    function valueAt(c, r) { return value(addr(c, r)); }
    function value(a) {
      if (memo.has(a)) return memo.get(a);
      const cell = cells[a]; let v;
      if (!cell || cell.raw === '') v = null;
      else if (cell.raw[0] === '=') {
        if (busy.has(a)) throw new XLError('#CIRC!');
        busy.add(a);
        try {
          let r = evaluate(parseCached(cell.raw.slice(1)), { ref: (c, rr) => { const x = valueAt(c, rr); if (x && x.err) throw new XLError(x.err); return x; } });
          if (Array.isArray(r)) r = r[0][0];
          if (typeof r === 'number' && !isFinite(r)) r = { err: isNaN(r) ? '#NUM!' : '#DIV/0!' };
          v = r;
        } catch (e) { v = { err: e.code || '#ERR' }; }
        busy.delete(a);
      } else {
        const t = cell.raw.trim(); const n = Number(t);
        v = t !== '' && isFinite(n) && /^[-+]?(\d|\.\d)/.test(t) ? n : cell.raw;
      }
      memo.set(a, v); return v;
    }
    return { value, valueAt };
  }

  // Set of 0-based rows hidden because the iteration already converged above them.
  function cutRows(sheet, ev) {
    const st = sheet.stop; const out = new Set(); if (!st) return out;
    ev = ev || makeEvaluator(sheet.cells);
    for (let r = st.r0; r <= st.r1; r++) {
      const v = ev.value(addr(st.c, r));
      if (typeof v === 'string' && v.trim().startsWith('✔')) { for (let k = r + 1; k <= st.r1; k++) out.add(k); break; }
    }
    return out;
  }

  function fmtCell(v, dp) {
    if (v === null || v === undefined) return '';
    if (v.err) return v.err.split(' ')[0];
    if (typeof v === 'boolean') return v ? 'TRUE' : 'FALSE';
    if (typeof v === 'number') return NM.fmt(v, dp);
    return String(v);
  }
  // general number formatting used across app
  NM.fmt = function (v, dp) {
    if (v === null || v === undefined || (typeof v === 'number' && isNaN(v))) return '—';
    if (typeof v !== 'number') return String(v);
    if (!isFinite(v)) return v > 0 ? '∞' : '−∞';
    if (v === 0) return '0';
    const a = Math.abs(v); const d = dp ?? 6;
    if (a >= 1e7 || a < 1e-4) return v.toExponential(Math.min(4, Math.max(2, d - 2))).replace('e+', 'e');
    if (Number.isInteger(v) && a < 1e7) return String(v);
    return String(+v.toFixed(d));
  };

  // Plain-text dump (used as Python fallback output)
  function sheetToText(sheet) {
    const ev = makeEvaluator(sheet.cells); const rows = []; const cut = cutRows(sheet, ev);
    for (let r = 0; r < sheet.nR; r++) {
      if (cut.has(r)) continue;
      const row = []; let any = false;
      for (let c = 0; c < sheet.nC; c++) { const cell = sheet.cells[addr(c, r)]; const s = cell ? fmtCell(ev.value(addr(c, r)), cell.dp) : ''; if (s) any = true; row.push(s); }
      if (any) rows.push(row);
    }
    const w = []; rows.forEach((r) => r.forEach((s, i) => (w[i] = Math.max(w[i] || 0, Math.min(s.length, 28)))));
    return rows.map((r) => r.map((s, i) => s.slice(0, 28).padEnd(w[i])).join('  ').trimEnd()).join('\n');
  }
  function sheetToCSV(sheet, formulas) {
    const ev = makeEvaluator(sheet.cells); const lines = []; const cut = cutRows(sheet, ev);
    for (let r = 0; r < sheet.nR; r++) {
      const row = []; if (cut.has(r)) { lines.push(Array(sheet.nC).fill('')); continue; }
      for (let c = 0; c < sheet.nC; c++) { const cell = sheet.cells[addr(c, r)]; row.push(cell ? (formulas ? cell.raw : fmtCell(ev.value(addr(c, r)), 12)) : ''); }
      lines.push(row);
    }
    while (lines.length && lines[lines.length - 1].every((s) => s === '')) lines.pop();
    if (formulas) return lines.map((r) => r.join('\t')).join('\n');
    return lines.map((r) => r.map((s) => (/[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s)).join(',')).join('\n');
  }

  // rows a teacher reveals one by one: rows containing formulas but no input cells
  function revealRows(sheet) {
    const rows = new Map(); const cut = cutRows(sheet);
    for (const [a, cell] of Object.entries(sheet.cells)) {
      const p = parseAddr(a); if (!p) continue;
      if (cell.cls !== 'input' && cell.raw && cell.raw[0] === '=' && !cut.has(p.r)) rows.set(p.r, true);
    }
    return [...rows.keys()].sort((a, b) => a - b);
  }
  NM.Sheet = { revealRows, cutRows, SheetBuilder, makeEvaluator, fmtCell, sheetToText, sheetToCSV, A, AA };
})();
