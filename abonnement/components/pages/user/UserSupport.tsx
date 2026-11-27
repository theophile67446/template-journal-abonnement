"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Clock,
  Headphones,
  Send,
  ArrowLeft,
  Plus,
  AlertCircle,
  MessageSquare,
  User,
  ShieldCheck,
  Tag,
  Flag
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useApp } from "@/contexts/AppContext";
import {
  formatDateTime,
  formatFrDate,
  getNextTicketId,
  getStatusColor,
  getPriorityColor,
  getCategorySupportColor,
  type TicketCategory,
  type TicketPriority,
  type SupportTicket
} from "@/lib/data";
import { cn } from "@/lib/utils";

interface ChatMessage {
  sender: "user" | "support";
  text: string;
  date: string;
}

export default function UserSupport() {
  const { currentSubscriber, currentSupportTickets, persistEntity, refreshData } = useApp();

  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState<TicketCategory>("technique");
  const [priority, setPriority] = useState<TicketPriority>("normale");
  const [replyText, setReplyText] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  const selectedTicket = useMemo(() =>
    currentSupportTickets.find(t => t.id === selectedTicketId),
    [currentSupportTickets, selectedTicketId]
  );

  const conversation = useMemo((): ChatMessage[] => {
    if (!selectedTicket) return [];

    const messages: ChatMessage[] = [
      { sender: "user", text: selectedTicket.message, date: selectedTicket.date }
    ];

    if (selectedTicket.response) {
      const replies = selectedTicket.response.split("\n---\n").filter(Boolean);
      replies.forEach(reply => {
        // Simple regex to extract date and sender if possible
        // Expected format: "[date] Sender: Message"
        const match = reply.match(/^\[(.*?)\] (.*?): ([\s\S]*)$/);
        if (match) {
          const [, date, sender, text] = match;
          messages.push({
            sender: sender.toLowerCase().includes("support") || sender.toLowerCase().includes("admin") ? "support" : "user",
            text: text.trim(),
            date: date
          });
        } else {
          messages.push({
            sender: "support",
            text: reply.trim(),
            date: selectedTicket.updatedAt
          });
        }
      });
    }

    return messages.sort((a, b) => {
      // Fallback for sorting if date formats are weird, but usually updatedAt is enough
      return 0;
    });
  }, [selectedTicket]);

  async function handleSubmit() {
    if (!currentSubscriber) return;
    if (!subject.trim() || !message.trim()) {
      toast.error("Veuillez remplir tous les champs obligatoires.");
      return;
    }

    try {
      const ticketRef = getNextTicketId(currentSupportTickets);
      await persistEntity("supportTickets", "create", {
        reference: ticketRef,
        subscriberId: currentSubscriber.id,
        subject: subject.trim(),
        message: message.trim(),
        status: "ouvert",
        priority,
        category,
        date: formatFrDate(new Date()),
        updatedAt: formatDateTime(new Date()),
      });

      await persistEntity("activityLogs", "create", {
        actor: `${currentSubscriber.name} (Abonné)`,
        action: "Création ticket support",
        target: `${ticketRef} - ${subject.trim()}`,
        date: formatDateTime(new Date()),
        ip: "154.72.xxx.xxx",
      });

      await refreshData();
      resetForm();
      setIsCreating(false);
      toast.success("Votre demande a été transmise.");
    } catch (error) {
      console.error("[handleSubmit]", error);
      toast.error("Erreur lors de l'envoi.");
    }
  }

  async function handleReply() {
    if (!selectedTicket || !replyText.trim()) return;

    try {
      const timestamp = formatDateTime(new Date());
      const newResponse = (selectedTicket.response ? selectedTicket.response + "\n---\n" : "") +
        `[${timestamp}] ${currentSubscriber?.name || "Abonné"}: ${replyText.trim()}`;

      await persistEntity("supportTickets", "update", {
        response: newResponse,
        status: "ouvert", // Re-open or keep as open if user replies
        updatedAt: timestamp,
      }, selectedTicket.id);

      await refreshData();
      setReplyText("");
      toast.success("Message envoyé.");
    } catch (error) {
      console.error("[handleReply]", error);
      toast.error("Erreur lors de l'envoi.");
    }
  }

  function resetForm() {
    setSubject("");
    setMessage("");
    setCategory("technique");
    setPriority("normale");
  }

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-foreground">Support & Assistance</h2>
          <p className="text-sm text-muted-foreground">Nous sommes là pour vous aider avec votre abonnement.</p>
        </div>
        {!isCreating && !selectedTicketId && (
          <Button onClick={() => setIsCreating(true)} className="bg-ct-green hover:bg-ct-green-light text-white font-semibold">
            <Plus className="mr-2 h-4 w-4" />
            Nouveau Ticket
          </Button>
        )}
      </div>

      <AnimatePresence mode="wait">
        {isCreating ? (
          <motion.div
            key="creation-form"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
          >
            <Card className="border-border/60 shadow-lg backdrop-blur-sm bg-card/50">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg flex items-center gap-2">
                    <Headphones className="h-5 w-5 text-ct-green" />
                    Ouvrir un ticket
                  </CardTitle>
                  <Button variant="ghost" size="sm" onClick={() => { setIsCreating(false); resetForm(); }}>
                    Annuler
                  </Button>
                </div>
                <CardDescription>
                  Détaillez votre problème pour une prise en charge rapide.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Catégorie</Label>
                    <Select value={category} onValueChange={(v) => setCategory(v as TicketCategory)}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Choisir une catégorie" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="technique">🛠️ Support Technique</SelectItem>
                        <SelectItem value="facturation">💳 Facturation & Paiement</SelectItem>
                        <SelectItem value="compte">👤 Gestion du Compte</SelectItem>
                        <SelectItem value="contenu">📰 Accès aux Editions</SelectItem>
                        <SelectItem value="autre">❓ Autre</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Urgence</Label>
                    <Select value={priority} onValueChange={(v) => setPriority(v as TicketPriority)}>
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Priorité" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="basse">🔵 Basse</SelectItem>
                        <SelectItem value="normale">🟢 Normale</SelectItem>
                        <SelectItem value="haute">🟠 Haute</SelectItem>
                        <SelectItem value="critique">🔴 Critique</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Sujet de la demande</Label>
                  <Input
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Ex: Impossible de télécharger l'édition du jour"
                    className="focus:ring-ct-green"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Description détaillée</Label>
                  <Textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Merci de nous donner le plus de détails possible..."
                    className="min-h-[150px] resize-none focus:ring-ct-green"
                  />
                </div>

                <Button className="w-full bg-ct-green hover:bg-ct-green-light text-white font-bold py-6 group transition-all" onClick={handleSubmit}>
                  <Send className="mr-2 h-5 w-5 group-hover:translate-x-1 group-hover:-translate-y-1 transition-transform" />
                  Envoyer ma demande
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        ) : selectedTicketId && selectedTicket ? (
          <motion.div
            key="ticket-details"
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            className="flex flex-col h-[70vh] bg-card border border-border/60 rounded-xl overflow-hidden shadow-2xl"
          >
            {/* Header Ticket View */}
            <div className="p-4 border-b border-border/40 flex items-center justify-between bg-muted/30 backdrop-blur-md sticky top-0 z-10">
              <div className="flex items-center gap-4">
                <Button variant="ghost" size="icon" onClick={() => setSelectedTicketId(null)}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    {selectedTicket.subject}
                    <Badge variant="outline" className={cn("text-[10px] uppercase font-black", getStatusColor(selectedTicket.status))}>
                      {selectedTicket.status}
                    </Badge>
                  </h3>
                  <p className="text-[10px] text-muted-foreground uppercase tracking-widest font-medium">
                    {selectedTicket.reference} • CRÉÉ LE {selectedTicket.date}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <Badge className={cn("text-[10px] border-none", getPriorityColor(selectedTicket.priority))}>
                  <Flag className="mr-1 h-3 w-3" />
                  {selectedTicket.priority}
                </Badge>
                <Badge className={cn("text-[10px] border-none", getCategorySupportColor(selectedTicket.category))}>
                  <Tag className="mr-1 h-3 w-3" />
                  {selectedTicket.category}
                </Badge>
              </div>
            </div>

            {/* Conversation Area */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-[radial-gradient(circle_at_top_right,rgba(0,0,0,0.02),transparent)]">
              {conversation.map((msg, i) => (
                <div key={`msg-${i}`} className={cn("flex flex-col max-w-[80%]", msg.sender === "user" ? "ml-auto items-end" : "mr-auto items-start")}>
                  <div className={cn(
                    "rounded-2xl px-4 py-3 text-sm shadow-sm",
                    msg.sender === "user"
                      ? "bg-ct-green text-white rounded-br-none"
                      : "bg-secondary/80 text-foreground rounded-bl-none border border-border/20"
                  )}>
                    <div className="flex items-center gap-2 mb-1.5 opacity-80 text-[10px] font-bold uppercase tracking-wider">
                      {msg.sender === "user" ? <User className="size-3" /> : <ShieldCheck className="size-3" />}
                      {msg.sender === "user" ? "Vous" : "Support Cameroon Tribune"}
                    </div>
                    <p className="whitespace-pre-line leading-relaxed">{msg.text}</p>
                  </div>
                  <span className="mt-1.5 text-[10px] text-muted-foreground font-medium">{msg.date}</span>
                </div>
              ))}
            </div>

            {/* Input Area */}
            {selectedTicket.status !== "résolu" ? (
              <div className="p-4 bg-muted/20 border-t border-border/40">
                <div className="flex gap-2">
                  <Textarea
                    placeholder="Répondre..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    className="min-h-[44px] h-11 py-2.5 resize-none bg-background border-border/60 focus:ring-ct-green/30"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        handleReply();
                      }
                    }}
                  />
                  <Button onClick={handleReply} size="icon" className="h-11 w-11 shrink-0 bg-ct-green hover:bg-ct-green-light text-white shadow-md">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            ) : (
              <div className="p-4 text-center bg-emerald-50/50 border-t border-emerald-100 italic text-xs text-emerald-700">
                Ce ticket a été marqué comme résolu. Si vous avez d'autres questions, merci d'ouvrir un nouveau ticket.
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="ticket-list"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="grid grid-cols-1 gap-4"
          >
            {currentSupportTickets.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 bg-card/30 border-2 border-dashed border-border/40 rounded-3xl text-center">
                <div className="h-20 w-20 rounded-full bg-ct-green/5 flex items-center justify-center mb-4">
                  <MessageSquare className="h-10 w-10 text-ct-green/40" />
                </div>
                <h3 className="text-xl font-bold text-foreground">Aucun ticket pour le moment</h3>
                <p className="text-muted-foreground mt-1 max-w-sm">Vous n'avez ouvert aucune demande d'assistance. Cliquez sur "Nouveau Ticket" pour commencer.</p>
                <Button onClick={() => setIsCreating(true)} variant="outline" className="mt-6 border-ct-green text-ct-green hover:bg-ct-green hover:text-white transition-all">
                  Ouvrir mon premier ticket
                </Button>
              </div>
            ) : (
              currentSupportTickets.map((ticket, idx) => (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.05 }}
                  onClick={() => setSelectedTicketId(ticket.id)}
                  className="group cursor-pointer"
                >
                  <Card className="border-border/60 hover:border-ct-green/40 hover:shadow-xl transition-all duration-300 relative overflow-hidden bg-card/60 backdrop-blur-sm group-hover:bg-card">
                    <div className={cn("absolute left-0 top-0 bottom-0 w-1",
                      ticket.status === "résolu" ? "bg-emerald-500" : ticket.status === "en_cours" ? "bg-blue-500" : "bg-amber-500"
                    )} />
                    <CardContent className="p-5 flex items-start gap-5">
                      <div className={cn("h-12 w-12 shrink-0 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110",
                        ticket.status === "résolu" ? "bg-emerald-50 text-emerald-600" : "bg-muted text-muted-foreground"
                      )}>
                        {ticket.status === "résolu" ? <CheckCircle2 className="h-6 w-6" /> : <Clock className="h-6 w-6" />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <h4 className="font-bold text-foreground truncate">{ticket.subject}</h4>
                          <Badge variant="outline" className={cn("text-[9px] font-black tracking-tighter", getStatusColor(ticket.status))}>
                            {ticket.status.toUpperCase()}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground font-medium">
                          <span className="flex items-center gap-1">
                            <ShieldCheck className="h-3 w-3" />
                            {ticket.reference}
                          </span>
                          <span>• {ticket.date}</span>
                          <span className="flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-muted/50">
                            <Tag className="h-3 w-3" />
                            {ticket.category}
                          </span>
                        </div>
                        <p className="mt-3 text-sm text-foreground/70 line-clamp-1 italic">
                          "{ticket.message}"
                        </p>
                      </div>
                      <div className="hidden sm:flex flex-col items-end gap-2 shrink-0">
                        <Badge className={cn("text-[9px] h-5 border-none", getPriorityColor(ticket.priority))}>
                          {ticket.priority.toUpperCase()}
                        </Badge>
                        {ticket.response && (
                          <div className="flex items-center gap-1 text-[10px] font-bold text-ct-green bg-ct-green/10 px-2 py-0.5 rounded-full">
                            <MessageSquare className="h-3 w-3" />
                            RÉPONSE DISPONIBLE
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              ))
            )}
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-10 border-t border-border/40">
        {[
          { icon: <ShieldCheck className="h-6 w-6 text-indigo-500" />, title: "Sécurité Garantie", desc: "Vos échanges sont cryptés et sécurisés." },
          { icon: <Clock className="h-6 w-6 text-emerald-500" />, title: "Réponse Rapide", desc: "Délai moyen de réponse inférieur à 24h." },
          { icon: <AlertCircle className="h-6 w-6 text-amber-500" />, title: "Support Prioritaire", desc: "Les abonnés Premium sont prioritaires." }
        ].map((item, i) => (
          <div key={i} className="flex gap-4 p-4 rounded-2xl bg-muted/10">
            <div className="h-12 w-12 shrink-0 rounded-xl bg-background flex items-center justify-center shadow-sm">
              {item.icon}
            </div>
            <div>
              <h4 className="text-sm font-bold text-foreground">{item.title}</h4>
              <p className="text-xs text-muted-foreground leading-relaxed">{item.desc}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
