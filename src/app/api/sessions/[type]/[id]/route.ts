import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { cardioSessions, workouts, workoutSets } from "@/db/schema";
import { getCurrentUser, loadUserProfileAndGuardrails } from "@/lib/current-user";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { type, id } = await context.params;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const db = getDb();
  const profile = await loadUserProfileAndGuardrails(user.id);

  if (type === "cardio") {
    const [row] = await db
      .select()
      .from(cardioSessions)
      .where(and(eq(cardioSessions.id, id), eq(cardioSessions.userId, user.id)))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Cardio session not found" }, { status: 404 });
    }

    const hrCapBpm = profile.guardrails.cardioMaxHrBpm;
    const mins = Math.floor(row.durationSeconds / 60);
    const secs = String(row.durationSeconds % 60).padStart(2, "0");
    const paceMin = row.avgPaceSecPerMi ? Math.floor(row.avgPaceSecPerMi / 60) : 0;
    const paceSec = row.avgPaceSecPerMi
      ? String(row.avgPaceSecPerMi % 60).padStart(2, "0")
      : "00";

    const z1 = row.zone1Min ?? 0;
    const z2 = row.zone2Min ?? 0;
    const z3 = row.zone3Min ?? 0;
    const z4 = row.zone4PlusMin ?? 0;
    const totalZ = Math.max(1, z1 + z2 + z3 + z4);

    return NextResponse.json({
      type: "cardio",
      session: {
        id: row.id,
        title: row.title,
        source: row.source,
        recordedAt: row.recordedAt,
        durationFormatted: `${mins}:${secs}`,
        distanceMiles: row.distanceMiles ?? 0,
        avgPace: row.avgPaceSecPerMi ? `${paceMin}:${paceSec} /mi` : "—",
        avgHrBpm: row.avgHrBpm ?? 0,
        maxHrBpm: row.maxHrBpm ?? 0,
        hrCapBpm,
        safetyPassed: !row.maxHrBpm || row.maxHrBpm <= hrCapBpm,
        sessionRpe: row.sessionRpe,
        notes: row.notes ?? "",
        zones: [
          { label: "Zone 1", minutes: Number(z1.toFixed(1)), pct: Math.round((z1 / totalZ) * 100), color: "bg-secondary-container" },
          { label: "Zone 2", minutes: Number(z2.toFixed(1)), pct: Math.round((z2 / totalZ) * 100), color: "bg-primary" },
          { label: "Zone 3", minutes: Number(z3.toFixed(1)), pct: Math.round((z3 / totalZ) * 100), color: "bg-tertiary" },
          ...(z4 > 0
            ? [{ label: "Zone 4+", minutes: Number(z4.toFixed(1)), pct: Math.round((z4 / totalZ) * 100), color: "bg-warning" }]
            : []),
        ],
      },
      effortDisplay: profile.effortDisplay,
    });
  }

  if (type === "strength") {
    const [row] = await db
      .select()
      .from(workouts)
      .where(and(eq(workouts.id, id), eq(workouts.userId, user.id)))
      .limit(1);

    if (!row) {
      return NextResponse.json({ error: "Workout not found" }, { status: 404 });
    }

    const sets = await db
      .select()
      .from(workoutSets)
      .where(eq(workoutSets.workoutId, row.id))
      .orderBy(asc(workoutSets.createdAt), asc(workoutSets.setOrder));

    return NextResponse.json({
      type: "strength",
      session: {
        id: row.id,
        title: row.title,
        status: row.status,
        durationMinutes: row.durationMinutes ?? 0,
        completedAt: row.completedAt ?? row.createdAt,
        safetyVerified: row.safetyVerified,
        notes: row.notes ?? "",
        sets,
      },
      effortDisplay: profile.effortDisplay,
    });
  }

  return NextResponse.json({ error: "Invalid session type" }, { status: 400 });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ type: string; id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { type, id } = await context.params;
  if (!isDatabaseConfigured()) {
    return NextResponse.json({ error: "Database not configured" }, { status: 500 });
  }

  const db = getDb();

  if (type === "cardio") {
    const deleted = await db
      .delete(cardioSessions)
      .where(and(eq(cardioSessions.id, id), eq(cardioSessions.userId, user.id)))
      .returning({ id: cardioSessions.id });
    if (deleted.length === 0) {
      return NextResponse.json({ error: "Cardio session not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  }

  if (type === "strength") {
    const deleted = await db
      .delete(workouts)
      .where(and(eq(workouts.id, id), eq(workouts.userId, user.id)))
      .returning({ id: workouts.id });
    if (deleted.length === 0) {
      return NextResponse.json({ error: "Workout not found" }, { status: 404 });
    }
    return NextResponse.json({ deleted: true, id });
  }

  return NextResponse.json({ error: "Invalid session type" }, { status: 400 });
}
