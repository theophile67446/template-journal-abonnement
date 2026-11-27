"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  MoveRight,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordRequest } from "@/lib/welcome-email";
import { ASSETS } from "@/lib/data";

type Step = "form" | "success";

export default function ResetPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  const token = searchParams.get("token") ?? "";
  const email = searchParams.get("email") ?? "";

  const [step, setStep] = useState<Step>(token && email ? "form" : "form");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const invalidLink = !token || !email;

  const passwordStrength = (() => {
    if (newPassword.length === 0) return { score: 0, label: "", color: "" };
    let score = 0;
    if (newPassword.length >= 6) score++;
    if (/[A-Z]/.test(newPassword)) score++;
    if (/[0-9]/.test(newPassword)) score++;
    if (/[^A-Za-z0-9]/.test(newPassword)) score++;
    const map = [
      { label: "Faible", color: "bg-red-500" },
      { label: "Faible", color: "bg-red-500" },
      { label: "Moyen", color: "bg-yellow-500" },
      { label: "Bon", color: "bg-ct-green/70" },
      { label: "Excellent", color: "bg-ct-green" },
    ];
    return { score, ...map[score] };
  })();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (newPassword.length < 6 || /\s/.test(newPassword)) {
      setError("Le mot de passe doit contenir au moins 6 caracteres, sans espace.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }

    setLoading(true);
    try {
      await resetPasswordRequest({ email, token, newPassword });
      setStep("success");
      toast.success("Mot de passe reinitialise avec succes !");
    } catch (err: any) {
      setError(err?.message || "Erreur lors de la reinitialisation du mot de passe.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,oklch(0.98_0.012_84),oklch(0.965_0.008_84)_42%,oklch(0.955_0.01_84)_100%)]">
      <div className="pointer-events-none absolute left-[-10%] top-[-8%] h-[24rem] w-[24rem] rounded-full bg-ct-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute right-[-6%] bottom-[-8%] h-[20rem] w-[20rem] rounded-full bg-ct-green/10 blur-3xl" />

      <div className="relative z-10 flex min-h-screen overflow-hidden">
        {/* Left Section */}
        <div className="relative hidden w-[42%] flex-col overflow-hidden lg:flex">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${ASSETS.loginHero})` }}
          />
          <div className="absolute inset-0 bg-ct-green/95" />
          <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent" />

          <div className="relative z-10 flex h-full flex-col justify-center px-12 xl:px-20">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.7 }}
              className="space-y-12"
            >
              <img
                src={ASSETS.logo}
                alt="Cameroon Tribune"
                className="h-20 w-auto object-contain drop-shadow-[0_4px_12px_rgba(0,0,0,0.15)]"
              />
              <div className="space-y-7">
                <div className="h-1 w-12 rounded-full bg-ct-gold" />
                <h1 className="font-serif text-[clamp(2.35rem,2.7vw,3rem)] font-medium leading-[1.06] text-white">
                  <span className="block whitespace-nowrap">Reinitialisation</span>
                  <span className="mt-2 block whitespace-nowrap text-ct-gold/90">de votre mot de passe</span>
                </h1>
                <p className="max-w-md text-lg font-light leading-relaxed text-white/70">
                  Definissez un nouveau mot de passe securise pour acceder a votre espace abonne.
                </p>
              </div>
            </motion.div>
          </div>

          <div className="absolute bottom-10 left-12 z-10 xl:left-20">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">
              © 2026 Cameroon Tribune
            </div>
          </div>
        </div>

        {/* Right Section */}
        <div className="flex flex-1 items-center justify-center overflow-y-auto px-5 py-8 sm:px-10 sm:py-12 lg:px-12 xl:px-16">
          <div className="w-full max-w-[30rem]">
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="rounded-3xl border border-white/75 bg-white/90 p-6 shadow-[0_24px_65px_-34px_rgba(7,38,28,0.4)] backdrop-blur-md sm:p-8 lg:rounded-none lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none lg:backdrop-blur-none"
            >
              <div className="mb-7 flex justify-center lg:hidden">
                <img src={ASSETS.logo} alt="Cameroon Tribune" className="h-14 w-auto object-contain" />
              </div>

              {invalidLink ? (
                <div className="space-y-6 text-center">
                  <div className="inline-flex rounded-full bg-red-100 p-4">
                    <AlertCircle className="h-10 w-10 text-red-500" />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground">Lien invalide</h2>
                  <p className="text-muted-foreground">
                    Ce lien de reinitialisation est invalide ou incomplet. Veuillez demander un nouveau lien depuis la page de connexion.
                  </p>
                  <Button
                    onClick={() => router.push("/connexion")}
                    className="bg-ct-green text-white hover:bg-ct-green-light"
                  >
                    Retour a la connexion
                    <MoveRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              ) : step === "success" ? (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="space-y-6 text-center"
                >
                  <div className="inline-flex rounded-full bg-ct-green/10 p-4">
                    <CheckCircle2 className="h-10 w-10 text-ct-green" />
                  </div>
                  <h2 className="text-2xl font-bold text-foreground">Mot de passe reinitialise !</h2>
                  <p className="text-muted-foreground">
                    Votre mot de passe a ete mis a jour avec succes. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
                  </p>
                  <Button
                    onClick={() => router.push("/connexion")}
                    className="bg-ct-green text-white hover:bg-ct-green-light"
                  >
                    Se connecter
                    <MoveRight className="ml-2 h-4 w-4" />
                  </Button>
                </motion.div>
              ) : (
                <>
                  <div className="mb-7 border-b border-border/60 pb-5 text-left">
                    <div className="mb-3 inline-flex rounded-full bg-ct-gold/10 p-3">
                      <KeyRound className="h-6 w-6 text-ct-gold" />
                    </div>
                    <h2 className="text-[2rem] font-bold tracking-tight text-foreground sm:text-[2.35rem]">
                      Nouveau mot de passe
                    </h2>
                    <p className="mt-2.5 text-muted-foreground">
                      Choisissez un mot de passe securise pour le compte <strong className="text-foreground">{email}</strong>.
                    </p>
                  </div>

                  {error && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mb-5 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3.5"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      <p className="text-sm leading-relaxed text-red-700">{error}</p>
                    </motion.div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-5">
                    <div className="space-y-1.5">
                      <Label htmlFor="newPassword" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                        Nouveau mot de passe
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                        <Input
                          id="newPassword"
                          type={showNewPassword ? "text" : "password"}
                          value={newPassword}
                          onChange={(e) => { setNewPassword(e.target.value); if (error) setError(null); }}
                          placeholder="Minimum 6 caracteres"
                          className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 pr-10 shadow-none transition-all duration-200 focus:border-ct-green/25 focus:bg-white"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPassword(!showNewPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {newPassword.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4].map((i) => (
                              <div
                                key={i}
                                className={`h-1.5 flex-1 rounded-full transition-colors ${i <= passwordStrength.score ? passwordStrength.color : "bg-gray-200"
                                  }`}
                              />
                            ))}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Force : <span className="font-medium">{passwordStrength.label}</span>
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="confirmPassword" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                        Confirmer le mot de passe
                      </Label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                        <Input
                          id="confirmPassword"
                          type={showConfirmPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => { setConfirmPassword(e.target.value); if (error) setError(null); }}
                          placeholder="Retapez le mot de passe"
                          className={`h-11 rounded-lg bg-white/85 pl-10 pr-10 shadow-none transition-all duration-200 focus:bg-white ${confirmPassword.length > 0 && confirmPassword !== newPassword
                              ? "border-red-400 focus:border-red-400"
                              : "border border-border/80 focus:border-ct-green/25"
                            }`}
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                        >
                          {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                        </button>
                      </div>
                      {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                        <p className="flex items-center gap-1.5 text-[13px] text-red-600">
                          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                          Les mots de passe ne correspondent pas.
                        </p>
                      )}
                    </div>

                    <Button
                      type="submit"
                      disabled={loading || newPassword.length < 6 || /\s/.test(newPassword) || confirmPassword !== newPassword}
                      className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light disabled:opacity-60"
                    >
                      {loading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Reinitialisation...
                        </>
                      ) : (
                        <>
                          Reinitialiser le mot de passe
                          <MoveRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </form>

                  <div className="mt-5 text-center">
                    <button
                      type="button"
                      onClick={() => router.push("/connexion")}
                      className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Retour a la connexion
                    </button>
                  </div>

                  <div className="mt-7 flex flex-col items-center gap-1.5 rounded-xl border border-border/60 bg-secondary/10 p-3.5 text-center sm:p-4">
                    <Shield className="h-5 w-5 shrink-0 text-ct-gold/80" />
                    <div className="space-y-1">
                      <div className="text-[10px] font-bold uppercase tracking-widest text-foreground/70">Conseils de securite</div>
                      <p className="text-xs leading-relaxed text-muted-foreground">
                        Utilisez au moins 6 caracteres, sans espace. Les 3 derniers mots de passe sont refusés.
                      </p>
                    </div>
                  </div>
                </>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
