// Quantités de gaz exprimées en « litres détendus » [O₂, He, N₂].
import { zFactor } from './compressibility';
import type { Mix } from './types';

export type Amounts = [number, number, number];

export const total = (a: Amounts) => a[0] + a[1] + a[2];

export const fractions = (mix: Mix): Amounts => [mix.fO2, mix.fHe, Math.max(0, 1 - mix.fO2 - mix.fHe)];

export function mixOf(a: Amounts): Mix {
  const n = total(a);
  return n > 0 ? { fO2: a[0] / n, fHe: a[1] / n } : { fO2: 0.21, fHe: 0 };
}

export function addScaled(a: Amounts, b: Amounts, k: number): Amounts {
  return [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
}

export function amountsOf(mix: Mix, pressureBar: number, volumeL: number, realGas: boolean): Amounts {
  const n = pressureBar * volumeL / zFactor(mix, pressureBar, realGas);
  return addScaled([0, 0, 0], fractions(mix), n);
}

/** Pression d'une quantité de gaz dans un bloc (résolution de P = n·Z(P)/V). */
export function pressureOf(a: Amounts, volumeL: number, realGas: boolean): number {
  const mix = mixOf(a);
  const ideal = total(a) / volumeL;
  let p = ideal;
  for (let i = 0; i < 40; i++) p = ideal * zFactor(mix, p, realGas);
  return p;
}
