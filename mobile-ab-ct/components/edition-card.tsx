import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { Badge, Card } from "@/components/ct-ui";
import { badgeTone } from "@/lib/helpers";
import type { Edition } from "@/lib/types";

export function EditionCard({ edition, onPress, footer, variant = "compact" }: { edition: Edition; onPress?: () => void; footer?: React.ReactNode; variant?: "compact" | "full" }) {
  if (variant === "full") {
    return (
      <Pressable onPress={onPress}>
        <Card style={styles.cardFull}>
          <Image source={{ uri: edition.cover }} style={styles.coverFull} contentFit="cover" />
          <View style={styles.content}>
            <View style={styles.header}>
              <Text style={styles.title} numberOfLines={2}>{edition.title}</Text>
              <Badge label={edition.status} tone={badgeTone(edition.status) as any} />
            </View>
            <View style={styles.metaRow}>
              <Ionicons name="calendar-outline" size={12} color={Colors.textMuted} />
              <Text style={styles.meta}>{edition.date}</Text>
              <Ionicons name="book-outline" size={12} color={Colors.textMuted} />
              <Text style={styles.meta}>{edition.pages} pages</Text>
              <Ionicons name="eye-outline" size={12} color={Colors.textMuted} />
              <Text style={styles.meta}>{edition.views} vues</Text>
            </View>
            {edition.summary ? <Text style={styles.summary} numberOfLines={3}>{edition.summary}</Text> : null}
            {footer}
          </View>
        </Card>
      </Pressable>
    );
  }

  return (
    <Pressable onPress={onPress} style={{ width: "100%", flex: 1 }}>
      <Card style={[styles.cardCompact, { flex: 1 }]}>
        <Image source={{ uri: edition.cover }} style={styles.coverCompact} contentFit="cover" />
        <View style={styles.rowContent}>
          <Text style={styles.titleCompact} numberOfLines={2}>{edition.title}</Text>
          <View style={styles.metaRow}>
            <Ionicons name="calendar-outline" size={11} color={Colors.textMuted} />
            <Text style={styles.metaCompact}>{edition.date}</Text>
          </View>
          <View style={styles.badgeRow}>
            <Badge label={edition.typeLabel || edition.status} tone={badgeTone(edition.status) as any} />
          </View>
          {footer && <View style={{ marginTop: 4 }}>{footer}</View>}
        </View>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  /* ── Compact (default) ── */
  cardCompact: {
    padding: Spacing.sm,
    flex: 1, // Let it naturally fill height in a flex container
    flexDirection: "column", // Stack vertically for 2-column grid
    gap: Spacing.sm,
  },
  coverCompact: {
    width: "100%",
    aspectRatio: 0.73, // Newspaper aspect ratio
    borderRadius: Radius.sm,
    backgroundColor: Colors.surfaceMuted,
  },
  rowContent: {
    flex: 1,
    gap: 6,
  },
  titleCompact: {
    color: Colors.text,
    fontSize: 14,
    fontWeight: "700",
    lineHeight: 19,
  },
  metaCompact: {
    color: Colors.textMuted,
    fontSize: 11,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 2,
  },

  /* ── Full ── */
  cardFull: {
    padding: 0,
    overflow: "hidden",
  },
  coverFull: {
    width: "100%",
    aspectRatio: 16 / 10,
    backgroundColor: Colors.surfaceMuted,
  },
  content: {
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  header: {
    gap: Spacing.sm,
  },
  title: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 22,
  },
  metaRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  meta: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  summary: {
    color: Colors.textMuted,
    fontSize: 13,
    lineHeight: 19,
  },
});