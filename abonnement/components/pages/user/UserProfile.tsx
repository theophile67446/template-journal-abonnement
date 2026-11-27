"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Building2, CheckCircle2, Circle, Info, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useApp } from "@/contexts/AppContext";
import { formatDateTime, formatFrDate, getInitials, getNextTicketId } from "@/lib/data";
import { changeForcedPasswordRequest } from "@/lib/welcome-email";

export default function UserProfile() {
  const {
    currentSubscriber,
    currentSupportTickets,
    persistEntity,
    refreshData,
    clearMustChangePasswordRequirement,
  } = useApp();
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
  });
  const [notificationChannel, setNotificationChannel] = useState<"email" | "whatsapp">("email");
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    nextPassword: "",
    confirmPassword: "",
  });
  const [editOpen, setEditOpen] = useState(false);
  const [editValues, setEditValues] = useState({ name: "", email: "", phone: "", message: "" });
  const [submitLoading, setSubmitLoading] = useState(false);

  useEffect(() => {
    if (!currentSubscriber) return;
    setProfileForm({
      name: currentSubscriber.name,
      email: currentSubscriber.email,
      phone: currentSubscriber.phone,
    });
    setNotificationChannel(
      (currentSubscriber as any).newEditionNotificationChannel === "whatsapp" ? "whatsapp" : "email"
    );
  }, [currentSubscriber]);

  if (!currentSubscriber) return null;

  const subscriber = currentSubscriber;

  function openEditDialog() {
    setEditValues({
      name: subscriber.name,
      email: subscriber.email,
      phone: subscriber.phone,
      message: "",
    });
    setEditOpen(true);
  }

  async function submitChangeRequest() {
    if (!editValues.name.trim() || !editValues.email.trim()) {
      toast.error("Le nom et l'e-mail sont obligatoires.");
      return;
    }

    const hasChange =
      editValues.name.trim() !== subscriber.name ||
      editValues.email.trim().toLowerCase() !== subscriber.email.toLowerCase() ||
      editValues.phone.trim() !== subscriber.phone;

    if (!hasChange) {
      toast.error("Aucune modification détectée.");
      return;
    }

    setSubmitLoading(true);
    try {
      const changes: string[] = [];
      if (editValues.name.trim() !== subscriber.name)
        changes.push(`Nom : « ${subscriber.name} » → « ${editValues.name.trim()} »`);
      if (editValues.email.trim().toLowerCase() !== subscriber.email.toLowerCase())
        changes.push(`E-mail : « ${subscriber.email} » → « ${editValues.email.trim().toLowerCase()} »`);
      if (editValues.phone.trim() !== subscriber.phone)
        changes.push(`Téléphone : « ${subscriber.phone} » → « ${editValues.phone.trim()} »`);

      const body =
        `Demande de modification de mes informations personnelles :\n\n` +
        changes.join("\n") +
        (editValues.message.trim() ? `\n\nCommentaire : ${editValues.message.trim()}` : "");

      const ticketRef = getNextTicketId(currentSupportTickets);
      await persistEntity("supportTickets", "create", {
        reference: ticketRef,
        subscriberId: subscriber.id,
        subject: "Modification des informations du compte",
        message: body,
        status: "ouvert",
        date: formatFrDate(new Date()),
        updatedAt: formatDateTime(new Date()),
      });

      await persistEntity("activityLogs", "create", {
        actor: `${subscriber.name} (Abonné)`,
        action: "Demande de modification de profil",
        target: subscriber.email,
        date: formatDateTime(new Date()),
        ip: "154.72.xxx.xxx",
      });

      await refreshData();
      setEditOpen(false);
      toast.success("Votre demande a été transmise au support. Nous traiterons vos modifications dans les meilleurs délais.");
    } catch (error) {
      console.error("[submitChangeRequest]", error);
      toast.error("Erreur lors de l'envoi de la demande.");
    } finally {
      setSubmitLoading(false);
    }
  }

  async function savePassword() {
    if (
      !passwordForm.currentPassword.trim() ||
      !passwordForm.nextPassword.trim() ||
      !passwordForm.confirmPassword.trim()
    ) {
      toast.error("Merci de renseigner les trois champs de mot de passe.");
      return;
    }

    if (passwordForm.nextPassword !== passwordForm.confirmPassword) {
      toast.error("La confirmation du nouveau mot de passe ne correspond pas.");
      return;
    }

    try {
      await changeForcedPasswordRequest({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.nextPassword,
      });

      clearMustChangePasswordRequirement();
      await fetch("/api/auth/session", { method: "PATCH" }).catch(() => null);

      await persistEntity("activityLogs", "create", {
        actor: `${subscriber.name} (Abonné)`,
        action: "Changement mot de passe",
        target: subscriber.email,
        date: formatDateTime(new Date()),
        ip: "154.72.xxx.xxx",
      });

      await refreshData();
      setPasswordForm({ currentPassword: "", nextPassword: "", confirmPassword: "" });
      toast.success("Votre mot de passe a été modifié.");
    } catch (error) {
      console.error("[savePassword]", error);
      toast.error("Erreur lors du changement de mot de passe.");
    }
  }

  async function saveNotificationChannel() {
    try {
      await persistEntity("subscribers", "update", {
        newEditionNotificationChannel: notificationChannel,
      }, subscriber.id);
      await refreshData();
      toast.success("Préférence de notification enregistrée.");
    } catch {
      toast.error("Erreur lors de l'enregistrement.");
    }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="overflow-hidden border-border/60">
          <div className="relative h-28 bg-gradient-to-r from-ct-green to-ct-green-light">
            <div className="absolute bottom-0 left-7 flex h-20 w-20 translate-y-1/2 items-center justify-center rounded-full border-4 border-white bg-white text-2xl font-bold text-ct-green shadow-lg">
              {getInitials(profileForm.name)}
            </div>
          </div>
          <CardContent className="px-7 pb-6 pt-14">
            <div className="text-xl font-bold text-foreground">{profileForm.name}</div>
            <div className="mt-1 text-sm text-muted-foreground">
              {profileForm.email} • {profileForm.phone}
            </div>
            <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
              <span>Membre depuis {currentSubscriber.createdAt}</span>
              <span>•</span>
              <span>Dernier accès {subscriber.lastAccess}</span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Informations personnelles (lecture seule) ── */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="border-border/60">
          <CardContent className="p-7">
            <div className="mb-5 flex items-center justify-between">
              <h3 className="text-base font-bold text-foreground">Informations personnelles</h3>
              <Button size="sm" variant="outline" className="gap-1.5" onClick={openEditDialog}>
                <Pencil className="h-3.5 w-3.5" />
                Demander une modification
              </Button>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {[
                { label: "Nom complet", value: subscriber.name },
                { label: "Adresse e-mail", value: subscriber.email },
                { label: "Téléphone", value: subscriber.phone || "—" },
                { label: "Entreprise", value: subscriber.company || "—" },
              ].map(({ label, value }) => (
                <div key={label} className="rounded-lg border border-border bg-secondary/30 px-4 py-3">
                  <div className="text-xs font-medium text-muted-foreground">{label}</div>
                  <div className="mt-1 text-sm font-semibold text-foreground">{value}</div>
                </div>
              ))}
            </div>

            <div className="mt-4 flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Pour modifier vos informations, cliquez sur <strong>Demander une modification</strong>.
                Votre demande sera traitée par notre équipe support.
              </span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Préférence de notification ── */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}>
        <Card className="border-border/60">
          <CardContent className="p-7">
            <h3 className="mb-2 text-base font-bold text-foreground">Canal de notification</h3>
            <p className="text-sm text-muted-foreground">
              Choisissez comment recevoir les alertes de nouvelles éditions de Cameroon Tribune.
            </p>
            <div className="mt-4 flex gap-3">
              <Button
                variant={notificationChannel === "email" ? "default" : "outline"}
                size="sm"
                className={notificationChannel === "email" ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                onClick={() => setNotificationChannel("email")}
              >
                {notificationChannel === "email" ? (
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                ) : (
                  <Circle className="w-4 h-4 mr-1.5" />
                )}
                Email
              </Button>
              <Button
                variant={notificationChannel === "whatsapp" ? "default" : "outline"}
                size="sm"
                className={notificationChannel === "whatsapp" ? "bg-ct-green text-white hover:bg-ct-green-light" : ""}
                onClick={() => setNotificationChannel("whatsapp")}
              >
                {notificationChannel === "whatsapp" ? (
                  <CheckCircle2 className="w-4 h-4 mr-1.5" />
                ) : (
                  <Circle className="w-4 h-4 mr-1.5" />
                )}
                WhatsApp
              </Button>
            </div>
            <div className="mt-5">
              <Button variant="outline" onClick={saveNotificationChannel}>
                Enregistrer la préférence
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Sécurité du compte ── */}
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Card className="border-border/60">
          <CardContent className="p-7">
            <h3 className="mb-6 text-base font-bold text-foreground">Sécurité du compte</h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>Mot de passe actuel</Label>
                <Input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(event) =>
                    setPasswordForm((value) => ({ ...value, currentPassword: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Nouveau mot de passe</Label>
                <Input
                  type="password"
                  value={passwordForm.nextPassword}
                  onChange={(event) =>
                    setPasswordForm((value) => ({ ...value, nextPassword: event.target.value }))
                  }
                />
              </div>
              <div className="space-y-2">
                <Label>Confirmation</Label>
                <Input
                  type="password"
                  value={passwordForm.confirmPassword}
                  onChange={(event) =>
                    setPasswordForm((value) => ({ ...value, confirmPassword: event.target.value }))
                  }
                />
              </div>
            </div>
            <p className="mt-3 text-xs text-muted-foreground">
              Saisissez votre mot de passe actuel puis le nouveau mot de passe deux fois.
            </p>
            <div className="mt-7">
              <Button variant="outline" onClick={savePassword}>
                Mettre à jour le mot de passe
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* ── Dialog : Demande de modification ── */}
      {editOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="w-full max-w-lg rounded-2xl border border-border bg-white p-6 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h3 className="text-base font-bold text-foreground">Demander une modification</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  Indiquez vos nouvelles informations. Notre support les appliquera après vérification.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                className="ml-4 rounded-md p-1 text-muted-foreground hover:text-foreground"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Nom complet</Label>
                  <Input
                    value={editValues.name}
                    onChange={(e) => setEditValues((v) => ({ ...v, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Adresse e-mail</Label>
                  <Input
                    type="email"
                    value={editValues.email}
                    onChange={(e) => setEditValues((v) => ({ ...v, email: e.target.value }))}
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Téléphone</Label>
                <Input
                  value={editValues.phone}
                  onChange={(e) => setEditValues((v) => ({ ...v, phone: e.target.value }))}
                  placeholder="+237 6XX XXX XXX"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Commentaire (optionnel)</Label>
                <Textarea
                  value={editValues.message}
                  onChange={(e) => setEditValues((v) => ({ ...v, message: e.target.value }))}
                  placeholder="Précisez la raison de votre demande si nécessaire..."
                  className="min-h-20 resize-none"
                />
              </div>

              <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2.5 text-xs text-blue-700">
                <Building2 className="h-4 w-4 shrink-0" />
                <span>Pour une modification d&apos;entreprise affiliée, précisez-la dans le commentaire.</span>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <Button variant="outline" onClick={() => setEditOpen(false)}>
                Annuler
              </Button>
              <Button
                className="bg-ct-green text-white hover:bg-ct-green-light"
                onClick={submitChangeRequest}
                disabled={submitLoading}
              >
                {submitLoading ? "Envoi en cours…" : "Envoyer la demande"}
              </Button>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}
