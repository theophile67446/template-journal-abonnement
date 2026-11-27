import { useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, EmptyState, Input, Screen, SectionTitle } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { formatDateTime } from "@/lib/helpers";
import type { EditionNamingPattern } from "@/lib/types";

function getPatternLabel(p: EditionNamingPattern) {
  return p === "label-date" ? "Nom complet + date" : "Code + date ISO";
}
function generateExampleTitle(name: string, code: string, pattern: EditionNamingPattern) {
  const today = "01/04/2026";
  if (pattern === "code-iso-date") return `${code || "CT"}-2026-04-01`;
  return `${name || "Cameroon Tribune"} du ${today}`;
}

type TypeForm = {
  id: string;
  name: string;
  code: string;
  description: string;
  active: boolean;
  namingPattern: EditionNamingPattern;
};

const EMPTY_FORM: TypeForm = {
  id: "",
  name: "",
  code: "",
  description: "",
  active: true,
  namingPattern: "label-date",
};

type ViewMode = "list" | "form";

export default function AdminTypesEditionsScreen() {
  const { editionTypes, editions, currentAdmin, persistEntity, refreshData } = useApp();
  useRefreshOnFocus();

  const [view, setView] = useState<ViewMode>("list");
  const [form, setForm] = useState<TypeForm>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  function openCreate() {
    setForm(EMPTY_FORM);
    setView("form");
  }
  function openEdit(t: any) {
    setForm({
      id: t.id,
      name: t.name,
      code: t.code,
      description: t.description || "",
      active: t.active !== false,
      namingPattern: t.namingPattern || "label-date",
    });
    setView("form");
  }
  function cancel() {
    setForm(EMPTY_FORM);
    setView("list");
  }

  async function save() {
    if (saving) return;
    if (!form.name.trim() || !form.code.trim()) {
      Alert.alert("Erreur", "Le nom et le code sont obligatoires.");
      return;
    }
    const normalizedCode = form.code.trim().toUpperCase();
    const dup = editionTypes.some(
      (t) => t.id !== form.id && (t.code.toUpperCase() === normalizedCode || t.name.toLowerCase() === form.name.trim().toLowerCase()),
    );
    if (dup) {
      Alert.alert("Erreur", "Un autre type utilise déjà ce nom ou ce code.");
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        code: normalizedCode,
        description: form.description.trim(),
        active: form.active,
        namingPattern: form.namingPattern,
        displayOrder: form.id
          ? editionTypes.find((t) => t.id === form.id)?.displayOrder || editionTypes.length + 1
          : editionTypes.length + 1,
      };

      if (form.id) {
        await persistEntity("editionTypes", "update", payload, form.id);
        const oldCode = editionTypes.find((t) => t.id === form.id)?.code;
        if (oldCode && oldCode !== normalizedCode) {
          const affected = editions.filter((e) => e.type === oldCode);
          for (const ed of affected) {
            await persistEntity("editions", "update", { type: normalizedCode, typeLabel: form.name.trim() }, ed.id);
          }
        } else if (editionTypes.find((t) => t.id === form.id)?.name !== form.name.trim()) {
          const affected = editions.filter((e) => e.type === normalizedCode);
          for (const ed of affected) {
            await persistEntity("editions", "update", { typeLabel: form.name.trim() }, ed.id);
          }
        }
      } else {
        await persistEntity("editionTypes", "create", payload);
      }

      try {
        await persistEntity("activityLogs", "create", {
          actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
          action: form.id ? "Mise à jour type édition" : "Création type édition",
          target: payload.name,
          date: formatDateTime(new Date()),
          ip: "mobile",
        });
      } catch {}

      await refreshData();
      Alert.alert("Succès", form.id ? "Type d'édition mis à jour." : "Type d'édition créé.");
      setForm(EMPTY_FORM);
      setView("list");
    } catch (e: any) {
      Alert.alert("Erreur", e?.message || "Erreur lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  if (view === "form") {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title={form.id ? "Modifier le type" : "Nouveau type"} back onBack={cancel} />
        <Screen>
          <Card>
            <Input label="Nom" value={form.name} onChangeText={(v) => setForm((f) => ({ ...f, name: v }))} placeholder="Ex: Cameroon Tribune" />
            <Input
              label="Code"
              value={form.code}
              onChangeText={(v) => setForm((f) => ({ ...f, code: v.toUpperCase() }))}
              placeholder="Ex: CT"
              autoCapitalize="characters"
            />
            <Input label="Description" value={form.description} onChangeText={(v) => setForm((f) => ({ ...f, description: v }))} placeholder="Optionnel" />

            <SectionTitle>Nomenclature automatique</SectionTitle>
            {(["label-date", "code-iso-date"] as EditionNamingPattern[]).map((p) => (
              <Pressable
                key={p}
                style={[s.patternCard, form.namingPattern === p && s.patternCardActive]}
                onPress={() => setForm((f) => ({ ...f, namingPattern: p }))}
              >
                <Text style={[s.patternTitle, form.namingPattern === p && { color: Colors.primary }]}>{getPatternLabel(p)}</Text>
                <Text style={s.patternExample}>Ex: {generateExampleTitle(form.name, form.code, p)}</Text>
              </Pressable>
            ))}

            <SectionTitle>Statut</SectionTitle>
            <View style={s.statusRow}>
              <Pressable style={[s.statusBtn, form.active && s.statusBtnActive]} onPress={() => setForm((f) => ({ ...f, active: true }))}>
                <Ionicons name="checkmark-circle" size={16} color={form.active ? Colors.primary : Colors.textMuted} />
                <Text style={[s.statusText, form.active && s.statusTextActive]}>Actif</Text>
              </Pressable>
              <Pressable style={[s.statusBtn, !form.active && s.statusBtnInactive]} onPress={() => setForm((f) => ({ ...f, active: false }))}>
                <Ionicons name="close-circle" size={16} color={!form.active ? "#dc2626" : Colors.textMuted} />
                <Text style={[s.statusText, !form.active && { color: "#dc2626", fontWeight: "700" }]}>Inactif</Text>
              </Pressable>
            </View>
          </Card>

          <Button label={saving ? "Enregistrement..." : form.id ? "Enregistrer" : "Ajouter"} onPress={save} disabled={saving} />
        </Screen>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Types d'éditions" back />
      <Screen>
        <Button label="Nouveau type" icon="add-circle-outline" onPress={openCreate} />

        {editionTypes.length === 0 ? (
          <EmptyState icon="layers-outline" title="Aucun type" message="Créez votre premier type d'édition." />
        ) : (
          editionTypes.map((type) => {
            const linked = editions.filter((e) => e.type === type.code).length;
            return (
              <Card key={type.id}>
                <Pressable style={s.typeRow} onPress={() => openEdit(type)}>
                  <View style={s.typeIcon}>
                    <Ionicons name="layers" size={20} color={Colors.primary} />
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={s.nameRow}>
                      <Text style={s.typeName} numberOfLines={1}>{type.name}</Text>
                      <Badge tone="info" size="sm">{type.code}</Badge>
                    </View>
                    {type.description ? <Text style={s.typeDesc} numberOfLines={1}>{type.description}</Text> : null}
                    <Text style={s.typeMeta}>{linked} édition(s) rattachée(s)</Text>
                    <Text style={s.typeMeta}>Nommage: {getPatternLabel(type.namingPattern)}</Text>
                  </View>
                  <Badge tone={type.active ? "success" : "neutral"} size="sm">{type.active ? "Actif" : "Inactif"}</Badge>
                  <Ionicons name="chevron-forward" size={18} color={Colors.textMuted} />
                </Pressable>
              </Card>
            );
          })
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  patternCard: {
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    backgroundColor: Colors.surface,
    marginBottom: Spacing.xs,
  },
  patternCardActive: {
    borderColor: Colors.primary,
    backgroundColor: Colors.primarySoft,
  },
  patternTitle: { fontSize: 13, fontWeight: "700", color: Colors.text },
  patternExample: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  statusRow: { flexDirection: "row", gap: Spacing.sm },
  statusBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  statusBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  statusBtnInactive: { borderColor: "#fecaca", backgroundColor: "#fef2f2" },
  statusText: { fontSize: 13, fontWeight: "600", color: Colors.textMuted },
  statusTextActive: { color: Colors.primary, fontWeight: "700" },
  typeRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  typeIcon: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    backgroundColor: Colors.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  nameRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  typeName: { fontSize: 13, fontWeight: "800", color: Colors.text },
  typeDesc: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  typeMeta: { fontSize: 10, color: Colors.textMuted, marginTop: 1 },
});
