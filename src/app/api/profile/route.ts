import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { allowedEmails, safetyGuardrails, userProfiles } from "@/db/schema";
import { getCurrentUser, loadUserProfileAndGuardrails } from "@/lib/current-user";

const UpdateProfileSchema = z.object({
  primaryGoal: z.enum(["hypertrophy", "strength", "endurance", "longevity"]).optional(),
  secondaryFocus: z.string().min(1).max(120).optional(),
  weeklyTargetSessions: z.number().int().min(1).max(14).optional(),
  effortDisplay: z.enum(["plain_english", "rpe"]).optional(),
  equipment: z.array(z.string()).optional(),
  medicalNotes: z.string().max(2000).optional(),
  appleShortcutName: z.string().min(1).max(120).optional(),
  guardrails: z
    .object({
      enabled: z.boolean(),
      maxRpe: z.number().min(5).max(10),
      minRepFloor: z.number().int().min(1).max(20),
      minRestSeconds: z.number().int().min(30).max(300),
      cardioMaxHrBpm: z.number().int().min(90).max(210),
      cardioTargetZones: z.string().min(1).max(40),
      excludedModalities: z.array(z.string()),
      mandatoryWorkoutCue: z.string().max(240),
    })
    .optional(),
  addAllowedEmail: z.string().email().optional(),
  removeAllowedEmail: z.string().email().optional(),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const profile = await loadUserProfileAndGuardrails(user.id);
  let allowlist: string[] = [profile.email];

  if (isDatabaseConfigured() && !user.isDemo && user.role === "admin") {
    const db = getDb();
    const rows = await db.select({ email: allowedEmails.email }).from(allowedEmails);
    allowlist = rows.map((r) => r.email);
  }

  return NextResponse.json({ profile, allowlist, persisted: !user.isDemo });
}

export async function PUT(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = UpdateProfileSchema.parse(body);

    if (isDatabaseConfigured() && !user.isDemo) {
      const db = getDb();

      if (
        parsed.primaryGoal !== undefined ||
        parsed.secondaryFocus !== undefined ||
        parsed.weeklyTargetSessions !== undefined ||
        parsed.effortDisplay !== undefined ||
        parsed.equipment !== undefined ||
        parsed.medicalNotes !== undefined ||
        parsed.appleShortcutName !== undefined
      ) {
        await db
          .insert(userProfiles)
          .values({
            userId: user.id,
            primaryGoal: parsed.primaryGoal ?? "hypertrophy",
            secondaryFocus: parsed.secondaryFocus ?? "Zone 2 Aerobic Base",
            weeklyTargetSessions: parsed.weeklyTargetSessions ?? 4,
            effortDisplay: parsed.effortDisplay ?? "plain_english",
            equipment: parsed.equipment ?? [],
            medicalNotes: parsed.medicalNotes ?? "",
            appleShortcutName: parsed.appleShortcutName ?? "Sync Fitness Center",
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: userProfiles.userId,
            set: {
              ...(parsed.primaryGoal !== undefined ? { primaryGoal: parsed.primaryGoal } : {}),
              ...(parsed.secondaryFocus !== undefined ? { secondaryFocus: parsed.secondaryFocus } : {}),
              ...(parsed.weeklyTargetSessions !== undefined
                ? { weeklyTargetSessions: parsed.weeklyTargetSessions }
                : {}),
              ...(parsed.effortDisplay !== undefined ? { effortDisplay: parsed.effortDisplay } : {}),
              ...(parsed.equipment !== undefined ? { equipment: parsed.equipment } : {}),
              ...(parsed.medicalNotes !== undefined ? { medicalNotes: parsed.medicalNotes } : {}),
              ...(parsed.appleShortcutName !== undefined
                ? { appleShortcutName: parsed.appleShortcutName }
                : {}),
              updatedAt: new Date(),
            },
          });
      }

      if (parsed.guardrails) {
        await db
          .insert(safetyGuardrails)
          .values({
            userId: user.id,
            ...parsed.guardrails,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: safetyGuardrails.userId,
            set: {
              ...parsed.guardrails,
              updatedAt: new Date(),
            },
          });
      }

      if (user.role === "admin") {
        if (parsed.addAllowedEmail) {
          await db
            .insert(allowedEmails)
            .values({
              email: parsed.addAllowedEmail.toLowerCase(),
              invitedBy: user.email,
            })
            .onConflictDoNothing();
        }
        if (parsed.removeAllowedEmail) {
          await db
            .delete(allowedEmails)
            .where(eq(allowedEmails.email, parsed.removeAllowedEmail.toLowerCase()));
        }
      }
    }

    const updated = await loadUserProfileAndGuardrails(user.id);
    return NextResponse.json({ saved: true, profile: updated, persisted: !user.isDemo });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid profile update" },
      { status: 400 }
    );
  }
}
