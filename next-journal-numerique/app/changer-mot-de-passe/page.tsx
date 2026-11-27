"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, CheckCircle2, AlertCircle, Loader2, Eye, EyeOff } from "lucide-react";

const LOGO_URL =
  "https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png";

export default function ChangerMotDePassePage() {
  const router = useRouter();
  const [current, setCurrent] = useState("");
  const [newPwd, setNewPwd] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (newPwd !== confirm) { setError("Les mots de passe ne correspondent pas."); return; }
    if (newPwd.length < 6) { setError("Minimum 6 caractères."); return; }
    setLoading(true);
    const res = await fetch("/api/auth/change-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ currentPassword: current, newPassword: newPwd }),
      cache: "no-store",
    });
    setLoading(false);
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) { setError(data?.error ?? "Erreur lors du changement."); return; }
    setDone(true);
    setTimeout(() => router.push("/mon-compte"), 2000);
  }

  return (
    <div className="min-h-screen bg-[#F9F9F7] flex flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <img src={LOGO_URL} alt="Cameroon Tribune" className="h-12 object-contain" />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-[#0A8A43]/10 rounded-xl flex items-center justify-center">
              <Lock className="w-5 h-5 text-[#0A8A43]" />
            </div>
            <h1 className="text-xl font-bold text-[#1D2939]">Changer le mot de passe</h1>
          </div>

          {done ? (
            <div className="text-center py-4">
              <CheckCircle2 className="w-12 h-12 text-[#0A8A43] mx-auto mb-3" />
              <p className="font-bold text-[#1D2939]">Mot de passe modifié !</p>
              <p className="text-sm text-gray-500 mt-1">Redirection…</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 rounded-xl p-3">
                  <AlertCircle className="w-4 h-4" /> {error}
                </div>
              )}
              <div>
                <label className="block text-sm font-medium mb-1.5">Mot de passe actuel</label>
                <input type={showPwd ? "text" : "password"} value={current} onChange={e => setCurrent(e.target.value)}
                  className="w-full px-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Nouveau mot de passe</label>
                <div className="relative">
                  <input type={showPwd ? "text" : "password"} required value={newPwd} onChange={e => setNewPwd(e.target.value)} minLength={6}
                    className="w-full px-4 py-3 pr-12 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30" />
                  <button type="button" onClick={() => setShowPwd(v => !v)} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400" tabIndex={-1}>
                    {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1.5">Confirmer</label>
                <input type={showPwd ? "text" : "password"} required value={confirm} onChange={e => setConfirm(e.target.value)}
                  className={`w-full px-4 py-3 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#0A8A43]/30 ${confirm && confirm !== newPwd ? "border-red-300" : "border-gray-200"}`} />
              </div>
              <button type="submit" disabled={loading}
                className="w-full flex items-center justify-center gap-2 py-3.5 bg-[#0A8A43] text-white font-bold rounded-xl hover:bg-[#066833] disabled:opacity-60 mt-2">
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Lock className="w-4 h-4" />}
                Mettre à jour
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
