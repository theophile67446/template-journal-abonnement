import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, EmptyState, Input, Screen, SectionTitle, StatCard } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { addMonthsToDate, badgeTone, formatDateTime, formatFrDate, normalizeSearch, parseFrDate } from "@/lib/helpers";
import type { SubscriptionStatus } from "@/lib/types";

type OfferMode = "standard" | "custom";
type CustomDurationUnit = "jours" | "semaines" | "mois";

type SubForm = {
  id: string;
  subscriberId: string;
  offerMode: OfferMode;
  offerId: string;
  startDate: string;
  status: SubscriptionStatus;
  paymentMethod: string;
  customAudience: string;
  customDurationValue: number;
  customDurationUnit: CustomDurationUnit;
  customAmount: number;
};

const EMPTY_FORM: SubForm = {
  id: "",
  subscriberId: "",
  offerMode: "standard",
  offerId: "",
  startDate: "",
  status: "actif",
  paymentMethod: "Virement",
  customAudience: "Découverte",
  customDurationValue: 15,
  customDurationUnit: "jours",
  customAmount: 0,
};

const STATUS_OPTS = [
  { value: "", label: "Tous les statuts" },
  { value: "actif", label: "Actif" },
  { value: "expiré", label: "Expiré" },
  { value: "suspendu", label: "Suspendu" },
  { value: "en_attente", label: "En attente" },
];

const CATEGORY_LABELS: Record<string, string> = {
  personnel: "Personnel",
  institution: "Institution",
  entreprise: "Entreprise",
  diaspora: "Diaspora",
  organisation_internationale: "Org. internationale",
};

const PAYMENT_METHODS = ["Virement", "Mobile Money", "Carte bancaire", "Espèces", "Autre"];

function addFlexibleDuration(startDate: string, value: number, unit: CustomDurationUnit): string {
  if (unit === "mois") return addMonthsToDate(startDate, value);
  const d = parseFrDate(startDate);
  d.setDate(d.getDate() + (unit === "semaines" ? value * 7 : value));
  return formatFrDate(d);
}

function getCustomDurationLabel(v: number, u: CustomDurationUnit) {
  if (v <= 1) return u === "jours" ? "1 jour" : u === "semaines" ? "1 semaine" : "1 mois";
  return `${v} ${u}`;
}

function buildCustomOfferName(audience: string, v: number, u: CustomDurationUnit) {
  return `${audience} · ${getCustomDurationLabel(v, u)}`;
}

function parseCustomSubscription(offerName: string, amount: string) {
  const parts = offerName.split("·").map((s) => s.trim());
  const audience = parts[0] || "Découverte";
  const durationPart = parts[1] || "15 jours";
  const match = durationPart.match(/(\d+)\s+(jour|jours|semaine|semaines|mois)/i);
  const value = match ? Number(match[1]) : 15;
  const unitToken = match?.[2]?.toLowerCase();
  const unit: CustomDurationUnit = unitToken === "semaine" || unitToken === "semaines" ? "semaines" : unitToken === "mois" ? "mois" : "jours";
  return { audience, value, unit, amount: Number(amount.replace(/[^\d]/g, "")) || 0 };
}

export default function AdminSubscriptionsScreen() {
  const { subscriptions, subscribers, offers, persistEntity, refreshData } = useApp();
  useRefreshOnFocus();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [offerModeFilter, setOfferModeFilter] = useState("");
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [view, setView] = useState<"list" | "form" | "detail">("list");
  const [form, setForm] = useState<SubForm>(EMPTY_FORM);
  const [subscriberSearch, setSubscriberSearch] = useState("");
  const [selectedDetailId, setSelectedDetailId] = useState<string | null>(null);

  const subscriberCategories = useMemo(
    () => Array.from(new Set(subscribers.map((s) => s.category))).sort(),
    [subscribers],
  );

  /* ─── stats ─── */
  const activeCount = subscriptions.filter((s) => s.status === "actif").length;
  const expiredCount = subscriptions.filter((s) => s.status === "expiré").length;
  const suspendedCount = subscriptions.filter((s) => s.status === "suspendu").length;

  /* ─── subscriber picker (searchable) ─── */
  const filteredSubscribers = useMemo(() =>
    subscribers.filter((s) =>
      !subscriberSearch || normalizeSearch(`${s.name} ${s.email}`).includes(normalizeSearch(subscriberSearch)),
    ),
    [subscribers, subscriberSearch],
  );

  const results = useMemo(() =>
    subscriptions
      .filter((s) => !statusFilter || s.status === statusFilter)
      .filter((s) => {
        if (!categoryFilter) return true;
        const sub = subscribers.find((x) => x.id === s.subscriberId);
        return sub?.category === categoryFilter;
      })
      .filter((s) => {
        if (!offerModeFilter) return true;
        return offerModeFilter === "custom" ? s.offerId === "" || s.offerId === "0" : s.offerId !== "" && s.offerId !== "0";
      })
      .filter((s) =>
        !query || normalizeSearch(`${s.subscriberName} ${s.offer} ${s.status} ${s.paymentMethod}`).includes(normalizeSearch(query)),
      ),
    [query, statusFilter, categoryFilter, offerModeFilter, subscriptions, subscribers],
  );

  const selectedDetail = subscriptions.find((s) => s.id === selectedDetailId);
  const selectedDetailSub = selectedDetail ? subscribers.find((s) => s.id === selectedDetail.subscriberId) : null;

  function resetForm() {
    setForm({ ...EMPTY_FORM, startDate: formatFrDate(new Date()), offerId: offers[0]?.id ?? "" });
    setSubscriberSearch("");
  }

  function openCreateForm() { resetForm(); setView("form"); }

  function openEditForm(sub: typeof subscriptions[0]) {
    const isCustom = !sub.offerId || sub.offerId === "0";
    const customData = isCustom ? parseCustomSubscription(sub.offer, sub.amount) : null;
    setForm({
      id: sub.id,
      subscriberId: sub.subscriberId,
      offerMode: isCustom ? "custom" : "standard",
      offerId: isCustom ? (offers[0]?.id ?? "") : sub.offerId,
      startDate: sub.startDate,
      status: sub.status,
      paymentMethod: sub.paymentMethod,
      customAudience: customData?.audience ?? "Découverte",
      customDurationValue: customData?.value ?? 15,
      customDurationUnit: customData?.unit ?? "jours",
      customAmount: customData?.amount ?? 0,
    });
    setSubscriberSearch("");
    setView("form");
  }

  function renewSubscription(sub: typeof subscriptions[0]) {
    const isCustom = !sub.offerId || sub.offerId === "0";
    const customData = isCustom ? parseCustomSubscription(sub.offer, sub.amount) : null;
    setForm({
      id: "",
      subscriberId: sub.subscriberId,
      offerMode: isCustom ? "custom" : "standard",
      offerId: isCustom ? (offers[0]?.id ?? "") : sub.offerId,
      startDate: formatFrDate(new Date()),
      status: "actif",
      paymentMethod: sub.paymentMethod,
      customAudience: customData?.audience ?? "Découverte",
      customDurationValue: customData?.value ?? 15,
      customDurationUnit: customData?.unit ?? "jours",
      customAmount: customData?.amount ?? 0,
    });
    setSubscriberSearch("");
    setView("form");
  }

  function openDetail(id: string) { setSelectedDetailId(id); setView("detail"); }

  async function saveSubscription() {
    const subscriber = subscribers.find((s) => s.id === form.subscriberId);
    const standardOffer = offers.find((o) => o.id === form.offerId);

    if (!subscriber || !form.startDate.trim()) {
      Alert.alert("Erreur", "Choisissez un abonné et une date de début.");
      return;
    }

    const isCustom = form.offerMode === "custom";
    if (!isCustom && !standardOffer) {
      Alert.alert("Erreur", "Choisissez une offre valide.");
      return;
    }
    if (isCustom && form.customDurationValue < 1) {
      Alert.alert("Erreur", "La période personnalisée doit être supérieure à zéro.");
      return;
    }

    const endDate = isCustom
      ? addFlexibleDuration(form.startDate, form.customDurationValue, form.customDurationUnit)
      : addMonthsToDate(form.startDate, standardOffer!.durationMonths);
    const offerName = isCustom
      ? buildCustomOfferName(form.customAudience, form.customDurationValue, form.customDurationUnit)
      : standardOffer!.name;
    const amount = isCustom ? `${form.customAmount} FCFA` : standardOffer!.price;

    const payload = {
      subscriberId: subscriber.id,
      subscriberName: subscriber.name,
      offerId: isCustom ? "" : standardOffer!.id,
      offer: offerName,
      startDate: form.startDate,
      endDate,
      status: form.status,
      amount,
      paymentMethod: form.paymentMethod,
    };

    try {
      if (form.id) {
        await persistEntity("subscriptions", "update", payload, form.id);
      } else {
        await persistEntity("subscriptions", "create", payload);
      }
      await refreshData().catch(() => null);
      resetForm();
      setView("list");
      Alert.alert("Succès", form.id ? "Abonnement mis à jour." : "Abonnement créé.");
    } catch { /* persistEntity shows alert */ }
  }

  /* ═══════ DETAIL VIEW ═══════ */
  if (view === "detail" && selectedDetail) {
    const isCustom = !selectedDetail.offerId || selectedDetail.offerId === "0";
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title="Détail abonnement" back />
        <Screen>
          <Pressable onPress={() => { setView("list"); setSelectedDetailId(null); }} style={s.backLink}>
            <Ionicons name="chevron-back" size={16} color={Colors.primary} />
            <Text style={s.backLinkText}>Retour à la liste</Text>
          </Pressable>

          <Card>
            <View style={s.detailHeader}>
              <View style={{ flex: 1 }}>
                <Text style={s.detailTitle}>{selectedDetail.subscriberName}</Text>
                {selectedDetailSub && <Text style={s.detailSubtitle}>{selectedDetailSub.email}</Text>}
              </View>
              <Badge label={selectedDetail.status} tone={badgeTone(selectedDetail.status) as any} />
            </View>

            <View style={s.detailGrid}>
              <View style={s.detailItem}>
                <Text style={s.detailLabel}>Offre</Text>
                <Text style={s.detailValue}>{selectedDetail.offer}</Text>
              </View>
              <View style={s.detailItem}>
                <Text style={s.detailLabel}>Type</Text>
                <Text style={s.detailValue}>{isCustom ? "Personnalisé" : "Standard"}</Text>
              </View>
              <View style={s.detailItem}>
                <Text style={s.detailLabel}>Date de début</Text>
                <Text style={s.detailValue}>{selectedDetail.startDate}</Text>
              </View>
              <View style={s.detailItem}>
                <Text style={s.detailLabel}>Date de fin</Text>
                <Text style={s.detailValue}>{selectedDetail.endDate}</Text>
              </View>
              <View style={s.detailItem}>
                <Text style={s.detailLabel}>Montant</Text>
                <Text style={s.detailValue}>{selectedDetail.amount}</Text>
              </View>
              <View style={s.detailItem}>
                <Text style={s.detailLabel}>Paiement</Text>
                <Text style={s.detailValue}>{selectedDetail.paymentMethod || "—"}</Text>
              </View>
            </View>
          </Card>

          <View style={s.detailActions}>
            <Button label="Modifier" variant="secondary" onPress={() => openEditForm(selectedDetail)} />
            <Button label="Renouveler" onPress={() => renewSubscription(selectedDetail)} />
          </View>
        </Screen>
      </View>
    );
  }

  /* ═══════ CREATE / EDIT FORM ═══════ */
  if (view === "form") {
    const selectedSubscriber = subscribers.find((s) => s.id === form.subscriberId);
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title={form.id ? "Modifier l'abonnement" : "Nouvel abonnement"} back />
        <Screen>
          <Pressable onPress={() => { resetForm(); setView("list"); }} style={s.backLink}>
            <Ionicons name="chevron-back" size={16} color={Colors.primary} />
            <Text style={s.backLinkText}>Annuler</Text>
          </Pressable>

          <Card>
            <Text style={s.formTitle}>{form.id ? "Modifier l'abonnement" : "Créer un abonnement"}</Text>

            {/* Searchable subscriber selector */}
            <Text style={s.fieldLabel}>ABONNÉ</Text>
            {selectedSubscriber ? (
              <View style={s.selectedSub}>
                <View style={{ flex: 1 }}>
                  <Text style={s.selectedSubName}>{selectedSubscriber.name}</Text>
                  <Text style={s.selectedSubEmail}>{selectedSubscriber.email}</Text>
                </View>
                {!form.id && (
                  <Pressable onPress={() => setForm((f) => ({ ...f, subscriberId: "" }))}>
                    <Ionicons name="close-circle" size={20} color={Colors.textMuted} />
                  </Pressable>
                )}
              </View>
            ) : (
              <>
                <Input
                  value={subscriberSearch}
                  onChangeText={setSubscriberSearch}
                  placeholder="Rechercher un abonné..."
                />
                <View style={s.subPickerList}>
                  {filteredSubscribers.slice(0, 15).map((sub) => (
                    <Pressable
                      key={sub.id}
                      style={s.subPickerItem}
                      onPress={() => { setForm((f) => ({ ...f, subscriberId: sub.id })); setSubscriberSearch(""); }}
                    >
                      <Text style={s.subPickerName} numberOfLines={1}>{sub.name}</Text>
                      <Text style={s.subPickerEmail} numberOfLines={1}>{sub.email}</Text>
                    </Pressable>
                  ))}
                  {filteredSubscribers.length > 15 && (
                    <Text style={s.subPickerMore}>+{filteredSubscribers.length - 15} abonné(s)…</Text>
                  )}
                </View>
              </>
            )}

            {/* Offer mode */}
            <Text style={s.fieldLabel}>TYPE D'ABONNEMENT</Text>
            <View style={s.modeRow}>
              <Pressable style={[s.modeCard, form.offerMode === "standard" && s.modeCardActive]} onPress={() => setForm((f) => ({ ...f, offerMode: "standard" }))}>
                <Text style={s.modeTitle}>Offre standard</Text>
                <Text style={s.modeDesc}>Formules 6 mois ou 12 mois</Text>
              </Pressable>
              <Pressable style={[s.modeCard, form.offerMode === "custom" && s.modeCardActive]} onPress={() => setForm((f) => ({ ...f, offerMode: "custom" }))}>
                <Text style={s.modeTitle}>Accès personnalisé</Text>
                <Text style={s.modeDesc}>Test, découverte, période libre</Text>
              </Pressable>
            </View>

            {form.offerMode === "standard" ? (
              <>
                <Text style={s.fieldLabel}>OFFRE</Text>
                <View style={s.chips}>
                  {offers.map((offer) => (
                    <Pressable key={offer.id} style={[s.chip, form.offerId === offer.id && s.chipActive]} onPress={() => setForm((f) => ({ ...f, offerId: offer.id }))}>
                      <Text style={[s.chipText, form.offerId === offer.id && s.chipTextActive]}>{offer.name} — {offer.price}</Text>
                    </Pressable>
                  ))}
                </View>
              </>
            ) : (
              <>
                <Text style={s.fieldLabel}>CONTEXTE</Text>
                <View style={s.chips}>
                  {["Découverte", "Test", "Invitation", "Accès temporaire"].map((ctx) => (
                    <Pressable key={ctx} style={[s.chip, form.customAudience === ctx && s.chipActive]} onPress={() => setForm((f) => ({ ...f, customAudience: ctx }))}>
                      <Text style={[s.chipText, form.customAudience === ctx && s.chipTextActive]}>{ctx}</Text>
                    </Pressable>
                  ))}
                </View>
                <View style={s.customRow}>
                  <Input label="Durée" value={String(form.customDurationValue)} onChangeText={(v) => setForm((f) => ({ ...f, customDurationValue: parseInt(v) || 0 }))} style={{ flex: 1 }} keyboardType="numeric" />
                  <View style={[s.chips, { flex: 1, marginTop: 18 }]}>
                    {(["jours", "semaines", "mois"] as CustomDurationUnit[]).map((u) => (
                      <Pressable key={u} style={[s.chip, form.customDurationUnit === u && s.chipActive]} onPress={() => setForm((f) => ({ ...f, customDurationUnit: u }))}>
                        <Text style={[s.chipText, form.customDurationUnit === u && s.chipTextActive]}>{u}</Text>
                      </Pressable>
                    ))}
                  </View>
                </View>
                <Input label="Montant (FCFA)" value={form.customAmount > 0 ? String(form.customAmount) : ""} onChangeText={(v) => setForm((f) => ({ ...f, customAmount: parseInt(v) || 0 }))} placeholder="0" keyboardType="numeric" />
              </>
            )}

            <Input label="Date de début" value={form.startDate} onChangeText={(v) => setForm((f) => ({ ...f, startDate: v }))} placeholder="JJ/MM/AAAA" />

            {/* Status selector */}
            <Text style={s.fieldLabel}>STATUT</Text>
            <View style={s.chips}>
              {(["actif", "expiré", "suspendu", "en_attente"] as SubscriptionStatus[]).map((st) => (
                <Pressable key={st} style={[s.chip, form.status === st && s.chipActive]} onPress={() => setForm((f) => ({ ...f, status: st }))}>
                  <Text style={[s.chipText, form.status === st && s.chipTextActive]}>{st.charAt(0).toUpperCase() + st.slice(1).replace("_", " ")}</Text>
                </Pressable>
              ))}
            </View>

            {/* Payment method */}
            <Text style={s.fieldLabel}>MODE DE PAIEMENT</Text>
            <View style={s.chips}>
              {PAYMENT_METHODS.map((pm) => (
                <Pressable key={pm} style={[s.chip, form.paymentMethod === pm && s.chipActive]} onPress={() => setForm((f) => ({ ...f, paymentMethod: pm }))}>
                  <Text style={[s.chipText, form.paymentMethod === pm && s.chipTextActive]}>{pm}</Text>
                </Pressable>
              ))}
            </View>

            {/* Preview */}
            {form.subscriberId && form.startDate && (
              <Card style={{ backgroundColor: Colors.surfaceMuted, borderColor: Colors.primary + "30" }}>
                <Text style={s.previewTitle}>Aperçu</Text>
                <Text style={s.previewLine}>Type : {form.offerMode === "standard" ? "Standard" : "Personnalisé"}</Text>
                <Text style={s.previewLine}>
                  Offre : {form.offerMode === "standard"
                    ? (offers.find((o) => o.id === form.offerId)?.name || "—")
                    : buildCustomOfferName(form.customAudience, form.customDurationValue, form.customDurationUnit)}
                </Text>
                <Text style={s.previewLine}>
                  Montant : {form.offerMode === "standard" ? (offers.find((o) => o.id === form.offerId)?.price || "—") : `${form.customAmount} FCFA`}
                </Text>
                <Text style={s.previewLine}>
                  Fin estimée : {form.offerMode === "standard" && offers.find((o) => o.id === form.offerId)
                    ? addMonthsToDate(form.startDate, offers.find((o) => o.id === form.offerId)!.durationMonths)
                    : form.offerMode === "custom" && form.customDurationValue > 0
                      ? addFlexibleDuration(form.startDate, form.customDurationValue, form.customDurationUnit)
                      : "—"}
                </Text>
              </Card>
            )}

            <View style={s.formActions}>
              <Button label="Annuler" variant="ghost" onPress={() => { resetForm(); setView("list"); }} />
              <Button label="Enregistrer" onPress={saveSubscription} />
            </View>
          </Card>
        </Screen>
      </View>
    );
  }

  /* ═══════ LIST VIEW ═══════ */
  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Abonnements" back />
      <Screen>
        <View style={s.header}>
          <SectionTitle title="Gestion des abonnements" subtitle={`${subscriptions.length} abonnement(s)`} />
          <Button label="Nouvel abonnement" onPress={openCreateForm} />
        </View>

        {/* KPIs */}
        <View style={s.statRow}>
          <StatCard label="Actifs" value={activeCount} />
          <StatCard label="Expirés" value={expiredCount} />
          <StatCard label="Suspendus" value={suspendedCount} />
        </View>

        {/* Search */}
        <Input value={query} onChangeText={setQuery} placeholder="Rechercher par abonné, offre, statut..." />

        {/* Advanced filters toggle */}
        <Pressable style={s.advToggle} onPress={() => setShowAdvanced((v) => !v)}>
          <Ionicons name="filter-outline" size={14} color={Colors.textMuted} />
          <Text style={s.advToggleText}>Filtres avancés</Text>
          <Ionicons name={showAdvanced ? "chevron-up" : "chevron-down"} size={14} color={Colors.textMuted} />
        </Pressable>

        {showAdvanced && (
          <Card>
            <Text style={s.fieldLabel}>STATUT</Text>
            <View style={s.chips}>
              {STATUS_OPTS.map((f) => (
                <Pressable key={f.value} style={[s.chip, statusFilter === f.value && s.chipActive]} onPress={() => setStatusFilter(f.value)}>
                  <Text style={[s.chipText, statusFilter === f.value && s.chipTextActive]}>{f.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={s.fieldLabel}>CATÉGORIE</Text>
            <View style={s.chips}>
              <Pressable style={[s.chip, !categoryFilter && s.chipActive]} onPress={() => setCategoryFilter("")}>
                <Text style={[s.chipText, !categoryFilter && s.chipTextActive]}>Toutes</Text>
              </Pressable>
              {subscriberCategories.map((cat) => (
                <Pressable key={cat} style={[s.chip, categoryFilter === cat && s.chipActive]} onPress={() => setCategoryFilter(cat)}>
                  <Text style={[s.chipText, categoryFilter === cat && s.chipTextActive]}>{CATEGORY_LABELS[cat] || cat}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={s.fieldLabel}>TYPE D'ACCÈS</Text>
            <View style={s.chips}>
              {[{ v: "", l: "Tous" }, { v: "standard", l: "Standard" }, { v: "custom", l: "Personnalisé" }].map((f) => (
                <Pressable key={f.v} style={[s.chip, offerModeFilter === f.v && s.chipActive]} onPress={() => setOfferModeFilter(f.v)}>
                  <Text style={[s.chipText, offerModeFilter === f.v && s.chipTextActive]}>{f.l}</Text>
                </Pressable>
              ))}
            </View>
          </Card>
        )}

        {/* Quick status chips */}
        {!showAdvanced && (
          <View style={s.chips}>
            {STATUS_OPTS.map((f) => (
              <Pressable key={f.value} style={[s.chip, statusFilter === f.value && s.chipActive]} onPress={() => setStatusFilter(f.value)}>
                <Text style={[s.chipText, statusFilter === f.value && s.chipTextActive]}>{f.label}</Text>
              </Pressable>
            ))}
          </View>
        )}

        <Text style={s.countText}>{results.length} abonnement(s)</Text>

        {/* List */}
        {results.length > 0 ? (
          results.map((sub) => {
            const isCustom = !sub.offerId || sub.offerId === "0";
            return (
              <Pressable key={sub.id} onPress={() => openDetail(sub.id)}>
                <Card style={s.subCard}>
                  <View style={s.subBody}>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={s.nameRow}>
                        <Text style={s.subName} numberOfLines={1}>{sub.subscriberName}</Text>
                        <Badge label={sub.status} tone={badgeTone(sub.status) as any} />
                      </View>
                      <View style={s.metaRow}>
                        <Text style={s.offerName}>{sub.offer}</Text>
                        <View style={[s.typeBadge, isCustom && { backgroundColor: "#fef3c7" }]}>
                          <Text style={[s.typeBadgeText, isCustom && { color: "#92400e" }]}>
                            {isCustom ? "Personnalisé" : "Standard"}
                          </Text>
                        </View>
                      </View>
                      <View style={s.detailGrid}>
                        <View style={s.detailItem}>
                          <Text style={s.detailLabel}>Début</Text>
                          <Text style={s.detailValue}>{sub.startDate}</Text>
                        </View>
                        <View style={s.detailItem}>
                          <Text style={s.detailLabel}>Fin</Text>
                          <Text style={s.detailValue}>{sub.endDate}</Text>
                        </View>
                        <View style={s.detailItem}>
                          <Text style={s.detailLabel}>Montant</Text>
                          <Text style={s.detailValue}>{sub.amount}</Text>
                        </View>
                        <View style={s.detailItem}>
                          <Text style={s.detailLabel}>Paiement</Text>
                          <Text style={s.detailValue}>{sub.paymentMethod || "—"}</Text>
                        </View>
                      </View>
                      <View style={s.cardActions}>
                        <Pressable style={s.iconBtn} onPress={() => openEditForm(sub)}>
                          <Ionicons name="create-outline" size={16} color={Colors.primary} />
                        </Pressable>
                        <Button label="Renouveler" variant="secondary" onPress={() => renewSubscription(sub)} />
                      </View>
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          })
        ) : (
          <EmptyState title="Aucun abonnement" subtitle="Les abonnements apparaîtront ici." />
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: Spacing.md },
  statRow: { flexDirection: "row", gap: Spacing.sm },

  formTitle: { fontSize: 18, fontWeight: "800", color: Colors.text },
  fieldLabel: { fontSize: 10, fontWeight: "700", color: Colors.textMuted, letterSpacing: 1, textTransform: "uppercase", marginTop: Spacing.sm },
  formActions: { flexDirection: "row", justifyContent: "flex-end", gap: Spacing.sm, marginTop: Spacing.md },

  modeRow: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.xs },
  modeCard: { flex: 1, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, padding: Spacing.sm, backgroundColor: Colors.surface },
  modeCardActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  modeTitle: { fontSize: 13, fontWeight: "700", color: Colors.text },
  modeDesc: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  customRow: { flexDirection: "row", gap: Spacing.sm, alignItems: "flex-end" },

  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  chip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  chipText: { fontSize: 12, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary, fontWeight: "700" },

  advToggle: { flexDirection: "row", alignItems: "center", gap: 4, paddingVertical: 4 },
  advToggleText: { fontSize: 12, color: Colors.textMuted },

  countText: { fontSize: 12, color: Colors.textMuted },

  subCard: { padding: 0, overflow: "hidden" },
  subBody: { padding: Spacing.md },
  nameRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  subName: { fontSize: 14, fontWeight: "800", color: Colors.text, flex: 1 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginTop: 4 },
  offerName: { fontSize: 13, color: Colors.text },
  typeBadge: { backgroundColor: Colors.surfaceMuted, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  typeBadgeText: { fontSize: 10, color: Colors.textMuted },

  detailGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm, marginTop: Spacing.sm },
  detailItem: { width: "46%" as any, flexGrow: 1 },
  detailLabel: { fontSize: 10, color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  detailValue: { fontSize: 13, fontWeight: "600", color: Colors.text },
  cardActions: { flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: Spacing.sm, marginTop: Spacing.sm },
  iconBtn: { width: 36, height: 36, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center", backgroundColor: Colors.surface },

  /* Detail view */
  backLink: { flexDirection: "row", alignItems: "center", gap: 4 },
  backLinkText: { fontSize: 13, color: Colors.primary, fontWeight: "600" },
  detailHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.md },
  detailTitle: { fontSize: 18, fontWeight: "800", color: Colors.text },
  detailSubtitle: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  detailActions: { flexDirection: "row", gap: Spacing.sm },

  /* Subscriber picker */
  selectedSub: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, padding: Spacing.sm, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  selectedSubName: { fontSize: 13, fontWeight: "700", color: Colors.text },
  selectedSubEmail: { fontSize: 11, color: Colors.textMuted },
  subPickerList: { maxHeight: 200, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.sm, backgroundColor: Colors.surface },
  subPickerItem: { paddingHorizontal: Spacing.sm, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: Colors.border + "40" },
  subPickerName: { fontSize: 13, fontWeight: "600", color: Colors.text },
  subPickerEmail: { fontSize: 11, color: Colors.textMuted },
  subPickerMore: { padding: Spacing.sm, fontSize: 11, color: Colors.textMuted, textAlign: "center" },

  previewTitle: { fontSize: 12, fontWeight: "700", color: Colors.primary, marginBottom: 4 },
  previewLine: { fontSize: 12, color: Colors.text },
});
