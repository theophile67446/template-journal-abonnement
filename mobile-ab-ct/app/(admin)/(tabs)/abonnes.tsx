import { useCallback, useMemo, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, EmptyState, Input, Screen, SectionTitle, StatCard } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { addMonthsToDate, badgeTone, formatDateTime, formatFrDate, normalizeSearch } from "@/lib/helpers";
import type { SubscriberStatus } from "@/lib/types";

function getInitials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

const STATUS_FILTERS = [
  { value: "", label: "Tous" },
  { value: "actif", label: "Actifs" },
  { value: "expiré", label: "Expirés" },
  { value: "suspendu", label: "Suspendus" },
];

const CATEGORIES = [
  { value: "personnel", label: "Personnel" },
  { value: "institution", label: "Institution" },
  { value: "entreprise", label: "Entreprise" },
  { value: "diaspora", label: "Diaspora" },
  { value: "organisation_internationale", label: "Org. internationale" },
];

function categoryLabel(cat: string) {
  return CATEGORIES.find((c) => c.value === cat)?.label || cat;
}

function categoryColor(cat: string) {
  if (cat === "institution") return "#6366f1";
  if (cat === "entreprise") return "#0ea5e9";
  if (cat === "diaspora") return "#14b8a6";
  if (cat === "organisation_internationale") return "#f59e0b";
  return "#22c55e";
}

type SubForm = {
  id: string;
  name: string;
  email: string;
  phone: string;
  category: string;
  status: SubscriberStatus;
  company: string;
  offerId: string;
};

const EMPTY_FORM: SubForm = {
  id: "",
  name: "",
  email: "",
  phone: "",
  category: "personnel",
  status: "actif",
  company: "",
  offerId: "",
};

export default function AdminSubscribersScreen() {
  const { subscribers, subscriptions, offers, persistEntity, refreshData, currentAdmin } = useApp();
  useRefreshOnFocus();

  const [view, setView] = useState<"list" | "create" | "edit" | "detail">("list");
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("");
  const [form, setForm] = useState<SubForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const activeCount = subscribers.filter((s) => s.status === "actif").length;
  const expiredCount = subscribers.filter((s) => s.status === "expiré").length;
  const suspendedCount = subscribers.filter((s) => s.status === "suspendu").length;

  const results = useMemo(() =>
    subscribers
      .filter((s) => !statusFilter || s.status === statusFilter)
      .filter((s) => !categoryFilter || s.category === categoryFilter)
      .filter((s) =>
        !query || normalizeSearch(`${s.name} ${s.email} ${s.company}`).includes(normalizeSearch(query)),
      ),
    [query, statusFilter, categoryFilter, subscribers],
  );

  const selected = useMemo(() => subscribers.find((s) => s.id === selectedId), [subscribers, selectedId]);
  const selectedSubs = useMemo(
    () => (selected ? subscriptions.filter((s) => s.subscriberId === selected.id) : []),
    [selected, subscriptions],
  );

  function resetForm() { setForm({ ...EMPTY_FORM, offerId: offers[0]?.id ?? "" }); }
  function openCreate() { resetForm(); setView("create"); }

  function openEdit(id: string) {
    const sub = subscribers.find((s) => s.id === id);
    if (!sub) return;
    const subscription = subscriptions.find((s) => s.subscriberId === id);
    setForm({
      id: sub.id,
      name: sub.name,
      email: sub.email,
      phone: sub.phone,
      category: sub.category,
      status: sub.status,
      company: sub.company || "",
      offerId: subscription?.offerId || offers[0]?.id || "",
    });
    setView("edit");
  }

  function openDetail(id: string) { setSelectedId(id); setView("detail"); }

  const handleSave = useCallback(async () => {
    if (savingRef.current) return;
    if (!form.name.trim() || !form.email.trim()) {
      Alert.alert("Champs requis", "Le nom et l'e-mail sont obligatoires.");
      return;
    }
    const dup = subscribers.find((s) => s.id !== form.id && s.email.toLowerCase() === form.email.trim().toLowerCase());
    if (dup) {
      Alert.alert("Doublon", "Cette adresse e-mail est déjà utilisée par un autre abonné.");
      return;
    }

    savingRef.current = true;
    setSaving(true);
    try {
      const offer = offers.find((o) => o.id === form.offerId);
      const startDate = formatFrDate(new Date());
      const endDate = offer ? addMonthsToDate(startDate, offer.durationMonths) : "";

      if (form.id) {
        await persistEntity("subscribers", "update", {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          category: form.category,
          status: form.status,
          company: form.company.trim(),
          subscription: offer?.duration || "",
          expiry: endDate || "",
        }, form.id);

        const existingSub = subscriptions.find((s) => s.subscriberId === form.id);
        if (existingSub && offer) {
          await persistEntity("subscriptions", "update", {
            subscriberName: form.name.trim(),
            offerId: offer.id,
            offer: offer.duration,
            amount: offer.price,
            endDate,
            status: form.status === "suspendu" ? "suspendu" : existingSub.status,
          }, existingSub.id);
        }
      } else {
        const result = await persistEntity("subscribers", "create", {
          name: form.name.trim(),
          email: form.email.trim().toLowerCase(),
          phone: form.phone.trim(),
          category: form.category,
          status: form.status,
          company: form.company.trim(),
          subscription: offer?.duration || "",
          expiry: endDate || "",
          createdAt: startDate,
          lastAccess: formatDateTime(new Date()),
          password: "Temp1234!",
          mustChangePassword: true,
        });

        if (offer && result?.data?.id) {
          const subId = String(result.data.id);
          await persistEntity("subscriptions", "create", {
            subscriberId: subId,
            subscriberName: form.name.trim(),
            offerId: offer.id,
            offer: offer.duration,
            startDate,
            endDate,
            status: "actif",
            amount: offer.price,
            paymentMethod: "Virement",
          });
          await persistEntity("invoices", "create", {
            reference: `INV-${Date.now()}`,
            subscriberId: subId,
            subscriptionId: "",
            date: startDate,
            period: `${startDate} - ${endDate}`,
            amount: offer.price,
            status: "Payée",
          });
        }

        persistEntity("activityLogs", "create", {
          actor: `${currentAdmin?.name || "Admin"} (${currentAdmin?.role || "Admin"})`,
          action: "Création abonné",
          target: form.email.trim().toLowerCase(),
          date: formatDateTime(new Date()),
          ip: "mobile",
        }).catch(() => {});
      }

      await refreshData().catch(() => null);
      resetForm();
      setView("list");
      Alert.alert("Succès", form.id ? "Abonné mis à jour." : "Nouvel abonné créé.");
    } catch {
      // persistEntity already shows alert
    } finally {
      setSaving(false);
      savingRef.current = false;
    }
  }, [form, subscribers, offers, subscriptions, persistEntity, refreshData, currentAdmin]);

  async function toggleStatus(id: string, currentStatus: SubscriberStatus) {
    const newStatus: SubscriberStatus = currentStatus === "suspendu" ? "actif" : "suspendu";
    const label = newStatus === "suspendu" ? "Désactiver" : "Réactiver";
    Alert.alert(`${label} l'abonné`, newStatus === "suspendu"
      ? "Le compte sera désactivé et l'abonnement suspendu."
      : "Le compte sera réactivé.", [
      { text: "Annuler", style: "cancel" },
      {
        text: label,
        style: newStatus === "suspendu" ? "destructive" : "default",
        onPress: async () => {
          try {
            await persistEntity("subscribers", "update", { status: newStatus }, id);
            if (newStatus === "suspendu") {
              const sub = subscriptions.find((s) => s.subscriberId === id && s.status === "actif");
              if (sub) await persistEntity("subscriptions", "update", { status: "suspendu" }, sub.id);
            }
            await refreshData().catch(() => null);
          } catch { /* persistEntity shows alert */ }
        },
      },
    ]);
  }

  if (view === "detail" && selected) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title="Détail abonné" />
        <Screen>
          <Pressable onPress={() => { setView("list"); setSelectedId(null); }} style={st.backLink}>
            <Ionicons name="chevron-back" size={16} color={Colors.primary} />
            <Text style={st.backLinkText}>Retour à la liste</Text>
          </Pressable>

          <Card>
            <View style={st.detailTop}>
              <View style={[st.avatar, { width: 56, height: 56, borderRadius: 28 }]}>
                <Text style={[st.avatarText, { fontSize: 20 }]}>{getInitials(selected.name)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={st.detailName}>{selected.name}</Text>
                <Text style={st.detailEmail}>{selected.email}</Text>
                <View style={st.detailTagRow}>
                  <Badge label={selected.status} tone={badgeTone(selected.status) as any} />
                  <View style={[st.catBadge, { backgroundColor: categoryColor(selected.category) + "15" }]}>
                    <Text style={[st.catBadgeText, { color: categoryColor(selected.category) }]}>
                      {categoryLabel(selected.category)}
                    </Text>
                  </View>
                </View>
              </View>
            </View>
          </Card>

          <Card>
            <Text style={st.sectionH}>Informations</Text>
            <View style={st.infoGrid}>
              {[
                { label: "Téléphone", value: selected.phone },
                { label: "Entreprise", value: selected.company },
                { label: "Abonnement", value: selected.subscription },
                { label: "Expiration", value: selected.expiry },
                { label: "Inscrit le", value: selected.createdAt },
                { label: "Dernier accès", value: selected.lastAccess },
              ].map((item) => (
                <View key={item.label} style={st.infoItem}>
                  <Text style={st.infoLabel}>{item.label}</Text>
                  <Text style={st.infoValue}>{item.value || "\u2014"}</Text>
                </View>
              ))}
            </View>
          </Card>

          {selectedSubs.length > 0 && (
            <Card>
              <Text style={st.sectionH}>Historique abonnements</Text>
              {selectedSubs.map((sub) => (
                <View key={sub.id} style={st.subHistRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={st.subHistOffer}>{sub.offer}</Text>
                    <Text style={st.subHistDates}>{sub.startDate} \u2192 {sub.endDate}</Text>
                  </View>
                  <Badge label={sub.status} tone={badgeTone(sub.status) as any} />
                  <Text style={st.subHistAmount}>{sub.amount}</Text>
                </View>
              ))}
            </Card>
          )}

          <View style={st.detailActions}>
            <Button label="Modifier" variant="secondary" onPress={() => openEdit(selected.id)} />
            <Button
              label={selected.status === "suspendu" ? "Réactiver" : "Désactiver"}
              variant={selected.status === "suspendu" ? "primary" : "danger"}
              onPress={() => toggleStatus(selected.id, selected.status)}
            />
          </View>
        </Screen>
      </View>
    );
  }

  if (view === "create" || view === "edit") {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title={view === "create" ? "Nouvel abonné" : "Modifier l'abonné"} />
        <Screen>
          <Pressable onPress={() => { resetForm(); setView("list"); }} style={st.backLink}>
            <Ionicons name="chevron-back" size={16} color={Colors.primary} />
            <Text style={st.backLinkText}>Annuler</Text>
          </Pressable>

          <Card>
            <Text style={st.formTitle}>{view === "create" ? "Créer un abonné" : "Modifier l'abonné"}</Text>

            <Input label="Nom complet *" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} placeholder="Nom et prénom" />
            <Input label="Adresse e-mail *" value={form.email} onChangeText={(v) => setForm((f) => ({ ...f, email: v }))} placeholder="email@exemple.com" autoCapitalize="none" keyboardType="email-address" />
            <Input label="Téléphone" value={form.phone} onChangeText={(v) => setForm((f) => ({ ...f, phone: v }))} placeholder="+237 6XX XXX XXX" keyboardType="phone-pad" />
            <Input label="Entreprise / Organisation" value={form.company} onChangeText={(v) => setForm((f) => ({ ...f, company: v }))} placeholder="Optionnel" />

            <Text style={st.fieldLabel}>CATÉGORIE</Text>
            <View style={st.chips}>
              {CATEGORIES.map((cat) => (
                <Pressable key={cat.value} style={[st.chip, form.category === cat.value && st.chipActive]} onPress={() => setForm((f) => ({ ...f, category: cat.value }))}>
                  <Text style={[st.chipText, form.category === cat.value && st.chipTextActive]}>{cat.label}</Text>
                </Pressable>
              ))}
            </View>

            <Text style={st.fieldLabel}>STATUT</Text>
            <View style={st.chips}>
              {(["actif", "expiré", "suspendu"] as SubscriberStatus[]).map((s) => (
                <Pressable key={s} style={[st.chip, form.status === s && st.chipActive]} onPress={() => setForm((f) => ({ ...f, status: s }))}>
                  <Text style={[st.chipText, form.status === s && st.chipTextActive]}>{s.charAt(0).toUpperCase() + s.slice(1)}</Text>
                </Pressable>
              ))}
            </View>

            {view === "create" && offers.length > 0 && (
              <>
                <Text style={st.fieldLabel}>OFFRE D'ABONNEMENT</Text>
                <View style={st.chips}>
                  {offers.filter((o) => o.active).map((offer) => (
                    <Pressable key={offer.id} style={[st.chip, form.offerId === offer.id && st.chipActive]} onPress={() => setForm((f) => ({ ...f, offerId: offer.id }))}>
                      <Text style={[st.chipText, form.offerId === offer.id && st.chipTextActive]}>
                        {offer.name} \u2014 {offer.price}
                      </Text>
                    </Pressable>
                  ))}
                </View>
              </>
            )}

            <View style={st.formActions}>
              <Button label="Annuler" variant="ghost" onPress={() => { resetForm(); setView("list"); }} />
              <Button label={saving ? "Enregistrement..." : "Enregistrer"} onPress={handleSave} loading={saving} disabled={saving} />
            </View>
          </Card>
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Abonnés" />
      <Screen>
        <View style={st.header}>
          <SectionTitle title="Gestion des abonnés" subtitle={`${subscribers.length} abonné(s) enregistré(s)`} />
          <Button label="Nouvel abonné" onPress={openCreate} />
        </View>

        <View style={st.statRow}>
          <StatCard label="Actifs" value={activeCount} meta={`${subscribers.length > 0 ? Math.round((activeCount / subscribers.length) * 100) : 0}%`} />
          <StatCard label="Expirés" value={expiredCount} />
          <StatCard label="Suspendus" value={suspendedCount} />
        </View>

        <Input value={query} onChangeText={setQuery} placeholder="Rechercher par nom, email, entreprise..." />

        <View style={st.chips}>
          {STATUS_FILTERS.map((f) => {
            const count = f.value === "" ? subscribers.length : f.value === "actif" ? activeCount : f.value === "expiré" ? expiredCount : suspendedCount;
            return (
              <Pressable key={f.value} style={[st.chip, statusFilter === f.value && st.chipActive]} onPress={() => setStatusFilter(f.value)}>
                <Text style={[st.chipText, statusFilter === f.value && st.chipTextActive]}>{f.label} ({count})</Text>
              </Pressable>
            );
          })}
        </View>

        <View style={st.chips}>
          <Pressable style={[st.chip, !categoryFilter && st.chipActive]} onPress={() => setCategoryFilter("")}>
            <Text style={[st.chipText, !categoryFilter && st.chipTextActive]}>Toutes catégories</Text>
          </Pressable>
          {CATEGORIES.map((cat) => (
            <Pressable key={cat.value} style={[st.chip, categoryFilter === cat.value && st.chipActive]} onPress={() => setCategoryFilter(categoryFilter === cat.value ? "" : cat.value)}>
              <Text style={[st.chipText, categoryFilter === cat.value && st.chipTextActive]}>{cat.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text style={st.countText}>{results.length} résultat(s)</Text>

        {results.length > 0 ? (
          results.map((sub) => {
            const subscription = subscriptions.find((s) => s.subscriberId === sub.id);
            return (
              <Pressable key={sub.id} onPress={() => openDetail(sub.id)}>
                <Card style={st.subCard}>
                  <View style={st.subBody}>
                    <View style={st.avatar}>
                      <Text style={st.avatarText}>{getInitials(sub.name)}</Text>
                    </View>
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <View style={st.nameRow}>
                        <Text style={st.subName} numberOfLines={1}>{sub.name}</Text>
                        <Badge label={sub.status} tone={badgeTone(sub.status) as any} />
                      </View>
                      <Text style={st.subEmail} numberOfLines={1}>{sub.email}</Text>
                      <View style={st.metaRow}>
                        <View style={[st.catBadge, { backgroundColor: categoryColor(sub.category) + "15" }]}>
                          <Text style={[st.catBadgeText, { color: categoryColor(sub.category) }]}>{categoryLabel(sub.category)}</Text>
                        </View>
                        {sub.company ? <Text style={st.company}>{sub.company}</Text> : null}
                      </View>
                      <View style={st.subInfoRow}>
                        <Text style={st.subInfo}>{subscription ? subscription.offer : "Aucun abonnement"}</Text>
                        <Text style={st.subInfo}>Expire le {sub.expiry || "\u2014"}</Text>
                      </View>
                      <View style={st.actions}>
                        <Pressable style={st.iconBtn} onPress={() => openDetail(sub.id)}>
                          <Ionicons name="eye-outline" size={16} color={Colors.primary} />
                        </Pressable>
                        <Pressable style={st.iconBtn} onPress={() => openEdit(sub.id)}>
                          <Ionicons name="create-outline" size={16} color={Colors.primary} />
                        </Pressable>
                        <Button
                          label={sub.status === "suspendu" ? "Réactiver" : "Désactiver"}
                          variant={sub.status === "suspendu" ? "secondary" : "danger"}
                          onPress={() => toggleStatus(sub.id, sub.status)}
                        />
                      </View>
                    </View>
                  </View>
                </Card>
              </Pressable>
            );
          })
        ) : (
          <EmptyState title="Aucun abonné" subtitle="Aucun résultat ne correspond à votre recherche." />
        )}
      </Screen>
    </View>
  );
}

const st = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: Spacing.md },
  statRow: { flexDirection: "row", gap: Spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  chip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  chipText: { fontSize: 12, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary, fontWeight: "700" },
  countText: { fontSize: 12, color: Colors.textMuted },
  subCard: { padding: 0, overflow: "hidden" },
  subBody: { flexDirection: "row", gap: Spacing.md, padding: Spacing.md },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  avatarText: { color: "#fff", fontSize: 14, fontWeight: "700" },
  nameRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  subName: { fontSize: 14, fontWeight: "800", color: Colors.text, flex: 1 },
  subEmail: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginTop: 6 },
  catBadge: { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  catBadgeText: { fontSize: 10, fontWeight: "700" },
  company: { fontSize: 11, color: Colors.textMuted },
  subInfoRow: { flexDirection: "row", justifyContent: "space-between", marginTop: 6 },
  subInfo: { fontSize: 11, color: Colors.textMuted },
  actions: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, marginTop: 8 },
  iconBtn: { width: 36, height: 36, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center", backgroundColor: Colors.surface },
  backLink: { flexDirection: "row", alignItems: "center", gap: 4 },
  backLinkText: { fontSize: 13, color: Colors.primary, fontWeight: "600" },
  detailTop: { flexDirection: "row", gap: Spacing.md, alignItems: "center" },
  detailName: { fontSize: 18, fontWeight: "800", color: Colors.text },
  detailEmail: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  detailTagRow: { flexDirection: "row", gap: Spacing.sm, marginTop: 6 },
  sectionH: { fontSize: 14, fontWeight: "800", color: Colors.text, marginBottom: 4 },
  infoGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  infoItem: { width: "46%" as any, flexGrow: 1 },
  infoLabel: { fontSize: 10, color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  infoValue: { fontSize: 13, fontWeight: "600", color: Colors.text, marginTop: 2 },
  subHistRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingVertical: 8, borderTopWidth: 1, borderTopColor: Colors.border + "40" },
  subHistOffer: { fontSize: 13, fontWeight: "600", color: Colors.text },
  subHistDates: { fontSize: 11, color: Colors.textMuted },
  subHistAmount: { fontSize: 13, fontWeight: "700", color: Colors.text },
  detailActions: { flexDirection: "row", gap: Spacing.sm },
  formTitle: { fontSize: 18, fontWeight: "800", color: Colors.text },
  fieldLabel: { fontSize: 10, fontWeight: "700", color: Colors.textMuted, letterSpacing: 1, textTransform: "uppercase", marginTop: Spacing.sm },
  formActions: { flexDirection: "row", justifyContent: "flex-end", gap: Spacing.sm, marginTop: Spacing.md },
});
