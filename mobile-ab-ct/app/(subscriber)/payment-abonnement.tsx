import { useState, useMemo } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Card } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { apiRenewalIntents } from "@/lib/api";
import { addMonthsToDate, formatDateTime, formatFrDate } from "@/lib/helpers";
import { resolveRenewalStrategy } from "@/lib/renewal-strategy";

const omLogo = require("@/assets/images/om.png");
const momoLogo = require("@/assets/images/momo.png");
const cardLogo = require("@/assets/images/card.webp");

const ALL_PAYMENT_METHODS = [
  { id: "om", name: "Orange Money", logo: omLogo, color: "#ff7900" },
  { id: "momo", name: "MTN Mobile Money", logo: momoLogo, color: "#004f9f" },
  { id: "card", name: "Carte Bancaire", logo: cardLogo, color: "#1e3a8a" },
];

export default function PaymentAbonnementScreen() {
  const router = useRouter();
  const { offerId } = useLocalSearchParams<{ offerId: string }>();

  const {
    offers,
    subscriptions,
    settings,
    currentSubscriber,
    renewalIntents,
    paymentTransactions,
    persistEntity,
    refreshData,
  } = useApp();

  const offer = useMemo(
    () => offers.find((o) => o.id.toString() === offerId?.toString() && o.active !== false),
    [offers, offerId]
  );

  const hasPendingRenewal = useMemo(() => {
    if (!currentSubscriber) return false;
    return (
      paymentTransactions.some(
        (t) =>
          t.subscriberId === currentSubscriber.id &&
          ["initiated", "pending_user_action", "pending_provider"].includes(t.status)
      ) ||
      renewalIntents.some(
        (i) =>
          i.subscriberId === currentSubscriber.id &&
          ["draft", "pending_payment", "paid"].includes(i.status)
      )
    );
  }, [currentSubscriber, paymentTransactions, renewalIntents]);

  const renewalStrategy = useMemo(() => {
    if (!currentSubscriber) return null;
    return resolveRenewalStrategy({
      subscriberId: currentSubscriber.id,
      subscriptions,
      subscriberStatus: currentSubscriber.status,
      hasPendingRenewal,
    });
  }, [currentSubscriber, subscriptions, hasPendingRenewal]);

  const PAYMENT_METHODS = useMemo(() => {
    const methods = [...ALL_PAYMENT_METHODS];
    if (settings?.paymentOrangeMoneyEnabled === false)
      return methods.filter((m) => m.id !== "om");
    if (settings?.paymentMtnMomoEnabled === false)
      return methods.filter((m) => m.id !== "momo");
    return methods;
  }, [settings]);

  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0]?.id ?? "om");
  const [phone, setPhone] = useState("");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvv, setCardCvv] = useState("");
  const [loading, setLoading] = useState(false);
  const [pendingTransaction, setPendingTransaction] = useState<{ reference: string; phone?: string } | null>(null);

  const useTransactionalFlow =
    settings?.renewalV2Enabled === true && settings?.paymentTransactionsEnabled === true;

  if (!offer) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title="Paiement" back />
        <View style={s.centered}>
          <Ionicons name="alert-circle-outline" size={48} color={Colors.textMuted} />
          <Text style={s.emptyText}>Offre introuvable ou inactive.</Text>
          <Pressable style={s.backBtn} onPress={() => router.back()}>
            <Text style={s.backBtnText}>Retour</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  if (pendingTransaction) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title="Paiement" />
        <View style={s.centered}>
          <Ionicons name="time" size={64} color="#f59e0b" />
          <Text style={s.successTitle}>Paiement en attente</Text>
          <Text style={s.successText}>
            Votre demande de renouvellement a été initiée.{"\n"}
            Confirmez le paiement sur votre téléphone si une notification vous a été envoyée.
          </Text>
          <View style={s.refBox}>
            <Text style={s.refLabel}>Référence</Text>
            <Text style={s.refValue}>{pendingTransaction.reference}</Text>
            {pendingTransaction.phone ? (
              <Text style={s.refPhone}>{pendingTransaction.phone}</Text>
            ) : null}
          </View>
          <Text style={s.refNote}>
            Conservez cette référence. Le support peut l'utiliser pour finaliser l'activation si nécessaire.
          </Text>
          <Pressable style={s.doneBtn} onPress={() => router.replace("/(subscriber)/(tabs)/abonnement" as any)}>
            <Text style={s.doneBtnText}>Retour à mon abonnement</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  async function handlePay() {
    if (!offer) return;
    if (!currentSubscriber) {
      Alert.alert("Erreur", "Session expirée. Veuillez vous reconnecter.");
      return;
    }

    if (renewalStrategy?.mode === "blocked") {
      const msg =
        renewalStrategy.blockedReason === "subscriber_suspended"
          ? "Compte suspendu : contactez le support pour réactiver votre abonnement."
          : renewalStrategy.blockedReason === "renewal_too_early"
          ? `Renouvellement possible à partir du ${renewalStrategy.eligibleRenewalDate}.`
          : renewalStrategy.blockedReason === "renewal_pending"
          ? "Un réabonnement est déjà en cours de vérification."
          : "Abonnement suspendu : contactez le support.";
      Alert.alert("Renouvellement bloqué", msg);
      return;
    }

    if (method === "om" || method === "momo") {
      if (phone.length < 9) {
        Alert.alert("Erreur", "Numéro de téléphone invalide (9 chiffres requis).");
        return;
      }
    } else {
      if (cardNumber.replace(/\s/g, "").length < 16) {
        Alert.alert("Erreur", "Numéro de carte invalide.");
        return;
      }
      if (cardExpiry.length < 5) {
        Alert.alert("Erreur", "Date d'expiration invalide.");
        return;
      }
      if (cardCvv.length < 3) {
        Alert.alert("Erreur", "CVV invalide.");
        return;
      }
    }

    setLoading(true);

    if (useTransactionalFlow) {
      try {
        const intentRes = await apiRenewalIntents.start({
          subscriberId: currentSubscriber.id,
          offerId: offer.id,
          sourceChannel: "mobile",
        });
        const intentId = intentRes?.data?.id ?? intentRes?.id;
        if (!intentId) throw new Error("Impossible de préparer le renouvellement.");

        const txRes = await apiRenewalIntents.initiatePayment(intentId, {
          method: method as any,
          provider: method === "momo" ? "mtn_momo" : method === "om" ? "orange_money" : "stripe",
          phoneNumber: (method === "om" || method === "momo") ? `+237${phone}` : undefined,
          idempotencyKey: `${currentSubscriber.id}:${offer.id}:${method}:${phone || "card"}`,
        });
        const txData = txRes?.data ?? txRes;
        const reference = txData?.internalReference ?? txData?.id ?? "—";
        const txPhone = txData?.phoneNumber;

        await persistEntity("notifications", "create", {
          subscriberId: currentSubscriber.id,
          title: "Paiement en attente",
          message: `Votre paiement ${reference} est en cours de confirmation. Votre abonnement sera activé après validation.`,
          notificationType: "info",
          date: formatDateTime(new Date()),
          read: false,
        });

        await refreshData();
        setPendingTransaction({ reference, phone: txPhone });
      } catch (err) {
        Alert.alert("Erreur", err instanceof Error ? err.message : "Impossible d'initialiser le paiement.");
      } finally {
        setLoading(false);
      }
      return;
    }

    // ── Legacy flow ──
    await new Promise((resolve) => setTimeout(resolve, 2500));

    const startDate = renewalStrategy?.startDate || formatFrDate(new Date());
    const endDate = addMonthsToDate(startDate, offer.durationMonths);
    const methodLabel =
      method === "om" ? "Orange Money" : method === "momo" ? "MTN Mobile Money" : "Carte bancaire";

    try {
      const newSub = await persistEntity("subscriptions", "create", {
        subscriberId: currentSubscriber.id,
        subscriberName: currentSubscriber.name,
        offerId: offer.id,
        offer: offer.duration,
        startDate,
        endDate,
        status: "actif",
        amount: offer.price,
        paymentMethod: methodLabel,
      });

      const isStacking = renewalStrategy?.mode === "stack";
      await persistEntity(
        "subscribers",
        "update",
        {
          status: isStacking ? currentSubscriber.status : "actif",
          subscription: isStacking ? currentSubscriber.subscription : offer.duration,
          expiry: endDate,
        },
        currentSubscriber.id
      );

      await persistEntity("invoices", "create", {
        reference: `INV-${Date.now()}`,
        subscriberId: currentSubscriber.id,
        subscriptionId: newSub?.id || "",
        date: startDate,
        period: `${startDate} - ${endDate}`,
        amount: offer.price,
        status: "Payée",
      });

      await persistEntity("notifications", "create", {
        subscriberId: currentSubscriber.id,
        title: isStacking ? "Réabonnement enregistré" : "Abonnement activé",
        message: isStacking
          ? `Votre prochain abonnement (${offer.duration}) prendra effet le ${startDate} et sera valide jusqu'au ${endDate}.`
          : `Votre formule ${offer.duration} est active jusqu'au ${endDate}.`,
        notificationType: "success",
        date: formatDateTime(new Date()),
        read: false,
      });

      await refreshData();
      Alert.alert(
        isStacking ? "Réabonnement enregistré" : "Abonnement activé",
        isStacking
          ? `Votre prochain abonnement prendra effet le ${startDate}.`
          : `Votre formule ${offer.duration} est active jusqu'au ${endDate}.`,
        [{ text: "OK", onPress: () => router.replace("/(subscriber)/(tabs)/abonnement" as any) }]
      );
    } catch {
      Alert.alert("Erreur", "Erreur lors de l'activation de votre abonnement.");
    } finally {
      setLoading(false);
    }
  }

  const strategyInfo =
    renewalStrategy?.mode === "stack"
      ? `Votre nouveau abonnement débutera le ${renewalStrategy.startDate}, au lendemain de l'expiration de votre offre actuelle.`
      : renewalStrategy?.mode === "new"
      ? "Votre abonnement sera activé immédiatement."
      : null;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <View style={{ flex: 1, backgroundColor: Colors.bg }}>
        <PageHeader title="Finaliser le renouvellement" back />
        <ScrollView contentContainerStyle={s.scroll}>

          {/* ── Offer recap ── */}
          <Card style={s.offerCard}>
            <Text style={s.offerLabel}>RÉCAPITULATIF</Text>
            <Text style={s.offerName}>{offer.name}</Text>
            <Text style={s.offerDesc}>{offer.description}</Text>
            <View style={s.divider} />
            <View style={s.priceRow}>
              <Text style={s.priceLabel}>Total à payer</Text>
              <Text style={s.priceValue}>{offer.price}</Text>
            </View>
            {strategyInfo ? (
              <View style={s.strategyBox}>
                <Ionicons name="information-circle-outline" size={14} color={Colors.primary} />
                <Text style={s.strategyText}>{strategyInfo}</Text>
              </View>
            ) : null}
          </Card>

          {/* ── Payment method ── */}
          <Text style={s.sectionTitle}>Moyen de paiement</Text>
          <View style={s.methodsGrid}>
            {PAYMENT_METHODS.map((pm) => (
              <Pressable
                key={pm.id}
                style={[s.methodBox, method === pm.id && { ...s.methodBoxActive, borderColor: pm.color }]}
                onPress={() => setMethod(pm.id)}
              >
                <Image source={pm.logo} style={s.methodLogo} resizeMode="contain" />
                <Text style={[s.methodName, method === pm.id && { color: pm.color }]}>{pm.name}</Text>
                {method === pm.id && (
                  <View style={[s.checkBadge, { backgroundColor: pm.color }]}>
                    <Ionicons name="checkmark" size={11} color="#fff" />
                  </View>
                )}
              </Pressable>
            ))}
          </View>

          {/* ── Input form ── */}
          <Card style={s.formCard}>
            {method === "om" || method === "momo" ? (
              <View>
                <Text style={s.inputLabel}>Numéro de téléphone</Text>
                <View style={s.inputWrapper}>
                  <Text style={s.countryCode}>+237</Text>
                  <TextInput
                    style={s.input}
                    placeholder="6XX XX XX XX"
                    keyboardType="phone-pad"
                    value={phone}
                    onChangeText={setPhone}
                    maxLength={9}
                    placeholderTextColor={Colors.textMuted}
                  />
                </View>
                <Text style={s.helpText}>
                  Numéro {method === "om" ? "Orange Money" : "Mobile Money"} sans le code pays.
                </Text>
              </View>
            ) : (
              <View>
                <Text style={s.inputLabel}>Numéro de la carte</Text>
                <TextInput
                  style={s.inputFull}
                  placeholder="XXXX XXXX XXXX XXXX"
                  keyboardType="numeric"
                  value={cardNumber}
                  onChangeText={setCardNumber}
                  maxLength={19}
                  placeholderTextColor={Colors.textMuted}
                />
                <View style={s.row}>
                  <View style={{ flex: 1, marginRight: Spacing.sm }}>
                    <Text style={s.inputLabel}>Expiration</Text>
                    <TextInput
                      style={s.inputFull}
                      placeholder="MM/YY"
                      value={cardExpiry}
                      onChangeText={setCardExpiry}
                      maxLength={5}
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={s.inputLabel}>CVV</Text>
                    <TextInput
                      style={s.inputFull}
                      placeholder="XXX"
                      keyboardType="numeric"
                      value={cardCvv}
                      onChangeText={setCardCvv}
                      maxLength={4}
                      secureTextEntry
                      placeholderTextColor={Colors.textMuted}
                    />
                  </View>
                </View>
              </View>
            )}
          </Card>

          {/* ── Pay button ── */}
          <Pressable
            style={[s.payButton, loading && s.payButtonLoading]}
            onPress={handlePay}
            disabled={loading}
          >
            {loading ? (
              <>
                <ActivityIndicator color="#fff" style={{ marginRight: 8 }} />
                <Text style={s.payButtonText}>Traitement en cours…</Text>
              </>
            ) : (
              <>
                <Ionicons name="flash" size={16} color="#fff" />
                <Text style={s.payButtonText}>Payer {offer.price}</Text>
              </>
            )}
          </Pressable>

        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100 },

  centered: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.xl },
  emptyText: { fontSize: 15, color: Colors.textMuted, textAlign: "center", marginTop: Spacing.md },
  backBtn: {
    marginTop: Spacing.lg,
    backgroundColor: Colors.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  backBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },

  successTitle: { fontSize: 22, fontWeight: "800", color: Colors.text, marginTop: Spacing.lg, marginBottom: Spacing.sm, textAlign: "center" },
  successText: { fontSize: 14, color: Colors.textMuted, textAlign: "center", lineHeight: 20, marginBottom: Spacing.lg },
  refBox: {
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.4)",
    backgroundColor: "rgba(255,251,235,0.9)",
    borderRadius: Radius.md,
    padding: Spacing.md,
    alignItems: "center",
    width: "100%",
    marginBottom: Spacing.md,
  },
  refLabel: { fontSize: 11, fontWeight: "600", color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  refValue: { fontSize: 18, fontWeight: "800", color: Colors.text, marginTop: 4 },
  refPhone: { fontSize: 13, color: Colors.textMuted, marginTop: 4 },
  refNote: { fontSize: 12, color: Colors.textMuted, textAlign: "center", lineHeight: 17, marginBottom: Spacing.xl },
  doneBtn: {
    backgroundColor: Colors.primary,
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: Radius.pill,
  },
  doneBtnText: { color: "#fff", fontWeight: "700", fontSize: 15 },

  offerCard: {
    marginBottom: Spacing.xl,
    borderWidth: 1,
    borderColor: "rgba(16,185,129,0.2)",
    backgroundColor: "transparent",
    elevation: 0,
    shadowOpacity: 0,
  },
  offerLabel: { fontSize: 10, fontWeight: "700", color: Colors.primary, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
  offerName: { fontSize: 18, fontWeight: "800", color: Colors.text, marginBottom: 2 },
  offerDesc: { fontSize: 13, color: Colors.textMuted, lineHeight: 18, marginBottom: Spacing.sm },
  divider: { height: 1, backgroundColor: "rgba(16,185,129,0.15)", marginVertical: Spacing.sm },
  priceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
  priceLabel: { fontSize: 14, fontWeight: "600", color: Colors.text },
  priceValue: { fontSize: 24, fontWeight: "800", color: Colors.text },
  strategyBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
    marginTop: Spacing.md,
    padding: Spacing.sm,
    borderRadius: Radius.md,
    backgroundColor: "rgba(16,185,129,0.07)",
  },
  strategyText: { flex: 1, fontSize: 12, color: Colors.primary, lineHeight: 16 },

  sectionTitle: { fontSize: 15, fontWeight: "800", color: Colors.text, marginBottom: Spacing.md },

  methodsGrid: { flexDirection: "row", justifyContent: "space-between", marginBottom: Spacing.xl, gap: Spacing.sm },
  methodBox: {
    flex: 1,
    aspectRatio: 1,
    backgroundColor: "transparent",
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: "rgba(226,232,240,0.7)",
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.sm,
    position: "relative",
  },
  methodBoxActive: { backgroundColor: "#fff", borderWidth: 2 },
  methodLogo: { width: 38, height: 38, marginBottom: 6 },
  methodName: { fontSize: 10, fontWeight: "700", color: Colors.textMuted, textAlign: "center" },
  checkBadge: {
    position: "absolute", top: -7, right: -7,
    width: 20, height: 20, borderRadius: 10,
    alignItems: "center", justifyContent: "center",
    borderWidth: 2, borderColor: "#fff",
  },

  formCard: {
    backgroundColor: "#fff",
    padding: Spacing.xl,
    borderRadius: Radius.xl,
    borderWidth: 1,
    borderColor: "rgba(226,232,240,0.6)",
    marginBottom: Spacing.xl,
    elevation: 0,
    shadowOpacity: 0,
  },
  inputLabel: { fontSize: 13, fontWeight: "700", color: Colors.text, marginBottom: 8 },
  inputWrapper: {
    flexDirection: "row", alignItems: "center",
    borderWidth: 2, borderColor: "rgba(226,232,240,0.6)",
    borderRadius: Radius.md, backgroundColor: "#f8fafc",
    overflow: "hidden", marginBottom: Spacing.sm,
  },
  countryCode: { paddingHorizontal: 12, paddingVertical: 14, color: Colors.textMuted, fontWeight: "700", borderRightWidth: 1, borderRightColor: "rgba(226,232,240,0.6)" },
  input: { flex: 1, paddingHorizontal: 14, paddingVertical: 14, fontSize: 17, color: Colors.text, letterSpacing: 2, fontWeight: "700" },
  inputFull: {
    borderWidth: 2, borderColor: "rgba(226,232,240,0.6)",
    borderRadius: Radius.md, backgroundColor: "#f8fafc",
    paddingHorizontal: 14, paddingVertical: 14,
    fontSize: 15, color: Colors.text, fontWeight: "700", marginBottom: Spacing.md,
  },
  helpText: { fontSize: 12, color: Colors.textMuted, lineHeight: 16 },
  row: { flexDirection: "row" },

  payButton: {
    backgroundColor: Colors.primary,
    borderRadius: Radius.pill,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    elevation: 2,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  payButtonLoading: { opacity: 0.8 },
  payButtonText: { color: "#fff", fontSize: 16, fontWeight: "800", letterSpacing: 0.5 },
});
