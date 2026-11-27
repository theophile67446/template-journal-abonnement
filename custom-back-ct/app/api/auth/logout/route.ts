import { NextResponse } from "next/server";

import { deleteSession, getRefreshToken } from "@/lib/session";
import { strapiAdminLogout } from "@/lib/strapi-auth";

export async function POST() {
  const refreshToken = await getRefreshToken();
  await strapiAdminLogout(refreshToken);
  await deleteSession();
  return NextResponse.json({ ok: true });
}
