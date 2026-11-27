"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  Calendar,
  MoreVertical,
  Newspaper,
  RotateCcw,
  Search,
  Trash,
  Trash2,
  Users,
  Building2,
} from "lucide-react";
import { toast } from "sonner";
import { useApp } from "@/contexts/AppContext";
import { formatDateTime } from "@/lib/data";
import { getCachedClientIp } from "@/lib/client-ip";
import { permanentDeleteSubscriberWithFallback } from "@/lib/subscriber-delete";
import { persistEditionRestoreLocally, restoreEditionRequest } from "@/lib/edition-trash";
import { restoreOrganizationRequest } from "@/lib/organization-trash";
import { persistSubscriberRestoreLocally } from "@/lib/subscriber-trash";
import {
  canPermanentlyDeleteFromTrash,
  getTrashDaysRemaining,
  isSubscriberInTrash,
} from "@/lib/trash-policy";
import { cn } from "@/lib/utils";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type TrashTab = "subscribers" | "editions" | "organizations";
type TrashItem = {
  id: string;
  type: "subscriber" | "edition" | "organization";
  title: string;
  subtitle: string;
  deletedAt: string;
};

export default function AdminTrash() {
  const {
    subscribers,
    editions,
    organizations,
    subscriptions,
    invoices,
    devices,
    notifications,
    passwordResets,
    supportTickets,
    renewalIntents,
    paymentTransactions,
    currentAdmin,
    persistEntity,
    refreshData,
  } = useApp();
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get("tab") as TrashTab) || "subscribers";
  const [activeTab, setActiveTab] = useState<TrashTab>(initialTab);
  const [search, setSearch] = useState("");
  const [isProcessing, setIsProcessing] = useState<string | null>(null);
  const [itemToDelete, setItemToDelete] = useState<TrashItem | null>(null);

  const trashedSubscribers = useMemo<TrashItem[]>(() => {
    const q = search.toLowerCase();
    return subscribers
      .filter((s) => isSubscriberInTrash(s))
      .filter(
        (s) =>
          (s.name ?? "").toLowerCase().includes(q) ||
          (s.email ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.deletedAt!).getTime() - new Date(a.deletedAt!).getTime())
      .map((s) => ({
        id: s.id,
        type: "subscriber" as const,
        title: s.name,
        subtitle: s.email,
        deletedAt: s.deletedAt!,
      }));
  }, [subscribers, search]);

  const trashedEditions = useMemo<TrashItem[]>(() => {
    const q = search.toLowerCase();
    return editions
      .filter((e) => Boolean(e.deletedAt))
      .filter((e) => (e.title ?? "").toLowerCase().includes(q))
      .sort((a, b) => new Date(b.deletedAt!).getTime() - new Date(a.deletedAt!).getTime())
      .map((e) => ({
        id: e.id,
        type: "edition" as const,
        title: e.title,
        subtitle: e.typeLabel || e.type,
        deletedAt: e.deletedAt!,
      }));
  }, [editions, search]);

  const trashedOrganizations = useMemo<TrashItem[]>(() => {
    const q = search.toLowerCase();
    return organizations
      .filter((org) => Boolean(org.deletedAt))
      .filter(
        (org) =>
          (org.name ?? "").toLowerCase().includes(q) ||
          (org.email ?? "").toLowerCase().includes(q)
      )
      .sort((a, b) => new Date(b.deletedAt!).getTime() - new Date(a.deletedAt!).getTime())
      .map((org) => ({
        id: org.id,
        type: "organization" as const,
        title: org.name,
        subtitle: org.email || org.category || "Organisation",
        deletedAt: org.deletedAt!,
      }));
  }, [organizations, search]);

  const urgentCount = useMemo(
    () =>
      [...trashedSubscribers, ...trashedEditions, ...trashedOrganizations].filter(
        (item) => getTrashDaysRemaining(item.deletedAt) <= 5
      ).length,
    [trashedSubscribers, trashedEditions, trashedOrganizations]
  );

  async function handleRestore(item: TrashItem) {
    setIsProcessing(item.id);
    try {
      if (item.type === "subscriber") {
        await persistEntity(
          "subscribers",
          "update",
          { deletedAt: null, isActive: true, status: "actif" },
          item.id
        );
        persistSubscriberRestoreLocally(item.id);
      } else if (item.type === "edition") {
        await restoreEditionRequest(item.id);
        persistEditionRestoreLocally(item.id);
      } else {
        await restoreOrganizationRequest(item.id);
      }

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `${currentAdmin?.name || "Admin"} (${currentAdmin?.role || "Admin"})`,
        action: `Restauration ${item.type}`,
        target: item.subtitle || item.title,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success(
        item.type === "subscriber"
          ? "Abonné restauré."
          : item.type === "edition"
            ? "Édition restaurée."
            : "Organisation restaurée."
      );
    } catch {
      toast.error("Erreur lors de la restauration.");
    } finally {
      setIsProcessing(null);
    }
  }

  async function handlePermanentDelete() {
    if (!itemToDelete) return;
    if (!canPermanentlyDeleteFromTrash(itemToDelete.deletedAt)) {
      toast.error(
        `Suppression définitive possible après 30 jours en corbeille (${getTrashDaysRemaining(itemToDelete.deletedAt)} j. restants).`
      );
      setItemToDelete(null);
      return;
    }
    const item = itemToDelete;
    setIsProcessing(item.id);
    setItemToDelete(null);

    try {
      if (item.type === "subscriber") {
        await permanentDeleteSubscriberWithFallback(
          item.id,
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
      } else if (item.type === "edition") {
        await persistEntity("editions", "delete", undefined, item.id);
      } else {
        await persistEntity("organizations", "delete", undefined, item.id);
      }

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `${currentAdmin?.name || "Admin"} (${currentAdmin?.role || "Admin"})`,
        action: `Suppression définitive ${item.type}`,
        target: item.title,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success(`Suppression définitive de "${item.title}" effectuée.`);
    } catch (error) {
      console.error("[handlePermanentDelete]", error);
      toast.error(
        error instanceof Error ? error.message : "Erreur lors de la suppression définitive."
      );
    } finally {
      setIsProcessing(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* ── Header ── */}
      <header className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="flex items-center gap-2 text-2xl font-semibold tracking-tight text-foreground">
            <Trash2 className="h-6 w-6 text-muted-foreground" />
            Corbeille
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Les éléments supprimés sont conservés <span className="font-medium text-foreground">30 jours</span>{" "}
            avant suppression définitive.
          </p>
        </div>
        {urgentCount > 0 && (
          <div className="inline-flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800">
            <AlertCircle className="h-3.5 w-3.5" />
            {urgentCount} élément{urgentCount > 1 ? "s" : ""} expire{urgentCount > 1 ? "nt" : ""} dans 5 jours
          </div>
        )}
      </header>

      {/* ── Tabs + search ── */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as TrashTab)}>
        <div className="flex flex-col gap-3 border-b border-border sm:flex-row sm:items-center sm:justify-between">
          <TabsList className="h-auto rounded-none border-0 bg-transparent p-0">
            <TabTrigger value="subscribers" icon={Users} count={trashedSubscribers.length}>
              Abonnés
            </TabTrigger>
            <TabTrigger value="editions" icon={Newspaper} count={trashedEditions.length}>
              Éditions
            </TabTrigger>
            <TabTrigger value="organizations" icon={Building2} count={trashedOrganizations.length}>
              Organisations
            </TabTrigger>
          </TabsList>

          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher…"
              className="h-9 border-border/60 bg-secondary/30 pl-9 focus-visible:bg-white"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <TabsContent value="subscribers" className="mt-0">
          <TrashList
            items={trashedSubscribers}
            isProcessing={isProcessing}
            onRestore={handleRestore}
            onDelete={(item) => setItemToDelete(item)}
            emptyType="subscribers"
          />
        </TabsContent>
        <TabsContent value="editions" className="mt-0">
          <TrashList
            items={trashedEditions}
            isProcessing={isProcessing}
            onRestore={handleRestore}
            onDelete={(item) => setItemToDelete(item)}
            emptyType="editions"
          />
        </TabsContent>
      </Tabs>

      <AlertDialog open={itemToDelete !== null} onOpenChange={(o) => !o && setItemToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <Trash className="h-5 w-5 text-destructive" />
              Suppression définitive
            </AlertDialogTitle>
            <AlertDialogDescription>
              Supprimer définitivement <strong>{itemToDelete?.title}</strong>&nbsp;? Cette action est
              irréversible.
              {itemToDelete?.type === "subscriber" && (
                <>
                  {" "}
                  Toutes les données liées seront effacées (abonnements, factures, appareils, notifications,
                  tickets, transactions, réinitialisations mot de passe).
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              onClick={handlePermanentDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Supprimer définitivement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function TabTrigger({
  value,
  icon: Icon,
  count,
  children,
}: {
  value: string;
  icon: React.ElementType;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <TabsTrigger
      value={value}
      className={cn(
        "relative h-11 gap-2 rounded-none border-0 border-b-2 border-transparent bg-transparent px-4 text-sm font-medium text-muted-foreground shadow-none",
        "data-[state=active]:border-ct-green data-[state=active]:bg-transparent data-[state=active]:text-foreground data-[state=active]:shadow-none"
      )}
    >
      <Icon className="h-4 w-4" />
      {children}
      <span className="ml-1 rounded-full bg-secondary px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
        {count}
      </span>
    </TabsTrigger>
  );
}

function TrashList({
  items,
  isProcessing,
  onRestore,
  onDelete,
  emptyType,
}: {
  items: TrashItem[];
  isProcessing: string | null;
  onRestore: (item: TrashItem) => void;
  onDelete: (item: TrashItem) => void;
  emptyType: "subscribers" | "editions" | "organizations";
}) {
  const emptyLabel =
    emptyType === "subscribers"
      ? "abonné"
      : emptyType === "editions"
        ? "édition"
        : "organisation";

  if (items.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border/60 bg-secondary/20 px-6 py-16 text-center">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-muted-foreground">
          {emptyType === "subscribers" ? (
            <Users className="h-6 w-6" />
          ) : emptyType === "editions" ? (
            <Newspaper className="h-6 w-6" />
          ) : (
            <Building2 className="h-6 w-6" />
          )}
        </div>
        <p className="mt-3 text-sm font-medium text-foreground">La corbeille est vide</p>
        <p className="mt-1 max-w-sm text-xs text-muted-foreground">
          Aucune {emptyLabel} supprimée actuellement.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
      <ul className="divide-y divide-border">
        {items.map((item) => {
          const days = getTrashDaysRemaining(item.deletedAt);
          const canPermanentDelete = canPermanentlyDeleteFromTrash(item.deletedAt);
          const isUrgent = days <= 5;
          const isWarning = days <= 15 && !isUrgent;
          return (
            <li
              key={item.id}
              className="group flex items-center gap-4 px-4 py-3 transition-colors hover:bg-secondary/30"
            >
              <div
                className={cn(
                  "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
                  item.type === "subscriber"
                    ? "bg-blue-50 text-blue-600"
                    : item.type === "edition"
                      ? "bg-emerald-50 text-emerald-600"
                      : "bg-violet-50 text-violet-600"
                )}
              >
                {item.type === "subscriber" ? (
                  <Users className="h-4 w-4" />
                ) : item.type === "edition" ? (
                  <Newspaper className="h-4 w-4" />
                ) : (
                  <Building2 className="h-4 w-4" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{item.title}</p>
                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                  <span className="truncate">{item.subtitle}</span>
                  <span className="text-border">·</span>
                  <Calendar className="h-3 w-3 shrink-0" />
                  <span className="shrink-0">{formatDateTime(new Date(item.deletedAt))}</span>
                </p>
              </div>

              <span
                className={cn(
                  "hidden shrink-0 rounded-full px-2.5 py-1 text-[11px] font-medium sm:inline-block",
                  isUrgent
                    ? "bg-rose-50 text-rose-700"
                    : isWarning
                      ? "bg-amber-50 text-amber-700"
                      : "bg-emerald-50 text-emerald-700"
                )}
              >
                {days}&nbsp;j restants
              </span>

              <div className="flex shrink-0 items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  className="hidden h-8 gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground sm:inline-flex"
                  onClick={() => onRestore(item)}
                  disabled={isProcessing === item.id}
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Restaurer
                </Button>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-52">
                    <DropdownMenuItem onClick={() => onRestore(item)} className="gap-2">
                      <RotateCcw className="h-4 w-4" />
                      Restaurer
                    </DropdownMenuItem>
                    {canPermanentDelete && (
                      <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                          onClick={() => onDelete(item)}
                          className="gap-2 text-destructive focus:bg-destructive/10 focus:text-destructive"
                        >
                          <Trash className="h-4 w-4" />
                          Supprimer définitivement
                        </DropdownMenuItem>
                      </>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
