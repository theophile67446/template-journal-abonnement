import { useState } from "react";
import { motion } from "framer-motion";
import { CheckCircle2, Clock, Headphones, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/contexts/AppContext";
import { formatDateTime, formatFrDate, getNextTicketId, prependActivityLog } from "@/lib/data";

export default function UserSupport() {
  const { currentSubscriber, currentSupportTickets, setData } = useApp();
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  function handleSubmit() {
    if (!currentSubscriber) {
      return;
    }
    if (!subject.trim() || !message.trim()) {
      toast.error("Merci de renseigner un sujet et un message.");
      return;
    }

    const ticketId = getNextTicketId(currentSupportTickets);
    setData((previous) => ({
      ...previous,
      supportTickets: [
        {
          id: ticketId,
          subscriberId: currentSubscriber.id,
          subject: subject.trim(),
          message: message.trim(),
          status: "ouvert",
          date: formatFrDate(new Date()),
          updatedAt: formatDateTime(new Date()),
        },
        ...previous.supportTickets,
      ],
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `${currentSubscriber.name} (Abonne)`,
        action: "Creation ticket support",
        target: subject.trim(),
        date: formatDateTime(new Date()),
        ip: "154.72.xxx.xxx",
      }),
    }));
    setSubject("");
    setMessage("");
    toast.success("Votre demande a ete transmise au support.");
  }

  return (
    <div className="max-w-3xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-border/60">
          <CardContent className="p-6">
            <h3 className="mb-4 flex items-center gap-2 text-base font-bold text-foreground">
              <Headphones className="h-5 w-5 text-ct-green" />
              Nouvelle demande d'assistance
            </h3>
            <div className="space-y-4">
              <div>
                <Label className="text-sm font-medium">Sujet</Label>
                <Input
                  value={subject}
                  onChange={(event) => setSubject(event.target.value)}
                  placeholder="Decrivez brievement votre probleme"
                  className="mt-1.5 h-10"
                />
              </div>
              <div>
                <Label className="text-sm font-medium">Message</Label>
                <Textarea
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  placeholder="Detaillez votre demande..."
                  className="mt-1.5 min-h-28 resize-none"
                />
              </div>
              <Button className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light" onClick={handleSubmit}>
                <Send className="h-4 w-4" />
                Envoyer
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <div>
        <h3 className="mb-4 text-base font-bold text-foreground">Mes demandes</h3>
        <div className="space-y-3">
          {currentSupportTickets.map((ticket, index) => (
            <motion.div
              key={ticket.id}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.05 }}
            >
              <Card className="border-border/60">
                <CardContent className="flex items-center gap-4 p-4">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      ticket.status === "résolu"
                        ? "bg-emerald-50 text-emerald-600"
                        : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    {ticket.status === "résolu" ? (
                      <CheckCircle2 className="h-4 w-4" />
                    ) : (
                      <Clock className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold text-foreground">{ticket.subject}</div>
                    <div className="text-xs text-muted-foreground">
                      {ticket.id} • {ticket.date}
                    </div>
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{ticket.message}</p>
                  </div>
                  <span
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-bold ${
                      ticket.status === "résolu"
                        ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                        : ticket.status === "en_cours"
                          ? "border-blue-200 bg-blue-50 text-blue-700"
                          : "border-amber-200 bg-amber-50 text-amber-700"
                    }`}
                  >
                    {ticket.status}
                  </span>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}
