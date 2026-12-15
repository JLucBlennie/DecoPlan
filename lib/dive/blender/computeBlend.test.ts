/** Lancer : npx tsx --test lib/dive/blender/computeBlend.test.ts */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeBlend } from './computeBlend';
import { addScaled, amountsOf, fractions, mixOf, pressureOf, total } from './moles';
import type { BlendRequest, BlendResult, BlendStep, SourceTank } from './types';

const station = { minO2: 0.22, maxO2: 0.4, maxPressureBar: 225 };
const tank = (fO2: number, fHe: number, pressureBar: number, volumeL = 12) =>
  ({ mix: { fO2, fHe }, pressureBar, volumeL });
const source = (id: string, fO2: number, fHe: number, pressureBar: number, volumeL = 50, booster = false): SourceTank =>
  ({ ...tank(fO2, fHe, pressureBar, volumeL), id, label: id, booster, boosterMinInletBar: 30 });
const request = (p: Partial<BlendRequest>): BlendRequest => ({
  start: tank(0.32, 0, 50), targetMix: { fO2: 0.36, fHe: 0 }, targetPressureBar: 220,
  sources: [], station, realGas: false, ...p,
});

function steps(r: BlendResult): BlendStep[] {
  assert.ok(r.feasible, r.feasible ? '' : r.reasons.join(' '));
  return r.steps;
}
const near = (a: number, b: number, tol = 0.3) => assert.ok(Math.abs(a - b) <= tol, `${a} ≠ ${b}`);

/** Rejoue la recette et vérifie pression et composition finales. */
function check(req: BlendRequest) {
  const V = req.start.volumeL;
  let gas = amountsOf(req.start.mix, req.start.pressureBar, V, req.realGas);
  for (const s of steps(computeBlend(req))) {
    if (s.kind === 'drain') {
      gas = addScaled([0, 0, 0], gas, 1 - s.litres / total(gas));
      continue;
    }
    const mix = s.kind === 'station' ? { fO2: s.stationO2, fHe: 0 } : req.sources.find(x => x.id === s.sourceId)!.mix;
    if (s.kind === 'station') assert.ok(s.stationO2 >= req.station!.minO2 - 1e-4 && s.stationO2 <= req.station!.maxO2 + 1e-4);
    gas = addScaled(gas, fractions(mix), s.litres);
  }
  near(pressureOf(gas, V, req.realGas), req.targetPressureBar);
  near(mixOf(gas).fO2 * 100, req.targetMix.fO2 * 100, 0.1);
  near(mixOf(gas).fHe * 100, req.targetMix.fHe * 100, 0.1);
}

test('nitrox : la station seule suffit', () => {
  const [s, ...rest] = steps(computeBlend(request({})));
  assert.equal(rest.length, 0);
  assert.equal(s.kind, 'station');
  if (s.kind === 'station') near(s.stationO2 * 100, 37.2, 0.1);
});

test('purge minimale quand le bloc est trop riche', () => {
  const req = request({ start: tank(0.4, 0, 100), targetMix: { fO2: 0.28, fHe: 0 } });
  const [drain] = steps(computeBlend(req));
  assert.equal(drain.kind, 'drain');
  near(drain.toBar, 73.3);
  check(req);
});

test('trimix avec He pur puis station', () => {
  const req = request({
    start: tank(0.18, 0.45, 60), targetMix: { fO2: 0.21, fHe: 0.35 },
    sources: [source('He', 0, 1, 200)],
  });
  const [he, st] = steps(computeBlend(req));
  near(he.toBar, 110);
  if (st.kind === 'station') near(st.stationO2 * 100, 32.2, 0.1);
  check(req);
  check({ ...req, realGas: true });
});

const fromBuffer = (volumeL: number) => request({
  start: tank(0.18, 0.45, 40), targetMix: { fO2: 0.21, fHe: 0.35 },
  sources: [source('TX18/50', 0.18, 0.5, 200, volumeL)],
});

test('tampon TX18/50 de 50 L puis station', () => {
  const [buffer, st] = steps(computeBlend(fromBuffer(50)));
  near(buffer.toBar, 158);
  if (buffer.kind === 'source') near(buffer.sourceAfterBar, 171.7);
  if (st.kind === 'station') near(st.stationO2 * 100, 28.6, 0.1);
});

test('tampon de 12 L : équilibrage trop bas, non réalisable', () => {
  const r = computeBlend(fromBuffer(12));
  assert.ok(!r.feasible);
  assert.match(r.reasons[0], /pressions ou les volumes/);
});

test('le même tampon avec surpresseur passe', () => {
  const req = fromBuffer(12);
  check({ ...req, sources: [{ ...req.sources[0], booster: true }] });
});

test('EAN50 impossible à la station seule : raison et mélange le plus proche', () => {
  const r = computeBlend(request({ targetMix: { fO2: 0.5, fHe: 0 } }));
  assert.ok(!r.feasible);
  assert.match(r.reasons[0], /plus riche en O₂/);
  near(r.closest!.mix.fO2 * 100, 40, 0.5);
});

test('EAN50 avec O₂ pur', () => {
  check(request({ targetMix: { fO2: 0.5, fHe: 0 }, sources: [source('O2', 1, 0, 200)] }));
});

test('hélium demandé sans source d\'hélium', () => {
  const r = computeBlend(request({ targetMix: { fO2: 0.21, fHe: 0.35 } }));
  assert.ok(!r.feasible);
  assert.match(r.reasons[0], /hélium/);
});

test('230 bar : la station plafonne à 225', () => {
  const r = computeBlend(request({ targetPressureBar: 230 }));
  assert.ok(!r.feasible);
  assert.ok(r.reasons.some(x => x.includes('225')));
});

test('gaz réels : la station respecte son plafond et le résultat est exact', () => {
  check(request({ realGas: true, targetPressureBar: 225 }));
  check(request({ realGas: true, start: tank(0.21, 0.35, 70), targetMix: { fO2: 0.18, fHe: 0.45 },
    sources: [source('TX18/50', 0.18, 0.5, 200), source('He', 0, 1, 180)] }));
});

test('mélange le plus proche : la pression voulue est bien atteinte en gaz réels', () => {
  const r = computeBlend({ ...fromBuffer(50), realGas: true, sources: [source('TX18/12', 0.18, 0.12, 200)] });
  assert.ok(!r.feasible);
  near(r.closest!.steps.at(-1)!.toBar, 220, 0.5);
});

test('l\'ordre des tampons saisis ne change pas la recette', () => {
  const a = source('A', 0.18, 0.5, 200), b = source('B', 0.21, 0.35, 200);
  const base = { start: tank(0.18, 0.45, 40), targetMix: { fO2: 0.21, fHe: 0.35 } };
  const rounded = (r: BlendResult) => JSON.parse(JSON.stringify(r), (_, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : v));
  assert.deepEqual(rounded(computeBlend(request({ ...base, sources: [a, b] }))), rounded(computeBlend(request({ ...base, sources: [b, a] }))));
});

test('le compresseur passe avant le tampon et l\'He pur si la station suffit', () => {
  const req = request({ sources: [source('TX', 0.4, 0, 200), source('O2', 1, 0, 200)] });
  const list = steps(computeBlend(req));
  assert.deepEqual(list.map(s => s.kind), ['station']);
});

test('un tampon est préféré à l\'He pur', () => {
  const req = request({
    start: tank(0.18, 0.45, 40), targetMix: { fO2: 0.21, fHe: 0.35 },
    sources: [source('He', 0, 1, 200), source('TX18/50', 0.18, 0.5, 200)],
  });
  const list = steps(computeBlend(req));
  assert.ok(!list.some(s => s.kind === 'source' && s.sourceId === 'He'));
});

test('la station ne descend jamais sous son minimum (pas d\'air à 21 %)', () => {
  const req = request({ start: tank(0.21, 0, 50), targetMix: { fO2: 0.215, fHe: 0 } });
  const r = computeBlend(req);
  if (r.feasible) r.steps.forEach(s => s.kind === 'station' && assert.ok(s.stationO2 >= 0.2199));
});

test('saisie invalide', () => {
  assert.ok(!computeBlend(request({ targetMix: { fO2: 0.6, fHe: 0.6 } })).feasible);
});
