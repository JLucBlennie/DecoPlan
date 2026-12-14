// Compressibilité des gaz (Z = PV/nRT), polynôme du viriel à ~300 K, valable jusqu'à 500 bar.
// Coefficients : Perry's Chemical Engineers' Handbook, ajustement utilisé par Subsurface.
import type { Mix } from './types';

const O2 = [-7.18092073703e-4, 2.81852572808e-6, -1.50290620492e-9];
const N2 = [-2.19260353292e-4, 2.92844845532e-6, -2.07613482075e-9];
const HE = [4.87320026468e-4, -8.83632921053e-8, 5.33304543646e-11];

const virial = (c: number[], p: number) => p * (c[0] + p * (c[1] + p * c[2]));

export function zFactor(mix: Mix, pressureBar: number, realGas: boolean): number {
  if (!realGas) return 1;
  const p = Math.min(500, Math.max(0, pressureBar));
  return 1 + mix.fO2 * virial(O2, p) + mix.fHe * virial(HE, p) + (1 - mix.fO2 - mix.fHe) * virial(N2, p);
}
