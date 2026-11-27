import { Alert, StyleSheet, Text, View, Pressable } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Badge, Card, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { addMonthsToDate, badgeTone, formatDateTime, formatFrDate, parseFrDate } from "@/lib/helpers";

export default function SubscriptionScreen() {
    const router = useRouter();
    const {
        currentSubscription,
        currentSubscriber,
        offers,
        persistEntity,
        refreshData,
    } = useApp();
    useRefreshOnFocus();

    const expiryInDays = currentSubscription
        ? Math.ceil((parseFrDate(currentSubscription.endDate).getTime() - Date.now()) / 86400000)
        : null;

    const renewalMessage =
        expiryInDays === null
            ? "Aucune offre active n'est rattachée à ce compte."
            : expiryInDays <= 7
                ? `Votre accès expire dans ${Math.max(expiryInDays, 0)} jour(s). Un renouvellement est recommandé immédiatement.`
                : `Votre abonnement reste actif pour encore ${expiryInDays} jour(s).`;

    async function handleRenew(offerId: string) {
        if (!currentSubscriber) return;
        const offer = offers.find((e) => e.id === offerId);
        if (!offer) return;
        const startDate = formatFrDate(new Date());
        const endDate = addMonthsToDate(startDate, offer.durationMonths);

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
                paymentMethod: "Paiement en ligne",
            });
            await persistEntity("subscribers", "update", {
                status: "actif",
                subscription: offer.duration,
                expiry: endDate,
            }, currentSubscriber.id);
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
                title: "Abonnement renouvelé",
                message: `Votre formule ${offer.duration} est active jusqu'au ${endDate}.`,
                notificationType: "success",
                date: formatDateTime(new Date()),
                read: false,
            });
            await refreshData();
            Alert.alert("Abonnement", `Votre offre ${offer.name} a été activée.`);
        } catch {
            Alert.alert("Erreur", "Erreur lors du renouvellement.");
        }
    }

    return (
        <View style={{ flex: 1, backgroundColor: Colors.bg }}>
            <PageHeader title="Mon abonnement" back />
            <Screen>
                {/* ── Current subscription card (matches web) ── */}
                <Card style={s.subCard}>
                    <View style={s.subHeader}>
                        <View>
                            <Text style={s.subLabel}>ABONNEMENT ACTUEL</Text>
                            <Text style={s.subOffer}>
                                {currentSubscription
                                    ? `Cameroon Tribune - ${currentSubscription.offer}`
                                    : "Aucune offre active"}
                            </Text>
                        </View>
                        <Badge
                            label={currentSubscription?.status || "À vérifier"}
                            tone={badgeTone(currentSubscription?.status) as any}
                        />
                    </View>

                    {/* ── Detail grid ── */}
                    <View style={s.detailGrid}>
                        {[
                            { label: "Date de début", value: currentSubscription?.startDate || "-", icon: "calendar-outline" as const },
                            { label: "Date d'expiration", value: currentSubscription?.endDate || "-", icon: "time-outline" as const },
                            { label: "Montant", value: currentSubscription?.amount || "-", icon: "card-outline" as const },
                            { label: "Mode de paiement", value: currentSubscription?.paymentMethod || "-", icon: "checkmark-circle-outline" as const },
                        ].map((item) => (
                            <View key={item.label} style={s.detailItem}>
                                <View style={s.detailLabelRow}>
                                    <Ionicons name={item.icon} size={12} color={Colors.textMuted} />
                                    <Text style={s.detailLabel}>{item.label}</Text>
                                </View>
                                <Text style={s.detailValue}>{item.value}</Text>
                            </View>
                        ))}
                    </View>

                    {/* ── Renewal message ── */}
                    <View style={s.renewalBox}>
                        <Text style={s.renewalTitle}>Lecture de votre situation</Text>
                        <Text style={s.renewalText}>{renewalMessage}</Text>
                    </View>

                    <View style={s.actionsRow}>
                        <Pressable
                            style={s.renewBtn}
                            onPress={() => handleRenew(currentSubscription?.offerId || offers.find(o => o.active)?.id || "")}
                        >
                            <Text style={s.renewBtnText}>Renouveler</Text>
                            <Ionicons name="arrow-forward" size={14} color="#fff" />
                        </Pressable>
                        <Pressable
                            style={s.historyBtn}
                            onPress={() => router.push("/(subscriber)/(tabs)/profil" as any)}
                        >
                            <Text style={s.historyBtnText}>Historique</Text>
                        </Pressable>
                    </View>
                </Card>

                {/* ── Renewal journey (matches web) ── */}
                <Card style={s.journeyCard}>
                    <Text style={s.journeyHeader}>Parcours de renouvellement</Text>
                    <View style={s.journeyGrid}>
                        {[
                            { title: "1. Choisir l'offre", text: "Sélectionnez la durée adaptée à votre usage ou conservez la formule actuelle." },
                            { title: "2. Valider le récapitulatif", text: "Le système recalcule automatiquement les dates, le montant et la facture associée." },
                            { title: "3. Continuer sans coupure", text: "Une confirmation est ajoutée à votre espace et une facture est disponible en facturation." },
                        ].map((step) => (
                            <View key={step.title} style={s.stepBox}>
                                <Text style={s.stepTitle}>{step.title}</Text>
                                <Text style={s.stepText}>{step.text}</Text>
                            </View>
                        ))}
                    </View>
                </Card>

                {/* ── Available offers (matches web grid) ── */}
                <View style={{ marginBottom: Spacing.xl }}>
                    <Text style={s.offersHeader}>Offres disponibles</Text>
                    <View style={s.offersGrid}>
                        {offers
                            .filter((o) => o.active)
                            .map((offer) => (
                                <View key={offer.id} style={s.offerWrapper}>
                                    <Card style={[s.offerCard, offer.durationMonths === 12 && s.offerCardRecommended]}>
                                        {offer.durationMonths === 12 && (
                                            <Text style={s.recommendedTag}>RECOMMANDÉ</Text>
                                        )}
                                        <Text style={s.offerName}>{offer.name}</Text>
                                        <Text style={s.offerPrice}>{offer.price}</Text>
                                        <Text style={s.offerDesc}>{offer.description}</Text>
                                        <Pressable
                                            style={[
                                                s.offerBtn,
                                                offer.durationMonths === 12 ? s.offerBtnRecommended : s.offerBtnOutline
                                            ]}
                                            onPress={() => handleRenew(offer.id)}
                                        >
                                            <Text
                                                style={[
                                                    s.offerBtnText,
                                                    offer.durationMonths === 12 ? s.offerBtnRecommendedText : s.offerBtnOutlineText
                                                ]}
                                            >
                                                Choisir cette offre
                                            </Text>
                                        </Pressable>
                                    </Card>
                                </View>
                            ))}
                    </View>
                </View>
            </Screen>
        </View>
    );
}

const s = StyleSheet.create({
    /* ── Current subscription card ── */
    subCard: {
        backgroundColor: "rgba(16, 185, 129, 0.02)",
        borderColor: "rgba(16, 185, 129, 0.2)",
        borderWidth: 1,
        marginBottom: Spacing.lg,
    },
    subHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start", marginBottom: Spacing.md },
    subLabel: { fontSize: 10, fontWeight: "700", color: Colors.primary, letterSpacing: 1, textTransform: "uppercase", marginBottom: 4 },
    subOffer: { fontSize: 20, fontWeight: "800", color: Colors.text },

    detailGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm, marginBottom: Spacing.lg },
    detailItem: { width: "47%" },
    detailLabelRow: { flexDirection: "row", alignItems: "center", gap: 4, marginBottom: 4 },
    detailLabel: { fontSize: 11, color: Colors.textMuted, fontWeight: "500" },
    detailValue: { fontSize: 13, fontWeight: "700", color: Colors.text },

    renewalBox: {
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: "rgba(255, 255, 255, 0.8)",
        padding: Spacing.md,
        marginBottom: Spacing.lg,
    },
    renewalTitle: { fontSize: 13, fontWeight: "700", color: Colors.text, marginBottom: 4 },
    renewalText: { fontSize: 13, color: Colors.textMuted, lineHeight: 19 },

    actionsRow: { flexDirection: "row", gap: Spacing.sm },
    renewBtn: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        backgroundColor: Colors.primary,
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: Radius.md,
    },
    renewBtnText: { color: "#fff", fontWeight: "600", fontSize: 14 },
    historyBtn: {
        alignItems: "center",
        justifyContent: "center",
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: "transparent",
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: Radius.md,
    },
    historyBtnText: { color: Colors.text, fontWeight: "600", fontSize: 14 },

    /* ── Renewal journey ── */
    journeyCard: {
        borderColor: "rgba(226, 232, 240, 0.6)",
        borderWidth: 1,
        marginBottom: Spacing.xl,
    },
    journeyHeader: { fontSize: 15, fontWeight: "800", color: Colors.text, marginBottom: Spacing.md },
    journeyGrid: { flexDirection: "column", gap: Spacing.sm },
    stepBox: {
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: "rgba(241, 245, 249, 0.3)",
        padding: Spacing.md,
    },
    stepTitle: { fontSize: 13, fontWeight: "700", color: Colors.text, marginBottom: 4 },
    stepText: { fontSize: 13, color: Colors.textMuted, lineHeight: 18 },

    /* ── Available offers ── */
    offersHeader: { fontSize: 17, fontWeight: "800", color: Colors.text, marginBottom: Spacing.md, paddingHorizontal: 4 },
    offersGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.md },
    offerWrapper: { width: "100%", paddingHorizontal: 4 },
    offerCard: {
        padding: Spacing.lg,
        borderColor: "rgba(226, 232, 240, 0.6)",
        borderWidth: 1,
    },
    offerCardRecommended: {
        borderColor: "rgba(217, 119, 6, 0.4)",
        backgroundColor: "rgba(217, 119, 6, 0.02)",
    },
    recommendedTag: {
        fontSize: 10,
        fontWeight: "800",
        color: "#d97706",
        letterSpacing: 1,
        textTransform: "uppercase",
        marginBottom: 8,
    },
    offerName: { fontSize: 17, fontWeight: "800", color: Colors.text, marginBottom: 4 },
    offerPrice: { fontSize: 22, fontWeight: "800", color: Colors.primary, marginBottom: 8 },
    offerDesc: { fontSize: 12, color: Colors.textMuted, lineHeight: 18, marginBottom: Spacing.lg },

    offerBtn: {
        paddingVertical: 12,
        borderRadius: Radius.md,
        alignItems: "center",
        justifyContent: "center",
    },
    offerBtnText: {
        fontSize: 14,
        fontWeight: "700",
        textAlign: "center",
    },
    offerBtnRecommended: {
        backgroundColor: Colors.accent,
    },
    offerBtnOutline: {
        borderWidth: 1,
        borderColor: Colors.border,
        backgroundColor: "transparent",
    },
    offerBtnRecommendedText: {
        color: "#92400e",
        fontWeight: "700",
        fontSize: 14,
    },
    offerBtnOutlineText: {
        color: Colors.text,
        fontWeight: "700",
        fontSize: 14,
    },
});