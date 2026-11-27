import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  BarChart3,
  Eye,
  Mail,
  Plus,
  Send,
  Users,
  Target,
  MousePointer2,
  X,
  CheckCircle2,
  Clock,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/contexts/AppContext";
import {
  formatDateTime,
  formatFrDate,
  getAudienceLabel,
  getAudienceRecipients,
  getNextNumericId,
  prependActivityLog,
  type AudienceFilter,
} from "@/lib/data";

const AUDIENCES: AudienceFilter[] = ["all", "active", "expired", "personal", "institutional"];

export default function AdminCampaigns() {
  const { campaigns, subscribers, currentAdmin, setData } = useApp();
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [content, setContent] = useState("");
  const [audience, setAudience] = useState<AudienceFilter>("all");

  const recipients = useMemo(() => getAudienceRecipients(subscribers, audience), [audience, subscribers]);

  const globalStats = useMemo(() => {
    const sent = campaigns.filter(c => c.status === "envoyée");
    const totalRecipients = sent.reduce((sum, c) => sum + c.recipients, 0);
    const totalOpened = sent.reduce((sum, c) => sum + c.opened, 0);
    const totalClicked = sent.reduce((sum, c) => sum + c.clicked, 0);

    return {
      totalSent: sent.length,
      avgOpenRate: totalRecipients ? Math.round((totalOpened / totalRecipients) * 100) : 0,
      avgClickRate: totalRecipients ? Math.round((totalClicked / totalRecipients) * 100) : 0,
      totalReach: totalRecipients
    };
  }, [campaigns]);

  function createCampaign(status: "brouillon" | "envoyée") {
    if (!name.trim() || !subject.trim() || !content.trim()) {
      toast.error("Merci de renseigner le nom, l'objet et le contenu.");
      return;
    }

    setData((previous) => ({
      ...previous,
      campaigns: [
        {
          id: getNextNumericId(previous.campaigns),
          name: name.trim(),
          subject: subject.trim(),
          content: content.trim(),
          audience,
          status,
          date: status === "envoyée" ? formatFrDate(new Date()) : "-",
          recipients: status === "envoyée" ? recipients.length : 0,
          opened: status === "envoyée" ? Math.round(recipients.length * 0.63) : 0,
          clicked: status === "envoyée" ? Math.round(recipients.length * 0.19) : 0,
        },
        ...previous.campaigns,
      ],
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `Admin (${currentAdmin?.role || "Marketing"})`,
        action: status === "envoyée" ? "Envoi campagne" : "Creation campagne",
        target: name.trim(),
        date: formatDateTime(new Date()),
        ip: "154.72.168.18",
      }),
    }));

    setName("");
    setSubject("");
    setContent("");
    setAudience("all");
    setShowForm(false);
    toast.success(status === "envoyée" ? "La campagne a ete envoyee." : "Le brouillon a ete enregistre.");
  }

  function sendDraft(campaignId: number) {
    const campaign = campaigns.find((entry) => entry.id === campaignId);
    if (!campaign || campaign.status === "envoyée") {
      return;
    }

    const targetedRecipients = getAudienceRecipients(subscribers, campaign.audience);
    setData((previous) => ({
      ...previous,
      campaigns: previous.campaigns.map((entry) =>
        entry.id === campaignId
          ? {
              ...entry,
              status: "envoyée",
              date: formatFrDate(new Date()),
              recipients: targetedRecipients.length,
              opened: Math.round(targetedRecipients.length * 0.63),
              clicked: Math.round(targetedRecipients.length * 0.19),
            }
          : entry
      ),
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `Admin (${currentAdmin?.role || "Marketing"})`,
        action: "Envoi campagne",
        target: campaign.name,
        date: formatDateTime(new Date()),
        ip: "154.72.168.18",
      }),
    }));
    toast.success("Le brouillon a ete envoye.");
  }

  return (
    <div className="space-y-7">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Total envoyées", value: globalStats.totalSent, icon: Send, color: "bg-blue-50 text-blue-600" },
          { label: "Portée globale", value: globalStats.totalReach, icon: Users, color: "bg-emerald-50 text-emerald-600" },
          { label: "Tx Ouverture moy.", value: `${globalStats.avgOpenRate}%`, icon: Eye, color: "bg-amber-50 text-amber-600" },
          { label: "Tx Clic moy.", value: `${globalStats.avgClickRate}%`, icon: MousePointer2, color: "bg-violet-50 text-violet-600" },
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

      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-foreground">Historique des campagnes</h2>
        <Button
          className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light"
          onClick={() => setShowForm((value) => !value)}
        >
          {showForm ? <X className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {showForm ? "Annuler" : "Nouvelle campagne"}
        </Button>
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden"
          >
            <Card className="border-border/60 bg-secondary/20 mb-7">
              <CardContent className="space-y-6 p-6">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Nom interne</Label>
                    <Input
                      placeholder="Ex: Newsletter Avril 2026"
                      value={name}
                      onChange={(event) => setName(event.target.value)}
                      className="bg-white"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Objet de l'e-mail</Label>
                    <Input
                      placeholder="L'objet qui sera vu par les abonnés"
                      value={subject}
                      onChange={(event) => setSubject(event.target.value)}
                      className="bg-white"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Contenu du message</Label>
                  <Textarea
                    placeholder="Saisissez le texte de votre campagne ici..."
                    value={content}
                    onChange={(event) => setContent(event.target.value)}
                    className="min-h-40 resize-none bg-white"
                  />
                </div>

                <div className="space-y-3">
                  <Label className="text-xs font-bold uppercase tracking-wider text-muted-foreground/80">Segment d'audience</Label>
                  <div className="flex flex-wrap gap-2">
                    {AUDIENCES.map((option) => (
                      <button
                        key={option}
                        onClick={() => setAudience(option)}
                        className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 border ${
                          audience === option
                            ? "bg-ct-green text-white shadow-md shadow-ct-green/20 border-transparent"
                            : "bg-white text-muted-foreground border-border/60 hover:bg-white/80"
                        }`}
                      >
                        {getAudienceLabel(option)}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-ct-gold/20 bg-ct-gold/5 px-4 py-3 text-xs text-muted-foreground">
                    <Target className="h-4 w-4 text-ct-gold" />
                    <span>Cette campagne atteindra <span className="font-bold text-foreground">{recipients.length}</span> abonnés correspondant à ce segment.</span>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <Button variant="ghost" className="text-muted-foreground" onClick={() => setShowForm(false)}>
                    Abandonner
                  </Button>
                  <Button variant="outline" className="border-ct-green/30 text-ct-green hover:bg-ct-green/5" onClick={() => createCampaign("brouillon")}>
                    Sauvegarder brouillon
                  </Button>
                  <Button className="gap-2 bg-ct-green px-6 font-bold text-white hover:bg-ct-green-light shadow-md shadow-ct-green/20" onClick={() => createCampaign("envoyée")}>
                    <Send className="h-4 w-4" />
                    Lancer la campagne
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {campaigns.map((campaign, index) => (
          <motion.div
            key={campaign.id}
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.05 }}
          >
            <Card className="border-border/60 group hover:border-ct-green/30 transition-all duration-300">
              <CardContent className="p-6">
                <div className="flex flex-col gap-6 lg:flex-row lg:items-center">
                  <div className="flex shrink-0 items-center gap-4 lg:w-[22%]">
                    <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
                      campaign.status === "envoyée" ? "bg-ct-green/10 text-ct-green" : "bg-muted text-muted-foreground"
                    }`}>
                      {campaign.status === "envoyée" ? <CheckCircle2 className="h-5 w-5" /> : <Clock className="h-5 w-5" />}
                    </div>
                    <div className="min-w-0">
                      <div className="truncate text-sm font-bold text-foreground">{campaign.name}</div>
                      <div className="truncate text-[10px] text-muted-foreground uppercase font-bold tracking-widest mt-1">
                        {getAudienceLabel(campaign.audience)}
                      </div>
                    </div>
                  </div>

                  <div className="flex-1 lg:border-x lg:border-border/40 lg:px-6">
                    <div className="text-sm font-medium text-foreground line-clamp-1">{campaign.subject}</div>
                    <div className="mt-1 text-xs text-muted-foreground flex items-center gap-1.5 font-medium">
                      {campaign.status === "envoyée" ? (
                        <>Envoyée le {campaign.date}</>
                      ) : (
                        <span className="flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          Brouillon non envoyé
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-6 lg:w-[35%] lg:px-4">
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">Audience</div>
                      <div className="text-sm font-bold text-foreground">{campaign.recipients}</div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest">Ouverture</div>
                      <div className="text-sm font-bold text-foreground">
                        {campaign.opened}
                        <span className="ml-1 text-[10px] text-muted-foreground font-medium">
                          ({campaign.recipients ? Math.round((campaign.opened / campaign.recipients) * 100) : 0}%)
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold text-blue-600 uppercase tracking-widest">Clic</div>
                      <div className="text-sm font-bold text-foreground">
                        {campaign.clicked}
                        <span className="ml-1 text-[10px] text-muted-foreground font-medium">
                          ({campaign.recipients ? Math.round((campaign.clicked / campaign.recipients) * 100) : 0}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-1 shrink-0">
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-9 w-9 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                      title="Lire le contenu"
                      onClick={() => toast.info(campaign.content, { duration: 6000 })}
                    >
                      <Eye className="h-4 w-4" />
                    </Button>
                    {campaign.status === "envoyée" ? (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-full text-muted-foreground hover:bg-secondary hover:text-foreground"
                        title="Détails complets"
                        onClick={() => toast.success(`Rapport analytique chargé pour : ${campaign.name}`)}
                      >
                        <BarChart3 className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-9 w-9 rounded-full text-ct-green hover:bg-ct-green/10"
                        title="Finaliser l'envoi"
                        onClick={() => sendDraft(campaign.id)}
                      >
                        <Send className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
