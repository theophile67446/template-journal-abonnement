"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { REMEMBER_KEY } from "@/components/AdminAuthGuard";

function ConnexionForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const expired = searchParams.get("expired") === "1";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (expired) {
      setInfo(
        "Votre session a expiré pour des raisons de sécurité. Veuillez vous reconnecter."
      );
    }
    try {
      setRememberMe(localStorage.getItem(REMEMBER_KEY) === "1");
    } catch {
      setRememberMe(false);
    }
  }, [expired]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setInfo("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, rememberMe }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Erreur de connexion");

      try {
        if (rememberMe) {
          localStorage.setItem(REMEMBER_KEY, "1");
        } else {
          localStorage.removeItem(REMEMBER_KEY);
        }
      } catch {
        // ignore
      }

      router.push("/admin");
      router.refresh();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Erreur de connexion");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-ct-light">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="flex justify-center mb-3">
            <img
              src="https://d2xsxph8kpxj0f.cloudfront.net/310519663349492546/dP6ryG8nM83DkoDwCxkfJv/logo-cameroon-tribune_21698d13.png"
              alt="Cameroon Tribune"
              className="h-12 w-auto object-contain"
            />
          </div>
          <p className="text-ct-gray text-sm">
            Interface éditoriale — Accès administrateur
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8">
          <h1 className="text-xl font-semibold text-ct-anthracite mb-6">
            Connexion
          </h1>

          {info && (
            <div className="mb-4 bg-amber-50 border border-amber-200 text-amber-900 text-sm px-4 py-3 rounded-lg">
              {info}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-ct-anthracite mb-1.5">
                Adresse email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
                className="w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ct-green/30 focus:border-ct-green transition-colors"
                placeholder="admin@cameroon-tribune.cm"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-ct-anthracite mb-1.5">
                Mot de passe
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-ct-green/30 focus:border-ct-green transition-colors"
                placeholder="••••••••"
              />
            </div>

            <div className="flex items-center gap-2">
              <input
                id="remember-me"
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-gray-300 text-ct-green focus:ring-ct-green/30"
              />
              <label
                htmlFor="remember-me"
                className="text-sm text-ct-anthracite cursor-pointer"
              >
                Se rappeler de moi (30 jours)
              </label>
            </div>

            {error && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-ct-green hover:bg-ct-green-deep text-white font-medium py-2.5 rounded-lg transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? "Connexion…" : "Se connecter"}
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-ct-gray mt-6">
          Accès réservé aux administrateurs SOPECAM
        </p>
      </div>
    </div>
  );
}

export default function ConnexionPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-ct-light text-sm text-ct-gray">
          Chargement…
        </div>
      }
    >
      <ConnexionForm />
    </Suspense>
  );
}
