/* Presentation content — Weeks 10–13 (CLO 4)
 * Kept deliberately simple: whole-number examples, plain words, and method comparisons. */
(function () {
  const NM = window.NM, N = NM.N, F = (v, d = 6) => NM.fmt(v, d), T = (e) => NM.F.toTex(e);
  const st = (h, m) => ({ h, m });
  const C = (NM.content = NM.content || {});
  const W10 = () => NM.w10, W11 = () => NM.w11, W12 = () => NM.w12, W13 = () => NM.w13;
  const memo = (fn) => { let key, val; return (...a) => { const k = JSON.stringify(a); if (k !== key) { key = k; val = fn(...a); } return val; }; };
  const sgn = (v, d = 5) => (v < 0 ? `-${F(-v, d)}` : `+${F(v, d)}`);

  // ================================================================== WEEK 10 — Laplace table
  function ltWalk(p) {
    const w = W10(); const E = w.TT[p.fn] || w.TT.one; const c = p.shift || 0;
    const roc = w.rocOf(E, p); const Fs = Math.exp(-c * p.s) * E.F(p.s, p);
    const out = [st('Find the matching row in the table:', `${E.ft}\\ \\longrightarrow\\ ${E.Ft}`)];
    if (p.fn === 'esin') out.push(st('Start from the sine row with the numbers put in:', `\\sin ${w.co(p.w)}t\\ \\longrightarrow\\ \\frac{${F(p.w, 4)}}{s^2+${F(p.w * p.w, 4)}}`), st(`It is multiplied by $e^{${w.co(p.a)}t}$, so **shift rule 1**: replace every $s$ with $(${w.sa(p.a)})$:`, `F(s)=${E.Fn(p)}`));
    else if (p.fn === 'texp') out.push(st('Start from the row for $t$:', 't\\ \\longrightarrow\\ \\frac1{s^2}'), st(`It is multiplied by $e^{${w.co(p.a)}t}$, so **shift rule 1**: replace $s$ with $(${w.sa(p.a)})$:`, `F(s)=${E.Fn(p)}`));
    else out.push(st('Put in the numbers:', `F(s)=${E.Fn(p)}`));
    if (c) out.push(st(`The signal switches on at $t=${F(c, 4)}$, so **shift rule 2**: multiply by $e^{-${F(c, 4)}s}$:`, `F(s)=e^{-${F(c, 4)}s}\\cdot${E.Fn(p)}`));
    if (p.s <= roc) { out.push(st(`Answer: at $s=${F(p.s, 4)}$ there is **no answer** — the table only works for $s>${F(roc, 4)}$ (the area keeps growing).`)); return out; }
    const num = N.quad((t) => Math.exp(-p.s * t) * (t >= c ? E.f(t - c, p) : 0), 0, 60, 6000, 'simp13');
    out.push(st(`Evaluate at $s=${F(p.s, 4)}$:`, `F(${F(p.s, 4)})=${c ? `e^{-${F(c * p.s, 4)}}\\cdot` : ''}${E.at(p, F(p.s, 4))}=${F(Fs, 6)}`));
    out.push(st('Check with the computer — the area under $e^{-st}f(t)$:', `\\int_0^{\\infty}e^{-${F(p.s, 4)}t}f(t)\\,dt\\approx${F(num, 6)}`));
    out.push(st(`Answer: $F(s)=${c ? `e^{-${F(c, 4)}s}` : ''}${E.Fn(p)}$, and $F(${F(p.s, 4)})=${F(Fs, 6)}$.`));
    return out;
  }
  C.ltable = {
    tag: 'Turn calculus into algebra with a small table.',
    easy: ['A translation dictionary', 'Some sentences are hard in one language but easy in another. The Laplace transform translates a calculus problem in **t** into an algebra problem in **s**. A short table is the dictionary: find the signal, read off its partner.', '1\\to\\frac1s,\\qquad e^{at}\\to\\frac1{s-a},\\qquad \\sin\\omega t\\to\\frac{\\omega}{s^2+\\omega^2}'],
    what: 'Every common signal $f(t)$ has a partner $F(s)$ in the Laplace table. We do **not** integrate by hand — we look it up. Two shift rules cover the rest: a factor $e^{at}$ means "replace $s$ by $s-a$", and a switch-on delay $c$ means "multiply by $e^{-cs}$".',
    formula: 'F(s)=\\int_0^\\infty e^{-st}f(t)\\,dt,\\qquad e^{at}f(t)\\to F(s-a),\\qquad f(t-c)\\,u(t-c)\\to e^{-cs}F(s)',
    why: ['Circuit equations become algebra: $R$, $sL$ and $\\frac{1}{sC}$.', 'A switch that closes later is just a factor $e^{-cs}$ — no piecewise math.'],
    app: ['A delayed switch', 'A relay connects 12 V after 2 s. In the s-world the input is simply $\\frac{12}{s}e^{-2s}$.'],
    method: ['Find the signal in the table.', 'Put in the numbers ($a$, $\\omega$, $n$).', 'Multiplied by $e^{at}$? Replace $s$ with $s-a$.', 'Switched on at $t=c$? Multiply by $e^{-cs}$.', 'Evaluate at the given $s$ if asked.'],
    ex: ['exp', 'tn', 'esin'], solve: 'exp',
    prob: (p) => { const E = W10().TT[p.fn] || W10().TT.one; const c = p.shift || 0; return { t: `Use the Laplace table to find $F(s)$, then evaluate it at $s=${F(p.s, 4)}$:`, m: `f(t)=${c ? `\\big[${E.ftn(p).replace(/t/g, `(t-${F(c, 4)})`)}\\big]u(t-${F(c, 4)})` : E.ftn(p)}` }; },
    walk: ltWalk,
    narrate(p, k) {
      const E = W10().TT[p.fn] || W10().TT.one; const c = p.shift || 0; const roc = W10().rocOf(E, p); const Tmax = Math.max(12, c + 30 / Math.max(0.2, p.s - roc)); const Tk = (Tmax * k) / 40;
      const f = (t) => (t >= c ? E.f(t - c, p) : 0); const IT = Tk > 0 ? N.quad((t) => Math.exp(-p.s * t) * f(t), 0, Tk, 400, 'simp13') : 0; const Fs = Math.exp(-c * p.s) * E.F(p.s, p);
      return { h: `Area from 0 to ${F(Tk, 3)}`, t: `Multiply $f(t)$ by $e^{-st}$ (the red curve dies out) and measure the shaded area: $${F(IT, 5)}$. As we go further, the area settles to the table value $F(${F(p.s, 4)})=${F(Fs, 5)}$.` + (p.s <= roc ? ' **Here s is too small: the red curve does not die out, so there is no answer.**' : '') };
    },
    seat: { preset: 'sin', params: { fn: 'cos', w: 3, shift: 0, s: 4 }, title: 'Transform a cosine', ask: 'Use the table to find $\\mathcal L\\{\\cos 3t\\}$ and evaluate it at $s=4$.' },
    hint: '$\\cos\\omega t\\to\\frac{s}{s^2+\\omega^2}$, so $F(s)=\\frac{s}{s^2+9}$ and $F(4)=\\frac{4}{16+9}=\\frac4{25}=0.16$.',
  };

  // ================================================================== WEEK 10 — IVPs by Laplace
  function coverTex(R, k) {
    const pk = R.poles[k][0]; const others = R.poles.filter((_, j) => j !== k).map((z) => (Math.abs(z[0]) < 1e-9 ? `(${F(pk, 4)})` : `(${F(pk, 4)}${z[0] < 0 ? '+' : '-'}${F(Math.abs(z[0]), 4)})`));
    const top = N.polyEval(R.num, pk); const lead = Math.abs(R.lead - 1) < 1e-12 ? '' : F(R.lead, 4) + '\\cdot';
    return `\\text{at }s=${F(pk, 4)}:\\ \\ \\frac{${F(top, 5)}}{${lead}${others.join('') || '1'}}=${F(R.res[k][0], 5)}`;
  }
  C.livp = {
    tag: 'Solve RC and RLC circuit equations with algebra.',
    easy: ['Filling a bucket with a small hole', 'Pour water in steadily: the level rises fast, then slower, and settles where inflow = outflow. A capacitor charging through a resistor does exactly the same — and Laplace gives the exact curve in four short steps.', 'y(t)=2-2e^{-2t}'],
    what: 'Transform every term of the equation (the starting values come in automatically), solve for $Y(s)$ with algebra, **split it into simple fractions**, and read each fraction back from the table: $\\frac{A}{s+a}\\to Ae^{-at}$. The roots of the bottom (the **poles**) tell us if the answer rises smoothly or rings.',
    formula: "y'\\to sY-y(0),\\qquad y''\\to s^2Y-s\\,y(0)-y'(0),\\qquad \\frac{A}{s+a}\\to Ae^{-at}",
    why: ['It gives the exact answer, so we can check computer simulations (Week 11).', 'The poles predict ringing or overshoot before we build the circuit.'],
    app: ['Switching on an RC circuit', 'With $RC=0.5$ s and 10 V, $v\'+2v=20$ gives $v(t)=10-10e^{-2t}$: about 86 % charged after 1 s.'],
    method: ['Transform each term (use the rules above; a constant $K$ becomes $\\frac Ks$).', 'Solve for $Y(s)$ and factor the bottom.', 'Split into simple fractions: cover one factor and put its root into the rest (cover-up rule).', 'Use the table backwards: $\\frac{A}{s}\\to A$, $\\frac{A}{s+a}\\to Ae^{-at}$.', 'Check: $y(0)$ and the final value make sense.'],
    ex: ['first', 'free', 'step2'], solve: 'first',
    prob: (p) => ({ t: 'Solve with the Laplace transform (partial fractions):', m: `${W10().odeTex(p)},\\quad y(0)=${F(p.y0, 4)}${p.a2 ? `,\\ y'(0)=${F(p.v0, 4)}` : ''}` }),
    walk(p) {
      const w = W10(); const R = w.laplaceIVP(p); const out = [];
      const inTex = p.K === 0 ? '0' : p.input === 'impulse' ? F(p.K, 4) : `\\frac{${F(p.K, 4)}}{s}`;
      const lhs = (p.a2 ? `${p.a2 === 1 ? '' : F(p.a2, 4)}(s^2Y-${F(p.y0, 4)}s-${F(p.v0, 4)})+` : '') + `${p.a1 === 1 ? '' : F(p.a1, 4)}(sY-${F(p.y0, 4)})+${F(p.a0, 4)}Y`;
      out.push(st('Step 1 — transform every term:', `${lhs}=${inTex}`.replace(/-0s/g, '').replace(/-1s/g, '-s').replace(/-0\)/g, ')').replace(/\(sY\)/g, 'sY').replace(/\(s\^2Y\)/g, 's^2Y')));
      out.push(st('Step 2 — solve for $Y(s)$ and factor the bottom:', `Y(s)=\\frac{${w.polyTex(R.num)}}{${w.factTex(R)}}`));
      if (!R.complex) {
        const ks = R.poles.map((_, k) => k).filter((k) => Math.abs(R.res[k][0]) > 1e-12);
        out.push(st('Step 3 — split with the cover-up rule (cover one factor, put its root into the rest):', ks.map((k) => coverTex(R, k)).join('\\\\')));
      } else out.push(st('Step 3 — the bottom has complex roots, so the answer will ring:', R.poles.map((z, k) => `p_${k + 1}=${F(z[0], 4)}${z[1] < 0 ? '-' : '+'}${F(Math.abs(z[1]), 4)}j`).join(',\\ ')));
      out.push(st('So:', `Y(s)=${w.pfTex(R)}`));
      out.push(st('Step 4 — read each piece back from the table:', `y(t)=${w.yTex(R)}`));
      out.push(st('Check the start and the end:', `y(0)=${F(R.y(0), 5)},\\qquad y(\\infty)=${R.unstable ? '\\infty' : F(R.y(1e3), 5)}`));
      out.push(st(`Answer: $y(t)=${w.yTex(R)}$, so $y(1)=${F(R.y(1), 6)}$. Behaviour: ${w.kindOf(R)}.`));
      return out;
    },
    narrate(p, k) {
      const R = W10().laplaceIVP(p); const tc = (p.tEnd * k) / 60; const y = R.y(tc);
      if (k === 0) return { h: 'The input switches on at t = 0', t: 'The blue line is the **exact** answer from Laplace. The red dots are a computer simulation (RK4). Watch them agree.' };
      const how = R.unstable ? 'It keeps growing — a pole is on the right side.' : R.complex ? 'It **overshoots** and rings, because the poles are complex.' : 'It changes smoothly with **no ringing**, because all poles are real.';
      return { h: `t = ${F(tc, 3)}`, t: `$y=${F(y, 5)}$. ${how}` + (k === 60 && !R.unstable ? ` It settles near $${F(R.y(p.tEnd * 6), 5)}$.` : '') };
    },
    seat: { preset: 'step2', params: { a2: 1, a1: 4, a0: 3, K: 6, y0: 0, v0: 0, input: 'step', tEnd: 5 }, title: 'Solve y″ + 4y′ + 3y = 6', ask: 'Start at rest ($y(0)=0$, $y\'(0)=0$). Find $Y(s)$, split it into simple fractions, and write $y(t)$.' },
    hint: '$Y(s)=\\frac{6}{s(s+1)(s+3)}=\\frac2s-\\frac3{s+1}+\\frac1{s+3}$, so $y(t)=2-3e^{-t}+e^{-3t}$.',
  };

  // ================================================================== WEEK 10 — convolution
  const FS = { step: '\\frac1s', pulse: '\\frac{1-e^{-s}}{s}', exp: '\\frac1{s+1}', rc: '\\frac2{s+2}' };
  C.conv = {
    tag: 'Output = input mixed with the circuit’s echo.',
    easy: ['Echoes in a hall', 'Clap once in a hall and you hear the clap plus a fading echo. Clap many times and every clap brings its own echo; you hear them all added together. That adding-up is **convolution**.', '(f*g)(t)=\\int_0^t f(\\tau)\\,g(t-\\tau)\\,d\\tau'],
    what: 'A circuit’s output is its input convolved with its **impulse response** (its "echo" after a sudden kick $\\delta(t)$). To convolve: **flip** $g$, **slide** it to $t$, **multiply** by $f$ and **add up** the overlap area. In the s-world it is much easier: just multiply, $F(s)G(s)$.',
    formula: '(f*g)(t)=\\int_0^t f(\\tau)\\,g(t-\\tau)\\,d\\tau\\qquad\\Longleftrightarrow\\qquad F(s)\\cdot G(s)',
    why: ['It explains how any filter changes a signal.', 'Unit step $u(t)$ and impulse $\\delta(t)$ are the standard test signals.'],
    app: ['A pulse through an RC filter', 'A sharp 1-second logic pulse comes out with rounded edges. Convolution shows exactly how much.'],
    method: ['Flip $g$ and slide it to position $t$.', 'Multiply it by $f$.', 'The overlap area is $(f*g)(t)$.', 'Repeat for each $t$ — or multiply $F(s)G(s)$ and use the table.'],
    ex: ['ss', 'pp', 'step'], solve: 'pp',
    prob: (p) => { const S = W10().SIG; return { t: `Find $(f*g)(t)$ for f = ${S[p.f][0]} and g = ${S[p.g][0]}. Evaluate it at $t=0.5$, $1$ and $2$.`, m: `f(t)=${S[p.f][2]},\\qquad g(t)=${S[p.g][2]}\\qquad(t\\ge0)` }; },
    walk(p) {
      const S = W10().SIG; const f = NM.F.compile(S[p.f][1], ['t']), g = NM.F.compile(S[p.g][1], ['t']); const cl = W10().closedOf(p);
      const y = (t) => (cl ? cl[1](t) : N.quad((tau) => f(tau) * g(t - tau), 0, Math.max(t, 1e-9), 2000, 'trap'));
      const out = [st('Definition — flip $g$, slide it to $t$, multiply by $f$, add up the overlap:', '(f*g)(t)=\\int_0^t f(\\tau)\\,g(t-\\tau)\\,d\\tau')];
      out.push(st('The easy way, in the s-world — just multiply:', `F(s)\\,G(s)=${FS[p.f]}\\cdot${FS[p.g]}`));
      if (cl) out.push(st('Read it back from the table (or work out the overlap area):', `(f*g)(t)=${cl[0]}`));
      [0.5, 1, 2].forEach((t) => out.push(st(`At $t=${t}$:`, `(f*g)(${t})=${F(y(t), 5)}`)));
      out.push(st(`Answer: $(f*g)(0.5)=${F(y(0.5), 4)}$, $(f*g)(1)=${F(y(1), 4)}$, $(f*g)(2)=${F(y(2), 4)}$.`));
      return out;
    },
    narrate(p, k) {
      const S = W10().SIG; const f = NM.F.compile(S[p.f][1], ['t']), g = NM.F.compile(S[p.g][1], ['t']); const t = -1 + (6 * k) / 120;
      const y = N.quad((tau) => f(tau) * g(t - tau), -0.5, Math.max(-0.5 + 1e-6, t + 0.5), 400, 'trap');
      return { h: `Slide to t = ${F(t, 3)}`, t: `Flip g (red) and slide it to this spot. Multiply it by f (blue): the green overlap area is $(f*g)(t)=${F(y, 4)}$. Sliding t step by step draws the output curve below.` };
    },
    seat: { preset: 'ss', params: { f: 'pulse', g: 'step' }, title: 'Pulse convolved with a step', ask: 'Convolve a 1-second pulse with the unit step $u(t)$. Find $(f*g)(0.5)$ and $(f*g)(2)$, and describe the shape.' },
    hint: 'The overlap grows until the whole pulse is covered: $(f*g)(t)=t$ for $t\\le1$, then stays at $1$. So $0.5$ and $1$.',
  };

  // ================================================================== WEEK 11 — one-step methods
  function odeStepTex(m, q, prev, h) {
    const K = q.k || []; const y = prev.y; const P = (v, d = 5) => (v < 0 ? `(${F(v, d)})` : F(v, d));
    if (m === 'euler') return `y_{new}=${F(y, 6)}+${F(h, 4)}(${F(K[0], 6)})=${F(q.y, 6)}`;
    if (m === 'heun') return `k_1=${F(K[0], 6)},\\ k_2=${F(K[1], 6)},\\quad y_{new}=${F(y, 6)}+${F(h, 4)}\\cdot\\frac{${F(K[0], 5)}+${P(K[1])}}{2}=${F(q.y, 6)}`;
    if (m === 'midpoint') return `k_1=${F(K[0], 6)},\\ k_2=${F(K[1], 6)},\\quad y_{new}=${F(y, 6)}+${F(h, 4)}(${F(K[1], 6)})=${F(q.y, 6)}`;
    return `k_1=${F(K[0], 5)},\\ k_2=${F(K[1], 5)},\\ k_3=${F(K[2], 5)},\\ k_4=${F(K[3], 5)}\\\\y_{new}=${F(y, 6)}+\\frac{${F(h, 4)}}{6}(k_1+2k_2+2k_3+k_4)=${F(q.y, 6)}`;
  }
  const cmpODETex = (rows, best) => { const be = rows.find((r) => r.m === best).err; return `\\begin{array}{l|r|r}\\text{method}&\\text{answer}&\\text{error}\\\\\\hline ${rows.map((r) => `\\text{${r.name}${r.err <= be + 1e-9 ? ' ★' : ''}}&${F(r.y, 6)}&${F(r.err, 4)}\\%`).join('\\\\')}\\end{array}`; };
  const odeSol = memo((p) => N.odeSolve(NM.F.compile(p.f, ['t', 'y']), p.t0, p.y0, p.h, W11().nSteps(p), p.method || 'euler'));
  C.ode1 = {
    tag: 'Step forward in time using slopes — and compare four ways to do it.',
    easy: ['Walking with a compass', 'You know where you are and which way to walk (the slope). Take a small step that way, check the direction again, step again. That is **Euler’s method**. Better methods check the direction at more places before each step.', 'y_{new}=y+h\\cdot\\text{slope}'],
    what: 'An ODE $y\'=f(t,y)$ tells us the **slope** everywhere. Starting from $y(t_0)$ we take steps of size $h$. **Euler** uses one slope (at the start). **Heun** averages the start and end slopes. **Midpoint** uses the slope in the middle. **RK4** averages four slopes. More slopes per step → much more accurate.',
    formula: '\\text{Euler: }y+h\\,k_1\\qquad\\text{Heun: }y+h\\,\\frac{k_1+k_2}{2}\\qquad\\text{Midpoint: }y+h\\,k_2\\qquad\\text{RK4: }y+h\\,\\frac{k_1+2k_2+2k_3+k_4}{6}',
    why: ['Most real equations cannot be solved by hand — computers step through them.', 'Comparing with the exact answer shows which method to trust.'],
    app: ['Cooling coffee', 'Coffee at 100 °C in a 20 °C room: $T\'=-0.5(T-20)$. Euler with $h=1$ min halves the extra heat every step: 100 → 60 → 40 → 30 → 25.'],
    method: ['Start at $t_0$, $y_0$; choose $h$.', 'Compute the slope(s) at the current point.', 'Step: $y_{new}=y+h\\times$(slope or average of slopes), $t_{new}=t+h$.', 'Repeat until the end time.', 'Compare all four methods with the exact answer — which is closest?'],
    ex: ['ramp', 'cool', 'grow'], solve: 'ramp',
    prob: (p) => ({ t: `Use **${W11().M[p.method || 'euler']}** with $h=${F(p.h, 4)}$ from $t=${F(p.t0, 4)}$ to $t=${F(p.tEnd, 4)}$. Then compare Euler, Heun, Midpoint and RK4 — which is most accurate?`, m: `y'=${T(p.f)},\\qquad y(${F(p.t0, 4)})=${F(p.y0, 6)}` }),
    walk(p) {
      const m = p.method || 'euler'; const sol = odeSol(p); const out = [];
      out.push(st(`Number of steps: $\\frac{${F(p.tEnd, 4)}-${F(p.t0, 4)}}{${F(p.h, 4)}}=${sol.length - 1}$. Method: **${W11().M[m]}**.`, W11().MT[m]));
      sol.slice(1, 5).forEach((q, i) => out.push(st(`Step ${i + 1}: $t=${F(sol[i].t, 4)}\\to${F(q.t, 4)}$`, odeStepTex(m, q, sol[i], p.h))));
      if (sol.length > 5) out.push(st(`… ${sol.length - 5} more step${sol.length - 5 > 1 ? 's' : ''} the same way, ending at $y(${F(sol[sol.length - 1].t, 4)})=${F(sol[sol.length - 1].y, 6)}$.`));
      const rows = W11().compareODE(p); const best = W11().bestODE(rows);
      out.push(st(`Do the same with all four methods and compare with the exact value $${F(rows[0].ref, 6)}$:`, cmpODETex(rows, best.m)));
      const tied = rows.filter((r) => r.err <= best.err + 1e-9).map((r) => r.name); const who = tied.length > 1 ? `**${tied.slice(0, -1).join(', ')} and ${tied[tied.length - 1]}** tie as most accurate` : `the most accurate is **${best.name}**`;
      out.push(st(`Answer: ${W11().M[m]} gives $y(${F(p.tEnd, 4)})\\approx${F(rows.find((r) => r.m === m).y, 6)}$; ${who} (error ${F(best.err, 4)} %).`));
      return out;
    },
    narrate(p, k) {
      const sol = odeSol(p); const ex = p.exact ? NM.F.compile(p.exact, ['t']) : null;
      if (k === 0) return { h: 'Start at the initial value', t: `At $t=${F(p.t0, 4)}$ we know $y=${F(p.y0, 5)}$. The short grey lines show the slope everywhere.` };
      const q = sol[Math.min(k, sol.length - 1)]; const K = q.k || [];
      const how = { euler: `Measure the slope here: $${F(K[0], 4)}$. Walk one step $h=${F(p.h, 4)}$ along it.`, heun: `Take the slope at the start ($${F(K[0], 4)}$) and at the end ($${F(K[1], 4)}$), average them, then step.`, midpoint: `Use the slope in the middle of the step: $${F(K[1], 4)}$.`, rk4: 'Measure the slope at 4 places (colored marks), take a weighted average, then step.' }[p.method || 'euler'];
      return { h: `Step ${k}: t = ${F(q.t, 4)}`, t: `${how} New value: $y=${F(q.y, 5)}$.` + (ex ? ` Exact: $${F(ex(q.t), 5)}$.` : '') };
    },
    seat: { preset: 'grow', params: { f: '2*y', exact: 'EXP(2*t)', t0: 0, y0: 1, h: 0.25, tEnd: 1, method: 'heun' }, title: 'Heun vs Euler by hand', ask: 'For $y\'=2y$, $y(0)=1$, use $h=0.25$ up to $t=1$. Do it with **Euler** and with **Heun**. The exact answer is $e^2=7.389$. Which is closer?' },
    hint: 'Euler multiplies $y$ by $1+2(0.25)=1.5$ each step: $1.5^4=5.0625$. Heun multiplies by $1+0.5+\\frac{0.5^2}{2}=1.625$: $1.625^4=6.9729$. Heun is much closer.',
  };

  C.odestab = {
    tag: 'Why a too-big step makes a simulation explode.',
    easy: ['Over-steering a car', 'If you jerk the wheel too hard to fix a small drift, you swing to the other side, then further back… and crash. A too-big time step does the same to a simulation.', 'y_{new}=(1-h\\lambda)\\,y'],
    what: 'For $y\'=-\\lambda y$ the real answer always shrinks. But each Euler step multiplies $y$ by the same number $1-h\\lambda$. If that number is between $-1$ and $1$, Euler shrinks too (**stable**). If its size is bigger than 1, Euler grows every step and **explodes**. So Euler needs $h<\\frac2\\lambda$. Smaller steps are also more accurate: halve $h$ and Euler’s error halves, Heun’s drops 4×, RK4’s drops 16×.',
    formula: 'y_{i+1}=(1-h\\lambda)\\,y_i,\\qquad\\text{stable when }|1-h\\lambda|<1\\iff h<\\frac2\\lambda',
    why: ['Explains why simulations sometimes "blow up".', 'Helps choose a step that is both safe and accurate.'],
    app: ['Fast parts in a slow simulation', 'A tiny fast RC filter inside a slow motor model forces very small steps — or Euler explodes.'],
    method: ['Find $\\lambda$ (how fast the real answer decays).', 'Compute the multiplier $1-h\\lambda$.', 'Size below 1 → stable. Size above 1 → unstable.', 'Safe step: $h<2/\\lambda$.'],
    ex: ['ok', 'osc', 'boom'], solve: 'osc',
    prob: (p) => ({ t: `For $y'=-${F(p.lam, 4)}y$, $y(0)=1$ and step $h=${F(p.h, 4)}$: is Euler stable? Do 4 Euler steps.`, m: `y_{i+1}=(1-h\\lambda)\\,y_i` }),
    walk(p) {
      const r = 1 - p.h * p.lam; const y = [0, 1, 2, 3, 4].map((i) => r ** i);
      return [st('Each Euler step multiplies $y$ by:', `1-h\\lambda=1-(${F(p.h, 4)})(${F(p.lam, 4)})=${F(r, 4)}`),
        st('The safe limit:', `h<\\frac{2}{\\lambda}=\\frac{2}{${F(p.lam, 4)}}=${F(2 / p.lam, 4)}\\quad\\Rightarrow\\quad h=${F(p.h, 4)}\\text{ is ${p.h < 2 / p.lam - 1e-12 ? 'safe' : 'too big'}}`),
        st('Four Euler steps:', y.map((v, i) => `y_${i}=${F(v, 5)}`).join(',\\ ')),
        st(`The real answer at $t=${F(4 * p.h, 4)}$:`, `e^{-${F(p.lam, 4)}\\times${F(4 * p.h, 4)}}=${F(Math.exp(-p.lam * 4 * p.h), 5)}`),
        st(`Answer: Euler is ${Math.abs(r) < 1 ? (r < 0 ? '**stable**, but it flips sign every step' : '**stable** and shrinks smoothly') : Math.abs(r) === 1 ? '**on the edge** — it bounces forever and never settles' : `**unstable** — it grows ${F(Math.abs(r), 3)}× every step`}.`)];
    },
    narrate(p, k) {
      const r = 1 - p.h * p.lam;
      return { h: `Step ${k}`, t: `Each Euler step multiplies y by $1-h\\lambda=${F(r, 4)}$. ` + (Math.abs(r) < 1 ? (r < 0 ? 'It is negative, so y **flips sign** each step, but it still shrinks.' : 'It is between 0 and 1, so y shrinks smoothly like the real answer.') : Math.abs(r) === 1 ? 'Its size is exactly 1, so y **bounces forever**.' : '**Its size is bigger than 1, so y grows every step: the simulation explodes**, even though the real answer decays.') + ` Euler: $${F(r ** k, 5)}$, real: $${F(Math.exp(-p.lam * k * p.h), 5)}$.` };
    },
    seat: { preset: 'ok', params: { lam: 20, h: 0.15 }, title: 'Stable or not?', ask: 'For $y\'=-20y$, $y(0)=1$: what is the largest safe Euler step? Is $h=0.15$ safe? Do 3 steps.' },
    hint: '$2/\\lambda=0.1$, so $h=0.15$ is too big. Multiplier $1-0.15(20)=-2$: $y=1,\\ -2,\\ 4,\\ -8$ — it explodes.',
  };

  // ================================================================== WEEK 12 — systems
  const sysSol = memo((p) => N.odeSolve(W12().sysF(p), 0, [p.x0, p.y0], p.h, Math.min(4000, Math.max(1, Math.round(p.tEnd / p.h))), p.method || 'rk4'));
  C.odesys = {
    tag: 'Springs and RLC circuits as two equations stepped together.',
    easy: ['Position and speed together', 'A ball on a spring: its **position** changes because of its speed, and its **speed** changes because the spring pulls on it. Two numbers, each depending on the other — a system. We step both forward at the same time.', "x'=v,\\qquad v'=-kx"],
    what: 'A second-order equation like $x\'\'+cx\'+kx=0$ becomes **two first-order equations** by calling the speed $v=x\'$. Then any method from Week 11 works on both at once: compute both slopes, then update both values. Euler drifts on oscillations; RK4 stays on track.',
    formula: "x''+cx'+kx=0\\ \\Rightarrow\\ \\begin{cases}x'=v\\\\v'=-kx-cv\\end{cases}\\qquad\\text{Euler: }x_{new}=x+h\\,x',\\ \\ v_{new}=v+h\\,v'",
    why: ['Circuits with L and C, motors and springs all work this way.', 'The same program solves any number of equations.'],
    app: ['Series RLC circuit', 'Current $i$ and capacitor voltage $v_C$ affect each other: $i\'=10-2i-v_C$, $v_C\'=4i$. Stepping both shows the voltage ring up to 10 V.'],
    method: ['Name the two values (e.g. position and speed).', 'Write a slope formula for each.', 'Compute both slopes at the current point.', 'Update both values together, then repeat.', 'Compare Euler and RK4 with the exact answer.'],
    ex: ['spring', 'damped', 'rlc'], solve: 'spring',
    prob: (p) => ({ t: `Take two **Euler** steps with $h=${F(p.h, 4)}$ by hand. Then compare Euler, Heun and RK4 at $t=${F(p.tEnd, 4)}$.`, m: `\\begin{cases}x'=${T(p.f1)}\\\\y'=${T(p.f2)}\\end{cases}\\qquad x(0)=${F(p.x0, 4)},\\ y(0)=${F(p.y0, 4)}` }),
    walk(p) {
      const Fv = W12().sysF(p); const out = [st(`Two values: ${p.xn} ($x$) and ${p.yn} ($y$). Each has its own slope formula (shown above).`)];
      let t = 0, Y = [p.x0, p.y0];
      for (let i = 1; i <= 2; i++) { const d = Fv(t, Y); const Yn = [Y[0] + p.h * d[0], Y[1] + p.h * d[1]];
        out.push(st(`Euler step ${i} — slopes at $(${F(Y[0], 5)},\\ ${F(Y[1], 5)})$: $x'=${F(d[0], 5)}$, $y'=${F(d[1], 5)}$`, `x=${F(Y[0], 5)}+${F(p.h, 4)}(${F(d[0], 5)})=${F(Yn[0], 5)},\\qquad y=${F(Y[1], 5)}+${F(p.h, 4)}(${F(d[1], 5)})=${F(Yn[1], 5)}`)); Y = Yn; t += p.h; }
      const rows = W12().sysCompare(p); const ex = !!p.exact;
      out.push(st(`Repeat to $t=${F(p.tEnd, 4)}$ with each method${ex ? ` (exact $x=${F(rows[0].ex, 5)}$)` : ''}:`, `\\begin{array}{l|r|r${ex ? '|r' : ''}}\\text{method}&x&y${ex ? '&|\\text{error}|' : ''}\\\\\\hline ${rows.map((r) => `\\text{${r.name}}&${F(r.x, 5)}&${F(r.y, 5)}${ex ? '&' + F(r.err, 5) : ''}`).join('\\\\')}\\end{array}`));
      const best = ex ? rows.reduce((b, r) => (r.err < b.err ? r : b)) : rows[2];
      out.push(st(`Answer: after two Euler steps $(x,y)=(${F(Y[0], 5)},\\ ${F(Y[1], 5)})$. ${ex ? `The most accurate method is **${best.name}**.` : `RK4 gives $(${F(best.x, 5)},\\ ${F(best.y, 5)})$ at $t=${F(p.tEnd, 4)}$.`}`));
      return out;
    },
    narrate(p, k) {
      const sol = sysSol(p); const frames = Math.min(160, sol.length); const cur = sol[Math.round((k / Math.max(1, frames - 1)) * (sol.length - 1))];
      return { h: `t = ${F(cur.t, 3)}`, t: `${p.xn} = $${F(cur.y[0], 4)}$, ${p.yn} = $${F(cur.y[1], 4)}$. Left: both values against time. Right: the dot draws one value against the other. **A circle means it keeps swinging; a spiral going inward means it is dying out.**` };
    },
    seat: { preset: 'spring', params: { f1: 'y', f2: '-x', x0: 1, y0: 0, h: 0.5, tEnd: 5, exact: 'COS(t)' }, title: 'A spring by hand', ask: '$x\'\'+x=0$ with $x(0)=1$, $v(0)=0$. Write it as two equations and take two Euler steps with $h=0.5$.' },
    hint: '$x\'=v$, $v\'=-x$. Step 1: slopes $(0,\\,-1)$ → $x=1$, $v=-0.5$. Step 2: slopes $(-0.5,\\,-1)$ → $x=0.75$, $v=-1$.',
  };

  // ================================================================== WEEK 12 — BVP
  const bvpOde = (p) => { const Pp = Math.abs(p.P) < 1e-12 ? '' : `${p.P === 1 ? '' : F(p.P, 4)}y`; const Qp = Math.abs(p.Q) < 1e-12 ? '' : (Pp ? sgn(p.Q, 4) : F(p.Q, 4)); return `y''=${Pp + Qp || '0'}`; };
  const z0 = (v) => (Math.abs(v) < 1e-9 ? 0 : v);
  C.bvp = {
    tag: 'Values known at both ends: aim and adjust, or one equation per point.',
    easy: ['Hitting a target with a ball', 'You know where you throw from and where the target is, but not the right angle. Throw once (too short), throw again (too far), then pick the angle in between, in proportion. That is the **shooting method**.', 'z_3=z_1+\\frac{z_2-z_1}{y_2-y_1}(\\text{target}-y_1)'],
    what: 'In a **boundary value problem** we know $y$ at **both ends**, not the starting slope. **Shooting**: guess two starting slopes, see where each lands, and adjust in proportion (exact for these linear problems). **Finite differences**: split the length into points, replace $y\'\'$ by $\\frac{y_{i-1}-2y_i+y_{i+1}}{\\Delta x^2}$, and solve one equation per inside point — a small linear system like Week 4.',
    formula: "y''\\approx\\frac{y_{i-1}-2y_i+y_{i+1}}{\\Delta x^2}\\qquad\\Rightarrow\\qquad y_{i-1}-(2+P\\Delta x^2)\\,y_i+y_{i+1}=Q\\,\\Delta x^2",
    why: ['Temperature along a rod or heat sink, sag of a cable, voltage along a line.', 'It links differential equations back to solving linear systems.'],
    app: ['Steady temperature in a rod', 'Ends held at 10 °C and 30 °C with no heat loss: $T\'\'=0$, so the temperature is a straight line 15, 20, 25 in between.'],
    method: ['Choose $n$ inside points: $\\Delta x=\\frac{L}{n+1}$.', 'Write $y_{i-1}-(2+P\\Delta x^2)y_i+y_{i+1}=Q\\Delta x^2$ for each point.', 'Put the known end values in; move them to the right side.', 'Solve the system.', 'Check with shooting: two guesses, then adjust.'],
    ex: ['line', 'sag', 'rod'], solve: 'sag',
    prob: (p) => ({ t: `Solve on $[0,${F(p.L, 4)}]$ with $y(0)=${F(p.ya, 4)}$ and $y(${F(p.L, 4)})=${F(p.yb, 4)}$ using ${p.n} inside points (finite differences). Check with the shooting method.`, m: bvpOde(p) }),
    walk(p) {
      const fd = W12().bvpFD(p); const sh = W12().bvpShots(p); const n = p.n;
      const eqs = Array.from({ length: n }, (_, k) => { const i = k + 1; const l = i === 1 ? F(p.ya, 5) : `y_{${i - 1}}`, r = i === n ? F(p.yb, 5) : `y_{${i + 1}}`; return `${l}-${F(fd.diag, 5)}y_{${i}}+${r}&=${F(fd.rhs, 5)}`; }).join('\\\\').replace(/\+-/g, '-');
      return [st('Spacing:', `\\Delta x=\\frac{L}{n+1}=\\frac{${F(p.L, 4)}}{${n + 1}}=${F(fd.dx, 5)}`),
        st('Each inside point gets the same pattern:', `y_{i-1}-(2+${F(p.P, 4)}\\cdot${F(fd.dx, 4)}^2)\\,y_i+y_{i+1}=${F(p.Q, 4)}\\cdot${F(fd.dx, 4)}^2\\ \\Rightarrow\\ y_{i-1}-${F(fd.diag, 5)}y_i+y_{i+1}=${F(fd.rhs, 5)}`),
        st('Write one equation per point (end values put in):', `\\begin{aligned}${eqs}\\end{aligned}`),
        st('Solve the system:', fd.y.map((v, i) => `y_{${i + 1}}=${F(v, 5)}`).join(',\\quad ')),
        st(`Check by shooting: slope ${F(sh[0].z, 4)} lands at $${F(sh[0].end, 5)}$, slope ${F(sh[1].z, 4)} lands at $${F(sh[1].end, 5)}$. Adjust:`, `z_3=${F(sh[0].z, 4)}+\\frac{${F(sh[1].z, 4)}-(${F(sh[0].z, 4)})}{${F(sh[1].end, 5)}-(${F(sh[0].end, 5)})}\\big(${F(p.yb, 4)}-(${F(sh[0].end, 5)})\\big)=${F(z0(sh[2].z), 5)}\\ \\Rightarrow\\ \\text{lands at }${F(z0(sh[2].end), 5)}`),
        st(`Answer: ${fd.y.map((v, i) => `$y_{${i + 1}}=${F(v, 5)}$`).join(', ')} (starting slope $${F(sh[2].z, 5)}$).`)];
    },
    narrate(p, k) {
      const sh = W12().bvpShots(p);
      return [{ h: 'Guess 1', t: `Start with slope $${F(sh[0].z, 4)}$. We land at $${F(sh[0].end, 4)}$ — but the target is $${F(p.yb, 4)}$.` }, { h: 'Guess 2', t: `Try slope $${F(sh[1].z, 4)}$. We land at $${F(sh[1].end, 4)}$.` }, { h: 'Adjust and hit', t: `Pick the slope in between, in proportion: $${F(sh[2].z, 4)}$. Now we hit the target exactly.` }, { h: 'Another way: finite differences', t: `Split the length into ${p.n} inside points and write one equation for each. Solving them together gives the green dots — on the same curve.` }][Math.min(k, 3)];
    },
    seat: { preset: 'sag', params: { P: 0, Q: -4, L: 4, ya: 0, yb: 8, z1: 0, z2: 20, n: 3 }, title: 'Three equations, three unknowns', ask: 'Solve $y\'\'=-4$ on $[0,4]$ with $y(0)=0$, $y(4)=8$ using 3 inside points ($\\Delta x=1$). Write the three equations and solve them.' },
    hint: 'Each row: $y_{i-1}-2y_i+y_{i+1}=-4$. So $-2y_1+y_2=-4$, $y_1-2y_2+y_3=-4$, $y_2-2y_3=-12$ → $y_1=8$, $y_2=12$, $y_3=12$.',
  };

  // ================================================================== WEEK 12 — heat equation
  function heatStepTex(row, nxt, r) {
    return row.slice(1, -1).map((v, j) => { const i = j + 1; return Math.abs(1 - 2 * r) < 1e-12 ? `T_${i}=${F(r, 4)}(${F(row[i - 1], 4)}+${F(row[i + 1], 4)})=${F(nxt[i], 4)}` : `T_${i}=${F(r, 4)}(${F(row[i - 1], 4)}+${F(row[i + 1], 4)})+${F(1 - 2 * r, 4)}(${F(v, 4)})=${F(nxt[i], 4)}`; }).join('\\\\').replace(/\+-/g, '-');
  }
  C.heat = {
    tag: 'Heat spreads to the neighbours — as long as the time step is small enough.',
    easy: ['A spoon in hot soup', 'Put a metal spoon in hot soup: heat creeps along the spoon from the hot end to the cold end, and the temperatures even out. Each little piece of the spoon moves toward the temperature of its neighbours.', 'T_{new}=r(T_{left}+T_{right})+(1-2r)\\,T_{old}'],
    what: 'The **heat equation** $\\frac{\\partial T}{\\partial t}=\\alpha\\frac{\\partial^2T}{\\partial x^2}$ is our first **PDE** (it changes in time *and* space). Split the rod into points. Every time step, each inside point moves toward its neighbours using the rule above with $r=\\frac{\\alpha\\Delta t}{\\Delta x^2}$. The ends stay fixed. It only works if $r\\le\\frac12$; with $r=\\frac12$ the rule is simply **new T = average of the two neighbours**.',
    formula: 'T_i^{new}=r\\,(T_{i-1}+T_{i+1})+(1-2r)\\,T_i,\\qquad r=\\frac{\\alpha\\,\\Delta t}{\\Delta x^2}\\le\\frac12',
    why: ['Chips and circuit boards must not overheat.', 'Shows again why the time step must be small enough.'],
    app: ['Hot spot on a circuit board', 'A trace heated by a current pulse cools as heat spreads to the cooler pads on both sides.'],
    method: ['Find $\\Delta x$ and $r=\\frac{\\alpha\\Delta t}{\\Delta x^2}$.', 'Check that $r\\le0.5$ (if not, use a smaller $\\Delta t$).', 'Keep the end temperatures fixed.', 'Update every inside point with the rule.', 'Repeat for each time step.'],
    ex: ['rod', 'half', 'unstable'], solve: 'rod',
    prob: (p) => { const run = W12().heatRun({ ...p, steps: 0 }); return { t: `A rod of length ${F(p.L, 4)} is split into ${p.nx} pieces, $\\alpha=${F(p.alpha, 4)}$, $\\Delta t=${F(p.dt, 4)}$. The ends are held at ${F(p.TL, 4)}° and ${F(p.TR, 4)}°. Compute $r$ and the first two time steps.`, m: `\\text{start: }(${run.rows[0].map((v) => F(v, 4)).join(',\\ ')})` }; },
    walk(p) {
      const run = W12().heatRun({ ...p, steps: 2 }); const r = run.r; const big = p.nx > 6;
      const out = [st('Spacing and the ratio $r$:', `\\Delta x=\\frac{${F(p.L, 4)}}{${p.nx}}=${F(run.dx, 4)},\\qquad r=\\frac{${F(p.alpha, 4)}\\times${F(p.dt, 4)}}{${F(run.dx, 4)}^2}=${F(r, 4)}`),
        st(r <= 0.5 + 1e-12 ? (Math.abs(r - 0.5) < 1e-9 ? '$r=0.5$: safe, and the rule becomes **new T = average of the two neighbours**.' : `$r=${F(r, 4)}\\le0.5$: safe.`) : `$r=${F(r, 4)}>0.5$: **unstable** — the middle number $1-2r=${F(1 - 2 * r, 4)}$ is negative, so the updates overshoot.`)];
      out.push(st('Time step 1 (ends stay fixed):', big ? `(${run.rows[1].map((v) => F(v, 4)).join(',\\ ')})` : heatStepTex(run.rows[0], run.rows[1], r)));
      out.push(st('Time step 2:', big ? `(${run.rows[2].map((v) => F(v, 4)).join(',\\ ')})` : heatStepTex(run.rows[1], run.rows[2], r)));
      out.push(st(`Answer: after two steps the rod is $(${run.rows[2].map((v) => F(v, 4)).join(',\\ ')})$.`));
      return out;
    },
    narrate(p, k) {
      const run = W12().heatRun(p);
      if (k === 0) return { h: 'Starting temperatures', t: `The ends are held at ${F(p.TL, 4)}° and ${F(p.TR, 4)}°. The dashed line shows where the inside starts.` };
      return { h: `Time step ${k}`, t: `Each inside point moves toward its neighbours ($r=${F(run.r, 3)}$). Heat flows from hot to cold, so the curve gets flatter and ends up a straight line between the ends.` + (run.r > 0.5 ? ' **r is bigger than 0.5: each update overshoots, a zig-zag appears and grows — unstable!**' : '') };
    },
    seat: { preset: 'half', params: { TL: 80, TR: 20 }, title: 'Two time steps by hand', ask: 'Rod in 4 pieces with $r=0.5$. Ends held at 80° and 20°, inside starts at 0°. Compute the inside temperatures after two time steps.' },
    hint: 'With $r=0.5$, new T = average of the neighbours. Step 1: $40,\\ 0,\\ 10$. Step 2: $40,\\ 25,\\ 10$.',
  };

  // ================================================================== WEEK 13 — Fourier series
  const fsDef = (p) => { const A = F(p.A, 4); const two = Math.abs(p.T - 2 * Math.PI) < 1e-9; if (!two) return `\\text{period }T=${F(p.T, 4)},\\ \\text{size }${A}`;
    return { square: `f(t)=\\begin{cases}${A}&0<t<\\pi\\\\-${A}&-\\pi<t<0\\end{cases}`, saw: `f(t)=\\frac{${A}}{\\pi}\\,t,\\quad -\\pi<t<\\pi`, tri: `f(t)=${A}\\Big(1-\\frac{2|t|}{\\pi}\\Big),\\quad -\\pi<t<\\pi`, half: `f(t)=\\max(0,\\ ${A}\\sin t)` }[p.wave] + '\\quad(\\text{repeats every }2\\pi)'; };
  C.fseries = {
    tag: 'Every repeating signal is a sum of sine and cosine waves.',
    easy: ['Notes in a chord', 'A guitar note sounds rich because it is a main tone plus quieter higher tones. Any repeating signal — even a square wave with sharp corners — can be built by adding sine waves at 1×, 2×, 3×… the base frequency.', 'f(t)=\\frac{a_0}{2}+a_1\\cos t+b_1\\sin t+a_2\\cos2t+b_2\\sin2t+\\dots'],
    what: 'A **Fourier series** writes a repeating signal as an average value $\\frac{a_0}{2}$ plus waves at whole-number multiples of the base frequency $\\omega_0=\\frac{2\\pi}{T}$. The coefficients $a_n$ (cosines) and $b_n$ (sines) say how big each wave is. **Symmetry saves work**: an odd signal needs only sines, an even signal only cosines. The more waves we add, the closer the copy.',
    formula: 'f(t)=\\frac{a_0}2+\\sum_{n=1}^{\\infty}\\left(a_n\\cos n\\omega_0t+b_n\\sin n\\omega_0t\\right),\\qquad b_n=\\frac2T\\int_{-T/2}^{T/2}f(t)\\sin n\\omega_0t\\,dt',
    why: ['A digital clock signal contains hidden higher frequencies that can disturb radios.', 'It is the base of all signal processing — audio, radio, images.'],
    app: ['Square-wave clock', 'A ±1 square clock contains sine waves at 1×, 3×, 5×… with sizes $\\frac4\\pi=1.27$, $\\frac4{3\\pi}=0.42$, $\\frac4{5\\pi}=0.25$…'],
    method: ['Find the period $T$ and $\\omega_0=\\frac{2\\pi}{T}$.', 'Use symmetry: odd → only $b_n$; even → only $a_n$.', 'Find the average $\\frac{a_0}{2}$.', 'Compute $a_n$, $b_n$ with the formulas (or the known pattern).', 'Add the first few waves and compare with the signal.'],
    ex: ['sq', 'tri', 'half'], solve: 'sq',
    prob: (p) => ({ t: `Find the Fourier coefficients of this ${W13().WAVES[p.wave].label.toLowerCase()}, and add the first few waves at $${p.wave === 'tri' ? 't=0' : 't=T/4'}$.`, m: fsDef(p) }),
    walk(p) {
      const Wv = W13().WAVES[p.wave]; const Cf = W13().coeffs(p.wave, p.T, p.A, p.duty, 7); const t = p.wave === 'tri' ? 0 : p.T / 4, w0 = (2 * Math.PI) / p.T; const tl = p.wave === 'tri' ? 't=0' : 't=T/4';
      const S = (K) => { const v = Cf.a[0] / 2 + Array.from({ length: K }, (_, i) => i + 1).reduce((s, n) => s + Cf.a[n] * Math.cos(n * w0 * t) + Cf.b[n] * Math.sin(n * w0 * t), 0); return Math.abs(v) < 1e-12 ? 0 : v; };
      const list = [];
      for (let n = 1; n <= 5; n++) { if (Math.abs(Cf.a[n]) > 1e-9) list.push(`a_${n}=${F(Cf.a[n], 5)}`); if (Math.abs(Cf.b[n]) > 1e-9) list.push(`b_${n}=${F(Cf.b[n], 5)}`); }
      return [st('Period and base frequency:', `T=${F(p.T, 5)},\\qquad\\omega_0=\\frac{2\\pi}{T}=${F(w0, 5)}`),
        st(`Symmetry: ${Wv.sym}.`),
        st('Average value:', `\\frac{a_0}{2}=${F(Cf.a[0] / 2, 5)}`),
        st('The coefficient pattern:', Wv.bn),
        st('So the non-zero waves up to $n=5$ are:', list.join(',\\quad ') || '0'),
        st(`Add the waves at $${tl}$:`, `S_1=${F(S(1), 5)},\\quad S_3=${F(S(3), 5)},\\quad S_5=${F(S(5), 5)}\\qquad(\\text{true }f=${F(Wv.f(t, p.T, p.A, p.duty), 5)})`),
        st(`Answer: ${list.slice(0, 3).map((x) => '$' + x + '$').join(', ')} … Each extra wave brings the sum closer to the true value.`)];
    },
    narrate(p, k) {
      const Cf = W13().coeffs(p.wave, p.T, p.A, p.duty, 60); const n = k + 1; const amp = Math.hypot(Cf.a[n], Cf.b[n]);
      if (k === 0) return { h: 'Start with one wave', t: `The first wave has the same rhythm as the signal, with size $${F(amp, 4)}$. It looks roughly right, but has no sharp corners.` };
      if (amp < 1e-6) return { h: `Wave number ${n}`, t: `For this signal, wave ${n} has size **0** (because of its symmetry), so nothing changes.` };
      return { h: `Add wave number ${n}`, t: `It wiggles ${n}× faster, with size $${F(amp, 4)}$ (green). The sum looks more like the target shape.` + (n > 5 && /square|saw/.test(p.wave) ? ' Notice the small **overshoot** near the jumps (about 9 %) — it never fully goes away (Gibbs).' : '') };
    },
    seat: { preset: 'saw', params: { wave: 'saw', A: 2 }, title: 'Sawtooth coefficients', ask: 'For a sawtooth of size 2 and period $2\\pi$ ($f(t)=\\frac{2}{\\pi}t$ on $-\\pi<t<\\pi$), find $b_1$, $b_2$, $b_3$. Why is every $a_n=0$?' },
    hint: 'The sawtooth is odd, so only sines appear: $b_n=\\frac{2A}{n\\pi}(-1)^{n+1}$ → $b_1=1.2732$, $b_2=-0.6366$, $b_3=0.4244$.',
  };

  // ================================================================== WEEK 13 — DFT / FFT
  const dftAmp = memo((p) => { const rand = N.seededRandom(3); const comps = [[p.f1, p.A1], [p.f2, p.A2], [p.f3, p.A3]].filter((c) => c[1]); const x = Array.from({ length: p.N }, (_, n) => p.dc + comps.reduce((a, [fq, A]) => a + A * Math.sin((2 * Math.PI * fq * n) / p.fs), 0) + p.noise * N.gaussNoise(rand)); const X = N.dft(x); return X[0].map((re, k) => ((k === 0 || k === p.N / 2 ? 1 : 2) * Math.hypot(re, X[1][k])) / p.N); });
  const sigTex = (p) => { const parts = [[p.f1, p.A1], [p.f2, p.A2], [p.f3, p.A3]].filter((c) => c[1]).map(([f0, A]) => `${A === 1 ? '' : F(A, 4)}\\sin(2\\pi\\cdot${F(f0, 5)}\\,t)`); return 'x(t)=' + (p.dc ? F(p.dc, 4) + '+' : '') + parts.join('+') + (p.noise ? '+\\text{noise}' : ''); };
  C.dft = {
    tag: 'From recorded samples to a list of the frequencies inside.',
    easy: ['Hearing the notes in a chord', 'Your ear can tell which notes are in a chord. The FFT does the same for any recorded signal: it lists which frequencies are inside and how strong each one is.', 'f_k=k\\cdot\\frac{f_s}{N}'],
    what: 'Record $N$ samples at a rate of $f_s$ samples per second. The **DFT** compares the samples with test waves of many frequencies; a strong match gives a tall bar. Bar $k$ sits at frequency $f_k=k\\frac{f_s}{N}$, so the bars are $\\Delta f=\\frac{f_s}{N}$ apart. We can only see up to $\\frac{f_s}{2}$; anything faster shows up at a **fake (aliased) frequency**. The **FFT** is just a fast way to compute the DFT.',
    formula: 'X_k=\\sum_{n=0}^{N-1}x_n\\,e^{-j2\\pi kn/N},\\qquad f_k=k\\,\\frac{f_s}{N},\\qquad \\Delta f=\\frac{f_s}{N},\\qquad f_{max}=\\frac{f_s}{2}',
    why: ['Find hum, noise or vibration frequencies in sensor data.', 'Choose a sampling rate that is fast enough (at least 2× the highest frequency).'],
    app: ['60 Hz hum in a heart monitor', 'The spectrum shows a spike at 60 Hz from the power lines, which a filter can then remove.'],
    method: ['Bar spacing $\\Delta f=\\frac{f_s}{N}$; highest frequency $\\frac{f_s}{2}$.', 'For each tone: is it below $\\frac{f_s}{2}$? If not, it aliases to $|f-f_s|$ (nearest multiple).', 'Its bar number is $k=\\frac{f}{\\Delta f}$.', 'Run the FFT and read the tall bars.'],
    ex: ['small', 'two', 'alias'], solve: 'two',
    prob: (p) => ({ t: `The signal below is sampled at $f_s=${F(p.fs, 5)}$ Hz with $N=${p.N}$ samples. Find the bar spacing, the highest frequency we can see, and where each peak appears.`, m: sigTex(p) }),
    walk(p) {
      const comps = [[p.f1, p.A1], [p.f2, p.A2], [p.f3, p.A3]].filter((c) => c[1]); const df = p.fs / p.N;
      const out = [st('Bar spacing and the highest visible frequency:', `\\Delta f=\\frac{f_s}{N}=\\frac{${F(p.fs, 5)}}{${p.N}}=${F(df, 5)}\\text{ Hz},\\qquad \\frac{f_s}{2}=${F(p.fs / 2, 5)}\\text{ Hz}`)];
      comps.forEach(([f0, A]) => { const m = Math.round(f0 / p.fs); const fa = Math.abs(f0 - m * p.fs); out.push(st(`${F(f0, 5)} Hz (size ${F(A, 4)}): ${f0 > p.fs / 2 ? `faster than ${F(p.fs / 2, 5)} Hz, so it **aliases** to $|${F(f0, 5)}-${m}\\times${F(p.fs, 5)}|=${F(fa, 5)}$ Hz` : 'below the limit, so it appears where it is'}`, `k=\\frac{${F(fa, 5)}}{${F(df, 5)}}=${F(fa / df, 4)}`)); });
      if (p.dc) out.push(st(`The constant offset ${F(p.dc, 4)} appears at bar $k=0$ (0 Hz).`));
      const a = dftAmp(p); const top = a.slice(0, Math.floor(p.N / 2) + 1).map((v, k) => ({ k, v })).sort((u, v) => v.v - u.v).slice(0, comps.length + (p.dc ? 1 : 0));
      out.push(st('The FFT confirms it — the tallest bars:', top.map((q) => `k=${q.k}\\ (${F(q.k * df, 5)}\\text{ Hz}):\\ ${F(q.v, 3)}`).join(',\\quad ')));
      out.push(st(`Answer: $\\Delta f=${F(df, 5)}$ Hz; peaks at ${top.filter((q) => q.k > 0).map((q) => F(q.k * df, 5) + ' Hz').join(', ')}.`));
      return out;
    },
    narrate(p, k) {
      const a = dftAmp(p); const df = p.fs / p.N; const v = a[Math.min(k, a.length - 1)];
      return { h: `Check ${F(k * df, 4)} Hz`, t: `Compare the samples with a test wave of ${F(k * df, 4)} Hz (orange). If the signal contains this frequency they match and the bar is tall. Size here: $${F(v, 3)}$.` + (v > 0.2 ? ' **Strong peak — this frequency is in the signal!**' : '') };
    },
    seat: { preset: 'alias', params: { f1: 50, A1: 1, f2: 900, A2: 0.5, fs: 1000, N: 100 }, title: 'Where do the peaks appear?', ask: 'Tones of 50 Hz and 900 Hz are sampled at $f_s=1000$ Hz with $N=100$. Find $\\Delta f$ and the bar number of each peak.' },
    hint: '$\\Delta f=10$ Hz. 50 Hz → bar 5. 900 Hz is above 500 Hz, so it aliases to $1000-900=100$ Hz → bar 10.',
  };
})();