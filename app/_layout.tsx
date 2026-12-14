// app/_layout.tsx
// Remplace navigation/AppNavigator.tsx.
// Expo Router lit ce fichier automatiquement comme layout racine.
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useLockPortrait } from '../hooks/useScreenOrientation';
import { useGazStore } from '../store/useGazStore';
import { usePlongeeStore } from '../store/usePlongeeStore';
import { usePreferencesStore } from '../store/usePreferencesStore';
import { ocean } from '../styles/theme';

export default function RootLayout() {
  useLockPortrait();   // portrait par défaut sur toute l'app
  const { initializeGazList } = useGazStore();
  const { initializePlongeeList } = usePlongeeStore();
  const { load: loadPreferences } = usePreferencesStore();

  useEffect(() => {
    initializeGazList();
    initializePlongeeList();
    loadPreferences();           // ← ajouter cette ligne
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: ocean.bg.deep },
          headerTintColor: ocean.text.primary,
          headerTitleStyle: { fontWeight: '500', fontSize: 17 },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: ocean.bg.deep },
        }}
      >
        {/* Accueil — pas de header (MenuPrincipal gère le sien) */}
        <Stack.Screen name="index" options={{ headerShown: false }} />

        {/* Gaz */}
        <Stack.Screen name="gestion-gaz" options={{ title: 'Gaz' }} />
        <Stack.Screen name="add-gaz" options={{ ...modal, title: 'Nouveau gaz' }} />
        <Stack.Screen name="edit-gaz" options={{ ...modal, title: 'Modifier le gaz' }} />

        {/* Gas Blender : gonflage avec les gaz du club */}
        <Stack.Screen name="blender" options={{ title: 'Gas Blender' }} />

        {/* Plongées */}
        <Stack.Screen name="gestion-plongee" options={{ title: 'Plongées' }} />
        <Stack.Screen name="add-plongee" options={{ ...modal, title: 'Nouvelle plongée' }} />
        <Stack.Screen name="edit-plongee" options={{ ...modal, title: 'Modifier la plongée' }} />

        {/* Runtime */}
        <Stack.Screen name="runtime" options={{ title: 'Calcul déco' }} />

        {/* À propos */}
        <Stack.Screen name="about" options={{ title: 'À propos' }} />

        {/* Optimisation : temps de fond maximal pour des blocs et gaz donnés */}
        <Stack.Screen name="optimizer" options={{ title: 'Optimiser' }} />

        {/* Mode pédagogique — préparation (1 ou 2 plongées) */}
        <Stack.Screen name="pedagogical-setup" options={{ title: 'Mode pédagogique' }} />

        {/* Mode pédagogique — plein écran, pas de header */}
        <Stack.Screen
          name="pedagogical"
          options={{
            headerShown: false,
            presentation: 'fullScreenModal',
            animation: 'slide_from_bottom',
          }}
        />

        {/* Préférences */}
        <Stack.Screen
          name="preferences"
          options={{ ...modal, title: 'Préférences' }}
        />
      </Stack>
    </SafeAreaProvider>
  );
}

// Options partagées pour les modales formulaires
const modal = {
  presentation: 'modal' as const,
  headerStyle: { backgroundColor: ocean.bg.surface },
  headerTintColor: ocean.text.primary,
  headerTitleStyle: { fontWeight: '500' as const, fontSize: 17 },
  headerShadowVisible: false,
  contentStyle: { backgroundColor: ocean.bg.surface },
};