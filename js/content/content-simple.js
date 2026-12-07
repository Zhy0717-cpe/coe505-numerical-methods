/* Simplified teaching layer + step-by-step animation narration.
 * Loaded after content-a/b/c and overrides their wording with plain language.
 * narrate(params, k, total) explains frame k of the topic's animation. */
(function () {
  const NM = window.NM, N = NM.N, F = (v, d = 6) => NM.fmt(v, d), T = (e) => NM.F.toTex(e);
  const C = NM.content;
  const up = (id, o) => { if (C[id]) Object.assign(C[id], o); };
  const memo = (fn) => { let key, val; return (...a) => { const k = JSON.stringify(a); if (k !== key) { key = k; val = fn(...a); } return val; }; };
  const stat = (fn) => Object.assign(fn, { static: true });
  const parse = (s) => String(s).split(/[,\s]+/).map(Number).filter(isFinite);
  const vec = (v, d = 4) => '(' + v.map((x) => F(x, d)).join(',\\ ') + ')';

  // ===================================================================== WEEK 1
  up('taylor', {
    tag: 'When we stop a long calculation early, the part we leave out is the error.',
    easy: ['Sharing a pizza', 'You eat **half** a pizza. Then you eat half of what is left (¼). Then half again (⅛). If you could keep going **forever**, you would finish the whole pizza. But you stop after 3 bites, so you ate only ⅞. The ⅛ you did not eat is the **truncation error**: the part left out because you stopped early.', '\\frac12+\\frac14+\\frac18=\\frac78,\\qquad\\text{left out}=1-\\frac78=\\frac18'],
    what: 'Some answers need a sum that goes on **forever**. A computer cannot add forever, so it **stops** after a few terms. The answer is then a little off. That missing piece is the **truncation error**. More terms → smaller error.',
    formula: '\\text{true value}=\\text{our answer}+\\text{truncation error}\\qquad e=1+1+\\frac12+\\frac16+\\frac1{24}+\\dots\\approx2.708\\ \\ (\\text{5 terms}),\\quad\\text{error}\\approx0.010',
    why: ['Your calculator finds $e^x$, $\\sin x$ and $\\sqrt{x}$ by adding a few terms and **stopping**, so every answer has a tiny truncation error.', 'Knowing the error tells us **when to stop**: keep adding terms until the next one is too small to matter.'],
    app: ['Your phone calculator', 'When you press $\\sin$ or $e^x$, the chip adds only a handful of terms and stops. It is fast, and accurate to every digit on the screen. The error is still there, just too small to see.'],
    method: ['Write the first term (the value at the start point).', 'Add the next term.', 'See how much the answer changed ($\\varepsilon_a$).', 'Stop when the change is smaller than the target ($\\varepsilon_s$).'],
    narrate(p, k) {
      const { rows, tv } = NM.w01.taylorRows(p); const r = rows[Math.min(k, rows.length - 1)];
      if (k === 0) return { h: 'Start with one term', t: `Our first guess is only the starting value: $P_0=${F(r.sum, 6)}$. The red line is flat, so it is a poor match for the blue curve. The true answer is $${F(tv, 6)}$.` };
      return { h: `Add term number ${k}`, t: `We add $${F(r.term, 6)}$. New guess: $P_{${k}}=${F(r.sum, 8)}$. The red curve now follows the blue curve over a wider range.${r.stop ? ' The change is now tiny, so the answer is **good enough — stop**.' : ''}`, m: `\\text{error}=${F(r.et, 4)}\\%` };
    },
  });
  up('float', {
    watchProb: { t: 'Drop **₱0.10** into a jar **ten times**. Is the total exactly **₱1.00** inside the computer?' },
    tag: 'A computer keeps only so many digits, so most numbers get rounded a little.',
    easy: ['1 ÷ 3 on a calculator', 'Type 1 ÷ 3: the screen shows 0.3333333 and stops, because it has no room for the rest. Now press × 3: you get **0.9999999**, not 1! The calculator rounded, and the small mistake stayed. A computer does the same thing with every number.'],
    what: 'A computer stores numbers with a fixed number of digits (bits). Numbers that do not fit are **rounded**. This small mistake is called **round-off error**.',
    formula: '0.1_{10}=0.000110011001100\\ldots_2\\ (\\text{never ends})',
    why: ['Tiny rounding errors can add up in long calculations.', 'Small chips use fewer digits (about 7), so the errors are bigger.'],
    app: ['A clock that drifts', 'A data logger that adds 0.1 s every sample slowly drifts away from the real time. Counting whole ticks instead fixes it.'],
    method: ['Write the sign (+ or −).', 'Turn the whole-number part into binary.', 'Turn the fraction into binary by doubling it again and again.', 'Keep only the allowed number of bits; the rest is the rounding error.'],
    ex: ['p2', 'p3', 'p1'],
    narrate(p, k) {
      let t = 0; for (let i = 1; i <= k; i++) t += 0.1; const exact = k === 10 ? '1' : String(k / 10), got = String(t);
      if (k === 0) return { h: 'Ten 10-centavo coins', t: 'We drop ₱0.10 into a jar, **ten times**. Anyone can tell the total should be exactly **₱1.00**. Let us see what the computer gets.' };
      if (k === 10) return { h: 'Coin 10: the total is NOT 1!', t: `The computer says **${got}**. It is off by a tiny $0.0000000000000001$. If a program checks "is the total equal to 1?", the answer is **NO**. That tiny mistake is **round-off error**.` };
      if (got === exact) return { h: `Coin ${k}: total ₱${(k / 10).toFixed(2)}`, t: k > 3 ? `It looks correct again: $${got}$. The small errors happened to **cancel out** this time, but they are still hiding inside.` : `The computer shows $${got}$, exactly what we expect. So far, so good.` };
      return { h: `Coin ${k}: a strange extra piece!`, t: `We expect $${exact}$ but the computer stores **${got}**. Why? The computer saves numbers in **binary** (0s and 1s), and $0.1$ cannot be written exactly in binary — just like $1/3=0.3333\\ldots$ never ends in decimal. So every $0.1$ is a tiny bit off, and the leftovers add up (red digits).` };
    },
  });
  up('errprop', {
    tag: 'A small mistake in a measurement becomes a mistake in the answer. How big?',
    easy: ['A shaky ruler', 'If your ruler is off by 1 mm, a square\u2019s area computed from it is off too. How much? It depends on how fast the area changes with the side length.'],
    what: 'If an input has some error, the answer has error too. The **slope** (derivative) tells us how much the error grows.',
    formula: '\\Delta f\\approx|f\'(x)|\\,\\Delta x',
    why: ['Every measurement has a tolerance (±).', 'It tells us if the result can be trusted.'],
    app: ['Resistor power rating', 'With V = 12 ± 0.1 V and R = 100 ± 1 Ω, is $P=V^2/R$ safely under a 2 W rating?'],
    method: ['Compute the answer with the measured values.', 'Find how fast the answer changes with each input (the slope).', 'Multiply each slope by that input\u2019s error.', 'Add them up: that is the error of the answer.'],
    narrate: stat((p) => {
      const f = NM.F.compile(p.f, ['x', 'y']); const hx = 1e-6 * (1 + Math.abs(p.x)), hy = 1e-6 * (1 + Math.abs(p.y));
      const v = f(p.x, p.y), dx = (f(p.x + hx, p.y) - f(p.x - hx, p.y)) / (2 * hx), dy = (f(p.x, p.y + hy) - f(p.x, p.y - hy)) / (2 * hy); const df = Math.abs(dx) * p.dx + Math.abs(dy) * p.dy;
      return { h: 'Follow the error through the formula', t: `The orange strip is the uncertainty in x ($\\pm${p.dx}$). The curve turns it into uncertainty in the answer (green strip). **A steeper curve makes a bigger output error.** Here the answer is $${F(v, 5)}\\pm${F(df, 3)}$.` };
    }),
  });

  // ===================================================================== WEEK 2
  const incRows = memo((p) => N.incSearch(NM.F.compile(p.f), p.xmin, p.xmax, p.dx));
  up('incsearch', {
    easy: ['Crossing a river', 'Walk along a river bank. If you were on the left side before and now you are on the right side, you must have crossed the river somewhere in between. A sign change (− to +) works the same way: the curve crossed zero.'],
    what: 'Check the function at evenly spaced points. Where the sign changes from + to − (or − to +), there is a **root** in between.',
    formula: 'f(x_i)\\cdot f(x_{i+1})<0\\Rightarrow\\text{a root is between them}',
    why: ['It finds **where to look** for roots.', 'It is the first step before bisection.'],
    app: ['Diode voltage', 'To find the voltage across a diode in a circuit, scan from 0.3 V to 0.85 V and look for the sign change.'],
    method: ['Choose a start, an end and a step size Δx.', 'Compute f at each point.', 'Look for a sign change between neighbours.', 'Each sign change marks a root.'],
    narrate(p, k) {
      const rows = incRows(p);
      if (k === 0) return { h: 'Walk along x', t: `We check $f(x)$ every $\\Delta x=${p.dx}$, starting at $x=${p.xmin}$. We only care about the **sign** (+ or −).` };
      if (k >= rows.length) { const n = rows.filter((q) => q.change).length; return { h: 'Done', t: n ? `We found **${n}** place(s) where the sign flips. Each one hides a root.` : 'No sign flips at all. Either there is no root, or Δx is too big and we jumped over it.' }; }
      const r = rows[k - 1];
      return r.change ? { h: `Between $${F(r.x1, 4)}$ and $${F(r.x2, 4)}$: the sign flips!`, t: `$f$ goes from $${F(r.f1, 3)}$ to $${F(r.f2, 3)}$. To change sign, the curve must cross zero, so **a root is inside** (green strip).` }
        : { h: `Between $${F(r.x1, 4)}$ and $${F(r.x2, 4)}$: same sign`, t: `$f$ goes from $${F(r.f1, 3)}$ to $${F(r.f2, 3)}$. No sign change here, so we move one step to the right.` };
    },
  });
  const brRows = memo((p) => N.bracket(NM.F.compile(p.f), p.a, p.b, { method: p.method, tol: p.tol, maxIt: p.maxIt }));
  up('bisect', {
    tag: 'Trap the root, then cut the interval in half again and again.',
    easy: ['Guess my number', 'I think of a number from 1 to 100. You guess 50. I say "higher". You guess 75. "Lower". You guess 62… Each guess cuts the range in **half**. In 7 guesses you always win. That is bisection.'],
    what: 'Start with an interval where the sign changes. Cut it in half, keep the half that still has the sign change, and repeat. The interval gets smaller and smaller around the root.',
    formula: 'x_r=\\frac{x_l+x_u}{2}',
    why: ['It **always works** if the first interval has a sign change.', 'You can predict how many steps you need.'],
    app: ['Diode voltage in a circuit', 'Bisection finds the diode voltage (≈ 0.574 V) to the nearest millivolt in about 9 steps, with no calculus needed.'],
    method: ['Check that $f(x_l)$ and $f(x_u)$ have opposite signs.', 'Find the middle: $x_r=(x_l+x_u)/2$.', 'Keep the half where the sign still changes.', 'Repeat until the interval is small enough.'],
    narrate: bracketNarrate,
  });
  function bracketNarrate(p, k) {
      const f = NM.F.compile(p.f); if (f(p.a) * f(p.b) >= 0) return { h: 'No sign change', t: 'f has the same sign at both ends, so we cannot be sure a root is inside. Choose a different interval.' };
      const rows = brRows(p); const r = rows[Math.min(k, rows.length - 1)]; const done = k >= rows.length - 1;
      const how = p.method === 'bisection' ? `Cut it in half: $x_r=\\frac{${F(r.a, 5)}+${F(r.b, 5)}}{2}=${F(r.xr, 6)}$.` : `Draw a straight line between the two ends (dashed). It crosses zero at $x_r=${F(r.xr, 6)}$.`;
      const side = r.test < 0 ? `$f(x_r)=${F(r.fr, 3)}$ has the **opposite** sign of the left end, so the root is in the **left** part.` : `$f(x_r)=${F(r.fr, 3)}$ has the **same** sign as the left end, so the root is in the **right** part.`;
      return { h: `Round ${r.i}: the root is between $${F(r.a, 5)}$ and $${F(r.b, 5)}$`, t: how + ' ' + (done ? `The interval is now tiny. **Root ≈ ${F(r.xr, 7)}**.` : side) };
  }
  up('falsepos', {
    narrate: bracketNarrate,
    easy: ['Charging your phone', 'At 1:00 PM your phone is at **20%**. At 3:00 PM it is at **80%**. When was it at **30%**? You would not guess the middle (2:00 PM). 30% is much closer to 20%, so you draw a straight line and guess about **1:20 PM**. False position guesses with a straight line instead of the middle.'],
    what: 'Start with an interval where the sign changes, just like bisection. But instead of cutting in the middle, draw a **straight line** between the two end points. Where that line crosses zero is the new guess. Keep the part where the sign still changes, and repeat.',
    formula: 'x_r=x_u-\\frac{f(x_u)(x_l-x_u)}{f(x_l)-f(x_u)}',
    why: ['It uses **how big** $f$ is at each end, not just the sign, so it is usually **faster** than bisection.', 'But one end can get **stuck** and make it slow. The **modified** version fixes that.'],
    app: ['Reading a temperature sensor', 'A microcontroller must find the temperature that matches a sensor reading. False position jumps close to the answer in a few steps, using the size of the error at each end.'],
    method: ['Check that $f(x_l)$ and $f(x_u)$ have opposite signs.', 'Draw a line between the ends: $x_r=x_u-\\frac{f(x_u)(x_l-x_u)}{f(x_l)-f(x_u)}$.', 'Keep the part where the sign still changes.', 'Repeat until the guess stops changing ($\\varepsilon_a<\\varepsilon_s$).'],
  });

  // ===================================================================== WEEK 3
  const openRows = memo((p) => {
    const f = NM.F.compile(p.f), g = NM.F.compile(p.g); const df = p.dfMode === 'numeric' || !p.df ? (x) => N.dnum(f, x) : NM.F.compile(p.df); const o = { tol: p.tol, maxIt: p.maxIt };
    return p.method === 'fixedpoint' ? N.fixedPoint(g, p.x0, o) : p.method === 'newton' ? N.newton(f, df, p.x0, { ...o, m: p.m }) : p.method === 'secant' ? N.secant(f, p.x0, p.x1, o) : N.modSecant(f, p.x0, p.delta, o);
  });
  up('newton', {
    tag: 'Follow the tangent line down to zero — very fast from a good guess.',
    easy: ['Sliding down a hill', 'You are on a slope in the fog. You look at how steep the ground is under your feet and slide straight down along that slope to the ground level. Then you look again and repeat. That is Newton\u2019s method: follow the slope to zero.'],
    what: 'Start with one guess. Draw the **tangent line** there and see where it hits zero. That point is the next guess. It usually gets very close in just a few steps.',
    formula: "x_{new}=x-\\frac{f(x)}{f'(x)}",
    why: ['It is **very fast**: the number of correct digits roughly doubles each step.', 'But it can fail if the start is bad. You must check!'],
    app: ['Circuit simulators', 'Programs like SPICE use Newton\u2019s method many times every microsecond of a simulation to solve diode and transistor equations.'],
    method: ['Pick a starting guess $x_0$.', 'Compute $f(x)$ and the slope $f\'(x)$.', 'New guess: $x-f(x)/f\'(x)$.', 'Repeat until the guess stops changing.'],
    ex: ['sqrt2', 'chapra', 'diverge'],
    narrate: openNarrate,
  });
  function openNarrate(p, k) {
      const rows = openRows(p); if (!rows.length) return { t: 'No iterations.' };
      const r = rows[Math.min(k, rows.length - 1)]; const last = k >= rows.length - 1; const L = rows[rows.length - 1]; const ok = isFinite(L.xn) && L.ea < p.tol;
      let h = '', t = '';
      if (p.method === 'newton') { h = `Round ${r.i}: we are at $x=${F(r.x, 6)}$`; t = `Draw the tangent line (red) here. Follow it down to the x-axis: $x_{new}=${F(r.x, 5)}-\\frac{${F(r.fx, 4)}}{${F(r.dfx, 4)}}=${F(r.xn, 7)}$.`; }
      else if (p.method === 'fixedpoint') { h = `Round ${r.i}: put x into g`; t = `$g(${F(r.x, 5)})=${F(r.xn, 7)}$ becomes the new x. In the picture: go up to the curve, then across to the diagonal line.`; }
      else { h = `Round ${r.i}`; t = `Draw a straight line through the last two points (red). Where it crosses the x-axis is the next guess: $${F(r.xn, 7)}$.`; }
      if (last) t += ok ? ` The guess stopped changing: **root ≈ ${F(L.xn, 8)}**.` : ' The guesses are running away or going in circles: **the method failed here**. Try a different starting point.';
      return { h, t };
  }
  up('fixedpt', {
    tag: 'Plug the answer back in again and again until it stops changing.',
    easy: ['Pressing cos again and again', 'Set your calculator to radians. Type any number and press **cos**. Press **cos** again, and again, and again… After a while the screen stops changing at **0.739085**. That number solves $x=\\cos x$. Plugging the answer back in until it settles is fixed-point iteration.'],
    what: 'Rewrite $f(x)=0$ as $x=g(x)$. Start with a guess, put it into $g$, and use the answer as the next guess. If the guesses settle down, that number is the root.',
    formula: 'x_{i+1}=g(x_i)',
    why: ['It is the **simplest** method: just plug in again and again.', 'It only works if $|g\'(x)|<1$ near the root. Otherwise the guesses run away.'],
    app: ['Diode circuit', 'Rewrite the diode equation as $V=g(V)$ and plug in repeatedly. It settles on the diode\u2019s operating voltage.'],
    method: ['Rewrite $f(x)=0$ as $x=g(x)$.', 'Pick a starting guess $x_0$.', 'Compute the next guess: $x_{new}=g(x)$.', 'Repeat until the guess stops changing.', 'If the guesses grow, try a different $g$.'],
    narrate: openNarrate,
  });
  up('secant', {
    tag: 'Like Newton, but uses a line through the last two guesses — no derivative needed.',
    easy: ['Two points make a line', 'You want to know where a ramp meets the floor, but you cannot measure how steep it is at one spot. So you mark **two spots** on the ramp, draw a straight line through them, and follow that line down to the floor. That is your next guess. The secant method does exactly this.'],
    what: 'Like Newton, but we do not need the derivative. Take the **last two guesses**, draw a straight line through them, and see where it crosses zero. That point is the next guess.',
    formula: 'x_{i+1}=x_i-\\frac{f(x_i)(x_{i-1}-x_i)}{f(x_{i-1})-f(x_i)}',
    why: ['**No derivative needed**, which helps when $f\'(x)$ is hard to find.', 'It is almost as fast as Newton.'],
    app: ['Formulas from measured data', 'When $f$ comes from a lookup table or a measurement, there is no derivative to write down. The secant method only needs function values.'],
    method: ['Pick two starting guesses $x_0$ and $x_1$.', 'Draw a line through $(x_0,f(x_0))$ and $(x_1,f(x_1))$.', 'Where the line hits zero is the next guess.', 'Drop the oldest point and repeat.'],
    narrate: openNarrate,
  });
  // ===================================================================== WEEK 4
  up('matalg', {
    easy: ['Two prices, two receipts', '2 burgers + 1 drink = ₱150 and 1 burger + 3 drinks = ₱150. What does each cost? That is a system of 2 equations. Matrices are just a neat way to write and solve it.'],
    what: 'Write the equations as a table of numbers (a matrix). If its **determinant** is not zero, there is exactly one answer. Cramer\u2019s rule gives each unknown as a ratio of two determinants.',
    formula: 'x_i=\\frac{\\det A_i}{\\det A}',
    why: ['Circuits give systems of equations directly (KVL, KCL).', 'The determinant tells us if an answer exists.'],
    app: ['Loop currents in a circuit', 'Three loops → three equations → Cramer\u2019s rule gives the three currents.'],
    method: ['Write the matrix A and the right side b.', 'Compute D = det A.', 'Replace column i with b and compute its determinant.', 'Divide by D to get $x_i$.'],
    narrate(p, k) {
      const D = N.det(p.A);
      if (k === 0) return { h: 'First: the determinant D', t: `$D=\\det A=${F(D, 6)}$. If D were 0, there would be no single answer. It is not 0, so we continue.` };
      const i = k - 1; const Ai = p.A.map((r, q) => r.map((v, j) => (j === i ? p.b[q] : v))); const d = N.det(Ai);
      return { h: `Find $x_${i + 1}$`, t: `Replace column ${i + 1} with the right-side numbers (green). Its determinant is $${F(d, 6)}$. So $x_${i + 1}=\\frac{${F(d, 5)}}{${F(D, 5)}}=${F(d / D, 6)}$.` };
    },
  });
  const gSteps = memo((p) => N.gaussSteps(p.A, p.b, { pivot: p.pivot, jordan: p.jordan }));
  up('gauss', {
    easy: ['Eliminate one unknown at a time', 'From $x+y=3$ and $x-y=1$: subtract the equations to get $2y=2$, so $y=1$, then $x=2$. Gaussian elimination does exactly this, in an organized way, for any size.'],
    what: 'Use row operations to create zeros below the diagonal. Then the last equation has only one unknown. Solve it, then go up row by row.',
    formula: '\\text{row}_i\\leftarrow\\text{row}_i-m\\cdot\\text{row}_k',
    why: ['It is how computers solve linear systems.', 'Swapping rows (pivoting) avoids dividing by zero.'],
    app: ['Node voltages', 'A sensor bridge circuit gives 3–5 equations; elimination solves them in one go.'],
    method: ['Write the numbers as a table [A | b].', 'Use the top row to make zeros below it.', 'Move to the next column and repeat.', 'Solve from the bottom row up.'],
    narrate(p, k) {
      const steps = gSteps(p); const s = steps[Math.min(k, steps.length - 1)];
      if (k === 0) return { h: 'Write the system as a table', t: 'Each row is one equation; the last column holds the right side. **Goal:** zeros below the diagonal, so the last row has only one unknown.' };
      if (s.fail) return { h: 'Stuck: zero pivot', t: 'There is a 0 where we need to divide. Turn on row swapping (pivoting) to fix it.' };
      if (s.swap) return { h: 'Swap two rows', t: 'Put the row with the **biggest number** in this column on top. Dividing by a big number keeps rounding errors small.' };
      if (s.back !== undefined) return { h: 'Solve from the bottom up', t: `The bottom row has only one unknown left. Solve it, then plug it into the row above: $x_${s.back + 1}=${F(s.x[s.back], 6)}$.` };
      if (/^Normalize/.test(s.desc)) return { h: 'Make the pivot 1', t: 'Divide the whole row by its pivot number so the pivot becomes 1.' };
      if (s.factor !== undefined) return { h: `Make a zero in row ${s.row + 1}`, t: `Subtract $${F(s.factor, 4)}\\times$ row ${s.k + 1} from row ${s.row + 1}. The yellow row now has a **0** under the pivot.` };
      return { t: s.desc };
    },
  });
  up('lu', {
    easy: ['Do the hard work once', 'If you solve the same circuit with 100 different battery voltages, you do not want to redo all the elimination 100 times. LU saves the elimination work so each new voltage is quick.'],
    what: 'Split A into two triangle-shaped matrices, A = L·U. Then solving is two easy steps: top-down with L, then bottom-up with U.',
    formula: 'A=LU,\\quad L\\mathbf d=\\mathbf b,\\quad U\\mathbf x=\\mathbf d',
    why: ['Fast when the same matrix is solved many times.', 'Libraries like SciPy use it internally.'],
    app: ['Testing a circuit at many voltages', 'Factor the circuit matrix once, then solve quickly for each test voltage.'],
    method: ['Fill U row by row and L column by column.', 'Solve L d = b from the top down.', 'Solve U x = d from the bottom up.'],
    narrate(p, k) {
      const steps = NM.w04.luSteps(p.A, p.method || 'doolittle');
      if (k === 0) return { h: 'Split A into two triangles', t: 'L has zeros **above** the diagonal; U has zeros **below** it. We fill them one entry at a time (yellow).' };
      if (k < steps.length) { const s = steps[k]; const nm = s.desc.replace(/^([lu])(\d)(\d)$/, (m, a, i, j) => `$${a}_{${i}${j}}$`); return { h: `Compute ${nm}`, t: 'It uses entries that are already filled in.', m: s.tex }; }
      return k === steps.length ? { h: 'Forward substitution', t: 'Solve $L\\mathbf d=\\mathbf b$ from the top row down.' } : { h: 'Back substitution', t: 'Solve $U\\mathbf x=\\mathbf d$ from the bottom row up. **Done!**' };
    },
  });

  // ===================================================================== WEEK 6
  const iterHist = memo((p) => N.iterSolve(p.A, p.b, { method: p.method, w: p.w, tol: p.tol, maxIt: p.maxIt }));
  up('iter', {
    easy: ['Adjusting until it fits', 'Tuning a guitar: pluck, adjust a little, pluck again. Each round gets closer. Iterative methods do the same: guess, improve, repeat.'],
    what: 'Start with a guess (zeros). Solve each equation for its own unknown using the latest values. Repeat until the numbers stop changing.',
    formula: 'x_1=\\frac{b_1-a_{12}x_2-a_{13}x_3}{a_{11}}',
    why: ['Great for very large systems (thousands of unknowns).', 'Uses little memory — good for small devices.'],
    app: ['Heat map of a circuit board', 'A board split into 10 000 small squares gives 10 000 equations. Gauss–Seidel solves them easily.'],
    method: ['Make sure each diagonal number is big (diagonal dominance).', 'Start with all zeros.', 'Update each unknown from its own equation.', 'Repeat until the change is tiny.'],
    narrate(p, k) {
      const hist = iterHist(p); const h = hist[Math.min(k, hist.length - 1)]; const last = k >= hist.length - 1;
      if (k === 0) return { h: 'Start from zero', t: 'Our first guess is all zeros. The true answer is the circle in the picture.' };
      if (!isFinite(h.res) || h.res > 1e6) return { h: `Sweep ${k}`, t: 'The numbers are getting **bigger and bigger**: the method fails because the diagonal numbers are too small. Swap the rows and try again.' };
      return { h: `Sweep ${k}`, t: `Solve each equation for its own unknown, using the ${p.method === 'jacobi' ? 'values from the last sweep' : 'newest values right away'}. New guess: $${vec(h.x.slice(0, 4), 4)}$.` + (last ? ' The numbers stopped changing: **done!**' : ` Change: ${F(h.ea, 3)} %.`) };
    },
  });
  const powRows = memo((p) => N.powerMethod(p.A, Array(p.A.length).fill(1), { inverse: p.method === 'inverse', shift: p.method === 'inverse' ? p.shift : 0, tol: 1e-8, maxIt: 60 }));
  up('eig', {
    easy: ['Stretching without turning', 'Squeeze a rubber sheet. Most arrows drawn on it turn and stretch. A few special arrows only **stretch** without turning. Those are eigenvectors; how much they stretch is the eigenvalue.'],
    what: 'An eigenvector keeps its direction when multiplied by A; the eigenvalue is its stretch factor. The **power method** multiplies again and again until the vector points that way.',
    formula: 'A\\mathbf v=\\lambda\\mathbf v',
    why: ['They tell us if a system is stable or blows up.', 'They give the natural frequencies of vibrating parts.'],
    app: ['Is the drone stable?', 'If any eigenvalue of the drone\u2019s model has a positive real part, it will flip over.'],
    method: ['Start with $\\mathbf x=(1,1,\\dots)$.', 'Multiply: $\\mathbf y=A\\mathbf x$.', 'The biggest entry of y estimates λ.', 'Divide y by it and repeat.'],
    ex: ['sym2', 'shear', 'chapra'],
    narrate(p, k) {
      const rows = powRows(p); const r = rows[Math.min(k, rows.length - 1)]; const last = k >= rows.length - 1;
      return { h: `Round ${r.k}: multiply by A`, t: `$A\\mathbf x=${vec(r.y, 4)}$. Its biggest number, $${F(r.lam, 5)}$, is our estimate of λ. Divide by it and repeat — the arrow turns toward the special direction (green).` + (last ? ` **λ ≈ ${F(r.eig, 7)}**.` : '') };
    },
  });
  up('vib', {
    easy: ['Swings on a playground', 'Push a swing at just the right rhythm and it goes higher and higher. Every object has natural rhythms like that. Engineers must know them to avoid shaking things apart.'],
    what: 'A set of masses and springs has special ways of vibrating called **modes**. Each mode has its own natural frequency, found from an eigenvalue problem.',
    formula: '(K-\\omega^2M)\\mathbf v=0',
    why: ['Shaking at a natural frequency (resonance) can break hardware.', 'It shows eigenvalues as real, measurable things.'],
    app: ['Fan vs circuit board', 'A fan spinning at 50 Hz must not match the board\u2019s natural frequency, or the board will shake.'],
    method: ['Write the mass matrix M and spring matrix K.', 'Solve $\\det(K-\\omega^2M)=0$.', 'Each ω gives one mode; frequency $f=\\omega/2\\pi$.'],
    narrate: stat((p) => { const { modes } = NM.w06.vibSystem(p); return { h: 'Modes of vibration', t: `**Mode 1** (${F(modes[0].w / (2 * Math.PI), 4)} Hz): the slowest way to swing — masses move together. **Mode 2** (${F(modes[1].w / (2 * Math.PI), 4)} Hz): faster — masses move against each other. Click "Mode" buttons above the picture to compare.` }; }),
  });

  // ===================================================================== WEEK 7
  up('reg', {
    easy: ['Drawing the best straight line', 'Plot your test scores against hours studied. The dots do not lie on a perfect line, but you can still draw the line that is **closest to all of them**. That is linear regression.'],
    what: 'Find the line that makes the total of the squared errors as small as possible. That is why it is called **least squares**.',
    formula: 'y=a_0+a_1x',
    why: ['Real measurements are noisy.', 'It turns raw sensor readings into real units (calibration).'],
    app: ['Calibrating a temperature sensor', 'Fit a line to (temperature, voltage) points; the chip then converts any voltage into °C.'],
    method: ['Add up $x$, $y$, $x^2$ and $xy$.', 'Compute the slope $a_1$.', 'Compute the intercept $a_0=\\bar y-a_1\\bar x$.', 'Check the fit with $r^2$ (closer to 1 is better).'],
    ex: ['chapra', 'lm35', 'rc'],
    narrate(p, k) {
      const x = parse(p.xs), y = parse(p.ys); const n = Math.min(x.length, y.length); x.length = y.length = n;
      const fit = NM.w07.fitOf(p, x, y); const ybar = y.reduce((a, b) => a + b, 0) / n; const t = k / 20; const cur = (xx) => (1 - t) * ybar + t * fit.f(xx);
      const sse = y.reduce((a, v, i) => a + (v - cur(x[i])) ** 2, 0);
      if (k === 0) return { h: 'Start with a flat line', t: `The flat line sits at the average height, $\\bar y=${F(ybar, 4)}$. The dashed lines show how far each point is from the line (the errors). Total squared error: $${F(sse, 5)}$.` };
      if (k < 20) return { h: 'Tilt the line to fit better', t: `As the line turns, the errors shrink. Total squared error now: $${F(sse, 5)}$.` };
      return { h: 'Best fit!', t: `This line has the **smallest possible** total squared error ($${F(sse, 5)}$). $r^2=${F(fit.r2, 4)}$ — the closer to 1, the better.`, m: fit.tex };
    },
  });
  up('multireg', {
    easy: ['Two things affect the result', 'A phone\u2019s battery drain depends on screen brightness **and** how often Wi-Fi is on. Multiple regression measures how much each one matters.'],
    what: 'Fit $y=a_0+a_1x_1+a_2x_2$: the same least-squares idea, with more than one input.',
    formula: 'y=a_0+a_1x_1+a_2x_2',
    why: ['Most results depend on more than one cause.', 'Each coefficient shows how much its input matters.'],
    app: ['Battery life of a sensor node', 'Which saves more power: a slower CPU or less radio time? The coefficients tell you.'],
    method: ['Make a table with a column of 1s, $x_1$ and $x_2$.', 'Build the normal equations (sums of products).', 'Solve the 3×3 system.', 'Check $r^2$.'],
    narrate: stat(() => ({ h: 'Reading the picture', t: 'Each dot compares a **measured** value with the model\u2019s **prediction**. Dots on the dashed diagonal line are perfect predictions. The closer the dots hug the line, the better the model.' })),
  });
  up('interp', {
    easy: ['Reading between the lines of a table', 'A table gives the temperature at 1 pm and 2 pm. What was it at 1:30? Going halfway between the two is the simplest interpolation. Using more points gives a better curve.'],
    what: 'Draw a curve that passes **exactly** through every data point, then read off values in between.',
    formula: 'f_1(x)=f(x_0)+\\frac{f(x_1)-f(x_0)}{x_1-x_0}(x-x_0)',
    why: ['Datasheets give values only at some points.', 'Many other methods are built on it.'],
    app: ['Thermistor table', 'The datasheet lists resistance every 10 °C; interpolation gives it at 25 °C.'],
    method: ['Pick the points nearest to your x.', 'Use 2 points for a straight line.', 'Add a 3rd point for a curve (better).', 'Stop before the curve starts to wiggle.'],
    narrate(p, k) {
      const x = parse(p.xs), y = parse(p.ys); k = Math.min(k, Math.min(x.length, y.length) - 1); const Tt = N.divDiff(x, y); const est = N.newtonEval(x, Tt, p.xe, k); const tv = p.truef ? NM.F.compile(p.truef)(p.xe) : NaN;
      const base = k === 0 ? 'Use **1 point**: a flat line through it.' : k === 1 ? 'Use **2 points**: a straight line through them.' : k === 2 ? 'Use **3 points**: a curve (parabola) through all three.' : `Use **${k + 1} points**: a degree-${k} curve through all of them.`;
      return { h: `Using ${k + 1} point${k ? 's' : ''}`, t: `${base} The estimate at $x=${p.xe}$ is $${F(est, 6)}$.` + (isFinite(tv) ? ` True value: $${F(tv, 6)}$.` : '') + (k > 5 ? ' Too many points can make the curve **wiggle** between them.' : '') };
    },
  });
  up('spline', {
    easy: ['Bending a flexible ruler', 'Draftsmen used a bendy strip (a "spline") pinned at a few points to draw smooth curves. It bends gently between the pins — no wild wiggles.'],
    what: 'Instead of one big curve through all points, use a small curve between each pair of neighbouring points and join them **smoothly**.',
    formula: '\\text{one small cubic between each pair of points}',
    why: ['No wild wiggles like big polynomials.', 'Lookup tables in devices work this way.'],
    app: ['Screen brightness (gamma) curve', 'A display stores only 8 points and fills in the other 248 levels with a smooth spline.'],
    method: ['Sort the points.', 'Fit one small curve between each pair.', 'Make neighbouring pieces meet with the same slope.', 'To look up a value, find its piece and evaluate it.'],
    narrate(p, k) {
      const x = parse(p.xs).sort((a, b) => a - b); const n = x.length; k = Math.min(k, n - 2);
      const what = p.kind === 'linear' ? 'a straight line' : p.kind === 'quad' ? 'a small parabola' : 'a small smooth cubic curve';
      return { h: `Piece ${k + 1} of ${n - 1}`, t: `Between $x=${x[k]}$ and $x=${x[k + 1]}$ we draw ${what}.` + (p.kind === 'linear' ? ' Simple, but there is a sharp corner at each point.' : ' It meets the previous piece with the **same slope**, so there is no sharp corner.') };
    },
  });

  // ===================================================================== WEEK 8
  up('diff', {
    easy: ['Speed from two photos', 'A car is at 100 m at 10:00:00 and at 130 m one second later. Its speed is about (130 − 100)/1 = 30 m/s. That is a finite difference: change divided by step.'],
    what: 'Estimate the slope (derivative) from two nearby points: rise ÷ run. Using points on **both sides** (central difference) is more accurate.',
    formula: "f'(x)\\approx\\frac{f(x+h)-f(x-h)}{2h}",
    why: ['Sensors give numbers, not formulas.', 'Speed from position, current from voltage — all are derivatives.'],
    app: ['Capacitor current', 'An oscilloscope samples voltage; $i=C\\,\\Delta v/\\Delta t$ gives the current.'],
    method: ['Choose a small step h.', 'Compute f at $x+h$ and $x-h$.', 'Divide the difference by $2h$.', 'Halve h to check: the answer should settle.'],
    ex: ['exp', 'chapra', 'rc'],
    narrate(p, k) {
      const f = NM.F.compile(p.f); const h = p.h / 2 ** k; const D = N.fd[p.rule](f, p.x, h); const ex = p.df ? NM.F.compile(p.df)(p.x) : N.fd.central4(f, p.x, 1e-3); const et = Math.abs((ex - D) / ex) * 100;
      return { h: `Step size $h=${F(h, 4)}$`, t: `Take two points a distance h apart and find the slope of the line through them (red): $${F(D, 7)}$. The true slope (green line) is $${F(ex, 7)}$. Error: ${F(et, 3)} %.` + (k ? ' Halving h moved the points closer, so the red line is closer to the green one.' : '') };
    },
  });
  const qOK = (rule, n) => (rule === 'simp13' ? n % 2 === 0 : rule === 'simp38' ? n % 3 === 0 : true);
  up('quad', {
    easy: ['Area of a field with strips', 'To find the area of an odd-shaped field, cut it into thin strips, treat each strip as a rectangle, and add them up. Thinner strips give a better answer.'],
    what: 'Split the area under the curve into strips and add their areas. Trapezoids are better than rectangles; parabolas (Simpson) are even better.',
    formula: 'I\\approx\\frac h2\\big[f_0+2f_1+2f_2+\\dots+f_n\\big]',
    why: ['Many integrals have no formula answer.', 'Energy, charge and averages are all areas.'],
    app: ['Charge from current', 'The area under a current-vs-time graph is the charge delivered.'],
    method: ['Choose the number of strips n; width $h=(b-a)/n$.', 'Compute f at each strip edge.', 'Apply the weights (1, 2, 2, …, 1 for trapezoids).', 'Add up and multiply by $h/2$.'],
    ex: ['cubic', 'gauss', 'charge'],
    narrate(p, k) {
      const f = NM.F.compile(p.f); const ns = []; for (let n = 1; n <= 64 && ns.length < 24; n++) if (qOK(p.rule, n)) ns.push(n);
      const n = ns[Math.min(k, ns.length - 1)]; const I = N.quad(f, p.a, p.b, n, p.rule); const ex = p.exact !== '' && isFinite(Number(p.exact)) ? Number(p.exact) : N.quad(f, p.a, p.b, 20000, 'simp13');
      const shape = /ram/.test(p.rule) ? 'rectangles' : p.rule === 'trap' ? 'trapezoids' : 'curved (parabola) pieces';
      return { h: `${n} strip${n > 1 ? 's' : ''}`, t: `Cut the area into ${n} ${shape} (shaded) and add their areas: $I\\approx${F(I, 7)}$. Exact: $${F(ex, 7)}$. Error: ${F(Math.abs((ex - I) / ex) * 100, 3)} %.` + (k ? ' More strips → closer to the true area.' : '') };
    },
  });
  up('qdata', {
    easy: ['Distance from a speedometer log', 'If you note your speed every minute, you can estimate the distance: speed × time for each minute, added up. That is integrating data.'],
    what: 'Between each pair of samples, draw a trapezoid and find its area. Add them all up for the total.',
    formula: '\\text{area}=\\frac{(x_i-x_{i-1})(y_i+y_{i-1})}{2}',
    why: ['Sensors give tables of numbers, not formulas.', 'Energy meters and step counters work this way.'],
    app: ['Electricity bill', 'A smart plug measures power every 30 minutes; adding the trapezoids gives the energy in kWh.'],
    method: ['List the samples in order.', 'For each pair, compute the trapezoid area.', 'Keep a running total.', 'The last total is the answer.'],
    ex: ['vel', 'power', 'rms'],
    narrate(p, k) {
      const x = parse(p.xs), y0 = parse(p.ys); const yy = p.mode === 'rms' ? y0.map((v) => v * v) : y0; const cum = N.cumTrap(x, yy); k = Math.min(k, x.length - 1);
      if (k === 0) return { h: 'Start at the first sample', t: 'The running total starts at 0.' };
      return { h: `Add trapezoid ${k}`, t: `Between $${x[k - 1]}$ and $${x[k]}$ the trapezoid area is $${F(cum[k] - cum[k - 1], 5)}$. Running total: $${F(cum[k], 6)}$.` + (k === x.length - 1 ? (p.mode === 'rms' ? ` RMS $=\\sqrt{\\text{total}/T}=${F(Math.sqrt(cum[k] / (x[k] - x[0])), 5)}$.` : ` **Total ${p.qn} ≈ ${F(cum[k], 6)}**.`) : '') };
    },
  });
  up('romberg', {
    easy: ['Two rough answers make a good one', 'If one estimate is a bit too high and another a bit too high by a known pattern, you can combine them to cancel the mistake. Romberg does exactly that.'],
    what: 'Compute the trapezoid rule with 1, 2, 4, 8 strips, then combine neighbouring answers to cancel most of the error. Gauss–Legendre instead picks the **best spots** to sample.',
    formula: 'I_{better}=\\frac{4I_{fine}-I_{coarse}}{3}',
    why: ['Very accurate with few calculations.', 'It is how professional integration routines work.'],
    app: ['When each sample is expensive', 'If each point needs a long simulation, a 3-point Gauss rule beats 20 trapezoids.'],
    method: ['Trapezoid with 1, 2, 4, 8 strips.', 'Combine each pair: $(4\\cdot\\text{fine}-\\text{coarse})/3$.', 'Keep combining until the numbers agree.'],
    narrate(p, k) {
      const f = NM.F.compile(p.f); const R = N.romberg(f, p.a, p.b, p.levels); const cells = []; R.forEach((row, i) => row.forEach((_, j) => cells.push([i, j]))); const [i, j] = cells[Math.min(k, cells.length - 1)];
      return j === 0 ? { h: `Trapezoid rule with ${2 ** i} strip${i ? 's' : ''}`, t: `Answer: $${F(R[i][0], 9)}$. Each new row doubles the number of strips.` } : { h: 'Combine two answers', t: `Mixing the two estimates cancels most of their error: $${F(R[i][j], 10)}$. Each step to the right is more accurate.` };
    },
  });

  // ===================================================================== WEEK 10
  up('ltable', {
    easy: ['Translating to an easier language', 'Some problems are hard in English but easy in another language. The Laplace transform "translates" a hard calculus problem (in t) into an easy algebra problem (in s). Solve it there, then translate back.'],
    what: 'Each common signal $f(t)$ has a matching $F(s)$ in a table. With the table you never need to integrate by hand.',
    formula: '1\\to\\frac1s,\\quad e^{at}\\to\\frac1{s-a},\\quad \\sin\\omega t\\to\\frac{\\omega}{s^2+\\omega^2}',
    why: ['Circuits become algebra: R, $sL$ and $\\frac{1}{sC}$.', 'A switch closing later is just a factor $e^{-cs}$.'],
    app: ['A delayed switch', 'A relay that closes after 2 ms becomes $\\frac{V}{s}e^{-0.002s}$ — no piecewise math needed.'],
    method: ['Find the signal in the table.', 'If multiplied by $e^{at}$: replace s with $s-a$.', 'If delayed by c: multiply by $e^{-cs}$.', 'Add pieces together (linearity).'],
    ex: ['step', 'tn', 'esin'],
    narrate(p, k) {
      const E = NM.w10.TT[p.fn]; const roc = typeof E.roc === 'function' ? E.roc(p) : E.roc; const Tmax = Math.max(12, p.shift + 30 / Math.max(0.2, p.s - roc)); const Tk = (Tmax * k) / 40;
      const f = (t) => (t >= p.shift ? E.f(t - p.shift, p) : 0); const IT = Tk > 0 ? N.quad((t) => Math.exp(-p.s * t) * f(t), 0, Tk, 400, 'simp13') : 0; const Fs = Math.exp(-p.shift * p.s) * E.F(p.s, p);
      return { h: `Area from 0 to ${F(Tk, 3)}`, t: `Multiply $f(t)$ by $e^{-st}$ (the red curve, which dies out) and measure the shaded area: $${F(IT, 6)}$. As we go further, the area settles to the table value $F(${p.s})=${F(Fs, 6)}$.` + (p.s <= roc ? ' **But here s is too small: the red curve does not die out, so there is no answer.**' : '') };
    },
  });
  up('livp', {
    easy: ['Filling a bucket with a small hole', 'Pour water in steadily: the level rises fast, then slower, and settles where inflow = outflow. A capacitor charging through a resistor behaves exactly the same way.'],
    what: 'Transform the circuit equation, solve for $Y(s)$ with algebra, split it into simple fractions, and use the table to go back to time.',
    formula: 'v_C(t)=V\\left(1-e^{-t/RC}\\right)',
    why: ['Gives the exact answer to check computer simulations.', 'Tells us if a circuit rings (oscillates) or rises smoothly.'],
    app: ['RLC step response', 'Switch on a supply: does the voltage overshoot and ring? The poles of $Y(s)$ tell us before we build it.'],
    method: ['Transform each term (initial values appear automatically).', 'Solve for $Y(s)$.', 'Split into partial fractions.', 'Use the table to get $y(t)$.'],
    ex: ['rc', 'ic', 'rlc'],
    narrate(p, k) {
      const R = NM.w10.laplaceIVP(p); const tc = (p.tEnd * k) / 60; const y = R.y(tc);
      if (k === 0) return { h: 'The input switches on at t = 0', t: 'The blue curve is the **exact** answer from the Laplace transform. The red dots are a computer simulation (RK4). Watch them agree.' };
      const how = !p.a2 ? 'It rises quickly at first, then slower and slower toward its final value.' : R.zeta < 1 ? 'It **overshoots** and rings because the poles are complex (underdamped).' : 'It rises smoothly with **no overshoot** (over- or critically damped).';
      return { h: `t = ${F(tc, 3)}`, t: `$y=${F(y, 5)}$. ${how}` + (k === 60 ? ` Final value ≈ $${F(R.y(p.tEnd * 5), 5)}$.` : '') };
    },
  });
  const SIG = { step: 'IF(t>=0,1,0)', pulse: 'IF(AND(t>=0,t<=1),1,0)', exp: 'IF(t>=0,EXP(-t),0)', rc: 'IF(t>=0,EXP(-t/0.5)/0.5,0)', tri: 'IF(AND(t>=0,t<=2),1-ABS(t-1),0)', sin: 'IF(AND(t>=0,t<=2),SIN(PI()*t),0)' };
  up('conv', {
    easy: ['An echo in a hall', 'Clap once in a hall and you hear the clap plus a fading echo. Clap many times and every clap brings its own echo; you hear them all added together. That adding-up is convolution.'],
    what: 'The output of a circuit = the input mixed with the circuit\u2019s "echo" (impulse response): flip, slide, multiply, add up the overlap.',
    formula: 'y(t)=\\int_0^t f(\\tau)\\,g(t-\\tau)\\,d\\tau',
    why: ['It explains how any filter changes a signal.', 'It is the basis of digital filters.'],
    app: ['A pulse through an RC filter', 'A sharp logic pulse comes out rounded. Convolution shows exactly how.'],
    method: ['Flip g.', 'Slide it to position t.', 'Multiply with f and find the overlap area.', 'Repeat for each t.'],
    ex: ['step', 'pp', 'rc'],
    narrate(p, k) {
      const f = NM.F.compile(SIG[p.f], ['t']), g = NM.F.compile(SIG[p.g], ['t']); const t = -1 + (7 * k) / 120;
      const y = N.quad((tau) => f(tau) * g(t - tau), -0.5, Math.max(-0.5 + 1e-6, t + 0.5), 400, 'trap');
      return { h: `Slide to t = ${F(t, 3)}`, t: `Flip g and slide it to this spot (red). Multiply it by f (blue) and measure the overlap (green area): $y(t)=${F(y, 4)}$. Moving t step by step draws the output curve below.` };
    },
  });

  // ===================================================================== WEEK 11
  const odeSol = memo((p) => N.odeSolve(NM.F.compile(p.f, ['t', 'y']), p.t0, p.y0, p.h, Math.max(1, Math.round((p.tEnd - p.t0) / p.h)), p.method));
  up('ode1', {
    easy: ['Walking with a compass', 'You know where you are and which way to walk (the slope). Take a small step that way, check the direction again, step again. That is Euler\u2019s method for solving a differential equation.'],
    what: 'From the starting value, use the slope to take small steps forward in time. Euler uses one slope per step; RK4 averages four slopes and is much more accurate.',
    formula: 'y_{new}=y+h\\cdot\\text{slope}',
    why: ['Most real equations cannot be solved by hand.', 'Simulators and games do this all the time.'],
    app: ['Charging a capacitor', 'A battery charger estimates the capacitor voltage every millisecond by stepping forward in time.'],
    method: ['Start at $t_0$, $y_0$.', 'Compute the slope $f(t,y)$.', 'Step forward: $y\\leftarrow y+h\\cdot$slope, $t\\leftarrow t+h$.', 'Repeat to the end time.'],
    ex: ['cool', 'chapra', 'rc'],
    narrate(p, k) {
      const sol = odeSol(p); const ex = p.exact ? NM.F.compile(p.exact, ['t']) : null;
      if (k === 0) return { h: 'Start at the initial value', t: `At $t=${p.t0}$ we know $y=${p.y0}$. The short grey lines show the slope everywhere.` };
      const q = sol[Math.min(k, sol.length - 1)]; const K = q.k || [];
      const how = { euler: `Measure the slope here: $${F(K[0], 5)}$. Walk one step $h=${p.h}$ along it.`, heun: `Take two slopes (start: $${F(K[0], 4)}$, end: $${F(K[1], 4)}$), average them, then step.`, midpoint: `Use the slope in the middle of the step: $${F(K[1], 4)}$.`, rk4: `Measure the slope at 4 places (colored marks), average them, then take the step.` }[p.method];
      return { h: `Step ${k}: $t=${F(q.t, 4)}$`, t: `${how} New value: $y=${F(q.y, 6)}$.` + (ex ? ` Exact: $${F(ex(q.t), 6)}$.` : '') };
    },
  });
  up('odestab', {
    easy: ['Over-correcting while steering', 'If you jerk the steering wheel too hard to fix a small drift, you swing to the other side, then further back… and crash. A too-big time step does the same to a simulation.'],
    what: 'If the time step h is too big, the numerical answer swings and grows even when the real answer calmly shrinks. Euler needs $h<2/\\lambda$.',
    formula: 'y_{new}=(1-h\\lambda)\\,y',
    why: ['Explains why simulations sometimes "explode".', 'Helps choose a safe step size.'],
    app: ['Fast parts in a slow simulation', 'A tiny RC filter inside a motor simulation forces very small steps — or the simulation blows up.'],
    method: ['Find λ (how fast things decay).', 'Compute the multiplier $1-h\\lambda$.', 'If its size is under 1: stable. Over 1: unstable.'],
    narrate(p, k) {
      const r = 1 - p.h * p.lam;
      return { h: `Step ${k}`, t: `Each Euler step multiplies y by $1-h\\lambda=${F(r, 4)}$. ` + (Math.abs(r) < 1 ? (r < 0 ? 'It is negative, so y **flips sign** each step, but it still shrinks.' : 'It is between 0 and 1, so y shrinks smoothly like the real answer.') : '**It is bigger than 1 in size, so y grows every step: the simulation explodes**, even though the real answer decays.') + ` Euler: $${F(r ** k, 5)}$, real: $${F(Math.exp(-p.lam * k * p.h), 5)}$.` };
    },
  });

  // ===================================================================== WEEK 12
  const sysSol = memo((p) => { const f1 = NM.F.compile(p.f1, ['t', 'x', 'y']), f2 = NM.F.compile(p.f2, ['t', 'x', 'y']); return N.odeSolve((t, Y) => [f1(t, Y[0], Y[1]), f2(t, Y[0], Y[1])], 0, [p.x0, p.y0], p.h, Math.min(4000, Math.max(1, Math.round(p.tEnd / p.h))), p.method); });
  up('odesys', {
    easy: ['Position and speed together', 'A ball on a spring: its position changes because of its speed, and its speed changes because of its position (the spring pull). Two quantities, each depending on the other — a system.'],
    what: 'Turn a second-order equation into two first-order ones (position and speed), then step both forward together with RK4.',
    formula: "x'=v,\\qquad v'=\\frac{F-cv-kx}{m}",
    why: ['Circuits with L and C, motors and springs all work this way.', 'One program solves any size of system.'],
    app: ['DC motor start-up', 'Current and speed affect each other. The simulation shows the big current spike at start-up.'],
    method: ['Name the states (e.g. current and voltage).', 'Write a slope formula for each.', 'Step all states forward together.', 'Plot them against time.'],
    narrate(p, k) {
      const sol = sysSol(p); const frames = Math.min(160, sol.length); const cur = sol[Math.round((k / Math.max(1, frames - 1)) * (sol.length - 1))];
      return { h: `t = ${F(cur.t, 4)}`, t: `${p.xn} = $${F(cur.y[0], 4)}$, ${p.yn} = $${F(cur.y[1], 4)}$. Left: both values against time. Right: the dot draws ${p.xn} against ${p.yn}. **A spiral going inward means the motion is dying out.**` };
    },
  });
  up('bvp', {
    easy: ['Hitting a target with a ball', 'You know where you throw from and where the target is, but not the right angle. Throw once (too short), throw again (too far), then adjust between them. That is the shooting method.'],
    what: 'We know the value at **both ends**. Shooting: guess the starting slope and correct it. Finite differences: split the length into points and solve all of them together.',
    formula: '\\frac{y_{i-1}-2y_i+y_{i+1}}{\\Delta x^2}=Py_i+Q',
    why: ['Temperature along a heat sink, voltage along a cable.', 'Connects differential equations to linear systems.'],
    app: ['Heat-sink pin', 'The base is hot (85 °C) and the tip is cooler (30 °C). What is the temperature in between?'],
    method: ['Shooting: try two slopes, see where each lands.', 'Adjust the slope proportionally to hit the target.', 'Or: write one equation per grid point.', 'Solve the system.'],
    narrate(p, k) {
      const Fv = (x, Y) => [Y[1], p.P * Y[0] + p.Q]; const end = (z) => N.odeSolve(Fv, 0, [p.ya, z], p.L / 100, 100, 'rk4')[100].y[0];
      const e1 = end(p.z1), e2 = end(p.z2), z3 = p.z1 + ((p.z2 - p.z1) * (p.yb - e1)) / (e2 - e1);
      return [{ h: 'Shot 1', t: `Guess the starting slope $${p.z1}$. We land at $${F(e1, 4)}$ — the target is $${p.yb}$.` }, { h: 'Shot 2', t: `Try slope $${p.z2}$. We land at $${F(e2, 4)}$.` }, { h: 'Adjust and hit', t: `Pick the slope in between, in proportion: $${F(z3, 5)}$. Now we hit the target exactly.` }, { h: 'Another way: finite differences', t: `Split the length into ${p.n} inside points and write one equation for each. Solving them together gives the green dots — the same curve.` }][Math.min(k, 3)];
    },
  });
  up('heat', {
    easy: ['A hot spoon in soup', 'Put a metal spoon in hot soup: heat creeps along the spoon from the hot end to the cold end, and the temperatures even out. The heat equation describes this.'],
    what: 'Split the rod into points. Each time step, every point moves toward the **average of its neighbours**. Heat flows from hot to cold, and the curve flattens.',
    formula: 'T_{new}=r(T_{left}+T_{right})+(1-2r)\\,T,\\quad r\\le\\tfrac12',
    why: ['Chips and boards must not overheat.', 'Shows why the time step must be small enough.'],
    app: ['Hot spot on a circuit board', 'A trace heated by a current pulse cools as heat spreads to the cooler pads.'],
    method: ['Choose the points and the time step; compute r.', 'Check that $r\\le0.5$.', 'Update every inside point with the formula.', 'Repeat for each time step.'],
    narrate(p, k) {
      const run = NM.w12.heatRun(p);
      if (k === 0) return { h: 'Starting temperatures', t: `The ends are kept at ${p.TL}° and ${p.TR}°. The inside starts as shown by the dashed line.` };
      return { h: `Time step ${k}`, t: `Each point moves toward the average of its neighbours ($r=${F(run.r, 3)}$). Heat flows from hot to cold, so the curve gets flatter.` + (run.r > 0.5 ? ' **r is bigger than 0.5: each update overshoots, a zig-zag appears and grows — unstable!**' : '') };
    },
  });

  // ===================================================================== WEEK 13
  up('fseries', {
    easy: ['Music chords', 'A guitar note sounds rich because it is a mix of a main tone plus quieter higher tones. Any repeating signal — even a square wave — can be built by adding sine waves like that.'],
    what: 'Any repeating signal = an average value + sine and cosine waves at 1×, 2×, 3×… the base frequency. Adding more waves makes the copy closer to the original.',
    formula: 'f(t)=\\frac{a_0}2+\\sum_{n=1}^{\\infty}\\left(a_n\\cos n\\omega_0t+b_n\\sin n\\omega_0t\\right)',
    why: ['Digital clocks create interference at their harmonics.', 'It is the base of all signal processing (audio, radio).'],
    app: ['Square-wave clock', 'A 10 MHz clock also "contains" 30, 50, 70 MHz waves — these can disturb nearby radios.'],
    method: ['Find the period and the base frequency.', 'Compute the average value $a_0/2$.', 'Compute $a_n$ and $b_n$ with the formulas (or symmetry).', 'Add the waves together.'],
    narrate(p, k) {
      const Cf = NM.w13.coeffs(p.wave, p.T, p.A, p.duty, 60); const n = k + 1; const amp = Math.hypot(Cf.a[n], Cf.b[n]);
      if (k === 0) return { h: 'Start with one wave', t: `The first wave has the same rhythm as the signal, with size $${F(amp, 4)}$. It looks roughly right, but has no sharp corners.` };
      if (amp < 1e-6) return { h: `Wave number ${n}`, t: `For this signal, wave ${n} has size **0** (because of its symmetry), so nothing changes.` };
      return { h: `Add wave number ${n}`, t: `It wiggles ${n}× faster, with size $${F(amp, 4)}$ (green). The sum looks more like the target shape.` + (n > 5 && /square|saw|pulse/.test(p.wave) ? ' Notice the little **overshoot** near the jumps (about 9 %). It never fully disappears — the Gibbs effect.' : '') };
    },
  });
  const dftAmp = memo((p) => { const rand = N.seededRandom(3); const comps = [[p.f1, p.A1], [p.f2, p.A2], [p.f3, p.A3]].filter((c) => c[1]); const x = Array.from({ length: p.N }, (_, n) => p.dc + comps.reduce((a, [fq, A]) => a + A * Math.sin((2 * Math.PI * fq * n) / p.fs), 0) + p.noise * N.gaussNoise(rand)); const X = N.dft(x); return X[0].map((re, k) => ((k === 0 || k === p.N / 2 ? 1 : 2) * Math.hypot(re, X[1][k])) / p.N); });
  up('dft', {
    easy: ['Hearing the notes in a chord', 'Your ear can tell which notes are in a chord. The FFT does the same for any recorded signal: it lists which frequencies are inside and how strong each one is.'],
    what: 'Compare the samples with waves of every frequency. A strong match means that frequency is in the signal. The result is the **spectrum**.',
    formula: 'f_k=k\\cdot\\frac{f_s}{N},\\qquad f_{max}=\\frac{f_s}{2}',
    why: ['Find hum, noise or vibration frequencies.', 'Sample at least twice the highest frequency, or the result is wrong (aliasing).'],
    app: ['60 Hz hum in a heart monitor', 'The spectrum shows a spike at 60 Hz from the power lines, which a filter can remove.'],
    method: ['Choose the sampling rate $f_s$ (at least 2× the highest frequency).', 'Record N samples.', 'Run the FFT.', 'Read the peaks: they are the frequencies inside.'],
    narrate(p, k) {
      const a = dftAmp(p); const df = p.fs / p.N; const v = a[Math.min(k, a.length - 1)];
      return { h: `Check ${F(k * df, 4)} Hz`, t: `We compare the signal with a wave of ${F(k * df, 4)} Hz (orange). If the signal contains this frequency they "match" and the bar is tall. Size here: $${F(v, 3)}$.` + (v > 0.2 ? ' **Strong peak — this frequency is in the signal!**' : '') };
    },
  });

  // start every animation with the simplest method
  NM.weeks.forEach((w) => w.lessons.forEach((l) => { if (l.id === 'ode1') l.defaults.method = 'euler'; if (l.id === 'odesys') l.defaults.method = 'rk4'; }));
})();
