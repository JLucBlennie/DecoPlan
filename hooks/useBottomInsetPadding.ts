import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Marge basse à ajouter au contenu d'un ScrollView sans SafeAreaView :
// évite que le dernier élément passe sous la barre de navigation Android.
export function useBottomInsetPadding(base: number): { paddingBottom: number } {
  const { bottom } = useSafeAreaInsets();
  return { paddingBottom: base + bottom };
}
