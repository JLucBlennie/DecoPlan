/**
 * Comparaison avec le calculateur de Robert C. Helling :
 * https://thetheoreticaldiver.org/realblender.html (code GPL-2.0 : https://github.com/atdotde/realblender).
 * Seules les valeurs numériques qu'il affiche (arrondies à 0,1) sont reprises ici, pas son code.
 * Lui aussi utilise le polynôme de compressibilité de Subsurface et suppose une température constante.
 *
 * Lancer : npx tsx --test lib/dive/blender/referenceBlender.test.ts
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeBlend } from './computeBlend';
import type { BlendStep, SourceTank } from './types';

/** Gaz d'appoint dans l'ordre du calculateur : P1, P2 (bar atteints après les deux premiers), litres par litre de bloc. */
interface Reference {
  name: string;
  start: { pressureBar: number; o2: number; he: number };
  target: { pressureBar: number; o2: number; he: number };
  gases: { label: string; o2: number; he: number }[];
  /** Pression après chaque gaz sauf le dernier (le dernier finit à la pression voulue). */
  pressuresBar: number[];
  litresPerL: number[];
}

const VOLUME_L = 12;

const references: Reference[] = [
  {
    name: 'EAN32 50 bar vers EAN36 (EAN40 puis EAN22)',
    start: { pressureBar: 50, o2: 32, he: 0 }, target: { pressureBar: 220, o2: 36, he: 0 },
    gases: [{ label: 'EAN40', o2: 40, he: 0 }, { label: 'EAN22', o2: 22, he: 0 }],
    pressuresBar: [191.0], litresPerL: [137.6, 24.9],
  },
  {
    name: 'bloc vide vers EAN32 (air puis EAN40)',
    start: { pressureBar: 0, o2: 21, he: 0 }, target: { pressureBar: 200, o2: 32, he: 0 },
    gases: [{ label: 'Air', o2: 21, he: 0 }, { label: 'EAN40', o2: 40, he: 0 }],
    pressuresBar: [81.5], litresPerL: [82.1, 112.9],
  },
  {
    name: 'TX18/45 60 bar vers TX21/35 (He, O2, air)',
    start: { pressureBar: 60, o2: 18, he: 45 }, target: { pressureBar: 220, o2: 21, he: 35 },
    gases: [{ label: 'He', o2: 0, he: 100 }, { label: 'O2', o2: 100, he: 0 }, { label: 'Air', o2: 21, he: 0 }],
    pressuresBar: [108.9, 123.2], litresPerL: [45.8, 14.4, 87.7],
  },
  {
    name: 'bloc vide vers TX18/45 230 bar (He, O2, air)',
    start: { pressureBar: 0, o2: 21, he: 0 }, target: { pressureBar: 230, o2: 18, he: 45 },
    gases: [{ label: 'He', o2: 0, he: 100 }, { label: 'O2', o2: 100, he: 0 }, { label: 'Air', o2: 21, he: 0 }],
    pressuresBar: [101.2, 118.7], litresPerL: [96.6, 17.5, 100.5],
  },
  {
    name: 'TX21/35 40 bar vers TX18/45 (He, TX18/50, EAN32)',
    start: { pressureBar: 40, o2: 21, he: 35 }, target: { pressureBar: 200, o2: 18, he: 45 },
    gases: [{ label: 'He', o2: 0, he: 100 }, { label: 'TX18/50', o2: 18, he: 50 }, { label: 'EAN32', o2: 32, he: 0 }],
    pressuresBar: [97.2, 133.4], litresPerL: [54.3, 33.9, 61.2],
  },
];

/** Sources sans limite de pression ni de volume : seule la composition compte, comme chez le calculateur. */
const unlimited = (g: Reference['gases'][number], i: number): SourceTank => ({
  id: `g${i}`, label: g.label, volumeL: 100000, pressureBar: 300, booster: true, boosterMinInletBar: 0,
  mix: { fO2: g.o2 / 100, fHe: g.he / 100 },
});

const TOLERANCE_BAR = 0.1; // écart constaté : 0,06 bar (arrondi à 0,1 du calculateur) ; gaz parfaits : 3,6 bar
const TOLERANCE_L = 0.1;

for (const ref of references) {
  test(`calculateur de référence : ${ref.name}`, () => {
    const result = computeBlend({
      start: { volumeL: VOLUME_L, pressureBar: ref.start.pressureBar, mix: { fO2: ref.start.o2 / 100, fHe: ref.start.he / 100 } },
      targetMix: { fO2: ref.target.o2 / 100, fHe: ref.target.he / 100 },
      targetPressureBar: ref.target.pressureBar,
      sources: ref.gases.map(unlimited), station: null, realGas: true,
    });
    assert.ok(result.feasible);
    const steps = result.steps.filter((s): s is Extract<BlendStep, { kind: 'source' }> => s.kind === 'source');
    assert.deepEqual(steps.map(s => s.label), ref.gases.map(g => g.label), 'même ordre de gaz');
    assert.ok(!result.steps.some(s => s.kind === 'drain'), 'aucune purge');

    steps.forEach((s, i) => {
      const litresPerL = s.litres / VOLUME_L;
      assert.ok(Math.abs(litresPerL - ref.litresPerL[i]) <= TOLERANCE_L, `${s.label} : ${litresPerL.toFixed(2)} L/L, attendu ${ref.litresPerL[i]}`);
      const expectedBar = i < ref.pressuresBar.length ? ref.pressuresBar[i] : ref.target.pressureBar;
      assert.ok(Math.abs(s.toBar - expectedBar) <= TOLERANCE_BAR, `${s.label} : ${s.toBar.toFixed(2)} bar, attendu ${expectedBar}`);
    });
  });
}

test('calculateur de référence : EAN50 impossible depuis un bloc vide avec air et EAN40', () => {
  const result = computeBlend({
    start: { volumeL: VOLUME_L, pressureBar: 0, mix: { fO2: 0.21, fHe: 0 } },
    targetMix: { fO2: 0.5, fHe: 0 }, targetPressureBar: 200,
    sources: [{ label: 'Air', o2: 21, he: 0 }, { label: 'EAN40', o2: 40, he: 0 }].map(unlimited), station: null, realGas: true,
  });
  assert.ok(!result.feasible);
});
