export interface Job {
  id: string;
  title: string;
  company: string;
  companyLogo?: string;
  companyDescription?: string;
  companyWebsite?: string;
  location: string;
  type: "CDI" | "CDD" | "Stage" | "Consultant" | "Freelance";
  sector: string;
  publishDate: string;
  deadline: string;
  experience: string;
  salary?: string;
  description: string;
  featured?: boolean;
  isPremium?: boolean;
  isRemote?: boolean;
  tasks?: string[];
  requirements?: string[];
  benefits?: string[];
  email?: string;
}

export const MOCK_JOBS: Job[] = [
  {
    id: "JOB-2026-001",
    title: "Directeur des Systèmes d'Information (DSI)",
    company: "Société Nationale de Raffinage (SONARA)",
    location: "Limbe / Douala",
    type: "CDI",
    sector: "Technologie / Management",
    publishDate: "22 Mar 2026",
    deadline: "10 Avr 2026",
    experience: "10+ ans",
    salary: "Négociable",
    description: "Nous recherchons un expert visionnaire pour piloter la transformation numérique de la SONARA. Le candidat retenu sera responsable de l'alignement de la stratégie IT avec les objectifs business de l'entreprise.",
    featured: true,
    tasks: [
      "Définir et mettre en œuvre la stratégie numérique globale de l'entreprise.",
      "Superviser l'ensemble des infrastructures informatiques et de télécommunications.",
      "Garantir la sécurité des systèmes d'information et la protection des données.",
      "Gérer le budget de la direction informatique et optimiser les investissements technologiques.",
      "Manager une équipe multidisciplinaire d'ingénieurs et techniciens."
    ],
    requirements: [
      "Master (Bac+5) en Informatique ou Management des SI.",
      "Minimum 10 ans d'expérience dont 5 à un poste de direction.",
      "Expertise avérée en cybersécurité et architectures cloud.",
      "Maîtrise du français et de l'anglais (bilinguisme impératif).",
      "Qualités de leadership et excellente capacité de négociation."
    ],
    benefits: [
      "Voiture de fonction et logement de haut standing.",
      "Couverture santé complète pour la famille.",
      "Primes de performance annuelles significatives.",
      "Plan de retraite entreprise avantageux."
    ],
    email: "recrutement@sonara.cm"
  },
  {
    id: "JOB-2026-002",
    title: "Analyste de Crédit Senior",
    company: "Afriland First Bank",
    location: "Yaoundé",
    type: "CDI",
    sector: "Banque / Finance",
    publishDate: "20 Mar 2026",
    deadline: "05 Avr 2026",
    experience: "5-7 ans",
    salary: "Gamme A",
    description: "Évaluation des dossiers de financement pour les PMEs et grandes entreprises, analyse de risques et reporting financier au sein du leader bancaire camerounais.",
    tasks: [
      "Analyser la solvabilité des entreprises sollicitant des crédits.",
      "Rédiger des notes de synthèse et de recommandation pour le comité de crédit.",
      "Assurer le suivi du portefeuille de crédits et identifier les risques émergents.",
      "Participer à la structuration de financements complexes."
    ],
    requirements: [
      "Diplôme supérieur en Finance, Comptabilité ou Gestion (Bac+4/5).",
      "Expérience confirmée en analyse de crédit bancaire.",
      "Excellente maîtrise des outils d'analyse financière et d'Excel.",
      "Rigueur, intégrité et esprit d'analyse."
    ],
    benefits: [
      "Salaire compétitif avec 13ème mois.",
      "Prêt immobilier à taux préférentiel.",
      "Assurance groupe performante."
    ],
    email: "hr@afrilandfirstbank.com"
  },
  {
    id: "JOB-2026-003",
    title: "Ingénieur Génie Civil - Chef de Chantier",
    company: "Razel-Bec",
    location: "Bafoussam",
    type: "CDD",
    sector: "BTP / Construction",
    publishDate: "18 Mar 2026",
    deadline: "15 Avr 2026",
    experience: "3-5 ans",
    description: "Supervision technique des travaux routiers, gestion des équipes sur le terrain et suivi du planning d'exécution pour des projets d'envergure nationale.",
    tasks: [
      "Assurer la direction technique et administrative du chantier.",
      "Garantir le respect des délais, du budget et des normes de qualité/sécurité.",
      "Coordonner l'activité des sous-traitants et des équipes internes.",
      "Rédiger les rapports journaliers et hebdomadaires de chantier."
    ],
    requirements: [
      "Ingénieur diplômé de l'École Polytechnique ou école équivalente.",
      "Expérience solide en conduite de travaux routiers.",
      "Maîtrise d'AutoCAD et des outils de planification (MS Project).",
      "Capacité à travailler dans des environnements reculés."
    ],
    email: "contact-cameroun@razel.com"
  },
  {
    id: "JOB-2026-004",
    title: "Responsable Marketing & Communication Digital",
    company: "Orange Cameroun",
    location: "Douala",
    type: "CDI",
    sector: "Télécoms / Marketing",
    publishDate: "15 Mar 2026",
    deadline: "25 Mar 2026",
    experience: "5 ans",
    description: "Développement de la stratégie de marque sur les réseaux sociaux et pilotage des campagnes digitales nationales pour l'un des leaders des telcos.",
    tasks: [
      "Élaborer et déployer la stratégie social media de la marque.",
      "Piloter le budget publicitaire digital (Social Ads, SEM).",
      "Analyser les performances des campagnes et proposer des optimisations.",
      "Coordonner les agences de création et de média."
    ],
    requirements: [
      "Master en Marketing, Communication ou école de commerce.",
      "Passion pour les nouvelles technologies et le digital.",
      "Maîtrise parfaite des plateformes de gestion publicitaire.",
      "Créativité et sens de l'esthétique."
    ],
    email: "jobs@orange.cm"
  },
  {
    id: "JOB-2026-005",
    title: "Chef de Cabinet du Directeur Général",
    company: "CNPS",
    location: "Yaoundé",
    type: "CDI",
    sector: "Administration / Droit",
    publishDate: "10 Mar 2026",
    deadline: "30 Mar 2026",
    experience: "8 ans",
    description: "Assurer la coordination des dossiers stratégiques et l'interface entre la direction générale et les partenaires institutionnels de la CNPS.",
    tasks: [
      "Organiser l'agenda politique et professionnel du Directeur Général.",
      "Préparer les dossiers d'arbitrage et les notes de synthèse.",
      "Assurer le suivi des décisions prises en Conseil d'Administration.",
      "Représenter la direction auprès de certains partenaires extérieurs."
    ],
    requirements: [
      "Diplôme en Droit Public, Sciences Politiques ou Administration (ENAM ou équivalent).",
      "Grande capacité de rédaction et de synthèse.",
      "Discrétion absolue et sens de la diplomatie.",
      "Parfaite maîtrise des rouages de l'administration camerounaise."
    ],
    email: "dg-bureau@cnps.cm"
  }
];
