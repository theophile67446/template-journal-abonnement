"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Building2, Loader2, CheckCircle2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useApp } from "@/contexts/AppContext";
import { organizationRoleLabel } from "@/lib/organization-auth";
import type { OrganizationRole } from "@/lib/data";

export default function AcceptOrganizationInvitePage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const router = useRouter();
  const { currentSubscriber, refreshData } = useApp();
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [done, setDone] = useState(false);
  const [invite, setInvite] = useState<{
    email: string;
    organizationName: string;
    role: OrganizationRole;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(
          `/api/subscriber/organization/invites/preview/${encodeURIComponent(token)}`
        );
        const payload = await res.json();
        if (!res.ok || !payload.ok) {
          setError(payload.error || "Invitation invalide ou expirée.");
          return;
        }
        setInvite(payload.invite);
      } catch {
        setError("Impossible de charger l'invitation.");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [token]);

  async function accept() {
    if (!currentSubscriber) {
      router.push(`/connexion?redirect=/invitation-organisation/${token}`);
      return;
    }
    setAccepting(true);
    try {
      const res = await fetch("/api/subscriber/organization/invites/accept", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      const payload = await res.json();
      if (!res.ok || payload.ok === false) {
        throw new Error(payload.error || payload.message || "Acceptation impossible.");
      }
      setDone(true);
      toast.success("Vous avez rejoint l'organisation.");
      await refreshData();
      setTimeout(() => router.push("/espace-abonne/organisation"), 1500);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Erreur.");
    } finally {
      setAccepting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4">
      <Card className="w-full max-w-md">
        <CardContent className="p-8 text-center space-y-6">
          {error ? (
            <>
              <p className="text-rose-600 font-medium">{error}</p>
              <Button asChild variant="outline">
                <Link href="/connexion">Se connecter</Link>
              </Button>
            </>
          ) : done ? (
            <>
              <CheckCircle2 className="mx-auto h-14 w-14 text-emerald-500" />
              <p className="font-bold text-lg">Bienvenue dans l&apos;équipe !</p>
            </>
          ) : invite ? (
            <>
              <Building2 className="mx-auto h-12 w-12 text-primary" />
              <div>
                <h1 className="text-xl font-black">Invitation organisation</h1>
                <p className="mt-2 text-sm text-muted-foreground">
                  Rejoindre <strong>{invite.organizationName}</strong> en tant que{" "}
                  {organizationRoleLabel(invite.role)}.
                </p>
                <p className="mt-1 text-xs text-muted-foreground">{invite.email}</p>
              </div>
              {!currentSubscriber ? (
                <Button asChild className="w-full">
                  <Link href={`/connexion?redirect=/invitation-organisation/${token}`}>
                    Se connecter pour accepter
                  </Link>
                </Button>
              ) : currentSubscriber.email.toLowerCase() !== invite.email.toLowerCase() ? (
                <p className="text-sm text-amber-700">
                  Connecté en tant que {currentSubscriber.email}. Déconnectez-vous et
                  connectez-vous avec {invite.email}.
                </p>
              ) : (
                <Button className="w-full" onClick={accept} disabled={accepting}>
                  {accepting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    "Accepter l'invitation"
                  )}
                </Button>
              )}
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}
