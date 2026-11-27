import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Button, Card, Hero, Screen, SectionTitle } from "@/components/ct-ui";
import { PageHeader } from "@/components/page-header";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { ABONNEMENT_WEB_BASE_URL } from "@/lib/config";
import { fetchPublicLandingData } from "@/lib/api";
import { ASSETS, parseFrDate, formatFrDate } from "@/lib/helpers";
import type { Edition, SubscriptionOffer } from "@/lib/types";

function formatPrice(value: number) {
  return value.toLocaleString("fr-FR");
}

function buildSubscribeReturnUrl(offerId: string) {
  return `/espace-abonne/paiement/abonnement/${encodeURIComponent(offerId)}`;
}

export default function AbonnementLandingScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [offers, setOffers] = useState<SubscriptionOffer[]>([]);
  const [editions, setEditions] = useState<Edition[]>([]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchPublicLandingData();
      setOffers(data.offers);
      setEditions(data.editions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Impossible de charger les offres.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const recommendedId = useMemo(() => {
    const yearly = offers.find((o) => o.durationMonths === 12);
    return yearly?.id ?? offers[0]?.id;
  }, [offers]);

  function openWebLanding() {
    Linking.openURL(`${ABONNEMENT_WEB_BASE_URL}/abonnement`).catch(() => null);
  }

  function openWebSignup() {
    Linking.openURL(`${ABONNEMENT_WEB_BASE_URL}/inscription`).catch(() => null);
  }

  function goToLogin(returnUrl?: string) {
    router.push({
      pathname: "/connexion",
      params: returnUrl ? { returnUrl } : undefined,
    } as never);
  }

  function handleSubscribe(offerId: string) {
    goToLogin(buildSubscribeReturnUrl(offerId));
  }

  return (
    <View style={styles.root}>
      <PageHeader title="Abonnement" back />
      <Screen>
        <Hero
          title="L'actualité certifiée, partout avec vous"
          subtitle="Accédez au kiosque numérique PDF, aux archives et aux contenus premium du Cameroon Tribune."
        />

        {loading ? (
          <View style={styles.centered}>
            <ActivityIndicator size="large" color={Colors.primary} />
            <Text style={styles.muted}>Chargement des offres…</Text>
          </View>
        ) : error ? (
          <Card style={styles.errorCard}>
            <Text style={styles.errorText}>{error}</Text>
            <Button label="Réessayer" onPress={load} />
          </Card>
        ) : (
          <>
            <SectionTitle
              title="Forfaits"
              subtitle="Tarifs officiels — paiement sécurisé sur le portail."
            />

            {offers.length === 0 ? (
              <Card>
                <Text style={styles.muted}>Aucune offre active pour le moment.</Text>
              </Card>
            ) : (
              offers.map((offer) => {
                const isRecommended = offer.id === recommendedId && offers.length > 1;
                const monthly =
                  offer.durationMonths > 0
                    ? Math.round(offer.priceNum / offer.durationMonths)
                    : offer.priceNum;

                return (
                  <Card key={offer.id} style={[styles.offerCard, isRecommended && styles.offerRecommended]}>
                    {isRecommended ? (
                      <View style={styles.badgeRow}>
                        <Ionicons name="star" size={12} color={Colors.accent} />
                        <Text style={styles.badgeText}>Le plus choisi</Text>
                      </View>
                    ) : null}
                    <Text style={styles.offerName}>{offer.name}</Text>
                    <Text style={styles.offerDuration}>{offer.duration}</Text>
                    {offer.description ? (
                      <Text style={styles.offerDesc}>{offer.description}</Text>
                    ) : null}
                    <View style={styles.priceRow}>
                      <Text style={styles.priceValue}>{formatPrice(offer.priceNum)}</Text>
                      <Text style={styles.priceUnit}>FCFA</Text>
                    </View>
                    {offer.durationMonths > 1 ? (
                      <Text style={styles.priceHint}>
                        Soit {formatPrice(monthly)} FCFA / mois
                      </Text>
                    ) : null}
                    <Button
                      label="S'abonner"
                      onPress={() => handleSubscribe(offer.id)}
                      style={styles.offerButton}
                    />
                  </Card>
                );
              })
            )}

            <SectionTitle
              title="Dernières éditions"
              subtitle="Parcourez les numéros récents du kiosque numérique."
            />

            {editions.length === 0 ? (
              <Card>
                <Text style={styles.muted}>Aucune édition publiée pour le moment.</Text>
              </Card>
            ) : (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.editionsRow}
              >
                {editions.map((edition) => (
                  <Pressable
                    key={edition.id}
                    style={styles.editionCard}
                    onPress={() => goToLogin("/espace-abonne/kiosque")}
                  >
                    <Image
                      source={{ uri: edition.cover || ASSETS.ctCover1 }}
                      style={styles.editionCover}
                      contentFit="cover"
                    />
                    <Text style={styles.editionType} numberOfLines={1}>
                      {edition.typeLabel || edition.type}
                    </Text>
                    <Text style={styles.editionTitle} numberOfLines={2}>
                      {edition.title}
                    </Text>
                    <Text style={styles.editionMeta}>
                      {formatFrDate(parseFrDate(edition.date))} · {edition.pages} p.
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}

            <Card style={styles.ctaCard}>
              <Text style={styles.ctaTitle}>Prêt à commencer ?</Text>
              <Text style={styles.ctaText}>
                Connectez-vous pour accéder au kiosque ou créez votre compte sur le portail web.
              </Text>
              <Button label="Se connecter" onPress={() => goToLogin()} />
              <Button
                label="Créer un compte (web)"
                variant="secondary"
                onPress={openWebSignup}
                style={styles.ctaSecondary}
              />
            </Card>

            <Pressable style={styles.webLink} onPress={openWebLanding}>
              <Ionicons name="globe-outline" size={18} color={Colors.primary} />
              <Text style={styles.webLinkText}>Voir la landing complète sur le web</Text>
              <Ionicons name="open-outline" size={16} color={Colors.textMuted} />
            </Pressable>
          </>
        )}
      </Screen>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Colors.bg },
  centered: { alignItems: "center", gap: Spacing.sm, paddingVertical: Spacing.xl },
  muted: { color: Colors.textMuted, fontSize: 14, lineHeight: 20 },
  errorCard: { gap: Spacing.md },
  errorText: { color: Colors.danger, fontSize: 14 },
  offerCard: { marginBottom: Spacing.md },
  offerRecommended: { borderColor: Colors.primary, borderWidth: 1.5 },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: Spacing.xs,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1,
    color: Colors.accent,
    textTransform: "uppercase",
  },
  offerName: { fontSize: 20, fontWeight: "800", color: Colors.text },
  offerDuration: {
    marginTop: 4,
    fontSize: 11,
    fontWeight: "700",
    letterSpacing: 1,
    color: Colors.textMuted,
    textTransform: "uppercase",
  },
  offerDesc: { marginTop: Spacing.sm, fontSize: 14, color: Colors.textMuted, lineHeight: 20 },
  priceRow: { flexDirection: "row", alignItems: "baseline", gap: 6, marginTop: Spacing.md },
  priceValue: { fontSize: 28, fontWeight: "800", color: Colors.text },
  priceUnit: { fontSize: 13, fontWeight: "700", color: Colors.textMuted },
  priceHint: { marginTop: 4, fontSize: 12, fontWeight: "700", color: Colors.primary },
  offerButton: { marginTop: Spacing.md },
  editionsRow: { gap: Spacing.sm, paddingBottom: Spacing.sm },
  editionCard: {
    width: 148,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
    padding: Spacing.sm,
  },
  editionCover: {
    width: "100%",
    aspectRatio: 3 / 4,
    borderRadius: Radius.md,
    backgroundColor: Colors.surfaceMuted,
  },
  editionType: {
    marginTop: Spacing.xs,
    fontSize: 9,
    fontWeight: "800",
    letterSpacing: 0.8,
    color: Colors.primary,
    textTransform: "uppercase",
  },
  editionTitle: { marginTop: 2, fontSize: 13, fontWeight: "700", color: Colors.text },
  editionMeta: { marginTop: 2, fontSize: 11, color: Colors.textMuted },
  ctaCard: { marginTop: Spacing.md, gap: Spacing.sm },
  ctaTitle: { fontSize: 18, fontWeight: "800", color: Colors.text },
  ctaText: { fontSize: 14, color: Colors.textMuted, lineHeight: 20 },
  ctaSecondary: { marginTop: Spacing.xs },
  webLink: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    paddingVertical: Spacing.lg,
  },
  webLinkText: { fontSize: 13, fontWeight: "700", color: Colors.primary },
});
