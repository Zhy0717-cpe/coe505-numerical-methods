/* Week 4 — Matrix Algebra & Direct Methods for Linear Systems (CLO 2) */
(function () {
  const NM = window.NM, html = NM.html, N = NM.N, fmt = NM.fmt;
  const { useMemo } = React;
  const { Tex, Panel, Callout, Stat, Two, NumIn, Slider, Sel, Seg, Check, MatIn, Table, useStepper, Player, Plot, MatrixView } = NM.ui;
  const { SheetBuilder } = NM.Sheet;
  const { addr, idxToCol } = NM.F;
  const texM = (M, dp = 4) => '\\begin{bmatrix}' + M.map((r) => r.map((v) => fmt(Math.abs(v) < 1e-13 ? 0 : v, dp)).join(' & ')).join('\\\\') + '\\end{bmatrix}';
  const texV = (v, dp = 5) => texM(v.map((x) => [x]), dp);
  const pyM = (M) => '[' + M.map((r) => '[' + r.join(', ') + ']').join(',\n              ') + ']';

  const SYS = [
    { id: 'mesh', label: '3-mesh resistor circuit', desc: 'Mesh currents I₁, I₂, I₃ (A); R in Ω, sources in V', params: { A: [[30, -20, 0], [-20, 65, -15], [0, -15, 40]], b: [12, 0, -6], ctx: 'mesh' } },
    { id: 'nodal', label: 'Nodal analysis (G·V = I)', params: { A: [[7, -2, -1], [-2, 6, -3], [-1, -3, 5]], b: [10, 0, 5], ctx: 'nodal' } },
    { id: 'chapra', label: 'Chapra 3×3 (x = 3, −2.5, 7)', params: { A: [[3, -0.1, -0.2], [0.1, 7, -0.3], [0.3, -0.2, 10]], b: [7.85, -19.3, 71.4], ctx: '' } },
    { id: 'zeropiv', label: 'Zero pivot — needs pivoting', params: { A: [[0, 2, 3], [4, 6, 7], [2, -3, 6]], b: [8, -3, 5], ctx: '' } },
    { id: 'spd4', label: '4×4 symmetric positive definite', params: { A: [[4, -1, 0, 1], [-1, 4, -1, 0], [0, -1, 4, -1], [1, 0, -1, 4]], b: [1, 2, 3, 4], ctx: '' } },
    { id: 'spd3', label: 'SPD 3×3 (Cholesky textbook)', params: { A: [[6, 15, 55], [15, 55, 225], [55, 225, 979]], b: [76, 295, 1259], ctx: '' } },
    { id: 'two', label: '2×2 system', params: { A: [[2, 1], [1, 3]], b: [3, 5], ctx: '' } },
  ];
  const ctxNote = (ctx) => ctx === 'mesh' ? html`<${Callout} kind="eng" title="Mesh analysis (KVL)">Each row is KVL around one mesh: <${Tex} tex="(\\textstyle\\sum R)I_k-\\sum R_{shared}I_j=V_k" />. The matrix is symmetric and diagonally dominant — ideal for elimination and iterative solvers. x = mesh currents in A.<//>`
    : ctx === 'nodal' ? html`<${Callout} kind="eng" title="Nodal analysis (KCL)">Each row is KCL at a node: <${Tex} tex="\\mathbf{G}\\mathbf{V}=\\mathbf{I}" />, Gᵢᵢ = sum of conductances at node i, Gᵢⱼ = −(conductance between i and j). x = node voltages.<//>` : null;
  function resize(A, b, n) { const A2 = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (A[i] && A[i][j] !== undefined ? A[i][j] : i === j ? 1 : 0))); const b2 = Array.from({ length: n }, (_, i) => (b[i] !== undefined ? b[i] : 1)); return { A: A2, b: b2 }; }
  function SysInput({ p, set }) {
    return html`<${Panel} title="System A x = b" right=${html`<${Seg} small value=${p.A.length} options=${[[2, '2×2'], [3, '3×3'], [4, '4×4']]} onChange=${(n) => set(resize(p.A, p.b, +n))} />`}>
      <${MatIn} M=${p.A} b=${p.b} onChange=${(A) => set({ A })} onB=${(b) => set({ b })} /><//>`;
  }

  // ---------------------------------------------------------------- Matrix algebra & Cramer
  function AlgView({ p, set, pkey }) {
    const A = p.A, b = p.b, n = A.length;
    const d = N.det(A), inv = N.inv(A), rk = N.rank(A), rkAug = N.rank(A.map((r, i) => [...r, b[i]]));
    const steps = useMemo(() => [{ i: -1 }, ...A.map((_, i) => ({ i, Ai: A.map((r, k) => r.map((v, j) => (j === i ? b[k] : v))) }))], [pkey]);
    const s = useStepper(steps.length, pkey, { ms: 1400 }); const st = steps[s.k];
    const xs = steps.slice(1).map((q) => N.det(q.Ai) / d);
    const kind = Math.abs(d) < 1e-12 ? (rk === rkAug ? 'infinitely many solutions' : 'no solution (inconsistent)') : 'unique solution';
    return html`<${Two} left=${html`
      <${SysInput} p=${p} set=${set} />
      ${ctxNote(p.ctx)}
      <${Panel} title="Properties"><div class="stats">
        <${Stat} label="det A" value=${fmt(d, 6)} tone=${Math.abs(d) < 1e-12 ? 'bad' : ''} /><${Stat} label="rank A" value=${rk} /><${Stat} label="rank [A|b]" value=${rkAug} />
        <${Stat} label="‖A‖∞" value=${fmt(N.matNorm(A, 'inf'), 5)} /><${Stat} label="‖A‖₁" value=${fmt(N.matNorm(A, '1'), 5)} /><${Stat} label="‖A‖F" value=${fmt(N.matNorm(A, 'F'), 5)} />
        <${Stat} label="cond∞(A)" value=${fmt(N.cond(A), 5)} tone=${N.cond(A) > 1e4 ? 'bad' : 'good'} /><${Stat} label="symmetric?" value=${A.every((r, i) => r.every((v, j) => Math.abs(v - A[j][i]) < 1e-12)) ? 'yes' : 'no'} /><${Stat} label="diag. dominant?" value=${N.diagDominant(A) ? 'yes' : 'no'} />
      </div>
      <${Callout} kind=${kind === 'unique solution' ? 'ok' : 'bad'} title=${'Existence & uniqueness: ' + kind}>det A ≠ 0 ⇔ rank A = n ⇔ A⁻¹ exists ⇔ unique solution. If rank A = rank [A|b] ${'<'} n there are infinitely many solutions; if rank A ${'<'} rank [A|b] there is none.<//><//>
    `} right=${html`
      <${Panel} title="Cramer's rule, one unknown at a time">
        <${Player} s=${s} label="step" />
        <div class="step-desc">${st.i < 0 ? `Step 0: compute D = det A = ${fmt(d, 8)}` : `x${st.i + 1} = det(A${st.i + 1}) / det(A) — replace column ${st.i + 1} of A with b`}</div>
        <div class="flex gap-4 flex-wrap items-center">
          ${st.i < 0 ? html`<${MatrixView} M=${A} label="A" />` : html`<${MatrixView} M=${st.Ai} label=${'A_{' + (st.i + 1) + '}'} hiCells=${(i, j) => j === st.i} />`}
          <div class="eqs">${st.i < 0 ? html`<${Tex} block tex=${`D=\\det A=${fmt(d, 8)}`} />` : html`<${Tex} block tex=${`x_{${st.i + 1}}=\\frac{\\det A_{${st.i + 1}}}{D}=\\frac{${fmt(N.det(st.Ai), 7)}}{${fmt(d, 7)}}=${fmt(xs[st.i], 8)}`} />`}</div>
        </div>
        <div class="stats mt-2">${xs.slice(0, Math.max(0, s.k)).map((x, i) => html`<${Stat} key=${i} label=${'x' + (i + 1)} value=${fmt(x, 8)} tone="good" />`)}</div>
      <//>
      <div class="cols2">
        <${Panel} title="Transpose & inverse"><div class="eqs"><${Tex} block tex=${'A^T=' + texM(N.T(A))} />${inv ? html`<${Tex} block tex=${'A^{-1}=' + texM(inv, 5)} /><${Tex} block tex=${'\\mathbf{x}=A^{-1}\\mathbf{b}=' + texV(N.matVec(inv, b), 7)} />` : html`<b class="badge-bad">A is singular — no inverse</b>`}</div><//>
        <${Panel} title="Check: A·A⁻¹ = I and residual"><div class="eqs">${inv ? html`<${Tex} block tex=${'AA^{-1}=' + texM(N.matMul(A, inv), 3)} /><${Tex} block tex=${'\\|A\\mathbf{x}-\\mathbf{b}\\|_\\infty=' + fmt(N.normInf(N.matVec(A, N.matVec(inv, b)).map((v, i) => v - b[i])), 3)} />` : null}
          <${Tex} block tex="\\|A\\|_\\infty=\\max_i\\sum_j|a_{ij}|,\\ \\ \\text{cond}(A)=\\|A\\|\\,\\|A^{-1}\\|" /></div><//>
      </div>`} />`;
  }
  function algSheet(p) {
    const A = p.A, b = p.b, n = A.length; const S = new SheetBuilder(); S.title_('A1', "Matrix algebra with Excel array functions + Cramer's rule");
    S.label('A3', 'A'); A.forEach((r, i) => r.forEach((v, j) => S.input(addr(1 + j, 2 + i), v)));
    S.label(addr(n + 2, 2), 'b'); b.forEach((v, i) => S.input(addr(n + 3, 2 + i), v));
    const rngA = `$B$3:$${idxToCol(n)}$${2 + n}`, rngb = `$${idxToCol(n + 3)}$3:$${idxToCol(n + 3)}$${2 + n}`;
    let r = 3 + n; S.label('A' + (r + 1), 'det A'); S.out('B' + (r + 1), `=MDETERM(${rngA})`); const detRef = '$B$' + (r + 1);
    r += 2; S.label('A' + (r + 1), 'A⁻¹ = MINVERSE'); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.set(addr(1 + j, r + i), `=INDEX(MINVERSE(${rngA}),${i + 1},${j + 1})`);
    const rInv = r; r += n + 1;
    S.label('A' + (r + 1), 'Aᵀ'); for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.set(addr(1 + j, r + i), '=' + addr(1 + i, 2 + j)); r += n + 1;
    S.label('A' + (r + 1), 'x = A⁻¹b (MMULT)'); for (let i = 0; i < n; i++) S.out(addr(1, r + i), `=INDEX(MMULT(B${rInv + 1}:${idxToCol(n)}${rInv + n},${rngb}),${i + 1},1)`); r += n + 1;
    S.label('A' + (r + 1), '‖A‖∞ (max row sum)'); S.set('B' + (r + 1), '=MAX(' + A.map((_, i) => `SUM(ABS(B${3 + i}:${idxToCol(n)}${3 + i}))`).join(',') + ')');
    S.label('A' + (r + 2), '‖A⁻¹‖∞'); S.set('B' + (r + 2), '=MAX(' + A.map((_, i) => `SUM(ABS(B${rInv + 1 + i}:${idxToCol(n)}${rInv + 1 + i}))`).join(',') + ')');
    S.label('A' + (r + 3), 'cond∞ = ‖A‖‖A⁻¹‖'); S.out('B' + (r + 3), `=B${r + 1}*B${r + 2}`);
    // Cramer blocks to the right
    const c0 = n + 6; S.title_(addr(c0, 0), "Cramer's rule: Aᵢ = A with column i replaced by b");
    let rr = 2;
    for (let k = 0; k < n; k++) {
      S.at(c0, rr, `A${k + 1}`, { cls: 'label' });
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) S.set(addr(c0 + 1 + j, rr + i), j === k ? '=' + addr(n + 3, 2 + i) : '=' + addr(1 + j, 2 + i));
      S.at(c0 + n + 2, rr, `x${k + 1} =`, { cls: 'label' }); S.at(c0 + n + 3, rr, `=MDETERM(${addr(c0 + 1, rr)}:${addr(c0 + n, rr + n - 1)})/${detRef}`, { cls: 'out' });
      rr += n + 1;
    }
    S.note('INDEX(MINVERSE(range), i, j) pulls one element of the inverse — works in every Excel version. In Excel 365 you can type =MINVERSE(range) once and it spills.');
    S.note('Highlighted column in each Aᵢ block references b; everything else references A, so editing A or b updates all determinants.');
    return S.build();
  }
  function algPy(p) {
    return `# Matrix algebra with NumPy + Cramer's rule
import numpy as np

A = np.array(${pyM(p.A)}, dtype=float)
b = np.array([${p.b.join(', ')}], dtype=float)
n = len(b)

print("A^T =\\n", A.T)
print("det(A)  =", np.linalg.det(A))
print("rank(A) =", np.linalg.matrix_rank(A), "  rank([A|b]) =", np.linalg.matrix_rank(np.column_stack([A, b])))
Ainv = np.linalg.inv(A)
print("A^-1 =\\n", np.round(Ainv, 6))
print("A @ A^-1 =\\n", np.round(A @ Ainv, 12))
for kind in (1, np.inf, 'fro'):
    print(f"norm {str(kind):>4}: {np.linalg.norm(A, kind):.6g}   cond: {np.linalg.cond(A, kind):.6g}")

# Cramer's rule
D = np.linalg.det(A)
x = np.empty(n)
for i in range(n):
    Ai = A.copy(); Ai[:, i] = b
    x[i] = np.linalg.det(Ai) / D
    print(f"x{i+1} = det(A{i+1})/D = {np.linalg.det(Ai):.6g}/{D:.6g} = {x[i]:.8f}")
print("numpy.linalg.solve :", np.linalg.solve(A, b))
print("residual ||Ax - b|| =", np.linalg.norm(A @ x - b))
`;
  }

  // ---------------------------------------------------------------- Gaussian elimination / Gauss-Jordan
  function GaussView({ p, set, pkey }) {
    const steps = useMemo(() => N.gaussSteps(p.A, p.b, { pivot: p.pivot, jordan: p.jordan }), [pkey]);
    const s = useStepper(steps.length, pkey, { ms: 1300 }); const st = steps[s.k];
    const n = p.A.length; const x = steps.x;
    const ref = N.solve(p.A, p.b);
    const ops = p.jordan ? `\\approx n^3/2 = ${Math.round(n ** 3 / 2)}` : `\\approx 2n^3/3 = ${Math.round((2 * n ** 3) / 3)}`;
    return html`<${Two} left=${html`
      <${SysInput} p=${p} set=${set} />
      <${Panel} title="Options"><div class="flex gap-3 flex-wrap">
        <${Check} label="Partial pivoting" value=${p.pivot} onChange=${(v) => set({ pivot: v })} /><${Check} label="Gauss–Jordan (reduce to I)" value=${p.jordan} onChange=${(v) => set({ jordan: v })} /></div>
        <div class="eqs"><${Tex} block tex="a_{ij}\\leftarrow a_{ij}-\\frac{a_{ik}}{a_{kk}}a_{kj}\\quad(\\text{forward elimination})" />
        ${p.jordan ? null : html`<${Tex} block tex="x_i=\\frac{b_i-\\sum_{j>i}a_{ij}x_j}{a_{ii}}\\quad(\\text{back substitution})" />`}
        <${Tex} block tex=${'\\text{flops}' + ops} /></div><//>
      ${ctxNote(p.ctx)}
      <${Callout} kind="warn" title="Why pivot?">A zero (or tiny) pivot aₖₖ makes the multiplier aᵢₖ/aₖₖ blow up — division by zero or catastrophic round-off. Partial pivoting swaps in the row with the largest |aᵢₖ|. Try the "Zero pivot" preset with pivoting off.<//>
    `} right=${html`
      <${Panel} title=${p.jordan ? 'Gauss–Jordan elimination' : 'Gaussian elimination with back substitution'} right=${html`<span class="mono">${s.k + 1} / ${steps.length}</span>`}>
        <${Player} s=${s} label="operation" />
        <div class="step-desc">${st.desc}</div>
        <div class="flex justify-center"><${MatrixView} M=${st.M} aug=${n} hiRow=${st.row} pivotRow=${st.k} pivotCol=${st.k} swap=${st.swap} dp=${5} label="[A\\,|\\,\\mathbf{b}]" /></div>
        ${st.fail ? html`<${Callout} kind="bad" title="Elimination breaks down">Zero pivot encountered. Turn on partial pivoting.<//>` : null}
        ${st.x ? html`<div class="stats mt-2 justify-center">${st.x.map((v, i) => (i >= st.back ? html`<${Stat} key=${i} label=${'x' + (i + 1)} value=${fmt(v, 8)} tone="good" />` : null))}</div>` : null}
      <//>
      <${Panel} title="Result vs library solver (numpy.linalg.solve)">
        <${Table} rows=${p.A.map((_, i) => ({ i: 'x' + (i + 1), g: x ? x[i] : NaN, r: ref[i], d: x ? Math.abs(x[i] - ref[i]) : NaN }))} cols=${[{ k: 'i', label: 'unknown' }, { k: 'g', label: 'this method', dp: 10 }, { k: 'r', label: 'library', dp: 10 }, { k: 'd', label: '|difference|' }]} />
      <//>`} />`;
  }
  function gaussSheet(p) {
    const A = p.A, b = p.b, n = A.length; const S = new SheetBuilder();
    S.title_('A1', (p.jordan ? 'Gauss–Jordan' : 'Gaussian elimination') + (p.pivot ? ' with partial pivoting' : ' (no pivoting)') + ' — every cell is a formula on the block above');
    const W = n + 1; let r = 2;
    S.label(addr(0, r), 'Step 0 [A|b]'); A.forEach((row, i) => { row.forEach((v, j) => S.input(addr(1 + j, r + i), v)); S.input(addr(1 + n, r + i), b[i]); });
    let prev = r; r += n + 1;
    // replay pivot decisions on numbers
    const M = A.map((row, i) => [...row, b[i]]);
    for (let k = 0; k < n; k++) {
      if (p.pivot) {
        let piv = k; for (let i = k + 1; i < n; i++) if (Math.abs(M[i][k]) > Math.abs(M[piv][k])) piv = i;
        if (piv !== k) {
          [M[piv], M[k]] = [M[k], M[piv]];
          S.label(addr(0, r), `swap R${k + 1}↔R${piv + 1}`);
          for (let i = 0; i < n; i++) { const src = i === k ? piv : i === piv ? k : i; for (let j = 0; j < W; j++) S.set(addr(1 + j, r + i), '=' + addr(1 + j, prev + src)); }
          prev = r; r += n + 1;
        }
      }
      if (p.jordan) {
        const pv = M[k][k]; for (let j = 0; j < W; j++) M[k][j] /= pv;
        for (let i = 0; i < n; i++) if (i !== k) { const f = M[i][k]; for (let j = 0; j < W; j++) M[i][j] -= f * M[k][j]; }
        S.label(addr(0, r), `normalize & clear col ${k + 1}`);
        const pr = (j) => `${addr(1 + j, prev + k)}/${'$' + idxToCol(1 + k) + '$' + (prev + k + 1)}`;
        for (let i = 0; i < n; i++) for (let j = 0; j < W; j++) S.set(addr(1 + j, r + i), i === k ? '=' + pr(j) : `=${addr(1 + j, prev + i)}-${addr(1 + k, prev + i)}*(${pr(j)})`);
      } else {
        for (let i = k + 1; i < n; i++) { const f = M[i][k] / M[k][k]; for (let j = 0; j < W; j++) M[i][j] -= f * M[k][j]; }
        S.label(addr(0, r), `eliminate col ${k + 1}`);
        for (let i = 0; i < n; i++) for (let j = 0; j < W; j++) S.set(addr(1 + j, r + i), i <= k ? '=' + addr(1 + j, prev + i) : `=${addr(1 + j, prev + i)}-${addr(1 + k, prev + i)}/$${idxToCol(1 + k)}$${prev + k + 1}*${addr(1 + j, prev + k)}`);
      }
      prev = r; r += n + 1;
    }
    S.hdr(r, 0, ['unknown', 'value']); r++;
    for (let i = n - 1; i >= 0; i--) {
      const rowX = r + i; let fml;
      if (p.jordan) fml = '=' + addr(1 + n, prev + i);
      else { let sum = ''; for (let j = i + 1; j < n; j++) sum += `-${addr(1 + j, prev + i)}*B${r + j + 1}`; fml = `=(${addr(1 + n, prev + i)}${sum})/${addr(1 + i, prev + i)}`; }
      S.at(0, rowX, 'x' + (i + 1), { cls: 'label' }); S.at(1, rowX, fml, { cls: 'out' });
    }
    S.note('The orange input cells are the original augmented matrix. Pivot row choices were made for the current numbers; if you edit A so a different row should be the pivot, re-pick the preset or edit A in the Animation view.');
    S.note(p.jordan ? 'Gauss–Jordan: the last block is [I | x], so x is read directly from the right column.' : 'Back substitution starts from the last row of the upper-triangular block.');
    return S.build();
  }
  function gaussPy(p) {
    return `# Gaussian elimination with partial pivoting (and Gauss-Jordan), verified with NumPy
import numpy as np

A = np.array(${pyM(p.A)}, dtype=float)
b = np.array([${p.b.join(', ')}], dtype=float)

def gauss_pp(A, b, pivot=True, verbose=True):
    n = len(b)
    M = np.column_stack([A.astype(float), b.astype(float)])
    for k in range(n - 1):
        if pivot:
            p = k + np.argmax(np.abs(M[k:, k]))
            if p != k:
                M[[k, p]] = M[[p, k]]
                if verbose: print(f"swap R{k+1} <-> R{p+1}")
        if M[k, k] == 0:
            raise ZeroDivisionError("zero pivot - use partial pivoting")
        for i in range(k + 1, n):
            factor = M[i, k] / M[k, k]
            M[i, k:] -= factor * M[k, k:]
            if verbose: print(f"R{i+1} <- R{i+1} - ({factor:.6g}) R{k+1}")
    if verbose: print("upper triangular [U|c]:\\n", np.round(M, 6))
    x = np.zeros(n)
    for i in range(n - 1, -1, -1):               # back substitution
        x[i] = (M[i, -1] - M[i, i+1:n] @ x[i+1:]) / M[i, i]
    return x

def gauss_jordan(A, b):
    n = len(b)
    M = np.column_stack([A.astype(float), b.astype(float)])
    for k in range(n):
        p = k + np.argmax(np.abs(M[k:, k])); M[[k, p]] = M[[p, k]]
        M[k] /= M[k, k]
        for i in range(n):
            if i != k:
                M[i] -= M[i, k] * M[k]
    return M[:, -1]

x = gauss_pp(A, b, pivot=${p.pivot ? 'True' : 'False'})
print("\\nGaussian elimination x =", x)
print("Gauss-Jordan         x =", gauss_jordan(A, b))
print("numpy.linalg.solve   x =", np.linalg.solve(A, b))
print("residual ||Ax-b||       =", np.linalg.norm(A @ x - b))
`;
  }

  // ---------------------------------------------------------------- LU / Cholesky
  function luSteps(A, method) {
    const n = A.length; const steps = []; const L = A.map((r) => r.map(() => NaN)), U = A.map((r) => r.map(() => NaN));
    const snap = (desc, tex, cell) => steps.push({ L: L.map((r) => r.slice()), U: U.map((r) => r.slice()), desc, tex, cell });
    if (method === 'doolittle') {
      for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) U[i][j] = 0; for (let i = 0; i < n; i++) { L[i][i] = 1; for (let j = i + 1; j < n; j++) L[i][j] = 0; }
      snap('Doolittle: L has 1s on its diagonal', 'A=LU,\\ \\ l_{ii}=1');
      for (let i = 0; i < n; i++) {
        for (let k = i; k < n; k++) { let s = 0, t = ''; for (let j = 0; j < i; j++) { s += L[i][j] * U[j][k]; t += `-(${fmt(L[i][j], 4)})(${fmt(U[j][k], 4)})`; } U[i][k] = A[i][k] - s; snap(`u${i + 1}${k + 1}`, `u_{${i + 1}${k + 1}}=a_{${i + 1}${k + 1}}-\\sum_{j<${i + 1}}l_{${i + 1}j}u_{j${k + 1}}=${fmt(A[i][k], 5)}${t}=${fmt(U[i][k], 6)}`, ['U', i, k]); }
        for (let k = i + 1; k < n; k++) { let s = 0, t = ''; for (let j = 0; j < i; j++) { s += L[k][j] * U[j][i]; t += `-(${fmt(L[k][j], 4)})(${fmt(U[j][i], 4)})`; } L[k][i] = (A[k][i] - s) / U[i][i]; snap(`l${k + 1}${i + 1}`, `l_{${k + 1}${i + 1}}=\\frac{a_{${k + 1}${i + 1}}-\\sum l_{${k + 1}j}u_{j${i + 1}}}{u_{${i + 1}${i + 1}}}=\\frac{${fmt(A[k][i], 5)}${t}}{${fmt(U[i][i], 5)}}=${fmt(L[k][i], 6)}`, ['L', k, i]); }
      }
    } else if (method === 'crout') {
      for (let i = 0; i < n; i++) { U[i][i] = 1; for (let j = 0; j < i; j++) U[i][j] = 0; for (let j = i + 1; j < n; j++) L[i][j] = 0; }
      snap('Crout: U has 1s on its diagonal', 'A=LU,\\ \\ u_{ii}=1');
      for (let j = 0; j < n; j++) {
        for (let i = j; i < n; i++) { let s = 0; for (let k = 0; k < j; k++) s += L[i][k] * U[k][j]; L[i][j] = A[i][j] - s; snap(`l${i + 1}${j + 1}`, `l_{${i + 1}${j + 1}}=a_{${i + 1}${j + 1}}-\\sum_{k<${j + 1}}l_{${i + 1}k}u_{k${j + 1}}=${fmt(L[i][j], 6)}`, ['L', i, j]); }
        for (let i = j + 1; i < n; i++) { let s = 0; for (let k = 0; k < j; k++) s += L[j][k] * U[k][i]; U[j][i] = (A[j][i] - s) / L[j][j]; snap(`u${j + 1}${i + 1}`, `u_{${j + 1}${i + 1}}=\\frac{a_{${j + 1}${i + 1}}-\\sum l_{${j + 1}k}u_{k${i + 1}}}{l_{${j + 1}${j + 1}}}=${fmt(U[j][i], 6)}`, ['U', j, i]); }
      }
    } else {
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) L[i][j] = 0;
      snap('Cholesky: A = LLᵀ (A must be symmetric positive definite)', 'A=LL^T');
      for (let i = 0; i < n; i++) for (let j = 0; j <= i; j++) {
        let s = 0; for (let k = 0; k < j; k++) s += L[i][k] * L[j][k];
        if (i === j) { const v = A[i][i] - s; L[i][i] = v > 0 ? Math.sqrt(v) : NaN; snap(`l${i + 1}${i + 1}`, `l_{${i + 1}${i + 1}}=\\sqrt{a_{${i + 1}${i + 1}}-\\sum_{k<${i + 1}}l_{${i + 1}k}^2}=\\sqrt{${fmt(v, 6)}}=${fmt(L[i][i], 6)}`, ['L', i, i]); if (!(v > 0)) { steps.fail = true; return steps; } }
        else { L[i][j] = (A[i][j] - s) / L[j][j]; snap(`l${i + 1}${j + 1}`, `l_{${i + 1}${j + 1}}=\\frac{a_{${i + 1}${j + 1}}-\\sum l_{${i + 1}k}l_{${j + 1}k}}{l_{${j + 1}${j + 1}}}=${fmt(L[i][j], 6)}`, ['L', i, j]); }
      }
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) U[i][j] = L[j][i];
      snap('Uᵀ = L — done', 'U=L^T');
    }
    return steps;
  }
  function LUView({ p, set, pkey }) {
    const steps = useMemo(() => luSteps(p.A, p.method), [pkey]);
    const s = useStepper(steps.length + 2, pkey, { ms: 1100 });
    const st = steps[Math.min(s.k, steps.length - 1)]; const last = steps[steps.length - 1];
    const ok = !steps.fail && last.L.every((r) => r.every(isFinite)) && last.U.every((r) => r.every(isFinite));
    const d = ok ? N.forwardSub(last.L, p.b) : null; const x = ok ? N.backSub(last.U, d) : null;
    const phase = s.k >= steps.length + 1 ? 2 : s.k >= steps.length ? 1 : 0;
    return html`<${Two} left=${html`
      <${SysInput} p=${p} set=${set} />
      <${Panel} title="Decomposition"><${Seg} value=${p.method} options=${[['doolittle', 'Doolittle'], ['crout', 'Crout'], ['cholesky', 'Cholesky']]} onChange=${(v) => set({ method: v })} />
        <div class="eqs mt-2"><${Tex} block tex="A\\mathbf{x}=\\mathbf{b}\\ \\Rightarrow\\ L\\underbrace{U\\mathbf{x}}_{\\mathbf{d}}=\\mathbf{b}" /><${Tex} block tex="L\\mathbf{d}=\\mathbf{b}\\ (\\text{forward}),\\quad U\\mathbf{x}=\\mathbf{d}\\ (\\text{back})" /></div><//>
      <${Callout} kind="tip" title="Why LU?">Factor once (≈ 2n³/3 flops), then each new right-hand side costs only ≈ 2n² flops — perfect for a circuit analysed under many different source voltages. Cholesky halves the work for symmetric positive-definite matrices (e.g. resistor networks, stiffness matrices).<//>
      ${steps.fail ? html`<${Callout} kind="bad" title="Not positive definite">A negative number under the square root: Cholesky only works for SPD matrices. Try the SPD presets.<//>` : null}
    `} right=${html`
      <${Panel} title=${p.method[0].toUpperCase() + p.method.slice(1) + ' decomposition, entry by entry'}>
        <${Player} s=${s} label="step" />
        <div class="step-desc">${phase === 0 ? 'Computing ' + st.desc : phase === 1 ? 'Forward substitution: L d = b' : 'Back substitution: U x = d'}</div>
        ${phase === 0 ? html`<${Tex} block tex=${st.tex} />` : null}
        <div class="flex gap-4 flex-wrap justify-center items-center">
          <${MatrixView} M=${st.L} label="L" hiCells=${(i, j) => phase === 0 && st.cell && st.cell[0] === 'L' && st.cell[1] === i && st.cell[2] === j} />
          <${MatrixView} M=${st.U} label=${p.method === 'cholesky' ? 'U = L^T' : 'U'} hiCells=${(i, j) => phase === 0 && st.cell && st.cell[0] === 'U' && st.cell[1] === i && st.cell[2] === j} />
          ${phase >= 1 && d ? html`<${MatrixView} M=${d.map((v) => [v])} label="\\mathbf{d}" />` : null}
          ${phase >= 2 && x ? html`<${MatrixView} M=${x.map((v) => [v])} label="\\mathbf{x}" dp=${7} />` : null}
        </div>
      <//>
      ${ok ? html`<${Panel} title="Verify: L·U = A"><div class="flex justify-center"><${MatrixView} M=${N.matMul(last.L, last.U)} label="LU" /></div><//>` : null}`} />`;
  }
  function luSheet(p) {
    const A = p.A, b = p.b, n = A.length; const S = new SheetBuilder();
    const m = p.method; S.title_('A1', `${m === 'doolittle' ? 'Doolittle' : m === 'crout' ? 'Crout' : 'Cholesky'} LU decomposition, forward & back substitution`);
    S.label('A3', 'A'); A.forEach((r, i) => r.forEach((v, j) => S.input(addr(1 + j, 2 + i), v))); S.label(addr(n + 2, 2), 'b'); b.forEach((v, i) => S.input(addr(n + 3, 2 + i), v));
    const a = (i, j) => addr(1 + j, 2 + i); const r0 = 3 + n; const r1 = r0 + n + 1;
    S.label('A' + (r0 + 1), 'L'); S.label('A' + (r1 + 1), 'U');
    const Lc = (i, j) => addr(1 + j, r0 + i), Uc = (i, j) => addr(1 + j, r1 + i);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      let fl, fu;
      if (m === 'doolittle') {
        fl = j > i ? '0' : j === i ? '1' : `=(${a(i, j)}${Array.from({ length: j }, (_, k) => `-${Lc(i, k)}*${Uc(k, j)}`).join('')})/${Uc(j, j)}`;
        fu = j < i ? '0' : `=${a(i, j)}${Array.from({ length: i }, (_, k) => `-${Lc(i, k)}*${Uc(k, j)}`).join('')}`;
      } else if (m === 'crout') {
        fl = j > i ? '0' : `=${a(i, j)}${Array.from({ length: j }, (_, k) => `-${Lc(i, k)}*${Uc(k, j)}`).join('')}`;
        fu = j < i ? '0' : j === i ? '1' : `=(${a(i, j)}${Array.from({ length: i }, (_, k) => `-${Lc(i, k)}*${Uc(k, j)}`).join('')})/${Lc(i, i)}`;
      } else {
        fl = j > i ? '0' : j === i ? `=SQRT(${a(i, i)}${Array.from({ length: i }, (_, k) => `-${Lc(i, k)}^2`).join('')})` : `=(${a(i, j)}${Array.from({ length: j }, (_, k) => `-${Lc(i, k)}*${Lc(j, k)}`).join('')})/${Lc(j, j)}`;
        fu = '=' + Lc(j, i);
      }
      S.set(Lc(i, j), fl); S.set(Uc(i, j), fu);
    }
    const r2 = r1 + n + 1; S.hdr(r2, 0, ['i', 'd (Ld = b)', 'x (Ux = d)']);
    for (let i = 0; i < n; i++) {
      const R = r2 + 2 + i; S.at(0, R - 1, i + 1);
      S.at(1, R - 1, `=(${addr(n + 3, 2 + i)}${Array.from({ length: i }, (_, k) => `-${Lc(i, k)}*B${r2 + 2 + k}`).join('')})/${Lc(i, i)}`);
      S.at(2, R - 1, `=(B${R}${Array.from({ length: n - 1 - i }, (_, k) => `-${Uc(i, i + 1 + k)}*C${R + 1 + k}`).join('')})/${Uc(i, i)}`, { cls: 'out' });
    }
    S.note('Each L and U entry is written with the explicit textbook sum, so you can read the algorithm straight from the formula bar.');
    return S.build();
  }
  function luPy(p) {
    return `# LU (Doolittle), Crout and Cholesky decomposition; scipy.linalg verification
import numpy as np
import scipy.linalg as la

A = np.array(${pyM(p.A)}, dtype=float)
b = np.array([${p.b.join(', ')}], dtype=float)
n = len(b)

def doolittle(A):
    n = len(A); L = np.eye(n); U = np.zeros((n, n))
    for i in range(n):
        for k in range(i, n):
            U[i, k] = A[i, k] - L[i, :i] @ U[:i, k]
        for k in range(i + 1, n):
            L[k, i] = (A[k, i] - L[k, :i] @ U[:i, i]) / U[i, i]
    return L, U

L, U = doolittle(A)
print("L =\\n", np.round(L, 6)); print("U =\\n", np.round(U, 6))
d = la.solve_triangular(L, b, lower=True)       # forward substitution
x = la.solve_triangular(U, d)                   # back substitution
print("d =", d); print("x =", x)

P, Ls, Us = la.lu(A)                            # SciPy uses partial pivoting: A = P L U
print("\\nscipy.linalg.lu  ->  P =\\n", P)
lu, piv = la.lu_factor(A)
print("lu_solve x =", la.lu_solve((lu, piv), b))

if np.allclose(A, A.T) and np.all(np.linalg.eigvalsh(A) > 0):
    C = np.linalg.cholesky(A)
    print("\\nCholesky L =\\n", np.round(C, 6))
    print("check L L^T = A:", np.allclose(C @ C.T, A))
else:
    print("\\nA is not symmetric positive definite -> no Cholesky")
`;
  }

  NM.w04 = { luSteps };
  NM.addWeek({
    week: 4, clo: 'CLO 2', title: 'Matrix Algebra & Direct Methods',
    outcome: 'Perform matrix operations and solve linear systems by direct methods: Cramer’s rule, Gaussian elimination, LU and Cholesky.',
    lab: 'Lab Activity 4 — Direct Solvers for Mesh and Nodal Circuit Analysis (NumPy, scipy.linalg, Excel MMULT/MINVERSE/MDETERM)',
    lessons: [
      { id: 'matalg', title: "Matrix Algebra & Cramer's Rule", short: 'Matrix algebra', blurb: 'Transpose, determinant, inverse, rank, norms; existence & uniqueness; Cramer’s rule animated column by column.', defaults: { A: SYS[0].params.A, b: SYS[0].params.b }, presets: SYS, View: AlgView, sheet: algSheet, python: algPy },
      { id: 'gauss', title: 'Gaussian Elimination (Partial Pivoting)', short: 'Gauss elimination', blurb: 'Row operations animated one at a time, with pivot swaps, Gauss–Jordan option and back substitution.', defaults: { pivot: true, jordan: false }, presets: SYS, View: GaussView, sheet: gaussSheet, python: gaussPy },
      { id: 'lu', title: 'LU & Cholesky Decomposition', short: 'LU / Cholesky', blurb: 'Doolittle, Crout and Cholesky factors filled entry by entry, then forward and back substitution.', defaults: { method: 'doolittle' }, presets: SYS.filter((q) => q.id !== 'zeropiv'), View: LUView, sheet: luSheet, python: luPy },
    ],
  });
})();
