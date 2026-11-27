import { Alert, Pressable, Share, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Badge, Button, Card, Screen, SectionTitle } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { badgeTone } from "@/lib/helpers";

export default function BillingScreen() {
  const { currentInvoices } = useApp();

  async function shareInvoice(invoice: typeof currentInvoices[number]) {
    try {
      await Share.share({
        title: `Facture ${invoice.reference}`,
        message: `Facture ${invoice.reference}\nPériode : ${invoice.period}\nDate : ${invoice.date}\nMontant : ${invoice.amount}\nStatut : ${invoice.status}`,
      });
    } catch {
      Alert.alert("Facturation", "Le partage n'est pas disponible sur cet appareil.");
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Facturation" back />
      <Screen>
      <Card style={{ padding: 0 }}>
        {/* Header */}
        <View style={s.header}>
          <Ionicons name="document-text-outline" size={20} color={Colors.primary} />
          <Text style={s.headerTitle}>Historique des factures</Text>
        </View>

        {/* Invoice list */}
        {currentInvoices.length > 0 ? (
          currentInvoices.map((invoice) => (
            <View key={invoice.id} style={s.invoiceRow}>
              <View style={s.invoiceIconWrap}>
                <Ionicons name="card-outline" size={18} color={Colors.primary} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={s.invoiceRef}>{invoice.reference || invoice.id}</Text>
                <Text style={s.invoiceMeta}>
                  {invoice.period} • {invoice.date}
                </Text>
              </View>
              <View style={s.invoiceRight}>
                <Text style={s.invoiceAmount}>{invoice.amount}</Text>
                <Badge label={invoice.status} tone={badgeTone(invoice.status) as any} />
              </View>
              <Pressable onPress={() => shareInvoice(invoice)} style={s.shareBtn}>
                <Ionicons name="share-outline" size={18} color={Colors.primary} />
              </Pressable>
            </View>
          ))
        ) : (
          <Text style={s.empty}>
            Aucune facture n'est encore disponible pour ce compte.
          </Text>
        )}
      </Card>
    </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    padding: Spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  headerTitle: { fontSize: 16, fontWeight: "800", color: Colors.text },

  invoiceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
  },
  invoiceIconWrap: {
    width: 40, height: 40, borderRadius: Radius.sm,
    backgroundColor: Colors.primarySoft, alignItems: "center", justifyContent: "center",
  },
  invoiceRef: { fontSize: 14, fontWeight: "700", color: Colors.text },
  invoiceMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  invoiceRight: { alignItems: "flex-end", gap: 4 },
  invoiceAmount: { fontSize: 14, fontWeight: "800", color: Colors.text },

  shareBtn: {
    width: 36, height: 36, borderRadius: Radius.sm,
    alignItems: "center", justifyContent: "center",
    backgroundColor: Colors.primarySoft,
  },

  empty: {
    padding: Spacing.xl,
    textAlign: "center",
    color: Colors.textMuted,
    fontSize: 13,
  },
});
