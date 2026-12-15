// Gas Blender – types (pressions en bar, volumes de bloc en litres d'eau, fractions 0..1).

export interface Mix {
  fO2: number;
  fHe: number;
}

export interface Cylinder {
  volumeL: number;
  pressureBar: number;
  mix: Mix;
}

/** Bloc tampon (ou bloc d'O₂ / He pur) dont on transfère le gaz. */
export interface SourceTank extends Cylinder {
  id: string;
  label: string;
  booster: boolean;
  /** Pression minimale d'aspiration du surpresseur. */
  boosterMinInletBar: number;
}

/** Station Nitrox : taux d'O₂ réglable entre son minimum (souvent 22 %) et son maximum. */
export interface NitroxStation {
  minO2: number;
  maxO2: number;
  maxPressureBar: number;
}

export interface BlendRequest {
  start: Cylinder;
  targetMix: Mix;
  targetPressureBar: number;
  sources: SourceTank[];
  station: NitroxStation | null;
  /** Correction de compressibilité (gaz réels) ; sinon gaz parfaits. */
  realGas: boolean;
}

export type BlendStep =
  | { kind: 'drain'; fromBar: number; toBar: number; litres: number }
  | {
      kind: 'source'; sourceId: string; label: string; booster: boolean;
      fromBar: number; toBar: number; litres: number; sourceAfterBar: number;
    }
  | { kind: 'station'; stationO2: number; fromBar: number; toBar: number; litres: number };

export type BlendResult =
  | { feasible: true; steps: BlendStep[] }
  | {
      feasible: false;
      reasons: string[];
      /** Mélange le plus proche réalisable à la pression voulue, s'il en existe un. */
      closest?: { mix: Mix; steps: BlendStep[] };
    };
