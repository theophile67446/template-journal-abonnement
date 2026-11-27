import { useRef, useMemo, useState } from "react";
import { Alert, KeyboardAvoidingView, Linking, Platform, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { ASSETS } from "@/lib/helpers";
import { resolveMobilePostLogin } from "@/lib/returnUrl";
import { hasSeenOnboarding } from "@/lib/storage";

function readReturnUrlParam(
  value: string | string[] | undefined
): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value;
}

export default function LoginScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{ returnUrl?: string | string[] }>();
  const returnUrlRaw = readReturnUrlParam(params.returnUrl);
  const { login, verify2FA, requestPasswordReset } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; field: string } | null>(null);
  const [resetSending, setResetSending] = useState(false);

  // 2FA state
  const [twoFAMode, setTwoFAMode] = useState(false);
  const [twoFAEmail, setTwoFAEmail] = useState("");
  const [twoFACode, setTwoFACode] = useState(["", "", "", "", "", ""]);
  const otpRefs = useRef<(TextInput | null)[]>([]);

  function handleOtpChange(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const next = [...twoFACode];
    next[index] = value.slice(-1);
    setTwoFACode(next);
    if (error) setError(null);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  }

  function handleOtpKeyPress(index: number, key: string) {
    if (key === "Backspace" && !twoFACode[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  const canSubmitLogin = useMemo(() => email.trim().length > 4 && password.trim().length >= 6, [email, password]);
  const canSubmit2FA = useMemo(() => twoFACode.join("").length === 6, [twoFACode]);

  async function navigateAfterSubscriberLogin(
    result: { mustChangePassword?: boolean }
  ) {
    const action = resolveMobilePostLogin({
      returnUrlRaw,
      accountType: "subscriber",
      mustChangePassword: result.mustChangePassword,
    });

    if (action.kind === "must-change-password") {
      router.replace("/changer-mot-de-passe" as any);
      return;
    }

    if (action.kind === "open-ct-browser") {
      try {
        const canOpen = await Linking.canOpenURL(action.url);
        if (canOpen) {
          await Linking.openURL(action.url);
        } else {
          console.warn("[returnUrl] cannot open URL:", action.url);
        }
      } catch (error) {
        console.warn("[returnUrl] Linking.openURL failed", error);
      }
    }

    if (action.kind === "internal-route") {
      router.replace(action.route as any);
      return;
    }

    let seen = true;
    try {
      seen = await hasSeenOnboarding();
    } catch {
      /* ignore */
    }
    router.replace(seen ? "/(subscriber)/(tabs)" : ("/onboarding" as any));
  }

  async function handleLogin() {
    if (!canSubmitLogin) return;
    setError(null);
    setLoading(true);
    try {
      const result = await login(email, password);
      console.log("[CONNEXION] login result:", JSON.stringify(result));
      if (result.success) {
        if (result.accountType === "admin") {
          router.replace("/(admin)" as any);
          return;
        }
        console.log("[CONNEXION] subscriber login OK, returnUrl:", returnUrlRaw ?? "(none)");
        await navigateAfterSubscriberLogin({
          mustChangePassword: result.mustChangePassword,
        });
        return;
      }
      if (result.requires2FA) {
        setTwoFAMode(true);
        setTwoFAEmail(result.twoFAEmail || email.trim().toLowerCase());
        setTwoFACode(["", "", "", "", "", ""]);
      } else {
        setError({ message: result.message, field: "general" });
      }
    } catch (err) {
      console.error("[CONNEXION] Unexpected error:", err);
      setError({ message: "Une erreur inattendue s'est produite. Vérifiez votre connexion et réessayez.", field: "general" });
    } finally {
      setLoading(false);
    }
  }

  async function handle2FA() {
    if (!canSubmit2FA) return;
    setError(null);
    setLoading(true);
    try {
      const result = await verify2FA(twoFAEmail, twoFACode.join(""));
      if (result.success) {
        router.replace("/(admin)" as any);
      } else {
        setError({ message: result.message, field: "2fa" });
        setTwoFACode(["", "", "", "", "", ""]);
        otpRefs.current[0]?.focus();
      }
    } catch {
      setError({ message: "Erreur de vérification. Veuillez réessayer.", field: "2fa" });
    } finally {
      setLoading(false);
    }
  }

  async function handleForgotPassword() {
    if (!email.trim()) {
      Alert.alert("Identifiant oublié", "Saisissez d'abord votre adresse e-mail.");
      return;
    }
    setResetSending(true);
    try {
      const result = await requestPasswordReset(email);
      Alert.alert("Réinitialisation", result.message);
    } finally {
      setResetSending(false);
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: Colors.bg }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <PageHeader title="Connexion" />
      <Screen>
        <Card>
          <View style={styles.logoWrap}>
            <Image source={{ uri: ASSETS.logo }} style={styles.logo} contentFit="contain" />
          </View>

          <View style={styles.headerSection}>
            {twoFAMode ? (
              <>
                <Pressable onPress={() => { setTwoFAMode(false); setError(null); setTwoFACode(["", "", "", "", "", ""]); }} style={styles.backButton}>
                  <Ionicons name="arrow-back" size={16} color={Colors.textMuted} />
                  <Text style={styles.backText}>Retour</Text>
                </Pressable>
                <Text style={styles.title}>Vérification 2FA</Text>
                <Text style={styles.subtitle}>Saisissez le code à 6 chiffres depuis votre application d'authentification.</Text>
              </>
            ) : (
              <>
                <Text style={styles.title}>Connexion</Text>
                <Text style={styles.subtitle}>Saisissez vos identifiants pour accéder à votre espace sécurisé.</Text>
              </>
            )}
          </View>

          {error && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#ef4444" />
              <Text style={styles.errorText}>{error.message}</Text>
            </View>
          )}

          {twoFAMode ? (
            <>
              <View style={styles.twoFAEmailRow}>
                <Ionicons name="key-outline" size={16} color={Colors.textMuted} />
                <Text style={styles.twoFAEmailText}>{twoFAEmail}</Text>
              </View>
              <View style={styles.otpRow}>
                {twoFACode.map((digit, i) => (
                  <TextInput
                    key={i}
                    ref={(el) => { otpRefs.current[i] = el; }}
                    style={[styles.otpInput, error?.field === "2fa" && styles.otpInputError]}
                    value={digit}
                    onChangeText={(v) => handleOtpChange(i, v)}
                    onKeyPress={(e) => handleOtpKeyPress(i, e.nativeEvent.key)}
                    keyboardType="number-pad"
                    maxLength={1}
                    autoFocus={i === 0}
                    selectTextOnFocus
                  />
                ))}
              </View>
              <Button label={loading ? "Vérification..." : "Vérifier le code"} onPress={handle2FA} loading={loading} disabled={!canSubmit2FA} />
            </>
          ) : (
            <>
              <View style={styles.fieldWrap}>
                <Text style={styles.fieldLabel}>ADRESSE E-MAIL</Text>
                <View style={styles.inputRow}>
                  <Ionicons name="mail-outline" size={16} color={Colors.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={styles.textInput}
                    value={email}
                    onChangeText={(v) => { setEmail(v); if (error) setError(null); }}
                    autoCapitalize="none"
                    autoFocus={false}
                    keyboardType="email-address"
                    placeholder="nom@cameroontribune.cm"
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
              </View>

              <View style={styles.fieldWrap}>
                <View style={styles.labelRow}>
                  <Text style={styles.fieldLabel}>MOT DE PASSE</Text>
                  <Pressable onPress={handleForgotPassword} disabled={resetSending}>
                    <Text style={[styles.forgotLink, resetSending && { opacity: 0.5 }]}>
                      {resetSending ? "Envoi en cours..." : "Identifiant oublié ?"}
                    </Text>
                  </Pressable>
                </View>
                <View style={styles.inputRow}>
                  <Ionicons name="lock-closed-outline" size={16} color={Colors.textMuted} style={styles.inputIcon} />
                  <TextInput
                    style={[styles.textInput, { flex: 1 }]}
                    value={password}
                    onChangeText={(v) => { setPassword(v); if (error) setError(null); }}
                    secureTextEntry={!showPassword}
                    placeholder="••••••••"
                    placeholderTextColor={Colors.textMuted}
                  />
                  <Pressable onPress={() => setShowPassword(!showPassword)} style={styles.eyeButton}>
                    <Ionicons name={showPassword ? "eye-off-outline" : "eye-outline"} size={18} color={Colors.textMuted} />
                  </Pressable>
                </View>
              </View>

              <Pressable style={styles.rememberRow} onPress={() => setRememberMe(!rememberMe)}>
                <View style={[styles.checkbox, rememberMe && styles.checkboxChecked]}>
                  {rememberMe && <Ionicons name="checkmark" size={12} color="#fff" />}
                </View>
                <Text style={styles.rememberText}>Rester connecté durant cette session</Text>
              </Pressable>

              <Button label={loading ? "Connexion en cours..." : "Se connecter au portail"} onPress={handleLogin} loading={loading} disabled={!canSubmitLogin || loading} />
            </>
          )}
        </Card>

        <Pressable style={styles.offersLink} onPress={() => router.push("/abonnement" as never)}>
          <Ionicons name="card-outline" size={18} color={Colors.primary} />
          <Text style={styles.offersLinkText}>Découvrir les offres d&apos;abonnement</Text>
          <Ionicons name="chevron-forward" size={16} color={Colors.textMuted} />
        </Pressable>

        <View style={styles.securityBox}>
          <Ionicons name="shield-checkmark-outline" size={20} color={Colors.accent} />
          <View style={{ flex: 1 }}>
            <Text style={styles.securityTitle}>SÉCURITÉ INSTITUTIONNELLE</Text>
            <Text style={styles.securityText}>Vos transactions et sessions de lecture sont cryptées. L'accès est contrôlé pour votre protection.</Text>
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  logo: { width: 140, height: 56 },
  logoWrap: { alignItems: "center", marginBottom: Spacing.sm },
  headerSection: { marginBottom: Spacing.md, borderBottomWidth: 1, borderBottomColor: Colors.border, paddingBottom: Spacing.md },
  backButton: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: Spacing.sm },
  backText: { color: Colors.textMuted, fontSize: 13 },
  title: { color: Colors.text, fontSize: 28, fontWeight: "800" },
  subtitle: { color: Colors.textMuted, marginTop: 6, lineHeight: 20 },
  errorBox: { flexDirection: "row", alignItems: "flex-start", gap: 8, backgroundColor: "#fef2f2", borderWidth: 1, borderColor: "#fecaca", borderRadius: Radius.md, padding: 12, marginBottom: Spacing.sm },
  errorText: { color: "#b91c1c", fontSize: 13, flex: 1, lineHeight: 18 },
  fieldWrap: { marginBottom: Spacing.md },
  fieldLabel: { fontSize: 10, fontWeight: "800", letterSpacing: 1, color: Colors.textMuted, marginBottom: 6 },
  labelRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 6 },
  forgotLink: { fontSize: 12, fontWeight: "700", color: Colors.primary },
  inputRow: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, height: 44 },
  inputIcon: { marginLeft: 12 },
  textInput: { flex: 1, paddingHorizontal: 10, fontSize: 15, color: Colors.text, height: 44 },
  eyeButton: { paddingHorizontal: 12, height: 44, justifyContent: "center" },
  twoFAEmailRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, paddingVertical: 8 },
  twoFAEmailText: { color: Colors.textMuted, fontSize: 13 },
  otpRow: { flexDirection: "row", justifyContent: "center", gap: 8, marginVertical: Spacing.md },
  otpInput: { width: 44, height: 48, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, textAlign: "center", fontSize: 20, fontWeight: "700", color: Colors.text },
  otpInputError: { borderColor: "#fca5a5" },
  rememberRow: { flexDirection: "row", alignItems: "center", gap: 8, paddingVertical: 4 },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: Colors.border, alignItems: "center", justifyContent: "center" },
  checkboxChecked: { backgroundColor: Colors.primary, borderColor: Colors.primary },
  rememberText: { fontSize: 14, color: Colors.textMuted },
  offersLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    backgroundColor: Colors.primarySoft,
    borderWidth: 1,
    borderColor: Colors.border,
    borderRadius: Radius.lg,
    padding: 14,
    marginTop: Spacing.md,
  },
  offersLinkText: { flex: 1, fontSize: 14, fontWeight: "700", color: Colors.primary },
  securityBox: { flexDirection: "row", alignItems: "flex-start", gap: 12, backgroundColor: Colors.surfaceMuted, borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.lg, padding: 14, marginTop: Spacing.lg },
  securityTitle: { fontSize: 9, fontWeight: "800", letterSpacing: 2, color: Colors.text, marginBottom: 4 },
  securityText: { fontSize: 12, color: Colors.textMuted, lineHeight: 18 },
});
