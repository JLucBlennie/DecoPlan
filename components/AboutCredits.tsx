import { Linking, StyleSheet, Text, View } from 'react-native';
import { fontSize, ocean, spacing } from '../styles/theme';

const PRIVACY_URL = 'https://trucs2jluc.blondy29.ovh/decoplan/confidentialite.html';
const NYXTOM_URL = 'https://github.com/nyxtom/dive';

// Sources d'inspiration, licence et politique de confidentialité.
export default function AboutCredits() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>SOURCES D'INSPIRATION</Text>
      <Text style={styles.text}>
        DecoPlan s'inspire des travaux de MV-Plan (Guy Wittig) et de nyxtom/dive (Thomas Holloway),
        sans reprendre leur code. Le modèle de décompression est le Bühlmann ZHL-16C, avec les
        Gradient Factors proposés par Erik Baker. Ces auteurs ne sont pas associés à DecoPlan.
      </Text>
      <Text style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL(NYXTOM_URL)}>
        github.com/nyxtom/dive
      </Text>
      <Text style={styles.text}>Code source sous licence MIT.</Text>
      <Text style={styles.link} accessibilityRole="link" onPress={() => Linking.openURL(PRIVACY_URL)}>
        Politique de confidentialité
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  title: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    color: ocean.text.muted,
  },
  text: {
    fontSize: fontSize.sm,
    color: ocean.text.secondary,
  },
  link: {
    fontSize: fontSize.sm,
    color: ocean.accent.blue,
    textDecorationLine: 'underline',
  },
});
