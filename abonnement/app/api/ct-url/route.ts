import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  const url = (process.env.CT_URL || process.env.NEXT_PUBLIC_CT_URL || "http://localhost:3000").replace(/\/$/, "");
  return NextResponse.json({ url });
}
