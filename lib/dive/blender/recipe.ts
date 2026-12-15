// Résout les quantités à transférer pour un ordre d'étapes donné, puis vérifie les pressions.
import { zFactor } from './compressibility';
import { addScaled, amountsOf, fractions, mixOf, pressureOf, total, type Amounts } from './moles';
import { solveLp, type Constraint } from './simplex';
import type { BlendRequest, BlendStep, Mix, SourceTank } from './types';

export type Input = { type: 'source'; source: SourceTank } | { type: 'station' };

export interface Recipe {
  steps: BlendStep[];
  drainBar: number;
  /** Litres d'O₂ ou d'He pur consommés. */
  pureLitres: number;
  /** Litres pris dans des blocs tampons (mélanges non purs). */
  bufferLitres: number;
  finalMix: Mix;
}

export interface Options {
  /** Ignore les limites de pression (diagnostic des échecs). */
  ignorePressures?: boolean;
  /** Cherche le mélange le plus proche au lieu du mélange exact. */
  closest?: boolean;
}

const isPure = (mix: Mix) => mix.fO2 > 0.985 || mix.fHe > 0.985;
const PRESSURE_TOLERANCE = 0.3;

/** Gaz apportés par une entrée : la station est la combinaison de ses taux minimal et maximal. */
function componentsOf(input: Input, req: BlendRequest): Amounts[] {
  if (input.type === 'source') return [fractions(input.source.mix)];
  return [fractions({ fO2: req.station!.minO2, fHe: 0 }), fractions({ fO2: req.station!.maxO2, fHe: 0 })];
}

/** Pression maximale du bloc à la fin d'une étape de transfert, en quantité de gaz. */
function pressureConstraint(
  input: Input, req: BlendRequest, coeffs: number[], own: number[], n0: number, margin: number,
): Constraint[] {
  const mixGuess = req.targetMix; // Z approché ; `replay` contrôle ensuite avec le mélange exact
  const V = req.start.volumeL;
  const perBar = (p: number) => V / zFactor(mixGuess, p, req.realGas); // litres par bar dans le bloc
  const atMost = (p: number): Constraint => ({ coeffs: coeffs.map((v, j) => v + (j === 0 ? n0 : 0)), op: '<=', rhs: p * perBar(p) });

  if (input.type === 'station') return [atMost(req.station!.maxPressureBar - margin)];

  const s = input.source;
  const available = total(amountsOf(s.mix, s.pressureBar, s.volumeL, req.realGas));
  const limit: number[] = coeffs.map((_, j) => (own.includes(j) ? 1 : 0));
  if (s.booster) {
    const floor = total(amountsOf(s.mix, s.boosterMinInletBar + margin, s.volumeL, req.realGas));
    return [{ coeffs: limit, op: '<=', rhs: Math.max(0, available - floor) }];
  }
  // Sans surpresseur : bloc ≤ pression restante dans le tampon.
  const zTank = zFactor(mixGuess, s.pressureBar, req.realGas);
  const zSrc = zFactor(s.mix, s.pressureBar, req.realGas);
  const ratio = (V / zTank) / (s.volumeL / zSrc);
  return [{
    coeffs: coeffs.map((v, j) => v + (j === 0 ? n0 : 0) + ratio * limit[j]),
    op: '<=',
    rhs: ratio * available - margin * perBar(s.pressureBar),
  }];
}

/** Variables : [fraction conservée k, quantités par composant…, (écarts O₂+, O₂−, He+, He−)]. */
function solveAmounts(
  order: Input[], req: BlendRequest, margin: number, opts: Options, finalMix: Mix = req.targetMix,
): number[] | null {
  const n0 = amountsOf(req.start.mix, req.start.pressureBar, req.start.volumeL, req.realGas);
  // La quantité totale à la pression voulue dépend du mélange réellement obtenu (gaz réels).
  const quantity = total(amountsOf(finalMix, req.targetPressureBar, req.start.volumeL, req.realGas));
  const n1 = addScaled([0, 0, 0], fractions(req.targetMix), quantity);
  const comps = order.map(i => componentsOf(i, req));
  const flat = comps.flat();
  const slacks = opts.closest ? 4 : 0;
  const size = 1 + flat.length + slacks;
  const zeros = () => new Array<number>(size).fill(0);

  const balance: Constraint[] = [0, 1, 2].map(g => {
    const coeffs = zeros();
    coeffs[0] = n0[g];
    flat.forEach((c, j) => { coeffs[1 + j] = c[g]; });
    return { coeffs, op: '=', rhs: n1[g] };
  });
  if (opts.closest) {
    // Quantité totale imposée, écarts libres sur O₂ et He (N₂ en découle).
    const sum: Constraint = { coeffs: balance[0].coeffs.map((_, j) => balance.reduce((s, b) => s + b.coeffs[j], 0)), op: '=', rhs: total(n1) };
    balance[0].coeffs[size - 4] = 1; balance[0].coeffs[size - 3] = -1;
    balance[1].coeffs[size - 2] = 1; balance[1].coeffs[size - 1] = -1;
    balance.splice(2, 1, sum);
  }

  const keep = zeros();
  keep[0] = 1;
  const constraints: Constraint[] = [...balance, { coeffs: keep, op: '<=', rhs: 1 }];

  if (!opts.ignorePressures) {
    let col = 1;
    const cumulated = zeros();
    order.forEach((input, i) => {
      const own = comps[i].map(() => col++);
      own.forEach(j => { cumulated[j] = 1; });
      // Colonne 0 : le gaz conservé (k × n0) est ajouté par pressureConstraint.
      constraints.push(...pressureConstraint(input, req, cumulated.slice(), own, total(n0), margin));
    });
  }

  // Priorités : écart au mélange, puis purge minimale, puis gaz purs, puis transferts.
  const cost = zeros();
  cost[0] = -1000;
  let col = 1;
  order.forEach((input, i) => comps[i].forEach(() => {
    // Le compresseur coûte le moins, puis les tampons, puis l'O₂ / l'He purs.
    const unit = input.type === 'station' ? 0.0001 : isPure(input.source.mix) ? 1 : 0.01;
    cost[col++] = unit / total(n1);
  }));
  for (let j = size - slacks; j < size; j++) cost[j] = 1e5 / total(n1);
  return solveLp(cost, constraints);
}

/** Rejoue la recette avec le modèle de gaz exact ; `null` si une pression est dépassée. */
function replay(order: Input[], req: BlendRequest, x: number[], opts: Options): Recipe | null {
  const V = req.start.volumeL;
  const steps: BlendStep[] = [];
  const keep = Math.min(1, x[0]);
  let tank = amountsOf(req.start.mix, req.start.pressureBar, V, req.realGas);
  let bar = req.start.pressureBar;

  const kept = addScaled([0, 0, 0], tank, keep);
  const drainedTo = pressureOf(kept, V, req.realGas);
  const drained = bar - drainedTo > 0.5;
  if (drained) {
    steps.push({ kind: 'drain', fromBar: bar, toBar: drainedTo, litres: total(tank) - total(kept) });
  }
  const drainBar = drained ? bar - drainedTo : 0;
  tank = kept;
  bar = drainedTo;

  let col = 1;
  let pureLitres = 0;
  let bufferLitres = 0;
  for (const input of order) {
    const comps = componentsOf(input, req);
    const amounts = comps.map(() => Math.max(0, x[col++]));
    const added = amounts.reduce((s, v) => s + v, 0);
    if (added < 0.05 * V) continue; // moins de 0,05 bar : négligé
    comps.forEach((c, j) => { tank = addScaled(tank, c, amounts[j]); });
    const toBar = pressureOf(tank, V, req.realGas);

    if (input.type === 'station') {
      if (!opts.ignorePressures && toBar > req.station!.maxPressureBar + PRESSURE_TOLERANCE) return null;
      const stationO2 = (amounts[0] * comps[0][0] + amounts[1] * comps[1][0]) / added;
      steps.push({ kind: 'station', stationO2, fromBar: bar, toBar, litres: added });
    } else {
      const s = input.source;
      const before = amountsOf(s.mix, s.pressureBar, s.volumeL, req.realGas);
      const left = addScaled(before, fractions(s.mix), -added);
      const sourceAfterBar = total(left) > 0 ? pressureOf(left, s.volumeL, req.realGas) : 0;
      const limit = s.booster ? s.boosterMinInletBar : toBar;
      if (!opts.ignorePressures && sourceAfterBar < limit - PRESSURE_TOLERANCE) return null;
      if (isPure(s.mix)) pureLitres += added;
      else bufferLitres += added;
      steps.push({ kind: 'source', sourceId: s.id, label: s.label, booster: s.booster, fromBar: bar, toBar, litres: added, sourceAfterBar });
    }
    bar = toBar;
  }
  return { steps, drainBar, pureLitres, bufferLitres, finalMix: mixOf(tank) };
}

export function solveOrder(order: Input[], req: BlendRequest, opts: Options = {}): Recipe | null {
  // En gaz réels les limites sont approchées : si le contrôle exact échoue, on resserre.
  const margins = req.realGas ? [0, 1, 3, 6] : [0];
  for (const margin of margins) {
    const x = solveAmounts(order, req, margin, opts);
    if (!x) return null;
    let recipe = replay(order, req, x, opts);
    if (recipe && opts.closest && req.realGas) {
      // Le mélange diffère de la demande : on refait le calcul avec sa propre compressibilité.
      const adjusted = solveAmounts(order, req, margin, opts, recipe.finalMix);
      recipe = adjusted && replay(order, req, adjusted, opts);
    }
    if (recipe) return recipe;
  }
  return null;
}
