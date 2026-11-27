**Cahier des charges fonctionnel et technique**

**Plateforme de gestion des abonnements numériques - Cameroon Tribune**

**Version :** 1.0  
**Statut :** Document de cadrage fonctionnel  
**Destinataires :** Équipe de développement, chef de projet, product owner, équipe métier  
**Client :** Cameroon Tribune

**1\. Présentation du projet**

**1.1 Contexte**

Cameroon Tribune souhaite mettre en place une plateforme numérique permettant de gérer la publication, la distribution et la consultation sécurisée de ses éditions numériques au format PDF, dans le cadre d'un système d'abonnement payant.

L'objectif est de remplacer ou d'optimiser les processus manuels actuels par une solution centralisée, sécurisée et évolutive, capable de supporter à moyen terme plusieurs titres de presse et plusieurs typologies d'abonnés.

**1.2 Finalité du projet**

La solution doit permettre :

- la gestion centralisée des éditions numériques ;
- la gestion des abonnés et de leurs droits d'accès ;
- la distribution sécurisée des journaux PDF ;
- la consultation des éditions via un kiosque numérique moderne ;
- le suivi commercial des abonnements, paiements et renouvellements ;
- la mise en place de mécanismes de sécurité limitant les abus de partage de comptes.

**1.3 Vision produit**

La plateforme doit être conçue non comme un simple espace de téléchargement, mais comme :

- un **kiosque numérique institutionnel** ;
- un **outil de monétisation du contenu éditorial** ;
- une **plateforme d'abonnement scalable** ;
- un socle technique pouvant évoluer vers des paiements en ligne, une application mobile, des statistiques avancées et des protections renforcées contre le piratage.

**2\. Objectifs du projet**

**2.1 Objectifs métiers**

Le projet vise à :

- digitaliser la distribution des journaux ;
- centraliser la gestion des abonnés et des abonnements ;
- sécuriser l'accès aux contenus numériques ;
- améliorer l'expérience de lecture des abonnés ;
- renforcer la capacité de pilotage commercial et éditorial ;
- préparer l'extension à d'autres journaux ou publications.

**2.2 Objectifs opérationnels**

La plateforme devra permettre :

- l'ajout simple et rapide d'une édition PDF ;
- la restriction d'accès selon la validité de l'abonnement ;
- la consultation des archives selon les droits de l'abonné ;
- l'envoi d'emails automatiques ou ciblés ;
- la gestion des expirations et renouvellements ;
- la traçabilité des actions sensibles.

**3\. Périmètre du projet**

**3.1 Périmètre fonctionnel**

Le projet couvre deux grands espaces :

**A. Back-office d'administration**

Espace destiné aux équipes internes pour gérer :

- les éditions ;
- les types d'éditions ;
- les abonnés ;
- les abonnements ;
- les accès ;
- les notifications ;
- les campagnes ;
- les statistiques ;
- les rôles administrateurs ;
- les logs.

**B. Front-office abonné**

Espace destiné aux abonnés pour :

- se connecter ;
- consulter leur tableau de bord ;
- accéder au kiosque numérique ;
- lire les PDF ;
- gérer leur profil ;
- consulter leur historique d'abonnements et de paiements ;
- télécharger leurs factures si activé.

**3.2 Hors périmètre initial recommandé**

Sauf décision contraire du client, les éléments suivants peuvent être prévus en phase ultérieure :

- paiement en ligne Mobile Money ;
- paiement par carte bancaire ;
- application mobile native ;
- DRM avancé ;
- lecture hors ligne ;
- notifications push mobiles ;
- moteur avancé de recommandation.

**4\. Parties prenantes et profils utilisateurs**

**4.1 Utilisateurs d'administration**

**Super Admin**

Dispose de tous les droits sur la plateforme :

- configuration globale ;
- gestion des rôles ;
- gestion des abonnés ;
- gestion des éditions ;
- gestion des blocages ;
- accès aux statistiques ;
- supervision des logs.

**Éditeur**

Intervient sur la gestion éditoriale :

- ajout d'éditions ;
- modification des métadonnées ;
- gestion des archives ;
- aperçu des publications.

**Support client**

Intervient sur la relation abonné :

- création et modification des abonnés ;
- réinitialisation de mot de passe ;
- déblocage de comptes ;
- assistance sur les accès.

**Marketing**

Intervient sur la communication :

- segmentation des abonnés ;
- campagnes emailing ;
- suivi des ouvertures ;
- ciblage promotionnel.

**4.2 Utilisateurs finaux**

**Abonné personnel**

Lecteur individuel disposant d'un abonnement à un ou plusieurs titres.

**Abonné institutionnel / entreprise / organisation**

Compte lié à une structure pouvant disposer de règles spécifiques de gestion ou d'accès.

**Abonné VIP ou catégorie spéciale**

Profil bénéficiant de droits particuliers ou d'un traitement différencié.

**5\. Architecture fonctionnelle**

La solution est structurée en modules métier.

**5.1 Module A - Gestion éditoriale**

**Objectif**

Permettre l'ajout, l'organisation, l'archivage et la mise à disposition des éditions numériques.

**Fonctionnalités attendues**

- création d'une nouvelle édition ;
- génération automatique du titre selon une nomenclature configurable ;
- saisie ou préremplissage de la date de publication ;
- sélection du type d'édition ;
- upload d'un fichier PDF ;
- génération automatique d'une preview ou "Une" ;
- ajout d'éditions rétroactives ;
- import multiple de plusieurs fichiers PDF ;
- consultation et gestion des archives ;
- filtrage des éditions par type, date, statut ou période.

**Nomenclatures prévues**

Le système devra permettre une nomenclature automatique configurable, par exemple :

- Cameroon Tribune - JJ/MM/AAAA
- CT_YYYYMMDD

**Champs principaux d'une édition**

- titre ;
- date de publication ;
- type d'édition ;
- fichier PDF ;
- image de couverture / preview ;
- résumé / description ;
- mots-clés ;
- catégorie éditoriale ;
- statut de publication ;
- date de création ;
- auteur / administrateur ayant créé l'édition.

**Règles métier**

- une seule édition est autorisée par combinaison type d'édition + date de publication ;
- le système doit empêcher la duplication et afficher un message d'erreur explicite ;
- les éditions rétroactives doivent être autorisées ;
- les archives doivent rester accessibles selon les droits de l'abonné.

**5.2 Module B - Gestion des types d'éditions**

**Objectif**

Permettre la création et l'organisation dynamique des différents journaux ou variantes éditoriales.

**Fonctionnalités attendues**

- création d'un type d'édition ;
- modification d'un type existant ;
- activation / désactivation d'un type ;
- filtre dédié par type dans l'administration ;
- accès rapide à l'ajout d'une édition à partir d'un type.

**Exemples de types initiaux**

- Cameroon Tribune ;
- Nyanga ;
- autres types à créer dynamiquement.

**Données d'un type d'édition**

- libellé ;
- code court ;
- description ;
- statut actif / inactif ;
- ordre d'affichage ;
- règles d'accès éventuelles.

**5.3 Module C - Gestion des abonnés**

**Objectif**

Permettre l'enregistrement, la gestion et la segmentation des abonnés.

**Fonctionnalités attendues**

- création manuelle d'un abonné ;
- modification d'un abonné ;
- suspension / réactivation d'un compte ;
- import massif via CSV ou Excel ;
- mapping intelligent des colonnes lors de l'import ;
- recherche multicritère ;
- tri et filtrage ;
- actions groupées.

**Données d'un abonné**

- nom complet ;
- email ;
- téléphone ;
- catégorie d'abonné ;
- statut du compte ;
- informations complémentaires ;
- historique des abonnements ;
- historique des paiements ;
- historique des connexions ;
- appareils associés.

**Catégories d'abonnés prévues**

- Particulier
- Entreprise
- Administration
- Organisation_internationale
- Universite
- Media
- Personnel
- Diaspora
- Vip ou catégories personnalisées si besoin.

**Règles métier**

- l'email doit être unique par compte utilisateur ;
- un abonné peut avoir plusieurs abonnements successifs dans le temps ;
- un compte suspendu ne doit plus pouvoir accéder au kiosque ;
- l'historique des modifications d'un abonné doit être traçable.

**5.4 Module D - Gestion des abonnements**

**Objectif**

Permettre la gestion des offres, des périodes de validité, du statut des abonnements et des renouvellements.

**Fonctionnalités attendues**

- création et configuration des offres d'abonnement ;
- attribution d'un abonnement à un abonné ;
- calcul de la période de validité ;
- gestion du statut ;
- renouvellement manuel ;
- renouvellement futur automatisé ;
- visualisation de l'historique des abonnements.

**Offres initiales**

- 6 mois : 26 250 FCFA ;
- 12 mois : 52 500 FCFA.

**Données d'un abonnement**

- abonné ;
- offre ;
- type d'accès ;
- date de début ;
- date de fin ;
- statut ;
- montant ;
- mode de souscription ;
- date de renouvellement ;
- commentaire interne ;
- historique des changements.

**Statuts à gérer**

- actif ;
- expiré ;
- suspendu ;
- en attente si nécessaire.

**Règles métier**

- le statut doit pouvoir être calculé automatiquement à partir des dates ;
- à expiration, le statut passe automatiquement à "expiré" ;
- l'accès aux éditions est immédiatement restreint en cas d'expiration ou de suspension ;
- le système doit permettre des notifications avant expiration à J-7, J-3 et J-1 ;
- le renouvellement peut générer un nouvel enregistrement d'abonnement ou prolonger l'abonnement existant selon la stratégie retenue.

**5.5 Module E - Contrôle d'accès et sécurité**

**Objectif**

Garantir que l'accès au contenu numérique soit strictement conforme aux droits de l'utilisateur.

**Principes de contrôle d'accès**

L'accès doit être conditionné par :

- la validité de l'abonnement ;
- le type d'abonnement ;
- le type d'édition ;
- la catégorie de l'abonné si nécessaire ;
- la période autorisée.

**Fonctionnalités attendues**

- blocage automatique en cas d'abonnement expiré ;
- blocage automatique en cas de dépassement du nombre d'appareils ;
- déblocage manuel par un administrateur ;
- gestion de la liste des appareils ;
- journalisation des connexions ;
- invalidation des sessions actives.

**Gestion des appareils**

Le système doit permettre :

- la détection et l'enregistrement des appareils connectés ;
- l'affichage du nom ou type d'appareil ;
- l'affichage de l'adresse IP ;
- l'affichage d'une localisation approximative ;
- l'affichage de la date de dernière utilisation ;
- la suppression d'un appareil ;
- la déconnexion de tous les appareils.

**Règles de sécurité**

- maximum 3 appareils autorisés par compte ;
- en cas de dépassement, le compte est automatiquement bloqué ;
- le déblocage doit pouvoir être manuel depuis l'admin ;
- les accès aux PDF doivent être sécurisés par des liens temporaires ou tokens ;
- la désactivation du téléchargement doit être possible si retenue ;
- un watermark dynamique pourra être appliqué ultérieurement.

**5.6 Module F - Notifications, emailing et campagnes**

**Objectif**

Automatiser la communication avec les abonnés et offrir des outils de communication ciblée.

**Emails automatiques**

Le système doit pouvoir envoyer automatiquement :

- email de création de compte ;
- email contenant ou déclenchant la définition du mot de passe ;
- email de réinitialisation du mot de passe ;
- notification de nouvelle édition disponible ;
- rappel d'expiration d'abonnement ;
- confirmation de renouvellement.

**Emails manuels**

Le back-office doit permettre :

- l'envoi d'un email à un abonné spécifique ;
- l'envoi de masse ;
- le ciblage selon le type d'abonnement ;
- le ciblage selon la catégorie d'abonné ;
- le ciblage selon le statut ou la date d'expiration.

**Campagnes marketing**

Le système devra, dans une version avancée ou dès le MVP étendu, permettre :

- la création de campagnes ;
- la segmentation des destinataires ;
- l'historique des campagnes ;
- le suivi du taux d'ouverture.

**5.7 Module G - Tableau de bord et kiosque utilisateur**

**Objectif**

Offrir à l'abonné un espace moderne et simple pour accéder à ses contenus.

**Tableau de bord utilisateur**

Le tableau de bord doit afficher au minimum :

- le statut de l'abonnement ;
- la date d'expiration ;
- les dernières éditions disponibles ;
- des raccourcis vers le kiosque ;
- les éventuelles notifications importantes.

**Kiosque numérique**

Le kiosque doit permettre :

- l'affichage des éditions accessibles ;
- le tri par date ;
- le tri par type d'édition ;
- la recherche par mot-clé ;
- des filtres rapides :
  - aujourd'hui ;
  - cette semaine ;
  - archives.

**Règles d'affichage**

- l'utilisateur ne doit voir que les éditions auxquelles il a droit ;
- une édition hors période ou hors droit d'accès ne doit pas être consultable ;
- si une édition n'est pas accessible, le système peut afficher un message explicatif.

**5.8 Module H - Lecture des journaux**

**Objectif**

Permettre une consultation fluide et confortable des PDF.

**Fonctionnalités attendues**

- affichage intégré dans l'interface ;
- lecture fluide ;
- pagination ;
- zoom avant / arrière ;
- adaptation mobile ;
- chargement optimisé ;
- ouverture sécurisée.

**Contraintes**

- le lecteur doit être responsive ;
- l'accès direct non sécurisé au PDF doit être évité ;
- la solution doit permettre une bonne performance même avec des fichiers volumineux.

**5.9 Module I - Profil utilisateur**

**Fonctionnalités attendues**

- consultation des informations personnelles ;
- modification de certaines données personnelles ;
- mise à jour du mot de passe ;
- consultation de la liste des appareils ;
- déconnexion des appareils ;
- consultation des notifications ;
- accès à l'historique des abonnements et paiements.

**5.10 Module J - Paiements et facturation**

**Objectif**

Permettre le suivi financier lié aux abonnements et, à terme, intégrer le paiement en ligne.

**Fonctionnalités attendues**

- historique des abonnements ;
- historique des paiements ;
- génération automatique de facture PDF ;
- numéro unique de facture ;
- affichage des détails de la facture ;
- téléchargement de la facture dans l'espace abonné.

**Données d'une facture**

- numéro de facture ;
- abonné ;
- abonnement concerné ;
- période ;
- montant ;
- date d'émission ;
- statut ;
- fichier PDF associé.

**Évolutions possibles**

- intégration Mobile Money ;
- intégration carte bancaire ;
- renouvellement avec paiement immédiat ;
- synchronisation abonnement/paiement.

**5.11 Module K - Logs, audit et traçabilité**

**Objectif**

Assurer la traçabilité complète des actions sensibles.

**Logs administrateurs**

Doivent être enregistrés :

- création d'une édition ;
- modification d'une édition ;
- suppression d'une édition si autorisée ;
- création / modification / suppression d'un abonné ;
- changement de statut d'un abonnement ;
- envoi d'email ;
- déblocage d'un compte ;
- suppression d'un appareil.

**Logs utilisateurs**

Doivent être enregistrés :

- connexions ;
- échecs de connexion ;
- appareils utilisés ;
- consultations d'éditions ;
- tentatives suspectes ;
- réinitialisations de mot de passe.

**5.12 Module L - Rôles et permissions (RBAC)**

**Objectif**

Gérer finement les droits des administrateurs.

**Rôles prévus**

- Super Admin ;
- Éditeur ;
- Support client ;
- Marketing.

**Exemples de permissions**

- créer / modifier une édition ;
- supprimer une édition ;
- voir les abonnés ;
- exporter les abonnés ;
- envoyer une campagne ;
- voir les statistiques ;
- débloquer un compte ;
- gérer les rôles.

**5.13 Module M - Support utilisateur**

**Fonctionnalités attendues**

- formulaire de contact depuis l'espace abonné ;
- création d'une demande d'assistance ;
- historique des demandes ;
- réponse par l'administration ;
- statut d'une demande.

**5.14 Module N - Analytics et pilotage**

**Objectif**

Permettre le suivi de la performance éditoriale et commerciale.

**Indicateurs côté administration**

- nombre d'abonnés actifs ;
- nombre d'abonnements expirés ;
- taux de renouvellement ;
- éditions les plus consultées ;
- nombre de connexions ;
- taux d'ouverture des emails ;
- répartition par catégorie d'abonné ;
- activité sur une période donnée.

**Indicateurs côté utilisateur**

- dernières lectures ;
- historique de consultation ;
- dernières éditions ouvertes.

**6\. Règles métier transverses**

Les règles suivantes doivent être considérées comme structurantes.

**6.1 Règles sur les éditions**

- une seule édition par date et par type ;
- une édition peut être ajoutée rétroactivement ;
- une édition peut être enrichie de métadonnées ;
- une édition non publiée ne doit pas être visible en front.

**6.2 Règles sur les abonnements**

- l'accès dépend de la période de validité ;
- un abonnement expiré bloque immédiatement l'accès ;
- un abonnement suspendu bloque immédiatement l'accès ;
- des rappels d'expiration doivent être envoyés automatiquement.

**6.3 Règles sur les accès**

- l'utilisateur ne consulte que les contenus autorisés ;
- le nombre maximal d'appareils est de 3 ;
- au-delà, le compte est bloqué ;
- l'administrateur peut supprimer un appareil ou débloquer un compte.

**6.4 Règles sur la sécurité**

- les mots de passe doivent être sécurisés ;
- les accès PDF doivent être protégés ;
- les actions sensibles doivent être historisées ;
- les sessions doivent pouvoir être invalidées.

**7\. Exigences fonctionnelles détaillées**

**7.1 Authentification**

Le système doit permettre :

- connexion par email et mot de passe ;
- réinitialisation de mot de passe ;
- activation ou génération de mot de passe initial ;
- gestion des erreurs d'authentification ;
- blocage ou refus d'accès si compte suspendu ou expiré.

**7.2 Recherche et filtres**

Le système doit permettre des recherches et filtres avancés sur :

- les éditions ;
- les abonnés ;
- les abonnements ;
- les paiements ;
- les campagnes.

**7.3 Import de données**

Le système doit permettre :

- l'import de fichiers CSV / Excel pour les abonnés ;
- le mapping des colonnes ;
- la détection des doublons ;
- les rapports d'import ;
- l'import multiple de fichiers PDF pour les éditions.

**8\. Exigences non fonctionnelles**

**8.1 Performance**

- chargement rapide des pages principales ;
- affichage fluide du kiosque ;
- bonne performance de lecture des PDF ;
- capacité à gérer un volume croissant d'éditions et d'abonnés.

**8.2 Sécurité**

- authentification sécurisée ;
- stockage sécurisé des mots de passe ;
- contrôle d'accès strict ;
- protection des fichiers PDF ;
- journalisation des événements sensibles ;
- gestion des permissions administratives.

**8.3 Disponibilité**

- application accessible sur desktop, tablette et mobile ;
- forte disponibilité du front-office ;
- gestion fiable du stockage des fichiers.

**8.4 Maintenabilité**

- architecture modulaire ;
- séparation claire front / back ;
- code documenté ;
- possibilité d'évolution vers multi-journaux.

**8.5 Scalabilité**

- possibilité d'ajouter de nouveaux types d'éditions ;
- possibilité d'augmenter le nombre d'abonnés ;
- possibilité d'ajouter des modules de paiement et mobile ultérieurement.

**9\. Architecture technique recommandée**

**9.1 Backend**

**Strapi** comme CMS headless pour :

- la gestion des contenus ;
- la gestion des utilisateurs et abonnements ;
- les APIs sécurisées ;
- le back-office.

**9.2 Frontend**

**Next.js** pour :

- l'interface abonné ;
- le tableau de bord ;
- le kiosque ;
- la liseuse.

**Tailwind CSS** pour :

- l'interface moderne ;
- la rapidité de développement ;
- la cohérence visuelle.

**9.3 Infrastructure**

- **Vercel** pour l'hébergement du front ;
- **Google Cloud** pour le backend et le stockage ;
- **Google Cloud Storage** pour les PDF et assets ;
- service d'envoi d'emails transactionnels ;
- service planifié pour gestion des expirations et notifications.

**9.4 Principe d'intégration**

Architecture recommandée :

- Frontend Next.js consommant une API Strapi sécurisée ;
- stockage des PDF hors application ;
- accès aux fichiers via URL temporaires ou mécanisme sécurisé ;
- logs et statistiques centralisés.

**10\. Modèle de données conceptuel**

**10.1 Entités principales**

- Utilisateur ;
- Abonné ;
- Appareil ;
- Offre d'abonnement ;
- Abonnement ;
- Type d'édition ;
- Édition ;
- Paiement ;
- Facture ;
- Notification ;
- Campagne emailing ;
- Log d'activité ;
- Ticket support.

**10.2 Relations principales**

- un abonné possède un compte utilisateur ;
- un abonné peut avoir plusieurs abonnements dans le temps ;
- un abonnement est lié à une offre ;
- une édition appartient à un type d'édition ;
- un utilisateur peut être associé à plusieurs appareils ;
- un paiement peut être lié à un abonnement ;
- une facture peut être générée à partir d'un paiement ou d'un abonnement ;
- une notification peut cibler un ou plusieurs abonnés.

**11\. Parcours utilisateurs essentiels**

**11.1 Parcours admin - publication d'une édition**

- L'administrateur se connecte au back-office.
- Il crée une nouvelle édition.
- Il sélectionne le type d'édition.
- Il renseigne ou valide la date.
- Il charge le PDF.
- Le système génère le titre et la preview.
- Le système vérifie l'absence de doublon.
- L'édition est enregistrée et publiée.
- Les abonnés concernés peuvent être notifiés.

**11.2 Parcours admin - création d'un abonné**

- L'administrateur crée ou importe un abonné.
- Il renseigne ses informations.
- Il lui associe une offre.
- Il définit les dates de validité.
- Le système crée le compte.
- Un email est envoyé avec les informations d'accès.

**11.3 Parcours utilisateur - consultation du journal**

- L'abonné se connecte.
- Il accède à son tableau de bord.
- Il ouvre le kiosque.
- Il filtre ou recherche une édition.
- Il clique sur une édition autorisée.
- Le système contrôle ses droits.
- Le PDF s'ouvre dans la liseuse.

**11.4 Parcours utilisateur - renouvellement**

- L'abonné reçoit un rappel avant expiration.
- Il voit son statut dans le tableau de bord.
- Il clique sur "Renouveler" si la fonctionnalité est activée.
- Le processus de renouvellement est déclenché selon le mode retenu.

**12\. MVP recommandé**

Afin de garantir une mise en production réaliste, le MVP devra prioritairement inclure :

**12.1 Fonctionnalités MVP côté admin**

- gestion des types d'éditions ;
- création et publication d'éditions PDF ;
- contrôle anti-doublon ;
- gestion des abonnés ;
- import CSV/Excel des abonnés ;
- gestion des offres d'abonnement ;
- attribution d'abonnements ;
- statuts actifs / expirés / suspendus ;
- gestion basique des appareils ;
- emails transactionnels essentiels ;
- tableau de bord admin simple ;
- rôles minimums.

**12.2 Fonctionnalités MVP côté utilisateur**

- connexion ;
- réinitialisation du mot de passe ;
- tableau de bord ;
- kiosque numérique ;
- filtres de base ;
- consultation des PDF ;
- gestion du profil ;
- affichage du statut d'abonnement.

**12.3 Fonctionnalités phase 2**

- factures PDF ;
- historique détaillé des paiements ;
- campagnes emailing ;
- analytics enrichis ;
- logs avancés ;
- support utilisateur ;
- notifications in-app.

**12.4 Fonctionnalités phase 3**

- paiement Mobile Money / carte ;
- watermark dynamique ;
- application mobile ;
- mode hors ligne ;
- DRM avancé ;
- push notifications.

**13\. Livrables attendus de l'équipe de développement**

L'équipe devra produire au minimum :

- la conception technique détaillée ;
- le schéma de base de données ;
- le back-office fonctionnel ;
- le front-office abonné fonctionnel ;
- les APIs nécessaires ;
- les mécanismes d'authentification et sécurité ;
- les écrans responsive ;
- les templates d'emails ;
- la documentation technique ;
- la procédure de déploiement ;
- les tests et recette fonctionnelle.

**14\. Critères de recette**

La recette sera considérée comme satisfaisante si :

- un administrateur peut créer une édition sans doublon ;
- un abonné peut être importé, activé et associé à un abonnement ;
- un utilisateur ne peut consulter que les éditions autorisées ;
- un compte expiré ou suspendu ne peut plus accéder au kiosque ;
- le lecteur PDF fonctionne sur desktop et mobile ;
- les emails essentiels sont envoyés correctement ;
- les appareils sont détectés et limités ;
- les données principales sont correctement historisées.

**15\. Contraintes et points d'attention**

**15.1 Contraintes métier**

- simplicité d'usage pour les équipes internes ;
- rapidité de publication des éditions ;
- fiabilité du contrôle d'accès ;
- réduction des partages abusifs de comptes.

**15.2 Contraintes techniques**

- protection des PDF ;
- performance de lecture ;
- gestion sécurisée du stockage ;
- interopérabilité future avec solutions de paiement.

**15.3 Points à arbitrer**

Les éléments suivants doivent être confirmés en atelier ou lors du cadrage détaillé :

- stratégie exacte de renouvellement ;
- mode de création du mot de passe initial ;
- niveau de protection PDF à implémenter dès le MVP ;
- gestion des comptes institutionnels multi-utilisateurs ou non ;
- logique de facturation initiale ;
- niveau de détail souhaité pour les analytics.

**16\. Planning de réalisation recommandé**

**Phase 1 - Cadrage détaillé**

- validation du cahier des charges ;
- validation des parcours ;
- validation des règles métier ;
- validation de l'architecture.

**Phase 2 - UX/UI**

- maquettes du back-office ;
- maquettes du kiosque ;
- maquettes du lecteur ;
- validation des parcours.

**Phase 3 - Développement MVP**

- backend ;
- frontend ;
- intégration stockage ;
- sécurité ;
- tests.

**Phase 4 - Recette et déploiement**

- tests fonctionnels ;
- correction des anomalies ;
- mise en production ;
- accompagnement au démarrage.

**17\. Conclusion**

Le projet de plateforme de gestion des abonnements numériques de Cameroon Tribune doit être conçu comme une solution métier complète, articulée autour de quatre piliers :

- gestion éditoriale ;
- gestion commerciale des abonnements ;
- sécurité et contrôle d'accès ;
- expérience utilisateur de lecture.

La première version devra se concentrer sur un **MVP robuste**, capable de publier, sécuriser et distribuer efficacement les éditions numériques, tout en préparant l'intégration future de fonctionnalités à forte valeur ajoutée telles que les paiements en ligne, les analytics avancés et la protection anti-piratage renforcée.

**18\. Annexe - synthèse des modules**

| **Module** | **Intitulé**                 | **Priorité** |
| ---------- | ---------------------------- | ------------ |
| A          | Gestion éditoriale           | Critique     |
| B          | Types d'éditions             | Critique     |
| C          | Gestion des abonnés          | Critique     |
| D          | Gestion des abonnements      | Critique     |
| E          | Contrôle d'accès et sécurité | Critique     |
| F          | Notifications et emailing    | Haute        |
| G          | Tableau de bord et kiosque   | Critique     |
| H          | Lecture PDF                  | Critique     |
| I          | Profil utilisateur           | Moyenne      |
| J          | Paiements et facturation     | Haute        |
| K          | Logs et audit                | Haute        |
| L          | Rôles et permissions         | Haute        |
| M          | Support utilisateur          | Moyenne      |
| N          | Analytics et pilotage        | Haute        |

<br/>