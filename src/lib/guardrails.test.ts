import { describe, it, expect } from "vitest";
import {
  DEFAULT_BP_SAFE_GUARDRAILS,
  calculateTimeBudget,
  validateProposedWorkout,
  sanitizeWorkoutToGuardrails,
  type ProposedWorkout,
} from "./guardrails";

const SAFE_WORKOUT: ProposedWorkout = {
  title: "Upper Body A — Hypertrophy",
  focus: "upper",
  durationMinutes: 45,
  rationale: "Moderate-load 10-rep upper session tuned for 45 min within BP-safe guardrails.",
  exercises: [
    {
      name: "Barbell Bench Press",
      muscleGroup: "Chest",
      modality: "compound",
      valsalvaRisk: "moderate",
      workingSets: 3,
      targetReps: 10,
      targetWeightLbs: 165,
      targetRpe: 7,
      restSeconds: 120,
    },
    {
      name: "Chest-Supported Dumbbell Row",
      muscleGroup: "Back",
      modality: "compound",
      valsalvaRisk: "low",
      workingSets: 3,
      targetReps: 10,
      targetWeightLbs: 55,
      targetRpe: 7,
      restSeconds: 90,
    },
  ],
  cardioFinisher: {
    title: "Zone 2 Incline Walk",
    durationMinutes: 10,
    targetZone: "Zone 2",
    targetMaxHrBpm: 136,
    targetRpe: 6.5,
  },
};

describe("Deterministic Safety Guardrail Engine", () => {
  it("passes a compliant BP-safe workout", () => {
    const result = validateProposedWorkout(SAFE_WORKOUT, DEFAULT_BP_SAFE_GUARDRAILS);
    expect(result.passed).toBe(true);
    expect(result.violations).toHaveLength(0);
    expect(result.checks).toContain("Keep 2+ reps in tank");
  });

  it("blocks RPE above the cardiovascular cap", () => {
    const unsafe: ProposedWorkout = {
      ...SAFE_WORKOUT,
      exercises: [{ ...SAFE_WORKOUT.exercises[0], targetRpe: 9 }],
    };
    const result = validateProposedWorkout(unsafe, DEFAULT_BP_SAFE_GUARDRAILS);
    expect(result.passed).toBe(false);
    expect(result.violations[0]).toContain("exceeds safety cap");
  });

  it("blocks heavy low-rep sets below the minimum rep floor", () => {
    const unsafe: ProposedWorkout = {
      ...SAFE_WORKOUT,
      exercises: [{ ...SAFE_WORKOUT.exercises[0], targetReps: 3 }],
    };
    const result = validateProposedWorkout(unsafe, DEFAULT_BP_SAFE_GUARDRAILS);
    expect(result.passed).toBe(false);
    expect(result.violations[0]).toContain("below minimum rep floor");
  });

  it("blocks isometric holds and high-Valsalva lifts", () => {
    const unsafe: ProposedWorkout = {
      ...SAFE_WORKOUT,
      exercises: [
        {
          name: "Heavy Plank Hold",
          muscleGroup: "Core",
          modality: "isometric",
          valsalvaRisk: "high",
          workingSets: 3,
          targetReps: 12,
          targetRpe: 7,
          restSeconds: 90,
        },
      ],
    };
    const result = validateProposedWorkout(unsafe, DEFAULT_BP_SAFE_GUARDRAILS);
    expect(result.passed).toBe(false);
    expect(result.violations.length).toBeGreaterThanOrEqual(2);
  });

  it("blocks insufficient rest and cardio HR above cap", () => {
    const unsafe: ProposedWorkout = {
      ...SAFE_WORKOUT,
      exercises: [{ ...SAFE_WORKOUT.exercises[0], restSeconds: 45 }],
      cardioFinisher: {
        title: "HIIT Sprints",
        durationMinutes: 10,
        targetZone: "Zone 5",
        targetMaxHrBpm: 175,
        targetRpe: 9,
      },
    };
    const result = validateProposedWorkout(unsafe, DEFAULT_BP_SAFE_GUARDRAILS);
    expect(result.passed).toBe(false);
    expect(result.violations).toHaveLength(3);
  });

  it("sanitizes unsafe proposals deterministically so they pass validation", () => {
    const unsafe: ProposedWorkout = {
      ...SAFE_WORKOUT,
      exercises: [
        { ...SAFE_WORKOUT.exercises[0], targetReps: 4, targetRpe: 9.5, restSeconds: 45 },
        {
          name: "Heavy Plank Hold",
          muscleGroup: "Core",
          modality: "isometric",
          valsalvaRisk: "high",
          workingSets: 3,
          targetReps: 10,
          targetRpe: 7,
          restSeconds: 90,
        },
      ],
      cardioFinisher: {
        title: "Treadmill Run",
        durationMinutes: 10,
        targetZone: "Zone 4",
        targetMaxHrBpm: 168,
        targetRpe: 8.5,
      },
    };
    const sanitized = sanitizeWorkoutToGuardrails(unsafe, DEFAULT_BP_SAFE_GUARDRAILS);
    const result = validateProposedWorkout(sanitized, DEFAULT_BP_SAFE_GUARDRAILS);
    expect(result.passed).toBe(true);
    expect(sanitized.exercises).toHaveLength(1);
    expect(sanitized.exercises[0].targetReps).toBe(8);
    expect(sanitized.exercises[0].targetRpe).toBe(7.5);
    expect(sanitized.exercises[0].restSeconds).toBe(90);
    expect(sanitized.cardioFinisher?.targetMaxHrBpm).toBe(142);
  });

  it("calculates deterministic 15-minute increment time budgets", () => {
    const b45 = calculateTimeBudget(45, 90, true);
    expect(b45.durationMinutes).toBe(45);
    expect(b45.maxWorkingSets).toBeGreaterThanOrEqual(8);
    expect(b45.maxWorkingSets).toBeLessThanOrEqual(14);
    expect(b45.summary).toContain("90s min rest");
  });
});
