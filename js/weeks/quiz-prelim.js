/* =====================================================================
 * quiz-prelim.js — Week 5: the Prelim Summative Quiz as a study page.
 *   Test I  — 10 multiple-choice items (click to check, explanation shown)
 *   Test II — 8 spreadsheet problems: answer check, step-by-step solution,
 *             one worksheet per item (like the real quiz) + answer key.
 * ===================================================================== */
(function () {
  const NM = window.NM, html = NM.html, fmt = NM.fmt;
  const { useState, useEffect, useMemo } = React;
  const { Tex } = NM.ui;
  const { Md, useBuild, Timer } = NM.deck;
  const SheetBuilder = NM.Sheet.SheetBuilder;
  const LS = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } };
  const SAVE = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
  const ea = (n, o) => Math.abs((n - o) / n) * 100;
  const f6 = (v) => fmt(v, 6);

  // ============================ TEST I ============================
  const MC = [
    { q: 'How close computed or measured values are to **each other** is called', c: ['precision', 'accuracy', 'bias', 'error'], a: 0,
      why: '**Precision** = how close the values are to each other. **Accuracy** = how close they are to the true value.' },
    { q: 'How many significant figures does $0.004560$ have?', c: ['3', '6', '4', '7'], a: 2,
      why: 'Leading zeros (0.00) only place the decimal point, so they do not count. The digits 4, 5, 6 and the trailing 0 after the decimal point all count: **4** significant figures.' },
    { q: 'The true percent relative error $\\varepsilon_t$ is computed as', c: ['$|\\text{true}-\\text{approx}|$', '$\\left|\\dfrac{\\text{true}-\\text{approx}}{\\text{true}}\\right|\\times100\\%$', '$\\text{approx}/\\text{true}$', '$\\text{true}\\times\\text{approx}$'], a: 1,
      why: 'Divide the error by the **true** value, then multiply by 100%. Choice A is the true error $E_t$ (no percent, not relative).' },
    { q: 'An iterative method stops when', c: ['$\\varepsilon_a<\\varepsilon_s$', '$\\varepsilon_a>\\varepsilon_s$', '$\\varepsilon_a=100\\%$', '$f(x)>0$'], a: 0,
      why: 'Keep going while the approximate error is still big. **Stop as soon as** $\\varepsilon_a$ drops **below** the stopping value $\\varepsilon_s$.' },
    { q: 'In the bisection method, if $f(x_l)\\cdot f(x_r)<0$, the root lies in', c: ['outside the bracket', 'exactly at $x_u$', '$[x_r,\\,x_u]$', '$[x_l,\\,x_r]$'], a: 3,
      why: 'A negative product means $f(x_l)$ and $f(x_r)$ have **opposite signs**, so the graph crosses zero between them: $[x_l, x_r]$. Set $x_u = x_r$.' },
    { q: 'The Newton–Raphson formula is', c: ['$x_{i+1}=(x_i+x_{i-1})/2$', '$x_{i+1}=x_i+f\'(x_i)$', '$x_{i+1}=x_i-f(x_i)/f\'(x_i)$', '$x_{i+1}=f(x_i)\\cdot f\'(x_i)$'], a: 2,
      why: 'Follow the tangent line at $x_i$ down to the x-axis: $x_{i+1}=x_i-\\dfrac{f(x_i)}{f\'(x_i)}$.' },
    { q: 'Which of the following is an **open** method?', c: ['Bisection', 'False position', 'Incremental search', 'Fixed-point iteration'], a: 3,
      why: 'Open methods start from one (or two) guesses with **no bracket**: fixed-point, Newton–Raphson, secant. Bisection, false position and incremental search all use a bracket.' },
    { q: 'How many initial guesses does the secant method need?', c: ['1', '2', '3', 'None'], a: 1,
      why: 'The secant line needs **two** points, $x_{i-1}$ and $x_i$. (Newton–Raphson needs only one.)' },
    { q: 'After forward elimination, the unknowns are solved from the last equation upward by', c: ['back substitution', 'forward substitution', 'partial pivoting', 'LU decomposition'], a: 0,
      why: 'The last equation has one unknown. Solve it, then go **back up** substituting: **back substitution**.' },
    { q: 'In Doolittle LU decomposition, the main diagonal of $L$ contains', c: ['zeros', 'ones', 'the pivots', 'the constants $b$'], a: 1,
      why: 'Doolittle puts **1s** on the diagonal of $L$; the pivots end up on the diagonal of $U$.' },
  ];
  const LETTERS = 'ABCD';

  function MCView() {
    const [pick, setPick] = useState(() => LS('sq-prelim-mc', {}));
    useEffect(() => SAVE('sq-prelim-mc', pick), [pick]);
    const n = Object.keys(pick).length, ok = MC.filter((m, i) => pick[i] === m.a).length;
    // → reveals the next unanswered item (handy when reviewing in class)
    useBuild({ next: () => { const i = MC.findIndex((m, k) => pick[k] === undefined); if (i < 0) return false; setPick({ ...pick, [i]: MC[i].a }); return true; },
      prev: () => { const ks = Object.keys(pick).map(Number); if (!ks.length) return false; const k = Math.max(...ks); const c = { ...pick }; delete c[k]; setPick(c); return true; } }, [pick]);
    return html`<div class="sq">
      <div class="sq-bar">
        <span class="sq-score"><b>${ok}</b> / ${MC.length} correct</span><span class="muted">${n} answered</span>
        <span class="grow"></span>
        <button class="btn btn-ghost" onClick=${() => setPick(Object.fromEntries(MC.map((m, i) => [i, m.a])))}>Show all answers</button>
        <button class="btn btn-ghost" onClick=${() => setPick({})}>Reset</button>
      </div>
      <div class="sq-mc">${MC.map((m, i) => { const p = pick[i]; const done = p !== undefined;
        return html`<article key=${i} class=${'sq-card' + (done ? (p === m.a ? ' is-ok' : ' is-no') : '')}>
          <div class="sq-qh"><span class="sq-n">${i + 1}</span><div class="sq-q"><${Md} s=${m.q} /></div></div>
          <div class="sq-ch">${m.c.map((c, j) => html`<button key=${j} disabled=${done} onClick=${() => setPick((c) => ({ ...c, [i]: j }))}
            class=${'sq-opt' + (done && j === m.a ? ' ok' : '') + (done && j === p && p !== m.a ? ' no' : '')}><b>${LETTERS[j]}</b><span><${Md} s=${c} /></span></button>`)}</div>
          ${done ? html`<div class="sq-why"><span class="sq-tag">${p === m.a ? '✓ Correct' : '✗ Answer: ' + LETTERS[m.a]}</span><${Md} s=${m.why} /></div>` : null}
        </article>`; })}</div>
    </div>`;
  }
  function mcSheet() {
    const S = new SheetBuilder(); S.title_('A1', 'Test I — Multiple Choice: type your answers in column B');
    S.hdr(2, 0, ['Item', 'Your answer', 'Key', 'Check']);
    MC.forEach((m, i) => { const r = 3 + i, R = r + 1; S.row(r, 0, [i + 1]); S.at(1, r, '', { cls: 'input' }); S.at(2, r, LETTERS[m.a]); S.at(3, r, `=IF(B${R}="","",IF(UPPER(B${R})=C${R},"✔","✘"))`, { cls: 'out' }); });
    S.label('A15', 'Score'); S.out('B15', '=COUNTIF(D4:D13,"✔")', { cls: 'key' });
    S.note('Type A, B, C or D in each orange cell. Column D checks it; B15 counts your score.');
    return S.build();
  }

  // ============================ TEST II ============================
  // ---- helpers to build the worksheets ----
  function head(S, n, title, params) { S.title_('A1', `Item ${n} — ${title}`); return S.params(2, params); }
  function bracket(n, name, fs, fx, xl0, xu0, tol, fp) {
    const rows = []; let xl = xl0, xu = xu0, old = null;
    for (let i = 1; i < 40; i++) { const xr = fp ? xu - (fx(xu) * (xl - xu)) / (fx(xl) - fx(xu)) : (xl + xu) / 2; const e = old === null ? null : ea(xr, old); const pr = fx(xl) * fx(xr);
      rows.push([i, xl, xu, xr, fx(xl), fx(xu), fx(xr), pr, e]); if (e !== null && e < tol) break; if (pr < 0) xu = xr; else xl = xr; old = xr; }
    const sheet = () => { const S = new SheetBuilder(); const R = head(S, n, `${name}, f(x) = ${fs('x')}`, [['xl', xl0, 'a'], ['xu', xu0, 'b'], ['εs (%)', tol, 'tol']]);
      S.hdr(6, 0, ['i', 'xl', 'xu', 'xr', 'f(xl)', 'f(xu)', 'f(xr)', 'f(xl)·f(xr)', 'εa (%)', 'status']); const N = rows.length + 2;
      for (let i = 1; i <= N; i++) { const r = 6 + i, rr = r + 1, pv = rr - 1;
        S.row(r, 0, [i, i === 1 ? '=' + R.a : `=IF(H${pv}<0,B${pv},D${pv})`, i === 1 ? '=' + R.b : `=IF(H${pv}<0,D${pv},C${pv})`,
          fp ? `=C${rr}-F${rr}*(B${rr}-C${rr})/(E${rr}-F${rr})` : `=(B${rr}+C${rr})/2`, '=' + fs('B' + rr), '=' + fs('C' + rr), '=' + fs('D' + rr), `=E${rr}*G${rr}`,
          i === 1 ? '' : `=ABS((D${rr}-D${pv})/D${rr})*100`, i === 1 ? '' : `=IF(I${rr}<${R.tol},"✔ converged",IF(H${rr}<0,"root in [xl,xr]","root in [xr,xu]"))`]);
        S.at(3, r, S.cells['D' + rr].raw, { cls: 'out' }); }
      S.stopAt(9, 7, 6 + N);
      S.note(fp ? 'xr = xu − f(xu)(xl − xu) / (f(xl) − f(xu)). If f(xl)·f(xr) < 0 then xu ← xr, otherwise xl ← xr.' : 'xr = (xl + xu)/2. If f(xl)·f(xr) < 0 then xu ← xr, otherwise xl ← xr.');
      return S.build(); };
    return { rows, root: rows[rows.length - 1][3], sheet, head: ['i', 'x_l', 'x_u', 'x_r', 'f(x_l)', 'f(x_u)', 'f(x_r)', 'f(x_l)f(x_r)', '\\varepsilon_a\\,(\\%)'] };
  }

  // ---- item 11: Maclaurin ----
  const I11 = (() => { const x = 0.4, terms = [0, 1, 2, 3].map((k) => x ** k / [1, 1, 2, 6][k]); const ap = terms.reduce((a, b) => a + b, 0), tv = Math.exp(x), et = ea(tv, ap);
    return { n: 11, topic: 'Maclaurin series', short: 'Maclaurin',
      q: 'Estimate $e^{0.4}$ using the **first 4 terms** of the Maclaurin series of $e^x$, then find the true percent relative error $\\varepsilon_t$.',
      answers: [{ l: 'e^{0.4}\\approx', v: ap, tol: 5e-4 }, { l: '\\varepsilon_t\\ (\\%)=', v: et, tol: 5e-3 }],
      steps: [
        { h: 'Write the series', m: 'e^x = 1 + x + \\frac{x^2}{2!} + \\frac{x^3}{3!} + \\cdots' },
        { h: 'Put x = 0.4 into the first 4 terms', m: `1 + 0.4 + \\frac{0.16}{2} + \\frac{0.064}{6} = 1 + 0.4 + 0.08 + ${f6(terms[3])}` },
        { h: 'Add them up', m: `e^{0.4} \\approx ${fmt(ap, 7)}` },
        { h: 'True value (calculator)', m: `e^{0.4} = ${fmt(tv, 7)}` },
        { h: 'True percent relative error', m: `\\varepsilon_t = \\left|\\frac{${fmt(tv, 7)} - ${fmt(ap, 7)}}{${fmt(tv, 7)}}\\right|\\times100\\% = ${fmt(et, 4)}\\%` },
      ],
      final: `e^{0.4}\\approx ${fmt(ap, 6)},\\qquad \\varepsilon_t \\approx ${fmt(et, 4)}\\%`,
      table: { head: ['k', 'x^k/k!'], rows: terms.map((t, k) => [k, t]) },
      sheet: () => { const S = new SheetBuilder(); const R = head(S, 11, 'Maclaurin series of e^x', [['x', x, 'x']]); S.hdr(4, 0, ['k', 'term = x^k / k!']);
        for (let k = 0; k < 4; k++) { S.at(0, 5 + k, k); S.at(1, 5 + k, `=${R.x}^A${6 + k}/FACT(A${6 + k})`, { cls: 'out' }); }
        S.label('A11', 'approx (sum of 4 terms)'); S.out('B11', '=SUM(B6:B9)', { cls: 'key' }); S.label('A12', 'true value e^x'); S.out('B12', `=EXP(${R.x})`); S.label('A13', 'εt (%)'); S.out('B13', '=ABS((B12-B11)/B12)*100', { cls: 'key' });
        S.note('Each term is x^k / k!. FACT(k) gives k!.'); return S.build(); },
      py: `import math\nx = 0.4\napprox = sum(x**k / math.factorial(k) for k in range(4))\ntrue = math.exp(x)\nprint("approx =", approx)\nprint("et % =", abs((true - approx) / true) * 100)` };
  })();

  // ---- items 12 & 13: bracketing ----
  const I12 = (() => { const B = bracket(12, 'Bisection', (r) => `${r}^2-10`, (x) => x * x - 10, 3, 4, 1, false);
    return { n: 12, topic: 'Bisection', short: 'Bisection', q: 'Find the root of $f(x)=x^2-10$ in the interval $[3, 4]$ using the **bisection method**. Stop when $\\varepsilon_a<1\\%$.',
      answers: [{ l: 'x_r\\approx', v: B.root, tol: 5e-4 }], table: B, sheet: B.sheet,
      steps: [
        { h: 'Check the bracket', m: 'f(3) = -1 < 0,\\quad f(4) = 6 > 0 \\;\\Rightarrow\\; \\text{root in } [3, 4]' },
        ...B.rows.map((r, i) => ({ h: `Iteration ${r[0]}`, m: `x_r=\\frac{${f6(r[1])}+${f6(r[2])}}{2}=${f6(r[3])},\\;\\; f(x_l)f(x_r)=${f6(r[7])}${r[8] == null ? '' : `,\\;\\; \\varepsilon_a=${fmt(r[8], 4)}\\%`}${i === B.rows.length - 1 ? '<1\\%\\;\\text{stop}' : ''}` })),
      ],
      final: `x_r \\approx ${f6(B.root)}\\quad(\\text{${B.rows.length} iterations})`,
      py: `f = lambda x: x**2 - 10\nxl, xu, old = 3, 4, None\nfor i in range(1, 50):\n    xr = (xl + xu) / 2\n    ea = abs((xr - old) / xr) * 100 if old else None\n    print(i, xl, xu, xr, ea)\n    if ea is not None and ea < 1: break\n    if f(xl) * f(xr) < 0: xu = xr\n    else: xl = xr\n    old = xr\nprint("root =", xr)` };
  })();
  const I13 = (() => { const B = bracket(13, 'False position', (r) => `${r}^3-15`, (x) => x ** 3 - 15, 2, 3, 1, true);
    return { n: 13, topic: 'False position', short: 'False position', q: 'Find the root of $f(x)=x^3-15$ in the interval $[2, 3]$ using the **false-position method**. Stop when $\\varepsilon_a<1\\%$.',
      answers: [{ l: 'x_r\\approx', v: B.root, tol: 5e-4 }], table: B, sheet: B.sheet,
      steps: [
        { h: 'Check the bracket', m: 'f(2) = -7 < 0,\\quad f(3) = 12 > 0 \\;\\Rightarrow\\; \\text{root in } [2, 3]' },
        { h: 'Formula', m: 'x_r = x_u - \\frac{f(x_u)\\,(x_l - x_u)}{f(x_l) - f(x_u)}' },
        ...B.rows.map((r, i) => ({ h: `Iteration ${r[0]}`, m: `x_r=${f6(r[2])}-\\frac{${f6(r[5])}(${f6(r[1])}-${f6(r[2])})}{${f6(r[4])}-${f6(r[5])}}=${f6(r[3])}${r[8] == null ? '' : `,\\;\\; \\varepsilon_a=${fmt(r[8], 4)}\\%`}${i === B.rows.length - 1 ? '<1\\%\\;\\text{stop}' : ''}` })),
      ],
      final: `x_r \\approx ${f6(B.root)}\\quad(\\text{${B.rows.length} iterations})`,
      py: `f = lambda x: x**3 - 15\nxl, xu, old = 2, 3, None\nfor i in range(1, 50):\n    xr = xu - f(xu) * (xl - xu) / (f(xl) - f(xu))\n    ea = abs((xr - old) / xr) * 100 if old else None\n    print(i, xl, xu, xr, ea)\n    if ea is not None and ea < 1: break\n    if f(xl) * f(xr) < 0: xu = xr\n    else: xl = xr\n    old = xr\nprint("root =", xr)` };
  })();

  // ---- item 14: fixed point ----
  const I14 = (() => { const rows = []; let x = 0; for (let i = 1; i < 40; i++) { const nx = Math.sqrt(x + 2), e = ea(nx, x); rows.push([i, x, nx, e]); x = nx; if (e < 1) break; }
    return { n: 14, topic: 'Fixed-point iteration', short: 'Fixed point', q: 'Find the root of $x=\\sqrt{x+2}$ using **fixed-point iteration** with $x_0=0$. Stop when $\\varepsilon_a<1\\%$.',
      answers: [{ l: 'x\\approx', v: x, tol: 5e-4 }],
      table: { head: ['i', 'x_i', 'x_{i+1}=\\sqrt{x_i+2}', '\\varepsilon_a\\,(\\%)'], rows },
      steps: [
        { h: 'It is already in the form x = g(x)', m: 'g(x) = \\sqrt{x+2},\\qquad x_{i+1} = \\sqrt{x_i + 2}' },
        ...rows.map((r, i) => ({ h: `Iteration ${r[0]}`, m: `x_{${r[0]}}=\\sqrt{${f6(r[1])}+2}=${f6(r[2])},\\;\\; \\varepsilon_a=${fmt(r[3], 4)}\\%${i === rows.length - 1 ? '<1\\%\\;\\text{stop}' : ''}` })),
      ],
      final: `x \\approx ${f6(x)}\\quad(\\text{true root } = 2)`,
      sheet: () => { const S = new SheetBuilder(); const R = head(S, 14, 'Fixed-point iteration, x = √(x + 2)', [['x0', 0, 'x0'], ['εs (%)', 1, 'tol']]); S.hdr(5, 0, ['i', 'xi', 'x(i+1) = √(xi+2)', 'εa (%)', 'status']); const N = rows.length + 2;
        for (let i = 1; i <= N; i++) { const r = 5 + i, rr = r + 1; S.row(r, 0, [i, i === 1 ? '=' + R.x0 : `=C${rr - 1}`, `=SQRT(B${rr}+2)`, `=ABS((C${rr}-B${rr})/C${rr})*100`, `=IF(D${rr}<${R.tol},"✔ converged","keep going")`]); S.at(2, r, `=SQRT(B${rr}+2)`, { cls: 'out' }); }
        S.stopAt(4, 6, 5 + N); S.note('Each new x is √(old x + 2). The next row starts from the value just found.'); return S.build(); },
      py: `import math\nx = 0\nfor i in range(1, 50):\n    nx = math.sqrt(x + 2)\n    ea = abs((nx - x) / nx) * 100\n    print(i, nx, ea)\n    x = nx\n    if ea < 1: break` };
  })();

  // ---- item 15: Newton–Raphson ----
  const I15 = (() => { const rows = []; let x = 3; for (let i = 1; i < 40; i++) { const fx = x * x - 11, d = 2 * x, nx = x - fx / d, e = ea(nx, x); rows.push([i, x, fx, d, nx, e]); x = nx; if (e < 0.01) break; }
    return { n: 15, topic: 'Newton–Raphson', short: 'Newton–Raphson', q: 'Find the root of $f(x)=x^2-11$ using the **Newton–Raphson method** with $x_0=3$. Stop when $\\varepsilon_a<0.01\\%$.',
      answers: [{ l: 'x\\approx', v: x, tol: 5e-5 }],
      table: { head: ['i', 'x_i', 'f(x_i)', "f'(x_i)", 'x_{i+1}', '\\varepsilon_a\\,(\\%)'], rows },
      steps: [
        { h: 'Derivative', m: "f(x) = x^2 - 11,\\qquad f'(x) = 2x" },
        { h: 'Formula', m: 'x_{i+1} = x_i - \\frac{x_i^2 - 11}{2x_i}' },
        ...rows.map((r, i) => ({ h: `Iteration ${r[0]}`, m: `x_{${r[0]}}=${f6(r[1])}-\\frac{${fmt(r[2], 6)}}{${f6(r[3])}}=${fmt(r[4], 8)},\\;\\; \\varepsilon_a=${fmt(r[5], 4)}\\%${i === rows.length - 1 ? '<0.01\\%\\;\\text{stop}' : ''}` })),
      ],
      final: `x \\approx ${fmt(x, 7)}\\quad(\\sqrt{11} = ${fmt(Math.sqrt(11), 7)})`,
      sheet: () => { const S = new SheetBuilder(); const R = head(S, 15, "Newton–Raphson, f(x) = x^2 − 11, f'(x) = 2x", [['x0', 3, 'x0'], ['εs (%)', 0.01, 'tol']]); S.hdr(5, 0, ['i', 'xi', 'f(xi)', "f'(xi)", 'x(i+1)', 'εa (%)', 'status']); const N = rows.length + 2;
        for (let i = 1; i <= N; i++) { const r = 5 + i, rr = r + 1; S.row(r, 0, [i, i === 1 ? '=' + R.x0 : `=E${rr - 1}`, `=B${rr}^2-11`, `=2*B${rr}`, `=B${rr}-C${rr}/D${rr}`, `=ABS((E${rr}-B${rr})/E${rr})*100`, `=IF(F${rr}<${R.tol},"✔ converged","keep going")`]); S.at(4, r, `=B${rr}-C${rr}/D${rr}`, { cls: 'out' }); }
        S.stopAt(6, 6, 5 + N); S.note("x(i+1) = xi − f(xi) / f'(xi). The next row starts from the new x."); return S.build(); },
      py: `x = 3\nfor i in range(1, 50):\n    nx = x - (x**2 - 11) / (2 * x)\n    ea = abs((nx - x) / nx) * 100\n    print(i, nx, ea)\n    x = nx\n    if ea < 0.01: break` };
  })();

  // ---- item 16: secant ----
  const I16 = (() => { const f = (x) => x ** 3 - 30; const rows = []; let a = 3, b = 4; for (let i = 1; i < 40; i++) { const nx = b - (f(b) * (a - b)) / (f(a) - f(b)), e = ea(nx, b); rows.push([i, a, b, f(a), f(b), nx, e]); a = b; b = nx; if (e < 0.01) break; }
    return { n: 16, topic: 'Secant method', short: 'Secant', q: 'Find the root of $f(x)=x^3-30$ using the **secant method** with $x_{-1}=3$ and $x_0=4$. Stop when $\\varepsilon_a<0.01\\%$.',
      answers: [{ l: 'x\\approx', v: b, tol: 5e-5 }],
      table: { head: ['i', 'x_{i-1}', 'x_i', 'f(x_{i-1})', 'f(x_i)', 'x_{i+1}', '\\varepsilon_a\\,(\\%)'], rows },
      steps: [
        { h: 'Formula (no derivative needed)', m: 'x_{i+1} = x_i - \\frac{f(x_i)\\,(x_{i-1} - x_i)}{f(x_{i-1}) - f(x_i)}' },
        ...rows.map((r, i) => ({ h: `Iteration ${r[0]}`, m: `x_{${r[0]}}=${f6(r[2])}-\\frac{${f6(r[4])}(${f6(r[1])}-${f6(r[2])})}{${f6(r[3])}-(${f6(r[4])})}=${fmt(r[5], 8)},\\;\\; \\varepsilon_a=${fmt(r[6], 4)}\\%${i === rows.length - 1 ? '<0.01\\%\\;\\text{stop}' : ''}` })),
      ],
      final: `x \\approx ${fmt(b, 7)}\\quad(\\sqrt[3]{30} = ${fmt(Math.cbrt(30), 7)})`,
      sheet: () => { const S = new SheetBuilder(); const R = head(S, 16, 'Secant method, f(x) = x^3 − 30', [['x₋₁', 3, 'a'], ['x₀', 4, 'b'], ['εs (%)', 0.01, 'tol']]); S.hdr(6, 0, ['i', 'x(i−1)', 'xi', 'f(x(i−1))', 'f(xi)', 'x(i+1)', 'εa (%)', 'status']); const N = rows.length + 2;
        for (let i = 1; i <= N; i++) { const r = 6 + i, rr = r + 1; S.row(r, 0, [i, i === 1 ? '=' + R.a : `=C${rr - 1}`, i === 1 ? '=' + R.b : `=F${rr - 1}`, `=B${rr}^3-30`, `=C${rr}^3-30`, `=C${rr}-E${rr}*(B${rr}-C${rr})/(D${rr}-E${rr})`, `=ABS((F${rr}-C${rr})/F${rr})*100`, `=IF(G${rr}<${R.tol},"✔ converged","keep going")`]); S.at(5, r, `=C${rr}-E${rr}*(B${rr}-C${rr})/(D${rr}-E${rr})`, { cls: 'out' }); }
        S.stopAt(7, 7, 6 + N); S.note('Next row: the old xi becomes x(i−1) and the new x(i+1) becomes xi.'); return S.build(); },
      py: `f = lambda x: x**3 - 30\na, b = 3, 4\nfor i in range(1, 50):\n    nx = b - f(b) * (a - b) / (f(a) - f(b))\n    ea = abs((nx - b) / nx) * 100\n    print(i, nx, ea)\n    a, b = b, nx\n    if ea < 0.01: break` };
  })();

  // ---- item 17: Gaussian elimination ----
  const I17 = { n: 17, topic: 'Gaussian elimination', short: 'Gauss elimination',
    q: 'Solve the system using **Gaussian elimination**: $\\;x_1+x_2+x_3=9,\\;\\; 2x_1+x_2-x_3=3,\\;\\; x_1-x_2+2x_3=7$',
    answers: [{ l: 'x_1=', v: 2, tol: 1e-3 }, { l: 'x_2=', v: 3, tol: 1e-3 }, { l: 'x_3=', v: 4, tol: 1e-3 }],
    steps: [
      { h: 'Augmented matrix', m: '\\left[\\begin{array}{ccc|c}1&1&1&9\\\\2&1&-1&3\\\\1&-1&2&7\\end{array}\\right]' },
      { h: 'Eliminate x₁: R2 − 2R1, R3 − 1R1', m: '\\left[\\begin{array}{ccc|c}1&1&1&9\\\\0&-1&-3&-15\\\\0&-2&1&-2\\end{array}\\right]' },
      { h: 'Eliminate x₂: R3 − 2R2  (m = −2 / −1 = 2)', m: '\\left[\\begin{array}{ccc|c}1&1&1&9\\\\0&-1&-3&-15\\\\0&0&7&28\\end{array}\\right]' },
      { h: 'Back substitution, last row first', m: 'x_3=\\frac{28}{7}=4,\\quad x_2=\\frac{-15+3(4)}{-1}=3,\\quad x_1=9-3-4=2' },
      { h: 'Check in equation 3', m: '2-3+2(4)=7\\;\\checkmark' },
    ],
    final: 'x_1 = 2,\\quad x_2 = 3,\\quad x_3 = 4',
    sheet: () => { const S = new SheetBuilder(); S.title_('A1', 'Item 17 — Gaussian elimination'); const A = [[1, 1, 1, 9], [2, 1, -1, 3], [1, -1, 2, 7]];
      S.hdr(2, 0, ['', 'x1', 'x2', 'x3', 'b', '', 'multiplier']); A.forEach((row, i) => { S.at(0, 3 + i, 'R' + (i + 1), { cls: 'label' }); row.forEach((v, j) => S.at(1 + j, 3 + i, v, { cls: 'input' })); });
      S.at(0, 7, 'Step 1: eliminate x1', { cls: 'hdr' });
      const cols = ['B', 'C', 'D', 'E'];
      cols.forEach((c, j) => { S.at(1 + j, 8, `=${c}4`); S.at(1 + j, 9, `=${c}5-$G$10*${c}4`); S.at(1 + j, 10, `=${c}6-$G$11*${c}4`); });
      ['R1', 'R2 − m·R1', 'R3 − m·R1'].forEach((l, i) => S.at(0, 8 + i, l, { cls: 'label' })); S.out('G10', '=B5/B4'); S.out('G11', '=B6/B4');
      S.at(0, 12, 'Step 2: eliminate x2', { cls: 'hdr' });
      cols.forEach((c, j) => { S.at(1 + j, 13, `=${c}9`); S.at(1 + j, 14, `=${c}10`); S.at(1 + j, 15, `=${c}11-$G$16*${c}10`); });
      ['R1', 'R2', 'R3 − m·R2'].forEach((l, i) => S.at(0, 13 + i, l, { cls: 'label' })); S.out('G16', '=C11/C10');
      S.at(0, 17, 'Back substitution', { cls: 'hdr' });
      S.label('A19', 'x3'); S.out('B19', '=E16/D16', { cls: 'key' }); S.label('A20', 'x2'); S.out('B20', '=(E15-D15*B19)/C15', { cls: 'key' }); S.label('A21', 'x1'); S.out('B21', '=(E14-C14*B20-D14*B19)/B14', { cls: 'key' });
      S.note('Multiplier m = (number to remove) / (pivot). New row = row − m × pivot row.'); return S.build(); },
    py: `import numpy as np\nA = np.array([[1, 1, 1], [2, 1, -1], [1, -1, 2]], float)\nb = np.array([9, 3, 7], float)\nn = 3\nfor k in range(n - 1):            # forward elimination\n    for i in range(k + 1, n):\n        m = A[i, k] / A[k, k]\n        A[i, k:] -= m * A[k, k:]\n        b[i] -= m * b[k]\nx = np.zeros(n)\nfor i in range(n - 1, -1, -1):    # back substitution\n    x[i] = (b[i] - A[i, i + 1:] @ x[i + 1:]) / A[i, i]\nprint("x =", x)` };

  // ---- item 18: LU (Doolittle) ----
  const I18 = { n: 18, topic: 'LU decomposition (Doolittle)', short: 'LU (Doolittle)',
    q: 'Solve the system using **LU decomposition (Doolittle)**: $\\;x_1+2x_2+x_3=4,\\;\\; 2x_1+5x_2+3x_3=10,\\;\\; x_1+3x_2+4x_3=8$',
    answers: [{ l: 'x_1=', v: 1, tol: 1e-3 }, { l: 'x_2=', v: 1, tol: 1e-3 }, { l: 'x_3=', v: 1, tol: 1e-3 }],
    steps: [
      { h: 'Row 1 of U is row 1 of A; column 1 of L is column 1 of A ÷ 1', m: 'u_{11}=1,\\;u_{12}=2,\\;u_{13}=1,\\qquad \\ell_{21}=\\tfrac21=2,\\;\\ell_{31}=\\tfrac11=1' },
      { h: 'Row 2 of U, then ℓ₃₂', m: 'u_{22}=5-2(2)=1,\\;\\; u_{23}=3-2(1)=1,\\;\\; \\ell_{32}=\\frac{3-1(2)}{1}=1' },
      { h: 'Last pivot', m: 'u_{33}=4-1(1)-1(1)=2' },
      { h: 'So A = LU', m: 'L=\\begin{bmatrix}1&0&0\\\\2&1&0\\\\1&1&1\\end{bmatrix},\\quad U=\\begin{bmatrix}1&2&1\\\\0&1&1\\\\0&0&2\\end{bmatrix}' },
      { h: 'Forward substitution: L d = b', m: 'd_1=4,\\quad d_2=10-2(4)=2,\\quad d_3=8-1(4)-1(2)=2' },
      { h: 'Back substitution: U x = d', m: 'x_3=\\frac22=1,\\quad x_2=2-1(1)=1,\\quad x_1=4-2(1)-1(1)=1' },
    ],
    final: 'x_1 = 1,\\quad x_2 = 1,\\quad x_3 = 1',
    sheet: () => { const S = new SheetBuilder(); S.title_('A1', 'Item 18 — LU decomposition (Doolittle)'); const A = [[1, 2, 1], [2, 5, 3], [1, 3, 4]], b = [4, 10, 8];
      S.hdr(2, 0, ['A', 'c1', 'c2', 'c3', '', 'b']); A.forEach((row, i) => { S.at(0, 3 + i, 'r' + (i + 1), { cls: 'label' }); row.forEach((v, j) => S.at(1 + j, 3 + i, v, { cls: 'input' })); S.at(5, 3 + i, b[i], { cls: 'input' }); });
      S.hdr(7, 0, ['L', 'c1', 'c2', 'c3']); S.hdr(7, 5, ['U', 'c1', 'c2', 'c3']);
      // L (rows 9-11), U (rows 9-11, cols G-I)
      const L = [[1, 0, 0], ['=B5/G9', 1, 0], ['=B6/G9', '=(C6-B11*H9)/H10', 1]];
      const U = [['=B4', '=C4', '=D4'], [0, '=C5-B10*H9', '=D5-B10*I9'], [0, 0, '=D6-B11*I9-C11*I10']];
      for (let i = 0; i < 3; i++) { S.at(0, 8 + i, 'r' + (i + 1), { cls: 'label' }); S.at(5, 8 + i, 'r' + (i + 1), { cls: 'label' });
        for (let j = 0; j < 3; j++) { const lv = L[i][j], uv = U[i][j]; S.at(1 + j, 8 + i, lv, typeof lv === 'string' ? { cls: 'out' } : {}); S.at(6 + j, 8 + i, uv, typeof uv === 'string' ? { cls: 'out' } : {}); } }
      S.at(0, 12, 'Forward: L d = b', { cls: 'hdr' }); S.label('A14', 'd1'); S.out('B14', '=F4'); S.label('A15', 'd2'); S.out('B15', '=F5-B10*B14'); S.label('A16', 'd3'); S.out('B16', '=F6-B11*B14-C11*B15');
      S.at(0, 17, 'Back: U x = d', { cls: 'hdr' }); S.label('A19', 'x3'); S.out('B19', '=B16/I11', { cls: 'key' }); S.label('A20', 'x2'); S.out('B20', '=(B15-I10*B19)/H10', { cls: 'key' }); S.label('A21', 'x1'); S.out('B21', '=(B14-H9*B20-I9*B19)/G9', { cls: 'key' });
      S.note('Doolittle: L has 1s on its diagonal. Solve L d = b from the top down, then U x = d from the bottom up.'); return S.build(); },
    py: `import numpy as np\nA = np.array([[1, 2, 1], [2, 5, 3], [1, 3, 4]], float)\nb = np.array([4, 10, 8], float)\nn = 3\nL, U = np.eye(n), np.zeros((n, n))\nfor i in range(n):                 # Doolittle\n    for j in range(i, n):\n        U[i, j] = A[i, j] - L[i, :i] @ U[:i, j]\n    for j in range(i + 1, n):\n        L[j, i] = (A[j, i] - L[j, :i] @ U[:i, i]) / U[i, i]\nd = np.zeros(n)\nfor i in range(n): d[i] = b[i] - L[i, :i] @ d[:i]\nx = np.zeros(n)\nfor i in range(n - 1, -1, -1): x[i] = (d[i] - U[i, i + 1:] @ x[i + 1:]) / U[i, i]\nprint("L =", L, "U =", U, "x =", x, sep="\\n")` };

  const ITEMS = [I11, I12, I13, I14, I15, I16, I17, I18];
  const itemOf = (p) => ITEMS.find((it) => it.n === +(p && p.item)) || ITEMS[0];
  const blank = (base, title) => NM.templateOf(base, title);

  function AnswerCheck({ it }) {
    const [v, setV] = useState({}); const [res, setRes] = useState(null);
    useEffect(() => { setV({}); setRes(null); }, [it.n]);
    const check = () => setRes(it.answers.map((a, i) => { const x = parseFloat(String(v[i] || '').replace(/[^\d.eE+-]/g, '')); return isFinite(x) && Math.abs(x - a.v) <= a.tol; }));
    return html`<div class="sq-check"><span class="label">Check your answer</span>
      <div class="sq-check-row">${it.answers.map((a, i) => html`<label key=${i} class=${res ? (res[i] ? 'ok' : 'no') : ''}><${Tex} tex=${a.l} />
        <input class="inp" inputmode="decimal" value=${v[i] || ''} onInput=${(e) => { setV({ ...v, [i]: e.target.value }); setRes(null); }} onKeyDown=${(e) => { e.stopPropagation(); if (e.key === 'Enter') check(); }} />${res ? html`<i>${res[i] ? '✓' : '✗'}</i>` : null}</label>`)}
      <button class="btn" onClick=${check}>Check</button></div>
      ${res ? html`<p class=${'sq-msg ' + (res.every(Boolean) ? 'ok' : 'no')}>${res.every(Boolean) ? 'Correct! Compare your table with the solution below.' : 'Not yet. Check your formulas, your stopping rule, and your rounding.'}</p>` : null}</div>`;
  }

  function PSView({ p, set }) {
    const it = itemOf(p);
    const [shown, setShown] = useState(0); const [key, setKey] = useState(false);
    useEffect(() => { setShown(0); setKey(false); }, [it.n]);
    const total = it.steps.length + 1; // + final answer
    useBuild({ next: () => { if (shown < total) { setShown(shown + 1); return true; } if (!key) { setKey(true); return true; } return false; },
      prev: () => { if (key) { setKey(false); return true; } if (shown > 0) { setShown(shown - 1); return true; } return false; } }, [shown, key, it.n]);
    const bases = useMemo(() => ITEMS.map((x) => ({ n: x.n, base: x.sheet() })), []);
    const sheets = useMemo(() => [...bases.map((b) => ({ key: 'i' + b.n, name: 'Item ' + b.n, base: blank(b.base, `Item ${b.n} — ${ITEMS.find((x) => x.n === b.n).topic} (your work)`), persist: true })),
      ...(key ? [{ key: 'k' + it.n, name: 'Key ' + it.n, base: bases.find((b) => b.n === it.n).base }] : [])], [bases, key, it.n]);
    return html`<div class="sq">
      <nav class="sq-items" aria-label="Items">${ITEMS.map((x) => html`<button key=${x.n} class=${x.n === it.n ? 'on' : ''} onClick=${() => set({ item: x.n })}><b>${x.n}</b><span>${x.short}</span></button>`)}</nav>
      <div class="sq-ps">
        <section class="sq-prob">
          <div class="sq-prob-h"><span class="eyebrow">Item ${it.n} · ${it.topic} · 5 points</span><${Timer} /></div>
          <div class="sq-prob-q"><${Md} s=${it.q} block /></div>
          <${AnswerCheck} it=${it} />
        </section>
        <section class="sq-sol">
          <div class="sq-sol-h"><span class="label">Solution</span><span class="grow"></span>
            <button class="btn btn-ghost" disabled=${shown === 0} onClick=${() => setShown(0)}>Hide</button>
            <button class="btn btn-ghost" onClick=${() => setShown(total)}>Show all</button>
            <button class="btn btn-primary" disabled=${shown >= total} onClick=${() => setShown(shown + 1)}>${shown === 0 ? 'Start solution' : 'Next step'} <kbd>→</kbd></button></div>
          ${shown === 0 ? html`<p class="muted sq-empty">Try it first in your worksheet below. Then press <kbd>→</kbd> to see the solution one step at a time.</p>` : null}
          <ol class="steps">${it.steps.slice(0, shown).map((s, i) => html`<li key=${i} class=${i === shown - 1 ? 'is-new' : ''}><b>${s.h}</b>${s.m ? html`<${Tex} block tex=${s.m} />` : null}</li>`)}</ol>
          ${shown >= total ? html`<div class="sq-final"><span class="sq-tag">✓ Final answer (box it)</span><${Tex} block tex=${it.final} /></div>` : null}
        </section>
      </div>
      <section class="sq-xl">
        <${NM.Excel} sheets=${sheets} focusKey=${key ? 'k' + it.n : 'i' + it.n} storageKey="sq-prelim-ps" fileName="Prelim-Summative-Quiz" simple
          lead=${html`<div class="sq-xl-h"><span class="label">Worksheet — one sheet per item, like the quiz. Every computed cell must be a formula.</span><span class="grow"></span>
            ${key ? html`<button class="btn btn-ghost" onClick=${() => setKey(false)}>Hide answer key</button>` : html`<button class="btn" onClick=${() => setKey(true)}>Show answer key sheet</button>`}</div>`} />
      </section>
    </div>`;
  }

  const ALL_PY = ITEMS.map((x) => `# ---- Item ${x.n}: ${x.topic} ----\n${x.py}`).join('\n\n');
  NM.prelimQuiz = [
    { id: 'sq-prelim-mc', title: 'Prelim Summative Quiz — Test I: Multiple Choice', short: 'Test I', blurb: '10 items, 1 point each. Pick an answer to check it, and read why. In class, press → to reveal the answers one by one.',
      defaults: {}, presets: [], View: MCView, sheet: mcSheet,
      python: () => `# Test I: a few items you can check with Python\nprint("Item 2 - significant figures of 0.004560:", len("4560"))\ntrue, approx = 3.14159265, 3.14\nprint("Item 3 - et % =", abs((true - approx) / true) * 100)` },
    { id: 'sq-prelim-ps', title: 'Prelim Summative Quiz — Test II: Problem Solving', short: 'Test II', blurb: '8 items, 5 points each. Solve each one in its own worksheet using formulas, check your answer, then reveal the solution step by step.',
      defaults: { item: 11 }, presets: [], View: PSView, sheet: (p) => itemOf(p).sheet(), python: (p) => itemOf(p).py },
  ];
  NM.prelimQuiz.ALL_PY = ALL_PY;
  NM.prelimQuiz.ITEMS = ITEMS; NM.prelimQuiz.MC = MC;
})();
