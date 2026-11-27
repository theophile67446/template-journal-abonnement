import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Hero, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";

const CRITERIA = [
  { label: "Au moins 8 caractères", test: (p: string) => p.length >= 8 },
  { label: "Une lettre majuscule", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Un chiffre", test: (p: string) => /\d/.test(p) },
];

function getStrength(p: string) {
  const score = CRITERIA.filter((c) => c.test(p)).length;
  if (score <= 1) return { label: "Faible", color: "#ef4444", bars: 1 };
  if (score === 2) return { label: "Moyen", color: "#f59e0b", bars: 2 };
  if (score === 3) return { label: "Bon", color: "#22c55e", bars: 3 };
  return { label: "Excellent", color: "#22c55e", bars: 3 };
}

export default function ChangePasswordScreen() {
  const router = useRouter();
  const { changePassword, logout, session } = useApp();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => getStrength(newPassword), [newPassword]);
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  const criteriaMet = CRITERIA.every((c) => c.test(newPassword));
  const canSubmit = criteriaMet && !mismatch && confirmPassword.length > 0;

  async function handleSubmit() {
    if (!canSubmit) return;
    if (newPassword !== confirmPassword) { setError("Les mots de passe ne correspondent pas."); return; }
    setError(null);
    setLoading(true);
    try {
      const result = await changePassword({ newPassword });
      if (!result?.ok) {
        setError(result?.error || result?.message || "Erreur lors du changement de mot de passe.");
        return;
      }
      await logout();
      router.replace("/connexion?passwordChanged=1" as any);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors du changement de mot de passe.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Changement de mot de passe" />
      <Screen>
        <Hero
          title="Nouveau mot de passe"
          subtitle="Votre compte nécessite la définition d'un nouveau mot de passe avant de continuer."
        />

        <Card>
          <Ionicons name="key-outline" size={28} color={Colors.primary} style={{ alignSelf: "center", marginBottom: 8 }} />
          <Text style={s.cardTitle}>Définissez votre mot de passe</Text>
          {session?.email ? (
            <Text style={s.emailText}>Compte : {session.email}</Text>
          ) : null}

          {error && (
            <View style={s.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#ef4444" />
              <Text style={s.errorText}>{error}</Text>
            </View>
          )}

          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>NOUVEAU MOT DE PASSE</Text>
            <View style={s.inputRow}>
              <TextInput
                style={s.textInput}
                value={newPassword}
                onChangeText={(v) => { setNewPassword(v); setError(null); }}
                secureTextEntry={!showNew}
                placeholder="Minimum 8 caractères"
                placeholderTextColor={Colors.textMuted}
                autoFocus
              />
              <Pressable onPress={() => setShowNew(!showNew)} style={s.eyeButton}>
                <Ionicons name={showNew ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
              </Pressable>
            </View>
          </View>

          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>CONFIRMER LE MOT DE PASSE</Text>
            <View style={s.inputRow}>
              <TextInput
                style={s.textInput}
                value={confirmPassword}
                onChangeText={(v) => { setConfirmPassword(v); setError(null); }}
                secureTextEntry={!showConfirm}
                placeholder="Retapez le mot de passe"
                placeholderTextColor={Colors.textMuted}
              />
              <Pressable onPress={() => setShowConfirm(!showConfirm)} style={s.eyeButton}>
                <Ionicons name={showConfirm ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
              </Pressable>
            </View>
            {mismatch && <Text style={s.mismatchText}>Les mots de passe ne correspondent pas.</Text>}
          </View>

          {newPassword.length > 0 && (
            <>
              <View style={s.strengthRow}>
                {[1, 2, 3].map((bar) => (
                  <View key={bar} style={[s.strengthBar, { backgroundColor: bar <= strength.bars ? strength.color : Colors.border }]} />
                ))}
              </View>
              <Text style={[s.strengthLabel, { color: strength.color }]}>Force : {strength.label}</Text>
            </>
          )}

          <Text style={s.criteriaTitle}>Critères requis :</Text>
          {CRITERIA.map((c) => (
            <View key={c.label} style={s.criteriaRow}>
              <Ionicons
                name={c.test(newPassword) ? "checkmark-circle" : "ellipse-outline"}
                size={16}
                color={c.test(newPassword) ? "#22c55e" : Colors.textMuted}
              />
              <Text style={[s.criteriaText, c.test(newPassword) && { color: "#22c55e" }]}>{c.label}</Text>
            </View>
          ))}

          <View style={s.historyNote}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.textMuted} />
            <Text style={s.historyNoteText}>Vous ne pouvez pas réutiliser l'un de vos 3 derniers mots de passe.</Text>
          </View>

          <Button
            label={loading ? "Mise à jour..." : "Définir mon mot de passe"}
            onPress={handleSubmit}
            loading={loading}
            disabled={!canSubmit || loading}
          />
        </Card>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  cardTitle: { fontSize: 20, fontWeight: "800", color: Colors.text, textAlign: "center", marginBottom: 4 },
  emailText: { fontSize: 13, color: Colors.primary, fontWeight: "600", textAlign: "center", marginBottom: Spacing.md },
  errorBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca", borderRadius: Radius.md, padding: 12, marginBottom: Spacing.sm },
  errorText: { color: "#b91c1c", fontSize: 13, flex: 1, lineHeight: 18 },
  fieldWrap: { marginBottom: Spacing.md },
  fieldLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 1, color: Colors.textMuted, marginBottom: 6 },
  inputRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, height: 44 },
  textInput: { flex: 1, paddingHorizontal: 12, fontSize: 15, color: Colors.text, height: 44 },
  eyeButton: { paddingHorizontal: 12, height: 44, justifyContent: "center" },
  mismatchText: { color: "#ef4444", fontSize: 12, marginTop: 4 },
  strengthRow: { flexDirection: "row", gap: 4, marginBottom: 4 },
  strengthBar: { flex: 1, height: 4, borderRadius: 2 },
  strengthLabel: { fontSize: 12, fontWeight: "600", marginBottom: Spacing.sm },
  criteriaTitle: { fontSize: 12, fontWeight: "700", color: Colors.text, marginBottom: 8 },
  criteriaRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 6 },
  criteriaText: { fontSize: 13, color: Colors.textMuted },
  historyNote: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: Colors.surfaceMuted, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, padding: 10, marginTop: Spacing.sm, marginBottom: Spacing.md },
  historyNoteText: { fontSize: 12, color: Colors.textMuted, flex: 1, lineHeight: 17 },
});
