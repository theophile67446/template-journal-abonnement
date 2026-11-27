"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  Building2,
  CreditCard,
  Loader2,
  Mail,
  Send,
  Users,
  UserPlus,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { organizationRoleLabel } from "@/lib/organization-auth";
import type { OrganizationRole } from "@/lib/data";
import { cn } from "@/lib/utils";

type OrgContext = {
  organizationId: string;
  organizationName: string;
  organizationRole: OrganizationRole | null;
  canManageTeam: boolean;
  canViewBilling: boolean;
};

type DashboardPayload = {
  activeMembersCount: number;
  seatCount: number;
  seatsAvailable: number;
  activeSubscription: {
    offer: string;
    endDate: string;
    status: string;
    seatCount: number;
    daysRemaining: number | null;
  } | null;
  members: Array<{
    id: string;
    name: string;
    email: string;
    organizationRole: OrganizationRole;
    status: string;
    isActive: boolean;
  }>;
  invoices: Array<{
    id: string;
    reference: string;
    date: string;
    period: string;
    amount: string;
    status: string;
  }>;
};

type InviteRow = {
  documentId?: string;
  id?: string;
  email?: string;
  role?: OrganizationRole;
  expiresAt?: string;
};

const TABS = [
  { href: "/espace-abonne/organisation", label: "Tableau de bord", segment: "" },
  { href: "/espace-abonne/organisation/equipe", label: "Équipe", segment: "equipe" },
  {
    href: "/espace-abonne/organisation/facturation",
    label: "Facturation",
    segment: "facturation",
  },
] as const;

export default function UserOrganization({
  view,
}: {
  view: "dashboard" | "equipe" | "facturation";
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [context, setContext] = useState<OrgContext | null>(null);
  const [dashboard, setDashboard] = useState<DashboardPayload | null>(null);
  const [invites, setInvites] = useState<InviteRow[]>([]);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrganizationRole>("member");
  const [sendingInvite, setSendingInvite] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/subscriber/organization", { cache: "no-store" });
      const payload = await res.json();
      if (!res.ok || !payload.ok) {
        throw new Error(payload.error || "Accès organisation refusé.");
      }
      setContext(payload.context);
      setDashboard(payload.dashboard);

      if (payload.context.canManageTeam) {
        const invRes = await fetch("/api/subscriber/organization/invites", {
          cache: "no-store",
        });
        const invPayload = await invRes.json();
        if (invRes.ok && invPayload.ok) {
          setInvites(invPayload.invites ?? []);
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur de chargement.");
      router.push("/espace-abonne");
    } finally {
      setLoading(false);
    }
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  async function sendInvite() {
    if (!inviteEmail.trim()) {
      toast.error("Saisissez une adresse e-mail.");
      return;
    }
    setSendingInvite(true);
    try {
      const res = await fetch("/api/subscriber/organization/invites", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: inviteEmail.trim(), role: inviteRole }),
      });
      const payload = await res.json();
      if (!res.ok || payload.ok === false) {
        throw new Error(payload.error || payload.message || "Envoi impossible.");
      }
      toast.success("Invitation envoyée.");
      setInviteEmail("");
      await load();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur d'envoi.");
    } finally {
      setSendingInvite(false);
    }
  }

  if (loading || !context || !dashboard) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (view === "equipe" && !context.canManageTeam) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          Seuls les administrateurs organisation peuvent gérer l&apos;équipe.
        </CardContent>
      </Card>
    );
  }

  if (view === "facturation" && !context.canViewBilling) {
    return (
      <Card>
        <CardContent className="p-8 text-center text-muted-foreground">
          Vous n&apos;avez pas accès à la facturation organisation.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8 max-w-5xl">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight">{context.organizationName}</h1>
            <p className="text-sm text-muted-foreground">
              Espace organisation · {organizationRoleLabel(context.organizationRole ?? "member")}
            </p>
          </div>
        </div>
      </div>

      <nav className="flex flex-wrap gap-2 border-b border-border pb-1">
        {TABS.map((tab) => {
          const active =
            tab.segment === ""
              ? pathname === tab.href
              : pathname.startsWith(tab.href);
          const disabled =
            (tab.segment === "equipe" && !context.canManageTeam) ||
            (tab.segment === "facturation" && !context.canViewBilling);
          if (disabled) return null;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "rounded-lg px-4 py-2 text-sm font-semibold transition-colors",
                active
                  ? "bg-primary text-white"
                  : "text-muted-foreground hover:bg-secondary"
              )}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      {view === "dashboard" && (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardContent className="p-6">
              <div className="text-xs font-bold uppercase text-muted-foreground">Sièges</div>
              <div className="mt-2 text-3xl font-black">
                {dashboard.activeMembersCount}
                {dashboard.seatCount > 0 ? ` / ${dashboard.seatCount}` : ""}
              </div>
              {dashboard.seatCount > 0 && (
                <p className="mt-1 text-xs text-muted-foreground">
                  {dashboard.seatsAvailable} place{dashboard.seatsAvailable > 1 ? "s" : ""} libre
                  {dashboard.seatsAvailable > 1 ? "s" : ""}
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="text-xs font-bold uppercase text-muted-foreground">Contrat</div>
              <div className="mt-2 text-lg font-bold">
                {dashboard.activeSubscription?.offer ?? "Aucun abonnement org actif"}
              </div>
              {dashboard.activeSubscription && (
                <p className="mt-1 text-xs text-muted-foreground">
                  Jusqu&apos;au {dashboard.activeSubscription.endDate}
                  {dashboard.activeSubscription.daysRemaining != null &&
                    ` · ${dashboard.activeSubscription.daysRemaining} j restants`}
                </p>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-6">
              <div className="text-xs font-bold uppercase text-muted-foreground">Membres</div>
              <div className="mt-2 text-3xl font-black">{dashboard.members.length}</div>
              {context.canManageTeam && (
                <Button asChild variant="link" className="mt-2 h-auto p-0">
                  <Link href="/espace-abonne/organisation/equipe">Gérer l&apos;équipe</Link>
                </Button>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {view === "equipe" && context.canManageTeam && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6 space-y-4">
              <div className="flex items-center gap-2 font-bold">
                <UserPlus className="h-5 w-5 text-primary" />
                Inviter un collègue
              </div>
              <div className="grid gap-4 sm:grid-cols-[1fr_180px_auto]">
                <div>
                  <Label htmlFor="invite-email">E-mail</Label>
                  <Input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="collegue@entreprise.cm"
                    className="mt-1.5"
                  />
                </div>
                <div>
                  <Label htmlFor="invite-role">Rôle</Label>
                  <select
                    id="invite-role"
                    value={inviteRole}
                    onChange={(e) => setInviteRole(e.target.value as OrganizationRole)}
                    className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                  >
                    <option value="member">Membre</option>
                    <option value="billing">Facturation</option>
                    <option value="org_admin">Administrateur</option>
                  </select>
                </div>
                <div className="flex items-end">
                  <Button
                    onClick={sendInvite}
                    disabled={sendingInvite}
                    className="gap-2 w-full sm:w-auto"
                  >
                    {sendingInvite ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Envoyer
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>

          {invites.length > 0 && (
            <Card>
              <CardContent className="p-6">
                <h2 className="font-bold mb-4 flex items-center gap-2">
                  <Mail className="h-4 w-4" /> Invitations en attente
                </h2>
                <ul className="space-y-2">
                  {invites.map((invite) => (
                    <li
                      key={String(invite.documentId ?? invite.id ?? invite.email)}
                      className="flex justify-between rounded-lg border px-4 py-3 text-sm"
                    >
                      <span>{invite.email}</span>
                      <Badge variant="secondary">
                        {organizationRoleLabel(invite.role ?? "member")}
                      </Badge>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardContent className="p-6">
              <h2 className="font-bold mb-4 flex items-center gap-2">
                <Users className="h-4 w-4" /> Membres actifs
              </h2>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b text-left text-muted-foreground">
                      <th className="py-2 pr-4">Nom</th>
                      <th className="py-2 pr-4">E-mail</th>
                      <th className="py-2">Rôle</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.members.map((member) => (
                      <tr key={member.id} className="border-b border-border/60">
                        <td className="py-3 pr-4 font-medium">{member.name}</td>
                        <td className="py-3 pr-4 text-muted-foreground">{member.email}</td>
                        <td className="py-3">
                          <Badge variant="outline">
                            {organizationRoleLabel(member.organizationRole)}
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {view === "facturation" && context.canViewBilling && (
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h2 className="font-bold flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-primary" />
                  Renouveler le contrat organisation
                </h2>
                <p className="text-sm text-muted-foreground mt-1">
                  Choisissez une offre compatible organisation pour étendre ou activer les sièges.
                </p>
              </div>
              <Button asChild>
                <Link href="/espace-abonne/abonnement">Voir les offres</Link>
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <h2 className="font-bold mb-4">Factures organisation</h2>
              {dashboard.invoices.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune facture organisation.</p>
              ) : (
                <ul className="space-y-3">
                  {dashboard.invoices.map((invoice) => (
                    <li
                      key={invoice.id}
                      className="flex flex-wrap justify-between gap-2 rounded-lg border px-4 py-3 text-sm"
                    >
                      <div>
                        <div className="font-semibold">{invoice.reference}</div>
                        <div className="text-muted-foreground">{invoice.period}</div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">{invoice.amount}</div>
                        <Badge variant={invoice.status === "Payée" ? "default" : "secondary"}>
                          {invoice.status}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
