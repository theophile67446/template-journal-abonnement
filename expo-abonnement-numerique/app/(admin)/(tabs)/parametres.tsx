import { useState } from "react";
import { Alert, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Input, Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";

export default function AdminSettingsScreen() {
  const { settings, persistEntity } = useApp();
  useRefreshOnFocus();

  // General
  const [platformName, setPlatformName] = useState(settings.platformName || "Cameroon Tribune");
  const [contactEmail, setContactEmail] = useState(settings.contactEmail);
  const [phone, setPhone] = useState(settings.phone);
  const [address, setAddress] = useState(settings.address);
  const [archiveThreshold, setArchiveThreshold] = useState(settings.archiveBeforeDate || "");

  // Security
  const [deviceLimit, setDeviceLimit] = useState(String(settings.deviceLimit ?? 3));
  const [autoBlock, setAutoBlock] = useState(settings.autoBlock ?? true);
  const [require2FA, setRequire2FA] = useState(settings.twoFactorForAdmins ?? false);
  const [watermark, setWatermark] = useState(settings.watermarkPdf ?? false);

  // Auto notifications
  const [notifExpiry30, setNotifExpiry30] = useState(settings.notifications?.reminder30 ?? true);
  const [notifExpiry7, setNotifExpiry7] = useState(settings.notifications?.reminder7 ?? true);
  const [notifNewEdition, setNotifNewEdition] = useState(settings.notifications?.newEdition ?? true);
  const [notifPayment, setNotifPayment] = useState(settings.notifications?.paymentConfirmation ?? true);
  const [notifDeviceAlert, setNotifDeviceAlert] = useState(settings.notifications?.deviceOverflow ?? true);

  // Indexing
  const [smartToc, setSmartToc] = useState(settings.enableStructuredView ?? true);
  const [advancedSearch, setAdvancedSearch] = useState(settings.enableAdvancedSearch ?? true);

  async function save() {
    await persistEntity("settings", "update", {
      ...settings,
      platformName,
      contactEmail,
      phone,
      address,
      archiveBeforeDate: archiveThreshold,
      deviceLimit: parseInt(deviceLimit) || 3,
      autoBlock,
      twoFactorForAdmins: require2FA,
      watermarkPdf: watermark,
      notifications: {
        reminder30: notifExpiry30,
        reminder7: notifExpiry7,
        newEdition: notifNewEdition,
        paymentConfirmation: notifPayment,
        deviceOverflow: notifDeviceAlert,
      },
      enableStructuredView: smartToc,
      enableAdvancedSearch: advancedSearch,
    });
    Alert.alert("Paramètres", "Les paramètres ont été mis à jour.");
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Paramètres" back />
      <Screen>
        <Text style={s.title}>Paramètres</Text>

        {/* ── General ── */}
        <Card>
          <View style={s.cardHeader}>
            <Ionicons name="settings-outline" size={18} color={Colors.primary} />
            <Text style={s.cardTitle}>Paramètres généraux</Text>
          </View>
          <Input label="Nom de la plateforme" value={platformName} onChangeText={setPlatformName} />
          <Input label="Email de contact" value={contactEmail} onChangeText={setContactEmail} />
          <Input label="Téléphone" value={phone} onChangeText={setPhone} />
          <Input label="Adresse" value={address} onChangeText={setAddress} multiline />
          <Input
            label="Seuil d'archivage des éditions"
            value={archiveThreshold}
            onChangeText={setArchiveThreshold}
            placeholder="01/01/2026"
          />
          <Text style={s.helpText}>
            Toute édition datée avant ce seuil sera automatiquement classée en archive.
          </Text>
        </Card>

        {/* ── Security ── */}
        <Card>
          <View style={s.cardHeader}>
            <Ionicons name="shield-outline" size={18} color={Colors.primary} />
            <Text style={s.cardTitle}>Sécurité & limites</Text>
          </View>

          <View style={s.settingRow}>
            <View style={{ flex: 1 }}>
              <Text style={s.settingLabel}>Limite d'appareils par abonné</Text>
              <Text style={s.settingDesc}>Nombre maximum d'appareils actifs simultanément</Text>
            </View>
            <Input value={deviceLimit} onChangeText={setDeviceLimit} placeholder="3" />
          </View>

          <ToggleRow
            label="Blocage automatique"
            desc="Bloquer le compte si la limite est dépassée"
            value={autoBlock}
            onToggle={setAutoBlock}
          />
          <ToggleRow
            label="Authentification à deux facteurs"
            desc="Obligatoire pour les administrateurs"
            value={require2FA}
            onToggle={setRequire2FA}
          />
          <ToggleRow
            label="Watermarking PDF"
            desc="Ajouter un filigrane de sécurité sur la lecture"
            value={watermark}
            onToggle={setWatermark}
          />
        </Card>

        {/* ── Auto notifications ── */}
        <Card>
          <View style={s.cardHeader}>
            <Ionicons name="notifications-outline" size={18} color={Colors.primary} />
            <Text style={s.cardTitle}>Notifications automatiques</Text>
          </View>
          <ToggleRow label="Rappel avant expiration (J-30)" value={notifExpiry30} onToggle={setNotifExpiry30} />
          <ToggleRow label="Rappel avant expiration (J-7)" value={notifExpiry7} onToggle={setNotifExpiry7} />
          <ToggleRow label="Notification nouvelle édition" value={notifNewEdition} onToggle={setNotifNewEdition} />
          <ToggleRow label="Confirmation de paiement" value={notifPayment} onToggle={setNotifPayment} />
          <ToggleRow label="Alerte dépassement appareils" value={notifDeviceAlert} onToggle={setNotifDeviceAlert} />
        </Card>

        {/* ── Indexing ── */}
        <Card>
          <View style={s.cardHeader}>
            <Ionicons name="book-outline" size={18} color={Colors.primary} />
            <Text style={s.cardTitle}>Indexation éditoriale intelligente</Text>
          </View>
          <Text style={s.helpText}>
            Ces options contrôlent les fonctionnalités d'exploration de contenu proposées aux abonnés.
          </Text>
          <ToggleRow
            label="Sommaire intelligent"
            desc="Permet aux abonnés de visualiser la structure d'une édition depuis le kiosque"
            value={smartToc}
            onToggle={setSmartToc}
          />
          <ToggleRow
            label="Recherche avancée"
            desc="Donne accès à la recherche plein texte dans toutes les éditions"
            value={advancedSearch}
            onToggle={setAdvancedSearch}
          />
        </Card>

        {/* ── Footer ── */}
        <View style={s.footer}>
          <Button label="Sauvegarder les modifications" onPress={save} />
        </View>
      </Screen>
    </View>
  );
}

function ToggleRow({ label, desc, value, onToggle }: { label: string; desc?: string; value: boolean; onToggle: (v: boolean) => void }) {
  return (
    <View style={s.settingRow}>
      <View style={{ flex: 1 }}>
        <Text style={s.settingLabel}>{label}</Text>
        {desc ? <Text style={s.settingDesc}>{desc}</Text> : null}
      </View>
      <Switch
        value={value}
        onValueChange={onToggle}
        trackColor={{ false: Colors.border, true: Colors.primary + "60" }}
        thumbColor={value ? Colors.primary : Colors.surfaceMuted}
      />
    </View>
  );
}

const s = StyleSheet.create({
  title: { fontSize: 20, fontWeight: "800", color: Colors.text },

  cardHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
  cardTitle: { fontSize: 14, fontWeight: "800", color: Colors.text },

  helpText: { fontSize: 11, color: Colors.textMuted, lineHeight: 16 },

  settingRow: { flexDirection: "row", alignItems: "center", gap: Spacing.md, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: Colors.border + "40" },
  settingLabel: { fontSize: 13, fontWeight: "600", color: Colors.text },
  settingDesc: { fontSize: 11, color: Colors.textMuted, marginTop: 2 },

  footer: { paddingTop: Spacing.md },
});
