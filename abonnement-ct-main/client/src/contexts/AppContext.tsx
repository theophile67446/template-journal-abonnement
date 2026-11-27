import {
  createContext,
  useContext,
  useEffect,
  useState,
  type Dispatch,
  type ReactNode,
  type SetStateAction,
} from "react";
import {
  addMonthsToDate,
  createInitialAppData,
  formatCurrency,
  formatDateTime,
  formatFrDate,
  getLatestSubscription,
  getNextInvoiceId,
  getNextNumericId,
  parseFrDate,
  syncSubscriberWithSubscription,
  type AdminAccount,
  type AppDataState,
  type Subscriber,
  type Subscription,
  type ViewType,
} from "@/lib/data";

interface AppContextType extends AppDataState {
  setData: Dispatch<SetStateAction<AppDataState>>;
  view: ViewType;
  setView: Dispatch<SetStateAction<ViewType>>;
  userSection: string;
  setUserSection: Dispatch<SetStateAction<string>>;
  adminSection: string;
  setAdminSection: Dispatch<SetStateAction<string>>;
  adminEditionTypeFilter: string;
  setAdminEditionTypeFilter: Dispatch<SetStateAction<string>>;
  readingEdition: number | null;
  setReadingEdition: Dispatch<SetStateAction<number | null>>;
  currentSubscriberId: number | null;
  setCurrentSubscriberId: Dispatch<SetStateAction<number | null>>;
  currentAdminId: number | null;
  setCurrentAdminId: Dispatch<SetStateAction<number | null>>;
  currentSubscriber: Subscriber | null;
  currentAdmin: AdminAccount | null;
  currentSubscription: Subscription | null;
  currentDevices: AppDataState["devices"];
  currentNotifications: AppDataState["notifications"];
  currentInvoices: AppDataState["invoices"];
  currentSupportTickets: AppDataState["supportTickets"];
  stats: {
    totalSubscribers: number;
    activeSubscriptions: number;
    expiredSubscriptions: number;
    suspended: number;
    totalEditions: number;
    monthlyRevenue: string;
    renewalRate: number;
    avgDailyViews: number;
  };
  login: (email: string, password: string) => {
    success: boolean;
    message: string;
    view?: ViewType;
  };
  quickLoginAsSubscriber: (subscriberId?: number) => void;
  quickLoginAsAdmin: (adminId?: number) => void;
  registerSubscriber: (payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    category: string;
    offerId?: number;
  }) => { success: boolean; message: string; subscriber?: Subscriber };
  requestPasswordReset: (email: string) => { success: boolean; message: string };
  logout: () => void;
}

interface PersistedState {
  data: AppDataState;
  view: ViewType;
  userSection: string;
  adminSection: string;
  adminEditionTypeFilter: string;
  readingEdition: number | null;
  currentSubscriberId: number | null;
  currentAdminId: number | null;
}

const STORAGE_KEY = "cameroon-tribune-app-state";
const AppContext = createContext<AppContextType | null>(null);

function loadPersistedState(): PersistedState | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as PersistedState) : null;
  } catch {
    return null;
  }
}

function getEffectiveSubscriptionStatus(subscription: Subscription): Subscription["status"] {
  if (subscription.status === "suspendu" || subscription.status === "en_attente") {
    return subscription.status;
  }

  const endDate = parseFrDate(subscription.endDate);
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  return endDate < today ? "expiré" : "actif";
}

export function AppProvider({ children }: { children: ReactNode }) {
  const persisted = loadPersistedState();
  const [data, setData] = useState<AppDataState>(() => persisted?.data ?? createInitialAppData());
  const [view, setView] = useState<ViewType>(() => persisted?.view ?? "login");
  const [userSection, setUserSection] = useState(() => persisted?.userSection ?? "dashboard");
  const [adminSection, setAdminSection] = useState(() => persisted?.adminSection ?? "dashboard");
  const [adminEditionTypeFilter, setAdminEditionTypeFilter] = useState(
    () => persisted?.adminEditionTypeFilter ?? "all"
  );
  const [readingEdition, setReadingEdition] = useState<number | null>(
    () => persisted?.readingEdition ?? null
  );
  const [currentSubscriberId, setCurrentSubscriberId] = useState<number | null>(
    () => persisted?.currentSubscriberId ?? 1
  );
  const [currentAdminId, setCurrentAdminId] = useState<number | null>(
    () => persisted?.currentAdminId ?? 1
  );

  const subscriptions = data.subscriptions.map((subscription) => ({
    ...subscription,
    status: getEffectiveSubscriptionStatus(subscription),
  }));
  const subscribers = data.subscribers.map((subscriber) =>
    syncSubscriberWithSubscription(
      subscriber,
      getLatestSubscription(subscriptions, subscriber.id)
    )
  );

  const currentSubscriber =
    subscribers.find((subscriber) => subscriber.id === currentSubscriberId) ?? null;
  const currentAdmin =
    data.adminAccounts.find((admin) => admin.id === currentAdminId) ?? data.adminAccounts[0] ?? null;
  const currentSubscription = currentSubscriber
    ? getLatestSubscription(subscriptions, currentSubscriber.id)
    : null;
  const currentDevices = currentSubscriber
    ? data.devices.filter((device) => device.subscriberId === currentSubscriber.id)
    : [];
  const currentNotifications = currentSubscriber
    ? data.notifications
      .filter((notification) => notification.subscriberId === currentSubscriber.id)
      .sort((left, right) => parseFrDate(right.date).getTime() - parseFrDate(left.date).getTime())
    : [];
  const currentInvoices = currentSubscriber
    ? data.invoices
      .filter((invoice) => invoice.subscriberId === currentSubscriber.id)
      .sort((left, right) => parseFrDate(right.date).getTime() - parseFrDate(left.date).getTime())
    : [];
  const currentSupportTickets = currentSubscriber
    ? data.supportTickets
      .filter((ticket) => ticket.subscriberId === currentSubscriber.id)
      .sort((left, right) => parseFrDate(right.updatedAt).getTime() - parseFrDate(left.updatedAt).getTime())
    : [];

  const stats = {
    totalSubscribers: subscribers.length,
    activeSubscriptions: subscriptions.filter((entry) => entry.status === "actif").length,
    expiredSubscriptions: subscriptions.filter((entry) => entry.status === "expiré").length,
    suspended: subscribers.filter((entry) => entry.status === "suspendu").length,
    totalEditions: data.editions.length,
    monthlyRevenue: formatCurrency(
      subscriptions
        .filter((entry) => entry.status === "actif")
        .reduce((total, entry) => total + Number(entry.amount.replace(/[^\d]/g, "")), 0)
    ),
    renewalRate:
      subscriptions.length === 0
        ? 0
        : Number(
          (
            (subscriptions.filter((entry) => entry.status === "actif").length /
              subscriptions.length) *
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

  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }

    const persistedState: PersistedState = {
      data,
      view,
      userSection,
      adminSection,
      adminEditionTypeFilter,
      readingEdition,
      currentSubscriberId,
      currentAdminId,
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(persistedState));
  }, [adminEditionTypeFilter, adminSection, currentAdminId, currentSubscriberId, data, readingEdition, userSection, view]);

  function login(email: string, password: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const admin = data.adminAccounts.find((entry) => entry.email.toLowerCase() === normalizedEmail);
    if (admin) {
      if (admin.password !== password) {
        return { success: false, message: "Mot de passe administrateur incorrect." };
      }

      setCurrentAdminId(admin.id);
      setView("admin");
      setAdminSection("dashboard");
      setAdminEditionTypeFilter("all");
      return { success: true, message: `Bienvenue ${admin.name}.`, view: "admin" as const };
    }

    const subscriber = subscribers.find(
      (entry) => entry.email.toLowerCase() === normalizedEmail
    );
    if (!subscriber) {
      return { success: false, message: "Aucun compte ne correspond a cette adresse e-mail." };
    }
    if (subscriber.password !== password) {
      return { success: false, message: "Mot de passe incorrect." };
    }
    if (subscriber.status === "suspendu") {
      return { success: false, message: "Ce compte est suspendu. Contactez le support." };
    }

    setCurrentSubscriberId(subscriber.id);
    setView("user");
    setUserSection("dashboard");
    setData((previous) => ({
      ...previous,
      subscribers: previous.subscribers.map((entry) =>
        entry.id === subscriber.id ? { ...entry, lastAccess: formatDateTime(new Date()) } : entry
      ),
    }));
    return { success: true, message: `Bienvenue ${subscriber.name}.`, view: "user" as const };
  }

  function quickLoginAsSubscriber(subscriberId = 1) {
    setCurrentSubscriberId(subscriberId);
    setView("user");
    setUserSection("dashboard");
  }

  function quickLoginAsAdmin(adminId = 1) {
    setCurrentAdminId(adminId);
    setView("admin");
    setAdminSection("dashboard");
    setAdminEditionTypeFilter("all");
  }

  function registerSubscriber(payload: {
    name: string;
    email: string;
    phone: string;
    password: string;
    category: string;
    offerId?: number;
  }) {
    const normalizedEmail = payload.email.trim().toLowerCase();
    if (data.subscribers.some((entry) => entry.email.toLowerCase() === normalizedEmail)) {
      return { success: false, message: "Un compte existe deja avec cette adresse e-mail." };
    }

    const offer = data.offers.find((entry) => entry.id === (payload.offerId ?? data.offers[0]?.id));
    if (!offer) {
      return { success: false, message: "Aucune offre disponible." };
    }

    const startDate = formatFrDate(new Date());
    const endDate = addMonthsToDate(startDate, offer.durationMonths);
    const subscriberId = getNextNumericId(data.subscribers);
    const subscriptionId = getNextNumericId(data.subscriptions);
    const subscriber: Subscriber = {
      id: subscriberId,
      name: payload.name.trim(),
      email: normalizedEmail,
      phone: payload.phone.trim(),
      category: payload.category,
      status: "actif",
      subscription: offer.duration,
      expiry: endDate,
      createdAt: startDate,
      lastAccess: formatDateTime(new Date()),
      password: payload.password,
    };

    setData((previous) => ({
      ...previous,
      subscribers: [...previous.subscribers, subscriber],
      subscriptions: [
        {
          id: subscriptionId,
          subscriberId,
          subscriberName: subscriber.name,
          offerId: offer.id,
          offer: offer.duration,
          startDate,
          endDate,
          status: "actif",
          amount: offer.price,
          paymentMethod: "Paiement d'essai",
        },
        ...previous.subscriptions,
      ],
      invoices: [
        {
          id: getNextInvoiceId(previous.invoices),
          subscriberId,
          subscriptionId,
          date: startDate,
          period: `${startDate} - ${endDate}`,
          amount: offer.price,
          status: "Payée",
        },
        ...previous.invoices,
      ],
      notifications: [
        {
          id: getNextNumericId(previous.notifications),
          subscriberId,
          title: "Bienvenue sur Cameroon Tribune",
          message: "Votre compte a ete cree et votre acces de demonstration est actif.",
          type: "success",
          date: formatDateTime(new Date()),
          read: false,
        },
        ...previous.notifications,
      ],
    }));
    setCurrentSubscriberId(subscriberId);
    setView("user");
    setUserSection("dashboard");

    return { success: true, message: "Votre compte a ete cree avec succes.", subscriber };
  }

  function requestPasswordReset(email: string) {
    const normalizedEmail = email.trim().toLowerCase();
    const exists =
      data.subscribers.some((entry) => entry.email.toLowerCase() === normalizedEmail) ||
      data.adminAccounts.some((entry) => entry.email.toLowerCase() === normalizedEmail);
    return exists
      ? {
        success: true,
        message: "Un lien de reinitialisation a ete simule pour cette adresse.",
      }
      : { success: false, message: "Aucun compte ne correspond a cette adresse." };
  }

  function logout() {
    setView("login");
    setReadingEdition(null);
  }

  return (
    <AppContext.Provider
      value={{
        ...data,
        subscribers,
        subscriptions,
        setData,
        view,
        setView,
        userSection,
        setUserSection,
        adminSection,
        setAdminSection,
        adminEditionTypeFilter,
        setAdminEditionTypeFilter,
        readingEdition,
        setReadingEdition,
        currentSubscriberId,
        setCurrentSubscriberId,
        currentAdminId,
        setCurrentAdminId,
        currentSubscriber,
        currentAdmin,
        currentSubscription,
        currentDevices,
        currentNotifications,
        currentInvoices,
        currentSupportTickets,
        stats,
        login,
        quickLoginAsSubscriber,
        quickLoginAsAdmin,
        registerSubscriber,
        requestPasswordReset,
        logout,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error("useApp must be used within AppProvider");
  }
  return context;
}
