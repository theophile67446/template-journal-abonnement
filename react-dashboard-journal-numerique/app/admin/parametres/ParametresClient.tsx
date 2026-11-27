"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Database, Globe, Shield, Newspaper, Loader2, Check, AlertCircle } from "lucide-react";

interface Props {
  session: { firstname: string; email: string; roles: string[] };
}

const STRAPI_URL = process.env.NEXT_PUBLIC_STRAPI_URL ?? "";

// ── Paramètre : pages démo kiosque ──────────────────────────────────────────

function KioskDemoPageLimitSetting() {
  const [value, setValue] = useState<number>(5);
  const [original, setOriginal] = useState<number>(5);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/settings?key=kiosk_demo_page_limit")
      .then((r) => r.json())
      .then((data) => {
        const raw = typeof data.value === "number" ? data.value : parseInt(String(data.value ?? "5"), 10);
        const clamped = Math.min(5, Math.max(1, isNaN(raw) ? 5 : raw));
        setValue(clamped);
        setOriginal(clamped);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function handleSave() {
    if (value < 1 || value > 5) {
      setError("La valeur doit être comprise entre 1 et 5.");
      return;
    }
    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: "kiosk_demo_page_limit", value }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json?.error ?? `Erreur ${res.status}`);
      setOriginal(value);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur lors de la sauvegarde.");
    } finally {
      setSaving(false);
    }
  }

  const isDirty = value !== original;

  return (
    <div className="flex flex-col gap-4">
      <div>
        <label className="block text-[13px] font-medium text-[#1d2327] mb-1">
          Nombre de pages accessibles en mode aperçu
        </label>
        <p className="text-[12px] text-gray-500 mb-4 leading-relaxed">
          Les visiteurs non-abonnés peuvent consulter ce nombre de pages avant d&apos;être invités à
          s&apos;abonner. Valeur entre 1 et 5 (maximum technique).
        </p>

        <div className="flex items-center gap-4 flex-wrap">
          {loading ? (
            <div className="w-20 h-9 bg-gray-100 rounded-lg animate-pulse" />
          ) : (
            <input
              type="number"
              min={1}
              max={5}
              value={value}
              onChange={(e) => {
                const v = parseInt(e.target.value, 10);
                setValue(isNaN(v) ? 1 : Math.min(5, Math.max(1, v)));
                setError(null);
                setSuccess(false);
              }}
              className="w-20 px-3 py-2 border border-gray-200 rounded-lg text-sm text-center font-semibold text-[#1d2327] focus:outline-none focus:border-[#1d2327] focus:ring-1 focus:ring-[#1d2327]"
            />
          )}
          <span className="text-[13px] text-gray-500">page{value > 1 ? "s" : ""} en aperçu</span>

          {/* Visualisation pages */}
          {!loading && (
            <div className="flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => (
                <div
                  key={i}
                  title={`Page ${i + 1}${i < value ? " — accessible" : " — verrouillée"}`}
                  className={`w-6 h-8 rounded-sm border-2 flex items-center justify-center text-[9px] font-bold transition-all ${
                    i < value
                      ? "bg-[#0A8A43] border-[#0A8A43] text-white"
                      : "bg-gray-100 border-gray-200 text-gray-400"
                  }`}
                >
                  {i + 1}
                </div>
              ))}
              <span className="ml-2 text-[11px] text-gray-400">
                {value === 5 ? "Toutes les pages démo" : `Pages 1 à ${value} libres`}
              </span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-[12px] text-red-600 bg-red-50 border border-red-200 rounded-lg px-3 py-2">
          <AlertCircle size={13} className="shrink-0" /> {error}
        </div>
      )}
      {success && (
        <div className="flex items-center gap-2 text-[12px] text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
          <Check size={13} className="shrink-0" /> Paramètre enregistré — pris en compte immédiatement.
        </div>
      )}

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || loading || !isDirty}
          className="inline-flex items-center gap-2 px-4 py-2 bg-[#1d2327] hover:bg-black text-white text-[13px] font-medium rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {saving ? <Loader2 size={13} className="animate-spin" /> : <Check size={13} />}
          {saving ? "Enregistrement…" : "Enregistrer"}
        </button>
        {isDirty && !saving && (
          <span className="text-[11px] text-amber-600 font-medium">Modifications non sauvegardées</span>
        )}
      </div>
    </div>
  );
}

// ── Composant principal ──────────────────────────────────────────────────────

export default function ParametresClient({ session }: Props) {
  const links = [
    {
      label: "Strapi Admin (strapi-journal-numerique)",
      href: `${STRAPI_URL || "https://srv1603650.hstgr.cloud:1338"}/admin`,
      icon: Database,
      desc: "Interface Strapi native (backup)",
    },
    {
      label: "Site éditorial next-journal-numerique",
      href: "https://srv1603650.hstgr.cloud:444",
      icon: Globe,
      desc: "Le site public Cameroon Tribune",
    },
  ];

  return (
    <div className="max-w-3xl space-y-6">
      {/* Session */}
      <div className="bg-white border border-gray-100 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <Shield size={16} className="text-gray-500" />
          <h2 className="font-semibold text-[#1d2327] text-[14px]">Session active</h2>
        </div>
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div>
            <p className="text-gray-500 text-[12px] mb-1">Prénom</p>
            <p className="font-medium text-[#1d2327]">{session.firstname}</p>
          </div>
          <div>
            <p className="text-gray-500 text-[12px] mb-1">Email</p>
            <p className="font-medium text-[#1d2327]">{session.email}</p>
          </div>
          <div>
            <p className="text-gray-500 text-[12px] mb-1">Rôles Strapi</p>
            <div className="flex gap-2 flex-wrap">
              {session.roles.map((r) => (
                <span key={r} className="text-[11px] bg-gray-100 text-gray-500 px-2 py-0.5 rounded-full font-medium">
                  {r}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Kiosque numérique */}
      <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center gap-2">
          <Newspaper size={16} className="text-gray-500" />
          <h2 className="font-semibold text-[#1d2327] text-[14px]">Kiosque numérique</h2>
        </div>
        <div className="p-6">
          <KioskDemoPageLimitSetting />
        </div>
      </div>

      {/* Accès rapides */}
      <div className="bg-white border border-gray-100 rounded-xl p-6">
        <div className="flex items-center gap-2 mb-4">
          <ExternalLink size={16} className="text-gray-500" />
          <h2 className="font-semibold text-[#1d2327] text-[14px]">Accès rapides</h2>
        </div>
        <div className="space-y-3">
          {links.map((link) => (
            <a
              key={link.href}
              href={link.href}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-4 p-4 border border-gray-100 rounded-lg hover:border-gray-300 hover:bg-gray-50/50 transition-all group"
            >
              <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center shrink-0">
                <link.icon size={16} className="text-gray-500" />
              </div>
              <div className="flex-1">
                <p className="font-medium text-[#1d2327] text-[13px]">{link.label}</p>
                <p className="text-[12px] text-gray-500">{link.desc}</p>
              </div>
              <ExternalLink size={14} className="text-gray-400 shrink-0" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}
