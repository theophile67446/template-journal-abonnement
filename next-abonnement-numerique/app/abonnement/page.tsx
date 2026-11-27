import { permanentRedirect } from "next/navigation";

function ctWelcomeUrl(): string {
  const base =
    process.env.NEXT_PUBLIC_CT_URL ||
    process.env.CT_URL ||
    "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/welcome`;
}

/** Point d'entrée historique → landing next-journal-numerique. */
export default function AbonnementEntryPage() {
  permanentRedirect(ctWelcomeUrl());
}
