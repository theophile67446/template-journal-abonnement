"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  MoveRight,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ASSETS } from "@/lib/data";
import {
  clearAllForcedPasswordChangeFlags,
  clearForcedPasswordChange,
} from "@/lib/forced-password-change";

export default function ChangePasswordPage() {
  const router = useRouter();
  const [checkingSession, setCheckingSession] = useState(true);
  const [email, setEmail] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        if (!res.ok || !data?.authenticated || data.accountType !== "subscriber") {
          router.replace("/connexion");
          return;
        }
        if (!data.mustChangePassword) {
          clearAllForcedPasswordChangeFlags();
          router.replace("/espace-abonne");
          return;
        }
        setEmail(typeof data.email === "string" ? data.email : "");
        setUserId(typeof data.userId === "string" ? data.userId : null);
      } catch {
        if (!cancelled) router.replace("/connexion");
      } finally {
        if (!cancelled) setCheckingSession(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [router]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!newPassword.trim()) {
      setError("Veuillez saisir un mot de passe.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ newPassword }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok) {
        throw new Error(data?.error || "Erreur lors du changement de mot de passe.");
      }

      if (userId) {
        clearForcedPasswordChange(userId);
      }
      clearAllForcedPasswordChangeFlags();
      await fetch("/api/auth/logout", { method: "POST" }).catch(() => null);

      toast.success("Mot de passe mis à jour. Connectez-vous avec votre nouveau mot de passe.");
      router.replace("/connexion?passwordChanged=1");
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Erreur lors du changement de mot de passe.";
      setError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  if (checkingSession) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-ct-green-600" />
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,oklch(0.98_0.012_84),oklch(0.965_0.008_84)_42%,oklch(0.955_0.01_84)_100%)]">
      <div className="pointer-events-none absolute left-[-10%] top-[-8%] h-[24rem] w-[24rem] rounded-full bg-ct-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-[-8%] right-[-6%] h-[20rem] w-[20rem] rounded-full bg-ct-green/10 blur-3xl" />

      <div className="relative z-10 flex min-h-screen overflow-hidden">
        <div className="relative hidden w-[42%] flex-col overflow-hidden lg:flex">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${ASSETS.loginHero})` }}
          />
          <div className="absolute inset-0 bg-ct-green/95" />
          <div className="relative z-10 flex h-full flex-col justify-center px-12 xl:px-20">
            <img
              src={ASSETS.logo}
              alt="Cameroon Tribune"
              className="mb-10 h-20 w-auto object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.15)]"
            />
            <h1 className="font-serif text-3xl font-medium leading-tight text-white">
              Choisissez votre mot de passe
            </h1>
            <p className="mt-4 max-w-md text-lg font-light text-white/75">
              Après validation, vous serez invité à vous reconnecter avec ce nouveau mot de passe.
            </p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-md">
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="rounded-3xl border border-white/75 bg-white/90 p-6 shadow-lg backdrop-blur-md sm:p-8"
            >
              <div className="mb-6 flex justify-center lg:hidden">
                <img src={ASSETS.logo} alt="Cameroon Tribune" className="h-12 w-auto" />
              </div>

              <div className="mb-6">
                <div className="mb-3 inline-flex rounded-full bg-ct-gold/10 p-3">
                  <KeyRound className="h-6 w-6 text-ct-gold" />
                </div>
                <h2 className="text-2xl font-bold text-foreground">Nouveau mot de passe</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  {email ? (
                    <>
                      Compte <strong className="text-foreground">{email}</strong>
                    </>
                  ) : (
                    "Définissez le mot de passe de votre compte abonné."
                  )}
                </p>
              </div>

              {error && (
                <div className="mb-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="newPassword">Nouveau mot de passe</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="newPassword"
                      type={showNewPassword ? "text" : "password"}
                      className="pl-10 pr-10"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShowNewPassword((v) => !v)}
                      tabIndex={-1}
                    >
                      {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="confirmPassword">Confirmation</Label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      className="pl-10 pr-10"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (error) setError(null);
                      }}
                      autoComplete="new-password"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                      onClick={() => setShowConfirmPassword((v) => !v)}
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full bg-ct-green text-white hover:bg-ct-green-light"
                  disabled={loading}
                >
                  {loading ? "Enregistrement…" : "Enregistrer et retour à la connexion"}
                  {!loading && <MoveRight className="ml-2 h-4 w-4" />}
                </Button>
              </form>

              <p className="mt-4 flex items-center gap-2 text-xs text-muted-foreground">
                <CheckCircle2 className="h-3.5 w-3.5 text-ct-green" />
                Aucune contrainte de complexité : choisissez un mot de passe que vous retiendrez.
              </p>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
