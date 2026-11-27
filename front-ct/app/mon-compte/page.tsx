import { redirect } from "next/navigation";
import { cookies } from "next/headers";
import { Metadata } from "next";
import UserAccountClient from "./UserAccountClient";
import { verifyCtSession } from "@/lib/ct-session";
import { CT_SESSION_COOKIE } from "@/lib/auth-cookies";
import { buildLoginUrl } from "@/lib/abonnementLinks";
import { getKiosqueEditionsMapped } from "@/lib/strapi";
import type { Edition } from "@/lib/kiosqueData";

export const metadata: Metadata = {
  title: "Mon compte — Cameroon Tribune",
  description: "Gérez votre abonnement et vos préférences Cameroon Tribune.",
};

export const dynamic = "force-dynamic";

export default async function MonComptePage() {
  const jar = await cookies();
  const token = jar.get(CT_SESSION_COOKIE)?.value;

  if (!token) {
    redirect(buildLoginUrl("/mon-compte"));
  }

  const session = await verifyCtSession(token!);
  if (!session || session.accountType !== "subscriber") {
    redirect(buildLoginUrl("/mon-compte"));
  }

  if (session.mustChangePassword) {
    redirect("/changer-mot-de-passe");
  }

  const allEditions: Edition[] = await getKiosqueEditionsMapped({ limit: 100 }).catch(() => []);

  return (
    <UserAccountClient
      userId={session.userId}
      userEmail={session.email}
      allEditions={allEditions}
    />
  );
}
