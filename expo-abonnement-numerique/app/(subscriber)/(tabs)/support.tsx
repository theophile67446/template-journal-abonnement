import { useMemo, useState } from "react";
import { Alert, FlatList, KeyboardAvoidingView, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Input, Screen, SectionTitle } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { formatDateTime, formatFrDate } from "@/lib/helpers";
import type { SupportTicket, TicketCategory, TicketPriority } from "@/lib/types";

const FAQ_ITEMS = [
  { q: "Comment renouveler mon abonnement ?", a: "Rendez-vous dans « Compte > Mon abonnement » puis choisissez l'offre souhaitée et cliquez sur « Renouveler »." },
  { q: "Comment accéder aux éditions passées ?", a: "Utilisez l'onglet « Bibliothèque » et filtrez par période « Archives » pour retrouver toutes les éditions antérieures." },
  { q: "Comment gérer mes appareils connectés ?", a: "Depuis « Compte > Appareils connectés », vous pouvez voir tous vos appareils et en supprimer si vous atteignez la limite." },
  { q: "Comment modifier mes informations personnelles ?", a: "Dans « Compte > Mon profil », cliquez sur « Demander une modification ». Notre équipe traitera votre demande après vérification." },
  { q: "Comment contacter le support ?", a: "Ouvrez un nouveau ticket depuis cette page. Notre équipe vous répondra sous 24h en moyenne." },
  { q: "Comment changer mon mot de passe ?", a: "Allez dans « Compte > Sécurité » pour modifier votre mot de passe. Vous devrez fournir votre mot de passe actuel." },
];

const CATEGORIES: { value: TicketCategory; label: string }[] = [
  { value: "technique", label: "🛠️ Support Technique" },
  { value: "facturation", label: "💳 Facturation & Paiement" },
  { value: "compte", label: "👤 Gestion du Compte" },
  { value: "contenu", label: "📰 Accès aux Éditions" },
  { value: "autre", label: "❓ Autre" },
];

const PRIORITIES: { value: TicketPriority; label: string; color: string }[] = [
  { value: "basse", label: "🔵 Basse", color: "#3b82f6" },
  { value: "normale", label: "🟢 Normale", color: "#22c55e" },
  { value: "haute", label: "🟠 Haute", color: "#f97316" },
  { value: "critique", label: "🔴 Critique", color: "#ef4444" },
];

function statusColor(status: string) {
  if (status === "résolu") return Colors.success;
  if (status === "en_cours") return "#3b82f6";
  return "#f59e0b";
}

function priorityColor(priority: string) {
  return PRIORITIES.find((p) => p.value === priority)?.color || Colors.textMuted;
}

interface ChatMessage {
  sender: "user" | "support";
  text: string;
  date: string;
}

function parseConversation(ticket: SupportTicket): ChatMessage[] {
  const messages: ChatMessage[] = [
    { sender: "user", text: ticket.message, date: ticket.date },
  ];
  if (ticket.response) {
    const replies = ticket.response.split("\n---\n").filter(Boolean);
    for (const reply of replies) {
      const match = reply.match(/^\[(.*?)\] (.*?): ([\s\S]*)$/);
      if (match) {
        const [, date, sender, text] = match;
        messages.push({
          sender: sender.toLowerCase().includes("support") || sender.toLowerCase().includes("admin") ? "support" : "user",
          text: text.trim(),
          date,
        });
      } else {
        messages.push({ sender: "support", text: reply.trim(), date: ticket.updatedAt });
      }
    }
  }
  return messages;
}

function FAQItem({ question, answer, isLast }: { question: string; answer: string; isLast: boolean }) {
  const [open, setOpen] = useState(false);
  return (
    <Pressable onPress={() => setOpen(!open)} style={[s.faqItem, !isLast && s.faqItemBorder]}>
      <View style={s.faqHeader}>
        <Text style={s.faqQuestion}>{question}</Text>
        <Ionicons name={open ? "chevron-up" : "chevron-down"} size={18} color={Colors.textMuted} />
      </View>
      {open && <Text style={s.faqAnswer}>{answer}</Text>}
    </Pressable>
  );
}

export default function SupportScreen() {
  const { currentSubscriber, currentSupportTickets, persistEntity, refreshData } = useApp();
  const [view, setView] = useState<"list" | "create" | "detail">("list");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);

  // Creation form
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<TicketCategory>("technique");
  const [priority, setPriority] = useState<TicketPriority>("normale");

  // Reply
  const [replyText, setReplyText] = useState("");

  const selectedTicket = useMemo(
    () => currentSupportTickets.find((t) => t.id === selectedTicketId),
    [currentSupportTickets, selectedTicketId],
  );

  const conversation = useMemo(
    () => (selectedTicket ? parseConversation(selectedTicket) : []),
    [selectedTicket],
  );

  function resetForm() {
    setSubject("");
    setMessage("");
    setCategory("technique");
    setPriority("normale");
  }

  async function handleSubmit() {
    if (!currentSubscriber) return;
    if (!subject.trim() || !message.trim()) {
      Alert.alert("Erreur", "Veuillez remplir tous les champs obligatoires.");
      return;
    }
    try {
      await persistEntity("supportTickets", "create", {
        reference: `SUP-${Date.now()}`,
        subscriberId: currentSubscriber.id,
        subject: subject.trim(),
        message: message.trim(),
        status: "ouvert",
        priority,
        category,
        date: formatFrDate(new Date()),
        updatedAt: formatDateTime(new Date()),
      });
      await refreshData();
      resetForm();
      setView("list");
      Alert.alert("Support", "Votre demande a été transmise.");
    } catch {
      Alert.alert("Erreur", "Erreur lors de l'envoi.");
    }
  }

  async function handleReply() {
    if (!selectedTicket || !replyText.trim()) return;
    try {
      const timestamp = formatDateTime(new Date());
      const newResponse =
        (selectedTicket.response ? selectedTicket.response + "\n---\n" : "") +
        `[${timestamp}] ${currentSubscriber?.name || "Abonné"}: ${replyText.trim()}`;
      await persistEntity("supportTickets", "update", {
        response: newResponse,
        status: "ouvert",
        updatedAt: timestamp,
      }, selectedTicket.id);
      await refreshData();
      setReplyText("");
    } catch {
      Alert.alert("Erreur", "Erreur lors de l'envoi.");
    }
  }

  // ── TICKET DETAIL VIEW ──
  if (view === "detail" && selectedTicket) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Support & assistance" back />
      <Screen scroll={false}>
        {/* Header */}
        <Pressable onPress={() => { setView("list"); setSelectedTicketId(null); }} style={s.backLink}>
          <Ionicons name="chevron-back" size={16} color={Colors.primary} />
          <Text style={s.backLinkText}>Retour aux tickets</Text>
        </Pressable>
        <View style={s.detailHeader}>
          <View style={{ flex: 1 }}>
            <Text style={s.detailSubject} numberOfLines={1}>{selectedTicket.subject}</Text>
            <Text style={s.detailRef}>
              {selectedTicket.reference} • CRÉÉ LE {selectedTicket.date}
            </Text>
          </View>
          <View style={[s.statusDot, { backgroundColor: statusColor(selectedTicket.status) }]} />
        </View>

        {/* Badges */}
        <View style={s.badgeRow}>
          <View style={[s.badge, { backgroundColor: priorityColor(selectedTicket.priority) + "20" }]}>
            <Text style={[s.badgeText, { color: priorityColor(selectedTicket.priority) }]}>
              {selectedTicket.priority}
            </Text>
          </View>
          <View style={[s.badge, { backgroundColor: Colors.surfaceMuted }]}>
            <Text style={[s.badgeText, { color: Colors.textMuted }]}>
              {selectedTicket.category}
            </Text>
          </View>
        </View>

        {/* Conversation */}
        <FlatList
          data={conversation}
          keyExtractor={(_, i) => String(i)}
          contentContainerStyle={s.chatList}
          renderItem={({ item }) => (
            <View style={[s.bubble, item.sender === "user" ? s.bubbleUser : s.bubbleSupport]}>
              <View style={s.bubbleSenderRow}>
                <Ionicons
                  name={item.sender === "user" ? "person-outline" : "shield-checkmark-outline"}
                  size={12}
                  color={item.sender === "user" ? "rgba(255,255,255,0.8)" : Colors.textMuted}
                />
                <Text style={[s.bubbleSender, item.sender === "user" && s.bubbleSenderWhite]}>
                  {item.sender === "user" ? "Vous" : "Support Cameroon Tribune"}
                </Text>
              </View>
              <Text style={[s.bubbleText, item.sender === "user" && s.bubbleTextWhite]}>
                {item.text}
              </Text>
              <Text style={[s.bubbleDate, item.sender === "user" && { color: "rgba(255,255,255,0.6)" }]}>
                {item.date}
              </Text>
            </View>
          )}
        />

        {/* Reply area */}
        {selectedTicket.status !== "résolu" ? (
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={s.replyRow}>
              <TextInput
                style={s.replyInput}
                placeholder="Répondre..."
                placeholderTextColor={Colors.textMuted}
                value={replyText}
                onChangeText={setReplyText}
                multiline
              />
              <Pressable style={s.sendBtn} onPress={handleReply}>
                <Ionicons name="send" size={18} color="#fff" />
              </Pressable>
            </View>
          </KeyboardAvoidingView>
        ) : (
          <View style={s.resolvedBar}>
            <Text style={s.resolvedText}>
              Ce ticket a été marqué comme résolu. Si vous avez d'autres questions, merci d'ouvrir un nouveau ticket.
            </Text>
          </View>
        )}
      </Screen>
      </View>
    );
  }

  // ── CREATION FORM ──
  if (view === "create") {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Support & assistance" back />
      <Screen>
        <Pressable onPress={() => { setView("list"); resetForm(); }} style={s.backLink}>
          <Ionicons name="chevron-back" size={16} color={Colors.primary} />
          <Text style={s.backLinkText}>Retour aux tickets</Text>
        </Pressable>
        <Text style={s.createTitle}>Ouvrir un ticket</Text>
        <Text style={s.createDesc}>Détaillez votre problème pour une prise en charge rapide.</Text>

        {/* Category */}
        <Text style={s.fieldLabel}>CATÉGORIE</Text>
        <View style={s.chips}>
          {CATEGORIES.map((c) => (
            <Pressable
              key={c.value}
              style={[s.chip, category === c.value && s.chipActive]}
              onPress={() => setCategory(c.value)}
            >
              <Text style={[s.chipText, category === c.value && s.chipTextActive]}>{c.label}</Text>
            </Pressable>
          ))}
        </View>

        {/* Priority */}
        <Text style={s.fieldLabel}>URGENCE</Text>
        <View style={s.chips}>
          {PRIORITIES.map((p) => (
            <Pressable
              key={p.value}
              style={[s.chip, priority === p.value && s.chipActive]}
              onPress={() => setPriority(p.value)}
            >
              <Text style={[s.chipText, priority === p.value && s.chipTextActive]}>{p.label}</Text>
            </Pressable>
          ))}
        </View>

        <Input
          label="Sujet de la demande"
          value={subject}
          onChangeText={setSubject}
          placeholder="Ex: Impossible de télécharger l'édition du jour"
        />
        <Input
          label="Description détaillée"
          value={message}
          onChangeText={setMessage}
          placeholder="Merci de nous donner le plus de détails possible..."
          multiline
        />
        <Button label="Envoyer ma demande" onPress={handleSubmit} />
      </Screen>
      </View>
    );
  }

  // ── TICKET LIST ──
  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Support & assistance" back />
      <Screen>
      <View style={s.listHeader}>
        <View>
          <Text style={s.listTitle}>Support & Assistance</Text>
          <Text style={s.listSubtitle}>Nous sommes là pour vous aider avec votre abonnement.</Text>
        </View>
        <Button label="Nouveau Ticket" onPress={() => setView("create")} />
      </View>

      {currentSupportTickets.length === 0 ? (
        <View style={s.emptyWrap}>
          <View style={s.emptyIcon}>
            <Ionicons name="chatbubbles-outline" size={40} color={Colors.primary + "40"} />
          </View>
          <Text style={s.emptyTitle}>Aucun ticket pour le moment</Text>
          <Text style={s.emptyDesc}>
            Vous n'avez ouvert aucune demande d'assistance. Cliquez sur "Nouveau Ticket" pour commencer.
          </Text>
          <Button label="Ouvrir mon premier ticket" variant="ghost" onPress={() => setView("create")} />
        </View>
      ) : (
        currentSupportTickets.map((ticket) => (
          <Pressable
            key={ticket.id}
            onPress={() => { setSelectedTicketId(ticket.id); setView("detail"); }}
          >
            <Card style={s.ticketCard}>
              <View style={[s.ticketStatusBar, { backgroundColor: statusColor(ticket.status) }]} />
              <View style={s.ticketBody}>
                <View style={s.ticketIconWrap}>
                  <Ionicons
                    name={ticket.status === "résolu" ? "checkmark-circle-outline" : "time-outline"}
                    size={24}
                    color={ticket.status === "résolu" ? Colors.success : Colors.textMuted}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={s.ticketSubject} numberOfLines={1}>{ticket.subject}</Text>
                  <View style={s.ticketMetaRow}>
                    <Ionicons name="shield-checkmark-outline" size={12} color={Colors.textMuted} />
                    <Text style={s.ticketMeta}>{ticket.reference}</Text>
                    <Text style={s.ticketMeta}>• {ticket.date}</Text>
                    <View style={s.categoryTag}>
                      <Text style={s.categoryTagText}>{ticket.category}</Text>
                    </View>
                  </View>
                  <Text style={s.ticketPreview} numberOfLines={1}>"{ticket.message}"</Text>
                </View>
                <View style={{ alignItems: "flex-end", gap: 6 }}>
                  <View style={[s.priorityBadge, { backgroundColor: priorityColor(ticket.priority) + "20" }]}>
                    <Text style={[s.priorityBadgeText, { color: priorityColor(ticket.priority) }]}>
                      {ticket.priority.toUpperCase()}
                    </Text>
                  </View>
                  {ticket.response && (
                    <View style={s.responseIndicator}>
                      <Ionicons name="chatbubbles-outline" size={12} color={Colors.primary} />
                      <Text style={s.responseIndicatorText}>RÉPONSE</Text>
                    </View>
                  )}
                </View>
              </View>
            </Card>
          </Pressable>
        ))
      )}

      {/* ── FAQ Section ── */}
      <SectionTitle title="Questions fréquentes" />
      <Card style={{ padding: 0 }}>
        {FAQ_ITEMS.map((item, index) => (
          <FAQItem key={index} question={item.q} answer={item.a} isLast={index === FAQ_ITEMS.length - 1} />
        ))}
      </Card>

      {/* ── Info section ── */}
      <View style={s.infoGrid}>
        {[
          { icon: "shield-checkmark-outline" as const, color: "#6366f1", title: "Sécurité Garantie", desc: "Vos échanges sont cryptés et sécurisés." },
          { icon: "time-outline" as const, color: "#059669", title: "Réponse Rapide", desc: "Délai moyen de réponse inférieur à 24h." },
          { icon: "alert-circle-outline" as const, color: "#f59e0b", title: "Support Prioritaire", desc: "Les abonnés Premium sont prioritaires." },
        ].map((item) => (
          <View key={item.title} style={s.infoItem}>
            <View style={[s.infoIconWrap, { backgroundColor: "#fff" }]}>
              <Ionicons name={item.icon} size={22} color={item.color} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={s.infoTitle}>{item.title}</Text>
              <Text style={s.infoDesc}>{item.desc}</Text>
            </View>
          </View>
        ))}
      </View>
    </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  // List view
  listHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", gap: Spacing.md },
  listTitle: { fontSize: 22, fontWeight: "800", color: Colors.text },
  listSubtitle: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },

  emptyWrap: { alignItems: "center", paddingVertical: 48, gap: Spacing.md },
  emptyIcon: { width: 72, height: 72, borderRadius: 36, backgroundColor: Colors.primarySoft, alignItems: "center", justifyContent: "center" },
  emptyTitle: { fontSize: 20, fontWeight: "800", color: Colors.text },
  emptyDesc: { fontSize: 14, color: Colors.textMuted, textAlign: "center", maxWidth: 300 },

  ticketCard: { padding: 0, overflow: "hidden", position: "relative" },
  ticketStatusBar: { position: "absolute", left: 0, top: 0, bottom: 0, width: 4, borderTopLeftRadius: Radius.lg, borderBottomLeftRadius: Radius.lg },
  ticketBody: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.md, padding: Spacing.md, paddingLeft: Spacing.lg },
  ticketIconWrap: { width: 44, height: 44, borderRadius: Radius.md, backgroundColor: Colors.surfaceMuted, alignItems: "center", justifyContent: "center" },
  ticketSubject: { fontSize: 15, fontWeight: "800", color: Colors.text },
  ticketMetaRow: { flexDirection: "row", alignItems: "center", gap: 4, marginTop: 4, flexWrap: "wrap" },
  ticketMeta: { fontSize: 12, color: Colors.textMuted },
  categoryTag: { backgroundColor: Colors.surfaceMuted, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  categoryTagText: { fontSize: 12, color: Colors.textMuted },
  ticketPreview: { fontSize: 13, color: Colors.textMuted + "b0", fontStyle: "italic", marginTop: 8 },
  priorityBadge: { borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2 },
  priorityBadgeText: { fontSize: 9, fontWeight: "900", letterSpacing: 0.5 },
  responseIndicator: { flexDirection: "row", alignItems: "center", gap: 4, backgroundColor: Colors.primarySoft, borderRadius: Radius.pill, paddingHorizontal: 8, paddingVertical: 2 },
  responseIndicatorText: { fontSize: 10, fontWeight: "800", color: Colors.primary },

  // Create view
  createTitle: { fontSize: 18, fontWeight: "800", color: Colors.text },
  createDesc: { fontSize: 13, color: Colors.textMuted },
  fieldLabel: { fontSize: 12, fontWeight: "700", color: Colors.textMuted, letterSpacing: 1, marginTop: Spacing.sm },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  chip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: Colors.surface },
  chipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  chipText: { fontSize: 13, color: Colors.textMuted },
  chipTextActive: { color: Colors.primary, fontWeight: "700" },

  // Detail view
  backLink: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: Spacing.sm },
  backLinkText: { fontSize: 13, fontWeight: "700", color: Colors.primary },
  detailHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.md, paddingBottom: Spacing.sm, borderBottomWidth: 1, borderBottomColor: Colors.border },
  detailSubject: { fontSize: 15, fontWeight: "800", color: Colors.text },
  detailRef: { fontSize: 10, color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 2 },
  statusDot: { width: 10, height: 10, borderRadius: 5 },
  badgeRow: { flexDirection: "row", gap: Spacing.sm },
  badge: { borderRadius: 4, paddingHorizontal: 8, paddingVertical: 3 },
  badgeText: { fontSize: 11, fontWeight: "700" },

  chatList: { paddingVertical: Spacing.md, gap: Spacing.lg },
  bubble: { maxWidth: "80%", borderRadius: Radius.md, paddingHorizontal: 14, paddingVertical: 10 },
  bubbleUser: { alignSelf: "flex-end", backgroundColor: Colors.primary, borderBottomRightRadius: 4 },
  bubbleSupport: { alignSelf: "flex-start", backgroundColor: Colors.surfaceMuted, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: Colors.border + "30" },
  bubbleSenderRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 4 },
  bubbleSender: { fontSize: 10, fontWeight: "800", color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  bubbleSenderWhite: { color: "rgba(255,255,255,0.8)" },
  bubbleText: { fontSize: 14, color: Colors.text, lineHeight: 20 },
  bubbleTextWhite: { color: "#fff" },
  bubbleDate: { fontSize: 10, color: Colors.textMuted, marginTop: 6 },

  replyRow: { flexDirection: "row", gap: Spacing.sm, padding: Spacing.sm, borderTopWidth: 1, borderTopColor: Colors.border },
  replyInput: { flex: 1, minHeight: 44, borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, color: Colors.text, backgroundColor: Colors.surface },
  sendBtn: { width: 44, height: 44, borderRadius: Radius.sm, backgroundColor: Colors.primary, alignItems: "center", justifyContent: "center" },
  resolvedBar: { padding: Spacing.md, backgroundColor: "#ecfdf5", borderTopWidth: 1, borderTopColor: "#a7f3d0" },
  resolvedText: { fontSize: 12, color: "#047857", fontStyle: "italic", textAlign: "center" },

  // Info section
  infoGrid: { gap: Spacing.md, paddingTop: Spacing.lg, borderTopWidth: 1, borderTopColor: Colors.border },
  infoItem: { flexDirection: "row", gap: Spacing.md, padding: Spacing.md, borderRadius: Radius.md, backgroundColor: Colors.surfaceMuted + "30" },
  infoIconWrap: { width: 44, height: 44, borderRadius: Radius.sm, alignItems: "center", justifyContent: "center" },
  infoTitle: { fontSize: 14, fontWeight: "800", color: Colors.text },
  infoDesc: { fontSize: 12, color: Colors.textMuted, lineHeight: 18, marginTop: 2 },

  faqItem: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.md },
  faqItemBorder: { borderBottomWidth: 1, borderBottomColor: Colors.border },
  faqHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: Spacing.sm },
  faqQuestion: { flex: 1, fontSize: 14, fontWeight: "700", color: Colors.text },
  faqAnswer: { fontSize: 13, color: Colors.textMuted, lineHeight: 19, marginTop: Spacing.sm },
});
