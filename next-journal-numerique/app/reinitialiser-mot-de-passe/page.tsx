"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { KeyRound, AlertCircle, CheckCircle2, Loader2, Eye, EyeOff } from "lucide-react";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png";

function ResetForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const emailParam = searchParams.get("email");

  // Étape 1 : saisie email
  const [email, setEmail] = useState(emailParam ?? "");
  const [step1Loading, setStep1Loading] = useState(false);
  const [step1Done, setStep1Done] = useState(false);
  const [step1Error, setStep1Error] = useState<string | null>(null);

  // Étape 2 : token + nouveau mot de passe
  const [resetToken, setResetToken] = useState(token ?? "");
  const [newPassword, setNewPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [step2Loading, setStep2Loading] = useState(false);
  const [step2Done, setStep2Done] = useState(false);
  const [step2Error, setStep2Error] = useState<string | null>(null);

  async function requestReset(e: React.FormEvent) {
    e.preventDefault();
    setStep1Error(null);
    setStep1Loading(true);
    const res = await fetch("/api/auth/reset-password/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    setStep1Loading(false);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      setStep1Error(data?.error ?? "Erreur lors de l'envoi.");
      return;
    }
    setStep1Done(true);
  }

  async function confirmReset(e: React.FormEvent) {
    e.preventDefault();
    setStep2Error(null);
    if (newPassword.length < 6) {
      setStep2Error("Le mot de passe doit contenir au moins 6 caractères.");
      return;
    }
    setStep2Loading(true);
    const res = await fetch("/api/auth/reset-password/confirm", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase(), token: resetToken.trim().toUpperCase(), newPassword }),
    });
    setStep2Loading(false);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      setStep2Error(data?.error ?? "Token invalide ou expiré.");
      return;
    }
    setStep2Done(true);
  }

  return (
    <div className="min-h-screen bg-[#F9F9F7] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <Link href="/">
            <img src={LOGO_URL} alt="Cameroon Tribune" className="h-12 object-contain" />
          </Link>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-[#0A8A43]/10 rounded-xl flex items-center justify-center">
              <KeyRound className="w-5 h-5 text-[#0A8A43]" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-[#1D2939]">Réinitialiser le mot de passe</h1>
            </div>
          </div>

          {/* Étape 2 réussie */}
          {step2Done && (
            <div className="text-center py-4">
              <CheckCircle2 className="w-14 h-14 text-[#0A8A43] mx-auto mb-3" />
              <p className="font-bold text-[#1D2939] mb-1">Mot de passe mis à jour !</p>
              <p className="text-sm text-gray-500 mb-5">Vous pouvez maintenant vous connecter.</p>
              <Link href="/connexion" className="px-6 py-3 bg-[#0A8A43] text-white rounded-xl text-sm font-bold hover:bg-[#066833]">
                Se connecter
              </Link>
            </div>
          )}

          {/* Étape 1 : email */}
          {!step2Done && !step1Done && !token && (
            <form onSubmit={requestReset} className="space-y-5">
              <p className="text-sm text-gray-500">
                Saisissez votre adresse e-mail. Vous recevrez un code de réinitialisation.
              </p>
              {step1Error && (
                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-xl p-3">
                  <AlertCircle className="w-4 h-4" /> {step1Error}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1.5">Adresse e-mail</label>
                <input
                  type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                  placeholder="vous@exemple.com"
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43]"
                />
              </div>
              <button type="submit" disabled={step1Loading} className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#0A8A43] text-white font-bold rounded-xl hover:bg-[#066833] disabled:opacity-60">
                {step1Loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Envoyer le code
              </button>
            </form>
          )}

          {/* Étape 1 réussie → afficher form token */}
          {!step2Done && (step1Done || token) && (
            <form onSubmit={confirmReset} className="space-y-5">
              {step1Done && (
                <div className="flex items-center gap-2 text-[#0A8A43] text-sm bg-[#0A8A43]/5 rounded-xl p-3">
                  <CheckCircle2 className="w-4 h-4" />
                  Un code a été envoyé à {email}
                </div>
              )}
              {step2Error && (
                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-xl p-3">
                  <AlertCircle className="w-4 h-4" /> {step2Error}
                </div>
              )}
              {!emailParam && (
                <div>
                  <label className="block text-sm font-medium mb-1.5">Adresse e-mail</label>
                  <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43]" />
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1.5">Code de réinitialisation</label>
                <input type="text" required value={resetToken} onChange={(e) => setResetToken(e.target.value.toUpperCase())}
                  placeholder="Ex: ABC123" maxLength={8}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm font-mono tracking-widest focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43]" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Nouveau mot de passe</label>
                <div className="relative">
                  <input type={showPassword ? "text" : "password"} required value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)} minLength={6} placeholder="Min. 6 caractères"
                    className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 focus:border-[#0A8A43]" />
                  <button type="button" onClick={() => setShowPassword(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" tabIndex={-1}>
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <button type="submit" disabled={step2Loading} className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#0A8A43] text-white font-bold rounded-xl hover:bg-[#066833] disabled:opacity-60">
                {step2Loading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                Réinitialiser le mot de passe
              </button>
            </form>
          )}
        </div>

        <div className="mt-6 text-center">
          <Link href="/connexion" className="text-xs text-gray-400 hover:text-gray-600">
            ← Retour à la connexion
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-[#0A8A43]" /></div>}>
      <ResetForm />
    </Suspense>
  );
}
