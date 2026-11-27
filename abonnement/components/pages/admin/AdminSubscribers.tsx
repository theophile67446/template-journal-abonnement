"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import { getCachedClientIp } from "@/lib/client-ip";
import { permanentDeleteSubscriberWithFallback } from "@/lib/subscriber-delete";
import {
  moveSubscriberToTrashRequest,
  persistSubscriberRestoreLocally,
  persistSubscriberTrashLocally,
} from "@/lib/subscriber-trash";
import {
  canPermanentlyDeleteFromTrash,
  getTrashDaysRemaining,
  isSubscriberInTrash,
  TRASH_RETENTION_DAYS,
} from "@/lib/trash-policy";
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Download,
  Eye,
  Info,
  KeyRound,
  Loader2,
  Mail,
  MoreVertical,
  Pencil,
  Search,
  Send,
  SlidersHorizontal,
  Smartphone,
  Trash2,
  Undo2,
  UserPlus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/contexts/AppContext";
import {
  sendSubscriberNotificationRequest,
} from "@/lib/welcome-email";
import {
  cloneSubscriberEmailTemplates,
  formatDateTime,
  formatFrDate,
  getCategoryLabel,
  getInitials,
  getLatestSubscription,
  type NotificationType,
  type Subscriber,
  type SubscriberEmailTemplate,
} from "@/lib/data";

type NotificationDraft = {
  templateKey: string;
  subject: string;
  body: string;
  notificationTitle: string;
  notificationType: NotificationType;
};

const CUSTOM_TEMPLATE_KEY = "custom";

function renderTemplate(content: string, context: Record<string, string>) {
  return content.replace(/{{\s*([a-zA-Z0-9_]+)\s*}}/g, (_match, key) => {
    return context[key] ?? "";
  });
}

export default function AdminSubscribers({ trashMode }: { trashMode?: boolean }) {
  const router = useRouter();
  const {
    subscribers,
    subscriptions,
    invoices,
    devices,
    notifications,
    passwordResets,
    supportTickets,
    renewalIntents,
    paymentTransactions,
    settings,
    currentAdmin,
    persistEntity,
    refreshData,
  } = useApp();

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [companyFilter, setCompanyFilter] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  // Multi-select
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkCompanyDialog, setBulkCompanyDialog] = useState(false);
  const [bulkCompanyValue, setBulkCompanyValue] = useState("");
  const [bulkLoading, setBulkLoading] = useState(false);
  const [notifySubscriber, setNotifySubscriber] = useState<Subscriber | null>(null);
  const [subscriberToTrash, setSubscriberToTrash] = useState<Subscriber | null>(null);
  const [trashConfirmPassword, setTrashConfirmPassword] = useState("");
  const [trashConfirmLoading, setTrashConfirmLoading] = useState(false);
  const [showTrashPassword, setShowTrashPassword] = useState(false);
  const [subscriberToPermanentDelete, setSubscriberToPermanentDelete] =
    useState<Subscriber | null>(null);
  const [notificationDraft, setNotificationDraft] = useState<NotificationDraft>({
    templateKey: CUSTOM_TEMPLATE_KEY,
    subject: "",
    body: "",
    notificationTitle: "Message de l'administration",
    notificationType: "info",
  });
  const [isSendingNotification, setIsSendingNotification] = useState(false);
  const [templateSelectOpen, setTemplateSelectOpen] = useState(false);
  const templateSelectRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (templateSelectRef.current && !templateSelectRef.current.contains(event.target as Node)) {
        setTemplateSelectOpen(false);
      }
    }
    if (templateSelectOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [templateSelectOpen]);

  const availableTemplates =
    settings.emailTemplates?.length > 0
      ? settings.emailTemplates
      : cloneSubscriberEmailTemplates();

  const companies = useMemo(
    () => [...new Set(subscribers.map((s) => s.company).filter(Boolean))].sort() as string[],
    [subscribers]
  );

  const trashedCount = useMemo(
    () => subscribers.filter((s) => isSubscriberInTrash(s)).length,
    [subscribers]
  );

  const filtered = useMemo(
    () =>
      subscribers.filter((subscriber) => {
        const isTrashed = isSubscriberInTrash(subscriber);
        if (trashMode) {
          return isTrashed && (
            (subscriber.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
            (subscriber.email ?? "").toLowerCase().includes(search.toLowerCase())
          );
        }

        if (isTrashed) return false;

        const matchesSearch =
          (subscriber.name ?? "").toLowerCase().includes(search.toLowerCase()) ||
          (subscriber.email ?? "").toLowerCase().includes(search.toLowerCase()) ||
          (subscriber.company ?? "").toLowerCase().includes(search.toLowerCase());
        const matchesStatus =
          statusFilter === "all" || subscriber.status === statusFilter;
        const matchesCompany =
          !companyFilter || subscriber.company === companyFilter;
        const matchesCategory =
          categoryFilter === "all" || subscriber.category === categoryFilter;
        return matchesSearch && matchesStatus && matchesCompany && matchesCategory;
      }),
    [search, statusFilter, companyFilter, categoryFilter, subscribers, trashMode]
  );

  const categories = useMemo(
    () => [...new Set(subscribers.map((s) => s.category).filter(Boolean))] as string[],
    [subscribers]
  );

  const STATUS_OPTIONS: { value: string; label: string }[] = [
    { value: "all", label: "Tous statuts" },
    { value: "actif", label: "Actif" },
    { value: "expiré", label: "Expiré" },
    { value: "suspendu", label: "Suspendu" },
  ];

  const STATUS_PILL: Record<string, { bg: string; text: string; dot: string; label: string }> = {
    actif: { bg: "bg-emerald-50", text: "text-emerald-700", dot: "bg-emerald-500", label: "Actif" },
    "expiré": { bg: "bg-rose-50", text: "text-rose-700", dot: "bg-rose-500", label: "Expiré" },
    suspendu: { bg: "bg-amber-50", text: "text-amber-700", dot: "bg-amber-500", label: "Suspendu" },
    en_attente: { bg: "bg-violet-50", text: "text-violet-700", dot: "bg-violet-500", label: "En attente" },
  };

  const CATEGORY_PILL: Record<string, string> = {
    personnel: "bg-sky-50 text-sky-700",
    institution: "bg-violet-50 text-violet-700",
    entreprise: "bg-orange-50 text-orange-700",
    organisation_internationale: "bg-fuchsia-50 text-fuchsia-700",
    VIP: "bg-yellow-50 text-yellow-800",
    diaspora: "bg-teal-50 text-teal-700",
  };

  function getNotificationContext(subscriber: Subscriber) {
    return {
      subscriberName: subscriber.name,
      subscriberEmail: subscriber.email,
      subscriberPhone: subscriber.phone || "",
      subscriberCategory: getCategoryLabel(subscriber.category),
      subscriberStatus: subscriber.status,
      subscriptionLabel: subscriber.subscription || "",
      expiryDate: subscriber.expiry || "",
      platformName: settings.platformName || "Cameroon Tribune",
      contactEmail: settings.contactEmail || "",
      supportPhone: settings.phone || "",
      currentDate: formatFrDate(new Date()),
    };
  }

  function buildNotificationDraft(
    subscriber: Subscriber,
    template?: SubscriberEmailTemplate
  ): NotificationDraft {
    if (!template) {
      return {
        templateKey: CUSTOM_TEMPLATE_KEY,
        subject: `Message de ${settings.platformName || "Cameroon Tribune"}`,
        body: `Bonjour ${subscriber.name},\n\n`,
        notificationTitle: "Message personnalise",
        notificationType: "info",
      };
    }

    const context = getNotificationContext(subscriber);
    return {
      templateKey: template.key,
      subject: renderTemplate(template.subject, context),
      body: renderTemplate(template.body, context),
      notificationTitle: template.notificationTitle,
      notificationType: template.notificationType,
    };
  }

  function openNotifyDialog(subscriber: Subscriber) {
    setNotifySubscriber(subscriber);
    setNotificationDraft(
      buildNotificationDraft(subscriber, availableTemplates[0])
    );
  }

  function openPasswordResetPage(subscriber: Subscriber) {
    router.push(`/admin/abonnes/${encodeURIComponent(subscriber.id)}/reinitialiser`);
  }

  async function sendNotification() {
    if (!notifySubscriber) {
      return;
    }

    if (!notificationDraft.subject.trim() || !notificationDraft.body.trim()) {
      toast.error("Le sujet et le contenu du message sont obligatoires.");
      return;
    }

    setIsSendingNotification(true);
    try {
      await sendSubscriberNotificationRequest({
        to: notifySubscriber.email,
        subscriberName: notifySubscriber.name,
        templateKey:
          notificationDraft.templateKey === CUSTOM_TEMPLATE_KEY
            ? undefined
            : notificationDraft.templateKey,
        subject: notificationDraft.subject,
        body: notificationDraft.body,
        context: getNotificationContext(notifySubscriber),
      });

      await persistEntity("notifications", "create", {
        subscriberId: notifySubscriber.id,
        title: notificationDraft.notificationTitle,
        message: notificationDraft.body,
        type: notificationDraft.notificationType,
        date: formatDateTime(new Date()),
        read: false,
      });

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Notification abonne",
        target: notifySubscriber.email,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      setNotifySubscriber(null);
      toast.success(`Notification envoyee a ${notifySubscriber.name}.`);
    } catch (error) {
      console.error("[sendNotification]", error);
      toast.error(
        error instanceof Error
          ? error.message
          : "Erreur lors de l'envoi de la notification."
      );
    } finally {
      setIsSendingNotification(false);
    }
  }

  async function trashSubscriber(subscriberId: string) {
    const subscriber = subscribers.find((s) => s.id === subscriberId);
    if (!subscriber) return;

    if (!trashConfirmPassword.trim()) {
      toast.error("Saisissez votre mot de passe administrateur pour confirmer.");
      return;
    }

    setTrashConfirmLoading(true);
    try {
      const { deletedAt } = await moveSubscriberToTrashRequest(
        subscriberId,
        trashConfirmPassword.trim()
      );

      persistSubscriberTrashLocally(subscriberId, {
        deletedAt,
        isActive: false,
      });

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Mise en corbeille abonne",
        target: subscriber.email,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      await refreshData();
      setSubscriberToTrash(null);
      setTrashConfirmPassword("");
      setShowTrashPassword(false);
      toast.success(`${subscriber.name} a été déplacé dans la corbeille (${TRASH_RETENTION_DAYS} jours de conservation).`);
    } catch (error) {
      console.error("[trashSubscriber]", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la mise en corbeille."
      );
    } finally {
      setTrashConfirmLoading(false);
    }
  }

  async function restoreSubscriber(subscriberId: string) {
    const subscriber = subscribers.find((s) => s.id === subscriberId);
    if (!subscriber) return;

    try {
      await persistEntity(
        "subscribers",
        "update",
        { deletedAt: null, isActive: true, status: "actif" },
        subscriberId
      );
      persistSubscriberRestoreLocally(subscriberId);
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Restauration abonne",
        target: subscriber.email,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      await refreshData();
      toast.success(`${subscriber.name} a ete restaure.`);
    } catch (error) {
      console.error("[restoreSubscriber]", error);
      toast.error("Erreur lors de la restauration.");
    }
  }
  
  async function toggleSubscriberStatus(subscriber: Subscriber) {
    try {
      const newStatus = !subscriber.isActive;
      await persistEntity(
        "subscribers",
        "update",
        {
          isActive: newStatus,
          status: newStatus ? "actif" : "suspendu",
          deletedAt: newStatus ? null : subscriber.deletedAt ?? null,
        },
        subscriber.id
      );
      
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: newStatus ? "Activation compte abonne" : "Desactivation compte abonne",
        target: subscriber.email,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success(newStatus ? `Compte de ${subscriber.name} active.` : `Compte de ${subscriber.name} desactive.`);
    } catch (error) {
      console.error("[toggleSubscriberStatus]", error);
      toast.error("Erreur lors de la modification du statut du compte.");
    }
  }

  function openPermanentDeleteDialog(subscriber: Subscriber) {
    if (!subscriber.deletedAt || !canPermanentlyDeleteFromTrash(subscriber.deletedAt)) {
      const remaining = subscriber.deletedAt
        ? getTrashDaysRemaining(subscriber.deletedAt)
        : TRASH_RETENTION_DAYS;
      toast.error(
        `Suppression définitive possible après ${TRASH_RETENTION_DAYS} jours en corbeille (${remaining} j. restants).`
      );
      return;
    }
    setSubscriberToPermanentDelete(subscriber);
  }

  async function confirmPermanentDelete() {
    if (!subscriberToPermanentDelete) {
      return;
    }

    try {
      await permanentDeleteSubscriberWithFallback(
        subscriberToPermanentDelete.id,
        {
          paymentTransactions,
          renewalIntents,
          invoices,
          devices,
          notifications,
          passwordResets,
          supportTickets,
          subscriptions,
        },
        persistEntity
      );

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Suppression definitive abonne et donnees liees",
        target: subscriberToPermanentDelete.email,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      toast.success(
        `${subscriberToPermanentDelete.name} et ses données liées ont été supprimés définitivement.`
      );

      await refreshData();
      setSubscriberToPermanentDelete(null);
    } catch (error) {
      console.error("[confirmPermanentDelete]", error);
      toast.error("Erreur lors de la suppression définitive.");
    }
  }

  // ─── Helpers sélection multiple ────────────────────────────────────────────
  function toggleSelect(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function toggleSelectAll() {
    if (selectedIds.size === filtered.length && filtered.length > 0) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filtered.map((s) => s.id)));
    }
  }

  function clearSelection() {
    setSelectedIds(new Set());
  }

  // ─── Actions de masse ───────────────────────────────────────────────────────
  async function bulkAssignCompany() {
    if (!bulkCompanyValue.trim() || selectedIds.size === 0) return;
    setBulkLoading(true);
    try {
      for (const id of selectedIds) {
        await persistEntity("subscribers", "update", { company: bulkCompanyValue.trim() }, id);
      }
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Affectation entreprise en masse",
        target: `${selectedIds.size} abonné(s) → ${bulkCompanyValue.trim()}`,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });
      await refreshData();
      toast.success(`Entreprise « ${bulkCompanyValue.trim()} » affectée à ${selectedIds.size} abonné(s).`);
      setBulkCompanyDialog(false);
      setBulkCompanyValue("");
      setSelectedIds(new Set());
    } catch (error) {
      console.error("[bulkAssignCompany]", error);
      toast.error("Erreur lors de l'affectation en masse.");
    } finally {
      setBulkLoading(false);
    }
  }

  function bulkExportCsv() {
    const rows = filtered.filter((s) => selectedIds.has(s.id));
    const headers = ["Nom", "Email", "Téléphone", "Entreprise", "Catégorie", "Statut", "Expiration"];
    const lines = [
      headers.join(";"),
      ...rows.map((s) =>
        [s.name, s.email, s.phone, s.company, getCategoryLabel(s.category), s.status, s.expiry]
          .map((v) => `"${(v ?? "").replace(/"/g, '""')}"`)
          .join(";")
      ),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `abonnes-selection-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`${rows.length} abonné(s) exporté(s).`);
  }

  return (
    <div className="space-y-5">

      {/* ─── Barre d'actions de masse ─────────────────────────────────────── */}
      {selectedIds.size > 0 && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-wrap items-center gap-2 rounded-xl border border-ct-green/30 bg-ct-green/5 px-4 py-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-ct-green">
            <Users className="h-4 w-4" />
            {selectedIds.size} abonné{selectedIds.size > 1 ? "s" : ""} sélectionné{selectedIds.size > 1 ? "s" : ""}
          </div>
          <div className="ml-auto flex flex-wrap gap-2">
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 border-ct-green/30 text-ct-green hover:bg-ct-green/10"
              onClick={() => { setBulkCompanyValue(""); setBulkCompanyDialog(true); }}
            >
              <Building2 className="h-3.5 w-3.5" />
              Affecter une entreprise
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="gap-1.5 border-blue-300 text-blue-700 hover:bg-blue-50"
              onClick={bulkExportCsv}
            >
              <Download className="h-3.5 w-3.5" />
              Exporter CSV
            </Button>
            <Button size="sm" variant="ghost" className="text-muted-foreground" onClick={clearSelection}>
              <X className="h-3.5 w-3.5" />
              Désélectionner
            </Button>
          </div>
        </motion.div>
      )}

      {trashMode && (
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Corbeille des abonnés</h2>
            <p className="text-xs text-muted-foreground">
              Les abonnés supprimés peuvent être restaurés ou supprimés définitivement.
            </p>
          </div>
        </div>
      )}

      {/* ── Search bar with inline chips (kiosk-style) ── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className="relative flex-1">
          <div className="flex items-center gap-1.5 flex-wrap rounded-lg border border-border bg-white px-3 py-2 min-h-[44px] shadow-sm">
            {!trashMode && statusFilter !== "all" && (
              <button
                onClick={() => setStatusFilter("all")}
                className="inline-flex items-center gap-1 rounded-full bg-ct-green/10 px-2.5 py-1 text-xs font-semibold text-ct-green hover:bg-ct-green/20 transition-colors"
              >
                {STATUS_OPTIONS.find((s) => s.value === statusFilter)?.label ?? statusFilter}
                <X className="h-3 w-3" />
              </button>
            )}
            {!trashMode && categoryFilter !== "all" && (
              <button
                onClick={() => setCategoryFilter("all")}
                className="inline-flex items-center gap-1 rounded-full bg-ct-gold/20 px-2.5 py-1 text-xs font-semibold text-amber-800 hover:bg-ct-gold/30 transition-colors"
              >
                {getCategoryLabel(categoryFilter)}
                <X className="h-3 w-3" />
              </button>
            )}
            {!trashMode && companyFilter && (
              <button
                onClick={() => setCompanyFilter("")}
                className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2.5 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-200 transition-colors"
              >
                <Building2 className="h-3 w-3" />
                {companyFilter}
                <X className="h-3 w-3" />
              </button>
            )}
            <div className="flex flex-1 items-center min-w-[120px]">
              <Search className="h-4 w-4 text-muted-foreground mr-2 shrink-0" />
              <input
                type="text"
                placeholder={trashMode ? "Rechercher dans la corbeille..." : "Rechercher un abonné..."}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                autoComplete="off"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
            </div>
            {!trashMode && (
              <button
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                className={`shrink-0 rounded-md p-1.5 transition-colors ${isFilterOpen ? "bg-ct-green/10 text-ct-green" : "text-muted-foreground hover:text-foreground"}`}
                aria-label="Filtres"
              >
                <SlidersHorizontal className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* ── Dropdown filter panel ── */}
          {!trashMode && isFilterOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setIsFilterOpen(false)} />
              <div className="absolute left-0 right-0 top-full z-20 mt-1.5 rounded-lg border border-border bg-white p-4 shadow-lg">
                <p className="mb-2 text-xs font-semibold text-foreground">Statut</p>
                <div className="flex flex-wrap gap-1.5 mb-4">
                  {STATUS_OPTIONS.map((option) => (
                    <button
                      key={option.value}
                      onClick={() => setStatusFilter(option.value)}
                      className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${statusFilter === option.value ? "border-ct-green bg-ct-green/10 text-ct-green" : "border-border text-muted-foreground hover:border-ct-green/50"}`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>

                {categories.length > 0 && (
                  <>
                    <p className="mb-2 text-xs font-semibold text-foreground">Catégorie</p>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      <button
                        onClick={() => setCategoryFilter("all")}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${categoryFilter === "all" ? "border-ct-gold bg-ct-gold/20 text-amber-800" : "border-border text-muted-foreground hover:border-ct-gold/50"}`}
                      >
                        Toutes
                      </button>
                      {categories.map((category) => (
                        <button
                          key={category}
                          onClick={() => setCategoryFilter(category)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${categoryFilter === category ? "border-ct-gold bg-ct-gold/20 text-amber-800" : "border-border text-muted-foreground hover:border-ct-gold/50"}`}
                        >
                          {getCategoryLabel(category)}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                {companies.length > 0 && (
                  <>
                    <p className="mb-2 text-xs font-semibold text-foreground">Entreprise</p>
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      <button
                        onClick={() => setCompanyFilter("")}
                        className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${!companyFilter ? "border-violet-400 bg-violet-100 text-violet-700" : "border-border text-muted-foreground hover:border-violet-300"}`}
                      >
                        Toutes
                      </button>
                      {companies.map((company) => (
                        <button
                          key={company}
                          onClick={() => setCompanyFilter(company)}
                          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${companyFilter === company ? "border-violet-400 bg-violet-100 text-violet-700" : "border-border text-muted-foreground hover:border-violet-300"}`}
                        >
                          {company}
                        </button>
                      ))}
                    </div>
                  </>
                )}

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                  <button
                    onClick={() => { setStatusFilter("all"); setCategoryFilter("all"); setCompanyFilter(""); }}
                    className="text-xs font-medium text-muted-foreground hover:text-foreground"
                  >
                    Effacer les filtres
                  </button>
                  <button
                    onClick={() => setIsFilterOpen(false)}
                    className="rounded-md bg-ct-green px-4 py-2 text-sm font-semibold text-white hover:bg-ct-green-light transition-colors"
                  >
                    Appliquer
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {!trashMode && (
          <div className="flex gap-2 sm:shrink-0">
            {trashedCount > 0 && (
              <Button
                variant="outline"
                className="gap-2 border-red-200 text-red-600 hover:bg-red-50"
                asChild
              >
                <Link href="/admin/corbeille?tab=subscribers">
                  <Trash2 className="h-4 w-4" />
                  Corbeille
                  <span className="rounded-full bg-red-100 px-1.5 py-0.5 text-[10px] font-bold text-red-600">
                    {trashedCount}
                  </span>
                </Link>
              </Button>
            )}
            <Button
              className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light"
              onClick={() => router.push("/admin/abonnes/nouveau")}
            >
              <UserPlus className="h-4 w-4" />
              Nouvel abonné
            </Button>
          </div>
        )}
      </div>

      <div className="flex gap-4 text-xs text-muted-foreground">
        <span>{filtered.length} abonné(s)</span>
        <span>•</span>
        <span className="font-semibold text-emerald-600">
          {subscribers.filter((subscriber) => subscriber.status === "actif").length} actifs
        </span>
        <span className="font-semibold text-red-500">
          {subscribers.filter((subscriber) => subscriber.status === "expiré").length} expirés
        </span>
        <span className="font-semibold text-amber-600">
          {subscribers.filter((subscriber) => subscriber.status === "suspendu").length} suspendus
        </span>
      </div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border/60 shadow-sm">
          <CardContent className="p-0">
            {/* ── Mobile / tablet: card list ── */}
            <div className="md:hidden">
              {filtered.length === 0 ? (
                <div className="px-5 py-12 text-center">
                  <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-muted-foreground">
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
                      <Users className="h-5 w-5" />
                    </div>
                    <p className="text-sm font-medium text-foreground">Aucun abonné trouvé</p>
                    <p className="text-xs">Essayez de modifier votre recherche ou vos filtres.</p>
                  </div>
                </div>
              ) : (
                <ul className="divide-y divide-border/40">
                  {filtered.map((subscriber) => {
                    const latestSubscription = getLatestSubscription(subscriptions, subscriber.id);
                    const startDate = latestSubscription?.startDate || subscriber.createdAt;
                    const isSelected = selectedIds.has(subscriber.id);
                    const statusInfo = STATUS_PILL[subscriber.status] ?? {
                      bg: "bg-gray-50",
                      text: "text-gray-700",
                      dot: "bg-gray-400",
                      label: subscriber.status,
                    };
                    const categoryClass = CATEGORY_PILL[subscriber.category] ?? "bg-gray-50 text-gray-700";

                    return (
                      <li
                        key={subscriber.id}
                        className={`flex gap-3 px-4 py-4 transition-colors ${isSelected ? "bg-ct-green/[0.04]" : ""}`}
                      >
                        <input
                          type="checkbox"
                          className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-border accent-ct-green"
                          checked={isSelected}
                          onChange={() => toggleSelect(subscriber.id)}
                        />
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-ct-green/10 text-xs font-semibold text-ct-green">
                          {getInitials(subscriber.name)}
                        </div>
                        <div className="min-w-0 flex-1 space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <div className="truncate text-sm font-semibold text-foreground">{subscriber.name}</div>
                              <div className="truncate text-xs text-muted-foreground">{subscriber.email}</div>
                            </div>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 shrink-0 p-0 text-muted-foreground">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuItem onClick={() => router.push(`/admin/abonnes/${subscriber.id}`)}>
                                  <Eye className="h-4 w-4" />
                                  Voir la fiche
                                </DropdownMenuItem>
                                {!trashMode && (
                                  <>
                                    <DropdownMenuItem onClick={() => router.push(`/admin/abonnes/${subscriber.id}/modifier`)}>
                                      <Pencil className="h-4 w-4" />
                                      Éditer
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => openNotifyDialog(subscriber)}>
                                      <Mail className="h-4 w-4" />
                                      Notifier
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => openPasswordResetPage(subscriber)}>
                                      <KeyRound className="h-4 w-4" />
                                      Réinitialiser le mot de passe
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => router.push(`/admin/abonnes/${subscriber.id}/appareils`)}>
                                      <Smartphone className="h-4 w-4" />
                                      Gérer les appareils
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => toggleSubscriberStatus(subscriber)}>
                                      {subscriber.isActive ? (
                                        <XCircle className="h-4 w-4 text-red-500" />
                                      ) : (
                                        <CheckCircle2 className="h-4 w-4 text-ct-green" />
                                      )}
                                      {subscriber.isActive ? "Désactiver le compte" : "Activer le compte"}
                                    </DropdownMenuItem>
                                  </>
                                )}
                                <DropdownMenuSeparator />
                                {trashMode ? (
                                  <>
                                    <DropdownMenuItem onClick={() => restoreSubscriber(subscriber.id)}>
                                      <Undo2 className="h-4 w-4" />
                                      Restaurer
                                    </DropdownMenuItem>
                                    {canPermanentlyDeleteFromTrash(subscriber.deletedAt) && (
                                      <DropdownMenuItem
                                        variant="destructive"
                                        onClick={() => openPermanentDeleteDialog(subscriber)}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                        Supprimer définitivement
                                      </DropdownMenuItem>
                                    )}
                                  </>
                                ) : (
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setSubscriberToTrash(subscriber)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Supprimer
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-medium ${categoryClass}`}>
                              {getCategoryLabel(subscriber.category)}
                            </span>
                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${statusInfo.bg} ${statusInfo.text}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dot}`} />
                              {statusInfo.label}
                            </span>
                            {subscriber.isActive === false && (
                              <span className="inline-flex items-center rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                                Compte inactif
                              </span>
                            )}
                          </div>
                          {subscriber.company && (
                            <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
                              <Building2 className="h-3 w-3 shrink-0" />
                              <span className="truncate">{subscriber.company}</span>
                            </div>
                          )}
                          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px]">
                            <div>
                              <div className="text-muted-foreground">Abonnement</div>
                              <div className="truncate font-medium text-foreground">
                                {subscriber.subscription || <span className="text-muted-foreground font-normal">—</span>}
                              </div>
                            </div>
                            <div>
                              <div className="text-muted-foreground">Expiration</div>
                              <div className="truncate font-medium text-foreground">{subscriber.expiry || "—"}</div>
                            </div>
                            {startDate && (
                              <div className="col-span-2 inline-flex items-center gap-1 text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                Début {startDate}
                              </div>
                            )}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            {/* ── Desktop: full table ── */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-secondary/30">
                    <th className="w-10 px-4 py-3">
                      <input
                        type="checkbox"
                        className="h-4 w-4 cursor-pointer rounded border-border accent-ct-green"
                        checked={filtered.length > 0 && selectedIds.size === filtered.length}
                        ref={(el) => {
                          if (el) el.indeterminate = selectedIds.size > 0 && selectedIds.size < filtered.length;
                        }}
                        onChange={toggleSelectAll}
                        title="Tout sélectionner / désélectionner"
                      />
                    </th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Abonné</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Catégorie</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Abonnement</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Expiration</th>
                    <th className="px-5 py-3 text-left text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Statut</th>
                    <th className="px-5 py-3 text-right text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {filtered.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center">
                        <div className="mx-auto flex max-w-sm flex-col items-center gap-2 text-muted-foreground">
                          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary">
                            <Users className="h-5 w-5" />
                          </div>
                          <p className="text-sm font-medium text-foreground">Aucun abonné trouvé</p>
                          <p className="text-xs">Essayez de modifier votre recherche ou vos filtres.</p>
                        </div>
                      </td>
                    </tr>
                  )}
                  {filtered.map((subscriber) => (
                    (() => {
                      const latestSubscription = getLatestSubscription(subscriptions, subscriber.id);
                      const startDate = latestSubscription?.startDate || subscriber.createdAt;
                      const isSelected = selectedIds.has(subscriber.id);
                      const statusInfo = STATUS_PILL[subscriber.status] ?? {
                        bg: "bg-gray-50",
                        text: "text-gray-700",
                        dot: "bg-gray-400",
                        label: subscriber.status,
                      };
                      const categoryClass = CATEGORY_PILL[subscriber.category] ?? "bg-gray-50 text-gray-700";

                      return (
                        <tr
                          key={subscriber.id}
                          className={`group transition-colors hover:bg-secondary/30 ${isSelected ? "bg-ct-green/[0.04]" : ""}`}
                        >
                          <td className="w-10 px-4 py-4">
                            <input
                              type="checkbox"
                              className="h-4 w-4 cursor-pointer rounded border-border accent-ct-green"
                              checked={isSelected}
                              onChange={() => toggleSelect(subscriber.id)}
                            />
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ct-green/10 text-[11px] font-semibold text-ct-green">
                                {getInitials(subscriber.name)}
                              </div>
                              <div className="min-w-0">
                                <div className="truncate text-sm font-semibold text-foreground">{subscriber.name}</div>
                                <div className="truncate text-xs text-muted-foreground">{subscriber.email}</div>
                                {subscriber.company && (
                                  <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                    <Building2 className="h-3 w-3" />
                                    <span className="truncate">{subscriber.company}</span>
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium ${categoryClass}`}>
                              {getCategoryLabel(subscriber.category)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            <div className="text-sm font-medium text-foreground">{subscriber.subscription || <span className="text-muted-foreground font-normal">Aucun abonnement</span>}</div>
                            {startDate && (
                              <div className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                                <Calendar className="h-3 w-3" />
                                Début {startDate}
                              </div>
                            )}
                          </td>
                          <td className="px-5 py-4 text-sm text-muted-foreground">{subscriber.expiry || "—"}</td>
                          <td className="px-5 py-4">
                            <div className="flex flex-col gap-1.5">
                              <span className={`inline-flex w-fit items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium ${statusInfo.bg} ${statusInfo.text}`}>
                                <span className={`h-1.5 w-1.5 rounded-full ${statusInfo.dot}`} />
                                {statusInfo.label}
                              </span>
                              {subscriber.isActive === false && (
                                <span className="inline-flex w-fit items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-medium text-rose-700">
                                  Compte inactif
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="px-5 py-4 text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="sm" className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground">
                                  <MoreVertical className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end" className="w-52">
                                <DropdownMenuItem onClick={() => router.push(`/admin/abonnes/${subscriber.id}`)}>
                                  <Eye className="h-4 w-4" />
                                  Voir la fiche
                                </DropdownMenuItem>
                                {!trashMode && (
                                  <>
                                    <DropdownMenuItem onClick={() => router.push(`/admin/abonnes/${subscriber.id}/modifier`)}>
                                      <Pencil className="h-4 w-4" />
                                      Éditer
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => openNotifyDialog(subscriber)}>
                                      <Mail className="h-4 w-4" />
                                      Notifier
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => openPasswordResetPage(subscriber)}>
                                      <KeyRound className="h-4 w-4" />
                                      Réinitialiser le mot de passe
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => router.push(`/admin/abonnes/${subscriber.id}/appareils`)}>
                                      <Smartphone className="h-4 w-4" />
                                      Gérer les appareils
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => toggleSubscriberStatus(subscriber)}>
                                      {subscriber.isActive ? (
                                        <XCircle className="h-4 w-4 text-red-500" />
                                      ) : (
                                        <CheckCircle2 className="h-4 w-4 text-ct-green" />
                                      )}
                                      {subscriber.isActive ? "Désactiver le compte" : "Activer le compte"}
                                    </DropdownMenuItem>
                                  </>
                                )}
                                <DropdownMenuSeparator />
                                {trashMode ? (
                                  <>
                                    <DropdownMenuItem onClick={() => restoreSubscriber(subscriber.id)}>
                                      <Undo2 className="h-4 w-4" />
                                      Restaurer
                                    </DropdownMenuItem>
                                    {canPermanentlyDeleteFromTrash(subscriber.deletedAt) && (
                                      <DropdownMenuItem
                                        variant="destructive"
                                        onClick={() => openPermanentDeleteDialog(subscriber)}
                                      >
                                        <Trash2 className="h-4 w-4" />
                                        Supprimer définitivement
                                      </DropdownMenuItem>
                                    )}
                                  </>
                                ) : (
                                  <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setSubscriberToTrash(subscriber)}
                                  >
                                    <Trash2 className="h-4 w-4" />
                                    Supprimer
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </td>
                        </tr>
                      );
                    })()
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Dialog open={notifySubscriber !== null} onOpenChange={(open) => !open && setNotifySubscriber(null)}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Mail className="h-5 w-5 text-ct-green" />
              Notifier {notifySubscriber?.name}
            </DialogTitle>
            <DialogDescription>
              Envoyez un email et une notification interne à cet abonné.
            </DialogDescription>
          </DialogHeader>
          {notifySubscriber && (
            <div className="space-y-4">
              {/* Custom template select */}
              <div>
                <Label className="mb-1.5 block">Modèle d&apos;email</Label>
                <div className="relative" ref={templateSelectRef}>
                  <button
                    type="button"
                    className="flex h-10 w-full items-center justify-between rounded-md border border-input bg-background px-3 text-sm ring-offset-background transition-colors hover:bg-accent/50 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                    onClick={() => setTemplateSelectOpen((v) => !v)}
                  >
                    <span className="flex items-center gap-2 truncate">
                      {notificationDraft.templateKey === CUSTOM_TEMPLATE_KEY ? (
                        <>
                          <Pencil className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Message personnalisé</span>
                        </>
                      ) : (
                        <>
                          {notificationDraft.notificationType === "warning" && <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />}
                          {notificationDraft.notificationType === "success" && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />}
                          {notificationDraft.notificationType === "info" && <Info className="h-3.5 w-3.5 text-blue-500" />}
                          <span>{availableTemplates.find((t) => t.key === notificationDraft.templateKey)?.label ?? "Modèle"}</span>
                        </>
                      )}
                    </span>
                    <ChevronDown className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${templateSelectOpen ? "rotate-180" : ""}`} />
                  </button>
                  {templateSelectOpen && (
                    <div className="absolute left-0 top-full z-50 mt-1 w-full rounded-lg border border-border bg-white shadow-lg">
                      <div className="max-h-64 overflow-y-auto p-1">
                        {availableTemplates.map((template) => (
                          <button
                            key={template.key}
                            type="button"
                            className={`flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${notificationDraft.templateKey === template.key
                              ? "bg-ct-green/10 text-ct-green"
                              : "hover:bg-secondary/60"
                              }`}
                            onClick={() => {
                              setNotificationDraft(buildNotificationDraft(notifySubscriber, template));
                              setTemplateSelectOpen(false);
                            }}
                          >
                            <div className="mt-0.5 shrink-0">
                              {template.notificationType === "warning" && <AlertTriangle className="h-4 w-4 text-amber-500" />}
                              {template.notificationType === "success" && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                              {template.notificationType === "info" && <Info className="h-4 w-4 text-blue-500" />}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium">{template.label}</div>
                              <div className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{template.description}</div>
                            </div>
                          </button>
                        ))}
                        <div className="mx-1 my-1 border-t border-border" />
                        <button
                          type="button"
                          className={`flex w-full items-start gap-3 rounded-md px-3 py-2.5 text-left transition-colors ${notificationDraft.templateKey === CUSTOM_TEMPLATE_KEY
                            ? "bg-ct-green/10 text-ct-green"
                            : "hover:bg-secondary/60"
                            }`}
                          onClick={() => {
                            setNotificationDraft(buildNotificationDraft(notifySubscriber));
                            setTemplateSelectOpen(false);
                          }}
                        >
                          <Pencil className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-medium">Message personnalisé</div>
                            <div className="mt-0.5 text-xs text-muted-foreground">Rédigez un email entièrement libre.</div>
                          </div>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Type & Title */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label className="mb-1.5 block">Type de notification</Label>
                  <div className="flex gap-1.5">
                    {([
                      { value: "info", icon: Info, label: "Info", color: "text-blue-500 bg-blue-50 border-blue-200" },
                      { value: "warning", icon: AlertTriangle, label: "Alerte", color: "text-amber-500 bg-amber-50 border-amber-200" },
                      { value: "success", icon: CheckCircle2, label: "Succès", color: "text-emerald-500 bg-emerald-50 border-emerald-200" },
                    ] as const).map(({ value, icon: Icon, label, color }) => (
                      <button
                        key={value}
                        type="button"
                        className={`flex flex-1 items-center justify-center gap-1.5 rounded-md border px-2 py-2 text-xs font-medium transition-colors ${notificationDraft.notificationType === value
                          ? color
                          : "border-border bg-white text-muted-foreground hover:bg-secondary/50"
                          }`}
                        onClick={() => setNotificationDraft((d) => ({ ...d, notificationType: value }))}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="mb-1.5 block">Titre de notification interne</Label>
                  <Input
                    value={notificationDraft.notificationTitle}
                    onChange={(event) => setNotificationDraft((value) => ({ ...value, notificationTitle: event.target.value }))}
                  />
                </div>
              </div>

              {/* Subject */}
              <div>
                <Label className="mb-1.5 block">Sujet de l&apos;email</Label>
                <Input
                  value={notificationDraft.subject}
                  onChange={(event) => setNotificationDraft((value) => ({ ...value, subject: event.target.value }))}
                  placeholder="Objet du mail envoyé à l'abonné"
                />
              </div>

              {/* Body */}
              <div>
                <Label className="mb-1.5 block">Message</Label>
                <Textarea
                  value={notificationDraft.body}
                  onChange={(event) => setNotificationDraft((value) => ({ ...value, body: event.target.value }))}
                  className="min-h-44 resize-y"
                  placeholder="Rédigez le contenu du message..."
                />
              </div>

              {/* Recipient preview */}
              <div className="flex items-center gap-3 rounded-lg border border-border bg-secondary/30 px-4 py-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-ct-green/10 text-xs font-bold text-ct-green">
                  {getInitials(notifySubscriber.name)}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium text-foreground">{notifySubscriber.name}</div>
                  <div className="truncate text-xs text-muted-foreground">{notifySubscriber.email}</div>
                </div>
                <Mail className="h-4 w-4 shrink-0 text-muted-foreground" />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setNotifySubscriber(null)}>
              Annuler
            </Button>
            <Button
              className="gap-2 bg-ct-green text-white hover:bg-ct-green-light"
              onClick={sendNotification}
              disabled={isSendingNotification || !notificationDraft.subject.trim() || !notificationDraft.body.trim()}
            >
              {isSendingNotification ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Envoi en cours…
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Envoyer la notification
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={subscriberToTrash !== null}
        onOpenChange={(open) => {
          if (!open) {
            setSubscriberToTrash(null);
            setTrashConfirmPassword("");
            setShowTrashPassword(false);
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer l&apos;abonné</DialogTitle>
            <DialogDescription>
              L&apos;abonné sera placé dans la corbeille pendant {TRASH_RETENTION_DAYS} jours. Vous pourrez
              le restaurer ou le supprimer définitivement après ce délai. Confirmez avec votre mot de passe
              administrateur.
            </DialogDescription>
          </DialogHeader>
          {subscriberToTrash && (
            <div className="space-y-4">
              <div className="rounded-xl border border-border bg-secondary/20 p-4 text-sm text-foreground">
                <div className="font-semibold">{subscriberToTrash.name}</div>
                <div className="text-muted-foreground">{subscriberToTrash.email}</div>
              </div>
              <div>
                <Label htmlFor="trash-admin-password" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Votre mot de passe administrateur
                </Label>
                <div className="relative mt-1.5">
                  <Input
                    id="trash-admin-password"
                    type={showTrashPassword ? "text" : "password"}
                    value={trashConfirmPassword}
                    onChange={(e) => setTrashConfirmPassword(e.target.value)}
                    placeholder="Mot de passe de connexion admin"
                    autoComplete="current-password"
                    className="pr-10"
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                    onClick={() => setShowTrashPassword((v) => !v)}
                    aria-label={showTrashPassword ? "Masquer le mot de passe" : "Afficher le mot de passe"}
                  >
                    <KeyRound className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={() => {
                setSubscriberToTrash(null);
                setTrashConfirmPassword("");
                setShowTrashPassword(false);
              }}
              disabled={trashConfirmLoading}
            >
              Annuler
            </Button>
            <Button
              variant="destructive"
              className="gap-2"
              disabled={trashConfirmLoading || !trashConfirmPassword.trim()}
              onClick={() => subscriberToTrash && trashSubscriber(subscriberToTrash.id)}
            >
              {trashConfirmLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={subscriberToPermanentDelete !== null}
        onOpenChange={(open) => !open && setSubscriberToPermanentDelete(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Suppression définitive</DialogTitle>
            <DialogDescription>
              Cette action est irréversible. Toutes les données de cet abonné et ses abonnements associés
              seront définitivement supprimées de la base de données.
            </DialogDescription>
          </DialogHeader>
          {subscriberToPermanentDelete && (
            <div className="rounded-xl border border-border bg-secondary/20 p-4 text-sm text-foreground">
              <div className="font-semibold">{subscriberToPermanentDelete.name}</div>
              <div className="text-muted-foreground">{subscriberToPermanentDelete.email}</div>
            </div>
          )}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button variant="outline" onClick={() => setSubscriberToPermanentDelete(null)}>
              Annuler
            </Button>
            <Button variant="destructive" className="gap-2" onClick={confirmPermanentDelete}>
              <Trash2 className="h-4 w-4" />
              Supprimer définitivement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ─── Dialog : Affecter une entreprise en masse ─────────────────────── */}
      <Dialog open={bulkCompanyDialog} onOpenChange={(open) => !open && setBulkCompanyDialog(false)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-ct-green" />
              Affecter une entreprise
            </DialogTitle>
            <DialogDescription>
              L&apos;entreprise sera appliquée aux {selectedIds.size} abonné{selectedIds.size > 1 ? "s" : ""} sélectionné{selectedIds.size > 1 ? "s" : ""}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label className="mb-1.5 block">Nom de l&apos;entreprise</Label>
              <Input
                value={bulkCompanyValue}
                onChange={(e) => setBulkCompanyValue(e.target.value)}
                placeholder="ex : Société Camerounaise de Presse"
                autoFocus
                list="companies-datalist"
              />
              {companies.length > 0 && (
                <datalist id="companies-datalist">
                  {companies.map((c) => <option key={c} value={c} />)}
                </datalist>
              )}
              <p className="mt-1.5 text-xs text-muted-foreground">
                Laissez vide pour retirer l&apos;entreprise des abonnés sélectionnés.
              </p>
            </div>
            <div className="max-h-40 overflow-y-auto rounded-lg border border-border bg-secondary/20 p-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Abonnés concernés</p>
              {filtered
                .filter((s) => selectedIds.has(s.id))
                .map((s) => (
                  <div key={s.id} className="flex items-center gap-2 py-1 text-sm">
                    <div className="h-6 w-6 shrink-0 rounded-full bg-ct-green/10 text-center text-[10px] font-bold leading-6 text-ct-green">
                      {getInitials(s.name)}
                    </div>
                    <span className="font-medium">{s.name}</span>
                    <span className="text-xs text-muted-foreground">{s.email}</span>
                  </div>
                ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setBulkCompanyDialog(false)}>
              Annuler
            </Button>
            <Button
              className="bg-ct-green text-white hover:bg-ct-green-light"
              onClick={bulkAssignCompany}
              disabled={bulkLoading}
            >
              {bulkLoading ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Application...</> : "Appliquer"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

    </div>
  );
}
