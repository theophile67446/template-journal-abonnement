"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2 } from "lucide-react";

const UID = "api::government-mandate.government-mandate";

interface Option { documentId: string; label: string }

interface M {
  documentId: string;
  mandateId?: string;
  startDate?: string;
  endDate?: string;
  isCurrent?: boolean;
  startLabel?: string;
  endLabel?: string;
  context?: string;
  personality?: { documentId: string; name?: string };
  governmentFunction?: { documentId: string; title?: string };
  event?: { documentId: string; title?: string };
}

interface Props {
  item?: M;
  personalities: Option[];
  functions: Option[];
  events: Option[];
}

export default function GouvernementMandatForm({ item, personalities, functions, events }: Props) {
  const router = useRouter();
  const [, start] = useTransition();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const [personalityId, setPersonalityId]   = useState(item?.personality?.documentId ?? "");
  const [functionId, setFunctionId]         = useState(item?.governmentFunction?.documentId ?? "");
  const [eventId, setEventId]               = useState(item?.event?.documentId ?? "");
  const [startDate, setStartDate]           = useState(item?.startDate?.slice(0, 10) ?? "");
  const [endDate, setEndDate]               = useState(item?.endDate?.slice(0, 10) ?? "");
  const [isCurrent, setIsCurrent]           = useState(item?.isCurrent ?? true);
  const [startLabel, setStartLabel]         = useState(item?.startLabel ?? "");
  const [endLabel, setEndLabel]             = useState(item?.endLabel ?? "");
  const [context, setContext]               = useState(item?.context ?? "");

  const isEdit = !!item?.documentId;
  const input = "w-full px-3 py-2.5 border border-gray-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:border-gray-400 bg-white";
  const lbl   = "block text-sm font-medium text-[#1d2327] mb-1.5";

  async function save() {
    if (!personalityId) { setError("La personnalité est obligatoire"); return; }
    if (!functionId)    { setError("La fonction est obligatoire"); return; }
    if (!startDate)     { setError("La date de début est obligatoire"); return; }
    setError(""); setSaving(true);
    try {
      const body: Record<string, unknown> = {
        startDate,
        endDate: endDate || null,
        isCurrent,
        startLabel: startLabel || undefined,
        endLabel: endLabel || undefined,
        context: context || undefined,
        personality: { connect: [{ documentId: personalityId }] },
        governmentFunction: { connect: [{ documentId: functionId }] },
      };
      if (eventId) {
        body.event = { connect: [{ documentId: eventId }] };
      }
      const res = await fetch(
        isEdit
          ? `/api/strapi/collection-types/${UID}/${item!.documentId}`
          : `/api/strapi/collection-types/${UID}`,
        {
          method: isEdit ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/gouvernement"));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  async function cloture() {
    if (!item?.documentId) return;
    if (!confirm("Clôturer ce mandat ? (endDate = aujourd'hui, isCurrent = false)")) return;
    setSaving(true);
    try {
      const res = await fetch(`/api/strapi/collection-types/${UID}/${item.documentId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ endDate: new Date().toISOString().slice(0, 10), isCurrent: false }),
      });
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      start(() => router.push("/admin/gouvernement"));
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
          {/* Relations */}
          <div className="col-span-2">
            <label className={lbl}>Personnalité <span className="text-red-500">*</span></label>
            <select value={personalityId} onChange={(e) => setPersonalityId(e.target.value)} className={input}>
              <option value="">Choisir une personnalité</option>
              {personalities.map((p) => <option key={p.documentId} value={p.documentId}>{p.label}</option>)}
            </select>
          </div>

          <div className="col-span-2">
            <label className={lbl}>Fonction <span className="text-red-500">*</span></label>
            <select value={functionId} onChange={(e) => setFunctionId(e.target.value)} className={input}>
              <option value="">Choisir une fonction</option>
              {functions.map((f) => <option key={f.documentId} value={f.documentId}>{f.label}</option>)}
            </select>
          </div>

          <div className="col-span-2">
            <label className={lbl}>Événement déclencheur (optionnel)</label>
            <select value={eventId} onChange={(e) => setEventId(e.target.value)} className={input}>
              <option value="">Aucun événement lié</option>
              {events.map((e) => <option key={e.documentId} value={e.documentId}>{e.label}</option>)}
            </select>
          </div>

          {/* Dates */}
          <div>
            <label className={lbl}>Date de début <span className="text-red-500">*</span></label>
            <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className={input} />
          </div>

          <div>
            <label className={lbl}>Date de fin</label>
            <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className={input}
              disabled={isCurrent} />
          </div>

          <div className="col-span-2">
            <label className={lbl}>Contexte du début</label>
            <input value={startLabel} onChange={(e) => setStartLabel(e.target.value)} className={input}
              placeholder="Nommé par décret présidentiel N°XXX/2025" />
          </div>

          <div className="col-span-2">
            <label className={lbl}>Contexte de fin</label>
            <input value={endLabel} onChange={(e) => setEndLabel(e.target.value)} className={input}
              placeholder="Remplacé lors du remaniement du…" disabled={isCurrent} />
          </div>

          <div className="col-span-2">
            <label className={lbl}>Contexte politique</label>
            <textarea value={context} onChange={(e) => setContext(e.target.value)} rows={3} className={input}
              placeholder="Description du contexte entourant ce mandat…" />
          </div>
        </div>

        {/* Toggle mandat en cours */}
        <label className="flex items-center gap-3 cursor-pointer">
          <div
            className={`w-11 h-6 rounded-full transition-colors ${isCurrent ? "bg-[#1d2327]" : "bg-gray-200"} relative`}
            onClick={() => setIsCurrent(!isCurrent)}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${isCurrent ? "translate-x-5" : "translate-x-0.5"}`} />
          </div>
          <span className="text-sm text-[#1d2327]">Mandat en cours (isCurrent)</span>
        </label>
      </div>

      <div className="flex justify-between gap-3">
        <div>
          {isEdit && isCurrent && (
            <button
              onClick={cloture}
              disabled={saving}
              className="px-4 py-2 border border-red-200 text-red-500 rounded-lg text-sm hover:bg-red-50 transition-colors"
            >
              Clôturer ce mandat
            </button>
          )}
        </div>
        <div className="flex gap-3">
          <button onClick={() => router.back()} className="px-4 py-2 border border-gray-100 rounded-lg text-sm hover:bg-gray-50 transition-colors">
            Annuler
          </button>
          <button
            onClick={save}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-60"
          >
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            Enregistrer
          </button>
        </div>
      </div>
    </div>
  );
}
