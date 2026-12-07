/* Presentation content — Weeks 1–4 (CLO 1, CLO 2)
 * Each topic: what · formula · why[] · app[title, text] · method[] · ex[presetIds] · prob(p) · walk(p) · seat · hint
 * walk(p) recomputes the worked solution from the parameters, so every number matches the sheet and Python. */
(function () {
  const NM = window.NM, N = NM.N, F = (v, d = 6) => NM.fmt(v, d), T = (e) => NM.F.toTex(e);
  const st = (h, m) => ({ h, m });
  const C = (NM.content = NM.content || {});
  const texM = (M, d = 4) => '\\begin{bmatrix}' + M.map((r) => r.map((v) => F(Math.abs(v) < 1e-12 ? 0 : v, d)).join('&')).join('\\\\') + '\\end{bmatrix}';
  const texV = (v, d = 5) => '\\begin{bmatrix}' + v.map((x) => F(x, d)).join('\\\\') + '\\end{bmatrix}';
  const sysTex = (A, b) => '\\begin{cases}' + A.map((r, i) => r.map((v, j) => (v === 0 ? '' : (v < 0 ? '-' : j ? '+' : '') + (Math.abs(v) === 1 ? '' : F(Math.abs(v), 4)) + 'x_' + (j + 1))).join('') + '=' + F(b[i], 5)).join('\\\\') + '\\end{cases}';
  const parse = (s) => String(s).split(/[,\s]+/).map(Number).filter(isFinite);
  const fact = (k) => { let f = 1; for (let i = 2; i <= k; i++) f *= i; return f; };

  // ------------------------------------------------------------------ W1 Taylor
  C.taylor = {
    tag: 'Approximate any smooth function with a polynomial — and know how wrong it is.',
    what: 'A Taylor series rebuilds a smooth function near a point $a$ from its derivatives there. Stopping after $n$ terms leaves a **truncation error** that shrinks like $h^{n+1}$ — the price of a finite computation.',
    formula: 'f(x)=\\sum_{k=0}^{n}\\frac{f^{(k)}(a)}{k!}(x-a)^k+R_n,\\quad R_n=O(h^{n+1})',
    why: ['Every numerical method in this course is derived from a truncated Taylor series.', 'Calculators and microcontrollers evaluate $e^x$, $\\sin x$ with polynomial approximations.', 'The stopping criterion $\\varepsilon_a<\\varepsilon_s$ tells you when the answer is good enough.'],
    app: ['Fast math on a microcontroller', 'An ARM Cortex-M without a floating-point unit computes $\\sin$ for a motor-control loop with a 5-term polynomial — accurate to 4 decimals and far faster than a library call.'],
    method: ['Choose the expansion point $a$ (where derivatives are known) and $h=x-a$.', 'Set $\\varepsilon_s=(0.5\\times10^{2-n})\\%$ for $n$ significant figures.', 'Add terms $\\frac{f^{(k)}(a)}{k!}h^k$ one at a time.', 'After each term compute $\\varepsilon_a=\\left|\\frac{\\text{cur}-\\text{prev}}{\\text{cur}}\\right|100\\%$.', 'Stop when $\\varepsilon_a<\\varepsilon_s$; report the sum and $\\varepsilon_t$ if the true value is known.'],
    ex: ['exp', 'cos', 'ln'],
    prob: (p) => { const cv = NM.w01.taylorConv(p); return cv && !cv.ok
      ? { t: `Show that the Taylor series of $f(x)=${NM.w01.TF[p.fn].tex}$ about $a=${p.a}$ cannot estimate $f(${F(p.x, 6)})$, and explain why.` }
      : { t: `Estimate $f(x)=${NM.w01.TF[p.fn].tex}$ at $x=${F(p.x, 6)}$ using a Taylor series about $a=${p.a}$, to ${p.sig} significant figures.` }; },
    walk(p) {
      const { rows, tv, es } = NM.w01.taylorRows(p); const cv = NM.w01.taylorConv(p);
      if (cv && !cv.ok) {
        const iv = `${F(cv.lo, 6)}<x${cv.hiIn ? '\\le' : '<'}${F(cv.hi, 6)}`;
        const d = [st(`This series has a finite radius of convergence $R=${F(cv.R, 6)}$: it only converges for`, iv)];
        for (const r of rows.slice(0, 6)) d.push(st(`Term $n=${r.k}$: $\\frac{f^{(${r.k})}(a)}{${r.k}!}h^{${r.k}}=${F(r.term, 8)}$`, `P_{${r.k}}=${F(r.sum, 10)}${r.k ? `,\\quad \\varepsilon_a=${F(r.ea, 5)}\\%` : ''},\\quad \\varepsilon_t=${F(r.et, 5)}\\%`));
        d.push(st(`The terms keep getting larger, the sum swings further from the true value and $\\varepsilon_a$ never drops below $\\varepsilon_s=${F(es, 6)}\\%$. Since $x=${F(p.x, 6)}$ lies outside the interval of convergence, the series diverges — no number of terms can give $f(${F(p.x, 5)})$.`, `\\text{true } f(${F(p.x, 5)})=${F(tv, 10)}\\ \\text{ is never approached}`));
        return d;
      }
      const s = [st(`Step size $h=x-a=${F(p.x - p.a, 6)}$; stopping criterion for ${p.sig} significant figures:`, `\\varepsilon_s=0.5\\times10^{2-${p.sig}}\\%=${F(es, 6)}\\%`)];
      const si = rows.findIndex((q) => q.stop); const stop = si >= 0 ? si : rows.length - 1;
      const term = (r) => st(`Term $n=${r.k}$: $\\frac{f^{(${r.k})}(a)}{${r.k}!}h^{${r.k}}=${F(r.term, 8)}$${r.zero ? ' (zero term — the sum does not change, so skip the test)' : ''}`, `P_{${r.k}}=${F(r.sum, 10)}${r.k && !r.zero ? `,\\quad \\varepsilon_a=${F(r.ea, 5)}\\%` : ''}`);
      rows.slice(0, Math.min(stop + 1, 7)).forEach((r) => s.push(term(r)));
      if (stop > 7) s.push(st(`… terms $n=7$ to $${stop - 1}$ continue the same way.`));
      if (stop >= 7) s.push(term(rows[stop]));
      const r = rows[stop];
      s.push(st(r.stop ? `$\\varepsilon_a<\\varepsilon_s$ at $n=${r.k}$ — stop. Answer: $f(${F(p.x, 5)})\\approx ${F(r.sum, 9)}$` : `Not converged: after ${stop + 1} terms $\\varepsilon_a$ is still above $\\varepsilon_s$. Add more terms (or expand closer to $x$). Current sum $f(${F(p.x, 5)})\\approx ${F(r.sum, 9)}$.`, `\\text{true}=${F(tv, 10)},\\quad \\varepsilon_t=${F(r.et, 5)}\\%`));
      return s;
    },
    seat: { preset: 'exp', params: { x: 1, sig: 4 }, title: 'Compute e¹ to 4 significant figures', ask: 'Record every term, the running sum and $\\varepsilon_a$. How many terms do you need?' },
    hint: 'For $e^x$ about $a=0$ every derivative equals 1, so the terms are simply $x^k/k!$. With 4 significant figures, $\\varepsilon_s=0.005\\%$.',
  };

  // ------------------------------------------------------------------ W1 floating point
  C.float = {
    tag: 'Why 0.1 + 0.2 ≠ 0.3 — how computers store real numbers.',
    what: 'Computers store real numbers in IEEE 754 binary floating point: a sign, an exponent and a fixed number of mantissa bits. Most decimals (like $0.1$) cannot be stored exactly, so every operation carries a tiny **round-off error** bounded by machine epsilon.',
    formula: 'x=(-1)^s\\times1.m_2\\times2^{e-\\text{bias}},\\qquad \\varepsilon_{mach}=2^{-52}\\approx2.22\\times10^{-16}',
    why: ['Round-off accumulates — long sums and loops drift.', 'Subtracting nearly equal numbers destroys significant digits (cancellation).', 'Firmware on 32-bit MCUs uses single precision: only about 7 digits.'],
    app: ['Timestamp drift in a data logger', 'Adding 0.1 s every sample in float32 makes a sensor logger’s clock drift by seconds per day. Counting integer ticks avoids it.'],
    method: ['Write the sign bit.', 'Convert the integer part to binary by repeated division by 2.', 'Convert the fraction by repeated doubling — the integer parts are the bits.', 'Normalize to $1.m\\times2^{E}$ and store $e=E+\\text{bias}$ (127 single, 1023 double).', 'Truncate/round the mantissa to 23 or 52 bits — the leftover is the representation error.'],
    ex: ['p2', 'p3', 'p1'],
    prob: (p) => ({ t: `Represent $x=${p.num}$ in IEEE 754 ${p.prec === 'single' ? 'single (32-bit)' : 'double (64-bit)'} precision.` }),
    walk(p) {
      const x = p.num, s = [], sgn = x < 0 ? 1 : 0, ax = Math.abs(x); let ip = Math.floor(ax), fp = ax - ip;
      s.push(st(`Sign: $x${x < 0 ? '<' : '\\ge'}0\\Rightarrow s=${sgn}$`));
      s.push(st(`Integer part $${ip}$ in binary:`, `${ip}_{10}=${ip.toString(2)}_2`));
      const bits = []; let f = fp; const rows = [];
      for (let i = 0; i < 12 && f > 0; i++) { f *= 2; const b = Math.floor(f); bits.push(b); rows.push(`${F(f, 6)}\\to${b}`); f -= b; }
      s.push(st(`Fraction $${F(fp, 8)}$ by repeated doubling (take the integer part each time):`, rows.length ? rows.join(',\\ ') + (f > 0 ? ',\\ \\dots' : '') : '0'));
      const bin = ip.toString(2) + '.' + (bits.join('') || '0') + (f > 0 ? '\\ldots' : '');
      s.push(st(`So $|x|=${bin}_2$${f > 0 ? ' — the pattern never ends, so it must be rounded' : ' — exact in binary'}.`));
      const E = ax === 0 ? 0 : Math.floor(Math.log2(ax)); const bias = p.prec === 'single' ? 127 : 1023;
      s.push(st(`Normalize: $|x|=1.m\\times2^{${E}}$; stored exponent $e=${E}+${bias}=${E + bias}=${(E + bias).toString(2)}_2$`));
      const stored = p.prec === 'single' ? Math.fround(x) : x;
      s.push(st(`Stored value: $${p.prec === 'single' ? stored.toPrecision(12) : stored.toPrecision(20)}$`, `\\varepsilon_{mach}=2^{-${p.prec === 'single' ? 23 : 52}}=${F(p.prec === 'single' ? 2 ** -23 : 2 ** -52, 4)}`));
      return s;
    },
    seat: { preset: 'p2', params: { num: 13.375 }, title: 'Encode 13.375 by hand', ask: 'Give the sign, the biased exponent (double precision) and the first 8 mantissa bits.' },
    hint: '$13=1101_2$ and $0.375=0.011_2$, so $13.375=1101.011_2=1.101011\\times2^3$.',
  };

  // ------------------------------------------------------------------ W1 error propagation
  C.errprop = {
    tag: 'How measurement uncertainty flows through a formula.',
    what: 'If inputs carry uncertainty, so does every quantity computed from them. A first-order Taylor expansion estimates the output error from the partial derivatives: steep directions amplify errors.',
    formula: '\\Delta f\\approx\\left|\\frac{\\partial f}{\\partial x}\\right|\\Delta x+\\left|\\frac{\\partial f}{\\partial y}\\right|\\Delta y,\\qquad CN=\\frac{\\tilde x f\'(\\tilde x)}{f(\\tilde x)}',
    why: ['Specs need tolerances: a 1 % resistor gives what % power error?', 'The condition number warns when a formula is hypersensitive to its inputs.', 'Converging methods are compared by their order of convergence $p$.'],
    app: ['Power budget of a resistor', 'With $V=12\\pm0.1$ V and $R=100\\pm1\\ \\Omega$, how sure are we that $P=V^2/R$ stays under a 2 W rating?'],
    method: ['Evaluate $f$ at the measured values.', 'Compute each partial derivative at the measured point.', 'Multiply each |partial| by its input uncertainty and add.', 'Report $f\\pm\\Delta f$; optionally compute the condition number.'],
    ex: ['pw', 'rc', 'ill'],
    prob: (p) => ({ t: `Find $f$ and its uncertainty for $f(x,y)=${T(p.f)}$ with $x=${p.x}\\pm${p.dx}$ and $y=${p.y}\\pm${p.dy}$.` }),
    walk(p) {
      const f = NM.F.compile(p.f, ['x', 'y']); const hx = 1e-6 * (1 + Math.abs(p.x)), hy = 1e-6 * (1 + Math.abs(p.y));
      const fx = f(p.x, p.y), dfx = (f(p.x + hx, p.y) - f(p.x - hx, p.y)) / (2 * hx), dfy = (f(p.x, p.y + hy) - f(p.x, p.y - hy)) / (2 * hy); const df = Math.abs(dfx) * p.dx + Math.abs(dfy) * p.dy;
      return [st('Value at the measured point:', `f(${p.x},${p.y})=${F(fx, 8)}`), st('Partial derivatives (at the measured point):', `\\frac{\\partial f}{\\partial x}=${F(dfx, 6)},\\quad\\frac{\\partial f}{\\partial y}=${F(dfy, 6)}`),
        st('Propagate:', `\\Delta f=|${F(dfx, 5)}|(${p.dx})+|${F(dfy, 5)}|(${p.dy})=${F(df, 6)}`), st('Condition number in x:', `CN=\\frac{x f_x}{f}=${F((p.x * dfx) / fx, 4)}`),
        st(`Answer: $f=${F(fx, 6)}\\pm${F(df, 3)}$ (${F((100 * df) / Math.abs(fx), 3)} % relative uncertainty)`)];
    },
    seat: { preset: 'pw', params: { x: 5, dx: 0.05, y: 47, dy: 2.35 }, title: 'LED resistor power', ask: 'A 5.00 ± 0.05 V drop across a 47 Ω ± 5 % resistor. Find $P=V^2/R$ and $\\Delta P$.' },
    hint: '$\\partial P/\\partial V=2V/R$ and $\\partial P/\\partial R=-V^2/R^2$. Use absolute values.',
  };

  // ------------------------------------------------------------------ W2 incremental search
  C.incsearch = {
    tag: 'Find where a function changes sign — the first step of any root search.',
    what: 'Plot or march along $x$ in steps $\\Delta x$. Wherever $f$ changes sign between neighbouring points, a continuous function must cross zero — that interval **brackets** a root.',
    formula: 'f(x_i)\\,f(x_{i+1})<0\\ \\Rightarrow\\ \\text{root in }[x_i,x_{i+1}]',
    why: ['Bracketing methods need a starting interval with a sign change.', 'It reveals how many roots exist in a range.', 'Choosing $\\Delta x$ badly misses close or double roots.'],
    app: ['Diode operating point', 'The Q-point of a diode circuit solves $\\frac{V_s-V}{R}=I_s(e^{V/nV_T}-1)$. Scanning $V$ from 0.3 V to 0.85 V locates the crossing before refining it.'],
    method: ['Pick a search range $[a,b]$ and step $\\Delta x$.', 'Evaluate $f$ at $x_0=a, x_1=a+\\Delta x,\\dots$', 'Test the sign of $f(x_i)f(x_{i+1})$.', 'Record every interval with a negative product as a bracket.', 'Refine each bracket with bisection or false position.'],
    ex: ['classic', 'close', 'diode'],
    prob: (p) => ({ t: `Locate all sign changes of $f(x)=${T(p.f)}$ on $[${p.xmin},${p.xmax}]$ with $\\Delta x=${p.dx}$.` }),
    walk(p) {
      const f = NM.F.compile(p.f); const rows = N.incSearch(f, p.xmin, p.xmax, p.dx); const s = [st(`Grid: $x_i=${p.xmin}+i(${p.dx})$, ${rows.length} intervals.`)];
      rows.slice(0, 6).forEach((r) => s.push(st(`$[${F(r.x1, 5)},${F(r.x2, 5)}]$: $f=${F(r.f1, 4)}$ → $${F(r.f2, 4)}$ ${r.change ? '— **sign change**' : ''}`)));
      if (rows.length > 6) s.push(st(`… continue to $x=${p.xmax}$.`));
      const br = rows.filter((r) => r.change);
      s.push(st(br.length ? `Answer: ${br.length} bracket(s): ${br.map((r) => `$[${F(r.x1, 5)},${F(r.x2, 5)}]$`).join(', ')}` : 'Answer: no sign change found — either no root, an even number of roots, or $\\Delta x$ too large.'));
      return s;
    },
    seat: { preset: 'chapra', params: { f: 'x^3-6*x^2+11*x-6.1', xmin: 0, xmax: 4, dx: 0.5 }, title: 'How many roots?', ask: 'Scan $f(x)=x^3-6x^2+11x-6.1$ on $[0,4]$ with $\\Delta x=0.5$. Then repeat with $\\Delta x=1$. What changes?' },
    hint: 'This cubic has three roots, all between 1 and 3. A large step can jump over two of them at once.',
  };

  // ------------------------------------------------------------------ W2 bisection / false position
  C.bracket = {
    tag: 'Guaranteed root finding by repeatedly shrinking a bracket.',
    what: '**Bisection** halves the bracket every iteration, keeping the half where the sign changes. **False position** instead cuts where the straight line between the endpoints crosses zero — usually faster, but it can stall on one side.',
    formula: 'x_r=\\frac{x_l+x_u}2\\ \\text{(bisection)}\\qquad x_r=x_u-\\frac{f(x_u)(x_l-x_u)}{f(x_l)-f(x_u)}\\ \\text{(false position)}\\qquad n\\ge\\log_2\\frac{\\Delta x^0}{E_{a,d}}',
    why: ['Always converges if the bracket is valid — robust for firmware.', 'You can predict the number of iterations in advance.', 'Shows the trade-off between reliability and speed.'],
    app: ['Diode Q-point in a 5 V, 1 kΩ circuit', 'Bisection on the KCL equation finds the diode voltage ≈ 0.574 V to millivolt accuracy in about 9 iterations — guaranteed, with no derivative needed.'],
    method: ['Check $f(x_l)f(x_u)<0$.', 'Compute $x_r$ (midpoint or false-position formula).', 'If $f(x_l)f(x_r)<0$ set $x_u=x_r$, else set $x_l=x_r$.', 'Compute $\\varepsilon_a=|\\frac{x_r^{new}-x_r^{old}}{x_r^{new}}|100\\%$.', 'Repeat until $\\varepsilon_a<\\varepsilon_s$.'],
    ex: ['classic', 'chapra', 'diode'],
    prob: (p) => ({ t: `Use **${p.method === 'bisection' ? 'bisection' : p.method === 'falsepos' ? 'false position' : 'modified false position'}** to find the root of $f(x)=${T(p.f)}$ in $[${p.a},${p.b}]$ with $\\varepsilon_s=${p.tol}\\%$.` }),
    walk(p) {
      const f = NM.F.compile(p.f); const fa = f(p.a), fb = f(p.b);
      const s = [st('Check the bracket:', `f(${p.a})=${F(fa, 5)},\\ f(${p.b})=${F(fb, 5)}\\ \\Rightarrow\\ f(x_l)f(x_u)${fa * fb < 0 ? '<0\\ \\checkmark' : '>0\\ \\text{(invalid!)}'}`)];
      if (fa * fb >= 0) return s.concat(st('Answer: no valid bracket — choose a different interval.'));
      const rows = N.bracket(f, p.a, p.b, { method: p.method, tol: p.tol, maxIt: p.maxIt || 40 });
      rows.slice(0, 7).forEach((r) => s.push(st(`Iteration ${r.i}: $[${F(r.a, 6)},\\ ${F(r.b, 6)}]$`, `x_r=${F(r.xr, 8)},\\ f(x_r)=${F(r.fr, 4)}${r.i > 1 ? `,\\ \\varepsilon_a=${F(r.ea, 4)}\\%` : ''}\\ \\Rightarrow\\ ${r.test < 0 ? 'x_u=x_r' : 'x_l=x_r'}`)));
      if (rows.length > 7) s.push(st(`… iterations 8–${rows.length} continue the same way.`));
      const L = rows[rows.length - 1];
      s.push(st(L.ea < p.tol ? `Answer: root $\\approx ${F(L.xr, 9)}$ after ${rows.length} iterations ($\\varepsilon_a=${F(L.ea, 4)}\\%<\\varepsilon_s$).` : `Not converged: after ${rows.length} iterations $\\varepsilon_a=${F(L.ea, 4)}\\%$ is still above $\\varepsilon_s=${p.tol}\\%$ — the method is stalling. Current estimate $x_r\\approx ${F(L.xr, 9)}$.`));
      return s;
    },
    seat: { preset: 'breakeven', params: { method: 'bisection', a: 0, b: 200, tol: 0.5 }, title: 'Break-even quantity', ask: 'Profit $P(x)=30x-0.02x^2-2000$. Use bisection on $[0,200]$ until $\\varepsilon_a<0.5\\%$. How many iterations would $E_{a,d}=0.01$ need?' },
    hint: '$P(0)=-2000<0$ and $P(200)=3200>0$. The first midpoint is 100. For the iteration count use $n\\ge\\log_2(200/0.01)$.',
  };
  C.bisect = C.bracket; delete C.bracket;
  C.falsepos = Object.assign({}, C.bisect, {
    tag: 'Like bisection, but cut where a straight line crosses zero — usually faster.',
    ex: ['classic', 'chapra', 'slowfp'],
    seat: { preset: 'classic', params: { method: 'falsepos', f: 'x^3-2*x-5', a: 2, b: 3, xmin: 1.5, xmax: 3.2, tol: 0.01 }, title: 'Root of x³ − 2x − 5', ask: 'Use **false position** on $[2,3]$ until $\\varepsilon_a<0.01\\%$. How many iterations does it take? Would bisection need more or fewer?' },
    hint: '$f(2)=-1<0$ and $f(3)=16>0$. First guess: $x_r=3-\\frac{16(2-3)}{-1-16}=2.058824$.',
  });

  // ------------------------------------------------------------------ W3 open methods
  C.open = {
    tag: 'Faster root finding from a single starting guess — when it works.',
    what: '**Open methods** need only a starting point. Newton–Raphson follows the tangent line to the axis and converges **quadratically** (digits double each step); the secant method replaces $f\'$ with a slope through two points; fixed-point iteration repeats $x=g(x)$.',
    formula: "x_{i+1}=x_i-\\frac{f(x_i)}{f'(x_i)}\\qquad x_{i+1}=x_i-\\frac{f(x_i)(x_{i-1}-x_i)}{f(x_{i-1})-f(x_i)}",
    why: ['Newton needs 4–6 iterations where bisection needs 20–50.', 'It is the engine inside circuit simulators (SPICE) and optimizers.', 'Divergence, cycling and multiple roots must be recognized and handled.'],
    app: ['SPICE solving a diode circuit', 'Circuit simulators apply Newton–Raphson to the nonlinear device equations at every time step; a bad initial guess is the classic "convergence failure".'],
    method: ['Choose $x_0$ (and $x_{-1}$ for secant).', 'Evaluate $f(x_i)$ and the slope ($f\'$, secant slope, or $g$).', 'Compute the next estimate from the formula.', 'Compute $\\varepsilon_a$; watch for growth (divergence) or repetition (cycling).', 'Stop when $\\varepsilon_a<\\varepsilon_s$.'],
    ex: ['chapra', 'diverge', 'diode'],
    prob: (p) => ({ t: `Apply **${{ fixedpoint: 'fixed-point iteration', newton: 'Newton–Raphson', secant: 'the secant method', modsecant: 'the modified secant method' }[p.method]}** to $f(x)=${T(p.f)}$${p.method === 'fixedpoint' ? ` using $g(x)=${T(p.g)}$` : ''} from $x_0=${p.x0}$${p.method === 'secant' ? `, $x_1=${p.x1}$` : ''} until $\\varepsilon_a<\\varepsilon_s=${F(p.tol || 1e-6, 6)}\\%$.` }),
    walk(p) {
      const f = NM.F.compile(p.f), g = NM.F.compile(p.g), df = p.df ? NM.F.compile(p.df) : (x) => N.dnum(f, x);
      const o = { tol: p.tol || 1e-6, maxIt: Math.min(p.maxIt || 20, 20) }; const s = [];
      let rows;
      if (p.method === 'newton') { s.push(st('Derivative:', `f'(x)=${p.df ? T(p.df) : '\\text{numerical}'}`)); rows = N.newton(f, df, p.x0, { ...o, m: p.m || 1 }); rows.slice(0, 7).forEach((r) => s.push(st(`Iteration ${r.i}:`, `x_{${r.i}}=${F(r.x, 8)}-\\frac{${F(r.fx, 5)}}{${F(r.dfx, 5)}}=${F(r.xn, 10)},\\ \\varepsilon_a=${F(r.ea, 4)}\\%`))); }
      else if (p.method === 'fixedpoint') { rows = N.fixedPoint(g, p.x0, o); rows.slice(0, 7).forEach((r) => s.push(st(`Iteration ${r.i}: $|g'(x)|=${F(Math.abs(N.dnum(g, r.x)), 3)}$`, `x_{${r.i}}=g(${F(r.x, 7)})=${F(r.xn, 9)},\\ \\varepsilon_a=${F(r.ea, 4)}\\%`))); }
      else if (p.method === 'secant') { rows = N.secant(f, p.x0, p.x1, o); rows.slice(0, 7).forEach((r) => s.push(st(`Iteration ${r.i}:`, `x_{new}=${F(r.x1, 7)}-\\frac{${F(r.f1, 5)}(${F(r.x0, 6)}-${F(r.x1, 6)})}{${F(r.f0, 5)}-(${F(r.f1, 5)})}=${F(r.xn, 10)}`))); }
      else { rows = N.modSecant(f, p.x0, p.delta || 0.01, o); rows.slice(0, 7).forEach((r) => s.push(st(`Iteration ${r.i}:`, `x_{new}=${F(r.xn, 10)},\\ \\varepsilon_a=${F(r.ea, 4)}\\%`))); }
      const L = rows[rows.length - 1]; const ok = isFinite(L.xn) && L.ea < o.tol;
      s.push(st(ok ? `Answer: root $\\approx ${F(L.xn, 10)}$ in ${rows.length} iterations.` : `Answer: **no convergence** — the iterates ${!isFinite(L.xn) || Math.abs(L.xn) > 1e6 ? 'blow up' : 'wander or cycle'}. Pick a better $x_0$ or use a bracketing method.`));
      return s;
    },
    seat: { preset: 'sqrt2', params: { method: 'newton', f: 'x^2-5', df: '2*x', g: '(x+5/x)/2', x0: 2, x1: 3 }, title: '√5 with Newton–Raphson', ask: 'Compute $\\sqrt5$ from $f(x)=x^2-5$, $x_0=2$. How many correct digits after each iteration?' },
    hint: "$x_{i+1}=x_i-\\frac{x_i^2-5}{2x_i}=\\frac12\\left(x_i+\\frac5{x_i}\\right)$. The number of correct digits roughly doubles.",
  };

  C.newton = C.open; delete C.open;
  C.newton.tag = 'Follow the tangent line down to zero — very fast from a good guess.';
  C.fixedpt = Object.assign({}, C.newton, {
    tag: 'Plug the answer back in again and again until it stops changing.',
    ex: ['fpgood', 'chapra', 'fpbad'],
    seat: { preset: 'fpgood', params: { method: 'fixedpoint', f: 'x^2-x-1', df: '2*x-1', g: 'SQRT(x+1)', x0: 1, x1: 2, xmin: -0.5, xmax: 2.5, tol: 0.01 }, title: 'Root of x² − x − 1', ask: 'Use **fixed-point iteration** with $g(x)=\\sqrt{x+1}$ from $x_0=1$ until $\\varepsilon_a<0.01\\%$. How many iterations does it take, and why does it converge?' },
    hint: '$g(1)=\\sqrt2=1.414214$, then $g(1.414214)=1.553774$. It heads to the golden ratio 1.618034. There $|g\'(x)|=\\frac{1}{2\\sqrt{x+1}}\\approx0.31<1$, so it converges.',
  });
  C.secant = Object.assign({}, C.newton, {
    tag: 'Like Newton, but uses a line through the last two guesses — no derivative needed.',
    ex: ['cubic', 'chapra', 'diode'],
    seat: { preset: 'cubic', params: { method: 'secant', f: 'LN(x)+x-2', df: '1/x+1', g: '2-LN(x)', x0: 1, x1: 2, xmin: 0.5, xmax: 2.5, tol: 0.01 }, title: 'Secant on ln x + x − 2', ask: 'Use the **secant method** on $f(x)=\\ln x+x-2$ with $x_0=1$, $x_1=2$ until $\\varepsilon_a<0.01\\%$. How many iterations does it take?' },
    hint: '$f(1)=-1$ and $f(2)=\\ln2=0.693147$. First new guess: $x_2=2-\\frac{0.693147(1-2)}{-1-0.693147}=1.590616$.',
  });

  // ------------------------------------------------------------------ W4 matrix algebra
  C.matalg = {
    tag: 'The language of linear systems: determinant, inverse, rank, Cramer.',
    what: 'A linear system $A\\mathbf x=\\mathbf b$ has a unique solution exactly when $\\det A\\ne0$ (rank $n$). Cramer’s rule writes each unknown as a ratio of determinants — elegant for 2×2 and 3×3 by hand.',
    formula: 'x_i=\\frac{\\det A_i}{\\det A},\\qquad A\\mathbf x=\\mathbf b\\iff\\mathbf x=A^{-1}\\mathbf b',
    why: ['Circuit analysis produces linear systems directly from KVL/KCL.', 'Rank tells whether a design has no, one or infinitely many solutions.', 'Inverses and determinants appear throughout control and signal processing.'],
    app: ['Mesh currents of a resistor network', 'Three KVL loops give a 3×3 system; Cramer’s rule yields each mesh current as a determinant ratio.'],
    method: ['Write the system in matrix form $A\\mathbf x=\\mathbf b$.', 'Compute $D=\\det A$; if 0 check ranks for no/infinite solutions.', 'Form $A_i$ by replacing column $i$ with $\\mathbf b$.', 'Compute $x_i=\\det A_i/D$.', 'Verify by substituting into $A\\mathbf x$.'],
    ex: ['two', 'chapra', 'mesh'],
    prob: (p) => ({ t: 'Solve by Cramer’s rule:', m: sysTex(p.A, p.b) }),
    walk(p) {
      const D = N.det(p.A); const s = [st('Determinant of the coefficient matrix:', `D=\\det${texM(p.A, 4)}=${F(D, 8)}`)];
      if (Math.abs(D) < 1e-12) return s.concat(st('Answer: $D=0$ — no unique solution.'));
      const x = p.A.map((_, i) => { const Ai = p.A.map((r, k) => r.map((v, j) => (j === i ? p.b[k] : v))); const d = N.det(Ai); s.push(st(`Replace column ${i + 1} with $\\mathbf b$:`, `x_${i + 1}=\\frac{\\det${texM(Ai, 4)}}{D}=\\frac{${F(d, 7)}}{${F(D, 7)}}=${F(d / D, 8)}`)); return d / D; });
      s.push(st(`Answer: $\\mathbf x=(${x.map((v) => F(v, 7)).join(',\\ ')})$`));
      return s;
    },
    seat: { preset: 'nodal', title: 'Node voltages by Cramer’s rule', ask: 'Solve the nodal equations $\\mathbf G\\mathbf V=\\mathbf I$ for $V_1, V_2, V_3$.' },
    hint: 'Expand the 3×3 determinant along the first row; reuse the same $D$ for all three unknowns.',
  };

  // ------------------------------------------------------------------ W4 Gaussian elimination
  C.gauss = {
    tag: 'The workhorse direct solver: eliminate, then back-substitute.',
    what: '**Gaussian elimination** uses row operations to make $A$ upper-triangular, then solves from the bottom up. **Partial pivoting** swaps in the largest available pivot to avoid division by zero and limit round-off.',
    formula: 'a_{ij}\\leftarrow a_{ij}-\\frac{a_{ik}}{a_{kk}}a_{kj},\\qquad x_i=\\frac{b_i-\\sum_{j>i}a_{ij}x_j}{a_{ii}}',
    why: ['Costs about $\\tfrac23n^3$ operations — far cheaper than Cramer for large $n$.', 'It is what `numpy.linalg.solve` (LAPACK) does internally.', 'Pivoting is the difference between garbage and an accurate answer.'],
    app: ['Nodal analysis of a sensor bridge', 'A Wheatstone bridge with an amplifier gives a 3–5 node system; elimination with pivoting solves it reliably even with mixed kΩ and MΩ values.'],
    method: ['Form the augmented matrix $[A|\\mathbf b]$.', 'For each column $k$, swap in the row with the largest $|a_{ik}|$ (pivoting).', 'Eliminate below the pivot: $R_i\\leftarrow R_i-m_{ik}R_k$.', 'Back-substitute from the last row up.', 'Check the residual $A\\mathbf x-\\mathbf b$.'],
    ex: ['two', 'zeropiv', 'mesh'],
    prob: (p) => ({ t: `Solve by Gaussian elimination${p.pivot ? ' with partial pivoting' : ''}:`, m: sysTex(p.A, p.b) }),
    walk(p) {
      const steps = N.gaussSteps(p.A, p.b, { pivot: p.pivot !== false, jordan: !!p.jordan }); const n = p.A.length;
      const aug = (M) => '\\left[\\begin{array}{' + 'r'.repeat(n) + '|r}' + M.map((r) => r.map((v) => F(Math.abs(v) < 1e-12 ? 0 : v, 4)).join('&')).join('\\\\') + '\\end{array}\\right]';
      const s = steps.filter((q) => q.back === undefined).map((q) => st(q.desc.replace(/R(\d)/g, '$R_$1$').replace(/↔/g, '$\\leftrightarrow$').replace(/←/g, '$\\leftarrow$'), aug(q.M)));
      if (steps.x) s.push(st('Back substitution, bottom row first:', steps.x.map((v, i) => `x_${i + 1}=${F(v, 8)}`).reverse().join(',\\quad ')), st(`Answer: $\\mathbf x=(${steps.x.map((v) => F(v, 7)).join(',\\ ')})$`));
      return s;
    },
    seat: { preset: 'chapra', title: 'Eliminate by hand', ask: 'Solve the 3×3 system with Gaussian elimination and back substitution. Show every row operation.' },
    hint: 'Multipliers: $m_{21}=0.1/3$, $m_{31}=0.3/3$. The answer has simple values: $x_1=3$.',
  };

  // ------------------------------------------------------------------ W4 LU
  C.lu = {
    tag: 'Factor once, solve many times: A = LU.',
    what: '**LU decomposition** stores the elimination as a lower-triangular $L$ and upper-triangular $U$. Then each new right-hand side needs only a forward and a back substitution. **Cholesky** ($A=LL^T$) halves the work for symmetric positive-definite matrices.',
    formula: 'A=LU,\\quad L\\mathbf d=\\mathbf b\\ (\\text{forward}),\\quad U\\mathbf x=\\mathbf d\\ (\\text{back})',
    why: ['A circuit analysed for many source values reuses the same factors.', 'Cholesky is the fast path for resistor-network and stiffness matrices.', 'Libraries (SciPy `lu_factor`) expose exactly this.'],
    app: ['Sweeping source voltages', 'A test engineer evaluates a 3-mesh network for 100 supply voltages: factor once ($\\sim n^3$), then 100 cheap solves ($\\sim n^2$ each).'],
    method: ['Doolittle: $l_{ii}=1$; compute row $i$ of $U$, then column $i$ of $L$.', '$u_{ik}=a_{ik}-\\sum_{j<i}l_{ij}u_{jk}$.', '$l_{ki}=\\big(a_{ki}-\\sum_{j<i}l_{kj}u_{ji}\\big)/u_{ii}$.', 'Forward substitution $L\\mathbf d=\\mathbf b$.', 'Back substitution $U\\mathbf x=\\mathbf d$.'],
    ex: ['two', 'chapra', 'spd3'],
    prob: (p) => ({ t: `Solve with ${{ doolittle: 'Doolittle LU', crout: 'Crout LU', cholesky: 'Cholesky' }[p.method || 'doolittle']} decomposition:`, m: sysTex(p.A, p.b) }),
    walk(p) {
      const m = p.method || 'doolittle'; const R = m === 'cholesky' ? N.cholesky(p.A) : m === 'crout' ? N.luCrout(p.A) : N.luDoolittle(p.A);
      if (!R) return [st('Answer: the matrix is not symmetric positive definite — Cholesky fails. Use Doolittle.')];
      const d = N.forwardSub(R.L, p.b), x = N.backSub(R.U, d);
      return [st('Factor $A$ into triangular matrices:', `L=${texM(R.L, 5)}`), st('', `U=${texM(R.U, 5)}`), st('Forward substitution $L\\mathbf d=\\mathbf b$:', `\\mathbf d=${texV(d, 7)}`), st('Back substitution $U\\mathbf x=\\mathbf d$:', `\\mathbf x=${texV(x, 7)}`), st(`Answer: $\\mathbf x=(${x.map((v) => F(v, 7)).join(',\\ ')})$`)];
    },
    seat: { preset: 'spd3', params: { method: 'cholesky', A: [[4, 2, -2], [2, 10, 1], [-2, 1, 6]], b: [2, 25, 18] }, title: 'Cholesky by hand', ask: 'Factor the symmetric matrix as $LL^T$ and solve. First compute $l_{11}=\\sqrt{a_{11}}$.' },
    hint: '$l_{11}=\\sqrt4=2$, $l_{21}=2/2=1$, $l_{31}=-2/2=-1$, $l_{22}=\\sqrt{10-1^2}=3$, $l_{32}=(1-(-1)(1))/3=0.6667$.',
  };

})();
