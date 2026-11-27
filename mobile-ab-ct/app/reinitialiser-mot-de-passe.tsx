import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Hero, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";

type Step = "form" | "success";

function getStrength(p: string) {
  let score = 0;
  if (p.length >= 8) score++;
  if (/[A-Z]/.test(p)) score++;
  if (/\d/.test(p)) score++;
  if (/[^a-zA-Z0-9]/.test(p)) score++;
  if (score <= 1) return { label: "Faible", color: "#ef4444", bars: 1 };
  if (score === 2) return { label: "Moyen", color: "#f59e0b", bars: 2 };
  if (score === 3) return { label: "Bon", color: "#84cc16", bars: 3 };
  return { label: "Excellent", color: "#22c55e", bars: 4 };
}

export default function ResetPasswordScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string; email?: string }>();
  const { resetPassword } = useApp();
  const [step, setStep] = useState<Step>("form");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invalidLink = !params.token || !params.email;
  const strength = useMemo(() => getStrength(newPassword), [newPassword]);
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  async function handleSubmit() {
    if (!params.email || !params.token) return;
    if (newPassword.length < 8) { setError("Le mot de passe doit contenir au moins 8 caractères."); return; }
    if (!/[A-Z]/.test(newPassword)) { setError("Le mot de passe doit contenir au moins une majuscule."); return; }
    if (!/\d/.test(newPassword)) { setError("Le mot de passe doit contenir au moins un chiffre."); return; }
    if (newPassword !== confirmPassword) { setError("Les mots de passe ne correspondent pas."); return; }
    setError(null);
    setLoading(true);
    try {
      await resetPassword({ email: params.email, token: params.token, newPassword });
      setStep("success");
    } catch {
      setError("Erreur lors de la réinitialisation du mot de passe.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Réinitialisation" back />
      <Screen>
        <Hero title="Réinitialisation" subtitle="Définissez un nouveau mot de passe sécurisé pour accéder à votre espace abonné." />

        <Card>
          {invalidLink ? (
            <>
              <View style={styles.errorIconWrap}>
                <Ionicons name="alert-circle" size={36} color="#ef4444" />
              </View>
              <Text style={styles.cardTitle}>Lien invalide</Text>
              <Text style={styles.cardText}>Ce lien de réinitialisation est invalide ou incomplet. Veuillez refaire une demande de réinitialisation depuis la page de connexion.</Text>
              <Button label="Retour à la connexion" onPress={() => router.replace("/connexion")} />
            </>
          ) : step === "form" ? (
            <>
              <Ionicons name="key-outline" size={28} color={Colors.primary} style={{ alignSelf: "center", marginBottom: 8 }} />
              <Text style={styles.cardTitle}>Nouveau mot de passe</Text>
              <Text style={styles.cardSubhead}>Choisissez un mot de passe sécurisé</Text>
              <Text style={styles.emailText}>pour le compte {params.email}</Text>

              {error && (
                <View style={styles.errorBox}>
                  <Ionicons name="alert-circle" size={16} color="#ef4444" />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              )}

              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>NOUVEAU MOT DE PASSE</Text>
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.textInput}
                    value={newPassword}
                    onChangeText={(v) => { setNewPassword(v); setError(null); }}
                    secureTextEntry={!showNew}
                    placeholder="Minimum 8 caractères"
                    placeholderTextColor={Colors.textMuted}
                  />
                  <Pressable onPress={() => setShowNew(!showNew)} style={styles.eyeButton}>
                    <Ionicons name={showNew ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
                  </Pressable>
                </View>
              </View>

              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>CONFIRMER LE MOT DE PASSE</Text>
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.textInput}
                    value={confirmPassword}
                    onChangeText={(v) => { setConfirmPassword(v); setError(null); }}
                    secureTextEntry={!showConfirm}
                    placeholder="Retapez le mot de passe"
                    placeholderTextColor={Colors.textMuted}
                  />
                  <Pressable onPress={() => setShowConfirm(!showConfirm)} style={styles.eyeButton}>
                    <Ionicons name={showConfirm ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
                  </Pressable>
                </View>
                {mismatch && <Text style={styles.mismatchText}>Les mots de passe ne correspondent pas.</Text>}
              </View>

              {newPassword.length > 0 && (
                <>
                  <View style={styles.strengthRow}>
                    {[1, 2, 3, 4].map((bar) => (
                      <View key={bar} style={[styles.strengthBar, { backgroundColor: bar <= strength.bars ? strength.color : Colors.border }]} />
                    ))}
                  </View>
                  <Text style={[styles.strengthLabel, { color: strength.color }]}>Force : {strength.label}</Text>
                </>
              )}

              <View style={styles.historyNote}>
                <Ionicons name="information-circle-outline" size={16} color={Colors.textMuted} />
                <Text style={styles.historyNoteText}>Vous ne pouvez pas réutiliser l'un de vos 3 derniers mots de passe.</Text>
              </View>

              <Button label={loading ? "Réinitialisation..." : "Réinitialiser le mot de passe"} onPress={handleSubmit} loading={loading} disabled={newPassword.length < 8 || mismatch} />

              <Pressable onPress={() => router.replace("/connexion")} style={styles.backLink}>
                <Text style={styles.backLinkText}>Retour à la connexion</Text>
              </Pressable>

              <View style={styles.tipsBox}>
                <Ionicons name="shield-checkmark-outline" size={18} color={Colors.accent} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.tipsTitle}>Conseils de sécurité</Text>
                  <Text style={styles.tipsText}>Utilisez au moins 8 caractères avec des majuscules, chiffres et caractères spéciaux. Ne réutilisez pas un mot de passe déjà utilisé ailleurs.</Text>
                </View>
              </View>
            </>
          ) : (
            <>
              <View style={styles.successIcon}>
                <Ionicons name="checkmark" size={32} color="#fff" />
              </View>
              <Text style={styles.cardTitle}>Mot de passe réinitialisé !</Text>
              <Text style={styles.cardText}>Votre mot de passe a été mis à jour avec succès. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.</Text>
              <Button label="Se connecter" onPress={() => router.replace("/connexion")} />
            </>
          )}
        </Card>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  cardTitle: { fontSize: 22, fontWeight: "800", color: Colors.text, textAlign: "center", marginBottom: 8 },
  cardSubhead: { fontSize: 14, color: Colors.textMuted, textAlign: "center" },
  cardText: { fontSize: 14, color: Colors.textMuted, textAlign: "center", lineHeight: 20, marginBottom: Spacing.md },
  emailText: { fontSize: 13, color: Colors.primary, fontWeight: "600", textAlign: "center", marginBottom: Spacing.md },
  errorIconWrap: { alignSelf: "center", marginBottom: Spacing.md },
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
  strengthLabel: { fontSize: 12, fontWeight: "600", marginBottom: Spacing.md },
  backLink: { alignSelf: "center", marginTop: Spacing.sm },
  backLinkText: { color: Colors.primary, fontSize: 13, fontWeight: "600" },
  historyNote: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: Colors.surfaceMuted, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, padding: 10, marginBottom: Spacing.md },
  historyNoteText: { fontSize: 12, color: Colors.textMuted, flex: 1, lineHeight: 17 },
  tipsBox: { flexDirection: "row", alignItems: "flex-start", gap: 10, backgroundColor: Colors.surfaceMuted, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, padding: 12, marginTop: Spacing.lg },
  tipsTitle: { fontSize: 12, fontWeight: "700", color: Colors.text, marginBottom: 4 },
  tipsText: { fontSize: 12, color: Colors.textMuted, lineHeight: 18 },
  successIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#22c55e", alignItems: "center", justifyContent: "center", alignSelf: "center", marginBottom: Spacing.md },
});
