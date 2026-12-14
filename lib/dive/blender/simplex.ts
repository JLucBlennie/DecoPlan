// Petit solveur de programmation linéaire (simplexe à deux phases, règle de Bland).
// Minimise c·x avec x ≥ 0 sous les contraintes données. Dimensions : une dizaine.

export interface Constraint {
  coeffs: number[];
  op: '=' | '<=';
  rhs: number;
}

const EPS = 1e-9;

function pivot(rows: number[][], basis: number[], r: number, c: number) {
  const p = rows[r][c];
  rows[r] = rows[r].map(v => v / p);
  rows.forEach((row, i) => {
    if (i !== r && Math.abs(row[c]) > EPS) {
      const f = row[c];
      rows[i] = row.map((v, j) => v - f * rows[r][j]);
    }
  });
  basis[r] = c;
}

/** Itère jusqu'à l'optimum ; `false` si le problème est non borné. */
function optimize(rows: number[][], basis: number[], cost: number[], allowed: number): boolean {
  for (let iter = 0; iter < 500; iter++) {
    const entering = cost.slice(0, allowed).findIndex(
      (cj, j) => cj - basis.reduce((s, b, i) => s + cost[b] * rows[i][j], 0) < -EPS,
    );
    if (entering < 0) return true;
    let leaving = -1;
    let best = Infinity;
    rows.forEach((row, i) => {
      if (row[entering] <= EPS) return;
      const ratio = row[row.length - 1] / row[entering];
      if (ratio < best - EPS || (ratio < best + EPS && basis[i] < basis[leaving])) {
        best = ratio;
        leaving = i;
      }
    });
    if (leaving < 0) return false;
    pivot(rows, basis, leaving, entering);
  }
  return false;
}

export function solveLp(cost: number[], constraints: Constraint[]): number[] | null {
  const n = cost.length;
  const slacks = constraints.filter(c => c.op === '<=').length;
  const m = constraints.length;
  const artificialStart = n + slacks;
  let slack = n;
  const rows = constraints.map((c, i) => {
    const row = new Array<number>(artificialStart + m + 1).fill(0);
    c.coeffs.forEach((v, j) => { row[j] = v; });
    if (c.op === '<=') row[slack++] = 1;
    row[row.length - 1] = c.rhs;
    if (c.rhs < 0) row.forEach((v, j) => { row[j] = -v; });
    row[artificialStart + i] = 1;
    return row;
  });
  const basis = constraints.map((_, i) => artificialStart + i);

  const phase1 = new Array<number>(artificialStart + m).fill(0).fill(1, artificialStart);
  optimize(rows, basis, phase1, artificialStart);
  const infeasibility = basis.reduce((s, b, i) => s + phase1[b] * rows[i][rows[i].length - 1], 0);
  if (infeasibility > 1e-6) return null;
  // Sort les variables artificielles restées en base (contraintes redondantes).
  basis.forEach((b, i) => {
    if (b < artificialStart) return;
    const j = rows[i].slice(0, artificialStart).findIndex(v => Math.abs(v) > 1e-7);
    if (j >= 0) pivot(rows, basis, i, j);
  });

  const phase2 = new Array<number>(artificialStart + m).fill(0);
  cost.forEach((v, j) => { phase2[j] = v; });
  if (!optimize(rows, basis, phase2, artificialStart)) return null;

  const x = new Array<number>(n).fill(0);
  basis.forEach((b, i) => { if (b < n) x[b] = rows[i][rows[i].length - 1]; });
  return x;
}
