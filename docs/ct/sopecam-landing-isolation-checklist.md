# Checklist isolation `/promote` — non-régression

> Généré lors du Prompt 2.4 — à re-exécuter à chaque PR touchant next-journal-numerique.

## Résultat du grep `/promote` (hors `app/promote/**` et documentation)

```
Commande : grep -r "/promote" ct/next-journal-numerique --include="*.ts" --include="*.tsx" \
           --exclude-dir="app/promote" --exclude-dir=".next"
```

| Fichier | Ligne | Contenu | Verdict |
|---|---|---|---|
| `lib/sopecam-offer/content.ts` | 2 | Commentaire JSDoc `Contenu statique — landing SOPECAM \`/promote\`.` | ✅ Commentaire doc — pas un lien navigable |

**Aucun lien entrant trouvé.**

---

## Fichiers vérifiés manuellement

| Fichier | Contient `/promote` ? | Verdict |
|---|---|---|
| `components/Header.tsx` | Non | ✅ |
| `components/Footer.tsx` | Non | ✅ |
| `src-pages/Home.tsx` | Non | ✅ |
| `lib/institutionalPages.tsx` | Non | ✅ |
| `lib/landing/landing-links.ts` | Non | ✅ |
| `app/sitemap.ts` | **Fichier inexistant** | ✅ Pas de sitemap — pas de risque d'indexation |
| `app/robots.ts` | **Fichier inexistant** | ✅ |

---

## Layout racine vs layout orphelin

| Élément | Statut | Détail |
|---|---|---|
| `app/layout.tsx` | ✅ Pas de Header/Footer injectés | Le layout racine injecte uniquement `<Providers>{children}</Providers>` — aucun composant de navigation global |
| `app/promote/layout.tsx` | ✅ Layout dédié orphelin | Enveloppe `<div className="min-h-screen bg-[#fafafa]">` — pas de Header, pas de Footer, pas de navigation |
| `metadata.robots` dans `app/promote/layout.tsx` | ✅ `index: false, follow: false` | Page explicitement exclue des moteurs de recherche |

---

## Politique d'accès

| Règle | Statut |
|---|---|
| Accès uniquement par URL directe | ✅ Aucun lien navigable depuis le site CT |
| Non référencée (SEO) | ✅ `robots: { index: false, follow: false }` |
| Non listée au sitemap | ✅ Pas de fichier `sitemap.ts` ; même s'il existait, aucune entrée `/promote` |
| Non référencée en navigation | ✅ Header, Footer, Home, landing-links — tous vérifiés propres |

---

## Commande de re-vérification rapide

```bash
# Depuis la racine du repo
grep -r "/promote" ct/next-journal-numerique/components ct/next-journal-numerique/src-pages ct/next-journal-numerique/lib \
  --include="*.ts" --include="*.tsx" -n
# Résultat attendu : zéro ligne (ou uniquement des commentaires JSDoc)
```

---

*Dernière vérification : Prompt 2.4 — résultat : **PASS** (0 lien entrant).*
