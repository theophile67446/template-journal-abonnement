"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Phone,
  UserPlus,
  AlertCircle,
  Loader2,
  CheckCircle2,
} from "lucide-react";
import AuthLayout from "./AuthLayout";

function SocialButtons() {
  return (
    <div className="space-y-3 mb-6">
      <button
        type="button"
        disabled
        className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-60 disabled:cursor-not-allowed transition-colors text-sm font-medium text-[#1D2939]"
      >
        <svg className="w-5 h-5" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
          />
          <path
            fill="#34A853"
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
          />
          <path
            fill="#FBBC05"
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
          />
          <path
            fill="#EA4335"
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
          />
        </svg>
        Continuer avec Google
      </button>
      <button
        type="button"
        disabled
        className="w-full flex items-center justify-center gap-3 px-4 py-3 bg-[#1877F2] hover:bg-[#166FE5] disabled:opacity-60 disabled:cursor-not-allowed rounded-lg transition-colors text-sm font-medium text-white"
      >
        <svg className="w-5 h-5 fill-white" viewBox="0 0 24 24">
          <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
        </svg>
        Continuer avec Facebook
      </button>
    </div>
  );
}

function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;

  const strength =
    password.length >= 12 ? 4 : password.length >= 8 ? 3 : password.length >= 6 ? 2 : 1;

  const labels: Record<number, { text: string; color: string }> = {
    1: { text: "Trop court", color: "#F21F26" },
    2: { text: "Faible", color: "#E8C21A" },
    3: { text: "Correct", color: "#1FA9E1" },
    4: { text: "Fort", color: "#0A8A43" },
  };

  const { text, color } = labels[strength];

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex gap-1">
        {[1, 2, 3, 4].map((level) => (
          <div
            key={level}
            className="flex-1 h-1 rounded-full transition-colors"
            style={{
              backgroundColor: level <= strength ? color : "#E4E7EC",
            }}
          />
        ))}
      </div>
      <p className="text-[10px] text-[#667085]">{text}</p>
    </div>
  );
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const returnUrl = searchParams.get("returnUrl") || "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [acceptCgu, setAcceptCgu] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password !== confirm) {
      setError("Les mots de passe ne correspondent pas.");
      return;
    }
    if (password.length < 6) {
      setError("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    if (!acceptCgu) {
      setError("Vous devez accepter les conditions d'utilisation.");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          phone: phone.trim() || null,
        }),
        cache: "no-store",
      });

      const data = await res.json().catch(() => null);

      if (!res.ok || !data?.ok) {
        setError(data?.error ?? "Erreur lors de la création du compte.");
        setLoading(false);
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        const safe = returnUrl.startsWith("/") && !returnUrl.startsWith("//") ? returnUrl : "/";
        router.push(safe);
        router.refresh();
      }, 2000);
    } catch {
      setError("Erreur réseau. Veuillez réessayer.");
      setLoading(false);
    }
  }

  if (success) {
    return (
      <AuthLayout
        title="Compte créé !"
        subtitle="Votre compte a été créé avec succès."
        activeTab="register"
      >
        <div className="text-center py-6">
          <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 relative">
            <CheckCircle2 className="w-12 h-12 text-[#0A8A43]" />
            <div className="absolute inset-0 rounded-full border-4 border-[#0A8A43]/20 animate-ping" />
          </div>
          <h2 className="text-xl font-bold text-[#1D2939] mb-3">
            Bienvenue chez Cameroon Tribune
          </h2>
          <p className="text-sm text-[#667085] mb-6">
            Redirection en cours…
          </p>
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-6 py-3 bg-[#0A8A43] hover:bg-[#066833] text-white font-bold rounded-lg transition-colors"
          >
            Accéder à l'accueil
          </Link>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Rejoignez Cameroon Tribune et accédez à tous les contenus numériques"
      activeTab="register"
    >
      <SocialButtons />

      <div className="flex items-center gap-4 mb-6">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-xs text-[#667085] font-medium">ou par e-mail</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-3 bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 text-sm">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label
            className="block text-sm font-medium text-[#1D2939] mb-1.5"
            htmlFor="name"
          >
            Nom complet <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <User className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
            <input
              id="name"
              type="text"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Jean Kamdem"
              className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all placeholder-gray-400"
            />
          </div>
        </div>

        <div>
          <label
            className="block text-sm font-medium text-[#1D2939] mb-1.5"
            htmlFor="signup-email"
          >
            Adresse e-mail <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
            <input
              id="signup-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vous@exemple.com"
              className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all placeholder-gray-400"
            />
          </div>
        </div>

        <div>
          <label
            className="block text-sm font-medium text-[#1D2939] mb-1.5"
            htmlFor="phone"
          >
            Téléphone <span className="text-gray-400 font-normal">(optionnel)</span>
          </label>
          <div className="relative">
            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
            <input
              id="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+237 6XX XXX XXX"
              className="w-full pl-11 pr-4 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all placeholder-gray-400"
            />
          </div>
        </div>

        <div>
          <label
            className="block text-sm font-medium text-[#1D2939] mb-1.5"
            htmlFor="signup-password"
          >
            Mot de passe <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
            <input
              id="signup-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Min. 6 caractères"
              className="w-full pl-11 pr-12 py-3 bg-white border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all placeholder-gray-400"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#667085] hover:text-[#1D2939] p-1"
              tabIndex={-1}
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
          <PasswordStrength password={password} />
        </div>

        <div>
          <label
            className="block text-sm font-medium text-[#1D2939] mb-1.5"
            htmlFor="confirm"
          >
            Confirmer le mot de passe <span className="text-red-500">*</span>
          </label>
          <div className="relative">
            <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[#667085]" />
            <input
              id="confirm"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              required
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              placeholder="••••••••"
              className={`w-full pl-11 pr-4 py-3 bg-white border rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43] focus:border-transparent transition-all placeholder-gray-400 ${
                confirm && confirm !== password
                  ? "border-red-300 focus:ring-red-200"
                  : "border-gray-300"
              }`}
            />
          </div>
          {confirm && confirm !== password && (
            <p className="mt-1 text-xs text-red-500">
              Les mots de passe ne correspondent pas.
            </p>
          )}
        </div>

        <div className="flex items-start gap-2 pt-1">
          <input
            id="cgu"
            type="checkbox"
            required
            checked={acceptCgu}
            onChange={(e) => setAcceptCgu(e.target.checked)}
            className="w-4 h-4 mt-0.5 rounded border-gray-300 text-[#0A8A43] focus:ring-[#0A8A43]"
          />
          <label htmlFor="cgu" className="text-xs text-[#667085] leading-relaxed">
            J'accepte les{" "}
            <Link href="/cgu" className="text-[#0A8A43] hover:underline font-medium">
              conditions d'utilisation
            </Link>{" "}
            et la{" "}
            <Link href="/privacy" className="text-[#0A8A43] hover:underline font-medium">
              politique de confidentialité
            </Link>
            .
          </label>
        </div>

        <button
          type="submit"
          disabled={loading || (!!confirm && confirm !== password)}
          className="w-full py-3.5 bg-[#0A8A43] hover:bg-[#066833] disabled:bg-[#0A8A43]/60 text-white font-bold rounded-lg transition-colors shadow-md flex items-center justify-center gap-2 mt-2"
        >
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <UserPlus className="w-4 h-4" />
          )}
          {loading ? "Création en cours…" : "Créer mon compte"}
        </button>
      </form>

      <div className="mt-6 text-center text-sm text-[#667085]">
        Déjà abonné ?{" "}
        <Link
          href="/connexion"
          className="text-[#0A8A43] font-bold hover:underline"
        >
          Se connecter
        </Link>
      </div>
    </AuthLayout>
  );
}

export default function CtSignupPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-[#F8F8F5]">
          <Loader2 className="w-6 h-6 animate-spin text-[#0A8A43]" />
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
