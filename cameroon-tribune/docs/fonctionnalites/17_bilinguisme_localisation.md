# Fonctionnalité : Bilinguisme & Localisation (FR/EN Switcher)

### 1. Identification
* **Nom** : Système de Bilinguisme Intégral (FR/EN)
* **Rôle principal** : Inclusion linguistique nationale.
* **Objectif** : Garantir l'égalité d'accès à l'information pour les citoyens francophones et anglophones, conformément à la Constitution.

### 2. Description complète
Le système de bilinguisme est un sélecteur de langue présent dans le Top Header. Il permet de passer instantanément de l'interface en Français à l'interface en Anglais. Pour le média d'État, c'est une fonctionnalité régalienne et symbolique.

### 3. Mode de fonctionnement
* **Étape 1** : L'utilisateur clique sur le bouton "EN" dans le Header.
* **Étape 2** : Le site change l'état global de la langue (`i18next` ou state React).
* **Étape 3** : Les libellés d'interface (Header, Footer, Filtres) sont traduits.
* **Étape 4** : Le site tente de charger la version correspondante de l'article (si disponible).
* **Logique interne** : Service de traduction asynchrone pour les UI tokens.

### 4. Interactions avec les autres composantes
* **Header** : Point d'accès universel au sélecteur.
* **Moteur de recherche** : La recherche doit être capable de fournir des résultats dans les deux langues.

### 5. Parcours utilisateur
* **Accès** : Top Bar du Header.
* **Actions** : Cliquer sur FR ou EN.
* **Résultat** : Un site 100% bilingue.

### 6. Structure technique et logique
* **Front-end** : État `language`, utilisation de fichiers JSON de traduction (`locales`).
* **Données** : Accès au contenu bilingue (`content_fr`, `content_en`).

### 7. Observations et recommandations
* **Points forts** : Immense valeur d'inclusion nationale.
* **Limites** : Tous les articles ne sont pas systématiquement traduits (volume).
* **Amélioration** : Ajouter une traduction automatique par IA pour les brèves urgentes, en attendant la validation par un traducteur humain.

### 8. Synthèse opérationnelle
L'incarnation numérique de l'unité nationale du Cameroun, offrant une voix unique à deux cultures linguistiques.
