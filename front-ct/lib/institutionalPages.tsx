import type { LucideIcon } from "lucide-react";
import { buildSubscriptionUrl } from "@/lib/abonnementLinks";
import {
  Archive,
  BellRing,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  FileText,
  Globe,
  Layers,
  LayoutTemplate,
  Lock,
  Mail,
  MonitorSmartphone,
  Newspaper,
  Scale,
  ScrollText,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
} from "lucide-react";

export interface InstitutionalStat {
  value: string;
  label: string;
}

export interface OverviewHighlight {
  label: string;
  value: string;
  description: string;
}

export interface InstitutionalCard {
  id?: string;
  icon: LucideIcon;
  title: string;
  description: string;
  href?: string;
  meta?: string;
}

interface OverviewSection {
  type: "overview";
  title: string;
  paragraphs: string[];
  highlights?: OverviewHighlight[];
}

interface CardsSection {
  type: "cards";
  title: string;
  description?: string;
  columns?: 2 | 3;
  cards: InstitutionalCard[];
}

interface ListSection {
  type: "list";
  title: string;
  description?: string;
  items: string[];
}

interface LinksSection {
  type: "links";
  title: string;
  description?: string;
  links: Array<{
    label: string;
    description: string;
    href: string;
  }>;
}

export type InstitutionalSection =
  | OverviewSection
  | CardsSection
  | ListSection
  | LinksSection;

export interface InstitutionalPageContent {
  eyebrow: string;
  title: string;
  intro: string;
  stats?: InstitutionalStat[];
  sections: InstitutionalSection[];
  cta?: {
    title: string;
    text: string;
    primary: {
      label: string;
      href: string;
    };
    secondary?: {
      label: string;
      href: string;
    };
  };
}

export const institutionalPages: Record<string, InstitutionalPageContent> = {
  "/newsletter": {
    eyebrow: "Service Editorial",
    title: "Newsletter Matinale",
    intro:
      "Recevez les titres du jour, l'edito et une selection claire des contenus Cameroon Tribune dans un format leger, pense pour commencer la journee.",
    stats: [
      { value: "Matinale", label: "Diffusion editoriale" },
      { value: "Titres du jour", label: "Selection essentielle" },
      { value: "Acces rapide", label: "Vers les contenus CT" },
    ],
    sections: [
      {
        type: "overview",
        title: "Un prolongement naturel du site",
        paragraphs: [
          "La newsletter reprend le modele editorial deja present sur le site : titres majeurs, mise en perspective et acces direct aux contenus premium, au kiosque et aux grandes rubriques.",
          "Elle est pensee pour les lecteurs qui veulent suivre l'essentiel sans perdre le lien avec l'edition numerique, les analyses et les rendez-vous institutionnels de Cameroon Tribune.",
        ],
        highlights: [
          {
            label: "Titres du jour",
            value: "Selection CT",
            description: "Les sujets majeurs de l'actualite nationale et internationale.",
          },
          {
            label: "Editorial",
            value: "Mise en contexte",
            description: "Un angle de lecture inspire des contenus de fond et des dossiers.",
          },
          {
            label: "Liens utiles",
            value: "Site, kiosque, compte",
            description: "Des raccourcis directs vers les services numeriques deja en place.",
          },
        ],
      },
      {
        type: "cards",
        title: "Ce que contient la newsletter",
        description:
          "Le contenu reprend les formats et services deja decrits dans le footer, l'abonnement et la page contact.",
        columns: 2,
        cards: [
          {
            icon: Newspaper,
            title: "Titres prioritaires",
            description:
              "Une synthese des sujets a suivre sur les rubriques politique, economie, societe, regions et international.",
          },
          {
            icon: Mail,
            title: "Format leger",
            description:
              "Une lecture rapide, adaptee au mobile comme au poste de travail, sans dupliquer toute l'experience du site.",
          },
          {
            icon: BellRing,
            title: "Rendez-vous editoriaux",
            description:
              "Des rappels vers le kiosque, les publications du groupe et les contenus premium du jour.",
          },
          {
            icon: Users,
            title: "Inscription depuis les services CT",
            description:
              "L'inscription peut etre relaiee depuis le footer, les formulaires de contact et l'espace personnel.",
          },
        ],
      },
    ],
    cta: {
      title: "Activer votre suivi editorial",
      text:
        "Pour recevoir la newsletter et acceder a l'ensemble des services numeriques, utilisez les points d'inscription deja presents sur le site.",
      primary: { label: "Voir l'abonnement", href: buildSubscriptionUrl() },
      secondary: { label: "Contacter la redaction", href: "/contact" },
    },
  },
  "/mobile": {
    eyebrow: "Acces Numerique",
    title: "Applications Mobiles et Acces sur Appareils",
    intro:
      "L'experience Cameroon Tribune est deja concue pour le smartphone, la tablette et l'ordinateur, avec un compte unique pour le site, le kiosque et l'espace abonne.",
    stats: [
      { value: "Smartphone", label: "Lecture quotidienne" },
      { value: "Tablette", label: "Edition PDF et confort" },
      { value: "Ordinateur", label: "Gestion du compte" },
    ],
    sections: [
      {
        type: "overview",
        title: "Une lecture continue sur tous les ecrans",
        paragraphs: [
          "La logique multi-appareils est deja presente dans les pages Abonnement, Kiosque et Contact : un meme acces permet de lire le site, d'ouvrir l'edition numerique et de retrouver ses services personnels.",
          "Cette page sert de point d'entree pour orienter les lecteurs vers le format le plus adapte a leur usage, sans multiplier des parcours differents selon l'appareil.",
        ],
        highlights: [
          {
            label: "Lecture web",
            value: "Responsive",
            description: "Le site et les articles restent consultables depuis le navigateur mobile.",
          },
          {
            label: "Kiosque",
            value: "PDF / e-Paper",
            description: "L'edition du jour et les archives sont accessibles depuis les services numeriques.",
          },
          {
            label: "Compte",
            value: "Acces synchronise",
            description: "Abonnement, favoris et parcours de lecture restent lies a l'espace utilisateur.",
          },
        ],
      },
      {
        type: "cards",
        title: "Parcours disponibles",
        columns: 2,
        cards: [
          {
            icon: Smartphone,
            title: "Lecture sur mobile",
            description:
              "Suivi de l'actualite, lecture des articles, recherche et acces rapide aux rubriques depuis le navigateur.",
            href: "/",
            meta: "Accueil du site",
          },
          {
            icon: MonitorSmartphone,
            title: "Lecture kiosque",
            description:
              "Acces a l'edition numerique, aux archives et aux publications du groupe dans un format adapte a la lecture prolongee.",
            href: "/kiosque",
            meta: "Kiosque numerique",
          },
          {
            icon: Layers,
            title: "Compte et abonnement",
            description:
              "Gestion du profil, des abonnements, des factures et des acces depuis un seul espace.",
            href: "/account",
            meta: "Espace personnel",
          },
          {
            icon: Mail,
            title: "Suivi editorial",
            description:
              "La newsletter et les services de contact permettent de prolonger l'experience sur tous les appareils.",
            href: "/newsletter",
            meta: "Newsletter matinale",
          },
        ],
      },
    ],
    cta: {
      title: "Choisir votre mode de lecture",
      text:
        "Accedez au kiosque, au compte et aux formules numeriques sans changer d'environnement editorial.",
      primary: { label: "Ouvrir le kiosque", href: "/kiosque" },
      secondary: { label: "Voir les offres", href: buildSubscriptionUrl() },
    },
  },
  "/legal": {
    eyebrow: "Information Institutionnelle",
    title: "Mentions Legales",
    intro:
      "Les presentes mentions encadrent l'utilisation du site Cameroon Tribune et rappellent les informations institutionnelles deja visibles dans les pages A propos et Contact.",
    sections: [
      {
        type: "overview",
        title: "Editeur et cadre de publication",
        paragraphs: [
          "Le site Cameroon Tribune est rattache a la Societe de Presse et d'Editions du Cameroun (SOPECAM), editeur du quotidien national bilingue Cameroon Tribune.",
          "Les contenus, marques, habillages editoriaux et archives relevent du dispositif editorial et numerique presente sur le site, le kiosque et l'espace de contact institutionnel.",
        ],
        highlights: [
          {
            label: "Editeur",
            value: "SOPECAM",
            description: "Societe de Presse et d'Editions du Cameroun.",
          },
          {
            label: "Adresse",
            value: "Avenue du 20 Mai, BP 1218, Yaounde",
            description: "Coordonnees institutionnelles reprises de la page Contact.",
          },
          {
            label: "Contact",
            value: "info@cameroon-tribune.cm",
            description: "Point d'entree de reference pour les demandes generales.",
          },
        ],
      },
      {
        type: "list",
        title: "Utilisation des contenus",
        items: [
          "Les contenus editoriaux, visuels, chartes graphiques et archives restent proteges et ne peuvent etre reproduits sans autorisation.",
          "Les extraits, citations et reprises doivent respecter l'identite de la publication et les regles de citation usuelles.",
          "Les services numeriques presentes sur le site peuvent evoluer sans remise en cause du cadre editorial de Cameroon Tribune.",
        ],
      },
      {
        type: "cards",
        title: "Contacts de reference",
        columns: 3,
        cards: [
          {
            icon: Building2,
            title: "Direction generale",
            description:
              "Demandes institutionnelles, partenariats et correspondances officielles.",
            href: "/partenariats",
          },
          {
            icon: Mail,
            title: "Service contact",
            description:
              "Questions des lecteurs, relation avec les services et orientation vers les bons interlocuteurs.",
            href: "/contact",
          },
          {
            icon: Scale,
            title: "Cadre juridique",
            description:
              "Consultez aussi la politique de confidentialite, les cookies et les conditions d'utilisation.",
            href: "/privacy",
          },
        ],
      },
    ],
    cta: {
      title: "Besoin d'une precision institutionnelle ?",
      text:
        "Les informations de reference sont centralisees dans les espaces Contact et A propos du site.",
      primary: { label: "Nous contacter", href: "/contact" },
      secondary: { label: "A propos du journal", href: "/about" },
    },
  },
  "/privacy": {
    eyebrow: "Protection Des Donnees",
    title: "Politique de Confidentialite",
    intro:
      "Cette page rassemble, dans un langage simple, les traitements deja suggeres par les formulaires du site, l'espace abonne, les commentaires, les favoris et les preferences de lecture.",
    sections: [
      {
        type: "overview",
        title: "Quelles donnees sont utilisees",
        paragraphs: [
          "Les formulaires du site peuvent collecter des donnees d'identification et de contact lorsque l'utilisateur ecrit a la redaction, cree un compte ou engage un parcours d'abonnement.",
          "Certaines preferences restent egalement stockees localement pour ameliorer la lecture : theme d'affichage, favoris et commentaires deja saisis dans l'interface.",
        ],
        highlights: [
          {
            label: "Formulaires",
            value: "Nom, email, telephone",
            description: "Utilises pour repondre, suivre une demande ou gerer un compte.",
          },
          {
            label: "Services",
            value: "Abonnement et espace personnel",
            description: "Utilises pour l'acces, la gestion du compte et la relation utilisateur.",
          },
          {
            label: "Stockage local",
            value: "Theme, favoris, commentaires",
            description: "Preferences enregistrees dans le navigateur pour une meilleure continuite.",
          },
        ],
      },
      {
        type: "cards",
        title: "Finalites principales",
        columns: 2,
        cards: [
          {
            icon: Mail,
            title: "Repondre aux demandes",
            description:
              "Donnees utilisees pour traiter les messages transmis depuis les formulaires et les contacts par service.",
          },
          {
            icon: Wallet,
            title: "Gerer les abonnements",
            description:
              "Donnees necessaires a la creation du compte, au suivi de paiement et a l'activation des acces numeriques.",
          },
          {
            icon: BookOpen,
            title: "Personnaliser la lecture",
            description:
              "Preferences locales utilisees pour retrouver le theme, les favoris et les interactions deja engagees.",
          },
          {
            icon: ShieldCheck,
            title: "Securiser les services",
            description:
              "Verification minimale et continuites techniques pour le bon fonctionnement du site et du compte.",
          },
        ],
      },
      {
        type: "list",
        title: "Vos droits et points de contact",
        items: [
          "Vous pouvez demander une precision, une mise a jour ou une suppression des informations transmises via les formulaires du site.",
          "Les demandes liees a la vie privee peuvent etre redirigees vers les equipes de contact et de support deja presentes dans le site.",
          "Les preferences stockees localement peuvent etre effacees depuis votre navigateur, notamment pour les favoris, les commentaires et le theme.",
        ],
      },
    ],
    cta: {
      title: "Pour toute demande relative aux donnees",
      text:
        "Les equipes Contact, Abonnements et Support technique restent les points d'entree privilegies pour toute precision.",
      primary: { label: "Ouvrir la page contact", href: "/contact" },
      secondary: { label: "Voir les cookies", href: "/cookies" },
    },
  },
  "/cookies": {
    eyebrow: "Preferences De Lecture",
    title: "Gestion des Cookies et Stockages Locaux",
    intro:
      "La plateforme s'appuie sur quelques mecanismes simples de memorisation locale pour garder le theme d'affichage, les favoris et les commentaires de l'utilisateur dans le navigateur.",
    sections: [
      {
        type: "overview",
        title: "Ce qui est memorise dans le navigateur",
        paragraphs: [
          "Le site conserve localement certaines preferences utiles a l'experience de lecture. Ce fonctionnement est visible dans le theme d'affichage ainsi que dans les services de favoris et de commentaires.",
          "Ces elements servent a retrouver un confort de lecture coherent d'une visite a l'autre, sans reconfigurer les services a chaque ouverture du site.",
        ],
        highlights: [
          {
            label: "Theme",
            value: "Preference d'affichage",
            description: "Choix entre les modes de theme pris en charge par le site.",
          },
          {
            label: "Favoris",
            value: "Articles memorises",
            description: "Conservation locale des contenus enregistres par l'utilisateur.",
          },
          {
            label: "Commentaires",
            value: "Historique local",
            description: "Persistances des interactions deja engagees sur les articles.",
          },
        ],
      },
      {
        type: "cards",
        title: "Categories de stockage",
        columns: 3,
        cards: [
          {
            icon: Lock,
            title: "Essentiels",
            description:
              "Elements necessaires au fonctionnement de base des interfaces et a la continuite de navigation.",
          },
          {
            icon: LayoutTemplate,
            title: "Preferences",
            description:
              "Memorisation du theme et des choix d'affichage pour eviter de reconfigurer la lecture.",
          },
          {
            icon: Archive,
            title: "Interactions",
            description:
              "Conservation locale des favoris et commentaires associes a l'utilisateur sur son navigateur.",
          },
        ],
      },
      {
        type: "list",
        title: "Comment gerer vos choix",
        items: [
          "Vous pouvez vider les donnees du site depuis les parametres de votre navigateur.",
          "La suppression du stockage local effacera les preferences de theme, les favoris et les commentaires enregistres localement.",
          "Pour toute question sur l'utilisation de ces mecanismes, reportez-vous a la page de confidentialite ou au service contact.",
        ],
      },
    ],
    cta: {
      title: "Besoin de clarifier l'usage de vos preferences ?",
      text:
        "Les pages de confidentialite et de contact centralisent les informations utiles sur le fonctionnement des services numeriques.",
      primary: { label: "Voir la confidentialite", href: "/privacy" },
      secondary: { label: "Contacter le support", href: "/contact" },
    },
  },
  "/partenariats": {
    eyebrow: "Cooperations Institutionnelles",
    title: "Partenariats Institutionnels",
    intro:
      "Cameroon Tribune et la SOPECAM structurent leurs partenariats autour de l'information publique, de la diffusion editoriale et de la visibilite des acteurs institutionnels et professionnels.",
    stats: [
      { value: "Institutionnel", label: "Relations officielles" },
      { value: "Editorial", label: "Dispositifs de contenu" },
      { value: "Multi-support", label: "Web et publications" },
    ],
    sections: [
      {
        type: "overview",
        title: "Une porte d'entree unique",
        paragraphs: [
          "La page Contact identifie deja la Direction generale comme le point d'entree pour les partenariats institutionnels et les demandes officielles. La regie publicitaire complete ce dispositif pour les besoins de visibilite et de diffusion.",
          "Cette page centralise ces parcours afin d'eviter les liens sans destination et de conserver un maillage clair entre les services institutionnels, les publications et les offres de communication.",
        ],
        highlights: [
          {
            label: "Direction generale",
            value: "Correspondance officielle",
            description: "Demandes de cooperation, conventions et courriers institutionnels.",
          },
          {
            label: "Regie publicitaire",
            value: "Dispositifs media",
            description: "Formats, visibilite et operations de communication multi-support.",
          },
          {
            label: "Redaction",
            value: "Cadre editorial",
            description: "Traitement des contenus et orientation vers les equipes concernees.",
          },
        ],
      },
      {
        type: "cards",
        title: "Types de collaboration",
        columns: 2,
        cards: [
          {
            icon: Building2,
            title: "Institutions publiques",
            description:
              "Communication institutionnelle, valorisation des actions publiques et relais vers les services editoriaux appropries.",
          },
          {
            icon: Globe,
            title: "Organisations et partenaires",
            description:
              "Dispositifs de diffusion, prise de parole, evenements et valorisation des initiatives publiques ou sectorielles.",
          },
          {
            icon: Newspaper,
            title: "Publications et couvertures",
            description:
              "Articulation entre le site, le kiosque, les archives et les publications du groupe selon les besoins du projet.",
          },
          {
            icon: BriefcaseBusiness,
            title: "Visibilite et media planning",
            description:
              "Travail conjoint avec la regie publicitaire pour les plans de diffusion et les formats disponibles.",
            href: "/publicite",
            meta: "Regie publicitaire",
          },
        ],
      },
    ],
    cta: {
      title: "Initier un partenariat",
      text:
        "Selon la nature de votre demande, nous vous orientons vers la Direction generale, la redaction ou la regie publicitaire.",
      primary: { label: "Nous contacter", href: "/contact" },
      secondary: { label: "Voir la regie", href: "/publicite" },
    },
  },
  "/publications": {
    eyebrow: "Ecosysteme Editorial",
    title: "Publications et Univers SOPECAM",
    intro:
      "Cette page rassemble les titres et entrees editoriales cites dans le kiosque, le footer et les espaces institutionnels du site, afin d'offrir un repertoire coherent et sans lien mort.",
    sections: [
      {
        type: "overview",
        title: "Un repertoire unique pour les titres du groupe",
        paragraphs: [
          "Le kiosque et les pages institutionnelles font deja reference a plusieurs publications : Cameroon Tribune, Nyanga et CT Weekend. Le footer mentionne egalement d'autres entrees du groupe, que nous reunissons ici dans un meme repertoire de consultation.",
          "L'objectif n'est pas d'inventer de nouvelles lignes editoriales, mais de donner une destination claire et coherente aux intitules deja visibles sur le site.",
        ],
      },
      {
        type: "cards",
        title: "Titres et entrees editoriales",
        columns: 2,
        cards: [
          {
            id: "cameroon-tribune",
            icon: Newspaper,
            title: "Cameroon Tribune",
            description:
              "Le quotidien national bilingue, reference principale du site et du kiosque numerique.",
            href: "/kiosque",
            meta: "Edition numerique",
          },
          {
            id: "nyanga",
            icon: BookOpen,
            title: "Nyanga",
            description:
              "Le magazine culturel cite dans le kiosque et les informations institutionnelles du groupe.",
            href: "/kiosque",
            meta: "Publication culturelle",
          },
          {
            id: "ct-weekend",
            icon: Archive,
            title: "Weekend Sport & Loisir",
            description:
              "Entree reliee a l'univers week-end et aux publications associees deja mentionnees dans le site.",
            href: "/kiosque",
            meta: "Univers week-end",
          },
          {
            id: "cameroon-insider",
            icon: ScrollText,
            title: "Cameroon Insider",
            description:
              "Entree editoriale citee dans le repertoire du groupe et rattachee a l'ecosysteme numerique CT.",
            href: "/about",
            meta: "Repertoire groupe",
          },
          {
            id: "cameroon-business-today",
            icon: BriefcaseBusiness,
            title: "Cameroon Business Today",
            description:
              "Entree thematique orientee vers l'economie et les entreprises, deja mentionnee dans la navigation groupe.",
            href: "/economie",
            meta: "Univers economie",
          },
          {
            id: "portail-sopecam",
            icon: Building2,
            title: "Portail SOPECAM",
            description:
              "Point d'entree institutionnel vers les publications, services et informations de reference du groupe.",
            href: "/about",
            meta: "Information institutionnelle",
          },
        ],
      },
    ],
    cta: {
      title: "Consulter les services associes",
      text:
        "Le kiosque, les archives et les pages institutionnelles prolongent la consultation des titres mentionnes dans le groupe.",
      primary: { label: "Ouvrir le kiosque", href: "/kiosque" },
      secondary: { label: "Voir les archives", href: "/archives" },
    },
  },
  "/cgu": {
    eyebrow: "Cadre D'Utilisation",
    title: "Conditions Generales d'Utilisation",
    intro:
      "Les regles d'utilisation du site s'appuient sur les services effectivement proposes : consultation des contenus, espace personnel, favoris, commentaires, recherche et parcours d'abonnement.",
    sections: [
      {
        type: "overview",
        title: "Principes generaux",
        paragraphs: [
          "L'utilisation du site implique le respect du cadre editorial de Cameroon Tribune, du bon usage des formulaires et de la protection des contenus, des commentaires et des espaces personnels.",
          "Les parcours de navigation peuvent comporter des contenus en acces libre, premium ou reserves a certains services numeriques comme le kiosque et l'espace abonne.",
        ],
      },
      {
        type: "list",
        title: "Utilisation du service",
        items: [
          "L'utilisateur s'engage a fournir des informations exactes lorsqu'il cree un compte, souscrit une offre ou ecrit a un service.",
          "Les espaces de commentaires et de contribution doivent rester conformes a la courtoisie, a la loi et a l'esprit editorial du journal.",
          "Toute tentative de detournement, de reproduction non autorisee ou d'usage abusif des services peut conduire a une restriction d'acces.",
        ],
      },
      {
        type: "cards",
        title: "Fonctionnalites concernees",
        columns: 3,
        cards: [
          {
            icon: FileText,
            title: "Articles et rubriques",
            description: "Consultation des contenus gratuits et premium selon les droits ouverts.",
          },
          {
            icon: Users,
            title: "Compte utilisateur",
            description: "Gestion du profil, des acces, des factures et des espaces personnels.",
          },
          {
            icon: Archive,
            title: "Favoris et commentaires",
            description: "Services de lecture personnalisee et d'interaction associes aux articles.",
          },
        ],
      },
    ],
    cta: {
      title: "Completer le cadre d'utilisation",
      text:
        "Consultez egalement la politique de confidentialite et les conditions liees aux offres numeriques.",
      primary: { label: "Voir la confidentialite", href: "/privacy" },
      secondary: { label: "Voir les conditions d'abonnement", href: "/conditions-abonnement" },
    },
  },
  "/conditions-abonnement": {
    eyebrow: "Offres Numeriques",
    title: "Conditions d'Abonnement",
    intro:
      "Cette page reprend les principes deja presents dans le tunnel d'abonnement : types d'offres, activation, paiement, lecture multi-appareils et accompagnement utilisateur.",
    stats: [
      { value: "Articles Premium", label: "Contenus du site" },
      { value: "Journal Numerique", label: "Edition PDF / e-Paper" },
      { value: "Offre Integrale", label: "Acces combine" },
    ],
    sections: [
      {
        type: "overview",
        title: "Trois niveaux d'acces et un achat a l'unite",
        paragraphs: [
          "Le site propose deja trois offres principales dans la page Abonnement : Articles Premium, Journal Numerique et Offre Integrale. Le kiosque permet par ailleurs l'achat d'une edition a l'unite.",
          "Les conditions ci-dessous n'ajoutent pas de promesse nouvelle : elles reorganisent simplement les informations deja visibles dans le tunnel de souscription et dans les pages de service.",
        ],
      },
      {
        type: "cards",
        title: "Formules couvertes",
        columns: 2,
        cards: [
          {
            icon: FileText,
            title: "Articles Premium",
            description:
              "Acces aux analyses, dossiers et contenus reserves du site web Cameroon Tribune.",
            href: buildSubscriptionUrl(),
          },
          {
            icon: Newspaper,
            title: "Journal Numerique",
            description:
              "Acces a l'edition PDF/e-Paper et aux publications associees dans le kiosque.",
            href: "/kiosque",
          },
          {
            icon: Layers,
            title: "Offre Integrale",
            description:
              "Acces combine aux articles premium et au journal numerique, avec les services rattaches.",
            href: buildSubscriptionUrl(),
          },
          {
            icon: Wallet,
            title: "Edition a l'unite",
            description:
              "Achat ponctuel d'un numero du jour depuis le kiosque, sans abonnement complet.",
            href: "/kiosque",
          },
        ],
      },
      {
        type: "list",
        title: "Activation, renouvellement et assistance",
        items: [
          "L'activation suit la validation du paiement dans le parcours de souscription deja present sur le site.",
          "Les durees de formule sont celles affichees dans la page Abonnement : mensuel, semestriel, annuel et, pour le kiosque, l'achat a l'unite.",
          "L'acces se rattache a l'espace personnel et aux usages multi-appareils decrits dans la FAQ du site.",
          "Pour toute difficulte de paiement, d'acces ou de lecture, l'utilisateur peut passer par la page Contact ou le support technique.",
        ],
      },
    ],
    cta: {
      title: "Poursuivre votre souscription",
      text:
        "Le tunnel d'abonnement reste le point d'entree de reference pour choisir une formule et activer les acces.",
      primary: { label: "Voir les offres", href: buildSubscriptionUrl() },
      secondary: { label: "Contacter le support", href: "/contact" },
    },
  },
  "/sitemap": {
    eyebrow: "Navigation Globale",
    title: "Plan du Site",
    intro:
      "Tous les parcours importants du site sont regroupes ici pour offrir une navigation claire vers les rubriques, les services numeriques et les pages institutionnelles.",
    sections: [
      {
        type: "links",
        title: "Actualites et Flux Editoriaux",
        links: [
          { label: "Accueil", description: "La Une, les flux chauds et les blocs editoriaux principaux.", href: "/" },
          { label: "Accueil alternatif", description: "Variante de homepage avec une priorisation editoriale differente.", href: "/accueil-2" },
          { label: "Politique", description: "Vie publique, institutions et suivi de l'Etat.", href: "/politique" },
          { label: "Economie", description: "Finances, entreprises, investissements et marche.", href: "/economie" },
          { label: "Societe", description: "Education, sante, vie quotidienne et sujets de societe.", href: "/societe" },
          { label: "Regions", description: "Couverture territoriale et actualites locales.", href: "/regions" },
          { label: "International", description: "Diplomatie, Afrique et actualite mondiale.", href: "/international" },
          { label: "Sports", description: "Competitions, federations et grands rendez-vous sportifs.", href: "/sports" },
          { label: "Culture", description: "Arts, patrimoine, loisirs et scene culturelle.", href: "/culture" },
          { label: "Presidentiel", description: "Suivi de la Presidence de la Republique.", href: "/presidentiel" },
          { label: "Grands evenements", description: "Dossiers editoriaux sur les rendez-vous majeurs.", href: "/grands-evenements" },
          { label: "Multimedia", description: "Videos, podcasts et formats immersifs.", href: "/multimedia" },
          { label: "CT Verifie", description: "Fact-checking, verifications et signalements.", href: "/fact-check" },
        ],
      },
      {
        type: "links",
        title: "Institutions, Reference et Memoire",
        links: [
          { label: "Gouvernement", description: "Composition de l'executif, remaniements et evolution des fonctions.", href: "/gouvernement" },
          { label: "Personnalites", description: "Profils, biographies, parcours et fiches de reference.", href: "/personnalites" },
          { label: "Archives editoriales", description: "Memoire visuelle et fiches detaillees des archives historiques.", href: "/archives" },
          { label: "Statistiques", description: "Lecture analytique des performances et de l'engagement editoriaux.", href: "/statistics" },
          { label: "Recherche globale", description: "Acces transversal aux contenus, profils et services.", href: "/recherche" },
        ],
      },
      {
        type: "links",
        title: "Abonnement, Compte et Lecture",
        links: [
          { label: "Abonnement", description: "Offres numeriques, tunnel de souscription et achat unitaire.", href: buildSubscriptionUrl() },
          { label: "Connexion", description: "Acces au compte lecteur et aux parcours d'authentification.", href: "/connexion" },
          { label: "Inscription", description: "Creation de compte depuis le front Cameroon Tribune.", href: "/inscription" },
          { label: "Espace personnel", description: "Profil, abonnement, kiosque personnel, factures et preferences.", href: "/account" },
          { label: "Favoris", description: "Bibliotheque personnelle des contenus sauvegardes.", href: "/favorites" },
          { label: "Kiosque numerique", description: "Consultation de l'edition du jour et ouverture du lecteur PDF.", href: "/kiosque" },
          { label: "Archives PDF", description: "Navigation dans les editions PDF et ouverture du lecteur historique.", href: "/kiosque/archives" },
          { label: "Newsletter matinale", description: "Presentation du service d'envoi editorial quotidien.", href: "/newsletter" },
          { label: "Applications mobiles", description: "Acces aux usages CT sur smartphone, tablette et appareils connectes.", href: "/mobile" },
        ],
      },
      {
        type: "links",
        title: "Business, Carrieres et Cadre Legal",
        links: [
          { label: "Publicite", description: "Formats de communication, inventaire et prise de contact annonceur.", href: "/publicite" },
          { label: "Annonces legales", description: "Consultation et valorisation du service juridique premium.", href: "/annonces-legales" },
          { label: "Espace recruteur", description: "Point d'entree entreprises pour publier et promouvoir des offres.", href: "/recruteur" },
          { label: "Offres d'emploi", description: "Catalogue emploi, detail de poste et depots de candidature.", href: "/emplois" },
          { label: "Appels d'offres", description: "Veille sur les marches publics et consultations ouvertes.", href: "/appels-offres" },
          { label: "A propos", description: "Mission, histoire, equipe et positionnement du journal.", href: "/about" },
          { label: "Contact et aide", description: "Support, coordination redactionnelle et informations pratiques.", href: "/contact" },
          { label: "Mentions legales", description: "Informations institutionnelles et editeur du site.", href: "/legal" },
          { label: "Vie privee", description: "Politique de confidentialite et traitement des donnees.", href: "/privacy" },
          { label: "Cookies", description: "Gestion des cookies et des preferences de consentement.", href: "/cookies" },
          { label: "Partenariats", description: "Cadre des collaborations et relais institutionnels.", href: "/partenariats" },
          { label: "Publications SOPECAM", description: "Autres publications et titres rattaches a l'ecosysteme.", href: "/publications" },
          { label: "CGU", description: "Conditions generales d'utilisation du site.", href: "/cgu" },
          { label: "Conditions d'abonnement", description: "Regles encadrant les formules et l'acces aux editions payantes.", href: "/conditions-abonnement" },
        ],
      },
    ],
    cta: {
      title: "Retour aux parcours principaux",
      text:
        "Le plan du site vous permet de repartir vers les rubriques, les services numeriques ou les espaces institutionnels les plus utiles.",
      primary: { label: "Retour a l'accueil", href: "/" },
      secondary: { label: "Explorer le gouvernement", href: "/gouvernement" },
    },
  },
};
