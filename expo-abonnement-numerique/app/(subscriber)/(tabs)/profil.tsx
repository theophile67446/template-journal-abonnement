import { useState } from "react";
import { Alert, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Button, Card, EmptyState, Input, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { formatDateTime, formatFrDate } from "@/lib/helpers";

function getInitials(name: string) {
  return name
    .split(" ")
    .map((w) => w[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export default function ProfileScreen() {
  const { currentSubscriber, currentSupportTickets, persistEntity, refreshData, changePassword } = useApp();

  const [editOpen, setEditOpen] = useState(false);
  const [editValues, setEditValues] = useState({ name: "", email: "", phone: "", message: "" });
  const [submitLoading, setSubmitLoading] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordLoading, setPasswordLoading] = useState(false);

  if (!currentSubscriber) {
    return <Screen><EmptyState title="Compte introuvable" /></Screen>;
  }

  const subscriber = currentSubscriber;

  function openEditDialog() {
    setEditValues({
      name: subscriber.name,
      email: subscriber.email,
      phone: subscriber.phone,
      message: "",
    });
    setEditOpen(true);
  }

  async function submitChangeRequest() {
    if (!editValues.name.trim() || !editValues.email.trim()) {
      Alert.alert("Erreur", "Le nom et l'e-mail sont obligatoires.");
      return;
    }
    const hasChange =
      editValues.name.trim() !== subscriber.name ||
      editValues.email.trim().toLowerCase() !== subscriber.email.toLowerCase() ||
      editValues.phone.trim() !== subscriber.phone;
    if (!hasChange) {
      Alert.alert("Info", "Aucune modification détectée.");
      return;
    }
    setSubmitLoading(true);
    try {
      const changes: string[] = [];
      if (editValues.name.trim() !== subscriber.name)
        changes.push(`Nom : « ${subscriber.name} » → « ${editValues.name.trim()} »`);
      if (editValues.email.trim().toLowerCase() !== subscriber.email.toLowerCase())
        changes.push(`E-mail : « ${subscriber.email} » → « ${editValues.email.trim().toLowerCase()} »`);
      if (editValues.phone.trim() !== subscriber.phone)
        changes.push(`Téléphone : « ${subscriber.phone} » → « ${editValues.phone.trim()} »`);
      const body =
        `Demande de modification de mes informations personnelles :\n\n` +
        changes.join("\n") +
        (editValues.message.trim() ? `\n\nCommentaire : ${editValues.message.trim()}` : "");

      await persistEntity("supportTickets", "create", {
        reference: `SUP-${Date.now()}`,
        subscriberId: subscriber.id,
        subject: "Modification des informations du compte",
        message: body,
        status: "ouvert",
        date: formatFrDate(new Date()),
        updatedAt: formatDateTime(new Date()),
      });
      await refreshData();
      setEditOpen(false);
      Alert.alert("Succès", "Votre demande a été transmise au support. Nous traiterons vos modifications dans les meilleurs délais.");
    } catch {
      Alert.alert("Erreur", "Erreur lors de l'envoi de la demande.");
    } finally {
      setSubmitLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Mon profil" back />
      <Screen>
        {/* ── Avatar header ── */}
        <Card style={{ padding: 0, overflow: "hidden" }}>
          <LinearGradient colors={["#1b4332", "#40916c"]} style={s.headerGradient} />
          <View style={s.avatarWrap}>
            <View style={s.avatar}>
              <Text style={s.avatarText}>{getInitials(subscriber.name)}</Text>
            </View>
          </View>
          <View style={s.profileInfo}>
            <Text style={s.profileName}>{subscriber.name}</Text>
            <Text style={s.profileMeta}>
              {subscriber.email} • {subscriber.phone}
            </Text>
            <Text style={s.profileDates}>
              Membre depuis {subscriber.createdAt} • Dernier accès {subscriber.lastAccess}
            </Text>
          </View>
        </Card>

        {/* ── Personal information ── */}
        <Card>
          <View style={s.sectionHeaderRow}>
            <Text style={s.sectionTitle}>Informations personnelles</Text>
            <Button label="Demander une modification" variant="ghost" onPress={openEditDialog} />
          </View>
          <View style={s.infoGrid}>
            {[
              { label: "Nom complet", value: subscriber.name },
              { label: "Adresse e-mail", value: subscriber.email },
              { label: "Téléphone", value: subscriber.phone || "—" },
              { label: "Entreprise", value: subscriber.company || "—" },
            ].map(({ label, value }) => (
              <View key={label} style={s.infoBox}>
                <Text style={s.infoLabel}>{label}</Text>
                <Text style={s.infoValue}>{value}</Text>
              </View>
            ))}
          </View>
          <View style={s.infoWarning}>
            <Ionicons name="information-circle-outline" size={16} color="#d97706" />
            <Text style={s.infoWarningText}>
              Pour modifier vos informations, cliquez sur <Text style={{ fontWeight: "700" }}>Demander une modification</Text>.
              Votre demande sera traitée par notre équipe support.
            </Text>
          </View>
        </Card>

        {/* ── Sécurité du compte (matching web profile flow) ── */}
        <Card>
          <View style={s.sectionHeaderRow}>
            <Text style={s.sectionTitle}>Sécurité du compte</Text>
          </View>
          <Input
            label="Mot de passe actuel"
            value={passwordForm.currentPassword}
            onChangeText={(v) => setPasswordForm((p) => ({ ...p, currentPassword: v }))}
            secureTextEntry
          />
          <Input
            label="Nouveau mot de passe"
            value={passwordForm.newPassword}
            onChangeText={(v) => setPasswordForm((p) => ({ ...p, newPassword: v }))}
            secureTextEntry
          />
          <Input
            label="Confirmation"
            value={passwordForm.confirmPassword}
            onChangeText={(v) => setPasswordForm((p) => ({ ...p, confirmPassword: v }))}
            secureTextEntry
          />
          <Button
            label={passwordLoading ? "Mise à jour…" : "Mettre à jour le mot de passe"}
            variant="secondary"
            onPress={async () => {
              if (!passwordForm.currentPassword.trim() || !passwordForm.newPassword.trim() || !passwordForm.confirmPassword.trim()) {
                Alert.alert("Erreur", "Merci de renseigner les trois champs.");
                return;
              }
              if (passwordForm.newPassword !== passwordForm.confirmPassword) {
                Alert.alert("Erreur", "La confirmation ne correspond pas.");
                return;
              }
              if (!currentSubscriber) return;
              setPasswordLoading(true);
              try {
                const result = await changePassword({ currentPassword: passwordForm.currentPassword, newPassword: passwordForm.newPassword });
                if (!result?.ok) {
                  Alert.alert("Erreur", result?.error || "Mot de passe actuel incorrect.");
                  return;
                }
                await refreshData();
                setPasswordForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
                Alert.alert("Succès", "Votre mot de passe a été modifié.");
              } catch {
                Alert.alert("Erreur", "Erreur lors du changement de mot de passe.");
              } finally {
                setPasswordLoading(false);
              }
            }}
            loading={passwordLoading}
          />
        </Card>

        {/* ── Edit profile modal ── */}
        <Modal visible={editOpen} animationType="slide" transparent onRequestClose={() => setEditOpen(false)}>
          <View style={s.modalOverlay}>
            <View style={s.modalContent}>
              <View style={s.modalHeader}>
                <View style={{ flex: 1 }}>
                  <Text style={s.modalTitle}>Demander une modification</Text>
                  <Text style={s.modalDesc}>
                    Indiquez vos nouvelles informations. Notre support les appliquera après vérification.
                  </Text>
                </View>
                <Pressable onPress={() => setEditOpen(false)}>
                  <Ionicons name="close" size={22} color={Colors.textMuted} />
                </Pressable>
              </View>
              <Input
                label="Nom complet"
                value={editValues.name}
                onChangeText={(v) => setEditValues((p) => ({ ...p, name: v }))}
              />
              <Input
                label="Adresse e-mail"
                value={editValues.email}
                onChangeText={(v) => setEditValues((p) => ({ ...p, email: v }))}
                keyboardType="email-address"
              />
              <Input
                label="Téléphone"
                value={editValues.phone}
                onChangeText={(v) => setEditValues((p) => ({ ...p, phone: v }))}
                placeholder="+237 6XX XXX XXX"
              />
              <Input
                label="Commentaire (optionnel)"
                value={editValues.message}
                onChangeText={(v) => setEditValues((p) => ({ ...p, message: v }))}
                placeholder="Précisez la raison de votre demande si nécessaire..."
                multiline
              />
              <View style={s.modalTip}>
                <Ionicons name="business-outline" size={16} color="#3b82f6" />
                <Text style={s.modalTipText}>
                  Pour une modification d'entreprise affiliée, précisez-la dans le commentaire.
                </Text>
              </View>
              <View style={s.modalActions}>
                <Button label="Annuler" variant="ghost" onPress={() => setEditOpen(false)} />
                <Button
                  label={submitLoading ? "Envoi en cours…" : "Envoyer la demande"}
                  onPress={submitChangeRequest}
                  disabled={submitLoading}
                />
              </View>
            </View>
          </View>
        </Modal>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  headerGradient: { height: 100 },
  avatarWrap: { alignItems: "flex-start", marginTop: -40, paddingHorizontal: Spacing.lg },
  avatar: {
    width: 72, height: 72, borderRadius: 36,
    backgroundColor: "#fff", alignItems: "center", justifyContent: "center",
    borderWidth: 3, borderColor: "#fff",
    shadowColor: "#000", shadowOpacity: 0.15, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4,
  },
  avatarText: { fontSize: 22, fontWeight: "800", color: Colors.primary },
  profileInfo: { padding: Spacing.lg, paddingTop: Spacing.sm },
  profileName: { fontSize: 20, fontWeight: "800", color: Colors.text },
  profileMeta: { fontSize: 14, color: Colors.textMuted, marginTop: 4 },
  profileDates: { fontSize: 12, color: Colors.textMuted, marginTop: 8 },

  sectionHeaderRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: Spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: Colors.text, marginBottom: 8 },

  infoGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  infoBox: {
    width: "47%", borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border,
    backgroundColor: Colors.surfaceMuted + "60", paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
  },
  infoLabel: { fontSize: 11, color: Colors.textMuted },
  infoValue: { fontSize: 14, fontWeight: "700", color: Colors.text, marginTop: 4 },

  infoWarning: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    borderRadius: Radius.sm, borderWidth: 1, borderColor: "#fde68a",
    backgroundColor: "#fef3c7", padding: Spacing.md, marginTop: Spacing.sm,
  },
  infoWarningText: { flex: 1, fontSize: 12, color: "#92400e", lineHeight: 18 },

  modalOverlay: {
    flex: 1, backgroundColor: "rgba(0,0,0,0.4)",
    justifyContent: "center", padding: Spacing.lg,
  },
  modalContent: {
    backgroundColor: "#fff", borderRadius: Radius.lg,
    padding: Spacing.lg, gap: Spacing.md,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", gap: Spacing.md },
  modalTitle: { fontSize: 16, fontWeight: "800", color: Colors.text },
  modalDesc: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  modalTip: {
    flexDirection: "row", alignItems: "flex-start", gap: 8,
    borderRadius: Radius.sm, borderWidth: 1, borderColor: "#bfdbfe",
    backgroundColor: "#dbeafe", padding: Spacing.md,
  },
  modalTipText: { flex: 1, fontSize: 12, color: "#1e40af", lineHeight: 18 },
  modalActions: { flexDirection: "row", justifyContent: "flex-end", gap: Spacing.md },
});
