# CONTEXT IA — expo-abonnement-numerique
# CT-DIGITAL-2026 — Application Mobile Cameroon Tribune

## PROJET
Application mobile React Native / Expo — portail abonné mobile de Cameroon Tribune (SOPECAM).
Authentification, lecture d'articles, kiosque PDF, gestion d'abonnement, notifications push.
Données via strapi-abonnement-numerique (Strapi v5, :1337) et strapi-journal-numerique (:1338).

## STACK
- Expo SDK 52 — Expo Router (file-based routing)
- React Native + TypeScript 5
- StyleSheet.create — styles natifs UNIQUEMENT (pas de Tailwind, pas de NativeWind)
- Ionicons / @expo/vector-icons — icônes
- expo-secure-store — stockage sécurisé du token JWT
- expo-notifications — notifications push
- expo-document-picker / expo-file-system — gestion PDF
- Bundle ID : com.cameroontribune.abonnement

## ARCHITECTURE
```
app/
  _layout.tsx           → RootLayout + auth guard global
  index.tsx             → splash / redirection
  onboarding.tsx        → onboarding premier lancement
  connexion.tsx         → login
  premiere-connexion.tsx→ first-login (mustChangePassword)
  changer-mot-de-passe.tsx
  reinitialiser-mot-de-passe.tsx
  (subscriber)/         → groupe authentifié abonné
    _layout.tsx         → guard session + mustChangePassword check
    (tabs)/             → navigation par onglets
      _layout.tsx       → TabLayout
      index.tsx         → accueil (tableau de bord)
      kiosque.tsx       → éditions PDF
      abonnement.tsx    → gestion abonnement
      profil.tsx        → profil utilisateur
      recherche.tsx     → recherche articles
      compte.tsx        → paramètres compte
      facturation.tsx   → factures
      appareils.tsx     → appareils enregistrés
      notifications.tsx → préférences notifications
      securite.tsx      → sécurité, changement mdp
      support.tsx       → tickets support
      lire.tsx          → lecture article
      payment.tsx       → paiement
    lecteur/            → lecteur PDF/article immersif
    abonnement-new.tsx  → souscription nouveau plan
    payment-abonnement.tsx → paiement abonnement
  (admin)/              → groupe admin
    _layout.tsx
    (tabs)/
      index.tsx         → dashboard admin
      abonnements.tsx   → gestion abonnements
      abonnes.tsx       → liste abonnés
      analytics.tsx     → statistiques
      campagnes.tsx     → campagnes push/email
      editions.tsx      → gestion éditions
      logs.tsx          → logs activité
      notifications.tsx → envoi notifications
      parametres.tsx    → paramètres plateforme
      support.tsx       → tickets support
      types-editions.tsx→ types d'édition
      menu.tsx          → menu admin
components/
  ct-ui.tsx             → CTButton, CTCard, CTHero, CTScreen (composants CT)
  edition-card.tsx      → carte édition kiosque
  error-boundary.tsx    → gestion erreurs
  external-link.tsx     → liens externes
  haptic-tab.tsx        → onglet avec retour haptique
  page-header.tsx       → en-tête de page
  parallax-scroll-view.tsx
  side-menu.tsx         → menu latéral
  themed-text.tsx       → Text adaptatif dark/light
  themed-view.tsx       → View adaptative dark/light
  ui/                   → composants génériques
constants/
  theme.ts              → Colors (light/dark), Spacing, Radius, Typography
contexts/               → AuthContext, ThemeContext
hooks/                  → useAuth, useSession, useEditions, useNotifications...
lib/
  api.ts                → fetch helpers vers strapi-abonnement-numerique
  session.ts            → gestion token SecureStore
  utils.ts
```

## CONVENTIONS ABSOLUES

### Styles — StyleSheet.create OBLIGATOIRE
```typescript
import { StyleSheet } from "react-native";
import { Colors, Spacing, Radius } from "@/constants/theme";

const styles = StyleSheet.create({
  container: {
    backgroundColor: Colors.light.background,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  title: {
    fontFamily: "Inter-SemiBold",
    fontSize: 16,
    color: Colors.light.text,
  },
  ctGreenBg: {
    backgroundColor: "#0A8A43",
  },
});
```

### Expo Router — Navigation
```typescript
import { router, useLocalSearchParams } from "expo-router";

// Navigation programmatique
router.push("/(subscriber)/(tabs)/kiosque");
router.replace("/connexion"); // remplace l'historique
router.back();

// Récupérer les paramètres
const { slug } = useLocalSearchParams<{ slug: string }>();

// Liens déclaratifs
import { Link } from "expo-router";
<Link href="/(subscriber)/(tabs)/kiosque">Kiosque</Link>
```

### Session — SecureStore (jamais AsyncStorage)
```typescript
import * as SecureStore from "expo-secure-store";

// Sauvegarder après login
await SecureStore.setItemAsync("ct-token", token);

// Lire pour les appels API
const token = await SecureStore.getItemAsync("ct-token");

// Supprimer à la déconnexion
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
});
if (!res.ok) throw new Error("API Error");
const data = await res.json();
```

### Composants CT natifs (components/ct-ui.tsx)
```typescript
// CTButton — variants: "primary" | "secondary" | "outline" | "danger"
<CTButton
  label="Se connecter"
  variant="primary"
  onPress={handleLogin}
  loading={isLoading}
  disabled={isLoading}
/>

// CTCard
<CTCard elevation={1}>
  <CTCardContent>{children}</CTCardContent>
</CTCard>

// CTScreen — layout de base avec header
<CTScreen title="Mon kiosque" showBack scrollable>
  {children}
</CTScreen>

// CTHero — bandeau hero
<CTHero image={coverUrl} title={title} subtitle={subtitle} />
```

### mustChangePassword — vérification obligatoire
```typescript
// Dans _layout.tsx du groupe (subscriber)
useEffect(() => {
  if (session?.mustChangePassword) {
    router.replace("/changer-mot-de-passe");
  }
}, [session]);
```

### Notifications push
```typescript
import * as Notifications from "expo-notifications";

// Demander les permissions
const { status } = await Notifications.requestPermissionsAsync();

// Récupérer le token push
const pushToken = await Notifications.getExpoPushTokenAsync({
  projectId: Constants.expoConfig?.extra?.eas?.projectId,
});

// Enregistrer sur le back
await fetch(`${BACK_URL}/api/devices`, {
  method: "POST",
  headers: { Authorization: `Bearer ${token}` },
  body: JSON.stringify({ pushToken: pushToken.data }),
});
```

## VARIABLES D'ENVIRONNEMENT
- `EXPO_PUBLIC_BACK_URL` — URL strapi-abonnement-numerique (ex: https://srv1603650.hstgr.cloud:1337)
- `EXPO_PUBLIC_STRAPI_URL` — URL strapi-journal-numerique (ex: https://srv1603650.hstgr.cloud:1338)

## IDENTITÉ VISUELLE MOBILE
- CT Green : #0A8A43 (primaire, boutons, accents)
- CT Red : #F21F26 (alertes, breaking)
- CT Blue : #1FA9E1 (international, économie)
- CT Yellow : #E8C21A (premium, culture)
- CT Anthracite : #1D2939 (texte principal)
- CT Cream : #F8F8F5 (fond clair)
- Dark mode : fond #121212, carte #1E1E1E, texte #F5F5F5
- Tokens dans constants/theme.ts → Colors.light.* / Colors.dark.*

## RÈGLES CRITIQUES — NE JAMAIS FAIRE
- ❌ Styles inline — toujours StyleSheet.create()
- ❌ AsyncStorage pour le token — toujours SecureStore
- ❌ Appels API sans token Authorization
- ❌ Ignorer `mustChangePassword` — toujours vérifier dans _layout.tsx
- ❌ `id` integer depuis l'API — toujours `documentId`
- ❌ Dupliquer les tokens de design — toujours constants/theme.ts
- ❌ `useEffect` seul pour la navigation — toujours `router.push/replace`
- ❌ Tailwind / NativeWind — pas compatible avec ce projet
- ❌ Stocker des données sensibles hors SecureStore

## RELATIONS INTER-PROJETS
- strapi-abonnement-numerique (../strapi-abonnement-numerique) : source de données principale, :1337
- strapi-journal-numerique (../ct/strapi-journal-numerique) : données éditoriales (articles), :1338
- abonnement (../abonnement) : portail web équivalent, :443
- VPS : srv1603650.hstgr.cloud, Docker journal-numerique-net

## DOCUMENTATION COMPLÈTE
Voir ct/documentation/ :
- ARCHITECTURE_TECHNIQUE.md (CT-DOC-DEV-001)
- DOCUMENTATION_API.md (CT-DOC-DEV-003)
- CHARTE_UX_UI_DESIGN_SYSTEM.md (CT-DOC-DESIGN-001)
- MAQUETTES_HAUTE_FIDELITE.md (CT-DOC-DESIGN-002)
- CAHIER_SECURITE_CONFORMITE.md (CT-DOC-SEC-001)
- DOCUMENTATION_UTILISATEUR.md (CT-DOC-USER-001)
- DIAGRAMMES_TECHNIQUES.md (CT-DOC-VIZ-001)
- PROMPT_IA_MASTER.md (CT-DOC-IA-001)
