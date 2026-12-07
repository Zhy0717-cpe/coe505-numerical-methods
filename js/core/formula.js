/* =====================================================================
 * formula.js — one Excel-syntax expression engine used everywhere:
 *   • spreadsheet cells          (=B4-(C4*(B4-A4))/(C4-D4))
 *   • user-typed functions       (EXP(-x)-x, x^3-2*x-5, ...)
 *   • translators                Excel → Python/NumPy, Excel → LaTeX
 * Precedence: comparison < + - < * / < unary minus < ^ (math convention,
 * so -x^2 = -(x^2)). When printing back to Excel, -(x^2) is parenthesised
 * so the copied formula behaves identically in Microsoft Excel.
 * ===================================================================== */
(function () {
  const NM = (window.NM = window.NM || {});

  class XLError extends Error {
    constructor(code) { super(code); this.code = code; }
  }

  // ---------- addresses ----------
  function colToIdx(s) { let n = 0; for (const ch of s) n = n * 26 + (ch.charCodeAt(0) - 64); return n - 1; }
  function idxToCol(i) { let s = ''; i++; while (i > 0) { const m = (i - 1) % 26; s = String.fromCharCode(65 + m) + s; i = Math.floor((i - 1) / 26); } return s; }
  function addr(c, r) { return idxToCol(c) + (r + 1); }          // 0-based → "A1"
  function parseAddr(a) { const m = /^\$?([A-Z]+)\$?(\d+)$/.exec(a); if (!m) return null; return { c: colToIdx(m[1]), r: +m[2] - 1 }; }

  // ---------- tokenizer ----------
  function tokenize(src) {
    const toks = []; let i = 0;
    while (i < src.length) {
      const ch = src[i];
      if (/\s/.test(ch)) { i++; continue; }
      const rest = src.slice(i); let m;
      if ((m = rest.match(/^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/))) { toks.push({ t: 'num', v: parseFloat(m[0]) }); i += m[0].length; continue; }
      if ((m = rest.match(/^"([^"]*)"/))) { toks.push({ t: 'str', v: m[1] }); i += m[0].length; continue; }
      if ((m = rest.match(/^(\$?)([A-Z]{1,3})(\$?)(\d+)(?![A-Za-z0-9_(])/))) {
        toks.push({ t: 'ref', c: colToIdx(m[2]), r: +m[4] - 1, ac: !!m[1], ar: !!m[3] }); i += m[0].length; continue;
      }
      if ((m = rest.match(/^[A-Za-z_][A-Za-z0-9_.]*/))) { toks.push({ t: 'id', v: m[0] }); i += m[0].length; continue; }
      const two = rest.slice(0, 2);
      if (two === '<=' || two === '>=' || two === '<>' || two === '**') { toks.push({ t: 'op', v: two === '**' ? '^' : two }); i += 2; continue; }
      if ('+-*/^(),:<>=&'.includes(ch)) { toks.push({ t: 'op', v: ch }); i++; continue; }
      throw new XLError('#NAME? (unexpected "' + ch + '")');
    }
    return toks;
  }

  // ---------- parser ----------
  function parse(src) {
    const toks = tokenize(src); let p = 0;
    const peek = () => toks[p];
    const isOp = (v) => toks[p] && toks[p].t === 'op' && toks[p].v === v;
    const eat = (v) => { if (!isOp(v)) throw new XLError('#SYNTAX (expected ' + v + ')'); p++; };
    function compare() {
      let a = add();
      while (peek() && peek().t === 'op' && ['<', '>', '<=', '>=', '=', '<>'].includes(peek().v)) { const op = toks[p++].v; a = { k: 'bin', op, a, b: add() }; }
      return a;
    }
    function add() {
      let a = mul();
      while (isOp('+') || isOp('-') || isOp('&')) { const op = toks[p++].v; a = { k: 'bin', op, a, b: mul() }; }
      return a;
    }
    function mul() {
      let a = unary();
      while (isOp('*') || isOp('/')) { const op = toks[p++].v; a = { k: 'bin', op, a, b: unary() }; }
      return a;
    }
    function unary() {
      if (isOp('-')) { p++; return { k: 'neg', a: unary() }; }
      if (isOp('+')) { p++; return unary(); }
      return pow();
    }
    function pow() {
      let a = primary();
      while (isOp('^')) { p++; const b = isOp('-') ? (p++, { k: 'neg', a: primary() }) : primary(); a = { k: 'bin', op: '^', a, b }; }
      return a;
    }
    function primary() {
      const t = toks[p];
      if (!t) throw new XLError('#SYNTAX (unexpected end)');
      if (t.t === 'num') { p++; return { k: 'num', v: t.v }; }
      if (t.t === 'str') { p++; return { k: 'str', v: t.v }; }
      if (t.t === 'ref') {
        p++;
        const ref = { k: 'ref', c: t.c, r: t.r, ac: t.ac, ar: t.ar };
        if (isOp(':')) { p++; const u = toks[p++]; if (!u || u.t !== 'ref') throw new XLError('#REF!'); return { k: 'range', a: ref, b: { k: 'ref', c: u.c, r: u.r, ac: u.ac, ar: u.ar } }; }
        return ref;
      }
      if (t.t === 'id') {
        p++;
        if (isOp('(')) {
          p++; const args = [];
          if (!isOp(')')) { args.push(compare()); while (isOp(',')) { p++; args.push(compare()); } }
          eat(')');
          return { k: 'fn', name: t.v.toUpperCase(), args };
        }
        const up = t.v.toUpperCase();
        if (up === 'TRUE') return { k: 'bool', v: true };
        if (up === 'FALSE') return { k: 'bool', v: false };
        if (t.v === 'pi' || t.v === 'PI') return { k: 'fn', name: 'PI', args: [] };
        return { k: 'var', name: t.v };
      }
      if (t.t === 'op' && t.v === '(') { p++; const e = compare(); eat(')'); return { k: 'paren', a: e }; }
      throw new XLError('#SYNTAX (unexpected "' + t.v + '")');
    }
    const ast = compare();
    if (p < toks.length) throw new XLError('#SYNTAX (extra "' + (toks[p].v ?? '') + '")');
    return ast;
  }
  const astCache = new Map();
  function parseCached(src) {
    let a = astCache.get(src);
    if (!a) { a = parse(src); if (astCache.size > 5000) astCache.clear(); astCache.set(src, a); }
    return a;
  }

  // ---------- values ----------
  const isArr = Array.isArray;
  function toNum(v) {
    if (v === null || v === undefined || v === '') return 0;
    if (typeof v === 'number') return v;
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'string') { const n = Number(v); if (isFinite(n)) return n; throw new XLError('#VALUE!'); }
    if (isArr(v)) return toNum(v[0][0]);
    throw new XLError('#VALUE!');
  }
  function getB(a, i, j) { const r = a.length === 1 ? 0 : i, c = a[0].length === 1 ? 0 : j; return a[r] ? a[r][c] : null; }
  function map2(a, b, f) {
    const A = isArr(a), B = isArr(b);
    if (!A && !B) return f(a, b);
    const R = Math.max(A ? a.length : 1, B ? b.length : 1), C = Math.max(A ? a[0].length : 1, B ? b[0].length : 1);
    const out = [];
    for (let i = 0; i < R; i++) { out.push([]); for (let j = 0; j < C; j++) out[i].push(f(A ? getB(a, i, j) : a, B ? getB(b, i, j) : b)); }
    return out;
  }
  const map1 = (a, f) => (isArr(a) ? a.map((r) => r.map(f)) : f(a));
  function flat(args) {
    const out = [];
    for (const a of args) { if (isArr(a)) for (const r of a) for (const v of r) { if (typeof v === 'number') out.push(v); else if (typeof v === 'boolean') out.push(v ? 1 : 0); } else if (a !== null && a !== '') out.push(toNum(a)); }
    return out;
  }
  const chk = (x) => { if (typeof x === 'number' && !isFinite(x)) throw new XLError(isNaN(x) ? '#NUM!' : '#DIV/0!'); return x; };
  const asMat = (v) => (isArr(v) ? v.map((r) => r.map(toNum)) : [[toNum(v)]]);

  // small dense linear algebra for array functions
  function mDet(A) {
    const n = A.length; if (n !== A[0].length) throw new XLError('#VALUE!');
    const M = A.map((r) => r.slice()); let d = 1;
    for (let k = 0; k < n; k++) {
      let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
      if (M[p][k] === 0) return 0;
      if (p !== k) { [M[p], M[k]] = [M[k], M[p]]; d = -d; }
      d *= M[k][k];
      for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; for (let j = k; j < n; j++) M[i][j] -= f * M[k][j]; }
    }
    return d;
  }
  function mInv(A) {
    const n = A.length; if (n !== A[0].length) throw new XLError('#VALUE!');
    const M = A.map((r, i) => [...r, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
    for (let k = 0; k < n; k++) {
      let p = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[p][k])) p = i;
      if (Math.abs(M[p][k]) < 1e-300) throw new XLError('#NUM!');
      [M[p], M[k]] = [M[k], M[p]];
      const pv = M[k][k]; for (let j = 0; j < 2 * n; j++) M[k][j] /= pv;
      for (let i = 0; i < n; i++) if (i !== k) { const f = M[i][k]; for (let j = 0; j < 2 * n; j++) M[i][j] -= f * M[k][j]; }
    }
    return M.map((r) => r.slice(n));
  }
  function mMul(A, B) {
    if (A[0].length !== B.length) throw new XLError('#VALUE!');
    return A.map((r) => B[0].map((_, j) => r.reduce((s, v, k) => s + v * B[k][j], 0)));
  }
  function linfit(ys, xs) {
    const y = flat([ys]), x = flat([xs]); const n = x.length;
    if (n !== y.length || n < 2) throw new XLError('#N/A');
    const sx = x.reduce((a, b) => a + b, 0), sy = y.reduce((a, b) => a + b, 0);
    const sxx = x.reduce((a, b) => a + b * b, 0), sxy = x.reduce((a, b, i) => a + b * y[i], 0);
    const m = (n * sxy - sx * sy) / (n * sxx - sx * sx), b = (sy - m * sx) / n;
    const ybar = sy / n; let st = 0, sr = 0;
    for (let i = 0; i < n; i++) { st += (y[i] - ybar) ** 2; sr += (y[i] - (m * x[i] + b)) ** 2; }
    return { m, b, r2: 1 - sr / st, syx: Math.sqrt(sr / (n - 2)) };
  }
  function fact(n) { n = Math.floor(n); if (n < 0) throw new XLError('#NUM!'); let f = 1; for (let i = 2; i <= n; i++) f *= i; return f; }

  const U = (f) => ({ map: f }); // elementwise numeric unary
  const FN = {
    ABS: U(Math.abs), SQRT: U((x) => { if (x < 0) throw new XLError('#NUM!'); return Math.sqrt(x); }),
    EXP: U(Math.exp), LN: U((x) => { if (x <= 0) throw new XLError('#NUM!'); return Math.log(x); }),
    LOG10: U((x) => { if (x <= 0) throw new XLError('#NUM!'); return Math.log10(x); }),
    SIN: U(Math.sin), COS: U(Math.cos), TAN: U(Math.tan), ASIN: U(Math.asin), ACOS: U(Math.acos), ATAN: U(Math.atan),
    SINH: U(Math.sinh), COSH: U(Math.cosh), TANH: U(Math.tanh), SIGN: U(Math.sign), INT: U(Math.floor),
    DEGREES: U((x) => (x * 180) / Math.PI), RADIANS: U((x) => (x * Math.PI) / 180), FACT: U(fact),
    PI: { f: () => Math.PI },
    LOG: { f: (x, b) => (b === undefined ? map1(x, (v) => Math.log10(toNum(v))) : map2(x, b, (u, v) => Math.log(toNum(u)) / Math.log(toNum(v)))) },
    POWER: { f: (a, b) => map2(a, b, (u, v) => chk(Math.pow(toNum(u), toNum(v)))) },
    ATAN2: { f: (x, y) => map2(x, y, (u, v) => Math.atan2(toNum(v), toNum(u))) }, // Excel order ATAN2(x,y)
    MOD: { f: (a, b) => map2(a, b, (u, v) => { u = toNum(u); v = toNum(v); if (v === 0) throw new XLError('#DIV/0!'); return u - v * Math.floor(u / v); }) },
    ROUND: { f: (a, d) => map2(a, d ?? 0, (u, v) => { const k = 10 ** toNum(v); return Math.round(toNum(u) * k) / k; }) },
    SUM: { f: (...a) => flat(a).reduce((s, v) => s + v, 0) },
    SUMSQ: { f: (...a) => flat(a).reduce((s, v) => s + v * v, 0) },
    AVERAGE: { f: (...a) => { const v = flat(a); if (!v.length) throw new XLError('#DIV/0!'); return v.reduce((s, x) => s + x, 0) / v.length; } },
    MAX: { f: (...a) => Math.max(...flat(a)) }, MIN: { f: (...a) => Math.min(...flat(a)) },
    COUNT: { f: (...a) => flat(a).length },
    SUMPRODUCT: { f: (...a) => { let acc = a[0]; for (let k = 1; k < a.length; k++) acc = map2(acc, a[k], (u, v) => toNum(u) * toNum(v)); return flat([acc]).reduce((s, v) => s + v, 0); } },
    AND: { f: (...a) => flat(a).every((v) => v !== 0) }, OR: { f: (...a) => flat(a).some((v) => v !== 0) },
    NOT: { f: (a) => !toNum(a) },
    MDETERM: { f: (a) => mDet(asMat(a)) }, MINVERSE: { f: (a) => mInv(asMat(a)) },
    MMULT: { f: (a, b) => mMul(asMat(a), asMat(b)) }, TRANSPOSE: { f: (a) => { const M = asMat(a); return M[0].map((_, j) => M.map((r) => r[j])); } },
    INDEX: { f: (a, r, c) => { const M = isArr(a) ? a : [[a]]; let i = toNum(r) - 1, j = c === undefined ? 0 : toNum(c) - 1; if (c === undefined && M.length === 1) { j = i; i = 0; } if (!M[i] || M[i][j] === undefined) throw new XLError('#REF!'); return M[i][j]; } },
    ROWS: { f: (a) => (isArr(a) ? a.length : 1) }, COLUMNS: { f: (a) => (isArr(a) ? a[0].length : 1) },
    SLOPE: { f: (y, x) => linfit(y, x).m }, INTERCEPT: { f: (y, x) => linfit(y, x).b }, RSQ: { f: (y, x) => linfit(y, x).r2 },
    STEYX: { f: (y, x) => linfit(y, x).syx }, LINEST: { f: (y, x) => { const L = linfit(y, x); return [[L.m, L.b]]; } },
    FORECAST: { f: (x0, y, x) => { const L = linfit(y, x); return L.m * toNum(x0) + L.b; } },
    MATCH: { f: (v, rng, t) => { const x = toNum(v); const arr = flat([rng]); const type = t === undefined ? 1 : toNum(t); if (type === 0) { const i = arr.findIndex((a) => a === x); if (i < 0) throw new XLError('#N/A'); return i + 1; } let pos = 0; for (let i = 0; i < arr.length; i++) { if (arr[i] <= x) pos = i + 1; else break; } if (!pos) throw new XLError('#N/A'); return pos; } },
    COMBIN: { f: (n, k) => fact(toNum(n)) / (fact(toNum(k)) * fact(toNum(n) - toNum(k))) },
  };
  NM.FN_NAMES = Object.keys(FN).concat(['IF', 'IFERROR']);

  // ---------- evaluator ----------
  function evaluate(ast, ctx) {
    switch (ast.k) {
      case 'num': return ast.v;
      case 'str': return ast.v;
      case 'bool': return ast.v;
      case 'paren': return evaluate(ast.a, ctx);
      case 'ref': if (!ctx.ref) throw new XLError('#REF!'); return ctx.ref(ast.c, ast.r);
      case 'range': {
        if (!ctx.ref) throw new XLError('#REF!');
        const r1 = Math.min(ast.a.r, ast.b.r), r2 = Math.max(ast.a.r, ast.b.r), c1 = Math.min(ast.a.c, ast.b.c), c2 = Math.max(ast.a.c, ast.b.c);
        const out = []; for (let r = r1; r <= r2; r++) { const row = []; for (let c = c1; c <= c2; c++) row.push(ctx.ref(c, r)); out.push(row); }
        return out;
      }
      case 'var': {
        if (ctx.vars && ast.name in ctx.vars) return ctx.vars[ast.name];
        if (ast.name === 'e') return Math.E;
        throw new XLError('#NAME? (' + ast.name + ')');
      }
      case 'neg': return map1(evaluate(ast.a, ctx), (v) => -toNum(v));
      case 'bin': {
        const a = evaluate(ast.a, ctx), b = evaluate(ast.b, ctx);
        switch (ast.op) {
          case '+': return map2(a, b, (u, v) => toNum(u) + toNum(v));
          case '-': return map2(a, b, (u, v) => toNum(u) - toNum(v));
          case '*': return map2(a, b, (u, v) => toNum(u) * toNum(v));
          case '/': return map2(a, b, (u, v) => { v = toNum(v); if (v === 0) throw new XLError('#DIV/0!'); return toNum(u) / v; });
          case '^': return map2(a, b, (u, v) => chk(Math.pow(toNum(u), toNum(v))));
          case '&': return map2(a, b, (u, v) => String(u ?? '') + String(v ?? ''));
          case '<': return map2(a, b, (u, v) => toNum(u) < toNum(v));
          case '>': return map2(a, b, (u, v) => toNum(u) > toNum(v));
          case '<=': return map2(a, b, (u, v) => toNum(u) <= toNum(v));
          case '>=': return map2(a, b, (u, v) => toNum(u) >= toNum(v));
          case '=': return map2(a, b, (u, v) => (typeof u === 'string' || typeof v === 'string' ? String(u) === String(v) : toNum(u) === toNum(v)));
          case '<>': return map2(a, b, (u, v) => (typeof u === 'string' || typeof v === 'string' ? String(u) !== String(v) : toNum(u) !== toNum(v)));
        }
        throw new XLError('#SYNTAX');
      }
      case 'fn': {
        if (ast.name === 'IF') {
          const c = evaluate(ast.args[0], ctx);
          if (isArr(c)) { const a = ast.args[1] ? evaluate(ast.args[1], ctx) : true, b = ast.args[2] ? evaluate(ast.args[2], ctx) : false; return map2(c, map2(a, b, (u, v) => [u, v]), (cc, uv) => (toNum(cc) ? uv[0] : uv[1])); }
          return toNum(c) ? (ast.args[1] ? evaluate(ast.args[1], ctx) : true) : ast.args[2] ? evaluate(ast.args[2], ctx) : false;
        }
        if (ast.name === 'IFERROR') { try { const v = evaluate(ast.args[0], ctx); if (typeof v === 'number' && !isFinite(v)) throw new XLError('#NUM!'); return v; } catch (e) { if (e instanceof XLError) return evaluate(ast.args[1], ctx); throw e; } }
        const def = FN[ast.name];
        if (!def) throw new XLError('#NAME? (' + ast.name + ')');
        const args = ast.args.map((a) => evaluate(a, ctx));
        if (def.map) return map1(args[0], (v) => chk(def.map(toNum(v))));
        return def.f(...args);
      }
    }
    throw new XLError('#SYNTAX');
  }

  // ---------- compile user expressions to JS functions ----------
  function compile(src, varNames) {
    const ast = parseCached(String(src).replace(/^=/, ''));
    const names = varNames || ['x'];
    return function (...vals) {
      const vars = {}; for (let i = 0; i < names.length; i++) vars[names[i]] = vals[i];
      try { const v = evaluate(ast, { vars }); return typeof v === 'number' ? v : toNum(v); } catch (e) { return NaN; }
    };
  }
  function check(src, varNames) {
    try {
      const ast = parse(String(src).replace(/^=/, ''));
      const bad = []; (function walk(n) { if (!n) return; if (n.k === 'var' && !(varNames || ['x']).includes(n.name) && n.name !== 'e') bad.push(n.name); if (n.k === 'fn' && !FN[n.name] && n.name !== 'IF' && n.name !== 'IFERROR') bad.push(n.name + '()'); ['a', 'b'].forEach((k) => n[k] && walk(n[k])); (n.args || []).forEach(walk); })(ast);
      return bad.length ? 'Unknown: ' + bad.join(', ') : null;
    } catch (e) { return e.code || e.message; }
  }

  // ---------- printers ----------
  const PREC = { cmp: 1, add: 2, mul: 3, neg: 4, pow: 5, atom: 6 };
  function precOf(n) {
    if (n.k === 'bin') { if (['<', '>', '<=', '>=', '=', '<>'].includes(n.op)) return PREC.cmp; if (n.op === '+' || n.op === '-' || n.op === '&') return PREC.add; if (n.op === '*' || n.op === '/') return PREC.mul; return PREC.pow; }
    if (n.k === 'neg') return PREC.neg;
    if (n.k === 'paren') return precOf(n.a);
    return PREC.atom;
  }
  const strip = (n) => (n.k === 'paren' ? strip(n.a) : n);

  // Excel printer, substitutes variables by refs / numbers
  function toExcel(src, varMap) {
    const ast = typeof src === 'string' ? parseCached(src.replace(/^=/, '')) : src;
    function pr(n0) {
      const n = strip(n0);
      switch (n.k) {
        case 'num': return fmtNum(n.v);
        case 'str': return '"' + n.v + '"';
        case 'bool': return n.v ? 'TRUE' : 'FALSE';
        case 'ref': return (n.ac ? '$' : '') + idxToCol(n.c) + (n.ar ? '$' : '') + (n.r + 1);
        case 'range': return pr(n.a) + ':' + pr(n.b);
        case 'var': {
          if (varMap && n.name in varMap) { const s = String(varMap[n.name]); return /^\$?[A-Z]+\$?\d+$/.test(s) || /^\d+(\.\d+)?$/.test(s) ? s : '(' + s + ')'; }
          if (n.name === 'e') return 'EXP(1)';
          return n.name;
        }
        case 'neg': { const a = strip(n.a); const s = pr(a); return '-' + (precOf(a) <= PREC.pow ? '(' + s + ')' : s); }
        case 'fn': return n.name + '(' + n.args.map(pr).join(',') + ')';
        case 'bin': {
          const p = precOf(n), a = strip(n.a), b = strip(n.b);
          let sa = pr(a), sb = pr(b);
          if (precOf(a) < p || (n.op === '^' && precOf(a) <= p)) sa = '(' + sa + ')';
          if (precOf(b) < p || (precOf(b) === p && (n.op === '-' || n.op === '/' || n.op === '^'))) sb = '(' + sb + ')';
          if (n.op === '^' && b.k === 'neg') sb = '(' + pr(b) + ')';
          return sa + n.op + sb;
        }
      }
      return '?';
    }
    return pr(ast);
  }

  const PYFN = { ABS: 'np.abs', SQRT: 'np.sqrt', EXP: 'np.exp', LN: 'np.log', LOG10: 'np.log10', SIN: 'np.sin', COS: 'np.cos', TAN: 'np.tan', ASIN: 'np.arcsin', ACOS: 'np.arccos', ATAN: 'np.arctan', SINH: 'np.sinh', COSH: 'np.cosh', TANH: 'np.tanh', SIGN: 'np.sign', INT: 'np.floor', DEGREES: 'np.degrees', RADIANS: 'np.radians' };
  function toPython(src, varMap) {
    const ast = typeof src === 'string' ? parseCached(src.replace(/^=/, '')) : src;
    function pr(n0) {
      const n = strip(n0);
      switch (n.k) {
        case 'num': return fmtNum(n.v);
        case 'str': return JSON.stringify(n.v);
        case 'bool': return n.v ? 'True' : 'False';
        case 'var': return varMap && n.name in varMap ? String(varMap[n.name]) : n.name === 'e' ? 'np.e' : n.name;
        case 'neg': { const a = strip(n.a); const s = pr(a); return '-' + (precOf(a) < PREC.pow ? '(' + s + ')' : s); }
        case 'fn': {
          const A = n.args.map(pr);
          if (n.name === 'PI') return 'np.pi';
          if (PYFN[n.name]) return PYFN[n.name] + '(' + A[0] + ')';
          if (n.name === 'POWER') return '(' + A[0] + ')**(' + A[1] + ')';
          if (n.name === 'LOG') return A.length > 1 ? '(np.log(' + A[0] + ')/np.log(' + A[1] + '))' : 'np.log10(' + A[0] + ')';
          if (n.name === 'IF') return 'np.where(' + A[0] + ', ' + A[1] + ', ' + A[2] + ')';
          if (n.name === 'MAX') return 'np.maximum(' + A.join(', ') + ')';
          if (n.name === 'MIN') return 'np.minimum(' + A.join(', ') + ')';
          if (n.name === 'MOD') return 'np.mod(' + A.join(', ') + ')';
          if (n.name === 'ROUND') return 'np.round(' + A.join(', ') + ')';
          if (n.name === 'FACT') return 'math.factorial(int(' + A[0] + '))';
          return n.name.toLowerCase() + '(' + A.join(', ') + ')';
        }
        case 'bin': {
          const p = precOf(n), a = strip(n.a), b = strip(n.b);
          const op = n.op === '^' ? '**' : n.op === '=' ? '==' : n.op === '<>' ? '!=' : n.op === '&' ? '+' : n.op;
          let sa = pr(a), sb = pr(b);
          if (precOf(a) < p || (n.op === '^' && precOf(a) <= PREC.pow)) sa = '(' + sa + ')';
          if (precOf(b) < p || (precOf(b) === p && (n.op === '-' || n.op === '/'))) sb = '(' + sb + ')';
          if (n.op === '^' && precOf(b) < PREC.atom) sb = '(' + sb + ')';
          return n.op === '*' || n.op === '/' || n.op === '^' ? sa + op + sb : sa + ' ' + op + ' ' + sb;
        }
      }
      return '?';
    }
    return pr(ast);
  }

  const TEXFN = { SIN: '\\sin', COS: '\\cos', TAN: '\\tan', LN: '\\ln', SINH: '\\sinh', COSH: '\\cosh', TANH: '\\tanh', ATAN: '\\tan^{-1}', ASIN: '\\sin^{-1}', ACOS: '\\cos^{-1}', LOG10: '\\log_{10}' };
  function toTex(src) {
    let ast; try { ast = typeof src === 'string' ? parseCached(src.replace(/^=/, '')) : src; } catch (e) { return '\\text{' + String(src).replace(/[\\{}]/g, '') + '}'; }
    function pr(n0) {
      const n = strip(n0);
      switch (n.k) {
        case 'num': return fmtNum(n.v).replace(/e([+-]?\d+)/, '\\times10^{$1}');
        case 'var': { const m = /^([a-zA-Z]+)(\d+)$/.exec(n.name); return m ? m[1] + '_{' + m[2] + '}' : n.name === 'alpha' ? '\\alpha' : n.name === 'omega' ? '\\omega' : n.name; }
        case 'neg': { const a = strip(n.a); return '-' + (precOf(a) < PREC.mul ? '\\left(' + pr(a) + '\\right)' : pr(a)); }
        case 'fn': {
          const A = n.args.map(pr);
          if (n.name === 'PI') return '\\pi';
          if (n.name === 'EXP') return 'e^{' + A[0] + '}';
          if (n.name === 'SQRT') return '\\sqrt{' + A[0] + '}';
          if (n.name === 'ABS') return '\\left|' + A[0] + '\\right|';
          if (n.name === 'POWER') return '\\left(' + A[0] + '\\right)^{' + A[1] + '}';
          if (TEXFN[n.name]) return TEXFN[n.name] + '\\left(' + A[0] + '\\right)';
          return '\\operatorname{' + n.name.toLowerCase() + '}\\left(' + A.join(',') + '\\right)';
        }
        case 'bin': {
          const p = precOf(n), a = strip(n.a), b = strip(n.b);
          if (n.op === '/') return '\\dfrac{' + pr(a) + '}{' + pr(b) + '}';
          if (n.op === '^') { const sa = precOf(a) < PREC.atom || a.k === 'fn' ? '\\left(' + pr(a) + '\\right)' : pr(a); return sa + '^{' + pr(b) + '}'; }
          let sa = pr(a), sb = pr(b);
          if (precOf(a) < p) sa = '\\left(' + sa + '\\right)';
          if (precOf(b) < p || (precOf(b) === p && n.op === '-')) sb = '\\left(' + sb + '\\right)';
          if (n.op === '*') { const num = b.k === 'num' || (b.k === 'bin' && strip(b.a).k === 'num'); return sa + (num ? ' \\cdot ' : '\\,') + sb; }
          const op = { '<=': '\\le', '>=': '\\ge', '<>': '\\ne' }[n.op] || n.op;
          return sa + ' ' + op + ' ' + sb;
        }
      }
      return '';
    }
    return pr(ast);
  }

  function fmtNum(v) {
    if (Number.isInteger(v) && Math.abs(v) < 1e15) return String(v);
    const s = String(+v.toPrecision(12));
    return s;
  }

  // Collect refs a formula depends on (for precedent highlighting)
  function refsOf(src) {
    const out = [];
    try {
      (function walk(n) {
        if (!n) return;
        if (n.k === 'ref') out.push({ c1: n.c, r1: n.r, c2: n.c, r2: n.r });
        else if (n.k === 'range') out.push({ c1: Math.min(n.a.c, n.b.c), r1: Math.min(n.a.r, n.b.r), c2: Math.max(n.a.c, n.b.c), r2: Math.max(n.a.r, n.b.r) });
        ['a', 'b'].forEach((k) => n[k] && n.k !== 'range' && walk(n[k]));
        (n.args || []).forEach(walk);
      })(parseCached(src.replace(/^=/, '')));
    } catch (e) { /* ignore */ }
    return out;
  }

  // Python function definition that never raises on 1/0 or overflow (returns inf/nan like Excel shows #DIV/0!)
  NM.pyFn = function (name, expr, vars) {
    vars = vars || ['x'];
    const conv = vars.map((v) => `    ${v} = np.float64(${v}) if np.ndim(${v}) == 0 else np.asarray(${v}, dtype=float)`).join('\n');
    return `def ${name}(${vars.join(', ')}):\n${conv}\n    return ${toPython(expr)}`;
  };
  NM.F = { XLError, parse, parseCached, evaluate, compile, check, toExcel, toPython, toTex, refsOf, addr, parseAddr, idxToCol, colToIdx, toNum, fmtNum };
})();
