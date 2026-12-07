/* Presentation content — Weeks 10–13 (CLO 4) */
(function () {
  const NM = window.NM, N = NM.N, F = (v, d = 6) => NM.fmt(v, d), T = (e) => NM.F.toTex(e);
  const st = (h, m) => ({ h, m });
  const C = (NM.content = NM.content || {});
  const cx = (z, d = 5) => (Math.abs(z[1]) < 1e-9 ? F(z[0], d) : `${F(z[0], d)}${z[1] < 0 ? '-' : '+'}${F(Math.abs(z[1]), d)}j`);
  const polyTex = (c, v = 's') => c.map((x, i) => { const k = c.length - 1 - i; if (Math.abs(x) < 1e-12) return ''; return (x < 0 ? '-' : '+') + (Math.abs(x) === 1 && k ? '' : F(Math.abs(x), 5)) + (k ? v + (k > 1 ? '^{' + k + '}' : '') : ''); }).join('').replace(/^\+/, '') || '0';

  // ------------------------------------------------------------------ W10 transform table
  C.ltable = {
    tag: 'Turn calculus into algebra: functions of t become functions of s.',
    what: 'The **Laplace transform** maps a time signal $f(t)$ to $F(s)$. Derivatives become multiplication by $s$, so linear ODEs turn into algebra. A short table plus two **shifting theorems** cover almost every engineering input.',
    formula: 'F(s)=\\int_0^\\infty e^{-st}f(t)\\,dt,\\quad\\mathcal L\\{e^{at}f\\}=F(s-a),\\quad\\mathcal L\\{f(t-c)u(t-c)\\}=e^{-cs}F(s)',
    why: ['Circuit analysis in the s-domain: impedances $R$, $sL$, $1/(sC)$.', 'Transfer functions and poles describe every linear system.', 'Delayed switching events are handled by $e^{-cs}$.'],
    app: ['A delayed switch in a circuit', 'A relay closes 2 ms after power-up: the input $V\\,u(t-0.002)$ transforms to $\\frac Vs e^{-0.002s}$ — no piecewise ODE solving needed.'],
    method: ['Identify the base function in the table ($t^n$, $e^{at}$, $\\sin$, $\\cos$…).', 'Apply the first shift if multiplied by $e^{at}$: replace $s$ by $s-a$.', 'Apply the second shift for delays: multiply by $e^{-cs}$.', 'Use linearity for sums and constants.', 'Verify numerically: $\\int_0^T e^{-st}f\\,dt\\to F(s)$.'],
    ex: ['tn', 'esin', 'step'],
    prob: (p) => { const E = NM.w10.TT[p.fn]; const sub = (t) => t.replace(/a/g, `(${p.a})`).replace(/\\omega/g, `${p.w}`).replace(/\{n\}/g, `{${p.n}}`).replace(/n!/g, `${p.n}!`).replace(/\^\{n\+1\}/g, `^{${p.n + 1}}`); return { t: `Find $\\mathcal L\\{f(t)\\}$ and evaluate it at $s=${p.s}$ for`, m: `f(t)=${p.shift ? '\\left[' + sub(E.ft).replace(/t/g, `(t-${p.shift})`) + '\\right]u(t-' + p.shift + ')' : sub(E.ft)}` }; },
    walk(p) {
      const E = NM.w10.TT[p.fn]; const Fs = Math.exp(-p.shift * p.s) * E.F(p.s, p);
      const num = N.quad((t) => Math.exp(-p.s * t) * (t >= p.shift ? E.f(t - p.shift, p) : 0), 0, 60, 6000, 'simp13');
      return [st('Table entry:', `${E.ft}\\ \\longleftrightarrow\\ ${E.Ft}`), st(`Substitute the parameters ($a=${p.a}$, $\\omega=${p.w}$, $n=${p.n}$).`), ...(p.shift ? [st(`Second shifting theorem, delay $c=${p.shift}$:`, `F(s)\\to e^{-${p.shift}s}F(s)`)] : []),
        st(`Evaluate at $s=${p.s}$:`, `F(${p.s})=${F(Fs, 9)}`), st('Numerical check $\\int_0^{60}e^{-st}f(t)\\,dt$ (Simpson):', `\\approx${F(num, 9)}`), st(`Answer: $F(${p.s})=${F(Fs, 8)}$`)];
    },
    seat: { preset: 'esin', params: { fn: 'ecos', a: -1, w: 3, shift: 0, s: 2 }, title: 'Transform a damped cosine', ask: 'Find $\\mathcal L\\{e^{-t}\\cos3t\\}$ and evaluate at $s=2$.' },
    hint: '$\\mathcal L\\{\\cos3t\\}=\\frac{s}{s^2+9}$; the first shift replaces $s$ by $s+1$: $\\frac{s+1}{(s+1)^2+9}$.',
  };

  // ------------------------------------------------------------------ W10 IVPs
  C.livp = {
    tag: 'Solve RC and RLC circuits algebraically, initial conditions included.',
    what: 'Transform the ODE (initial conditions enter automatically), solve for $Y(s)$, split it into **partial fractions**, and invert each term with the table. The **poles** of $Y(s)$ decide whether the response decays, oscillates or grows.',
    formula: "a(s^2Y-sy_0-y'_0)+b(sY-y_0)+cY=KX(s)\\ \\Rightarrow\\ Y(s)=\\sum_k\\frac{r_k}{s-p_k}\\ \\Rightarrow\\ y(t)=\\sum_k r_ke^{p_kt}",
    why: ['Exact solutions to validate numerical ODE solvers (Week 11).', 'Damping ratio $\\zeta$ predicts overshoot and ringing.', 'Transfer function $H(s)$ is the basis of filters and control.'],
    app: ['Series RLC step response', 'Switching 4 V onto $L=1$ H, $R=1\\ \\Omega$, $C=0.25$ F: poles $-0.5\\pm1.94j$ mean the capacitor voltage overshoots ~44 % before settling.'],
    method: ['Transform each term using $\\mathcal L\\{y\'\\}=sY-y_0$, $\\mathcal L\\{y\'\'\\}=s^2Y-sy_0-y\'_0$.', 'Solve algebraically for $Y(s)$.', 'Factor the denominator — find the poles.', 'Partial fractions: residue $r_k=\\lim_{s\\to p_k}(s-p_k)Y(s)$.', 'Invert term by term; combine complex pairs into $e^{\\sigma t}\\cos(\\omega t+\\phi)$.'],
    ex: ['ic', 'rc', 'rlc'],
    prob: (p) => ({ t: `Solve by Laplace transform (${p.input} input):`, m: `${p.a2 ? (p.a2 === 1 ? '' : p.a2) + "y''+" : ''}${p.a1}y'+${p.a0}y=${p.K}\\cdot${{ step: 'u(t)', impulse: '\\delta(t)', ramp: 't', sin: `\\sin ${p.w}t` }[p.input]},\\quad y(0)=${p.y0}${p.a2 ? `,\\ y'(0)=${p.v0}` : ''}` }),
    walk(p) {
      const R = NM.w10.laplaceIVP(p); const s = [st('Transform and collect $Y(s)$:', `Y(s)=\\frac{${polyTex(R.num)}}{${polyTex(R.D)}}`), st('Poles (roots of the denominator):', R.poles.map((z, k) => `p_${k + 1}=${cx(z)}`).join(',\\ '))];
      s.push(st('Residues (partial-fraction coefficients):', R.res.map((r, k) => `r_${k + 1}=${cx(r)}`).join(',\\ ')));
      if (p.a2) s.push(st(`Damping ratio $\\zeta=\\frac{b}{2\\sqrt{ac}}=${F(R.zeta, 4)}$ → ${R.zeta > 1 ? 'overdamped' : Math.abs(R.zeta - 1) < 1e-9 ? 'critically damped' : R.zeta > 0 ? 'underdamped' : 'undamped'}`));
      const t1 = p.tEnd / 4;
      s.push(st('Invert term by term: $y(t)=\\sum r_ke^{p_kt}$ (complex pairs combine into real cosines).', `y(${F(t1, 4)})=${F(R.y(t1), 7)},\\quad y(${F(p.tEnd, 4)})=${F(R.y(p.tEnd), 7)}`));
      s.push(st(`Answer: final value $y(\\infty)\\approx${F(R.y(p.tEnd * 5), 6)}$; response is ${p.a2 ? (R.zeta < 1 ? 'oscillatory with decay' : 'non-oscillatory') : 'exponential with τ = ' + F(p.a1 / p.a0, 4)}.`));
      return s;
    },
    seat: { preset: 'ic', params: { a2: 1, a1: 5, a0: 6, K: 12, y0: 0, v0: 0, input: 'step', tEnd: 5 }, title: 'Solve y″ + 5y′ + 6y = 12u(t)', ask: 'Zero initial conditions. Find $Y(s)$, its partial fractions and $y(t)$.' },
    hint: '$Y(s)=\\frac{12}{s(s+2)(s+3)}=\\frac2s-\\frac6{s+2}+\\frac4{s+3}$.',
  };

  C.conv = {
    tag: 'Output = input convolved with the impulse response.',
    what: 'The response of any linear time-invariant system is the **convolution** of its input with its impulse response: flip one signal, slide it, multiply, integrate. In the s-domain this becomes plain multiplication.',
    formula: '(f*g)(t)=\\int_0^tf(\\tau)\\,g(t-\\tau)\\,d\\tau,\\qquad\\mathcal L\\{f*g\\}=F(s)G(s)',
    why: ['Explains filters, echoes and blurring with one operation.', 'Unit step and delta are the building blocks of test signals.', 'Leads directly to FIR digital filters (DSP).'],
    app: ['Pulse through an RC low-pass', 'A 1-second logic pulse into an RC filter ($\\tau=0.5$ s) comes out rounded: the convolution shows exactly how much the edges are smeared.'],
    method: ['Write $f(\\tau)$ and the flipped, shifted $g(t-\\tau)$.', 'Find where both are non-zero (limits of integration).', 'Integrate the product for each $t$ (piecewise).', 'Check with $F(s)G(s)$ and inverse Laplace.'],
    ex: ['pp', 'step', 'rc'],
    prob: (p) => ({ t: `Compute $(f*g)(t)$ for $f=$ ${p.f} and $g=$ ${p.g}; evaluate at $t=0.5,\\ 1,\\ 2$.` }),
    walk(p) {
      const SIG = { step: 'IF(t>=0,1,0)', pulse: 'IF(AND(t>=0,t<=1),1,0)', exp: 'IF(t>=0,EXP(-t),0)', rc: 'IF(t>=0,EXP(-t/0.5)/0.5,0)', tri: 'IF(AND(t>=0,t<=2),1-ABS(t-1),0)', sin: 'IF(AND(t>=0,t<=2),SIN(PI()*t),0)' };
      const f = NM.F.compile(SIG[p.f], ['t']), g = NM.F.compile(SIG[p.g], ['t']);
      const y = (t) => N.quad((tau) => f(tau) * g(t - tau), 0, Math.max(t, 1e-9), 2000, 'trap');
      return [st('Definition:', '(f*g)(t)=\\int_0^t f(\\tau)\\,g(t-\\tau)\\,d\\tau'), st('Flip $g$ and slide it to $t$; the overlap with $f$ sets the limits.'), ...[0.5, 1, 2].map((t) => st(`At $t=${t}$:`, `(f*g)(${t})=${F(y(t), 6)}`)), st('Answer: in the s-domain $Y(s)=F(s)G(s)$ — invert to confirm the shape.')];
    },
    seat: { preset: 'step', params: { f: 'pulse', g: 'exp' }, title: 'Pulse into e^(−t)', ask: 'Show that a 1-second pulse convolved with $e^{-t}u(t)$ gives $1-e^{-t}$ for $0\\le t\\le1$ and $e^{-(t-1)}-e^{-t}$ for $t>1$, then check $t=2$.' },
    hint: 'For $t\\le1$: $\\int_0^t e^{-(t-\\tau)}d\\tau=1-e^{-t}$. For $t>1$ the pulse ends at $\\tau=1$: $\\int_0^1 e^{-(t-\\tau)}d\\tau=e^{-(t-1)}-e^{-t}$, so $(f*g)(2)=0.232544$.',
  };

  // ------------------------------------------------------------------ W11 one-step ODE
  C.ode1 = {
    tag: 'March an ODE forward in time, one step at a time.',
    what: 'One-step methods advance $y$ from $t_i$ to $t_{i+1}=t_i+h$ using slope samples. **Euler** uses one slope (error $O(h)$); **Heun** and **midpoint** use two ($O(h^2)$); **RK4** averages four ($O(h^4)$) — the standard workhorse.',
    formula: 'y_{i+1}=y_i+\\tfrac h6(k_1+2k_2+2k_3+k_4),\\ k_1=f(t_i,y_i),\\ k_2=f(t_i+\\tfrac h2,y_i+\\tfrac h2k_1),\\dots',
    why: ['Most real models (nonlinear, time-varying) have no closed-form solution.', 'Simulators, games and firmware all step ODEs forward.', 'Comparing with exact (Laplace) solutions shows order of accuracy.'],
    app: ['RC charging in firmware', 'A battery charger estimates capacitor voltage every millisecond with Euler; RK4 lets it take 10× larger steps for the same accuracy.'],
    method: ['Write $y\'=f(t,y)$, $y(t_0)=y_0$, choose $h$.', 'Compute the slope(s) $k_1,\\dots$ at the current point.', 'Advance $y_{i+1}=y_i+h\\cdot(\\text{weighted slope})$, $t_{i+1}=t_i+h$.', 'Repeat to the final time.', 'Compare with the exact solution: global error.'],
    ex: ['chapra', 'rc', 'motor'],
    prob: (p) => ({ t: `Solve with **${{ euler: 'Euler', heun: 'Heun', midpoint: 'midpoint', rk4: 'RK4' }[p.method || 'rk4']}**, $h=${p.h}$, from $t=${p.t0}$ to $${p.tEnd}$:`, m: `y'=${T(p.f).replace(/\\,/g, '')},\\quad y(${p.t0})=${p.y0}` }),
    walk(p) {
      const f = NM.F.compile(p.f, ['t', 'y']); const ex = p.exact ? NM.F.compile(p.exact, ['t']) : null; const m = p.method || 'rk4';
      const steps = Math.max(1, Math.round((p.tEnd - p.t0) / p.h)); const sol = N.odeSolve(f, p.t0, p.y0, p.h, steps, m); const s = [];
      sol.slice(1, 4).forEach((q, i) => s.push(st(`Step ${i + 1}: $t=${F(sol[i].t, 5)}\\to${F(q.t, 5)}$`, (q.k || []).map((k, j) => `k_${j + 1}=${F(k, 6)}`).join(',\\ ') + `\\ \\Rightarrow\\ y_{${i + 1}}=${F(q.y, 8)}`)));
      if (sol.length > 4) s.push(st(`… ${sol.length - 4} more steps the same way.`));
      const L = sol[sol.length - 1];
      s.push(st(`Answer: $y(${F(L.t, 5)})\\approx${F(L.y, 8)}$${ex ? ` (exact ${F(ex(L.t), 8)}, $\\varepsilon_t=${F(Math.abs((ex(L.t) - L.y) / ex(L.t)) * 100, 4)}\\%$)` : ''}`));
      return s;
    },
    seat: { preset: 'cool', params: { method: 'euler', h: 5, tEnd: 20 }, title: 'Cooling a heatsink', ask: 'A heatsink at 90 °C in 25 °C air: $T\'=-0.1(T-25)$. Use Euler with $h=5$ min to find $T(20)$, then repeat with Heun.' },
    hint: 'Euler step: $T_{i+1}=T_i-0.5(T_i-25)$ — the excess temperature halves every step. Exact: $25+65e^{-2}=33.80$ °C.',
  };

  C.odestab = {
    tag: 'Why a too-large step makes a simulation explode.',
    what: 'For $y\'=-\\lambda y$ each Euler step multiplies $y$ by $(1-h\\lambda)$. If $|1-h\\lambda|>1$ the numerical solution oscillates and grows even though the true solution decays: the method is **unstable**. Global error shrinks like $h^n$ for an order-$n$ method.',
    formula: 'y_{i+1}=(1-h\\lambda)y_i,\\qquad\\text{stable}\\iff h<\\frac2\\lambda',
    why: ['Fast circuit time constants (stiff systems) force tiny steps.', 'Explains simulator failures and the need for adaptive solvers.', 'Log–log error plots reveal a method\u2019s true order.'],
    app: ['Simulating a fast RC snubber', 'A 1 µs snubber inside a 10 ms motor simulation: Euler with $h=5$ µs blows up, so tools like SPICE use implicit methods.'],
    method: ['Identify $\\lambda$ (decay rate) of the stiffest component.', 'Compute the amplification factor $R(h\\lambda)$.', 'Check $|R|\\le1$; for Euler $h<2/\\lambda$.', 'Halve $h$ and measure the error ratio: 2 (Euler), 4 (Heun), 16 (RK4).'],
    ex: ['ok', 'osc', 'boom'],
    prob: (p) => ({ t: `For $y'=-${p.lam}y$, $y(0)=1$ and step $h=${p.h}$: is Euler stable? Compute 3 steps.` }),
    walk(p) {
      const r = 1 - p.h * p.lam; const y = [1, r, r * r, r ** 3];
      return [st('Amplification factor:', `1-h\\lambda=1-(${p.h})(${p.lam})=${F(r, 5)}`), st(`Stability limit: $h<2/\\lambda=${F(2 / p.lam, 5)}$ — here $h=${p.h}$ is ${p.h < 2 / p.lam ? 'inside (stable)' : 'outside (unstable)'}.`), st('Three Euler steps:', y.map((v, i) => `y_${i}=${F(v, 6)}`).join(',\\ ')),
        st(`Exact $e^{-\\lambda t}$ at $t=${F(3 * p.h, 4)}$: $${F(Math.exp(-p.lam * 3 * p.h), 6)}$.`), st(`Answer: Euler is ${Math.abs(r) <= 1 ? (r < 0 ? 'stable but oscillates' : 'stable') : '**unstable** — it grows by ' + F(Math.abs(r), 3) + '× every step'}.`)];
    },
    seat: { preset: 'ok', params: { lam: 20, h: 0.12 }, title: 'Stable or not?', ask: 'For $\\lambda=20$, what is the largest stable Euler step? Is $h=0.12$ stable? What happens with RK4?' },
    hint: '$2/\\lambda=0.1$. With $h=0.12$: $1-h\\lambda=-1.4$ — it oscillates and grows. RK4\u2019s limit is about $2.785/\\lambda$.',
  };

  // ------------------------------------------------------------------ W12
  C.odesys = {
    tag: 'Second-order circuits and machines as first-order systems.',
    what: 'Any higher-order ODE becomes a **system of first-order ODEs** by naming the derivatives as new states. RK4 then works on the whole state vector at once; plotting one state against another gives the **phase plane**.',
    formula: "my''+cy'+ky=F\\Rightarrow\\begin{cases}x_1'=x_2\\\\x_2'=\\frac{F-cx_2-kx_1}m\\end{cases},\\qquad\\mathbf y_{i+1}=\\mathbf y_i+\\tfrac h6(\\mathbf k_1+2\\mathbf k_2+2\\mathbf k_3+\\mathbf k_4)",
    why: ['RLC circuits, motors and mechanical systems are naturally 2nd order or coupled.', 'Same RK4 code solves any size of system.', 'Phase portraits reveal oscillation, damping and limit cycles.'],
    app: ['DC motor start-up', 'Armature current and shaft speed are coupled: $L\\,di/dt=V-Ri-K\\omega$, $J\\,d\\omega/dt=Ki-b\\omega$. RK4 shows the current spike at start-up.'],
    method: ['Define the state vector (e.g. $[i, v_C]$ or $[x, v]$).', 'Write $\\mathbf y\'=\\mathbf f(t,\\mathbf y)$.', 'Compute $\\mathbf k_1\\dots\\mathbf k_4$ as vectors.', 'Advance all states together.', 'Plot states vs time and against each other.'],
    ex: ['msd', 'rlc', 'motor'],
    prob: (p) => ({ t: `RK4 with $h=${p.h}$ from $(x,y)=(${p.x0},${p.y0})$:`, m: `\\begin{cases}x'=${T(p.f1)}\\\\y'=${T(p.f2)}\\end{cases}` }),
    walk(p) {
      const f1 = NM.F.compile(p.f1, ['t', 'x', 'y']), f2 = NM.F.compile(p.f2, ['t', 'x', 'y']); const Fv = (t, Y) => [f1(t, Y[0], Y[1]), f2(t, Y[0], Y[1])];
      const r = N.odeStep.rk4(Fv, 0, [p.x0, p.y0], p.h); const sol = N.odeSolve(Fv, 0, [p.x0, p.y0], p.h, Math.round(p.tEnd / p.h), 'rk4'); const L = sol[sol.length - 1];
      return [st('Name the states and write the vector ODE (shown above).'), ...r.k.map((k, j) => st(`$\\mathbf k_${j + 1}$:`, `(${F(k[0], 6)},\\ ${F(k[1], 6)})`)), st('First step:', `\\mathbf y_1=(${F(r.y[0], 8)},\\ ${F(r.y[1], 8)})`), st(`Answer: after ${sol.length - 1} steps, at $t=${F(L.t, 4)}$: $(${p.xn}, ${p.yn})=(${F(L.y[0], 6)},\\ ${F(L.y[1], 6)})$`)];
    },
    seat: { preset: 'msd', params: { f1: 'y', f2: '-9*x-0.6*y', x0: 1, y0: 0, h: 0.1, tEnd: 10 }, title: 'Mass–spring–damper by hand', ask: '$x\'\'+0.6x\'+9x=0$, $x(0)=1$, $x\'(0)=0$. Rewrite as a system and do one RK4 step with $h=0.1$.' },
    hint: 'States $x_1=x$, $x_2=x\'$: $\\mathbf k_1=(0,\\,-9)$, $\\mathbf k_2=(-0.45,\\,-8.7075)$.',
  };

  C.bvp = {
    tag: 'Conditions at both ends: shoot, or solve a tridiagonal system.',
    what: 'A **boundary value problem** fixes $y$ at both ends. The **shooting method** guesses the missing slope, integrates, and corrects (linear interpolation is exact for linear ODEs). The **finite-difference method** replaces $y\'\'$ with a difference quotient, giving a tridiagonal linear system.',
    formula: '\\frac{y_{i-1}-2y_i+y_{i+1}}{\\Delta x^2}=Py_i+Q,\\qquad z_3=z_1+\\frac{z_2-z_1}{y_2(L)-y_1(L)}\\big(y_b-y_1(L)\\big)',
    why: ['Steady temperatures along heat sinks, beams and rods.', 'Voltage along a lossy transmission line.', 'Links ODEs back to Week 4–6 linear solvers.'],
    app: ['Heat-sink pin temperature', 'Base at 85 °C (transistor case), tip at 30 °C: the temperature profile along the pin sets how much heat it removes.'],
    method: ['Shooting: guess $y\'(0)=z_1$, integrate to $L$, record $y_1(L)$.', 'Second guess $z_2\\to y_2(L)$.', 'Interpolate $z_3$; integrate again — hits $y_b$ for linear ODEs.', 'Finite difference: discretize into $n$ interior nodes.', 'Solve the tridiagonal system (Thomas).'],
    ex: ['rod', 'fin', 'cable'],
    prob: (p) => ({ t: `Solve $y''=${p.P}y${p.Q < 0 ? '' : '+'}${p.Q}$ on $[0,${p.L}]$ with $y(0)=${p.ya}$, $y(${p.L})=${p.yb}$.` }),
    walk(p) {
      const Fv = (x, Y) => [Y[1], p.P * Y[0] + p.Q]; const end = (z) => N.odeSolve(Fv, 0, [p.ya, z], p.L / 200, 200, 'rk4')[200].y[0];
      const e1 = end(p.z1), e2 = end(p.z2), z3 = p.z1 + ((p.z2 - p.z1) * (p.yb - e1)) / (e2 - e1);
      const n = p.n, dx = p.L / (n + 1); const a = Array(n).fill(1), b = Array(n).fill(-(2 + p.P * dx * dx)), c = Array(n).fill(1), d = Array(n).fill(p.Q * dx * dx); d[0] -= p.ya; d[n - 1] -= p.yb; const y = N.thomas(a, b, c, d);
      return [st(`Shot 1: $z_1=${p.z1}$ → $y(L)=${F(e1, 6)}$`), st(`Shot 2: $z_2=${p.z2}$ → $y(L)=${F(e2, 6)}$`), st('Interpolate the slope:', `z_3=${p.z1}+\\frac{${p.z2}-${p.z1}}{${F(e2, 5)}-${F(e1, 5)}}(${p.yb}-${F(e1, 5)})=${F(z3, 7)}`),
        st(`Finite differences with $n=${n}$, $\\Delta x=${F(dx, 5)}$: each row $y_{i-1}-${F(2 + p.P * dx * dx, 5)}y_i+y_{i+1}=${F(p.Q * dx * dx, 5)}$`), st('Solve the tridiagonal system:', y.map((v, i) => `y_${i + 1}=${F(v, 6)}`).join(',\\ ')), st(`Answer: initial slope $y'(0)=${F(z3, 6)}$; midpoint value $\\approx${F(y[Math.floor((n - 1) / 2)], 6)}$.`)];
    },
    seat: { preset: 'rod', params: { P: 0.04, Q: -0.8, L: 10, ya: 30, yb: 120, z1: 0, z2: 20, n: 4, ctx: 'Rod 10 m long, ends held at 30 °C and 120 °C, convective loss h′ = 0.04 to 20 °C air.' }, title: 'Heated rod with 4 interior nodes', ask: 'Set up the 4×4 finite-difference system for a rod with $h\'=0.04$, $T_a=20$, $T(0)=30$, $T(10)=120$ and solve it.' },
    hint: '$\\Delta x=2$: each row is $T_{i-1}-2.16T_i+T_{i+1}=-3.2$.',
  };

  C.heat = {
    tag: 'Watch heat diffuse — and watch a bad time step blow up.',
    what: 'The **1D heat equation** is a parabolic PDE. The explicit finite-difference (FTCS) scheme updates each interior node from its neighbours one time step later. It is stable only if $r=\\alpha\\Delta t/\\Delta x^2\\le\\tfrac12$.',
    formula: '\\frac{\\partial T}{\\partial t}=\\alpha\\frac{\\partial^2T}{\\partial x^2},\\qquad T_i^{\\ell+1}=T_i^\\ell+r\\big(T_{i+1}^\\ell-2T_i^\\ell+T_{i-1}^\\ell\\big)',
    why: ['Thermal design of boards, chips and enclosures.', 'Introduces PDE classification: elliptic, parabolic, hyperbolic.', 'The stability condition limits every explicit simulation.'],
    app: ['Hot spot cooling on a PCB trace', 'A trace heated by a current pulse cools by conduction toward its 25 °C pads; the explicit scheme predicts how fast the hot spot fades.'],
    method: ['Choose $\\Delta x=L/n_x$ and $\\Delta t$; compute $r$.', 'Check $r\\le0.5$ (else reduce $\\Delta t$).', 'Set initial values and fixed boundary temperatures.', 'Update every interior node with the formula.', 'Repeat for each time level.'],
    ex: ['rod', 'unstable', 'pcb'],
    prob: (p) => ({ t: `Rod $L=${p.L}$, $\\alpha=${p.alpha}$, $n_x=${p.nx}$, $\\Delta t=${p.dt}$, ends at ${p.TL} and ${p.TR}, initial $T(x,0)=${T(p.init)}$. Advance two time steps.` }),
    walk(p) {
      const run = NM.w12.heatRun({ ...p, steps: 2 }); const r = run.r;
      return [st(`$\\Delta x=${F(run.dx, 5)}$; stability ratio:`, `r=\\frac{${p.alpha}\\times${p.dt}}{${F(run.dx, 4)}^2}=${F(r, 5)}`), st(r <= 0.5 ? '$r\\le0.5$ — stable.' : '$r>0.5$ — **unstable**: errors will flip sign and grow.'), st('Initial profile:', run.rows[0].map((v) => F(v, 4)).join(',\\ ')),
        st('Time step 1:', run.rows[1].map((v) => F(v, 4)).join(',\\ ')), st('Time step 2:', run.rows[2].map((v) => F(v, 4)).join(',\\ ')), st(`Answer: after two steps node 1 is $${F(run.rows[2][1], 6)}$.`)];
    },
    seat: { preset: 'rod', params: { nx: 5, dt: 1, alpha: 0.01, L: 1, TL: 100, TR: 0, init: '0*x' }, title: 'Two explicit steps by hand', ask: 'Rod with 5 segments, $\\alpha=0.01$, $\\Delta t=1$, left end 100, right end 0, initially 0. Compute $r$ and two time levels.' },
    hint: '$\\Delta x=0.2$, $r=0.25$. Only node 1 changes in the first step: $T_1=0.25(100+0)+0.5(0)=25$.',
  };

  // ------------------------------------------------------------------ W13
  C.fseries = {
    tag: 'Every periodic signal is a sum of sines and cosines.',
    what: 'A **Fourier series** writes a periodic signal as a DC term plus harmonics at integer multiples of the fundamental. The Euler formulas give each coefficient; symmetry (even/odd) halves the work. Near jumps the partial sums overshoot by about 9 % — the **Gibbs phenomenon**.',
    formula: 'f(t)=\\frac{a_0}2+\\sum_{n=1}^{\\infty}\\big(a_n\\cos n\\omega_0t+b_n\\sin n\\omega_0t\\big),\\quad b_n=\\frac2T\\int_{-T/2}^{T/2}f(t)\\sin n\\omega_0t\\,dt',
    why: ['Clock and PWM signals are rich in harmonics → EMI.', 'Rectifier outputs: DC value plus ripple harmonics.', 'Foundation for the DFT/FFT used in all DSP.'],
    app: ['Harmonics of a digital clock', 'A 10 MHz square clock contains 30, 50, 70 MHz… with amplitudes $\\frac{4}{n\\pi}$ — the frequencies an EMC test lab will find.'],
    method: ['Identify period $T$, $\\omega_0=2\\pi/T$ and symmetry.', 'Compute $a_0$ (average value).', 'Compute $a_n$ (even part) and $b_n$ (odd part) with the Euler formulas.', 'Write the partial sum with $N$ terms.', 'Check convergence; note Gibbs overshoot at jumps.'],
    ex: ['sq', 'tri', 'half'],
    prob: (p) => ({ t: `Find the Fourier coefficients of the ${NM.w13.WAVES[p.wave].label.toLowerCase()} (amplitude ${p.A}, period ${F(p.T, 5)}) and the 5-term partial sum at $t=T/4$.` }),
    walk(p) {
      const Cf = NM.w13.coeffs(p.wave, p.T, p.A, p.duty, 7); const t = p.T / 4, w0 = (2 * Math.PI) / p.T;
      const S = (K) => Cf.a[0] / 2 + Array.from({ length: K }, (_, i) => i + 1).reduce((s, n) => s + Cf.a[n] * Math.cos(n * w0 * t) + Cf.b[n] * Math.sin(n * w0 * t), 0);
      return [st(`Symmetry: ${NM.w13.WAVES[p.wave].sym}.`), st('Average value:', `\\frac{a_0}2=${F(Cf.a[0] / 2, 6)}`), st('Cosine coefficients:', Cf.a.slice(1, 6).map((v, i) => `a_${i + 1}=${F(v, 5)}`).join(',\\ ')), st('Sine coefficients:', Cf.b.slice(1, 6).map((v, i) => `b_${i + 1}=${F(v, 5)}`).join(',\\ ')),
        st('Known closed form:', NM.w13.WAVES[p.wave].tex), st(`Answer: partial sums at $t=T/4$: $S_1=${F(S(1), 5)}$, $S_3=${F(S(3), 5)}$, $S_5=${F(S(5), 5)}$ (true $f=${F(NM.w13.WAVES[p.wave].f(t, p.T, p.A, p.duty), 5)}$)`)];
    },
    seat: { preset: 'saw', params: { wave: 'saw', A: 2 }, title: 'Sawtooth coefficients', ask: 'For a sawtooth of amplitude 2 and period $2\\pi$, compute $b_1$, $b_2$, $b_3$ and explain why every $a_n=0$.' },
    hint: 'The sawtooth is odd, so only sines appear: $b_n=\\frac{2A}{\\pi}\\frac{(-1)^{n+1}}n$.',
  };

  C.dft = {
    tag: 'From sampled data to a frequency spectrum.',
    what: 'The **DFT** correlates $N$ samples with $N$ complex sinusoids; $|X_k|$ is the strength of frequency $f_k=k f_s/N$. The **FFT** computes it in $N\\log_2N$ operations. Frequencies above $f_s/2$ **alias** to lower ones.',
    formula: 'X_k=\\sum_{n=0}^{N-1}x_ne^{-j2\\pi kn/N},\\quad f_k=\\frac{kf_s}N,\\quad\\Delta f=\\frac{f_s}N,\\quad f_{Nyq}=\\frac{f_s}2',
    why: ['Find vibration or mains-hum frequencies in sensor data.', 'Choose sampling rate and record length correctly.', 'Frequency-domain filtering removes noise.'],
    app: ['Detecting 60 Hz hum in an ECG front-end', 'Sampling at 500 Hz for 2 s gives 0.5 Hz bins; a spike at 60 Hz reveals mains interference to notch out.'],
    method: ['Choose $f_s\\ge2f_{max}$ and $N$ (resolution $\\Delta f=f_s/N$).', 'Sample $x_n=x(n/f_s)$.', 'Compute $X_k$ (FFT).', 'Convert to single-sided amplitude $2|X_k|/N$.', 'Read peaks at $f_k=kf_s/N$; check for aliases.'],
    ex: ['small', 'two', 'alias'],
    prob: (p) => ({ t: `A signal with components at ${[p.f1, p.f2, p.f3].filter((f, i) => [p.A1, p.A2, p.A3][i]).join(', ')} Hz is sampled at $f_s=${p.fs}$ Hz with $N=${p.N}$ samples. Find $\\Delta f$, the Nyquist frequency and where each peak appears.` }),
    walk(p) {
      const comps = [[p.f1, p.A1], [p.f2, p.A2], [p.f3, p.A3]].filter((c) => c[1]); const df = p.fs / p.N;
      const s = [st('Frequency resolution and Nyquist limit:', `\\Delta f=\\frac{${p.fs}}{${p.N}}=${F(df, 5)}\\text{ Hz},\\quad f_{Nyq}=${p.fs / 2}\\text{ Hz}`)];
      comps.forEach(([f0, A]) => { const fa = Math.abs(f0 - Math.round(f0 / p.fs) * p.fs); s.push(st(`${f0} Hz (amplitude ${A}): ${f0 > p.fs / 2 ? `**aliases** to $|${f0}-${Math.round(f0 / p.fs)}(${p.fs})|=${F(fa, 5)}$ Hz` : 'below Nyquist'} → bin $k=${F(fa / df, 4)}$`)); });
      const x = Array.from({ length: p.N }, (_, n) => p.dc + comps.reduce((a, [f0, A]) => a + A * Math.sin((2 * Math.PI * f0 * n) / p.fs), 0)); const [re, im] = N.dft(x);
      const amp = re.slice(0, p.N / 2 + 1).map((r, k) => ({ k, a: ((k === 0 || k === p.N / 2 ? 1 : 2) * Math.hypot(r, im[k])) / p.N })).sort((u, v) => v.a - u.a).slice(0, 3);
      s.push(st('Largest FFT bins:', amp.map((q) => `k=${q.k}\\ (${F(q.k * df, 5)}\\text{ Hz}):\\ ${F(q.a, 4)}`).join(',\\quad ')));
      s.push(st(`Answer: peaks at ${amp.filter((q) => q.a > 0.05).map((q) => F(q.k * df, 5) + ' Hz').join(', ')}.`));
      return s;
    },
    seat: { preset: 'alias', params: { f1: 50, A1: 1, f2: 900, A2: 0.5, fs: 1000, N: 100 }, title: 'Where do the peaks appear?', ask: '50 Hz and 900 Hz tones sampled at 1 kHz with $N=100$. Find $\\Delta f$ and the bin of each peak.' },
    hint: '$\\Delta f=10$ Hz. 900 Hz is above Nyquist (500 Hz) and folds to $1000-900=100$ Hz.',
  };
})();
