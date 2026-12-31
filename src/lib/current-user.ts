import { eq } from "drizzle-orm";
import { auth } from "./auth";
import { getDb, isDatabaseConfigured } from "@/db";
import { users, userProfiles, safetyGuardrails } from "@/db/schema";
import { DEMO_PROFILE, type DemoUserProfile } from "./demo-data";

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: "admin" | "member";
  isDemo: boolean;
}

export async function getCurrentUser(): Promise<AuthenticatedUser | null> {
  const session = await auth();

  if (session?.user?.email && isDatabaseConfigured()) {
    const db = getDb();
    const email = session.user.email.toLowerCase();
    const rows = await db
      .select()
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (rows.length > 0) {
      return {
        id: rows[0].id,
        email: rows[0].email,
        name: rows[0].name,
        role: rows[0].role,
        isDemo: false,
      };
    }
  }

  if (process.env.ENABLE_DEMO_AUTH === "true" || !isDatabaseConfigured()) {
    return {
      id: "demo-user",
      email: DEMO_PROFILE.email,
      name: DEMO_PROFILE.name,
      role: "admin",
      isDemo: true,
    };
  }

  return null;
}

export async function loadUserProfileAndGuardrails(
  userId: string
): Promise<DemoUserProfile> {
  if (!isDatabaseConfigured() || userId === "demo-user") {
    return DEMO_PROFILE;
  }

  const db = getDb();
  const [userRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  if (!userRow) return DEMO_PROFILE;

  const [profileRow] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);

  const [guardrailRow] = await db
    .select()
    .from(safetyGuardrails)
    .where(eq(safetyGuardrails.userId, userId))
    .limit(1);

  return {
    name: userRow.name,
    email: userRow.email,
    role: userRow.role,
    primaryGoal: profileRow?.primaryGoal ?? DEMO_PROFILE.primaryGoal,
    secondaryFocus: profileRow?.secondaryFocus ?? DEMO_PROFILE.secondaryFocus,
    weeklyTargetSessions:
      profileRow?.weeklyTargetSessions ?? DEMO_PROFILE.weeklyTargetSessions,
    effortDisplay: profileRow?.effortDisplay ?? DEMO_PROFILE.effortDisplay,
    equipment: profileRow?.equipment ?? DEMO_PROFILE.equipment,
    medicalNotes: profileRow?.medicalNotes ?? "",
    appleShortcutName:
      profileRow?.appleShortcutName ?? DEMO_PROFILE.appleShortcutName,
    guardrails: guardrailRow
      ? {
          enabled: guardrailRow.enabled,
          maxRpe: guardrailRow.maxRpe,
          minRepFloor: guardrailRow.minRepFloor,
          minRestSeconds: guardrailRow.minRestSeconds,
          cardioMaxHrBpm: guardrailRow.cardioMaxHrBpm,
          cardioTargetZones: guardrailRow.cardioTargetZones,
          excludedModalities: guardrailRow.excludedModalities,
          mandatoryWorkoutCue: guardrailRow.mandatoryWorkoutCue,
        }
      : DEMO_PROFILE.guardrails,
  };
}
