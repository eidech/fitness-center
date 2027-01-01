import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { and, eq, isNull } from "drizzle-orm";
import { getDb, isDatabaseConfigured } from "@/db";
import { apiTokens, oauthCodes, oauthRefreshTokens } from "@/db/schema";
import { generateApiToken, hashApiToken } from "@/lib/auth";
import { oauthCorsHeaders, verifyPkceS256 } from "@/lib/oauth";

async function parseTokenBody(req: NextRequest): Promise<Record<string, string>> {
  const contentType = req.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    const json = (await req.json()) as Record<string, unknown>;
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(json)) {
      if (v != null) out[k] = String(v);
    }
    return out;
  }
  const text = await req.text();
  const params = new URLSearchParams(text);
  const out: Record<string, string> = {};
  params.forEach((v, k) => {
    out[k] = v;
  });
  return out;
}

export async function POST(req: NextRequest) {
  const headers = { ...oauthCorsHeaders(), "Cache-Control": "no-store" };

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "server_error", error_description: "Database not configured" },
      { status: 500, headers }
    );
  }

  try {
    const body = await parseTokenBody(req);
    const grantType = body.grant_type;
    const db = getDb();

    if (grantType === "authorization_code") {
      const { code, redirect_uri, client_id, code_verifier } = body;
      if (!code || !redirect_uri || !client_id || !code_verifier) {
        return NextResponse.json(
          { error: "invalid_request", error_description: "Missing required OAuth parameters" },
          { status: 400, headers }
        );
      }

      const codeHash = hashApiToken(code);
      const [row] = await db
        .select()
        .from(oauthCodes)
        .where(and(eq(oauthCodes.codeHash, codeHash), isNull(oauthCodes.usedAt)))
        .limit(1);

      if (
        !row ||
        row.clientId !== client_id ||
        row.redirectUri !== redirect_uri ||
        row.expiresAt < new Date()
      ) {
        return NextResponse.json(
          { error: "invalid_grant", error_description: "Authorization code is invalid or expired" },
          { status: 400, headers }
        );
      }

      if (!verifyPkceS256(code_verifier, row.codeChallenge)) {
        return NextResponse.json(
          { error: "invalid_grant", error_description: "PKCE code_verifier mismatch" },
          { status: 400, headers }
        );
      }

      // Mark authorization code as used (single-use)
      await db
        .update(oauthCodes)
        .set({ usedAt: new Date() })
        .where(eq(oauthCodes.codeHash, codeHash));

      // Mint MCP access token in api_tokens so /api/mcp authenticates it natively
      const { rawToken, tokenHash, tokenPrefix } = generateApiToken("fc_mcp_");
      await db.insert(apiTokens).values({
        userId: row.userId,
        name: "Gemini OAuth MCP",
        scope: "mcp",
        tokenHash,
        tokenPrefix,
      });

      // Mint refresh token
      const rawRefresh = `fc_ref_${crypto.randomBytes(24).toString("base64url")}`;
      await db.insert(oauthRefreshTokens).values({
        tokenHash: hashApiToken(rawRefresh),
        userId: row.userId,
        clientId: row.clientId,
        scope: row.scope,
      });

      return NextResponse.json(
        {
          access_token: rawToken,
          token_type: "Bearer",
          expires_in: 3600,
          refresh_token: rawRefresh,
          scope: row.scope,
        },
        { headers }
      );
    }

    if (grantType === "refresh_token") {
      const { refresh_token, client_id } = body;
      if (!refresh_token) {
        return NextResponse.json(
          { error: "invalid_request", error_description: "Missing refresh_token" },
          { status: 400, headers }
        );
      }

      const [refRow] = await db
        .select()
        .from(oauthRefreshTokens)
        .where(
          and(
            eq(oauthRefreshTokens.tokenHash, hashApiToken(refresh_token)),
            isNull(oauthRefreshTokens.revokedAt)
          )
        )
        .limit(1);

      if (!refRow || (client_id && refRow.clientId !== client_id)) {
        return NextResponse.json(
          { error: "invalid_grant", error_description: "Invalid or revoked refresh token" },
          { status: 400, headers }
        );
      }

      const { rawToken, tokenHash, tokenPrefix } = generateApiToken("fc_mcp_");
      await db.insert(apiTokens).values({
        userId: refRow.userId,
        name: "Gemini OAuth MCP (Refreshed)",
        scope: "mcp",
        tokenHash,
        tokenPrefix,
      });

      return NextResponse.json(
        {
          access_token: rawToken,
          token_type: "Bearer",
          expires_in: 3600,
          refresh_token,
          scope: refRow.scope,
        },
        { headers }
      );
    }

    return NextResponse.json(
      { error: "unsupported_grant_type" },
      { status: 400, headers }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "server_error",
        error_description: err instanceof Error ? err.message : "Token exchange failed",
      },
      { status: 500, headers }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: oauthCorsHeaders() });
}
