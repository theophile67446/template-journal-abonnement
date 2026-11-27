import { useState, useEffect, useMemo } from "react";
import DailyEditionWidget from "@/components/DailyEditionWidget";
import { ChevronRight, Grid3X3, List, TrendingUp, Crown, Newspaper, BarChart3, Sparkles } from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link, useRoute } from "wouter";
import { RubricFeaturedCard, RubricGridCard, RubricListCard } from "@/components/RubricArticleCard";
import AdPlaceholder from "@/components/AdPlaceholder";

/**
 * PAGE RUBRIQUE DYNAMIQUE — Cameroon Tribune
 * Chaque rubrique a sa propre couleur, sous-rubriques, articles et sidebar.
 * Routes : /politique, /economie, /societe, /regions, /international, /sports, /culture, /presidentiel
 */

const HERO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-politique-3dmpbJ6hUFSJYkDX7V5qA5.webp";
const ECO_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-economie-4nueLyZZJmfjdpjgdLiBzV.webp";
const SOCIETE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/hero-societe-YcFm6ghBBRafnyG5YPqUmX.webp";
const KIOSQUE_IMG = "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/kiosque-epaper-eMqKWLWqJNFvJuLTfFYGr.webp";

// ─── RUBRIC CONFIGURATIONS ───
interface RubricConfig {
  slug: string;
  title: string;
  description: string;
  color: string;
  colorLight: string;
  subRubrics: string[];
  articles: ArticleData[];
  topArticles: string[];
  newsletterTitle: string;
  newsletterDesc: string;
}

interface ArticleData {
  id: number;
  slug?: string;
  title: string;
  excerpt: string;
  image?: string;
  author: string;
  date: string;
  readTime: string;
  premium?: boolean;
  subRubric?: string;
}

type RubricLayoutFamily = "institutionnel" | "data" | "magazine";

const DESKTOP_PAGE_SIZE = 12;
const MOBILE_PAGE_SIZE = 6;
const MIN_DESKTOP_ARTICLES = 13; // 1 featured + 12 articles list/grid

const rubricLayoutMap: Record<string, RubricLayoutFamily> = {
  politique: "institutionnel",
  presidentiel: "institutionnel",
  economie: "data",
  international: "data",
  societe: "magazine",
  regions: "magazine",
  sports: "magazine",
  culture: "magazine",
};


function getRubricLayout(slug: string): RubricLayoutFamily {
  return rubricLayoutMap[slug] ?? "magazine";
}

function extendMockArticlesForDesktop(articles: ArticleData[]): ArticleData[] {
  if (articles.length === 0 || articles.length >= MIN_DESKTOP_ARTICLES) {
    return articles;
  }

  const extended = [...articles];
  const source = [...articles];
  let nextId = Math.max(...articles.map((a) => a.id)) + 1;
  let cloneIndex = 1;

  while (extended.length < MIN_DESKTOP_ARTICLES) {
    const base = source[(extended.length - articles.length) % source.length];
    extended.push({
      ...base,
      id: nextId++,
      title: `${base.title} — Dossier ${cloneIndex++}`,
    });
  }

  return extended;
}

const rubricConfigs: Record<string, RubricConfig> = {
  politique: {
    slug: "politique",
    title: "Politique",
    description: "Toute l'actualité politique du Cameroun : présidentiel, parlement, gouvernement, diplomatie et décentralisation.",
    color: "#F21F26",
    colorLight: "#FEF2F2",
    subRubrics: ["Tout", "Présidentiel", "Parlement", "Gouvernement", "Diplomatie", "Décentralisation"],
    articles: [
      { id: 1, slug: "premium-vatican", title: "Cameroun – Vatican : Le pape Léon XIV arrive en avril pour une visite apostolique historique", excerpt: "Le pape Léon XIV sera l'hôte du Cameroun du 15 au 18 avril 2026, dans le cadre d'une visite apostolique qui va le conduire dans les villes de Yaoundé, Bamenda et Douala.", image: HERO_IMG, author: "Jean Francis", date: "26 Fév 2026", readTime: "8 min", premium: true, subRubric: "Présidentiel" },
      { id: 2, slug: "prorogation-mandat", title: "Prorogation de mandat: Le projet de loi expliqué aux députés", excerpt: "Le gouvernement défend la prolongation exceptionnelle des mandats pour harmoniser le calendrier électoral de 2026.", image: ECO_IMG, author: "Lucien BODO", date: "24 Mar 2026", readTime: "7 min", premium: true, subRubric: "Parlement" },
      { id: 3, slug: "preparations-mc14", title: "Preparations For MC14: Cameroon Set To Host WTO Delegates", excerpt: "As Cameroon makes last minute adjustments with regards to hosting the 14th Ministerial Conference of the WTO.", image: SOCIETE_IMG, author: "Eulalia AMABO", date: "24 Mar 2026", readTime: "6 min", subRubric: "Gouvernement" },
      { id: 4, title: "Diplomatie : Le Chef de l'État reçoit le nouveau représentant de l'ONU", excerpt: "Le Palais de l'Unité a servi de cadre à une audience diplomatique de haut niveau ce mardi.", author: "Rédaction", date: "23 Mar 2026", readTime: "4 min", subRubric: "Diplomatie" },
    ],
    topArticles: ["Visite papale : Les préparatifs s'accélèrent", "Assemblée : Les premiers actes du nouveau bureau", "Sénat : Nouvelles ambitions pour la chambre haute", "Diplomatie : Vers un nouvel axe Yaoundé-Bruxelles", "Décentralisation : Les maires se mobilisent"],
    newsletterTitle: "Newsletter Politique",
    newsletterDesc: "Recevez chaque semaine l'essentiel de l'actualité politique camerounaise.",
  },
  economie: {
    slug: "economie",
    title: "Économie",
    description: "Conjoncture, entreprises, finances publiques, agriculture et développement économique du Cameroun et de la sous-région.",
    color: "#1FA9E1",
    colorLight: "#F0F9FF",
    subRubrics: ["Tout", "Conjoncture", "Entreprises", "Finances", "Agriculture", "Énergie", "Numérique"],
    articles: [
      { id: 1, slug: "orange-money-bango", title: "Orange Money, ‘’Bango Bango’’ avec ses clients : Rapidité et Accessibilité", excerpt: "Orange Money, leader du mobile money au Cameroun, lance une importante communication nationale.", image: ECO_IMG, author: "Fogang", date: "25 Mar 2026", readTime: "6 min", premium: true, subRubric: "Entreprises" },
      { id: 2, slug: "free-economy", title: "Croissance économique : Le FMI revoit à la hausse les prévisions du Cameroun", excerpt: "Le Fonds Monétaire International table sur une croissance de 4,2% en 2026 pour le pays.", image: HERO_IMG, author: "Eulalia AMABO", date: "25 Mar 2026", readTime: "5 min", subRubric: "Conjoncture" },
      { id: 3, slug: "semaine-mondiale-argent", title: "Semaine mondiale de l'argent : Huit mois pour sensibiliser la jeunesse", excerpt: "L’édition 2026 de l'éducation financière a été officiellement lancée mercredi dernier à Yaoundé.", image: SOCIETE_IMG, author: "Jocelyne NDOUYOU", date: "24 Mar 2026", readTime: "4 min", subRubric: "Finances" },
      { id: 4, title: "Energie : Mise en service de la troisième turbine de Nachtigal", excerpt: "Le projet hydroélectrique avance avec succès vers sa pleine capacité de production.", author: "Rédaction", date: "22 Mar 2026", readTime: "5 min", premium: true, subRubric: "Énergie" },
    ],
    topArticles: ["MC14 : Enjeux économiques pour le Cameroun", "Budget 2026 : Les chiffres clés", "Nachtigal : Une révolution énergétique", "Cacao : Saison record en perspective", "Numérique : Le plan de transformation"],
    newsletterTitle: "Newsletter Économie",
    newsletterDesc: "L'essentiel de l'actualité économique chaque mardi et jeudi.",
  },
  societe: {
    slug: "societe",
    title: "Société",
    description: "Éducation, santé, environnement, justice et faits de société au Cameroun.",
    color: "#475467",
    colorLight: "#F8F9FA",
    subRubrics: ["Tout", "Éducation", "Santé", "Environnement", "Justice", "Faits divers"],
    articles: [
      { id: 1, slug: "garoua-elevation-spirituelle", title: "Garoua: Appel à l’élévation spirituelle — Une célébration de paix", excerpt: "Les fidèles musulmans de Garoua se sont retrouvés vendredi dernier au champ de prière de Poumpoumré.", image: SOCIETE_IMG, author: "DIKWE FODAMBELE", date: "24 Mar 2026", readTime: "5 min", subRubric: "Faits divers" },
      { id: 2, title: "Santé : Intensification de la surveillance contre les épidémies", excerpt: "Le ministère de la Santé Publique déploie des équipes mobiles dans les zones frontalières.", image: HERO_IMG, author: "Rédaction", date: "23 Mar 2026", readTime: "6 min", subRubric: "Santé" },
      { id: 3, title: "Education : Modernisation des lycées techniques en zone rurale", excerpt: "Le gouvernement alloue des fonds pour l'équipement des laboratoires informatiques.", image: ECO_IMG, author: "Rédaction", date: "22 Mar 2026", readTime: "4 min", premium: true, subRubric: "Éducation" },
    ],
    topArticles: ["Vaccination antipaludique : Les chiffres", "Rentrée scolaire : Les nouveautés", "Justice : La réforme du code pénal", "Environnement : 10 millions d'arbres", "Campus numérique de Yaoundé I"],
    newsletterTitle: "Newsletter Société",
    newsletterDesc: "Éducation, santé, environnement : l'actualité sociale chaque semaine.",
  },
  regions: {
    slug: "regions",
    title: "Régions",
    description: "L'actualité des 10 régions du Cameroun : développement local, infrastructures, vie communautaire et initiatives citoyennes.",
    color: "#7C3AED",
    colorLight: "#F5F3FF",
    subRubrics: ["Tout", "Centre", "Littoral", "Ouest", "Nord-Ouest", "Sud-Ouest", "Nord", "Extrême-Nord", "Adamaoua", "Est", "Sud"],
    articles: [
      { id: 1, title: "Douala : Inauguration du nouveau pont sur le Wouri", excerpt: "Le deuxième pont sur le Wouri est officiellement ouvert à la circulation, désengorgant la métropole économique.", image: KIOSQUE_IMG, author: "Rédaction", date: "23 Mar 2026", readTime: "5 min", subRubric: "Littoral" },
      { id: 2, title: "Région de l'Ouest : Festival des arts et de la culture Bamiléké", excerpt: "La 15ème édition du festival rassemble artistes et artisans de toute la région.", image: SOCIETE_IMG, author: "Rédaction", date: "22 Mar 2026", readTime: "4 min", subRubric: "Ouest" },
      { id: 3, title: "Extrême-Nord : Programme d'urgence contre la sécheresse", excerpt: "Le gouvernement débloque 5 milliards de FCFA pour lutter contre la sécheresse dans l'Extrême-Nord.", image: HERO_IMG, author: "Rédaction", date: "21 Mar 2026", readTime: "6 min", premium: true, subRubric: "Extrême-Nord" },
      { id: 4, title: "Yaoundé : Modernisation du réseau routier urbain", excerpt: "Le plan de modernisation prévoit la réhabilitation de 150 km de voiries dans la capitale.", author: "Rédaction", date: "20 Mar 2026", readTime: "4 min", subRubric: "Centre" },
      { id: 5, title: "Région du Sud : Développement du tourisme balnéaire à Kribi", excerpt: "Le complexe touristique de Kribi accueille ses premiers visiteurs internationaux.", author: "Rédaction", date: "19 Mar 2026", readTime: "3 min", subRubric: "Sud" },
      { id: 6, title: "Nord-Ouest : Retour progressif à la normale dans les écoles", excerpt: "Les établissements scolaires rouvrent progressivement dans la région du Nord-Ouest.", author: "Rédaction", date: "18 Mar 2026", readTime: "5 min", subRubric: "Nord-Ouest" },
      { id: 7, title: "Adamaoua : Lancement du projet agropastoral de Ngaoundéré", excerpt: "Un projet de 12 milliards de FCFA pour moderniser l'élevage dans la région.", author: "Rédaction", date: "17 Mar 2026", readTime: "4 min", subRubric: "Adamaoua" },
      { id: 8, title: "Est : Exploitation forestière durable dans la réserve du Dja", excerpt: "Un nouveau plan de gestion durable est mis en place pour la réserve de biosphère du Dja.", author: "Rédaction", date: "16 Mar 2026", readTime: "5 min", subRubric: "Est" },
    ],
    topArticles: ["Pont du Wouri : Douala respire", "Extrême-Nord : L'urgence sécheresse", "Kribi : Le tourisme en marche", "Nord-Ouest : Le retour à l'école", "Ngaoundéré : L'agropastoralisme moderne"],
    newsletterTitle: "Newsletter Régions",
    newsletterDesc: "Toute l'actualité de vos régions chaque semaine dans votre boîte mail.",
  },
  international: {
    slug: "international",
    title: "International",
    description: "Afrique, monde, diplomatie, organisations internationales et coopération : le Cameroun dans le concert des nations.",
    color: "#1FA9E1",
    colorLight: "#EBF8FF",
    subRubrics: ["Tout", "Afrique", "Monde", "Diplomatie", "ONU & Institutions", "Coopération"],
    articles: [
      { id: 1, title: "Sénégal : Élections législatives anticipées dans un contexte politique tendu", excerpt: "Le président Bassirou Diomaye Faye a dissous l'Assemblée nationale, provoquant des élections anticipées.", image: ECO_IMG, author: "Rédaction", date: "24 Mar 2026", readTime: "7 min", subRubric: "Afrique" },
      { id: 2, title: "ONU : Le Cameroun élu au Conseil des droits de l'homme", excerpt: "Le Cameroun obtient un siège au Conseil des droits de l'homme des Nations Unies pour la période 2026-2028.", image: HERO_IMG, author: "Rédaction", date: "23 Mar 2026", readTime: "5 min", premium: true, subRubric: "ONU & Institutions" },
      { id: 3, title: "CEMAC : Sommet extraordinaire sur l'intégration économique", excerpt: "Les chefs d'État de la CEMAC se réunissent à Libreville pour accélérer l'intégration régionale.", image: SOCIETE_IMG, author: "Rédaction", date: "22 Mar 2026", readTime: "6 min", subRubric: "Afrique" },
      { id: 4, title: "France-Cameroun : Nouveau partenariat sur la formation professionnelle", excerpt: "Un accord de coopération portant sur la formation de 10 000 jeunes camerounais est signé.", author: "Rédaction", date: "21 Mar 2026", readTime: "4 min", subRubric: "Coopération" },
      { id: 5, title: "Union africaine : Le Cameroun plaide pour la Zone de libre-échange", excerpt: "Le ministre du Commerce défend la mise en œuvre accélérée de la ZLECAf.", author: "Rédaction", date: "20 Mar 2026", readTime: "5 min", subRubric: "Afrique" },
      { id: 6, title: "Chine-Cameroun : Inauguration de l'autoroute Yaoundé-Douala", excerpt: "L'autoroute financée par la Chine est officiellement mise en service après 8 ans de travaux.", author: "Rédaction", date: "19 Mar 2026", readTime: "4 min", subRubric: "Coopération" },
      { id: 7, title: "Crise au Soudan : Le Cameroun accueille des réfugiés soudanais", excerpt: "Plus de 15 000 réfugiés soudanais ont trouvé refuge dans la région de l'Est du Cameroun.", author: "Rédaction", date: "18 Mar 2026", readTime: "6 min", subRubric: "Monde" },
      { id: 8, title: "COP31 : Le Cameroun présente sa stratégie climatique", excerpt: "Le Cameroun dévoile son plan national d'adaptation au changement climatique à la COP31.", author: "Rédaction", date: "17 Mar 2026", readTime: "5 min", subRubric: "Monde" },
    ],
    topArticles: ["Cameroun au Conseil des droits de l'homme", "CEMAC : L'intégration en marche", "Autoroute Yaoundé-Douala ouverte", "Réfugiés soudanais au Cameroun", "COP31 : La stratégie camerounaise"],
    newsletterTitle: "Newsletter International",
    newsletterDesc: "Le Cameroun et le monde : diplomatie et coopération chaque semaine.",
  },
  sports: {
    slug: "sports",
    title: "Sports",
    description: "Football, basketball, athlétisme, sports de combat et toute l'actualité sportive camerounaise et internationale.",
    color: "#D97706",
    colorLight: "#FFFBEB",
    subRubrics: ["Tout", "Football", "Basketball", "Athlétisme", "Sports de combat", "Autres sports"],
    articles: [
      { id: 1, slug: "guinness-super-league", title: "Guinness Super League: Fc Ebolowa, en mode solo", excerpt: "Le club du Sud creuse l'écart en tête du championnat de football féminin après la sixième journée.", image: KIOSQUE_IMG, author: "Priscille Moadougou", date: "24 Mar 2026", readTime: "5 min", subRubric: "Football" },
      { id: 2, title: "Can 2025 : Publication de la liste des Lions Indomptables présélectionnés", excerpt: "Marc Brys a dévoilé une liste de 30 joueurs incluant des retours attendus et de nouveaux visages.", image: HERO_IMG, author: "Rédaction", date: "23 Mar 2026", readTime: "4 min", subRubric: "Football" },
      { id: 3, title: "Basketball : Forces Armées et Police champion du Cameroun", excerpt: "FAP a remporté le titre national après une finale palpitante face à Kadji Sports Academy.", image: SOCIETE_IMG, author: "Rédaction", date: "22 Mar 2026", readTime: "3 min", premium: true, subRubric: "Basketball" },
    ],
    topArticles: ["Lions Indomptables : Le stage de Douala", "Coton Sport en tête de la Ligue 1", "Lionnes qualifiées pour l'AfroBasket", "Ngannou : Retour au pays", "JO 2028 : Les ambitions camerounaises"],
    newsletterTitle: "Newsletter Sports",
    newsletterDesc: "Résultats, analyses et coulisses du sport camerounais chaque jour.",
  },
  culture: {
    slug: "culture",
    title: "Culture",
    description: "Arts, musique, cinéma, littérature, patrimoine et vie culturelle du Cameroun.",
    color: "#9333EA",
    colorLight: "#FAF5FF",
    subRubrics: ["Tout", "Musique", "Cinéma", "Littérature", "Arts visuels", "Patrimoine"],
    articles: [
      { id: 1, title: "Festival Écrans Noirs : Le cinéma camerounais à l'honneur", excerpt: "La 28ème édition du festival Écrans Noirs met en lumière la nouvelle génération de cinéastes camerounais.", image: SOCIETE_IMG, author: "Rédaction", date: "24 Mar 2026", readTime: "5 min", subRubric: "Cinéma" },
      { id: 2, title: "Musique : Libianca remporte un Grammy Award", excerpt: "L'artiste camerounaise Libianca remporte le Grammy de la meilleure performance africaine.", image: HERO_IMG, author: "Rédaction", date: "23 Mar 2026", readTime: "4 min", premium: true, subRubric: "Musique" },
      { id: 3, title: "Littérature : Prix Goncourt pour un auteur camerounais", excerpt: "L'écrivain camerounais Patrice Nganang est pressenti pour le prix Goncourt 2026.", image: ECO_IMG, author: "Rédaction", date: "22 Mar 2026", readTime: "6 min", subRubric: "Littérature" },
      { id: 4, title: "Patrimoine : Restauration des chefferies Bamiléké classées UNESCO", excerpt: "Un programme de restauration des chefferies traditionnelles est lancé avec le soutien de l'UNESCO.", author: "Rédaction", date: "21 Mar 2026", readTime: "5 min", subRubric: "Patrimoine" },
      { id: 5, title: "Arts visuels : Biennale de Douala 2026", excerpt: "La Biennale internationale de l'art contemporain de Douala accueille 80 artistes de 30 pays.", author: "Rédaction", date: "20 Mar 2026", readTime: "4 min", subRubric: "Arts visuels" },
      { id: 6, title: "Makossa : Renaissance d'un genre musical emblématique", excerpt: "De jeunes artistes réinventent le makossa en le fusionnant avec des sonorités contemporaines.", author: "Rédaction", date: "19 Mar 2026", readTime: "5 min", subRubric: "Musique" },
      { id: 7, title: "Cinéma : Le Cameroun au Festival de Cannes 2026", excerpt: "Deux films camerounais sélectionnés dans la section Un Certain Regard du Festival de Cannes.", author: "Rédaction", date: "18 Mar 2026", readTime: "4 min", subRubric: "Cinéma" },
      { id: 8, title: "Ngondo : Le festival traditionnel Sawa célèbre sa 200ème édition", excerpt: "Le Ngondo, festival ancestral du peuple Sawa, fête deux siècles de tradition à Douala.", author: "Rédaction", date: "17 Mar 2026", readTime: "6 min", subRubric: "Patrimoine" },
    ],
    topArticles: ["Libianca : Grammy Award historique", "Écrans Noirs : Le palmarès", "Biennale de Douala 2026", "Makossa : La renaissance", "Ngondo : 200 ans de tradition"],
    newsletterTitle: "Newsletter Culture",
    newsletterDesc: "Arts, musique, cinéma : la vie culturelle camerounaise chaque semaine.",
  },
  presidentiel: {
    slug: "presidentiel",
    title: "Présidentiel",
    description: "Activités du Président de la République, décrets, audiences et politique présidentielle.",
    color: "#1D2939",
    colorLight: "#F2F4F7",
    subRubrics: ["Tout", "Audiences", "Décrets", "Discours", "Déplacements", "Nominations"],
    articles: [
      { id: 1, title: "Le Président de la République reçoit le Secrétaire général de l'ONU", excerpt: "Audience au Palais de l'Unité entre le chef de l'État et António Guterres, en visite officielle au Cameroun.", image: HERO_IMG, author: "Rédaction", date: "24 Mar 2026", readTime: "5 min", premium: true, subRubric: "Audiences" },
      { id: 2, title: "Décret présidentiel : Réorganisation du ministère de l'Économie", excerpt: "Le Président signe un décret portant réorganisation du ministère de l'Économie, de la Planification et de l'Aménagement du territoire.", image: ECO_IMG, author: "Rédaction", date: "23 Mar 2026", readTime: "4 min", subRubric: "Décrets" },
      { id: 3, title: "Message à la Nation : Les priorités pour 2026", excerpt: "Dans son discours à la Nation, le Président a défini les grandes orientations pour l'année 2026.", image: SOCIETE_IMG, author: "Rédaction", date: "22 Mar 2026", readTime: "8 min", subRubric: "Discours" },
      { id: 4, title: "Nominations : Nouveaux ambassadeurs du Cameroun", excerpt: "Le Président nomme de nouveaux ambassadeurs dans 12 pays et organisations internationales.", author: "Rédaction", date: "21 Mar 2026", readTime: "3 min", subRubric: "Nominations" },
      { id: 5, title: "Visite d'État en Chine : Renforcement du partenariat stratégique", excerpt: "Le chef de l'État effectue une visite d'État de 3 jours en République populaire de Chine.", author: "Rédaction", date: "20 Mar 2026", readTime: "6 min", subRubric: "Déplacements" },
      { id: 6, title: "Conseil des ministres : Les décisions du 18 mars 2026", excerpt: "Le Conseil des ministres a examiné et adopté plusieurs projets de loi et décrets.", author: "Rédaction", date: "18 Mar 2026", readTime: "5 min", subRubric: "Décrets" },
      { id: 7, title: "Le Président reçoit les lettres de créance de 8 ambassadeurs", excerpt: "Cérémonie de remise des lettres de créance au Palais de l'Unité.", author: "Rédaction", date: "17 Mar 2026", readTime: "3 min", subRubric: "Audiences" },
      { id: 8, title: "Fête nationale : Le discours du chef de l'État", excerpt: "Le Président s'adresse à la Nation à l'occasion de la fête nationale du 20 mai.", author: "Rédaction", date: "16 Mar 2026", readTime: "7 min", subRubric: "Discours" },
    ],
    topArticles: ["Audience avec le SG de l'ONU", "Réorganisation du ministère", "Message à la Nation 2026", "Visite d'État en Chine", "Nominations diplomatiques"],
    newsletterTitle: "Newsletter Présidentiel",
    newsletterDesc: "Suivez l'actualité présidentielle et les décisions du chef de l'État.",
  },
};

// Default to politique if slug not found
function getRubricConfig(slug: string): RubricConfig {
  return rubricConfigs[slug] || rubricConfigs.politique;
}

interface RubriquePageProps {
  rubricSlug?: string;
}

export default function Rubrique({ rubricSlug }: RubriquePageProps) {
  // Try to get slug from route params if not passed as prop
  const [matchPolitique] = useRoute("/politique");
  const [matchEconomie] = useRoute("/economie");
  const [matchSociete] = useRoute("/societe");
  const [matchRegions] = useRoute("/regions");
  const [matchInternational] = useRoute("/international");
  const [matchSports] = useRoute("/sports");
  const [matchCulture] = useRoute("/culture");
  const [matchPresidentiel] = useRoute("/presidentiel");

  let detectedSlug = rubricSlug || "politique";
  if (matchPolitique) detectedSlug = "politique";
  if (matchEconomie) detectedSlug = "economie";
  if (matchSociete) detectedSlug = "societe";
  if (matchRegions) detectedSlug = "regions";
  if (matchInternational) detectedSlug = "international";
  if (matchSports) detectedSlug = "sports";
  if (matchCulture) detectedSlug = "culture";
  if (matchPresidentiel) detectedSlug = "presidentiel";

  const config = getRubricConfig(detectedSlug);

  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  // Sync with query parameter ?sub=...
  const activeFilter = useMemo(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const sub = searchParams.get("sub");
    return (sub && config.subRubrics.includes(sub)) ? sub : "Tout";
  }, [config.subRubrics, window.location.search]);

  const handleFilterChange = (sub: string) => {
    const searchParams = new URLSearchParams(window.location.search);
    if (sub === "Tout") {
      searchParams.delete("sub");
    } else {
      searchParams.set("sub", sub);
    }
    const newSearch = searchParams.toString();
    const newPath = window.location.pathname + (newSearch ? `?${newSearch}` : "");
    window.history.pushState({}, "", newPath);
    // Force a re-render since we're using window.location for query params
    window.dispatchEvent(new PopStateEvent('popstate'));
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [isDesktop, setIsDesktop] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return window.matchMedia("(min-width: 1024px)").matches;
  });

  useEffect(() => {
    const media = window.matchMedia("(min-width: 1024px)");
    const onChange = (event: MediaQueryListEvent) => setIsDesktop(event.matches);
    setIsDesktop(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, detectedSlug]);

  const allArticles = useMemo(() => extendMockArticlesForDesktop(config.articles), [config.articles]);

  const filteredArticles = useMemo(
    () =>
      activeFilter === "Tout"
        ? allArticles
        : allArticles.filter((a) => a.subRubric === activeFilter),
    [activeFilter, allArticles]
  );

  const pageSize = isDesktop ? DESKTOP_PAGE_SIZE : MOBILE_PAGE_SIZE;
  const totalPages = Math.max(1, Math.ceil(filteredArticles.length / pageSize));

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(totalPages);
    }
  }, [currentPage, totalPages]);

  const paginatedArticles = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredArticles.slice(start, start + pageSize);
  }, [currentPage, filteredArticles, pageSize]);

  const layoutFamily = getRubricLayout(detectedSlug);
  const featured = paginatedArticles[0];
  const rest = paginatedArticles.slice(1);
  const leadStrip = paginatedArticles.slice(0, 3);


  const visiblePages = useMemo(() => {
    const maxButtons = 5;
    let start = Math.max(1, currentPage - 2);
    let end = Math.min(totalPages, start + maxButtons - 1);
    if (end - start + 1 < maxButtons) {
      start = Math.max(1, end - maxButtons + 1);
    }
    return Array.from({ length: end - start + 1 }, (_, i) => start + i);
  }, [currentPage, totalPages]);

  return (
    <div className="min-h-screen bg-white flex flex-col">
      <Header />

      <main className="flex-1">
        {/* Rubric Banner */}
        <div className="border-b-4" style={{ borderColor: config.color }}>
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-6 lg:py-8">
            <nav className="flex items-center gap-2 text-xs text-[#667085] mb-3">
              <Link href="/" className="hover:text-[#0A8A43] transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="font-bold" style={{ color: config.color }}>{config.title}</span>
            </nav>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-1.5 h-8 rounded-full" style={{ backgroundColor: config.color }} />
              <h1 className="text-3xl sm:text-4xl font-black text-[#1D2939]">{config.title}</h1>
            </div>
            <p className="text-[#475467] mt-2 text-sm max-w-2xl leading-relaxed">{config.description}</p>
          </div>
        </div>

        {/* Sub-Rubric Filters & Controls */}
        <div className="border-b border-gray-200 bg-[#F8F8F5]">
          <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
            <div className="flex items-center justify-between py-3 gap-4 overflow-x-auto">
              <div className="flex items-center gap-1.5 flex-shrink-0">
                {config.subRubrics.map((f) => (
                  <button
                    key={f}
                    onClick={() => handleFilterChange(f)}
                    className="px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all whitespace-nowrap"
                    style={{
                      backgroundColor: activeFilter === f ? config.color : "transparent",
                      color: activeFilter === f ? "white" : "#475467",
                    }}
                  >
                    {f}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                <button onClick={() => setViewMode("grid")} className={`p-1.5 rounded-lg transition-colors ${viewMode === "grid" ? "bg-gray-200" : "hover:bg-gray-100"}`}>
                  <Grid3X3 className="w-4 h-4 text-[#475467]" />
                </button>
                <button onClick={() => setViewMode("list")} className={`p-1.5 rounded-lg transition-colors ${viewMode === "list" ? "bg-gray-200" : "hover:bg-gray-100"}`}>
                  <List className="w-4 h-4 text-[#475467]" />
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            {/* Main Content */}
            <div className="lg:col-span-8">
              {layoutFamily === "institutionnel" && (
                <>
                  {featured && (
                    <RubricFeaturedCard
                      article={featured}
                      rubricSlug={detectedSlug}
                      rubricColor={config.color}
                      rubricTitle={config.title}
                    />
                  )}

                  <div className="border-t border-gray-200 pt-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
                    <div>
                      <h2 className="text-xs font-black uppercase tracking-[0.18em] text-[#667085] mb-3 flex items-center gap-2">
                        <Crown className="w-4 h-4" style={{ color: config.color }} />
                        Dernieres decisions
                      </h2>
                      <div className="divide-y divide-gray-100 border border-gray-100 rounded-xl px-4">
                        {rest.slice(0, 4).map((a) => (
                          <RubricListCard
                            key={a.id}
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        ))}
                      </div>
                    </div>

                    <div>
                      <h2 className="text-xs font-black uppercase tracking-[0.18em] text-[#667085] mb-3">Dossiers en cours</h2>
                      <div className="grid grid-cols-1 gap-5">
                        {rest.slice(4).map((a) => (
                          <RubricGridCard
                            key={a.id}
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </>
              )}

              {layoutFamily === "data" && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {leadStrip.map((a) => (
                      <RubricGridCard
                        key={a.id}
                        article={a}
                        rubricSlug={detectedSlug}
                        rubricColor={config.color}
                        rubricTitle={config.title}
                      />
                    ))}
                  </div>


                  <div className="mt-6 border-t border-gray-200 pt-6">
                    {rest.length === 0 && (
                      <p className="text-center text-[#667085] py-10">Aucun article dans cette sous-rubrique pour le moment.</p>
                    )}
                    {viewMode === "grid" ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                        {rest.map((a) => (
                          <RubricGridCard
                            key={a.id}
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        ))}
                      </div>
                    ) : (
                      <div className="divide-y divide-gray-100">
                        {rest.map((a) => (
                          <RubricListCard
                            key={a.id}
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}

              {layoutFamily === "magazine" && (
                <>
                  {featured && (
                    <RubricFeaturedCard
                      article={featured}
                      rubricSlug={detectedSlug}
                      rubricColor={config.color}
                      rubricTitle={config.title}
                    />
                  )}

                  <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
                    {rest.slice(0, 2).map((a) => (
                      <Link key={a.id} href="/article" className="rounded-xl border border-gray-200 p-4 hover:bg-gray-50 transition-colors">
                        <p className="text-[11px] uppercase tracking-[0.14em] mb-1" style={{ color: config.color }}>{a.subRubric ?? config.title}</p>
                        <h2 className="text-base font-black text-[#1D2939] leading-snug">{a.title}</h2>
                        <p className="text-xs text-[#667085] mt-1">{a.author} · {a.readTime}</p>
                      </Link>
                    ))}
                  </div>

                  <div className="mt-6 border-t border-gray-200 pt-6">
                    {rest.slice(2).length === 0 && (
                      <p className="text-center text-[#667085] py-10">Aucun article dans cette sous-rubrique pour le moment.</p>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      {rest.slice(2).map((a, idx) => (
                        <div key={a.id} className={idx % 4 === 0 ? "md:col-span-2" : "md:col-span-1"}>
                          <RubricGridCard
                            article={a}
                            rubricSlug={detectedSlug}
                            rubricColor={config.color}
                            rubricTitle={config.title}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </>
              )}


              {/* Pagination */}
              {totalPages > 1 && (
                <div className="mt-10 flex items-center justify-center gap-1.5 flex-wrap">
                  <button
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="px-3 h-9 rounded-lg text-sm font-medium text-[#475467] hover:bg-gray-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Precedent
                  </button>

                  {visiblePages[0] > 1 && (
                    <>
                      <button
                        onClick={() => setCurrentPage(1)}
                        className="w-9 h-9 rounded-lg text-sm font-medium text-[#475467] hover:bg-gray-100 transition-colors"
                      >
                        1
                      </button>
                      {visiblePages[0] > 2 && <span className="px-1 text-[#667085]">...</span>}
                    </>
                  )}

                  {visiblePages.map((n) => (
                    <button
                      key={n}
                      onClick={() => setCurrentPage(n)}
                      className={`w-9 h-9 rounded-lg text-sm transition-colors ${n === currentPage ? "text-white font-bold" : "font-medium text-[#475467] hover:bg-gray-100"
                        }`}
                      style={n === currentPage ? { backgroundColor: config.color } : {}}
                    >
                      {n}
                    </button>
                  ))}

                  {visiblePages[visiblePages.length - 1] < totalPages && (
                    <>
                      {visiblePages[visiblePages.length - 1] < totalPages - 1 && (
                        <span className="px-1 text-[#667085]">...</span>
                      )}
                      <button
                        onClick={() => setCurrentPage(totalPages)}
                        className="w-9 h-9 rounded-lg text-sm font-medium text-[#475467] hover:bg-gray-100 transition-colors"
                      >
                        {totalPages}
                      </button>
                    </>
                  )}

                  <button
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="ml-1 px-3 h-9 rounded-lg text-sm font-medium text-[#475467] hover:bg-gray-100 transition-colors flex items-center gap-1 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Suivant <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>

            <aside className="lg:col-span-4">
              <div className="sticky top-20 space-y-8">
                {/* PDF Edition of the Day - PERSISTENT */}
                <DailyEditionWidget />


                {layoutFamily === "magazine" && (
                  <div className="rounded-xl border border-gray-200 p-5">
                    <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b border-gray-200 flex items-center gap-2">
                      <Sparkles className="w-4 h-4" style={{ color: config.color }} />
                      A ne pas manquer
                    </h3>
                    <div className="space-y-2">
                      {config.topArticles.slice(0, 3).map((item) => (
                        <Link key={item} href="/article" className="block rounded-lg border border-gray-100 px-3 py-2 text-sm font-medium text-[#344054] hover:bg-gray-50 transition-colors">
                          {item}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                {/* Newsletter */}
                <div className="rounded-xl p-5 border border-gray-100" style={{ backgroundColor: config.colorLight }}>
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-2">{config.newsletterTitle}</h3>
                  <p className="text-xs text-[#475467] mb-4">{config.newsletterDesc}</p>
                  <form className="space-y-2" onSubmit={(e) => e.preventDefault()}>
                    <input type="email" placeholder="Votre adresse e-mail" className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2" style={{ "--tw-ring-color": config.color } as React.CSSProperties} />
                    <button type="submit" className="w-full py-2.5 text-white text-sm font-bold rounded-lg transition-colors hover:opacity-90" style={{ backgroundColor: config.color }}>
                      S'inscrire gratuitement
                    </button>
                  </form>
                </div>

                {/* Ad Space */}
                <AdPlaceholder format="300×250" variant="box" className="w-full" />

                {/* Les plus lus */}
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b border-gray-200 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4" style={{ color: config.color }} />
                    Les plus lus — {config.title}
                  </h3>
                  <div className="space-y-4">
                    {config.topArticles.map((title: string, i: number) => (
                      <Link key={i} href="/article" className="flex items-start gap-3 group">
                        <span className="text-2xl font-black leading-none w-7 flex-shrink-0 transition-colors" style={{ color: "#E4E7EC" }}
                          onMouseEnter={(e) => (e.currentTarget.style.color = config.color)}
                          onMouseLeave={(e) => (e.currentTarget.style.color = "#E4E7EC")}
                        >{i + 1}</span>
                        <p
                          className="text-sm font-medium text-[#1D2939] leading-snug transition-colors"
                          onMouseEnter={(e) => (e.currentTarget.style.color = config.color)}
                          onMouseLeave={(e) => (e.currentTarget.style.color = "#1D2939")}
                        >
                          {title}
                        </p>
                      </Link>
                    ))}
                  </div>
                </div>

                {/* Other Rubrics */}
                <div className="bg-white rounded-xl border border-gray-200 p-5">
                  <h3 className="text-sm font-black text-[#1D2939] uppercase tracking-wider mb-4 pb-3 border-b border-gray-200 flex items-center gap-2">
                    <Newspaper className="w-4 h-4 text-[#667085]" />
                    Autres rubriques
                  </h3>
                  <div className="space-y-1.5">
                    {Object.values(rubricConfigs)
                      .filter((r) => r.slug !== detectedSlug)
                      .map((r) => (
                        <Link key={r.slug} href={`/${r.slug}`} className="flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors group">
                          <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: r.color }} />
                          <span className="text-sm font-medium text-[#475467] group-hover:text-[#1D2939] transition-colors">{r.title}</span>
                          <ChevronRight className="w-3 h-3 text-gray-300 ml-auto" />
                        </Link>
                      ))}
                  </div>
                </div>

                {/* Abonnement CTA */}
                <div className="rounded-xl p-5 text-white relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${config.color}, #066833)` }}>
                  <div className="absolute top-0 right-0 w-24 h-24 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
                  <h3 className="font-bold text-lg mb-2 relative">Accès illimité</h3>
                  <p className="text-white/80 text-sm mb-4 relative">Lisez sans limites tous les articles premium de {config.title}.</p>
                  <Link href="/subscription" className="relative block text-center px-4 py-2.5 bg-[#F21F26] hover:bg-[#C9171D] text-white font-bold text-sm rounded-lg transition-colors">
                    S'abonner dès 26 250 FCFA/6 mois
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
