import { permanentRedirect } from "next/navigation";

function ctWelcomeUrl(): string {
  const base =
    process.env.NEXT_PUBLIC_CT_URL ||
    process.env.CT_URL ||
    "http://localhost:3000";
  return `${base.replace(/\/$/, "")}/welcome`;
}

/** Landing déplacée sur next-journal-numerique — redirect permanent. */
export default function WelcomeRedirectPage() {
  permanentRedirect(ctWelcomeUrl());
}
