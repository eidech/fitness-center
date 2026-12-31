import { NextResponse } from "next/server";
import { isDatabaseConfigured } from "@/db";

export async function GET() {
  return NextResponse.json({
    status: "ok",
    service: "fitness-center",
    databaseConfigured: isDatabaseConfigured(),
    timestamp: new Date().toISOString(),
  });
}
