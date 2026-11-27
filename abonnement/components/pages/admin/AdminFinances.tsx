"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { CreditCard, Loader2, Wallet, CheckCircle2, XCircle, Settings2, Plus, Save } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import { getCachedClientIp } from "@/lib/client-ip";
import {
  formatCurrency,
  formatDateTime,
  parseCurrencyAmount,
  type OfferBillingType,
} from "@/lib/data";
import { PAYMENT_METHODS } from "@/lib/payment-providers";

type OfferDraft = {
  id: string;
  isNew?: boolean;
  name: string;
  duration: string;
  durationMonths: string;
  priceNum: string;
  active: boolean;
  description: string;
  billingType: OfferBillingType;
  defaultSeatCount: string;
  pricePerSeat: string;
  maxSeats: string;
};

export default function AdminFinances({ embedded = false }: { embedded?: boolean } = {}) {
  const { settings, offers, persistEntity, refreshData, currentAdmin } = useApp();
  const [form, setForm] = useState({
    paymentOrangeMoneyEnabled: settings.paymentOrangeMoneyEnabled ?? true,
    paymentMtnMomoEnabled: settings.paymentMtnMomoEnabled ?? true,
    paymentCreditCardEnabled: settings.paymentCreditCardEnabled ?? true,
    renewalV2Enabled: settings.renewalV2Enabled ?? false,
    paymentTransactionsEnabled: settings.paymentTransactionsEnabled ?? false,
    paymentWebhooksEnabled: settings.paymentWebhooksEnabled ?? false,
    softExpirationEnabled: settings.softExpirationEnabled ?? false,
    whatsappRemindersEnabled: settings.whatsappRemindersEnabled ?? false,
  });
  const [saving, setSaving] = useState(false);
  const [planSavingId, setPlanSavingId] = useState<string | null>(null);
  const [offerDrafts, setOfferDrafts] = useState<OfferDraft[]>([]);

  useEffect(() => {
    setForm({
      paymentOrangeMoneyEnabled: settings.paymentOrangeMoneyEnabled ?? true,
      paymentMtnMomoEnabled: settings.paymentMtnMomoEnabled ?? true,
      paymentCreditCardEnabled: settings.paymentCreditCardEnabled ?? true,
      renewalV2Enabled: settings.renewalV2Enabled ?? false,
      paymentTransactionsEnabled: settings.paymentTransactionsEnabled ?? false,
      paymentWebhooksEnabled: settings.paymentWebhooksEnabled ?? false,
      softExpirationEnabled: settings.softExpirationEnabled ?? false,
      whatsappRemindersEnabled: settings.whatsappRemindersEnabled ?? false,
    });
  }, [settings]);

  useEffect(() => {
    setOfferDrafts(
      offers
        .slice()
        .sort((left, right) => left.durationMonths - right.durationMonths)
        .map((offer) => ({
          id: String(offer.id),
          name: offer.name,
          duration: offer.duration,
          durationMonths: String(offer.durationMonths || ""),
          priceNum: String(offer.priceNum || parseCurrencyAmount(offer.price) || ""),
          active: offer.active !== false,
          description: offer.description ?? "",
          billingType: offer.billingType ?? "individual",
          defaultSeatCount: String(offer.defaultSeatCount ?? 1),
          pricePerSeat: String(offer.pricePerSeat ?? ""),
          maxSeats: String(offer.maxSeats ?? ""),
        }))
    );
  }, [offers]);

  const enabledCount = useMemo(
    () => PAYMENT_METHODS.filter((method) => form[method.field]).length,
    [form]
  );

  async function toggle(field: keyof typeof form, value: boolean) {
    if (!value && enabledCount <= 1) {
      if (!PAYMENT_METHODS.some((method) => method.field === field)) {
        // Feature flags may all be disabled during rollout.
      } else {
      toast.error("Au moins un mode de paiement doit rester actif.");
      return;
      }
    }
    const next = { ...form, [field]: value };
    const previous = form;
    setForm(next);
    setSaving(true);
    try {
      await persistEntity("settings", "update", { ...settings, ...next });
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
        action: "Mise à jour modes de paiement",
        target: field,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      await refreshData();
      toast.success(value ? "Mode de paiement activé." : "Mode de paiement désactivé.");
    } catch (error) {
      console.error("[finances:toggle]", error);
      setForm(previous);
      toast.error("Erreur lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  function updateOfferDraft(id: string, patch: Partial<OfferDraft>) {
    setOfferDrafts((current) =>
      current.map((draft) => (draft.id === id ? { ...draft, ...patch } : draft))
    );
  }

  function addOfferDraft() {
    const id = `new-${Date.now()}`;
    setOfferDrafts((current) => [
      ...current,
      {
        id,
        isNew: true,
        name: "",
        duration: "",
        durationMonths: "",
        priceNum: "",
        active: true,
        description: "",
        billingType: "individual",
        defaultSeatCount: "1",
        pricePerSeat: "",
        maxSeats: "",
      },
    ]);
  }

  function removeNewOfferDraft(id: string) {
    setOfferDrafts((current) => current.filter((draft) => draft.id !== id));
  }

  async function saveOfferDraft(draft: OfferDraft) {
    const name = draft.name.trim();
    const durationMonths = Number.parseInt(draft.durationMonths, 10);
    const priceNum = parseCurrencyAmount(draft.priceNum);

    if (!name) {
      toast.error("Le nom du plan est obligatoire.");
      return;
    }
    if (!durationMonths || durationMonths < 1) {
      toast.error("La durée du plan doit être d'au moins 1 mois.");
      return;
    }
    if (priceNum <= 0) {
      toast.error("Le prix du plan doit être supérieur à 0 FCFA.");
      return;
    }

    const billingType = draft.billingType;
    const defaultSeatCount = Math.max(
      1,
      Number.parseInt(draft.defaultSeatCount, 10) || 1
    );
    const pricePerSeat = parseCurrencyAmount(draft.pricePerSeat);
    const maxSeatsRaw = Number.parseInt(draft.maxSeats, 10);
    const maxSeats =
      Number.isFinite(maxSeatsRaw) && maxSeatsRaw > 0 ? maxSeatsRaw : undefined;

    const payload = {
      name,
      duration: draft.duration.trim() || `${durationMonths} mois`,
      durationMonths,
      price: formatCurrency(priceNum),
      priceNum,
      active: draft.active,
      description: draft.description.trim(),
      billingType,
      defaultSeatCount,
      ...(pricePerSeat > 0 ? { pricePerSeat } : {}),
      ...(maxSeats ? { maxSeats } : {}),
    };

    setPlanSavingId(draft.id);
    try {
      const saved = await persistEntity(
        "offers",
        draft.isNew ? "create" : "update",
        payload,
        draft.isNew ? undefined : draft.id
      );
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
        action: draft.isNew ? "Création plan abonnement" : "Mise à jour plan abonnement",
        target: `${payload.name} - ${payload.price}`,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      await refreshData();
      toast.success(`Plan "${saved?.name || payload.name}" enregistré à ${payload.price}.`);
    } catch (error) {
      console.error("[finances:saveOfferDraft]", error);
      toast.error("Erreur lors de la sauvegarde du plan.");
    } finally {
      setPlanSavingId(null);
    }
  }

  return (
    <div className={embedded ? "space-y-6" : "space-y-8 max-w-5xl mx-auto"}>
      {!embedded && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-4">
            <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center">
              <Wallet className="h-6 w-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                Finances
              </h1>
              <p className="text-sm text-muted-foreground mt-1">
                Activez ou désactivez les modes de paiement disponibles pour les abonnés.
              </p>
            </div>
          </div>
          {saving && (
            <Badge variant="secondary" className="gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              Enregistrement…
            </Badge>
          )}
        </motion.div>
      )}

      <Card className="border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <CreditCard className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-lg font-bold">Modes de paiement</h2>
              <p className="text-xs text-muted-foreground">
                Les modes désactivés ne s&apos;afficheront pas sur la page d&apos;achat des éditions.
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {PAYMENT_METHODS.map((m) => {
              const enabled = !!form[m.field];
              return (
                <div
                  key={m.key}
                  className={`flex items-center justify-between gap-4 rounded-xl border p-4 transition-colors ${
                    enabled ? "bg-card" : "bg-muted/40"
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <div
                      className="h-12 w-12 rounded-xl bg-white flex items-center justify-center shadow-sm border"
                      style={{ borderColor: enabled ? m.color : undefined }}
                    >
                      <img
                        src={m.logoUri}
                        alt={m.name}
                        className={`h-8 w-8 object-contain ${enabled ? "" : "opacity-40 grayscale"}`}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="font-semibold text-foreground truncate">{m.name}</p>
                        {enabled ? (
                          <Badge className="gap-1 bg-emerald-100 text-emerald-700 hover:bg-emerald-100">
                            <CheckCircle2 className="h-3 w-3" /> Actif
                          </Badge>
                        ) : (
                          <Badge variant="secondary" className="gap-1 text-muted-foreground">
                            <XCircle className="h-3 w-3" /> Désactivé
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">
                        {m.description}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <Button
                      asChild
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 text-muted-foreground hover:text-foreground"
                      title="Configurer et analyser"
                    >
                      <Link href={`/admin/finances/${m.key}`}>
                        <Settings2 className="h-4 w-4" />
                      </Link>
                    </Button>
                    <Switch
                      checked={enabled}
                      disabled={saving}
                      onCheckedChange={(v) => toggle(m.field, v)}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-xs text-muted-foreground mt-6">
            {enabledCount} mode{enabledCount > 1 ? "s" : ""} de paiement actif
            {enabledCount > 1 ? "s" : ""} sur {PAYMENT_METHODS.length}.
          </p>
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardContent className="p-6">
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="flex items-start gap-3">
              <Wallet className="mt-0.5 h-5 w-5 text-primary" />
              <div>
                <h2 className="text-lg font-bold">Plans d'abonnement</h2>
                <p className="text-xs text-muted-foreground">
                  Modifiez ici les prix officiels. Les nouveaux paiements, factures et renouvellements utiliseront automatiquement ces montants.
                </p>
              </div>
            </div>
            <Button type="button" variant="outline" size="sm" className="gap-2" onClick={addOfferDraft}>
              <Plus className="h-4 w-4" />
              Ajouter un plan
            </Button>
          </div>

          <div className="space-y-3">
            {offerDrafts.map((draft) => {
              const previewPrice = formatCurrency(parseCurrencyAmount(draft.priceNum));
              const isSavingPlan = planSavingId === draft.id;
              return (
                <div key={draft.id} className="rounded-2xl border border-border bg-card p-4">
                  <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr_0.8fr_0.8fr_auto]">
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Nom du plan
                      </Label>
                      <Input
                        value={draft.name}
                        onChange={(event) => updateOfferDraft(draft.id, { name: event.target.value })}
                        placeholder="Ex: Abonnement annuel"
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Libellé durée
                      </Label>
                      <Input
                        value={draft.duration}
                        onChange={(event) => updateOfferDraft(draft.id, { duration: event.target.value })}
                        placeholder="Ex: 12 mois"
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Durée (mois)
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={draft.durationMonths}
                        onChange={(event) => updateOfferDraft(draft.id, { durationMonths: event.target.value })}
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Prix FCFA
                      </Label>
                      <Input
                        inputMode="numeric"
                        value={draft.priceNum}
                        onChange={(event) =>
                          updateOfferDraft(draft.id, { priceNum: event.target.value.replace(/[^\d]/g, "") })
                        }
                        placeholder="52500"
                        className="mt-1.5"
                      />
                      <p className="mt-1 text-xs text-muted-foreground">{previewPrice}</p>
                    </div>
                    <div className="flex items-end gap-2">
                      <Button
                        type="button"
                        className="gap-2 bg-ct-green text-white hover:bg-ct-green-light"
                        disabled={isSavingPlan}
                        onClick={() => saveOfferDraft(draft)}
                      >
                        {isSavingPlan ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Enregistrer
                      </Button>
                      {draft.isNew && (
                        <Button type="button" variant="ghost" onClick={() => removeNewOfferDraft(draft.id)}>
                          Annuler
                        </Button>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 md:grid-cols-4">
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Type de facturation
                      </Label>
                      <select
                        value={draft.billingType}
                        onChange={(event) =>
                          updateOfferDraft(draft.id, {
                            billingType: event.target.value as OfferBillingType,
                          })
                        }
                        className="mt-1.5 flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      >
                        <option value="individual">Individuel</option>
                        <option value="organization">Organisation</option>
                        <option value="both">Les deux</option>
                      </select>
                    </div>
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Sièges par défaut
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={draft.defaultSeatCount}
                        onChange={(event) =>
                          updateOfferDraft(draft.id, { defaultSeatCount: event.target.value })
                        }
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Prix / siège (FCFA)
                      </Label>
                      <Input
                        inputMode="numeric"
                        value={draft.pricePerSeat}
                        onChange={(event) =>
                          updateOfferDraft(draft.id, {
                            pricePerSeat: event.target.value.replace(/[^\d]/g, ""),
                          })
                        }
                        placeholder="Optionnel"
                        className="mt-1.5"
                      />
                    </div>
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Sièges max
                      </Label>
                      <Input
                        type="number"
                        min={1}
                        value={draft.maxSeats}
                        onChange={(event) =>
                          updateOfferDraft(draft.id, { maxSeats: event.target.value })
                        }
                        placeholder="Illimité"
                        className="mt-1.5"
                      />
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
                    <div>
                      <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                        Description
                      </Label>
                      <Input
                        value={draft.description}
                        onChange={(event) => updateOfferDraft(draft.id, { description: event.target.value })}
                        placeholder="Description visible par l'abonné"
                        className="mt-1.5"
                      />
                    </div>
                    <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-secondary/20 px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">Plan actif</p>
                        <p className="text-xs text-muted-foreground">
                          {draft.active ? "Visible côté abonné" : "Masqué côté abonné"}
                        </p>
                      </div>
                      <Switch
                        checked={draft.active}
                        onCheckedChange={(active) => updateOfferDraft(draft.id, { active })}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {offerDrafts.length === 0 && (
            <div className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
              Aucun plan configuré. Ajoutez au moins un plan d'abonnement.
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-none shadow-sm">
        <CardContent className="p-6">
          <div className="flex items-center gap-3 mb-6">
            <Settings2 className="h-5 w-5 text-primary" />
            <div>
              <h2 className="text-lg font-bold">Réabonnement Premium</h2>
              <p className="text-xs text-muted-foreground">
                Activation progressive du nouveau parcours transactionnel et des relances avancées.
              </p>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {[
              ["renewalV2Enabled", "Nouveau parcours réabonnement"],
              ["paymentTransactionsEnabled", "Transactions paiement réelles"],
              ["paymentWebhooksEnabled", "Webhooks fournisseur"],
              ["softExpirationEnabled", "Expiration souple"],
              ["whatsappRemindersEnabled", "Relances WhatsApp"],
            ].map(([field, label]) => (
              <div key={field} className="flex items-center justify-between gap-4 rounded-xl border p-4">
                <div>
                  <p className="font-semibold text-foreground">{label}</p>
                  <p className="text-xs text-muted-foreground">
                    {form[field as keyof typeof form] ? "Activé" : "Désactivé"}
                  </p>
                </div>
                <Switch
                  checked={!!form[field as keyof typeof form]}
                  disabled={saving}
                  onCheckedChange={(value) => toggle(field as keyof typeof form, value)}
                />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
