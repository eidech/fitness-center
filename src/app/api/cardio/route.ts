import { NextRequest, NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { cardioSessions } from "@/db/schema";
import { getCurrentUser, loadUserProfileAndGuardrails } from "@/lib/current-user";

const UpdateCardioFeedbackSchema = z.object({
  id: z.string().min(1),
  sessionRpe: z.number().min(1).max(10),
  notes: z.string().max(1000).optional(),
});

const ManualCardioSchema = z.object({
  title: z.string().min(1).max(120),
  durationMinutes: z.number().positive(),
  distanceMiles: z.number().nonnegative().optional(),
  sessionRpe: z.number().min(1).max(10).default(6.5),
  notes: z.string().max(1000).optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await loadUserProfileAndGuardrails(user.id);

  if (!isDatabaseConfigured()) {
    return NextResponse.json({
      session: null,
      hrCapBpm: profile.guardrails.cardioMaxHrBpm,
      appleShortcutName: profile.appleShortcutName,
      maxRpe: profile.guardrails.maxRpe,
    });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(cardioSessions)
    .where(eq(cardioSessions.userId, user.id))
    .orderBy(desc(cardioSessions.recordedAt))
    .limit(1);

  if (rows.length === 0) {
    return NextResponse.json({
      session: null,
      hrCapBpm: profile.guardrails.cardioMaxHrBpm,
      appleShortcutName: profile.appleShortcutName,
      maxRpe: profile.guardrails.maxRpe,
    });
  }

  const latest = rows[0];
  const mins = Math.floor(latest.durationSeconds / 60);
  const secs = String(latest.durationSeconds % 60).padStart(2, "0");
  const paceMin = latest.avgPaceSecPerMi ? Math.floor(latest.avgPaceSecPerMi / 60) : 0;
  const paceSec = latest.avgPaceSecPerMi ? String(latest.avgPaceSecPerMi % 60).padStart(2, "0") : "00";

  const z1 = latest.zone1Min ?? 0;
  const z2 = latest.zone2Min ?? 0;
  const z3 = latest.zone3Min ?? 0;
  const totalZoneMin = Math.max(1, z1 + z2 + z3);

  return NextResponse.json({
    session: {
      id: latest.id,
      title: latest.title,
      mode: latest.mode,
      source: latest.source,
      syncedAgo:
        latest.source === "apple_health"
          ? `Synced ${new Date(latest.syncedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })} · Apple Watch`
          : `Logged ${new Date(latest.recordedAt).toLocaleDateString()} · Manual`,
      durationFormatted: `${mins}:${secs}`,
      distanceMiles: latest.distanceMiles ?? 0,
      avgPace: latest.avgPaceSecPerMi ? `${paceMin}:${paceSec} /mi` : "—",
      avgHrBpm: latest.avgHrBpm ?? 0,
      maxHrBpm: latest.maxHrBpm ?? 0,
      hrCapBpm: profile.guardrails.cardioMaxHrBpm,
      safetyPassed:
        !latest.maxHrBpm || latest.maxHrBpm <= profile.guardrails.cardioMaxHrBpm,
      zones: [
        { label: "Zone 1", minutes: Math.round(z1), pct: Math.round((z1 / totalZoneMin) * 100), color: "bg-secondary-container" },
        { label: "Zone 2", minutes: Math.round(z2), pct: Math.round((z2 / totalZoneMin) * 100), color: "bg-primary" },
        { label: "Zone 3", minutes: Math.round(z3), pct: Math.round((z3 / totalZoneMin) * 100), color: "bg-tertiary" },
      ],
      splits: latest.splits ?? [],
      sessionRpe: latest.sessionRpe ?? 6.5,
      notes: latest.notes ?? "",
    },
    hrCapBpm: profile.guardrails.cardioMaxHrBpm,
    appleShortcutName: profile.appleShortcutName,
    maxRpe: profile.guardrails.maxRpe,
  });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ManualCardioSchema.parse(body);
    const durationSeconds = Math.round(parsed.durationMinutes * 60);
    const avgPaceSecPerMi =
      parsed.distanceMiles && parsed.distanceMiles > 0
        ? Math.round(durationSeconds / parsed.distanceMiles)
        : undefined;

    if (isDatabaseConfigured()) {
      const db = getDb();
      const [created] = await db
        .insert(cardioSessions)
        .values({
          userId: user.id,
          title: parsed.title,
          mode: "steady_state",
          source: "manual",
          durationSeconds,
          distanceMiles: parsed.distanceMiles,
          avgPaceSecPerMi,
          sessionRpe: parsed.sessionRpe,
          safetyPassed: true,
          notes: parsed.notes,
        })
        .returning({ id: cardioSessions.id });
      return NextResponse.json({ saved: true, id: created?.id });
    }

    return NextResponse.json({ saved: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to save cardio session" },
      { status: 400 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = UpdateCardioFeedbackSchema.parse(body);

    if (isDatabaseConfigured()) {
      const db = getDb();
      await db
        .update(cardioSessions)
        .set({
          sessionRpe: parsed.sessionRpe,
          notes: parsed.notes,
        })
        .where(eq(cardioSessions.id, parsed.id));
    }

    return NextResponse.json({ saved: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to update cardio session" },
      { status: 400 }
    );
  }
}
