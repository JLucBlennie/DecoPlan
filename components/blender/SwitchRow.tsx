import { Switch, Text, View } from 'react-native';

import { ocean } from '../../styles/theme';
import { blenderStyles as styles } from './blenderStyles';

type Props = { label: string; value: boolean; onChange: (value: boolean) => void };

export default function SwitchRow({ label, value, onChange }: Props) {
    return (
        <View style={styles.header}>
            <Text style={[styles.text, { flexShrink: 1 }]}>{label}</Text>
            <Switch
                value={value}
                onValueChange={onChange}
                trackColor={{ true: ocean.accent.teal, false: ocean.border.strong }}
                accessibilityLabel={label}
            />
        </View>
    );
}
