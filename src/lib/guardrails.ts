export interface SafetyGuardrailConfig {
  enabled: boolean;
  maxRpe: number;
  minRepFloor: number;
  minRestSeconds: number;
  cardioMaxHrBpm: number;
  cardioTargetZones: string;
  excludedModalities: string[];
  mandatoryWorkoutCue: string;
}

export interface ProposedExercise {
  name: string;
  muscleGroup: string;
  modality: "compound" | "isolation" | "isometric" | "cardio";
  valsalvaRisk?: "low" | "moderate" | "high";
  warmupSets?: number;
  workingSets: number;
  targetReps: number;
  targetWeightLbs?: number;
  targetRpe: number;
  restSeconds: number;
  notes?: string;
}

export interface ProposedCardioFinisher {
  title: string;
  durationMinutes: number;
  targetZone: string;
  targetMaxHrBpm: number;
  targetRpe: number;
}

export interface ProposedWorkout {
  title: string;
  focus: "upper" | "lower" | "full_body" | "cardio";
  durationMinutes: number;
  rationale: string;
  exercises: ProposedExercise[];
  cardioFinisher?: ProposedCardioFinisher;
}

export interface SafetyValidationResult {
  passed: boolean;
  checks: string[];
  violations: string[];
}

export interface TimeBudget {
  durationMinutes: number;
  warmupMinutes: number;
  cardioMinutes: number;
  strengthMinutes: number;
  maxWorkingSets: number;
  recommendedExercises: number;
  summary: string;
}

export const DEFAULT_BP_SAFE_GUARDRAILS: SafetyGuardrailConfig = {
  enabled: true,
  maxRpe: 7.5,
  minRepFloor: 8,
  minRestSeconds: 90,
  cardioMaxHrBpm: 142,
  cardioTargetZones: "Zone 2-3",
  excludedModalities: ["heavy_isometrics", "valsalva_max_lifts"],
  mandatoryWorkoutCue:
    "BP-Safe Guardrails Active · Exhale on effort · Keep 2+ reps in tank",
};

const ISOMETRIC_KEYWORDS = ["plank", "wall sit", "isometric", "static hold", "dead hang max"];
const VALSALVA_MAX_KEYWORDS = ["1rm", "max effort", "heavy leg press", "max deadlift", "max squat"];

/**
 * Deterministic time-budget calculator for 15-minute increment Quick Plan requests.
 * Ensures Gemini or the offline generator never prescribes a 75-min session for a 45-min window.
 */
export function calculateTimeBudget(
  durationMinutes: number,
  minRestSeconds: number,
  includeCardioFinisher: boolean
): TimeBudget {
  const clamped = Math.max(15, Math.min(90, Math.round(durationMinutes / 15) * 15));
  const warmupMinutes = clamped <= 30 ? 4 : 6;
  const cardioMinutes = includeCardioFinisher ? (clamped <= 30 ? 6 : clamped <= 45 ? 10 : 12) : 0;
  const strengthMinutes = Math.max(8, clamped - warmupMinutes - cardioMinutes);

  // Assume ~45s per working set + minRestSeconds recovery + ~15s transition
  const secondsPerSet = 45 + Math.max(60, minRestSeconds) + 15;
  const maxWorkingSets = Math.max(4, Math.floor((strengthMinutes * 60) / secondsPerSet));
  const recommendedExercises = Math.max(2, Math.min(6, Math.round(maxWorkingSets / 3)));

  const parts = [
    `~${maxWorkingSets} working sets`,
    `${minRestSeconds}s min rest`,
    ...(cardioMinutes > 0 ? [`${cardioMinutes}m cardio`] : []),
  ];

  return {
    durationMinutes: clamped,
    warmupMinutes,
    cardioMinutes,
    strengthMinutes,
    maxWorkingSets,
    recommendedExercises,
    summary: parts.join(" · "),
  };
}

/**
 * Deterministic Safety Validator — runs on EVERY AI-proposed workout (from Quick Plan or MCP)
 * before it can be accepted or started by the user.
 */
export function validateProposedWorkout(
  workout: ProposedWorkout,
  guardrails: SafetyGuardrailConfig
): SafetyValidationResult {
  if (!guardrails.enabled) {
    return {
      passed: true,
      checks: ["Guardrails disabled by user"],
      violations: [],
    };
  }

  const violations: string[] = [];
  const checks: string[] = [];

  const excludeIsometrics = guardrails.excludedModalities.includes("heavy_isometrics");
  const excludeValsalva = guardrails.excludedModalities.includes("valsalva_max_lifts");

  let rpeOk = true;
  let repFloorOk = true;
  let restOk = true;
  let modalityOk = true;

  for (const ex of workout.exercises) {
    const lowerName = ex.name.toLowerCase();

    if (ex.targetRpe > guardrails.maxRpe) {
      rpeOk = false;
      violations.push(
        `${ex.name}: target RPE ${ex.targetRpe} exceeds safety cap (${guardrails.maxRpe})`
      );
    }

    if (ex.modality !== "cardio" && ex.targetReps < guardrails.minRepFloor) {
      repFloorOk = false;
      violations.push(
        `${ex.name}: ${ex.targetReps} reps is below minimum rep floor (${guardrails.minRepFloor} reps)`
      );
    }

    if (ex.modality !== "cardio" && ex.restSeconds < guardrails.minRestSeconds) {
      restOk = false;
      violations.push(
        `${ex.name}: ${ex.restSeconds}s rest is below minimum rest (${guardrails.minRestSeconds}s)`
      );
    }

    if (
      excludeIsometrics &&
      (ex.modality === "isometric" || ISOMETRIC_KEYWORDS.some((k) => lowerName.includes(k)))
    ) {
      modalityOk = false;
      violations.push(`${ex.name}: isometric hold excluded by safety guardrails`);
    }

    if (
      excludeValsalva &&
      (ex.valsalvaRisk === "high" || VALSALVA_MAX_KEYWORDS.some((k) => lowerName.includes(k)))
    ) {
      modalityOk = false;
      violations.push(`${ex.name}: high Valsalva / BP-spike lift excluded by safety guardrails`);
    }
  }

  let cardioOk = true;
  if (workout.cardioFinisher) {
    if (workout.cardioFinisher.targetMaxHrBpm > guardrails.cardioMaxHrBpm) {
      cardioOk = false;
      violations.push(
        `${workout.cardioFinisher.title}: target HR ${workout.cardioFinisher.targetMaxHrBpm} bpm exceeds cap (${guardrails.cardioMaxHrBpm} bpm)`
      );
    }
    if (workout.cardioFinisher.targetRpe > guardrails.maxRpe) {
      cardioOk = false;
      violations.push(
        `${workout.cardioFinisher.title}: cardio effort RPE ${workout.cardioFinisher.targetRpe} exceeds cap (${guardrails.maxRpe})`
      );
    }
  }

  if (rpeOk) checks.push("Keep 2+ reps in tank");
  if (repFloorOk) checks.push(`>= ${guardrails.minRepFloor} reps`);
  if (modalityOk) checks.push("No isometrics/Valsalva");
  if (restOk) checks.push(`${guardrails.minRestSeconds}s+ rest`);
  if (cardioOk && workout.cardioFinisher) checks.push(`HR <= ${guardrails.cardioMaxHrBpm} bpm`);

  return {
    passed: violations.length === 0,
    checks,
    violations,
  };
}

/**
 * Deterministic sanitizer used to clamp any borderline LLM output or offline fallback
 * so it strictly obeys every hard guardrail before validation.
 */
export function sanitizeWorkoutToGuardrails(
  workout: ProposedWorkout,
  guardrails: SafetyGuardrailConfig
): ProposedWorkout {
  if (!guardrails.enabled) return workout;

  const excludeIsometrics = guardrails.excludedModalities.includes("heavy_isometrics");
  const excludeValsalva = guardrails.excludedModalities.includes("valsalva_max_lifts");

  const safeExercises = workout.exercises
    .filter((ex) => {
      const lower = ex.name.toLowerCase();
      if (excludeIsometrics && (ex.modality === "isometric" || ISOMETRIC_KEYWORDS.some((k) => lower.includes(k)))) {
        return false;
      }
      if (excludeValsalva && (ex.valsalvaRisk === "high" || VALSALVA_MAX_KEYWORDS.some((k) => lower.includes(k)))) {
        return false;
      }
      return true;
    })
    .map((ex) => ({
      ...ex,
      targetRpe: Math.min(ex.targetRpe, guardrails.maxRpe),
      targetReps: ex.modality === "cardio" ? ex.targetReps : Math.max(ex.targetReps, guardrails.minRepFloor),
      restSeconds: ex.modality === "cardio" ? ex.restSeconds : Math.max(ex.restSeconds, guardrails.minRestSeconds),
    }));

  const safeCardio = workout.cardioFinisher
    ? {
        ...workout.cardioFinisher,
        targetMaxHrBpm: Math.min(workout.cardioFinisher.targetMaxHrBpm, guardrails.cardioMaxHrBpm),
        targetRpe: Math.min(workout.cardioFinisher.targetRpe, guardrails.maxRpe),
      }
    : undefined;

  return {
    ...workout,
    exercises: safeExercises,
    cardioFinisher: safeCardio,
  };
}
