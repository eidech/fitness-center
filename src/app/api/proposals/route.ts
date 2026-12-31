import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_AI_PROPOSAL } from "@/lib/demo-data";

const ResolveProposalSchema = z.object({
  proposalId: z.string(),
  action: z.enum(["accepted", "tweaked", "rejected"]),
});

export async function GET() {
  return NextResponse.json({ proposals: [DEMO_AI_PROPOSAL] });
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = ResolveProposalSchema.parse(body);
    return NextResponse.json({
      updated: true,
      proposalId: parsed.proposalId,
      status: parsed.action,
      resolvedAt: new Date().toISOString(),
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Invalid proposal action" },
      { status: 400 }
    );
  }
}
