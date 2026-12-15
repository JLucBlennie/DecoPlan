import { diagnose } from './diagnose';
import { bestRecipe } from './search';
import type { Recipe } from './recipe';
import type { BlendRequest, BlendResult } from './types';

function validate(req: BlendRequest): string | null {
  const tanks = [req.start, ...req.sources];
  const mixes = [req.targetMix, ...tanks.map(t => t.mix)];
  if (mixes.some(m => m.fO2 < 0 || m.fHe < 0 || m.fO2 + m.fHe > 1 + 1e-9)) return 'Un mélange dépasse 100 % (O₂ + He).';
  if (req.targetMix.fO2 <= 0) return "Le mélange voulu doit contenir de l'O₂.";
  if (tanks.some(t => !(t.volumeL > 0) || !(t.pressureBar >= 0))) return 'Chaque bloc doit avoir un volume et une pression.';
  if (!(req.targetPressureBar > 0)) return 'La pression voulue doit être positive.';
  if (req.station && !(req.station.minO2 >= 0.21 && req.station.minO2 <= req.station.maxO2)) {
    return 'Le taux d\'O₂ de la station doit aller de 21 % ou plus jusqu\'à son maximum.';
  }
  return null;
}

/** Écart de composition (puis purge) pour choisir le mélange le plus proche. */
function closestFirst(req: BlendRequest) {
  const gap = (r: Recipe) => Math.round(200 * (
    Math.abs(r.finalMix.fO2 - req.targetMix.fO2) + Math.abs(r.finalMix.fHe - req.targetMix.fHe)));
  return (a: Recipe, b: Recipe) => gap(a) - gap(b) || Math.round(a.drainBar) - Math.round(b.drainBar) || a.steps.length - b.steps.length;
}

export function computeBlend(req: BlendRequest): BlendResult {
  const invalid = validate(req);
  if (invalid) return { feasible: false, reasons: [invalid] };

  const recipe = bestRecipe(req);
  if (recipe) return { feasible: true, steps: recipe.steps };

  const closest = bestRecipe(req, { closest: true }, closestFirst(req));
  return {
    feasible: false,
    reasons: diagnose(req),
    closest: closest ? { mix: closest.finalMix, steps: closest.steps } : undefined,
  };
}
