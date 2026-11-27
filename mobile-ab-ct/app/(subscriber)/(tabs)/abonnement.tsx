import { useMemo, useState } from "react";
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, View, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Badge, Card } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { badgeTone, parseFrDate } from "@/lib/helpers";
import { resolveRenewalStrategy } from "@/lib/renewal-strategy";
import { apiRenewalIntents, pickAndUploadFile } from "@/lib/api";

const OFFER_FEATURES = [
  "Accès illimité au kiosque numérique",
  "Téléchargement et lecture hors-ligne",
  "Sommaire intelligent et lecture native",
  "Notifications de nouvelle édition",
];

export default function SubscriptionScreen() {
  const router = useRouter();
  const {
    currentSubscription,
    currentSubscriber,
    offers,
    subscriptions,
    settings,
    renewalIntents,
    paymentTransactions,
  } = useApp();
  useRefreshOnFocus();

  const subscriptionAllowed = settings?.subscriberSubscriptionEnabled !== false;
  const activeOffers = useMemo(() => offers.filter((o) => o.active !== false), [offers]);

  const recommendedId = useMemo(() => {
    const yearly = activeOffers.find((o) => o.durationMonths === 12);
    return yearly?.id || activeOffers[0]?.id;
  }, [activeOffers]);

  const expiryInDays = currentSubscription
    ? Math.ceil((parseFrDate(currentSubscription.endDate).getTime() - Date.now()) / 86400000)
    : null;

  const totalDays = currentSubscription
    ? Math.max(1, Math.ceil((parseFrDate(currentSubscription.endDate).getTime() - parseFrDate(currentSubscription.startDate).getTime()) / 86400000))
    : 0;

  const remainingPct =
    expiryInDays !== null && totalDays > 0
      ? Math.max(0, Math.min(100, Math.round((expiryInDays / totalDays) * 100)))
      : 0;

  const expiryTone =
    expiryInDays === null ? "muted"
      : expiryInDays <= 7 ? "rose"
      : expiryInDays <= 30 ? "amber"
      : "emerald";

  const renewalMessage =
    expiryInDays === null
      ? "Aucune offre active n'est rattachée à votre compte. Choisissez une formule ci-dessous."
      : expiryInDays <= 7
        ? `Votre accès expire dans ${Math.max(expiryInDays, 0)} jour(s). Un renouvellement est recommandé.`
        : `Votre abonnement reste actif pour encore ${expiryInDays} jour(s).`;

  const pendingRenewalPayments = useMemo(() => {
    if (!currentSubscriber) return [];
    return paymentTransactions
      .filter(
        (t) =>
          t.subscriberId === currentSubscriber.id &&
          ["initiated", "pending_user_action", "pending_provider"].includes(t.status)
      )
      .map((t) => ({
        transaction: t,
        intent: renewalIntents.find((i) => i.id === t.renewalIntentId),
      }))
      .sort((a, b) => {
        const ad = new Date(a.transaction.createdAt || a.transaction.lastCheckedAt || 0).getTime();
        const bd = new Date(b.transaction.createdAt || b.transaction.lastCheckedAt || 0).getTime();
        return bd - ad;
      });
  }, [currentSubscriber, paymentTransactions, renewalIntents]);

  const pendingRenewalIntents = useMemo(() => {
    if (!currentSubscriber) return [];
    return renewalIntents.filter(
      (i) =>
        i.subscriberId === currentSubscriber.id &&
        ["draft", "pending_payment", "paid"].includes(i.status)
    );
  }, [currentSubscriber, renewalIntents]);

  const pendingManualSubscriptions = useMemo(() => {
    if (!currentSubscriber) return [];
    return subscriptions.filter(
      (sub) => sub.subscriberId === currentSubscriber.id && sub.status === "en_attente"
    );
  }, [currentSubscriber, subscriptions]);

  const hasPendingRenewal =
    pendingRenewalPayments.length > 0 ||
    pendingRenewalIntents.length > 0 ||
    pendingManualSubscriptions.length > 0;

  const renewalStrategy = useMemo(() => {
    if (!currentSubscriber) return null;
    return resolveRenewalStrategy({
      subscriberId: currentSubscriber.id,
      subscriptions,
      subscriberStatus: currentSubscriber.status,
      hasPendingRenewal,
    });
  }, [currentSubscriber, subscriptions, hasPendingRenewal]);

  const [manualOfferId, setManualOfferId] = useState("");
  const [proofName, setProofName] = useState<string | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [manualSubmitting, setManualSubmitting] = useState(false);

  const canSubmitManualRenewal =
    subscriptionAllowed &&
    !hasPendingRenewal &&
    renewalStrategy?.mode !== "blocked" &&
    activeOffers.length > 0;

  const selectedManualOfferId = manualOfferId || recommendedId || "";

  async function pickProofFile() {
    try {
      const file = await pickAndUploadFile();
      setProofUrl(file.url);
      setProofName(file.name);
    } catch (err: any) {
      if (!err?.message?.includes("Aucun fichier")) {
        Alert.alert("Erreur", err?.message ?? "Impossible de charger le fichier.");
      }
    }
  }

  async function submitManualRenewalRequest() {
    if (!currentSubscriber) { Alert.alert("Erreur", "Session expirée."); return; }
    if (!selectedManualOfferId) { Alert.alert("Erreur", "Choisissez une formule."); return; }
    if (!proofUrl) { Alert.alert("Erreur", "Ajoutez une preuve de paiement."); return; }
    setManualSubmitting(true);
    try {
      const intent = await apiRenewalIntents.start({
        subscriberId: currentSubscriber.id,
        offerId: selectedManualOfferId,
        sourceChannel: "support",
      });
      await apiRenewalIntents.initiatePayment(intent.id ?? intent.data?.id, {
        method: "manual",
        provider: "manual",
        idempotencyKey: `${currentSubscriber.id}:${selectedManualOfferId}:manual-proof:${Date.now()}`,
        rawProviderPayload: {
          proofUrl,
          proofName: proofName ?? "",
          submittedBy: "subscriber",
          submittedAt: new Date().toISOString(),
        },
      });
      setProofUrl(null);
      setProofName(null);
      Alert.alert("Demande envoyée", "Votre demande de réabonnement a été envoyée. Elle sera vérifiée par l'administration.");
    } catch (err: any) {
      Alert.alert("Erreur", err?.message ?? "Impossible d'envoyer la demande.");
    } finally {
      setManualSubmitting(false);
    }
  }

  const subscriptionHistory = useMemo(() => {
    if (!currentSubscriber) return [];
    return subscriptions
      .filter((s) => s.subscriberId === currentSubscriber.id)
      .sort((a, b) => parseFrDate(b.startDate).getTime() - parseFrDate(a.startDate).getTime());
  }, [subscriptions, currentSubscriber]);

  function goToPayment(offerId: string) {
    if (!offerId) return;
    router.push({ pathname: "/(subscriber)/payment-abonnement", params: { offerId } } as any);
  }

  const gaugeColor =
    expiryTone === "rose" ? "#f43f5e"
      : expiryTone === "amber" ? "#f59e0b"
      : "#10b981";

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Mon abonnement" back />
      <ScrollView contentContainerStyle={s.scroll}>

        {/* ── Current subscription hero ── */}
        <Card style={[s.heroCard, expiryTone === "rose" && s.heroBorderRose, expiryTone === "amber" && s.heroBorderAmber, expiryTone === "emerald" && s.heroBorderEmerald]}>
          <Text style={s.heroLabel}>MON ABONNEMENT</Text>
          <Text style={s.heroOffer}>
            {currentSubscription ? `Cameroon Tribune · ${currentSubscription.offer}` : "Choisissez votre formule"}
          </Text>
          <Text style={s.heroMessage}>{renewalMessage}</Text>

          {currentSubscription && expiryInDays !== null && (
            <>
              <View style={s.gaugeRow}>
                <Text style={s.gaugeLabel}>Période en cours</Text>
                <Text style={[s.gaugeDays, { color: gaugeColor }]}>{Math.max(expiryInDays, 0)} j restant(s)</Text>
              </View>
              <View style={s.gaugeTrack}>
                <View style={[s.gaugeFill, { width: `${remainingPct}%` as any, backgroundColor: gaugeColor }]} />
              </View>

              <View style={s.detailGrid}>
                {[
                  { label: "Début", value: currentSubscription.startDate, icon: "calendar-outline" as const },
                  { label: "Expiration", value: currentSubscription.endDate, icon: "time-outline" as const },
                  { label: "Montant", value: currentSubscription.amount, icon: "card-outline" as const },
                  { label: "Paiement", value: currentSubscription.paymentMethod, icon: "checkmark-circle-outline" as const },
                ].map((item) => (
                  <View key={item.label} style={s.detailItem}>
                    <View style={s.detailLabelRow}>
                      <Ionicons name={item.icon} size={11} color={Colors.textMuted} />
                      <Text style={s.detailLabel}>{item.label}</Text>
                    </View>
                    <Text style={s.detailValue}>{item.value || "-"}</Text>
                  </View>
                ))}
              </View>
            </>
          )}

          {currentSubscription && subscriptionAllowed && (
            <View style={s.heroActions}>
              <Badge
                label={currentSubscription.status}
                tone={badgeTone(currentSubscription.status) as any}
              />
              <Pressable
                style={s.renewBtn}
                onPress={() => goToPayment(currentSubscription.offerId || recommendedId || "")}
              >
                <Ionicons name="flash" size={14} color="#fff" />
                <Text style={s.renewBtnText}>Renouveler maintenant</Text>
                <Ionicons name="arrow-forward" size={14} color="#fff" />
              </Pressable>
            </View>
          )}
        </Card>

        {/* ── Subscription disabled banner ── */}
        {!subscriptionAllowed && (
          <Card style={s.bannerAmber}>
            <View style={s.bannerRow}>
              <View style={s.bannerIcon}>
                <Ionicons name="lock-closed" size={22} color="#d97706" />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={s.bannerTitle}>Réabonnement inactif</Text>
                <Text style={s.bannerText}>
                  La souscription et le renouvellement en ligne sont temporairement désactivés. Veuillez contacter le support pour toute demande.
                </Text>
              </View>
            </View>
            <Pressable style={s.bannerBtn} onPress={() => router.push("/(subscriber)/(tabs)/support" as any)}>
              <Ionicons name="headset" size={14} color="#fff" />
              <Text style={s.bannerBtnText}>Contacter le support</Text>
            </Pressable>
          </Card>
        )}

        {/* ── Pending payment transactions banner ── */}
        {subscriptionAllowed && pendingRenewalPayments.length > 0 && (
          <Card style={s.bannerAmber}>
            <Text style={s.bannerBadge}>PAIEMENT EN ATTENTE</Text>
            <Text style={[s.bannerTitle, { marginTop: 8 }]}>Votre renouvellement est en cours de confirmation</Text>
            <Text style={s.bannerText}>
              Si votre compte Mobile Money a été débité, gardez la référence ci-dessous. Le support peut l'utiliser pour finaliser l'activation.
            </Text>
            {pendingRenewalPayments.slice(0, 3).map(({ transaction, intent }) => (
              <View key={transaction.id} style={s.txCard}>
                <Text style={s.txTitle}>{intent?.offerName ?? "Renouvellement"} · {transaction.amount}</Text>
                <Text style={s.txRef}>Réf. {transaction.internalReference}{transaction.phoneNumber ? ` · ${transaction.phoneNumber}` : ""}</Text>
                <Text style={s.txStatus}>
                  {transaction.status === "pending_user_action" ? "À confirmer sur téléphone" : "En attente opérateur"}
                </Text>
              </View>
            ))}
          </Card>
        )}

        {/* ── Pending intent/manual banner (no pending payment) ── */}
        {subscriptionAllowed && hasPendingRenewal && pendingRenewalPayments.length === 0 && (
          <Card style={s.bannerAmber}>
            <Text style={s.bannerBadge}>RÉABONNEMENT EN COURS</Text>
            <Text style={[s.bannerTitle, { marginTop: 8 }]}>Une demande de réabonnement est déjà en vérification</Text>
            <Text style={s.bannerText}>
              Votre commercial ou le support a soumis une demande. Le formulaire reste fermé jusqu'à la validation ou l'annulation.
            </Text>
          </Card>
        )}

        {/* ── Offers section ── */}
        {subscriptionAllowed && (
          <View style={s.section}>
            <Text style={s.sectionTitle}>Formules disponibles</Text>
            <Text style={s.sectionSubtitle}>Choisissez la formule qui correspond à votre rythme de lecture.</Text>

            {renewalStrategy?.mode === "blocked" && renewalStrategy.blockedReason === "renewal_too_early" ? (
              <Card style={s.bannerSky}>
                <Text style={s.bannerBadgeSky}>RENOUVELLEMENT TROP TÔT</Text>
                <Text style={[s.bannerTitle, { marginTop: 8 }]}>
                  Renouvellement possible à partir du {renewalStrategy.eligibleRenewalDate}
                </Text>
                <Text style={s.bannerText}>
                  Votre abonnement est encore valide pour plus de 2 mois. Le réabonnement s'ouvrira à J-60.
                </Text>
              </Card>
            ) : hasPendingRenewal ? null : (
              activeOffers.map((offer) => {
                const isRecommended = offer.id === recommendedId;
                return (
                  <Card key={offer.id} style={[s.offerCard, isRecommended && s.offerCardRecommended]}>
                    {isRecommended && <Text style={s.recommendedTag}>★ RECOMMANDÉ</Text>}
                    <Text style={s.offerName}>{offer.name}</Text>
                    <Text style={s.offerPrice}>{offer.price}</Text>
                    <Text style={s.offerDesc}>{offer.description}</Text>
                    <View style={s.featureList}>
                      {OFFER_FEATURES.map((f) => (
                        <View key={f} style={s.featureRow}>
                          <Ionicons name="checkmark-circle" size={14} color={Colors.primary} />
                          <Text style={s.featureText}>{f}</Text>
                        </View>
                      ))}
                    </View>
                    <Pressable
                      style={[s.offerBtn, isRecommended ? s.offerBtnRecommended : s.offerBtnDefault]}
                      onPress={() => goToPayment(offer.id)}
                    >
                      <Text style={[s.offerBtnText, !isRecommended && { color: "#fff" }]}>
                        Choisir cette formule
                      </Text>
                      <Ionicons name="arrow-forward" size={14} color={isRecommended ? "#92400e" : "#fff"} />
                    </Pressable>
                  </Card>
                );
              })
            )}
          </View>
        )}

        {/* ── Manual renewal proof upload ── */}
        {subscriptionAllowed && canSubmitManualRenewal && (
          <Card style={s.manualCard}>
            <Text style={s.manualTitle}>Paiement manuel</Text>
            <Text style={s.manualDesc}>
              Vous avez effectué un paiement (Mobile Money, virement) ? Envoyez votre preuve et nous activerons votre abonnement.
            </Text>

            {/* Offer selector */}
            <Text style={s.manualLabel}>FORMULE</Text>
            <View style={s.offerChips}>
              {activeOffers.map((offer) => (
                <Pressable
                  key={offer.id}
                  style={[s.offerChip, selectedManualOfferId === offer.id && s.offerChipActive]}
                  onPress={() => setManualOfferId(offer.id)}
                >
                  <Text style={[s.offerChipText, selectedManualOfferId === offer.id && s.offerChipTextActive]}>
                    {offer.name}
                  </Text>
                </Pressable>
              ))}
            </View>

            {/* File picker */}
            <Pressable style={s.pickFileBtn} onPress={pickProofFile}>
              <Ionicons name={proofName ? "document-text" : "cloud-upload-outline"} size={18} color={proofName ? Colors.primary : Colors.textMuted} />
              <Text style={[s.pickFileBtnText, proofName && { color: Colors.primary }]} numberOfLines={1}>
                {proofName ?? "Choisir une preuve (image ou PDF)"}
              </Text>
            </Pressable>

            {/* Submit */}
            <Pressable
              style={[s.submitBtn, (!proofUrl || manualSubmitting) && { opacity: 0.5 }]}
              onPress={submitManualRenewalRequest}
              disabled={!proofUrl || manualSubmitting}
            >
              {manualSubmitting
                ? <ActivityIndicator size="small" color="#fff" />
                : <>
                    <Ionicons name="paper-plane" size={15} color="#fff" />
                    <Text style={s.submitBtnText}>Envoyer la demande</Text>
                  </>
              }
            </Pressable>
          </Card>
        )}

        {/* ── How it works ── */}
        {subscriptionAllowed && (
          <Card style={s.journeyCard}>
            <Text style={s.journeyHeader}>Comment ça marche ?</Text>
            <Text style={s.sectionSubtitle}>Trois étapes simples pour profiter de Cameroon Tribune.</Text>
            <View style={s.journeyGrid}>
              {[
                { step: "01", title: "Choisir l'offre", text: "Sélectionnez la durée adaptée à votre usage ou conservez la formule actuelle." },
                { step: "02", title: "Valider le récapitulatif", text: "Le système recalcule automatiquement les dates, le montant et la facture associée." },
                { step: "03", title: "Continuer sans coupure", text: "Une confirmation est ajoutée à votre espace et la facture est disponible immédiatement." },
              ].map((item) => (
                <View key={item.step} style={s.stepBox}>
                  <Text style={s.stepNumber}>{item.step}</Text>
                  <Text style={s.stepTitle}>{item.title}</Text>
                  <Text style={s.stepText}>{item.text}</Text>
                </View>
              ))}
            </View>
          </Card>
        )}

        {/* ── Subscription history ── */}
        <Card style={s.historyCard}>
          <Text style={s.journeyHeader}>Historique de mes abonnements</Text>
          <Text style={s.sectionSubtitle}>Toutes vos souscriptions et leur statut.</Text>
          {subscriptionHistory.length === 0 ? (
            <Text style={s.emptyHistory}>Aucun abonnement enregistré sur votre compte.</Text>
          ) : (
            subscriptionHistory.map((sub) => (
              <View key={sub.id} style={s.historyRow}>
                <View style={{ flex: 1 }}>
                  <Text style={s.historyOffer}>{sub.offer}</Text>
                  <Text style={s.historyDates}>{sub.startDate} → {sub.endDate}</Text>
                  <Text style={s.historyAmount}>{sub.amount}</Text>
                </View>
                <Badge label={sub.status} tone={badgeTone(sub.status) as any} />
              </View>
            ))
          )}
        </Card>

      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  scroll: { padding: Spacing.lg, paddingBottom: 100 },

  heroCard: {
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(16,185,129,0.2)",
    backgroundColor: "transparent",
    elevation: 0,
    shadowOpacity: 0,
  },
  heroBorderRose: { borderColor: "rgba(244,63,94,0.3)" },
  heroBorderAmber: { borderColor: "rgba(245,158,11,0.3)" },
  heroBorderEmerald: { borderColor: "rgba(16,185,129,0.3)" },

  heroLabel: { fontSize: 10, fontWeight: "700", color: Colors.primary, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 },
  heroOffer: { fontSize: 20, fontWeight: "800", color: Colors.text, marginBottom: 4 },
  heroMessage: { fontSize: 13, color: Colors.textMuted, lineHeight: 18, marginBottom: Spacing.md },

  gaugeRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 6 },
  gaugeLabel: { fontSize: 11, fontWeight: "600", color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5 },
  gaugeDays: { fontSize: 12, fontWeight: "700" },
  gaugeTrack: { height: 6, borderRadius: 3, backgroundColor: "rgba(226,232,240,1)", marginBottom: Spacing.md, overflow: "hidden" },
  gaugeFill: { height: 6, borderRadius: 3 },

  detailGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm, marginBottom: Spacing.md },
  detailItem: { width: "48%" },
  detailLabelRow: { flexDirection: "row", alignItems: "center", gap: 3, marginBottom: 2 },
  detailLabel: { fontSize: 10, color: Colors.textMuted, fontWeight: "500" },
  detailValue: { fontSize: 12, fontWeight: "700", color: Colors.text },

  heroActions: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm, alignItems: "center", marginTop: Spacing.sm },
  renewBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radius.md,
  },
  renewBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  bannerAmber: {
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(245,158,11,0.4)",
    backgroundColor: "rgba(255,251,235,0.9)",
    elevation: 0,
    shadowOpacity: 0,
  },
  bannerSky: {
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(14,165,233,0.3)",
    backgroundColor: "rgba(240,249,255,0.9)",
    elevation: 0,
    shadowOpacity: 0,
  },
  bannerRow: { flexDirection: "row", gap: Spacing.md, marginBottom: Spacing.sm },
  bannerIcon: {
    width: 44, height: 44, borderRadius: 12,
    backgroundColor: "#fef3c7",
    alignItems: "center", justifyContent: "center",
    flexShrink: 0,
  },
  bannerBadge: { fontSize: 10, fontWeight: "800", color: "#d97706", letterSpacing: 1, textTransform: "uppercase" },
  bannerBadgeSky: { fontSize: 10, fontWeight: "800", color: "#0284c7", letterSpacing: 1, textTransform: "uppercase" },
  bannerTitle: { fontSize: 14, fontWeight: "800", color: Colors.text },
  bannerText: { fontSize: 12, color: Colors.textMuted, lineHeight: 17, marginTop: 4 },
  bannerBtn: {
    flexDirection: "row", alignItems: "center", gap: 6,
    backgroundColor: "#d97706",
    paddingHorizontal: 14, paddingVertical: 9,
    borderRadius: Radius.md, alignSelf: "flex-start",
    marginTop: Spacing.sm,
  },
  bannerBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  txCard: {
    marginTop: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1, borderColor: "rgba(245,158,11,0.3)",
    backgroundColor: "rgba(255,255,255,0.8)",
    padding: Spacing.sm,
  },
  txTitle: { fontSize: 13, fontWeight: "800", color: Colors.text },
  txRef: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },
  txStatus: { fontSize: 11, fontWeight: "700", color: "#d97706", marginTop: 4 },

  section: { marginBottom: Spacing.xl },
  sectionTitle: { fontSize: 18, fontWeight: "800", color: Colors.text, marginBottom: 4 },
  sectionSubtitle: { fontSize: 13, color: Colors.textMuted, marginBottom: Spacing.md },

  offerCard: {
    marginBottom: Spacing.md,
    borderWidth: 1,
    borderColor: "rgba(226,232,240,0.6)",
    backgroundColor: "transparent",
    elevation: 0, shadowOpacity: 0,
  },
  offerCardRecommended: { borderColor: "rgba(217,119,6,0.5)", borderWidth: 2 },
  recommendedTag: { fontSize: 10, fontWeight: "800", color: "#d97706", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 },
  offerName: { fontSize: 14, fontWeight: "700", color: Colors.textMuted, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 },
  offerPrice: { fontSize: 28, fontWeight: "800", color: Colors.text, marginBottom: 4 },
  offerDesc: { fontSize: 13, color: Colors.textMuted, lineHeight: 18, marginBottom: Spacing.md },
  featureList: { gap: 6, marginBottom: Spacing.lg },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  featureText: { fontSize: 13, color: Colors.text },
  offerBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6, paddingVertical: 12, borderRadius: Radius.md },
  offerBtnDefault: { backgroundColor: Colors.primary },
  offerBtnRecommended: { backgroundColor: Colors.accent },
  offerBtnText: { fontWeight: "700", fontSize: 14, color: "#92400e" },

  journeyCard: {
    marginBottom: Spacing.lg,
    borderWidth: 1, borderColor: "rgba(226,232,240,0.6)",
    backgroundColor: "transparent", elevation: 0, shadowOpacity: 0,
  },
  journeyHeader: { fontSize: 16, fontWeight: "800", color: Colors.text, marginBottom: 4 },
  journeyGrid: { flexDirection: "column", gap: Spacing.sm, marginTop: Spacing.sm },
  stepBox: {
    borderRadius: Radius.lg, borderWidth: 1,
    borderColor: "rgba(226,232,240,1)",
    backgroundColor: "rgba(241,245,249,0.4)",
    padding: Spacing.md,
  },
  stepNumber: { fontSize: 24, fontWeight: "800", color: "rgba(16,185,129,0.25)", marginBottom: 4 },
  stepTitle: { fontSize: 13, fontWeight: "700", color: Colors.text, marginBottom: 2 },
  stepText: { fontSize: 12, color: Colors.textMuted, lineHeight: 17 },

  historyCard: {
    marginBottom: Spacing.xl,
    borderWidth: 1, borderColor: "rgba(226,232,240,0.6)",
    backgroundColor: "transparent", elevation: 0, shadowOpacity: 0,
  },
  historyRow: {
    flexDirection: "row", alignItems: "center", justifyContent: "space-between",
    paddingVertical: Spacing.sm,
    borderBottomWidth: 1, borderBottomColor: "rgba(226,232,240,0.6)",
  },
  historyOffer: { fontSize: 13, fontWeight: "700", color: Colors.text },
  historyDates: { fontSize: 11, color: Colors.textMuted, marginTop: 1 },
  historyAmount: { fontSize: 12, fontWeight: "600", color: Colors.text, marginTop: 1 },
  emptyHistory: { fontSize: 13, color: Colors.textMuted, textAlign: "center", paddingVertical: Spacing.lg },

  manualCard: {
    marginBottom: Spacing.lg,
    borderWidth: 1,
    borderColor: "rgba(226,232,240,0.6)",
    backgroundColor: "transparent",
    elevation: 0, shadowOpacity: 0,
  },
  manualTitle: { fontSize: 15, fontWeight: "800", color: Colors.text, marginBottom: 4 },
  manualDesc: { fontSize: 12, color: Colors.textMuted, lineHeight: 17, marginBottom: Spacing.md },
  manualLabel: { fontSize: 10, fontWeight: "700", color: Colors.textMuted, letterSpacing: 1, textTransform: "uppercase", marginBottom: 6 },
  offerChips: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs, marginBottom: Spacing.md },
  offerChip: { borderRadius: Radius.sm, borderWidth: 1, borderColor: Colors.border, paddingHorizontal: 12, paddingVertical: 7, backgroundColor: Colors.surface },
  offerChipActive: { borderColor: Colors.primary, backgroundColor: Colors.primarySoft },
  offerChipText: { fontSize: 13, color: Colors.textMuted },
  offerChipTextActive: { color: Colors.primary, fontWeight: "700" },
  pickFileBtn: {
    flexDirection: "row", alignItems: "center", gap: 8,
    borderWidth: 1, borderColor: Colors.border, borderRadius: Radius.md, borderStyle: "dashed",
    paddingHorizontal: 14, paddingVertical: 12, marginBottom: Spacing.md,
    backgroundColor: Colors.surface,
  },
  pickFileBtnText: { fontSize: 13, color: Colors.textMuted, flex: 1 },
  submitBtn: {
    flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 6,
    backgroundColor: Colors.primary, borderRadius: Radius.md, paddingVertical: 12,
  },
  submitBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
});
