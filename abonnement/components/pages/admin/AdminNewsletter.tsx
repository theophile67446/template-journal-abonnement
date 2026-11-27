"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2, Download, Loader2, Mail, MailOpen,
  Search, Trash2, UserX, X, RefreshCw, Filter,
  ChevronLeft, ChevronRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Card, CardContent } from "@/components/ui/card";

// ── Types ─────────────────────────────────────────────────────────────────────

interface Subscriber {
  id: number;
  documentId: string;
  email: string;
  topics: string[];
  isActive: boolean;
  isConfirmed: boolean;
  confirmedAt: string | null;
  source: string;
  createdAt: string;
}

interface Topic {
  id: number;
  documentId: string;
  topicId: string;
  label: string;
  color: string | null;
}

interface Pagination {
  total: number;
  page: number;
  pageSize: number;
  pageCount: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "short", year: "numeric",
  });
}

function StatusBadge({ sub }: { sub: Subscriber }) {
  if (!sub.isConfirmed) {
    return <Badge variant="outline" className="text-amber-600 border-amber-200 bg-amber-50">En attente</Badge>;
  }
  if (sub.isActive) {
    return <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 border" variant="outline">Actif</Badge>;
  }
  return <Badge variant="outline" className="text-gray-500">Inactif</Badge>;
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function AdminNewsletter() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [topics, setTopics]           = useState<Topic[]>([]);
  const [pagination, setPagination]   = useState<Pagination>({ total: 0, page: 1, pageSize: 25, pageCount: 0 });
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [topicFilter, setTopicFilter]   = useState<string>("all");
  const [deleteTarget, setDeleteTarget] = useState<Subscriber | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  const fetchTopics = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/newsletter/topics");
      if (!res.ok) return;
      const json = await res.json();
      setTopics(json.data ?? []);
    } catch { /* silencieux */ }
  }, []);

  const fetchSubscribers = useCallback(async (page = 1) => {
    setLoading(true);
    try {
      const q = new URLSearchParams({
        page:     String(page),
        pageSize: "25",
      });
      if (debouncedSearch) q.set("search", debouncedSearch);
      if (statusFilter !== "all") q.set("status", statusFilter);
      if (topicFilter  !== "all") q.set("topic", topicFilter);

      const res = await fetch(`/api/admin/newsletter/subscribers?${q}`);
      if (!res.ok) throw new Error("Erreur API");
      const json = await res.json();
      setSubscribers(json.data ?? []);
      setPagination(json.pagination ?? { total: 0, page, pageSize: 25, pageCount: 0 });
    } catch {
      toast.error("Impossible de charger les abonnés newsletter.");
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, statusFilter, topicFilter]);

  useEffect(() => { fetchTopics(); }, [fetchTopics]);
  useEffect(() => { fetchSubscribers(1); }, [fetchSubscribers]);

  const handleToggleActive = async (sub: Subscriber) => {
    setActionLoading(sub.documentId);
    try {
      const res = await fetch(`/api/admin/newsletter/subscribers/${sub.documentId}`, {
        method:  "PATCH",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ isActive: !sub.isActive }),
      });
      if (!res.ok) throw new Error();
      toast.success(sub.isActive ? "Abonné désactivé." : "Abonné activé.");
      setSubscribers(prev =>
        prev.map(s => s.documentId === sub.documentId ? { ...s, isActive: !sub.isActive } : s)
      );
    } catch {
      toast.error("Erreur lors de la mise à jour.");
    } finally {
      setActionLoading(null);
    }
  };

  const handleDelete = async (sub: Subscriber) => {
    setActionLoading(sub.documentId);
    try {
      const res = await fetch(`/api/admin/newsletter/subscribers/${sub.documentId}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      toast.success("Abonné supprimé.");
      setSubscribers(prev => prev.filter(s => s.documentId !== sub.documentId));
      setPagination(prev => ({ ...prev, total: Math.max(0, prev.total - 1) }));
    } catch {
      toast.error("Erreur lors de la suppression.");
    } finally {
      setActionLoading(null);
      setDeleteTarget(null);
    }
  };

  const handleExportCSV = () => {
    if (subscribers.length === 0) return;
    const rows = [
      ["Email", "Statut", "Thématiques", "Source", "Inscrit le"].join(","),
      ...subscribers.map(s => [
        s.email,
        !s.isConfirmed ? "En attente" : s.isActive ? "Actif" : "Inactif",
        (s.topics ?? []).join("|"),
        s.source,
        formatDate(s.createdAt),
      ].map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")),
    ];
    const blob = new Blob(["﻿" + rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement("a");
    a.href = url;
    a.download = `newsletter-abonnes-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Stats
  const total    = pagination.total;
  const actifs   = subscribers.filter(s => s.isActive && s.isConfirmed).length;
  const inactifs = subscribers.filter(s => !s.isActive).length;
  const pending  = subscribers.filter(s => !s.isConfirmed).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Newsletter</h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Gestion des abonnés newsletter Cameroon Tribune
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => fetchSubscribers(pagination.page)}>
            <RefreshCw size={14} className="mr-1.5" /> Actualiser
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCSV} disabled={subscribers.length === 0}>
            <Download size={14} className="mr-1.5" /> Exporter CSV
          </Button>
        </div>
      </div>

      {/* Stats cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Total inscrits", value: total,    icon: Mail,         color: "text-blue-600" },
          { label: "Actifs",         value: actifs,   icon: MailOpen,     color: "text-emerald-600" },
          { label: "Inactifs",       value: inactifs, icon: UserX,        color: "text-gray-500" },
          { label: "En attente",     value: pending,  icon: CheckCircle2, color: "text-amber-600" },
        ].map(({ label, value, icon: Icon, color }) => (
          <Card key={label} className="border-border/50">
            <CardContent className="p-4">
              <div className="flex items-center gap-2.5">
                <Icon size={16} className={color} />
                <div>
                  <div className="text-xl font-bold tabular-nums">{value}</div>
                  <div className="text-[11px] text-muted-foreground">{label}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Rechercher par email..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="pl-9 h-9"
          />
          {search && (
            <button onClick={() => setSearch("")} className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
              <X size={13} />
            </button>
          )}
        </div>

        <Select value={statusFilter} onValueChange={v => setStatusFilter(v)}>
          <SelectTrigger className="h-9 w-[160px]">
            <Filter size={13} className="mr-1.5 text-muted-foreground" />
            <SelectValue placeholder="Statut" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            <SelectItem value="active">Actifs</SelectItem>
            <SelectItem value="inactive">Inactifs</SelectItem>
            <SelectItem value="pending">En attente</SelectItem>
          </SelectContent>
        </Select>

        {topics.length > 0 && (
          <Select value={topicFilter} onValueChange={v => setTopicFilter(v)}>
            <SelectTrigger className="h-9 w-[180px]">
              <SelectValue placeholder="Thématique" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Toutes thématiques</SelectItem>
              {topics.map(t => (
                <SelectItem key={t.documentId} value={t.topicId}>{t.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Table */}
      <div className="border border-border rounded-lg overflow-hidden bg-card">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/30">
              <TableHead className="text-xs">Email</TableHead>
              <TableHead className="text-xs">Statut</TableHead>
              <TableHead className="text-xs hidden md:table-cell">Thématiques</TableHead>
              <TableHead className="text-xs hidden lg:table-cell">Source</TableHead>
              <TableHead className="text-xs hidden sm:table-cell">Inscrit le</TableHead>
              <TableHead className="text-xs w-24 text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {loading ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center">
                  <Loader2 size={20} className="animate-spin mx-auto text-muted-foreground" />
                </TableCell>
              </TableRow>
            ) : subscribers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={6} className="py-16 text-center text-muted-foreground text-sm">
                  {debouncedSearch || statusFilter !== "all" || topicFilter !== "all"
                    ? "Aucun résultat pour ces filtres."
                    : "Aucun abonné newsletter pour le moment."}
                </TableCell>
              </TableRow>
            ) : (
              subscribers.map(sub => (
                <TableRow key={sub.documentId} className="hover:bg-muted/20">
                  <TableCell className="font-mono text-xs py-2.5">{sub.email}</TableCell>
                  <TableCell className="py-2.5"><StatusBadge sub={sub} /></TableCell>
                  <TableCell className="py-2.5 hidden md:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {(sub.topics ?? []).slice(0, 3).map(t => (
                        <span key={t} className="text-[10px] bg-muted px-1.5 py-0.5 rounded text-muted-foreground">{t}</span>
                      ))}
                      {(sub.topics ?? []).length > 3 && (
                        <span className="text-[10px] text-muted-foreground">+{sub.topics.length - 3}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell className="py-2.5 hidden lg:table-cell text-xs text-muted-foreground capitalize">
                    {sub.source || "—"}
                  </TableCell>
                  <TableCell className="py-2.5 hidden sm:table-cell text-xs text-muted-foreground">
                    {formatDate(sub.createdAt)}
                  </TableCell>
                  <TableCell className="py-2.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      {actionLoading === sub.documentId ? (
                        <Loader2 size={14} className="animate-spin text-muted-foreground" />
                      ) : (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            title={sub.isActive ? "Désactiver" : "Activer"}
                            onClick={() => handleToggleActive(sub)}
                          >
                            {sub.isActive
                              ? <UserX size={13} className="text-amber-600" />
                              : <CheckCircle2 size={13} className="text-emerald-600" />
                            }
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            title="Supprimer"
                            onClick={() => setDeleteTarget(sub)}
                          >
                            <Trash2 size={13} />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {pagination.pageCount > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {((pagination.page - 1) * pagination.pageSize) + 1}–{Math.min(pagination.page * pagination.pageSize, pagination.total)} sur {pagination.total}
          </span>
          <div className="flex items-center gap-1">
            <Button
              variant="outline" size="icon" className="h-8 w-8"
              disabled={pagination.page <= 1}
              onClick={() => fetchSubscribers(pagination.page - 1)}
            >
              <ChevronLeft size={14} />
            </Button>
            <span className="px-2 text-xs font-medium">{pagination.page} / {pagination.pageCount}</span>
            <Button
              variant="outline" size="icon" className="h-8 w-8"
              disabled={pagination.page >= pagination.pageCount}
              onClick={() => fetchSubscribers(pagination.page + 1)}
            >
              <ChevronRight size={14} />
            </Button>
          </div>
        </div>
      )}

      {/* Delete confirmation dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={open => !open && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer cet abonné ?</AlertDialogTitle>
            <AlertDialogDescription>
              L&apos;adresse <strong>{deleteTarget?.email}</strong> sera définitivement supprimée de la newsletter.
              Cette action est irréversible.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive hover:bg-destructive/90"
              onClick={() => deleteTarget && handleDelete(deleteTarget)}
            >
              Supprimer
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
