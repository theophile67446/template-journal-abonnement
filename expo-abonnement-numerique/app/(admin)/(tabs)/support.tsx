import { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Card, EmptyState, Input, Screen, StatCard } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { formatDateTime, normalizeSearch } from "@/lib/helpers";

function getInitials(name: string) {
  return name.split(" ").map((w) => w[0]).join("").slice(0, 2).toUpperCase();
}

function priorityDotColor(p: string) {
  if (p === "critique") return "#ef4444";
  if (p === "haute") return "#f97316";
  if (p === "normale") return "#22c55e";
  return "#9ca3af";
}

function statusTone(s: string): "success" | "warning" | "neutral" {
  if (s === "résolu") return "success";
  if (s === "en_cours") return "warning";
  return "neutral";
}

const STATUS_TABS = [
  { value: "", label: "Tous" },
  { value: "ouvert", label: "Ouverts" },
  { value: "en_cours", label: "En cours" },
  { value: "résolu", label: "Résolus" },
];

const PRIORITY_OPTS = [
  { value: "", label: "Toutes priorités" },
  { value: "critique", label: "Critique" },
  { value: "haute", label: "Haute" },
  { value: "normale", label: "Normale" },
  { value: "basse", label: "Basse" },
];

export default function AdminSupportScreen() {
  const { supportTickets, subscribers, currentAdmin, persistEntity, refreshData } = useApp();
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const stats = useMemo(() => {
    const s = { ouvert: 0, en_cours: 0, résolu: 0, critique: 0 };
    for (const t of supportTickets) {
      if (t.status === "ouvert") s.ouvert++;
      else if (t.status === "en_cours") s.en_cours++;
      else if (t.status === "résolu") s.résolu++;
      if (t.priority === "critique") s.critique++;
    }
    return s;
  }, [supportTickets]);

  const filtered = useMemo(() =>
    supportTickets
      .filter((t) => !statusFilter || t.status === statusFilter)
      .filter((t) => !priorityFilter || t.priority === priorityFilter)
      .filter((t) => !query || normalizeSearch(`${t.subject} ${t.reference} ${t.message}`).includes(normalizeSearch(query))),
    [supportTickets, statusFilter, priorityFilter, query],
  );

  const selectedTicket = supportTickets.find((t) => t.id === selectedId);
  const selectedSubscriber = selectedTicket ? subscribers.find((s) => s.id === selectedTicket.subscriberId) : null;

  // Parse conversation
  const conversation = useMemo(() => {
    if (!selectedTicket) return [];
    const msgs: { sender: "user" | "admin"; text: string; date: string }[] = [
      { sender: "user", text: selectedTicket.message, date: selectedTicket.date },
    ];
    if (selectedTicket.response) {
      const parts = selectedTicket.response.split("\n---\n").filter(Boolean);
      for (const part of parts) {
        const match = part.match(/^\[(.*?)\] (.*?): ([\s\S]*)$/);
        if (match) {
          const [, date, sender, text] = match;
          msgs.push({
            sender: sender.toLowerCase().includes("admin") || sender.toLowerCase().includes("support") ? "admin" : "user",
            text: text.trim(),
            date,
          });
        } else {
          msgs.push({ sender: "admin", text: part.trim(), date: selectedTicket.updatedAt });
        }
      }
    }
    return msgs;
  }, [selectedTicket]);

  async function updateStatus(status: "ouvert" | "en_cours" | "résolu") {
    if (!selectedTicket) return;
    try {
      await persistEntity("supportTickets", "update", { status, updatedAt: formatDateTime(new Date()) }, selectedTicket.id);
      await refreshData().catch(() => null);
    } catch {
      Alert.alert("Erreur", "Impossible de mettre à jour le statut.");
    }
  }

  async function sendReply() {
    if (!selectedTicket || !replyText.trim()) return;
    try {
      const timestamp = formatDateTime(new Date());
      const newResponse =
        (selectedTicket.response ? selectedTicket.response + "\n---\n" : "") +
        `[${timestamp}] ${currentAdmin?.name || "Admin"}: ${replyText.trim()}`;
      await persistEntity("supportTickets", "update", {
        response: newResponse,
        status: selectedTicket.status === "ouvert" ? "en_cours" : selectedTicket.status,
        updatedAt: timestamp,
      }, selectedTicket.id);
      await refreshData().catch(() => null);
      setReplyText("");
    } catch {
      Alert.alert("Erreur", "Impossible d'envoyer la réponse.");
    }
  }

  // ── DETAIL VIEW ──
  if (selectedTicket) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title="Support" />
        <Screen scroll={false}>
          <Pressable onPress={() => setSelectedId(null)} style={s.backLink}>
            <Ionicons name="chevron-back" size={16} color={Colors.primary} />
            <Text style={s.backLinkText}>Retour aux tickets</Text>
          </Pressable>
          <View style={s.detailHeader}>
            <View style={{ flex: 1 }}>
              <Text style={s.detailSubject} numberOfLines={1}>{selectedTicket.subject}</Text>
              <View style={s.detailPrioBadge}>
                <View style={[s.prioDot, { backgroundColor: priorityDotColor(selectedTicket.priority) }]} />
                <Text style={s.detailPrioText}>{selectedTicket.priority.toUpperCase()}</Text>
              </View>
            </View>
          </View>

          {/* Subscriber info */}
          {selectedSubscriber && (
            <View style={s.subInfo}>
              <View style={s.subAvatar}>
                <Text style={s.subAvatarText}>{getInitials(selectedSubscriber.name)}</Text>
              </View>
              <View>
                <Text style={s.subName}>{selectedSubscriber.name}</Text>
                <Text style={s.subEmail}>{selectedSubscriber.email}</Text>
              </View>
              <View style={s.catTag}><Text style={s.catTagText}>{selectedTicket.category}</Text></View>
            </View>
          )}

          {/* Status controls */}
          <View style={s.statusRow}>
            <Text style={s.statusLabel}>Statut :</Text>
            {(["ouvert", "en_cours", "résolu"] as const).map((st) => (
              <Pressable
                key={st}
                style={[s.statusBtn, selectedTicket.status === st && s.statusBtnActive]}
                onPress={() => updateStatus(st)}
              >
                <Text style={[s.statusBtnText, selectedTicket.status === st && s.statusBtnTextActive]}>
                  {st}
                </Text>
              </Pressable>
            ))}
          </View>

          {/* Conversation */}
          <View style={{ flex: 1 }}>
            {conversation.map((msg, i) => (
              <View key={i} style={[s.bubble, msg.sender === "admin" ? s.bubbleAdmin : s.bubbleUser]}>
                <Text style={s.bubbleSender}>{msg.sender === "admin" ? "Support" : "Abonné"}</Text>
                <Text style={[s.bubbleText, msg.sender === "admin" && { color: Colors.text }]}>{msg.text}</Text>
                <Text style={[s.bubbleDate, msg.sender === "user" && { color: "rgba(255,255,255,0.6)" }]}>{msg.date}</Text>
              </View>
            ))}
          </View>

          {/* Reply */}
          {selectedTicket.status !== "résolu" ? (
            <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
              <View style={s.replyRow}>
                <TextInput
                  style={s.replyInput}
                  placeholder="Répondre à cet abonné..."
                  placeholderTextColor={Colors.textMuted}
                  value={replyText}
                  onChangeText={setReplyText}
                  multiline
                />
                <Pressable style={s.sendBtn} onPress={sendReply}>
                  <Ionicons name="send" size={16} color="#fff" />
                </Pressable>
              </View>
            </KeyboardAvoidingView>
          ) : (
            <View style={s.resolvedBar}>
              <Ionicons name="checkmark-circle" size={16} color="#059669" />
              <Text style={s.resolvedText}>Ticket Résolu</Text>
              <Pressable style={s.reopenBtn} onPress={() => updateStatus("ouvert")}>
                <Text style={s.reopenBtnText}>Ré-ouvrir</Text>
              </Pressable>
            </View>
          )}
        </Screen>
      </View>
    );
  }

  // ── LIST VIEW ──
  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Support" />
      <Screen>
        <Text style={s.title}>Support & Tickets</Text>

        {/* KPIs */}
        <View style={s.kpiGrid}>
          <StatCard label="Tickets Ouverts" value={stats.ouvert} />
          <StatCard label="En Cours" value={stats.en_cours} />
          <StatCard label="Résolus" value={stats.résolu} />
          <StatCard label="Urgences" value={stats.critique} />
        </View>

        {/* Search */}
        <Input value={query} onChangeText={setQuery} placeholder="Chercher un ticket..." />

        {/* Status tabs */}
        <View style={s.chips}>
          {STATUS_TABS.map((tab) => {
            const count = tab.value ? supportTickets.filter((t) => t.status === tab.value).length : supportTickets.length;
            return (
              <Pressable
                key={tab.value}
                style={[s.chip, statusFilter === tab.value && s.chipActive]}
                onPress={() => setStatusFilter(tab.value)}
              >
                <Text style={[s.chipText, statusFilter === tab.value && s.chipTextActive]}>
                  {tab.label} ({count})
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Priority filter */}
        <View style={s.chips}>
          {PRIORITY_OPTS.map((opt) => (
            <Pressable
              key={opt.value}
              style={[s.chip, priorityFilter === opt.value && s.chipActive]}
              onPress={() => setPriorityFilter(opt.value)}
            >
              <Text style={[s.chipText, priorityFilter === opt.value && s.chipTextActive]}>{opt.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* List */}
        {filtered.length > 0 ? (
          filtered.map((ticket) => {
            const sub = subscribers.find((s) => s.id === ticket.subscriberId);
            return (
              <Pressable key={ticket.id} onPress={() => setSelectedId(ticket.id)}>
                <Card style={s.ticketCard}>
                  <View style={s.ticketTop}>
                    <Text style={s.ticketRef}>{ticket.reference}</Text>
                    <View style={[s.prioDot, { backgroundColor: priorityDotColor(ticket.priority) }]} />
                  </View>
                  <Text style={s.ticketSubject} numberOfLines={1}>{ticket.subject}</Text>
                  <Badge label={ticket.status} tone={statusTone(ticket.status)} />

                  {sub && (
                    <View style={s.ticketSub}>
                      <View style={s.ticketSubAvatar}>
                        <Text style={s.ticketSubAvatarText}>{getInitials(sub.name)}</Text>
                      </View>
                      <View>
                        <Text style={s.ticketSubName}>{sub.name}</Text>
                        <Text style={s.ticketSubEmail}>{sub.email}</Text>
                      </View>
                    </View>
                  )}

                  <Text style={s.ticketPreview} numberOfLines={2}>"{ticket.message}"</Text>

                  <View style={s.ticketFooter}>
                    <Text style={s.ticketDate}>{ticket.date}</Text>
                    {ticket.response && (
                      <View style={s.responseTag}>
                        <Ionicons name="chatbubbles-outline" size={12} color="#059669" />
                        <Text style={s.responseTagText}>Réponse</Text>
                      </View>
                    )}
                  </View>
                </Card>
              </Pressable>
            );
          })
        ) : (
          <EmptyState
            title="Aucun ticket"
            subtitle={query || statusFilter || priorityFilter
              ? "Modifiez vos filtres ou votre recherche pour trouver des tickets."
              : "Aucun ticket à traiter pour le moment."}
          />
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 20, fontWeight: "800", color: Colors.text },
  kpiGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },

  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  chip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 6, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  chipText: { fontSize: 12, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary, fontWeight: "700" },

  ticketCard: { gap: Spacing.sm },
  ticketTop: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ticketRef: { fontSize: 11, fontWeight: "700", color: Colors.textMuted, fontFamily: Platform.OS === "ios" ? "Menlo" : "monospace", textTransform: "uppercase" },
  prioDot: { width: 8, height: 8, borderRadius: 4 },
  ticketSubject: { fontSize: 14, fontWeight: "800", color: Colors.text },

  ticketSub: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  ticketSubAvatar: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  ticketSubAvatarText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  ticketSubName: { fontSize: 12, fontWeight: "600", color: Colors.text },
  ticketSubEmail: { fontSize: 10, color: Colors.textMuted },

  ticketPreview: { fontSize: 12, color: Colors.textMuted, fontStyle: "italic" },
  ticketFooter: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
  ticketDate: { fontSize: 11, color: Colors.textMuted },
  responseTag: { flexDirection: "row", alignItems: "center", gap: 4 },
  responseTagText: { fontSize: 10, fontWeight: "700", color: "#059669" },

  // Detail
  backLink: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: Spacing.sm },
  backLinkText: { fontSize: 13, fontWeight: "700", color: Colors.primary },
  detailHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.md, paddingBottom: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  detailSubject: { fontSize: 15, fontWeight: "800", color: Colors.text },
  detailPrioBadge: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4 },
  detailPrioText: { fontSize: 10, fontWeight: "700", color: Colors.textMuted, letterSpacing: 0.5 },

  subInfo: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingVertical: Spacing.sm },
  subAvatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  subAvatarText: { color: "#fff", fontSize: 12, fontWeight: "700" },
  subName: { fontSize: 13, fontWeight: "700", color: Colors.text },
  subEmail: { fontSize: 11, color: Colors.textMuted },
  catTag: { marginLeft: "auto", backgroundColor: Colors.surfaceMuted, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  catTagText: { fontSize: 10, color: Colors.textMuted },

  statusRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingVertical: Spacing.sm },
  statusLabel: { fontSize: 12, fontWeight: "700", color: Colors.textMuted },
  statusBtn: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 10, paddingVertical: 4 },
  statusBtnActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  statusBtnText: { fontSize: 11, color: Colors.textMuted },
  statusBtnTextActive: { color: Colors.primary, fontWeight: "700" },

  bubble: { maxWidth: "80%", borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 10, marginBottom: Spacing.sm },
  bubbleUser: { alignSelf: "flex-end", backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  bubbleAdmin: { alignSelf: "flex-start", backgroundColor: Colors.surfaceMuted, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: Colors.border + "30" },
  bubbleSender: { fontSize: 10, fontWeight: "800", color: Colors.textMuted, textTransform: "uppercase", marginBottom: 2 },
  bubbleText: { fontSize: 13, color: "#fff", lineHeight: 18 },
  bubbleDate: { fontSize: 10, color: Colors.textMuted, marginTop: 4 },

  replyRow: { flexDirection: "row", gap: Spacing.sm, padding: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  replyInput: { flex: 1, minHeight: 44, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, color: Colors.text, backgroundColor: Colors.surface },
  sendBtn: { width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },

  resolvedBar: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, padding: Spacing.md, backgroundColor: "#ecfdf5", borderTopWidth: 1, borderTopColor: "#a7f3d0" },
  resolvedText: { fontSize: 13, fontWeight: "700", color: "#059669", flex: 1 },
  reopenBtn: { borderRadius: Radius.sm, borderWidth: 1, borderColor: "#a7f3d0", paddingHorizontal: 10, paddingVertical: 4 },
  reopenBtnText: { fontSize: 11, color: "#059669" },
});
