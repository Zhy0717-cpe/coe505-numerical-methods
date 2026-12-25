/* Presentation content — Weeks 6–8 (CLO 2, CLO 3) */
(function () {
  const NM = window.NM, N = NM.N, F = (v, d = 6) => NM.fmt(v, d), T = (e) => NM.F.toTex(e);
  const st = (h, m) => ({ h, m });
  const C = (NM.content = NM.content || {});
  const texM = (M, d = 4) => '\\begin{bmatrix}' + M.map((r) => r.map((v) => F(Math.abs(v) < 1e-12 ? 0 : v, d)).join('&')).join('\\\\') + '\\end{bmatrix}';
  const parse = (s) => String(s).split(/[,\s]+/).map(Number).filter(isFinite);
  const sysTex = (A, b) => '\\begin{cases}' + A.map((r, i) => r.map((v, j) => (v === 0 ? '' : (v < 0 ? '-' : j ? '+' : '') + (Math.abs(v) === 1 ? '' : F(Math.abs(v), 4)) + 'x_' + (j + 1))).join('') + '=' + F(b[i], 5)).join('\\\\') + '\\end{cases}';
  const pts = (x, y) => x.map((v, i) => `(${v},\\,${y[i]})`).join(',\\ ');

  // ------------------------------------------------------------------ W6 Gauss–Jacobi & Gauss–Seidel (kept simple)
  const iterNAME = { jacobi: 'Gauss–Jacobi', gs: 'Gauss–Seidel' };
  // "x1 = (9 − 1·x2) / 4" with the actual numbers
  const ruleTex = (A, b, i) => {
    let num = F(b[i], 5);
    A[i].forEach((v, j) => { if (j === i || !v) return; num += `${v > 0 ? '-' : '+'}${Math.abs(v) === 1 ? '' : F(Math.abs(v), 4)}x_${j + 1}`; });
    return `x_${i + 1}=\\dfrac{${num}}{${F(A[i][i], 4)}}`;
  };
  // the same rule with numbers plugged in: "x1 = (9 − 1(0.5)) / 4 = 2.125"
  const plugTex = (A, b, i, src, val) => {
    let num = F(b[i], 5);
    A[i].forEach((v, j) => { if (j === i || !v) return; num += `${v > 0 ? '-' : '+'}${Math.abs(v) === 1 ? '' : F(Math.abs(v), 4)}(${F(src[j], 6)})`; });
    return `x_${i + 1}=\\dfrac{${num}}{${F(A[i][i], 4)}}=${F(val, 6)}`;
  };
  const ddText = (A) => A.map((r, i) => { const o = r.reduce((s, v, j) => s + (j === i ? 0 : Math.abs(v)), 0); return `\\text{row ${i + 1}: }|${F(r[i], 4)}|${Math.abs(r[i]) > o ? '>' : '\\le'}${F(o, 4)}\\ ${Math.abs(r[i]) > o ? '\\checkmark' : '\\times'}`; }).join(',\\quad ');
  function iterWalk(p) {
    const m = p.method; const hist = N.iterSolve(p.A, p.b, { method: m, tol: p.tol, maxIt: p.maxIt || 40 }); const n = p.A.length;
    const s = [st(N.diagDominant(p.A) ? 'Check the diagonal: each diagonal number is bigger than the rest of its row, so the method will work.' : 'Check the diagonal: it is **not** big enough in every row, so the method may fail.', ddText(p.A)),
      st('Solve each equation for its own unknown:', p.A.map((_, i) => ruleTex(p.A, p.b, i)).join(',\\qquad ')),
      st('Round 0: start with every unknown equal to 0.', `\\mathbf x^{(0)}=(${p.A.map(() => 0).join(',\\ ')})`)];
    const plugRound = (k) => { const old = hist[k - 1].x, cur = hist[k].x; return p.A.map((_, i) => plugTex(p.A, p.b, i, p.A.map((__, j) => (m === 'gs' && j < i ? cur[j] : old[j])), cur[i])).join(',\\qquad '); };
    const last = hist.length - 1;
    for (let k = 1; k <= Math.min(2, last); k++) s.push(st(`Round ${k}: plug in the ${m === 'gs' ? (k === 1 ? 'values from round 0 — but use each new value right away' : 'newest values') : `values from round ${k - 1}`}.`, plugRound(k) + (k > 1 ? `,\\qquad \\varepsilon_a=${F(hist[k].ea, 4)}\\%` : '')));
    for (let k = 3; k <= Math.min(5, last); k++) s.push(st(`Round ${k}:`, hist[k].x.map((v, i) => `x_${i + 1}=${F(v, 6)}`).join(',\\ ') + `,\\quad \\varepsilon_a=${F(hist[k].ea, 4)}\\%`));
    if (last > 6) s.push(st(`… rounds 6 to ${last - 1} work the same way.`));
    if (last > 5) s.push(st(`Round ${last}:`, hist[last].x.map((v, i) => `x_${i + 1}=${F(v, 6)}`).join(',\\ ') + `,\\quad \\varepsilon_a=${F(hist[last].ea, 4)}\\%`));
    const L = hist[last]; const ok = isFinite(L.ea) && L.ea < p.tol;
    s.push(st(ok ? `Answer: the change is below ${p.tol}%, so we stop. $\\mathbf x\\approx(${L.x.map((v) => F(v, 6)).join(',\\ ')})$ after ${L.k} rounds.` : 'Answer: the numbers keep growing — the method **fails** for this order of equations. Swap the rows so the big numbers are on the diagonal.'));
    void n; return s;
  }
  function iterNarrate(p, k) {
    const hist = N.iterSolve(p.A, p.b, { method: p.method, tol: p.tol, maxIt: p.maxIt }); const h = hist[Math.min(k, hist.length - 1)]; const last = k >= hist.length - 1;
    if (k === 0) return { h: 'Round 0: start from zero', t: 'Our first guess is all zeros. The hollow circle marks the true answer.' };
    if (!isFinite(h.ea) || Math.max(...h.x.map(Math.abs)) > 1e6) return { h: `Round ${k}`, t: 'The numbers are getting **bigger and bigger**: the method fails, because the diagonal numbers are too small. Swap the rows and try again.' };
    return { h: `Round ${k}`, t: `Put the ${p.method === 'jacobi' ? '**old** values (from round ' + (k - 1) + ')' : '**newest** values'} into each formula. New guess: $${'(' + h.x.slice(0, 4).map((v) => F(v, 4)).join(',\\ ') + ')'}$.` + (last ? ` The change is tiny (${F(h.ea, 3)} %), so we stop: **done!**` : ` Change: ${F(h.ea, 3)} %.`) };
  }
  const iterProb = (p) => ({ t: `Solve by **${iterNAME[p.method]}**, starting from all zeros, until $\\varepsilon_a<${F(p.tol, 6)}\\%$:`, m: sysTex(p.A, p.b) });
  C.jacobi = {
    tag: 'Guess, improve, repeat — every equation fixes its own unknown.',
    easy: ['Guessing two prices', '4 burgers + 1 drink = ₱90 and 1 burger + 3 drinks = ₱50. Guess both prices are ₱0. Use equation 1 to fix the burger price and equation 2 to fix the drink price, each time using **last round’s** guesses. After a few rounds the prices stop changing — that is the answer.', 'b=\\dfrac{90-d}{4},\\qquad d=\\dfrac{50-b}{3}'],
    what: 'Rewrite each equation so its own unknown is alone on the left. Start with every unknown equal to 0. Each round, put the **old** values into the right side to get all the new values. Repeat until the values stop changing.',
    formula: 'x_1^{new}=\\frac{b_1-a_{12}x_2^{old}}{a_{11}},\\qquad x_2^{new}=\\frac{b_2-a_{21}x_1^{old}}{a_{22}}',
    why: ['Every round is just simple arithmetic, so a computer can do it even for thousands of equations.', 'It always works when each diagonal number is bigger than the rest of its row.'],
    app: ['Heat on a circuit board', 'Split a board into many small squares. Each square’s temperature is the average of its neighbours. Updating every square from last round’s values is exactly Gauss–Jacobi.'],
    method: ['Check: each diagonal number is bigger than the other numbers in its row added together (ignore signs).', 'Solve equation 1 for $x_1$, equation 2 for $x_2$, and so on.', 'Start with every unknown equal to 0.', 'New round: put the **old** values in to get all the new values.', 'Repeat until the change $\\varepsilon_a$ is smaller than $\\varepsilon_s$.'],
    ex: ['two', 'three', 'chapra'], solve: 'three',
    prob: iterProb, walk: iterWalk, narrate: iterNarrate,
    seat: { preset: 'two', params: { A: [[5, 2], [1, 4]], b: [12, 6], tol: 1 }, title: 'Gauss–Jacobi by hand', ask: 'Use Gauss–Jacobi from $(0,0)$ until $\\varepsilon_a<1\\%$. How many rounds?' },
    hint: '$x_1=\\frac{12-2x_2}{5}$ and $x_2=\\frac{6-x_1}{4}$. Round 1 (put in zeros): $x_1=2.4$, $x_2=1.5$. The exact answer is $(2,\\,1)$.',
  };
  C.gseidel = {
    tag: 'Like Gauss–Jacobi, but use each new value right away — fewer rounds.',
    easy: ['Use the news right away', 'In a group project, when your groupmate finishes their part, you use it **immediately** instead of waiting for tomorrow’s meeting. Fresher information gets the project done sooner. Gauss–Seidel does the same with the unknowns.'],
    what: 'Exactly like Gauss–Jacobi, with one change: when you compute $x_2$, use the **new** $x_1$ you just found (not last round’s). The newest values are closer to the answer, so it usually needs about **half** the rounds.',
    formula: 'x_1^{new}=\\frac{b_1-a_{12}x_2^{old}}{a_{11}},\\qquad x_2^{new}=\\frac{b_2-a_{21}x_1^{new}}{a_{22}}',
    why: ['It usually finishes in about **half** the rounds of Gauss–Jacobi.', 'It saves memory: each value is overwritten as soon as it is found.'],
    app: ['Circuit simulators', 'Programs that solve big circuits and heat maps use Gauss–Seidel because it settles quickly and stores only one copy of the unknowns.'],
    method: ['Check that each diagonal number is big enough (same test as Gauss–Jacobi).', 'Solve each equation for its own unknown.', 'Start with every unknown equal to 0.', 'Compute $x_1$, then use the **new** $x_1$ to compute $x_2$, and so on.', 'Repeat until the change $\\varepsilon_a$ is smaller than $\\varepsilon_s$.'],
    ex: ['two', 'three', 'bad'], solve: 'three',
    prob: iterProb, walk: iterWalk, narrate: iterNarrate,
    seat: { preset: 'three', params: { method: 'gs', A: [[4, 1, 1], [1, 5, 2], [1, 2, 6]], b: [6, 8, 9], tol: 1 }, title: 'Gauss–Seidel by hand', ask: 'Use Gauss–Seidel from $(0,0,0)$ until $\\varepsilon_a<1\\%$. How many rounds? Would Gauss–Jacobi need more?' },
    hint: 'Round 1: $x_1=\\frac{6}{4}=1.5$, then $x_2=\\frac{8-1.5}{5}=1.3$ (using the new $x_1$), then $x_3=\\frac{9-1.5-2(1.3)}{6}=0.8167$. The exact answer is $(1,\\,1,\\,1)$.',
  };

  // ------------------------------------------------------------------ W6 eigenvalues & power method (kept simple)
  const powRows = (p) => N.powerMethod(p.A, Array(p.A.length).fill(1), { tol: p.tol ?? 0.001, maxIt: 60 });
  const vecT = (v, d = 5) => '\\begin{bmatrix}' + v.map((x) => F(x, d)).join('\\\\') + '\\end{bmatrix}';
  C.eig = {
    tag: 'Special arrows that a matrix only stretches — it never turns them.',
    easy: ['A rubber sheet', 'Draw arrows on a rubber sheet, then stretch it sideways. Most arrows **turn** a little. But an arrow pointing exactly sideways only gets **longer**. That special arrow is an **eigenvector**, and how many times longer it gets is the **eigenvalue** λ.'],
    what: 'An eigenvector $\\mathbf v$ is an arrow that A only stretches: $A\\mathbf v=\\lambda\\mathbf v$. For a 2×2 matrix we find λ by solving a simple quadratic equation. For big matrices we use the **power method**: multiply by A again and again, and the arrow turns toward the special direction. The stretch tells us the biggest λ.',
    formula: 'A\\mathbf v=\\lambda\\mathbf v,\\qquad \\lambda^2-(a+d)\\lambda+(ad-bc)=0,\\qquad \\mathbf x_{new}=\\frac{A\\mathbf x}{\\text{biggest number in }A\\mathbf x}',
    why: ['Eigenvalues give the natural shaking frequencies of a part, and tell us if a system is stable.', 'The power method only needs multiplication, so it works even for huge matrices (Google’s PageRank uses it).'],
    app: ['A shaking circuit board', 'A board held by springs has natural shaking frequencies, found from the eigenvalues of its stiffness matrix. A cooling fan must not spin at one of those frequencies, or the board shakes hard.'],
    method: ['By hand (2×2): solve $\\lambda^2-(a+d)\\lambda+(ad-bc)=0$.', 'Power method: start with $\\mathbf x=(1,1)$.', 'Multiply: compute $A\\mathbf x$.', 'The biggest number in $A\\mathbf x$ is our estimate of λ.', 'Divide $A\\mathbf x$ by it to get the new $\\mathbf x$. Repeat until λ stops changing.'],
    ex: ['easy2', 'fast2', 'chapra'], solve: 'easy2',
    prob: (p) => ({ t: `Find the eigenvalues of $A$. Then use the **power method** from $\\mathbf x=(${p.A.map(() => 1).join(',')})$ until $\\varepsilon_a<${F(p.tol ?? 0.001, 6)}\\%$ to find the biggest one:`, m: 'A=' + texM(p.A, 4) }),
    walk(p) {
      const A = p.A, n = A.length, ev = N.eigvals(A); const s = [];
      if (n === 2) {
        const t = A[0][0] + A[1][1], d = A[0][0] * A[1][1] - A[0][1] * A[1][0], D = t * t - 4 * d;
        s.push(st('By hand: write the equation $\\lambda^2-(a+d)\\lambda+(ad-bc)=0$ with our numbers.', `\\lambda^2-${F(t, 5)}\\lambda+${F(d, 5)}=0`.replace(/\+-/g, '-').replace(/--/g, '+')));
        s.push(st('Solve it with the quadratic formula:', D >= 0 ? `\\lambda=\\frac{${F(t, 5)}\\pm\\sqrt{${F(t * t, 5)}-${F(4 * d, 5)}}}{2}=\\frac{${F(t, 5)}\\pm${F(Math.sqrt(D), 5)}}{2}\\ \\Rightarrow\\ \\lambda_1=${F((t + Math.sqrt(D)) / 2, 6)},\\ \\lambda_2=${F((t - Math.sqrt(D)) / 2, 6)}` : `\\lambda=${ev.map((z) => F(z[0], 4) + (z[1] < 0 ? '-' : '+') + F(Math.abs(z[1]), 4) + 'i').join(',\\ ')}\\ \\text{(no real answer)}`));
      } else {
        s.push(st('By hand (3×3): solve $\\det(\\lambda I-A)=0$. Its roots are:', ev.map((z, i) => `\\lambda_${i + 1}=${Math.abs(z[1]) < 1e-9 ? F(z[0], 6) : F(z[0], 4) + (z[1] < 0 ? '-' : '+') + F(Math.abs(z[1]), 4) + 'i'}`).join(',\\ ')));
      }
      const rows = powRows(p); let x = A.map(() => 1);
      rows.slice(0, 4).forEach((r) => { s.push(st(`Power method, round ${r.k}: multiply, take the biggest number, divide.`, `A${vecT(x, 4)}=${vecT(r.y, 5)}\\ \\Rightarrow\\ \\lambda\\approx${F(r.lam, 6)},\\quad \\mathbf x_{new}=${vecT(r.xn, 5)}${r.k > 1 ? `,\\quad \\varepsilon_a=${F(r.ea, 4)}\\%` : ''}`)); x = r.xn; });
      const L = rows[rows.length - 1];
      if (rows.length > 5) s.push(st(`… rounds 5 to ${rows.length - 1} work the same way.`));
      if (rows.length > 4) s.push(st(`Round ${L.k}:`, `\\lambda\\approx${F(L.eig, 7)},\\quad \\varepsilon_a=${F(L.ea, 4)}\\%`));
      s.push(st(L.ea < (p.tol ?? 0.001) ? `Answer: the biggest eigenvalue is $\\lambda\\approx${F(L.eig, 6)}$ (after ${L.k} rounds), with eigenvector $\\mathbf x\\approx(${L.xn.map((v) => F(v, 5)).join(',\\ ')})$.` : `Not finished: after ${L.k} rounds λ is still changing. The two biggest eigenvalues are close, so the power method is slow here.`));
      return s;
    },
    narrate(p, k) {
      const rows = powRows(p); const r = rows[Math.min(k, rows.length - 1)]; const last = k >= rows.length - 1;
      return { h: `Round ${r.k}: multiply by A`, t: `$A\\mathbf x=(${r.y.map((v) => F(v, 4)).join(',\\ ')})$. Its biggest number, $${F(r.lam, 5)}$, is our estimate of λ. Divide by it to get the new arrow. Each round the arrow turns closer to the special direction (dashed line).` + (last ? ` λ stopped changing: **λ ≈ ${F(r.eig, 6)}**.` : '') };
    },
    seat: { preset: 'easy2', params: { A: [[6, 2], [2, 3]], tol: 0.1 }, title: 'Eigenvalues of a 2×2', ask: 'Find both eigenvalues by hand. Then do the power method from $\\mathbf x=(1,1)$ until $\\varepsilon_a<0.1\\%$.' },
    hint: '$\\lambda^2-9\\lambda+14=0$, so $\\lambda=7$ and $2$. Round 1: $A\\,(1,1)=(8,\\,5)$, so $\\lambda\\approx8$ and the new $\\mathbf x=(1,\\,0.625)$.',
  };

  // ------------------------------------------------------------------ W7 regression (kept simple)
  const arrTex = (head, rows, sums) => `\\begin{array}{${head.map(() => 'c').join('|')}}${head.join('&')}\\\\\\hline ${rows.map((r) => r.map((v) => F(v, 4)).join('&')).join('\\\\')}\\\\\\hline ${sums.map((v) => (typeof v === 'number' ? F(v, 5) : v)).join('&')}\\end{array}`;
  const sg = (v, d = 5) => (v < 0 ? '-' : '+') + F(Math.abs(v), d);
  C.reg = {
    tag: 'Draw the one line that is closest to all the points.',
    easy: ['The best ruler position', 'Plot quiz scores against hours studied. The dots do not fall on a perfect line, but you can still lay a ruler so it is **as close as possible to all of them**. Least squares finds that best ruler position with a formula.', 'y=a_0+a_1x'],
    what: 'Each point has an **error**: how far it is above or below the line. Square every error and add them up. The best-fit line is the one that makes this total **as small as possible** — that is why it is called **least squares**. Two short formulas give the slope $a_1$ and the intercept $a_0$.',
    formula: 'a_1=\\frac{n\\sum xy-\\sum x\\sum y}{n\\sum x^2-(\\sum x)^2}\\qquad a_0=\\bar y-a_1\\bar x\\qquad r^2=\\frac{S_t-S_r}{S_t}',
    why: ['Real measurements are never perfect, so the points never lie exactly on a line.', 'The line turns raw sensor readings into real units (calibration).', '$r^2$ tells you how good the line is: 1 is perfect.'],
    app: ['Calibrating a temperature sensor', 'Measure the sensor voltage at 0, 10, 20, 30 and 40 °C. The best-fit line $V=a_0+a_1T$ lets the microcontroller turn any voltage back into a temperature: $T=(V-a_0)/a_1$.'],
    method: ['Make a table with columns $x$, $y$, $x^2$ and $xy$, and add up each column.', 'Slope: $a_1=\\dfrac{n\\sum xy-\\sum x\\sum y}{n\\sum x^2-(\\sum x)^2}$', 'Intercept: $a_0=\\bar y-a_1\\bar x$ (the line passes through the average point).', 'Check: $r^2$ close to 1 means a good fit.', 'Curved data $y=ae^{bx}$? Use $\\ln y$ instead of $y$, then $a=e^{a_0}$, $b=a_1$.'],
    ex: ['study', 'sensor', 'rc'], solve: 'study',
    prob: (p) => ({ t: p.model === 'exp' ? 'Fit the curve $y=a\\,e^{bx}$ to the data (take $\\ln y$ first):' : 'Find the best-fit line $y=a_0+a_1x$ for the data, and its $r^2$:', m: pts(parse(p.xs), parse(p.ys)) }),
    walk(p) {
      const x = parse(p.xs), y = parse(p.ys), n = Math.min(x.length, y.length); x.length = y.length = n;
      const Fi = NM.w07.fitOf(p, x, y); const L = Fi.L, Y = Fi.Y, ex = Fi.ex; const v = ex ? 'Y' : 'y'; const s = [];
      if (ex) s.push(st('The data is curved, so take $Y=\\ln y$ of every point. Now $Y=\\ln a+bx$ is a straight line.', Y.map((q, i) => `\\ln ${F(y[i], 4)}=${F(q, 4)}`).join(',\\ ')));
      s.push(st(`Make the sums table (add up each column):`, arrTex(['x', v, 'x^2', `x${v}`], x.map((q, i) => [q, Y[i], q * q, q * Y[i]]), [`\\Sigma=${F(L.sx, 5)}`, F(L.sy_, 5), F(L.sxx, 5), F(L.sxy, 5)])));
      s.push(st('Slope:', `a_1=\\frac{n\\sum x${v}-\\sum x\\sum ${v}}{n\\sum x^2-(\\sum x)^2}=\\frac{${n}(${F(L.sxy, 5)})-(${F(L.sx, 5)})(${F(L.sy_, 5)})}{${n}(${F(L.sxx, 5)})-(${F(L.sx, 5)})^2}=\\frac{${F(n * L.sxy - L.sx * L.sy_, 5)}}{${F(n * L.sxx - L.sx * L.sx, 5)}}=${F(L.a1, 6)}`));
      s.push(st('Intercept (the line goes through the average point):', `\\bar x=\\frac{${F(L.sx, 5)}}{${n}}=${F(L.sx / n, 5)},\\quad \\bar ${v}=\\frac{${F(L.sy_, 5)}}{${n}}=${F(L.sy_ / n, 5)},\\quad a_0=${F(L.sy_ / n, 5)}-${L.a1 < 0 ? '(' + F(L.a1, 5) + ')' : F(L.a1, 5)}(${F(L.sx / n, 5)})=${F(L.a0, 6)}`));
      s.push(st('How good is the line? Compare the spread around the average ($S_t$) with the spread around the line ($S_r$):', `S_t=\\sum(${v}-\\bar ${v})^2=${F(L.St, 5)},\\quad S_r=\\sum(${v}-a_0-a_1x)^2=${F(L.Sr, 5)},\\quad r^2=\\frac{${F(L.St, 5)}-${F(L.Sr, 5)}}{${F(L.St, 5)}}=${F(L.r2, 4)}`));
      if (ex) s.push(st('Undo the log:', `a=e^{a_0}=e^{${F(L.a0, 5)}}=${F(Math.exp(L.a0), 5)},\\qquad b=a_1=${F(L.a1, 5)}`));
      s.push(st(`Answer: $${Fi.tex}$ with $r^2=${F(L.r2, 4)}$.`));
      return s;
    },
    narrate(p, k) {
      const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); x.length = y.length = n;
      const fit = NM.w07.fitOf(p, x, y); const ybar = y.reduce((a, b) => a + b, 0) / n; const t = k / 20; const cur = (xx) => (1 - t) * ybar + t * fit.f(xx);
      const sse = y.reduce((a, v, i) => a + (v - cur(x[i])) ** 2, 0);
      if (k === 0) return { h: 'Start with a flat line', t: `The flat line sits at the average height, $\\bar y=${F(ybar, 4)}$. The dashed lines are the errors. Square them and add: $${F(sse, 5)}$.` };
      if (k < 20) return { h: 'Turn the line to fit better', t: `As the line turns toward the points, the errors shrink. Total squared error now: $${F(sse, 5)}$.` };
      return { h: 'Best fit!', t: `No other line has a smaller total squared error ($${F(sse, 5)}$). $r^2=${F(fit.r2, 4)}$ — the closer to 1, the better.`, m: fit.tex };
    },
    seat: { preset: 'study', params: { xs: '1, 2, 3, 4', ys: '3, 4, 7, 8', model: 'linear', xn: 'x', yn: 'y' }, title: 'Best-fit line by hand', ask: 'Fill the table $x,\\ y,\\ x^2,\\ xy$. Find $a_1$, $a_0$ and $r^2$.' },
    hint: '$\\sum x=10$, $\\sum y=22$, $\\sum x^2=30$, $\\sum xy=64$. So $a_1=\\frac{4(64)-10(22)}{4(30)-10^2}=\\frac{36}{20}=1.8$ and $a_0=5.5-1.8(2.5)=1$.',
  };

  C.multireg = {
    tag: 'Same best-fit idea, but y depends on two inputs.',
    easy: ['Price of a phone load', 'Your monthly bill depends on **two** things: how many GB of data and how many minutes of calls. Multiple regression finds the base fee $a_0$, the price per GB $a_1$ and the price per minute $a_2$ from a few past bills.', 'y=a_0+a_1x_1+a_2x_2'],
    what: 'Fit $y=a_0+a_1x_1+a_2x_2$ by least squares. Instead of 2 formulas we get **3 equations** (the normal equations). Every number in them is just a column sum. Solve them with Gauss elimination from Week 4.',
    formula: '\\begin{bmatrix}n&\\sum x_1&\\sum x_2\\\\\\sum x_1&\\sum x_1^2&\\sum x_1x_2\\\\\\sum x_2&\\sum x_1x_2&\\sum x_2^2\\end{bmatrix}\\begin{bmatrix}a_0\\\\a_1\\\\a_2\\end{bmatrix}=\\begin{bmatrix}\\sum y\\\\\\sum x_1y\\\\\\sum x_2y\\end{bmatrix}',
    why: ['Most results depend on more than one cause.', 'Each coefficient tells how much its own input matters.'],
    app: ['Battery life of a sensor node', 'Current draw depends on the CPU clock and on how long the radio is on. The coefficients show which one costs more power.'],
    method: ['Make a table: $x_1,\\ x_2,\\ y,\\ x_1^2,\\ x_2^2,\\ x_1x_2,\\ x_1y,\\ x_2y$, and add up each column.', 'Put the sums into the 3 normal equations.', 'Solve the 3 equations (Gauss elimination).', 'Check one data point and compute $r^2$.'],
    ex: ['easy', 'noisy', 'power'], solve: 'easy',
    prob: (p) => ({ t: 'Fit $y=a_0+a_1x_1+a_2x_2$ to the data:', m: `x_1=(${p.x1}),\\quad x_2=(${p.x2}),\\quad y=(${p.ys})` }),
    walk(p) {
      const x1 = parse(p.x1), x2 = parse(p.x2), y = parse(p.ys); const n = Math.min(x1.length, x2.length, y.length); x1.length = x2.length = y.length = n;
      const R = N.multiReg(x1.map((v, i) => [v, x2[i]]), y); const S = (f) => x1.reduce((a, _, i) => a + f(i), 0);
      const rows = x1.map((_, i) => [x1[i], x2[i], y[i], x1[i] ** 2, x2[i] ** 2, x1[i] * x2[i], x1[i] * y[i], x2[i] * y[i]]);
      const sums = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => S((i) => rows[i][c])); const s = [];
      s.push(st('Make the sums table:', arrTex(['x_1', 'x_2', 'y', 'x_1^2', 'x_2^2', 'x_1x_2', 'x_1y', 'x_2y'], rows, sums.map((v, c) => (c ? F(v, 5) : `\\Sigma=${F(v, 5)}`)))));
      s.push(st(`Put the sums into the normal equations ($n=${n}$):`, '\\begin{bmatrix}' + R.A.map((r) => r.map((v) => F(v, 5)).join('&')).join('\\\\') + '\\end{bmatrix}\\begin{bmatrix}a_0\\\\a_1\\\\a_2\\end{bmatrix}=\\begin{bmatrix}' + R.b.map((v) => F(v, 5)).join('\\\\') + '\\end{bmatrix}'));
      s.push(st('Solve the 3 equations (Gauss elimination):', R.a.map((c, i) => `a_${i}=${F(c, 6)}`).join(',\\quad ')));
      const yh0 = R.a[0] + R.a[1] * x1[0] + R.a[2] * x2[0];
      s.push(st('Check the first point:', `\\hat y=${F(R.a[0], 5)}${sg(R.a[1])}(${F(x1[0], 4)})${sg(R.a[2])}(${F(x2[0], 4)})=${F(yh0, 5)}\\quad\\text{(measured: }${F(y[0], 5)})`));
      s.push(st(`Answer: $y=${F(R.a[0], 5)}${sg(R.a[1])}x_1${sg(R.a[2])}x_2$, with $r^2=${F(R.r2, 4)}$.`));
      return s;
    },
    narrate: Object.assign(() => ({ h: 'Reading the picture', t: 'Each dot compares a **measured** $y$ with the model’s **prediction** $\\hat y$. Dots on the dashed line are perfect predictions. The closer the dots hug the line, the better the model.' }), { static: true }),
    seat: { preset: 'easy', params: { x1: '0, 1, 2, 0, 1', x2: '0, 1, 0, 2, 2', ys: '2, 5, 4, 6, 7' }, title: 'Fit a plane by hand', ask: 'Fill the sums table, set up the 3 normal equations and solve for $a_0$, $a_1$, $a_2$.' },
    hint: '$n=5$, $\\sum x_1=4$, $\\sum x_2=5$, $\\sum y=24$. The data fit $y=2+x_1+2x_2$ exactly — check one point.',
  };

  // ------------------------------------------------------------------ W7 interpolation (kept simple)
  const ord = (j) => ['1st', '2nd', '3rd'][j - 1] || j + 'th';
  C.interp = {
    tag: 'A curve that passes exactly through every point — read values in between.',
    easy: ['Reading between the rows', 'The temperature was 20 °C at 12 noon and 28 °C at 2 pm. What was it at 1 pm? Halfway: about 24 °C. That is interpolation with **2 points** (a straight line). With a **3rd** reading we can draw a curve and get a better answer.', 'f(x)=y_0+\\frac{y_1-y_0}{x_1-x_0}(x-x_0)'],
    what: 'Find the curve that goes **exactly through** the given points, then read the value at the $x$ you want. **Newton’s** way builds the curve one point at a time from a small table of **divided differences**. **Lagrange’s** way gives each point a weight. Both give the **same** curve.',
    formula: 'f(x)=b_0+b_1(x-x_0)+b_2(x-x_0)(x-x_1)\\qquad f[x_0,x_1]=\\frac{y_1-y_0}{x_1-x_0}',
    why: ['Tables and datasheets only give values at some points.', 'More points (near your $x$) usually give a better estimate.'],
    app: ['Thermistor datasheet', 'The datasheet lists the resistance every 10 °C. To know it at 25 °C, draw a curve through the values at 20, 30 and 40 °C and read it at 25 °C.'],
    method: ['1st divided differences: $\\dfrac{\\text{change in }y}{\\text{change in }x}$ for each neighbouring pair.', '2nd divided differences: $\\dfrac{\\text{change in the 1st}}{\\text{change in }x\\text{ (skip one)}}$.', 'The top number of each column is $b_0,\\ b_1,\\ b_2,\\ \\dots$', 'Plug in: $f(x)=b_0+b_1(x-x_0)+b_2(x-x_0)(x-x_1)$.'],
    ex: ['squares', 'temp', 'ln'], solve: 'squares',
    prob: (p) => ({ t: `Use ${p.method === 'lagrange' ? 'Lagrange' : 'Newton’s divided-difference'} interpolation through the points to estimate $y$ at $x=${p.xe}$:`, m: pts(parse(p.xs), parse(p.ys)) }),
    walk(p) {
      const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); x.length = y.length = n;
      const Tt = N.divDiff(x, y); const s = []; const val = N.newtonEval(x, Tt, p.xe);
      if (p.method === 'lagrange') {
        const Ls = x.map((_, i) => N.lagrangeL(x, i, p.xe));
        x.forEach((xi, i) => { const o = x.map((_, j) => j).filter((j) => j !== i); s.push(st(`Weight of point ${i} (put $x=${p.xe}$):`, `L_${i}=${o.map((j) => `\\frac{${p.xe}-${F(x[j], 4)}}{${F(xi, 4)}-${F(x[j], 4)}}`).join('\\cdot')}=${F(Ls[i], 6)}`)); });
        s.push(st('Multiply each weight by its $y$ and add:', `f(${p.xe})=${Ls.map((L, i) => `(${F(L, 5)})(${F(y[i], 6)})`).join('+')}=${F(val, 6)}`));
      } else {
        for (let j = 1; j < n; j++) s.push(st(`${ord(j)} divided differences:`, Tt[j].map((v, i) => `\\frac{${F(Tt[j - 1][i + 1], 6)}-${F(Tt[j - 1][i], 6)}}{${F(x[i + j], 4)}-${F(x[i], 4)}}=${F(v, 6)}`).join(',\\qquad ')));
        const b = Tt.map((c) => c[0]);
        s.push(st('Take the top number of each column:', b.map((v, j) => `b_${j}=${F(v, 6)}`).join(',\\ ')));
        let prod = 1; const parts = [], nums = [];
        b.forEach((bj, j) => { parts.push(F(bj, 6) + x.slice(0, j).map((xi) => `(${p.xe}-${F(xi, 4)})`).join('')); nums.push(bj * prod); prod *= p.xe - x[j]; });
        s.push(st(`Plug in $x=${p.xe}$:`, `f(${p.xe})=${parts.join('+').replace(/\+-/g, '-')}=${nums.map((v) => F(v, 6)).join('+').replace(/\+-/g, '-')}=${F(val, 6)}`));
        if (n > 2) s.push(st('Compare: with only the first 2 points (a straight line) we would get', `f_1(${p.xe})=${F(N.newtonEval(x, Tt, p.xe, 1), 6)}`));
      }
      const tf = p.truef ? NM.F.compile(p.truef)(p.xe) : NaN;
      s.push(st(`Answer: $f(${p.xe})\\approx${F(val, 6)}$${isFinite(tf) ? ` (true value ${F(tf, 6)})` : ''}.`));
      return s;
    },
    narrate(p, k) {
      const x = parse(p.xs), y = parse(p.ys); k = Math.min(k, Math.min(x.length, y.length) - 1); const Tt = N.divDiff(x, y); const est = N.newtonEval(x, Tt, p.xe, k); const tv = p.truef ? NM.F.compile(p.truef)(p.xe) : NaN;
      const base = k === 0 ? 'Use **1 point**: just a flat line through it.' : k === 1 ? 'Use **2 points**: a straight line through them.' : k === 2 ? 'Use **3 points**: a curve (parabola) through all three.' : `Use **${k + 1} points**: a degree-${k} curve through all of them.`;
      return { h: `Using ${k + 1} point${k ? 's' : ''}`, t: `${base} The estimate at $x=${p.xe}$ is $${F(est, 6)}$.` + (isFinite(tv) ? ` True value: $${F(tv, 6)}$.` : '') };
    },
    seat: { preset: 'squares', params: { xs: '0, 1, 3', ys: '1, 2, 10', xe: 2, truef: '', method: 'newton' }, title: 'Newton interpolation by hand', ask: 'Build the divided-difference table and estimate $y$ at $x=2$.' },
    hint: '1st: $\\frac{2-1}{1-0}=1$ and $\\frac{10-2}{3-1}=4$. 2nd: $\\frac{4-1}{3-0}=1$. So $f(2)=1+1(2)+1(2)(1)=5$.',
  };

  C.spline = {
    tag: 'Small pieces between neighbouring points — no wild wiggles.',
    easy: ['A bendy ruler', 'Long ago, draftsmen pinned a thin flexible strip (a “spline”) at a few points to draw smooth curves. Between the pins it bends gently — it never wiggles wildly. A spline in math does the same: one small curve between each pair of neighbouring points.'],
    what: 'Instead of one big curve through all the points, use a **small piece between each pair** of neighbouring points. **Straight pieces** are the simplest (a lookup table). **Smooth cubic pieces** also meet with the same slope and bend, so there are no corners. For the cubic, we solve a few easy equations for the numbers $c_i$; everything else follows.',
    formula: 's_i(x)=y_i+b_i(x-x_i)+c_i(x-x_i)^2+d_i(x-x_i)^3\\qquad b_i=\\frac{y_{i+1}-y_i}{h_i}-\\frac{h_i(2c_i+c_{i+1})}{3},\\quad d_i=\\frac{c_{i+1}-c_i}{3h_i}',
    why: ['One high-degree curve can wiggle badly between points; small pieces stay calm.', 'Lookup tables in devices (sensors, screens, motors) work this way.'],
    app: ['Thermistor lookup table', 'A thermometer chip stores only 5 points of the resistance–temperature curve. For any other reading it finds the right piece and evaluates it.'],
    method: ['Widths: $h_i=x_{i+1}-x_i$.', 'Natural ends: $c_0=0$ and $c_n=0$.', 'For each middle point: $h_{i-1}c_{i-1}+2(h_{i-1}+h_i)c_i+h_ic_{i+1}=3\\big(\\text{slope after}-\\text{slope before}\\big)$. Solve for the $c$’s.', 'Find $b_i$ and $d_i$ for the piece that contains your $x$.', 'Plug in: $s_i(x)=y_i+b_i(x-x_i)+c_i(x-x_i)^2+d_i(x-x_i)^3$.'],
    ex: ['three', 'four', 'therm'], solve: 'three',
    prob: (p) => ({ t: `${p.kind === 'linear' ? 'Use straight-line pieces (linear spline)' : 'Fit a natural cubic spline'} through the points and find $y$ at $x=${p.xe}$:`, m: pts(parse(p.xs), parse(p.ys)) }),
    walk(p) {
      const x0 = parse(p.xs), y0 = parse(p.ys); const o = x0.map((_, i) => i).slice(0, Math.min(x0.length, y0.length)).sort((a, b) => x0[a] - x0[b]); const x = o.map((i) => x0[i]), y = o.map((i) => y0[i]); const n = x.length;
      const k = N.findSeg(x, p.xe); const d = p.xe - x[k]; const m = (y[k + 1] - y[k]) / (x[k + 1] - x[k]); const linV = y[k] + m * d;
      if (p.kind === 'linear') return [st(`$x=${p.xe}$ is between $x=${x[k]}$ and $x=${x[k + 1]}$, so use that piece.`), st('Slope of the piece:', `m=\\frac{${F(y[k + 1], 5)}-${F(y[k], 5)}}{${F(x[k + 1], 4)}-${F(x[k], 4)}}=${F(m, 6)}`), st('Go along the line:', `s(${p.xe})=${F(y[k], 5)}${sg(m, 5)}(${p.xe}-${F(x[k], 4)})=${F(linV, 6)}`), st(`Answer: $s(${p.xe})=${F(linV, 6)}$.`)];
      const S = N.cubicSpline(x, y); const sl = S.h.map((h, i) => (y[i + 1] - y[i]) / h); const s = [];
      s.push(st('Widths and slopes of each piece:', S.h.map((h, i) => `h_${i}=${F(h, 4)},\\ \\text{slope}_${i}=\\frac{${F(y[i + 1], 5)}-${F(y[i], 5)}}{${F(h, 4)}}=${F(sl[i], 5)}`).join(';\\quad ')));
      s.push(st(`Natural ends: $c_0=0$ and $c_${n - 1}=0$. One equation for each middle point:`, Array.from({ length: n - 2 }, (_, j) => { const i = j + 1; return `${F(S.h[i - 1], 4)}c_${i - 1}+${F(2 * (S.h[i - 1] + S.h[i]), 4)}c_${i}+${F(S.h[i], 4)}c_${i + 1}=3(${F(sl[i], 5)}-(${F(sl[i - 1], 5)}))=${F(3 * (sl[i] - sl[i - 1]), 5)}`; }).join('\\\\')));
      s.push(st(n === 3 ? `With $c_0=c_2=0$ only $c_1$ is left: $${F(2 * (S.h[0] + S.h[1]), 4)}c_1=${F(3 * (sl[1] - sl[0]), 5)}$, so` : 'Solve these equations together:', S.c.map((c, i) => `c_${i}=${F(c, 6)}`).join(',\\ ')));
      s.push(st(`$x=${p.xe}$ is in piece ${k} (from $${x[k]}$ to $${x[k + 1]}$). Find its $b$ and $d$:`, `b_${k}=${F(sl[k], 5)}-\\frac{${F(S.h[k], 4)}(2(${F(S.c[k], 5)})+(${F(S.c[k + 1], 5)}))}{3}=${F(S.b[k], 6)},\\qquad d_${k}=\\frac{${F(S.c[k + 1], 5)}-(${F(S.c[k], 5)})}{3(${F(S.h[k], 4)})}=${F(S.d[k], 6)}`));
      s.push(st('Plug in:', `s(${p.xe})=${F(y[k], 5)}${sg(S.b[k], 5)}(${F(d, 4)})${sg(S.c[k], 5)}(${F(d, 4)})^2${sg(S.d[k], 5)}(${F(d, 4)})^3=${F(S.f(p.xe), 6)}`));
      s.push(st(`Answer: $s(${p.xe})=${F(S.f(p.xe), 6)}$ (a straight piece would give ${F(linV, 6)}).`));
      return s;
    },
    narrate(p, k) {
      const x = parse(p.xs).sort((a, b) => a - b); const n = x.length; k = Math.min(k, n - 2);
      return { h: `Piece ${k + 1} of ${n - 1}`, t: `Between $x=${x[k]}$ and $x=${x[k + 1]}$ we draw ${p.kind === 'linear' ? 'a straight line' : 'a small smooth cubic curve'}.` + (p.kind === 'linear' ? ' Simple, but there is a sharp corner at each point.' : k === 0 ? ' At the end point it starts with no bend (a “natural” end).' : ' It meets the previous piece with the **same slope**, so there is no corner.') };
    },
    seat: { preset: 'three', params: { xs: '0, 2, 4', ys: '4, 0, 2', xe: 1, kind: 'cubic' }, title: 'Cubic spline by hand', ask: 'Find $c_1$, then $b_0$ and $d_0$, and the spline value at $x=1$.' },
    hint: '$h=2$, slopes $-2$ and $1$. Middle equation: $8c_1=3(1-(-2))=9$, so $c_1=1.125$. Then $b_0=-2.75$, $d_0=0.1875$ and $s(1)=1.4375$.',
  };

  // ------------------------------------------------------------------ W8 differentiation (kept simple)
  const pc = (ex, v) => Math.abs((ex - v) / ex) * 100;
  C.diff = {
    tag: 'The slope at a point, from two nearby points.',
    easy: ['Speed from two photos', 'A car is at 100 m at one moment and at 130 m one second later. Its speed is about $(130-100)/1=30$ m/s. That is a finite difference: **change in position ÷ change in time**.', "f'(x)\\approx\\frac{f(x+h)-f(x)}{h}"],
    what: 'The derivative is the slope of the curve at one point. We cannot compute it directly from numbers, so we take **two nearby points** a small step $h$ apart and find the slope of the line through them. **Forward** looks ahead, **backward** looks behind, **central** looks both ways — and central is the most accurate.',
    formula: "\\text{forward: }\\frac{f(x+h)-f(x)}{h}\\qquad\\text{backward: }\\frac{f(x)-f(x-h)}{h}\\qquad\\text{central: }\\frac{f(x+h)-f(x-h)}{2h}",
    why: ['Sensors give numbers, not formulas: speed from position, current from voltage.', 'A smaller $h$ usually gives a better answer.'],
    app: ['Speed from a GPS log', 'A phone records your position every second. Speed is the change in position divided by the time step — a finite difference.'],
    method: ['Choose a small step $h$.', 'Compute $f(x-h)$, $f(x)$ and $f(x+h)$.', 'Forward: $\\frac{f(x+h)-f(x)}{h}$. Backward: $\\frac{f(x)-f(x-h)}{h}$.', 'Central: $\\frac{f(x+h)-f(x-h)}{2h}$ — usually the best.', 'Compare with the exact slope: error $=\\left|\\frac{\\text{exact}-\\text{estimate}}{\\text{exact}}\\right|\\times100\\%$.'],
    ex: ['cube', 'square', 'car'], solve: 'cube',
    prob: (p) => ({ t: `Estimate the slope $f'(${F(p.x, 6)})$ with $h=${p.h}$ using the **forward**, **backward** and **central** differences. Which is most accurate?`, m: `f(x)=${T(p.f)}` }),
    walk(p) {
      const f = NM.F.compile(p.f); const ex = NM.F.compile(p.df || '0')(p.x); const h = p.h, x = p.x;
      const a = f(x - h), b = f(x), c = f(x + h); const fw = (c - b) / h, bw = (b - a) / h, ce = (c - a) / (2 * h);
      const best = [['forward', fw], ['backward', bw], ['central', ce]].reduce((m, q) => (pc(ex, q[1]) < pc(ex, m[1]) ? q : m));
      return [st('Compute the three function values we need:', `f(${F(x - h, 5)})=${F(a, 6)},\\quad f(${F(x, 5)})=${F(b, 6)},\\quad f(${F(x + h, 5)})=${F(c, 6)}`),
        st('Forward (look ahead):', `\\frac{f(x+h)-f(x)}{h}=\\frac{${F(c, 6)}-${F(b, 6)}}{${F(h, 5)}}=${F(fw, 6)}`),
        st('Backward (look behind):', `\\frac{f(x)-f(x-h)}{h}=\\frac{${F(b, 6)}-${F(a, 6)}}{${F(h, 5)}}=${F(bw, 6)}`),
        st('Central (look both ways):', `\\frac{f(x+h)-f(x-h)}{2h}=\\frac{${F(c, 6)}-${F(a, 6)}}{${F(2 * h, 5)}}=${F(ce, 6)}`),
        st(`Compare with the exact slope $f'(${F(x, 5)})=${F(ex, 6)}$:`, `\\text{forward error}=${F(pc(ex, fw), 4)}\\%,\\quad\\text{backward error}=${F(pc(ex, bw), 4)}\\%,\\quad\\text{central error}=${F(pc(ex, ce), 4)}\\%`),
        st(`Answer: the **${best[0]}** difference is the most accurate: $f'(${F(x, 5)})\\approx${F(best[1], 6)}$.`)];
    },
    narrate(p, k) {
      const f = NM.F.compile(p.f); const h = p.h / 2 ** k; const D = N.fd[p.rule](f, p.x, h); const ex = NM.F.compile(p.df || '0')(p.x);
      return { h: `Step size $h=${F(h, 4)}$`, t: `Take two points a distance $h$ apart and draw the line through them (red). Its slope is $${F(D, 6)}$. The true slope (dashed green) is $${F(ex, 6)}$, so the error is ${F(pc(ex, D), 3)} %.` + (k ? ' Halving $h$ pulls the points closer, so the red line gets closer to the green one.' : '') };
    },
    seat: { preset: 'cube', params: { x: 1, h: 0.5 }, title: 'Slope of x³ by hand', ask: 'For $f(x)=x^3$, estimate $f\'(1)$ with $h=0.5$ using forward, backward and central differences. The exact slope is 3. Which is closest?' },
    hint: '$f(0.5)=0.125$, $f(1)=1$, $f(1.5)=3.375$. Forward $=4.75$, backward $=1.75$, central $=\\frac{3.375-0.125}{1}=3.25$.',
  };

  // ------------------------------------------------------------------ W8 integration: rectangles, trapezoid, Simpson
  const W8 = () => NM.w08;
  const qn = (p) => Math.max(2, Math.round(p.n || 4));
  const valsTex = (xs, ys, lab = 'f') => xs.map((x, i) => `${lab}(${F(x, 5)})=${F(ys[i], 6)}`).join(',\\ ');
  const cmpTex = (rows, best) => `\\begin{array}{l|r|r}\\text{method}&\\text{estimate}&\\text{error}\\\\\\hline ${rows.map((r) => `\\text{${W8().SHORT[r.rule]}${r.rule === best ? ' ★' : ''}}&${F(r.I, 6)}&${F(r.err, 4)}\\%`).join('\\\\')}\\end{array}`;
  function rectWalk(p) {
    const f = NM.F.compile(p.f); const n = qn(p); const h = (p.b - p.a) / n; const ex = W8().exactOf(p, f);
    const z = (v) => (Math.abs(v) < 1e-9 ? 0 : v); const xs = Array.from({ length: n + 1 }, (_, i) => p.a + i * h), ys = xs.map((x) => z(f(x))); const ms = xs.slice(0, n).map((x) => x + h / 2), fm = ms.map((x) => z(f(x)));
    const sum = (a) => a.reduce((s, v) => s + v, 0); const L = h * sum(ys.slice(0, n)), R = h * sum(ys.slice(1)), M = h * sum(fm);
    const rows = [['lram', L], ['rram', R], ['mram', M]].map(([rule, I]) => ({ rule, I, err: pc(ex, I) })); const best = rows.reduce((m, r) => (r.err < m.err ? r : m));
    return [st('Strip width:', `h=\\frac{b-a}{n}=\\frac{${F(p.b, 5)}-${F(p.a, 5)}}{${n}}=${F(h, 6)}`),
      st('Heights at the strip edges:', valsTex(xs, ys)),
      st('**LRAM** — use the LEFT edge of every strip (all heights except the last):', `h\\,[${ys.slice(0, n).map((v) => F(v, 5)).join('+')}]=${F(h, 5)}(${F(sum(ys.slice(0, n)), 6)})=${F(L, 6)}`),
      st('**RRAM** — use the RIGHT edge of every strip (all heights except the first):', `h\\,[${ys.slice(1).map((v) => F(v, 5)).join('+')}]=${F(h, 5)}(${F(sum(ys.slice(1)), 6)})=${F(R, 6)}`),
      st('**MRAM** — use the MIDDLE of every strip:', `${valsTex(ms, fm)}\\\\h\\,[${fm.map((v) => F(v, 5)).join('+')}]=${F(h, 5)}(${F(sum(fm), 6)})=${F(M, 6)}`),
      st(`Compare with the exact value $I=${F(ex, 6)}$:`, cmpTex(rows, best.rule)),
      st(`Answer: **${W8().SHORT[best.rule]}** is the most accurate ($${F(best.I, 6)}$, error ${F(best.err, 4)} %). ${Math.abs(R - L) < 1e-9 ? 'Here LRAM and RRAM give the same answer (the curve goes up, then down); the midpoint is still closer.' : R > L ? 'LRAM is too small and RRAM is too big; the midpoint lands in between.' : 'LRAM is too big and RRAM is too small; the midpoint lands in between.'}`)];
  }
  function quadWalk(p) {
    const f = NM.F.compile(p.f); let n = qn(p); if (n % 2) n++; const h = (p.b - p.a) / n; const ex = W8().exactOf(p, f);
    const xs = Array.from({ length: n + 1 }, (_, i) => p.a + i * h), ys = xs.map((x) => { const v = f(x); return Math.abs(v) < 1e-9 ? 0 : v; });
    const wt = ys.map((_, i) => (i === 0 || i === n ? 1 : 2)), ws = ys.map((_, i) => (i === 0 || i === n ? 1 : i % 2 ? 4 : 2));
    const St = ys.reduce((s, v, i) => s + wt[i] * v, 0), Ss = ys.reduce((s, v, i) => s + ws[i] * v, 0);
    const term = (w) => ys.map((v, i) => `${w[i] === 1 ? '' : w[i]}(${F(v, 5)})`).join('+');
    const rows = W8().compareAt(f, { ...p, n }, n, ex); const best = W8().bestOf(rows); const rank = rows.filter((r) => isFinite(r.err)).sort((u, v) => u.err - v.err).map((r) => W8().SHORT[r.rule]);
    return [st('Strip width:', `h=\\frac{b-a}{n}=\\frac{${F(p.b, 5)}-${F(p.a, 5)}}{${n}}=${F(h, 6)}`),
      st('Heights at the strip edges:', valsTex(xs, ys)),
      st('**Trapezoid** — weights 1, 2, 2, …, 2, 1:', `\\frac h2[${term(wt)}]=\\frac{${F(h, 5)}}{2}(${F(St, 6)})=${F((h / 2) * St, 6)}`),
      st('**Simpson’s 1/3** — weights 1, 4, 2, 4, …, 4, 1:', `\\frac h3[${term(ws)}]=\\frac{${F(h, 5)}}{3}(${F(Ss, 6)})=${F((h / 3) * Ss, 6)}`),
      st(`Put all five methods side by side ($n=${n}$, exact $I=${F(ex, 6)}$):`, cmpTex(rows, best.rule)),
      st(`Answer: **${W8().SHORT[best.rule]}** is the most accurate. Ranking (best first): ${rank.join(' → ')}.`)];
  }
  const qProb = (p) => {
    const rect = (p.rules || []).includes('lram');
    return { t: rect ? `Approximate the integral with $n=${qn(p)}$ strips using **LRAM**, **RRAM** and **MRAM**. Which is closest to the exact value?` : `Approximate the integral with $n=${qn(p) + (qn(p) % 2)}$ strips using the **Trapezoid** rule and **Simpson’s 1/3** rule. Compare with LRAM, RRAM and MRAM — which is most accurate?`, m: `I=\\int_{${F(p.a, 6)}}^{${F(p.b, 6)}}${T(p.f)}\\,dx` };
  };
  function qNarrate(p, k) {
    const f = NM.F.compile(p.f); const n = W8().NS[Math.min(k, W8().NS.length - 1)]; const ex = W8().exactOf(p, f); const rows = W8().compareAt(f, p, n, ex, W8().listOf(p)); const me = rows.find((r) => r.rule === p.rule); const best = W8().bestOf(rows);
    const shape = { lram: 'rectangles whose height is taken at the **left** edge', rram: 'rectangles whose height is taken at the **right** edge', mram: 'rectangles whose height is taken in the **middle**', trap: 'trapezoids (slanted straight tops)', simp13: 'curved parabola tops (Simpson)' }[p.rule];
    return { h: `${n} strips`, t: `Fill the area with ${n} ${shape}: $I\\approx${F(me.I, 6)}$, error ${F(me.err, 3)} %. ` + (me.rule === best.rule ? `That is the **best** of the ${rows.length === 3 ? 'three rectangle methods' : 'five methods'} here.` : `The best method at this $n$ is **${W8().SHORT[best.rule]}** (${F(best.err, 3)} %).`) + (k ? ' Doubling the strips made every method better.' : '') };
  }
  C.rect = {
    tag: 'Fill the area under a curve with rectangles — left, right or middle?',
    easy: ['Counting floor tiles', 'To estimate the area of a curved garden bed, lay down strips of equal width and treat each one as a rectangle. The big question is **how tall** each rectangle should be: the height at its **left** edge, its **right** edge, or its **middle**?', 'I\\approx h\\,(\\text{height}_1+\\text{height}_2+\\dots+\\text{height}_n)'],
    what: 'Split $[a,b]$ into $n$ strips of width $h=\\frac{b-a}{n}$. Each strip becomes a rectangle, so the area is $h\\times$ (sum of the heights). **LRAM** takes each height at the left edge, **RRAM** at the right edge, **MRAM** in the middle. Same strips, different heights — and very different accuracy.',
    formula: '\\text{LRAM}=h\\sum_{i=0}^{n-1}f(x_i)\\qquad\\text{RRAM}=h\\sum_{i=1}^{n}f(x_i)\\qquad\\text{MRAM}=h\\sum_{i=1}^{n}f\\!\\left(\\tfrac{x_{i-1}+x_i}{2}\\right)',
    why: ['They are the simplest way to find an area: only multiplication and addition.', 'They show why the choice of point matters: MRAM is far better than LRAM or RRAM for the same work.'],
    app: ['Distance from a speedometer', 'Note the speed at the start of every minute (LRAM) or at the end (RRAM): speed × time, added up, is the distance. Using the speed in the middle of each minute (MRAM) gives a much better answer.'],
    method: ['Strip width $h=\\frac{b-a}{n}$; edges $x_0=a,\\ x_1=a+h,\\ \\dots,\\ x_n=b$.', 'LRAM: add the heights $f(x_0)$ to $f(x_{n-1})$, multiply by $h$.', 'RRAM: add the heights $f(x_1)$ to $f(x_n)$, multiply by $h$.', 'MRAM: add the heights at the middles $x_i+\\frac h2$, multiply by $h$.', 'Compare the errors — which is closest to the exact value?'],
    ex: ['sq', 'inv', 'car'], solve: 'sq',
    prob: qProb, walk: rectWalk, narrate: qNarrate,
    seat: { preset: 'sq', params: { f: 'x^3', a: 0, b: 1, exact: 0.25, n: 4 }, title: 'LRAM, RRAM and MRAM by hand', ask: 'Approximate $\\int_0^1 x^3\\,dx$ (exact $0.25$) with $n=4$ using LRAM, RRAM and MRAM. Rank them from most to least accurate.' },
    hint: '$h=0.25$. Heights: $0,\\ 0.015625,\\ 0.125,\\ 0.421875,\\ 1$. LRAM $=0.140625$, RRAM $=0.390625$, MRAM $=0.2421875$.',
  };
  C.quad = {
    tag: 'Slanted tops (trapezoid) and curved tops (Simpson) — and the big comparison.',
    easy: ['Better roofs for the strips', 'A flat rectangle top never follows a curve. A **slanted** top (trapezoid) follows it better. A **curved** top that bends like the function (Simpson) follows it best. Same strips, better tops, better answer.', 'I\\approx\\frac h3\\,[f_0+4f_1+2f_2+4f_3+\\dots+f_n]'],
    what: 'The **trapezoid rule** joins the tops of neighbouring heights with straight lines. **Simpson’s 1/3 rule** fits a parabola through every three points, so it bends with the curve. Simpson needs an **even** number of strips and is exact for $x^2$ and $x^3$. Then we compare all five methods to see which is most accurate.',
    formula: '\\text{Trapezoid}=\\frac h2\\big[f_0+2f_1+\\dots+2f_{n-1}+f_n\\big]\\qquad\\text{Simpson}=\\frac h3\\big[f_0+4f_1+2f_2+\\dots+4f_{n-1}+f_n\\big]',
    why: ['For the same number of strips, Simpson is usually the most accurate by far.', 'Trapezoid is the average of LRAM and RRAM; MRAM is usually about twice as accurate as the trapezoid.'],
    app: ['Energy from a power curve', 'A solar panel’s power changes smoothly during the day. Simpson’s rule on a few hourly readings gives the day’s energy almost exactly.'],
    method: ['Choose an even $n$; $h=\\frac{b-a}{n}$; compute $f_0,\\dots,f_n$.', 'Trapezoid: weights $1,2,2,\\dots,2,1$; multiply the sum by $\\frac h2$.', 'Simpson: weights $1,4,2,4,\\dots,4,1$; multiply the sum by $\\frac h3$.', 'Put LRAM, RRAM, MRAM, Trapezoid and Simpson in one table.', 'Rank them by error — usually Simpson → MRAM → Trapezoid → LRAM/RRAM.'],
    ex: ['inv', 'sq', 'sin'], solve: 'inv',
    prob: qProb, walk: quadWalk, narrate: qNarrate,
    seat: { preset: 'inv', params: { f: 'EXP(x)', a: 0, b: 1, exact: 1.718281828, n: 4 }, title: 'Trapezoid vs Simpson by hand', ask: 'Approximate $\\int_0^1 e^x\\,dx$ (exact $1.718282$) with $n=4$ using the Trapezoid rule and Simpson’s 1/3 rule. Which has the smaller error?' },
    hint: '$h=0.25$. Heights: $1,\\ 1.284025,\\ 1.648721,\\ 2.117000,\\ 2.718282$. Trapezoid $=1.727222$, Simpson $=1.718319$.',
  };

  // ------------------------------------------------------------------ W8 measured data (kept simple)
  C.qdata = {
    tag: 'Rate readings → total amount: add up trapezoids.',
    easy: ['Distance from a speed log', 'You write down your speed every second. Between two readings the speed is about the average of the two, so the distance in that second is **width × average height** — a trapezoid. Add them all up for the total distance.', '\\text{area}=(x_i-x_{i-1})\\,\\frac{y_{i-1}+y_i}{2}'],
    what: 'Real data is a table of readings, not a formula. Draw a trapezoid between every two neighbouring readings and add up their areas. Speed → distance, power → energy, current → charge. It even works when the readings are not equally spaced.',
    formula: '\\int y\\,dx\\approx\\sum_{i=1}^{n}(x_i-x_{i-1})\\,\\frac{y_{i-1}+y_i}{2}',
    why: ['Sensors give tables of numbers, not formulas.', 'Energy meters, step counters and fuel gauges all add up small pieces like this.'],
    app: ['Electricity meter', 'A smart meter reads the power every few minutes. Adding the trapezoids gives the energy (kWh) on your bill.'],
    method: ['List the readings in order.', 'For each pair: width × (left height + right height) ÷ 2.', 'Keep a running total.', 'The last running total is the answer.'],
    ex: ['car', 'power', 'uneven'], solve: 'car',
    prob: (p) => ({ t: `The table gives ${p.yn} at each ${p.xn}. Use trapezoids to find the total ${p.qn}:`, m: pts(parse(p.xs), parse(p.ys)) }),
    walk(p) {
      const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); const cum = N.cumTrap(x.slice(0, n), y.slice(0, n)); const s = [];
      for (let i = 1; i < n; i++) s.push(st(`Trapezoid ${i} (from ${x[i - 1]} to ${x[i]}):`, `(${F(x[i], 5)}-${F(x[i - 1], 5)})\\cdot\\frac{${F(y[i - 1], 5)}+${F(y[i], 5)}}{2}=${F(cum[i] - cum[i - 1], 6)},\\qquad\\text{running total}=${F(cum[i], 6)}`));
      s.push(st(`Answer: total ${p.qn} $\\approx${F(cum[n - 1], 6)}$.`));
      return s;
    },
    narrate(p, k) {
      const x = parse(p.xs), y = parse(p.ys); const cum = N.cumTrap(x, y); k = Math.min(k, x.length - 1);
      if (k === 0) return { h: 'Start at the first reading', t: 'The running total starts at 0.' };
      return { h: `Add trapezoid ${k}`, t: `Between $${x[k - 1]}$ and $${x[k]}$ the trapezoid area is $${F(cum[k] - cum[k - 1], 5)}$. Running total: $${F(cum[k], 6)}$.` + (k === x.length - 1 ? ` **Total ${p.qn} ≈ ${F(cum[k], 6)}**.` : '') };
    },
    seat: { preset: 'car', params: { xs: '0, 2, 4, 6, 8, 10', ys: '0, 3, 5, 6, 4, 0', xn: 't (s)', yn: 'v (m/s)', qn: 'distance (m)' }, title: 'How far did the robot travel?', ask: 'A robot’s speed (m/s) is logged every 2 s. Use trapezoids to find the distance travelled.' },
    hint: 'Five trapezoids of width 2: $2\\cdot\\frac{0+3}{2}=3$, then $8$, $11$, $10$, $4$. Add them up.',
  };
})();
