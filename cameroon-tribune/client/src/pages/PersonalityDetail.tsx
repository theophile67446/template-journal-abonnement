import { useState } from "react";
import {
  ChevronRight, ArrowLeft, Crown, Eye, Calendar, MapPin, Briefcase,
  FileText, Users, TrendingUp, ExternalLink, Clock, Star, Share2,
  BookOpen, Award, Building2, GraduationCap, Globe, ChevronDown,
  Bookmark, BookmarkCheck, Download, Link2
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import { Link, useParams } from "wouter";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";
import { ShareButtons } from "@/components/ShareButtons";
import { useFavorites } from "@/hooks/useFavorites";
import PersonalityAvatar, { PersonalityAvatarLarge, PersonalityAvatarCompact } from "@/components/PersonalityAvatar";
import {
  GOVERNMENT_PAGE_NAME,
  getGovernmentEventById,
  getGovernmentFunctionById,
  getGovernmentProfileBridge,
} from "@/lib/governmentData";

/**
 * FICHE PERSONNALITÉ DÉTAILLÉE — Cameroon Tribune
 * 
 * Page premium avec :
 * - Header premium (photo, nom, fonction, badge institutionnel)
 * - Section "En ce moment" (activité récente liée à l'actualité)
 * - Articles associés (liés automatiquement)
 * - Biographie structurée et lisible
 * - Timeline de carrière (événements clés, nominations)
 * - Documents officiels liés (PDF, communiqués)
 * - Réseau de relations (personnalités associées)
 */

// ═══════════════════════════════════════
// DONNÉES MOCK — Profil détaillé
// ═══════════════════════════════════════

const PERSONALITY_DATA: Record<string, any> = {
  "paul-biya": {
    id: "paul-biya",
    name: "Paul BIYA",
    function: "Président de la République du Cameroun",
    institution: "Présidence de la République",
    badge: "Chef de l'État",
    badgeColor: "#066833",
    photo: "/images/personalities/paul-biya.jpg",
    location: "Yaoundé, Cameroun",
    birthDate: "13 février 1933",
    birthPlace: "Mvomeka'a, Région du Sud",
    nationality: "Camerounaise",
    views: 45200,
    articlesCount: 342,
    tags: ["Présidentiel", "Diplomatie", "Gouvernance"],
    bio: `Paul Biya est le Président de la République du Cameroun depuis le 6 novembre 1982. Avant d'accéder à la magistrature suprême, il a occupé le poste de Premier Ministre de 1975 à 1982 sous la présidence d'Ahmadou Ahidjo.\n\nDiplômé de l'Institut d'Études Politiques de Paris et de l'Institut des Hautes Études d'Outre-Mer, Paul Biya a consacré sa carrière au service de l'État camerounais. Son parcours politique est marqué par une ascension progressive au sein de l'administration publique.\n\nSous sa présidence, le Cameroun a connu des transformations majeures : l'instauration du multipartisme en 1990, la révision constitutionnelle de 1996 instituant un Sénat et des régions, et de nombreux projets d'infrastructure visant à faire du Cameroun un pays émergent à l'horizon 2035.`,
    currentActivity: {
      title: "Audience avec le Nonce apostolique en préparation de la visite du Pape Léon XIV",
      date: "24 Mars 2026",
      description: "Le Président de la République a reçu en audience le Nonce apostolique au Cameroun pour finaliser les préparatifs de la visite historique du Pape Léon XIV prévue en avril 2026. Cette visite s'inscrit dans le cadre du renforcement des relations entre le Cameroun et le Saint-Siège.",
      category: "Diplomatie",
    },
    timeline: [
      { year: "2025", event: "Participation au Sommet de l'Union Africaine à Addis-Abeba", type: "international" },
      { year: "2024", event: "Inauguration de l'autoroute Yaoundé-Douala (Phase 2)", type: "infrastructure" },
      { year: "2022", event: "Organisation de la CAN 2021 au Cameroun", type: "sport" },
      { year: "2018", event: "Réélection à la Présidence de la République", type: "election" },
      { year: "2016", event: "Lancement du Plan d'Urgence Triennal", type: "economie" },
      { year: "2011", event: "Réélection à la Présidence de la République", type: "election" },
      { year: "2008", event: "Révision constitutionnelle", type: "politique" },
      { year: "1996", event: "Nouvelle Constitution : création du Sénat et des Régions", type: "politique" },
      { year: "1992", event: "Première élection présidentielle multipartite", type: "election" },
      { year: "1990", event: "Instauration du multipartisme", type: "politique" },
      { year: "1982", event: "Accession à la Présidence de la République", type: "nomination" },
      { year: "1975", event: "Nomination comme Premier Ministre", type: "nomination" },
    ],
    relatedArticles: [
      {
        id: "1",
        title: "Visite du Pape Léon XIV : le Cameroun se prépare à un événement historique",
        date: "24 Mar 2026",
        category: "Présidentiel",
        categoryColor: "#066833",
        isPremium: true,
        image: "https://images.unsplash.com/photo-1555848962-6e79363ec58f?w=300&h=200&fit=crop",
      },
      {
        id: "2",
        title: "MC14 de l'OMC à Yaoundé : les enjeux pour le Cameroun",
        date: "22 Mar 2026",
        category: "Économie",
        categoryColor: "#0A8A43",
        isPremium: false,
        image: "https://images.unsplash.com/photo-1541872703-74c5e44368f9?w=300&h=200&fit=crop",
      },
      {
        id: "3",
        title: "Conseil des ministres : nouvelles mesures pour l'agriculture",
        date: "20 Mar 2026",
        category: "Politique",
        categoryColor: "#066833",
        isPremium: false,
        image: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=300&h=200&fit=crop",
      },
      {
        id: "4",
        title: "Diplomatie : le Cameroun renforce ses liens avec l'Union Européenne",
        date: "18 Mar 2026",
        category: "International",
        categoryColor: "#1FA9E1",
        isPremium: true,
        image: "https://images.unsplash.com/photo-1526470608268-f674ce90ebd4?w=300&h=200&fit=crop",
      },
    ],
    documents: [
      { title: "Discours à la Nation — 31 décembre 2025", type: "PDF", size: "2.4 Mo", date: "31 Déc 2025" },
      { title: "Communiqué — Visite du Pape Léon XIV", type: "PDF", size: "1.1 Mo", date: "20 Mar 2026" },
      { title: "Décret N°2026/045 — Nominations", type: "PDF", size: "890 Ko", date: "15 Mar 2026" },
      { title: "Discours d'ouverture — Sommet UA 2025", type: "PDF", size: "1.8 Mo", date: "10 Fév 2025" },
    ],
    relatedPersonalities: [
      {
        id: "joseph-dion-ngute",
        name: "Joseph DION NGUTE",
        function: "Premier Ministre",
        photo: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face",
        badge: "Premier Ministre",
        badgeColor: "#066833",
        relation: "Nommé par",
      },
      {
        id: "ferdinand-ngoh-ngoh",
        name: "Ferdinand NGOH NGOH",
        function: "SG/PR",
        photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop&crop=face",
        badge: "SG/PR",
        badgeColor: "#066833",
        relation: "Collaborateur direct",
      },
      {
        id: "louis-paul-motaze",
        name: "Louis Paul MOTAZE",
        function: "Ministre des Finances",
        photo: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=200&h=200&fit=crop&crop=face",
        badge: "Ministre",
        badgeColor: "#0A8A43",
        relation: "Membre du gouvernement",
      },
      {
        id: "rene-sadi",
        name: "René Emmanuel SADI",
        function: "Ministre de la Communication",
        photo: "https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=200&h=200&fit=crop&crop=face",
        badge: "Communication",
        badgeColor: "#066833",
        relation: "Porte-parole",
      },
    ],
  },
};

// Default profile for any ID not in the map
const DEFAULT_PROFILE = {
  id: "default",
  name: "Personnalité",
  function: "Fonction officielle",
  institution: "Institution",
  badge: "Profil",
  badgeColor: "#0A8A43",
  category: "politique",
  photo: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&h=600&fit=crop&crop=face",
  location: "Cameroun",
  birthDate: "—",
  birthPlace: "—",
  nationality: "Camerounaise",
  views: 0,
  articlesCount: 0,
  tags: [],
  bio: "Biographie en cours de rédaction.",
  currentActivity: {
    title: "Activité récente",
    date: "Mars 2026",
    description: "Informations en cours de mise à jour.",
    category: "Actualité",
  },
  timeline: [],
  relatedArticles: [],
  documents: [],
  relatedPersonalities: [],
};

interface DirectoryProfileSeed {
  id: string;
  name: string;
  function: string;
  institution: string;
  sector: "gouvernement" | "entreprises" | "sports" | "culture" | "education" | "international";
  badge: string;
  badgeColor: string;
  photo: string;
  views: number;
  articlesCount: number;
  lastActivity: string;
  lastActivityDate: string;
  tags: string[];
}

const DIRECTORY_PROFILE_SEEDS: DirectoryProfileSeed[] = [
  {
    id: "joseph-dion-ngute",
    name: "Joseph DION NGUTE",
    function: "Premier Ministre, Chef du Gouvernement",
    institution: "Primature",
    sector: "gouvernement",
    badge: "Premier Ministre",
    badgeColor: "#066833",
    photo: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=400&h=400&fit=crop&crop=face",
    views: 28700,
    articlesCount: 187,
    lastActivity: "Conseil de cabinet sur les preparatifs de la MC14 de l'OMC",
    lastActivityDate: "23 Mar 2026",
    tags: ["Gouvernement", "Economie", "MC14"],
  },
  {
    id: "ferdinand-ngoh-ngoh",
    name: "Ferdinand NGOH NGOH",
    function: "Secretaire General de la Presidence de la Republique",
    institution: "Presidence de la Republique",
    sector: "gouvernement",
    badge: "SG/PR",
    badgeColor: "#066833",
    photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=400&h=400&fit=crop&crop=face",
    views: 18400,
    articlesCount: 124,
    lastActivity: "Coordination des preparatifs de la visite apostolique du Pape",
    lastActivityDate: "22 Mar 2026",
    tags: ["Presidentiel", "Administration"],
  },
  {
    id: "louis-paul-motaze",
    name: "Louis Paul MOTAZE",
    function: "Ministre des Finances",
    institution: "Ministere des Finances",
    sector: "gouvernement",
    badge: "Ministre",
    badgeColor: "#0A8A43",
    photo: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=400&h=400&fit=crop&crop=face",
    views: 15800,
    articlesCount: 98,
    lastActivity: "Presentation du budget revise 2026 devant l'Assemblee nationale",
    lastActivityDate: "21 Mar 2026",
    tags: ["Economie", "Budget", "Finances"],
  },
  {
    id: "samuel-etoo",
    name: "Samuel ETO'O",
    function: "President de la FECAFOOT",
    institution: "FECAFOOT",
    sector: "sports",
    badge: "Sports",
    badgeColor: "#0A8A43",
    photo: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?w=400&h=400&fit=crop&crop=face",
    views: 52300,
    articlesCount: 215,
    lastActivity: "Annonce du nouveau selectionneur des Lions Indomptables",
    lastActivityDate: "20 Mar 2026",
    tags: ["Sports", "Football", "FECAFOOT"],
  },
  {
    id: "celestin-tawamba",
    name: "Celestin TAWAMBA",
    function: "President du GICAM",
    institution: "GICAM",
    sector: "entreprises",
    badge: "Patronat",
    badgeColor: "#1FA9E1",
    photo: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400&h=400&fit=crop&crop=face",
    views: 9800,
    articlesCount: 67,
    lastActivity: "Forum economique Cameroun-France : signature de 12 accords commerciaux",
    lastActivityDate: "19 Mar 2026",
    tags: ["Economie", "Entreprises", "GICAM"],
  },
  {
    id: "narcisse-mouelle-kombi",
    name: "Narcisse MOUELLE KOMBI",
    function: "Ministre des Arts et de la Culture",
    institution: "MINAC",
    sector: "culture",
    badge: "Culture",
    badgeColor: "#E8C21A",
    photo: "https://images.unsplash.com/photo-1531384441138-2736e62e0919?w=400&h=400&fit=crop&crop=face",
    views: 7200,
    articlesCount: 45,
    lastActivity: "Inauguration du nouveau Musee National du Cameroun",
    lastActivityDate: "18 Mar 2026",
    tags: ["Culture", "Patrimoine", "Arts"],
  },
  {
    id: "fame-ndongo",
    name: "Jacques FAME NDONGO",
    function: "Ministre de l'Enseignement Superieur",
    institution: "MINESUP",
    sector: "education",
    badge: "Education",
    badgeColor: "#0A8A43",
    photo: "https://images.unsplash.com/photo-1552058544-f2b08422138a?w=400&h=400&fit=crop&crop=face",
    views: 11200,
    articlesCount: 89,
    lastActivity: "Rentree academique 2026 : nouvelles mesures pour les universites d'Etat",
    lastActivityDate: "17 Mar 2026",
    tags: ["Education", "Universites", "Recherche"],
  },
  {
    id: "rene-sadi",
    name: "Rene Emmanuel SADI",
    function: "Ministre de la Communication",
    institution: "MINCOM",
    sector: "gouvernement",
    badge: "Communication",
    badgeColor: "#066833",
    photo: "https://images.unsplash.com/photo-1566492031773-4f4e44671857?w=400&h=400&fit=crop&crop=face",
    views: 8900,
    articlesCount: 76,
    lastActivity: "Conference de presse sur la regulation des medias numeriques",
    lastActivityDate: "16 Mar 2026",
    tags: ["Communication", "Medias", "Regulation"],
  },
  {
    id: "dieudonne-ivaha-diboua",
    name: "Dieudonne IVAHA DIBOUA",
    function: "Gouverneur de la Region du Littoral",
    institution: "Gouvernorat du Littoral",
    sector: "gouvernement",
    badge: "Gouverneur",
    badgeColor: "#0A8A43",
    photo: "https://images.unsplash.com/photo-1580489944761-15a19d654956?w=400&h=400&fit=crop&crop=face",
    views: 6500,
    articlesCount: 34,
    lastActivity: "Plan d'urgence contre les inondations a Douala",
    lastActivityDate: "15 Mar 2026",
    tags: ["Regions", "Littoral", "Douala"],
  },
  {
    id: "vera-songwe",
    name: "Vera SONGWE",
    function: "Economiste, Ancienne Secretaire Executive de la CEA",
    institution: "Nations Unies / CEA",
    sector: "international",
    badge: "International",
    badgeColor: "#1FA9E1",
    photo: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=400&h=400&fit=crop&crop=face",
    views: 13400,
    articlesCount: 56,
    lastActivity: "Keynote au Forum Economique Mondial sur la dette africaine",
    lastActivityDate: "14 Mar 2026",
    tags: ["International", "Economie", "ONU"],
  },
  {
    id: "blaise-djounang",
    name: "Blaise DJOUNANG",
    function: "Fondateur & CEO, Kiro'o Games",
    institution: "Kiro'o Games",
    sector: "entreprises",
    badge: "Tech",
    badgeColor: "#1FA9E1",
    photo: "https://images.unsplash.com/photo-1507591064344-4c6ce005b128?w=400&h=400&fit=crop&crop=face",
    views: 8100,
    articlesCount: 23,
    lastActivity: "Levee de fonds de 5 milliards FCFA pour l'expansion en Afrique de l'Ouest",
    lastActivityDate: "12 Mar 2026",
    tags: ["Tech", "Startups", "Jeux video"],
  },
  {
    id: "theodore-datouo",
    name: "Theodore Datouo",
    function: "President de l'Assemblee nationale",
    institution: "Assemblee nationale",
    sector: "gouvernement",
    badge: "Assemblee",
    badgeColor: "#066833",
    photo: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face",
    views: 18400,
    articlesCount: 18,
    lastActivity: "Election au bureau permanent avec 133 votes",
    lastActivityDate: "24 Mar 2026",
    tags: ["Politique", "Parlement", "Assemblee nationale"],
  },
  {
    id: "aboubakary-abdoulaye",
    name: "Aboubakary Abdoulaye",
    function: "President du Senat",
    institution: "Senat",
    sector: "gouvernement",
    badge: "Senat",
    badgeColor: "#066833",
    photo: "https://images.unsplash.com/photo-1560250097-0b93528c311a?w=200&h=200&fit=crop&crop=face",
    views: 15200,
    articlesCount: 15,
    lastActivity: "Nouvelles ambitions institutionnelles pour le Senat",
    lastActivityDate: "24 Mar 2026",
    tags: ["Politique", "Senat", "Institutions"],
  },
];

function buildDirectoryProfile(seed: DirectoryProfileSeed) {
  const categoryMap: Record<DirectoryProfileSeed["sector"], "politique" | "economie" | "societe" | "international" | "sports" | "culture"> = {
    gouvernement: "politique",
    entreprises: "economie",
    sports: "sports",
    culture: "culture",
    education: "societe",
    international: "international",
  };

  const timelineTypeMap: Record<DirectoryProfileSeed["sector"], string> = {
    gouvernement: "politique",
    entreprises: "economie",
    sports: "sport",
    culture: "politique",
    education: "politique",
    international: "international",
  };

  const yearMatch = seed.lastActivityDate.match(/\d{4}/);
  const activityYear = yearMatch ? yearMatch[0] : "2026";
  const primaryTag = seed.tags[0] || seed.badge;

  return {
    ...DEFAULT_PROFILE,
    id: seed.id,
    name: seed.name,
    function: seed.function,
    institution: seed.institution,
    badge: seed.badge,
    badgeColor: seed.badgeColor,
    category: categoryMap[seed.sector],
    photo: seed.photo,
    views: seed.views,
    articlesCount: seed.articlesCount,
    tags: seed.tags,
    bio: [
      `${seed.name} figure dans l'espace Personnalites de Cameroon Tribune comme ${seed.function}, rattache a ${seed.institution}.`,
      `Le profil est suivi dans les contenus editoriaux du site autour de ${seed.tags.join(", ")}.`,
      `Derniere activite signalee dans l'annuaire : ${seed.lastActivity} (${seed.lastActivityDate}).`,
    ].join("\n\n"),
    currentActivity: {
      title: seed.lastActivity,
      date: seed.lastActivityDate,
      description:
        "Cette fiche reprend les informations deja presentes dans l'annuaire editorial des personnalites et prolonge l'acces au profil sans ajouter de nouveaux faits.",
      category: primaryTag,
    },
    timeline: [
      {
        year: activityYear,
        event: seed.lastActivity,
        type: timelineTypeMap[seed.sector],
      },
    ],
  };
}

function mergeRelatedPersonalities(primary: any[] = [], secondary: any[] = []) {
  return Array.from(
    new Map(
      [...primary, ...secondary]
        .filter(Boolean)
        .map((item) => [item.id, item])
    ).values()
  );
}

const TIMELINE_COLORS: Record<string, string> = {
  nomination: "#066833",
  election: "#0A8A43",
  politique: "#1FA9E1",
  international: "#1FA9E1",
  economie: "#E8C21A",
  infrastructure: "#0A8A43",
  sport: "#F21F26",
};

export default function PersonalityDetail() {
  const params = useParams<{ id: string }>();
  const personalityId = params.id || "";
  const hasEditorialProfile = Boolean(PERSONALITY_DATA[personalityId]);
  const directoryProfile = DIRECTORY_PROFILE_SEEDS.find((profile) => profile.id === personalityId);
  const governmentProfile = getGovernmentProfileBridge(personalityId);
  const basePersonality =
    PERSONALITY_DATA[personalityId] ||
    (directoryProfile
      ? buildDirectoryProfile(directoryProfile)
      : {
          ...DEFAULT_PROFILE,
          name: decodeURIComponent(personalityId).replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
        });
  const personality = governmentProfile
    ? {
        ...basePersonality,
        ...governmentProfile,
        bio: hasEditorialProfile ? basePersonality.bio : governmentProfile.bio,
        currentActivity: hasEditorialProfile ? basePersonality.currentActivity : governmentProfile.currentActivity,
        timeline:
          hasEditorialProfile || (basePersonality.timeline?.length || 0) > 1
            ? basePersonality.timeline
            : governmentProfile.timeline,
        relatedArticles:
          basePersonality.relatedArticles?.length > 0
            ? basePersonality.relatedArticles
            : governmentProfile.relatedArticles,
        documents:
          basePersonality.documents?.length > 0 ? basePersonality.documents : governmentProfile.documents,
        relatedPersonalities: mergeRelatedPersonalities(
          basePersonality.relatedPersonalities,
          governmentProfile.relatedPersonalities
        ),
        tags: Array.from(new Set([...(basePersonality.tags || []), ...(governmentProfile.tags || [])])),
        governmentHistory: governmentProfile.governmentHistory,
        governmentPageHref: governmentProfile.governmentPageHref,
      }
    : basePersonality;
  
  const [activeTab, setActiveTab] = useState<"bio" | "timeline" | "articles" | "documents" | "network">("bio");
  const [showFullBio, setShowFullBio] = useState(false);
  const [showAllTimeline, setShowAllTimeline] = useState(false);

  const tabs = [
    { id: "bio" as const, label: "Biographie", icon: BookOpen },
    { id: "timeline" as const, label: "Parcours", icon: Calendar },
    { id: "articles" as const, label: `Articles (${personality.relatedArticles.length})`, icon: FileText },
    { id: "documents" as const, label: `Documents (${personality.documents.length})`, icon: Download },
    { id: "network" as const, label: "Réseau", icon: Users },
  ];

  const visibleTimeline = showAllTimeline ? personality.timeline : personality.timeline.slice(0, 6);

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      {/* ═══════════════════════════════════════
          HEADER PREMIUM — Profil
      ═══════════════════════════════════════ */}
      <section className="bg-gradient-to-br from-[#1D2939] via-[#2d3a4a] to-[#1D2939] relative overflow-hidden">
        {/* Subtle pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
        {/* Green accent bar */}
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[#066833] via-[#0A8A43] to-[#066833]" />

        <div className="max-w-[1280px] mx-auto px-4 lg:px-8 pt-8 pb-10 relative z-10">
          {/* Breadcrumb + back */}
          <div className="flex items-center justify-between mb-8">
            <nav className="flex items-center gap-2 text-xs text-gray-400">
              <Link href="/" className="hover:text-white transition-colors">Accueil</Link>
              <ChevronRight className="w-3 h-3" />
              <Link href="/personnalites" className="hover:text-white transition-colors">Personnalités</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-white font-medium">{personality.name}</span>
            </nav>
            <Link href="/personnalites" className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition-colors">
              <ArrowLeft className="w-3.5 h-3.5" /> Retour
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Photo */}
            <div className="lg:col-span-3 flex justify-center lg:justify-start">
              <div className="relative">
                <div className="flex justify-center">
                  <PersonalityAvatarLarge
                    name={personality.name}
                    title={personality.function}
                    category={personality.category || "politique"}
                    imageUrl={personality.photo}
                    enableRealImages={personality.id === 'paul-biya'}
                  />
                </div>
                <div
                  className="absolute -bottom-3 left-1/2 -translate-x-1/2 px-4 py-1.5 rounded-full text-white text-xs font-bold shadow-lg whitespace-nowrap"
                  style={{ backgroundColor: personality.badgeColor }}
                >
                  {personality.badge}
                </div>
              </div>
            </div>

            {/* Info */}
            <div className="lg:col-span-9">
              <h1 className="text-3xl lg:text-4xl font-bold text-white mb-2">{personality.name}</h1>
              <p className="text-lg text-gray-300 mb-1 font-medium">{personality.function}</p>
              <p className="text-sm text-gray-400 mb-5 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5" /> {personality.institution}
              </p>

              {/* Quick info */}
              <div className="flex flex-wrap gap-4 mb-5 text-xs text-gray-400">
                {personality.birthDate !== "—" && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" /> Né le {personality.birthDate}
                  </span>
                )}
                {personality.birthPlace !== "—" && (
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> {personality.birthPlace}
                  </span>
                )}
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" /> {personality.nationality}
                </span>
              </div>

              {/* Tags */}
              <div className="flex flex-wrap gap-2 mb-5">
                {personality.tags.map((tag: string) => (
                  <span key={tag} className="px-2.5 py-1 bg-white/10 text-gray-300 text-xs font-medium rounded-lg">
                    {tag}
                  </span>
                ))}
              </div>

              {/* Stats + actions */}
              <div className="flex flex-wrap items-center gap-4">
                <div className="flex items-center gap-6 text-sm">
                  <div>
                    <span className="text-xl font-bold text-white">{personality.articlesCount}</span>
                    <span className="text-gray-400 ml-1.5 text-xs">articles</span>
                  </div>
                  <div className="w-px h-6 bg-white/10" />
                  <div>
                    <span className="text-xl font-bold text-white">{(personality.views / 1000).toFixed(1)}k</span>
                    <span className="text-gray-400 ml-1.5 text-xs">consultations</span>
                  </div>
                </div>
                <div className="ml-auto flex items-center gap-2">
                  <ShareButtons
                    url={`/personnalite/${personality.id}`}
                    title={`${personality.name} — ${personality.function}`}
                    description={`Découvrez le profil détaillé de ${personality.name}, ${personality.function}.`}
                    rubrique={personality.category || "politique"}
                    variant="compact"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          EN CE MOMENT — Activité récente
      ═══════════════════════════════════════ */}
      {personality.currentActivity && (
        <ScrollReveal variant="fadeUp">
          <section className="max-w-[1280px] mx-auto px-4 lg:px-8 -mt-6 relative z-20 mb-8">
            <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-5 lg:p-6">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-2 h-2 bg-[#F21F26] rounded-full animate-pulse" />
                <span className="text-xs font-bold text-[#F21F26] uppercase tracking-wider">En ce moment</span>
                <span className="text-xs text-[#667085] ml-auto">{personality.currentActivity.date}</span>
                <span className="px-2 py-0.5 bg-[#F8F8F5] text-[#475467] text-[10px] font-bold rounded">
                  {personality.currentActivity.category}
                </span>
              </div>
              <h2 className="text-lg font-bold text-[#1D2939] mb-2">{personality.currentActivity.title}</h2>
              <p className="text-sm text-[#475467] leading-relaxed">{personality.currentActivity.description}</p>
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* ═══════════════════════════════════════
          NAVIGATION PAR ONGLETS
      ═══════════════════════════════════════ */}
      <section className="bg-white border-b border-gray-200 sticky top-[52px] z-30">
        <div className="max-w-[1280px] mx-auto px-4 lg:px-8">
          <div className="flex overflow-x-auto no-scrollbar">
            {tabs.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`flex items-center gap-1.5 px-4 py-3.5 text-sm font-medium whitespace-nowrap border-b-2 transition-all ${
                  activeTab === id
                    ? "border-[#0A8A43] text-[#0A8A43]"
                    : "border-transparent text-[#667085] hover:text-[#1D2939]"
                }`}
              >
                <Icon className="w-4 h-4" />
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════════════════════════════
          CONTENU DES ONGLETS
      ═══════════════════════════════════════ */}
      <div className="max-w-[1280px] mx-auto px-4 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Main content */}
          <div className="lg:col-span-8">

            {/* TAB: Biographie */}
            {activeTab === "bio" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-4 flex items-center gap-2">
                    <BookOpen className="w-5 h-5 text-[#0A8A43]" />
                    Biographie
                  </h2>
                  <div className={`prose prose-sm max-w-none text-[#475467] leading-relaxed ${!showFullBio ? "max-h-[300px] overflow-hidden relative" : ""}`}
                    style={{ fontFamily: "'Merriweather', serif" }}
                  >
                    {personality.bio.split("\n\n").map((paragraph: string, i: number) => (
                      <p key={i} className="mb-4">{paragraph}</p>
                    ))}
                    {!showFullBio && (
                      <div className="absolute bottom-0 left-0 right-0 h-24 bg-gradient-to-t from-white to-transparent" />
                    )}
                  </div>
                  <button
                    onClick={() => setShowFullBio(!showFullBio)}
                    className="mt-4 text-sm font-bold text-[#0A8A43] hover:text-[#066833] transition-colors flex items-center gap-1"
                  >
                    {showFullBio ? "Réduire" : "Lire la biographie complète"}
                    <ChevronDown className={`w-4 h-4 transition-transform ${showFullBio ? "rotate-180" : ""}`} />
                  </button>

                  {/* Key facts */}
                  <div className="mt-6 pt-6 border-t border-gray-100">
                    <h3 className="text-sm font-bold text-[#1D2939] mb-3 uppercase tracking-wider">Informations clés</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {[
                        { label: "Fonction actuelle", value: personality.function },
                        { label: "Institution", value: personality.institution },
                        { label: "Date de naissance", value: personality.birthDate },
                        { label: "Lieu de naissance", value: personality.birthPlace },
                      ].map(({ label, value }) => (
                        <div key={label} className="flex flex-col p-3 bg-[#F8F8F5] rounded-lg">
                          <span className="text-[10px] font-bold text-[#667085] uppercase tracking-wider mb-0.5">{label}</span>
                          <span className="text-sm text-[#1D2939] font-medium">{value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {personality.governmentHistory?.length > 0 && (
                    <div className="mt-6 pt-6 border-t border-gray-100">
                      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div>
                          <h3 className="text-sm font-bold text-[#1D2939] uppercase tracking-wider">
                            Historique des fonctions
                          </h3>
                          <p className="mt-1 text-sm text-[#667085]">
                            Lecture chronologique des mandats et des changements de poste documentés.
                          </p>
                        </div>
                        {personality.governmentPageHref && (
                          <Link
                            href={personality.governmentPageHref}
                            className="inline-flex items-center gap-2 rounded-lg bg-[#F8F8F5] px-4 py-2 text-xs font-bold text-[#0A8A43] transition-colors hover:bg-green-50"
                          >
                            Voir {GOVERNMENT_PAGE_NAME}
                            <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
                          </Link>
                        )}
                      </div>

                      <div className="space-y-3">
                        {personality.governmentHistory.map((mandate: any) => {
                          const relatedFunction = getGovernmentFunctionById(mandate.functionId);
                          const relatedEvent = mandate.eventId ? getGovernmentEventById(mandate.eventId) : null;

                          return (
                            <div key={mandate.id} className="rounded-xl border border-gray-100 bg-[#F8F8F5] p-4">
                              <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                                <div>
                                  <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-[#667085]">
                                    <Briefcase className="w-3.5 h-3.5 text-[#0A8A43]" />
                                    <span>{mandate.startLabel}</span>
                                    {mandate.endLabel && <span>{`-> ${mandate.endLabel}`}</span>}
                                  </div>
                                  <h4 className="mt-2 text-sm font-bold text-[#1D2939]">
                                    {relatedFunction?.title || personality.function}
                                  </h4>
                                  <p className="mt-1 text-sm leading-relaxed text-[#475467]">{mandate.context}</p>
                                </div>
                                <div className="flex flex-col items-start gap-2 lg:items-end">
                                  {relatedEvent && (
                                    <span className="rounded-full bg-[#1FA9E1]/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[#1FA9E1]">
                                      {relatedEvent.title}
                                    </span>
                                  )}
                                  <Link
                                    href={`/gouvernement?fonction=${mandate.functionId}#fonctions`}
                                    className="text-xs font-bold text-[#0A8A43] transition-colors hover:text-[#066833]"
                                  >
                                    Voir ce poste
                                  </Link>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollReveal>
            )}

            {/* TAB: Timeline */}
            {activeTab === "timeline" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-[#0A8A43]" />
                    Parcours et événements clés
                  </h2>

                  <div className="relative">
                    {/* Vertical line */}
                    <div className="absolute left-[23px] top-2 bottom-2 w-0.5 bg-gray-200" />

                    {visibleTimeline.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-200 bg-[#F8F8F5] p-6 text-center">
                        <Calendar className="mx-auto mb-3 h-8 w-8 text-gray-300" />
                        <p className="text-sm text-[#667085]">Le parcours detaille sera complete au fur et a mesure des publications de reference.</p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {visibleTimeline.map((item: any, index: number) => (
                          <div key={index} className="flex gap-4 relative">
                            {/* Dot */}
                            <div className="flex-shrink-0 relative z-10">
                              <div
                                className="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-sm"
                                style={{ backgroundColor: TIMELINE_COLORS[item.type] || "#0A8A43" }}
                              >
                                {item.year}
                              </div>
                            </div>
                            {/* Content */}
                            <div className="flex-1 pb-1">
                              <div className="bg-[#F8F8F5] rounded-lg p-4 border border-gray-50 hover:border-gray-200 hover:shadow-sm transition-all">
                                <p className="text-sm text-[#1D2939] font-medium leading-relaxed">{item.event}</p>
                                <span className="inline-block mt-2 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider rounded text-white"
                                  style={{ backgroundColor: TIMELINE_COLORS[item.type] || "#0A8A43" }}
                                >
                                  {item.type}
                                </span>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {personality.timeline.length > 6 && (
                    <button
                      onClick={() => setShowAllTimeline(!showAllTimeline)}
                      className="mt-6 w-full py-3 text-sm font-bold text-[#0A8A43] bg-[#F8F8F5] rounded-lg hover:bg-green-50 transition-colors flex items-center justify-center gap-1"
                    >
                      {showAllTimeline ? "Voir moins" : `Voir tout le parcours (${personality.timeline.length} événements)`}
                      <ChevronDown className={`w-4 h-4 transition-transform ${showAllTimeline ? "rotate-180" : ""}`} />
                    </button>
                  )}
                </div>
              </ScrollReveal>
            )}

            {/* TAB: Articles liés */}
            {activeTab === "articles" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
                    <FileText className="w-5 h-5 text-[#0A8A43]" />
                    Articles associés
                  </h2>

                  <div className="space-y-4">
                    {personality.relatedArticles.length === 0 ? (
                      <div className="rounded-lg border border-dashed border-gray-200 bg-[#F8F8F5] p-6 text-center">
                        <FileText className="mx-auto mb-3 h-8 w-8 text-gray-300" />
                        <p className="text-sm text-[#667085]">Les articles relies a ce profil seront ajoutes a mesure qu'ils sont indexes sur le site.</p>
                      </div>
                    ) : (
                      personality.relatedArticles.map((article: any) => (
                        <Link
                          key={article.id}
                          href={article.slug ? `/article/${article.slug}` : "/article"}
                          className="group flex gap-4 p-3 rounded-lg hover:bg-[#F8F8F5] transition-colors border border-transparent hover:border-gray-100"
                        >
                          <div className="w-24 h-20 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                            <img src={article.image} alt="" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="text-[10px] font-bold uppercase tracking-wider" style={{ color: article.categoryColor }}>
                                {article.category}
                              </span>
                              {article.isPremium && (
                                <span className="flex items-center gap-0.5 px-1.5 py-0.5 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[8px] font-bold rounded">
                                  <Crown className="w-2.5 h-2.5" /> PREMIUM
                                </span>
                              )}
                            </div>
                            <h3 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors line-clamp-2 mb-1">
                              {article.title}
                            </h3>
                            <p className="text-[11px] text-[#667085]">{article.date}</p>
                          </div>
                        </Link>
                      ))
                    )}
                  </div>

                  <div className="mt-6 text-center">
                    <Link href={`/recherche?q=${encodeURIComponent(personality.name)}`} className="inline-flex px-6 py-2.5 bg-[#F8F8F5] text-[#0A8A43] font-bold text-sm rounded-lg hover:bg-green-50 transition-colors border border-gray-200">
                      Voir les references liees ({personality.articlesCount})
                    </Link>
                  </div>
                </div>
              </ScrollReveal>
            )}

            {/* TAB: Documents */}
            {activeTab === "documents" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
                    <Download className="w-5 h-5 text-[#0A8A43]" />
                    Documents officiels
                  </h2>

                  {personality.documents.length === 0 ? (
                    <div className="text-center py-12">
                      <FileText className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-[#667085]">Aucun document disponible pour le moment.</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {personality.documents.map((doc: any, index: number) => (
                        <div
                          key={index}
                          className="flex items-center gap-4 p-4 bg-[#F8F8F5] rounded-lg border border-gray-50 hover:border-gray-200 hover:shadow-sm transition-all group cursor-pointer"
                        >
                          <div className="w-10 h-10 bg-[#F21F26]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                            <FileText className="w-5 h-5 text-[#F21F26]" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors truncate">
                              {doc.title}
                            </p>
                            <p className="text-[11px] text-[#667085]">{doc.type} · {doc.size} · {doc.date}</p>
                          </div>
                          <Download className="w-4 h-4 text-[#667085] group-hover:text-[#0A8A43] transition-colors flex-shrink-0" />
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </ScrollReveal>
            )}

            {/* TAB: Réseau */}
            {activeTab === "network" && (
              <ScrollReveal variant="fadeUp">
                <div className="bg-white rounded-xl border border-gray-100 p-6 lg:p-8">
                  <h2 className="text-xl font-bold text-[#1D2939] mb-6 flex items-center gap-2">
                    <Users className="w-5 h-5 text-[#0A8A43]" />
                    Réseau de relations
                  </h2>

                  {personality.relatedPersonalities.length === 0 ? (
                    <div className="text-center py-12">
                      <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                      <p className="text-sm text-[#667085]">Réseau en cours de construction.</p>
                    </div>
                  ) : (
                    <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {personality.relatedPersonalities.map((rp: any) => (
                        <StaggerItem key={rp.id} variant="scaleIn">
                          <Link
                            href={`/personnalite/${rp.id}`}
                            className="group flex items-center gap-3 p-4 bg-[#F8F8F5] rounded-xl border border-gray-50 hover:border-[#0A8A43]/30 hover:shadow-md transition-all"
                          >
                            <div className="flex-shrink-0">
                              <PersonalityAvatar
                                name={rp.name}
                                category="politique"
                                imageUrl={rp.photo}
                                size="md"
                                enableRealImages={rp.id === 'paul-biya'}
                                className="w-14 h-14 rounded-xl"
                              />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h3 className="text-sm font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors truncate">
                                {rp.name}
                              </h3>
                              <p className="text-[11px] text-[#667085] truncate">{rp.function}</p>
                              <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 bg-white text-[10px] font-medium text-[#475467] rounded border border-gray-100">
                                <Link2 className="w-2.5 h-2.5" /> {rp.relation}
                              </span>
                            </div>
                            <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-[#0A8A43] transition-colors flex-shrink-0" />
                          </Link>
                        </StaggerItem>
                      ))}
                    </StaggerContainer>
                  )}
                </div>
              </ScrollReveal>
            )}
          </div>

          {/* ═══════════════════════════════════════
              SIDEBAR
          ═══════════════════════════════════════ */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Quick stats card */}
            <div className="bg-white rounded-xl border border-gray-100 p-5">
              <h3 className="text-sm font-bold text-[#1D2939] mb-4 uppercase tracking-wider">Statistiques</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085] flex items-center gap-1.5"><Eye className="w-3.5 h-3.5" /> Consultations</span>
                  <span className="text-sm font-bold text-[#1D2939]">{personality.views.toLocaleString("fr-FR")}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085] flex items-center gap-1.5"><FileText className="w-3.5 h-3.5" /> Articles liés</span>
                  <span className="text-sm font-bold text-[#1D2939]">{personality.articlesCount}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085] flex items-center gap-1.5"><Download className="w-3.5 h-3.5" /> Documents</span>
                  <span className="text-sm font-bold text-[#1D2939]">{personality.documents.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-[#667085] flex items-center gap-1.5"><Users className="w-3.5 h-3.5" /> Réseau</span>
                  <span className="text-sm font-bold text-[#1D2939]">{personality.relatedPersonalities.length} profils</span>
                </div>
              </div>
            </div>

            {personality.governmentPageHref && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <div className="mb-3 flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[#0A8A43]" />
                  <h3 className="text-sm font-bold uppercase tracking-wider text-[#1D2939]">
                    Suivi gouvernemental
                  </h3>
                </div>
                <p className="text-sm leading-relaxed text-[#667085]">
                  Retrouvez cette personnalite dans {GOVERNMENT_PAGE_NAME}, avec ses mandats relies,
                  ses changements de fonction et les comparaisons par periode.
                </p>
                <Link
                  href={personality.governmentPageHref}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#F8F8F5] px-4 py-3 text-sm font-bold text-[#0A8A43] transition-colors hover:bg-green-50"
                >
                  Ouvrir {GOVERNMENT_PAGE_NAME}
                  <ArrowLeft className="w-4 h-4 rotate-180" />
                </Link>
              </div>
            )}

            {/* Related personalities (quick) */}
            {personality.relatedPersonalities.length > 0 && (
              <div className="bg-white rounded-xl border border-gray-100 p-5">
                <h3 className="text-sm font-bold text-[#1D2939] mb-4 uppercase tracking-wider">Personnalités liées</h3>
                <div className="space-y-3">
                  {personality.relatedPersonalities.slice(0, 3).map((rp: any) => (
                    <Link
                      key={rp.id}
                      href={`/personnalite/${rp.id}`}
                      className="flex items-center gap-3 group"
                    >
                      <div className="flex-shrink-0">
                        <PersonalityAvatarCompact
                          name={rp.name}
                          category="politique"
                          imageUrl={rp.photo}
                          enableRealImages={rp.id === 'paul-biya'}
                        />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-[#1D2939] group-hover:text-[#0A8A43] transition-colors truncate">{rp.name}</p>
                        <p className="text-[10px] text-[#667085] truncate">{rp.function}</p>
                      </div>
                    </Link>
                  ))}
                </div>
                <button
                  onClick={() => setActiveTab("network")}
                  className="mt-3 w-full text-center text-xs font-bold text-[#0A8A43] hover:text-[#066833] transition-colors"
                >
                  Voir tout le réseau →
                </button>
              </div>
            )}

            {/* CTA Abonnement */}
            <div className="bg-gradient-to-br from-[#066833] to-[#0A8A43] rounded-xl p-5 text-center">
              <Crown className="w-8 h-8 text-[#E8C21A] mx-auto mb-3" />
              <h3 className="text-base font-bold text-white mb-2">Accès Premium</h3>
              <p className="text-xs text-green-100 mb-4 leading-relaxed">
                Accédez aux profils complets, documents officiels et analyses exclusives.
              </p>
              <Link
                href="/subscription"
                className="inline-block w-full py-2.5 bg-[#E8C21A] text-[#1D2939] font-bold text-sm rounded-lg hover:bg-[#d4af18] transition-colors"
              >
                S'abonner
              </Link>
            </div>

            {/* Pub */}
            <div className="bg-gray-100 rounded-xl h-[250px] flex items-center justify-center border border-gray-200">
              <div className="text-center">
                <p className="text-[10px] text-[#667085] uppercase tracking-wider mb-1">Publicité</p>
                <p className="text-xs text-[#667085]">300 × 250</p>
              </div>
            </div>
          </aside>
        </div>
      </div>

      <Footer />
    </div>
  );
}
