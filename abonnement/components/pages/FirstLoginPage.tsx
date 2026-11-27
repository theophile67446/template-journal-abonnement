"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import {
    CheckCircle2,
    Eye,
    EyeOff,
    KeyRound,
    Lock,
    AlertTriangle,
    MoveRight,
    PartyPopper,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { resetPasswordRequest, verifyDefaultPasswordRequest } from "@/lib/welcome-email";
import { ASSETS } from "@/lib/data";

type Step = "welcome" | "defaultPassword" | "password" | "success" | "error";

export default function FirstLoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const prefillEmail = searchParams.get("email") ?? "";
    const token = searchParams.get("token") ?? "";

    const [step, setStep] = useState<Step>(token ? "welcome" : "error");
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [defaultPassword, setDefaultPassword] = useState("");
    const [showDefaultPassword, setShowDefaultPassword] = useState(false);
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);

    async function handleVerifyDefaultPassword(e: React.FormEvent) {
        e.preventDefault();

        if (!defaultPassword.trim()) {
            toast.error("Veuillez saisir le mot de passe par défaut reçu par e-mail.");
            return;
        }

        setLoading(true);
        try {
            await verifyDefaultPasswordRequest({
                email: prefillEmail,
                token,
                defaultPassword: defaultPassword.trim(),
            });
            setStep("password");
            toast.success("Mot de passe par défaut vérifié.");
        } catch (err) {
            const msg = err instanceof Error ? err.message : "Mot de passe par défaut incorrect.";
            toast.error(msg);
        } finally {
            setLoading(false);
        }
    }

    async function handleSetPassword(e: React.FormEvent) {
        e.preventDefault();

        if (newPassword.length < 6 || /\s/.test(newPassword)) {
            toast.error("Le mot de passe doit contenir au moins 6 caractères, sans espace.");
            return;
        }
        if (newPassword !== confirmPassword) {
            toast.error("Les mots de passe ne correspondent pas.");
            return;
        }

        setLoading(true);
        try {
            await resetPasswordRequest({
                email: prefillEmail,
                token,
                newPassword,
                defaultPassword: defaultPassword.trim(),
            });
            setStep("success");
            toast.success("Mot de passe créé avec succès !");
        } catch (err) {
            const msg = err instanceof Error ? err.message : "Erreur lors de la création du mot de passe.";
            if (msg.includes("expiré") || msg.includes("invalide")) {
                toast.error("Ce lien a expiré ou est invalide. Veuillez contacter le support.");
            } else {
                toast.error(msg);
            }
        } finally {
            setLoading(false);
        }
    }

    function goToLogin() {
        router.push("/connexion");
    }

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
                                    <span className="block">Première connexion</span>
                                    <span className="mt-2 block text-ct-gold/90">sécurisée.</span>
                                </h1>
                                <p className="max-w-md text-lg font-light leading-relaxed text-white/70">
                                    Créez votre mot de passe personnel pour accéder à vos éditions numériques.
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

                            {/* Steps indicator */}
                            <div className="mb-7 flex items-center gap-2">
                                {(["welcome", "defaultPassword", "password", "success"] as const).map((s, i) => (
                                    <div key={s} className="flex items-center gap-2">
                                        <div
                                            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${step === s
                                                ? "bg-ct-green text-white"
                                                : (["welcome", "defaultPassword", "password", "success"].indexOf(step) > i)
                                                    ? "bg-ct-green/20 text-ct-green"
                                                    : "bg-gray-200 text-gray-400"
                                                }`}
                                        >
                                            {["welcome", "defaultPassword", "password", "success"].indexOf(step) > i ? (
                                                <CheckCircle2 className="h-4 w-4" />
                                            ) : (
                                                i + 1
                                            )}
                                        </div>
                                        {i < 3 && (
                                            <div className={`h-0.5 w-6 rounded-full transition-colors ${["welcome", "defaultPassword", "password", "success"].indexOf(step) > i
                                                ? "bg-ct-green/30"
                                                : "bg-gray-200"
                                                }`} />
                                        )}
                                    </div>
                                ))}
                            </div>

                            <AnimatePresence mode="wait">
                                {/* Error: no token */}
                                {step === "error" && (
                                    <motion.div
                                        key="error"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <div className="mb-7 border-b border-border/60 pb-5 text-left">
                                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-red-100">
                                                <AlertTriangle className="h-6 w-6 text-red-500" />
                                            </div>
                                            <h2 className="text-[2rem] font-bold tracking-tight text-foreground sm:text-[2.35rem]">
                                                Lien invalide
                                            </h2>
                                            <p className="mt-2.5 text-muted-foreground leading-relaxed">
                                                Ce lien de configuration est invalide ou a expiré.
                                                Veuillez utiliser le lien reçu dans votre e-mail de bienvenue,
                                                ou contactez le support pour obtenir un nouveau lien.
                                            </p>
                                        </div>
                                        <Button
                                            onClick={goToLogin}
                                            className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light"
                                        >
                                            Retour à la connexion
                                        </Button>
                                    </motion.div>
                                )}

                                {/* Step 1: Welcome */}
                                {step === "welcome" && (
                                    <motion.div
                                        key="welcome"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <div className="mb-7 border-b border-border/60 pb-5 text-left">
                                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-ct-gold/10">
                                                <PartyPopper className="h-6 w-6 text-ct-gold" />
                                            </div>
                                            <h2 className="text-[2rem] font-bold tracking-tight text-foreground sm:text-[2.35rem]">
                                                Bienvenue !
                                            </h2>
                                            <p className="mt-2.5 text-muted-foreground leading-relaxed">
                                                Votre compte Cameroon Tribune a été créé par notre équipe.
                                                Pour finaliser votre inscription, <strong>créez votre mot de passe personnel</strong>.
                                            </p>
                                        </div>

                                        {prefillEmail && (
                                            <div className="mb-5 rounded-lg border border-border/60 bg-secondary/10 p-3">
                                                <p className="text-sm text-muted-foreground">
                                                    Compte : <strong className="text-foreground">{prefillEmail}</strong>
                                                </p>
                                            </div>
                                        )}

                                        <Button
                                            onClick={() => setStep("defaultPassword")}
                                            className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light"
                                        >
                                            Créer mon mot de passe
                                            <MoveRight className="ml-2 h-4 w-4" />
                                        </Button>
                                    </motion.div>
                                )}

                                {step === "defaultPassword" && (
                                    <motion.div
                                        key="defaultPassword"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <div className="mb-7 border-b border-border/60 pb-5 text-left">
                                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-ct-green/10">
                                                <KeyRound className="h-6 w-6 text-ct-green" />
                                            </div>
                                            <h2 className="text-[2rem] font-bold tracking-tight text-foreground sm:text-[2.35rem]">
                                                Vérification du compte
                                            </h2>
                                            <p className="mt-2.5 text-muted-foreground leading-relaxed">
                                                Saisissez le mot de passe par défaut reçu par e-mail avant de créer votre mot de passe personnel.
                                            </p>
                                        </div>

                                        <form onSubmit={handleVerifyDefaultPassword} className="space-y-5">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="fl-default-pw" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                                                    Mot de passe par défaut
                                                </Label>
                                                <div className="relative">
                                                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                                                    <Input
                                                        id="fl-default-pw"
                                                        type={showDefaultPassword ? "text" : "password"}
                                                        value={defaultPassword}
                                                        onChange={(e) => setDefaultPassword(e.target.value)}
                                                        placeholder="Code reçu par e-mail"
                                                        className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 pr-10 font-mono shadow-none transition-all duration-200 focus:border-ct-green/25 focus:bg-white"
                                                        required
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => setShowDefaultPassword(!showDefaultPassword)}
                                                        className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                                                    >
                                                        {showDefaultPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                                                    </button>
                                                </div>
                                            </div>

                                            <Button
                                                type="submit"
                                                disabled={loading || !defaultPassword.trim()}
                                                className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light disabled:opacity-60"
                                            >
                                                {loading ? "Vérification..." : "Continuer"}
                                                <MoveRight className="ml-2 h-4 w-4" />
                                            </Button>
                                        </form>
                                    </motion.div>
                                )}

                                {/* Step 2: Password change */}
                                {step === "password" && (
                                    <motion.div
                                        key="password"
                                        initial={{ opacity: 0, x: 20 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: -20 }}
                                        transition={{ duration: 0.3 }}
                                    >
                                        <div className="mb-7 border-b border-border/60 pb-5 text-left">
                                            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-ct-green/10">
                                                <KeyRound className="h-6 w-6 text-ct-green" />
                                            </div>
                                            <h2 className="text-[2rem] font-bold tracking-tight text-foreground sm:text-[2.35rem]">
                                                Nouveau mot de passe
                                            </h2>
                                            <p className="mt-2.5 text-muted-foreground">
                                                Choisissez un mot de passe personnel et sécurisé.
                                            </p>
                                        </div>

                                        <form onSubmit={handleSetPassword} className="space-y-5">
                                            <div className="space-y-1.5">
                                                <Label htmlFor="fl-new-pw" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                                                    Nouveau mot de passe
                                                </Label>
                                                <div className="relative">
                                                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                                                    <Input
                                                        id="fl-new-pw"
                                                        type={showNewPassword ? "text" : "password"}
                                                        value={newPassword}
                                                        onChange={(e) => setNewPassword(e.target.value)}
                                                        placeholder="Minimum 6 caractères"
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

                                                {/* Password strength */}
                                                {newPassword.length > 0 && (
                                                    <div className="space-y-1.5 pt-1">
                                                        <div className="flex gap-1">
                                                            {[1, 2, 3, 4].map((level) => (
                                                                <div
                                                                    key={level}
                                                                    className={`h-1.5 flex-1 rounded-full transition-colors ${level <= passwordStrength.score ? passwordStrength.color : "bg-gray-200"
                                                                        }`}
                                                                />
                                                            ))}
                                                        </div>
                                                        <p className="text-[11px] text-muted-foreground">
                                                            Force : <span className="font-semibold">{passwordStrength.label}</span>
                                                        </p>
                                                    </div>
                                                )}
                                            </div>

                                            <div className="space-y-1.5">
                                                <Label htmlFor="fl-confirm-pw" className="text-[11px] font-bold uppercase tracking-[0.12em] text-muted-foreground/80">
                                                    Confirmer le mot de passe
                                                </Label>
                                                <div className="relative">
                                                    <Lock className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground/60" />
                                                    <Input
                                                        id="fl-confirm-pw"
                                                        type={showConfirmPassword ? "text" : "password"}
                                                        value={confirmPassword}
                                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                                        placeholder="Retapez le mot de passe"
                                                        className="h-11 rounded-lg border border-border/80 bg-white/85 pl-10 pr-10 shadow-none transition-all duration-200 focus:border-ct-green/25 focus:bg-white"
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
                                                    <p className="text-xs text-red-500">Les mots de passe ne correspondent pas.</p>
                                                )}
                                            </div>

                                            <div className="space-y-2 rounded-lg border border-border/60 bg-secondary/10 p-3">
                                                <p className="text-xs font-semibold text-foreground/70">Critères requis :</p>
                                                <ul className="space-y-1 text-xs text-muted-foreground">
                                                    {[
                                                        { test: newPassword.length >= 6, label: "Au moins 6 caractères" },
                                                        { test: !/\s/.test(newPassword), label: "Aucun espace" },
                                                    ].map(({ test, label }) => (
                                                        <li key={label} className="flex items-center gap-2">
                                                            <div className={`h-1.5 w-1.5 rounded-full ${test ? "bg-ct-green" : "bg-gray-300"}`} />
                                                            <span className={test ? "text-ct-green font-medium" : ""}>{label}</span>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>

                                            <Button
                                                type="submit"
                                                disabled={loading || newPassword.length < 6 || /\s/.test(newPassword) || newPassword !== confirmPassword}
                                                className="h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light disabled:opacity-60"
                                            >
                                                {loading ? "Enregistrement..." : "Créer mon mot de passe"}
                                                <MoveRight className="ml-2 h-4 w-4" />
                                            </Button>
                                        </form>
                                    </motion.div>
                                )}

                                {/* Step 3: Success */}
                                {step === "success" && (
                                    <motion.div
                                        key="success"
                                        initial={{ opacity: 0, scale: 0.95 }}
                                        animate={{ opacity: 1, scale: 1 }}
                                        transition={{ duration: 0.4 }}
                                        className="text-center"
                                    >
                                        <div className="mb-6 flex justify-center">
                                            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-ct-green/10">
                                                <CheckCircle2 className="h-10 w-10 text-ct-green" />
                                            </div>
                                        </div>

                                        <h2 className="text-[2rem] font-bold tracking-tight text-foreground">
                                            Tout est prêt !
                                        </h2>
                                        <p className="mt-3 text-muted-foreground leading-relaxed">
                                            Votre mot de passe a été créé avec succès.
                                            Vous pouvez maintenant vous connecter pour accéder à toutes vos éditions numériques
                                            du Cameroon Tribune.
                                        </p>

                                        <Button
                                            onClick={goToLogin}
                                            className="mt-8 h-11 w-full rounded-lg bg-ct-green text-[1rem] font-semibold text-white shadow-md shadow-ct-green/15 hover:bg-ct-green-light"
                                        >
                                            Se connecter
                                            <MoveRight className="ml-2 h-4 w-4" />
                                        </Button>
                                    </motion.div>
                                )}
                            </AnimatePresence>
                        </motion.div>
                    </div>
                </div>
            </div>
        </div>
    );
}
