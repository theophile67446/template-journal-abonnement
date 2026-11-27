import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import { formatDateTime, getInitials, prependActivityLog } from "@/lib/data";

export default function UserProfile() {
  const { currentSubscriber, setData } = useApp();
  const [profileForm, setProfileForm] = useState({
    name: "",
    email: "",
    phone: "",
    category: "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    nextPassword: "",
    confirmPassword: "",
  });

  useEffect(() => {
    if (!currentSubscriber) {
      return;
    }

    setProfileForm({
      name: currentSubscriber.name,
      email: currentSubscriber.email,
      phone: currentSubscriber.phone,
      category: currentSubscriber.category,
    });
  }, [currentSubscriber]);

  if (!currentSubscriber) {
    return null;
  }

  const subscriber = currentSubscriber;

  function saveProfile() {
    if (!profileForm.name.trim() || !profileForm.email.trim() || !profileForm.phone.trim()) {
      toast.error("Merci de renseigner tous les champs du profil.");
      return;
    }

    setData((previous) => {
      const emailAlreadyUsed = previous.subscribers.some(
        (entry) =>
          entry.id !== subscriber.id &&
          entry.email.toLowerCase() === profileForm.email.trim().toLowerCase()
      );
      if (emailAlreadyUsed) {
        toast.error("Cette adresse e-mail est deja utilisee.");
        return previous;
      }

      return {
        ...previous,
        subscribers: previous.subscribers.map((entry) =>
          entry.id === subscriber.id
            ? {
                ...entry,
                name: profileForm.name.trim(),
                email: profileForm.email.trim().toLowerCase(),
                phone: profileForm.phone.trim(),
                category: profileForm.category,
              }
            : entry
        ),
        subscriptions: previous.subscriptions.map((subscription) =>
          subscription.subscriberId === subscriber.id
            ? { ...subscription, subscriberName: profileForm.name.trim() }
            : subscription
        ),
        activityLogs: prependActivityLog(previous.activityLogs, {
          actor: `${profileForm.name.trim()} (Abonne)`,
          action: "Mise a jour profil",
          target: profileForm.email.trim().toLowerCase(),
          date: formatDateTime(new Date()),
          ip: "154.72.xxx.xxx",
        }),
      };
    });
    toast.success("Votre profil a ete mis a jour.");
  }

  function savePassword() {
    if (
      !passwordForm.currentPassword.trim() ||
      !passwordForm.nextPassword.trim() ||
      !passwordForm.confirmPassword.trim()
    ) {
      toast.error("Merci de renseigner les trois champs de mot de passe.");
      return;
    }

    if (passwordForm.currentPassword !== subscriber.password) {
      toast.error("Le mot de passe actuel est incorrect.");
      return;
    }

    if (passwordForm.nextPassword !== passwordForm.confirmPassword) {
      toast.error("La confirmation du nouveau mot de passe ne correspond pas.");
      return;
    }

    setData((previous) => ({
      ...previous,
      subscribers: previous.subscribers.map((entry) =>
        entry.id === subscriber.id
          ? { ...entry, password: passwordForm.nextPassword }
          : entry
      ),
      activityLogs: prependActivityLog(previous.activityLogs, {
        actor: `${subscriber.name} (Abonne)`,
        action: "Changement mot de passe",
        target: subscriber.email,
        date: formatDateTime(new Date()),
        ip: "154.72.xxx.xxx",
      }),
    }));
    setPasswordForm({ currentPassword: "", nextPassword: "", confirmPassword: "" });
    toast.success("Votre mot de passe a ete modifie.");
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
              <span>Dernier acces {subscriber.lastAccess}</span>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
        <Card className="border-border/60">
          <CardContent className="p-7">
            <h3 className="mb-6 text-base font-bold text-foreground">Informations personnelles</h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>Nom complet</Label>
                <Input
                  value={profileForm.name}
                  onChange={(event) => setProfileForm((value) => ({ ...value, name: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Email</Label>
                <Input
                  type="email"
                  value={profileForm.email}
                  onChange={(event) => setProfileForm((value) => ({ ...value, email: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Telephone</Label>
                <Input
                  value={profileForm.phone}
                  onChange={(event) => setProfileForm((value) => ({ ...value, phone: event.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label>Categorie</Label>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: "personnel", label: "Personnel" },
                    { id: "institution", label: "Institution" },
                    { id: "diaspora", label: "Diaspora" },
                    { id: "VIP", label: "VIP" },
                  ].map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => setProfileForm((value) => ({ ...value, category: option.id }))}
                      className={`rounded-lg border px-3 py-2 text-sm font-medium transition ${
                        profileForm.category === option.id
                          ? "border-ct-green bg-ct-green/5 text-ct-green"
                          : "border-border text-muted-foreground"
                      }`}
                    >
                      {option.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <div className="mt-7">
              <Button className="bg-ct-green text-white hover:bg-ct-green-light" onClick={saveProfile}>
                Enregistrer les modifications
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 15 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
        <Card className="border-border/60">
          <CardContent className="p-7">
            <h3 className="mb-6 text-base font-bold text-foreground">Securite du compte</h3>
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
            <div className="mt-7">
              <Button variant="outline" onClick={savePassword}>
                Mettre a jour le mot de passe
              </Button>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
