"use client";

import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import {
  Bell,
  Send,
  Users,
  Search,
  CheckCheck,
  X,
  Info,
  CheckCircle2,
  AlertTriangle,
  Eye,
  History,
  Sparkles,
  RotateCcw,
} from "lucide-react";
import { toast } from "sonner";

import { getCachedClientIp } from "@/lib/client-ip";
import { sendSubscriberNotificationRequest } from "@/lib/welcome-email";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useApp } from "@/contexts/AppContext";
import { cn } from "@/lib/utils";
import {
  formatDateTime,
  getAudienceLabel,
  getAudienceRecipients,
  type AudienceFilter,
} from "@/lib/data";

type NotificationKind = "info" | "success" | "warning";

const AUDIENCE_OPTIONS: AudienceFilter[] = [
  "all",
  "active",
  "expired",
  "personal",
  "institutional",
  "manual",
];

const AUDIENCE_DESCRIPTIONS: Record<AudienceFilter, string> = {
  all: "Tous les abonnés enregistrés",
  active: "Abonnements en cours de validité",
  expired: "Abonnements arrivés à échéance",
  personal: "Comptes individuels",
  institutional: "Entreprises, institutions, organisations",
  manual: "Choisir les abonnés un par un",
};

const KIND_OPTIONS: Array<{
  value: NotificationKind;
  label: string;
  description: string;
  icon: typeof Info;
  accent: string;
  preview: string;
}> = [
  {
    value: "info",
    label: "Information",
    description: "Annonce générale, nouveauté",
    icon: Info,
    accent: "sky",
    preview: "border-sky-200 bg-sky-50 text-sky-700",
  },
  {
    value: "success",
    label: "Succès",
    description: "Confirmation, action validée",
    icon: CheckCircle2,
    accent: "emerald",
    preview: "border-emerald-200 bg-emerald-50 text-emerald-700",
  },
  {
    value: "warning",
    label: "Alerte",
    description: "Avertissement, action requise",
    icon: AlertTriangle,
    accent: "amber",
    preview: "border-amber-200 bg-amber-50 text-amber-700",
  },
];

const TITLE_MAX = 80;
const MESSAGE_MAX = 400;

function Section({
  step,
  title,
  subtitle,
  icon: Icon,
  children,
}: {
  step: string;
  title: string;
  subtitle?: string;
  icon: typeof Bell;
  children: React.ReactNode;
}) {
  return (
    <Card className="overflow-hidden border-border/60">
      <CardContent className="p-5 sm:p-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ct-green/10 text-ct-green">
            <Icon className="h-4 w-4" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                {step}
              </span>
              <span className="h-1 w-1 rounded-full bg-border" />
              <h3 className="text-sm font-bold text-foreground">{title}</h3>
            </div>
            {subtitle ? (
              <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
            ) : null}
          </div>
        </div>
        <div className="space-y-4">{children}</div>
      </CardContent>
    </Card>
  );
}

export default function AdminNotifications() {
  const {
    subscribers,
    notificationBatches,
    currentAdmin,
    persistEntity,
    refreshData,
  } = useApp();

  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [kind, setKind] = useState<NotificationKind>("info");
  const [audience, setAudience] = useState<AudienceFilter>("all");
  const [manualSelection, setManualSelection] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [sending, setSending] = useState(false);

  // Compteurs par audience (en temps réel)
  const audienceCounts = useMemo(() => {
    const result: Record<AudienceFilter, number> = {
      all: 0,
      active: 0,
      expired: 0,
      personal: 0,
      institutional: 0,
      manual: manualSelection.length,
    };
    for (const option of AUDIENCE_OPTIONS) {
      if (option === "manual") continue;
      result[option] = getAudienceRecipients(subscribers, option, []).length;
    }
    return result;
  }, [subscribers, manualSelection.length]);

  const selectedRecipients = useMemo(
    () => getAudienceRecipients(subscribers, audience, manualSelection),
    [audience, manualSelection, subscribers]
  );

  // Filtrage de la liste manuelle
  const filteredSubscribers = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return subscribers;
    return subscribers.filter((subscriber) => {
      const haystack = `${subscriber.name ?? ""} ${subscriber.email ?? ""}`.toLowerCase();
      return haystack.includes(term);
    });
  }, [subscribers, search]);

  function toggleManualRecipient(subscriberId: string) {
    setManualSelection((previous) =>
      previous.includes(subscriberId)
        ? previous.filter((entry) => entry !== subscriberId)
        : [...previous, subscriberId]
    );
  }

  function selectAllVisible() {
    const visibleIds = filteredSubscribers.map((entry) => entry.id);
    setManualSelection((previous) => Array.from(new Set([...previous, ...visibleIds])));
  }

  function clearManual() {
    setManualSelection([]);
  }

  function resetForm() {
    setTitle("");
    setMessage("");
    setKind("info");
    setAudience("all");
    setManualSelection([]);
    setSearch("");
  }

  const canSend =
    title.trim().length > 0 &&
    message.trim().length > 0 &&
    selectedRecipients.length > 0 &&
    !sending;

  async function sendNotification() {
    if (!title.trim() || !message.trim()) {
      toast.error("Renseignez un titre et un message avant l'envoi.");
      return;
    }
    if (selectedRecipients.length === 0) {
      toast.error("Aucun destinataire ne correspond à cette sélection.");
      return;
    }

    setSending(true);
    const sentAt = formatDateTime(new Date());

    try {
      await Promise.all(
        selectedRecipients.map((subscriber) =>
          persistEntity("notifications", "create", {
            subscriberId: subscriber.id,
            title: title.trim(),
            message: message.trim(),
            notificationType: kind,
            date: sentAt,
            read: false,
          })
        )
      );

      try {
        await persistEntity("notificationBatches", "create", {
          title: title.trim(),
          message: message.trim(),
          audience,
          recipients: selectedRecipients.length,
          date: sentAt,
        });
      } catch (batchError) {
        console.error("[sendNotification] Batch creation failed:", batchError);
      }

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
        action: "Envoi notification",
        target: `${title.trim()} (${selectedRecipients.length} destinataires)`,
        date: sentAt,
        ip: clientIp,
      });

      // Envoi d'emails en arrière-plan (non bloquant)
      Promise.all(
        selectedRecipients.map(async (subscriber) => {
          if (!subscriber.email || !subscriber.name) return;
          try {
            await sendSubscriberNotificationRequest({
              to: subscriber.email.trim(),
              subscriberName: subscriber.name.trim(),
              subject: title.trim(),
              body: message.trim(),
              context: { platformName: "Cameroon Tribune" },
            });
          } catch (emailError) {
            console.warn(
              `[sendNotification] Échec envoi email à ${subscriber.email}:`,
              emailError
            );
          }
        })
      ).catch((error) => {
        console.warn("[sendNotification] Envoi emails échoué:", error);
      });

      await refreshData();
      resetForm();
      toast.success(
        `Notification envoyée à ${selectedRecipients.length} abonné${selectedRecipients.length > 1 ? "s" : ""}.`
      );
    } catch (error) {
      console.error("[sendNotification]", error);
      toast.error("Erreur lors de l'envoi de la notification.");
    } finally {
      setSending(false);
    }
  }

  const selectedKind = KIND_OPTIONS.find((option) => option.value === kind) ?? KIND_OPTIONS[0];
  const PreviewIcon = selectedKind.icon;

  const recentBatches = useMemo(
    () => notificationBatches.slice().reverse().slice(0, 8),
    [notificationBatches]
  );

  return (
    <div className="space-y-6 pb-12">
      {/* En-tête */}
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
      >
        <div>
          <h1 className="flex items-center gap-2 text-xl font-bold text-foreground sm:text-2xl">
            <Bell className="h-5 w-5 text-ct-green" />
            Notifications
          </h1>
          <p className="text-sm text-muted-foreground">
            Composez et diffusez un message ciblé à vos abonnés (in-app + email).
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Colonne formulaire */}
        <div className="space-y-5 lg:col-span-2">
          {/* SECTION 01 — Contenu */}
          <Section
            step="01"
            title="Contenu du message"
            subtitle="Type de notification, titre et corps du message."
            icon={Sparkles}
          >
            <div>
              <Label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                Type
              </Label>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {KIND_OPTIONS.map((option) => {
                  const OptionIcon = option.icon;
                  const active = kind === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setKind(option.value)}
                      className={cn(
                        "group flex items-start gap-3 rounded-xl border p-3 text-left transition",
                        active
                          ? "border-ct-green bg-ct-green/5 ring-2 ring-ct-green/20"
                          : "border-border hover:border-ct-green/40 hover:bg-muted/40"
                      )}
                    >
                      <div
                        className={cn(
                          "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                          option.preview
                        )}
                      >
                        <OptionIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-foreground">
                          {option.label}
                        </div>
                        <div className="text-[11px] leading-tight text-muted-foreground">
                          {option.description}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <Label htmlFor="notif-title">Titre</Label>
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    title.length > TITLE_MAX
                      ? "text-rose-500"
                      : "text-muted-foreground"
                  )}
                >
                  {title.length}/{TITLE_MAX}
                </span>
              </div>
              <Input
                id="notif-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Ex. Mise à jour de votre abonnement"
                maxLength={TITLE_MAX + 20}
                className="h-10"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <Label htmlFor="notif-message">Message</Label>
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    message.length > MESSAGE_MAX
                      ? "text-rose-500"
                      : "text-muted-foreground"
                  )}
                >
                  {message.length}/{MESSAGE_MAX}
                </span>
              </div>
              <Textarea
                id="notif-message"
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                placeholder="Rédigez ici le contenu qui sera reçu en notification et par email…"
                maxLength={MESSAGE_MAX + 50}
                className="min-h-32 resize-none"
              />
            </div>
          </Section>

          {/* SECTION 02 — Audience */}
          <Section
            step="02"
            title="Audience"
            subtitle="Choisissez à qui adresser cette notification."
            icon={Users}
          >
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AUDIENCE_OPTIONS.map((option) => {
                const active = audience === option;
                const count = audienceCounts[option] ?? 0;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setAudience(option)}
                    className={cn(
                      "flex items-center justify-between gap-3 rounded-xl border p-3 text-left transition",
                      active
                        ? "border-ct-green bg-ct-green/5 ring-2 ring-ct-green/20"
                        : "border-border hover:border-ct-green/40 hover:bg-muted/40"
                    )}
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground">
                        {getAudienceLabel(option)}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {AUDIENCE_DESCRIPTIONS[option]}
                      </div>
                    </div>
                    <span
                      className={cn(
                        "shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                        active
                          ? "bg-ct-green text-white"
                          : "bg-secondary text-foreground"
                      )}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </Section>

          {/* SECTION 03 — Destinataires manuels */}
          {audience === "manual" && (
            <Section
              step="03"
              title="Sélection des destinataires"
              subtitle="Recherchez et cochez les abonnés ciblés."
              icon={CheckCheck}
            >
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    placeholder="Rechercher par nom ou email…"
                    className="h-10 pl-9"
                  />
                </div>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={selectAllVisible}
                    disabled={filteredSubscribers.length === 0}
                    className="gap-1.5"
                  >
                    <CheckCheck className="h-3.5 w-3.5" />
                    Tout cocher
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={clearManual}
                    disabled={manualSelection.length === 0}
                    className="gap-1.5"
                  >
                    <X className="h-3.5 w-3.5" />
                    Vider
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/30">
                <div className="flex items-center justify-between border-b border-border px-3 py-2 text-[11px] text-muted-foreground">
                  <span>
                    {filteredSubscribers.length} abonné
                    {filteredSubscribers.length > 1 ? "s" : ""} affiché
                    {filteredSubscribers.length > 1 ? "s" : ""}
                  </span>
                  <span className="font-semibold text-ct-green">
                    {manualSelection.length} sélectionné
                    {manualSelection.length > 1 ? "s" : ""}
                  </span>
                </div>
                <ScrollArea className="h-72">
                  <div className="divide-y divide-border">
                    {filteredSubscribers.length === 0 ? (
                      <div className="px-4 py-10 text-center text-sm text-muted-foreground">
                        Aucun abonné ne correspond à votre recherche.
                      </div>
                    ) : (
                      filteredSubscribers.map((subscriber) => {
                        const checked = manualSelection.includes(subscriber.id);
                        return (
                          <label
                            key={subscriber.id}
                            className={cn(
                              "flex cursor-pointer items-center gap-3 px-3 py-2.5 transition hover:bg-background/60",
                              checked && "bg-ct-green/5"
                            )}
                          >
                            <Checkbox
                              checked={checked}
                              onCheckedChange={() => toggleManualRecipient(subscriber.id)}
                            />
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ct-green/10 text-xs font-bold uppercase text-ct-green">
                              {(subscriber.name ?? "?").slice(0, 2)}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold text-foreground">
                                {subscriber.name}
                              </div>
                              <div className="truncate text-[11px] text-muted-foreground">
                                {subscriber.email}
                              </div>
                            </div>
                            <span
                              className={cn(
                                "shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold",
                                subscriber.status === "actif"
                                  ? "border border-emerald-200 bg-emerald-50 text-emerald-700"
                                  : subscriber.status === "expiré"
                                    ? "border border-rose-200 bg-rose-50 text-rose-700"
                                    : "border border-border bg-secondary text-muted-foreground"
                              )}
                            >
                              {subscriber.status}
                            </span>
                          </label>
                        );
                      })
                    )}
                  </div>
                </ScrollArea>
              </div>
            </Section>
          )}
        </div>

        {/* Colonne aperçu + envoi (sticky) */}
        <div className="lg:col-span-1">
          <div className="space-y-4 lg:sticky lg:top-20">
            {/* Aperçu */}
            <Card className="overflow-hidden border-border/60">
              <CardContent className="p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">
                  <Eye className="h-3.5 w-3.5" />
                  Aperçu
                </div>
                <div
                  className={cn(
                    "rounded-xl border p-3",
                    selectedKind.preview.replace("text-", "border-").split(" ")[0],
                    "bg-background"
                  )}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={cn(
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border",
                        selectedKind.preview
                      )}
                    >
                      <PreviewIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-bold text-foreground">
                        {title.trim() || "Titre de la notification"}
                      </div>
                      <div className="mt-1 line-clamp-4 whitespace-pre-wrap text-xs text-muted-foreground">
                        {message.trim() ||
                          "Le contenu de votre notification apparaîtra ici en temps réel."}
                      </div>
                      <div className="mt-2 text-[10px] text-muted-foreground">
                        À l'instant • Cameroon Tribune
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Récap + actions */}
            <Card className="overflow-hidden border-border/60">
              <CardContent className="p-5 space-y-4">
                <div>
                  <div className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                    Récapitulatif
                  </div>
                  <div className="mt-3 space-y-2 text-sm">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Audience</span>
                      <span className="font-semibold text-foreground">
                        {getAudienceLabel(audience)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Destinataires</span>
                      <span className="rounded-full bg-ct-green/10 px-2 py-0.5 text-sm font-bold text-ct-green tabular-nums">
                        {selectedRecipients.length}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Canaux</span>
                      <span className="text-xs font-medium text-foreground">
                        In-app · Email
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2 pt-2">
                  <Button
                    onClick={sendNotification}
                    disabled={!canSend}
                    className="w-full gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light disabled:opacity-60"
                  >
                    <Send className="h-4 w-4" />
                    {sending
                      ? "Envoi en cours…"
                      : `Envoyer (${selectedRecipients.length})`}
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={resetForm}
                    disabled={sending}
                    className="w-full gap-2"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Réinitialiser
                  </Button>
                </div>

                {!canSend && !sending ? (
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    Complétez le titre, le message et choisissez au moins un destinataire pour activer l'envoi.
                  </p>
                ) : null}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Historique */}
      <Card className="border-border/60">
        <CardContent className="p-0">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-foreground">
              <History className="h-4 w-4 text-ct-green" />
              Notifications envoyées récemment
            </h3>
            <span className="text-[11px] text-muted-foreground">
              {notificationBatches.length} au total
            </span>
          </div>
          <div className="divide-y divide-border">
            {recentBatches.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-muted-foreground">
                Aucune notification envoyée pour le moment.
              </div>
            ) : (
              recentBatches.map((batch) => (
                <div
                  key={batch.id}
                  className="flex items-center gap-4 px-5 py-3.5 transition hover:bg-muted/30"
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ct-green/10">
                    <Bell className="h-4 w-4 text-ct-green" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-foreground">
                      {batch.title}
                    </div>
                    <div className="mt-0.5 flex items-center gap-3 text-[11px] text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="h-3 w-3" />
                        {batch.recipients}
                      </span>
                      <span>{batch.date}</span>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-border bg-secondary/40 px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                    {getAudienceLabel(batch.audience)}
                  </span>
                </div>
              ))
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
