"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";

const UID = "api::advertiser.advertiser";

interface Advertiser {
  documentId: string;
  company_name?: string;
  contact_email?: string;
  contact_phone?: string;
  address?: string;
  payment_method?: string;
  is_active?: boolean;
  notes?: string;
}

export default function AdvertiserForm({ item }: { item?: Advertiser }) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError]   = useState("");

  const [company_name,    setCompanyName]    = useState(item?.company_name    ?? "");
  const [contact_email,   setContactEmail]   = useState(item?.contact_email   ?? "");
  const [contact_phone,   setContactPhone]   = useState(item?.contact_phone   ?? "");
  const [address,         setAddress]        = useState(item?.address         ?? "");
  const [payment_method,  setPaymentMethod]  = useState(item?.payment_method  ?? "invoice");
  const [is_active,       setIsActive]       = useState(item?.is_active       ?? true);
  const [notes,           setNotes]          = useState(item?.notes           ?? "");

  const isEdit = !!item?.documentId;
  const input = "w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";
  const lbl   = "block text-sm font-medium text-[#1d2327] mb-1.5";

  async function save() {
    if (!company_name) { setError("Le nom de l'entreprise est obligatoire"); return; }
    if (!contact_email) { setError("L'email de contact est obligatoire"); return; }
    setError(""); setSaving(true);
    try {
      const res = await fetch(
        isEdit
          ? `/api/strapi/collection-types/${UID}/${item!.documentId}`
          : `/api/strapi/collection-types/${UID}`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ company_name, contact_email, contact_phone, address, payment_method, is_active, notes }),
        }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/publicites/annonceurs"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      {error && <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-lg">{error}</div>}

      <div className="bg-white border border-gray-100 rounded-xl p-6 space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="col-span-2">
            <label className={lbl}>Nom de l'entreprise <span className="text-red-500">*</span></label>
            <input value={company_name} onChange={(e) => setCompanyName(e.target.value)} className={input} placeholder="Ex. Entreprise XYZ SARL" />
          </div>
          <div>
            <label className={lbl}>Email de contact <span className="text-red-500">*</span></label>
            <input type="email" value={contact_email} onChange={(e) => setContactEmail(e.target.value)} className={input} placeholder="contact@entreprise.cm" />
          </div>
          <div>
            <label className={lbl}>Téléphone</label>
            <input value={contact_phone} onChange={(e) => setContactPhone(e.target.value)} className={input} placeholder="+237 6XX XXX XXX" />
          </div>
          <div className="col-span-2">
            <label className={lbl}>Adresse</label>
            <textarea value={address} onChange={(e) => setAddress(e.target.value)} rows={2} className={input} placeholder="Adresse postale complète" />
          </div>
          <div>
            <label className={lbl}>Mode de paiement</label>
            <select value={payment_method} onChange={(e) => setPaymentMethod(e.target.value)} className={input}>
              <option value="invoice">Facturation</option>
              <option value="bank_transfer">Virement bancaire</option>
              <option value="credit_card">Carte bancaire</option>
            </select>
          </div>
          <div className="col-span-2">
            <label className={lbl}>Notes internes</label>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={3} className={input} placeholder="Conditions particulières, historique, remarques…" />
          </div>
        </div>

        <label className="flex items-center gap-3 cursor-pointer">
          <div className={`w-11 h-6 rounded-full transition-colors ${is_active ? "bg-[#1d2327]" : "bg-gray-200"} relative`} onClick={() => setIsActive(!is_active)}>
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${is_active ? "translate-x-5" : "translate-x-0.5"}`} />
          </div>
          <span className="text-sm text-[#1d2327]">Annonceur actif</span>
        </label>
      </div>

      <div className="flex justify-end gap-3">
        <button onClick={() => router.back()} className="px-4 py-2 border border-gray-100 rounded-lg text-sm hover:bg-gray-50 transition-colors">Annuler</button>
        <button onClick={save} disabled={saving} className="flex items-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60">
          {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
          Enregistrer
        </button>
      </div>
    </div>
  );
}
