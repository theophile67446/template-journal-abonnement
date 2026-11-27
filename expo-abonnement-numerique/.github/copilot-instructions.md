# GitHub Copilot Instructions — expo-abonnement-numerique
# CT-DIGITAL-2026 — Application Mobile Cameroon Tribune

## PROJET
Application mobile React Native / Expo — portail abonné mobile de Cameroon Tribune (SOPECAM).
Authentification, lecture d'articles, kiosque PDF, gestion d'abonnement, notifications push.
Données via strapi-abonnement-numerique (Strapi v5, :1337).

## STACK
- Expo SDK 52 — Expo Router (file-based routing)
- React Native + TypeScript 5
- StyleSheet.create — styles natifs UNIQUEMENT (pas de Tailwind)
- Ionicons / @expo/vector-icons — icônes
- SecureStore — stockage sécurisé du token
- expo-notifications — notifications push
- Bundle ID : com.cameroontribune.abonnement

## ARCHITECTURE
```
app/
  _layout.tsx / index.tsx / onboarding.tsx / connexion.tsx
  premiere-connexion.tsx / changer-mot-de-passe.tsx
  (subscriber)/
    _layout.tsx           → guard session
    (tabs)/               → index(accueil), kiosque, abonnement, profil,
                            recherche, compte, facturation, appareils,
                            notifications, securite, support, lire
    lecteur/              → lecteur PDF/article
  (admin)/
    (tabs)/               → tableau de bord admin
components/
  ct-ui.tsx               → CTButton, CTCard, CTHero, CTScreen
  edition-card.tsx / page-header.tsx
constants/
  theme.ts                → Colors, Spacing, Radius, Typography
contexts/ hooks/ lib/
```

## CONVENTIONS ABSOLUES

### Styles — StyleSheet.create obligatoire
```typescript
import { StyleSheet } from "react-native";
import { Colors, Spacing, Radius } from "@/constants/theme";

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.light.background,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
});
```

### Navigation Expo Router
```typescript
import { router, useLocalSearchParams } from "expo-router";

router.push("/(subscriber)/(tabs)/kiosque");
router.replace("/connexion");
router.back();

const { slug } = useLocalSearchParams<{ slug: string }>();
```

### Session — SecureStore (jamais AsyncStorage)
```typescript
import * as SecureStore from "expo-secure-store";

await SecureStore.setItemAsync("ct-token", token);
const token = await SecureStore.getItemAsync("ct-token");
await SecureStore.deleteItemAsync("ct-token");
```

### Appels API strapi-abonnement-numerique
```typescript
const token = await SecureStore.getItemAsync("ct-token");
const res = await fetch(`${process.env.EXPO_PUBLIC_BACK_URL}/api/[endpoint]`, {
  headers: {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
  },
  method: "POST",
  body: JSON.stringify(data),
});
```

### Composants CT natifs (components/ct-ui.tsx)
```typescript
// Button
<CTButton label="Se connecter" variant="primary" onPress={fn} loading={false} />
// variant: "primary" | "secondary" | "outline" | "danger"

// Card
<CTCard elevation={1}>
  <CTCardContent>{children}</CTCardContent>
</CTCard>

// Screen (layout de base avec header)
<CTScreen title="Mon kiosque" showBack scrollable>
  {children}
</CTScreen>
```

### mustChangePassword — vérification obligatoire
```typescript
// Dans _layout.tsx du groupe (subscriber) et après chaque login
if (payload.mustChangePassword) {
  router.replace("/changer-mot-de-passe");
}
```

## VARIABLES D'ENVIRONNEMENT (EXPO_PUBLIC_*)
- `EXPO_PUBLIC_BACK_URL` — URL strapi-abonnement-numerique (https://srv1603650.hstgr.cloud:1337)
- `EXPO_PUBLIC_STRAPI_URL` — URL strapi-journal-numerique (https://srv1603650.hstgr.cloud:1338)

## IDENTITÉ VISUELLE
- CT Green #0A8A43 (primaire) — CT Red #F21F26 (alertes)
- CT Blue #1FA9E1 — CT Yellow #E8C21A (premium)
- CT Anthracite #1D2939 — CT Cream #F8F8F5
- Dark : fond #121212, carte #1E1E1E, texte #F5F5F5

## RÈGLES CRITIQUES — NE JAMAIS FAIRE
- Styles inline — toujours StyleSheet.create()
- AsyncStorage pour le token — toujours SecureStore
- Appels API sans Bearer token
- Ignorer mustChangePassword
- id integer depuis l'API — toujours documentId
- Dupliquer les tokens design — constants/theme.ts uniquement
- useEffect pour la navigation — toujours router.push/replace
- Tailwind — pas compatible React Native

## RELATIONS INTER-PROJETS
- strapi-abonnement-numerique (../strapi-abonnement-numerique) : source principale :1337
- strapi-journal-numerique (../ct/strapi-journal-numerique) : articles :1338
- abonnement (../abonnement) : portail web équivalent :443
- VPS : srv1603650.hstgr.cloud, Docker journal-numerique-net
