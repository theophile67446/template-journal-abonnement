import { permanentRedirect } from "next/navigation";

import { resolveLegacySubscriptionRedirect } from "@/lib/abonnementLinks";

export const dynamic = "force-dynamic";

/** Redirige l'ancienne landing mock vers le portail abonnement (PROMPT 6.3). */
export default async function SubscriptionRedirectPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  permanentRedirect(resolveLegacySubscriptionRedirect(params));
}
