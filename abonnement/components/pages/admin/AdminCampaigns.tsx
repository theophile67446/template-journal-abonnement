"use client";

import { useCallback, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import { getCachedClientIp } from "@/lib/client-ip";
import { apiCampaigns } from "@/lib/api";
import {
  BarChart3,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Copy,
  Eye,
  Mail,
  MailOpen,
  Pencil,
  Plus,
  Search,
  Send,
  Trash2,
  Users,
  Target,
  MousePointer2,
  X,
  CheckCircle2,
  Clock,
  Loader2,
  Inbox,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Progress } from "@/components/ui/progress";
import { useApp } from "@/contexts/AppContext";
import {
  formatDateTime,
  formatFrDate,
  getAudienceLabel,
  getAudienceRecipients,
  type AudienceFilter,
  type Campaign,
} from "@/lib/data";

/* ──────────────────── Constants ──────────────────── */

const AUDIENCES: AudienceFilter[] = ["all", "active", "expired", "personal", "institutional"];

type StatusTab = "all" | "envoyée" | "brouillon";

/* ──────────────────── Component ──────────────────── */

export default function AdminCampaigns() {
  const { campaigns, subscribers, currentAdmin, persistEntity, refreshData } = useApp();
  const router = useRouter();

  // ── Form state ──
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState<AudienceFilter>("all");

  // ── Filters ──
  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  // ── Dialogs ──
  // Detail view is now a dedicated page (/admin/campagnes/[id]).
  const [deleteCampaign, setDeleteCampaign] = useState<Campaign | null>(null);
  const [sendCampaign, setSendCampaign] = useState<Campaign | null>(null);
  const [sending, setSending] = useState(false);
  const [sendProgress, setSendProgress] = useState(0);

  // ── Computed ──
  const recipients = useMemo(
    () => getAudienceRecipients(subscribers, audience),
    [audience, subscribers],
  );

  const filteredCampaigns = useMemo(() => {
    const needle = search.toLowerCase().trim();
    return campaigns
      .filter((c) => {
        if (statusTab !== "all" && c.status !== statusTab) return false;
        if (needle) {
          const hay = `${c.name} ${c.subject} ${c.content} ${getAudienceLabel(c.audience)}`.toLowerCase();
          if (!hay.includes(needle)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        // Drafts first, then newest sent first
        if (a.status === "brouillon" && b.status !== "brouillon") return -1;
        if (a.status !== "brouillon" && b.status === "brouillon") return 1;
        return 0;
      });
  }, [campaigns, search, statusTab]);

  const paginatedCampaigns = useMemo(() => {
    const start = (page - 1) * pageSize;
    return filteredCampaigns.slice(start, start + pageSize);
  }, [filteredCampaigns, page, pageSize]);

  const globalStats = useMemo(() => {
    const sent = campaigns.filter((c) => c.status === "envoyée");
    const totalRecipients = sent.reduce((sum, c) => sum + c.recipients, 0);
    const totalOpened = sent.reduce((sum, c) => sum + c.opened, 0);
    const totalClicked = sent.reduce((sum, c) => sum + c.clicked, 0);
    const drafts = campaigns.filter((c) => c.status === "brouillon").length;

    return {
      totalSent: sent.length,
      drafts,
      avgOpenRate: totalRecipients ? Math.round((totalOpened / totalRecipients) * 100) : 0,
      avgClickRate: totalRecipients ? Math.round((totalClicked / totalRecipients) * 100) : 0,
      totalReach: totalRecipients,
    };
  }, [campaigns]);

  // ── Helpers ──
  function resetForm() {
    setName("");
    setSubject("");
    setContent("");
    setAudience("all");
    setEditingId(null);
    setShowForm(false);
  }

  function handleSearch(v: string) {
    setSearch(v);
    setPage(1);
  }

  function handleStatusTab(v: StatusTab) {
    setStatusTab(v);
    setPage(1);
  }

  function openEditDraft(campaign: Campaign) {
    setEditingId(campaign.id);
    setName(campaign.name);
    setSubject(campaign.subject);
    setContent(campaign.content);
    setAudience(campaign.audience);
    setShowForm(true);
  }

  function openDuplicate(campaign: Campaign) {
    setEditingId(null);
    setName(`${campaign.name} (copie)`);
    setSubject(campaign.subject);
    setContent(campaign.content);
    setAudience(campaign.audience);
    setShowForm(true);
  }

  // ── CRUD ──
  const saveCampaign = useCallback(
    async (status: "brouillon" | "envoyée") => {
      if (!name.trim() || !subject.trim() || !content.trim()) {
        toast.error("Merci de renseigner le nom, l'objet et le contenu.");
        return;
      }

      try {
        // Always persist as draft first. The "envoyée" status will be set by
        // the server-side send endpoint, which is the ONLY path that actually
        // dispatches emails AND creates per-recipient tracking rows.
        let campaignId: string | undefined = editingId ?? undefined;

        if (editingId) {
          await persistEntity(
            "campaigns",
            "update",
            {
              name: name.trim(),
              subject: subject.trim(),
              content: content.trim(),
              audience,
              // Keep as draft until the server confirms the send.
              status: "brouillon",
              date: "-",
              recipients: 0,
            },
            editingId,
          );
        } else {
          const created: any = await persistEntity("campaigns", "create", {
            name: name.trim(),
            subject: subject.trim(),
            content: content.trim(),
            audience,
            status: "brouillon",
            date: "-",
            recipients: 0,
            opened: 0,
            clicked: 0,
          });
          campaignId = created?.id;
        }

        // If the user clicked "Lancer la campagne" / "Envoyer maintenant",
        // trigger the real server-side dispatch right after persisting the
        // draft. This creates campaign-recipient rows and sets provider/sentAt.
        if (status === "envoyée") {
          if (!campaignId) {
            toast.error("Impossible de récupérer l'identifiant de la campagne. Ouvrez le brouillon depuis la liste et utilisez le bouton Envoyer.");
            await refreshData();
            return;
          }
          try {
            const res = await apiCampaigns.send(campaignId);
            const sent = res.sent ?? 0;
            const failed = res.failed ?? 0;
            await refreshData();
            resetForm();
            if (failed > 0) {
              toast.success(`Campagne envoyée : ${sent} réussi(s), ${failed} échec(s).`);
            } else {
              toast.success(`Campagne envoyée à ${sent} abonné(s).`);
            }

            const clientIp = await getCachedClientIp();
            await persistEntity("activityLogs", "create", {
              actor: `Admin (${currentAdmin?.role || "Marketing"})`,
              action: "Envoi campagne",
              target: name.trim(),
              date: formatDateTime(new Date()),
              ip: clientIp,
            });
            return;
          } catch (sendErr: any) {
            console.error("[saveCampaign] server send failed:", sendErr);
            toast.error(
              sendErr?.message
                ? `Échec de l'envoi : ${sendErr.message}. La campagne reste en brouillon.`
                : "Échec de l'envoi côté serveur. La campagne reste en brouillon."
            );
            await refreshData();
            return;
          }
        }

        // status === "brouillon"
        const clientIp = await getCachedClientIp();
        await persistEntity("activityLogs", "create", {
          actor: `Admin (${currentAdmin?.role || "Marketing"})`,
          action: editingId ? "Modification campagne" : "Creation campagne",
          target: name.trim(),
          date: formatDateTime(new Date()),
          ip: clientIp,
        });

        await refreshData();
        resetForm();
        toast.success(
          editingId
            ? "Le brouillon a été mis à jour."
            : "Le brouillon a été enregistré.",
        );
      } catch (error) {
        console.error("[saveCampaign]", error);
        toast.error("Erreur lors de l'opération.");
      }
    },
    [name, subject, content, audience, editingId, persistEntity, currentAdmin, refreshData],
  );

  async function confirmDelete() {
    if (!deleteCampaign) return;
    try {
      await persistEntity("campaigns", "delete", undefined, deleteCampaign.id);

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Marketing"})`,
        action: "Suppression campagne",
        target: deleteCampaign.name,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      setDeleteCampaign(null);
      toast.success("La campagne a été supprimée.");
    } catch (error) {
      console.error("[deleteCampaign]", error);
      toast.error("Erreur lors de la suppression.");
    }
  }

  async function confirmSend() {
    if (!sendCampaign) return;
    setSending(true);
    setSendProgress(10);

    try {
      const targetedRecipients = getAudienceRecipients(subscribers, sendCampaign.audience);
      setSendProgress(30);

      // Server-side bulk send via Strapi: creates per-recipient tracking rows
      // with provider messageIds (Resend/MailerSend) so opens/clicks can be
      // polled later via /campaigns/:id/refresh-metrics.
      let sent = 0;
      let failed = 0;
      try {
        const res = await apiCampaigns.send(sendCampaign.id);
        sent = res.sent ?? 0;
        failed = res.failed ?? 0;
      } catch (err: any) {
        console.error("[sendCampaign] server send failed:", err);
        // The server didn't confirm the send. Do NOT mark the campaign as sent
        // locally — that would falsely imply emails went out and would also
        // drop the provider field (causing "Non renseigné" in the detail page).
        // The campaign keeps its current draft/scheduled status.
        toast.error(
          err?.message
            ? `Échec de l'envoi : ${err.message}. La campagne n'a pas été marquée envoyée.`
            : "Échec de l'envoi côté serveur. Vérifiez la configuration du fournisseur d'email."
        );
        setSendProgress(0);
        setSending(false);
        setSendCampaign(null);
        await refreshData();
        return;
      }
      setSendProgress(80);

      setSendProgress(90);
      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Marketing"})`,
        action: "Envoi campagne",
        target: sendCampaign.name,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      setSendProgress(100);

      if (failed > 0) {
        toast.success(`Campagne envoyée : ${sent} réussis, ${failed} échoués sur ${sent + failed}.`);
      } else {
        toast.success(`Campagne envoyée à ${sent} abonnés.`);
      }
    } catch (error) {
      console.error("[sendCampaign]", error);
      toast.error("Erreur lors de l'envoi de la campagne.");
    } finally {
      setSending(false);
      setSendProgress(0);
      setSendCampaign(null);
    }
  }

  // ─────────────────────── RENDER ───────────────────────

  return (
    <div className="space-y-7">
      {/* ── KPIs ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total envoyées", value: globalStats.totalSent, icon: Send, color: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400" },
          { label: "Portée globale", value: globalStats.totalReach, icon: Users, color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400" },
          { label: "Tx Ouverture moy.", value: `${globalStats.avgOpenRate}%`, icon: MailOpen, color: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" },
          { label: "Tx Clic moy.", value: `${globalStats.avgClickRate}%`, icon: MousePointer2, color: "bg-violet-50 text-violet-600 dark:bg-violet-950/40 dark:text-violet-400" },
        ].map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="border-border/60">
              <CardContent className="p-4">
                <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${stat.color}`}>
                  <stat.icon className="h-4 w-4" />
                </div>
                <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{stat.label}</div>
                <div className="mt-1 text-2xl font-bold text-foreground">{stat.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* ── Toolbar: search + tabs + new ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher une campagne..."
              value={search}
              onChange={(e) => handleSearch(e.target.value)}
              className="pl-9 bg-white dark:bg-secondary/30"
            />
          </div>
          <Tabs value={statusTab} onValueChange={(v) => handleStatusTab(v as StatusTab)}>
            <TabsList className="h-9">
              <TabsTrigger value="all" className="text-xs">
                Toutes
                <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold">{campaigns.length}</span>
              </TabsTrigger>
              <TabsTrigger value="envoyée" className="text-xs">
                Envoyées
                <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold">{globalStats.totalSent}</span>
              </TabsTrigger>
              <TabsTrigger value="brouillon" className="text-xs">
                Brouillons
                <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold">{globalStats.drafts}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>
        <Button
          className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light shrink-0"
          onClick={() => {
            if (showForm) resetForm();
            else setShowForm(true);
          }}
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Annuler" : "Nouvelle campagne"}
        </Button>
      </div>

      {/* ── Create / Edit Form ── */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="border-border/60 bg-secondary/20 mb-2">
              <CardContent className="space-y-6 p-6">
                <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                  {editingId ? <Pencil className="h-4 w-4 text-ct-green" /> : <Plus className="h-4 w-4 text-ct-green" />}
                  {editingId ? "Modifier le brouillon" : "Créer une nouvelle campagne"}
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Nom interne</Label>
                    <Input
                      placeholder="Ex: Newsletter Avril 2026"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="bg-white dark:bg-secondary/40"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Objet de l&apos;e-mail</Label>
                    <Input
                      placeholder="L'objet qui sera vu par les abonnés"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      className="bg-white dark:bg-secondary/40"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Contenu du message</Label>
                  <Textarea
                    placeholder="Saisissez le texte de votre campagne ici..."
                    value={content}
                    onChange={(e) => setContent(e.target.value)}
                    className="min-h-40 resize-none bg-white dark:bg-secondary/40"
                  />
                </div>

                <div className="space-y-3">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Segment d&apos;audience</Label>
                  <div className="flex flex-wrap gap-2">
                    {AUDIENCES.map((option) => (
                      <button
                        key={option}
                        onClick={() => setAudience(option)}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 border ${audience === option
                          ? "bg-ct-green text-white shadow-md shadow-ct-green/20 border-transparent"
                          : "bg-white dark:bg-secondary/40 text-muted-foreground border-border/60 hover:bg-white/80 dark:hover:bg-secondary/60"
                          }`}
                      >
                        {getAudienceLabel(option)}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-ct-gold/20 bg-ct-gold/5 px-4 py-3 text-xs text-muted-foreground">
                    <Target className="h-4 w-4 text-ct-gold shrink-0" />
                    <span>
                      Cette campagne atteindra{" "}
                      <span className="font-bold text-foreground">{recipients.length}</span> abonnés
                      correspondant à ce segment.
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button variant="ghost" className="text-muted-foreground" onClick={resetForm}>
                    Abandonner
                  </Button>
                  <Button
                    variant="outline"
                    className="border-ct-green/30 text-ct-green hover:bg-ct-green/5"
                    onClick={() => saveCampaign("brouillon")}
                  >
                    {editingId ? "Mettre à jour le brouillon" : "Sauvegarder brouillon"}
                  </Button>
                  <Button
                    className="gap-2 bg-ct-green px-6 font-bold text-white hover:bg-ct-green-light shadow-md shadow-ct-green/20"
                    onClick={() => saveCampaign("envoyée")}
                  >
                    <Send className="h-4 w-4" />
                    {editingId ? "Envoyer maintenant" : "Lancer la campagne"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Campaign List ── */}
      {filteredCampaigns.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="border-dashed border-border/50">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <Inbox className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-bold text-foreground">
                {search || statusTab !== "all" ? "Aucun résultat" : "Aucune campagne"}
              </h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {search || statusTab !== "all"
                  ? "Modifiez vos filtres ou votre recherche pour trouver des campagnes."
                  : "Créez votre première campagne e-mail pour communiquer avec vos abonnés."}
              </p>
              {!search && statusTab === "all" && (
                <Button
                  className="mt-4 gap-2 bg-ct-green text-white hover:bg-ct-green-light"
                  onClick={() => setShowForm(true)}
                >
                  <Plus className="h-4 w-4" />
                  Créer une campagne
                </Button>
              )}
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="space-y-3">
          {paginatedCampaigns.map((campaign, index) => (
            <motion.div
              key={campaign.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.03 }}
            >
              <Card className="border-border/60 group hover:border-ct-green/30 transition-all duration-300">
                <CardContent className="p-5">
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-center">
                    {/* ── Name + audience ── */}
                    <div className="flex shrink-0 items-center gap-4 lg:w-[22%]">
                      <div
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${campaign.status === "envoyée"
                          ? "bg-ct-green/10 text-ct-green"
                          : "bg-amber-100 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400"
                          }`}
                      >
                        {campaign.status === "envoyée" ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <Clock className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <div className="truncate text-sm font-bold text-foreground">{campaign.name}</div>
                        <div className="truncate text-[10px] text-muted-foreground uppercase font-bold tracking-widest mt-0.5">
                          {getAudienceLabel(campaign.audience)}
                        </div>
                      </div>
                    </div>

                    {/* ── Subject + date ── */}
                    <div
                      className="flex-1 lg:border-x lg:border-border/40 lg:px-5 cursor-pointer"
                      onClick={() => router.push(`/admin/campagnes/${campaign.id}`)}
                    >
                      <div className="text-sm font-medium text-foreground line-clamp-1">{campaign.subject}</div>
                      <div className="mt-0.5 text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                        {campaign.status === "envoyée" ? (
                          <>Envoyée le {campaign.date}</>
                        ) : (
                          <span className="flex items-center gap-1">
                            <span className="h-1.5 w-1.5 rounded-full bg-amber-500 animate-pulse" />
                            Brouillon
                          </span>
                        )}
                      </div>
                    </div>

                    {/* ── Metrics ── */}
                    <div className="grid grid-cols-2 gap-4 lg:w-[34%] lg:grid-cols-4 lg:px-3">
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                          Envoyés
                        </div>
                        <div className="text-sm font-bold text-foreground">{campaign.recipients ?? 0}</div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
                          Délivrés
                        </div>
                        <div className="text-sm font-bold text-foreground">
                          {campaign.delivered ?? 0}
                          {(campaign.recipients ?? 0) > 0 && (
                            <span className="ml-1 text-[10px] text-muted-foreground font-medium">
                              ({Math.round(((campaign.delivered ?? 0) / (campaign.recipients ?? 1)) * 100)}%)
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest">
                          Ouverts
                        </div>
                        <div className="text-sm font-bold text-foreground">
                          {campaign.opened ?? 0}
                          {(campaign.delivered ?? 0) > 0 && (
                            <span className="ml-1 text-[10px] text-muted-foreground font-medium">
                              ({Math.round(((campaign.opened ?? 0) / (campaign.delivered ?? 1)) * 100)}%)
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="space-y-0.5">
                        <div className="text-[10px] font-bold text-violet-600 dark:text-violet-400 uppercase tracking-widest">
                          Clics
                        </div>
                        <div className="text-sm font-bold text-foreground">
                          {campaign.clicked ?? 0}
                          {(campaign.delivered ?? 0) > 0 && (
                            <span className="ml-1 text-[10px] text-muted-foreground font-medium">
                              ({Math.round(((campaign.clicked ?? 0) / (campaign.delivered ?? 1)) * 100)}%)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* ── Actions ── */}
                    <div className="flex items-center justify-end gap-1 shrink-0">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                        title="Voir le détail"
                        onClick={() => router.push(`/admin/campagnes/${campaign.id}`)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                        title="Dupliquer"
                        onClick={() => openDuplicate(campaign)}
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </Button>
                      {campaign.status === "brouillon" && (
                        <>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                            title="Modifier"
                            onClick={() => openEditDraft(campaign)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 rounded-full text-ct-green hover:bg-ct-green/10"
                            title="Envoyer"
                            onClick={() => setSendCampaign(campaign)}
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        title="Supprimer"
                        onClick={() => setDeleteCampaign(campaign)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}

      {/* ── Pagination ── */}
      {filteredCampaigns.length > 0 && (
        <div className="flex flex-col gap-3 border-t border-border/60 pt-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>
              {Math.min((page - 1) * pageSize + 1, filteredCampaigns.length)}–{Math.min(page * pageSize, filteredCampaigns.length)} sur{" "}
              <span className="font-semibold text-foreground">{filteredCampaigns.length}</span> campagne{filteredCampaigns.length > 1 ? "s" : ""}
            </span>
            <span className="text-border/70">·</span>
            <span>Afficher :</span>
            <div className="flex gap-1">
              {[10, 15, 25, 50].map((n) => (
                <button
                  key={n}
                  onClick={() => { setPageSize(n); setPage(1); }}
                  className={`min-w-[32px] rounded border px-2 py-0.5 text-xs font-semibold transition ${pageSize === n
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-background text-muted-foreground hover:bg-secondary"
                    }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage(1)}>
              <ChevronsLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon" className="h-8 w-8" disabled={page === 1} onClick={() => setPage((p) => p - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="min-w-[60px] text-center text-xs font-medium text-foreground">
              {page} / {Math.max(1, Math.ceil(filteredCampaigns.length / pageSize))}
            </span>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page >= Math.ceil(filteredCampaigns.length / pageSize)}
              onClick={() => setPage((p) => p + 1)}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="icon"
              className="h-8 w-8"
              disabled={page >= Math.ceil(filteredCampaigns.length / pageSize)}
              onClick={() => setPage(Math.ceil(filteredCampaigns.length / pageSize))}
            >
              <ChevronsRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* ════════════ Delete Confirmation Dialog ════════════ */}
      <Dialog open={deleteCampaign !== null} onOpenChange={(open) => !open && setDeleteCampaign(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Supprimer la campagne</DialogTitle>
            <DialogDescription>
              Cette action est irréversible. La campagne sera définitivement supprimée.
            </DialogDescription>
          </DialogHeader>
          {deleteCampaign && (
            <div className="rounded-xl border border-border bg-secondary/20 p-4 text-sm">
              <div className="font-semibold text-foreground">{deleteCampaign.name}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{deleteCampaign.subject}</div>
              <div className="mt-1.5 flex items-center gap-2 text-xs text-muted-foreground">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${deleteCampaign.status === "envoyée"
                    ? "bg-ct-green/10 text-ct-green"
                    : "bg-amber-100 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
                    }`}
                >
                  {deleteCampaign.status === "envoyée" ? "Envoyée" : "Brouillon"}
                </span>
                {deleteCampaign.status === "envoyée" && <span>· {deleteCampaign.recipients} destinataires</span>}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteCampaign(null)}>
              Annuler
            </Button>
            <Button variant="destructive" onClick={confirmDelete}>
              Supprimer définitivement
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ════════════ Send Confirmation Dialog ════════════ */}
      <Dialog open={sendCampaign !== null} onOpenChange={(open) => !open && !sending && setSendCampaign(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Send className="h-4 w-4 text-ct-green" />
              Confirmer l&apos;envoi
            </DialogTitle>
            <DialogDescription>
              Cette campagne sera envoyée par e-mail aux abonnés ciblés.
            </DialogDescription>
          </DialogHeader>

          {sendCampaign && !sending && (
            <div className="space-y-3">
              <div className="rounded-xl border border-border bg-secondary/20 p-4 text-sm">
                <div className="font-semibold text-foreground">{sendCampaign.name}</div>
                <div className="text-xs text-muted-foreground mt-0.5">{sendCampaign.subject}</div>
              </div>
              <div className="flex items-center gap-2 rounded-xl border border-ct-gold/20 bg-ct-gold/5 px-4 py-3 text-xs text-muted-foreground">
                <Target className="h-4 w-4 text-ct-gold shrink-0" />
                <span>
                  <span className="font-bold text-foreground">
                    {getAudienceRecipients(subscribers, sendCampaign.audience).length}
                  </span>{" "}
                  abonnés ({getAudienceLabel(sendCampaign.audience).toLowerCase()}) recevront cet e-mail.
                </span>
              </div>
            </div>
          )}

          {sending && (
            <div className="space-y-3 py-2">
              <div className="flex items-center gap-3">
                <Loader2 className="h-5 w-5 animate-spin text-ct-green" />
                <span className="text-sm font-medium text-foreground">Envoi en cours...</span>
              </div>
              <Progress value={sendProgress} className="h-2" />
              <p className="text-xs text-muted-foreground">
                Les e-mails sont envoyés par lots. Ne fermez pas cette fenêtre.
              </p>
            </div>
          )}

          <DialogFooter>
            {!sending && (
              <>
                <Button variant="outline" onClick={() => setSendCampaign(null)}>
                  Annuler
                </Button>
                <Button
                  className="gap-2 bg-ct-green text-white hover:bg-ct-green-light shadow-md shadow-ct-green/20"
                  onClick={confirmSend}
                >
                  <Send className="h-4 w-4" />
                  Confirmer l&apos;envoi
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
