import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { authenticateBearerToken } from "@/lib/auth";
import { loadUserProfileAndGuardrails } from "@/lib/current-user";
import { parseAppleHealthPayload } from "@/lib/apple-health-parser";
import { getDb, isDatabaseConfigured } from "@/db";
import { cardioSessions, healthMetrics } from "@/db/schema";

/**
 * Webhook endpoint compatible with Health Auto Export (REST API JSON v2)
 * and flat iOS Shortcut JSON pushes.
 */
export async function POST(req: NextRequest) {
  const user = await authenticateBearerToken(
    req.headers.get("authorization"),
    "apple_health"
  );
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized — provide a valid Bearer Apple Health webhook token." },
      { status: 401 }
    );
  }

  try {
    const raw = await req.json();
    const profile = await loadUserProfileAndGuardrails(user.userId);
    const hrCap = profile.guardrails.cardioMaxHrBpm;
    const parsed = parseAppleHealthPayload(raw, hrCap);

    let workoutsInserted = 0;
    let workoutsSkipped = 0;
    let metricsInserted = 0;

    if (isDatabaseConfigured()) {
      const db = getDb();

      for (const w of parsed.workouts) {
        // Deduplicate overlapping Health Auto Export pushes by (userId, recordedAt, durationSeconds)
        const existing = await db
          .select({ id: cardioSessions.id })
          .from(cardioSessions)
          .where(
            and(
              eq(cardioSessions.userId, user.userId),
              eq(cardioSessions.recordedAt, w.recordedAt),
              eq(cardioSessions.durationSeconds, w.durationSeconds)
            )
          )
          .limit(1);

        if (existing.length > 0) {
          workoutsSkipped += 1;
          continue;
        }

        const avgPaceSecPerMi =
          w.distanceMiles && w.distanceMiles > 0
            ? Math.round(w.durationSeconds / w.distanceMiles)
            : undefined;
        const safetyPassed = w.maxHrBpm ? w.maxHrBpm <= hrCap : true;

        await db.insert(cardioSessions).values({
          userId: user.userId,
          title: w.title,
          mode: w.mode,
          source: "apple_health",
          durationSeconds: w.durationSeconds,
          distanceMiles: w.distanceMiles,
          avgPaceSecPerMi,
          avgHrBpm: w.avgHrBpm,
          maxHrBpm: w.maxHrBpm,
          zone1Min: w.zone1Min,
          zone2Min: w.zone2Min,
          zone3Min: w.zone3Min,
          zone4PlusMin: w.zone4PlusMin,
          safetyPassed,
          notes: w.notes,
          recordedAt: w.recordedAt,
        });
        workoutsInserted += 1;
      }

      for (const m of parsed.metrics) {
        await db.insert(healthMetrics).values({
          userId: user.userId,
          date: m.date,
          restingHrBpm: m.restingHrBpm,
          hrvMs: m.hrvMs,
          activeCalories: m.activeCalories,
          source: "apple_health",
        });
        metricsInserted += 1;
      }
    }

    return NextResponse.json({
      synced: true,
      workoutsInserted,
      workoutsSkipped,
      metricsInserted,
      hrCapBpm: hrCap,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid Apple Health payload" },
      { status: 400 }
    );
  }
}
