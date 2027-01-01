import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerToken } from "@/lib/auth";
import { handleMcpJsonRpc } from "@/lib/mcp-server";
import { getPublicOrigin, oauthCorsHeaders } from "@/lib/oauth";

function unauthorizedMcpResponse(req: NextRequest) {
  const origin = getPublicOrigin(req);
  return NextResponse.json(
    { error: "Unauthorized — authenticate via OAuth 2.1 or Bearer MCP token." },
    {
      status: 401,
      headers: {
        ...oauthCorsHeaders(),
        "WWW-Authenticate": `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource"`,
      },
    }
  );
}

export async function GET(req: NextRequest) {
  const user = await authenticateBearerToken(req.headers.get("authorization"), "mcp");
  if (!user) {
    return unauthorizedMcpResponse(req);
  }

  return NextResponse.json(
    {
      name: "fitness-center-mcp",
      transport: "streamable-http",
      protocolVersion: "2025-03-26",
      authenticatedAs: user.email,
    },
    { headers: oauthCorsHeaders() }
  );
}

export async function POST(req: NextRequest) {
  const user = await authenticateBearerToken(req.headers.get("authorization"), "mcp");
  if (!user) {
    return unauthorizedMcpResponse(req);
  }

  try {
    const body = await req.json();
    const response = await handleMcpJsonRpc(body, user);
    return NextResponse.json(response, { headers: oauthCorsHeaders() });
  } catch (err) {
    return NextResponse.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: {
          code: -32700,
          message: err instanceof Error ? err.message : "Invalid JSON-RPC payload",
        },
      },
      { status: 400, headers: oauthCorsHeaders() }
    );
  }
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: oauthCorsHeaders() });
}
