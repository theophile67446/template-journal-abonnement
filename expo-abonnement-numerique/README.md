# next-abonnement-numerique — Application mobile (Expo)

Application Expo/React Native pour les abonnés et administrateurs Cameroon Tribune.

## Démarrage

```bash
npm install
npx expo start
```

Cibles : development build, émulateur Android, simulateur iOS.

## Configuration

| Variable | Défaut | Rôle |
|---|---|---|
| `EXPO_PUBLIC_STRAPI_BASE_URL` | `https://srv1603650.hstgr.cloud:1337` | API Strapi strapi-abonnement-numerique |
| `EXPO_PUBLIC_STRAPI_API_TOKEN` | — | Token API (headers `Authorization`) |
| `EXPO_PUBLIC_CT_PUBLIC_URL` | `https://srv1603650.hstgr.cloud:444` | Site CT public (`returnUrl`) |
| `EXPO_PUBLIC_ABONNEMENT_WEB_URL` | `https://srv1603650.hstgr.cloud` | Portail web abonnement (deep links) |
| `EXPO_PUBLIC_ALLOWED_RETURN_ORIGINS` | — | Origines CT supplémentaires (CSV) |

La session mobile reste dans **SecureStore** (`ct.mobile.session`) — login direct Strapi, inchangé.

## Flux `returnUrl` (sync CT ↔ mobile)

Aligné sur `promp-synchronisation.md` (Phase 2.3 / Annexe A.5).

### 1. Arrivée sur l'écran connexion

L'app accepte `returnUrl` en paramètre de route :

```
expo-abonnement-numerique://connexion?returnUrl=https%3A%2F%2Fsrv1603650.hstgr.cloud%3A444%2Farticle%2Ffoo
```

Ou via universal link abonnement (query conservée par `app/_layout.tsx`) :

```
https://srv1603650.hstgr.cloud/connexion?returnUrl=...
```

### 2. Après login abonné réussi

Priorité (`lib/returnUrl.ts` → `resolveMobilePostLogin`) :

1. **`mustChangePassword`** → écran `/changer-mot-de-passe` (`returnUrl` ignoré)
2. **Admin** → espace `/(admin)` (`returnUrl` ignoré)
3. **`returnUrl` = site CT public** (whitelist) → `Linking.openURL(returnUrl)` puis navigation in-app vers l'espace abonné (session SecureStore **conservée**)
4. **`returnUrl` = URL abonnement** → route interne (`mapWebUrlToAppRoute`, ex. kiosque, lecteur)
5. **Sinon** → onboarding ou `/(subscriber)/(tabs)`

### 3. Tests manuels (Android + iOS)

**CT public (navigateur système)**

```bash
# Expo Go / dev build — remplacer l'URL encodée
npx uri-scheme open "expo-abonnement-numerique://connexion?returnUrl=https%3A%2F%2Fsrv1603650.hstgr.cloud%3A444%2Farticle%2Ftest" --ios
npx uri-scheme open "expo-abonnement-numerique://connexion?returnUrl=https%3A%2F%2Fsrv1603650.hstgr.cloud%3A444%2Farticle%2Ftest" --android
```

1. L'app ouvre l'écran connexion avec `returnUrl`
2. Se connecter en tant qu'abonné
3. Le navigateur système s'ouvre sur l'article CT
4. Revenir à l'app : l'espace abonné est accessible (session valide)

**returnUrl invalide**

```
expo-abonnement-numerique://connexion?returnUrl=https%3A%2F%2Fevil.com
```

→ Pas d'ouverture externe ; navigation habituelle vers les onglets abonné.

**Deep links abonnement** (inchangés)

```
https://srv1603650.hstgr.cloud/espace-abonne/kiosque
```

→ Intercepté au lancement et routé vers `/(subscriber)/(tabs)/kiosque`.

## Schéma & domaines associés

Voir `app.json` :

- **Scheme** : `expo-abonnement-numerique`
- **iOS** : `associatedDomains` → `applinks:srv1603650.hstgr.cloud`, `applinks:abonnement.cameroon-tribune.cm`
- **Android** : `intentFilters` sur les mêmes hôtes HTTPS

## Fichiers clés

| Fichier | Rôle |
|---|---|
| `app/connexion.tsx` | Login + post-login `returnUrl` |
| `lib/returnUrl.ts` | Validation whitelist CT |
| `lib/deep-link.ts` | Mapping URL web → routes expo-router |
| `lib/config.ts` | URLs CT / abonnement / Strapi |
| `contexts/app-context.tsx` | Session SecureStore + login Strapi |
