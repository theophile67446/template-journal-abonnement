import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

/** Redirige l'ancienne route /account vers /mon-compte (espace local front-ct). */
export default function AccountRedirectPage() {
  redirect("/mon-compte");
}
