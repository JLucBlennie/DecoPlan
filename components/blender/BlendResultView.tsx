// Verdict (réalisable ou non), marche à suivre et rappels de sécurité.
import { StyleSheet, Text, View } from 'react-native';

import type { BlendRequest, BlendResult, BlendStep } from '../../lib/dive/blender';
import { fontSize, ocean, spacing } from '../../styles/theme';
import { mixLabel } from './blenderRequest';
import { blenderStyles } from './blenderStyles';
import BlendStepRow from './BlendStepRow';

const Steps = ({ steps }: { steps: BlendStep[] }) => (
    <>{steps.map((step, i) => <BlendStepRow key={i} index={i + 1} step={step} />)}</>
);

/** Matériel compatible O₂ à rappeler dès qu'un gaz dépasse 40 % d'O₂. */
function needsOxygenService(req: BlendRequest): boolean {
    return req.targetMix.fO2 > 0.4 || req.start.mix.fO2 > 0.4 || req.sources.some(s => s.mix.fO2 > 0.4);
}

export default function BlendResultView({ request, result }: { request: BlendRequest; result: BlendResult }) {
    const color = result.feasible ? ocean.accent.green : ocean.accent.red;
    const closest = result.feasible ? undefined : result.closest;

    return (
        <View style={[blenderStyles.card, { borderColor: color, borderWidth: 1 }]}>
            <Text style={[styles.verdict, { color }]}>
                {result.feasible ? '✓ Réalisable' : '✕ Non réalisable'}
            </Text>

            {result.feasible && (result.steps.length
                ? <Steps steps={result.steps} />
                : <Text style={blenderStyles.text}>Le bloc contient déjà le mélange voulu.</Text>)}

            {!result.feasible && result.reasons.map(reason => (
                <Text key={reason} style={blenderStyles.text}>{reason}</Text>
            ))}

            {closest && (
                <View style={styles.closest}>
                    <Text style={blenderStyles.title}>
                        Au plus proche : {mixLabel(closest.mix.fO2 * 100, closest.mix.fHe * 100)} à {request.targetPressureBar} bar
                    </Text>
                    <Steps steps={closest.steps} />
                </View>
            )}

            {(result.feasible || closest) && (
                <Text style={styles.safety}>
                    ⚠ Analyser l'O₂{request.targetMix.fHe > 0 ? ' et l\'He' : ''} après gonflage, à température stabilisée,
                    et étiqueter le bloc.
                    {needsOxygenService(request) ? ' Plus de 40 % d\'O₂ : matériel compatible oxygène obligatoire.' : ''}
                </Text>
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    verdict: { fontSize: fontSize.lg, fontWeight: '700' },
    closest: { gap: spacing.sm, marginTop: spacing.xs },
    safety: { fontSize: fontSize.xs, color: ocean.accent.amber, marginTop: spacing.xs },
});
