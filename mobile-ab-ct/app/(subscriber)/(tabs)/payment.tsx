import { useRouter, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { View, Text, StyleSheet, TouchableOpacity, TextInput, ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen, Card, Button } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";

const omLogo = require("@/assets/images/om.png");
const momoLogo = require("@/assets/images/momo.png");
const cardLogo = require("@/assets/images/card.webp");

const PAYMENT_METHODS = [
    {
        id: "om",
        name: "Orange Money",
        logo: omLogo,
        color: "#ff7900"
    },
    {
        id: "momo",
        name: "MTN Mobile Money",
        logo: momoLogo,
        color: "#004f9f"
    },
    {
        id: "card",
        name: "Carte Bancaire",
        logo: cardLogo,
        color: "#1e3a8a"
    }
];

export default function PaymentScreen() {
    const router = useRouter();
    const { editionId, editionTitle, editionDate } = useLocalSearchParams();

    const [method, setMethod] = useState<string>("om");
    const [loading, setLoading] = useState(false);
    const [success, setSuccess] = useState(false);

    // Forms states
    const [phone, setPhone] = useState("");
    const [cardNumber, setCardNumber] = useState("");
    const [cardExpiry, setCardExpiry] = useState("");
    const [cardCvv, setCardCvv] = useState("");

    const handlePay = () => {
        if (method === "om" || method === "momo") {
            if (phone.length < 9) return alert("Numéro de téléphone invalide");
        } else {
            if (cardNumber.length < 16) return alert("Numéro de carte invalide");
            if (cardExpiry.length < 5) return alert("Date d'expiration invalide");
            if (cardCvv.length < 3) return alert("CVV invalide");
        }

        setLoading(true);
        setTimeout(() => {
            setLoading(false);
            setSuccess(true);
        }, 3000);
    };

    if (success) {
        return (
            <View style={{ flex: 1, backgroundColor: Colors.bg }}>
                <PageHeader title="Paiement" />
                <View style={styles.successContainer}>
                    <Ionicons name="checkmark-circle" size={80} color={Colors.primary} />
                    <Text style={styles.successTitle}>Paiement réussi !</Text>
                    <Text style={styles.successText}>
                        Votre demande d'achat a été traitée avec succès. Cependant, conformément à la configuration actuelle du système, l'article ne vous est pas encore attribué.
                    </Text>
                    <Button label="Retourner au kiosque" onPress={() => router.back()} />
                </View>
            </View>
        );
    }

    return (
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
            <View style={{ flex: 1, backgroundColor: Colors.bg }}>
                <PageHeader title="Finaliser l'achat" back />
                <ScrollView contentContainerStyle={styles.scrollContent}>
                    <Card style={styles.orderCard}>
                        <Text style={styles.orderLabel}>RÉCAPITULATIF DE LA COMMANDE</Text>
                        <Text style={styles.orderTitle}>{editionTitle || "Édition Inconnue"}</Text>
                        <Text style={styles.orderDate}>{editionDate || "Date inconnue"}</Text>
                        <View style={styles.divider} />
                        <View style={styles.priceRow}>
                            <Text style={styles.priceLabel}>Total à payer</Text>
                            <Text style={styles.priceValue}>500 FCFA</Text>
                        </View>
                    </Card>

                    <Text style={styles.sectionTitle}>Moyen de paiement</Text>

                    <View style={styles.methodsGrid}>
                        {PAYMENT_METHODS.map(pm => (
                            <TouchableOpacity
                                key={pm.id}
                                style={[
                                    styles.methodBox,
                                    method === pm.id && styles.methodBoxActive,
                                    method === pm.id && { borderColor: pm.color }
                                ]}
                                onPress={() => setMethod(pm.id)}
                            >
                                <Image source={pm.logo} style={styles.methodLogo} resizeMode="contain" />
                                <Text style={[styles.methodName, method === pm.id && { color: pm.color }]}>{pm.name}</Text>
                                {method === pm.id && (
                                    <View style={[styles.checkBadge, { backgroundColor: pm.color }]}>
                                        <Ionicons name="checkmark" size={12} color="#fff" />
                                    </View>
                                )}
                            </TouchableOpacity>
                        ))}
                    </View>

                    <Card style={styles.formCard}>
                        {(method === "om" || method === "momo") ? (
                            <View>
                                <Text style={styles.inputLabel}>Numéro de téléphone</Text>
                                <View style={styles.inputWrapper}>
                                    <Text style={styles.countryCode}>+237</Text>
                                    <TextInput
                                        style={styles.input}
                                        placeholder="6XX XX XX XX"
                                        keyboardType="phone-pad"
                                        value={phone}
                                        onChangeText={setPhone}
                                        maxLength={9}
                                    />
                                </View>
                                <Text style={styles.helpText}>Entrez votre numéro {method === "om" ? "Orange Money" : "Mobile Money"} sans le code pays.</Text>
                            </View>
                        ) : (
                            <View>
                                <Text style={styles.inputLabel}>Numéro de la carte</Text>
                                <TextInput
                                    style={styles.inputFull}
                                    placeholder="XXXX XXXX XXXX XXXX"
                                    keyboardType="numeric"
                                    value={cardNumber}
                                    onChangeText={setCardNumber}
                                    maxLength={19}
                                />

                                <View style={styles.row}>
                                    <View style={{ flex: 1, marginRight: Spacing.sm }}>
                                        <Text style={styles.inputLabel}>Date d'expiration</Text>
                                        <TextInput
                                            style={styles.inputFull}
                                            placeholder="MM/YY"
                                            value={cardExpiry}
                                            onChangeText={setCardExpiry}
                                            maxLength={5}
                                        />
                                    </View>
                                    <View style={{ flex: 1, marginLeft: Spacing.sm }}>
                                        <Text style={styles.inputLabel}>CVV</Text>
                                        <TextInput
                                            style={styles.inputFull}
                                            placeholder="XXX"
                                            keyboardType="numeric"
                                            value={cardCvv}
                                            onChangeText={setCardCvv}
                                            maxLength={4}
                                            secureTextEntry
                                        />
                                    </View>
                                </View>
                            </View>
                        )}
                    </Card>

                    <View style={styles.actionArea}>
                        <TouchableOpacity
                            style={[styles.payButton, loading && styles.payButtonLoading]}
                            onPress={handlePay}
                            disabled={loading}
                        >
                            {loading ? (
                                <>
                                    <ActivityIndicator color="#fff" style={{ marginRight: 8 }} />
                                    <Text style={styles.payButtonText}>Vérification en cours...</Text>
                                </>
                            ) : (
                                <Text style={styles.payButtonText}>Payer 500 FCFA</Text>
                            )}
                        </TouchableOpacity>
                    </View>
                </ScrollView>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    scrollContent: { padding: Spacing.lg, paddingBottom: 100 },
    successContainer: { flex: 1, alignItems: "center", justifyContent: "center", padding: Spacing.lg },
    successTitle: { fontSize: 24, fontWeight: "800", color: Colors.text, marginTop: Spacing.lg, marginBottom: Spacing.md },
    successText: { fontSize: 15, color: Colors.textMuted, textAlign: "center", lineHeight: 22, marginBottom: Spacing.xl },

    orderCard: { marginBottom: Spacing.lg, padding: Spacing.md, backgroundColor: "transparent", borderWidth: 1, borderColor: "rgba(16, 185, 129, 0.2)", borderRadius: Radius.lg, elevation: 0, shadowOpacity: 0 },
    orderLabel: { fontSize: 10, fontWeight: "700", color: Colors.primary, textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 },
    orderTitle: { fontSize: 16, fontWeight: "800", color: Colors.text, marginBottom: 2 },
    orderDate: { fontSize: 13, color: Colors.textMuted, fontWeight: "600", marginBottom: Spacing.sm },
    divider: { height: 1, backgroundColor: "rgba(16, 185, 129, 0.2)", marginVertical: Spacing.sm },
    priceRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginTop: 4 },
    priceLabel: { fontSize: 14, fontWeight: "600", color: Colors.text },
    priceValue: { fontSize: 22, fontWeight: "800", color: Colors.text },

    sectionTitle: { fontSize: 16, fontWeight: "800", color: Colors.text, marginBottom: Spacing.md },

    methodsGrid: { flexDirection: "row", justifyContent: "space-between", marginBottom: Spacing.xl, gap: Spacing.sm },
    methodBox: {
        flex: 1,
        aspectRatio: 1,
        backgroundColor: "transparent",
        borderRadius: Radius.lg,
        borderWidth: 1,
        borderColor: "rgba(226, 232, 240, 0.6)",
        alignItems: "center",
        justifyContent: "center",
        padding: Spacing.sm,
        position: "relative"
    },
    methodBoxActive: { backgroundColor: "#fff", borderWidth: 2 },
    methodLogo: { width: 40, height: 40, marginBottom: 8 },
    methodName: { fontSize: 11, fontWeight: "700", color: Colors.textMuted, textAlign: "center" },
    checkBadge: { position: "absolute", top: -6, right: -6, width: 20, height: 20, borderRadius: 10, alignItems: "center", justifyContent: "center", borderWidth: 2, borderColor: "#fff" },

    formCard: { backgroundColor: "#fff", padding: Spacing.xl, borderRadius: Radius.xl, borderWidth: 1, borderColor: "rgba(226, 232, 240, 0.6)", marginBottom: Spacing.xl, elevation: 0, shadowOpacity: 0 },
    inputLabel: { fontSize: 13, fontWeight: "700", color: Colors.text, marginBottom: 8 },
    inputWrapper: { flexDirection: "row", alignItems: "center", borderWidth: 2, borderColor: "rgba(226, 232, 240, 0.6)", borderRadius: Radius.md, backgroundColor: "#f8fafc", overflow: "hidden", marginBottom: Spacing.sm },
    countryCode: { paddingHorizontal: 12, paddingVertical: 14, backgroundColor: "transparent", color: Colors.textMuted, fontWeight: "700", borderRightWidth: 1, borderRightColor: "rgba(226, 232, 240, 0.6)" },
    input: { flex: 1, paddingHorizontal: 14, paddingVertical: 14, fontSize: 18, color: Colors.text, letterSpacing: 2, fontWeight: "700" },
    inputFull: { borderWidth: 2, borderColor: "rgba(226, 232, 240, 0.6)", borderRadius: Radius.md, backgroundColor: "#f8fafc", paddingHorizontal: 14, paddingVertical: 14, fontSize: 17, letterSpacing: 1, color: Colors.text, fontWeight: "700", marginBottom: Spacing.lg },
    helpText: { fontSize: 12, color: Colors.textMuted, marginTop: 8, lineHeight: 16 },

    row: { flexDirection: "row" },

    actionArea: { marginTop: Spacing.md },
    payButton: { backgroundColor: Colors.primary, borderRadius: Radius.pill, paddingVertical: 16, alignItems: "center", justifyContent: "center", flexDirection: "row", elevation: 2, shadowColor: Colors.primary, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 8 },
    payButtonLoading: { opacity: 0.8 },
    payButtonText: { color: "#fff", fontSize: 16, fontWeight: "800", letterSpacing: 0.5 },
});
