"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";

const inputCls = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white text-[#1d2327] focus:outline-none focus:border-gray-400 transition-colors";
const labelCls = "block text-[12px] font-semibold text-gray-600 mb-1";

export default function CreerAbonneForm() {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [accountStatus, setAccountStatus] = useState("actif");

  const [createSub, setCreateSub] = useState(false);
  const [subStatus, setSubStatus] = useState("actif");
  const [planCode, setPlanCode] = useState("");
  const [planLabel, setPlanLabel] = useState("");
  const [coversDigital, setCoversDigital] = useState(true);
  const [coversPdf, setCoversPdf] = useState(false);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !password) { setError("Nom, email et mot de passe sont requis."); return; }
    if (password.length < 6) { setError("Mot de passe trop court (min. 6 caractères)."); return; }
    setSaving(true);
    setError("");

    const body: Record<string, unknown> = {
      name: name.trim(), email: email.trim(), phone: phone.trim() || null,
      password, accountStatus,
    };
    if (createSub) {
      body.subscription = {
        status: subStatus, planCode: planCode || null, planLabel: planLabel || null,
        coversDigital, coversPdf,
        startDate: startDate || null, endDate: endDate || null,
        paymentMethod: paymentMethod || null,
      };
    }

    const res = await fetch("/api/admin/ct-subscribers", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    setSaving(false);
    if (res.ok && data?.data?.documentId) {
      router.push(`/admin/abonnes/${data.data.documentId}`);
    } else {
      setError(data?.error ?? "Erreur lors de la création.");
    }
  }

  return (
    <div className="max-w-2xl space-y-5">
      {error && (
        <div className="px-4 py-3 rounded-lg text-[13px] border bg-red-50 border-red-200 text-red-700">{error}</div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5">
        {/* Compte */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,.05)] overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Informations du compte</h3>
          </div>
          <div className="px-6 py-5 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>Nom complet <span className="text-red-500">*</span></label>
                <input value={name} onChange={(e) => setName(e.target.value)} required className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Email <span className="text-red-500">*</span></label>
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Téléphone</label>
                <input value={phone} onChange={(e) => setPhone(e.target.value)} className={inputCls} />
              </div>
              <div>
                <label className={labelCls}>Statut</label>
                <select value={accountStatus} onChange={(e) => setAccountStatus(e.target.value)} className={inputCls}>
                  <option value="actif">Actif</option>
                  <option value="inactif">Inactif</option>
                  <option value="suspendu">Suspendu</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>Mot de passe <span className="text-red-500">*</span></label>
              <div className="relative">
                <input type={showPwd ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required
                  placeholder="Min. 6 caractères" className={`${inputCls} pr-10`} />
                <button type="button" onClick={() => setShowPwd((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                  {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Abonnement optionnel */}
        <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,.05)] overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold text-[#1d2327]">Abonnement</h3>
            <label className="flex items-center gap-2 cursor-pointer text-[13px] text-gray-600">
              <input type="checkbox" checked={createSub} onChange={(e) => setCreateSub(e.target.checked)} className="w-4 h-4 rounded accent-[#1d2327]" />
              Créer maintenant
            </label>
          </div>
          {createSub ? (
            <div className="px-6 py-5 space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Statut</label>
                  <select value={subStatus} onChange={(e) => setSubStatus(e.target.value)} className={inputCls}>
                    <option value="actif">Actif</option>
                    <option value="en_attente">En attente</option>
                    <option value="expiré">Expiré</option>
                    <option value="suspendu">Suspendu</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Code plan</label>
                  <input value={planCode} onChange={(e) => setPlanCode(e.target.value)} placeholder="mensuel-digital" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Libellé plan</label>
                  <input value={planLabel} onChange={(e) => setPlanLabel(e.target.value)} placeholder="Mensuel Digital" className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Mode de paiement</label>
                  <input value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Début</label>
                  <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={inputCls} />
                </div>
                <div>
                  <label className={labelCls}>Expiration</label>
                  <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={inputCls} />
                </div>
              </div>
              <div className="flex items-center gap-6 text-[13px] text-gray-600">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={coversDigital} onChange={(e) => setCoversDigital(e.target.checked)} className="w-4 h-4 rounded accent-[#1d2327]" />
                  Articles digitaux
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={coversPdf} onChange={(e) => setCoversPdf(e.target.checked)} className="w-4 h-4 rounded accent-[#1d2327]" />
                  Éditions PDF
                </label>
              </div>
            </div>
          ) : (
            <div className="px-6 py-4 text-[13px] text-gray-400">
              L'abonnement pourra être ajouté depuis la page de détail de l'abonné.
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="flex items-center justify-between">
          <Link href="/admin/abonnes" className="text-[13px] text-gray-500 hover:text-[#1d2327] transition-colors">
            Annuler
          </Link>
          <button type="submit" disabled={saving}
            className="px-5 py-2 text-[13px] bg-[#1d2327] text-white rounded-lg hover:bg-black disabled:opacity-60 transition-colors font-medium">
            {saving ? "Création en cours…" : "Ajouter l'abonné"}
          </button>
        </div>
      </form>
    </div>
  );
}
