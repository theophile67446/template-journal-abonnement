"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RotateCcw, Loader2, AlertTriangle } from "lucide-react";

export default function RelaunchButton({ documentId, title }: { documentId: string; title: string }) {
  const router = useRouter();
  const [confirm, setConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function relaunch() {
    setConfirm(false);
    setLoading(true);
    setMsg(null);
    const res = await fetch(`/api/newsletter/campaigns/${documentId}/dispatch`, { method: "POST" });
    const json = await res.json().catch(() => ({}));
    if (res.ok) {
      setMsg({ ok: true, text: `Envoi relancé — ${json.sent ?? 0} email(s) envoyé(s).` });
      router.refresh();
    } else {
      const err = json?.error?.message ?? json?.message ?? "Erreur lors de la relance.";
      setMsg({ ok: false, text: String(err) });
    }
    setLoading(false);
  }

  return (
    <>
      <div className="flex flex-col items-end gap-1">
        <button
          type="button"
          onClick={() => setConfirm(true)}
          disabled={loading}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors disabled:opacity-50"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <RotateCcw size={14} />}
          {loading ? "Envoi en cours…" : "Relancer la campagne"}
        </button>
        {msg && (
          <p className={`text-[12px] ${msg.ok ? "text-green-600" : "text-red-500"}`}>{msg.text}</p>
        )}
      </div>

      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-sm w-full mx-4">
            <div className="flex items-center gap-3 mb-3">
              <AlertTriangle size={20} className="text-amber-500 shrink-0" />
              <p className="font-bold text-[#1d2327] text-[15px]">Relancer la campagne ?</p>
            </div>
            <p className="text-[13px] text-gray-600 mb-5">
              La campagne <strong>"{title}"</strong> sera renvoyée à tous les abonnés actifs correspondants.
              Les abonnés qui l'ont déjà reçue la recevront à nouveau.
            </p>
            <div className="flex gap-3">
              <button onClick={() => setConfirm(false)}
                className="flex-1 py-2 border border-gray-200 rounded-lg text-[13px] font-medium text-gray-600 hover:bg-gray-50 transition-colors">
                Annuler
              </button>
              <button onClick={relaunch}
                className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[13px] font-bold transition-colors">
                Relancer
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
