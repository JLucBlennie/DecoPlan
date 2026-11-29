// components/PreferencesScreen.tsx
import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import Slider from '@react-native-community/slider';
import React from 'react';
import {
    Alert, ScrollView, StyleSheet,
    Text, TouchableOpacity, View,
} from 'react-native';

import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { sharedStyles } from '../styles/sharedStyles';
import { fontSize, ocean, radius, spacing } from '../styles/theme';

type GfKeys = ['gfLow', 'gfHigh'] | ['gfLowTrimix', 'gfHighTrimix'] | ['gfLowCcr', 'gfHighCcr'];

/** Section GF Low / GF High (contrainte GF Low ≤ GF High) pour un type de plongée. */
function GfSection({ title, subtitle, gfLow, gfHigh, onChange, keys }: {
    title: string;
    subtitle: string;
    gfLow: number;
    gfHigh: number;
    onChange: (patch: Partial<Record<GfKeys[number], number>>) => void;
    keys: GfKeys;
}) {
    const [lowKey, highKey] = keys;
    return (
        <Section title={title} subtitle={subtitle}>
            <PrefSlider
                label="GF Low"
                hint="Conservatisme en profondeur (premier palier)"
                value={gfLow}
                min={0.10} max={1.00} step={0.05}
                format={v => `${Math.round(v * 100)} %`}
                color={ocean.accent.blue}
                onChange={v => onChange({ [lowKey]: v, [highKey]: Math.max(gfHigh, v) })}
            />

            <PrefSlider
                label="GF High"
                hint="Conservatisme en surface (dernier palier)"
                value={gfHigh}
                min={0.10} max={1.00} step={0.05}
                format={v => `${Math.round(v * 100)} %`}
                color={ocean.accent.blue}
                onChange={v => onChange({ [highKey]: v, [lowKey]: Math.min(gfLow, v) })}
            />

            {/* Indicateur de pente GF */}
            <View style={styles.gfSlope}>
                <View style={styles.gfSlopeDotSmall} />
                <View style={[styles.gfSlopeLine, { borderColor: ocean.accent.blue + '50' }]} />
                <View style={[styles.gfSlopeDotLarge, { backgroundColor: ocean.accent.blue }]} />
                <Text style={styles.gfSlopeTxt}>
                    Pente {Math.round(gfLow * 100)}→{Math.round(gfHigh * 100)} %
                    {gfLow <= 0.30 ? '  · conservateur' : gfHigh >= 0.95 ? '  · ouvert' : ''}
                </Text>
            </View>
        </Section>
    );
}

export default function PreferencesScreen() {
    const {
        gfLow, gfHigh, gfLowTrimix, gfHighTrimix, gfLowCcr, gfHighCcr, rmvFond, rmvDeco, reserveBottomBar, reserveDecoBar,
        descentRateMMin, ascentRateMMin, ascentRateBetweenStopsMMin,
        ccrSetpointLow, ccrSetpointHigh, ccrSwitchDepthM, ccrBailoutMaxEndM,
        update, reset,
    } = usePreferencesStore();

    const handleReset = () => {
        Alert.alert(
            'Réinitialiser les préférences',
            'Remettre toutes les valeurs par défaut ?',
            [
                { text: 'Annuler', style: 'cancel' },
                { text: 'Réinitialiser', style: 'destructive', onPress: reset },
            ],
        );
    };

    return (
        <SafeAreaView style={sharedStyles.screenContainer} edges={['top', 'bottom']}>
            <ScrollView style={styles.scroll} contentContainerStyle={styles.content}>

                {/* ── Gradient Factors ──────────────────────────────────────────────── */}
                <GfSection
                    title="GF par défaut — circuit ouvert, air"
                    subtitle="Sans hélium : des GF proches (parallèles aux M-values) ont du sens, pas en dessous de 85 %"
                    gfLow={gfLow} gfHigh={gfHigh}
                    onChange={update}
                    keys={['gfLow', 'gfHigh']}
                />

                <GfSection
                    title="GF par défaut — circuit ouvert, trimix"
                    subtitle="Plongées avec de l'hélium dans un gaz de fond"
                    gfLow={gfLowTrimix} gfHigh={gfHighTrimix}
                    onChange={update}
                    keys={['gfLowTrimix', 'gfHighTrimix']}
                />

                <GfSection
                    title="GF par défaut — recycleur (CCR)"
                    subtitle="Appliqués aux plongées en circuit fermé"
                    gfLow={gfLowCcr} gfHigh={gfHighCcr}
                    onChange={update}
                    keys={['gfLowCcr', 'gfHighCcr']}
                />

                {/* ── Consommation ─────────────────────────────────────────────────── */}
                <Section title="Consommation (RMV surface)"
                    subtitle="Volume respiré à la pression de surface">

                    <PrefSlider
                        label="RMV fond"
                        hint="Pendant la descente et le fond"
                        value={rmvFond}
                        min={8} max={40} step={1}
                        format={v => `${v} L/min`}
                        color={ocean.accent.teal}
                        onChange={v => update({ rmvFond: v })}
                    />

                    <PrefSlider
                        label="RMV déco"
                        hint="Pendant les paliers (effort réduit)"
                        value={rmvDeco}
                        min={6} max={30} step={1}
                        format={v => `${v} L/min`}
                        color={ocean.accent.teal}
                        onChange={v => update({ rmvDeco: v })}
                    />

                    <InfoRow icon="info-outline"
                        text={`À ${rmvFond} L/min fond, un bloc 12 L/200 bar dure env. ${Math.round(12 * 200 / rmvFond)} min en surface (sans pression).`}
                    />
                </Section>

                {/* ── Réserve de gaz ───────────────────────────────────────────────── */}
                <Section title="Réserve de gaz"
                    subtitle="Pression à garder dans chaque bloc pour dimensionner les gaz nécessaires">

                    <PrefSlider
                        label="Réserve gaz de fond"
                        hint="Pression minimale gardée dans le bloc de fond"
                        value={reserveBottomBar}
                        min={0} max={100} step={5}
                        format={v => `${v} bar`}
                        color={ocean.accent.teal}
                        onChange={v => update({ reserveBottomBar: v })}
                    />

                    <PrefSlider
                        label="Réserve gaz de déco et bail-out"
                        hint="Pression minimale gardée dans chaque bloc de déco ou de bail-out"
                        value={reserveDecoBar}
                        min={0} max={100} step={5}
                        format={v => `${v} bar`}
                        color={ocean.accent.teal}
                        onChange={v => update({ reserveDecoBar: v })}
                    />
                </Section>

                {/* ── Vitesses ─────────────────────────────────────────────────── */}
                <Section title="Vitesses de déplacement"
                    subtitle="Norme FFESSM : descente 20 m/min, remontée 9–15 m/min, entre paliers 6 m/min">

                    <PrefSlider
                        label="Descente"
                        hint="Vitesse maximale de descente"
                        value={descentRateMMin}
                        min={5} max={30} step={1}
                        format={v => `${v} m/min`}
                        color="#BA7517"
                        onChange={v => update({ descentRateMMin: v })}
                    />

                    <PrefSlider
                        label="Remontée"
                        hint="Vitesse de remontée du fond jusqu'au 1er palier"
                        value={ascentRateMMin}
                        min={3} max={15} step={1}
                        format={v => `${v} m/min`}
                        color="#BA7517"
                        onChange={v => update({ ascentRateMMin: v })}
                    />

                    {ascentRateMMin > 10 && (
                        <InfoRow icon="warning" color="#BA7517"
                            text="Attention : la norme FFESSM recommande ≤ 10 m/min en remontée."
                        />
                    )}

                    <PrefSlider
                        label="Remontée entre paliers"
                        hint="Vitesse entre chaque palier, et du dernier palier à la surface — plus lente"
                        value={ascentRateBetweenStopsMMin}
                        min={1} max={10} step={1}
                        format={v => `${v} m/min`}
                        color="#BA7517"
                        onChange={v => update({ ascentRateBetweenStopsMMin: v })}
                    />

                    {ascentRateBetweenStopsMMin > 6 && (
                        <InfoRow icon="warning" color="#BA7517"
                            text="Attention : la norme FFESSM recommande ≤ 6 m/min entre les paliers."
                        />
                    )}
                </Section>

                {/* ── CCR ───────────────────────────────────────────────────────────── */}
                <Section title="Recycleur (CCR)"
                    subtitle="Set points de ppO₂ et profondeur de bascule, utilisés pour les plongées en circuit fermé">

                    <PrefSlider
                        label="Set point bas"
                        hint="Surface et début de descente"
                        value={ccrSetpointLow}
                        min={0.4} max={1.0} step={0.05}
                        format={v => `${v.toFixed(2)} bar`}
                        color={ocean.accent.blue}
                        onChange={v => update({
                            ccrSetpointLow: v,
                            ccrSetpointHigh: Math.max(ccrSetpointHigh, v),
                        })}
                    />

                    <PrefSlider
                        label="Set point haut"
                        hint="Fond et décompression"
                        value={ccrSetpointHigh}
                        min={1.0} max={1.6} step={0.05}
                        format={v => `${v.toFixed(2)} bar`}
                        color={ocean.accent.blue}
                        onChange={v => update({
                            ccrSetpointHigh: v,
                            ccrSetpointLow: Math.min(ccrSetpointLow, v),
                        })}
                    />

                    <PrefSlider
                        label="Bascule bas → haut"
                        hint="Profondeur à laquelle on passe au set point haut en descente"
                        value={ccrSwitchDepthM}
                        min={3} max={30} step={1}
                        format={v => `${v} m`}
                        color={ocean.accent.blue}
                        onChange={v => update({ ccrSwitchDepthM: v })}
                    />

                    <PrefSlider
                        label="END max du bail-out"
                        hint="Narcose équivalente maximale acceptée pour un gaz de bail-out (urgence)"
                        value={ccrBailoutMaxEndM}
                        min={30} max={50} step={1}
                        format={v => `${v} m`}
                        color={ocean.accent.blue}
                        onChange={v => update({ ccrBailoutMaxEndM: v })}
                    />

                    {ccrSetpointHigh > 1.4 && (
                        <InfoRow icon="warning" color="#BA7517"
                            text="Un set point haut au-delà de 1,4 bar augmente le risque d'hyperoxie (toxicité de l'O₂)."
                        />
                    )}

                    <InfoRow icon="info-outline"
                        text="Le bail-out est simulé en fin de phase fond, en circuit ouvert, avec les gaz de déco, le RMV déco et l'END max du bail-out."
                    />
                </Section>

                {/* ── Résumé ────────────────────────────────────────────────────── */}
                <Section title="Résumé des réglages">
                    <View style={styles.summaryGrid}>
                        <SummaryCell label="GF air" value={`${Math.round(gfLow * 100)}/${Math.round(gfHigh * 100)}`} />
                        <SummaryCell label="GF trimix" value={`${Math.round(gfLowTrimix * 100)}/${Math.round(gfHighTrimix * 100)}`} />
                        <SummaryCell label="GF CCR" value={`${Math.round(gfLowCcr * 100)}/${Math.round(gfHighCcr * 100)}`} />
                        <SummaryCell label="RMV fond" value={`${rmvFond} L/min`} />
                        <SummaryCell label="RMV déco" value={`${rmvDeco} L/min`} />
                        <SummaryCell label="Réserve fond" value={`${reserveBottomBar} bar`} />
                        <SummaryCell label="Réserve déco" value={`${reserveDecoBar} bar`} />
                        <SummaryCell label="Descente" value={`${descentRateMMin} m/min`} />
                        <SummaryCell label="Remontée" value={`${ascentRateMMin} m/min`} />
                        <SummaryCell label="Entre paliers" value={`${ascentRateBetweenStopsMMin} m/min`} />
                        <SummaryCell label="SP bas / haut" value={`${ccrSetpointLow.toFixed(2)} / ${ccrSetpointHigh.toFixed(2)}`} />
                        <SummaryCell label="Bascule SP" value={`${ccrSwitchDepthM} m`} />
                        <SummaryCell label="END max bail-out" value={`${ccrBailoutMaxEndM} m`} />
                    </View>
                </Section>

                {/* ── Reset ─────────────────────────────────────────────────────── */}
                <TouchableOpacity style={styles.resetBtn} onPress={handleReset} activeOpacity={0.8}>
                    <MaterialIcons name="restore" size={16} color={ocean.accent.red} />
                    <Text style={styles.resetBtnTxt}>Remettre les valeurs par défaut</Text>
                </TouchableOpacity>

                <View style={styles.disclaimer}>
                    <MaterialIcons name="info-outline" size={12} color={ocean.text.muted} />
                    <Text style={styles.disclaimerTxt}>
                        Ces réglages sont indicatifs. Toujours valider un profil avec un planificateur
                        certifié avant de plonger.
                    </Text>
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

// ── Sous-composants ───────────────────────────────────────────────────────────

function Section({ title, subtitle, children }: {
    title: string; subtitle?: string; children: React.ReactNode;
}) {
    return (
        <View style={sectionStyles.wrapper}>
            <Text style={sectionStyles.title}>{title}</Text>
            {subtitle && <Text style={sectionStyles.subtitle}>{subtitle}</Text>}
            <View style={sectionStyles.body}>{children}</View>
        </View>
    );
}

const sectionStyles = StyleSheet.create({
    wrapper: { marginBottom: spacing.md },
    title: { fontSize: fontSize.sm, fontWeight: '600', color: ocean.text.primary, marginBottom: 2 },
    subtitle: { fontSize: fontSize.xs, color: ocean.text.muted, marginBottom: spacing.sm },
    body: {
        backgroundColor: ocean.bg.surface,
        borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth,
        borderColor: ocean.border.subtle,
        padding: spacing.md, gap: spacing.md,
    },
});

function PrefSlider({ label, hint, value, min, max, step, format, color, onChange }: {
    label: string;
    hint: string;
    value: number;
    min: number;
    max: number;
    step: number;
    format: (v: number) => string;
    color: string;
    onChange: (v: number) => void;
}) {
    return (
        <View style={sliderStyles.wrapper}>
            <View style={sliderStyles.header}>
                <View>
                    <Text style={sliderStyles.label}>{label}</Text>
                    <Text style={sliderStyles.hint}>{hint}</Text>
                </View>
                <Text style={[sliderStyles.value, { color }]}>{format(value)}</Text>
            </View>
            <Slider
                style={sliderStyles.slider}
                minimumValue={min} maximumValue={max} step={step}
                value={value}
                onValueChange={onChange}
                minimumTrackTintColor={color}
                maximumTrackTintColor="rgba(255,255,255,0.12)"
                thumbTintColor={color}
            />
            <View style={sliderStyles.axis}>
                <Text style={sliderStyles.axisTxt}>{format(min)}</Text>
                <Text style={sliderStyles.axisTxt}>{format(max)}</Text>
            </View>
        </View>
    );
}

const sliderStyles = StyleSheet.create({
    wrapper: { gap: 2 },
    header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
    label: { fontSize: fontSize.sm, fontWeight: '500', color: ocean.text.primary },
    hint: { fontSize: fontSize.xs, color: ocean.text.muted, marginTop: 1 },
    value: { fontSize: fontSize.md, fontWeight: '600' },
    slider: { height: 32, marginHorizontal: -4 },
    axis: { flexDirection: 'row', justifyContent: 'space-between' },
    axisTxt: { fontSize: 9, color: ocean.text.muted },
});

function InfoRow({ icon, text, color }: { icon: string; text: string; color?: string }) {
    return (
        <View style={infoStyles.row}>
            <MaterialIcons name={icon as any} size={13} color={color ?? ocean.text.muted} />
            <Text style={[infoStyles.txt, color ? { color } : undefined]}>{text}</Text>
        </View>
    );
}

const infoStyles = StyleSheet.create({
    row: { flexDirection: 'row', alignItems: 'flex-start', gap: 6 },
    txt: { fontSize: fontSize.xs, color: ocean.text.muted, flex: 1, lineHeight: 16 },
});

function SummaryCell({ label, value }: { label: string; value: string }) {
    return (
        <View style={summaryStyles.cell}>
            <Text style={summaryStyles.label}>{label}</Text>
            <Text style={summaryStyles.value}>{value}</Text>
        </View>
    );
}

const summaryStyles = StyleSheet.create({
    cell: { width: '50%', paddingVertical: 4 },
    label: { fontSize: fontSize.xs, color: ocean.text.muted },
    value: { fontSize: fontSize.sm, fontWeight: '500', color: ocean.text.primary, marginTop: 1 },
});

// ── Styles principaux ─────────────────────────────────────────────────────────
const styles = StyleSheet.create({
    scroll: { flex: 1 },
    content: { padding: spacing.md, paddingBottom: spacing.xxl },

    gfSlope: {
        flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2,
    },
    gfSlopeDotSmall: {
        width: 6, height: 6, borderRadius: 3,
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
    gfSlopeLine: {
        flex: 1, borderTopWidth: 1, borderStyle: 'dashed',
    },
    gfSlopeDotLarge: {
        width: 8, height: 8, borderRadius: 4,
    },
    gfSlopeTxt: { fontSize: fontSize.xs, color: ocean.text.muted },

    summaryGrid: { flexDirection: 'row', flexWrap: 'wrap' },

    resetBtn: {
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        gap: spacing.sm,
        backgroundColor: ocean.soft.red,
        borderRadius: radius.md,
        paddingVertical: spacing.md,
        marginBottom: spacing.md,
    },
    resetBtnTxt: { fontSize: fontSize.sm, color: ocean.accent.red },

    disclaimer: {
        flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xs,
        paddingHorizontal: spacing.xs,
    },
    disclaimerTxt: {
        fontSize: 9, color: ocean.text.muted, flex: 1, lineHeight: 14,
    },
});