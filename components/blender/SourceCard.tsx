// Un bloc tampon (ou d'O₂ / He pur).
import { Text, TextInput, TouchableOpacity, View } from 'react-native';

import type { SourceForm } from '../../store/useBlenderStore';
import { fontSize, ocean, spacing } from '../../styles/theme';
import NumberStepper from '../ui/NumberStepper';
import { mixLabel } from './blenderRequest';
import { blenderStyles as styles } from './blenderStyles';
import CylinderFields from './CylinderFields';
import SwitchRow from './SwitchRow';

type Props = {
    source: SourceForm;
    onChange: (patch: Partial<SourceForm>) => void;
    onRemove: () => void;
};

export default function SourceCard({ source, onChange, onRemove }: Props) {
    return (
        <View style={styles.card}>
            <View style={styles.header}>
                <TextInput
                    style={[styles.title, { flex: 1, paddingVertical: spacing.xs }]}
                    value={source.label}
                    onChangeText={label => onChange({ label })}
                    placeholder="Nom du bloc"
                    placeholderTextColor={ocean.text.muted}
                />
                <Text style={styles.hint}>{mixLabel(source.o2, source.he)}</Text>
                <TouchableOpacity onPress={onRemove} accessibilityLabel={`Retirer ${source.label}`}>
                    <Text style={{ color: ocean.accent.red, fontSize: fontSize.sm }}>Retirer</Text>
                </TouchableOpacity>
            </View>
            <CylinderFields value={source} onChange={onChange} />
            <SwitchRow label="Surpresseur" value={source.booster} onChange={booster => onChange({ booster })} />
            {source.booster && (
                <NumberStepper label="Pression mini d'aspiration" unit="bar" step={5} min={0} max={100}
                    value={source.boosterMinInletBar}
                    onChange={boosterMinInletBar => onChange({ boosterMinInletBar })} />
            )}
        </View>
    );
}
