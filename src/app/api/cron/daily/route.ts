import { timingSafeEqual } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { runDaily } from "@/lib/automation/daily";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function authorised(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  const a = Buffer.from(given);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Called once a day by the Netlify scheduled function (netlify/functions/daily-automation.mts).
export async function POST(request: NextRequest) {
  if (!authorised(request)) return NextResponse.json({ error: "Unauthorised" }, { status: 401 });
  const summary = await runDaily("schedule");
  return NextResponse.json(summary);
}
