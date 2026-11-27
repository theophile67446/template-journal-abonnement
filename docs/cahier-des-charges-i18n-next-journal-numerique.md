# Cahier des charges — Internationalisation (i18n) FR/EN
## Cameroon Tribune — next-journal-numerique

> **Version** : 1.0 — 22 juin 2026  
> **Périmètre** : next-journal-numerique (Next.js 14 App Router) — interface publique uniquement  
> **Langues cibles** : Français (`fr`) — langue par défaut · Anglais (`en`)  
> **Objectif** : Rendre toute l'interface du site Cameroon Tribune disponible en anglais, avec un switch de langue fonctionnel dans le header, sans casser l'existant.

---

## Sommaire

1. [Analyse de l'existant](#1-analyse-de-lexistant)
2. [Choix technique](#2-choix-technique)
3. [Architecture i18n](#3-architecture-i18n)
4. [Implémentation du switch de langue](#4-implémentation-du-switch-de-langue)
5. [Dictionnaires de traduction](#5-dictionnaires-de-traduction)
6. [Inventaire page par page](#6-inventaire-page-par-page)
7. [Contenu dynamique Strapi](#7-contenu-dynamique-strapi)
8. [Plan d'implémentation](#8-plan-dimplémentation)
9. [Règles non fonctionnelles](#9-règles-non-fonctionnelles)

---

## 1. Analyse de l'existant

### 1.1 État actuel du switch de langue

Dans `components/Header.tsx` (lignes 158-159) :
```tsx
<button className="font-bold text-white ...">FR</button>
<button className="text-white/50 ...">EN</button>
```
**Constat** : Les boutons FR/EN existent visuellement mais **ne font rien**. Aucun état, aucune navigation, aucune gestion de locale.

### 1.2 État actuel de l'internationalisation

- **Aucune bibliothèque i18n installée** (`next-intl`, `react-i18next`, etc.)
- **Aucun dossier de traductions** (`/messages/`, `/locales/`, etc.)
- Tous les textes UI sont **hardcodés en français** dans les composants
- Le `next.config.ts` ne comporte **aucune configuration i18n**
- Les URLs sont toutes en français (`/politique`, `/economie`, `/kiosque`, etc.)
- La date est formatée avec `toLocaleDateString("fr-FR")`

### 1.3 Volume à traduire (estimation)

| Catégorie | Volume estimé |
|---|:---:|
| Header (navigation, labels, CTA) | ~40 chaînes |
| Footer | ~30 chaînes |
| Page d'accueil (Home.tsx) | ~50 chaînes |
| Pages rubriques (Rubrique.tsx) | ~15 chaînes |
| Kiosque | ~35 chaînes |
| Newsletter | ~60 chaînes |
| Contact | ~45 chaînes |
| Recherche | ~20 chaînes |
| Articles | ~30 chaînes |
| Multimédia | ~25 chaînes |
| Archives | ~30 chaînes |
| Emplois / Appels d'offres | ~40 chaînes |
| Personnalités / Gouvernement | ~25 chaînes |
| Pages institutionnelles | ~20 chaînes |
| En continu | ~15 chaînes |
| Formulaires (erreurs, succès) | ~30 chaînes |
| **TOTAL estimé** | **~510 chaînes** |

### 1.4 Contenu dynamique (Strapi CT)

Les contenus éditoriaux (articles, kiosque, etc.) sont en **français uniquement** dans Strapi CT. L'anglais pour le contenu éditorial est **hors périmètre V1** : seule l'interface (UI) sera traduite, pas les articles.

---

## 2. Choix technique

### 2.1 Bibliothèque recommandée : `next-intl`

**`next-intl`** est la solution officielle la mieux intégrée à Next.js 14 App Router.

| Critère | `next-intl` | `react-i18next` | Dictionnaire custom |
|---|---|---|---|
| Intégration App Router | ✅ Native | ⚠️ Nécessite wrapper | ✅ Simple |
| Server Components | ✅ Oui | ❌ Non | ✅ Oui |
| Type-safety | ✅ Oui | ⚠️ Partiel | ✅ Si bien codé |
| Bundle size | ~12 KB | ~45 KB | 0 KB |
| Complexité setup | Moyenne | Haute | Faible |
| Pluralisation | ✅ Intégrée | ✅ Intégrée | ❌ Manuelle |

**Décision** : `next-intl` pour les Server Components, avec un Context simple pour la locale côté client.

### 2.2 Stratégie de routing des locales

**Option A — Préfixe URL** (`/fr/politique`, `/en/politics`) :
- Pro : URL indexable par Google dans les deux langues
- Con : Changement majeur de toutes les URLs existantes, risque de régression important

**Option B — Cookie + middleware** (URL inchangées, locale en cookie) :
- Pro : Aucun changement d'URL, zéro risque de régression SEO sur les URLs existantes
- Con : Non indexable en EN par les moteurs de recherche
- Con : Hydration mismatch possible si cookie et SSR divergent

**Option C — Sous-domaine** (`en.cameroon-tribune.cm`) :
- Pro : Indexable, URLs propres
- Con : Nécessite infrastructure DNS + certificats

**Décision V1 : Option B (cookie + middleware)** — Priorité à la stabilité et à la rapidité d'implémentation. Le contenu Strapi est en français de toute façon, donc l'indexation EN n'apporte pas de valeur immédiate. La migration vers l'Option A peut être faite en V2.

---

## 3. Architecture i18n

### 3.1 Structure des fichiers

```
next-journal-numerique/
├── messages/
│   ├── fr.json          ← Français (référence)
│   └── en.json          ← Anglais
├── middleware.ts         ← Détection et persistence de la locale
├── i18n/
│   ├── config.ts         ← Configuration des locales supportées
│   ├── server.ts         ← Helpers pour Server Components
│   └── client.ts         ← Context + hook useT() pour Client Components
└── components/
    └── LanguageSwitcher.tsx  ← Composant du switch FR/EN
```

### 3.2 `i18n/config.ts`

```ts
export const LOCALES = ["fr", "en"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
export const LOCALE_COOKIE = "ct-locale";
export const LOCALE_COOKIE_MAX_AGE = 365 * 24 * 3600; // 1 an
```

### 3.3 `middleware.ts`

```ts
import { NextRequest, NextResponse } from "next/server";
import { LOCALES, DEFAULT_LOCALE, LOCALE_COOKIE } from "@/i18n/config";

export function middleware(req: NextRequest) {
  // Ne pas traiter les routes API, assets et _next
  if (req.nextUrl.pathname.startsWith("/api") ||
      req.nextUrl.pathname.startsWith("/_next") ||
      req.nextUrl.pathname.includes(".")) {
    return NextResponse.next();
  }

  const cookieLocale = req.cookies.get(LOCALE_COOKIE)?.value;
  const browserLocale = req.headers.get("accept-language")
    ?.split(",")[0]
    ?.split("-")[0]
    ?.toLowerCase();

  const locale = LOCALES.includes(cookieLocale as any)
    ? cookieLocale
    : LOCALES.includes(browserLocale as any)
    ? browserLocale
    : DEFAULT_LOCALE;

  const res = NextResponse.next();
  // Passer la locale au layout via header custom
  res.headers.set("x-locale", locale!);
  return res;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon).*)"],
};
```

### 3.4 Lecture des messages (Server Components)

```ts
// i18n/server.ts
import "server-only";
import { headers } from "next/headers";
import { DEFAULT_LOCALE, type Locale } from "./config";

// Import des dictionnaires (statiques, pas de fetch)
const dictionaries: Record<Locale, () => Promise<Record<string, any>>> = {
  fr: () => import("@/messages/fr.json").then(m => m.default),
  en: () => import("@/messages/en.json").then(m => m.default),
};

export async function getLocale(): Promise<Locale> {
  const headersList = await headers();
  return (headersList.get("x-locale") as Locale) ?? DEFAULT_LOCALE;
}

export async function getDictionary(locale?: Locale) {
  const l = locale ?? await getLocale();
  return dictionaries[l]?.() ?? dictionaries[DEFAULT_LOCALE]();
}
```

### 3.5 Contexte client (Client Components)

```ts
// i18n/client.ts
"use client";
import { createContext, useContext, ReactNode, useState, useCallback } from "react";
import { DEFAULT_LOCALE, LOCALE_COOKIE, LOCALE_COOKIE_MAX_AGE, type Locale } from "./config";

interface I18nContext {
  locale: Locale;
  t: (key: string, params?: Record<string, string | number>) => string;
  setLocale: (locale: Locale) => void;
}

const Context = createContext<I18nContext>({
  locale: DEFAULT_LOCALE,
  t: (k) => k,
  setLocale: () => {},
});

// Interpolation simple : "Bonjour {name}" → "Bonjour Jean"
function interpolate(str: string, params?: Record<string, string | number>): string {
  if (!params) return str;
  return str.replace(/\{(\w+)\}/g, (_, k) => String(params[k] ?? `{${k}}`));
}

export function I18nProvider({
  children,
  initialLocale,
  messages,
}: {
  children: ReactNode;
  initialLocale: Locale;
  messages: Record<string, any>;
}) {
  const [locale, setLocaleState] = useState<Locale>(initialLocale);
  const [dict, setDict] = useState(messages);

  const setLocale = useCallback(async (next: Locale) => {
    // Persister en cookie
    document.cookie = `${LOCALE_COOKIE}=${next};path=/;max-age=${LOCALE_COOKIE_MAX_AGE};SameSite=Lax`;
    // Charger le nouveau dictionnaire
    const newDict = await import(`@/messages/${next}.json`).then(m => m.default);
    setDict(newDict);
    setLocaleState(next);
  }, []);

  function t(key: string, params?: Record<string, string | number>): string {
    const keys = key.split(".");
    let val: any = dict;
    for (const k of keys) val = val?.[k];
    if (typeof val === "string") return interpolate(val, params);
    return key; // fallback : retourner la clé si traduction manquante
  }

  return <Context.Provider value={{ locale, t, setLocale }}>{children}</Context.Provider>;
}

export function useI18n() {
  return useContext(Context);
}
```

### 3.6 Intégration dans `providers.tsx`

```tsx
// app/providers.tsx
import { getLocale, getDictionary } from "@/i18n/server";
import { I18nProvider } from "@/i18n/client";
// ... imports existants ...

export async function Providers({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const messages = await getDictionary(locale);

  return (
    <I18nProvider initialLocale={locale} messages={messages}>
      {/* ... providers existants ... */}
      <TopProgressBar />
      {children}
      <Toaster />
      <ScrollToTop />
    </I18nProvider>
  );
}
```

---

## 4. Implémentation du switch de langue

### 4.1 Composant `LanguageSwitcher.tsx`

```tsx
// components/LanguageSwitcher.tsx
"use client";
import { useI18n } from "@/i18n/client";

export default function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        onClick={() => setLocale("fr")}
        className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
          locale === "fr"
            ? "text-white bg-white/20"
            : "text-white/50 hover:text-white"
        }`}
        aria-pressed={locale === "fr"}
        aria-label="Français"
      >
        FR
      </button>
      <button
        type="button"
        onClick={() => setLocale("en")}
        className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors ${
          locale === "en"
            ? "text-white bg-white/20"
            : "text-white/50 hover:text-white"
        }`}
        aria-pressed={locale === "en"}
        aria-label="English"
      >
        EN
      </button>
    </div>
  );
}
```

### 4.2 Mise à jour du Header

Dans `components/Header.tsx`, remplacer les boutons statiques FR/EN par :

```tsx
import LanguageSwitcher from "@/components/LanguageSwitcher";
// Remplacer :
// <button>FR</button> <button>EN</button>
// Par :
<LanguageSwitcher />
```

Et utiliser `useI18n()` pour les textes du header :

```tsx
const { t } = useI18n();
// Remplacer : "S'ABONNER" par t("nav.subscribe")
// Remplacer : "ESPACE ABONNÉ" par t("nav.account")
// etc.
```

---

## 5. Dictionnaires de traduction

### 5.1 Structure du fichier `messages/fr.json`

```json
{
  "nav": {
    "subscribe": "S'ABONNER",
    "account": "ESPACE ABONNÉ",
    "login": "Connexion",
    "logout": "Déconnexion",
    "search": "Recherche",
    "home": "Accueil",
    "more": "PLUS",
    "government": "GOUVERNEMENT",
    "factCheck": "CT VÉRIFIE",
    "multimedia": "MULTIMÉDIA"
  },
  "rubrics": {
    "politique": "POLITIQUE",
    "economie": "ÉCONOMIE",
    "societe": "SOCIÉTÉ",
    "sports": "SPORTS",
    "culture": "CULTURE",
    "regions": "RÉGIONS",
    "international": "INTERNATIONAL",
    "presidentiel": "PRÉSIDENTIEL"
  },
  "hero": {
    "featured": "À la une",
    "premium": "PREMIUM",
    "sponsored": "SPONSORISÉ",
    "breaking": "FLASH"
  },
  "sections": {
    "enContinu": "En continu",
    "aLaUne": "Articles à la une",
    "selectionEditoriale": "Sélection éditoriale",
    "politique": "Politique & Présidentiel",
    "seeAll": "Voir tout",
    "seeMore": "Voir plus",
    "readMore": "Lire la suite",
    "loadMore": "Charger plus"
  },
  "article": {
    "by": "Par",
    "readTime": "{n} min de lecture",
    "views": "{n} vues",
    "publishedOn": "Publié le",
    "updatedOn": "Mis à jour le",
    "share": "Partager",
    "copyLink": "Copier le lien",
    "relatedArticles": "Articles similaires",
    "comments": "Commentaires",
    "addComment": "Ajouter un commentaire",
    "premiumTitle": "Contenu Premium",
    "premiumSubtitle": "Abonnez-vous pour accéder à cet article en intégralité.",
    "subscribeBtn": "Voir les offres d'abonnement"
  },
  "search": {
    "placeholder": "Rechercher un article...",
    "results": "{n} résultat(s) pour \"{q}\"",
    "noResults": "Aucun résultat pour \"{q}\"",
    "searchBtn": "Rechercher",
    "filters": "Filtres",
    "sortBy": "Trier par",
    "latest": "Plus récents",
    "oldest": "Plus anciens"
  },
  "kiosque": {
    "title": "Kiosque numérique",
    "subtitle": "Éditions PDF du Cameroon Tribune",
    "today": "Une du jour",
    "preview": "Aperçu",
    "read": "Lire",
    "buy": "Achat unitaire",
    "subscribe": "S'abonner",
    "price": "{price} FCFA",
    "edition": "Édition du {date}",
    "filters": {
      "all": "Tous",
      "ct": "Cameroon Tribune",
      "nyanga": "Nyanga",
      "weekend": "CT Weekend"
    },
    "archives": "Archives du kiosque",
    "noEditions": "Aucune édition disponible"
  },
  "newsletter": {
    "hero": {
      "title": "L'actualité camerounaise, livrée chaque matin.",
      "badge": "Newsletter Officielle",
      "subscribers": "{n}+ Abonnés actifs",
      "sendTime": "Heure d'envoi",
      "delivery": "Taux de livraison"
    },
    "form": {
      "title": "Choisissez vos thématiques",
      "subtitle": "Sélectionnez au moins une thématique. Vous pouvez modifier vos préférences à tout moment.",
      "emailPlaceholder": "votre@email.cm",
      "subscribeBtn": "S'inscrire gratuitement",
      "subscribeAnotherBtn": "Inscrire une autre adresse",
      "backHome": "Retour à l'accueil",
      "freeLabel": "Inscription gratuite",
      "legal": "En vous inscrivant, vous acceptez de recevoir la newsletter de Cameroon Tribune. Désabonnement possible à tout moment.",
      "successTitle": "Inscription enregistrée !",
      "successText": "Un email de confirmation a été envoyé à {email}.",
      "spamNote": "Si vous ne recevez pas l'email sous 5 minutes, vérifiez votre dossier spam."
    },
    "benefits": {
      "title": "Pourquoi s'abonner ?",
      "subtitle": "Un service éditorial de qualité, gratuit et sans engagement.",
      "morning": { "title": "Livraison chaque matin", "text": "Recevez votre sélection d'actualités avant 7h pour démarrer la journée informé." },
      "topics":  { "title": "Thématiques à la carte", "text": "Choisissez uniquement les rubriques qui vous intéressent." },
      "gdpr":    { "title": "Double opt-in & RGPD", "text": "Votre inscription est sécurisée. Désabonnement immédiat en un clic." },
      "editorial":{ "title": "Sélection éditoriale", "text": "Nos journalistes trient les informations les plus importantes pour vous." }
    },
    "preview": {
      "title": "Aperçu d'une édition type",
      "subtitle": "Voici ce que vous recevrez chaque matin dans votre boîte mail.",
      "header": "Cameroon Tribune — Matinale",
      "section": "Sélection éditoriale du jour",
      "unsubscribe": "Se désabonner"
    },
    "unsubscribe": {
      "title": "Se désabonner",
      "text": "Vous pouvez vous désabonner à tout moment depuis le lien présent dans chaque email, ou en entrant votre adresse ci-dessous.",
      "placeholder": "Votre adresse email inscrite",
      "btn": "SE DÉSABONNER",
      "successText": "Votre désabonnement a été pris en compte. Vous ne recevrez plus d'emails de notre part.",
      "errorText": "Une erreur est survenue. Veuillez réessayer ou contacter notre support."
    }
  },
  "contact": {
    "hero": {
      "badge": "Contactez-nous",
      "title": "Nous sommes à votre écoute",
      "subtitle": "La Société de Presse et d'Éditions du Cameroun (SOPECAM), éditeur de Cameroon Tribune depuis 1974."
    },
    "form": {
      "title": "Formulaire de contact",
      "fields": {
        "firstName": "Prénom",
        "lastName": "Nom",
        "email": "Email",
        "phone": "Téléphone (optionnel)",
        "subject": "Sujet",
        "message": "Votre message",
        "consent": "J'accepte que mes données soient utilisées pour traiter ma demande."
      },
      "subjects": {
        "information": "Information générale",
        "abonnement": "Abonnement",
        "publicite": "Publicité",
        "technique": "Support technique",
        "redaction": "Rédaction",
        "autre": "Autre"
      },
      "sendBtn": "Envoyer le message",
      "sending": "Envoi en cours...",
      "successTitle": "Message envoyé !",
      "successText": "Nous avons bien reçu votre message et vous répondrons dans les plus brefs délais.",
      "errorText": "Une erreur est survenue. Veuillez réessayer."
    },
    "faq": {
      "title": "Questions fréquentes",
      "categories": {
        "general": "Général",
        "abonnement": "Abonnement",
        "numerique": "Numérique",
        "publicite": "Publicité",
        "technique": "Technique"
      }
    }
  },
  "archives": {
    "title": "Archives & Mémoire",
    "subtitle": "Plongez dans l'histoire du Cameroun à travers les archives de Cameroon Tribune.",
    "search": "Rechercher dans les archives...",
    "searchResults": "{n} résultat(s) pour \"{q}\"",
    "collections": "Collections thématiques",
    "memory": "Reliques & Curiosités",
    "viewCollection": "Consulter la collection",
    "noCollections": "Aucune collection disponible",
    "documents": "Documents de la collection",
    "noDocuments": "Aucun document dans cette collection pour le moment.",
    "backToArchives": "Retour aux archives",
    "notFound": "Collection introuvable",
    "categories": {
      "histoire": "Histoire",
      "sports": "Sports",
      "politique": "Politique",
      "culture": "Culture",
      "societe": "Société",
      "international": "International"
    }
  },
  "multimedia": {
    "title": "L'info en mouvement",
    "subtitle": "Vidéos, reportages, galeries et infographies de la rédaction Cameroon Tribune.",
    "filters": {
      "all": "Tous",
      "video": "Vidéos",
      "podcast": "Podcasts",
      "gallery": "Galeries",
      "infographic": "Infographies",
      "live": "Lives"
    },
    "types": {
      "video": "Vidéo",
      "podcast": "Podcast",
      "gallery": "Galerie",
      "infographic": "Infographie",
      "live": "Live"
    },
    "featured": "À la une",
    "noContent": "Aucun contenu dans cette catégorie",
    "viewAll": "Voir tout",
    "relatedContent": "Contenus similaires",
    "share": "Partager",
    "externalSource": "Ce contenu s'ouvre dans une source externe.",
    "openMedia": "Ouvrir le média",
    "playerUnavailable": "Lecteur non disponible pour ce contenu.",
    "premiumContent": "Contenu Premium",
    "premiumSubtitle": "Abonnez-vous pour accéder à ce contenu exclusif."
  },
  "jobs": {
    "title": "Offres d'emploi",
    "subtitle": "Trouvez votre prochaine opportunité de carrière",
    "filters": {
      "all": "Toutes",
      "sector": "Secteur",
      "type": "Type",
      "location": "Lieu"
    },
    "types": {
      "CDI": "CDI",
      "CDD": "CDD",
      "Stage": "Stage",
      "Consultant": "Consultant",
      "Freelance": "Freelance"
    },
    "apply": "Postuler",
    "deadline": "Date limite",
    "experience": "Expérience",
    "salary": "Salaire",
    "tasks": "Missions",
    "requirements": "Profil recherché",
    "benefits": "Avantages",
    "noJobs": "Aucune offre disponible pour le moment.",
    "viewAll": "Voir toutes les offres"
  },
  "tenders": {
    "title": "Appels d'offres",
    "subtitle": "Marchés publics et appels à candidature",
    "reference": "Référence",
    "issuer": "Émetteur",
    "deadline": "Date limite",
    "estimatedAmount": "Montant estimé",
    "sector": "Secteur",
    "status": {
      "open": "Ouvert",
      "closed": "Clôturé"
    },
    "noTenders": "Aucun appel d'offres disponible.",
    "downloadDocs": "Télécharger le dossier"
  },
  "enContinu": {
    "title": "En continu",
    "subtitle": "Actualité camerounaise et internationale en temps réel. Classement du plus récent au plus ancien.",
    "updatedAt": "Mis à jour à {time}",
    "loadMore": "Charger {n} articles de plus",
    "allLoaded": "— Tous les articles ont été chargés —",
    "displayed": "{current} / {total} articles affichés",
    "today": "Aujourd'hui",
    "yesterday": "Hier"
  },
  "common": {
    "loading": "Chargement...",
    "error": "Une erreur est survenue.",
    "retry": "Réessayer",
    "cancel": "Annuler",
    "confirm": "Confirmer",
    "close": "Fermer",
    "save": "Enregistrer",
    "delete": "Supprimer",
    "edit": "Modifier",
    "back": "Retour",
    "next": "Suivant",
    "previous": "Précédent",
    "yes": "Oui",
    "no": "Non",
    "or": "ou",
    "and": "et",
    "notFound": "Page introuvable",
    "notFoundText": "La page que vous recherchez n'existe pas ou a été déplacée.",
    "backHome": "Retour à l'accueil",
    "searchOnSite": "Rechercher sur le site",
    "premium": "Premium",
    "free": "Gratuit",
    "new": "Nouveau",
    "featured": "À la une",
    "pinned": "Épinglé",
    "flash": "FLASH",
    "sponsored": "Sponsorisé",
    "copyLink": "Copier le lien",
    "linkCopied": "Lien copié !",
    "readMinutes": "{n} min",
    "views": "{n} vues",
    "likes": "{n} j'aime",
    "comments": "{n} commentaire(s)"
  },
  "footer": {
    "tagline": "Le quotidien national du Cameroun depuis 1974",
    "sections": {
      "editorial": "Rubriques",
      "services": "Services",
      "legal": "Informations légales",
      "social": "Réseaux sociaux"
    },
    "links": {
      "about": "À propos",
      "contact": "Contact",
      "advertise": "Publicité",
      "subscribe": "S'abonner",
      "newsletter": "Newsletter",
      "kiosque": "Kiosque numérique",
      "archives": "Archives",
      "jobs": "Offres d'emploi",
      "tenders": "Appels d'offres",
      "legalNotices": "Annonces légales",
      "cgu": "Conditions générales",
      "privacy": "Confidentialité",
      "cookies": "Cookies"
    },
    "copyright": "© {year} SOPECAM — Tous droits réservés",
    "sopecamDesc": "Société de Presse et d'Éditions du Cameroun"
  },
  "auth": {
    "loginTitle": "Connexion à votre compte",
    "email": "Adresse email",
    "password": "Mot de passe",
    "rememberMe": "Se souvenir de moi",
    "loginBtn": "Se connecter",
    "forgotPassword": "Mot de passe oublié ?",
    "noAccount": "Pas encore de compte ?",
    "createAccount": "Créer un compte",
    "loginError": "Email ou mot de passe incorrect.",
    "logoutSuccess": "Vous êtes déconnecté."
  },
  "edition": {
    "title": "Édition du jour",
    "digital": "Édition Numérique",
    "readEdition": "Lire l'édition",
    "kiosque": "Kiosque & abonnements",
    "price": "{price} FCFA",
    "perNumber": "FCFA / Numéro",
    "secureReading": "Lecture cloud sécurisée"
  },
  "government": {
    "title": "Gouvernement du Cameroun",
    "subtitle": "Composition du gouvernement",
    "members": "membres",
    "mandate": "Mandat",
    "function": "Fonction",
    "since": "Depuis",
    "biography": "Biographie",
    "articles": "{n} articles"
  },
  "personalities": {
    "title": "Personnalités",
    "subtitle": "Les personnalités dans l'actualité",
    "categories": {
      "politique": "Politique",
      "economie": "Économie",
      "sports": "Sports",
      "culture": "Culture",
      "international": "International"
    },
    "viewProfile": "Voir le profil",
    "articles": "{n} articles",
    "noPersonalities": "Aucune personnalité disponible."
  }
}
```

### 5.2 Fichier `messages/en.json` (traductions anglaises)

```json
{
  "nav": {
    "subscribe": "SUBSCRIBE",
    "account": "MY ACCOUNT",
    "login": "Login",
    "logout": "Logout",
    "search": "Search",
    "home": "Home",
    "more": "MORE",
    "government": "GOVERNMENT",
    "factCheck": "FACT CHECK",
    "multimedia": "MULTIMEDIA"
  },
  "rubrics": {
    "politique": "POLITICS",
    "economie": "ECONOMY",
    "societe": "SOCIETY",
    "sports": "SPORTS",
    "culture": "CULTURE",
    "regions": "REGIONS",
    "international": "INTERNATIONAL",
    "presidentiel": "PRESIDENTIAL"
  },
  "hero": {
    "featured": "Featured",
    "premium": "PREMIUM",
    "sponsored": "SPONSORED",
    "breaking": "BREAKING"
  },
  "sections": {
    "enContinu": "Live Feed",
    "aLaUne": "Top Stories",
    "selectionEditoriale": "Editorial Selection",
    "politique": "Politics & Presidential",
    "seeAll": "See all",
    "seeMore": "See more",
    "readMore": "Read more",
    "loadMore": "Load more"
  },
  "article": {
    "by": "By",
    "readTime": "{n} min read",
    "views": "{n} views",
    "publishedOn": "Published on",
    "updatedOn": "Updated on",
    "share": "Share",
    "copyLink": "Copy link",
    "relatedArticles": "Related articles",
    "comments": "Comments",
    "addComment": "Add a comment",
    "premiumTitle": "Premium Content",
    "premiumSubtitle": "Subscribe to access this article in full.",
    "subscribeBtn": "View subscription plans"
  },
  "search": {
    "placeholder": "Search articles...",
    "results": "{n} result(s) for \"{q}\"",
    "noResults": "No results for \"{q}\"",
    "searchBtn": "Search",
    "filters": "Filters",
    "sortBy": "Sort by",
    "latest": "Latest",
    "oldest": "Oldest"
  },
  "kiosque": {
    "title": "Digital Newsstand",
    "subtitle": "PDF editions of Cameroon Tribune",
    "today": "Today's Edition",
    "preview": "Preview",
    "read": "Read",
    "buy": "Single purchase",
    "subscribe": "Subscribe",
    "price": "{price} FCFA",
    "edition": "Edition of {date}",
    "filters": {
      "all": "All",
      "ct": "Cameroon Tribune",
      "nyanga": "Nyanga",
      "weekend": "CT Weekend"
    },
    "archives": "Newsstand archives",
    "noEditions": "No editions available"
  },
  "newsletter": {
    "hero": {
      "title": "Cameroonian news, delivered every morning.",
      "badge": "Official Newsletter",
      "subscribers": "{n}+ Active subscribers",
      "sendTime": "Send time",
      "delivery": "Delivery rate"
    },
    "form": {
      "title": "Choose your topics",
      "subtitle": "Select at least one topic. You can update your preferences at any time.",
      "emailPlaceholder": "your@email.com",
      "subscribeBtn": "Subscribe for free",
      "subscribeAnotherBtn": "Subscribe another address",
      "backHome": "Back to home",
      "freeLabel": "Free subscription",
      "legal": "By subscribing, you agree to receive the Cameroon Tribune newsletter. Unsubscribe at any time.",
      "successTitle": "Subscription registered!",
      "successText": "A confirmation email has been sent to {email}.",
      "spamNote": "If you don't receive the email within 5 minutes, check your spam folder."
    },
    "benefits": {
      "title": "Why subscribe?",
      "subtitle": "A quality editorial service, free and without commitment.",
      "morning": { "title": "Delivered every morning", "text": "Receive your news selection before 7am to start the day informed." },
      "topics":  { "title": "Topics of your choice", "text": "Choose only the sections you're interested in." },
      "gdpr":    { "title": "Double opt-in & GDPR", "text": "Your registration is secure. Unsubscribe immediately with one click." },
      "editorial":{ "title": "Editorial selection", "text": "Our journalists select the most important information for you." }
    },
    "preview": {
      "title": "Sample edition preview",
      "subtitle": "Here's what you'll receive in your inbox every morning.",
      "header": "Cameroon Tribune — Morning Briefing",
      "section": "Today's editorial selection",
      "unsubscribe": "Unsubscribe"
    },
    "unsubscribe": {
      "title": "Unsubscribe",
      "text": "You can unsubscribe at any time via the link in each email, or by entering your address below.",
      "placeholder": "Your registered email address",
      "btn": "UNSUBSCRIBE",
      "successText": "Your unsubscription has been processed. You will no longer receive our emails.",
      "errorText": "An error occurred. Please try again or contact our support."
    }
  },
  "contact": {
    "hero": {
      "badge": "Contact us",
      "title": "We are here for you",
      "subtitle": "The Société de Presse et d'Éditions du Cameroun (SOPECAM), publisher of Cameroon Tribune since 1974."
    },
    "form": {
      "title": "Contact form",
      "fields": {
        "firstName": "First name",
        "lastName": "Last name",
        "email": "Email",
        "phone": "Phone (optional)",
        "subject": "Subject",
        "message": "Your message",
        "consent": "I agree that my data be used to process my request."
      },
      "subjects": {
        "information": "General information",
        "abonnement": "Subscription",
        "publicite": "Advertising",
        "technique": "Technical support",
        "redaction": "Editorial",
        "autre": "Other"
      },
      "sendBtn": "Send message",
      "sending": "Sending...",
      "successTitle": "Message sent!",
      "successText": "We have received your message and will get back to you as soon as possible.",
      "errorText": "An error occurred. Please try again."
    },
    "faq": {
      "title": "Frequently asked questions",
      "categories": {
        "general": "General",
        "abonnement": "Subscription",
        "numerique": "Digital",
        "publicite": "Advertising",
        "technique": "Technical"
      }
    }
  },
  "archives": {
    "title": "Archives & Memory",
    "subtitle": "Dive into Cameroonian history through Cameroon Tribune's archives.",
    "search": "Search the archives...",
    "searchResults": "{n} result(s) for \"{q}\"",
    "collections": "Thematic collections",
    "memory": "Relics & Curiosities",
    "viewCollection": "Browse collection",
    "noCollections": "No collections available",
    "documents": "Collection documents",
    "noDocuments": "No documents in this collection yet.",
    "backToArchives": "Back to archives",
    "notFound": "Collection not found",
    "categories": {
      "histoire": "History",
      "sports": "Sports",
      "politique": "Politics",
      "culture": "Culture",
      "societe": "Society",
      "international": "International"
    }
  },
  "multimedia": {
    "title": "News in motion",
    "subtitle": "Videos, reports, galleries and infographics from the Cameroon Tribune newsroom.",
    "filters": {
      "all": "All",
      "video": "Videos",
      "podcast": "Podcasts",
      "gallery": "Galleries",
      "infographic": "Infographics",
      "live": "Lives"
    },
    "types": {
      "video": "Video",
      "podcast": "Podcast",
      "gallery": "Gallery",
      "infographic": "Infographic",
      "live": "Live"
    },
    "featured": "Featured",
    "noContent": "No content in this category",
    "viewAll": "View all",
    "relatedContent": "Related content",
    "share": "Share",
    "externalSource": "This content opens in an external source.",
    "openMedia": "Open media",
    "playerUnavailable": "Player unavailable for this content.",
    "premiumContent": "Premium Content",
    "premiumSubtitle": "Subscribe to access this exclusive content."
  },
  "jobs": {
    "title": "Job offers",
    "subtitle": "Find your next career opportunity",
    "filters": {
      "all": "All",
      "sector": "Sector",
      "type": "Type",
      "location": "Location"
    },
    "types": {
      "CDI": "Permanent",
      "CDD": "Fixed-term",
      "Stage": "Internship",
      "Consultant": "Consultant",
      "Freelance": "Freelance"
    },
    "apply": "Apply",
    "deadline": "Deadline",
    "experience": "Experience",
    "salary": "Salary",
    "tasks": "Responsibilities",
    "requirements": "Requirements",
    "benefits": "Benefits",
    "noJobs": "No job offers available at the moment.",
    "viewAll": "View all offers"
  },
  "tenders": {
    "title": "Tenders",
    "subtitle": "Public procurement and calls for applications",
    "reference": "Reference",
    "issuer": "Issuer",
    "deadline": "Deadline",
    "estimatedAmount": "Estimated amount",
    "sector": "Sector",
    "status": {
      "open": "Open",
      "closed": "Closed"
    },
    "noTenders": "No tenders available.",
    "downloadDocs": "Download documents"
  },
  "enContinu": {
    "title": "Live Feed",
    "subtitle": "Cameroonian and international news in real time. Most recent first.",
    "updatedAt": "Updated at {time}",
    "loadMore": "Load {n} more articles",
    "allLoaded": "— All articles have been loaded —",
    "displayed": "{current} / {total} articles shown",
    "today": "Today",
    "yesterday": "Yesterday"
  },
  "common": {
    "loading": "Loading...",
    "error": "An error occurred.",
    "retry": "Retry",
    "cancel": "Cancel",
    "confirm": "Confirm",
    "close": "Close",
    "save": "Save",
    "delete": "Delete",
    "edit": "Edit",
    "back": "Back",
    "next": "Next",
    "previous": "Previous",
    "yes": "Yes",
    "no": "No",
    "or": "or",
    "and": "and",
    "notFound": "Page not found",
    "notFoundText": "The page you're looking for doesn't exist or has been moved.",
    "backHome": "Back to home",
    "searchOnSite": "Search on site",
    "premium": "Premium",
    "free": "Free",
    "new": "New",
    "featured": "Featured",
    "pinned": "Pinned",
    "flash": "BREAKING",
    "sponsored": "Sponsored",
    "copyLink": "Copy link",
    "linkCopied": "Link copied!",
    "readMinutes": "{n} min",
    "views": "{n} views",
    "likes": "{n} likes",
    "comments": "{n} comment(s)"
  },
  "footer": {
    "tagline": "Cameroon's national daily newspaper since 1974",
    "sections": {
      "editorial": "Sections",
      "services": "Services",
      "legal": "Legal information",
      "social": "Social media"
    },
    "links": {
      "about": "About",
      "contact": "Contact",
      "advertise": "Advertise",
      "subscribe": "Subscribe",
      "newsletter": "Newsletter",
      "kiosque": "Digital newsstand",
      "archives": "Archives",
      "jobs": "Job offers",
      "tenders": "Tenders",
      "legalNotices": "Legal notices",
      "cgu": "Terms of use",
      "privacy": "Privacy policy",
      "cookies": "Cookies"
    },
    "copyright": "© {year} SOPECAM — All rights reserved",
    "sopecamDesc": "Société de Presse et d'Éditions du Cameroun"
  },
  "auth": {
    "loginTitle": "Log in to your account",
    "email": "Email address",
    "password": "Password",
    "rememberMe": "Remember me",
    "loginBtn": "Log in",
    "forgotPassword": "Forgot password?",
    "noAccount": "Don't have an account?",
    "createAccount": "Create an account",
    "loginError": "Incorrect email or password.",
    "logoutSuccess": "You are logged out."
  },
  "edition": {
    "title": "Today's Edition",
    "digital": "Digital Edition",
    "readEdition": "Read edition",
    "kiosque": "Newsstand & subscriptions",
    "price": "{price} FCFA",
    "perNumber": "FCFA / Issue",
    "secureReading": "Secure cloud reading"
  },
  "government": {
    "title": "Government of Cameroon",
    "subtitle": "Government composition",
    "members": "members",
    "mandate": "Mandate",
    "function": "Function",
    "since": "Since",
    "biography": "Biography",
    "articles": "{n} articles"
  },
  "personalities": {
    "title": "Personalities",
    "subtitle": "Personalities in the news",
    "categories": {
      "politique": "Politics",
      "economie": "Economy",
      "sports": "Sports",
      "culture": "Culture",
      "international": "International"
    },
    "viewProfile": "View profile",
    "articles": "{n} articles",
    "noPersonalities": "No personalities available."
  }
}
```

---

## 6. Inventaire page par page

### 6.1 `components/Header.tsx` — Navigation principale

**Textes à traduire :**

| Texte FR actuel | Clé de traduction | EN |
|---|---|---|
| S'ABONNER | `nav.subscribe` | SUBSCRIBE |
| ESPACE ABONNÉ | `nav.account` | MY ACCOUNT |
| Connexion | `nav.login` | Login |
| Déconnexion | `nav.logout` | Logout |
| Recherche | `nav.search` | Search |
| Accueil | `nav.home` | Home |
| PLUS | `nav.more` | MORE |
| CT VÉRIFIE | `nav.factCheck` | FACT CHECK |
| MULTIMÉDIA | `nav.multimedia` | MULTIMEDIA |
| GOUVERNEMENT | `nav.government` | GOVERNMENT |
| Voir mon espace abonné | — | View my account |
| Se connecter | — | Sign in |
| Aujourd'hui {date} | — | Today {date} (en locale) |

**Traitement spécial :** La date doit être formatée avec `toLocaleDateString(locale === "en" ? "en-GB" : "fr-FR", ...)`.

### 6.2 `components/Footer.tsx`

| Texte FR | Clé | EN |
|---|---|---|
| Le quotidien national du Cameroun depuis 1974 | `footer.tagline` | Cameroon's national daily... |
| Rubriques | `footer.sections.editorial` | Sections |
| Services | `footer.sections.services` | Services |
| Conditions générales | `footer.links.cgu` | Terms of use |
| Confidentialité | `footer.links.privacy` | Privacy policy |
| © 2026 SOPECAM | `footer.copyright` | © 2026 SOPECAM |

### 6.3 `src-pages/Home.tsx` — Page d'accueil

| Texte FR | Clé | EN |
|---|---|---|
| En continu | `sections.enContinu` | Live Feed |
| Tout voir | `sections.seeAll` | See all |
| Articles à la une | `sections.aLaUne` | Top Stories |
| Sélection éditoriale | `sections.selectionEditoriale` | Editorial Selection |
| Politique & Présidentiel | `sections.politique` | Politics & Presidential |
| À la une | `hero.featured` | Featured |
| PREMIUM | `hero.premium` | PREMIUM |
| SPONSORISÉ | `hero.sponsored` | SPONSORED |

### 6.4 `src-pages/Article.tsx` — Page article

| Texte FR | Clé | EN |
|---|---|---|
| Par {auteur} | `article.by` | By {author} |
| {n} min de lecture | `article.readTime` | {n} min read |
| Publié le | `article.publishedOn` | Published on |
| Articles similaires | `article.relatedArticles` | Related articles |
| Contenu Premium | `article.premiumTitle` | Premium Content |
| Abonnez-vous pour... | `article.premiumSubtitle` | Subscribe to... |

### 6.5 `src-pages/Kiosque.tsx`

Voir section `kiosque` du dictionnaire.

### 6.6 `src-pages/Newsletter.tsx`

Voir section `newsletter` du dictionnaire (la plus fournie — ~60 chaînes).

### 6.7 `src-pages/Contact.tsx`

Voir section `contact` du dictionnaire.

### 6.8 `src-pages/Search.tsx`

Voir section `search` du dictionnaire.

### 6.9 `src-pages/Multimedia.tsx` et `MultimediaDetail.tsx`

Voir section `multimedia` du dictionnaire.

### 6.10 `src-pages/Archives.tsx` et `ArchiveDetail.tsx`

Voir section `archives` du dictionnaire.

### 6.11 `src-pages/Jobs.tsx`, `JobDetail.tsx`

Voir section `jobs` du dictionnaire.

### 6.12 `src-pages/Tenders.tsx`, `TenderDetail.tsx`

Voir section `tenders` du dictionnaire.

### 6.13 `src-pages/EnContinu.tsx`

Voir section `enContinu` du dictionnaire.

### 6.14 `src-pages/Government.tsx` et `Personalities.tsx`

Voir sections `government` et `personalities` du dictionnaire.

### 6.15 `components/DailyEditionWidget.tsx`

Voir section `edition` du dictionnaire.

### 6.16 Pages 404 / Erreur

Voir `common.notFound`, `common.notFoundText`, `common.backHome`.

---

## 7. Contenu dynamique Strapi

### 7.1 Contenu éditorial — Hors périmètre V1

Les **articles, kiosque, personnalités, gouvernement, emplois, appels d'offres, annonces légales** sont rédigés en français dans Strapi CT. La traduction de ce contenu est **hors périmètre V1** pour les raisons suivantes :
- Le contenu est produit par une équipe éditoriale francophone
- Strapi CT n'est pas configuré pour la localisation multi-langue
- La traduction automatique (DeepL/Google Translate) pose des problèmes de qualité éditoriale

**En V1** : quand l'utilisateur est en mode EN, il voit les articles **en français** avec un bandeau d'information :
```
ℹ️ This article is available in French only.
```

### 7.2 Éléments dynamiques traduits en V1

Certains éléments viennent de Strapi mais peuvent être traduits côté UI :

| Élément | Stratégie V1 |
|---|---|
| Noms des rubriques | Mapping en dur dans le dictionnaire (`rubrics.*`) |
| Catégories d'emploi | Mapping (`jobs.types.*`) |
| Statuts d'appel d'offres | Mapping (`tenders.status.*`) |
| Types de multimédia | Mapping (`multimedia.types.*`) |
| Catégories FAQ | Mapping (`contact.faq.categories.*`) |

### 7.3 Formatage localisé

```ts
// Date selon la locale
function formatDate(date: string, locale: Locale) {
  return new Date(date).toLocaleDateString(
    locale === "en" ? "en-GB" : "fr-FR",
    { day: "2-digit", month: "long", year: "numeric" }
  );
}

// Heure selon la locale (pour le fil En continu)
function formatHHMM(date: string, locale: Locale) {
  const d = new Date(date);
  return locale === "en"
    ? `${d.getHours() % 12 || 12}:${String(d.getMinutes()).padStart(2, "0")} ${d.getHours() >= 12 ? "PM" : "AM"}`
    : `${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
}
```

---

## 8. Plan d'implémentation

### Phase 1 — Infrastructure i18n (2 jours)

- [ ] Installer `next-intl` : `npm install next-intl`
- [ ] Créer `i18n/config.ts`
- [ ] Créer `messages/fr.json` (dictionnaire FR complet)
- [ ] Créer `messages/en.json` (dictionnaire EN complet)
- [ ] Créer `i18n/server.ts` (helper Server Components)
- [ ] Créer `i18n/client.ts` (Context + hook `useI18n`)
- [ ] Créer `middleware.ts` (détection de locale)
- [ ] Mettre à jour `app/providers.tsx` (injecter `I18nProvider`)
- [ ] Créer `components/LanguageSwitcher.tsx`

### Phase 2 — Header + Footer (1 jour)

- [ ] `components/Header.tsx` : remplacer tous les textes par `t()` + intégrer `LanguageSwitcher`
- [ ] `components/Footer.tsx` : remplacer tous les textes par `t()`
- [ ] Formatage de la date selon la locale (`fr-FR` / `en-GB`)
- [ ] Tests visuels du switch FR ↔ EN dans le header

### Phase 3 — Page d'accueil et composants partagés (2 jours)

- [ ] `src-pages/Home.tsx` : sections labels, badges, CTAs
- [ ] `components/DailyEditionWidget.tsx`
- [ ] `components/SponsoredBadge.tsx`
- [ ] `components/PremiumBadge.tsx` (si composant)
- [ ] `components/EmptyState.tsx` (messages vides)
- [ ] `components/AdPlaceholder.tsx` (labels éventuels)

### Phase 4 — Pages articles (1 jour)

- [ ] `src-pages/Article.tsx` : métadonnées, paywall, partage, commentaires
- [ ] `src-pages/Rubrique.tsx` : header de rubrique
- [ ] Bandeau "Article in French only" si locale = EN

### Phase 5 — Kiosque et éditions (1 jour)

- [ ] `src-pages/Kiosque.tsx`
- [ ] `src-pages/KiosqueArchives.tsx`

### Phase 6 — Formulaires (2 jours)

- [ ] `src-pages/Newsletter.tsx`
- [ ] `src-pages/Contact.tsx`
- [ ] `src-pages/Auth.tsx` (connexion/inscription)
- [ ] Messages d'erreur et de succès des formulaires

### Phase 7 — Pages médias et contenus (2 jours)

- [ ] `src-pages/Multimedia.tsx`
- [ ] `src-pages/MultimediaDetail.tsx`
- [ ] `src-pages/Archives.tsx`
- [ ] `src-pages/ArchiveDetail.tsx`
- [ ] `src-pages/EnContinu.tsx`

### Phase 8 — Pages emplois, annonces, institutions (1 jour)

- [ ] `src-pages/Jobs.tsx` + `JobDetail.tsx`
- [ ] `src-pages/Tenders.tsx` + `TenderDetail.tsx`
- [ ] `src-pages/AnnoncesLegales.tsx`
- [ ] `src-pages/Government.tsx`
- [ ] `src-pages/Personalities.tsx` + `PersonalityDetail.tsx`
- [ ] `src-pages/NotFound.tsx` (page 404)

### Phase 9 — Pages institutionnelles (0.5 jour)

- [ ] `src-pages/About.tsx`
- [ ] `app/cgu/`, `app/privacy/`, `app/cookies/`
- [ ] `src-pages/InstitutionalInfo.tsx`

### Phase 10 — Recherche et compte (0.5 jour)

- [ ] `src-pages/Search.tsx`
- [ ] `src-pages/UserAccount.tsx`
- [ ] `src-pages/Favorites.tsx`

### Phase 11 — SEO et meta (1 jour)

- [ ] `app/layout.tsx` : `<html lang={locale}>`
- [ ] `generateMetadata` dans chaque page : `<title>` et `<meta description>` selon la locale
- [ ] `hreflang` alternatif si passage en Option A (future V2)

### Phase 12 — Tests et validation (1 jour)

- [ ] Test complet du switch FR ↔ EN sur chaque page
- [ ] Vérification de l'absence de texte hardcodé en français
- [ ] Test de persistance du cookie de locale (navigation, rechargement)
- [ ] Test de détection automatique de la langue du navigateur
- [ ] Test du fallback (clé manquante → clé FR affichée)
- [ ] Rebuild next-journal-numerique et déploiement en production

**Durée totale estimée : 14 jours**

---

## 9. Règles non fonctionnelles

### 9.1 Persistance de la locale

- La locale est stockée dans un **cookie** `ct-locale` (durée 1 an)
- Priorité : cookie > langue du navigateur (`Accept-Language`) > français par défaut
- Le switch de langue est instantané (pas de rechargement complet de page)

### 9.2 Fallback en cas de traduction manquante

Si une clé est absente du dictionnaire EN :
1. Retourner la **clé elle-même** (comportement `useI18n().t`)
2. Logger un warning en développement (`console.warn("[i18n] Missing key:", key)`)
3. Ne jamais planter l'application

### 9.3 Server vs Client Components

- Les **Server Components** utilisent `getDictionary()` (import serveur)
- Les **Client Components** utilisent `useI18n()` (Context client)
- Le Context est initialisé côté serveur (`I18nProvider` dans `providers.tsx`) → pas de flash de contenu

### 9.4 SEO en V1 (cookie-based)

- L'attribut `lang` sur `<html>` est mis à jour selon la locale : `<html lang="fr">` ou `<html lang="en">`
- Les URLs restent en français — les moteurs de recherche indexent uniquement le contenu FR
- En V2 (préfixes URL), les balises `hreflang` seront ajoutées

### 9.5 Compatibilité avec le contenu Strapi

- Les titres de rubriques viennent de Strapi (slug = "politique") → mappés via `t("rubrics.politique")`
- Les articles restent en français même en mode EN
- Un bandeau informatif apparaît sur les pages d'articles en mode EN

### 9.6 Performance

- Les dictionnaires sont des fichiers JSON statiques — importés au build, pas chargés par fetch
- En mode EN, le dictionnaire `en.json` est chargé dynamiquement (`import()`) uniquement au premier switch
- Impact bundle : ~15-25 KB supplémentaires par langue (JSON minifié)

### 9.7 Accessibilité

- Le `LanguageSwitcher` doit avoir `aria-pressed` et `aria-label` (déjà prévu dans le spec)
- Le changement de langue doit être annoncé par les lecteurs d'écran : `<div role="status" aria-live="polite">Language changed to English</div>`

---

*Document généré le 22 juin 2026 — Cameroon Tribune / SOPECAM*  
*Version 1.0 — à réviser après validation technique.*
