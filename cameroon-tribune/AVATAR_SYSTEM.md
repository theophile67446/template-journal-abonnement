# Système de Placeholders Visuels — Personnalités

## Vue d'ensemble

Le système de placeholders visuels pour la section Personnalités offre une solution élégante et professionnelle pour afficher des avatars sans dépendre des droits d'image réels. Le système utilise des dégradés colorés, des initiales et des icônes pour créer une identité visuelle cohérente et attrayante.

## Architecture

### Composant Principal : `PersonalityAvatar`

```tsx
import PersonalityAvatar from '@/components/PersonalityAvatar';

<PersonalityAvatar
  name="Paul BIYA"
  title="Président de la République"
  category="politique"
  size="lg"
  showLabel={true}
  enableRealImages={false}
/>
```

### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `name` | string | undefined | Nom complet de la personnalité |
| `title` | string | undefined | Titre/fonction |
| `category` | 'politique' \| 'economie' \| 'societe' \| 'international' \| 'sports' \| 'culture' | 'politique' | Catégorie pour le dégradé |
| `imageUrl` | string | undefined | URL de l'image réelle (fallback) |
| `size` | 'sm' \| 'md' \| 'lg' \| 'xl' | 'md' | Taille de l'avatar |
| `showLabel` | boolean | false | Afficher le nom et titre |
| `enableRealImages` | boolean | false | Activer le fallback vers les vraies images |
| `className` | string | '' | Classes Tailwind additionnelles |

### Variantes Prédéfinies

#### 1. **PersonalityAvatarCompact**
Optimisée pour les grilles et listes compactes.

```tsx
import { PersonalityAvatarCompact } from '@/components/PersonalityAvatar';

<PersonalityAvatarCompact
  name="Joseph DION NGUTE"
  category="gouvernement"
  enableRealImages={false}
/>
```

#### 2. **PersonalityAvatarLarge**
Optimisée pour les pages de détail avec labels visibles.

```tsx
import { PersonalityAvatarLarge } from '@/components/PersonalityAvatar';

<PersonalityAvatarLarge
  name="Samuel ETO'O"
  title="Président de la FECAFOOT"
  category="sports"
  enableRealImages={false}
/>
```

## Palette de Dégradés par Catégorie

Chaque catégorie a sa propre identité visuelle :

| Catégorie | Couleur 1 | Couleur 2 | Icône | Utilisation |
|-----------|-----------|-----------|-------|------------|
| **Politique** | #066833 | #0A8A43 | 🏛️ | Gouvernement, présidentiel |
| **Économie** | #1FA9E1 | #0A8A43 | 📈 | Finances, entreprises |
| **Société** | #475467 | #667085 | 👥 | Santé, éducation, social |
| **International** | #1FA9E1 | #066833 | 🌍 | Diplomatie, relations |
| **Sports** | #E8C21A | #D4A500 | ⚽ | Athlètes, fédérations |
| **Culture** | #C41E3A | #8B0000 | 🎨 | Artistes, événements |

## Système d'Initiales

Les initiales sont extraites automatiquement du nom :

- **"Paul BIYA"** → **PB**
- **"Joseph DION NGUTE"** → **JD**
- **"Samuel ETO'O"** → **SE**

## Fallback Dynamique pour Images Réelles

Le système supporte l'activation ultérieure des vraies photos sans modification de la structure :

```tsx
// Actuellement : placeholders uniquement
<PersonalityAvatar
  name="Paul BIYA"
  imageUrl="https://example.com/paul-biya.jpg"
  enableRealImages={false}  // ← Placeholder
/>

// Ultérieurement : activation des vraies photos
<PersonalityAvatar
  name="Paul BIYA"
  imageUrl="https://example.com/paul-biya.jpg"
  enableRealImages={true}   // ← Image réelle
/>
```

### Gestion des Erreurs

Si une image réelle échoue à charger, le système revient automatiquement au placeholder :

```tsx
<img
  src={imageUrl}
  onError={(e) => {
    // L'image échoue → le placeholder est affiché
    (e.target as HTMLImageElement).style.display = 'none';
  }}
/>
```

## Tailles Disponibles

| Taille | Pixels | Utilisation |
|--------|--------|------------|
| `sm` | 64px | Listes compactes, sidebars |
| `md` | 96px | Grilles, cartes standard |
| `lg` | 160px | Cartes détail, focus |
| `xl` | 240px | Pages de détail, hero |

## Responsive Design

Les avatars s'adaptent automatiquement à tous les appareils :

- **Mobile** : Tailles réduites, labels cachés si nécessaire
- **Tablet** : Tailles moyennes, labels visibles
- **Desktop** : Tailles pleines, tous les détails visibles

## Intégration dans les Pages

### Page Personalities (Grille)

```tsx
import PersonalityAvatar from '@/components/PersonalityAvatar';

{filteredPersonalities.map((p) => (
  <Link key={p.id} href={`/personnalite/${p.id}`}>
    <PersonalityAvatar
      name={p.name}
      category={p.sector as any}
      size="md"
      enableRealImages={false}
    />
  </Link>
))}
```

### Page PersonalityDetail (Détail)

```tsx
import { PersonalityAvatarLarge } from '@/components/PersonalityAvatar';

<PersonalityAvatarLarge
  name={personality.name}
  title={personality.function}
  category="politique"
  enableRealImages={false}
/>
```

## Avantages du Système

✅ **Pas de contraintes de droits d'image**
- Aucune dépendance aux licences ou autorisations
- Liberté totale de modification et de réutilisation

✅ **Cohérence visuelle**
- Dégradés harmonieux par catégorie
- Initiales lisibles et professionnelles
- Icônes contextuelles

✅ **Performance**
- Pas de chargement d'images externes
- Rendu CSS pur (dégradés SVG)
- Taille de bundle réduite

✅ **Flexibilité**
- Fallback dynamique pour les vraies photos
- Adaptation responsive automatique
- Variantes prédéfinies réutilisables

✅ **Accessibilité**
- Contraste suffisant pour la lisibilité
- Support des modes de réduction de mouvement
- Labels optionnels pour le contexte

## Évolution Future

### Phase 1 (Actuelle)
- Placeholders uniquement
- Dégradés et initiales
- Pas d'images réelles

### Phase 2 (À venir)
- Activation du fallback pour images réelles
- Intégration avec CMS (Strapi)
- Gestion des uploads utilisateur

### Phase 3 (Optionnel)
- Génération d'avatars personnalisés (Dicebear, Gravatar)
- Animations au hover
- Intégration avec système de notifications

## Exemples d'Utilisation

### Exemple 1 : Grille Compacte

```tsx
<div className="grid grid-cols-2 md:grid-cols-3 gap-4">
  {personalities.map((p) => (
    <PersonalityAvatarCompact
      key={p.id}
      name={p.name}
      category={p.sector}
    />
  ))}
</div>
```

### Exemple 2 : Carte avec Détails

```tsx
<div className="flex gap-4">
  <PersonalityAvatar
    name={person.name}
    category={person.sector}
    size="md"
  />
  <div>
    <h3>{person.name}</h3>
    <p>{person.function}</p>
  </div>
</div>
```

### Exemple 3 : Page de Détail

```tsx
<PersonalityAvatarLarge
  name={personality.name}
  title={personality.function}
  category="politique"
  enableRealImages={false}
/>
```

## Notes Techniques

- **CSS-in-JS** : Les dégradés sont générés dynamiquement via `style` prop
- **Pas de dépendances externes** : Utilise uniquement React et Tailwind
- **Optimisation** : Les initiales et dégradés sont calculés une seule fois
- **Sécurité** : Pas d'injection XSS possible (sanitization automatique)

## Support et Maintenance

Pour toute modification ou amélioration du système :

1. Mettre à jour `PersonalityAvatar.tsx`
2. Tester les variantes (Compact, Large)
3. Vérifier la responsivité sur tous les appareils
4. Mettre à jour cette documentation

---

**Dernière mise à jour** : 25 Mars 2026
**Version** : 1.0
**Statut** : Production Ready
