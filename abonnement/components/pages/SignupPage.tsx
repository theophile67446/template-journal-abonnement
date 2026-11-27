"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  Shield,
  User,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import OrganizationCombobox from "@/components/admin/OrganizationCombobox";
import { ASSETS, DEFAULT_SUBSCRIBER_CATEGORIES } from "@/lib/data";
import { useApp } from "@/contexts/AppContext";
import {
  findOrganizationByEmailDomain,
  isInstitutionalSubscriberCategory,
} from "@/lib/organization";

type Step = "identity" | "contact" | "verify" | "credentials" | "done";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+0-9 ()-]{6,20}$/;

const STEP_INDEX: Record<Step, number> = {
  identity: 1,
  contact: 2,
  verify: 3,
  credentials: 4,
  done: 5,
};
const TOTAL_STEPS = 4;

export default function SignupPage() {
  const router = useRouter();
  const { settings, organizations } = useApp();
  const categoryOptions = settings.subscriberCategories?.length
    ? settings.subscriberCategories
    : DEFAULT_SUBSCRIBER_CATEGORIES;

  // Gate: signup must be enabled by admin
  const [statusLoading, setStatusLoading] = useState(true);
  const [signupEnabled, setSignupEnabled] = useState<boolean | null>(null);

  // Wizard state
  const [step, setStep] = useState<Step>("identity");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Step 1: identity (name + category)
  const [name, setName] = useState("");
  const [category, setCategory] = useState("personnel");

  // Step 2: contact (email + phone)
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [company, setCompany] = useState("");
  const [organizationId, setOrganizationId] = useState<string | null>(null);

  const emailDomainOrgMatch = useMemo(() => {
    if (!email.trim() || organizationId) return null;
    return findOrganizationByEmailDomain(email, organizations);
  }, [email, organizationId, organizations]);

  // Step 3: OTP verification
  const [otpCode, setOtpCode] = useState(["", "", "", "", "", ""]);
  const [otpSending, setOtpSending] = useState(false);
  const [otpVerified, setOtpVerified] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Step 4: credentials (password + confirm)
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/signup-status", { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (cancelled) return;
        setSignupEnabled(!!data?.enabled);
      } catch {
        if (!cancelled) setSignupEnabled(false);
      } finally {
        if (!cancelled) setStatusLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setTimeout(() => setResendCooldown((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCooldown]);

  function handleOtpChange(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const next = [...otpCode];
    next[index] = value.slice(-1);
    setOtpCode(next);
    if (error) setError(null);
    if (value && index < 5) otpRefs.current[index + 1]?.focus();
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !otpCode[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const next = [...otpCode];
    for (let i = 0; i < 6; i++) next[i] = pasted[i] || "";
    setOtpCode(next);
    const focusIdx = Math.min(pasted.length, 5);
    otpRefs.current[focusIdx]?.focus();
  }

  function validateIdentity(): string | null {
    if (!name.trim() || name.trim().length < 2)
      return "Veuillez saisir votre nom complet (au moins 2 caractères).";
    if (!category) return "Sélectionnez une catégorie.";
    return null;
  }

  function validateContact(): string | null {
    if (!email.trim()) return "Adresse e-mail requise.";
    if (!EMAIL_REGEX.test(email.trim())) return "Adresse e-mail invalide.";
    if (!phone.trim()) return "Numéro de téléphone requis.";
    if (!PHONE_REGEX.test(phone.trim())) return "Numéro de téléphone invalide.";
    return null;
  }

  function validateCredentials(): string | null {
    if (password.length < 6 || /\s/.test(password)) {
      return "Le mot de passe doit comporter au moins 6 caractères, sans espace.";
    }
    if (password !== confirmPassword) return "Les mots de passe ne correspondent pas.";
    return null;
  }

  async function goToContact() {
    const v = validateIdentity();
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    setStep("contact");
  }

  async function requestOtpAndProceed() {
    const v = validateContact();
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    setOtpSending(true);
    try {
      const res = await fetch("/api/auth/signup/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        const msg =
          data?.message ||
          (data?.error === "email_exists"
            ? "Un compte existe déjà avec cette adresse."
            : data?.error === "rate_limited"
              ? `Veuillez patienter ${data?.retryAfterSeconds || 30} s avant de redemander un code.`
              : "Impossible d'envoyer le code de vérification.");
        setError(msg);
        return;
      }
      setOtpCode(["", "", "", "", "", ""]);
      setOtpVerified(false);
      setResendCooldown(60);
      setStep("verify");
      toast.success("Code envoyé. Vérifiez votre boîte mail.");
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setOtpSending(false);
    }
  }

  async function resendOtp() {
    if (resendCooldown > 0 || otpSending) return;
    setOtpSending(true);
    try {
      const res = await fetch("/api/auth/signup/request-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        toast.error(data?.message || "Impossible de renvoyer le code.");
        if (data?.retryAfterSeconds) setResendCooldown(data.retryAfterSeconds);
        return;
      }
      setOtpCode(["", "", "", "", "", ""]);
      setResendCooldown(60);
      toast.success("Nouveau code envoyé.");
    } catch {
      toast.error("Erreur réseau.");
    } finally {
      setOtpSending(false);
    }
  }

  async function verifyOtpAndProceed() {
    const code = otpCode.join("");
    if (code.length !== 6) {
      setError("Saisissez les 6 chiffres du code.");
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim().toLowerCase(), otp: code }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.message || "Code incorrect ou expiré.");
        return;
      }
      setOtpVerified(true);
      setStep("credentials");
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  async function completeSignup() {
    const v = validateCredentials();
    if (v) {
      setError(v);
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/signup/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp: otpCode.join(""),
          name: name.trim(),
          phone: phone.trim(),
          company: company.trim(),
          organizationId,
          category,
          password,
        }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        setError(data?.message || "Échec de la création du compte.");
        return;
      }
      setStep("done");
      toast.success("Compte créé avec succès.");
    } catch {
      setError("Erreur réseau. Réessayez.");
    } finally {
      setSubmitting(false);
    }
  }

  const progress = useMemo(() => {
    const idx = STEP_INDEX[step];
    return Math.min(100, Math.round(((idx - 1) / TOTAL_STEPS) * 100));
  }, [step]);

  // ── Render ──
  if (statusLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[oklch(0.965_0.008_84)]">
        <Loader2 className="h-6 w-6 animate-spin text-ct-green/70" />
      </div>
    );
  }

  if (!signupEnabled) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[oklch(0.965_0.008_84)] px-6">
        <div className="max-w-md rounded-2xl border border-border/60 bg-white/95 p-8 text-center shadow-[0_24px_65px_-34px_rgba(7,38,28,0.4)]">
          <Shield className="mx-auto h-10 w-10 text-ct-gold/80" />
          <h2 className="mt-4 text-2xl font-bold text-foreground">Inscription indisponible</h2>
          <p className="mt-3 text-sm text-muted-foreground">
            La création de compte en libre-service n'est pas activée pour le moment.
            Veuillez contacter notre équipe ou utiliser un compte existant.
          </p>
          <div className="mt-6">
            <Link
              href="/connexion"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-ct-green hover:underline"
            >
              <ArrowLeft className="h-4 w-4" /> Retour à la connexion
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,oklch(0.98_0.012_84),oklch(0.965_0.008_84)_42%,oklch(0.955_0.01_84)_100%)]">
      <div className="pointer-events-none absolute left-[-10%] top-[-8%] h-[24rem] w-[24rem] rounded-full bg-ct-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute right-[-6%] bottom-[-8%] h-[20rem] w-[20rem] rounded-full bg-ct-green/10 blur-3xl" />

      <div className="relative z-10 flex min-h-screen overflow-hidden">
        {/* Left brand panel */}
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
                  <span className="block">Créez votre compte</span>
                  <span className="mt-2 block text-ct-gold/90">en quelques minutes.</span>
                </h1>
                <p className="max-w-md text-lg font-light leading-relaxed text-white/70">
                  Accédez aux éditions numériques du quotidien et au magazine Nyanga après vérification de votre adresse e-mail.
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

        {/* Form panel */}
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

              {/* Header & progress */}
              <div className="mb-6 border-b border-border/60 pb-5 text-left">
                {step !== "done" && (
                  <Link
                    href="/connexion"
                    className="mb-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Retour à la connexion
                  </Link>
                )}
                <h2 className="text-[2rem] font-bold tracking-tight text-foreground sm:text-[2.35rem]">
                  {step === "identity" && "Créer votre compte"}
                  {step === "contact" && "Vos coordonnées"}
                  {step === "verify" && "Vérifiez votre e-mail"}
                  {step === "credentials" && "Choisissez un mot de passe"}
                  {step === "done" && "Compte créé avec succès"}
                </h2>
                <p className="mt-2 text-muted-foreground">
                  {step === "identity" && "Étape 1 sur 4 — Présentez-vous."}
                  {step === "contact" && "Étape 2 sur 4 — E-mail et téléphone."}
                  {step === "verify" && "Étape 3 sur 4 — Saisissez le code reçu par e-mail."}
                  {step === "credentials" && "Étape 4 sur 4 — Sécurisez votre compte."}
                  {step === "done" && "Vous pouvez maintenant vous connecter et choisir un abonnement."}
                </p>

                {step !== "done" && (
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-secondary/30">
                    <div
                      className="h-full rounded-full bg-ct-green transition-all duration-300"
                      style={{ width: `${Math.max(progress, 8)}%` }}
                    />
                  </div>
                )}
              </div>

              {error && step !== "done" && (
                <motion.div
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mb-4 flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3.5"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                  <p className="text-sm leading-relaxed text-red-700">{error}</p>
                </motion.div>
              )}

              {/* STEP 1: identity */}
              {step === "identity" && (
                <form
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void goToContact();
                  }}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-name" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Nom complet
                    </Label>
                    <div className="relative">
                      <User className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                      <Input
                        id="signup-name"
                        value={name}
                        onChange={(e) => {
                          setName(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="Jean Dupont"
                        className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 shadow-none focus:border-ct-green/25 focus:bg-white"
                        autoFocus
                        required
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Catégorie
                    </Label>
                    <Select value={category} onValueChange={setCategory}>
                      <SelectTrigger className="h-11 rounded-lg">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {categoryOptions.map((c) => (
                          <SelectItem key={c.value} value={c.value}>
                            {c.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <Button
                    type="submit"
                    className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light"
                  >
                    Continuer <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </form>
              )}

              {/* STEP 2: contact */}
              {step === "contact" && (
                <form
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void requestOtpAndProceed();
                  }}
                >
                  <div className="space-y-1.5">
                    <Label htmlFor="signup-email" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Adresse e-mail
                    </Label>
                    <div className="relative">
                      <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                      <Input
                        id="signup-email"
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="vous@exemple.com"
                        className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 shadow-none focus:border-ct-green/25 focus:bg-white"
                        autoFocus
                        required
                      />
                    </div>
                    {emailDomainOrgMatch ? (
                      <p className="text-xs text-ct-green">
                        Votre domaine e-mail sera rattaché automatiquement à votre organisation
                        à la création du compte.
                      </p>
                    ) : null}
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-phone" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Téléphone
                    </Label>
                    <div className="relative">
                      <Phone className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                      <Input
                        id="signup-phone"
                        type="tel"
                        value={phone}
                        onChange={(e) => {
                          setPhone(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="+237 6 XX XX XX XX"
                        className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 shadow-none focus:border-ct-green/25 focus:bg-white"
                        required
                      />
                    </div>
                  </div>

                  {isInstitutionalSubscriberCategory(category) && (
                    <div className="space-y-1.5">
                      <Label className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                        Organisation (recommandé)
                      </Label>
                      <OrganizationCombobox
                        value={organizationId}
                        subscriberCategory={category}
                        onChange={(nextOrganizationId, organizationName) => {
                          setOrganizationId(nextOrganizationId);
                          setCompany(organizationName);
                        }}
                        placeholder="Rechercher votre organisation…"
                      />
                    </div>
                  )}

                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 flex-1 rounded-lg"
                      onClick={() => {
                        setStep("identity");
                        setError(null);
                      }}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" /> Retour
                    </Button>
                    <Button
                      type="submit"
                      disabled={otpSending}
                      className="h-11 flex-1 rounded-lg bg-ct-green text-[1rem] font-semibold text-white hover:bg-ct-green-light disabled:opacity-60"
                    >
                      {otpSending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Envoi...
                        </>
                      ) : (
                        <>
                          Recevoir le code <ArrowRight className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}

              {/* STEP 3: OTP */}
              {step === "verify" && (
                <form
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void verifyOtpAndProceed();
                  }}
                >
                  <div className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-4 w-4 text-ct-green/60" />
                    <span>{email}</span>
                  </div>
                  <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                    {otpCode.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => {
                          otpRefs.current[i] = el;
                        }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        className="h-12 w-11 rounded-lg border border-border/80 text-center text-xl font-semibold transition-all focus:border-ct-green/40 focus:outline-none focus:ring-2 focus:ring-ct-green/15"
                        autoFocus={i === 0}
                      />
                    ))}
                  </div>
                  <div className="text-center text-xs text-muted-foreground">
                    {resendCooldown > 0 ? (
                      <span>Renvoi possible dans {resendCooldown} s</span>
                    ) : (
                      <button
                        type="button"
                        onClick={resendOtp}
                        disabled={otpSending}
                        className="font-semibold text-ct-green hover:underline disabled:opacity-50"
                      >
                        {otpSending ? "Envoi..." : "Renvoyer le code"}
                      </button>
                    )}
                  </div>
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 flex-1 rounded-lg"
                      onClick={() => {
                        setStep("contact");
                        setError(null);
                      }}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" /> Modifier l'e-mail
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting || otpCode.join("").length !== 6}
                      className="h-11 flex-1 rounded-lg bg-ct-green text-[1rem] font-semibold text-white hover:bg-ct-green-light disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Vérification...
                        </>
                      ) : (
                        <>
                          Vérifier <Shield className="ml-2 h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </div>
                </form>
              )}

              {/* STEP 4: credentials */}
              {step === "credentials" && (
                <form
                  className="space-y-5"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void completeSignup();
                  }}
                >
                  <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700">
                    <span className="inline-flex items-center gap-1.5">
                      <Check className="h-3.5 w-3.5" /> Adresse e-mail vérifiée
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-pwd" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Mot de passe (6 caractères min.)
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                      <Input
                        id="signup-pwd"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="••••••••"
                        className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 pr-10 shadow-none focus:border-ct-green/25 focus:bg-white"
                        autoFocus
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="signup-pwd2" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Confirmation du mot de passe
                    </Label>
                    <div className="relative">
                      <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                      <Input
                        id="signup-pwd2"
                        type={showPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          if (error) setError(null);
                        }}
                        placeholder="••••••••"
                        className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 shadow-none focus:border-ct-green/25 focus:bg-white"
                        required
                      />
                    </div>
                  </div>

                  <div className="flex gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-11 flex-1 rounded-lg"
                      onClick={() => {
                        setStep("verify");
                        setError(null);
                      }}
                    >
                      <ArrowLeft className="mr-2 h-4 w-4" /> Retour
                    </Button>
                    <Button
                      type="submit"
                      disabled={submitting}
                      className="h-11 flex-1 rounded-lg bg-ct-green text-[1rem] font-semibold text-white hover:bg-ct-green-light disabled:opacity-60"
                    >
                      {submitting ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Création...
                        </>
                      ) : (
                        <>Créer mon compte</>
                      )}
                    </Button>
                  </div>
                </form>
              )}

              {/* STEP 5: done */}
              {step === "done" && (
                <div className="space-y-5">
                  <div className="flex flex-col items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-center">
                    <div className="rounded-full bg-emerald-100 p-3">
                      <Check className="h-7 w-7 text-emerald-600" />
                    </div>
                    <p className="text-sm font-semibold text-emerald-800">
                      Votre compte est créé.
                    </p>
                    <p className="text-xs leading-relaxed text-emerald-700">
                      Vous allez recevoir un e-mail de bienvenue. Pour accéder aux éditions,
                      souscrivez un abonnement après votre première connexion.
                    </p>
                  </div>

                  <Button
                    type="button"
                    onClick={() => router.push("/connexion")}
                    className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white hover:bg-ct-green-light"
                  >
                    Aller à la connexion <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              )}

              {step !== "done" && (
                <div className="mt-7 flex flex-col items-center gap-1.5 rounded-xl border border-border/60 bg-secondary/10 p-3.5 text-center sm:p-4">
                  <Shield className="h-5 w-5 shrink-0 text-ct-gold/80" />
                  <div className="space-y-1">
                    <div className="text-[10px] font-bold uppercase tracking-widest text-foreground/70">
                      Sécurité institutionnelle
                    </div>
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      Votre adresse est vérifiée par code OTP. Nous ne stockons pas votre mot de passe en clair.
                    </p>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
