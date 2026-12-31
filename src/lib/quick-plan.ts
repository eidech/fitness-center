import { GoogleGenAI } from "@google/genai";
import {
  calculateTimeBudget,
  sanitizeWorkoutToGuardrails,
  validateProposedWorkout,
  type ProposedWorkout,
  type SafetyGuardrailConfig,
  type SafetyValidationResult,
} from "./guardrails";

export interface QuickPlanRequest {
  durationMinutes: number;
  focus: "auto" | "upper" | "lower" | "cardio";
  readiness: "fresh" | "normal" | "low";
  primaryGoal: "hypertrophy" | "strength" | "endurance" | "longevity";
  equipment: string[];
  medicalNotes?: string;
  guardrails: SafetyGuardrailConfig;
}

export interface QuickPlanResponse {
  workout: ProposedWorkout;
  validation: SafetyValidationResult;
  timeBudgetSummary: string;
  generator: "gemini" | "deterministic_fallback";
}

/**
 * Deterministic fallback generator — always works offline or if GEMINI_API_KEY is unset.
 */
export function buildDeterministicFallbackWorkout(req: QuickPlanRequest): ProposedWorkout {
  const includeCardio = req.focus !== "cardio" && req.durationMinutes >= 45;
  const budget = calculateTimeBudget(
    req.durationMinutes,
    req.guardrails.minRestSeconds,
    includeCardio
  );

  const resolvedFocus: ProposedWorkout["focus"] =
    req.focus === "auto" ? "upper" : req.focus;

  const targetRpe =
    req.readiness === "low"
      ? Math.min(6.5, req.guardrails.maxRpe)
      : Math.min(7.0, req.guardrails.maxRpe);

  const repTarget =
    req.primaryGoal === "hypertrophy"
      ? Math.max(10, req.guardrails.minRepFloor)
      : Math.max(8, req.guardrails.minRepFloor);

  if (resolvedFocus === "cardio") {
    return sanitizeWorkoutToGuardrails(
      {
        title: `Zone 2 Steady Cardio (${budget.durationMinutes}m)`,
        focus: "cardio",
        durationMinutes: budget.durationMinutes,
        rationale: `Steady aerobic session tuned for ${budget.durationMinutes} min at ${req.readiness} readiness, staying comfortably under your ${req.guardrails.cardioMaxHrBpm} bpm cap.`,
        exercises: [],
        cardioFinisher: {
          title: "Zone 2 Treadmill Run / Incline Walk",
          durationMinutes: budget.durationMinutes - 5,
          targetZone: req.guardrails.cardioTargetZones,
          targetMaxHrBpm: req.guardrails.cardioMaxHrBpm - 4,
          targetRpe: Math.min(6.5, req.guardrails.maxRpe),
        },
      },
      req.guardrails
    );
  }

  const upperPool: ProposedWorkout["exercises"] = [
    {
      name: "Barbell Bench Press",
      muscleGroup: "Chest",
      modality: "compound",
      valsalvaRisk: "moderate",
      warmupSets: 1,
      workingSets: 3,
      targetReps: repTarget,
      targetWeightLbs: 165,
      targetRpe,
      restSeconds: Math.max(120, req.guardrails.minRestSeconds),
      notes: "Exhale smoothly on press",
    },
    {
      name: "Chest-Supported Dumbbell Row",
      muscleGroup: "Back",
      modality: "compound",
      valsalvaRisk: "low",
      workingSets: 3,
      targetReps: repTarget,
      targetWeightLbs: 55,
      targetRpe,
      restSeconds: req.guardrails.minRestSeconds,
    },
    {
      name: "Incline Dumbbell Press",
      muscleGroup: "Chest",
      modality: "compound",
      valsalvaRisk: "low",
      workingSets: 3,
      targetReps: repTarget + 2,
      targetWeightLbs: 45,
      targetRpe,
      restSeconds: req.guardrails.minRestSeconds,
    },
    {
      name: "Dumbbell Lateral Raise",
      muscleGroup: "Shoulders",
      modality: "isolation",
      valsalvaRisk: "low",
      workingSets: 3,
      targetReps: 12,
      targetWeightLbs: 20,
      targetRpe,
      restSeconds: req.guardrails.minRestSeconds,
    },
  ];

  const lowerPool: ProposedWorkout["exercises"] = [
    {
      name: "Goblet Squat",
      muscleGroup: "Quads",
      modality: "compound",
      valsalvaRisk: "low",
      warmupSets: 1,
      workingSets: 3,
      targetReps: repTarget,
      targetWeightLbs: 60,
      targetRpe,
      restSeconds: Math.max(120, req.guardrails.minRestSeconds),
    },
    {
      name: "Dumbbell Romanian Deadlift",
      muscleGroup: "Hamstrings",
      modality: "compound",
      valsalvaRisk: "moderate",
      workingSets: 3,
      targetReps: repTarget,
      targetWeightLbs: 50,
      targetRpe,
      restSeconds: Math.max(120, req.guardrails.minRestSeconds),
    },
    {
      name: "Bulgarian Split Squat",
      muscleGroup: "Quads",
      modality: "compound",
      valsalvaRisk: "low",
      workingSets: 3,
      targetReps: repTarget,
      targetWeightLbs: 30,
      targetRpe,
      restSeconds: req.guardrails.minRestSeconds,
    },
    {
      name: "Dead Bug (Dynamic)",
      muscleGroup: "Core",
      modality: "isolation",
      valsalvaRisk: "low",
      workingSets: 3,
      targetReps: 12,
      targetRpe: 6.5,
      restSeconds: req.guardrails.minRestSeconds,
    },
  ];

  const pool = resolvedFocus === "lower" ? lowerPool : upperPool;
  const exercises = pool.slice(0, budget.recommendedExercises);

  return sanitizeWorkoutToGuardrails(
    {
      title: `${resolvedFocus === "lower" ? "Lower" : "Upper"} Body — ${req.primaryGoal[0].toUpperCase() + req.primaryGoal.slice(1)} (${budget.durationMinutes}m)`,
      focus: resolvedFocus,
      durationMinutes: budget.durationMinutes,
      rationale: `Tuned for ${budget.durationMinutes} min at ${req.readiness} readiness (${req.primaryGoal} focus). Moderate-load ${repTarget}+ rep sets keep blood pressure controlled with 2–3 reps left in the tank.`,
      exercises,
      cardioFinisher: includeCardio
        ? {
            title: "Zone 2 Incline Walk Finisher",
            durationMinutes: budget.cardioMinutes,
            targetZone: "Zone 2",
            targetMaxHrBpm: req.guardrails.cardioMaxHrBpm - 6,
            targetRpe: 6.5,
          }
        : undefined,
    },
    req.guardrails
  );
}

/**
 * Generates a Just-in-Time workout via Gemini API (when configured), then runs the
 * Deterministic Safety Guardrail Engine before returning. Falls back deterministically
 * if the API key is missing or the network call fails.
 */
export async function generateQuickPlan(
  req: QuickPlanRequest
): Promise<QuickPlanResponse> {
  const includeCardio = req.focus !== "cardio" && req.durationMinutes >= 45;
  const budget = calculateTimeBudget(
    req.durationMinutes,
    req.guardrails.minRestSeconds,
    includeCardio
  );

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    const fallback = buildDeterministicFallbackWorkout(req);
    return {
      workout: fallback,
      validation: validateProposedWorkout(fallback, req.guardrails),
      timeBudgetSummary: budget.summary,
      generator: "deterministic_fallback",
    };
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = process.env.GEMINI_MODEL ?? "gemini-2.5-flash";
    const prompt = [
      `You are a calm, safety-first strength & conditioning coach.`,
      `Create a single workout JSON object matching this exact TypeScript shape:`,
      `{ "title": string, "focus": "upper"|"lower"|"full_body"|"cardio", "durationMinutes": number, "rationale": string, "exercises": [{ "name": string, "muscleGroup": string, "modality": "compound"|"isolation"|"cardio", "valsalvaRisk": "low"|"moderate", "warmupSets": number, "workingSets": number, "targetReps": number, "targetWeightLbs": number, "targetRpe": number, "restSeconds": number, "notes": string }], "cardioFinisher"?: { "title": string, "durationMinutes": number, "targetZone": string, "targetMaxHrBpm": number, "targetRpe": number } }`,
      `User context:`,
      `- Available time: ${budget.durationMinutes} minutes (budget: ${budget.summary}, max ${budget.recommendedExercises} exercises)`,
      `- Primary goal: ${req.primaryGoal}`,
      `- Requested focus: ${req.focus}`,
      `- Today's readiness: ${req.readiness}`,
      `- Equipment: ${req.equipment.join(", ")}`,
      `- Medical notes: ${req.medicalNotes || "None"}`,
      `HARD SAFETY RULES (must obey strictly):`,
      `- Max RPE: ${req.guardrails.maxRpe} (never to failure; keep 2+ reps in tank)`,
      `- Minimum reps per strength set: ${req.guardrails.minRepFloor}`,
      `- Minimum rest between sets: ${req.guardrails.minRestSeconds} seconds`,
      `- Excluded modalities: ${req.guardrails.excludedModalities.join(", ")}`,
      `- Cardio HR cap: ${req.guardrails.cardioMaxHrBpm} bpm (${req.guardrails.cardioTargetZones})`,
      `Return ONLY valid JSON with no markdown fences.`,
    ].join("\n");

    const response = await ai.models.generateContent({
      model,
      contents: prompt,
      config: { responseMimeType: "application/json" },
    });

    const rawText = response.text?.trim();
    if (!rawText) throw new Error("Empty Gemini response");

    const parsed = JSON.parse(rawText) as ProposedWorkout;
    const sanitized = sanitizeWorkoutToGuardrails(parsed, req.guardrails);
    const validation = validateProposedWorkout(sanitized, req.guardrails);

    if (!validation.passed || (req.focus !== "cardio" && sanitized.exercises.length === 0)) {
      throw new Error("Generated workout failed deterministic safety check");
    }

    return {
      workout: sanitized,
      validation,
      timeBudgetSummary: budget.summary,
      generator: "gemini",
    };
  } catch {
    const fallback = buildDeterministicFallbackWorkout(req);
    return {
      workout: fallback,
      validation: validateProposedWorkout(fallback, req.guardrails),
      timeBudgetSummary: budget.summary,
      generator: "deterministic_fallback",
    };
  }
}
