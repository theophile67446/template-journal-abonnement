import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Clock3, Headphones, Search } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useApp } from "@/contexts/AppContext";
import { formatDateTime, prependActivityLog, type TicketStatus } from "@/lib/data";

const STATUS_ORDER: TicketStatus[] = ["ouvert", "en_cours", "résolu"];

export default function AdminSupport() {
  const { supportTickets, subscribers, currentAdmin, setData } = useApp();
  const [search, setSearch] = useState("");

  const filteredTickets = useMemo(
    () =>
      supportTickets.filter((ticket) => {
        const subscriber = subscribers.find((entry) => entry.id === ticket.subscriberId);
        const haystack = [ticket.subject, ticket.message, subscriber?.name, ticket.id]
          .join(" ")
          .toLowerCase();
        return haystack.includes(search.toLowerCase());
      }),
    [search, subscribers, supportTickets]
  );

  const openCount = supportTickets.filter((ticket) => ticket.status === "ouvert").length;
  const inProgressCount = supportTickets.filter((ticket) => ticket.status === "en_cours").length;
  const resolvedCount = supportTickets.filter((ticket) => ticket.status === "résolu").length;

  function moveTicket(ticketId: string) {
    const ticket = supportTickets.find((entry) => entry.id === ticketId);
    if (!ticket) {
      return;
    }

    const currentIndex = STATUS_ORDER.indexOf(ticket.status);
    const nextStatus = STATUS_ORDER[Math.min(currentIndex + 1, STATUS_ORDER.length - 1)];
    if (nextStatus === ticket.status) {
      toast.info("Ce ticket est deja resolu.");
      return;
    }

    setData((previous) => ({
      ...previous,
      supportTickets: previous.supportTickets.map((entry) =>
        entry.id === ticketId
          ? { ...entry, status: nextStatus, updatedAt: formatDateTime(new Date()) }
          : entry
      ),
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `Admin (${currentAdmin?.role || "Support"})`,
        action: "Mise a jour ticket support",
        target: `${ticket.id} -> ${nextStatus}`,
        date: formatDateTime(new Date()),
        ip: "154.72.168.15",
      }),
    }));

    toast.success(`Le ticket ${ticket.id} passe a l'etat ${nextStatus}.`);
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {[
          { label: "Tickets ouverts", value: openCount, tone: "bg-amber-50 text-amber-700" },
          { label: "En cours", value: inProgressCount, tone: "bg-blue-50 text-blue-700" },
          { label: "Resolus", value: resolvedCount, tone: "bg-emerald-50 text-emerald-700" },
        ].map((card, index) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="border-border/60">
              <CardContent className="p-5">
                <div className={`mb-3 inline-flex rounded-xl px-3 py-2 text-xs font-semibold ${card.tone}`}>
                  {card.label}
                </div>
                <div className="text-3xl font-bold text-foreground">{card.value}</div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <Card className="border-border/60">
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h3 className="flex items-center gap-2 text-base font-bold text-foreground">
                <Headphones className="h-4 w-4 text-ct-green" />
                File de support
              </h3>
              <p className="text-sm text-muted-foreground">
                Prioriser les comptes bloques, les demandes liees aux PDF et les renouvellements sensibles.
              </p>
            </div>
            <div className="relative w-full sm:max-w-sm">
              <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un ticket ou un abonne..."
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredTickets.map((ticket, index) => {
              const subscriber = subscribers.find((entry) => entry.id === ticket.subscriberId);
              const statusTone =
                ticket.status === "résolu"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                  : ticket.status === "en_cours"
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : "border-amber-200 bg-amber-50 text-amber-700";

              return (
                <motion.div
                  key={ticket.id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 + index * 0.04 }}
                >
                  <Card className="border-border/60">
                    <CardContent className="flex flex-col gap-4 p-5 lg:flex-row lg:items-center">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-ct-green/5 text-ct-green">
                        {ticket.status === "résolu" ? (
                          <CheckCircle2 className="h-5 w-5" />
                        ) : (
                          <Clock3 className="h-5 w-5" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="mb-1 flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-foreground">{ticket.subject}</span>
                          <span className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${statusTone}`}>
                            {ticket.status}
                          </span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {ticket.id} • {subscriber?.name || "Abonne inconnu"} • MAJ {ticket.updatedAt}
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">{ticket.message}</p>
                      </div>
                      <div className="flex gap-2 lg:flex-col lg:items-end">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => moveTicket(ticket.id)}
                          disabled={ticket.status === "résolu"}
                        >
                          {ticket.status === "ouvert" ? "Prendre en charge" : ticket.status === "en_cours" ? "Marquer resolu" : "Resolue"}
                        </Button>
                        <Button
                          size="sm"
                          className="bg-ct-green text-white hover:bg-ct-green-light"
                          onClick={() => toast.info(`Reponse rapide au ticket ${ticket.id} a connecter cote backend.`)}
                        >
                          Repondre
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}

            {filteredTickets.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted-foreground">
                Aucun ticket ne correspond a votre recherche.
              </div>
            ) : null}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
