import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

const LogWorkoutSchema = z.object({
  clientOfflineId: z.string().optional(),
  title: z.string().min(1),
  type: z.enum(["strength", "cardio", "combo"]).default("strength"),
  durationMinutes: z.number().nonnegative().default(45),
  sets: z.array(z.record(z.unknown())).optional(),
  notes: z.string().optional(),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LogWorkoutSchema.parse(body);

    return NextResponse.json({
      saved: true,
      id: parsed.clientOfflineId ?? `w-${Date.now()}`,
      syncedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid workout payload" },
      { status: 400 }
    );
  }
}
