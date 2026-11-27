import { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Hero, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";

type Step = "welcome" | "password" | "success" | "error";

const CRITERIA = [
  { label: "Au moins 8 caractères", test: (p: string) => p.length >= 8 },
  { label: "Une lettre majuscule", test: (p: string) => /[A-Z]/.test(p) },
  { label: "Un chiffre", test: (p: string) => /\d/.test(p) },
  { label: "Un caractère spécial (!@#$...)", test: (p: string) => /[^a-zA-Z0-9]/.test(p) },
];

function getStrength(p: string) {
  const score = CRITERIA.filter((c) => c.test(p)).length;
  if (score <= 1) return { label: "Faible", color: "#ef4444", bars: 1 };
  if (score === 2) return { label: "Moyen", color: "#f59e0b", bars: 2 };
  if (score === 3) return { label: "Bon", color: "#84cc16", bars: 3 };
  return { label: "Excellent", color: "#22c55e", bars: 4 };
}

export default function FirstLoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ email?: string; token?: string }>();
  const { resetPassword } = useApp();
  const [step, setStep] = useState<Step>(params.token ? "welcome" : "error");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);

  const strength = useMemo(() => getStrength(newPassword), [newPassword]);
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  async function handleSubmit() {
    if (newPassword.length < 8 || mismatch || !params.email || !params.token) return;
    setLoading(true);
    try {
      await resetPassword({ email: params.email, token: params.token, newPassword });
      setStep("success");
    } catch {
      setStep("error");
    } finally {
      setLoading(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Première connexion" back />
      <Screen>
        <Hero title="Première connexion" subtitle="Créez votre mot de passe personnel pour accéder à vos éditions numériques." />

        {/* Step indicator */}
        <View style={styles.stepRow}>
          {[1, 2, 3].map((num) => {
            const done = (num === 1 && step !== "welcome") || (num === 2 && step === "success") || (num === 3 && step === "success");
            const active = (num === 1 && step === "welcome") || (num === 2 && step === "password") || (num === 3 && step === "success");
            return (
              <View key={num} style={styles.stepItem}>
                <View style={[styles.stepCircle, active && styles.stepCircleActive, done && styles.stepCircleDone]}>
                  {done ? <Ionicons name="checkmark" size={14} color="#fff" /> : <Text style={[styles.stepNum, (active || done) && { color: "#fff" }]}>{num}</Text>}
                </View>
                <Text style={[styles.stepLabel, active && { color: Colors.primary, fontWeight: "700" }]}>
                  {num === 1 ? "Bienvenue" : num === 2 ? "Mot de passe" : "Terminé"}
                </Text>
              </View>
            );
          })}
        </View>

        <Card>
          {step === "welcome" && (
            <>
              <Ionicons name="sparkles" size={28} color={Colors.accent} style={{ alignSelf: "center", marginBottom: 8 }} />
              <Text style={styles.cardTitle}>Bienvenue !</Text>
              <Text style={styles.cardText}>
                Votre compte Cameroon Tribune a été créé par notre équipe. Pour commencer, définissez un mot de passe personnel et sécurisé.
              </Text>
              {params.email ? <Text style={styles.emailBadge}>Compte : {params.email}</Text> : null}
              <Button label="Créer mon mot de passe" onPress={() => setStep("password")} />
            </>
          )}

          {step === "password" && (
            <>
              <Ionicons name="key-outline" size={28} color={Colors.primary} style={{ alignSelf: "center", marginBottom: 8 }} />
              <Text style={styles.cardTitle}>Nouveau mot de passe</Text>
              <Text style={styles.cardText}>Choisissez un mot de passe personnel et sécurisé.</Text>

              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>NOUVEAU MOT DE PASSE</Text>
                <View style={styles.inputRow}>
                  <TextInput
                    style={styles.textInput}
                    value={newPassword}
                    onChangeText={setNewPassword}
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
                    onChangeText={setConfirmPassword}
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

              <Text style={styles.criteriaTitle}>Critères requis :</Text>
              {CRITERIA.map((c) => (
                <View key={c.label} style={styles.criteriaRow}>
                  <Ionicons name={c.test(newPassword) ? "checkmark-circle" : "ellipse-outline"} size={16} color={c.test(newPassword) ? "#22c55e" : Colors.textMuted} />
                  <Text style={[styles.criteriaText, c.test(newPassword) && { color: "#22c55e" }]}>{c.label}</Text>
                </View>
              ))}

              <Button label={loading ? "Création..." : "Créer mon mot de passe"} onPress={handleSubmit} loading={loading} disabled={newPassword.length < 8 || mismatch} />
            </>
          )}

          {step === "success" && (
            <>
              <View style={styles.successIcon}>
                <Ionicons name="checkmark" size={32} color="#fff" />
              </View>
              <Text style={styles.cardTitle}>Tout est prêt !</Text>
              <Text style={styles.cardText}>Votre mot de passe a été créé avec succès. Vous pouvez maintenant vous connecter à votre espace abonné.</Text>
              <Button label="Se connecter" onPress={() => router.replace("/connexion")} />
            </>
          )}

          {step === "error" && (
            <>
              <View style={styles.errorIcon}>
                <Ionicons name="alert-circle" size={32} color="#ef4444" />
              </View>
              <Text style={styles.cardTitle}>Lien invalide</Text>
              <Text style={styles.cardText}>Ce lien de configuration est invalide ou a expiré. Contactez votre administrateur pour obtenir un nouveau lien.</Text>
              <Button label="Retour à la connexion" onPress={() => router.replace("/connexion")} />
            </>
          )}
        </Card>
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  stepRow: { flexDirection: "row", justifyContent: "center", gap: 24, marginVertical: Spacing.lg },
  stepItem: { alignItems: "center", gap: 6 },
  stepCircle: { width: 28, height: 28, borderRadius: 14, backgroundColor: Colors.surfaceMuted, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: Colors.border },
  stepCircleActive: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  stepCircleDone: { backgroundColor: "#22c55e", borderColor: "#22c55e" },
  stepNum: { fontSize: 12, fontWeight: "700", color: Colors.textMuted },
  stepLabel: { fontSize: 11, color: Colors.textMuted },
  cardTitle: { fontSize: 22, fontWeight: "800", color: Colors.text, textAlign: "center", marginBottom: 8 },
  cardText: { fontSize: 14, color: Colors.textMuted, textAlign: "center", lineHeight: 20, marginBottom: Spacing.md },
  emailBadge: { fontSize: 13, color: Colors.primary, fontWeight: "600", textAlign: "center", marginBottom: Spacing.md },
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
  successIcon: { width: 56, height: 56, borderRadius: 28, backgroundColor: "#22c55e", alignItems: "center", justifyContent: "center", alignSelf: "center", marginBottom: Spacing.md },
  errorIcon: { alignSelf: "center", marginBottom: Spacing.md },
});
