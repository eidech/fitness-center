import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { workouts, workoutSets } from "@/db/schema";
import { getCurrentUser } from "@/lib/current-user";

const SetSchema = z.object({
  exerciseName: z.string().min(1),
  muscleGroup: z.string().default("Full Body"),
  setOrder: z.number().int().min(1),
  isWarmup: z.boolean().default(false),
  actualWeightLbs: z.number().nonnegative().optional(),
  actualReps: z.number().int().nonnegative().optional(),
  actualRpe: z.number().min(1).max(10).optional(),
  restSeconds: z.number().int().min(30).max(600).default(90),
  completed: z.boolean().default(true),
});

const LogWorkoutSchema = z.object({
  clientOfflineId: z.string().optional(),
  title: z.string().min(1),
  type: z.enum(["strength", "cardio", "combo"]).default("strength"),
  durationMinutes: z.number().nonnegative().default(45),
  sets: z.array(SetSchema).optional(),
  notes: z.string().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured() || user.isDemo) {
    return NextResponse.json({ workouts: [], persisted: false });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(workouts)
    .where(eq(workouts.userId, user.id))
    .orderBy(desc(workouts.createdAt))
    .limit(20);

  return NextResponse.json({ workouts: rows, persisted: true });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = LogWorkoutSchema.parse(body);

    if (!isDatabaseConfigured() || user.isDemo) {
      return NextResponse.json({
        saved: true,
        id: parsed.clientOfflineId ?? `w-${Date.now()}`,
        persisted: false,
        syncedAt: new Date().toISOString(),
      });
    }

    const db = getDb();

    // Idempotent check for offline queue retries
    if (parsed.clientOfflineId) {
      const existing = await db
        .select({ id: workouts.id })
        .from(workouts)
        .where(
          and(
            eq(workouts.userId, user.id),
            eq(workouts.clientOfflineId, parsed.clientOfflineId)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        return NextResponse.json({
          saved: true,
          id: existing[0].id,
          deduplicated: true,
          persisted: true,
          syncedAt: new Date().toISOString(),
        });
      }
    }

    const [created] = await db
      .insert(workouts)
      .values({
        userId: user.id,
        title: parsed.title,
        type: parsed.type,
        status: "completed",
        completedAt: new Date(),
        durationMinutes: Math.round(parsed.durationMinutes),
        safetyVerified: true,
        notes: parsed.notes,
        source: "manual",
        clientOfflineId: parsed.clientOfflineId,
      })
      .returning({ id: workouts.id });

    if (created && parsed.sets && parsed.sets.length > 0) {
      await db.insert(workoutSets).values(
        parsed.sets.map((s) => ({
          workoutId: created.id,
          exerciseName: s.exerciseName,
          muscleGroup: s.muscleGroup,
          setOrder: s.setOrder,
          isWarmup: s.isWarmup,
          actualWeightLbs: s.actualWeightLbs,
          actualReps: s.actualReps,
          actualRpe: s.actualRpe,
          restSeconds: s.restSeconds,
          completed: s.completed,
        }))
      );
    }

    return NextResponse.json({
      saved: true,
      id: created?.id ?? `w-${Date.now()}`,
      persisted: true,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid workout payload" },
      { status: 400 }
    );
  }
}
