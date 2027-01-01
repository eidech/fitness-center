import { NextRequest, NextResponse } from "next/server";
import { getPublicOrigin, oauthCorsHeaders } from "@/lib/oauth";

export async function GET(req: NextRequest) {
  const origin = getPublicOrigin(req);
  return NextResponse.json(
    {
      resource: `${origin}/api/mcp`,
      authorization_servers: [origin],
      bearer_methods_supported: ["header"],
      scopes_supported: ["mcp"],
    },
    { headers: oauthCorsHeaders() }
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: oauthCorsHeaders() });
}
