import { DEFAULT_BP_SAFE_GUARDRAILS, type SafetyGuardrailConfig } from "./guardrails";

export interface DemoUserProfile {
  name: string;
  email: string;
  role: "admin" | "member";
  primaryGoal: "hypertrophy" | "strength" | "endurance" | "longevity";
  secondaryFocus: string;
  weeklyTargetSessions: number;
  effortDisplay: "plain_english" | "rpe";
  equipment: string[];
  medicalNotes: string;
  appleShortcutName: string;
  guardrails: SafetyGuardrailConfig;
}

export const DEMO_PROFILE: DemoUserProfile = {
  name: "Demo User",
  email: "you@example.com",
  role: "admin",
  primaryGoal: "hypertrophy",
  secondaryFocus: "Zone 2 Aerobic Base",
  weeklyTargetSessions: 4,
  effortDisplay: "plain_english",
  equipment: ["Barbell", "Squat Rack", "Dumbbells", "Pull-Up Bar", "Treadmill"],
  medicalNotes:
    "Example constraint: avoid heavy isometric holds and breath-holding (Valsalva); follow physician-guided heart-rate and effort limits configured above.",
  appleShortcutName: "Sync Fitness Center",
  guardrails: DEFAULT_BP_SAFE_GUARDRAILS,
};

export interface ActiveSetRow {
  id: string;
  setNumber: number;
  isWarmup: boolean;
  prevLabel: string;
  weightLbs: number;
  reps: number;
  rpe: number;
  completed: boolean;
}

export interface ActiveExerciseCard {
  id: string;
  name: string;
  muscleGroup: string;
  restSeconds: number;
  sets: ActiveSetRow[];
}

export const DEMO_ACTIVE_WORKOUT: {
  title: string;
  mesocycleLabel: string;
  exercises: ActiveExerciseCard[];
  cardioFinisher: { title: string; target: string; completed: boolean };
} = {
  title: "Upper Body A",
  mesocycleLabel: "Hypertrophy Block · Week 3 of 6",
  exercises: [
    {
      id: "ex-bench",
      name: "Barbell Bench Press",
      muscleGroup: "Chest",
      restSeconds: 120,
      sets: [
        { id: "s1", setNumber: 1, isWarmup: true, prevLabel: "95 × 10", weightLbs: 95, reps: 10, rpe: 6, completed: true },
        { id: "s2", setNumber: 2, isWarmup: false, prevLabel: "160 × 10", weightLbs: 165, reps: 10, rpe: 7, completed: true },
        { id: "s3", setNumber: 3, isWarmup: false, prevLabel: "160 × 10", weightLbs: 165, reps: 10, rpe: 7, completed: false },
        { id: "s4", setNumber: 4, isWarmup: false, prevLabel: "160 × 10", weightLbs: 165, reps: 10, rpe: 7.5, completed: false },
      ],
    },
    {
      id: "ex-row",
      name: "Chest-Supported Dumbbell Row",
      muscleGroup: "Back",
      restSeconds: 90,
      sets: [
        { id: "r1", setNumber: 1, isWarmup: false, prevLabel: "50 × 10", weightLbs: 55, reps: 10, rpe: 7, completed: false },
        { id: "r2", setNumber: 2, isWarmup: false, prevLabel: "50 × 10", weightLbs: 55, reps: 10, rpe: 7, completed: false },
        { id: "r3", setNumber: 3, isWarmup: false, prevLabel: "50 × 10", weightLbs: 55, reps: 10, rpe: 7.5, completed: false },
      ],
    },
    {
      id: "ex-incline",
      name: "Incline Dumbbell Press",
      muscleGroup: "Chest",
      restSeconds: 90,
      sets: [
        { id: "i1", setNumber: 1, isWarmup: false, prevLabel: "45 × 12", weightLbs: 45, reps: 12, rpe: 7, completed: false },
        { id: "i2", setNumber: 2, isWarmup: false, prevLabel: "45 × 12", weightLbs: 45, reps: 12, rpe: 7, completed: false },
        { id: "i3", setNumber: 3, isWarmup: false, prevLabel: "45 × 12", weightLbs: 45, reps: 12, rpe: 7.5, completed: false },
      ],
    },
  ],
  cardioFinisher: {
    title: "Zone 2 Incline Walk Finisher",
    target: "10 min · 0.7 mi · Cap 142 bpm",
    completed: false,
  },
};

export const DEMO_CARDIO_SESSION = {
  id: "cardio-1",
  title: "Zone 2 Treadmill Run",
  mode: "steady_state" as const,
  syncedAgo: "Synced 2m ago · Apple Watch",
  durationFormatted: "28:14",
  distanceMiles: 2.15,
  avgPace: "13:07 /mi",
  avgHrBpm: 132,
  maxHrBpm: 139,
  hrCapBpm: 142,
  zones: [
    { label: "Zone 1", minutes: 4, pct: 14, color: "bg-secondary-container" },
    { label: "Zone 2", minutes: 21, pct: 75, color: "bg-primary" },
    { label: "Zone 3", minutes: 3, pct: 11, color: "bg-tertiary" },
  ],
  splits: [
    { label: "Mile 1", pace: "13:05 /mi", avgHrBpm: 128 },
    { label: "Mile 2", pace: "13:10 /mi", avgHrBpm: 134 },
    { label: "0.15 mi", pace: "12:58 /mi", avgHrBpm: 136 },
  ],
  sessionRpe: 6.5,
  notes: "Smooth nasal breathing throughout; felt fresh.",
};

export const DEMO_WEEKLY_PLAN = [
  { day: "Mon", date: "Dec 28", title: "Lower Body A", type: "strength", status: "completed", duration: "50m", effort: "3 left" },
  { day: "Tue", date: "Dec 29", title: "Zone 2 Treadmill Run", type: "cardio", status: "completed", duration: "28m", effort: "Steady" },
  { day: "Wed", date: "Dec 30", title: "Recovery / Mobility", type: "rest", status: "completed", duration: "15m", effort: "Easy" },
  { day: "Thu", date: "Dec 31", title: "Upper Body A", type: "strength", status: "today", duration: "45m", effort: "Target 2–3 left" },
  { day: "Fri", date: "Jan 1", title: "Zone 2 Incline Walk", type: "cardio", status: "planned", duration: "35m", effort: "Steady" },
  { day: "Sat", date: "Jan 2", title: "Lower Body B", type: "strength", status: "planned", duration: "50m", effort: "Target 2–3 left" },
  { day: "Sun", date: "Jan 3", title: "Rest Day", type: "rest", status: "planned", duration: "—", effort: "—" },
];

export const DEMO_AI_PROPOSAL = {
  id: "prop-week3-upper",
  title: "Week 3 Upper Body Progression",
  status: "pending" as "pending" | "accepted" | "tweaked" | "rejected",
  rationale:
    "Your Bench Press stayed comfortably at 3 reps left in the tank last week with steady HR recovery. Bumping working load by +5 lbs while keeping the 10-rep floor and adding a 10-min Zone 2 incline walk finisher.",
  safetyVerified: true,
  safetyChecks: ["Keep 2+ reps in tank", ">= 8 reps", "No isometrics/Valsalva", "90s+ rest"],
  diffs: [
    { exercise: "Barbell Bench Press", before: "3 × 10 @ 160 lbs (3 left)", after: "3 × 10 @ 165 lbs (2–3 left)" },
    { exercise: "Chest-Supported DB Row", before: "3 × 10 @ 50 lbs (3 left)", after: "3 × 10 @ 55 lbs (2–3 left)" },
    { exercise: "Zone 2 Incline Walk", before: "None", after: "10 min · Cap 142 bpm" },
  ],
};

export const DEMO_PROGRESS = {
  kpis: {
    weeklySessions: "4 / 4 sessions",
    streakWeeks: "5-week streak",
    bpSafePct: "98% BP-Safe Sets",
    hrCapBreaches: "0 HR Cap Breaches",
    restingHr: "56 bpm",
    hrvMs: "58 ms",
    zone2Pct: "86% Zone 2",
    monthlyVolumeDelta: "+12% vs last month",
  },
  strengthTrend: [
    { week: "W1", weight: 150, effort: "3 left" },
    { week: "W2", weight: 155, effort: "3 left" },
    { week: "W3", weight: 155, effort: "4+ left" },
    { week: "W4", weight: 160, effort: "3 left" },
    { week: "W5", weight: 160, effort: "3 left" },
    { week: "W6", weight: 160, effort: "3 left" },
    { week: "W7", weight: 165, effort: "2–3 left" },
    { week: "W8", weight: 165, effort: "3 left" },
  ],
  muscleVolume: [
    { group: "Chest", sets: 12, target: 12, status: "Ready" },
    { group: "Back", sets: 13, target: 14, status: "Ready" },
    { group: "Quads", sets: 10, target: 12, status: "Recovered" },
    { group: "Hamstrings", sets: 9, target: 10, status: "Recovered" },
    { group: "Shoulders", sets: 10, target: 12, status: "Ready" },
    { group: "Arms", sets: 8, target: 10, status: "Ready" },
    { group: "Core", sets: 6, target: 8, status: "Recovered" },
  ],
  cardioTrend: [
    { week: "W1", zone2Min: 68, avgHr: 135, pace: "13:38" },
    { week: "W2", zone2Min: 74, avgHr: 134, pace: "13:30" },
    { week: "W3", zone2Min: 80, avgHr: 133, pace: "13:24" },
    { week: "W4", zone2Min: 82, avgHr: 133, pace: "13:19" },
    { week: "W5", zone2Min: 90, avgHr: 132, pace: "13:14" },
    { week: "W6", zone2Min: 95, avgHr: 132, pace: "13:07" },
  ],
  recentSessions: [
    { id: "rs1", date: "Dec 29", title: "Zone 2 Treadmill Run", type: "cardio", duration: "28m", effort: "Steady", hr: "132 / 139 bpm", safe: true },
    { id: "rs2", date: "Dec 28", title: "Lower Body A", type: "strength", duration: "50m", effort: "3 left", hr: "112 / 128 bpm", safe: true },
    { id: "rs3", date: "Dec 26", title: "Upper Body B", type: "strength", duration: "46m", effort: "2–3 left", hr: "108 / 124 bpm", safe: true },
    { id: "rs4", date: "Dec 24", title: "Zone 2 Incline Walk", type: "cardio", duration: "35m", effort: "Easy", hr: "126 / 134 bpm", safe: true },
  ],
};
