export interface StrengthEffortOption {
  id: "4_plus" | "3_left" | "2_left" | "0_1_left";
  shortLabel: string;
  subLabel: string;
  rpe: number;
  rirDescription: string;
  feelDescription: string;
}

export interface CardioEffortOption {
  id: "easy" | "steady" | "brisk" | "too_hard";
  shortLabel: string;
  subLabel: string;
  rpe: number;
  talkTest: string;
}

export const STRENGTH_EFFORT_OPTIONS: StrengthEffortOption[] = [
  {
    id: "4_plus",
    shortLabel: "4+ left",
    subLabel: "Easy",
    rpe: 6,
    rirDescription: "4+ reps left in the tank",
    feelDescription: "Comfortable, crisp bar speed (warm-up or light volume)",
  },
  {
    id: "3_left",
    shortLabel: "3 left",
    subLabel: "Moderate",
    rpe: 7,
    rirDescription: "3 clean reps left",
    feelDescription: "Challenging and controlled — no straining",
  },
  {
    id: "2_left",
    shortLabel: "2 left",
    subLabel: "Solid · Cap",
    rpe: 7.5,
    rirDescription: "2–3 reps left",
    feelDescription: "Strong working effort right at your safe ceiling",
  },
  {
    id: "0_1_left",
    shortLabel: "0–1 left",
    subLabel: "Too Hard",
    rpe: 9,
    rirDescription: "0–1 reps left (near failure)",
    feelDescription: "Grinding / straining — signals Gemini to dial weight back",
  },
];

export const CARDIO_EFFORT_OPTIONS: CardioEffortOption[] = [
  {
    id: "easy",
    shortLabel: "Easy",
    subLabel: "Full chat",
    rpe: 5.5,
    talkTest: "Can speak in full sentences comfortably",
  },
  {
    id: "steady",
    shortLabel: "Steady",
    subLabel: "Short talk",
    rpe: 6.5,
    talkTest: "Can speak in short sentences (Zone 2 aerobic base)",
  },
  {
    id: "brisk",
    shortLabel: "Brisk",
    subLabel: "Safe cap",
    rpe: 7.5,
    talkTest: "A few words at a time — upper edge of safe ceiling",
  },
  {
    id: "too_hard",
    shortLabel: "Too Hard",
    subLabel: "Above cap",
    rpe: 9,
    talkTest: "Gasping / unable to talk — above guardrail cap",
  },
];

export function formatStrengthEffort(
  rpe: number | null | undefined,
  mode: "plain_english" | "rpe" = "plain_english"
): string {
  if (rpe == null) return "—";
  if (mode === "rpe") return `RPE ${rpe}`;
  if (rpe <= 6.2) return "4+ left";
  if (rpe <= 7.2) return "3 left";
  if (rpe <= 7.8) return "2 left";
  return "0–1 left";
}

export function formatCardioEffort(
  rpe: number | null | undefined,
  mode: "plain_english" | "rpe" = "plain_english"
): string {
  if (rpe == null) return "—";
  if (mode === "rpe") return `RPE ${rpe}`;
  if (rpe <= 6) return "Easy";
  if (rpe <= 7) return "Steady";
  if (rpe <= 7.8) return "Brisk";
  return "Too Hard";
}

export function isEffortAboveCap(rpe: number, maxRpe: number): boolean {
  return rpe > maxRpe + 0.01;
}
