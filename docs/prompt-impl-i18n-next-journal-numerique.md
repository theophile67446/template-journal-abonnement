# PROMPT D'IMPLÉMENTATION — Internationalisation FR/EN (i18n)
## Cameroon Tribune — next-journal-numerique

> **Version** : 1.0 — 22 juin 2026  
> **Référence** : `cahier-des-charges-i18n-next-journal-numerique.md`  
> **Périmètre** : next-journal-numerique exclusivement (Next.js 16, App Router)  
> **Exécution** : 10 sous-prompts séquentiels indépendants (I1→I10). **Un seul sous-prompt par session.** Valider la checklist avant de passer au suivant.

---

## CONTEXTE IMPÉRATIF — LIRE ENTIÈREMENT AVANT DE COMMENCER

### Architecture du projet

```
VPS : srv1603650.hstgr.cloud
└── next-journal-numerique   Next.js 16, port :3000 (nginx :444), image Docker next-journal-numerique:latest
    └── Sources   /opt/ct/next-journal-numerique-src/         ← travailler ici
    └── Dockerfile /opt/ct/next-journal-numerique-src/Dockerfile

Local (Windows) :
└── c:\app\cameroun tribune\ct\next-journal-numerique\        ← source locale
```

### Règles absolues (NE PAS VIOLER)

1. **Ne toucher qu'à next-journal-numerique** — aucune modification de react-dashboard-journal-numerique, Strapi CT, nginx, docker-compose.
2. **Tout rebuild next-journal-numerique** doit utiliser `--no-cache` ET passer les 7 build-args NEXT_PUBLIC :
   ```bash
   docker build -f /opt/ct/next-journal-numerique-src/Dockerfile -t next-journal-numerique:latest --no-cache \
     --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
     --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
     --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
     --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
     --build-arg NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true \
     --build-arg NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED=false \
     --build-arg NEXT_PUBLIC_BREAKING_LEGACY_ARTICLE_MERGE=false \
     /opt/ct/next-journal-numerique-src
   ```
3. **Le Dockerfile** contient `ENV VAR=$VAR` pour chaque ARG. Toujours l'écrire via `scp` depuis le local, JAMAIS via heredoc SSH (les `$` sont supprimés par le shell).
4. **Ne pas modifier les URLs existantes** — `/politique`, `/kiosque`, etc. restent identiques. L'i18n est cookie-based, pas prefix-URL.
5. **Priorité absolue** : ne rien casser. Les fonctionnalités existantes (hero rotatif, En continu, Newsletter, Contact, etc.) doivent continuer à fonctionner après chaque sous-prompt.
6. **Stratégie de traduction des composants** : toujours travailler sur la version locale puis `scp` vers VPS. Ne jamais éditer directement sur le VPS.

### État actuel (avant implémentation)

| Élément | État |
|---|---|
| Bibliothèque i18n | **Absente** — aucun `next-intl`, `react-i18next`, etc. |
| Switch FR/EN Header | **Visuel uniquement** — boutons non fonctionnels (lignes 158-159 de Header.tsx) |
| `messages/fr.json` | **Absent** |
| `messages/en.json` | **Absent** |
| `middleware.ts` | **Absent** (ou vide s'il existe) |
| `i18n/` dossier | **Absent** |
| `components/LanguageSwitcher.tsx` | **Absent** |
| `app/providers.tsx` | Existe — contient `TopProgressBar`, `ThemeProvider`, `TooltipProvider`, etc. |
| Version Next.js | **16.2.6** (non 14 — adapter si nécessaire) |
| Locale par défaut | `fr` |

### Stratégie d'implémentation (cookie-based)

- La locale est stockée dans un **cookie** `ct-locale` (1 an)
- Les **URLs ne changent pas** (`/politique` reste `/politique` en EN et FR)
- Le **middleware** lit le cookie et injecte la locale via header `x-locale`
- Les **Server Components** appellent `getDictionary()` pour accéder aux traductions
- Les **Client Components** utilisent le hook `useI18n()` depuis le Context
- Le changement de langue est **instantané** (setState + cookie, sans rechargement)
- Contenu Strapi : **reste en français**, les articles affichent un bandeau informatif en mode EN

### Fichiers clés à connaître

```
next-journal-numerique/
├── app/
│   ├── layout.tsx               ← À modifier : ajouter lang={locale}
│   ├── providers.tsx            ← À modifier : envelopper avec I18nProvider
│   ├── page.tsx                 ← Home SSR (lire locale pour SSR)
│   └── [routes]/page.tsx        ← Chaque page SSR reçoit la locale
├── components/
│   ├── Header.tsx               ← À modifier : useI18n() + LanguageSwitcher
│   └── Footer.tsx               ← À modifier : useI18n()
├── src-pages/                   ← Composants client (useI18n())
│   ├── Home.tsx, Article.tsx, Newsletter.tsx, Contact.tsx...
├── lib/
│   ├── hooks.ts                 ← useArticles, useEditions...
│   └── article.ts               ← mapArticle
└── middleware.ts                ← Créer
```

---

## SOUS-PROMPT I1 — Infrastructure i18n (fondations)

**Session indépendante · Durée estimée : 2h**

**Objectif** : Créer toute l'infrastructure i18n sans modifier aucune page existante. À l'issue de ce sous-prompt, le système i18n existe mais rien n'est encore traduit.

### I1.1 — Installer la dépendance

Dans `c:\app\cameroun tribune\ct\next-journal-numerique\` :

```bash
npm install next-intl
```

Vérifier dans `package.json` que `"next-intl"` apparaît dans `dependencies`.

### I1.2 — Créer `i18n/config.ts`

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\i18n\config.ts`

```ts
export const LOCALES        = ["fr", "en"] as const;
export type Locale          = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "fr";
export const LOCALE_COOKIE          = "ct-locale";
export const LOCALE_COOKIE_MAX_AGE  = 60 * 60 * 24 * 365; // 1 an en secondes
```

### I1.3 — Créer `i18n/server.ts`

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\i18n\server.ts`

```ts
import "server-only";
import { headers } from "next/headers";
import { DEFAULT_LOCALE, type Locale } from "./config";

type Dict = Record<string, any>;

const loaders: Record<Locale, () => Promise<Dict>> = {
  fr: () => import("@/messages/fr.json").then((m) => m.default as Dict),
  en: () => import("@/messages/en.json").then((m) => m.default as Dict),
};

export async function getLocale(): Promise<Locale> {
  try {
    const h = await headers();
    const loc = h.get("x-locale") as Locale | null;
    return (loc && (loc === "fr" || loc === "en")) ? loc : DEFAULT_LOCALE;
  } catch {
    return DEFAULT_LOCALE;
  }
}

export async function getDictionary(locale?: Locale): Promise<Dict> {
  const l = locale ?? (await getLocale());
  try {
    return await (loaders[l] ?? loaders[DEFAULT_LOCALE])();
  } catch {
    return await loaders[DEFAULT_LOCALE]();
  }
}
```

### I1.4 — Créer `i18n/client.ts`

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\i18n\client.ts`

```ts
"use client";

import {
  createContext,
  useContext,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE,
  LOCALE_COOKIE_MAX_AGE,
  type Locale,
} from "./config";

type Dict = Record<string, any>;

// ── Utilitaire d'interpolation ────────────────────────────────────────────────
// Remplace {key} par la valeur correspondante dans les paramètres
function interpolate(
  str: string,
  params?: Record<string, string | number>
): string {
  if (!str || !params) return str ?? "";
  return str.replace(/\{(\w+)\}/g, (_, k) =>
    params[k] !== undefined ? String(params[k]) : `{${k}}`
  );
}

// ── Résolution d'une clé pointée (ex: "nav.subscribe") ───────────────────────
function resolve(dict: Dict, key: string): string | undefined {
  const parts = key.split(".");
  let current: any = dict;
  for (const part of parts) {
    if (current == null || typeof current !== "object") return undefined;
    current = current[part];
  }
  return typeof current === "string" ? current : undefined;
}

// ── Context ───────────────────────────────────────────────────────────────────

interface I18nContextValue {
  locale:    Locale;
  t:         (key: string, params?: Record<string, string | number>) => string;
  setLocale: (locale: Locale) => void;
}

const I18nContext = createContext<I18nContextValue>({
  locale:    DEFAULT_LOCALE,
  t:         (k) => k,
  setLocale: () => {},
});

// ── Provider ──────────────────────────────────────────────────────────────────

export function I18nProvider({
  children,
  initialLocale,
  initialMessages,
}: {
  children:        ReactNode;
  initialLocale:   Locale;
  initialMessages: Dict;
}) {
  const [locale,   setLocaleState] = useState<Locale>(initialLocale);
  const [messages, setMessages]    = useState<Dict>(initialMessages);

  const setLocale = useCallback(async (next: Locale) => {
    if (next === locale) return;

    // 1. Persister dans le cookie
    document.cookie = [
      `${LOCALE_COOKIE}=${next}`,
      "path=/",
      `max-age=${LOCALE_COOKIE_MAX_AGE}`,
      "SameSite=Lax",
    ].join("; ");

    // 2. Charger dynamiquement le nouveau dictionnaire
    try {
      const mod = await import(`@/messages/${next}.json`);
      setMessages(mod.default as Dict);
    } catch {
      console.warn("[i18n] Failed to load dictionary for locale:", next);
    }

    setLocaleState(next);
  }, [locale]);

  const t = useCallback(
    (key: string, params?: Record<string, string | number>): string => {
      const value = resolve(messages, key);
      if (value === undefined) {
        if (process.env.NODE_ENV === "development") {
          console.warn("[i18n] Missing translation key:", key, "for locale:", locale);
        }
        return key; // fallback : retourner la clé brute
      }
      return interpolate(value, params);
    },
    [messages, locale]
  );

  return (
    <I18nContext.Provider value={{ locale, t, setLocale }}>
      {children}
    </I18nContext.Provider>
  );
}

// ── Hook ──────────────────────────────────────────────────────────────────────

export function useI18n(): I18nContextValue {
  return useContext(I18nContext);
}
```

### I1.5 — Créer `middleware.ts`

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\middleware.ts`

> ⚠️ Si ce fichier existe déjà, lire son contenu et **fusionner** plutôt qu'écraser.

```ts
import { NextRequest, NextResponse } from "next/server";
import { LOCALES, DEFAULT_LOCALE, LOCALE_COOKIE, type Locale } from "@/i18n/config";

const SKIP_PATTERNS = [
  /^\/_next\//,
  /^\/api\//,
  /\/favicon\.ico$/,
  /\.(png|jpg|jpeg|gif|svg|ico|webp|css|js|map|woff|woff2|ttf|eot)$/i,
];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Ne pas traiter les assets et routes API
  if (SKIP_PATTERNS.some((p) => p.test(pathname))) {
    return NextResponse.next();
  }

  // Déterminer la locale
  const cookieLocale = req.cookies.get(LOCALE_COOKIE)?.value as Locale | undefined;
  const browserLocale = req.headers
    .get("accept-language")
    ?.split(",")[0]
    ?.split("-")[0]
    ?.toLowerCase() as Locale | undefined;

  const locale: Locale =
    cookieLocale && LOCALES.includes(cookieLocale)
      ? cookieLocale
      : browserLocale && LOCALES.includes(browserLocale)
      ? browserLocale
      : DEFAULT_LOCALE;

  // Injecter la locale dans les headers de réponse pour les Server Components
  const res = NextResponse.next();
  res.headers.set("x-locale", locale);
  return res;
}

export const config = {
  matcher: [
    // Matcher tout sauf les fichiers statiques Next.js
    "/((?!_next/static|_next/image|favicon).*)",
  ],
};
```

### I1.6 — Créer les fichiers de messages

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\messages\fr.json`

Copier intégralement le contenu de la section **5.1 — `messages/fr.json`** du cahier des charges `cahier-des-charges-i18n-next-journal-numerique.md`.

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\messages\en.json`

Copier intégralement le contenu de la section **5.2 — `messages/en.json`** du cahier des charges.

### I1.7 — Créer `components/LanguageSwitcher.tsx`

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\components\LanguageSwitcher.tsx`

```tsx
"use client";

import { useI18n } from "@/i18n/client";
import type { Locale } from "@/i18n/config";

const LABELS: Record<Locale, string> = { fr: "FR", en: "EN" };

export default function LanguageSwitcher() {
  const { locale, setLocale } = useI18n();

  return (
    <div className="flex items-center gap-0.5" role="group" aria-label="Language selection">
      {(["fr", "en"] as Locale[]).map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => setLocale(l)}
          className={[
            "px-1.5 py-0.5 rounded text-[10px] font-bold transition-colors",
            locale === l
              ? "text-white bg-white/20"
              : "text-white/50 hover:text-white",
          ].join(" ")}
          aria-pressed={locale === l}
          aria-label={l === "fr" ? "Français" : "English"}
        >
          {LABELS[l]}
        </button>
      ))}
    </div>
  );
}
```

### I1.8 — Mettre à jour `app/providers.tsx`

**Fichier à modifier** : `c:\app\cameroun tribune\ct\next-journal-numerique\app\providers.tsx`

Lire le fichier existant et **ajouter** les imports et l'enveloppe `I18nProvider` :

```tsx
"use client";

// ── IMPORTS EXISTANTS (conserver) ─────────────────────────────────────────────
import { ThemeProvider }  from "@/contexts/ThemeContext";
import { Toaster }        from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import ErrorBoundary      from "@/components/ErrorBoundary";
import ScrollToTop        from "@/components/ScrollToTop";
import TopProgressBar     from "@/components/TopProgressBar";

// ── NOUVEAUX IMPORTS i18n ──────────────────────────────────────────────────────
import { I18nProvider } from "@/i18n/client";
import type { Locale }  from "@/i18n/config";
import { DEFAULT_LOCALE } from "@/i18n/config";

// ── PROVIDERS ─────────────────────────────────────────────────────────────────
export function Providers({
  children,
  locale          = DEFAULT_LOCALE,
  initialMessages = {},
}: {
  children:         React.ReactNode;
  locale?:          Locale;
  initialMessages?: Record<string, any>;
}) {
  return (
    <I18nProvider initialLocale={locale} initialMessages={initialMessages}>
      <ErrorBoundary>
        <ThemeProvider>
          <TooltipProvider>
            <TopProgressBar />
            {children}
            <Toaster />
            <ScrollToTop />
          </TooltipProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </I18nProvider>
  );
}
```

### I1.9 — Mettre à jour `app/layout.tsx`

**Fichier à modifier** : `c:\app\cameroun tribune\ct\next-journal-numerique\app\layout.tsx`

Ajouter les imports pour obtenir la locale et les messages côté serveur, puis les passer à `Providers` :

```tsx
import type { Metadata }  from "next";
import { Inter, Merriweather } from "next/font/google";
import "./globals.css";
import { Providers }       from "./providers";
import { getLocale, getDictionary } from "@/i18n/server"; // ← NOUVEAU

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const merriweather = Merriweather({
  variable: "--font-merriweather",
  subsets: ["latin"],
  weight: ["300", "400", "700", "900"],
  display: "swap",
});

export const metadata: Metadata = {
  title:       "Cameroon Tribune — Le quotidien national du Cameroun",
  description: "Cameroon Tribune, le quotidien national d'information du Cameroun.",
};

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  // Lire la locale depuis le middleware (header x-locale)
  const locale   = await getLocale();
  const messages = await getDictionary(locale);

  return (
    <html
      lang={locale}                          // ← DYNAMIQUE selon la locale
      className={`${inter.variable} ${merriweather.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers locale={locale} initialMessages={messages}>
          {children}
        </Providers>
      </body>
    </html>
  );
}
```

### I1.10 — Déploiement et validation

**Copier sur le VPS :**
```bash
# Depuis Windows local (Git Bash)
BASE="c:/app/cameroun tribune/ct/next-journal-numerique"
REMOTE="root@srv1603650.hstgr.cloud:/opt/ct/next-journal-numerique-src"

mkdir -p "$BASE/i18n" "$BASE/messages"

scp "$BASE/i18n/config.ts"          "$REMOTE/i18n/config.ts"
scp "$BASE/i18n/server.ts"          "$REMOTE/i18n/server.ts"
scp "$BASE/i18n/client.ts"          "$REMOTE/i18n/client.ts"
scp "$BASE/middleware.ts"           "$REMOTE/middleware.ts"
scp "$BASE/messages/fr.json"        "$REMOTE/messages/fr.json"
scp "$BASE/messages/en.json"        "$REMOTE/messages/en.json"
scp "$BASE/components/LanguageSwitcher.tsx" "$REMOTE/components/LanguageSwitcher.tsx"
scp "$BASE/app/providers.tsx"       "$REMOTE/app/providers.tsx"
scp "$BASE/app/layout.tsx"          "$REMOTE/app/layout.tsx"
```

> ⚠️ Le fichier `package.json` avec `next-intl` doit aussi être copié ou `npm install` exécuté dans le contexte du build.

**Rebuild :**
```bash
ssh root@srv1603650.hstgr.cloud "cd /opt/ct && docker build \
  -f /opt/ct/next-journal-numerique-src/Dockerfile -t next-journal-numerique:latest --no-cache \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  --build-arg NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true \
  --build-arg NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED=false \
  --build-arg NEXT_PUBLIC_BREAKING_LEGACY_ARTICLE_MERGE=false \
  /opt/ct/next-journal-numerique-src 2>&1 | tail -6"
```

### Checklist validation I1

- [ ] `i18n/config.ts` créé — exports `LOCALES`, `DEFAULT_LOCALE`, `LOCALE_COOKIE`
- [ ] `i18n/server.ts` créé — `getLocale()` et `getDictionary()` fonctionnels
- [ ] `i18n/client.ts` créé — `I18nProvider` et `useI18n()` exportés
- [ ] `middleware.ts` créé — détecte cookie → Accept-Language → FR par défaut
- [ ] `messages/fr.json` créé — ~510 clés selon le cahier des charges
- [ ] `messages/en.json` créé — même structure, valeurs EN
- [ ] `components/LanguageSwitcher.tsx` créé
- [ ] `app/providers.tsx` mis à jour — `I18nProvider` enveloppe tout
- [ ] `app/layout.tsx` mis à jour — `lang={locale}` sur `<html>`
- [ ] Build réussit sans erreur TypeScript
- [ ] `GET /` répond HTTP 200
- [ ] `curl -I https://srv1603650.hstgr.cloud:444/` → header `x-locale: fr`
- [ ] `curl -I --cookie "ct-locale=en" https://srv1603650.hstgr.cloud:444/` → header `x-locale: en`
- [ ] Le HTML de la page d'accueil contient `<html lang="fr">` (sans cookie) et `<html lang="en">` (avec cookie `ct-locale=en`)
- [ ] **Aucune page existante ne régresse** (accueil, kiosque, multimedia, en-continu, etc.)

---

## SOUS-PROMPT I2 — Header & Footer

**Session indépendante · Prérequis : I1 validé · Durée estimée : 1.5h**

**Objectif** : Rendre le switch FR/EN fonctionnel dans le Header et traduire tous les textes du Header et du Footer.

### I2.1 — Modifier `components/Header.tsx`

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\components\Header.tsx`

#### Étape 1 : Ajouter les imports

En haut du fichier (après les imports existants) :
```tsx
import { useI18n }           from "@/i18n/client";
import LanguageSwitcher      from "@/components/LanguageSwitcher";
```

#### Étape 2 : Utiliser `useI18n()` dans `HeaderInner`

Au début de la fonction `HeaderInner` (après les états existants) :
```tsx
const { t, locale } = useI18n();
```

#### Étape 3 : Remplacer les textes hardcodés

**Textes à remplacer dans le composant HeaderInner** :

| Texte FR hardcodé | Remplacement |
|---|---|
| `"S'ABONNER"` | `t("nav.subscribe")` |
| `"ESPACE ABONNÉ"` | `t("nav.account")` |
| `"Connexion"` | `t("nav.login")` |
| `"Déconnexion"` | `t("nav.logout")` |
| `"Recherche"` | `t("nav.search")` |
| `"GOUVERNEMENT"` | `t("nav.government")` |
| `"CT VÉRIFIE"` | `t("nav.factCheck")` |
| `"MULTIMÉDIA"` | `t("nav.multimedia")` |
| `"Voir mon espace abonné"` | `t("nav.account")` |
| `"Se connecter"` | `t("nav.login")` |
| `"Connexion"` (mobile) | `t("nav.login")` |
| `"Déconnexion"` (mobile) | `t("nav.logout")` |
| `"Voir mon espace abonné"` (mobile) | `t("nav.account")` |

**Date selon la locale** (remplacer les deux `toLocaleDateString("fr-FR", ...)`) :
```tsx
// AVANT :
const today = new Date().toLocaleDateString("fr-FR", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
const todayShort = new Date().toLocaleDateString("fr-FR", { weekday: "short", day: "2-digit", month: "short" });

// APRÈS :
const dateLocale = locale === "en" ? "en-GB" : "fr-FR";
const today      = new Date().toLocaleDateString(dateLocale, { weekday: "long", year: "numeric", month: "long", day: "numeric" });
const todayShort = new Date().toLocaleDateString(dateLocale, { weekday: "short", day: "2-digit", month: "short" });
```

#### Étape 4 : Remplacer les boutons FR/EN par `LanguageSwitcher`

**Localiser** (lignes ~158-159) :
```tsx
<button className="font-bold text-white px-1.5 py-0.5 bg-white/20 rounded text-[10px]">FR</button>
<button className="text-white/50 hover:text-white px-1.5 py-0.5 rounded text-[10px] transition-colors">EN</button>
```

**Remplacer par** :
```tsx
<LanguageSwitcher />
```

#### Étape 5 : Rubriques dynamiques

Les rubriques viennent de Strapi (via `useRubrics()`). Leur libellé affiché (via `label`) est déjà en majuscules depuis Strapi. Pour la V1, les rubriques statiques de `FALLBACK_EDITORIAL_RUBRICS` et `STATIC_AFTER` doivent utiliser le dictionnaire :

```tsx
// AVANT :
const FALLBACK_EDITORIAL_RUBRICS = [
  { label: "POLITIQUE",     href: "/politique", color: "#F21F26" },
  // ...
];
const STATIC_AFTER = [
  { label: "GOUVERNEMENT", href: "/gouvernement", color: "#E8C21A" },
  // ...
];

// APRÈS : Calculer dans le composant après avoir useI18n()
const fallbackRubrics = useMemo(() => [
  { label: t("rubrics.politique"),     href: "/politique",    color: "#F21F26" },
  { label: t("rubrics.economie"),      href: "/economie",     color: "#1FA9E1" },
  { label: t("rubrics.societe"),       href: "/societe",      color: "#475467" },
  { label: t("rubrics.sports"),        href: "/sports",       color: "#D97706" },
  { label: t("rubrics.regions"),       href: "/regions",      color: "#7C3AED" },
  { label: t("rubrics.international"), href: "/international",color: "#1FA9E1" },
  { label: t("rubrics.culture"),       href: "/culture",      color: "#9333EA" },
  { label: t("rubrics.presidentiel"),  href: "/presidentiel", color: "#1D2939" },
], [t]);

const staticAfter = useMemo(() => [
  { label: t("nav.government"), href: "/gouvernement", color: "#E8C21A" },
  { label: t("nav.factCheck"),  href: "/fact-check",   color: "#F21F26", isSpecial: true },
  { label: t("nav.multimedia"), href: "/multimedia",   color: "#0A8A43", isSpecial: true },
], [t]);
```

Remplacer `FALLBACK_EDITORIAL_RUBRICS` par `fallbackRubrics` et `STATIC_AFTER` par `staticAfter` dans le corps du composant.

### I2.2 — Modifier `components/Footer.tsx`

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\components\Footer.tsx`

Ajouter `const { t } = useI18n();` et remplacer tous les textes hardcodés :

| Texte hardcodé | Clé |
|---|---|
| `"Le quotidien national du Cameroun depuis 1974"` | `t("footer.tagline")` |
| `"Rubriques"` | `t("footer.sections.editorial")` |
| `"Services"` | `t("footer.sections.services")` |
| `"Informations légales"` | `t("footer.sections.legal")` |
| `"Réseaux sociaux"` | `t("footer.sections.social")` |
| `"À propos"` | `t("footer.links.about")` |
| `"Contact"` | `t("footer.links.contact")` |
| `"Publicité"` | `t("footer.links.advertise")` |
| `"S'abonner"` | `t("footer.links.subscribe")` |
| `"Newsletter"` | `t("footer.links.newsletter")` |
| `"Kiosque numérique"` | `t("footer.links.kiosque")` |
| `"Archives"` | `t("footer.links.archives")` |
| `"Offres d'emploi"` | `t("footer.links.jobs")` |
| `"Appels d'offres"` | `t("footer.links.tenders")` |
| `"Annonces légales"` | `t("footer.links.legalNotices")` |
| `"Conditions générales"` | `t("footer.links.cgu")` |
| `"Confidentialité"` | `t("footer.links.privacy")` |
| `"Cookies"` | `t("footer.links.cookies")` |
| `"© 2026 SOPECAM..."` | `t("footer.copyright", { year: new Date().getFullYear() })` |
| Les noms de rubriques | `t("rubrics.politique")`, etc. |

### Checklist validation I2

- [ ] Boutons FR/EN remplacés par `<LanguageSwitcher />` dans le header
- [ ] Cliquer sur "EN" → bouton EN actif (fond blanc/20), textes du header changent en anglais
- [ ] Cliquer sur "FR" → retour en français
- [ ] Cookie `ct-locale=en` créé dans le navigateur après clic EN
- [ ] Rechargement de page en mode EN → reste en anglais (cookie persisté)
- [ ] Date dans le header formatée en `en-GB` quand locale = EN
- [ ] Rubriques de navigation (POLITIQUE → POLITICS, etc.) traduites en EN
- [ ] Footer : tous les liens et textes traduits en EN
- [ ] `<html lang="en">` dans le HTML quand locale = EN
- [ ] **Aucune régression** sur la navigation, les menus, le menu mobile

---

## SOUS-PROMPT I3 — Page d'accueil (Home.tsx)

**Session indépendante · Prérequis : I2 validé · Durée estimée : 1.5h**

**Objectif** : Traduire tous les textes statiques de `src-pages/Home.tsx`.

### I3.1 — Structure du composant

`Home.tsx` est un **Client Component** (`"use client"`). Ajouter en haut de la fonction `Home` :
```tsx
const { t } = useI18n();
```

Ajouter l'import :
```tsx
import { useI18n } from "@/i18n/client";
```

### I3.2 — Textes à remplacer

**Badges et labels** :

| Texte FR | Remplacement |
|---|---|
| `"PREMIUM"` | `t("hero.premium")` |
| `"SPONSORISÉ"` | `t("hero.sponsored")` |
| `"À la une"` (badge) | `t("hero.featured")` |
| `"FLASH"` / `"BREAKING"` | `t("hero.breaking")` |
| `"En continu"` | `t("sections.enContinu")` |
| `"Tout voir"` | `t("sections.seeAll")` |
| `"Articles à la une"` | `t("sections.aLaUne")` |
| `"Sélection éditoriale"` | `t("sections.selectionEditoriale")` |
| `"Politique & Présidentiel"` | `t("sections.politique")` |
| `"Voir tout"` | `t("sections.seeAll")` |
| `"Voir plus"` | `t("sections.seeMore")` |
| `"Lire la suite"` | `t("sections.readMore")` |
| `"Aucun article..."` | `t("common.loading")` |

**Sections rubriques** (Économie, Société, Sports, etc.) : utiliser `t("rubrics.economie")`, etc.

**Badges `PremiumBadge`** : remplacer `"ACCÈS PREMIUM"` et `"PREMIUM"` par `t("hero.premium")` et `t("article.premiumTitle")`.

**Composant `SponsoredBadge`** : si "Sponsorisé" est hardcodé, utiliser `t("hero.sponsored")`.

### I3.3 — Widget Édition du jour (`DailyEditionWidget.tsx`)

**Fichier** : `c:\app\cameroun tribune\ct\next-journal-numerique\components\DailyEditionWidget.tsx`

```tsx
const { t } = useI18n();
// Remplacer :
"Édition du jour"      → t("edition.title")
"Édition Numérique"    → t("edition.digital")
"Lire l'édition"       → t("edition.readEdition")
"Kiosque & abonnements"→ t("edition.kiosque")
"FCFA / Numéro"        → t("edition.perNumber")
"Lecture cloud sécurisée" → t("edition.secureReading")
"Chargement depuis le kiosque numérique..." → t("common.loading")
```

### Checklist validation I3

- [ ] Tous les badges (PREMIUM, FLASH, À la une, SPONSORISÉ) traduits en EN
- [ ] Section "En continu" → "Live Feed" en EN
- [ ] Section "Articles à la une" → "Top Stories" en EN
- [ ] Section "Politique & Présidentiel" → "Politics & Presidential" en EN
- [ ] DailyEditionWidget traduit (titre, boutons, labels)
- [ ] Switch FR↔EN instantané sur la page d'accueil
- [ ] **Les articles** (titres, dates) restent en français — normal, c'est du contenu Strapi
- [ ] Aucune régression hero, rotation, sidebar

---

## SOUS-PROMPT I4 — Page Article

**Session indépendante · Prérequis : I3 validé · Durée estimée : 1.5h**

**Objectif** : Traduire `src-pages/Article.tsx` — l'interface autour des articles (métadonnées, paywall, partage, commentaires) en conservant le contenu éditorial en français.

### I4.1 — Imports et hook

```tsx
import { useI18n } from "@/i18n/client";
// Dans le composant :
const { t, locale } = useI18n();
```

### I4.2 — Textes à traduire

| Texte FR | Clé |
|---|---|
| `"Par {auteur}"` | `t("article.by") + " " + author` |
| `"{n} min de lecture"` | `t("article.readTime", { n })` |
| `"Publié le"` | `t("article.publishedOn")` |
| `"Mis à jour le"` | `t("article.updatedOn")` |
| `"Partager"` | `t("article.share")` |
| `"Copier le lien"` | `t("article.copyLink")` |
| `"Lien copié !"` | `t("common.linkCopied")` |
| `"Articles similaires"` | `t("article.relatedArticles")` |
| `"Commentaires"` | `t("article.comments")` |
| `"Ajouter un commentaire"` | `t("article.addComment")` |
| `"Contenu Premium"` (paywall titre) | `t("article.premiumTitle")` |
| `"Abonnez-vous..."` (paywall sous-titre) | `t("article.premiumSubtitle")` |
| `"Voir les offres d'abonnement"` | `t("article.subscribeBtn")` |

### I4.3 — Bandeau "Article in French only"

Ajouter un bandeau visible UNIQUEMENT si `locale === "en"`, juste après le titre de l'article :

```tsx
{locale === "en" && (
  <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-700 mb-4">
    <span>ℹ️</span>
    <span>This article is available in French only.</span>
  </div>
)}
```

### I4.4 — Dates localisées

Remplacer le formatage des dates de l'article :
```tsx
// AVANT :
new Date(article.date).toLocaleDateString("fr-FR", { ... })

// APRÈS :
new Date(article.date).toLocaleDateString(
  locale === "en" ? "en-GB" : "fr-FR",
  { day: "2-digit", month: "long", year: "numeric" }
)
```

### I4.5 — Page `src-pages/Rubrique.tsx`

```tsx
const { t } = useI18n();
// Labels de la section : "Voir tout" → t("sections.seeAll")
// Nom de rubrique : utiliser t("rubrics." + rubricSlug) si la clé existe
```

### Checklist validation I4

- [ ] Métadonnées article (auteur, date, temps de lecture) traduites
- [ ] Paywall : titre et sous-titre en anglais quand locale = EN
- [ ] Bouton "Voir les offres..." → "View subscription plans" en EN
- [ ] Bouton partage traduit
- [ ] Bandeau bleu "This article is available in French only." visible en mode EN
- [ ] Date formatée en `en-GB` quand locale = EN (`22 June 2026`)
- [ ] **Contenu de l'article** reste en français (texte de l'article lui-même)

---

## SOUS-PROMPT I5 — Kiosque et Éditions

**Session indépendante · Prérequis : I4 validé · Durée estimée : 1h**

**Objectif** : Traduire `src-pages/Kiosque.tsx` et `src-pages/KiosqueArchives.tsx`.

### I5.1 — `src-pages/Kiosque.tsx`

```tsx
const { t } = useI18n();
```

| Texte FR | Clé |
|---|---|
| `"Kiosque numérique"` | `t("kiosque.title")` |
| `"Éditions PDF du Cameroon Tribune"` | `t("kiosque.subtitle")` |
| `"Une du jour"` | `t("kiosque.today")` |
| `"Aperçu"` | `t("kiosque.preview")` |
| `"Lire"` | `t("kiosque.read")` |
| `"Achat unitaire"` | `t("kiosque.buy")` |
| `"S'abonner"` | `t("kiosque.subscribe")` |
| `"Tous"` (filtre) | `t("kiosque.filters.all")` |
| `"Cameroon Tribune"` (filtre) | `t("kiosque.filters.ct")` |
| `"Nyanga"` | `t("kiosque.filters.nyanga")` |
| `"CT Weekend"` | `t("kiosque.filters.weekend")` |
| `"Aucune édition disponible"` | `t("kiosque.noEditions")` |
| `"Archives du kiosque"` | `t("kiosque.archives")` |

### I5.2 — `src-pages/KiosqueArchives.tsx`

Même logique — titre "Archives du kiosque" → `t("kiosque.archives")`, filtres, etc.

### Checklist validation I5

- [ ] Titre "Digital Newsstand" en EN
- [ ] Filtres (Tous/All, Cameroon Tribune, Nyanga, CT Weekend) traduits
- [ ] Boutons Aperçu/Preview, Lire/Read, Achat unitaire/Single purchase traduits
- [ ] Message "No editions available" en EN quand liste vide

---

## SOUS-PROMPT I6 — Newsletter et formulaires d'inscription

**Session indépendante · Prérequis : I5 validé · Durée estimée : 2h**

**Objectif** : Traduire `src-pages/Newsletter.tsx` — la page la plus dense (~60 chaînes).

### I6.1 — Structure générale

`Newsletter.tsx` est un Client Component. Ajouter :
```tsx
const { t, locale } = useI18n();
```

### I6.2 — Section Hero

| Texte FR | Clé |
|---|---|
| `"Newsletter Officielle"` | `t("newsletter.hero.badge")` |
| `"L'actualité camerounaise, livrée chaque matin."` | `t("newsletter.hero.title")` |
| `"48 000+"` → stat dynamique | — (voir I6.3) |
| `"Abonnés actifs"` | `t("newsletter.hero.subscribers", { n: activeCount })` |
| `"Heure d'envoi"` | `t("newsletter.hero.sendTime")` |
| `"Taux de livraison"` | `t("newsletter.hero.delivery")` |

### I6.3 — Formulaire d'inscription

| Texte FR | Clé |
|---|---|
| `"Inscription gratuite"` (badge) | `t("newsletter.form.freeLabel")` |
| `"Choisissez vos thématiques"` | `t("newsletter.form.title")` |
| `"Sélectionnez au moins une..."` | `t("newsletter.form.subtitle")` |
| `"votre@email.cm"` (placeholder) | `t("newsletter.form.emailPlaceholder")` |
| `"S'inscrire gratuitement"` | `t("newsletter.form.subscribeBtn")` |
| `"INSCRIPTION..."` (loading) | `t("newsletter.form.subscribeBtn")` |
| Message légal | `t("newsletter.form.legal")` |
| Titre succès | `t("newsletter.form.successTitle")` |
| Texte succès (avec email) | `t("newsletter.form.successText", { email })` |
| Note spam | `t("newsletter.form.spamNote")` |
| `"INSCRIRE UNE AUTRE ADRESSE"` | `t("newsletter.form.subscribeAnotherBtn")` |
| `"RETOUR À L'ACCUEIL"` | `t("newsletter.form.backHome")` |

### I6.4 — Section Thématiques

Les thématiques viennent de Strapi (champ `label`). En V1, on les affiche telles quelles (en français). En V2, Strapi pourrait avoir un champ `labelEn`. Pour l'instant, aucun changement sur les thématiques dynamiques.

### I6.5 — Bénéfices

| Texte FR | Clé |
|---|---|
| `"Pourquoi s'abonner ?"` | `t("newsletter.benefits.title")` |
| `"Un service éditorial de qualité..."` | `t("newsletter.benefits.subtitle")` |
| `"Livraison chaque matin"` | `t("newsletter.benefits.morning.title")` |
| `"Thématiques à la carte"` | `t("newsletter.benefits.topics.title")` |
| `"Double opt-in & RGPD"` | `t("newsletter.benefits.gdpr.title")` |
| `"Sélection éditoriale"` | `t("newsletter.benefits.editorial.title")` |
| Descriptions de chaque bénéfice | Clé `.text` correspondante |

### I6.6 — Aperçu newsletter

| Texte FR | Clé |
|---|---|
| `"Aperçu d'une édition type"` | `t("newsletter.preview.title")` |
| `"Voici ce que vous recevrez..."` | `t("newsletter.preview.subtitle")` |
| `"Cameroon Tribune — Matinale"` | `t("newsletter.preview.header")` |
| `"Sélection éditoriale du jour"` | `t("newsletter.preview.section")` |
| `"Se désabonner"` (dans preview) | `t("newsletter.preview.unsubscribe")` |
| `"Aujourd'hui, 07h00"` | → `t("newsletter.hero.sendTime")` |

### I6.7 — Section Désabonnement

| Texte FR | Clé |
|---|---|
| `"Se désabonner"` (titre) | `t("newsletter.unsubscribe.title")` |
| Texte explicatif | `t("newsletter.unsubscribe.text")` |
| Placeholder email | `t("newsletter.unsubscribe.placeholder")` |
| `"SE DÉSABONNER"` (bouton) | `t("newsletter.unsubscribe.btn")` |
| Message succès désabonnement | `t("newsletter.unsubscribe.successText")` |
| Message erreur | `t("newsletter.unsubscribe.errorText")` |

### Checklist validation I6

- [ ] Hero newsletter traduit (titre, badge, stats)
- [ ] Formulaire traduit (labels, placeholder, boutons, messages succès/erreur)
- [ ] Section bénéfices traduite (4 cartes)
- [ ] Aperçu newsletter traduit
- [ ] Section désabonnement traduite
- [ ] Le formulaire fonctionne toujours (POST /api/newsletter/subscribe)
- [ ] Les thématiques viennent de Strapi (en français) — normal

---

## SOUS-PROMPT I7 — Contact et Formulaires

**Session indépendante · Prérequis : I6 validé · Durée estimée : 1.5h**

**Objectif** : Traduire `src-pages/Contact.tsx` et les messages d'erreur des formulaires.

### I7.1 — `src-pages/Contact.tsx`

```tsx
const { t } = useI18n();
```

**Section Hero** :

| Texte FR | Clé |
|---|---|
| `"Contactez-nous"` | `t("contact.hero.badge")` |
| `"Nous sommes à votre écoute"` | `t("contact.hero.title")` |
| Phrase SOPECAM | `t("contact.hero.subtitle")` |

**Formulaire** :

| Texte FR | Clé |
|---|---|
| `"Formulaire de contact"` | `t("contact.form.title")` |
| `"Prénom"` | `t("contact.form.fields.firstName")` |
| `"Nom"` | `t("contact.form.fields.lastName")` |
| `"Email"` | `t("contact.form.fields.email")` |
| `"Téléphone (optionnel)"` | `t("contact.form.fields.phone")` |
| `"Sujet"` | `t("contact.form.fields.subject")` |
| `"Votre message"` | `t("contact.form.fields.message")` |
| Texte consentement | `t("contact.form.fields.consent")` |
| `"Envoyer le message"` | `t("contact.form.sendBtn")` |
| `"Envoi en cours..."` | `t("contact.form.sending")` |
| Titre succès | `t("contact.form.successTitle")` |
| Message succès | `t("contact.form.successText")` |
| Message erreur | `t("contact.form.errorText")` |

**Options de sujet** (select) — mapper via le dictionnaire :
```tsx
const subjectOptions = [
  { value: "information", label: t("contact.form.subjects.information") },
  { value: "abonnement", label: t("contact.form.subjects.abonnement") },
  { value: "publicite",  label: t("contact.form.subjects.publicite") },
  { value: "technique",  label: t("contact.form.subjects.technique") },
  { value: "redaction",  label: t("contact.form.subjects.redaction") },
  { value: "autre",      label: t("contact.form.subjects.autre") },
];
```

**Infos services** : les services viennent de Strapi (dynamiques), affichés en français — aucun changement V1.

**FAQ** :

| Texte FR | Clé |
|---|---|
| `"Questions fréquentes"` | `t("contact.faq.title")` |
| Labels des catégories FAQ | `t("contact.faq.categories.general")`, etc. |

### I7.2 — Page 404 (`src-pages/NotFound.tsx`)

```tsx
const { t } = useI18n();
// Remplacer :
"Page introuvable"    → t("common.notFound")
"La page que vous..." → t("common.notFoundText")
"Retour à l'accueil" → t("common.backHome")
"Rechercher"          → t("nav.search")
```

### Checklist validation I7

- [ ] Hero contact traduit
- [ ] Tous les champs du formulaire traduits (labels, placeholders)
- [ ] Options du select "Sujet" traduites
- [ ] Messages succès/erreur traduits
- [ ] FAQ : titre et catégories traduits
- [ ] Page 404 traduite
- [ ] Le formulaire fonctionne toujours (POST /api/contact/send)

---

## SOUS-PROMPT I8 — Multimédia, Archives et En continu

**Session indépendante · Prérequis : I7 validé · Durée estimée : 2h**

**Objectif** : Traduire les pages médias, archives et le fil live.

### I8.1 — `src-pages/Multimedia.tsx` et `MultimediaDetail.tsx`

```tsx
const { t } = useI18n();
```

| Texte FR | Clé |
|---|---|
| `"L'info en mouvement"` | `t("multimedia.title")` |
| `"Vidéos, reportages..."` | `t("multimedia.subtitle")` |
| `"Tous"` | `t("multimedia.filters.all")` |
| `"Vidéos"` | `t("multimedia.filters.video")` |
| `"Podcasts"` | `t("multimedia.filters.podcast")` |
| `"Galeries"` | `t("multimedia.filters.gallery")` |
| `"Infographies"` | `t("multimedia.filters.infographic")` |
| `"Lives"` | `t("multimedia.filters.live")` |
| Types dans les badges | `t("multimedia.types.video")`, etc. |
| `"À la une"` | `t("multimedia.featured")` |
| `"Aucun contenu..."` | `t("multimedia.noContent")` |
| `"Contenus similaires"` | `t("multimedia.relatedContent")` |
| `"Partager"` | `t("multimedia.share")` |
| `"Ce contenu s'ouvre..."` | `t("multimedia.externalSource")` |
| `"Ouvrir le média"` | `t("multimedia.openMedia")` |
| `"Lecteur non disponible..."` | `t("multimedia.playerUnavailable")` |
| `"Contenu Premium"` | `t("multimedia.premiumContent")` |
| `"Abonnez-vous..."` | `t("multimedia.premiumSubtitle")` |

### I8.2 — `src-pages/Archives.tsx` et `ArchiveDetail.tsx`

| Texte FR | Clé |
|---|---|
| `"Archives & Mémoire"` | `t("archives.title")` |
| `"Plongez dans l'histoire..."` | `t("archives.subtitle")` |
| Placeholder recherche | `t("archives.search")` |
| `"Collections thématiques"` | `t("archives.collections")` |
| `"Reliques & Curiosités"` | `t("archives.memory")` |
| `"Consulter la collection"` | `t("archives.viewCollection")` |
| `"Aucune collection disponible"` | `t("archives.noCollections")` |
| `"Documents de la collection"` | `t("archives.documents")` |
| `"Aucun document..."` | `t("archives.noDocuments")` |
| `"Retour aux archives"` | `t("archives.backToArchives")` |
| `"Collection introuvable"` | `t("archives.notFound")` |
| Catégories (Histoire, Sports...) | `t("archives.categories.histoire")`, etc. |
| Résultats de recherche | `t("archives.searchResults", { n, q })` |

### I8.3 — `src-pages/EnContinu.tsx`

```tsx
const { t, locale } = useI18n();
```

| Texte FR | Clé |
|---|---|
| `"En continu"` (titre H1) | `t("enContinu.title")` |
| `"Actualité camerounaise..."` | `t("enContinu.subtitle")` |
| `"Mis à jour à {time}"` | `t("enContinu.updatedAt", { time: formatHHMM(..., locale) })` |
| `"Charger {n} articles de plus"` | `t("enContinu.loadMore", { n: PAGE_SIZE })` |
| `"— Tous les articles ont été chargés —"` | `t("enContinu.allLoaded")` |
| `"{current} / {total} articles affichés"` | `t("enContinu.displayed", { current, total })` |
| `"Aujourd'hui"` | `t("enContinu.today")` |
| `"Hier"` | `t("enContinu.yesterday")` |

**Formatage de l'heure selon la locale** :
```tsx
function formatHHMM(dateStr: string | null | undefined, locale: Locale): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "—";
  if (locale === "en") {
    const h = d.getHours();
    const m = String(d.getMinutes()).padStart(2, "0");
    return `${h % 12 || 12}:${m} ${h >= 12 ? "PM" : "AM"}`;
  }
  return `${String(d.getHours()).padStart(2, "0")}h${String(d.getMinutes()).padStart(2, "0")}`;
}
```

### Checklist validation I8

- [ ] Page multimédia : titre, filtres, types, messages traduits
- [ ] Modal/player multimédia : messages d'erreur traduits
- [ ] Page archives : titre, catégories, boutons, messages traduits
- [ ] Page `/en-continu` : titre, compteurs, groupes de jours (Today/Yesterday) traduits
- [ ] Heure affichée en format 12h (PM/AM) quand locale = EN
- [ ] Fonctionnement des filtres multimédia inchangé
- [ ] Recherche archives inchangée

---

## SOUS-PROMPT I9 — Emplois, Appels d'offres, Personnalités, Gouvernement

**Session indépendante · Prérequis : I8 validé · Durée estimée : 1.5h**

**Objectif** : Traduire les pages emplois, appels d'offres, gouvernement et personnalités.

### I9.1 — `src-pages/Jobs.tsx` et `JobDetail.tsx`

```tsx
const { t, locale } = useI18n();
```

| Texte FR | Clé |
|---|---|
| `"Offres d'emploi"` | `t("jobs.title")` |
| `"Trouvez votre prochaine..."` | `t("jobs.subtitle")` |
| `"Toutes"` | `t("jobs.filters.all")` |
| `"Secteur"` | `t("jobs.filters.sector")` |
| `"Type"` | `t("jobs.filters.type")` |
| `"Lieu"` | `t("jobs.filters.location")` |
| Types CDI/CDD/Stage | `t("jobs.types.CDI")`, etc. |
| `"Postuler"` | `t("jobs.apply")` |
| `"Date limite"` | `t("jobs.deadline")` |
| `"Expérience"` | `t("jobs.experience")` |
| `"Salaire"` | `t("jobs.salary")` |
| `"Missions"` | `t("jobs.tasks")` |
| `"Profil recherché"` | `t("jobs.requirements")` |
| `"Avantages"` | `t("jobs.benefits")` |
| `"Aucune offre disponible..."` | `t("jobs.noJobs")` |
| `"Voir toutes les offres"` | `t("jobs.viewAll")` |

**Date limite** : formater avec la locale (en-GB ou fr-FR).

### I9.2 — `src-pages/Tenders.tsx` et `TenderDetail.tsx`

| Texte FR | Clé |
|---|---|
| `"Appels d'offres"` | `t("tenders.title")` |
| `"Marchés publics..."` | `t("tenders.subtitle")` |
| `"Référence"` | `t("tenders.reference")` |
| `"Émetteur"` | `t("tenders.issuer")` |
| `"Date limite"` | `t("tenders.deadline")` |
| `"Montant estimé"` | `t("tenders.estimatedAmount")` |
| `"Secteur"` | `t("tenders.sector")` |
| `"Ouvert"` / `"Clôturé"` | `t("tenders.status.open")`, `t("tenders.status.closed")` |
| `"Aucun appel d'offres..."` | `t("tenders.noTenders")` |
| `"Télécharger le dossier"` | `t("tenders.downloadDocs")` |

### I9.3 — `src-pages/Government.tsx`

| Texte FR | Clé |
|---|---|
| `"Gouvernement du Cameroun"` | `t("government.title")` |
| `"Composition du gouvernement"` | `t("government.subtitle")` |
| `"membres"` | `t("government.members")` |
| `"Mandat"` | `t("government.mandate")` |
| `"Fonction"` | `t("government.function")` |
| `"Depuis"` | `t("government.since")` |
| `"Biographie"` | `t("government.biography")` |
| `"{n} articles"` | `t("government.articles", { n })` |

### I9.4 — `src-pages/Personalities.tsx` et `PersonalityDetail.tsx`

| Texte FR | Clé |
|---|---|
| `"Personnalités"` | `t("personalities.title")` |
| `"Les personnalités dans l'actualité"` | `t("personalities.subtitle")` |
| Catégories (Politique, Sports...) | `t("personalities.categories.politique")`, etc. |
| `"Voir le profil"` | `t("personalities.viewProfile")` |
| `"{n} articles"` | `t("personalities.articles", { n })` |
| `"Aucune personnalité..."` | `t("personalities.noPersonalities")` |

### Checklist validation I9

- [ ] Page emplois : titre, filtres, types de contrat traduits
- [ ] Détail emploi : sections (Missions, Profil, Avantages) traduites
- [ ] Page appels d'offres : colonnes et statuts traduits
- [ ] Page gouvernement : titre, labels traduits
- [ ] Page personnalités : titre, catégories, bouton profil traduits
- [ ] Dates de deadline formatées selon locale

---

## SOUS-PROMPT I10 — Pages institutionnelles, Recherche, Compte + Deploy final

**Session indépendante · Prérequis : I9 validé · Durée estimée : 1.5h**

**Objectif** : Finaliser toutes les pages restantes, tester l'ensemble, et déployer en production.

### I10.1 — `src-pages/Search.tsx`

```tsx
const { t } = useI18n();
```

| Texte FR | Clé |
|---|---|
| Placeholder input | `t("search.placeholder")` |
| `"{n} résultat(s) pour "{q}""` | `t("search.results", { n, q })` |
| `"Aucun résultat pour "{q}""` | `t("search.noResults", { q })` |
| `"Rechercher"` (bouton) | `t("search.searchBtn")` |
| `"Filtres"` | `t("search.filters")` |
| `"Trier par"` | `t("search.sortBy")` |
| `"Plus récents"` | `t("search.latest")` |
| `"Plus anciens"` | `t("search.oldest")` |

### I10.2 — `src-pages/Auth.tsx` (Connexion/Inscription)

```tsx
const { t } = useI18n();
```

| Texte FR | Clé |
|---|---|
| `"Connexion à votre compte"` | `t("auth.loginTitle")` |
| `"Adresse email"` | `t("auth.email")` |
| `"Mot de passe"` | `t("auth.password")` |
| `"Se souvenir de moi"` | `t("auth.rememberMe")` |
| `"Se connecter"` | `t("auth.loginBtn")` |
| `"Mot de passe oublié ?"` | `t("auth.forgotPassword")` |
| `"Pas encore de compte ?"` | `t("auth.noAccount")` |
| `"Créer un compte"` | `t("auth.createAccount")` |
| Message erreur login | `t("auth.loginError")` |

### I10.3 — `src-pages/UserAccount.tsx` et `src-pages/Favorites.tsx`

Utiliser `t("common.loading")`, `t("common.error")`, etc. pour les états de chargement et d'erreur. Les données du compte viennent de Strapi (rester en FR pour le contenu).

### I10.4 — Pages institutionnelles (`About`, `cgu`, `privacy`)

Les pages `About.tsx`, `InstitutionalInfo.tsx` contiennent du contenu éditorial. En V1 :
- Ajouter le bandeau "This page is available in French only." si `locale === "en"` (même pattern que les articles)
- Traduire uniquement les éléments d'interface (titre de page, boutons, navigation)

### I10.5 — `components/EmptyState.tsx`

Si ce composant contient des textes hardcodés :
```tsx
const { t } = useI18n();
// "Aucun article" → t("common.error") ou message contextuel
// "Chargement..." → t("common.loading")
```

### I10.6 — Ajouter les clés manquantes dans les dictionnaires

Après avoir traduit toutes les pages, relire les logs de développement pour trouver les clés manquantes (`[i18n] Missing translation key: ...`) et les ajouter dans `fr.json` et `en.json`.

### I10.7 — SEO : mise à jour des métadonnées

Pour les pages qui ont `generateMetadata`, ajouter la locale :

```tsx
// app/page.tsx (Home)
export async function generateMetadata(): Promise<Metadata> {
  const locale = await getLocale();
  const d      = await getDictionary(locale);
  return {
    title:       locale === "en"
      ? "Cameroon Tribune — Cameroon's National Daily"
      : "Cameroon Tribune — Le quotidien national du Cameroun",
    description: locale === "en"
      ? "Cameroon Tribune, Cameroon's national daily newspaper."
      : "Cameroon Tribune, le quotidien national d'information du Cameroun.",
  };
}
```

### I10.8 — Audit final avant déploiement

Vérifier chaque page en mode EN :
```bash
# Test avec curl en simulant le cookie
for path in "/" "/kiosque" "/newsletter" "/contact" "/archives" "/multimedia" "/en-continu" "/politique" "/recherche"; do
  CODE=$(curl -ks -o /dev/null -w '%{http_code}' \
    --cookie "ct-locale=en" \
    "https://srv1603650.hstgr.cloud:444$path")
  echo "$CODE $path"
done
```

Toutes les pages doivent retourner HTTP 200.

### I10.9 — Rebuild et déploiement final

```bash
# 1. Copier TOUS les fichiers modifiés depuis le local vers le VPS
BASE="c:/app/cameroun tribune/ct/next-journal-numerique"
REMOTE="root@srv1603650.hstgr.cloud:/opt/ct/next-journal-numerique-src"

# Infrastructure i18n
scp "$BASE/i18n/config.ts"          "$REMOTE/i18n/config.ts"
scp "$BASE/i18n/server.ts"          "$REMOTE/i18n/server.ts"
scp "$BASE/i18n/client.ts"          "$REMOTE/i18n/client.ts"
scp "$BASE/middleware.ts"           "$REMOTE/middleware.ts"
scp "$BASE/messages/fr.json"        "$REMOTE/messages/fr.json"
scp "$BASE/messages/en.json"        "$REMOTE/messages/en.json"

# Composants traduits
scp "$BASE/components/LanguageSwitcher.tsx" "$REMOTE/components/LanguageSwitcher.tsx"
scp "$BASE/components/Header.tsx"   "$REMOTE/components/Header.tsx"
scp "$BASE/components/Footer.tsx"   "$REMOTE/components/Footer.tsx"
scp "$BASE/components/DailyEditionWidget.tsx" "$REMOTE/components/DailyEditionWidget.tsx"

# Layouts
scp "$BASE/app/providers.tsx"       "$REMOTE/app/providers.tsx"
scp "$BASE/app/layout.tsx"          "$REMOTE/app/layout.tsx"

# Pages src-pages (toutes les pages modifiées)
for f in Home Article Rubrique Kiosque KiosqueArchives Newsletter Contact NotFound \
          Multimedia MultimediaDetail Archives ArchiveDetail EnContinu \
          Jobs JobDetail Tenders TenderDetail Government Personalities PersonalityDetail \
          Search Auth UserAccount Favorites InstitutionalInfo About; do
  [ -f "$BASE/src-pages/$f.tsx" ] && \
    scp "$BASE/src-pages/$f.tsx" "$REMOTE/src-pages/$f.tsx" && echo "✓ $f.tsx"
done

# Package.json avec next-intl
scp "$BASE/package.json"            "$REMOTE/package.json"
scp "$BASE/package-lock.json"       "$REMOTE/package-lock.json"

# 2. Rebuild
ssh root@srv1603650.hstgr.cloud "cd /opt/ct && docker build \
  -f /opt/ct/next-journal-numerique-src/Dockerfile -t next-journal-numerique:latest --no-cache \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_API_URL=https://srv1603650.hstgr.cloud:1337 \
  --build-arg NEXT_PUBLIC_ABONNEMENT_URL=https://srv1603650.hstgr.cloud \
  --build-arg NEXT_PUBLIC_CT_URL=https://srv1603650.hstgr.cloud:444 \
  --build-arg NEXT_PUBLIC_SPONSORED_ARTICLES_ENABLED=true \
  --build-arg NEXT_PUBLIC_BREAKING_WEBSOCKET_ENABLED=false \
  --build-arg NEXT_PUBLIC_BREAKING_LEGACY_ARTICLE_MERGE=false \
  /opt/ct/next-journal-numerique-src 2>&1 | tail -6"

# 3. Restart
ssh root@srv1603650.hstgr.cloud "cd /opt/ct && docker compose up -d next-journal-numerique --force-recreate 2>&1 | tail -3"
```

### Checklist globale de validation finale I10

#### Fonctionnement du switch

- [ ] Clic EN → toute l'interface passe en anglais instantanément (sans rechargement)
- [ ] Clic FR → retour en français instantané
- [ ] Cookie `ct-locale` créé et persisté (1 an)
- [ ] Rechargement de page → locale persistée (cookie relu par middleware)
- [ ] Fermeture/réouverture navigateur → locale persistée
- [ ] Nouveau visiteur → langue du navigateur respectée (Accept-Language)
- [ ] Nouveau visiteur sans préférence → français par défaut

#### Vérification page par page (mode EN)

- [ ] Accueil : header, footer, sections, badges traduits
- [ ] Article : métadonnées, paywall, partage traduits + bandeau "French only"
- [ ] Kiosque : titre, filtres, boutons traduits
- [ ] Newsletter : toutes les sections traduites, formulaire fonctionnel
- [ ] Contact : formulaire traduit, formulaire fonctionnel (POST fonctionne)
- [ ] Archives : titre, catégories, navigation traduites
- [ ] Multimédia : filtres, types, messages traduits
- [ ] En continu : titre, heure AM/PM, compteurs traduits
- [ ] Emplois : filtres, types de contrat traduits
- [ ] Appels d'offres : colonnes, statuts traduits
- [ ] Gouvernement : titre, labels traduits
- [ ] Personnalités : catégories, boutons traduits
- [ ] Recherche : placeholder, résultats traduits
- [ ] 404 : message traduit

#### SEO et accessibilité

- [ ] `<html lang="en">` quand locale = EN
- [ ] `aria-pressed` sur le bouton de langue actif
- [ ] Titres de page (`<title>`) adaptés selon la locale

#### Non-régression

- [ ] Hero rotatif fonctionne toujours
- [ ] Fil En continu se rafraîchit automatiquement
- [ ] Formulaire contact POST → message en DB Strapi
- [ ] Formulaire newsletter POST → abonné en DB Strapi
- [ ] Login/déconnexion fonctionne
- [ ] Kiosque PDF accessible
- [ ] Recherche retourne des résultats

---

## NOTES CRITIQUES POUR L'AGENT IA

### ⚠️ Points de vigilance

1. **`providers.tsx` doit devenir `async`** car il appelle `getLocale()` et `getDictionary()` (Server Component). Si `providers.tsx` est actuellement `"use client"`, il faut scinder en deux : un Server Component parent qui lit la locale, et un Client Component enfant (`"use client"`) qui gère le Context. L'architecture proposée dans I1.8 suit ce pattern.

2. **`next-intl` version** : utiliser la dernière version stable (`npm install next-intl@latest`). Les API changent entre versions majeures. Si Next.js 16 a des incompatibilités, se rabattre sur l'implémentation custom décrite dans I1 (sans next-intl).

3. **Import dynamique des messages** : `import(\`@/messages/${next}.json\`)` dans `i18n/client.ts` doit fonctionner avec le bundler Turbopack de Next.js 16. Si cela pose problème, pré-importer les deux dictionnaires et les stocker dans un objet : `const DICTS = { fr: frDict, en: enDict }`.

4. **`headers()` dans Next.js 16** retourne maintenant une Promise — `await headers()` est obligatoire (déjà géré dans `i18n/server.ts`).

5. **Hydration mismatch** : le serveur peut rendre la page en FR et le client la voir en EN (si cookie détecté après hydration). L'`I18nProvider` avec `useState(initialLocale)` évite ce problème car la locale initiale vient du serveur. S'il y a un mismatch, ajouter `suppressHydrationWarning` sur les éléments sensibles.

6. **Rubriques dynamiques Strapi** : les libellés viennent de Strapi en français. Ne pas essayer de les traduire côté client — utiliser uniquement le mapping statique du dictionnaire pour les rubriques connues (`rubrics.*`).

### Ordre d'exécution obligatoire

```
I1 → I2 → I3 → I4 → I5 → I6 → I7 → I8 → I9 → I10
```

Chaque sous-prompt est **indépendant** : il peut être exécuté dans une session séparée en reprenant uniquement son contexte. La seule dépendance est que l'infrastructure (I1) doit être déployée avant de modifier les composants (I2-I10).

---

*Prompt généré le 22 juin 2026 — Cameroon Tribune / SOPECAM*  
*Référence : `cahier-des-charges-i18n-next-journal-numerique.md`*
