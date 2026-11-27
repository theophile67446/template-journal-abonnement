import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Eye, FileUp, Mail, Pencil, Search, UserPlus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import {
  addMonthsToDate,
  formatDateTime,
  formatFrDate,
  getCategoryColor,
  getCategoryLabel,
  getInitials,
  getNextInvoiceId,
  getNextNumericId,
  getStatusColor,
  prependActivityLog,
  type SubscriberStatus,
} from "@/lib/data";

type SubscriberForm = {
  id: number;
  name: string;
  email: string;
  phone: string;
  category: string;
  status: SubscriberStatus;
  offerId: number;
};

const EMPTY_FORM: SubscriberForm = {
  id: 0,
  name: "",
  email: "",
  phone: "",
  category: "personnel",
  status: "actif",
  offerId: 2,
};

export default function AdminSubscribers() {
  const { subscribers, subscriptions, offers, currentAdmin, setData } = useApp();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [form, setForm] = useState<SubscriberForm>(EMPTY_FORM);
  const [showForm, setShowForm] = useState(false);
  const importPreview = {
    source: "abonnes-avril-2026.xlsx",
    rows: 148,
    valid: 141,
    duplicates: 5,
    errors: 2,
  };

  const filtered = useMemo(
    () =>
      subscribers.filter((subscriber) => {
        const matchesSearch =
          subscriber.name.toLowerCase().includes(search.toLowerCase()) ||
          subscriber.email.toLowerCase().includes(search.toLowerCase());
        const matchesStatus = statusFilter === "all" || subscriber.status === statusFilter;
        return matchesSearch && matchesStatus;
      }),
    [search, statusFilter, subscribers]
  );

  function saveSubscriber() {
    if (!form.name.trim() || !form.email.trim() || !form.phone.trim()) {
      toast.error("Le nom, l'e-mail et le telephone sont obligatoires.");
      return;
    }

    const emailAlreadyUsed = subscribers.some(
      (subscriber) =>
        subscriber.id !== form.id &&
        subscriber.email.toLowerCase() === form.email.trim().toLowerCase()
    );
    if (emailAlreadyUsed) {
      toast.error("Cette adresse e-mail est deja utilisee.");
      return;
    }

    const offer = offers.find((entry) => entry.id === form.offerId);
    if (!offer) {
      toast.error("Selectionnez une offre valide.");
      return;
    }

    const startDate = formatFrDate(new Date());
    const endDate = addMonthsToDate(startDate, offer.durationMonths);
    const subscriptionStatus: "actif" | "suspendu" =
      form.status === "suspendu" ? "suspendu" : "actif";

    setData((previous) => {
      const subscriberId = form.id || getNextNumericId(previous.subscribers);
      const nextSubscriber = {
        id: subscriberId,
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        category: form.category,
        status: form.status,
        subscription: offer.duration,
        expiry: endDate,
        createdAt: previous.subscribers.find((subscriber) => subscriber.id === subscriberId)?.createdAt || startDate,
        lastAccess: previous.subscribers.find((subscriber) => subscriber.id === subscriberId)?.lastAccess || formatDateTime(new Date()),
        password: previous.subscribers.find((subscriber) => subscriber.id === subscriberId)?.password || "Temp1234!",
      };

      const nextSubscriptions = form.id
        ? previous.subscriptions.map((subscription) =>
          subscription.subscriberId === subscriberId
            ? {
              ...subscription,
              subscriberName: nextSubscriber.name,
              offerId: offer.id,
              offer: offer.duration,
              amount: offer.price,
              endDate,
              status: subscriptionStatus,
            }
            : subscription
        )
        : [
          {
            id: getNextNumericId(previous.subscriptions),
            subscriberId,
            subscriberName: nextSubscriber.name,
            offerId: offer.id,
            offer: offer.duration,
            startDate,
            endDate,
            status: subscriptionStatus,
            amount: offer.price,
            paymentMethod: "Virement",
          },
          ...previous.subscriptions,
        ];

      return {
        ...previous,
        subscribers: form.id
          ? previous.subscribers.map((subscriber) =>
            subscriber.id === subscriberId ? nextSubscriber : subscriber
          )
          : [...previous.subscribers, nextSubscriber],
        subscriptions: nextSubscriptions,
        invoices: form.id
          ? previous.invoices
          : [
            {
              id: getNextInvoiceId(previous.invoices),
              subscriberId,
              subscriptionId: nextSubscriptions[0].id,
              date: startDate,
              period: `${startDate} - ${endDate}`,
              amount: offer.price,
              status: "Payée",
            },
            ...previous.invoices,
          ],
        activityLogs: prependActivityLog(previous.activityLogs, {
          actor: `Admin (${currentAdmin?.role || "Support"})`,
          action: form.id ? "Mise a jour abonne" : "Creation abonne",
          target: nextSubscriber.email,
          date: formatDateTime(new Date()),
          ip: "154.72.168.15",
        }),
      };
    });

    setForm(EMPTY_FORM);
    setShowForm(false);
    toast.success(form.id ? "Abonne mis a jour." : "Nouvel abonne cree.");
  }

  return (
    <div className="space-y-5">
      <Card className="border-border/60 bg-secondary/20">
        <CardContent className="p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <div className="mb-2 flex items-center gap-2 text-sm font-bold text-foreground">
                <FileUp className="h-4 w-4 text-ct-green" />
                Assistant d'import abonnés
              </div>
              <p className="text-sm text-muted-foreground">
                La maquette prevoit un parcours avec previsualisation, detection des doublons, rapport d'erreurs et validation finale avant insertion.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" onClick={() => toast.info("Le mapping des colonnes sera branche cote integration.")}>Mapper les colonnes</Button>
              <Button className="bg-ct-green text-white hover:bg-ct-green-light" onClick={() => toast.success("Simulation de validation d'import terminee.")}>Valider l'import</Button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-4">
            {[
              { label: "Fichier detecte", value: importPreview.source },
              { label: "Lignes analysees", value: String(importPreview.rows) },
              { label: "Lignes valides", value: String(importPreview.valid) },
              { label: "Doublons / erreurs", value: `${importPreview.duplicates} / ${importPreview.errors}` },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl border border-border bg-white p-4">
                <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{item.label}</div>
                <div className="mt-2 text-sm font-semibold text-foreground">{item.value}</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div className="flex flex-col justify-between gap-3 sm:flex-row">
        <div className="flex flex-1 gap-3">
          <div className="relative max-w-md flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher un abonne..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className="h-10 bg-white pl-10"
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {["all", "actif", "expiré", "suspendu"].map((status) => (
              <Button
                key={status}
                variant={statusFilter === status ? "default" : "outline"}
                size="sm"
                className={statusFilter === status ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                onClick={() => setStatusFilter(status)}
              >
                {status === "all" ? "Tous" : status}
              </Button>
            ))}
          </div>
        </div>
        <Button
          className="gap-2 bg-ct-green font-semibold text-white hover:bg-ct-green-light"
          onClick={() => {
            setForm(EMPTY_FORM);
            setShowForm((value) => !value);
          }}
        >
          <UserPlus className="h-4 w-4" />
          Nouvel abonne
        </Button>
      </div>

      {showForm && (
        <Card className="border-border/60">
          <CardContent className="space-y-4 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label>Nom complet</Label>
                <Input value={form.name} onChange={(event) => setForm((value) => ({ ...value, name: event.target.value }))} className="mt-1.5" />
              </div>
              <div>
                <Label>Email</Label>
                <Input value={form.email} onChange={(event) => setForm((value) => ({ ...value, email: event.target.value }))} className="mt-1.5" />
              </div>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <Label>Telephone</Label>
                <Input value={form.phone} onChange={(event) => setForm((value) => ({ ...value, phone: event.target.value }))} className="mt-1.5" />
              </div>
              <div>
                <Label>Categorie</Label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {["personnel", "institution", "entreprise", "diaspora"].map((category) => (
                    <Button
                      key={category}
                      variant={form.category === category ? "default" : "outline"}
                      size="sm"
                      onClick={() => setForm((value) => ({ ...value, category }))}
                    >
                      {category}
                    </Button>
                  ))}
                </div>
              </div>
              <div>
                <Label>Statut</Label>
                <div className="mt-1.5 flex flex-wrap gap-2">
                  {["actif", "expiré", "suspendu"].map((status) => (
                    <Button
                      key={status}
                      variant={form.status === status ? "default" : "outline"}
                      size="sm"
                      onClick={() =>
                        setForm((value) => ({
                          ...value,
                          status: status as SubscriberStatus,
                        }))
                      }
                    >
                      {status}
                    </Button>
                  ))}
                </div>
              </div>
            </div>
            <div>
              <Label>Offre</Label>
              <div className="mt-1.5 flex flex-wrap gap-2">
                {offers.map((offer) => (
                  <Button
                    key={offer.id}
                    variant={form.offerId === offer.id ? "default" : "outline"}
                    size="sm"
                    onClick={() => setForm((value) => ({ ...value, offerId: offer.id }))}
                  >
                    {offer.name}
                  </Button>
                ))}
              </div>
            </div>
            <div className="flex gap-3">
              <Button className="bg-ct-green font-semibold text-white hover:bg-ct-green-light" onClick={saveSubscriber}>
                Enregistrer
              </Button>
              <Button
                variant="outline"
                onClick={() => {
                  setForm(EMPTY_FORM);
                  setShowForm(false);
                }}
              >
                Annuler
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="flex gap-4 text-xs text-muted-foreground">
        <span>{filtered.length} abonne(s)</span>
        <span>•</span>
        <span className="font-semibold text-emerald-600">{subscribers.filter((subscriber) => subscriber.status === "actif").length} actifs</span>
        <span className="font-semibold text-red-500">{subscribers.filter((subscriber) => subscriber.status === "expiré").length} expires</span>
        <span className="font-semibold text-amber-600">{subscribers.filter((subscriber) => subscriber.status === "suspendu").length} suspendus</span>
      </div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border/60">
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-secondary/50">
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Abonne</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Categorie</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Abonnement</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Expiration</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Statut</th>
                    <th className="px-5 py-3 text-left text-xs font-semibold text-muted-foreground">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {filtered.map((subscriber) => (
                    <tr key={subscriber.id} className="transition-colors hover:bg-secondary/30">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-ct-green/10 text-xs font-bold text-ct-green">
                            {getInitials(subscriber.name)}
                          </div>
                          <div>
                            <div className="font-semibold text-foreground">{subscriber.name}</div>
                            <div className="text-xs text-muted-foreground">{subscriber.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getCategoryColor(subscriber.category)}`}>
                          {getCategoryLabel(subscriber.category)}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-muted-foreground">{subscriber.subscription}</td>
                      <td className="px-5 py-3 text-muted-foreground">{subscriber.expiry}</td>
                      <td className="px-5 py-3">
                        <span className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${getStatusColor(subscriber.status)}`}>
                          {subscriber.status}
                        </span>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-1">
                          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-ct-green" onClick={() => toast.info(`${subscriber.name} • ${subscriber.phone}`)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-blue-600"
                            onClick={() => {
                              const offerId =
                                subscriptions.find((subscription) => subscription.subscriberId === subscriber.id)?.offerId || offers[0]?.id || 1;
                              setForm({
                                id: subscriber.id,
                                name: subscriber.name,
                                email: subscriber.email,
                                phone: subscriber.phone,
                                category: subscriber.category,
                                status: subscriber.status,
                                offerId,
                              });
                              setShowForm(true);
                            }}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-violet-600"
                            onClick={() => toast.success(`E-mail prepare pour ${subscriber.email}.`)}
                          >
                            <Mail className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
