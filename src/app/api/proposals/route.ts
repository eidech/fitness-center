import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { aiProposals } from "@/db/schema";
import { getCurrentUser } from "@/lib/current-user";
import { DEMO_AI_PROPOSAL } from "@/lib/demo-data";

const ResolveProposalSchema = z.object({
  proposalId: z.string(),
  action: z.enum(["accepted", "tweaked", "rejected"]),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured() || user.isDemo) {
    return NextResponse.json({ proposals: [DEMO_AI_PROPOSAL], persisted: false });
  }

  const db = getDb();
  const rows = await db
    .select()
    .from(aiProposals)
    .where(eq(aiProposals.userId, user.id))
    .orderBy(desc(aiProposals.createdAt))
    .limit(10);

  if (rows.length === 0) {
    return NextResponse.json({ proposals: [DEMO_AI_PROPOSAL], persisted: false });
  }

  return NextResponse.json({ proposals: rows, persisted: true });
}

export async function PATCH(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = ResolveProposalSchema.parse(body);

    if (
      isDatabaseConfigured() &&
      !user.isDemo &&
      !parsed.proposalId.startsWith("prop-")
    ) {
      const db = getDb();
      await db
        .update(aiProposals)
        .set({
          status: parsed.action,
          resolvedAt: new Date(),
        })
        .where(
          and(
            eq(aiProposals.id, parsed.proposalId),
            eq(aiProposals.userId, user.id)
          )
        );
    }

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
