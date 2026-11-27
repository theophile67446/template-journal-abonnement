"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Copy, KeyRound, Loader2, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import {
  resetSubscriberDefaultPasswordRequest,
  sendAdminPasswordResetLinkRequest,
} from "@/lib/welcome-email";

export default function AdminSubscriberResetPassword({ subscriberId }: { subscriberId: string }) {
  const router = useRouter();
  const { subscribers, refreshData } = useApp();
  const subscriber = subscribers.find((entry) => entry.id === subscriberId);
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [saving, setSaving] = useState<"email" | "code" | null>(null);

  async function sendLink() {
    if (!subscriber) {
      toast.error("Abonné introuvable.");
      return;
    }

    setSaving("email");
    try {
      await sendAdminPasswordResetLinkRequest(subscriberId);
      await refreshData();
      toast.success("Lien de réinitialisation envoyé à l'abonné.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de l'envoi du lien.");
    } finally {
      setSaving(null);
    }
  }

  async function generateCode() {
    if (!subscriber) {
      toast.error("Abonné introuvable.");
      return;
    }

    setSaving("code");
    try {
      const response = await resetSubscriberDefaultPasswordRequest({
        subscriberId,
        defaultPassword: "",
      });
      setTemporaryPassword(response?.temporaryCode || response?.temporaryPassword || "");
      await refreshData();
      toast.success("Code temporaire généré. Il est affiché une seule fois.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur lors de la réinitialisation.");
    } finally {
      setSaving(null);
    }
  }

  return (
    <div className="space-y-6">
      <Button variant="ghost" className="gap-2" onClick={() => router.push("/admin/abonnes")}>
        <ArrowLeft className="h-4 w-4" />
        Retour aux abonnés
      </Button>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-ct-green" />
            Réinitialiser le mot de passe abonné
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          {subscriber ? (
            <div className="rounded-lg border bg-secondary/20 p-4">
              <p className="font-semibold text-foreground">{subscriber.name}</p>
              <p className="text-sm text-muted-foreground">{subscriber.email}</p>
            </div>
          ) : (
            <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
              Abonné introuvable.
            </div>
          )}

          <div className="grid gap-3 md:grid-cols-2">
            <Button className="bg-ct-green text-white hover:bg-ct-green-light" onClick={sendLink} disabled={saving !== null || !subscriber}>
              {saving === "email" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
              Envoyer un lien par mail
            </Button>
            <Button variant="outline" onClick={generateCode} disabled={saving !== null || !subscriber}>
              {saving === "code" ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <KeyRound className="mr-2 h-4 w-4" />}
              Générer un code temporaire
            </Button>
          </div>

          {temporaryPassword && (
            <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50 p-4">
              <Label>Code affiché une seule fois</Label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="rounded-md bg-white px-4 py-2 font-mono text-lg font-semibold tracking-[0.25em]">
                  {temporaryPassword}
                </div>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(temporaryPassword);
                  toast.success("Mot de passe copié.");
                }}
              >
                <Copy className="mr-2 h-4 w-4" />
                Copier
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
                Transmettez ce code à l&apos;abonné. Il se connecte sur la page Connexion avec son e-mail et ce code
                (avec ou sans tiret), puis doit choisir un nouveau mot de passe — comme avec le lien par e-mail.
                Le code reste valable 72 h tant que le mot de passe n&apos;a pas été changé.
            </p>
            </div>
          )}

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => router.push("/admin/abonnes")}>
              Annuler
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
