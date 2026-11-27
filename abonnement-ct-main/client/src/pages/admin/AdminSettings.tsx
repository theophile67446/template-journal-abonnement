import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Bell, Layers, Settings, Shield } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useApp } from "@/contexts/AppContext";
import { formatDateTime, prependActivityLog } from "@/lib/data";

export default function AdminSettings() {
  const { settings, editionTypes, currentAdmin, setData, setAdminSection } = useApp();
  const [form, setForm] = useState(settings);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  function saveSettings() {
    setData((previous) => ({
      ...previous,
      settings: { ...form, notifications: { ...form.notifications } },
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `Admin (${currentAdmin?.role || "Super Admin"})`,
        action: "Mise a jour parametres",
        target: form.platformName,
        date: formatDateTime(new Date()),
        ip: "154.72.168.12",
      }),
    }));
    toast.success("Les parametres ont ete sauvegardes.");
  }

  return (
    <div className="max-w-3xl space-y-6">
      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }}>
        <Card className="border-border/60">
          <CardContent className="p-6">
            <h3 className="mb-5 flex items-center gap-2 text-base font-bold text-foreground">
              <Settings className="h-5 w-5 text-ct-green" />
              Parametres generaux
            </h3>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Nom de la plateforme</Label>
                  <Input
                    value={form.platformName}
                    onChange={(event) => setForm((value) => ({ ...value, platformName: event.target.value }))}
                    className="mt-1.5 h-10"
                  />
                </div>
                <div>
                  <Label>Email de contact</Label>
                  <Input
                    value={form.contactEmail}
                    onChange={(event) => setForm((value) => ({ ...value, contactEmail: event.target.value }))}
                    className="mt-1.5 h-10"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Telephone</Label>
                  <Input
                    value={form.phone}
                    onChange={(event) => setForm((value) => ({ ...value, phone: event.target.value }))}
                    className="mt-1.5 h-10"
                  />
                </div>
                <div>
                  <Label>Adresse</Label>
                  <Input
                    value={form.address}
                    onChange={(event) => setForm((value) => ({ ...value, address: event.target.value }))}
                    className="mt-1.5 h-10"
                  />
                </div>
              </div>
              <div>
                <Label>Seuil d'archivage des editions</Label>
                <Input
                  value={form.archiveBeforeDate}
                  onChange={(event) =>
                    setForm((value) => ({ ...value, archiveBeforeDate: event.target.value }))
                  }
                  placeholder="01/01/2026"
                  className="mt-1.5 h-10"
                />
                <p className="mt-1.5 text-xs text-muted-foreground">
                  Toute edition datee avant ce seuil sera automatiquement classee en archive.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="border-border/60">
          <CardContent className="p-6">
            <h3 className="mb-5 flex items-center gap-2 text-base font-bold text-foreground">
              <Shield className="h-5 w-5 text-ct-green" />
              Securite & limites
            </h3>
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-foreground">Limite d'appareils par abonne</div>
                  <div className="text-xs text-muted-foreground">Nombre maximum d'appareils actifs simultanement</div>
                </div>
                <Input
                  value={String(form.deviceLimit)}
                  onChange={(event) =>
                    setForm((value) => ({
                      ...value,
                      deviceLimit: Number(event.target.value.replace(/[^\d]/g, "")) || 0,
                    }))
                  }
                  className="h-9 w-20 text-center"
                />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-foreground">Blocage automatique</div>
                  <div className="text-xs text-muted-foreground">Bloquer le compte si la limite est depassee</div>
                </div>
                <Switch checked={form.autoBlock} onCheckedChange={(checked) => setForm((value) => ({ ...value, autoBlock: checked }))} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-foreground">Authentification a deux facteurs</div>
                  <div className="text-xs text-muted-foreground">Obligatoire pour les administrateurs</div>
                </div>
                <Switch checked={form.twoFactorForAdmins} onCheckedChange={(checked) => setForm((value) => ({ ...value, twoFactorForAdmins: checked }))} />
              </div>
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold text-foreground">Watermarking PDF</div>
                  <div className="text-xs text-muted-foreground">Ajouter un filigrane de securite sur la lecture</div>
                </div>
                <Switch checked={form.watermarkPdf} onCheckedChange={(checked) => setForm((value) => ({ ...value, watermarkPdf: checked }))} />
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Card className="border-border/60">
          <CardContent className="p-6">
            <h3 className="mb-5 flex items-center gap-2 text-base font-bold text-foreground">
              <Bell className="h-5 w-5 text-ct-green" />
              Notifications automatiques
            </h3>
            <div className="space-y-4">
              {[
                { key: "reminder30", label: "Rappel avant expiration (J-30)" },
                { key: "reminder7", label: "Rappel avant expiration (J-7)" },
                { key: "newEdition", label: "Notification nouvelle edition" },
                { key: "paymentConfirmation", label: "Confirmation de paiement" },
                { key: "deviceOverflow", label: "Alerte depassement appareils" },
              ].map((notification) => (
                <div key={notification.key} className="flex items-center justify-between">
                  <span className="text-sm text-foreground">{notification.label}</span>
                  <Switch
                    checked={form.notifications[notification.key as keyof typeof form.notifications]}
                    onCheckedChange={(checked) =>
                      setForm((value) => ({
                        ...value,
                        notifications: {
                          ...value.notifications,
                          [notification.key]: checked,
                        },
                      }))
                    }
                  />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
        <Card className="border-border/60 bg-secondary/20">
          <CardContent className="p-6">
            <h3 className="mb-5 flex items-center gap-2 text-base font-bold text-foreground">
              <Layers className="h-5 w-5 text-ct-green" />
              Parametrage editorial
            </h3>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="text-sm font-semibold text-foreground">Types d'editions et nomenclature</div>
                <div className="text-xs text-muted-foreground">
                  {editionTypes.length} type(s) configure(s). Gere ici les formats de nommage automatique et l'activation des types.
                </div>
              </div>
              <Button
                variant="outline"
                className="font-semibold"
                onClick={() => setAdminSection("edition-types")}
              >
                Ouvrir les types d'editions
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <div className="flex gap-3">
        <Button className="bg-ct-green font-semibold text-white hover:bg-ct-green-light" onClick={saveSettings}>
          Sauvegarder les modifications
        </Button>
        <Button variant="outline" onClick={() => setForm(settings)}>
          Annuler
        </Button>
      </div>
    </div>
  );
}
