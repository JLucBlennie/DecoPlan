import { StyleSheet } from 'react-native';

import { fontSize, ocean, radius, spacing } from '../../styles/theme';

export const blenderStyles = StyleSheet.create({
    card: {
        alignSelf: 'stretch', gap: spacing.sm, padding: spacing.md, borderRadius: radius.md,
        backgroundColor: ocean.bg.surface, borderWidth: 0.5, borderColor: ocean.border.subtle,
    },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm },
    title: { fontSize: fontSize.sm, fontWeight: '600', color: ocean.text.primary },
    hint: { fontSize: fontSize.xs, color: ocean.text.muted },
    text: { fontSize: fontSize.sm, color: ocean.text.secondary },
    addBtn: {
        flex: 1, alignItems: 'center', padding: spacing.sm, borderRadius: radius.md,
        borderWidth: 1, borderColor: ocean.border.strong,
    },
    addTxt: { fontSize: fontSize.sm, color: ocean.accent.blue },
});
