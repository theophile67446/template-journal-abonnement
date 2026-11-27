import { useState } from "react";
import { Alert, StyleSheet, Text, View, Pressable, ActivityIndicator } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Card, Screen, SectionTitle } from "@/components/ct-ui";        
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";
import { useRouter } from "expo-router";

export default function DevicesScreen() {
  const router = useRouter();
  const { currentDevices, currentSubscriber, settings, persistEntity, refreshData } = useApp();
  useRefreshOnFocus();
  const [revoking, setRevoking] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  const remainingSlots = Math.max(0, settings.deviceLimit - currentDevices.length);
  const usagePercent = settings.deviceLimit === 0 ? 0 : Math.min(100, Math.round((currentDevices.length / settings.deviceLimit) * 100));

  function deviceIcon(type: string) {
    if (type === "mobile") return "phone-portrait-outline" as const;
    if (type === "tablet") return "tablet-portrait-outline" as const;
    return "desktop-outline" as const;
  }

  async function revokeDevice(deviceId: string) {
    const device = currentDevices.find((d) => d.id === deviceId);
    if (!device) return;
    if (device.current) {
      Alert.alert("Impossible", "Vous ne pouvez pas déconnecter l'appareil en cours d'utilisation.");
      return;
    }
    setRevoking(deviceId);
    try {
      await persistEntity("devices", "delete", undefined, deviceId);
      await refreshData();
      Alert.alert("Appareil", `${device.name} a été déconnecté.`);
    } catch {
      Alert.alert("Erreur", "Erreur lors de la révocation.");
    } finally {
      setRevoking(null);
    }
  }

  async function revokeAllOtherDevices() {
    const removable = currentDevices.filter((d) => !d.current);
    if (removable.length === 0) {
      Alert.alert("Info", "Aucun autre appareil à déconnecter.");
      return;
    }
    setRevokingAll(true);
    try {
      await Promise.all(removable.map((d) => persistEntity("devices", "delete", undefined, d.id)));
      await refreshData();
      Alert.alert("Appareils", "Tous les autres appareils ont été déconnectés.");
    } catch {
      Alert.alert("Erreur", "Erreur lors de la révocation.");
    } finally {
      setRevokingAll(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader title="Appareils connectés" back />
      <Screen>
        <SectionTitle title="Mes appareils" />

        {/* Quota banner */}
        <View style={s.quotaBanner}>
          <View style={s.quotaRow}>
            <Ionicons name="alert-circle-outline" size={20} color={Colors.warning} />
            <View style={{ flex: 1 }}>
              <Text style={s.quotaTitle}>
                Limite d'appareils : {currentDevices.length} / {settings.deviceLimit}
              </Text>
              <Text style={s.quotaDesc}>
                {remainingSlots > 0
                  ? `Vous pouvez connecter encore ${remainingSlots} appareil(s).`
                  : "Aucun emplacement supplémentaire n'est disponible."}
              </Text>
            </View>
          </View>
          {/* Progress bar */}
          <View style={s.progressBg}>
            <View style={[s.progressFill, { width: `${usagePercent}%` }]} />
          </View>
          <Text style={s.quotaPercent}>Occupation du quota : {usagePercent}%</Text>
          <Text style={s.quotaHint}>
            Les appareils sont enregistrés automatiquement lors de la connexion.
          </Text>
          <Pressable style={s.supportLinkBtn} onPress={() => router.push("/(subscriber)/(tabs)/support" as any)}>
            <Text style={s.supportLinkText}>Demander de l'aide</Text>
          </Pressable>
        </View>

        {/* Device list */}
        {currentDevices.length === 0 ? (
          <Text style={s.emptyText}>
            Aucun appareil enregistré. Reconnectez-vous pour enregistrer cet appareil.
          </Text>
        ) : (
          currentDevices.map((device) => (
            <View
              key={device.id}
              style={[s.deviceCard, device.current && s.deviceCurrent]}
            >
              <View style={s.deviceRow}>
                <View style={[s.deviceIconWrap, !device.current && s.deviceIconWrapMuted]}>
                  <Ionicons name={deviceIcon(device.type)} size={18} color={device.current ? Colors.success : Colors.textMuted} />
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <View style={s.deviceNameRow}>
                    <Text style={s.deviceName} numberOfLines={1}>
                      {device.name} - {device.browser}
                    </Text>
                    {device.current && (
                      <View style={s.currentBadge}>
                        <Text style={s.currentBadgeText}>Appareil actuel</Text>
                      </View>
                    )}
                  </View>
                  <Text style={s.deviceMeta}>
                    {device.lastActive}  IP: {device.ip}
                  </Text>
                </View>
                {!device.current && (
                  <Pressable
                    style={({ pressed }) => [
                      s.disconnectBtn,
                      (revoking === device.id || revokingAll) && s.disconnectBtnDisabled,
                      pressed && !revokingAll && !revoking && s.disconnectBtnPressed
                    ]}
                    disabled={revoking === device.id || revokingAll}
                    onPress={() => revokeDevice(device.id)}
                  >
                    {revoking === device.id && <ActivityIndicator color={Colors.danger} size="small" style={{ marginRight: 4 }} />}
                    <Text style={s.disconnectBtnText}>Déconnecter</Text>
                  </Pressable>
                )}
              </View>
            </View>
          ))
        )}

        {/* Disconnect all button */}
        {currentDevices.filter((d) => !d.current).length > 0 && (
          <Pressable 
            style={({ pressed }) => [s.disconnectAllBtn, revokingAll && s.disconnectBtnDisabled, pressed && !revokingAll && s.disconnectAllBtnPressed]}
            disabled={revokingAll}
            onPress={revokeAllOtherDevices}
          >
            {revokingAll ? (
              <ActivityIndicator color={Colors.danger} style={{ marginRight: 8 }} />
            ) : (
              <Ionicons name="warning-outline" size={18} color={Colors.danger} style={{ marginRight: 6 }} />
            )}
            <Text style={s.disconnectAllBtnText}>Déconnecter tous les autres appareils</Text>
          </Pressable>
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  quotaBanner: {
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: "rgba(181, 71, 8, 0.2)",
    backgroundColor: Colors.warningSoft,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  quotaRow: { flexDirection: "row", alignItems: "flex-start", gap: Spacing.sm },
  quotaTitle: { fontSize: 13, fontWeight: "600", color: Colors.warning },
  quotaDesc: { fontSize: 13, color: Colors.textMuted, marginTop: 2 },
  progressBg: {
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(181, 71, 8, 0.1)",
    overflow: "hidden",
    marginTop: 6,
  },
  progressFill: {
    height: 6,
    borderRadius: 3,
    backgroundColor: Colors.warning,
  },
  quotaPercent: { fontSize: 13, fontWeight: "600", color: Colors.text, marginTop: 4 },
  quotaHint: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },
  supportLinkBtn: { alignSelf: "flex-start", marginTop: Spacing.sm },
  supportLinkText: { fontSize: 13, fontWeight: "600", color: Colors.primary },  

  emptyText: { textAlign: "center", color: Colors.textMuted, paddingVertical: 40, fontSize: 14 },

  deviceCard: {
    padding: Spacing.md,
    borderRadius: Radius.sm,
    backgroundColor: Colors.surface,
    marginBottom: 4
  },
  deviceCurrent: {
    backgroundColor: "rgba(6, 118, 71, 0.03)", 
  },
  deviceRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },   
  deviceIconWrap: {
    width: 40, height: 40, borderRadius: Radius.sm,
    backgroundColor: "rgba(6, 118, 71, 0.08)", alignItems: "center", justifyContent: "center",
  },
  deviceIconWrapMuted: {
    backgroundColor: Colors.surfaceMuted,
  },
  deviceNameRow: { flexDirection: "row", alignItems: "center", gap: 6, flexWrap: "wrap", marginBottom: 2 },
  deviceName: { fontSize: 14, fontWeight: "600", color: Colors.text },
  currentBadge: {
    borderRadius: 4, borderWidth: 1, borderColor: "rgba(6, 118, 71, 0.2)",
    backgroundColor: Colors.successSoft, paddingHorizontal: 6, paddingVertical: 2,       
  },
  currentBadgeText: { fontSize: 10, fontWeight: "700", color: Colors.success },      
  deviceMeta: { fontSize: 12, color: Colors.textMuted, marginTop: 2 },

  disconnectBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(180, 35, 24, 0.2)",
    backgroundColor: "transparent",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  disconnectBtnPressed: { backgroundColor: Colors.dangerSoft },
  disconnectBtnText: { fontSize: 10, fontWeight: "600", color: Colors.danger },     
  disconnectBtnDisabled: { opacity: 0.5 },

  disconnectAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "rgba(180, 35, 24, 0.2)",
    backgroundColor: "transparent",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: Radius.sm,
    marginTop: Spacing.sm
  },
  disconnectAllBtnPressed: { backgroundColor: Colors.dangerSoft },
  disconnectAllBtnText: { fontSize: 13, fontWeight: "600", color: Colors.danger }   
});
