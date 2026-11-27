import { useState } from "react";
import { motion } from "framer-motion";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  MoveRight,
  Shield,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useApp } from "@/contexts/AppContext";
import { ASSETS } from "@/lib/data";

export default function LoginPage() {
  const { login, requestPasswordReset } = useApp();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = login(email, password);
    result.success ? toast.success(result.message) : toast.error(result.message);
  }

  function handleForgotPassword() {
    if (!email.trim()) {
      toast.info("Saisissez d'abord votre adresse e-mail.");
      return;
    }
    const result = requestPasswordReset(email);
    result.success ? toast.success(result.message) : toast.error(result.message);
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
                <h2 className="text-[2.35rem] font-bold tracking-tight text-foreground sm:text-[2.65rem] lg:text-[2.85rem]">Connexion</h2>
                <p className="mt-2.5 text-muted-foreground">
                  Saisissez vos identifiants pour accéder à votre espace sécurisé.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                    Adresse e-mail
                  </Label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                    <Input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nom@cameroontribune.cm"
                      className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 shadow-none transition-all duration-200 focus:border-ct-green/25 focus:bg-white"
                      required
                    />
                  </div>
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
                      Identifiant oublié ?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 pr-10 shadow-none transition-all duration-200 focus:border-ct-green/25 focus:bg-white"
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
                </div>

                <div className="flex items-center space-x-2 py-1">
                  <Checkbox id="remember" className="rounded-md border-border/70" />
                  <label htmlFor="remember" className="text-sm text-muted-foreground cursor-pointer select-none">
                    Rester connecté durant cette session
                  </label>
                </div>

                <Button
                  type="submit"
                  className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light"
                >
                  Se connecter au portail
                  <MoveRight className="ml-2 h-4 w-4" />
                </Button>
              </form>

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
