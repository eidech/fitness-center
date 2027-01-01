import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { cardioSessions, healthMetrics, workouts, workoutSets } from "@/db/schema";
import { getCurrentUser, loadUserProfileAndGuardrails } from "@/lib/current-user";
import { formatCardioEffort, formatStrengthEffort } from "@/lib/effort";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await loadUserProfileAndGuardrails(user.id);

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      goalLabel: `${profile.primaryGoal[0].toUpperCase() + profile.primaryGoal.slice(1)} + ${profile.secondaryFocus}`,
      hasData: false,
      kpis: {
        weeklySessions: `0 / ${profile.weeklyTargetSessions} sessions`,
        streakWeeks: "Start your first week",
        bpSafePct: "—",
        hrCapBreaches: "0 HR Cap Breaches",
        restingHr: "—",
        hrvMs: "—",
        zone2Pct: "No Watch data yet",
        totalWorkouts: "0 logged",
      },
      muscleVolume: [],
      recentSessions: [],
    });
  }

  const db = getDb();
  const recentWorkouts = await db
    .select()
    .from(workouts)
    .where(eq(workouts.userId, user.id))
    .orderBy(desc(workouts.createdAt))
    .limit(20);

  const recentCardio = await db
    .select()
    .from(cardioSessions)
    .where(eq(cardioSessions.userId, user.id))
    .orderBy(desc(cardioSessions.recordedAt))
    .limit(12);

  const latestHealth = await db
    .select()
    .from(healthMetrics)
    .where(eq(healthMetrics.userId, user.id))
    .orderBy(desc(healthMetrics.syncedAt))
    .limit(1);

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const weeklyWorkoutIds = recentWorkouts
    .filter((w) => new Date(w.completedAt ?? w.createdAt) >= sevenDaysAgo)
    .map((w) => w.id);

  const weeklyCardioCount = recentCardio.filter(
    (c) => new Date(c.recordedAt) >= sevenDaysAgo
  ).length;

  let weeklySets: Array<typeof workoutSets.$inferSelect> = [];
  if (weeklyWorkoutIds.length > 0) {
    weeklySets = await db
      .select()
      .from(workoutSets)
      .where(inArray(workoutSets.workoutId, weeklyWorkoutIds));
  }

  const workingSets = weeklySets.filter((s) => !s.isWarmup && s.completed);
  const safeSets = workingSets.filter(
    (s) => s.actualRpe == null || s.actualRpe <= profile.guardrails.maxRpe
  );
  const bpSafePct =
    workingSets.length > 0
      ? `${Math.round((safeSets.length / workingSets.length) * 100)}% BP-Safe Sets`
      : "—";

  const volumeMap = new Map<string, number>();
  for (const s of workingSets) {
    volumeMap.set(s.muscleGroup, (volumeMap.get(s.muscleGroup) ?? 0) + 1);
  }
  const muscleVolume = Array.from(volumeMap.entries()).map(([group, sets]) => ({
    group,
    sets,
    target: 10,
    status: sets >= 8 ? "On Track" : "Ready",
  }));

  const hrCap = profile.guardrails.cardioMaxHrBpm;
  const isCardioSafe = (maxHrBpm: number | null | undefined) =>
    !maxHrBpm || maxHrBpm <= hrCap;
  const hrBreaches = recentCardio.filter((c) => !isCardioSafe(c.maxHrBpm)).length;
  const totalWeeklySessions = weeklyWorkoutIds.length + weeklyCardioCount;

  const recentSessions = [
    ...recentWorkouts.map((w) => ({
      id: w.id,
      date: new Date(w.completedAt ?? w.createdAt).toLocaleDateString([], {
        month: "short",
        day: "numeric",
      }),
      title: w.title,
      type: w.type === "cardio" ? "cardio" : "strength",
      duration: `${w.durationMinutes ?? 0}m`,
      effort: formatStrengthEffort(7, profile.effortDisplay),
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
      effort: formatCardioEffort(c.sessionRpe, profile.effortDisplay),
      hr: c.avgHrBpm ? `${c.avgHrBpm} / ${c.maxHrBpm ?? c.avgHrBpm} bpm` : "—",
      safe: isCardioSafe(c.maxHrBpm),
      needsReview: c.sessionRpe == null && !c.notes,
    })),
  ].slice(0, 10);

  return NextResponse.json({
    goalLabel: `${profile.primaryGoal[0].toUpperCase() + profile.primaryGoal.slice(1)} + ${profile.secondaryFocus}`,
    hasData: recentWorkouts.length > 0 || recentCardio.length > 0,
    kpis: {
      weeklySessions: `${totalWeeklySessions} / ${profile.weeklyTargetSessions} sessions`,
      streakWeeks: totalWeeklySessions > 0 ? "Active this week" : "No sessions this week yet",
      bpSafePct,
      hrCapBreaches: `${hrBreaches} HR Cap Breaches`,
      restingHr: latestHealth[0]?.restingHrBpm ? `${latestHealth[0].restingHrBpm} bpm` : "—",
      hrvMs: latestHealth[0]?.hrvMs ? `${latestHealth[0].hrvMs} ms` : "—",
      zone2Pct: recentCardio.length > 0 ? `${recentCardio.length} cardio synced` : "No Watch data yet",
      totalWorkouts: `${recentWorkouts.length + recentCardio.length} logged`,
    },
    muscleVolume,
    recentSessions,
  });
}
