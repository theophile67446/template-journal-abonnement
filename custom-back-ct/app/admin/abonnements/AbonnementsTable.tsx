"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { Search, SlidersHorizontal, MoreVertical, X, Ban, UserCheck, AlertTriangle } from "lucide-react";

interface Subscription {
  documentId: string;
  planCode: string | null;
  planLabel: string | null;
  status: string;
  coversDigital: boolean;
  startDate: string | null;
  endDate: string | null;
  paymentMethod: string | null;
  subscriber: {
    documentId: string;
    name: string;
    email: string;
    accountStatus: string;
  } | null;
}

const STATUS_CFG: Record<string, { label: string; cls: string }> = {
  actif:      { label: "Actif",      cls: "bg-green-50 text-green-700 border-green-200" },
  "expiré":   { label: "Expiré",    cls: "bg-orange-50 text-orange-600 border-orange-200" },
  suspendu:   { label: "Suspendu",  cls: "bg-red-50 text-red-600 border-red-100" },
  en_attente: { label: "En attente",cls: "bg-blue-50 text-blue-600 border-blue-100" },
  "annulé":   { label: "Annulé",   cls: "bg-gray-100 text-gray-500 border-gray-200" },
};

const PAYMENT_LABELS: Record<string, string> = {
  mobile_money: "Mobile Money",
  carte:        "Carte bancaire",
  virement:     "Virement",
  especes:      "Espèces",
  autre:        "Autre",
};

function fmtDate(d?: string | null) {
  if (!d) return "Non définie";
  try { return new Date(d).toLocaleDateString("fr-FR"); } catch { return d; }
}

function isExpiringSoon(endDate: string | null): boolean {
  if (!endDate) return false;
  const diff = new Date(endDate).getTime() - Date.now();
  return diff > 0 && diff < 7 * 24 * 60 * 60 * 1000;
}

interface Props {
  searchParams: { page?: string; search?: string; status?: string };
}

export default function AbonnementsTable({ searchParams }: Props) {
  const [subs, setSubs]           = useState<Subscription[]>([]);
  const [total, setTotal]         = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [counts, setCounts]       = useState<Record<string, number>>({ total: 0, actif: 0, "expiré": 0, suspendu: 0, en_attente: 0 });
  const [loading, setLoading]     = useState(true);

  const [search, setSearch]   = useState(searchParams.search ?? "");
  const [status, setStatus]   = useState(searchParams.status ?? "");
  const [page, setPage]       = useState(parseInt(searchParams.page ?? "1"));

  const [filterOpen, setFilterOpen] = useState(false);
  const [openMenu, setOpenMenu]     = useState<string | null>(null);
  const [menuPos, setMenuPos]       = useState<{ top: number; right: number } | null>(null);
  const filterRef = useRef<HTMLDivElement>(null);
  const [cancelling, setCancelling]   = useState<string | null>(null);
  const [confirmCancel, setConfirmCancel] = useState<{ documentId: string; name: string } | null>(null);
  const [notice, setNotice]           = useState<{ type: "success" | "error"; msg: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (search) p.set("search", search);
    if (status) p.set("status", status);
    const res = await fetch(`/api/admin/ct-subscriptions?${p}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setSubs(d?.data ?? []);
      setTotal(d?.meta?.pagination?.total ?? 0);
      setPageCount(d?.meta?.pagination?.pageCount ?? 1);
      setCounts(d?.meta?.counts ?? { total: 0, actif: 0, "expiré": 0, suspendu: 0, en_attente: 0 });
    }
    setLoading(false);
  }, [page, search, status]);

  useEffect(() => { load(); }, [load]);

  // Fermer le menu au clic extérieur
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (openMenu && !(e.target as HTMLElement).closest("[data-menu]")) setOpenMenu(null);
      if (filterOpen && filterRef.current && !filterRef.current.contains(e.target as Node)) setFilterOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, [openMenu, filterOpen]);

  function changeStatus(s: string) {
    setStatus(s);
    setPage(1);
    setFilterOpen(false);
  }

  function clearSearch() {
    setSearch("");
    setPage(1);
  }

  async function handleCancel(documentId: string) {
    setCancelling(documentId);
    setConfirmCancel(null);
    const res = await fetch(`/api/admin/ct-subscriptions/${documentId}`, { method: "PATCH" });
    setCancelling(null);
    if (res.ok) {
      setNotice({ type: "success", msg: "Abonnement résilié. Le statut a été mis à jour." });
      setTimeout(() => setNotice(null), 4000);
      load();
    } else {
      setNotice({ type: "error", msg: "Erreur lors de la résiliation." });
      setTimeout(() => setNotice(null), 4000);
    }
    setOpenMenu(null);
  }

  const STATUS_TABS = [
    { label: "Tous",       value: "" },
    { label: "Actifs",     value: "actif" },
    { label: "Expirés",    value: "expiré" },
    { label: "En attente", value: "en_attente" },
    { label: "Suspendus",  value: "suspendu" },
  ];

  const activeFiltersCount = (status ? 1 : 0);

  return (
    <div className="space-y-3">

      {/* Modal confirmation résiliation */}
      {confirmCancel && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full">
            <div className="flex items-center gap-2 px-5 py-4 border-b border-gray-100">
              <AlertTriangle size={18} className="text-orange-500 shrink-0" />
              <h3 className="font-semibold text-[#1d2327]">Résilier l&apos;abonnement</h3>
            </div>
            <div className="px-5 py-4">
              <p className="text-[13px] text-gray-600 mb-1">
                Confirmer la résiliation de l&apos;abonnement de <strong>{confirmCancel.name}</strong> ?
              </p>
              <p className="text-[12px] text-gray-400">
                L&apos;abonnement passera au statut Annulé et restera dans l&apos;historique.
              </p>
            </div>
            <div className="flex gap-2 px-5 py-4 border-t border-gray-100">
              <button
                type="button"
                onClick={() => setConfirmCancel(null)}
                disabled={!!cancelling}
                className="flex-1 px-4 py-2.5 text-[13px] border border-gray-200 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Annuler
              </button>
              <button
                type="button"
                onClick={() => handleCancel(confirmCancel.documentId)}
                disabled={!!cancelling}
                className="flex-1 px-4 py-2.5 text-[13px] bg-orange-500 hover:bg-orange-600 text-white rounded-lg font-medium disabled:opacity-60"
              >
                {cancelling ? "Résiliation..." : "Confirmer la résiliation"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notice */}
      {notice && (
        <div className={`px-4 py-2.5 border-l-4 rounded text-[13px] text-[#1d2327] ${
          notice.type === "success" ? "bg-[#f0fff4] border-l-[#00a32a]" : "bg-[#fcf0f1] border-l-[#d63638]"
        }`}>
          {notice.msg}
        </div>
      )}

      {/* Barre de recherche + filtre */}
      <div className="flex items-center gap-2">
        {/* Search avec chips */}
        <div className="flex-1 flex items-center gap-1.5 flex-wrap bg-white border border-gray-300 rounded px-3 py-1.5 min-h-[34px] focus-within:border-[#2271b1] transition-colors">
          {status && (
            <button
              onClick={() => changeStatus("")}
              className="inline-flex items-center gap-1 rounded-full bg-[#2271b1]/10 px-2 py-0.5 text-[11px] font-semibold text-[#2271b1] hover:bg-[#2271b1]/20 transition-colors"
            >
              {STATUS_CFG[status]?.label ?? status}
              <X size={10} />
            </button>
          )}
          <div className="flex flex-1 items-center min-w-[120px] gap-1.5">
            <Search size={13} className="text-gray-400 shrink-0" />
            <input
              type="text"
              placeholder="Abonné, plan, email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); } }}
              className="w-full bg-transparent text-[13px] outline-none placeholder:text-gray-400 text-[#1d2327]"
            />
            {search && (
              <button onClick={clearSearch} className="text-gray-400 hover:text-gray-600 shrink-0">
                <X size={12} />
              </button>
            )}
          </div>
        </div>

        {/* Bouton filtre */}
        <div className="relative" ref={filterRef}>
          <button
            onClick={() => setFilterOpen((v) => !v)}
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[13px] border rounded transition-colors ${
              filterOpen || activeFiltersCount > 0
                ? "bg-[#2271b1]/10 border-[#2271b1] text-[#2271b1]"
                : "bg-white border-gray-300 text-[#1d2327] hover:bg-gray-50"
            }`}
          >
            <SlidersHorizontal size={13} />
            Filtres
            {activeFiltersCount > 0 && (
              <span className="bg-[#2271b1] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center leading-none">
                {activeFiltersCount}
              </span>
            )}
          </button>

          {filterOpen && (
            <div className="absolute right-0 top-full mt-1 z-30 w-64 bg-white border border-gray-200 rounded shadow-lg p-4">
              <p className="text-[11px] font-semibold text-[#1d2327] uppercase tracking-wide mb-2">Statut</p>
              <div className="flex flex-wrap gap-1.5 mb-3">
                {STATUS_TABS.map((t) => (
                  <button
                    key={t.value}
                    onClick={() => changeStatus(t.value)}
                    className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors ${
                      status === t.value
                        ? "border-[#2271b1] bg-[#2271b1]/10 text-[#2271b1]"
                        : "border-gray-200 text-gray-500 hover:border-[#2271b1]/50"
                    }`}
                  >
                    {t.label}
                    {t.value ? ` (${counts[t.value] ?? 0})` : ` (${counts.total ?? 0})`}
                  </button>
                ))}
              </div>
              <div className="flex items-center justify-between pt-2 border-t border-gray-100">
                <button
                  onClick={() => { changeStatus(""); }}
                  className="text-[12px] text-gray-500 hover:text-[#1d2327]"
                >
                  Effacer
                </button>
                <button
                  onClick={() => setFilterOpen(false)}
                  className="px-3 py-1.5 text-[12px] bg-[#1d2327] text-white rounded font-medium hover:bg-black"
                >
                  Appliquer
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Tabs statut style WordPress */}
      <ul className="flex items-center text-[13px] gap-0 border-b border-gray-200 pb-0 -mb-3">
        {STATUS_TABS.map((t, i) => {
          const active = status === t.value;
          const count = t.value ? (counts[t.value] ?? 0) : (counts.total ?? 0);
          return (
            <li key={t.value} className="flex items-center">
              {i > 0 && <span className="text-gray-300 mx-1.5 text-[11px]">|</span>}
              <button
                onClick={() => changeStatus(t.value)}
                className={active
                  ? "font-semibold text-[#1d2327] pb-3 border-b-2 border-[#2271b1]"
                  : "text-[#2271b1] hover:text-[#135e96] hover:underline pb-3"}
              >
                {t.label} ({count})
              </button>
            </li>
          );
        })}
      </ul>

      {/* Table */}
      <div className="bg-white border border-gray-300 rounded shadow-none overflow-hidden">
        {loading ? (
          <div className="px-5 py-8 text-[13px] text-gray-400 text-center">Chargement...</div>
        ) : subs.length === 0 ? (
          <div className="px-5 py-12 text-center text-[13px] text-gray-500">
            Aucun abonnement{status ? ` avec le statut "${STATUS_CFG[status]?.label ?? status}"` : ""} trouvé.
          </div>
        ) : (
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-[#f6f7f7] border-b border-gray-200">
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Abonné</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wide">Forfait</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wide hidden md:table-cell">Période</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wide hidden lg:table-cell">Statut</th>
                <th className="text-left px-4 py-2.5 text-[11px] font-semibold text-gray-500 uppercase tracking-wide hidden xl:table-cell">Paiement</th>
                <th className="px-4 py-2.5 w-10"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {subs.map((sub) => {
                const cfg = STATUS_CFG[sub.status] ?? STATUS_CFG.en_attente;
                const expiring = sub.status === "actif" && isExpiringSoon(sub.endDate);
                return (
                  <tr key={sub.documentId} className="hover:bg-[#f9f9f9] transition-colors group">

                    {/* Abonné */}
                    <td className="px-4 py-3 align-middle">
                      {sub.subscriber ? (
                        <div>
                          <Link
                            href={`/admin/abonnes/${sub.subscriber.documentId}`}
                            className="font-medium text-[#1d2327] hover:text-[#2271b1] hover:underline"
                          >
                            {sub.subscriber.name}
                          </Link>
                          <p className="text-[11px] text-gray-400 mt-0.5">{sub.subscriber.email}</p>
                        </div>
                      ) : (
                        <span className="text-gray-400 italic text-[12px]">Abonné supprimé</span>
                      )}
                    </td>

                    {/* Forfait */}
                    <td className="px-4 py-3 align-middle">
                      <span className="font-medium text-[#1d2327]">
                        {sub.planLabel || sub.planCode || "Sans forfait"}
                      </span>
                      {/* Statut visible inline sur mobile */}
                      <div className="mt-1 lg:hidden">
                        <span className={`inline-flex text-[10px] px-2 py-0.5 rounded-full border font-medium ${cfg.cls}`}>
                          {cfg.label}
                        </span>
                      </div>
                    </td>

                    {/* Période */}
                    <td className="px-4 py-3 align-middle hidden md:table-cell">
                      <span className="text-[#1d2327]">{fmtDate(sub.startDate)}</span>
                      <p className={`text-[11px] mt-0.5 ${expiring ? "text-orange-500 font-medium" : "text-gray-400"}`}>
                        {expiring ? "Expire " : ""}{fmtDate(sub.endDate)}
                      </p>
                    </td>

                    {/* Statut */}
                    <td className="px-4 py-3 align-middle hidden lg:table-cell">
                      <span className={`inline-flex text-[11px] px-2.5 py-0.5 rounded-full border font-medium ${cfg.cls}`}>
                        {cfg.label}
                      </span>
                    </td>

                    {/* Paiement */}
                    <td className="px-4 py-3 align-middle hidden xl:table-cell">
                      <span className="text-[#1d2327]">
                        {sub.paymentMethod ? (PAYMENT_LABELS[sub.paymentMethod] ?? sub.paymentMethod) : "Non renseigné"}
                      </span>
                    </td>

                    {/* Actions dropdown */}
                    <td className="px-4 py-3 align-middle text-right" data-menu>
                      <div className="relative inline-block" data-menu>
                        <button
                          data-menu
                          onClick={(e) => {
                            const rect = (e.currentTarget as HTMLElement).getBoundingClientRect();
                            setMenuPos({ top: rect.bottom + 4, right: window.innerWidth - rect.right });
                            setOpenMenu(openMenu === sub.documentId ? null : sub.documentId);
                          }}
                          className="p-1.5 rounded text-gray-400 hover:text-[#1d2327] hover:bg-gray-100 transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100"
                        >
                          <MoreVertical size={15} />
                        </button>
                        {openMenu === sub.documentId && menuPos && (
                          <div
                            data-menu
                            className="fixed w-48 bg-white border border-gray-200 rounded shadow-xl py-1 text-[13px]"
                            style={{ top: menuPos.top, right: menuPos.right, zIndex: 99999 }}
                          >
                            {sub.subscriber && (
                              <Link
                                href={`/admin/abonnes/${sub.subscriber.documentId}?tab=abonnement`}
                                className="flex items-center gap-2 px-4 py-2 text-[#1d2327] hover:bg-[#f6f7f7] transition-colors no-underline"
                                onClick={() => setOpenMenu(null)}
                              >
                                <UserCheck size={13} className="text-gray-400" />
                                Voir l&apos;abonné
                              </Link>
                            )}
                            {sub.status !== "annulé" && (
                              <>
                                <div className="border-t border-gray-100 my-1" />
                                <button
                                  onClick={() => {
                                    setOpenMenu(null);
                                    setConfirmCancel({ documentId: sub.documentId, name: sub.subscriber?.name ?? "cet abonné" });
                                  }}
                                  disabled={cancelling === sub.documentId}
                                  className="flex items-center gap-2 px-4 py-2 w-full text-left text-orange-600 hover:bg-orange-50 transition-colors disabled:opacity-50"
                                >
                                  <Ban size={13} />
                                  {cancelling === sub.documentId ? "Résiliation..." : "Résilier"}
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Footer : total + pagination */}
      <div className="flex items-center justify-between text-[13px] text-gray-500">
        <span>{total} abonnement{total > 1 ? "s" : ""}</span>
        {pageCount > 1 && (
          <div className="flex items-center gap-1">
            <button onClick={() => setPage(1)} disabled={page <= 1}
              className="px-2 py-1 hover:text-[#1d2327] disabled:text-gray-300">«</button>
            <button onClick={() => setPage((p) => p - 1)} disabled={page <= 1}
              className="px-2 py-1 hover:text-[#1d2327] disabled:text-gray-300">‹</button>
            <span className="px-2">{page} / {pageCount}</span>
            <button onClick={() => setPage((p) => p + 1)} disabled={page >= pageCount}
              className="px-2 py-1 hover:text-[#1d2327] disabled:text-gray-300">›</button>
            <button onClick={() => setPage(pageCount)} disabled={page >= pageCount}
              className="px-2 py-1 hover:text-[#1d2327] disabled:text-gray-300">»</button>
          </div>
        )}
      </div>
    </div>
  );
}
