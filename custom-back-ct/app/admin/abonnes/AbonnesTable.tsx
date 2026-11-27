"use client";

import { useState, useEffect, useCallback, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

interface Subscriber {
  documentId: string;
  name: string;
  email: string;
  phone?: string | null;
  accountStatus: string;
  isActive: boolean;
  registeredAt?: string | null;
  lastAccess?: string | null;
  migratedFromAbonnement?: boolean;
  subscription?: {
    status?: string;
    planLabel?: string | null;
    planCode?: string | null;
    endDate?: string | null;
  } | null;
}

const ACCOUNT_BADGE: Record<string, string> = {
  actif:    "bg-green-50 text-green-700 border-green-200",
  inactif:  "bg-gray-50 text-gray-500 border-gray-200",
  suspendu: "bg-red-50 text-red-700 border-red-200",
};

const SUB_BADGE: Record<string, string> = {
  actif:      "bg-[#0A8A43]/10 text-[#0A8A43] border-[#0A8A43]/20",
  "expiré":   "bg-orange-50 text-orange-600 border-orange-200",
  suspendu:   "bg-red-50 text-red-600 border-red-100",
  en_attente: "bg-blue-50 text-blue-600 border-blue-100",
  "annulé":   "bg-gray-50 text-gray-500 border-gray-100",
};

function fmtDate(d?: string | null) {
  if (!d) return null;
  try { return new Date(d).toLocaleDateString("fr-FR"); } catch { return d; }
}

interface Props {
  searchParams: { page?: string; search?: string; status?: string };
}

export default function AbonnesTable({ searchParams }: Props) {
  const router = useRouter();
  const urlSP = useSearchParams();
  const [, startTransition] = useTransition();

  const [subs, setSubs]         = useState<Subscriber[]>([]);
  const [total, setTotal]       = useState(0);
  const [pageCount, setPageCount] = useState(1);
  const [counts, setCounts]     = useState({ total: 0, actif: 0, inactif: 0, suspendu: 0 });
  const [loading, setLoading]   = useState(true);

  const [search, setSearch]   = useState(searchParams.search ?? "");
  const [status, setStatus]   = useState(searchParams.status ?? "");
  const [page,   setPage]     = useState(parseInt(searchParams.page ?? "1"));

  const load = useCallback(async () => {
    setLoading(true);
    const p = new URLSearchParams({ page: String(page), pageSize: "20" });
    if (search) p.set("search", search);
    if (status) p.set("status", status);
    const res = await fetch(`/api/admin/ct-subscribers?${p}`, { cache: "no-store" });
    if (res.ok) {
      const d = await res.json();
      setSubs(d?.data ?? []);
      setTotal(d?.meta?.pagination?.total ?? 0);
      setPageCount(d?.meta?.pagination?.pageCount ?? 1);
      setCounts(d?.meta?.counts ?? { total: 0, actif: 0, inactif: 0, suspendu: 0 });
    }
    setLoading(false);
  }, [page, search, status]);

  useEffect(() => { load(); }, [load]);

  function nav(updates: Record<string, string>) {
    const p = new URLSearchParams(urlSP.toString());
    for (const [k, v] of Object.entries(updates)) v ? p.set(k, v) : p.delete(k);
    p.delete("page");
    startTransition(() => router.push(`/admin/abonnes?${p}`));
  }

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    setPage(1);
    nav({ search, status });
  }

  function changeStatus(s: string) {
    setStatus(s);
    setPage(1);
    nav({ search, status: s });
  }

  async function handleDelete(documentId: string, name: string) {
    if (!confirm(`Supprimer (désactiver) ${name} ?`)) return;
    await fetch(`/api/admin/ct-subscribers/${documentId}`, { method: "DELETE" });
    load();
  }

  const tabs = [
    { label: "Tous",      value: "",         count: counts.total },
    { label: "Actifs",    value: "actif",    count: counts.actif },
    { label: "Inactifs",  value: "inactif",  count: counts.inactif },
    { label: "Suspendus", value: "suspendu", count: counts.suspendu },
  ];

  return (
    <div className="space-y-0">
      {/* Status tabs */}
      <ul className="flex items-center mb-3 text-[13px] gap-0">
        {tabs.map((tab, i) => {
          const active = status === tab.value;
          return (
            <li key={tab.value} className="flex items-center">
              {i > 0 && <span className="text-gray-300 mx-1.5">|</span>}
              <button
                onClick={() => changeStatus(tab.value)}
                className={active
                  ? "font-semibold text-[#1d2327] cursor-default"
                  : "text-[#2271b1] hover:text-[#135e96] hover:underline cursor-pointer"}
              >
                {tab.label} ({tab.count})
              </button>
            </li>
          );
        })}
      </ul>

      {/* Search bar */}
      <div className="flex items-center justify-end mb-2">
        <form onSubmit={handleSearch} className="flex items-center gap-1">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher des abonnés…"
            className="text-[13px] px-3 py-1.5 border border-gray-300 rounded bg-white text-[#1d2327] focus:outline-none focus:border-[#2271b1] w-52"
          />
          <button type="submit" className="px-3 py-1.5 text-[13px] bg-white border border-gray-300 rounded hover:bg-gray-50 text-[#1d2327]">
            Chercher
          </button>
          {search && (
            <button type="button" onClick={() => { setSearch(""); setPage(1); nav({ status }); }}
              className="text-[13px] text-gray-400 hover:text-gray-700 px-1">✕</button>
          )}
        </form>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-sm">
        {loading ? (
          <p className="text-[13px] text-gray-400 px-4 py-6">Chargement…</p>
        ) : subs.length === 0 ? (
          <p className="text-[13px] text-gray-500 px-4 py-6">Aucun abonné trouvé.</p>
        ) : (
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide text-left px-3 py-2">Nom</th>
                <th className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide text-left px-3 py-2 hidden sm:table-cell">Email</th>
                <th className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide text-left px-3 py-2 hidden lg:table-cell">Abonnement</th>
                <th className="text-[11px] font-semibold text-gray-500 uppercase tracking-wide text-left px-3 py-2 hidden xl:table-cell">Inscrit le</th>
              </tr>
            </thead>
            <tbody>
              {subs.map((sub, idx) => (
                <tr
                  key={sub.documentId}
                  className={`group border-b border-gray-100 last:border-0 ${idx % 2 === 0 ? "bg-white" : "bg-gray-50/60"} hover:bg-yellow-50/40 transition-colors`}
                >
                  {/* Nom */}
                  <td className="px-3 py-2 align-top">
                    <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                      <Link href={`/admin/abonnes/${sub.documentId}`}
                        className="text-[13px] font-medium text-[#1d2327] hover:text-[#2271b1] hover:underline leading-snug">
                        {sub.name}
                      </Link>
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium ${ACCOUNT_BADGE[sub.accountStatus] ?? ACCOUNT_BADGE.inactif}`}>
                        {sub.accountStatus}
                      </span>
                      {sub.migratedFromAbonnement && (
                        <span className="text-[10px] bg-blue-50 text-blue-500 border border-blue-100 px-1.5 py-0.5 rounded-full font-medium">migré</span>
                      )}
                    </div>
                    {/* Row actions on hover */}
                    <div className="flex items-center gap-0 text-[11px] text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity">
                      <Link href={`/admin/abonnes/${sub.documentId}`} className="hover:text-[#1d2327] hover:underline">Modifier</Link>
                      <span className="mx-1 text-gray-300">|</span>
                      <button onClick={() => handleDelete(sub.documentId, sub.name)} className="hover:text-red-600 hover:underline">Supprimer</button>
                    </div>
                  </td>
                  {/* Email */}
                  <td className="px-3 py-2 align-top hidden sm:table-cell">
                    <span className="text-[13px] text-[#2271b1]">{sub.email}</span>
                    {sub.phone && <p className="text-[11px] text-gray-400 mt-0.5">{sub.phone}</p>}
                  </td>
                  {/* Abonnement */}
                  <td className="px-3 py-2 align-top hidden lg:table-cell">
                    {sub.subscription ? (
                      <>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-full border font-medium ${SUB_BADGE[sub.subscription.status ?? ""] ?? SUB_BADGE.en_attente}`}>
                          {sub.subscription.status}
                        </span>
                        {sub.subscription.planLabel && (
                          <p className="text-[11px] text-gray-500 mt-0.5">{sub.subscription.planLabel}</p>
                        )}
                        {sub.subscription.endDate && (
                          <p className="text-[11px] text-gray-400">exp. {fmtDate(sub.subscription.endDate)}</p>
                        )}
                      </>
                    ) : (
                      <span className="text-[12px] text-gray-400">—</span>
                    )}
                  </td>
                  {/* Date inscription */}
                  <td className="px-3 py-2 align-top hidden xl:table-cell">
                    <span className="text-[13px] text-gray-600">{fmtDate(sub.registeredAt) ?? "—"}</span>
                    {sub.lastAccess && (
                      <p className="text-[11px] text-gray-400">accès {fmtDate(sub.lastAccess)}</p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination */}
      {pageCount > 1 && (
        <div className="flex items-center justify-between mt-4">
          <p className="text-[13px] text-gray-500">{total} abonné{total > 1 ? "s" : ""}</p>
          <div className="flex items-center gap-1 text-[13px]">
            <button onClick={() => setPage(1)} disabled={page <= 1}
              className="px-2 py-1 text-gray-500 hover:text-[#1d2327] disabled:text-gray-300">«</button>
            <button onClick={() => setPage((p) => p - 1)} disabled={page <= 1}
              className="px-2 py-1 text-gray-500 hover:text-[#1d2327] disabled:text-gray-300">‹</button>
            <span className="flex items-center gap-1 text-gray-500">
              <input type="number" min={1} max={pageCount} value={page}
                onChange={(e) => { const v = parseInt(e.target.value); if (v >= 1 && v <= pageCount) setPage(v); }}
                className="w-10 text-center text-[13px] border border-gray-300 rounded px-1 py-0.5 focus:outline-none focus:border-[#2271b1]" />
              de {pageCount}
            </span>
            <button onClick={() => setPage((p) => p + 1)} disabled={page >= pageCount}
              className="px-2 py-1 text-gray-500 hover:text-[#1d2327] disabled:text-gray-300">›</button>
            <button onClick={() => setPage(pageCount)} disabled={page >= pageCount}
              className="px-2 py-1 text-gray-500 hover:text-[#1d2327] disabled:text-gray-300">»</button>
          </div>
        </div>
      )}
    </div>
  );
}
