import { useMemo } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Screen } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { useApp } from "@/contexts/app-context";
import { useRefreshOnFocus } from "@/hooks/use-refresh-on-focus";

export default function NotificationsScreen() {
  const { currentNotifications, persistEntity, refreshData } = useApp();
  useRefreshOnFocus();

  const unreadCount = useMemo(
    () => currentNotifications.filter((n) => !n.read).length,
    [currentNotifications],
  );

  function typeConfig(type: string) {
    if (type === "warning")
      return { icon: "alert-circle" as const, color: "#d97706", bg: "#fef3c7", label: "Avertissement" };
    if (type === "success")
      return { icon: "checkmark-circle" as const, color: "#059669", bg: "#ecfdf3", label: "Succès" };
    return { icon: "information-circle" as const, color: "#3b82f6", bg: "#dbeafe", label: "Information" };
  }

  async function markAsRead(notificationId: string) {
    try {
      await persistEntity("notifications", "update", { read: true }, notificationId);
      await refreshData();
    } catch {
      Alert.alert("Erreur", "Erreur lors de la mise à jour.");
    }
  }

  async function markAllAsRead() {
    const unread = currentNotifications.filter((n) => !n.read);
    if (unread.length === 0) return;
    try {
      let ok = 0;
      await Promise.all(
        unread.map(async (n) => {
          try {
            await persistEntity("notifications", "update", { read: true }, n.id);
            ok++;
          } catch { /* skip */ }
        }),
      );
      await refreshData();
    } catch {
      Alert.alert("Erreur", "Erreur lors de la mise à jour.");
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: Colors.bg }}>
      <PageHeader
        title="Notifications"
        back
        right={
          unreadCount > 0 ? (
            <Pressable onPress={markAllAsRead} style={s.markAllBtn}>
              <Ionicons name="checkmark-done" size={18} color={Colors.primary} />
              <Text style={s.markAllText}>Tout lire</Text>
            </Pressable>
          ) : undefined
        }
      />
      <Screen>
        {/* ── Summary pill ── */}
        {currentNotifications.length > 0 && (
          <View style={s.summaryRow}>
            <View style={[s.pill, unreadCount > 0 ? s.pillActive : s.pillMuted]}>
              <Text style={[s.pillText, unreadCount > 0 ? s.pillTextActive : s.pillTextMuted]}>
                {unreadCount > 0 ? `${unreadCount} non lue${unreadCount > 1 ? "s" : ""}` : "Toutes lues"}
              </Text>
            </View>
            <Text style={s.totalText}>{currentNotifications.length} notification{currentNotifications.length > 1 ? "s" : ""}</Text>
          </View>
        )}

        {currentNotifications.length > 0 ? (
          <View style={s.list}>
            {currentNotifications.map((notification, idx) => {
              const cfg = typeConfig(notification.type);
              const isUnread = !notification.read;
              return (
                <Pressable
                  key={notification.id}
                  onPress={() => isUnread && markAsRead(notification.id)}
                  style={({ pressed }) => [
                    s.item,
                    isUnread && s.itemUnread,
                    pressed && isUnread && { opacity: 0.7 },
                    idx === currentNotifications.length - 1 && { borderBottomWidth: 0 },
                  ]}
                >
                  {/* Left accent bar for unread */}
                  {isUnread && <View style={s.accentBar} />}

                  {/* Icon */}
                  <View style={[s.iconCircle, { backgroundColor: cfg.bg }]}>
                    <Ionicons name={cfg.icon} size={20} color={cfg.color} />
                  </View>

                  {/* Content */}
                  <View style={s.content}>
                    <View style={s.topRow}>
                      <Text style={[s.title, isUnread && s.titleUnread]} numberOfLines={1}>
                        {notification.title}
                      </Text>
                      {isUnread && <View style={s.dot} />}
                    </View>
                    <Text style={s.message} numberOfLines={3}>
                      {notification.message}
                    </Text>
                    <View style={s.meta}>
                      <View style={[s.typeBadge, { backgroundColor: cfg.bg }]}>
                        <Text style={[s.typeBadgeText, { color: cfg.color }]}>{cfg.label}</Text>
                      </View>
                      <Text style={s.date}>{notification.date}</Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={s.empty}>
            <View style={s.emptyIconWrap}>
              <Ionicons name="notifications-off-outline" size={40} color={Colors.textMuted + "60"} />
            </View>
            <Text style={s.emptyTitle}>Aucune notification</Text>
            <Text style={s.emptyDesc}>Les messages de la plateforme apparaîtront ici.</Text>
          </View>
        )}
      </Screen>
    </View>
  );
}

const s = StyleSheet.create({
  /* Mark all */
  markAllBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  markAllText: {
    fontSize: 13,
    fontWeight: "600",
    color: Colors.primary,
  },
  /* Summary */
  summaryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 20,
  },
  pillActive: {
    backgroundColor: Colors.primary,
  },
  pillMuted: {
    backgroundColor: Colors.border,
  },
  pillText: {
    fontSize: 12,
    fontWeight: "700",
  },
  pillTextActive: {
    color: "#fff",
  },
  pillTextMuted: {
    color: Colors.textMuted,
  },
  totalText: {
    fontSize: 12,
    color: Colors.textMuted,
  },
  /* List */
  list: {
    backgroundColor: "#fff",
    borderRadius: Radius.md,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: Colors.border,
  },
  item: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 14,
    paddingHorizontal: 14,
    paddingLeft: 14,
    gap: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: Colors.border,
    backgroundColor: "#fff",
  },
  itemUnread: {
    backgroundColor: "#f0fdf4",
    paddingLeft: 10,
  },
  accentBar: {
    width: 3,
    alignSelf: "stretch",
    borderRadius: 2,
    backgroundColor: Colors.primary,
    marginRight: -4,
  },
  /* Icon */
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  /* Content */
  content: {
    flex: 1,
    minWidth: 0,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  title: {
    fontSize: 14,
    fontWeight: "500",
    color: Colors.text,
    flex: 1,
  },
  titleUnread: {
    fontWeight: "700",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: Colors.primary,
  },
  message: {
    fontSize: 13,
    color: Colors.textMuted,
    lineHeight: 18,
    marginTop: 3,
  },
  meta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 8,
  },
  typeBadge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  date: {
    fontSize: 11,
    color: Colors.textMuted + "90",
  },
  /* Empty */
  empty: {
    alignItems: "center",
    paddingVertical: 64,
    gap: Spacing.sm,
  },
  emptyIconWrap: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.border + "40",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 8,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: "700",
    color: Colors.text,
  },
  emptyDesc: {
    fontSize: 14,
    color: Colors.textMuted,
    textAlign: "center",
    maxWidth: 260,
  },
});
