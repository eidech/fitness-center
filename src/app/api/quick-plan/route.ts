import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser, loadUserProfileAndGuardrails } from "@/lib/current-user";
import { generateQuickPlan } from "@/lib/quick-plan";

const QuickPlanBodySchema = z.object({
  durationMinutes: z.number().min(15).max(90).default(45),
  focus: z.enum(["auto", "upper", "lower", "cardio"]).default("auto"),
  readiness: z.enum(["fresh", "normal", "low"]).default("normal"),
  primaryGoal: z.enum(["hypertrophy", "strength", "endurance", "longevity"]).optional(),
});

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = QuickPlanBodySchema.parse(body);
    const profile = await loadUserProfileAndGuardrails(user.id);

    const result = await generateQuickPlan({
      durationMinutes: parsed.durationMinutes,
      focus: parsed.focus,
      readiness: parsed.readiness,
      primaryGoal: parsed.primaryGoal ?? profile.primaryGoal,
      equipment: profile.equipment,
      medicalNotes: profile.medicalNotes,
      guardrails: profile.guardrails,
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to generate quick plan" },
      { status: 400 }
    );
  }
}
