export const ASSETS = {
  logo: "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/pasted_file_KZ855k_image_c47b9b98.png",
  loginHero:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/login-hero-HDhULCiEAEHELAnTMbSvJC.webp",
  ctCover1:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/ct-cover-1-hBFrS6SwdxoB4iT9rjmrbf.webp",
  ctCover2:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/ct-cover-2-3C6Wk3ZxpXA8fJcYgrSENr.webp",
  nyangaCover:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/nyanga-cover-MUCYP7JwZ2Z4eyubSViyA9.webp",
  dashboardBanner:
    "https://d2xsxph8kpxj0f.cloudfront.net/310519663491800903/hBJznMBPHJWkC7beMJDKjs/dashboard-banner-isqBB8uQ9W2oSXW4UErGzy.webp",
};

export type ViewType = "login" | "user" | "admin";
export type SubscriberStatus = "actif" | "expiré" | "suspendu";
export type SubscriptionStatus = "actif" | "expiré" | "suspendu" | "en_attente";
export type EditionStatus = "published" | "draft" | "archived";
export type EditionNamingPattern = "label-date" | "code-iso-date";
export type NotificationType = "info" | "warning" | "success";
export type DeviceType = "desktop" | "mobile" | "tablet";
export type TicketStatus = "ouvert" | "en_cours" | "résolu";
export type CampaignStatus = "envoyée" | "brouillon" | "programmée";
export type AudienceFilter =
  | "all"
  | "active"
  | "expired"
  | "manual"
  | "personal"
  | "institutional";
export type AdminRole =
  | "Super Admin"
  | "Editeur"
  | "Support"
  | "Marketing";

export interface Edition {
  id: number;
  title: string;
  date: string;
  type: string;
  typeLabel: string;
  status: EditionStatus;
  cover: string;
  views: number;
  summary?: string;
  pages: number;
}

export interface EditionType {
  id: number;
  name: string;
  code: string;
  description: string;
  active: boolean;
  displayOrder: number;
  namingPattern: EditionNamingPattern;
}

export interface Subscriber {
  id: number;
  name: string;
  email: string;
  category: string;
  status: SubscriberStatus;
  subscription: string;
  expiry: string;
  phone: string;
  createdAt: string;
  lastAccess: string;
  password: string;
}

export interface SubscriptionOffer {
  id: number;
  name: string;
  duration: string;
  durationMonths: number;
  price: string;
  priceNum: number;
  active: boolean;
  description: string;
}

export interface Subscription {
  id: number;
  subscriberId: number;
  subscriberName: string;
  offerId: number;
  offer: string;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  amount: string;
  paymentMethod: string;
}

export interface Device {
  id: number;
  subscriberId: number;
  name: string;
  type: DeviceType;
  browser: string;
  lastActive: string;
  ip: string;
  current: boolean;
}

export interface Notification {
  id: number;
  subscriberId: number;
  title: string;
  message: string;
  type: NotificationType;
  date: string;
  read: boolean;
}

export interface NotificationBatch {
  id: number;
  title: string;
  message: string;
  audience: AudienceFilter;
  recipients: number;
  date: string;
}

export interface ActivityLog {
  id: number;
  actor: string;
  action: string;
  target: string;
  date: string;
  ip: string;
}

export interface Invoice {
  id: string;
  subscriberId: number;
  subscriptionId: number;
  date: string;
  period: string;
  amount: string;
  status: "Payée" | "En attente";
}

export interface SupportTicket {
  id: string;
  subscriberId: number;
  subject: string;
  message: string;
  status: TicketStatus;
  date: string;
  updatedAt: string;
}

export interface Campaign {
  id: number;
  name: string;
  subject: string;
  content: string;
  status: CampaignStatus;
  date: string;
  audience: AudienceFilter;
  recipients: number;
  opened: number;
  clicked: number;
}

export interface PlatformSettings {
  platformName: string;
  contactEmail: string;
  phone: string;
  address: string;
  archiveBeforeDate: string;
  deviceLimit: number;
  autoBlock: boolean;
  twoFactorForAdmins: boolean;
  watermarkPdf: boolean;
  notifications: {
    reminder30: boolean;
    reminder7: boolean;
    newEdition: boolean;
    paymentConfirmation: boolean;
    deviceOverflow: boolean;
  };
}

export interface AdminAccount {
  id: number;
  name: string;
  email: string;
  role: AdminRole;
  password: string;
}

export interface AppDataState {
  editions: Edition[];
  editionTypes: EditionType[];
  subscribers: Subscriber[];
  offers: SubscriptionOffer[];
  subscriptions: Subscription[];
  devices: Device[];
  notifications: Notification[];
  notificationBatches: NotificationBatch[];
  activityLogs: ActivityLog[];
  invoices: Invoice[];
  supportTickets: SupportTicket[];
  campaigns: Campaign[];
  settings: PlatformSettings;
  adminAccounts: AdminAccount[];
}

export interface AppStats {
  totalSubscribers: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  suspended: number;
  totalEditions: number;
  monthlyRevenue: string;
  renewalRate: number;
  avgDailyViews: number;
}

export const INITIAL_EDITIONS: Edition[] = [
  {
    id: 1,
    title: "Cameroon Tribune N12456",
    date: "01/04/2026",
    type: "CT",
    typeLabel: "Cameroon Tribune",
    status: "published",
    cover: ASSETS.ctCover1,
    views: 1247,

    pages: 24,
    summary: "Le gouvernement lance un plan de developpement numerique national.",
  },
  {
    id: 2,
    title: "Cameroon Tribune N12455",
    date: "31/03/2026",
    type: "CT",
    typeLabel: "Cameroon Tribune",
    status: "published",
    cover: ASSETS.ctCover2,
    views: 2103,

    pages: 24,
    summary: "Essor economique : le Cameroun capte de nouveaux investissements.",
  },
  {
    id: 3,
    title: "Nyanga - Mars 2026",
    date: "28/03/2026",
    type: "NYG",
    typeLabel: "Nyanga",
    status: "published",
    cover: ASSETS.nyangaCover,
    views: 876,

    pages: 36,
    summary: "Art, heritage et modernite dans l'edition culturelle du mois.",
  },
  {
    id: 4,
    title: "Cameroon Tribune N12454",
    date: "30/03/2026",
    type: "CT",
    typeLabel: "Cameroon Tribune",
    status: "published",
    cover: ASSETS.ctCover1,
    views: 1890,

    pages: 24,
    summary: "Reformes administratives : vers une efficacite accrue.",
  },
  {
    id: 5,
    title: "Cameroon Tribune N12453",
    date: "29/03/2026",
    type: "CT",
    typeLabel: "Cameroon Tribune",
    status: "published",
    cover: ASSETS.ctCover2,
    views: 1654,

    pages: 24,
    summary: "Cooperation regionale : sommet strategique a Yaounde.",
  },
  {
    id: 6,
    title: "Nyanga - Fevrier 2026",
    date: "21/03/2026",
    type: "NYG",
    typeLabel: "Nyanga",
    status: "draft",
    cover: ASSETS.nyangaCover,
    views: 0,

    pages: 32,
    summary: "Brouillon en cours de preparation.",
  },
  {
    id: 7,
    title: "Cameroon Tribune N12452",
    date: "28/03/2026",
    type: "CT",
    typeLabel: "Cameroon Tribune",
    status: "published",
    cover: ASSETS.ctCover1,
    views: 1432,

    pages: 24,
    summary: "Societe : l'acces a l'eau potable s'ameliore.",
  },
  {
    id: 8,
    title: "Cameroon Tribune N12451",
    date: "27/03/2026",
    type: "CT",
    typeLabel: "Cameroon Tribune",
    status: "archived",
    cover: ASSETS.ctCover2,
    views: 2567,

    pages: 24,
    summary: "Agriculture : vers une autosuffisance alimentaire renforcee.",
  },
];

export const INITIAL_EDITION_TYPES: EditionType[] = [
  {
    id: 1,
    name: "Cameroon Tribune",
    code: "CT",
    description: "Quotidien national bilingue.",
    active: true,
    displayOrder: 1,
    namingPattern: "label-date",
  },
  {
    id: 2,
    name: "Nyanga",
    code: "NYG",
    description: "Magazine culturel et patrimonial.",
    active: true,
    displayOrder: 2,
    namingPattern: "code-iso-date",
  },
];

export const INITIAL_SUBSCRIBERS: Subscriber[] = [
  {
    id: 1,
    name: "Jean-Pierre Kamga",
    email: "jp.kamga@gmail.com",
    category: "personnel",
    status: "actif",
    subscription: "12 mois",
    expiry: "15/09/2026",
    phone: "+237 699 123 456",
    createdAt: "15/09/2024",
    lastAccess: "01/04/2026 14:32",
    password: "User123!",
  },
  {
    id: 2,
    name: "Ministere des Finances",
    email: "abonnement@minfi.cm",
    category: "institution",
    status: "actif",
    subscription: "12 mois",
    expiry: "01/12/2026",
    phone: "+237 222 234 567",
    createdAt: "01/12/2024",
    lastAccess: "01/04/2026 09:12",
    password: "Minfi123!",
  },
  {
    id: 3,
    name: "Marie Fouda",
    email: "m.fouda@yahoo.fr",
    category: "personnel",
    status: "expiré",
    subscription: "6 mois",
    expiry: "10/02/2026",
    phone: "+237 677 345 678",
    createdAt: "10/08/2025",
    lastAccess: "11/02/2026 08:45",
    password: "Marie123!",
  },
  {
    id: 4,
    name: "Total Energies Cameroun",
    email: "comm@total.cm",
    category: "entreprise",
    status: "actif",
    subscription: "12 mois",
    expiry: "30/06/2026",
    phone: "+237 233 456 789",
    createdAt: "30/06/2025",
    lastAccess: "31/03/2026 16:04",
    password: "Total123!",
  },
  {
    id: 5,
    name: "Ambassade de France",
    email: "presse@ambafrance-cm.org",
    category: "organisation_internationale",
    status: "actif",
    subscription: "12 mois",
    expiry: "15/11/2026",
    phone: "+237 222 567 890",
    createdAt: "15/11/2024",
    lastAccess: "29/03/2026 12:08",
    password: "Ambafrance123!",
  },
  {
    id: 6,
    name: "Paul Essomba",
    email: "p.essomba@vip.cm",
    category: "VIP",
    status: "suspendu",
    subscription: "12 mois",
    expiry: "01/01/2027",
    phone: "+237 699 000 001",
    createdAt: "01/01/2025",
    lastAccess: "30/03/2026 10:10",
    password: "Paul123!",
  },
  {
    id: 7,
    name: "Universite de Yaounde I",
    email: "biblio@uy1.cm",
    category: "institution",
    status: "actif",
    subscription: "12 mois",
    expiry: "20/08/2026",
    phone: "+237 222 678 901",
    createdAt: "20/08/2024",
    lastAccess: "01/04/2026 07:54",
    password: "Uy1123!",
  },
  {
    id: 8,
    name: "Banque Atlantique",
    email: "direction@ba.cm",
    category: "entreprise",
    status: "actif",
    subscription: "12 mois",
    expiry: "05/07/2026",
    phone: "+237 233 789 012",
    createdAt: "05/07/2025",
    lastAccess: "30/03/2026 18:31",
    password: "Atlantique123!",
  },
  {
    id: 9,
    name: "Sophie Nkoulou",
    email: "s.nkoulou@outlook.fr",
    category: "diaspora",
    status: "actif",
    subscription: "6 mois",
    expiry: "22/06/2026",
    phone: "+33 6 12 34 56 78",
    createdAt: "22/12/2025",
    lastAccess: "01/04/2026 13:10",
    password: "Sophie123!",
  },
  {
    id: 10,
    name: "OMS Cameroun",
    email: "info@who-cm.org",
    category: "organisation_internationale",
    status: "actif",
    subscription: "12 mois",
    expiry: "10/10/2026",
    phone: "+237 222 890 123",
    createdAt: "10/10/2024",
    lastAccess: "28/03/2026 15:44",
    password: "Oms123!",
  },
];

export const INITIAL_OFFERS: SubscriptionOffer[] = [
  {
    id: 1,
    name: "Abonnement 6 mois",
    duration: "6 mois",
    durationMonths: 6,
    price: "26 250 FCFA",
    priceNum: 26250,
    active: true,
    description: "Acces complet au kiosque pendant 6 mois.",
  },
  {
    id: 2,
    name: "Abonnement 12 mois",
    duration: "12 mois",
    durationMonths: 12,
    price: "52 500 FCFA",
    priceNum: 52500,
    active: true,
    description: "Offre recommandee avec acces complet sur 12 mois.",
  },
];

export const INITIAL_SUBSCRIPTIONS: Subscription[] = [
  {
    id: 1,
    subscriberId: 1,
    subscriberName: "Jean-Pierre Kamga",
    offerId: 2,
    offer: "12 mois",
    startDate: "15/09/2025",
    endDate: "15/09/2026",
    status: "actif",
    amount: "52 500 FCFA",
    paymentMethod: "Virement",
  },
  {
    id: 2,
    subscriberId: 2,
    subscriberName: "Ministere des Finances",
    offerId: 2,
    offer: "12 mois",
    startDate: "01/12/2025",
    endDate: "01/12/2026",
    status: "actif",
    amount: "52 500 FCFA",
    paymentMethod: "Bon de commande",
  },
  {
    id: 3,
    subscriberId: 3,
    subscriberName: "Marie Fouda",
    offerId: 1,
    offer: "6 mois",
    startDate: "10/08/2025",
    endDate: "10/02/2026",
    status: "expiré",
    amount: "26 250 FCFA",
    paymentMethod: "Mobile Money",
  },
  {
    id: 4,
    subscriberId: 4,
    subscriberName: "Total Energies Cameroun",
    offerId: 2,
    offer: "12 mois",
    startDate: "30/06/2025",
    endDate: "30/06/2026",
    status: "actif",
    amount: "52 500 FCFA",
    paymentMethod: "Virement",
  },
  {
    id: 5,
    subscriberId: 5,
    subscriberName: "Ambassade de France",
    offerId: 2,
    offer: "12 mois",
    startDate: "15/11/2025",
    endDate: "15/11/2026",
    status: "actif",
    amount: "52 500 FCFA",
    paymentMethod: "Virement",
  },
  {
    id: 6,
    subscriberId: 6,
    subscriberName: "Paul Essomba",
    offerId: 2,
    offer: "12 mois",
    startDate: "01/01/2026",
    endDate: "01/01/2027",
    status: "suspendu",
    amount: "52 500 FCFA",
    paymentMethod: "Especes",
  },
  {
    id: 7,
    subscriberId: 9,
    subscriberName: "Sophie Nkoulou",
    offerId: 1,
    offer: "6 mois",
    startDate: "22/12/2025",
    endDate: "22/06/2026",
    status: "actif",
    amount: "26 250 FCFA",
    paymentMethod: "Carte",
  },
];

export const INITIAL_DEVICES: Device[] = [
  {
    id: 1,
    subscriberId: 1,
    name: "MacBook Pro",
    type: "desktop",
    browser: "Chrome 124",
    lastActive: "Actif maintenant",
    ip: "154.72.xxx.xxx",
    current: true,
  },
  {
    id: 2,
    subscriberId: 1,
    name: "iPhone 15",
    type: "mobile",
    browser: "Safari 18",
    lastActive: "Hier, 18h45",
    ip: "197.239.xxx.xxx",
    current: false,
  },
  {
    id: 3,
    subscriberId: 9,
    name: "Surface Pro",
    type: "tablet",
    browser: "Edge 123",
    lastActive: "31/03/2026 09:11",
    ip: "41.202.xxx.xxx",
    current: false,
  },
];

export const INITIAL_NOTIFICATIONS: Notification[] = [
  {
    id: 1,
    subscriberId: 1,
    title: "Nouvelle edition disponible",
    message:
      "Cameroon Tribune N12456 du 01/04/2026 est disponible dans votre kiosque.",
    type: "info",
    date: "01/04/2026 08:00",
    read: false,
  },
  {
    id: 2,
    subscriberId: 1,
    title: "Rappel d'expiration",
    message:
      "Votre abonnement expire dans moins de 6 mois. Pensez a anticiper le renouvellement.",
    type: "warning",
    date: "31/03/2026 10:00",
    read: false,
  },
  {
    id: 3,
    subscriberId: 1,
    title: "Paiement confirme",
    message: "Votre paiement de 52 500 FCFA a ete enregistre avec succes.",
    type: "success",
    date: "15/03/2026 14:30",
    read: true,
  },
  {
    id: 4,
    subscriberId: 9,
    title: "Edition archivee disponible",
    message: "Les archives de mars sont accessibles depuis votre kiosque.",
    type: "info",
    date: "29/03/2026 07:50",
    read: false,
  },
];

export const INITIAL_NOTIFICATION_BATCHES: NotificationBatch[] = [
  {
    id: 1,
    title: "Nouvelle edition disponible",
    message: "La nouvelle edition du jour a ete publiee.",
    audience: "all",
    recipients: 4287,
    date: "01/04/2026 08:00",
  },
  {
    id: 2,
    title: "Rappel de renouvellement",
    message: "Votre abonnement arrive bientot a expiration.",
    audience: "expired",
    recipients: 489,
    date: "25/03/2026 09:30",
  },
  {
    id: 3,
    title: "Maintenance programmee",
    message: "Une maintenance aura lieu samedi de 22h a minuit.",
    audience: "all",
    recipients: 4287,
    date: "20/03/2026 17:00",
  },
];

export const INITIAL_ACTIVITY_LOGS: ActivityLog[] = [
  {
    id: 1,
    actor: "Admin (Super Admin)",
    action: "Creation edition",
    target: "Cameroon Tribune N12456",
    date: "01/04/2026 07:30",
    ip: "154.72.168.12",
  },
  {
    id: 2,
    actor: "Admin (Editeur)",
    action: "Publication edition",
    target: "Cameroon Tribune N12456",
    date: "01/04/2026 07:45",
    ip: "154.72.168.12",
  },
  {
    id: 3,
    actor: "Admin (Support)",
    action: "Reinitialisation mot de passe",
    target: "Marie Fouda",
    date: "31/03/2026 16:20",
    ip: "154.72.168.15",
  },
  {
    id: 4,
    actor: "Admin (Super Admin)",
    action: "Suspension compte",
    target: "Paul Essomba",
    date: "31/03/2026 14:10",
    ip: "154.72.168.12",
  },
  {
    id: 5,
    actor: "Systeme",
    action: "Expiration abonnement",
    target: "Marie Fouda",
    date: "10/02/2026 00:00",
    ip: "-",
  },
];

export const INITIAL_INVOICES: Invoice[] = [
  {
    id: "FAC-2025-0042",
    subscriberId: 1,
    subscriptionId: 1,
    date: "15/09/2025",
    period: "Sept 2025 - Sept 2026",
    amount: "52 500 FCFA",
    status: "Payée",
  },
  {
    id: "FAC-2024-0018",
    subscriberId: 1,
    subscriptionId: 1,
    date: "15/09/2024",
    period: "Sept 2024 - Sept 2025",
    amount: "52 500 FCFA",
    status: "Payée",
  },
  {
    id: "FAC-2025-0109",
    subscriberId: 9,
    subscriptionId: 7,
    date: "22/12/2025",
    period: "Dec 2025 - Juin 2026",
    amount: "26 250 FCFA",
    status: "Payée",
  },
];

export const INITIAL_SUPPORT_TICKETS: SupportTicket[] = [
  {
    id: "TK-001",
    subscriberId: 1,
    subject: "Probleme d'acces au PDF",
    message: "Impossible d'ouvrir l'edition archivee sur mobile.",
    status: "résolu",
    date: "25/03/2026",
    updatedAt: "26/03/2026 11:15",
  },
  {
    id: "TK-002",
    subscriberId: 1,
    subject: "Question sur le renouvellement",
    message: "Je souhaite renouveler mon abonnement avant la date d'echeance.",
    status: "ouvert",
    date: "30/03/2026",
    updatedAt: "30/03/2026 10:08",
  },
];

export const INITIAL_CAMPAIGNS: Campaign[] = [
  {
    id: 1,
    name: "Campagne renouvellement Mars",
    subject: "Renouvelez votre abonnement avant expiration",
    content: "Nous vous accompagnons pour renouveler votre acces sans interruption.",
    status: "envoyée",
    date: "01/03/2026",
    audience: "expired",
    recipients: 489,
    opened: 312,
    clicked: 87,
  },
  {
    id: 2,
    name: "Bienvenue nouveaux abonnes",
    subject: "Bienvenue sur votre kiosque numerique",
    content: "Retrouvez vos editions et gerez vos preferences dans votre espace.",
    status: "envoyée",
    date: "15/02/2026",
    audience: "all",
    recipients: 156,
    opened: 134,
    clicked: 45,
  },
  {
    id: 3,
    name: "Offre speciale Fete nationale",
    subject: "Une offre speciale arrive bientot",
    content: "Profitez d'une remise reservee a certains abonnes.",
    status: "brouillon",
    date: "-",
    audience: "manual",
    recipients: 0,
    opened: 0,
    clicked: 0,
  },
];

export const INITIAL_SETTINGS: PlatformSettings = {
  platformName: "Cameroon Tribune",
  contactEmail: "abonnement@cameroontribune.cm",
  phone: "+237 222 30 41 50",
  address: "Yaounde, Cameroun",
  archiveBeforeDate: "01/01/2026",
  deviceLimit: 3,
  autoBlock: true,
  twoFactorForAdmins: true,
  watermarkPdf: true,
  notifications: {
    reminder30: true,
    reminder7: true,
    newEdition: true,
    paymentConfirmation: true,
    deviceOverflow: true,
  },
};

export const INITIAL_ADMIN_ACCOUNTS: AdminAccount[] = [
  {
    id: 1,
    name: "Super Admin",
    email: "admin@cameroontribune.cm",
    role: "Super Admin",
    password: "Admin123!",
  },
  {
    id: 2,
    name: "Equipe Marketing",
    email: "marketing@cameroontribune.cm",
    role: "Marketing",
    password: "Market123!",
  },
];

export function createInitialAppData(): AppDataState {
  return {
    editions: INITIAL_EDITIONS.map((item) => ({ ...item })),
    editionTypes: INITIAL_EDITION_TYPES.map((item) => ({ ...item })),
    subscribers: INITIAL_SUBSCRIBERS.map((item) => ({ ...item })),
    offers: INITIAL_OFFERS.map((item) => ({ ...item })),
    subscriptions: INITIAL_SUBSCRIPTIONS.map((item) => ({ ...item })),
    devices: INITIAL_DEVICES.map((item) => ({ ...item })),
    notifications: INITIAL_NOTIFICATIONS.map((item) => ({ ...item })),
    notificationBatches: INITIAL_NOTIFICATION_BATCHES.map((item) => ({
      ...item,
    })),
    activityLogs: INITIAL_ACTIVITY_LOGS.map((item) => ({ ...item })),
    invoices: INITIAL_INVOICES.map((item) => ({ ...item })),
    supportTickets: INITIAL_SUPPORT_TICKETS.map((item) => ({ ...item })),
    campaigns: INITIAL_CAMPAIGNS.map((item) => ({ ...item })),
    settings: {
      ...INITIAL_SETTINGS,
      notifications: { ...INITIAL_SETTINGS.notifications },
    },
    adminAccounts: INITIAL_ADMIN_ACCOUNTS.map((item) => ({ ...item })),
  };
}

export function parseFrDate(value: string): Date {
  const [datePart, timePart] = value.split(" ");
  const [day, month, year] = datePart.split("/").map(Number);
  const [hours, minutes] = (timePart ?? "00:00").split(":").map(Number);
  return new Date(year, month - 1, day, hours, minutes ?? 0, 0, 0);
}

export function formatFrDate(date: Date): string {
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatDateTime(date: Date): string {
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  return `${formatFrDate(date)} ${hours}:${minutes}`;
}

export function formatDateForEditionCode(dateValue: string): string {
  const parsedDate = parseFrDate(dateValue);
  const year = parsedDate.getFullYear();
  const month = String(parsedDate.getMonth() + 1).padStart(2, "0");
  const day = String(parsedDate.getDate()).padStart(2, "0");
  return `${year}${month}${day}`;
}

export function generateEditionTitle(
  editionType: Pick<EditionType, "name" | "code" | "namingPattern">,
  dateValue: string
): string {
  if (!dateValue.trim()) {
    return "";
  }

  switch (editionType.namingPattern) {
    case "code-iso-date":
      return `${editionType.code}_${formatDateForEditionCode(dateValue)}`;
    case "label-date":
    default:
      return `${editionType.name} - ${dateValue}`;
  }
}

export function getEditionPublicationStatus(
  editionDate: string,
  archiveBeforeDate: string
): EditionStatus {
  if (!archiveBeforeDate.trim()) {
    return "published";
  }

  return parseFrDate(editionDate) < parseFrDate(archiveBeforeDate)
    ? "archived"
    : "published";
}

export function getAutomaticEditionPages(typeCode: string): number {
  switch (typeCode) {
    case "CT":
      return 24;
    case "NYG":
      return 36;
    default:
      return 32;
  }
}

export function getEditionNamingPatternLabel(pattern: EditionNamingPattern): string {
  switch (pattern) {
    case "code-iso-date":
      return "Code court + date ISO (CT_YYYYMMDD)";
    case "label-date":
    default:
      return "Libelle + date francaise (Cameroon Tribune - JJ/MM/AAAA)";
  }
}

export function addMonthsToDate(dateValue: string, months: number): string {
  const baseDate = parseFrDate(dateValue);
  const nextDate = new Date(baseDate);
  nextDate.setMonth(nextDate.getMonth() + months);
  return formatFrDate(nextDate);
}

export function formatCurrency(value: number): string {
  return `${value.toLocaleString("fr-FR")} FCFA`;
}

export function getStatusColor(status: string): string {
  switch (status) {
    case "actif":
    case "published":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "expiré":
    case "expired":
      return "bg-red-50 text-red-700 border-red-200";
    case "suspendu":
    case "suspended":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "draft":
      return "bg-gray-50 text-gray-600 border-gray-200";
    case "archived":
      return "bg-blue-50 text-blue-700 border-blue-200";
    case "en_attente":
      return "bg-purple-50 text-purple-700 border-purple-200";
    case "résolu":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "ouvert":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "en_cours":
      return "bg-blue-50 text-blue-700 border-blue-200";
    default:
      return "bg-gray-50 text-gray-600 border-gray-200";
  }
}

export function getCategoryColor(category: string): string {
  switch (category) {
    case "personnel":
      return "bg-sky-50 text-sky-700 border-sky-200";
    case "institution":
      return "bg-violet-50 text-violet-700 border-violet-200";
    case "entreprise":
      return "bg-orange-50 text-orange-700 border-orange-200";
    case "organisation_internationale":
      return "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200";
    case "VIP":
      return "bg-yellow-50 text-yellow-700 border-yellow-200";
    case "diaspora":
      return "bg-teal-50 text-teal-700 border-teal-200";
    default:
      return "bg-gray-50 text-gray-600 border-gray-200";
  }
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((chunk) => chunk[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export function getAudienceLabel(audience: AudienceFilter): string {
  switch (audience) {
    case "active":
      return "Actifs uniquement";
    case "expired":
      return "Expirés uniquement";
    case "manual":
      return "Sélection manuelle";
    case "personal":
      return "Abonnés personnels";
    case "institutional":
      return "Institutions et entreprises";
    default:
      return "Tous les abonnés";
  }
}

export function getCategoryLabel(category: string): string {
  switch (category) {
    case "organisation_internationale":
      return "Org. Int.";
    case "VIP":
      return "VIP";
    default:
      return category.charAt(0).toUpperCase() + category.slice(1);
  }
}

export function getLatestSubscription(
  subscriptions: Subscription[],
  subscriberId: number
): Subscription | null {
  return (
    subscriptions
      .filter((entry) => entry.subscriberId === subscriberId)
      .sort((left, right) => parseFrDate(right.endDate).getTime() - parseFrDate(left.endDate).getTime())[0] ??
    null
  );
}

export function syncSubscriberWithSubscription(
  subscriber: Subscriber,
  subscription: Subscription | null
): Subscriber {
  if (!subscription) {
    return subscriber;
  }

  return {
    ...subscriber,
    subscription: subscription.offer,
    expiry: subscription.endDate,
    status:
      subscriber.status === "suspendu"
        ? "suspendu"
        : subscription.status === "en_attente"
          ? subscriber.status
          : (subscription.status as SubscriberStatus),
  };
}

export function getAudienceRecipients(
  subscribers: Subscriber[],
  audience: AudienceFilter,
  manualRecipientIds: number[] = []
): Subscriber[] {
  switch (audience) {
    case "active":
      return subscribers.filter((subscriber) => subscriber.status === "actif");
    case "expired":
      return subscribers.filter((subscriber) => subscriber.status === "expiré");
    case "manual":
      return subscribers.filter((subscriber) => manualRecipientIds.includes(subscriber.id));
    case "personal":
      return subscribers.filter((subscriber) => subscriber.category === "personnel");
    case "institutional":
      return subscribers.filter((subscriber) =>
        ["institution", "entreprise", "organisation_internationale"].includes(
          subscriber.category
        )
      );
    default:
      return subscribers;
  }
}

export function getNextNumericId(items: Array<{ id: number }>): number {
  return items.reduce((maxId, item) => Math.max(maxId, item.id), 0) + 1;
}

export function getNextTicketId(items: SupportTicket[]): string {
  const nextValue =
    items.reduce((maxValue, item) => {
      const numericPart = Number(item.id.replace("TK-", ""));
      return Number.isFinite(numericPart) ? Math.max(maxValue, numericPart) : maxValue;
    }, 0) + 1;
  return `TK-${String(nextValue).padStart(3, "0")}`;
}

export function getNextInvoiceId(items: Invoice[]): string {
  const nextValue =
    items.reduce((maxValue, item) => {
      const numericPart = Number(item.id.split("-").at(-1));
      return Number.isFinite(numericPart) ? Math.max(maxValue, numericPart) : maxValue;
    }, 0) + 1;
  return `FAC-${new Date().getFullYear()}-${String(nextValue).padStart(4, "0")}`;
}

export function createFileDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(blobUrl);
}

export function buildStats(data: AppDataState): AppStats {
  return {
    totalSubscribers: data.subscribers.length,
    activeSubscriptions: data.subscriptions.filter((entry) => entry.status === "actif").length,
    expiredSubscriptions: data.subscriptions.filter((entry) => entry.status === "expiré").length,
    suspended: data.subscribers.filter((entry) => entry.status === "suspendu").length,
    totalEditions: data.editions.length,
    monthlyRevenue: formatCurrency(
      data.subscriptions
        .filter((entry) => entry.status === "actif")
        .reduce((total, entry) => total + Number(entry.amount.replace(/[^\d]/g, "")), 0)
    ),
    renewalRate:
      data.subscriptions.length === 0
        ? 0
        : Number(
          (
            (data.subscriptions.filter((entry) => entry.status === "actif").length /
              data.subscriptions.length) *
            100
          ).toFixed(1)
        ),
    avgDailyViews:
      data.editions.length === 0
        ? 0
        : Math.round(
          data.editions.reduce((total, entry) => total + entry.views, 0) / data.editions.length
        ),
  };
}

export function prependActivityLog(
  logs: ActivityLog[],
  payload: Omit<ActivityLog, "id">
): ActivityLog[] {
  return [
    {
      id: getNextNumericId(logs),
      ...payload,
    },
    ...logs,
  ];
}
