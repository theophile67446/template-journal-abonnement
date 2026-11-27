import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Bell, Send, Users } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/contexts/AppContext";
import {
  formatDateTime,
  getAudienceLabel,
  getAudienceRecipients,
  getNextNumericId,
  prependActivityLog,
  type AudienceFilter,
} from "@/lib/data";

const AUDIENCE_OPTIONS: AudienceFilter[] = ["all", "active", "expired", "manual"];

export default function AdminNotifications() {
  const { subscribers, notificationBatches, currentAdmin, setData } = useApp();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [audience, setAudience] = useState<AudienceFilter>("all");
  const [manualSelection, setManualSelection] = useState<number[]>([]);

  const selectedRecipients = useMemo(
    () => getAudienceRecipients(subscribers, audience, manualSelection),
    [audience, manualSelection, subscribers]
  );

  function toggleManualRecipient(subscriberId: number) {
    setManualSelection((previous) =>
      previous.includes(subscriberId)
        ? previous.filter((entry) => entry !== subscriberId)
        : [...previous, subscriberId]
    );
  }

  function sendNotification() {
    if (!title.trim() || !message.trim()) {
      toast.error("Merci de renseigner un titre et un message.");
      return;
    }
    if (selectedRecipients.length === 0) {
      toast.error("Aucun destinataire ne correspond a cette selection.");
      return;
    }

    const sentAt = formatDateTime(new Date());
    setData((previous) => {
      const baseNotificationId = getNextNumericId(previous.notifications);
      return {
        ...previous,
        notifications: [
          ...selectedRecipients.map((subscriber, index) => ({
            id: baseNotificationId + index,
            subscriberId: subscriber.id,
            title: title.trim(),
            message: message.trim(),
            type: "info" as const,
            date: sentAt,
            read: false,
          })),
          ...previous.notifications,
        ],
        notificationBatches: [
          {
            id: getNextNumericId(previous.notificationBatches),
            title: title.trim(),
            message: message.trim(),
            audience,
            recipients: selectedRecipients.length,
            date: sentAt,
          },
          ...previous.notificationBatches,
        ],
        activityLogs: prependActivityLog(previous.activityLogs, {
          actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
          action: "Envoi notification",
          target: `${title.trim()} (${selectedRecipients.length} destinataires)`,
          date: sentAt,
          ip: "154.72.168.18",
        }),
      };
    });
    setTitle("");
    setMessage("");
    setAudience("all");
    setManualSelection([]);
    toast.success("La notification a ete envoyee.");
  }

  return (
    <div className="max-w-3xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-border/60">
          <CardContent className="p-6">
            <h3 className="mb-5 flex items-center gap-2 text-base font-bold text-foreground">
              <Bell className="h-5 w-5 text-ct-green" />
              Envoyer une notification
            </h3>
            <div className="space-y-4">
              <div>
                <Label>Titre</Label>
                <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Titre de la notification" className="mt-1.5 h-10" />
              </div>
              <div>
                <Label>Message</Label>
                <Textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Contenu de la notification..." className="mt-1.5 min-h-24 resize-none" />
              </div>
              <div>
                <Label>Destinataires</Label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {AUDIENCE_OPTIONS.map((option) => (
                    <Button
                      key={option}
                      variant={audience === option ? "default" : "outline"}
                      size="sm"
                      className={audience === option ? "bg-ct-green text-white hover:bg-ct-green-light" : "text-xs"}
                      onClick={() => setAudience(option)}
                    >
                      {getAudienceLabel(option)}
                    </Button>
                  ))}
                </div>
              </div>
              {audience === "manual" && (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {subscribers.slice(0, 8).map((subscriber) => (
                    <button
                      key={subscriber.id}
                      type="button"
                      onClick={() => toggleManualRecipient(subscriber.id)}
                      className={`rounded-lg border px-3 py-2 text-left text-sm transition ${
                        manualSelection.includes(subscriber.id)
                          ? "border-ct-green bg-ct-green/5"
                          : "border-border"
                      }`}
                    >
                      <div className="font-semibold text-foreground">{subscriber.name}</div>
                      <div className="text-xs text-muted-foreground">{subscriber.email}</div>
                    </button>
                  ))}
                </div>
              )}
              <div className="rounded-lg border border-border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
                {selectedRecipients.length} destinataire(s) selectionne(s)
              </div>
              <div className="flex gap-3 pt-2">
                <Button className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light" onClick={sendNotification}>
                  <Send className="h-4 w-4" />
                  Envoyer maintenant
                </Button>
                <Button
                  variant="outline"
                  onClick={() => toast.info("La programmation sera disponible lors d'une prochaine iteration.")}
                >
                  Programmer
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <Card className="border-border/60">
        <CardContent className="p-0">
          <div className="border-b border-border px-5 py-4">
            <h3 className="text-sm font-bold text-foreground">Notifications envoyees recemment</h3>
          </div>
          <div className="divide-y divide-border">
            {notificationBatches.map((batch) => (
              <div key={batch.id} className="flex items-center gap-4 px-5 py-3.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-ct-green/5">
                  <Bell className="h-4 w-4 text-ct-green" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-foreground">{batch.title}</div>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                    <Users className="h-3 w-3" />
                    {batch.recipients} destinataires • {batch.date}
                  </div>
                </div>
                <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                  {getAudienceLabel(batch.audience)}
                </span>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
