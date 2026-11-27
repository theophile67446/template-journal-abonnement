"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Eye, EyeOff, CalendarDays, CheckCircle2, Clock, XCircle, AlertCircle, ChevronDown, ChevronUp } from "lucide-react";

interface Plan {
  documentId: string;
  code: string;
  name: string;
  pricingMonthly: number | null;
  pricingSemester: number | null;
  pricingAnnual: number | null;
}

interface SubscriberDetail {
  documentId: string;
  name: string;
  email: string;
  phone?: string | null;
  accountStatus: string;
  isActive: boolean;
  mustChangePassword?: boolean;
  failedLoginAttempts?: number;
  registeredAt?: string | null;
  lastAccess?: string | null;
  deletedAt?: string | null;
  migratedFromAbonnement?: boolean;
  abonnementId?: string | null;
  subscription?: {
    documentId?: string;
    status?: string;
    planCode?: string | null;
    planLabel?: string | null;
    coversDigital?: boolean;
    coversPdf?: boolean;
    startDate?: string | null;
    endDate?: string | null;
    paymentMethod?: string | null;
    notes?: string | null;
  } | null;
}

function planDurationMonths(code: string): number {
  if (code === "mensuel")    return 1;
  if (code === "semestriel") return 6;
  if (code === "annuel")     return 12;
  return 1;
}

function addMonths(date: Date, months: number): Date {
  const d = new Date(date);
  d.setMonth(d.getMonth() + months);
  return d;
}

function toDateInput(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function fmtDate(d?: string | null) {
  if (!d) return "Non définie";
  try { return new Date(d).toLocaleDateString("fr-FR", { day: "2-digit", month: "long", year: "numeric" }); }
  catch { return d; }
}

function fmtPrice(plan: Plan): string {
  const fmt = (n: number) => new Intl.NumberFormat("fr-FR").format(n) + " F CFA";
  if (plan.code === "mensuel"    && plan.pricingMonthly)   return fmt(plan.pricingMonthly) + "/mois";
  if (plan.code === "semestriel" && plan.pricingSemester)  return fmt(plan.pricingSemester) + "/6 mois";
  if (plan.code === "annuel"     && plan.pricingAnnual)    return fmt(plan.pricingAnnual) + "/an";
  const v = plan.pricingMonthly ?? plan.pricingSemester ?? plan.pricingAnnual;
  return v ? fmt(v) : "";
}

const STATUS_CONFIG: Record<string, { label: string; cls: string; icon: React.ReactNode }> = {
  actif:      { label: "Actif",       cls: "bg-green-50 text-green-700 border-green-200",  icon: <CheckCircle2 size={12} /> },
  en_attente: { label: "En attente",  cls: "bg-amber-50 text-amber-700 border-amber-200",  icon: <Clock size={12} /> },
  "expiré":   { label: "Expiré",      cls: "bg-gray-100 text-gray-500 border-gray-200",    icon: <XCircle size={12} /> },
  suspendu:   { label: "Suspendu",    cls: "bg-red-50 text-red-600 border-red-200",         icon: <AlertCircle size={12} /> },
  "annulé":   { label: "Annulé",      cls: "bg-gray-100 text-gray-400 border-gray-200",    icon: <XCircle size={12} /> },
};

const ACCOUNT_BADGE: Record<string, string> = {
  actif:    "bg-green-50 text-green-700 border border-green-200",
  inactif:  "bg-gray-100 text-gray-500 border border-gray-200",
  suspendu: "bg-red-50 text-red-600 border border-red-200",
};

function Metabox({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-gray-300 rounded shadow-none">
      <div
        className="flex items-center justify-between px-3 py-2.5 border-b border-gray-200 cursor-pointer select-none"
        onClick={() => setOpen((v) => !v)}
      >
        <h3 className="text-[13px] font-semibold text-[#1d2327]">{title}</h3>
        {open ? <ChevronUp size={14} className="text-gray-400" /> : <ChevronDown size={14} className="text-gray-400" />}
      </div>
      {open && <div>{children}</div>}
    </div>
  );
}

export default function AbonneDetailClient({ id }: { id: string }) {
  const router = useRouter();
  const [sub, setSub]         = useState<SubscriberDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving]   = useState(false);
  const [notice, setNotice]   = useState<{ type: "success" | "error"; msg: string } | null>(null);
  const [plans, setPlans]     = useState<Plan[]>([]);

  // Profil
  const [name, setName]               = useState("");
  const [phone, setPhone]             = useState("");
  const [accountStatus, setAccountStatus] = useState("actif");

  // Abonnement
  const [subStatus, setSubStatus]     = useState("en_attente");
  const [planCode, setPlanCode]       = useState("");
  const [planLabel, setPlanLabel]     = useState("");
  const [startDate, setStartDate]     = useState("");
  const [endDate, setEndDate]         = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [notes, setNotes]             = useState("");

  // Securite
  const [newPassword, setNewPassword] = useState("");
  const [showPwd, setShowPwd]         = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await fetch(`/api/admin/ct-subscribers/${id}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      const s = data.subscriber as SubscriberDetail;
      setSub(s);
      setName(s.name ?? "");
      setPhone(s.phone ?? "");
      setAccountStatus(s.accountStatus ?? "actif");
      if (s.subscription) {
        setSubStatus(s.subscription.status ?? "en_attente");
        setPlanCode(s.subscription.planCode ?? "");
        setPlanLabel(s.subscription.planLabel ?? "");
        setStartDate(s.subscription.startDate?.slice(0, 10) ?? "");
        setEndDate(s.subscription.endDate?.slice(0, 10) ?? "");
        setPaymentMethod(s.subscription.paymentMethod ?? "");
        setNotes(s.subscription.notes ?? "");
      }
    }
    setLoading(false);
  }, [id]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    fetch("/api/admin/subscription-plans?pageSize=20")
      .then((r) => r.ok ? r.json() : null)
      .then((d) => { if (d?.data?.length) setPlans(d.data); })
      .catch(() => {});
  }, []);

  function flash(msg: string, type: "success" | "error" = "success") {
    setNotice({ type, msg });
    setTimeout(() => setNotice(null), 5000);
  }

  function onSelectPlan(code: string) {
    const plan = plans.find((p) => p.code === code);
    setPlanCode(code);
    setPlanLabel(plan?.name ?? code);
    if (plan && code) {
      const start = new Date();
      const end   = addMonths(start, planDurationMonths(code));
      setStartDate(toDateInput(start));
      setEndDate(toDateInput(end));
      setSubStatus("actif");
    } else {
      setStartDate("");
      setEndDate("");
      setSubStatus("en_attente");
    }
  }

  async function saveProfile() {
    setSaving(true);
    const res = await fetch(`/api/admin/ct-subscribers/${id}`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, phone, accountStatus }),
    });
    setSaving(false);
    res.ok ? (flash("Profil mis à jour."), load()) : flash("Erreur lors de la sauvegarde.", "error");
  }

  async function saveSubscription() {
    setSaving(true);
    const res = await fetch(`/api/admin/ct-subscribers/${id}/subscription`, {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: subStatus,
        planCode: planCode || null,
        planLabel: planLabel || null,
        coversDigital: true,
        coversPdf: false,
        startDate: startDate || null,
        endDate: endDate || null,
        paymentMethod: paymentMethod || null,
        notes: notes || null,
      }),
    });
    setSaving(false);
    res.ok ? (flash("Abonnement enregistré."), load()) : flash("Erreur lors de la sauvegarde.", "error");
  }

  async function resetPassword() {
    if (!newPassword || newPassword.length < 6) { flash("Mot de passe trop court (min. 6 caractères).", "error"); return; }
    setSaving(true);
    const res = await fetch(`/api/admin/ct-subscribers/${id}/reset-password`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ newPassword }),
    });
    setSaving(false);
    res.ok ? (flash("Mot de passe réinitialisé."), setNewPassword("")) : flash("Erreur lors du reset.", "error");
  }

  async function softDelete() {
    if (!confirm("Désactiver cet abonné ? L'opération est réversible.")) return;
    const res = await fetch(`/api/admin/ct-subscribers/${id}`, { method: "DELETE" });
    if (res.ok) router.push("/admin/abonnes");
    else flash("Erreur suppression.", "error");
  }

  const inputCls = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded bg-white text-[#1d2327] focus:outline-none focus:border-[#2271b1] focus:shadow-[0_0_0_1px_#2271b1] transition-all";
  const labelCls = "block text-[12px] font-semibold text-[#1d2327] mb-1";

  const statusCfg   = STATUS_CONFIG[subStatus] ?? STATUS_CONFIG.en_attente;
  const currentPlan = plans.find((p) => p.code === planCode);

  // Garde-fou : abonnement actif existant avec plan différent de celui sélectionné
  const hasActiveSubscription = sub?.subscription?.status === "actif";
  const changingActivePlan    = hasActiveSubscription && planCode !== (sub?.subscription?.planCode ?? "");

  if (loading) return (
    <div className="flex-1 p-8 bg-[#f0f0f1]">
      <div className="text-[13px] text-gray-400">Chargement...</div>
    </div>
  );

  if (!sub) return (
    <div className="flex-1 p-8 bg-[#f0f0f1]">
      <div className="text-[13px] text-gray-500">
        Abonné introuvable.{" "}
        <Link href="/admin/abonnes" className="text-[#2271b1] hover:underline">Retour à la liste</Link>
      </div>
    </div>
  );

  return (
    <div className="flex-1 bg-[#f0f0f1] p-6">

      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-[13px] text-gray-500 mb-4">
        <Link href="/admin/abonnes" className="text-[#2271b1] hover:underline">Abonnés</Link>
        <span className="text-gray-300">&rsaquo;</span>
        <span className="text-[#1d2327] font-medium truncate">{sub.name}</span>
      </div>

      {/* Header */}
      <div className="flex items-center gap-3 mb-5">
        <h1 className="text-[23px] font-normal text-[#1d2327] leading-tight">{sub.name}</h1>
        <span className={`text-[11px] px-2 py-0.5 rounded-full border font-medium ${ACCOUNT_BADGE[sub.accountStatus] ?? ACCOUNT_BADGE.inactif}`}>
          {sub.accountStatus}
        </span>
        {sub.migratedFromAbonnement && (
          <span className="text-[11px] bg-blue-50 text-blue-500 border border-blue-100 px-2 py-0.5 rounded-full font-medium">migré</span>
        )}
      </div>

      {/* Notice */}
      {notice && (
        <div className={`mb-5 px-4 py-3 rounded text-[13px] border-l-4 ${
          notice.type === "success"
            ? "bg-[#f0fff4] border-l-[#00a32a] text-[#1d2327]"
            : "bg-[#fcf0f1] border-l-[#d63638] text-[#1d2327]"
        }`}>
          {notice.msg}
        </div>
      )}

      {/* WordPress layout: main + sidebar */}
      <div className="flex gap-5 items-start">

        {/* ── MAIN COLUMN — Profil ── */}
        <div className="flex-1 min-w-0">
          <div className="bg-white border border-gray-300 rounded shadow-none">
            <div className="px-6 pt-5 pb-4 border-b border-gray-200">
              <h2 className="text-[14px] font-semibold text-[#1d2327]">Informations personnelles</h2>
            </div>
            <div className="px-6 py-5">
              <table className="w-full border-collapse">
                <tbody>
                  <tr className="border-b border-gray-100">
                    <th className="text-left text-[12px] font-semibold text-[#1d2327] py-3 pr-6 w-44 align-top">Nom complet</th>
                    <td className="py-3">
                      <input value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
                    </td>
                  </tr>
                  <tr className="border-b border-gray-100">
                    <th className="text-left text-[12px] font-semibold text-[#1d2327] py-3 pr-6 align-top">Adresse email</th>
                    <td className="py-3">
                      <input value={sub.email} readOnly className={`${inputCls} bg-gray-50 text-gray-400 cursor-default`} />
                      <p className="text-[11px] text-gray-400 mt-1">L&apos;email ne peut pas être modifié.</p>
                    </td>
                  </tr>
                  <tr className="border-b border-gray-100">
                    <th className="text-left text-[12px] font-semibold text-[#1d2327] py-3 pr-6 align-top">Téléphone</th>
                    <td className="py-3">
                      <input value={phone} onChange={(e) => setPhone(e.target.value)} className={`${inputCls} max-w-xs`} placeholder="+237 6XX XXX XXX" />
                    </td>
                  </tr>
                  <tr className="border-b border-gray-100">
                    <th className="text-left text-[12px] font-semibold text-[#1d2327] py-3 pr-6 align-top">Statut du compte</th>
                    <td className="py-3">
                      <select value={accountStatus} onChange={(e) => setAccountStatus(e.target.value)} className={`${inputCls} max-w-xs`}>
                        <option value="actif">Actif</option>
                        <option value="inactif">Inactif</option>
                        <option value="suspendu">Suspendu</option>
                      </select>
                    </td>
                  </tr>
                  <tr>
                    <th className="text-left text-[12px] font-semibold text-[#1d2327] py-3 pr-6 align-top">Informations</th>
                    <td className="py-3 text-[12px] text-gray-500 space-y-0.5">
                      <p>Inscrit le {fmtDate(sub.registeredAt)}</p>
                      <p>Dernier accès : {fmtDate(sub.lastAccess)}</p>
                      {sub.migratedFromAbonnement && <p>Migré depuis strapi-abonnement-numerique{sub.abonnementId ? ` (ID ${sub.abonnementId})` : ""}</p>}
                      {sub.deletedAt && <p className="text-red-500">Compte désactivé le {fmtDate(sub.deletedAt)}</p>}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div className="px-6 py-3 bg-[#f9f9f9] border-t border-gray-200 flex items-center justify-between">
              <span className="text-[11px] text-gray-400 font-mono">ID : {sub.documentId}</span>
              <button
                onClick={saveProfile}
                disabled={saving}
                className="px-4 py-1.5 text-[13px] bg-[#2271b1] hover:bg-[#135e96] text-white rounded font-medium disabled:opacity-60 transition-colors"
              >
                {saving ? "Enregistrement..." : "Mettre à jour le profil"}
              </button>
            </div>
          </div>
        </div>

        {/* ── RIGHT SIDEBAR ── */}
        <div className="w-[272px] shrink-0 space-y-3">

          {/* Metabox Abonnement */}
          <Metabox title="Abonnement">
            <div className="px-3 py-4 space-y-4">

              {/* Garde-fou : changement de plan sur abonnement actif */}
              {changingActivePlan && (
                <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded p-2.5 text-[12px] text-amber-800">
                  <AlertCircle size={13} className="shrink-0 mt-0.5 text-amber-500" />
                  <span>
                    Un abonnement <strong>{sub?.subscription?.planLabel || sub?.subscription?.planCode}</strong> est en cours.
                    Résiliez-le depuis la liste des abonnements avant d&apos;en attribuer un nouveau.
                  </span>
                </div>
              )}

              {/* Statut badge */}
              <div className="flex items-center justify-between">
                <span className="text-[12px] font-semibold text-[#1d2327]">Statut</span>
                <span className={`inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full border font-medium ${statusCfg.cls}`}>
                  {statusCfg.icon}
                  {statusCfg.label}
                </span>
              </div>

              {/* Forfait */}
              <div>
                <label className={labelCls}>Forfait</label>
                <select
                  value={planCode}
                  onChange={(e) => onSelectPlan(e.target.value)}
                  className={inputCls}
                >
                  <option value="">Aucun</option>
                  {plans.map((p) => (
                    <option key={p.documentId} value={p.code}>
                      {p.name}{fmtPrice(p) ? ` (${fmtPrice(p)})` : ""}
                    </option>
                  ))}
                  {planCode && !plans.find((p) => p.code === planCode) && (
                    <option value={planCode}>{planLabel || planCode}</option>
                  )}
                </select>
                {currentPlan && (
                  <p className="text-[11px] text-gray-400 mt-1">Durée : {planDurationMonths(currentPlan.code)} mois</p>
                )}
              </div>

              {/* Dates automatiques */}
              {planCode && (
                <div className="bg-[#f6f7f7] border border-gray-200 rounded p-3 space-y-3">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1d2327]">
                    <CalendarDays size={12} className="text-gray-400" />
                    Période
                  </div>
                  <div>
                    <label className={labelCls}>Début</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => {
                        const start = e.target.value;
                        setStartDate(start);
                        if (start && planCode) {
                          setEndDate(toDateInput(addMonths(new Date(start), planDurationMonths(planCode))));
                        }
                      }}
                      className={inputCls}
                    />
                  </div>
                  <div>
                    <label className={labelCls}>Expiration <span className="text-gray-400 font-normal">(calculée)</span></label>
                    <input
                      type="date"
                      value={endDate}
                      readOnly
                      className={`${inputCls} bg-gray-50 text-gray-500 cursor-default`}
                    />
                  </div>
                </div>
              )}

              {/* Statut select */}
              <div>
                <label className={labelCls}>Statut abonnement</label>
                <select value={subStatus} onChange={(e) => setSubStatus(e.target.value)} className={inputCls}>
                  <option value="actif">Actif</option>
                  <option value="en_attente">En attente</option>
                  <option value="expiré">Expiré</option>
                  <option value="suspendu">Suspendu</option>
                  <option value="annulé">Annulé</option>
                </select>
              </div>

              {/* Paiement */}
              <div>
                <label className={labelCls}>Mode de paiement</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)} className={inputCls}>
                  <option value="">Non renseigné</option>
                  <option value="mobile_money">Mobile Money</option>
                  <option value="carte">Carte bancaire</option>
                  <option value="virement">Virement</option>
                  <option value="especes">Espèces</option>
                  <option value="autre">Autre</option>
                </select>
              </div>

              {/* Notes */}
              <div>
                <label className={labelCls}>Notes internes</label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  className={`${inputCls} resize-none`}
                  placeholder="Remarques, références paiement..."
                />
              </div>

              {planCode && startDate && endDate && (
                <p className="text-[11px] text-gray-400">
                  Du {fmtDate(startDate)} au {fmtDate(endDate)}
                </p>
              )}
            </div>
            <div className="px-3 py-2.5 border-t border-gray-200 bg-[#f9f9f9]">
              <button
                onClick={saveSubscription}
                disabled={saving || !planCode || changingActivePlan}
                className="w-full px-3 py-1.5 text-[13px] bg-[#2271b1] hover:bg-[#135e96] text-white rounded font-medium disabled:opacity-60 transition-colors"
              >
                {saving ? "Enregistrement..." : sub.subscription ? "Mettre à jour" : "Activer l'abonnement"}
              </button>
            </div>
          </Metabox>

          {/* Metabox Securite */}
          <Metabox title="Securite" defaultOpen={false}>
            <div className="px-3 py-4 space-y-4">

              {sub.failedLoginAttempts != null && sub.failedLoginAttempts > 0 && (
                <div className="px-3 py-2 bg-orange-50 border border-orange-200 rounded text-[12px] text-orange-700">
                  {sub.failedLoginAttempts} tentative{sub.failedLoginAttempts > 1 ? "s" : ""} de connexion échouée{sub.failedLoginAttempts > 1 ? "s" : ""}.
                </div>
              )}

              <div>
                <label className={labelCls}>Nouveau mot de passe</label>
                <div className="relative">
                  <input
                    type={showPwd ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Min. 6 caractères"
                    className={`${inputCls} pr-9`}
                  />
                  <button type="button" onClick={() => setShowPwd((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
                    {showPwd ? <EyeOff size={14} /> : <Eye size={14} />}
                  </button>
                </div>
                <p className="text-[11px] text-gray-400 mt-1">L&apos;abonné devra changer son mot de passe.</p>
              </div>

              <button
                onClick={resetPassword}
                disabled={saving}
                className="w-full px-3 py-1.5 text-[13px] bg-[#2271b1] hover:bg-[#135e96] text-white rounded font-medium disabled:opacity-60 transition-colors"
              >
                {saving ? "Réinitialisation..." : "Réinitialiser le mot de passe"}
              </button>

              <div className="border-t border-red-100 pt-4">
                <p className="text-[11px] text-gray-400 mb-2">
                  Suspend l&apos;accès sans supprimer les données. Opération réversible.
                </p>
                <button
                  onClick={softDelete}
                  className="w-full px-3 py-1.5 text-[12px] border border-red-300 text-red-600 rounded hover:bg-red-50 transition-colors font-medium"
                >
                  Désactiver cet abonné
                </button>
              </div>
            </div>
          </Metabox>

        </div>
      </div>
    </div>
  );
}
