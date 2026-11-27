"use client";

import { useMemo, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { getCachedClientIp } from "@/lib/client-ip";
import { sendSubscriberNotificationRequest } from "@/lib/welcome-email";
import {
  CheckCircle2,
  Clock3,
  Headphones,
  Search,
  Send,
  Filter,
  MoreHorizontal,
  User,
  ShieldCheck,
  Tag,
  Flag,
  ArrowRight,
  MessageSquare,
  X,
  Mail,
  History,
  AlertCircle,
  Calendar,
  Inbox
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useApp } from "@/contexts/AppContext";
import {
  formatDateTime,
  getInitials,
  getStatusColor,
  getPriorityColor,
  getCategorySupportColor,
  type TicketStatus,
  type TicketPriority,
  type TicketCategory
} from "@/lib/data";
import { cn } from "@/lib/utils";

const STATUS_ORDER: TicketStatus[] = ["ouvert", "en_cours", "résolu"];
type StatusTab = "all" | "ouvert" | "en_cours" | "résolu";

export default function AdminSupport() {
  const { supportTickets, subscribers, currentAdmin, persistEntity, refreshData } = useApp();

  const [search, setSearch] = useState("");
  const [statusTab, setStatusTab] = useState<StatusTab>("all");
  const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "all">("all");
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState("");

  const filteredTickets = useMemo(() => {
    return supportTickets
      .filter((ticket) => {
        const subscriber = subscribers.find((entry) => entry.id === ticket.subscriberId);
        const haystack = [ticket.subject, ticket.message, subscriber?.name, ticket.id, ticket.reference]
          .join(" ")
          .toLowerCase();

        const matchesSearch = haystack.includes(search.toLowerCase());
        const matchesStatus = statusTab === "all" || ticket.status === statusTab;
        const matchesPriority = priorityFilter === "all" || ticket.priority === priorityFilter;

        return matchesSearch && matchesStatus && matchesPriority;
      })
      .sort((a, b) => {
        const priorityScore = { critique: 4, haute: 3, normale: 2, basse: 1 };
        const scoreA = priorityScore[a.priority as TicketPriority] || 0;
        const scoreB = priorityScore[b.priority as TicketPriority] || 0;
        if (scoreB !== scoreA) return scoreB - scoreA;
        return 0;
      });
  }, [search, statusTab, priorityFilter, subscribers, supportTickets]);

  const selectedTicket = useMemo(() =>
    supportTickets.find(t => t.id === selectedTicketId),
    [supportTickets, selectedTicketId]
  );

  const selectedTicketSubscriber = useMemo(() =>
    subscribers.find(s => s.id === selectedTicket?.subscriberId),
    [subscribers, selectedTicket]
  );

  const stats = useMemo(() => ({
    ouvert: supportTickets.filter(t => t.status === "ouvert").length,
    en_cours: supportTickets.filter(t => t.status === "en_cours").length,
    résolu: supportTickets.filter(t => t.status === "résolu").length,
    critique: supportTickets.filter(t => t.priority === "critique").length
  }), [supportTickets]);

  const updateTicketStatus = useCallback(async (ticketId: string, nextStatus: TicketStatus) => {
    const ticket = supportTickets.find((entry) => entry.id === ticketId);
    if (!ticket) return;

    try {
      await persistEntity("supportTickets", "update", {
        status: nextStatus,
        updatedAt: formatDateTime(new Date()),
      }, ticketId);

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Mise à jour ticket",
        target: `${ticket.reference || ticket.id} -> ${nextStatus}`,
        date: formatDateTime(new Date()),
        ip: clientIp,
      });

      await refreshData();
      toast.success(`Statut mis à jour : ${nextStatus}`);
    } catch (error) {
      console.error("[updateTicketStatus]", error);
      toast.error("Erreur lors de la mise à jour.");
    }
  }, [supportTickets, currentAdmin, persistEntity, refreshData]);

  const replyToTicket = useCallback(async () => {
    if (!selectedTicket || !replyText.trim()) return;

    try {
      const timestamp = formatDateTime(new Date());
      const existingResponse = selectedTicket.response ? selectedTicket.response + "\n---\n" : "";
      const replyEntry = `[${timestamp}] Admin (${currentAdmin?.name || "Support"}): ${replyText.trim()}`;

      await persistEntity("supportTickets", "update", {
        response: existingResponse + replyEntry,
        status: selectedTicket.status === "ouvert" ? "en_cours" : selectedTicket.status,
        updatedAt: timestamp,
      }, selectedTicket.id);

      const clientIp = await getCachedClientIp();
      await persistEntity("activityLogs", "create", {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Réponse ticket",
        target: selectedTicket.reference || selectedTicket.id,
        date: timestamp,
        ip: clientIp,
      });

      if (selectedTicket.subscriberId) {
        const notificationTitle = `Nouvelle réponse du support - ${selectedTicket.subject}`;

        await persistEntity("notifications", "create", {
          subscriberId: selectedTicket.subscriberId,
          title: notificationTitle,
          message: replyText.trim(),
          notificationType: "info",
          date: timestamp,
          read: false,
        });

        // Send support reply email (non-blocking)
        const subscriber = subscribers?.find(
          (s) => s.id === selectedTicket.subscriberId
        );
        if (subscriber?.email) {
          try {
            await sendSubscriberNotificationRequest({
              to: subscriber.email,
              subscriberName: subscriber.name,
              subject: notificationTitle,
              body: replyText.trim(),
              context: {
                platformName: "Cameroon Tribune",
                supportPhone: "",
              },
            });
          } catch (emailError: any) {
            console.warn(
              `[replyToTicket] Failed to send support reply email to ${subscriber.email}:`,
              emailError?.message || emailError
            );
          }
        }
      }

      await refreshData();
      setReplyText("");
      toast.success("Réponse envoyée.");
    } catch (error) {
      console.error("[replyToTicket]", error);
      toast.error("Erreur lors de l'envoi.");
    }
  }, [selectedTicket, currentAdmin, persistEntity, refreshData, replyText, subscribers]);

  const conversation = useMemo(() => {
    if (!selectedTicket) return [];
    const messages = [{
      sender: "user",
      text: selectedTicket.message,
      date: selectedTicket.date,
      name: selectedTicketSubscriber?.name || "Abonné"
    }];
    if (selectedTicket.response) {
      selectedTicket.response.split("\n---\n").filter(Boolean).forEach(r => {
        const match = r.match(/^\[(.*?)\] (.*?): ([\s\S]*)$/);
        if (match) {
          const [, date, sender, text] = match;
          messages.push({
            sender: sender.toLowerCase().includes("admin") || sender.toLowerCase().includes("support") ? "admin" : "user",
            text: text.trim(),
            date,
            name: sender
          });
        } else {
          messages.push({ sender: "admin", text: r.trim(), date: selectedTicket.updatedAt, name: "Support" });
        }
      });
    }
    return messages;
  }, [selectedTicket, selectedTicketSubscriber]);

  // ─────────────────────── RENDER ───────────────────────

  return (
    <div className="space-y-7">
      {/* ── KPIs ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Tickets Ouverts", value: stats.ouvert, icon: AlertCircle, color: "bg-amber-50 text-amber-600 dark:bg-amber-950/40 dark:text-amber-400" },
          { label: "En Cours", value: stats.en_cours, icon: Clock3, color: "bg-blue-50 text-blue-600 dark:bg-blue-950/40 dark:text-blue-400" },
          { label: "Résolus", value: stats.résolu, icon: CheckCircle2, color: "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/40 dark:text-emerald-400" },
          { label: "Urgences", value: stats.critique, icon: Flag, color: "bg-red-50 text-red-600 dark:bg-red-950/40 dark:text-red-400" },
        ].map((card, idx) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <Card className="border-border/60">
              <CardContent className="p-4">
                <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-lg ${card.color}`}>
                  <card.icon className="h-4 w-4" />
                </div>
                <div className="text-xs text-muted-foreground font-medium uppercase tracking-wider">{card.label}</div>
                <div className="mt-1 text-2xl font-bold text-foreground">{card.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* ── Toolbar: search + tabs + filter ── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 items-center gap-3">
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Chercher un ticket..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9 bg-white dark:bg-secondary/30"
            />
          </div>
          <Tabs value={statusTab} onValueChange={(v) => setStatusTab(v as StatusTab)}>
            <TabsList className="h-9">
              <TabsTrigger value="all" className="text-xs">
                Tous
                <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold">{supportTickets.length}</span>
              </TabsTrigger>
              <TabsTrigger value="ouvert" className="text-xs">
                Ouverts
                <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold">{stats.ouvert}</span>
              </TabsTrigger>
              <TabsTrigger value="en_cours" className="text-xs">
                En cours
                <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold">{stats.en_cours}</span>
              </TabsTrigger>
              <TabsTrigger value="résolu" className="text-xs">
                Résolus
                <span className="ml-1.5 rounded-full bg-muted px-1.5 py-0.5 text-[10px] font-bold">{stats.résolu}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Priority Filter */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" className="gap-2 shrink-0">
              <Flag className="h-4 w-4" />
              Priorité
              {priorityFilter !== "all" ? ` (${priorityFilter})` : ""}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => setPriorityFilter("critique")}>
              <Flag className="h-3 w-3 mr-2 text-red-500" />
              Critique
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setPriorityFilter("haute")}>
              <Flag className="h-3 w-3 mr-2 text-orange-500" />
              Haute
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setPriorityFilter("normale")}>
              <Flag className="h-3 w-3 mr-2 text-ct-green" />
              Normale
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setPriorityFilter("basse")}>
              <Flag className="h-3 w-3 mr-2 text-muted-foreground" />
              Basse
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => setPriorityFilter("all")}>
              Toutes priorités
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* ── Ticket List ── */}
      {filteredTickets.length === 0 ? (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
          <Card className="border-dashed border-border/50">
            <CardContent className="flex flex-col items-center justify-center py-16 text-center">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-muted">
                <Inbox className="h-6 w-6 text-muted-foreground" />
              </div>
              <h3 className="text-sm font-bold text-foreground">Aucun ticket</h3>
              <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                {search || statusTab !== "all"
                  ? "Modifiez vos filtres ou votre recherche pour trouver des tickets."
                  : "Aucun ticket à traiter pour le moment."}
              </p>
            </CardContent>
          </Card>
        </motion.div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredTickets.map((ticket, index) => {
            const sub = subscribers.find(s => s.id === ticket.subscriberId);
            const isSelected = selectedTicketId === ticket.id;

            return (
              <motion.div
                key={ticket.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.03 }}
              >
                <Card
                  onClick={() => setSelectedTicketId(ticket.id)}
                  className={cn(
                    "cursor-pointer border transition-all duration-300 hover:shadow-md",
                    isSelected
                      ? "border-ct-green/60 bg-ct-green/5 shadow-md"
                      : "border-border/60 hover:border-ct-green/30"
                  )}
                >
                  <CardContent className="p-5 space-y-4">
                    {/* Header */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[10px] font-mono font-bold text-muted-foreground uppercase">
                            {ticket.reference}
                          </span>
                          <div
                            className={cn(
                              "h-2 w-2 rounded-full",
                              ticket.priority === "critique"
                                ? "bg-red-500"
                                : ticket.priority === "haute"
                                  ? "bg-orange-500"
                                  : ticket.priority === "normale"
                                    ? "bg-ct-green"
                                    : "bg-muted-foreground"
                            )}
                          />
                        </div>
                        <h4 className="text-sm font-bold text-foreground line-clamp-2">{ticket.subject}</h4>
                      </div>
                      <Badge className={cn("text-[9px] shrink-0", getStatusColor(ticket.status))}>
                        {ticket.status}
                      </Badge>
                    </div>

                    {/* Subscriber */}
                    <div className="flex items-center gap-2">
                      <Avatar className="h-6 w-6 text-xs bg-muted">
                        <AvatarFallback>{getInitials(sub?.name || "?")}</AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-foreground truncate">{sub?.name || "Inconnu"}</div>
                        <div className="text-[10px] text-muted-foreground truncate">{sub?.email}</div>
                      </div>
                    </div>

                    {/* Message Preview */}
                    <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed">
                      {ticket.message}
                    </p>

                    {/* Footer */}
                    <div className="flex items-center justify-between pt-2 border-t border-border/40">
                      <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {ticket.date}
                      </div>
                      {ticket.response && (
                        <div className="flex items-center gap-1 text-[10px] text-ct-green font-bold">
                          <MessageSquare className="h-3 w-3" />
                          Réponse
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </div>
      )}

      {/* ════════════ Detail Dialog ════════════ */}
      <Dialog open={selectedTicketId !== null} onOpenChange={(open) => !open && setSelectedTicketId(null)}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] flex flex-col">
          {selectedTicket && (
            <>
              <DialogHeader className="pb-3 border-b">
                <div className="flex items-start gap-3">
                  <Avatar className="h-10 w-10 rounded-lg bg-ct-green text-white shrink-0">
                    <AvatarFallback className="font-bold">{getInitials(selectedTicketSubscriber?.name || "?")}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <DialogTitle className="flex items-center gap-2 flex-wrap">
                      {selectedTicket.subject}
                      <Badge className={cn("text-[9px] border-none", getPriorityColor(selectedTicket.priority))}>
                        {selectedTicket.priority.toUpperCase()}
                      </Badge>
                    </DialogTitle>
                    <DialogDescription className="mt-1 space-y-1 text-[10px]">
                      <div className="flex items-center gap-2 text-foreground font-semibold">
                        <User className="h-3 w-3" />
                        {selectedTicketSubscriber?.name}
                      </div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-3 w-3" />
                        {selectedTicketSubscriber?.email}
                      </div>
                      <div className="flex items-center gap-2">
                        <Tag className="h-3 w-3" />
                        {selectedTicket.category}
                      </div>
                    </DialogDescription>
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="outline" size="sm" className="shrink-0">
                        <Flag className="h-4 w-4 mr-1" />
                        Statut
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {STATUS_ORDER.map(s => (
                        <DropdownMenuItem
                          key={s}
                          onClick={() => updateTicketStatus(selectedTicket.id, s)}
                          className="text-xs font-bold"
                        >
                          {s === selectedTicket.status && <CheckCircle2 className="h-3 w-3 mr-2 text-ct-green" />}
                          {s}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </DialogHeader>

              {/* Conversation */}
              <div className="flex-1 overflow-y-auto space-y-4 py-4">
                {conversation.map((msg, i) => (
                  <div key={i} className={cn("flex", msg.sender === "admin" ? "justify-end" : "justify-start")}>
                    <div
                      className={cn(
                        "max-w-xs px-4 py-2 rounded-lg text-sm",
                        msg.sender === "admin"
                          ? "bg-ct-green text-white rounded-br-none"
                          : "bg-muted text-foreground rounded-bl-none"
                      )}
                    >
                      <div className="text-[9px] font-bold mb-1 opacity-70">{msg.name} • {msg.date}</div>
                      <p className="whitespace-pre-line text-xs">{msg.text}</p>
                    </div>
                  </div>
                ))}
              </div>

              {/* Reply Input */}
              {selectedTicket.status !== "résolu" ? (
                <div className="space-y-3 border-t pt-4">
                  <div className="relative">
                    <Textarea
                      placeholder="Répondre à cet abonné..."
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      className="min-h-24 pb-10"
                      onKeyDown={(e) => {
                        if (e.key === "Enter" && e.ctrlKey) {
                          e.preventDefault();
                          replyToTicket();
                        }
                      }}
                    />
                    <div className="absolute bottom-2 right-2">
                      <Button onClick={replyToTicket} size="sm" className="gap-2 bg-ct-green text-white hover:bg-ct-green-light">
                        <Send className="h-3.5 w-3.5" />
                        Envoyer
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="text-center py-4 border-t bg-emerald-50/20 dark:bg-emerald-950/20 rounded-lg">
                  <CheckCircle2 className="h-8 w-8 text-emerald-600 dark:text-emerald-400 mx-auto mb-2" />
                  <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">Ticket Résolu</p>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => updateTicketStatus(selectedTicket.id, "en_cours")}
                    className="mt-2 text-[10px] h-7"
                  >
                    Ré-ouvrir
                  </Button>
                </div>
              )}

              <DialogFooter>
                <Button variant="outline" onClick={() => setSelectedTicketId(null)}>
                  Fermer
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
