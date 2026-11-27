"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Pencil, Trash2, X, Save } from "lucide-react";

interface Plan {
  documentId: string;
  code: string;
  name: string;
  tagline: string | null;
  pricingMonthly: number | null;
  pricingSemester: number | null;
  pricingAnnual: number | null;
  highlights: string[] | null;
  order: number;
}

const PERIOD_LABEL: Record<string, string> = {
  mensuel:    "Mensuel (1 mois)",
  semestriel: "Semestriel (6 mois)",
  annuel:     "Annuel (1 an)",
};

function fmt(n: number | null | undefined) {
  if (!n) return "—";
  return new Intl.NumberFormat("fr-FR").format(n) + " F";
}

const EMPTY: Omit<Plan, "documentId"> = {
  code: "", name: "", tagline: null,
  pricingMonthly: null, pricingSemester: null, pricingAnnual: null,
  highlights: null, order: 0,
};

const inputCls = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white text-[#1d2327] focus:outline-none focus:border-gray-400 transition-colors";
const labelCls = "block text-[12px] font-semibold text-gray-600 mb-1";

export default function ForfeitsTable() {
  const [plans, setPlans]   = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; msg: string } | null>(null);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editPlan, setEditPlan]     = useState<Partial<Plan> & { documentId?: string }>(EMPTY);
  const [saving, setSaving]         = useState(false);
  const [highlightsRaw, setHighlightsRaw] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch("/api/admin/subscription-plans", { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setPlans(d?.data ?? []);
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  function flash(msg: string, type: "ok" | "err" = "ok") {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 4000);
  }

  function openCreate() {
    setEditPlan({ ...EMPTY });
    setHighlightsRaw("");
    setDrawerOpen(true);
  }

  function openEdit(plan: Plan) {
    setEditPlan({ ...plan });
    setHighlightsRaw((plan.highlights ?? []).join("\n"));
    setDrawerOpen(true);
  }

  function closeDrawer() {
    setDrawerOpen(false);
    setEditPlan(EMPTY);
  }

  async function save() {
    if (!editPlan.code?.trim() || !editPlan.name?.trim()) {
      flash("Code et nom sont requis.", "err"); return;
    }
    setSaving(true);
    const highlights = highlightsRaw.split("\n").map((l) => l.trim()).filter(Boolean);
    const body = { ...editPlan, highlights: highlights.length ? highlights : null };
    delete (body as Record<string, unknown>).documentId;

    const isEdit = !!editPlan.documentId;
    const url = isEdit
      ? `/api/admin/subscription-plans/${editPlan.documentId}`
      : "/api/admin/subscription-plans";
    const res = await fetch(url, {
      method: isEdit ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => null);
    setSaving(false);
    if (res.ok) {
      flash(isEdit ? "Forfait mis à jour." : "Forfait créé.");
      closeDrawer();
      load();
    } else {
      flash(data?.error ?? "Erreur.", "err");
    }
  }

  async function handleDelete(plan: Plan) {
    if (!confirm(`Supprimer le forfait "${plan.name}" ?`)) return;
    const res = await fetch(`/api/admin/subscription-plans/${plan.documentId}`, { method: "DELETE" });
    res.ok ? (flash("Forfait supprimé."), load()) : flash("Erreur suppression.", "err");
  }

  // Determine which price field to show per plan based on code
  function getPriceDisplay(plan: Plan): { label: string; value: number | null } {
    if (plan.code === "mensuel")    return { label: "/ mois",    value: plan.pricingMonthly };
    if (plan.code === "semestriel") return { label: "/ 6 mois",  value: plan.pricingSemester };
    if (plan.code === "annuel")     return { label: "/ an",      value: plan.pricingAnnual };
    // fallback: show whichever is set
    if (plan.pricingMonthly)   return { label: "/ mois",   value: plan.pricingMonthly };
    if (plan.pricingSemester)  return { label: "/ 6 mois", value: plan.pricingSemester };
    return { label: "/ an",    value: plan.pricingAnnual };
  }

  return (
    <div>
      {/* Top row */}
      <div className="flex items-center justify-between mb-4">
        <p className="text-[13px] text-gray-500">{plans.length} forfait{plans.length > 1 ? "s" : ""}</p>
        <button onClick={openCreate}
          className="flex items-center gap-1.5 text-[13px] bg-[#1d2327] hover:bg-black text-white px-4 py-2 rounded-lg font-medium transition-colors">
          <Plus size={14} /> Nouveau forfait
        </button>
      </div>

      {/* Notice */}
      {notice && (
        <div className={`mb-3 px-4 py-2.5 rounded-lg text-[13px] border ${
          notice.type === "ok" ? "bg-green-50 border-green-200 text-green-700" : "bg-red-50 border-red-200 text-red-700"
        }`}>{notice.msg}</div>
      )}

      {/* Cards */}
      {loading ? (
        <p className="text-[13px] text-gray-400 py-6">Chargement…</p>
      ) : plans.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-lg px-4 py-8 text-center">
          <p className="text-[13px] text-gray-500 mb-3">Aucun forfait défini.</p>
          <button onClick={openCreate} className="text-[13px] text-[#2271b1] hover:underline">
            + Créer le premier forfait
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {plans.map((plan) => {
            const price = getPriceDisplay(plan);
            return (
              <div key={plan.documentId} className="bg-white border border-gray-200 rounded-xl shadow-[0_1px_3px_rgba(0,0,0,.05)] overflow-hidden flex flex-col">
                {/* Header */}
                <div className="px-5 py-4 border-b border-gray-100">
                  <h3 className="text-[15px] font-semibold text-[#1d2327] mb-0.5">
                    {plan.name}
                  </h3>
                  <code className="text-[11px] bg-gray-100 text-gray-500 px-1.5 py-0.5 rounded font-mono">
                    {plan.code}
                  </code>
                  {plan.tagline && (
                    <p className="text-[12px] text-gray-500 mt-1.5 leading-snug">{plan.tagline}</p>
                  )}
                </div>

                {/* Price */}
                <div className="px-5 py-5 flex items-baseline gap-1.5">
                  <span className="text-[28px] font-bold text-[#1d2327] leading-none">
                    {price.value ? new Intl.NumberFormat("fr-FR").format(price.value) : "—"}
                  </span>
                  {price.value && (
                    <span className="text-[13px] text-gray-400">F CFA {price.label}</span>
                  )}
                </div>

                {/* Highlights */}
                {plan.highlights && plan.highlights.length > 0 && (
                  <div className="px-5 pb-4 flex-1">
                    <ul className="space-y-1">
                      {plan.highlights.map((h, i) => (
                        <li key={i} className="text-[12px] text-gray-600 flex items-start gap-1.5">
                          <span className="text-[#0A8A43] mt-0.5 shrink-0">✓</span>{h}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Actions */}
                <div className="px-5 py-3 border-t border-gray-100 bg-gray-50/60 flex items-center justify-end gap-3">
                  <button onClick={() => openEdit(plan)}
                    className="flex items-center gap-1 text-[12px] text-[#2271b1] hover:underline">
                    <Pencil size={11} /> Modifier
                  </button>
                  <button onClick={() => handleDelete(plan)}
                    className="flex items-center gap-1 text-[12px] text-red-500 hover:underline">
                    <Trash2 size={11} /> Supprimer
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/30 backdrop-blur-sm" onClick={closeDrawer} />
          <div className="w-full max-w-md bg-white shadow-2xl flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
              <h2 className="text-[15px] font-semibold text-[#1d2327]">
                {editPlan.documentId ? "Modifier le forfait" : "Nouveau forfait"}
              </h2>
              <button onClick={closeDrawer} className="p-1.5 text-gray-400 hover:text-gray-700"><X size={16} /></button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={labelCls}>Période <span className="text-red-500">*</span></label>
                  <select
                    value={editPlan.code ?? ""}
                    onChange={(e) => {
                      const code = e.target.value;
                      const name = code === "mensuel" ? "Mensuel" : code === "semestriel" ? "Semestriel" : code === "annuel" ? "Annuel" : "";
                      setEditPlan((p) => ({ ...p, code, name }));
                    }}
                    className={inputCls}
                  >
                    <option value="">— Choisir —</option>
                    <option value="mensuel">Mensuel (1 mois)</option>
                    <option value="semestriel">Semestriel (6 mois)</option>
                    <option value="annuel">Annuel (1 an)</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Nom affiché <span className="text-red-500">*</span></label>
                  <input value={editPlan.name ?? ""} onChange={(e) => setEditPlan((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Mensuel" className={inputCls} />
                </div>
              </div>

              <div>
                <label className={labelCls}>Accroche</label>
                <input value={editPlan.tagline ?? ""} onChange={(e) => setEditPlan((p) => ({ ...p, tagline: e.target.value || null }))}
                  placeholder="Accès articles premium, 1 mois" className={inputCls} />
              </div>

              {/* Prix selon la période */}
              <div>
                <label className={labelCls}>
                  Prix (F CFA)
                  {editPlan.code === "mensuel"    && " — par mois"}
                  {editPlan.code === "semestriel" && " — pour 6 mois"}
                  {editPlan.code === "annuel"     && " — par an"}
                </label>
                {editPlan.code === "mensuel" && (
                  <input type="number" min={0} value={editPlan.pricingMonthly ?? ""}
                    onChange={(e) => setEditPlan((p) => ({ ...p, pricingMonthly: e.target.value ? parseInt(e.target.value) : null, pricingSemester: null, pricingAnnual: null }))}
                    className={inputCls} placeholder="3500" />
                )}
                {editPlan.code === "semestriel" && (
                  <input type="number" min={0} value={editPlan.pricingSemester ?? ""}
                    onChange={(e) => setEditPlan((p) => ({ ...p, pricingSemester: e.target.value ? parseInt(e.target.value) : null, pricingMonthly: null, pricingAnnual: null }))}
                    className={inputCls} placeholder="18000" />
                )}
                {editPlan.code === "annuel" && (
                  <input type="number" min={0} value={editPlan.pricingAnnual ?? ""}
                    onChange={(e) => setEditPlan((p) => ({ ...p, pricingAnnual: e.target.value ? parseInt(e.target.value) : null, pricingMonthly: null, pricingSemester: null }))}
                    className={inputCls} placeholder="33600" />
                )}
                {!editPlan.code && (
                  <p className="text-[12px] text-gray-400 mt-1">Choisissez d&apos;abord une période.</p>
                )}
              </div>

              <div>
                <label className={labelCls}>Fonctionnalités incluses <span className="text-gray-400 font-normal">(une par ligne)</span></label>
                <textarea value={highlightsRaw} onChange={(e) => setHighlightsRaw(e.target.value)}
                  rows={5} placeholder={"Accès illimité aux articles premium\nContenu exclusif Cameroon Tribune"}
                  className={`${inputCls} resize-none font-mono text-[12px]`} />
              </div>
            </div>

            {/* Footer */}
            <div className="px-6 py-4 border-t border-gray-100 bg-gray-50/60 flex items-center justify-between">
              <button onClick={closeDrawer} className="text-[13px] text-gray-500 hover:text-[#1d2327] transition-colors">Annuler</button>
              <button onClick={save} disabled={saving}
                className="flex items-center gap-1.5 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-[13px] font-medium transition-colors disabled:opacity-60">
                <Save size={13} /> {saving ? "Enregistrement…" : editPlan.documentId ? "Mettre à jour" : "Créer"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
