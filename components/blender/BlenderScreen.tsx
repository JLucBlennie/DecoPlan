// Gas Blender : composer un mélange à partir d'un bloc non vide avec les gaz du club.
import { useEffect, useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { computeBlend } from '../../lib/dive/blender';
import { useBlenderStore } from '../../store/useBlenderStore';
import { sharedStyles } from '../../styles/sharedStyles';
import { fontSize, ocean, spacing } from '../../styles/theme';
import NumberStepper from '../ui/NumberStepper';
import { mixLabel, toBlendRequest } from './blenderRequest';
import { blenderStyles } from './blenderStyles';
import BlendResultView from './BlendResultView';
import CylinderFields from './CylinderFields';
import SourcesSection from './SourcesSection';
import SwitchRow from './SwitchRow';

export default function BlenderScreen() {
    const form = useBlenderStore();
    const { load, update, start, target, realGas, stationEnabled, stationMinO2, stationMaxO2, stationMaxBar, sources } = form;

    useEffect(() => { load(); }, [load]);

    const request = useMemo(
        () => toBlendRequest(form),
        [start, target, realGas, stationEnabled, stationMinO2, stationMaxO2, stationMaxBar, sources],
    );
    const result = useMemo(() => computeBlend(request), [request]);
    const patchTarget = (p: Partial<typeof target>) => update({ target: { ...target, ...p } });

    return (
        <SafeAreaView style={sharedStyles.screenContainer} edges={['bottom']}>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
                <View style={blenderStyles.card}>
                    <View style={blenderStyles.header}>
                        <Text style={blenderStyles.title}>Bloc de départ</Text>
                        <Text style={blenderStyles.hint}>{mixLabel(start.o2, start.he)}</Text>
                    </View>
                    <CylinderFields value={start} onChange={p => update({ start: { ...start, ...p } })} />
                </View>

                <View style={blenderStyles.card}>
                    <View style={blenderStyles.header}>
                        <Text style={blenderStyles.title}>Mélange voulu</Text>
                        <Text style={blenderStyles.hint}>{mixLabel(target.o2, target.he)}</Text>
                    </View>
                    <NumberStepper label="Pression" unit="bar" step={10} min={10} max={350} value={target.pressureBar}
                        onChange={pressureBar => patchTarget({ pressureBar })} />
                    <NumberStepper label="O₂" unit="%" min={1} max={100} value={target.o2}
                        onChange={o2 => patchTarget({ o2, he: Math.min(target.he, 100 - o2) })} />
                    <NumberStepper label="He" unit="%" step={5} min={0} max={99} value={target.he}
                        onChange={he => patchTarget({ he, o2: Math.min(target.o2, 100 - he) })} />
                </View>

                <Text style={styles.section}>GAZ DISPONIBLES</Text>
                <SourcesSection />

                <View style={blenderStyles.card}>
                    <SwitchRow label="Correction gaz réels" value={realGas} onChange={v => update({ realGas: v })} />
                </View>

                <BlendResultView request={request} result={result} />
                <Text style={styles.caution}>
                    Calcul d'aide au gonflage : il ne remplace ni l'analyse du mélange ni la formation de gonfleur.
                </Text>
            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    scroll: { alignSelf: 'stretch' },
    content: { padding: spacing.md, gap: spacing.sm, paddingBottom: spacing.xxl, width: '100%', maxWidth: 600, alignSelf: 'center' },
    section: { fontSize: fontSize.xs, fontWeight: '600', color: ocean.text.muted, marginTop: spacing.xs },
    caution: { fontSize: fontSize.xs, color: ocean.text.muted, textAlign: 'center' },
});
