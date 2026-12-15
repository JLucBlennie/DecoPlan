// Gaz disponibles au club : station Nitrox et blocs tampons.
import { Text, TouchableOpacity, View } from 'react-native';
import uuid from 'react-native-uuid';

import { useBlenderStore, type SourceForm } from '../../store/useBlenderStore';
import { spacing } from '../../styles/theme';
import NumberStepper from '../ui/NumberStepper';
import { blenderStyles as styles } from './blenderStyles';
import SourceCard from './SourceCard';
import SwitchRow from './SwitchRow';

const MAX_SOURCES = 5;

const PRESETS = [
    { button: '+ Tampon', label: 'Tampon', o2: 18, he: 50 },
    { button: '+ O₂', label: 'O₂', o2: 100, he: 0 },
    { button: '+ He', label: 'He', o2: 0, he: 100 },
];

export default function SourcesSection() {
    const { stationEnabled, stationMinO2, stationMaxO2, stationMaxBar, sources, update } = useBlenderStore();

    const add = (preset: typeof PRESETS[number]) => update({
        sources: [...sources, {
            id: uuid.v4() as string, label: preset.label, o2: preset.o2, he: preset.he,
            volumeL: 50, pressureBar: 200, booster: false, boosterMinInletBar: 30,
        }],
    });
    const patch = (id: string, p: Partial<SourceForm>) =>
        update({ sources: sources.map(s => (s.id === id ? { ...s, ...p } : s)) });

    return (
        <>
            <View style={styles.card}>
                <Text style={styles.title}>Station Nitrox</Text>
                <SwitchRow label="Disponible" value={stationEnabled} onChange={v => update({ stationEnabled: v })} />
                {stationEnabled && (
                    <>
                        <NumberStepper label="O₂ minimum" unit="%" min={21} max={stationMaxO2} value={stationMinO2}
                            onChange={v => update({ stationMinO2: v })} />
                        <NumberStepper label="O₂ maximum" unit="%" min={stationMinO2} max={50} value={stationMaxO2}
                            onChange={v => update({ stationMaxO2: v })} />
                        <NumberStepper label="Pression de gonflage max" unit="bar" step={5} min={150} max={350}
                            value={stationMaxBar} onChange={v => update({ stationMaxBar: v })} />
                    </>
                )}
            </View>

            {sources.map(s => (
                <SourceCard key={s.id} source={s} onChange={p => patch(s.id, p)}
                    onRemove={() => update({ sources: sources.filter(x => x.id !== s.id) })} />
            ))}

            {sources.length < MAX_SOURCES && (
                <View style={{ flexDirection: 'row', gap: spacing.sm, alignSelf: 'stretch' }}>
                    {PRESETS.map(p => (
                        <TouchableOpacity key={p.button} style={styles.addBtn} onPress={() => add(p)}>
                            <Text style={styles.addTxt}>{p.button}</Text>
                        </TouchableOpacity>
                    ))}
                </View>
            )}
        </>
    );
}
