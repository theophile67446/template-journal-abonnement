import { useState } from "react";
import { Dimensions, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { Button } from "@/components/ct-ui";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { markOnboardingSeen } from "@/lib/storage";

const { width } = Dimensions.get("window");

const SLIDES = [
  {
    icon: "newspaper-outline" as const,
    title: "Votre kiosque numérique",
    desc: "Accédez à toutes les éditions du Cameroon Tribune directement depuis votre téléphone. Lisez, recherchez et explorez les archives.",
  },
  {
    icon: "book-outline" as const,
    title: "Lecture enrichie",
    desc: "Profitez de la synthèse vocale, sauvegardez votre progression de lecture et ajoutez des éditions à vos favoris.",
  },
  {
    icon: "shield-checkmark-outline" as const,
    title: "Gérez votre compte",
    desc: "Suivez votre abonnement, gérez vos appareils connectés et contactez le support en cas de besoin.",
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const [currentSlide, setCurrentSlide] = useState(0);

  async function handleNext() {
    if (currentSlide < SLIDES.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      try {
        await markOnboardingSeen();
      } catch {}
      router.replace("/(subscriber)/");
    }
  }

  async function handleSkip() {
    try {
      await markOnboardingSeen();
    } catch {}
    router.replace("/(subscriber)/");
  }

  const slide = SLIDES[currentSlide];

  return (
    <LinearGradient colors={["#1b4332", "#274f3c", "#355c46"]} style={s.container}>
      <View style={s.skipRow}>
        <Button label="Passer" variant="ghost" onPress={handleSkip} />
      </View>

      <View style={s.content}>
        <View style={s.iconCircle}>
          <Ionicons name={slide.icon} size={56} color={Colors.accent} />
        </View>
        <Text style={s.title}>{slide.title}</Text>
        <Text style={s.desc}>{slide.desc}</Text>
      </View>

      <View style={s.footer}>
        {/* Dots */}
        <View style={s.dots}>
          {SLIDES.map((_, i) => (
            <View key={i} style={[s.dot, i === currentSlide && s.dotActive]} />
          ))}
        </View>

        <Button
          label={currentSlide < SLIDES.length - 1 ? "Suivant" : "Commencer"}
          variant="secondary"
          onPress={handleNext}
        />
      </View>
    </LinearGradient>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: Spacing.xl, paddingVertical: Spacing.xxl },
  skipRow: { alignItems: "flex-end" },
  content: {
    flex: 1, alignItems: "center", justifyContent: "center", gap: Spacing.lg,
  },
  iconCircle: {
    width: 120, height: 120, borderRadius: 60,
    backgroundColor: "rgba(255,255,255,0.1)",
    alignItems: "center", justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  title: {
    fontSize: 28, fontWeight: "800", color: "#fff", textAlign: "center",
  },
  desc: {
    fontSize: 16, color: "rgba(255,255,255,0.78)", textAlign: "center",
    lineHeight: 24, maxWidth: 320,
  },
  footer: { gap: Spacing.lg, paddingBottom: Spacing.lg },
  dots: { flexDirection: "row", justifyContent: "center", gap: 8 },
  dot: {
    width: 8, height: 8, borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.3)",
  },
  dotActive: { width: 24, backgroundColor: Colors.accent },
});
