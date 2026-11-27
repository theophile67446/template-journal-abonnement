# Rapport de tests — Refonte multimédia

> **Date** : 2026-06-11  
> **Auteur** : QA — suite aux livrables PROMPT 2.1 → 6.2  
> **Statut** : ⏳ À exécuter — checklist vierge à remplir lors des tests manuels

---

## URLs de référence

| Environnement | Service | URL |
|---|---|---|
| **Local** | Admin (react-dashboard-journal-numerique) | `http://localhost:3001/admin/multimedia` |
| **Local** | Strapi (strapi-journal-numerique) | `http://localhost:1337` |
| **Local** | Front (next-journal-numerique) | `http://localhost:3000` |
| **Production** | Admin (react-dashboard-journal-numerique) | `https://srv1603650.hstgr.cloud:446/admin/multimedia` |
| **Production** | Strapi (strapi-journal-numerique) | `https://srv1603650.hstgr.cloud:1338` |
| **Production** | Front (next-journal-numerique) | `https://srv1603650.hstgr.cloud:445` |

---

## Prérequis avant tests

- [ ] `strapi-journal-numerique` (Strapi) démarré et accessible
- [ ] `react-dashboard-journal-numerique` démarré sur port 3001
- [ ] Session admin active (connexion sur `/admin`)
- [ ] Au moins 2 images présentes dans la médiathèque Strapi

---

## 1. Tests globaux (une seule fois)

| Test | Résultat | Notes |
|---|---|---|
| Page `/admin/multimedia` s'affiche sans erreur | [ ] | |
| Onglets de type (Tous / Vidéo / Podcast / ...) fonctionnels avec compteurs | [ ] | |
| Bascule vue grille ↔ vue liste | [ ] | |
| Recherche filtre les résultats en temps réel | [ ] | |
| Pagination (si > 24 items) : Précédent/Suivant | [ ] | |
| Aucune erreur TypeScript en console navigateur | [ ] | |

---

## 2. Tests par type de média

### Légende
- ✅ Passé
- ❌ Échec (noter le message d'erreur exact)
- ➖ Non applicable
- [ ] Non testé

---

### 2.1 Vidéo (`type = "video"`)

**URL création** : `/admin/multimedia/nouveau`  
**URL front** : `https://srv1603650.hstgr.cloud:445/multimedia?id={documentId}`

| Test | Résultat | Notes / Erreur |
|---|---|---|
| `MediaTypeSelector` : type "Vidéo" sélectionnable | [ ] | |
| Formulaire `VideoForm` s'affiche après sélection | [ ] | |
| Champ Titre obligatoire — bloque la sauvegarde si vide | [ ] | |
| URL YouTube (`watch?v=`) → iframe preview affiché | [ ] | |
| URL Vimeo → iframe preview affiché | [ ] | |
| URL non reconnue → message d'avertissement ambre | [ ] | |
| Description (textarea) sauvegardée | [ ] | |
| Tags via `TagInput` — ajout + suppression | [ ] | |
| Switch `isFeatured` — toggle ON/OFF visuellement | [ ] | |
| Switch `isPremium` — toggle ON/OFF visuellement | [ ] | |
| Switch `isActive` (sidebar Publier) | [ ] | |
| Vignette via **Galerie** (modale s'ouvre, image sélectionnée, preview 16:9) | [ ] | |
| Vignette via **Import** (upload fichier, preview 16:9) | [ ] | |
| Bouton "Supprimer la vignette" efface le preview | [ ] | |
| Métadonnées : Durée, Date, Source, Catégorie sauvegardées | [ ] | |
| **Sauvegarde POST** → redirect vers liste + item visible | [ ] | |
| Retour sur item → **type verrouillé** (MediaTypeSelector grisé) | [ ] | |
| **Sauvegarde PUT** (modification) → données mises à jour | [ ] | |
| Lien "Voir sur le site" (`ExternalLink`) → ouvre le bon URL | [ ] | URL : `/multimedia?id=xxx` |
| **Suppression** : modale styled (pas `confirm()`) apparaît | [ ] | |
| Suppression confirmée → item retiré de la liste | [ ] | |

---

### 2.2 Podcast (`type = "podcast"`)

**URL front** : `https://srv1603650.hstgr.cloud:445/multimedia?id={documentId}`

| Test | Résultat | Notes / Erreur |
|---|---|---|
| `MediaTypeSelector` : type "Podcast" sélectionnable | [ ] | |
| Formulaire `PodcastForm` s'affiche | [ ] | |
| Numéro d'épisode (input number) sauvegardé dans `category` | [ ] | Vérifier `"Ep. 3"` dans Strapi |
| Saison sauvegardée dans `category` | [ ] | Vérifier `"Ep. 3 — Saison 2"` |
| URL audio SoundCloud → indicateur vert "Format reconnu" | [ ] | |
| URL audio inconnue → indicateur ambre | [ ] | |
| Cover via **Galerie** — preview **carré** (1:1, pas 16:9) | [ ] | |
| Cover via **Import** — preview carré | [ ] | |
| Durée au format `hh:mm:ss` sauvegardée | [ ] | |
| Switch `isFeatured` / `isPremium` | [ ] | |
| Tags `TagInput` | [ ] | |
| **Sauvegarde POST** réussie | [ ] | |
| **Type verrouillé** en mode édition | [ ] | |

---

### 2.3 Galerie (`type = "gallery"`)

**URL front** : `https://srv1603650.hstgr.cloud:445/multimedia?id={documentId}`

| Test | Résultat | Notes / Erreur |
|---|---|---|
| `MediaTypeSelector` : type "Galerie" sélectionnable | [ ] | |
| Formulaire `GalleryForm` s'affiche avec bannière fallback ambre | [ ] | |
| Bannière fallback présente et lisible | [ ] | |
| Ajout d'images via **Galerie** — grille 3 colonnes | [ ] | |
| Ajout d'images via **Import** | [ ] | |
| Dédupliquation : même image ne s'ajoute pas deux fois | [ ] | |
| Badge "Vignette" sur la 1ère image, "#2", "#3"... sur les suivantes | [ ] | |
| Légende par image — input inline fonctionnel | [ ] | |
| Boutons ↑/↓ pour réordonner | [ ] | |
| Bouton ✕ rouge au hover → supprime l'image | [ ] | |
| Cellule `+` en fin de grille → ouvre galerie/import | [ ] | |
| **Sauvegarde bloquée** si 0 image (message d'erreur) | [ ] | |
| `thumbnailMedia` = 1ère image (vérifier dans Strapi) | [ ] | |
| `tags` contient `__gallery__[...]` (vérifier dans Strapi) | [ ] | |
| **Sauvegarde POST** réussie avec ≥ 1 image | [ ] | |

---

### 2.4 Infographie (`type = "infographic"`)

**URL front** : `https://srv1603650.hstgr.cloud:445/multimedia?id={documentId}`

| Test | Résultat | Notes / Erreur |
|---|---|---|
| `MediaTypeSelector` : type "Infographie" sélectionnable | [ ] | |
| Formulaire `InfographicForm` s'affiche | [ ] | |
| Zone image vide : grande zone de drop avec hover violet | [ ] | |
| Upload via **Galerie** — preview pleine largeur (ratio libre, pas 16:9) | [ ] | |
| Upload via **Import** — preview `object-contain` (image pas croppée) | [ ] | |
| Note PDF violet visible sous le preview | [ ] | |
| Bouton "Changer" visible après upload | [ ] | |
| Bouton "Retirer" (header) efface le preview | [ ] | |
| Image haute (portrait) non croppée dans le preview | [ ] | |
| Auteur/Source obligatoire dans Métadonnées — sauvegardé | [ ] | |
| **Sauvegarde POST** réussie | [ ] | |

---

### 2.5 Live (`type = "live"`)

**URL front** : `https://srv1603650.hstgr.cloud:445/multimedia?id={documentId}`

| Test | Résultat | Notes / Erreur |
|---|---|---|
| `MediaTypeSelector` : type "Live" sélectionnable | [ ] | |
| Formulaire `LiveForm` s'affiche | [ ] | |
| Sélecteur 3 statuts : À venir (ambre) / En direct (rouge) / Terminé (gris) | [ ] | |
| Statut "En direct" → badge `● LIVE` rouge pulsant dans le titre | [ ] | |
| Statut "En direct" → point rouge pulsant dans le sélecteur sidebar | [ ] | |
| URL YouTube Live → preview iframe | [ ] | |
| URL inconnue → message ambre | [ ] | |
| URL replay (optionnel) — si statut "Terminé" + replay → `mediaUrl` = replay | [ ] | |
| Date + Heure diffusion sauvegardées (ISO datetime dans Strapi) | [ ] | |
| Note fallback statut dans sidebar (catégorie = `__status__live`) | [ ] | |
| `isActive: true` forcé dans tous les cas | [ ] | Vérifier dans Strapi |
| Vignette 16:9 | [ ] | |
| **Sauvegarde POST** réussie | [ ] | |
| **Statut en liste** : badge Live/À venir/Terminé visible + `StatusBadge` Actif | [ ] | |

---

## 3. Tests UI globaux liste

| Test | Résultat | Notes |
|---|---|---|
| Badge `StatusBadge` vert "Actif" visible en bas de carte (vue grille) | [ ] | |
| Badge `StatusBadge` gris "Inactif" si `isActive = false` | [ ] | |
| Overlay "Inactif" sur la vignette si `isActive = false` | [ ] | |
| Badge `LiveBadge` rouge pulsant `● LIVE` visible en grille et liste | [ ] | |
| Lien `ExternalLink` en vue liste → ouvre `/multimedia?id=xxx` | [ ] | URL prod : `https://srv1603650.hstgr.cloud:445/multimedia?id=xxx` |
| Modale suppression styled — bouton spinner pendant delete | [ ] | |
| Onglet type filtré + compteur mis à jour après suppression | [ ] | |

---

## 4. Erreurs connues et non-bloquantes

| # | Description | Fichier concerné | Priorité |
|---|---|---|---|
| 1 | Galerie : images stockées dans `tags` (fallback) — pas dans `galleryImages` | `GalleryForm.tsx`, `schema.json` | Migration Strapi requise |
| 2 | Podcast : épisode/saison encodé dans `category` | `PodcastForm.tsx`, `schema.json` | Migration optionnelle |
| 3 | Live : statut encodé dans `category` avec préfixe `__status__` | `LiveForm.tsx`, `schema.json` | Migration optionnelle |
| 4 | Lien "Voir sur le site" pointe vers `/multimedia?id=xxx` — pas de page détail | `next-journal-numerique/app/` — routes manquantes | Créer routes next-journal-numerique |

---

## 5. Commandes de déploiement (production)

```bash
# Sur le VPS après merge
cd /tmp/react-dashboard-journal-numerique
git pull
docker build \
  --build-arg NEXT_PUBLIC_STRAPI_URL=https://srv1603650.hstgr.cloud:1338 \
  -t ghcr.io/theophile67446/react-dashboard-journal-numerique:latest .
docker compose up -d react-dashboard-journal-numerique
```

**Vérification post-deploy** :
```bash
curl -I -k https://srv1603650.hstgr.cloud:446/admin/multimedia
# Attendu : HTTP 200 (ou 307 redirect vers /admin/connexion)
```

---

## 6. Résumé final

| Phase | Livrables | Build | Tests manuels |
|---|---|---|---|
| 1 — Audit | `multimedia-field-mapping.md`, `multimedia-form-spec.md` | ➖ | ➖ |
| 2 — Architecture | `MediaTypeSelector.tsx` | ✅ | [ ] |
| 3 — Formulaires | `VideoForm`, `PodcastForm`, `GalleryForm`, `InfographicForm`, `LiveForm` | ✅ | [ ] |
| 4 — Intégration | `MultimediaForm.tsx` (orchestrateur), `MultimediaClient.tsx`, pages | ✅ | [ ] |
| 5 — Sync front | `lib/frontUrls.ts`, badges statut | ✅ | [ ] |
| 6 — Cleanup | 41 `.bak` supprimés, build propre | ✅ | ✅ |
