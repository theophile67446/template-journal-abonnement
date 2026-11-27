import { useMemo, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Screen } from "@/components/ct-ui";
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
  return { label: "Bon", color: "#22c55e", bars: 3 };
}

export default function SecurityScreen() {
  const { changePassword } = useApp();
  const [form, setForm] = useState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => getStrength(form.newPassword), [form.newPassword]);
  const mismatch = form.confirmPassword.length > 0 && form.newPassword !== form.confirmPassword;
  const criteriaMet = CRITERIA.every((c) => c.test(form.newPassword));

  async function handleChangePassword() {
    if (!form.currentPassword.trim()) {
      setError("Le mot de passe actuel est requis.");
      return;
    }
    if (!criteriaMet) {
      setError("Le nouveau mot de passe ne respecte pas les critères de sécurité.");
      return;
    }
    if (mismatch || form.newPassword !== form.confirmPassword) {
      setError("La confirmation ne correspond pas au nouveau mot de passe.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      if (!result?.ok) {
        setError(result?.error || result?.message || "Erreur lors du changement de mot de passe.");
        return;
      }
      setForm({ currentPassword: "", newPassword: "", confirmPassword: "" });
      Alert.alert("Succès", "Votre mot de passe a été modifié avec succès.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur lors du changement de mot de passe.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Sécurité" back />
      <Screen>
        {/* ── Password change ── */}
        <Card>
          <View style={s.sectionHeader}>
            <Ionicons name="lock-closed-outline" size={20} color={Colors.primary} />
            <Text style={s.sectionTitle}>Changer le mot de passe</Text>
          </View>
          <Text style={s.sectionDesc}>
            Le mot de passe actuel est vérifié côté serveur. Le nouveau mot de passe doit contenir au moins 8 caractères, une majuscule et un chiffre.
          </Text>

          {error && (
            <View style={s.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#ef4444" />
              <Text style={s.errorText}>{error}</Text>
            </View>
          )}

          {/* Current password */}
          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>MOT DE PASSE ACTUEL</Text>
            <View style={s.inputRow}>
              <TextInput
                style={s.textInput}
                value={form.currentPassword}
                onChangeText={(v) => { setForm((p) => ({ ...p, currentPassword: v })); setError(null); }}
                secureTextEntry={!showCurrent}
                placeholder="Votre mot de passe actuel"
                placeholderTextColor={Colors.textMuted}
              />
              <Pressable onPress={() => setShowCurrent(!showCurrent)} style={s.eyeButton}>
                <Ionicons name={showCurrent ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
              </Pressable>
            </View>
          </View>

          {/* New password */}
          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>NOUVEAU MOT DE PASSE</Text>
            <View style={s.inputRow}>
              <TextInput
                style={s.textInput}
                value={form.newPassword}
                onChangeText={(v) => { setForm((p) => ({ ...p, newPassword: v })); setError(null); }}
                secureTextEntry={!showNew}
                placeholder="Minimum 8 caractères"
                placeholderTextColor={Colors.textMuted}
              />
              <Pressable onPress={() => setShowNew(!showNew)} style={s.eyeButton}>
                <Ionicons name={showNew ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
              </Pressable>
            </View>
          </View>

          {/* Confirm password */}
          <View style={s.fieldWrap}>
            <Text style={s.fieldLabel}>CONFIRMATION</Text>
            <View style={s.inputRow}>
              <TextInput
                style={s.textInput}
                value={form.confirmPassword}
                onChangeText={(v) => { setForm((p) => ({ ...p, confirmPassword: v })); setError(null); }}
                secureTextEntry={!showConfirm}
                placeholder="Retapez le nouveau mot de passe"
                placeholderTextColor={Colors.textMuted}
              />
              <Pressable onPress={() => setShowConfirm(!showConfirm)} style={s.eyeButton}>
                <Ionicons name={showConfirm ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
              </Pressable>
            </View>
            {mismatch && <Text style={s.mismatchText}>Les mots de passe ne correspondent pas.</Text>}
          </View>

          {/* Strength + criteria */}
          {form.newPassword.length > 0 && (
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
                name={c.test(form.newPassword) ? "checkmark-circle" : "ellipse-outline"}
                size={16}
                color={c.test(form.newPassword) ? "#22c55e" : Colors.textMuted}
              />
              <Text style={[s.criteriaText, c.test(form.newPassword) && { color: "#22c55e" }]}>{c.label}</Text>
            </View>
          ))}

          <View style={s.historyNote}>
            <Ionicons name="information-circle-outline" size={16} color={Colors.textMuted} />
            <Text style={s.historyNoteText}>Vous ne pouvez pas réutiliser l'un de vos 3 derniers mots de passe.</Text>
          </View>

          <Button
            label={loading ? "Mise à jour en cours…" : "Mettre à jour le mot de passe"}
            onPress={handleChangePassword}
            loading={loading}
            disabled={loading}
          />
        </Card>

        {/* ── Security tips ── */}
        <Card>
          <View style={s.sectionHeader}>
            <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primary} />
            <Text style={s.sectionTitle}>Conseils de sécurité</Text>
          </View>
          {[
            "Utilisez un mot de passe unique pour chaque service",
            "Combinez lettres, chiffres et caractères spéciaux",
            "Ne partagez jamais votre mot de passe",
            "Changez votre mot de passe régulièrement",
          ].map((tip, i) => (
            <View key={i} style={s.tipRow}>
              <Ionicons name="checkmark-circle" size={16} color={Colors.success} />
              <Text style={s.tipText}>{tip}</Text>
            </View>
          ))}
        </Card>
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  sectionHeader: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  sectionTitle: { fontSize: 16, fontWeight: "800", color: Colors.text },
  sectionDesc: { fontSize: 13, color: Colors.textMuted, lineHeight: 19, marginTop: 4 },
  errorBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca", borderRadius: Radius.md, padding: 12, marginTop: Spacing.sm, marginBottom: Spacing.sm },
  errorText: { color: "#b91c1c", fontSize: 13, flex: 1, lineHeight: 18 },
  fieldWrap: { marginBottom: Spacing.md, marginTop: Spacing.sm },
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
  tipRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm, paddingVertical: 4 },
  tipText: { fontSize: 13, color: Colors.textMuted, flex: 1 },
});
