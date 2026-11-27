import React, { useEffect, useRef } from "react";
import { ActivityIndicator, Animated, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type ScrollViewProps, type TextInputProps, type ViewStyle } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LinearGradient } from "expo-linear-gradient";
import { Colors, Radius, Shadows, Spacing } from "@/constants/theme";

export function Screen({ children, scroll = true, contentContainerStyle }: ScrollViewProps & { scroll?: boolean }) {
  const insets = useSafeAreaInsets();
  const bottomPadding = Math.max(insets.bottom, 16);
  if (!scroll) {
    return <View style={[styles.screen, { paddingBottom: bottomPadding, flex: 1 }, contentContainerStyle]}>{children}</View>;
  }
  return (
    <ScrollView style={styles.flex} contentContainerStyle={[styles.screen, { paddingBottom: bottomPadding + 20 }, contentContainerStyle]} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  );
}

export function Hero({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <LinearGradient colors={["#1b4332", "#274f3c", "#355c46"]} style={styles.hero}>
      <Text style={styles.heroTitle}>{title}</Text>
      {subtitle ? <Text style={styles.heroSubtitle}>{subtitle}</Text> : null}
      {children}
    </LinearGradient>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function SectionTitle({ title, subtitle, right }: { title: string; subtitle?: string; right?: React.ReactNode }) {
  return (
    <View style={styles.sectionRow}>
      <View style={styles.flex}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {subtitle ? <Text style={styles.sectionSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

export function Button({ label, onPress, variant = "primary", loading = false, disabled = false, style: customStyle }: { label: string; onPress?: () => void; variant?: "primary" | "secondary" | "ghost" | "danger"; loading?: boolean; disabled?: boolean; style?: ViewStyle }) {
  const isGhost = variant === "ghost";
  const backgroundColor =
    variant === "primary"
      ? Colors.primary
      : variant === "danger"
        ? Colors.danger
        : variant === "secondary"
          ? Colors.accent
          : "transparent";
  const color = variant === "secondary" ? Colors.primary : isGhost ? Colors.primary : Colors.white;
  return (
    <Pressable disabled={disabled || loading} onPress={onPress} style={({ pressed }) => [styles.button, { backgroundColor, borderColor: "transparent", borderWidth: isGhost ? 0 : 1, opacity: disabled ? 0.5 : pressed ? 0.85 : 1 }, isGhost && styles.buttonGhost, customStyle]}>
      {loading ? <ActivityIndicator color={color} /> : <Text style={[styles.buttonText, { color }, isGhost && styles.buttonGhostText]}>{label}</Text>}
    </Pressable>
  );
}

export function Input({ label, error, multiline, style, ...props }: TextInputProps & { label?: string; error?: string | null }) {
  return (
    <View style={styles.inputWrap}>
      {label ? <Text style={styles.inputLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={Colors.textMuted}
        multiline={multiline}
        style={[styles.input, multiline ? styles.inputMultiline : null, style]}
        {...props}
      />
      {error ? <Text style={styles.inputError}>{error}</Text> : null}
    </View>
  );
}

export function Badge({ label, tone = "neutral" }: { label: string; tone?: "neutral" | "success" | "warning" | "danger" }) {
  const palette =
    tone === "success"
      ? { bg: Colors.successSoft, text: Colors.success }
      : tone === "warning"
        ? { bg: Colors.warningSoft, text: Colors.warning }
        : tone === "danger"
          ? { bg: Colors.dangerSoft, text: Colors.danger }
          : { bg: Colors.surfaceMuted, text: Colors.textMuted };
  return (
    <View style={[styles.badge, { backgroundColor: palette.bg }]}>
      <Text style={[styles.badgeText, { color: palette.text }]}>{label}</Text>
    </View>
  );
}

export function StatCard({ label, value, meta }: { label: string; value: string | number; meta?: string }) {
  return (
    <Card style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={styles.statValue}>{value}</Text>
      {meta ? <Text style={styles.statMeta}>{meta}</Text> : null}
    </Card>
  );
}

export function EmptyState({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <Card style={styles.emptyCard}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
    </Card>
  );
}

export function Skeleton({ width, height, borderRadius = Radius.sm }: { width: number | `${number}%`; height: number; borderRadius?: number }) {
  const opacity = useRef(new Animated.Value(0.3)).current;
  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 0.3, duration: 800, useNativeDriver: true }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);
  return <Animated.View style={{ width: width as any, height, borderRadius, backgroundColor: Colors.border }} />;
}

export const styles = StyleSheet.create({
  flex: { flex: 1 },
  screen: {
    flexGrow: 1,
    backgroundColor: Colors.bg,
    padding: Spacing.lg,
    gap: Spacing.lg,
  },
  hero: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    gap: Spacing.sm,
  },
  heroTitle: {
    color: Colors.white,
    fontSize: 28,
    fontWeight: "800",
  },
  heroSubtitle: {
    color: "rgba(255,255,255,0.78)",
    fontSize: 15,
    lineHeight: 22,
  },
  card: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.lg,
    gap: Spacing.sm,
    ...Shadows.card,
  },
  sectionRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: Spacing.md,
  },
  sectionTitle: {
    color: Colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: Colors.textMuted,
    marginTop: 4,
  },
  button: {
    minHeight: 48,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.md,
    borderWidth: 1,
  },
  buttonText: {
    fontSize: 15,
    fontWeight: "700",
  },
  buttonGhost: {
    minHeight: 40,
    paddingHorizontal: 12,
    borderRadius: Radius.sm,
  },
  buttonGhostText: {
    fontSize: 14,
  },
  inputWrap: {
    gap: 6,
  },
  inputLabel: {
    color: Colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    minHeight: 48,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
    paddingHorizontal: 14,
    color: Colors.text,
  },
  inputMultiline: {
    minHeight: 120,
    textAlignVertical: "top",
    paddingTop: 14,
  },
  inputError: {
    color: Colors.danger,
    fontSize: 12,
  },
  badge: {
    alignSelf: "flex-start",
    borderRadius: Radius.pill,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: "700",
  },
  statCard: {
    flex: 1,
    minWidth: 150,
  },
  statLabel: {
    color: Colors.textMuted,
    fontSize: 13,
    fontWeight: "600",
  },
  statValue: {
    color: Colors.text,
    fontSize: 24,
    fontWeight: "800",
  },
  statMeta: {
    color: Colors.textMuted,
    fontSize: 12,
  },
  emptyCard: {
    alignItems: "center",
    paddingVertical: 32,
  },
  emptyTitle: {
    color: Colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  emptySubtitle: {
    color: Colors.textMuted,
    textAlign: "center",
    marginTop: 6,
  },
});