// Essaie toutes les combinaisons et tous les ordres d'étapes, garde la meilleure recette.
import { solveOrder, type Input, type Options, type Recipe } from './recipe';
import type { BlendRequest } from './types';

/** Nombre maximal de transferts dans une recette. */
const MAX_STEPS = 4;

function* orders(inputs: Input[], prefix: Input[] = []): Generator<Input[]> {
  yield prefix;
  if (prefix.length === MAX_STEPS) return;
  for (const input of inputs) {
    if (!prefix.includes(input)) yield* orders(inputs, [...prefix, input]);
  }
}

/** Sans purge d'abord, puis le moins de gaz pur, puis le moins de tampon (donc le plus de compresseur), puis le moins d'étapes. */
function compare(a: Recipe, b: Recipe): number {
  return Math.round(a.drainBar) - Math.round(b.drainBar)
    || Math.round(a.pureLitres / 10) - Math.round(b.pureLitres / 10)
    || Math.round(a.bufferLitres / 10) - Math.round(b.bufferLitres / 10)
    || a.steps.length - b.steps.length;
}

export function allInputs(req: BlendRequest): Input[] {
  const sources: Input[] = req.sources.map(source => ({ type: 'source', source }));
  return req.station ? [...sources, { type: 'station' }] : sources;
}

export function bestRecipe(
  req: BlendRequest, opts: Options = {}, rank: (a: Recipe, b: Recipe) => number = compare,
): Recipe | null {
  let best: Recipe | null = null;
  for (const order of orders(allInputs(req))) {
    const recipe = solveOrder(order, req, opts);
    if (recipe && (!best || rank(recipe, best) < 0)) best = recipe;
  }
  return best;
}
