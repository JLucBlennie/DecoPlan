// Une étape de la marche à suivre.
import { StyleSheet, Text, View } from 'react-native';

import type { BlendStep } from '../../lib/dive/blender';
import { fontSize, ocean, radius, spacing } from '../../styles/theme';

const bar = (v: number) => `${Math.round(v)} bar`;
const litres = (v: number) => `${Math.round(v)} L`;
const oneDecimal = (v: number) => v.toFixed(1).replace('.', ',');

function describe(step: BlendStep): { title: string; detail: string } {
    switch (step.kind) {
        case 'drain':
            return {
                title: `Purger jusqu'à ${bar(step.toBar)}`,
                detail: `De ${bar(step.fromBar)} à ${bar(step.toBar)} · ${litres(step.litres)} évacués`,
            };
        case 'station':
            return {
                title: `Station à ${oneDecimal(step.stationO2 * 100)} % jusqu'à ${bar(step.toBar)}`,
                detail: `De ${bar(step.fromBar)} à ${bar(step.toBar)} · ${litres(step.litres)}`,
            };
        case 'source':
            return {
                title: `${step.booster ? 'Surpresser' : 'Transférer'} « ${step.label} » jusqu'à ${bar(step.toBar)}`,
                detail: `De ${bar(step.fromBar)} à ${bar(step.toBar)} · ${litres(step.litres)} · reste ${bar(step.sourceAfterBar)} dans la source`,
            };
    }
}

export default function BlendStepRow({ index, step }: { index: number; step: BlendStep }) {
    const { title, detail } = describe(step);
    return (
        <View style={styles.row}>
            <Text style={styles.index}>{index}</Text>
            <View style={styles.texts}>
                <Text style={styles.title}>{title}</Text>
                <Text style={styles.detail}>{detail}</Text>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    row: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
    index: {
        width: 22, height: 22, lineHeight: 22, textAlign: 'center', borderRadius: radius.full,
        backgroundColor: ocean.bg.raised, color: ocean.text.primary, fontSize: fontSize.xs,
    },
    texts: { flex: 1, gap: 2 },
    title: { fontSize: fontSize.sm, fontWeight: '600', color: ocean.text.primary },
    detail: { fontSize: fontSize.xs, color: ocean.text.secondary },
});
