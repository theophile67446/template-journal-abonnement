export type ViewType = "login" | "user" | "admin";
export type SubscriberStatus = "actif" | "expiré" | "suspendu";
export type SubscriptionStatus = "actif" | "expiré" | "suspendu" | "en_attente" | "annulé";
export type EditionStatus = "published" | "draft" | "archived";
export type EditionNamingPattern = "label-date" | "code-iso-date";
export type EditionProcessingStatus = "missing" | "queued" | "processing" | "ready" | "failed";
export type NotificationType = "info" | "warning" | "success";
export type SubscriberEmailTemplateKey =
  | "renewal_reminder"
  | "payment_followup"
  | "new_edition_highlight"
  | "account_reactivation"
  | "support_followup";
export type DeviceType = "desktop" | "mobile" | "tablet";
export type TicketStatus = "ouvert" | "en_cours" | "résolu";
export type TicketPriority = "basse" | "normale" | "haute" | "critique";
export type TicketCategory = "technique" | "facturation" | "compte" | "contenu" | "autre";
export type CampaignStatus = "envoyée" | "brouillon" | "programmée";
export type AudienceFilter = "all" | "active" | "expired" | "manual" | "personal" | "institutional";
export type AdminRole = "Super Admin" | "Editeur" | "Support" | "Marketing";

export interface EditionReaderPage {
  pageNumber: number;
  text: string;
  paragraphs: string[];
  searchText?: string;
  articleTitle?: string;
  title?: string;
  section?: string;
  articleSummary?: string;
  keywords?: string[];
  entities?: string[];
}

export type EditionAudioStatus = "missing" | "queued" | "generating" | "ready" | "failed";

export interface EditionAudioSegment {
  id: string;
  pageNumbers: number[];
  audioUrl: string;
  duration?: number;
}

export interface EditionAudioResponse {
  editionId: string;
  audioStatus: EditionAudioStatus;
  audioProvider?: string;
  audioModel?: string;
  audioVoice?: string;
  audioSegments: EditionAudioSegment[];
  audioUrl?: string;
  error?: string;
}

export interface EditionTocEntry {
  id: string;
  title: string;
  pageNumber: number;
  level: number;
  section?: string;
  children?: EditionTocEntry[];
  pageEnd?: number;
  subtitle?: string;
  importance?: "high" | "medium" | "low";
  contentType?: "cover" | "article" | "dossier" | "breve" | "interview" | "annonce" | "pub" | "other";
  preview?: string;
  author?: string;
}

export interface EditionToc {
  editionId: string;
  entries: EditionTocEntry[];
  coverEntry?: EditionTocEntry;
  sectionOrder?: string[];
  primarySource?: "editorial" | "heuristic" | "toc";
}

export interface Edition {
  id: string;
  title: string;
  date: string;
  type: string;
  typeLabel: string;
  status: EditionStatus;
  cover: string;
  views: number;
  summary?: string;
  pages: number;
  pageCount?: number;
  pdfUrl?: string;
  processingStatus?: EditionProcessingStatus;
  processingError?: string;
  fileSize?: number;
  sha256?: string;
  deletedAt?: string | null;
  readerPages?: EditionReaderPage[];
}

export interface EditionType {
  id: string;
  name: string;
  code: string;
  description: string;
  active: boolean;
  displayOrder: number;
  namingPattern: EditionNamingPattern;
}

export interface Subscriber {
  id: string;
  name: string;
  email: string;
  category: string;
  company: string;
  status: SubscriberStatus;
  subscription: string;
  expiry: string;
  phone: string;
  createdAt: string;
  lastAccess: string;
  password: string;
  mustChangePassword?: boolean;
}

export interface SubscriptionOffer {
  id: string;
  name: string;
  duration: string;
  durationMonths: number;
  price: string;
  priceNum: number;
  active: boolean;
  description: string;
}

export interface Subscription {
  id: string;
  subscriberId: string;
  subscriberName: string;
  offerId: string;
  offer: string;
  startDate: string;
  endDate: string;
  status: SubscriptionStatus;
  amount: string;
  paymentMethod: string;
}

export interface Device {
  id: string;
  subscriberId: string;
  name: string;
  type: DeviceType;
  browser: string;
  lastActive: string;
  ip: string;
  current: boolean;
  fingerprint?: string;
}

export interface Notification {
  id: string;
  subscriberId: string;
  title: string;
  message: string;
  type: NotificationType;
  date: string;
  read: boolean;
}

export interface NotificationBatch {
  id: string;
  title: string;
  message: string;
  audience: AudienceFilter;
  recipients: number;
  date: string;
}

export interface ActivityLog {
  id: string;
  actor: string;
  action: string;
  target: string;
  date: string;
  ip: string;
}

export interface Invoice {
  id: string;
  reference: string;
  subscriberId: string;
  subscriptionId: string;
  date: string;
  period: string;
  amount: string;
  status: "Payée" | "En attente";
}

export interface SupportTicket {
  id: string;
  reference: string;
  subscriberId: string;
  subject: string;
  message: string;
  response?: string;
  status: TicketStatus;
  priority: TicketPriority;
  category: TicketCategory;
  date: string;
  updatedAt: string;
}

export interface Campaign {
  id: string;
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

export interface SubscriberEmailTemplate {
  key: SubscriberEmailTemplateKey;
  label: string;
  description: string;
  notificationTitle: string;
  notificationType: NotificationType;
  subject: string;
  body: string;
}

export type RenewalIntentStatus = "draft" | "pending_payment" | "paid" | "activated" | "cancelled" | "expired";
export type PaymentTransactionStatus = "initiated" | "pending_user_action" | "pending_provider" | "paid" | "failed" | "cancelled" | "refunded";
export type RenewalModeType = "new" | "stack" | "manual_override";

export interface RenewalIntent {
  id: string;
  subscriberId: string;
  offerId: string;
  offerName?: string;
  startDate: string;
  endDate: string;
  renewalMode: RenewalModeType;
  status: RenewalIntentStatus;
  createdBy: "subscriber" | "admin" | "system";
  sourceChannel: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PaymentTransaction {
  id: string;
  renewalIntentId: string;
  subscriberId: string;
  subscriptionId?: string;
  method: string;
  provider?: string;
  amount: string;
  amountNum: number;
  currency: string;
  phoneNumber?: string;
  status: PaymentTransactionStatus;
  providerReference?: string;
  internalReference: string;
  idempotencyKey?: string;
  createdAt?: string;
  lastCheckedAt?: string;
}

export interface PlatformSettings {
  platformName: string;
  emailTemplates: SubscriberEmailTemplate[];
  contactEmail: string;
  phone: string;
  address: string;
  archiveBeforeDate: string;
  deviceLimit: number;
  autoBlock: boolean;
  twoFactorForAdmins: boolean;
  watermarkPdf: boolean;
  enableStructuredView: boolean;
  enableAdvancedSearch: boolean;
  editionAudioEnabled?: boolean;
  subscriberSubscriptionEnabled: boolean;
  renewalV2Enabled?: boolean;
  paymentTransactionsEnabled?: boolean;
  paymentOrangeMoneyEnabled?: boolean;
  paymentMtnMomoEnabled?: boolean;
  paymentCreditCardEnabled?: boolean;
  notifications: {
    reminder30: boolean;
    reminder7: boolean;
    newEdition: boolean;
    paymentConfirmation: boolean;
    deviceOverflow: boolean;
  };
}

export interface AdminAccount {
  id: string;
  name: string;
  email: string;
  role: AdminRole;
  password: string;
  twoFactorEnabled?: boolean;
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
  renewalIntents: RenewalIntent[];
  paymentTransactions: PaymentTransaction[];
  activityLogs: ActivityLog[];
  invoices: Invoice[];
  supportTickets: SupportTicket[];
  campaigns: Campaign[];
  adminAccounts: AdminAccount[];
  settings: PlatformSettings;
}

export interface SessionState {
  accountType: "subscriber" | "admin";
  accountId: string;
  email: string;
  role?: AdminRole;
  mustChangePassword?: boolean;
}

export interface ReaderSearchResult {
  editionId: string;
  editionTitle: string;
  editionDate: string;
  editionType: string;
  editionTypeLabel: string;
  editionCover: string;
  pageNumber: number;
  title: string;
  excerpt: string;
  section: string;
}

export interface StatsSummary {
  totalSubscribers: number;
  activeSubscriptions: number;
  expiredSubscriptions: number;
  suspended: number;
  totalEditions: number;
  monthlyRevenue: string;
  renewalRate: number;
  avgDailyViews: number;
}