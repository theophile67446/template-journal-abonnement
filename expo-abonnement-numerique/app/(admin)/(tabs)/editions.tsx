import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, EmptyState, Input, Screen, SectionTitle, StatCard } from "@/components/ct-ui";
import { EditionCard } from "@/components/edition-card";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { formatDateTime, formatFrDate, normalizeSearch, parseFrDate } from "@/lib/helpers";
import type { EditionStatus } from "@/lib/types";

/* ─── form type ─── */
type EditionForm = {
  id: string;
  title: string;
  date: string;
  type: string;
  summary: string;
  status: EditionStatus;
};

const EMPTY_FORM: EditionForm = {
  id: "",
  title: "",
  date: "",
  type: "CT",
  summary: "",
  status: "draft",
};

export default function AdminEditionsScreen() {
  const router = useRouter();
  const { editions, editionTypes, persistEntity, refreshData, currentAdmin } = useApp();
  useRefreshOnFocus();

  const [query, setQuery] = useState("");
  const [trashMode, setTrashMode] = useState(false);
  const [typeFilter, setTypeFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [view, setView] = useState<"list" | "form">("list");
  const [form, setForm] = useState<EditionForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const activeTypes = useMemo(() => editionTypes.filter((t: any) => t.active), [editionTypes]);

  const trashedCount = editions.filter((e) => e.deletedAt).length;
  const publishedCount = editions.filter((e) => !e.deletedAt && e.status === "published").length;
  const draftCount = editions.filter((e) => !e.deletedAt && e.status === "draft").length;
  const totalViews = editions.reduce((sum, e) => sum + (e.views || 0), 0);

  const list = useMemo(() =>
    editions
      .filter((e) => (trashMode ? !!e.deletedAt : !e.deletedAt))
      .filter((e) => !typeFilter || e.type === typeFilter)
      .filter((e) => !statusFilter || e.status === statusFilter)
      .filter((e) => !query || normalizeSearch(`${e.title} ${e.typeLabel}`).includes(normalizeSearch(query)))
      .sort((a, b) => parseFrDate(b.date).getTime() - parseFrDate(a.date).getTime()),
    [editions, query, trashMode, typeFilter, statusFilter],
  );

  function resetForm() {
    setForm({ ...EMPTY_FORM, date: formatFrDate(new Date()), type: activeTypes[0]?.code || "CT" });
  }

  function openCreate() { resetForm(); setView("form"); }

  function openEdit(id: string) {
    const ed = editions.find((e) => e.id === id);
    if (!ed) return;
    setForm({
      id: ed.id,
      title: ed.title,
      date: ed.date,
      type: ed.type,
      summary: ed.summary || "",
      status: ed.status,
    });
    setView("form");
  }

  function generateTitle(typeCode: string, date: string) {
    const edType = editionTypes.find((t: any) => t.code === typeCode);
    if (!edType) return "";
    const d = parseFrDate(date);
    if (isNaN(d.getTime())) return edType.name;
    if (edType.namingPattern === "code-iso-date") {
      return `${typeCode}-${d.toISOString().slice(0, 10)}`;
    }
    return `${edType.name} du ${date}`;
  }

  async function saveEdition() {
    if (!form.title.trim() || !form.date.trim()) {
      Alert.alert("Champs requis", "Le titre et la date sont obligatoires.");
      return;
    }
    setSaving(true);
    try {
      const edType = editionTypes.find((t: any) => t.code === form.type);
      const payload: Record<string, unknown> = {
        title: form.title.trim(),
        date: form.date.trim(),
        type: form.type,
        typeLabel: edType?.name || form.type,
        summary: form.summary.trim(),
        status: form.status,
      };

      if (form.id) {
        await persistEntity("editions", "update", payload, form.id);
      } else {
        payload.cover = "";
        payload.views = 0;
        payload.pages = 0;
        await persistEntity("editions", "create", payload);
        persistEntity("activityLogs", "create", {
          actor: `${currentAdmin?.name || "Admin"} (${currentAdmin?.role || "Admin"})`,
          action: "Création édition",
          target: form.title.trim(),
          date: formatDateTime(new Date()),
          ip: "mobile",
        }).catch(() => {});
      }
      await refreshData().catch(() => null);
      resetForm();
      setView("list");
      Alert.alert("Succès", form.id ? "Édition mise à jour." : "Édition créée.");
    } catch { /* persistEntity shows alert */ }
    finally { setSaving(false); }
  }

  async function softDelete(id: string) {
    Alert.alert("Supprimer", "Cette édition sera déplacée dans la corbeille (30 jours).", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer", style: "destructive",
        onPress: async () => {
          try {
            await persistEntity("editions", "update", { deletedAt: new Date().toISOString() }, id);
            await refreshData().catch(() => null);
          } catch { /* */ }
        },
      },
    ]);
  }

  async function restore(id: string) {
    try {
      await persistEntity("editions", "update", { deletedAt: null }, id);
      await refreshData().catch(() => null);
    } catch { /* */ }
  }

  async function removePermanently(id: string) {
    Alert.alert("Suppression définitive", "Cette action est irréversible.", [
      { text: "Annuler", style: "cancel" },
      {
        text: "Supprimer définitivement", style: "destructive",
        onPress: async () => {
          try {
            await persistEntity("editions", "delete", undefined, id);
            await refreshData().catch(() => null);
          } catch { /* */ }
        },
      },
    ]);
  }

  /* ═══════ CREATE / EDIT FORM ═══════ */
  if (view === "form") {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title={form.id ? "Modifier l'édition" : "Nouvelle édition"} />
        <Screen>
          <Pressable onPress={() => { resetForm(); setView("list"); }} style={s.backLink}>
            <Ionicons name="chevron-back" size={16} color={Colors.primary} />
            <Text style={s.backLinkText}>Annuler</Text>
          </Pressable>

          <Card>
            <Text style={s.formTitle}>{form.id ? "Modifier l'édition" : "Créer une édition"}</Text>

            {/* Type */}
            <Text style={s.fieldLabel}>TYPE D'ÉDITION</Text>
            <View style={s.chips}>
              {activeTypes.map((t: any) => (
                <Pressable key={t.id} style={[s.chip, form.type === t.code && s.chipActive]}
                  onPress={() => {
                    setForm((f) => ({
                      ...f,
                      type: t.code,
                      title: !f.id ? generateTitle(t.code, f.date) : f.title,
                    }));
                  }}>
                  <Text style={[s.chipText, form.type === t.code && s.chipTextActive]}>{t.name}</Text>
                </Pressable>
              ))}
            </View>

            {/* Date */}
            <Input
              label="Date de publication"
              value={form.date}
              onChangeText={(v) => {
                setForm((f) => ({
                  ...f,
                  date: v,
                  title: !f.id ? generateTitle(f.type, v) : f.title,
                }));
              }}
              placeholder="JJ/MM/AAAA"
            />

            {/* Title (auto-generated but editable) */}
            <Input label="Titre" value={form.title} onChangeText={(v) => setForm((f) => ({ ...f, title: v }))} placeholder="Titre de l'édition" />

            {/* Summary */}
            <Input label="Résumé / Description" value={form.summary} onChangeText={(v) => setForm((f) => ({ ...f, summary: v }))} placeholder="Résumé éditorial de cette édition..." multiline numberOfLines={4} />

            {/* Status */}
            <Text style={s.fieldLabel}>STATUT</Text>
            <View style={s.chips}>
              {([{ value: "draft", label: "Brouillon" }, { value: "published", label: "Publier" }] as const).map((st) => (
                <Pressable key={st.value} style={[s.chip, form.status === st.value && s.chipActive]} onPress={() => setForm((f) => ({ ...f, status: st.value }))}>
                  <Text style={[s.chipText, form.status === st.value && s.chipTextActive]}>{st.label}</Text>
                </Pressable>
              ))}
            </View>

            <View style={s.formActions}>
              <Button label="Annuler" variant="ghost" onPress={() => { resetForm(); setView("list"); }} />
              <Button label={saving ? "Enregistrement..." : "Enregistrer"} onPress={saveEdition} loading={saving} disabled={saving} />
            </View>
          </Card>
        </Screen>
      </View>
    );
  }

  /* ═══════ LIST VIEW ═══════ */
  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Éditions" />
      <Screen>
        <View style={s.header}>
          <View style={{ flex: 1 }}>
            <Text style={s.title}>{trashMode ? "Corbeille des éditions" : "Gestion des éditions"}</Text>
            <Text style={s.subtitle}>
              {trashMode
                ? `${trashedCount} édition(s) en attente de suppression définitive.`
                : `${publishedCount} publiée(s) • ${draftCount} brouillon(s) • ${trashedCount} en corbeille`}
            </Text>
          </View>
          {!trashMode && <Button label="Nouvelle édition" onPress={openCreate} />}
        </View>

        {/* KPIs */}
        {!trashMode && (
          <View style={s.statRow}>
            <StatCard label="Publiées" value={publishedCount} />
            <StatCard label="Brouillons" value={draftCount} />
            <StatCard label="Vues totales" value={totalViews.toLocaleString("fr-FR")} />
          </View>
        )}

        {/* Trash toggle */}
        <Pressable style={[s.trashToggle, trashMode && s.trashToggleActive]} onPress={() => setTrashMode((v) => !v)}>
          <Ionicons name={trashMode ? "arrow-back" : "trash-outline"} size={16} color={trashMode ? Colors.primary : Colors.textMuted} />
          <Text style={[s.trashToggleText, trashMode && { color: Colors.primary }]}>
            {trashMode ? "Retour" : `Corbeille (${trashedCount})`}
          </Text>
        </Pressable>

        {/* Search */}
        <Input label="Recherche" value={query} onChangeText={setQuery} placeholder="Titre ou type d'édition" />

        {!trashMode && (
          <>
            {/* Type filter */}
            <View style={s.chips}>
              <Pressable style={[s.chip, !typeFilter && s.chipActive]} onPress={() => setTypeFilter("")}>
                <Text style={[s.chipText, !typeFilter && s.chipTextActive]}>Tous les types</Text>
              </Pressable>
              {activeTypes.map((t: any) => (
                <Pressable key={t.id} style={[s.chip, typeFilter === t.code && s.chipActive]} onPress={() => setTypeFilter(typeFilter === t.code ? "" : t.code)}>
                  <Text style={[s.chipText, typeFilter === t.code && s.chipTextActive]}>{t.name}</Text>
                </Pressable>
              ))}
            </View>

            {/* Status filter */}
            <View style={s.chips}>
              <Pressable style={[s.chip, !statusFilter && s.chipActive]} onPress={() => setStatusFilter("")}>
                <Text style={[s.chipText, !statusFilter && s.chipTextActive]}>Tous les statuts</Text>
              </Pressable>
              {[{ val: "published", lab: "Publiée" }, { val: "draft", lab: "Brouillon" }].map((f) => (
                <Pressable key={f.val} style={[s.chip, statusFilter === f.val && s.chipActive]} onPress={() => setStatusFilter(statusFilter === f.val ? "" : f.val)}>
                  <Text style={[s.chipText, statusFilter === f.val && s.chipTextActive]}>{f.lab}</Text>
                </Pressable>
              ))}
            </View>
          </>
        )}

        <Text style={s.countText}>{list.length} édition(s)</Text>

        {/* List */}
        {list.length > 0 ? (
          list.map((edition) => (
            <EditionCard
              key={edition.id}
              edition={edition}
              onPress={() => !trashMode && router.push(`/(subscriber)/(tabs)/lecteur/${edition.id}` as any)}
              footer={
                <View style={s.edFooter}>
                  <View style={s.edStatusRow}>
                    <Badge label={edition.status === "published" ? "Publiée" : "Brouillon"} tone={edition.status === "published" ? "success" : "warning"} />
                    <Badge label={edition.typeLabel} tone="neutral" />
                    {edition.views > 0 && (
                      <View style={s.viewsTag}>
                        <Ionicons name="eye-outline" size={12} color={Colors.textMuted} />
                        <Text style={s.viewsText}>{edition.views}</Text>
                      </View>
                    )}
                  </View>
                  {!trashMode ? (
                    <View style={s.edActions}>
                      <Pressable style={s.iconBtn} onPress={() => openEdit(edition.id)}>
                        <Ionicons name="create-outline" size={16} color={Colors.primary} />
                      </Pressable>
                      <Button
                        label={edition.status === "published" ? "Dépublier" : "Publier"}
                        variant="ghost"
                        onPress={() => persistEntity("editions", "update", {
                          status: edition.status === "published" ? "draft" : "published",
                        }, edition.id).then(() => refreshData().catch(() => null)).catch(() => {})}
                      />
                      <Button label="Supprimer" variant="danger" onPress={() => softDelete(edition.id)} />
                    </View>
                  ) : (
                    <View style={s.edActions}>
                      <Button label="Restaurer" onPress={() => restore(edition.id)} />
                      <Button label="Supprimer définitivement" variant="danger" onPress={() => removePermanently(edition.id)} />
                    </View>
                  )}
                </View>
              }
            />
          ))
        ) : (
          <EmptyState title="Aucune édition" subtitle={trashMode ? "La corbeille est vide." : "Aucun résultat pour ce filtre."} />
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.md },
  title: { fontSize: 20, fontWeight: "800", color: Colors.text },
  subtitle: { fontSize: 12, color: Colors.textMuted, marginTop: 4 },
  statRow: { flexDirection: "row", gap: Spacing.sm },
  trashToggle: { flexDirection: "row", alignItems: "center", gap: 4, paddingHorizontal: 10, paddingVertical: 8, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, alignSelf: "flex-start" },
  trashToggleActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  trashToggleText: { fontSize: 12, color: Colors.textMuted },

  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  chip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  chipText: { fontSize: 12, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary, fontWeight: "700" },
  countText: { fontSize: 12, color: Colors.textMuted },

  edFooter: { gap: Spacing.sm },
  edStatusRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  edActions: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  viewsTag: { flexDirection: "row", alignItems: "center", gap: 3 },
  viewsText: { fontSize: 11, color: Colors.textMuted },
  iconBtn: { width: 36, height: 36, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, alignItems: "center", justifyContent: "center", backgroundColor: Colors.surface },

  /* Form */
  backLink: { flexDirection: "row", alignItems: "center", gap: 4 },
  backLinkText: { fontSize: 13, color: Colors.primary, fontWeight: "600" },
  formTitle: { fontSize: 18, fontWeight: "800", color: Colors.text },
  fieldLabel: { fontSize: 10, fontWeight: "700", color: Colors.textMuted, letterSpacing: 1, textTransform: "uppercase", marginTop: Spacing.sm },
  formActions: { flexDirection: "row", justifyContent: "flex-end", gap: Spacing.sm, marginTop: Spacing.md },
});
