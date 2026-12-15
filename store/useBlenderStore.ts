// store/useBlenderStore.ts
// Saisie du Gas Blender, mémorisée d'un gonflage à l'autre (pourcentages entiers ou décimaux).
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';

export interface CylinderForm {
    volumeL: number;
    pressureBar: number;
    o2: number;
    he: number;
}

export interface SourceForm extends CylinderForm {
    id: string;
    label: string;
    booster: boolean;
    boosterMinInletBar: number;
}

export interface BlenderForm {
    start: CylinderForm;
    target: { o2: number; he: number; pressureBar: number };
    stationEnabled: boolean;
    stationMinO2: number;
    stationMaxO2: number;
    stationMaxBar: number;
    sources: SourceForm[];
    realGas: boolean;
}

export const DEFAULT_BLENDER_FORM: BlenderForm = {
    start: { volumeL: 12, pressureBar: 50, o2: 21, he: 0 },
    target: { o2: 32, he: 0, pressureBar: 220 },
    stationEnabled: true,
    stationMinO2: 22,
    stationMaxO2: 40,
    stationMaxBar: 225,
    sources: [],
    realGas: true,
};

type BlenderStore = BlenderForm & {
    load: () => Promise<void>;
    update: (patch: Partial<BlenderForm>) => void;
};

const STORAGE_KEY = 'decoplan_blender';

const formOf = (s: BlenderStore): BlenderForm => ({
    start: s.start,
    target: s.target,
    stationEnabled: s.stationEnabled,
    stationMinO2: s.stationMinO2,
    stationMaxO2: s.stationMaxO2,
    stationMaxBar: s.stationMaxBar,
    sources: s.sources,
    realGas: s.realGas,
});

export const useBlenderStore = create<BlenderStore>((set, get) => ({
    ...DEFAULT_BLENDER_FORM,

    load: async () => {
        try {
            const saved = await AsyncStorage.getItem(STORAGE_KEY);
            if (saved) set({ ...DEFAULT_BLENDER_FORM, ...JSON.parse(saved) });
        } catch {
            // Saisie illisible : on garde les valeurs par défaut.
        }
    },

    update: (patch) => {
        set(patch);
        AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(formOf(get()))).catch(() => {});
    },
}));
