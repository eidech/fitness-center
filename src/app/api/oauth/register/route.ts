import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { getDb, isDatabaseConfigured } from "@/db";
import { oauthClients } from "@/db/schema";
import { oauthCorsHeaders } from "@/lib/oauth";

const RegisterClientSchema = z.object({
  client_name: z.string().min(1).max(120).optional(),
  redirect_uris: z.array(z.string().url()).min(1).max(10),
  token_endpoint_auth_method: z.string().optional(),
  grant_types: z.array(z.string()).optional(),
  response_types: z.array(z.string()).optional(),
});

/**
 * RFC 7591 Dynamic Client Registration for MCP OAuth 2.1 clients (e.g. Gemini UI).
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = RegisterClientSchema.parse(body);

    const clientId = `fc_client_${crypto.randomBytes(16).toString("base64url")}`;
    const clientName = parsed.client_name ?? "Gemini MCP Client";
    const authMethod = parsed.token_endpoint_auth_method ?? "none";

    if (isDatabaseConfigured()) {
      const db = getDb();
      await db.insert(oauthClients).values({
        clientId,
        clientName,
        redirectUris: parsed.redirect_uris,
        tokenEndpointAuthMethod: authMethod,
      });
    }

    return NextResponse.json(
      {
        client_id: clientId,
        client_name: clientName,
        redirect_uris: parsed.redirect_uris,
        grant_types: parsed.grant_types ?? ["authorization_code", "refresh_token"],
        response_types: parsed.response_types ?? ["code"],
        token_endpoint_auth_method: authMethod,
      },
      { status: 201, headers: oauthCorsHeaders() }
    );
  } catch (err) {
    return NextResponse.json(
      {
        error: "invalid_client_metadata",
        error_description:
          err instanceof Error ? err.message : "Invalid dynamic client registration payload",
      },
      { status: 400, headers: oauthCorsHeaders() }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: oauthCorsHeaders() });
}
