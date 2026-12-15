// Conversion de la saisie (pourcentages) vers la demande du moteur (fractions).
import type { BlendRequest, Mix } from '../../lib/dive/blender';
import type { BlenderForm } from '../../store/useBlenderStore';

const mix = (o2: number, he: number): Mix => ({ fO2: o2 / 100, fHe: he / 100 });

export function toBlendRequest(form: BlenderForm): BlendRequest {
    const { start, target } = form;
    return {
        start: { volumeL: start.volumeL, pressureBar: start.pressureBar, mix: mix(start.o2, start.he) },
        targetMix: mix(target.o2, target.he),
        targetPressureBar: target.pressureBar,
        sources: form.sources.map(s => ({
            id: s.id, label: s.label, volumeL: s.volumeL, pressureBar: s.pressureBar, mix: mix(s.o2, s.he),
            booster: s.booster, boosterMinInletBar: s.boosterMinInletBar,
        })),
        station: form.stationEnabled
            ? { minO2: form.stationMinO2 / 100, maxO2: form.stationMaxO2 / 100, maxPressureBar: form.stationMaxBar }
            : null,
        realGas: form.realGas,
    };
}

/** « Air », « EAN32 », « TX18/50 », « O₂ », « He ». */
export function mixLabel(o2: number, he: number): string {
    const o = Math.round(o2);
    const h = Math.round(he);
    if (h >= 99) return 'He';
    if (o >= 99) return 'O₂';
    if (h > 0) return `TX${o}/${h}`;
    return o === 21 ? 'Air' : `EAN${o}`;
}
