export type GovernmentBranch = "presidence" | "primature" | "ministeres";
export type GovernmentEventType = "nomination" | "remaniement" | "reaffectation" | "sortie";

export interface GovernmentPersonality {
  id: string;
  name: string;
  function: string;
  institution: string;
  branch: GovernmentBranch;
  badge: string;
  badgeColor: string;
  category: "politique" | "economie" | "international" | "societe" | "sports";
  photo?: string;
  birthDate?: string;
  birthPlace?: string;
  nationality?: string;
  bio: string[];
  tags: string[];
  articlesCount: number;
  views: number;
  relatedArticleSlugs?: string[];
}

export interface GovernmentFunction {
  id: string;
  title: string;
  institution: string;
  branch: GovernmentBranch;
  group: string;
  order: number;
  shortLabel?: string;
}

export interface GovernmentMandate {
  id: string;
  personalityId: string;
  functionId: string;
  startDate: string;
  endDate?: string | null;
  startLabel: string;
  endLabel?: string | null;
  eventId?: string;
  context: string;
  isCurrent: boolean;
}

export interface GovernmentEvent {
  id: string;
  date: string;
  type: GovernmentEventType;
  title: string;
  summary: string;
  highlight: string;
  affectedMandateIds: string[];
  relatedArticleSlug?: string;
  relatedSearch?: string;
}

export interface ComparisonChange {
  functionId: string;
  functionTitle: string;
  branch: GovernmentBranch;
  previousHolder?: GovernmentPersonality;
  currentHolder?: GovernmentPersonality;
}

export const GOVERNMENT_PAGE_NAME = "Le Gouvernement";
export const GOVERNMENT_ROUTE = "/gouvernement";
export const GOVERNMENT_REFERENCE_DATE = "2026-03-28";

// Shared mappers (used by client hooks and server for SSR initial data)
import { createMediaUrl } from "./article";

const mediaUrl = createMediaUrl( process.env.NEXT_PUBLIC_STRAPI_URL || "http://localhost:1337" );

export function mapGovPersonality(item: any): GovernmentPersonality {
  return {
    id: item.slug,
    name: item.name,
    function: item.function || "",
    institution: item.institution || "",
    branch: (item.branch || "ministeres") as GovernmentPersonality["branch"],
    badge: item.badge || "",
    badgeColor: item.badgeColor || "#066833",
    category: (item.category || "politique") as GovernmentPersonality["category"],
    photo: item.photo || mediaUrl(item.avatar),
    birthDate: item.birthDate,
    birthPlace: item.birthPlace,
    nationality: item.nationality,
    bio: Array.isArray(item.bio) ? item.bio : [],
    tags: Array.isArray(item.tags) ? item.tags : [],
    articlesCount: item.articlesCount ?? 0,
    views: item.views ?? 0,
    relatedArticleSlugs: Array.isArray(item.relatedArticleSlugs)
      ? item.relatedArticleSlugs
      : undefined,
  };
}

export function mapGovFunction(item: any): GovernmentFunction {
  return {
    id: item.functionId,
    title: item.title,
    institution: item.institution || "",
    branch: (item.branch || "ministeres") as GovernmentFunction["branch"],
    group: item.groupName || "",
    order: item.order ?? 0,
    shortLabel: item.shortLabel,
  };
}

export function mapGovEvent(item: any): GovernmentEvent {
  return {
    id: item.eventId,
    date: item.date,
    type: (item.type || "nomination") as GovernmentEvent["type"],
    title: item.title,
    summary: item.summary || "",
    highlight: item.highlight || "",
    affectedMandateIds: [],
    relatedArticleSlug: item.relatedArticleSlug,
    relatedSearch: item.relatedSearch,
  };
}

export function mapGovMandate(item: any): GovernmentMandate {
  return {
    id: item.mandateId,
    personalityId: item.personality?.slug || "",
    functionId: item.governmentFunction?.functionId || "",
    startDate: item.startDate,
    endDate: item.endDate || null,
    startLabel: item.startLabel || "",
    endLabel: item.endLabel || null,
    eventId: item.event?.eventId,
    context: item.context || "",
    isCurrent: !!item.isCurrent,
  };
}

export const GOVERNMENT_PERSONALITIES: GovernmentPersonality[] = [
  {
    id: "paul-biya",
    name: "Paul BIYA",
    function: "Président de la République du Cameroun",
    institution: "Présidence de la République",
    branch: "presidence",
    badge: "Chef de l'État",
    badgeColor: "#066833",
    category: "politique",
    photo: "/images/personalities/paul-biya.jpg",
    birthDate: "13 février 1933",
    birthPlace: "Mvomeka'a, Région du Sud",
    nationality: "Camerounaise",
    bio: [
      "Paul Biya exerce la magistrature suprême depuis le 6 novembre 1982.",
      "Avant son accession à la présidence, il a dirigé le gouvernement comme Premier ministre de 1975 à 1982.",
      "Son profil reste central pour la lecture de la continuité institutionnelle, des arbitrages présidentiels et des grands remaniements."
    ],
    tags: ["Présidence", "Institution", "Arbitrage"],
    articlesCount: 342,
    views: 45200,
    relatedArticleSlugs: ["premium-vatican", "preparations-mc14"],
  },
  {
    id: "ferdinand-ngoh-ngoh",
    name: "Ferdinand NGOH NGOH",
    function: "Ministre d'État, Secrétaire général de la Présidence",
    institution: "Présidence de la République",
    branch: "presidence",
    badge: "SGPR",
    badgeColor: "#066833",
    category: "politique",
    bio: [
      "Ferdinand Ngoh Ngoh occupe le secrétariat général de la Présidence et supervise une partie décisive de la coordination administrative de l'exécutif.",
      "Son rôle en fait une interface directe entre les arbitrages présidentiels, les dossiers stratégiques et la mise en œuvre des décisions.",
      "Il figure parmi les personnalités-clés pour suivre les remaniements, les nominations et les séquences institutionnelles sensibles."
    ],
    tags: ["Présidence", "Coordination", "Administration"],
    articlesCount: 124,
    views: 18400,
  },
  {
    id: "joseph-dion-ngute",
    name: "Joseph DION NGUTE",
    function: "Premier ministre, chef du Gouvernement",
    institution: "Primature",
    branch: "primature",
    badge: "Primature",
    badgeColor: "#066833",
    category: "politique",
    birthDate: "12 mars 1954",
    bio: [
      "Joseph Dion Ngute dirige l'action gouvernementale depuis sa nomination du 4 janvier 2019.",
      "Juriste et haut responsable public, il a occupé plusieurs fonctions ministérielles avant d'accéder à la Primature.",
      "Son parcours permet de lire les continuités et réallocations de portefeuille dans la séquence ouverte par la formation du gouvernement de 2019."
    ],
    tags: ["Premier ministre", "Coordination", "Gouvernement"],
    articlesCount: 187,
    views: 28700,
    relatedArticleSlugs: ["preparations-mc14"],
  },
  {
    id: "louis-paul-motaze",
    name: "Louis Paul MOTAZE",
    function: "Ministre des Finances",
    institution: "MINFI",
    branch: "ministeres",
    badge: "Finances",
    badgeColor: "#0A8A43",
    category: "economie",
    bio: [
      "Louis Paul Motaze pilote le portefeuille des Finances depuis le remaniement du 2 mars 2018.",
      "Son ministère concentre le suivi budgétaire, les arbitrages fiscaux et les négociations financières internationales.",
      "Dans ce module, il sert de point d'entrée pour suivre les fonctions économiques régaliennes."
    ],
    tags: ["Budget", "Finances publiques", "Économie"],
    articlesCount: 98,
    views: 15800,
    relatedArticleSlugs: ["free-economy"],
  },
  {
    id: "alamine-ousmane-mey",
    name: "Alamine OUSMANE MEY",
    function: "Ministre de l'Économie, de la Planification et de l'Aménagement du territoire",
    institution: "MINEPAT",
    branch: "ministeres",
    badge: "MINEPAT",
    badgeColor: "#1FA9E1",
    category: "economie",
    bio: [
      "Alamine Ousmane Mey conduit le MINEPAT depuis le 2 mars 2018 après avoir été ministre des Finances à partir de décembre 2011.",
      "Son portefeuille relie planification, coopération économique, arbitrage des grands projets et trajectoire de développement.",
      "Il offre un bon cas d'usage pour illustrer les changements de fonction à l'intérieur du gouvernement."
    ],
    tags: ["Planification", "Grands projets", "Développement"],
    articlesCount: 64,
    views: 12100,
    relatedArticleSlugs: ["free-economy"],
  },
  {
    id: "luc-magloire-mbarga-atangana",
    name: "Luc Magloire MBARGA ATANGANA",
    function: "Ministre du Commerce",
    institution: "MINCOMMERCE",
    branch: "ministeres",
    badge: "Commerce",
    badgeColor: "#E8C21A",
    category: "economie",
    bio: [
      "Luc Magloire Mbarga Atangana exerce au Commerce depuis le 8 décembre 2004.",
      "Sa longévité en fait l'un des profils les plus utiles pour lire la stabilité des portefeuilles économiques.",
      "Le suivi de son poste permet aussi d'analyser l'articulation entre régulation des marchés, commerce intérieur et export."
    ],
    tags: ["Commerce", "Marchés", "Régulation"],
    articlesCount: 52,
    views: 9600,
  },
  {
    id: "paul-atanga-nji",
    name: "Paul ATANGA NJI",
    function: "Ministre de l'Administration territoriale",
    institution: "MINAT",
    branch: "ministeres",
    badge: "MINAT",
    badgeColor: "#066833",
    category: "politique",
    bio: [
      "Paul Atanga Nji dirige l'Administration territoriale depuis le 2 mars 2018.",
      "Son département est central pour l'encadrement territorial, l'autorité administrative et les séquences électorales.",
      "Dans cette page, son portefeuille sert aussi de repère pour les mouvements à forte portée institutionnelle."
    ],
    tags: ["Administration territoriale", "Sécurité", "Territoire"],
    articlesCount: 59,
    views: 11000,
  },
  {
    id: "narcisse-mouelle-kombi",
    name: "Narcisse MOUELLE KOMBI",
    function: "Ministre des Sports et de l'Éducation physique",
    institution: "MINSEP",
    branch: "ministeres",
    badge: "Sports",
    badgeColor: "#0A8A43",
    category: "sports",
    bio: [
      "Narcisse Mouelle Kombi conduit le MINSEP depuis le 4 janvier 2019.",
      "Il occupait auparavant le portefeuille des Arts et de la Culture à partir du 2 octobre 2015.",
      "Son cas illustre parfaitement la logique de suivi des changements de portefeuille et des remaniements."
    ],
    tags: ["Sports", "Portefeuille", "Remaniement"],
    articlesCount: 45,
    views: 7200,
  },
  {
    id: "fame-ndongo",
    name: "Jacques FAME NDONGO",
    function: "Ministre d'État, ministre de l'Enseignement supérieur",
    institution: "MINESUP",
    branch: "ministeres",
    badge: "MINESUP",
    badgeColor: "#0A8A43",
    category: "societe",
    bio: [
      "Jacques Fame Ndongo figure parmi les ministres durablement installés dans l'appareil gouvernemental.",
      "Son portefeuille donne accès aux sujets d'enseignement supérieur, de recherche et de stratégie académique.",
      "Il constitue un profil utile pour visualiser la continuité ministérielle dans le temps."
    ],
    tags: ["Enseignement supérieur", "Université", "Recherche"],
    articlesCount: 89,
    views: 11200,
  },
  {
    id: "lejeune-mbella-mbella",
    name: "Lejeune MBELLA MBELLA",
    function: "Ministre des Relations extérieures",
    institution: "MINREX",
    branch: "ministeres",
    badge: "Diplomatie",
    badgeColor: "#1FA9E1",
    category: "international",
    bio: [
      "Lejeune Mbella Mbella dirige la diplomatie camerounaise depuis le 2 octobre 2015.",
      "Son portefeuille relie politique étrangère, négociation bilatérale et représentation internationale.",
      "Il permet de connecter cette page gouvernementale aux enjeux diplomatiques et aux profils institutionnels extérieurs."
    ],
    tags: ["Diplomatie", "International", "Coopération"],
    articlesCount: 73,
    views: 10900,
  },
];

export const GOVERNMENT_FUNCTIONS: GovernmentFunction[] = [
  { id: "president", title: "Président de la République", institution: "Présidence de la République", branch: "presidence", group: "Présidence", order: 1, shortLabel: "Président" },
  { id: "sgpr", title: "Ministre d'État, Secrétaire général de la Présidence", institution: "Présidence de la République", branch: "presidence", group: "Présidence", order: 2, shortLabel: "SGPR" },
  { id: "prime-minister", title: "Premier ministre, chef du Gouvernement", institution: "Primature", branch: "primature", group: "Primature", order: 1, shortLabel: "Premier ministre" },
  { id: "minister-special-duties-pm", title: "Ministre chargé des missions à la Présidence / ancien portefeuille ministériel", institution: "Exécutif", branch: "primature", group: "Primature", order: 2, shortLabel: "Missions spéciales" },
  { id: "finance", title: "Ministre des Finances", institution: "MINFI", branch: "ministeres", group: "Ministères", order: 1, shortLabel: "Finances" },
  { id: "economy-planning", title: "Ministre de l'Économie, de la Planification et de l'Aménagement du territoire", institution: "MINEPAT", branch: "ministeres", group: "Ministères", order: 2, shortLabel: "Économie" },
  { id: "trade", title: "Ministre du Commerce", institution: "MINCOMMERCE", branch: "ministeres", group: "Ministères", order: 3, shortLabel: "Commerce" },
  { id: "territorial-admin", title: "Ministre de l'Administration territoriale", institution: "MINAT", branch: "ministeres", group: "Ministères", order: 4, shortLabel: "Administration territoriale" },
  { id: "sports", title: "Ministre des Sports et de l'Éducation physique", institution: "MINSEP", branch: "ministeres", group: "Ministères", order: 5, shortLabel: "Sports" },
  { id: "arts-culture", title: "Ministre des Arts et de la Culture", institution: "MINAC", branch: "ministeres", group: "Ministères", order: 6, shortLabel: "Culture" },
  { id: "higher-education", title: "Ministre d'État, ministre de l'Enseignement supérieur", institution: "MINESUP", branch: "ministeres", group: "Ministères", order: 7, shortLabel: "Enseignement supérieur" },
  { id: "external-relations", title: "Ministre des Relations extérieures", institution: "MINREX", branch: "ministeres", group: "Ministères", order: 8, shortLabel: "Relations extérieures" },
];

export const GOVERNMENT_MANDATES: GovernmentMandate[] = [
  {
    id: "paul-biya-president",
    personalityId: "paul-biya",
    functionId: "president",
    startDate: "1982-11-06",
    startLabel: "Depuis le 6 novembre 1982",
    context: "Accession à la présidence après la transition ouverte en novembre 1982.",
    isCurrent: true,
  },
  {
    id: "ferdinand-ngoh-ngoh-sgpr",
    personalityId: "ferdinand-ngoh-ngoh",
    functionId: "sgpr",
    startDate: "2011-12-09",
    startLabel: "Depuis le 9 décembre 2011",
    context: "Prise de fonction au secrétariat général de la Présidence, au cœur de la coordination exécutive.",
    isCurrent: true,
  },
  {
    id: "joseph-dion-ngute-special-duties",
    personalityId: "joseph-dion-ngute",
    functionId: "minister-special-duties-pm",
    startDate: "2018-03-02",
    endDate: "2019-01-03",
    startLabel: "2 mars 2018",
    endLabel: "3 janvier 2019",
    eventId: "remaniement-2018-03-02",
    context: "Séquence de transition avant l'accès à la Primature.",
    isCurrent: false,
  },
  {
    id: "joseph-dion-ngute-prime-minister",
    personalityId: "joseph-dion-ngute",
    functionId: "prime-minister",
    startDate: "2019-01-04",
    startLabel: "Depuis le 4 janvier 2019",
    eventId: "formation-gouvernement-2019-01-04",
    context: "Nomination à la tête du Gouvernement et prise en main de la coordination ministérielle.",
    isCurrent: true,
  },
  {
    id: "louis-paul-motaze-finance",
    personalityId: "louis-paul-motaze",
    functionId: "finance",
    startDate: "2018-03-02",
    startLabel: "Depuis le 2 mars 2018",
    eventId: "remaniement-2018-03-02",
    context: "Remaniement ministériel ayant redistribué les principaux portefeuilles économiques.",
    isCurrent: true,
  },
  {
    id: "alamine-ousmane-mey-finance",
    personalityId: "alamine-ousmane-mey",
    functionId: "finance",
    startDate: "2011-12-09",
    endDate: "2018-03-01",
    startLabel: "Décembre 2011",
    endLabel: "1er mars 2018",
    context: "Entrée au Gouvernement avant réaffectation vers l'Économie et la Planification.",
    isCurrent: false,
  },
  {
    id: "alamine-ousmane-mey-economy",
    personalityId: "alamine-ousmane-mey",
    functionId: "economy-planning",
    startDate: "2018-03-02",
    startLabel: "Depuis le 2 mars 2018",
    eventId: "remaniement-2018-03-02",
    context: "Changement de portefeuille au sein du pôle économique du Gouvernement.",
    isCurrent: true,
  },
  {
    id: "luc-magloire-mbarga-atangana-trade",
    personalityId: "luc-magloire-mbarga-atangana",
    functionId: "trade",
    startDate: "2004-12-08",
    startLabel: "Depuis le 8 décembre 2004",
    context: "Portefeuille durable sur les questions de commerce intérieur, régulation des marchés et export.",
    isCurrent: true,
  },
  {
    id: "paul-atanga-nji-territorial-admin",
    personalityId: "paul-atanga-nji",
    functionId: "territorial-admin",
    startDate: "2018-03-02",
    startLabel: "Depuis le 2 mars 2018",
    eventId: "remaniement-2018-03-02",
    context: "Nomination dans le portefeuille en charge de l'administration territoriale et de l'autorité administrative.",
    isCurrent: true,
  },
  {
    id: "narcisse-mouelle-kombi-culture",
    personalityId: "narcisse-mouelle-kombi",
    functionId: "arts-culture",
    startDate: "2015-10-02",
    endDate: "2019-01-03",
    startLabel: "2 octobre 2015",
    endLabel: "3 janvier 2019",
    eventId: "remaniement-2015-10-02",
    context: "Entrée dans le Gouvernement avec un premier portefeuille culturel.",
    isCurrent: false,
  },
  {
    id: "narcisse-mouelle-kombi-sports",
    personalityId: "narcisse-mouelle-kombi",
    functionId: "sports",
    startDate: "2019-01-04",
    startLabel: "Depuis le 4 janvier 2019",
    eventId: "formation-gouvernement-2019-01-04",
    context: "Réaffectation au portefeuille des Sports et de l'Éducation physique.",
    isCurrent: true,
  },
  {
    id: "fame-ndongo-higher-education",
    personalityId: "fame-ndongo",
    functionId: "higher-education",
    startDate: "2004-12-08",
    startLabel: "Depuis 2004",
    context: "Portefeuille durable dans le secteur de l'enseignement supérieur et de la recherche universitaire.",
    isCurrent: true,
  },
  {
    id: "lejeune-mbella-mbella-external-relations",
    personalityId: "lejeune-mbella-mbella",
    functionId: "external-relations",
    startDate: "2015-10-02",
    startLabel: "Depuis le 2 octobre 2015",
    eventId: "remaniement-2015-10-02",
    context: "Nomination à la tête de la diplomatie camerounaise.",
    isCurrent: true,
  },
];

export const GOVERNMENT_EVENTS: GovernmentEvent[] = [
  {
    id: "remaniement-2015-10-02",
    date: "2015-10-02",
    type: "remaniement",
    title: "Remaniement du 2 octobre 2015",
    summary: "Séquence de réajustement institutionnel marquée par plusieurs entrées dans des portefeuilles régaliens et culturels.",
    highlight: "Lejeune Mbella Mbella arrive aux Relations extérieures et Narcisse Mouelle Kombi entre au Gouvernement à la Culture.",
    affectedMandateIds: [
      "narcisse-mouelle-kombi-culture",
      "lejeune-mbella-mbella-external-relations",
    ],
    relatedSearch: "remaniement gouvernement 2 octobre 2015",
  },
  {
    id: "remaniement-2018-03-02",
    date: "2018-03-02",
    type: "remaniement",
    title: "Remaniement du 2 mars 2018",
    summary: "Redistribution de plusieurs portefeuilles stratégiques au sein du pôle économique et territorial.",
    highlight: "Louis Paul Motaze bascule aux Finances, Alamine Ousmane Mey au MINEPAT et Paul Atanga Nji au MINAT.",
    affectedMandateIds: [
      "joseph-dion-ngute-special-duties",
      "louis-paul-motaze-finance",
      "alamine-ousmane-mey-economy",
      "paul-atanga-nji-territorial-admin",
    ],
    relatedSearch: "remaniement gouvernement 2 mars 2018",
  },
  {
    id: "formation-gouvernement-2019-01-04",
    date: "2019-01-04",
    type: "nomination",
    title: "Formation du gouvernement du 4 janvier 2019",
    summary: "Nomination de Joseph Dion Ngute à la Primature et réallocation de plusieurs portefeuilles sectoriels.",
    highlight: "La Primature change de main et Narcisse Mouelle Kombi quitte la Culture pour les Sports.",
    affectedMandateIds: [
      "joseph-dion-ngute-prime-minister",
      "narcisse-mouelle-kombi-sports",
    ],
    relatedSearch: "formation gouvernement 4 janvier 2019",
  },
];

function compareDatesDesc(a: string, b: string) {
  return new Date(b).getTime() - new Date(a).getTime();
}

export function getGovernmentPersonalityById(id: string) {
  return GOVERNMENT_PERSONALITIES.find((person) => person.id === id);
}

export function getGovernmentFunctionById(id: string) {
  return GOVERNMENT_FUNCTIONS.find((item) => item.id === id);
}

export function getGovernmentEventById(id: string) {
  return GOVERNMENT_EVENTS.find((event) => event.id === id);
}

export function getMandatesForPersonality(personalityId: string) {
  return GOVERNMENT_MANDATES
    .filter((mandate) => mandate.personalityId === personalityId)
    .sort((a, b) => compareDatesDesc(a.startDate, b.startDate));
}

export function getCurrentGovernmentMandates() {
  return GOVERNMENT_MANDATES
    .filter((mandate) => mandate.isCurrent)
    .sort((a, b) => {
      const functionA = getGovernmentFunctionById(a.functionId);
      const functionB = getGovernmentFunctionById(b.functionId);

      if (!functionA || !functionB) {
        return 0;
      }

      if (functionA.branch !== functionB.branch) {
        return functionA.branch.localeCompare(functionB.branch);
      }

      return functionA.order - functionB.order;
    });
}

export function getCurrentGovernmentCards() {
  return getCurrentGovernmentMandates()
    .map((mandate) => {
      const person = getGovernmentPersonalityById(mandate.personalityId);
      const fn = getGovernmentFunctionById(mandate.functionId);

      if (!person || !fn) {
        return null;
      }

      return {
        mandate,
        person,
        function: fn,
      };
    })
    .filter(Boolean) as Array<{
      mandate: GovernmentMandate;
      person: GovernmentPersonality;
      function: GovernmentFunction;
    }>;
}

export function getMandatesGroupedByBranch() {
  return getCurrentGovernmentCards().reduce<Record<GovernmentBranch, ReturnType<typeof getCurrentGovernmentCards>>>(
    (acc, item) => {
      acc[item.function.branch].push(item);
      return acc;
    },
    {
      presidence: [],
      primature: [],
      ministeres: [],
    }
  );
}

export function getFunctionOccupants(functionId: string) {
  return GOVERNMENT_MANDATES
    .filter((mandate) => mandate.functionId === functionId)
    .sort((a, b) => compareDatesDesc(a.startDate, b.startDate))
    .map((mandate) => {
      const person = getGovernmentPersonalityById(mandate.personalityId);
      const event = mandate.eventId ? getGovernmentEventById(mandate.eventId) : undefined;

      if (!person) {
        return null;
      }

      return {
        mandate,
        person,
        event,
      };
    })
    .filter(Boolean) as Array<{
      mandate: GovernmentMandate;
      person: GovernmentPersonality;
      event?: GovernmentEvent;
    }>;
}

function getSnapshotAtDate(date: string) {
  const target = new Date(date).getTime();

  return GOVERNMENT_MANDATES.filter((mandate) => {
    const start = new Date(mandate.startDate).getTime();
    const end = mandate.endDate ? new Date(mandate.endDate).getTime() : Number.POSITIVE_INFINITY;
    return start <= target && target <= end;
  });
}

export function getComparisonOptions() {
  return [
    ...GOVERNMENT_EVENTS.map((event) => ({
      id: event.id,
      label: `${formatGovernmentDate(event.date)} · ${event.title}`,
      date: event.date,
    })),
    {
      id: "current",
      label: `Composition au ${formatGovernmentDate(GOVERNMENT_REFERENCE_DATE)}`,
      date: GOVERNMENT_REFERENCE_DATE,
    },
  ];
}

export function compareGovernmentSnapshots(previousDate: string, currentDate: string) {
  const previousSnapshot = getSnapshotAtDate(previousDate);
  const currentSnapshot = getSnapshotAtDate(currentDate);

  const previousByFunction = new Map(previousSnapshot.map((mandate) => [mandate.functionId, mandate]));
  const currentByFunction = new Map(currentSnapshot.map((mandate) => [mandate.functionId, mandate]));

  const functionIds = Array.from(
    new Set([
      ...Array.from(previousByFunction.keys()),
      ...Array.from(currentByFunction.keys()),
    ])
  );

  const nominations: ComparisonChange[] = [];
  const departures: ComparisonChange[] = [];
  const roleChanges: ComparisonChange[] = [];

  functionIds.forEach((functionId) => {
    const previousMandate = previousByFunction.get(functionId);
    const currentMandate = currentByFunction.get(functionId);
    const governmentFunction = getGovernmentFunctionById(functionId);

    if (!governmentFunction) {
      return;
    }

    const previousHolder = previousMandate ? getGovernmentPersonalityById(previousMandate.personalityId) : undefined;
    const currentHolder = currentMandate ? getGovernmentPersonalityById(currentMandate.personalityId) : undefined;

    if (!previousMandate && currentMandate) {
      nominations.push({
        functionId,
        functionTitle: governmentFunction.title,
        branch: governmentFunction.branch,
        currentHolder,
      });
      return;
    }

    if (previousMandate && !currentMandate) {
      departures.push({
        functionId,
        functionTitle: governmentFunction.title,
        branch: governmentFunction.branch,
        previousHolder,
      });
      return;
    }

    if (previousMandate && currentMandate && previousMandate.personalityId !== currentMandate.personalityId) {
      roleChanges.push({
        functionId,
        functionTitle: governmentFunction.title,
        branch: governmentFunction.branch,
        previousHolder,
        currentHolder,
      });
    }
  });

  return {
    nominations,
    departures,
    roleChanges,
  };
}

export function getGovernmentEditorialHighlights() {
  return [
    "Le module suit les fonctions exécutives documentées et leurs mouvements dans le temps.",
    "Le remaniement du 2 mars 2018 et la formation du 4 janvier 2019 structurent l'essentiel des évolutions visibles ici.",
    "Les fiches personnalité peuvent désormais afficher l'historique de fonction et renvoyer vers le suivi gouvernemental."
  ];
}

export function getGovernmentProfileBridge(id: string) {
  const person = getGovernmentPersonalityById(id);

  if (!person) {
    return null;
  }

  const history = getMandatesForPersonality(id);
  const currentMandate = history.find((item) => item.isCurrent) || history[0];
  const currentFunction = currentMandate ? getGovernmentFunctionById(currentMandate.functionId) : undefined;
  const lastEvent = currentMandate?.eventId ? getGovernmentEventById(currentMandate.eventId) : undefined;
  const relatedPeople = getCurrentGovernmentCards()
    .filter((item) => item.person.id !== id && item.function.branch === person.branch)
    .slice(0, 4)
    .map((item) => ({
      id: item.person.id,
      name: item.person.name,
      function: item.person.function,
      photo: item.person.photo,
      badge: item.person.badge,
      badgeColor: item.person.badgeColor,
      relation: item.function.branch === "presidence" ? "Exécutif présidentiel" : "Collègue au gouvernement",
    }));

  return {
    id: person.id,
    name: person.name,
    function: person.function,
    institution: person.institution,
    badge: person.badge,
    badgeColor: person.badgeColor,
    category: person.category,
    photo: person.photo,
    birthDate: person.birthDate ?? "—",
    birthPlace: person.birthPlace ?? "—",
    nationality: person.nationality ?? "Camerounaise",
    views: person.views,
    articlesCount: person.articlesCount,
    tags: person.tags,
    bio: person.bio.join("\n\n"),
    currentActivity: {
      title: lastEvent?.title || `Mandat en cours au ${person.institution}`,
      date: lastEvent ? formatGovernmentDate(lastEvent.date) : currentMandate?.startLabel || "Mandat en cours",
      description: lastEvent?.summary || currentMandate?.context || "Suivi gouvernemental consolidé à partir du module dédié au Gouvernement.",
      category: currentFunction?.shortLabel || person.badge,
    },
    timeline: history.map((mandate) => ({
      year: mandate.startLabel,
      event: `${getGovernmentFunctionById(mandate.functionId)?.title || person.function} — ${mandate.context}`,
      type: mandate.isCurrent ? "nomination" : "politique",
    })),
    relatedArticles: (person.relatedArticleSlugs || []).map((slug) => ({
      id: slug,
      slug,
      title: slugToTitle(slug),
      date: "Couverture liée",
      category: "Actualité",
      categoryColor: "#066833",
      isPremium: slug === "premium-vatican",
      image: "/images/personalities/paul-biya.jpg",
    })),
    documents: [],
    relatedPersonalities: relatedPeople,
    governmentHistory: history,
    governmentPageHref: `${GOVERNMENT_ROUTE}?personne=${person.id}`,
  };
}

export function formatGovernmentDate(date: string) {
  return new Date(date).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function slugToTitle(slug: string) {
  const map: Record<string, string> = {
    "premium-vatican": "Cameroun - Vatican : visite apostolique et séquence présidentielle",
    "preparations-mc14": "MC14 : Joseph Dion Ngute conduit les préparatifs gouvernementaux",
    "free-economy": "Croissance économique : le cadrage gouvernemental et budgétaire",
  };

  return map[slug] || slug.replace(/-/g, " ");
}
