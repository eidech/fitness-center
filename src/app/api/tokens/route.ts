import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { apiTokens } from "@/db/schema";
import { generateApiToken } from "@/lib/auth";
import { getCurrentUser } from "@/lib/current-user";

const CreateTokenSchema = z.object({
  name: z.string().min(1).max(80),
  scope: z.enum(["mcp", "apple_health"]),
});

const RevokeTokenSchema = z.object({
  tokenId: z.string().min(1),
});

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isDatabaseConfigured() || user.isDemo) {
    return NextResponse.json({
      tokens: [
        {
          id: "demo-mcp",
          name: "Gemini MCP (Demo)",
          scope: "mcp",
          tokenPrefix: "fc_mcp_demo",
          lastUsedAt: null,
          createdAt: new Date().toISOString(),
        },
        {
          id: "demo-ah",
          name: "Apple Watch Shortcut (Demo)",
          scope: "apple_health",
          tokenPrefix: "fc_ah_demo",
          lastUsedAt: null,
          createdAt: new Date().toISOString(),
        },
      ],
      persisted: false,
    });
  }

  const db = getDb();
  const rows = await db
    .select({
      id: apiTokens.id,
      name: apiTokens.name,
      scope: apiTokens.scope,
      tokenPrefix: apiTokens.tokenPrefix,
      lastUsedAt: apiTokens.lastUsedAt,
      createdAt: apiTokens.createdAt,
    })
    .from(apiTokens)
    .where(and(eq(apiTokens.userId, user.id), isNull(apiTokens.revokedAt)));

  return NextResponse.json({ tokens: rows, persisted: true });
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = CreateTokenSchema.parse(body);
    const prefix = parsed.scope === "mcp" ? "fc_mcp_" : "fc_ah_";
    const { rawToken, tokenHash, tokenPrefix } = generateApiToken(prefix);

    if (!isDatabaseConfigured() || user.isDemo) {
      return NextResponse.json({
        id: `demo-${Date.now()}`,
        name: parsed.name,
        scope: parsed.scope,
        tokenPrefix,
        rawToken,
        persisted: false,
      });
    }

    const db = getDb();
    const [created] = await db
      .insert(apiTokens)
      .values({
        userId: user.id,
        name: parsed.name,
        scope: parsed.scope,
        tokenHash,
        tokenPrefix,
      })
      .returning({
        id: apiTokens.id,
        name: apiTokens.name,
        scope: apiTokens.scope,
        tokenPrefix: apiTokens.tokenPrefix,
        createdAt: apiTokens.createdAt,
      });

    return NextResponse.json({
      ...created,
      rawToken, // Shown once to the user
      persisted: true,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create token" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const parsed = RevokeTokenSchema.parse(body);

    if (isDatabaseConfigured() && !user.isDemo) {
      const db = getDb();
      await db
        .update(apiTokens)
        .set({ revokedAt: new Date() })
        .where(and(eq(apiTokens.id, parsed.tokenId), eq(apiTokens.userId, user.id)));
    }

    return NextResponse.json({ revoked: true, tokenId: parsed.tokenId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to revoke token" },
      { status: 400 }
    );
  }
}
