import "server-only";

import { redirect } from "next/navigation";

import { getSession, type AdminSession } from "@/lib/session";

/** Lecture seule + redirect si absent. Pas de modification de cookies. */
export async function requireSession(): Promise<AdminSession> {
  const session = await getSession();
  if (!session) redirect("/connexion");
  return session;
}
