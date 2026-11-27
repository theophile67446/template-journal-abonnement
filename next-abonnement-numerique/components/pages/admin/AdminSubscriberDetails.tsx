"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { getCachedClientIp } from "@/lib/client-ip";
import {
  ArrowLeft,
  BookOpen,
  Calendar,
  CreditCard,
  Eye,
  KeyRound,
  Monitor,
  Pencil,
  RefreshCcw,
  Smartphone,
  Trash2,
  User,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import OrganizationCombobox from "@/components/admin/OrganizationCombobox";
import { useApp } from "@/contexts/AppContext";
import {
  INSTITUTIONAL_ORG_FIELD_HINT,
  INSTITUTIONAL_ORG_FIELD_LABEL,
  isInstitutionalSubscriberCategory,
  PERSONAL_EMPLOYER_FIELD_HINT,
  PERSONAL_EMPLOYER_FIELD_LABEL,
  PERSONAL_EMPLOYER_FIELD_PLACEHOLDER,
  resolveSubscriberCompanyDisplay,
} from "@/lib/organization";
import { organizationRoleLabel } from "@/lib/organization-auth";
import type { OrganizationRole } from "@/lib/data";
import { apiPaymentTransactions } from "@/lib/api";
import {
  formatDateTime,
  getCategoryLabel,
  getLatestSubscription,
  getStatusColor,
  getSubscriptionStatusLabel,
  parseFrDate,
  DEFAULT_SUBSCRIBER_CATEGORIES,
} from "@/lib/data";
import {
  canCancelSubscription,
  cancelSubscriptionForAdmin,
  getSubscriptionCancelBlockMessage,
} from "@/lib/subscription-cancel";
import type { PasswordReset, PaymentTransaction } from "@/lib/data";

type Props = {
  subscriberId: string;
};

type SubscriberInfoForm = {
  name: string;
  email: string;
  phone: string;
  company: string;
  organizationId: string | null;
  organizationRole: OrganizationRole | null;
  category: string;
  isActive: boolean;
};

export default function AdminSubscriberDetails({ subscriberId }: Props) {
  const router = useRouter();
  const {
    subscribers,
    organizations,
    subscriptions,
    invoices,
    devices,
    supportTickets,
    activityLogs,
    passwordResets,
    paymentTransactions,
    renewalIntents,
    editions,
    currentAdmin,
    settings,
    persistEntity,
    refreshData,
  } = useApp();

  const [isEditOpen, setIsEditOpen] = useState(false);
  const [remotePasswordResets, setRemotePasswordResets] = useState<PasswordReset[]>([]);
  const [paymentBusy, setPaymentBusy] = useState<string | null>(null);
  const [subscriptionCancelBusy, setSubscriptionCancelBusy] = useState<string | null>(null);

  const safeSubscribers = Array.isArray(subscribers) ? subscribers : [];
  const safeSubscriptions = Array.isArray(subscriptions) ? subscriptions : [];
  const safeInvoices = Array.isArray(invoices) ? invoices : [];
  const safeDevices = Array.isArray(devices) ? devices : [];
  const safeSupportTickets = Array.isArray(supportTickets) ? supportTickets : [];
  const safeActivityLogs = Array.isArray(activityLogs) ? activityLogs : [];
  const safePasswordResets = Array.isArray(passwordResets) ? passwordResets : [];
  const safePaymentTransactions = Array.isArray(paymentTransactions) ? paymentTransactions : [];
  const safeRenewalIntents = Array.isArray(renewalIntents) ? renewalIntents : [];
  const safeEditions = Array.isArray(editions) ? editions : [];

  const subscriber = safeSubscribers.find((entry) => entry.id === subscriberId) ?? null;
  const categoryOptions = settings.subscriberCategories?.length
    ? settings.subscriberCategories
    : DEFAULT_SUBSCRIBER_CATEGORIES;

  const history = useMemo(
    () =>
      safeSubscriptions
        .filter((entry) => entry.subscriberId === subscriberId)
        .sort(
          (left, right) =>
            parseFrDate(right.startDate).getTime() - parseFrDate(left.startDate).getTime()
        ),
    [subscriberId, safeSubscriptions]
  );

  const paidInvoices = safeInvoices.filter(
    (entry) => entry.subscriberId === subscriberId && entry.status === "Payée"
  ).length;
  const linkedDevices = safeDevices.filter((entry) => entry.subscriberId === subscriberId).length;
  const subscriberPasswordResets = useMemo(
    () =>
      (remotePasswordResets.length > 0 ? remotePasswordResets : safePasswordResets)
        .filter((entry) => entry.subscriberId === subscriberId)
        .sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()),
    [safePasswordResets, remotePasswordResets, subscriberId]
  );
  const subscriberPendingPayments = useMemo(
    () =>
      safePaymentTransactions
        .filter(
          (entry) =>
            entry.subscriberId === subscriberId &&
            ["initiated", "pending_user_action", "pending_provider"].includes(entry.status)
        )
        .map((transaction) => ({
          transaction,
          intent: safeRenewalIntents.find((entry) => entry.id === transaction.renewalIntentId),
        })),
    [safePaymentTransactions, safeRenewalIntents, subscriberId]
  );

  useEffect(() => {
    let cancelled = false;
    async function loadPasswordResets() {
      try {
        const response = await fetch(`/api/strapi/api/password-resets/subscribers/${encodeURIComponent(subscriberId)}`);
        const body = await response.json().catch(() => null);
        if (!cancelled && response.ok && Array.isArray(body?.data)) {
          setRemotePasswordResets(body.data);
        }
      } catch {
        // History is best-effort; reset actions still work without it.
      }
    }
    loadPasswordResets();
    return () => {
      cancelled = true;
    };
  }, [subscriberId]);
  const linkedTickets = safeSupportTickets.filter(
    (entry) => entry.subscriberId === subscriberId
  ).length;
  const readingEvents = safeActivityLogs.filter((entry) => {
    const action = (entry.action ?? "").toLowerCase();
    const target = (entry.target ?? "").toLowerCase();
    const subscriberNeedle = (subscriber?.email ?? "").toLowerCase();

    return action.includes("lecture") && (subscriberNeedle ? target.includes(subscriberNeedle) : false);
  }).length;

  const readableEditions = safeEditions.filter(
    (entry) => entry.status === "published" && (entry.processingStatus === "ready" || Boolean(entry.pdfUrl))
  ).length;

  const latestSubscription = subscriber
    ? getLatestSubscription(safeSubscriptions, subscriber.id)
    : null;

  const [form, setForm] = useState<SubscriberInfoForm>({
    name: subscriber?.name ?? "",
    email: subscriber?.email ?? "",
    phone: subscriber?.phone ?? "",
    company: subscriber?.company ?? "",
    organizationId: subscriber?.organizationId ?? null,
    organizationRole: subscriber?.organizationRole ?? null,
    category: subscriber?.category ?? "personnel",
    isActive: subscriber?.isActive ?? true,
  });

  if (!subscriber) {
    return (
      <Card className="border-border/60">
        <CardContent className="space-y-4 p-6">
          <div className="text-lg font-bold text-foreground">Abonne introuvable</div>
          <p className="text-sm text-muted-foreground">
            Cette fiche n'existe pas ou n'est plus disponible.
          </p>
          <Button variant="outline" onClick={() => router.push("/admin/abonnes")}>
            Retour a la liste
          </Button>
        </CardContent>
      </Card>
    );
  }

  function openEditDialog() {
    if (!subscriber) {
      return;
    }

    setForm({
      name: subscriber.name,
      email: subscriber.email,
      phone: subscriber.phone,
      company: subscriber.company ?? "",
      organizationId: subscriber.organizationId ?? null,
      organizationRole: subscriber.organizationRole ?? null,
      category: subscriber.category,
      isActive: subscriber.isActive,
    });
    setIsEditOpen(true);
  }

  async function saveSubscriberInfo() {
    if (!subscriber) {
      return;
    }

    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      toast.error("Le nom, l'e-mail et le telephone sont obligatoires.");
      return;
    }

    const normalizedEmail = form.email.trim().toLowerCase();
    const emailAlreadyUsed = safeSubscribers.some(
      (entry) => entry.id !== subscriber.id && entry.email.toLowerCase() === normalizedEmail
    );
    if (emailAlreadyUsed) {
      toast.error("Cette adresse e-mail est deja utilisee.");
      return;
    }

    try {
      await persistEntity(
        "subscribers",
        "update",
        {
          name: form.name.trim(),
          email: normalizedEmail,
          phone: form.phone.trim(),
          company: form.company.trim(),
          organizationId: form.organizationId,
          organizationRole:
            form.organizationId && isInstitutionalSubscriberCategory(form.category)
              ? form.organizationRole ?? "member"
              : null,
          category: form.category,
          isActive: form.isActive,
        },
        subscriber.id
      );

      const linkedSubscriptions = safeSubscriptions.filter(
        (entry) => entry.subscriberId === subscriber.id
      );
      for (const subscription of linkedSubscriptions) {
        await persistEntity(
          "subscriptions",
          "update",
          { subscriberName: form.name.trim() },
          subscription.id
        );
      }

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Mise a jour fiche abonne",
        target: normalizedEmail,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      setIsEditOpen(false);
      toast.success("Informations abonne mises a jour.");
    } catch (error) {
      console.error("[saveSubscriberInfo]", error);
      toast.error("Erreur lors de la mise a jour de la fiche.");
    }
  }

  async function cancelSubscription(subscriptionId: string, offerLabel: string) {
    const subscription = safeSubscriptions.find((entry) => entry.id === subscriptionId);
    if (!subscription) {
      toast.error("Abonnement introuvable.");
      return;
    }
    if (!canCancelSubscription(subscription)) {
      toast.error(getSubscriptionCancelBlockMessage(subscription));
      return;
    }
    if (
      !confirm(
        `Annuler l'abonnement « ${offerLabel} » ? À utiliser en cas d'erreur. L'accès de l'abonné sera recalculé.`
      )
    ) {
      return;
    }

    setSubscriptionCancelBusy(subscriptionId);
    try {
      await cancelSubscriptionForAdmin({
        subscriptionId,
        subscriptions: safeSubscriptions,
        subscribers: safeSubscribers,
        invoices: safeInvoices,
        renewalIntents: safeRenewalIntents,
        paymentTransactions: safePaymentTransactions,
        persistEntity,
      });

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Annulation abonnement",
        target: `${subscriber?.email ?? ""} — ${offerLabel}`,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success("Abonnement annulé.");
    } catch (error) {
      console.error("[cancelSubscription]", error);
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'annulation.");
    } finally {
      setSubscriptionCancelBusy(null);
    }
  }

  async function confirmPayment(transaction: PaymentTransaction) {
    setPaymentBusy(transaction.id);
    try {
      await apiPaymentTransactions.confirm(transaction.id);
      await refreshData();
      toast.success("Paiement validé et abonnement activé.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Validation impossible.");
    } finally {
      setPaymentBusy(null);
    }
  }

  const kpis = [
    {
      label: "Abonnements total",
      value: String(history.length),
      hint: "Tous statuts confondus",
      icon: CreditCard,
    },
    {
      label: "Factures payees",
      value: String(paidInvoices),
      hint: "Historique financier",
      icon: Calendar,
    },
    {
      label: "Appareils actifs",
      value: String(linkedDevices),
      hint: "Sessions connues",
      icon: User,
    },
    {
      label: "Lectures tracees",
      value: String(readingEvents),
      hint: "Base sur les journaux",
      icon: Eye,
    },
  ];

  const resetStatusLabel: Record<string, string> = {
    pending: "En attente",
    used: "Utilisé",
    expired: "Expiré",
  };

  const resetMethodLabel: Record<string, string> = {
    email: "Mail",
    code: "Code temporaire",
    sms: "SMS",
    whatsapp: "WhatsApp",
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border/50 pb-6">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/admin/abonnes")}
            className="h-10 w-10 rounded-full border border-border/50 bg-background shadow-sm hover:bg-secondary"
          >
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-foreground">
              Détails de l'abonné
            </h1>
            <p className="text-sm text-muted-foreground">
              Consultez et gérez les informations de {subscriber.name}.
            </p>
          </div>
          {subscriber.isActive === false && (
            <span className="ml-2 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-bold text-red-600">
              Compte Inactif
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="gap-2 px-5 border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            onClick={() => {
              const target = latestSubscription?.id
                ? `/admin/abonnements/nouveau?renew=${encodeURIComponent(latestSubscription.id)}`
                : `/admin/abonnements/nouveau?subscriber=${encodeURIComponent(subscriber.id)}`;
              router.push(target);
            }}
          >
            <RefreshCcw className="h-4 w-4" />
            Renouveler manuellement
          </Button>
          <Button
            variant="outline"
            className="gap-2 px-5"
            onClick={() => router.push(`/admin/abonnes/${encodeURIComponent(subscriber.id)}/reinitialiser`)}
          >
            <KeyRound className="h-4 w-4" />
            Réinitialiser le mot de passe
          </Button>
          <Button
            className="bg-ct-green text-white hover:bg-ct-green-light gap-2 px-6"
            onClick={openEditDialog}
          >
            <Pencil className="h-4 w-4" />
            Modifier les informations
          </Button>
        </div>
      </div>

      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-border/60">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
              {kpis.map((item) => (
                <div key={item.label} className="rounded-xl border border-border bg-secondary/20 p-4">
                  <div className="mb-2 flex items-center justify-between">
                    <div className="text-xs uppercase tracking-[0.12em] text-muted-foreground">{item.label}</div>
                    <item.icon className="h-4 w-4 text-ct-green" />
                  </div>
                  <div className="text-2xl font-bold text-foreground">{item.value}</div>
                  <div className="mt-1 text-xs text-muted-foreground">{item.hint}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {subscriberPendingPayments.length > 0 && (
        <Card className="border-amber-200 bg-amber-50/60">
          <CardContent className="space-y-4 p-6">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold text-foreground">Paiements à vérifier</h2>
                <p className="text-sm text-muted-foreground">
                  Transactions Mobile Money non encore activées pour cet abonné.
                </p>
              </div>
              <Button
                variant="outline"
                className="gap-2"
                onClick={() => router.push("/admin/finances/momo")}
              >
                <CreditCard className="h-4 w-4" />
                Voir finances
              </Button>
            </div>
            <div className="grid gap-3">
              {subscriberPendingPayments.map(({ transaction, intent }) => (
                (() => {
                  const raw = transaction.rawProviderPayload as { proofUrl?: string; proofName?: string; submittedBy?: string } | undefined;
                  return (
                    <div
                      key={transaction.id}
                      className="flex flex-col gap-3 rounded-xl border border-amber-200 bg-white p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div>
                        <p className="font-bold text-foreground">
                          {intent?.offerName ?? "Renouvellement"} · {transaction.amount}
                        </p>
                        <p className="mt-1 text-xs text-muted-foreground">
                          Référence {transaction.internalReference}
                          {transaction.phoneNumber ? ` · ${transaction.phoneNumber}` : ""}
                          {raw?.submittedBy === "subscriber" ? " · Soumis par l'abonné" : ""}
                        </p>
                        {raw?.proofUrl && (
                          <a
                            href={raw.proofUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-2 inline-flex text-xs font-semibold text-ct-green hover:underline"
                          >
                            Voir la preuve {raw.proofName ? `(${raw.proofName})` : ""}
                          </a>
                        )}
                      </div>
                      <Button
                        className="bg-emerald-600 text-white hover:bg-emerald-700"
                        disabled={paymentBusy === transaction.id}
                        onClick={() => confirmPayment(transaction)}
                      >
                        {paymentBusy === transaction.id ? "Validation..." : "Valider et activer"}
                      </Button>
                    </div>
                  );
                })()
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="border-border/60">
          <CardContent className="space-y-4 p-6">
            <h2 className="text-lg font-bold text-foreground">Recapitulatif de l'abonne</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                ["Nom", subscriber.name],
                ["Email", subscriber.email],
                ["Téléphone", subscriber.phone || "-"],
                [
                  "Organisation",
                  resolveSubscriberCompanyDisplay(subscriber, organizations) || "-",
                ],
                ["Catégorie", getCategoryLabel(subscriber.category)],
                ["Statut", subscriber.status],
                ["Compte créé le", subscriber.createdAt || "-"],
                ["Dernier accès", subscriber.lastAccess || "-"],
                ["Offre actuelle", latestSubscription?.offer || "Aucune"],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl border border-border bg-background p-4">
                  <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
                  <div className="mt-2 text-sm font-semibold text-foreground">{value}</div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="border-border/60">
          <CardContent className="space-y-4 p-6">
            <h2 className="text-lg font-bold text-foreground">Statistiques de lecture</h2>
            <div className="space-y-3">
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">Catalogue disponible</div>
                <div className="mt-2 text-xl font-bold text-foreground">{readableEditions} editions</div>
              </div>
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">Lectures tracees utilisateur</div>
                <div className="mt-2 text-xl font-bold text-foreground">{readingEvents}</div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Mesure issue des journaux d'activite disponibles.
                </p>
              </div>
              <div className="rounded-xl border border-border bg-background p-4">
                <div className="text-xs uppercase tracking-wide text-muted-foreground">Demandes support</div>
                <div className="mt-2 text-xl font-bold text-foreground">{linkedTickets}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-border/60">
        <CardContent className="p-0">
          <div className="flex items-center gap-2 border-b border-border px-6 py-4">
            <KeyRound className="h-4 w-4 text-ct-green" />
            <h2 className="text-base font-bold text-foreground">Historique des réinitialisations</h2>
          </div>
          {subscriberPasswordResets.length === 0 ? (
            <div className="px-6 py-6 text-sm text-muted-foreground">
              Aucune réinitialisation de mot de passe n'a encore été initiée pour cet abonné.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/40">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Date</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Méthode</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Admin</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Expiration</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Statut</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {subscriberPasswordResets.map((reset) => (
                    <tr key={reset.id}>
                      <td className="px-5 py-3 text-muted-foreground">{reset.createdAt ? formatDateTime(new Date(reset.createdAt)) : "-"}</td>
                      <td className="px-5 py-3 font-medium text-foreground">{resetMethodLabel[reset.method] ?? reset.method}</td>
                      <td className="px-5 py-3 text-muted-foreground">{reset.createdByAdminName || reset.createdByAdminEmail || reset.createdByAdmin || "-"}</td>
                      <td className="px-5 py-3 text-muted-foreground">{reset.expiresAt ? formatDateTime(new Date(reset.expiresAt)) : "-"}</td>
                      <td className="px-5 py-3">
                        <span className="rounded-full border border-border bg-secondary/40 px-2.5 py-1 text-[11px] font-bold text-muted-foreground">
                          {resetStatusLabel[reset.status] ?? reset.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardContent className="p-0">
          <div className="flex items-center gap-2 border-b border-border px-6 py-4">
            <BookOpen className="h-4 w-4 text-ct-green" />
            <h2 className="text-base font-bold text-foreground">Historique des abonnements</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-secondary/40">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Offre</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Debut</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Fin</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Montant</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Paiement</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Statut</th>
                  <th className="px-5 py-3 text-right text-xs font-semibold text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {history.map((subscription) => (
                  <tr key={subscription.id}>
                    <td className="px-5 py-3 font-medium text-foreground">{subscription.offer}</td>
                    <td className="px-5 py-3 text-muted-foreground">{subscription.startDate}</td>
                    <td className="px-5 py-3 text-muted-foreground">{subscription.endDate}</td>
                    <td className="px-5 py-3 font-semibold text-foreground">{subscription.amount}</td>
                    <td className="px-5 py-3 text-muted-foreground">{subscription.paymentMethod}</td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getStatusColor(subscription.status)}`}>
                        {getSubscriptionStatusLabel(subscription.status)}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right">
                      {subscription.status !== "annulé" ? (
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="gap-1.5 text-destructive hover:bg-destructive/10 disabled:opacity-50"
                          disabled={
                            subscriptionCancelBusy === subscription.id ||
                            !canCancelSubscription(subscription)
                          }
                          title={
                            canCancelSubscription(subscription)
                              ? "Annuler l'abonnement"
                              : getSubscriptionCancelBlockMessage(subscription)
                          }
                          onClick={() => void cancelSubscription(subscription.id, subscription.offer)}
                        >
                          <XCircle className="h-3.5 w-3.5" />
                          {subscriptionCancelBusy === subscription.id
                            ? "..."
                            : canCancelSubscription(subscription)
                              ? "Annuler"
                              : "24 h"}
                        </Button>
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {history.length === 0 ? (
            <div className="px-6 py-6 text-sm text-muted-foreground">
              Aucun abonnement n'est rattache a cet abonne pour le moment.
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card className="border-border/60">
        <CardContent className="flex items-center justify-between gap-4 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-ct-green/10">
              <Smartphone className="h-4 w-4 text-ct-green" />
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Appareils enregistrés</p>
              <p className="text-xs text-muted-foreground">
                {linkedDevices} appareil{linkedDevices !== 1 ? "s" : ""} connu{linkedDevices !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="gap-1.5"
            onClick={() => router.push(`/admin/abonnes/${subscriberId}/appareils`)}
          >
            <Monitor className="h-3.5 w-3.5" />
            Gérer les appareils
          </Button>
        </CardContent>
      </Card>

      <Dialog open={isEditOpen} onOpenChange={setIsEditOpen}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>Modifier les informations de l'abonne</DialogTitle>
            <DialogDescription>
              Les champs de periode d'abonnement restent verrouilles ici. Utilisez l'onglet Abonnements pour les renouvellements.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Nom complet</Label>
                <Input
                  className="mt-1.5"
                  value={form.name}
                  onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                />
              </div>
              <div>
                <Label>Email</Label>
                <Input
                  type="email"
                  className="mt-1.5"
                  value={form.email}
                  onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Téléphone</Label>
                <Input
                  className="mt-1.5"
                  value={form.phone}
                  onChange={(event) => setForm((current) => ({ ...current, phone: event.target.value }))}
                />
              </div>
              <div>
                {isInstitutionalSubscriberCategory(form.category) ? (
                  <>
                    <Label>{INSTITUTIONAL_ORG_FIELD_LABEL}</Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {INSTITUTIONAL_ORG_FIELD_HINT}
                    </p>
                    <div className="mt-1.5 space-y-3">
                      <OrganizationCombobox
                        value={form.organizationId}
                        subscriberCategory={form.category}
                        placeholder="Sélectionner une organisation…"
                        onChange={(organizationId, organizationName) =>
                          setForm((current) => ({
                            ...current,
                            organizationId,
                            company: organizationName,
                            organizationRole: organizationId
                              ? current.organizationRole ?? "member"
                              : null,
                          }))
                        }
                      />
                      {form.organizationId && (
                        <div>
                          <Label>Rôle organisation</Label>
                          <select
                            value={form.organizationRole ?? "member"}
                            onChange={(event) =>
                              setForm((current) => ({
                                ...current,
                                organizationRole: event.target.value as OrganizationRole,
                              }))
                            }
                            className="mt-1.5 flex h-10 w-full max-w-xs rounded-md border border-input bg-background px-3 text-sm"
                          >
                            <option value="member">{organizationRoleLabel("member")}</option>
                            <option value="org_admin">
                              {organizationRoleLabel("org_admin")}
                            </option>
                            <option value="billing">{organizationRoleLabel("billing")}</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </>
                ) : (
                  <>
                    <Label>{PERSONAL_EMPLOYER_FIELD_LABEL}</Label>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {PERSONAL_EMPLOYER_FIELD_HINT}
                    </p>
                    <Input
                      className="mt-1.5"
                      value={form.company}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          company: event.target.value,
                          organizationId: null,
                          organizationRole: null,
                        }))
                      }
                      placeholder={PERSONAL_EMPLOYER_FIELD_PLACEHOLDER}
                    />
                  </>
                )}
              </div>
            </div>

            <div>
              <Label>Catégorie</Label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {categoryOptions.map((category) => (
                  <Button
                    key={category.value}
                    size="sm"
                    variant={form.category === category.value ? "default" : "outline"}
                    onClick={() =>
                      setForm((current) => ({
                        ...current,
                        category: category.value,
                        ...(!isInstitutionalSubscriberCategory(category.value)
                          ? { organizationId: null, organizationRole: null }
                          : {}),
                      }))
                    }
                  >
                    {category.label}
                  </Button>
                ))}
              </div>
            </div>

            <div className="flex items-center space-x-3 rounded-xl border border-border bg-secondary/20 p-4">
              <div className="flex-1 space-y-0.5">
                <Label className="cursor-pointer font-bold">
                  {form.isActive ? "Compte actif" : "Compte inactif"}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {form.isActive 
                    ? "L'abonné peut accéder à la plateforme." 
                    : "L'abonné ne pourra plus se connecter."}
                </p>
              </div>
              <Switch
                checked={form.isActive}
                onCheckedChange={(checked) => setForm((curr) => ({ ...curr, isActive: checked }))}
              />
            </div>

            <div className="rounded-xl border border-dashed border-ct-green/25 bg-ct-green/[0.03] p-4 text-sm text-muted-foreground">
              Les dates de debut/fin, le type d'offre et les renouvellements sont geres exclusivement dans l'onglet Abonnements.
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditOpen(false)}>
              Annuler
            </Button>
            <Button className="bg-ct-green text-white hover:bg-ct-green-light" onClick={saveSubscriberInfo}>
              Enregistrer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
