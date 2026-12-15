// Explique pourquoi un mélange n'est pas réalisable avec les gaz disponibles.
import { allInputs, bestRecipe } from './search';
import type { BlendRequest, Mix } from './types';

const pct = (f: number) => `${Math.round(f * 100)} %`;

export function diagnose(req: BlendRequest): string[] {
  if (allInputs(req).length === 0) return ['Aucun gaz disponible : active la station ou ajoute un bloc.'];

  if (bestRecipe(req, { ignorePressures: true })) {
    const reasons = ['Les compositions conviennent, mais pas les pressions ou les volumes disponibles.'];
    const max = req.station?.maxPressureBar;
    if (max !== undefined && req.targetPressureBar > max) {
      reasons.push(`La station s'arrête à ${max} bar pour un objectif de ${req.targetPressureBar} bar.`);
    }
    reasons.push('Pistes : un tampon plus grand ou plus gonflé, un surpresseur, ou une pression finale plus basse.');
    return reasons;
  }

  const gases: Mix[] = req.sources.map(s => s.mix);
  if (req.station) gases.push({ fO2: req.station.minO2, fHe: 0 }, { fO2: req.station.maxO2, fHe: 0 });
  const reasons: string[] = [];
  const maxHe = Math.max(0, ...gases.map(g => g.fHe));
  const maxO2 = Math.max(0, ...gases.map(g => g.fO2));
  if (req.targetMix.fHe > maxHe + 1e-6) {
    reasons.push(maxHe === 0
      ? "Le mélange voulu contient de l'hélium et aucun gaz disponible n'en contient."
      : `Il faut un gaz à plus de ${pct(req.targetMix.fHe)} d'He (le plus riche disponible : ${pct(maxHe)}).`);
  }
  if (req.targetMix.fO2 > maxO2 + 1e-6) {
    reasons.push(`Il faut un gaz plus riche en O₂ que ${pct(maxO2)} : de l'O₂ pur ou un tampon suroxygéné.`);
  }
  return reasons.length ? reasons : ['Aucune combinaison des gaz disponibles ne donne cette proportion O₂ / He, même en purgeant.'];
}
