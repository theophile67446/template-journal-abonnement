"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Mail,
  MailCheck,
  MoveRight,
  Send,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ASSETS } from "@/lib/data";

type Step = "form" | "success";

export default function ForgotPasswordPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState(searchParams.get("email") ?? "");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [step, setStep] = useState<Step>("form");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    const trimmed = email.trim();
    if (!trimmed) {
      setError("Veuillez saisir votre adresse e-mail.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      setError("Adresse e-mail invalide.");
      return;
    }

    setSubmittedEmail(trimmed);
    setStep("success");
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,oklch(0.98_0.012_84),oklch(0.965_0.008_84)_42%,oklch(0.955_0.01_84)_100%)]">
      <div className="pointer-events-none absolute left-[-10%] top-[-8%] h-[24rem] w-[24rem] rounded-full bg-ct-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute right-[-6%] bottom-[-8%] h-[20rem] w-[20rem] rounded-full bg-ct-green/10 blur-3xl" />

      <div className="relative z-10 flex min-h-screen overflow-hidden">
        {/* Left Section: Branding */}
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
                  <span className="block">Récupérez l'accès</span>
                  <span className="mt-2 block text-ct-gold/90">à votre espace abonné.</span>
                </h1>
                <p className="max-w-md text-lg font-light leading-relaxed text-white/70">
                  Une procédure simple et sécurisée pour retrouver votre identifiant ou réinitialiser votre mot de passe.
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

        {/* Right Section: Form / Success */}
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

              {step === "form" ? (
                <>
                  <div className="mb-7 border-b border-border/60 pb-5 text-left">
                    <button
                      type="button"
                      onClick={() => router.push("/connexion")}
                      className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Retour à la connexion
                    </button>
                    <h2 className="text-[2.35rem] font-bold tracking-tight text-foreground sm:text-[2.65rem] lg:text-[2.85rem]">
                      Mot de passe oublié
                    </h2>
                    <p className="mt-2.5 text-muted-foreground">
                      Saisissez l'adresse e-mail associée à votre compte. Nous vous enverrons un lien sécurisé pour réinitialiser votre accès.
                    </p>
                  </div>

                  <form onSubmit={handleSubmit} className="space-y-5">
                    {error && (
                      <motion.div
                        initial={{ opacity: 0, y: -6 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3.5"
                      >
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                        <p className="text-sm leading-relaxed text-red-700">{error}</p>
                      </motion.div>
                    )}

                    <div className="space-y-1.5">
                      <Label
                        htmlFor="email"
                        className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80"
                      >
                        Adresse e-mail
                      </Label>
                      <div className="relative">
                        <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                        <Input
                          id="email"
                          type="email"
                          autoComplete="email"
                          autoFocus
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (error) setError(null);
                          }}
                          placeholder="nom@cameroontribune.cm"
                          className="h-11 rounded-lg bg-white/85 pl-10 shadow-none transition-all duration-200 focus:bg-white border border-border/80 focus:border-ct-green/25"
                          required
                        />
                      </div>
                    </div>

                    <Button
                      type="submit"
                      className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light disabled:opacity-60"
                    >
                      <Send className="mr-2 h-4 w-4" />
                      Contacter l'administration
                    </Button>

                    <p className="text-center text-sm text-muted-foreground">
                      Vous vous souvenez de votre mot de passe ?{" "}
                      <Link
                        href="/connexion"
                        className="font-semibold text-ct-green hover:underline"
                      >
                        Se connecter
                      </Link>
                    </p>
                  </form>
                </>
              ) : (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4 }}
                  className="text-left"
                >
                  <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-ct-green/10">
                    <MailCheck className="h-8 w-8 text-ct-green" />
                  </div>

                  <h2 className="text-[2.1rem] font-bold tracking-tight text-foreground sm:text-[2.4rem]">
                    Vérifiez votre boîte e-mail
                  </h2>

                  <p className="mt-3 leading-relaxed text-muted-foreground">
                    Si un compte est associé à l'adresse{" "}
                    <span className="font-semibold text-foreground">{submittedEmail}</span>,
                    un administrateur pourra initier une réinitialisation sécurisée depuis votre profil abonné.
                  </p>

                  <div className="mt-6 rounded-xl border border-ct-green/20 bg-ct-green/5 p-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-ct-green" />
                      <div className="space-y-2 text-sm leading-relaxed text-foreground/80">
                        <p>
                          <span className="font-semibold">Étape suivante :</span> contactez le support ou votre commercial Cameroon Tribune pour déclencher la réinitialisation.
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Pour votre sécurité, les liens et codes de réinitialisation sont générés uniquement par un administrateur.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="mt-7 space-y-3">
                    <Button
                      type="button"
                      onClick={() => router.push("/connexion")}
                      className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light"
                    >
                      Retour à la connexion
                      <MoveRight className="ml-2 h-4 w-4" />
                    </Button>

                    <button
                      type="button"
                      onClick={() => {
                        setStep("form");
                        setError(null);
                      }}
                      className="block w-full text-center text-sm font-medium text-ct-green hover:underline"
                    >
                      Vous n'avez rien reçu ? Renvoyer le lien
                    </button>
                  </div>
                </motion.div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
