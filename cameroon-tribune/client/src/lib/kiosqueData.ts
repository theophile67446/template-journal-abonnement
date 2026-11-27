import { 
  Newspaper, 
  FileText, 
  Layers, 
  Users, 
  Star,
  BookOpen
} from "lucide-react";

export interface Edition {
  id: string;
  num: string;
  date: string;
  fullDate: Date;
  pages: number;
  price: number;
  coverUrl: string;
  previewUrl: string;
  publication: "Cameroon Tribune" | "Nyanga" | "CT Weekend";
  isPremium: boolean;
  fileSize: string;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  tagline: string;
  icon: any;
  color: string;
  bgLight: string;
  description: string;
  highlights: string[];
  pricing: {
    unit?: number;
    monthly?: number;
    semester?: number;
    annual: number;
  };
  type: "individual" | "team" | "corporate";
  maxUsers: number;
  popular?: boolean;
}

export const EDITIONS: Edition[] = [
  {
    id: "ct-12845",
    num: "N° 12.845 / 4064",
    date: "28 Mar 2026",
    fullDate: new Date(2026, 2, 28),
    pages: 32,
    price: 400,
    coverUrl: "/images/ct.jpeg",
    previewUrl: "/images/ct-preview.jpg",
    publication: "Cameroon Tribune",
    isPremium: true,
    fileSize: "12.4 MB"
  },
  {
    id: "ct-12844",
    num: "N° 12.844 / 4063",
    date: "27 Mar 2026",
    fullDate: new Date(2026, 2, 27),
    pages: 28,
    price: 400,
    coverUrl: "/images/ct.jpeg",
    previewUrl: "/images/ct-preview.jpg",
    publication: "Cameroon Tribune",
    isPremium: true,
    fileSize: "10.8 MB"
  },
  {
    id: "nyanga-154",
    num: "N° 154",
    date: "Mars 2026",
    fullDate: new Date(2026, 2, 1),
    pages: 64,
    price: 1000,
    coverUrl: "/images/ct.jpeg", // Using same placeholder for now
    previewUrl: "/images/ct-preview.jpg",
    publication: "Nyanga",
    isPremium: true,
    fileSize: "24.2 MB"
  },
  {
    id: "ctw-840",
    num: "Édition Spéciale Weekend",
    date: "21 Mar 2026",
    fullDate: new Date(2026, 2, 21),
    pages: 40,
    price: 500,
    coverUrl: "/images/ct.jpeg",
    previewUrl: "/images/ct-preview.jpg",
    publication: "CT Weekend",
    isPremium: true,
    fileSize: "15.1 MB"
  }
];

// Generate more archive items
for (let i = 1; i <= 20; i++) {
  const d = new Date(2026, 2, 26 - i);
  if (d.getDay() === 0) continue; // No paper on Sunday
  
  EDITIONS.push({
    id: `ct-${12844 - i}`,
    num: `N° ${12844 - i} / ${4063 - i}`,
    date: d.toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
    fullDate: d,
    pages: 32,
    price: 400,
    coverUrl: "/images/ct.jpeg",
    previewUrl: "/images/ct-preview.jpg",
    publication: "Cameroon Tribune",
    isPremium: true,
    fileSize: "11.5 MB"
  });
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "premium-articles",
    name: "Offre Numérique",
    tagline: "L'excellence de l'analyse",
    icon: FileText,
    color: "#0A8A43",
    bgLight: "#F0FFF4",
    description: "Accédez à l'intégralité de nos analyses exclusives, dossiers spéciaux et décryptages stratégiques sur le site web.",
    highlights: [
      "Décryptages premium illimités",
      "Dossiers d'enquête & data",
      "Ergonomie sans publicité",
      "Priorité sur les alertes info",
    ],
    pricing: {
      monthly: 3500,
      semester: 18000,
      annual: 33600,
    },
    type: "individual",
    maxUsers: 1,
  },
  {
    id: "journal-pdf",
    name: "Journal PDF",
    tagline: "L'autorité du quotidien",
    icon: Newspaper,
    color: "#1FA9E1",
    bgLight: "#EFF8FF",
    description: "Le quotidien officiel en version haute définition. L'intégralité du journal papier sur vos écrans dès 6h du matin.",
    highlights: [
      "Quotidien PDF dès l'aube",
      "Accès aux cahiers spéciaux",
      "Archives historiques (3 mois)",
      "Lecture Cloud sécurisée",
    ],
    pricing: {
      unit: 400,
      monthly: 4375,
      semester: 26250,
      annual: 52500,
    },
    type: "individual",
    maxUsers: 1,
  },
  {
    id: "combine",
    name: "Offre Intégrale",
    tagline: "L'autorité sans limites",
    icon: Layers,
    color: "#E8C21A",
    bgLight: "#FFFBEB",
    description: "La quintessence de l'offre Cameroon Tribune : accès illimité au site ET à l'ensemble du kiosque numérique.",
    highlights: [
      "Articles Premium illimités",
      "Quotidien PDF en HD dès 6h",
      "Archives complètes (1974-2026)",
      "Suppléments Nyanga & Weekend",
    ],
    pricing: {
      monthly: 6500,
      semester: 37500,
      annual: 72000,
    },
    type: "individual",
    maxUsers: 5,
    popular: true,
  },
  {
    id: "team-pack",
    name: "Team Pack",
    tagline: "Pour les TPE & Départements",
    icon: Users,
    color: "#1D2939",
    bgLight: "#F8F8F5",
    description: "Économisez jusqu'à 30% en abonnant votre équipe. Gestion centralisée des accès.",
    highlights: [
      "Jusqu'à 10 utilisateurs simultanés",
      "Facturation unique centralisée",
      "Tableau de bord administrateur",
      "Support dédié priorité 1",
    ],
    pricing: {
      annual: 250000,
    },
    type: "team",
    maxUsers: 10,
  },
  {
    id: "corporate",
    name: "Corporate Elite",
    tagline: "Solution Institutions & Grands Groupes",
    icon: Star,
    color: "#066833",
    bgLight: "#F0FFF4",
    description: "Accès illimité pour toute votre organisation. Intégration IP ou SSO possible.",
    highlights: [
      "Utilisateurs illimités",
      "Licence de diffusion interne",
      "Accès aux archives numériques",
      "Gestionnaire de compte dédié",
    ],
    pricing: {
      annual: 1200000,
    },
    type: "corporate",
    maxUsers: 9999,
  }
];

export const PROMO_CODES: Record<string, number> = {
  "CT2026": 0.20, // 20% discount
  "BIENVENUE": 0.50, // 50% discount on first period
  "DIASPORA": 0.15,
};
