"use client";

import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  AlertCircle,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  MoveRight,
  Shield,
  KeyRound,
  ArrowLeft,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import { ASSETS } from "@/lib/data";
import { resolvePostLoginNavigation } from "@/lib/returnUrl";

export default function LoginPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, verify2FA } = useApp();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; field: string } | null>(null);

  // 2FA state
  const [twoFAMode, setTwoFAMode] = useState(false);
  const [twoFAEmail, setTwoFAEmail] = useState("");
  const [twoFACode, setTwoFACode] = useState(["", "", "", "", "", ""]);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  const [signupEnabled, setSignupEnabled] = useState<boolean>(false);

  useEffect(() => {
    if (searchParams.get("passwordChanged") === "1") {
      toast.success("Mot de passe mis à jour. Connectez-vous avec votre nouveau mot de passe.");
    }
  }, [searchParams]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/auth/signup-status", { cache: "no-store" });
        const data = await res.json().catch(() => null);
        if (!cancelled) setSignupEnabled(!!data?.enabled);
      } catch {
        if (!cancelled) setSignupEnabled(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleOtpChange(index: number, value: string) {
    if (!/^\d*$/.test(value)) return;
    const newCode = [...twoFACode];
    newCode[index] = value.slice(-1);
    setTwoFACode(newCode);
    if (error) setError(null);
    if (value && index < 5) {
      otpRefs.current[index + 1]?.focus();
    }
  }

  function handleOtpKeyDown(index: number, e: React.KeyboardEvent) {
    if (e.key === "Backspace" && !twoFACode[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  }

  function handleOtpPaste(e: React.ClipboardEvent) {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    const newCode = [...twoFACode];
    for (let i = 0; i < 6; i++) {
      newCode[i] = pasted[i] || "";
    }
    setTwoFACode(newCode);
    const focusIdx = Math.min(pasted.length, 5);
    otpRefs.current[focusIdx]?.focus();
  }

  function navigateAfterLogin(result: {
    view?: "admin" | "user";
    mustChangePassword?: boolean;
  }) {
    const navigation = resolvePostLoginNavigation({
      view: result.view,
      mustChangePassword: result.mustChangePassword,
      returnUrlRaw: searchParams.get("returnUrl"),
      redirectRaw: searchParams.get("redirect"),
    });

    switch (navigation.kind) {
      case "must-change-password":
        router.replace("/changer-mot-de-passe");
        break;
      case "admin":
        router.push("/admin");
        break;
      case "external":
        window.location.href = navigation.url;
        break;
      case "internal":
        router.push(navigation.path);
        break;
      default:
        router.push("/espace-abonne");
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const result = await login(email, password);
      if (result.success) {
        toast.success(result.message);
        navigateAfterLogin({
          view:
            result.view === "admin" || result.view === "user"
              ? result.view
              : undefined,
          mustChangePassword: (result as { mustChangePassword?: boolean }).mustChangePassword,
        });
      } else if ((result as any).mustSetPassword) {
        setError({
          message: result.message,
          field: result.errorField ?? "password",
        });
      } else if (result.requires2FA) {
        setTwoFAMode(true);
        setTwoFAEmail(result.twoFAEmail || email);
        setTwoFACode(["", "", "", "", "", ""]);
      } else {
        setError({ message: result.message, field: result.errorField ?? "general" });
      }
    } catch {
      setError({ message: "Une erreur inattendue s'est produite. Verifiez votre connexion et reessayez.", field: "general" });
    } finally {
      setLoading(false);
    }
  }

  async function handle2FASubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = twoFACode.join("");
    if (code.length !== 6) {
      setError({ message: "Veuillez saisir les 6 chiffres du code.", field: "2fa" });
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const result = await verify2FA(twoFAEmail, code);
      if (result.success) {
        toast.success(result.message);
        router.push("/admin");
      } else {
        setError({ message: result.message, field: "2fa" });
        setTwoFACode(["", "", "", "", "", ""]);
        otpRefs.current[0]?.focus();
      }
    } catch {
      setError({ message: "Erreur de vérification. Veuillez réessayer.", field: "2fa" });
    } finally {
      setLoading(false);
    }
  }

  function handleForgotPassword() {
    const trimmed = email.trim();
    const target = trimmed
      ? `/mot-de-passe-oublie?email=${encodeURIComponent(trimmed)}`
      : "/mot-de-passe-oublie";
    router.push(target);
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-[radial-gradient(circle_at_top_left,oklch(0.98_0.012_84),oklch(0.965_0.008_84)_42%,oklch(0.955_0.01_84)_100%)]">
      <div className="pointer-events-none absolute left-[-10%] top-[-8%] h-[24rem] w-[24rem] rounded-full bg-ct-gold/10 blur-3xl" />
      <div className="pointer-events-none absolute right-[-6%] bottom-[-8%] h-[20rem] w-[20rem] rounded-full bg-ct-green/10 blur-3xl" />

      <div className="relative z-10 flex min-h-screen overflow-hidden">
        {/* Left Section: Branding & Identity */}
        <div className="relative hidden w-[42%] flex-col overflow-hidden lg:flex">
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${ASSETS.loginHero})` }}
          />
          <div className="absolute inset-0 bg-ct-green/95" />
          <div className="absolute inset-0 bg-gradient-to-tr from-black/20 to-transparent" />

          {/* Content Container - Centered vertically and horizontally within its space */}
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
                  <span className="block whitespace-nowrap">L'information de reference,</span>
                  <span className="mt-2 block whitespace-nowrap text-ct-gold/90">au service de l'excellence.</span>
                </h1>
                <p className="max-w-md text-lg font-light leading-relaxed text-white/70">
                  Une plateforme institutionnelle dédiée à la lecture numérique premium et sécurisée.
                </p>
              </div>

            </motion.div>
          </div>

          {/* Footer Info */}
          <div className="absolute bottom-10 left-12 z-10 xl:left-20">
            <div className="text-[11px] font-bold uppercase tracking-[0.2em] text-white/40">
              © 2026 Cameroon Tribune
            </div>
          </div>
        </div>

        {/* Right Section: Form */}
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

              <div className="mb-7 border-b border-border/60 pb-5 text-left">
                {twoFAMode ? (
                  <>
                    <button
                      type="button"
                      onClick={() => { setTwoFAMode(false); setError(null); setTwoFACode(["", "", "", "", "", ""]); }}
                      className="mb-3 flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Retour
                    </button>
                    <h2 className="text-[2.35rem] font-bold tracking-tight text-foreground sm:text-[2.65rem] lg:text-[2.85rem]">Vérification 2FA</h2>
                    <p className="mt-2.5 text-muted-foreground">
                      Saisissez le code à 6 chiffres depuis votre application d'authentification.
                    </p>
                  </>
                ) : (
                  <>
                    <h2 className="text-[2.35rem] font-bold tracking-tight text-foreground sm:text-[2.65rem] lg:text-[2.85rem]">Connexion</h2>
                    <p className="mt-2.5 text-muted-foreground">
                      Saisissez vos identifiants pour accéder à votre espace sécurisé.
                    </p>
                  </>
                )}
              </div>

              {twoFAMode ? (
                <form onSubmit={handle2FASubmit} className="space-y-5">
                  {(error?.field === "2fa" || error?.field === "general") && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3.5"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      <p className="text-sm leading-relaxed text-red-700">{error.message}</p>
                    </motion.div>
                  )}

                  <div className="flex items-center justify-center gap-2.5 py-2">
                    <KeyRound className="h-5 w-5 text-ct-green/60" />
                    <span className="text-sm text-muted-foreground">{twoFAEmail}</span>
                  </div>

                  <div className="flex justify-center gap-2" onPaste={handleOtpPaste}>
                    {twoFACode.map((digit, i) => (
                      <input
                        key={i}
                        ref={(el) => { otpRefs.current[i] = el; }}
                        type="text"
                        inputMode="numeric"
                        maxLength={1}
                        value={digit}
                        onChange={(e) => handleOtpChange(i, e.target.value)}
                        onKeyDown={(e) => handleOtpKeyDown(i, e)}
                        className={`h-12 w-11 rounded-lg border text-center text-xl font-semibold transition-all focus:outline-none focus:ring-2 ${error?.field === "2fa"
                            ? "border-red-300 focus:border-red-400 focus:ring-red-200"
                            : "border-border/80 focus:border-ct-green/40 focus:ring-ct-green/15"
                          }`}
                        autoFocus={i === 0}
                      />
                    ))}
                  </div>

                  <Button
                    type="submit"
                    disabled={loading || twoFACode.join("").length !== 6}
                    className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Vérification...
                      </>
                    ) : (
                      <>
                        Vérifier le code
                        <Shield className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                </form>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  {error?.field === "general" && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="flex items-start gap-3 rounded-lg border border-red-200 bg-red-50 p-3.5"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-500" />
                      <p className="text-sm leading-relaxed text-red-700">{error.message}</p>
                    </motion.div>
                  )}

                  <div className="space-y-1.5">
                    <Label htmlFor="email" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                      Adresse e-mail
                    </Label>
                    <div className="relative">
                      <Mail className={`absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${error?.field === "email" ? "text-red-400" : "text-muted-foreground/60"}`} />
                      <Input
                        id="email"
                        type="email"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); if (error) setError(null); }}
                        placeholder="nom@cameroontribune.cm"
                        className={`h-11 rounded-lg bg-white/85 pl-10 shadow-none transition-all duration-200 focus:bg-white ${error?.field === "email" ? "border-red-400 focus:border-red-400 focus:ring-red-200" : "border border-border/80 focus:border-ct-green/25"}`}
                        required
                      />
                    </div>
                    {error?.field === "email" && (
                      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1.5 text-[13px] text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {error.message}
                      </motion.p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-4">
                      <Label htmlFor="password" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                        Mot de passe
                      </Label>
                      <button
                        type="button"
                        onClick={handleForgotPassword}
                        className="text-xs font-semibold text-ct-green/80 hover:text-ct-green transition-colors"
                      >
                        Identifiant ou mot de passe oublié ?
                      </button>
                    </div>
                    <div className="relative">
                      <Lock className={`absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 ${error?.field === "password" ? "text-red-400" : "text-muted-foreground/60"}`} />
                      <Input
                        id="password"
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => { setPassword(e.target.value); if (error) setError(null); }}
                        placeholder="••••••••"
                        className={`h-11 rounded-lg bg-white/85 pl-10 pr-10 shadow-none transition-all duration-200 focus:bg-white ${error?.field === "password" ? "border-red-400 focus:border-red-400 focus:ring-red-200" : "border border-border/80 focus:border-ct-green/25"}`}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {error?.field === "password" && (
                      <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex items-center gap-1.5 text-[13px] text-red-600">
                        <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                        {error.message}
                      </motion.p>
                    )}
                  </div>

                  <div className="flex items-center space-x-2 py-1">
                    <Checkbox id="remember" className="rounded-md border-border/70" />
                    <label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer select-none">
                      Rester connecté durant cette session
                    </label>
                  </div>

                  <Button
                    type="submit"
                    disabled={loading}
                    className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light disabled:opacity-60"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Connexion en cours...
                      </>
                    ) : (
                      <>
                        Se connecter au portail
                        <MoveRight className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>

                  {signupEnabled && (
                    <div className="pt-1 text-center">
                      <p className="text-sm text-muted-foreground">
                        Pas encore de compte ?{" "}
                        <Link
                          href="/inscription"
                          className="inline-flex items-center gap-1 font-semibold text-ct-green hover:underline"
                        >
                          <UserPlus className="h-3.5 w-3.5" />
                          Créer un compte
                        </Link>
                      </p>
                    </div>
                  )}
                </form>
              )}

              <div className="mt-7 flex flex-col items-center gap-1.5 rounded-xl border border-border/60 bg-secondary/10 p-3.5 text-center sm:p-4">
                <Shield className="h-5 w-5 shrink-0 text-ct-gold/80" />
                <div className="space-y-1">
                  <div className="text-[10px] font-bold uppercase tracking-widest text-foreground/70">Securite Institutionnelle</div>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Vos transactions et sessions de lecture sont cryptées. L'accès est contrôlé pour votre protection.
                  </p>
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
