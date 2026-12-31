import { NextRequest, NextResponse } from "next/server";
import { authenticateBearerToken } from "@/lib/auth";
import { handleMcpJsonRpc } from "@/lib/mcp-server";

export async function GET() {
  return NextResponse.json({
    name: "fitness-center-mcp",
    transport: "streamable-http",
    protocolVersion: "2025-03-26",
    auth: "Bearer token required (generate per-user MCP key in Profile)",
  });
}

export async function POST(req: NextRequest) {
  const user = await authenticateBearerToken(req.headers.get("authorization"), "mcp");
  if (!user) {
    return NextResponse.json(
      { error: "Unauthorized — provide a valid Bearer MCP token." },
      { status: 401 }
    );
  }

  try {
    const body = await req.json();
    const response = await handleMcpJsonRpc(body, user);
    return NextResponse.json(response);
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
      { status: 400 }
    );
  }
}
