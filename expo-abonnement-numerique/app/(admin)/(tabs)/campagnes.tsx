import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, EmptyState, Input, Screen, StatCard } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { formatDateTime, normalizeSearch } from "@/lib/helpers";

const AUDIENCE_LABELS: Record<string, string> = {
  all: "Tous les abonnés",
  active: "Abonnés actifs",
  expired: "Abonnés expirés",
  personal: "Personnels",
  institutional: "Institutionnels",
};

function getAudienceLabel(key: string) {
  return AUDIENCE_LABELS[key] || key;
}

function getAudienceCount(key: string, subscribers: any[]) {
  if (key === "all") return subscribers.length;
  if (key === "active") return subscribers.filter((s) => s.status === "actif").length;
  if (key === "expired") return subscribers.filter((s) => s.status === "expiré").length;
  if (key === "personal") return subscribers.filter((s) => s.category === "personnel").length;
  if (key === "institutional") return subscribers.filter((s) => s.category === "institution").length;
  return subscribers.length;
}

export default function AdminCampaignsScreen() {
  const { campaigns, subscribers, persistEntity, refreshData } = useApp();
  useRefreshOnFocus();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  // Form
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState("all");

  // KPIs
  const globalStats = useMemo(() => {
    let totalSent = 0;
    let totalReach = 0;
    let totalOpened = 0;
    let totalClicked = 0;
    campaigns.forEach((c) => {
      if (c.status === "envoyée") {
        totalSent++;
        totalReach += c.recipients || 0;
        totalOpened += c.opened || 0;
        totalClicked += c.clicked || 0;
      }
    });
    const avgOpen = totalReach > 0 ? Math.round((totalOpened / totalReach) * 100) : 0;
    const avgClick = totalReach > 0 ? Math.round((totalClicked / totalReach) * 100) : 0;
    return { totalSent, totalReach, avgOpen, avgClick };
  }, [campaigns]);

  const filtered = useMemo(() =>
    campaigns
      .filter((c) => !statusFilter || c.status === statusFilter)
      .filter((c) => !query || normalizeSearch(`${c.name} ${c.subject}`).includes(normalizeSearch(query))),
    [campaigns, statusFilter, query],
  );

  const sentCount = campaigns.filter((c) => c.status === "envoyée").length;
  const draftCount = campaigns.filter((c) => c.status === "brouillon").length;

  function resetForm() {
    setName("");
    setSubject("");
    setContent("");
    setAudience("all");
    setEditId(null);
  }

  function openEdit(campaign: any) {
    setName(campaign.name);
    setSubject(campaign.subject);
    setContent(campaign.content);
    setAudience(campaign.audience || "all");
    setEditId(campaign.id);
    setShowForm(true);
  }

  async function saveDraft() {
    if (!name.trim() || !subject.trim() || !content.trim()) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs.");
      return;
    }
    const payload = {
      name,
      subject,
      content,
      audience,
      recipients: getAudienceCount(audience, subscribers),
      date: formatDateTime(new Date()),
      status: "brouillon",
      opened: 0,
      clicked: 0,
    };
    if (editId) {
      await persistEntity("campaigns", "update", payload, editId);
    } else {
      await persistEntity("campaigns", "create", payload);
    }
    await refreshData();
    resetForm();
    setShowForm(false);
  }

  async function sendCampaign() {
    if (!name.trim() || !subject.trim() || !content.trim()) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs.");
      return;
    }
    const recipientCount = getAudienceCount(audience, subscribers);
    Alert.alert(
      "Confirmer l'envoi",
      `Cette campagne sera envoyée à ${recipientCount} abonnés (${getAudienceLabel(audience)}).`,
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Confirmer l'envoi",
          onPress: async () => {
            const payload = {
              name,
              subject,
              content,
              audience,
              recipients: recipientCount,
              date: formatDateTime(new Date()),
              status: "envoyée",
              opened: 0,
              clicked: 0,
            };
            if (editId) {
              await persistEntity("campaigns", "update", payload, editId);
            } else {
              await persistEntity("campaigns", "create", payload);
            }
            await refreshData();
            resetForm();
            setShowForm(false);
          },
        },
      ],
    );
  }

  async function deleteCampaign(id: string, st: string) {
    Alert.alert(
      "Supprimer la campagne",
      "Cette action est irréversible. La campagne sera définitivement supprimée.",
      [
        { text: "Annuler", style: "cancel" },
        { text: "Supprimer définitivement", style: "destructive", onPress: () => persistEntity("campaigns", "delete", undefined, id) },
      ],
    );
  }

  async function sendExisting(id: string) {
    const campaign = campaigns.find((c) => c.id === id);
    if (!campaign) return;
    const count = getAudienceCount(campaign.audience, subscribers);
    Alert.alert("Confirmer l'envoi", `${count} abonnés recevront cet e-mail.`, [
      { text: "Annuler", style: "cancel" },
      {
        text: "Confirmer l'envoi",
        onPress: () => persistEntity("campaigns", "update", { status: "envoyée", recipients: count, date: formatDateTime(new Date()) }, id),
      },
    ]);
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Campagnes e-mail" back />
      <Screen>
        <View style={s.header}>
          <Text style={s.title}>Campagnes</Text>
          <Button
            label={showForm ? "Annuler" : "Nouvelle campagne"}
            variant={showForm ? "ghost" : "primary"}
            onPress={() => { if (showForm) { resetForm(); setShowForm(false); } else setShowForm(true); }}
          />
        </View>

        {/* KPIs */}
        <View style={s.kpiGrid}>
          <StatCard label="Total envoyées" value={globalStats.totalSent} />
          <StatCard label="Portée globale" value={globalStats.totalReach} />
          <StatCard label="Tx Ouverture moy." value={`${globalStats.avgOpen}%`} />
          <StatCard label="Tx Clic moy." value={`${globalStats.avgClick}%`} />
        </View>

        {/* Create/Edit form */}
        {showForm && (
          <Card>
            <Text style={s.formTitle}>{editId ? "Modifier le brouillon" : "Créer une nouvelle campagne"}</Text>
            <Input label="Nom interne" value={name} onChangeText={setName} placeholder="Ex: Newsletter Avril 2026" />
            <Input label="Objet de l'e-mail" value={subject} onChangeText={setSubject} placeholder="L'objet qui sera vu par les abonnés" />
            <Input label="Contenu du message" value={content} onChangeText={setContent} placeholder="Saisissez le texte de votre campagne ici..." multiline />

            <Text style={s.fieldLabel}>SEGMENT D'AUDIENCE</Text>
            <View style={s.chips}>
              {Object.keys(AUDIENCE_LABELS).map((key) => (
                <Pressable
                  key={key}
                  style={[s.chip, audience === key && s.chipActive]}
                  onPress={() => setAudience(key)}
                >
                  <Text style={[s.chipText, audience === key && s.chipTextActive]}>
                    {getAudienceLabel(key)}
                  </Text>
                </Pressable>
              ))}
            </View>

            <View style={s.audienceInfo}>
              <Ionicons name="people-outline" size={14} color={Colors.primary} />
              <Text style={s.audienceInfoText}>
                Cette campagne atteindra {getAudienceCount(audience, subscribers)} abonnés correspondant à ce segment.
              </Text>
            </View>

            <View style={s.formActions}>
              <Button label="Abandonner" variant="ghost" onPress={() => { resetForm(); setShowForm(false); }} />
              <Button label={editId ? "Mettre à jour le brouillon" : "Sauvegarder brouillon"} variant="secondary" onPress={saveDraft} />
              <Button label={editId ? "Envoyer maintenant" : "Lancer la campagne"} onPress={sendCampaign} />
            </View>
          </Card>
        )}

        {/* Search */}
        <Input value={query} onChangeText={setQuery} placeholder="Rechercher une campagne..." />

        {/* Status tabs */}
        <View style={s.chips}>
          {[
            { value: "", label: `Toutes (${campaigns.length})` },
            { value: "envoyée", label: `Envoyées (${sentCount})` },
            { value: "brouillon", label: `Brouillons (${draftCount})` },
          ].map((tab) => (
            <Pressable
              key={tab.value}
              style={[s.chip, statusFilter === tab.value && s.chipActive]}
              onPress={() => setStatusFilter(tab.value)}
            >
              <Text style={[s.chipText, statusFilter === tab.value && s.chipTextActive]}>{tab.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* List */}
        {filtered.length > 0 ? (
          filtered.map((campaign) => (
            <Card key={campaign.id}>
              <View style={s.campTop}>
                <Ionicons
                  name={campaign.status === "envoyée" ? "checkmark-circle-outline" : "time-outline"}
                  size={18}
                  color={campaign.status === "envoyée" ? Colors.success : Colors.textMuted}
                />
                <View style={{ flex: 1 }}>
                  <Text style={s.campName}>{campaign.name}</Text>
                  <Text style={s.campAudience}>{getAudienceLabel(campaign.audience).toUpperCase()}</Text>
                </View>
              </View>
              <Text style={s.campSubject}>{campaign.subject}</Text>
              <Text style={s.campDate}>
                {campaign.status === "envoyée" ? `Envoyée le ${campaign.date}` : "Brouillon"}
              </Text>

              {campaign.status === "envoyée" && (
                <View style={s.metricsRow}>
                  <View style={s.metric}><Text style={s.metricLabel}>Audience</Text><Text style={s.metricValue}>{campaign.recipients}</Text></View>
                  <View style={s.metric}><Text style={s.metricLabel}>Ouverture</Text><Text style={s.metricValue}>{campaign.recipients ? Math.round((campaign.opened / campaign.recipients) * 100) : 0}%</Text></View>
                  <View style={s.metric}><Text style={s.metricLabel}>Clic</Text><Text style={s.metricValue}>{campaign.recipients ? Math.round((campaign.clicked / campaign.recipients) * 100) : 0}%</Text></View>
                </View>
              )}

              <View style={s.campActions}>
                {campaign.status === "brouillon" && (
                  <>
                    <Button label="Modifier" variant="ghost" onPress={() => openEdit(campaign)} />
                    <Button label="Envoyer" variant="secondary" onPress={() => sendExisting(campaign.id)} />
                  </>
                )}
                <Button label="Supprimer" variant="danger" onPress={() => deleteCampaign(campaign.id, campaign.status)} />
              </View>
            </Card>
          ))
        ) : (
          <EmptyState
            title={query || statusFilter ? "Aucun résultat" : "Aucune campagne"}
            subtitle={query || statusFilter
              ? "Modifiez vos filtres ou votre recherche pour trouver des campagnes."
              : "Créez votre première campagne e-mail pour communiquer avec vos abonnés."}
          />
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: Spacing.md },
  title: { fontSize: 20, fontWeight: "800", color: Colors.text },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },

  formTitle: { fontSize: 16, fontWeight: "800", color: Colors.text },
  fieldLabel: { fontSize: 10, fontWeight: "700", color: Colors.textMuted, letterSpacing: 1, textTransform: "uppercase", marginTop: Spacing.sm },

  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  chip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  chipText: { fontSize: 12, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary, fontWeight: "700" },

  audienceInfo: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: Colors.primarySoft, borderRadius: Radius.sm, paddingHorizontal: 12, paddingVertical: 8 },
  audienceInfoText: { fontSize: 12, color: Colors.primary, flex: 1 },

  formActions: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },

  campTop: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.sm },
  campName: { fontSize: 14, fontWeight: "800", color: Colors.text },
  campAudience: { fontSize: 9, fontWeight: "700", color: Colors.textMuted, letterSpacing: 0.5, marginTop: 2 },
  campSubject: { fontSize: 13, color: Colors.text },
  campDate: { fontSize: 11, color: Colors.textMuted },

  metricsRow: { flexDirection: "row", gap: Spacing.md },
  metric: { flex: 1, alignItems: "center" },
  metricLabel: { fontSize: 10, color: Colors.textMuted, textTransform: "uppercase" },
  metricValue: { fontSize: 16, fontWeight: "800", color: Colors.text },

  campActions: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
});
