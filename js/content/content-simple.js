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

})();
