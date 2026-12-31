import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { cardioSessions, healthMetrics, workouts } from "@/db/schema";
import { getCurrentUser } from "@/lib/current-user";
import { DEMO_PROGRESS } from "@/lib/demo-data";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured() || user.isDemo) {
    return NextResponse.json({ progress: DEMO_PROGRESS, persisted: false });
  }

  const db = getDb();
  const recentWorkouts = await db
    .select()
    .from(workouts)
    .where(eq(workouts.userId, user.id))
    .orderBy(desc(workouts.createdAt))
    .limit(12);

  const recentCardio = await db
    .select()
    .from(cardioSessions)
    .where(eq(cardioSessions.userId, user.id))
    .orderBy(desc(cardioSessions.recordedAt))
    .limit(8);

  const latestHealth = await db
    .select()
    .from(healthMetrics)
    .where(eq(healthMetrics.userId, user.id))
    .orderBy(desc(healthMetrics.syncedAt))
    .limit(1);

  if (recentWorkouts.length === 0 && recentCardio.length === 0) {
    return NextResponse.json({ progress: DEMO_PROGRESS, persisted: false });
  }

  const hrBreaches = recentCardio.filter((c) => !c.safetyPassed).length;
  const recentSessions = [
    ...recentWorkouts.map((w) => ({
      id: w.id,
      date: new Date(w.completedAt ?? w.createdAt).toLocaleDateString([], {
        month: "short",
        day: "numeric",
      }),
      title: w.title,
      type: w.type === "cardio" ? "cardio" : "strength",
      duration: `${w.durationMinutes ?? 45}m`,
      effort: "2–3 left",
      hr: "—",
      safe: w.safetyVerified,
    })),
    ...recentCardio.map((c) => ({
      id: c.id,
      date: new Date(c.recordedAt).toLocaleDateString([], {
        month: "short",
        day: "numeric",
      }),
      title: c.title,
      type: "cardio",
      duration: `${Math.round(c.durationSeconds / 60)}m`,
      effort: c.sessionRpe && c.sessionRpe <= 7 ? "Steady" : "Brisk",
      hr: c.avgHrBpm ? `${c.avgHrBpm} / ${c.maxHrBpm ?? c.avgHrBpm} bpm` : "—",
      safe: c.safetyPassed,
    })),
  ].slice(0, 8);

  return NextResponse.json({
    progress: {
      ...DEMO_PROGRESS,
      kpis: {
        ...DEMO_PROGRESS.kpis,
        hrCapBreaches: `${hrBreaches} HR Cap Breaches`,
        restingHr: latestHealth[0]?.restingHrBpm
          ? `${latestHealth[0].restingHrBpm} bpm`
          : DEMO_PROGRESS.kpis.restingHr,
        hrvMs: latestHealth[0]?.hrvMs
          ? `${latestHealth[0].hrvMs} ms`
          : DEMO_PROGRESS.kpis.hrvMs,
      },
      recentSessions,
    },
    persisted: true,
  });
}
