import { getDb } from "./index";
import { exercises, allowedEmails } from "./schema";

const SHARED_EXERCISES = [
  { name: "Barbell Bench Press", muscleGroup: "Chest", equipment: "Barbell", modality: "compound" as const, valsalvaRisk: "moderate" as const, notes: "Exhale smoothly on press; keep 2+ reps in reserve." },
  { name: "Incline Dumbbell Press", muscleGroup: "Chest", equipment: "Dumbbells", modality: "compound" as const, valsalvaRisk: "low" as const, notes: "Controlled 2s eccentric, smooth exhale on drive." },
  { name: "Chest-Supported Dumbbell Row", muscleGroup: "Back", equipment: "Dumbbells", modality: "compound" as const, valsalvaRisk: "low" as const, notes: "Great BP-friendly back builder; no spinal compression." },
  { name: "Pull-Ups (Assisted or Bodyweight)", muscleGroup: "Back", equipment: "Pull-Up Bar", modality: "compound" as const, valsalvaRisk: "low" as const, notes: "Controlled tempo, avoid straining on final rep." },
  { name: "Seated Cable Row", muscleGroup: "Back", equipment: "Cable Machine", modality: "compound" as const, valsalvaRisk: "low" as const, notes: "Keep breathing rhythmic throughout each rep." },
  { name: "Goblet Squat", muscleGroup: "Quads", equipment: "Dumbbells", modality: "compound" as const, valsalvaRisk: "low" as const, notes: "Moderate load, upright torso, easy to breathe continuously." },
  { name: "Bulgarian Split Squat", muscleGroup: "Quads", equipment: "Dumbbells", modality: "compound" as const, valsalvaRisk: "low" as const, notes: "High stimulus with lower total load—great for BP-safe hypertrophy." },
  { name: "Dumbbell Romanian Deadlift", muscleGroup: "Hamstrings", equipment: "Dumbbells", modality: "compound" as const, valsalvaRisk: "moderate" as const, notes: "Moderate load, 10–12 reps, exhale on hip extension." },
  { name: "Seated Leg Curl", muscleGroup: "Hamstrings", equipment: "Machine", modality: "isolation" as const, valsalvaRisk: "low" as const, notes: "Controlled isolation without systemic pressure spikes." },
  { name: "Dumbbell Lateral Raise", muscleGroup: "Shoulders", equipment: "Dumbbells", modality: "isolation" as const, valsalvaRisk: "low" as const, notes: "Light load, 12–15 reps, shoulder-friendly scapular plane." },
  { name: "Face Pulls", muscleGroup: "Shoulders", equipment: "Cable Machine", modality: "isolation" as const, valsalvaRisk: "low" as const, notes: "Posterior shoulder health & posture." },
  { name: "Incline Dumbbell Curl", muscleGroup: "Arms", equipment: "Dumbbells", modality: "isolation" as const, valsalvaRisk: "low" as const, notes: "Strict form, 10–12 reps." },
  { name: "Cable Triceps Pushdown", muscleGroup: "Arms", equipment: "Cable Machine", modality: "isolation" as const, valsalvaRisk: "low" as const, notes: "Controlled lockout, continuous breathing." },
  { name: "Dead Bug (Dynamic)", muscleGroup: "Core", equipment: "Bodyweight", modality: "isolation" as const, valsalvaRisk: "low" as const, notes: "Dynamic breathing core work instead of static plank holds." },
  { name: "Heavy Plank Hold", muscleGroup: "Core", equipment: "Bodyweight", modality: "isometric" as const, valsalvaRisk: "high" as const, notes: "Isometric hold — automatically excluded when heavy_isometrics guardrail is active." },
  { name: "1RM Max Back Squat", muscleGroup: "Quads", equipment: "Barbell", modality: "compound" as const, valsalvaRisk: "high" as const, notes: "High Valsalva strain — excluded under BP-safe guardrails." },
  { name: "Zone 2 Incline Treadmill Walk", muscleGroup: "Cardio", equipment: "Treadmill", modality: "cardio" as const, valsalvaRisk: "low" as const, notes: "Steady aerobic base under HR cap." },
  { name: "Zone 2 Easy Run", muscleGroup: "Cardio", equipment: "Treadmill", modality: "cardio" as const, valsalvaRisk: "low" as const, notes: "Conversational pace, watch HR alerts active." },
];

async function seed() {
  const db = getDb();
  console.log("Seeding shared exercise library...");
  for (const ex of SHARED_EXERCISES) {
    await db
      .insert(exercises)
      .values({ ...ex, isShared: true })
      .onConflictDoNothing();
  }

  const envAllowed = [
    ...(process.env.ADMIN_EMAILS?.split(",") ?? []),
    ...(process.env.ALLOWED_EMAILS?.split(",") ?? []),
  ]
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  for (const email of new Set(envAllowed)) {
    await db
      .insert(allowedEmails)
      .values({ email, invitedBy: "system-seed", note: "Seeded from environment" })
      .onConflictDoNothing();
  }

  console.log("Seed complete.");
}

seed()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  });
