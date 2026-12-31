import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authenticateBearerToken } from "@/lib/auth";
import { DEFAULT_BP_SAFE_GUARDRAILS } from "@/lib/guardrails";
import { getDb, isDatabaseConfigured } from "@/db";
import { cardioSessions, healthMetrics } from "@/db/schema";

const AppleHealthPayloadSchema = z.object({
  title: z.string().optional(),
  mode: z.enum(["steady_state", "intervals"]).optional(),
  durationSeconds: z.number().positive().optional(),
  distanceMiles: z.number().nonnegative().optional(),
  avgHrBpm: z.number().positive().optional(),
  maxHrBpm: z.number().positive().optional(),
  restingHrBpm: z.number().positive().optional(),
  hrvMs: z.number().positive().optional(),
  zone1Min: z.number().nonnegative().optional(),
  zone2Min: z.number().nonnegative().optional(),
  zone3Min: z.number().nonnegative().optional(),
  zone4PlusMin: z.number().nonnegative().optional(),
  recordedAt: z.string().optional(),
  notes: z.string().optional(),
});

/**
 * Webhook endpoint compatible with both the 1-tap iOS Shortcut ("Sync Fitness Center")
 * and Health Auto Export background pushes.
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
    const parsed = AppleHealthPayloadSchema.parse(raw);

    const hrCap = DEFAULT_BP_SAFE_GUARDRAILS.cardioMaxHrBpm;
    const safetyPassed = parsed.maxHrBpm ? parsed.maxHrBpm <= hrCap : true;

    const avgPaceSecPerMi =
      parsed.durationSeconds && parsed.distanceMiles && parsed.distanceMiles > 0
        ? Math.round(parsed.durationSeconds / parsed.distanceMiles)
        : undefined;

    if (isDatabaseConfigured() && user.userId !== "demo-user") {
      const db = getDb();
      if (parsed.durationSeconds) {
        await db.insert(cardioSessions).values({
          userId: user.userId,
          title: parsed.title ?? "Apple Watch Cardio Session",
          mode: parsed.mode ?? "steady_state",
          source: "apple_health",
          durationSeconds: Math.round(parsed.durationSeconds),
          distanceMiles: parsed.distanceMiles,
          avgPaceSecPerMi,
          avgHrBpm: parsed.avgHrBpm ? Math.round(parsed.avgHrBpm) : undefined,
          maxHrBpm: parsed.maxHrBpm ? Math.round(parsed.maxHrBpm) : undefined,
          zone1Min: parsed.zone1Min ?? 0,
          zone2Min: parsed.zone2Min ?? 0,
          zone3Min: parsed.zone3Min ?? 0,
          zone4PlusMin: parsed.zone4PlusMin ?? 0,
          safetyPassed,
          notes: parsed.notes,
          recordedAt: parsed.recordedAt ? new Date(parsed.recordedAt) : new Date(),
        });
      }

      if (parsed.restingHrBpm || parsed.hrvMs) {
        const today = new Date().toISOString().slice(0, 10);
        await db.insert(healthMetrics).values({
          userId: user.userId,
          date: today,
          restingHrBpm: parsed.restingHrBpm ? Math.round(parsed.restingHrBpm) : undefined,
          hrvMs: parsed.hrvMs ? Math.round(parsed.hrvMs) : undefined,
          source: "apple_health",
        });
      }
    }

    return NextResponse.json({
      synced: true,
      safetyPassed,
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
