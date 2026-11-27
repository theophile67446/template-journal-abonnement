"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Download, CheckCircle, FileBarChart, ChevronDown, Search, X, Building2 } from "lucide-react";
import { Postbox, wpInput, wpLabel, btnPrimary, btnSecondary, WpNotice } from "./SponsoringUi";

function daysAgo(n: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

interface CampaignOption {
  documentId: string;
  label: string;
}

function CampaignSearchDropdown({
  value,
  onChange,
}: {
  value: string;
  onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [allOptions, setAllOptions] = useState<CampaignOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<CampaignOption | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const fetchCampaigns = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ pageSize: "100" });
      const res = await fetch(`/api/sponsored/campaigns?${params}`);
      if (!res.ok) return;
      const json = await res.json() as {
        campaigns: Array<{
          documentId: string;
          article?: { title?: string } | null;
          advertiser?: { name?: string } | null;
        }>;
      };
      const opts: CampaignOption[] = (json.campaigns ?? []).map((c) => ({
        documentId: c.documentId,
        label:
          [c.article?.title, c.advertiser?.name].filter(Boolean).join(" — ") ||
          c.documentId,
      }));
      setAllOptions(opts);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && allOptions.length === 0) {
      fetchCampaigns();
    }
  }, [open, allOptions.length, fetchCampaigns]);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const filtered = query
    ? allOptions.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()))
    : allOptions;

  function select(opt: CampaignOption) {
    setSelected(opt);
    onChange(opt.documentId);
    setOpen(false);
    setQuery("");
  }

  function clear(e: React.MouseEvent) {
    e.stopPropagation();
    setSelected(null);
    onChange("");
    setQuery("");
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setOpen((o) => !o);
          setTimeout(() => inputRef.current?.focus(), 50);
        }}
        className={`${wpInput} flex items-center justify-between gap-2 cursor-pointer text-left`}
      >
        <span className={selected ? "text-[#1d2327] truncate" : "text-gray-400 truncate"}>
          {selected ? selected.label : "Sélectionner une campagne…"}
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {selected && (
            <span onClick={clear} className="text-gray-400 hover:text-gray-600 cursor-pointer">
              <X size={12} />
            </span>
          )}
          <ChevronDown
            size={14}
            className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`}
          />
        </span>
      </button>

      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-md shadow-lg">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100">
            <Search size={13} className="text-gray-400 shrink-0" />
            <input
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher par titre d'article…"
              className="flex-1 text-[13px] outline-none placeholder:text-gray-400"
            />
          </div>
          <ul className="max-h-52 overflow-y-auto divide-y divide-gray-50">
            {loading && (
              <li className="px-3 py-3 text-[12px] text-gray-400 text-center">
                Chargement…
              </li>
            )}
            {!loading && filtered.length === 0 && (
              <li className="px-3 py-3 text-[12px] text-gray-400 text-center">
                Aucune campagne trouvée
              </li>
            )}
            {!loading &&
              filtered.map((opt) => (
                <li
                  key={opt.documentId}
                  onClick={() => select(opt)}
                  className={`px-3 py-2.5 text-[13px] cursor-pointer hover:bg-gray-50 truncate ${
                    value === opt.documentId
                      ? "bg-green-50 text-ct-green font-medium"
                      : "text-[#1d2327]"
                  }`}
                >
                  {opt.label}
                </li>
              ))}
          </ul>
        </div>
      )}
    </div>
  );
}

interface AdvertiserOption { documentId: string; name: string; }

function AdvertiserSearchDropdown({
  value, onChange,
}: {
  value: string; onChange: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<AdvertiserOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<AdvertiserOption | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    if (options.length > 0) return;
    setLoading(true);
    try {
      const res = await fetch("/api/sponsored/advertisers");
      const json = res.ok ? await res.json() : { advertisers: [] };
      setOptions(json.advertisers ?? []);
    } finally { setLoading(false); }
  }, [options.length]);

  useEffect(() => {
    if (open) { load(); setTimeout(() => inputRef.current?.focus(), 50); }
  }, [open, load]);

  useEffect(() => {
    function outside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);

  const filtered = query
    ? options.filter((o) => o.name.toLowerCase().includes(query.toLowerCase()))
    : options;

  function select(o: AdvertiserOption) {
    setSelected(o);
    onChange(o.documentId);
    setOpen(false);
    setQuery("");
  }

  function clear(e: React.MouseEvent) {
    e.stopPropagation();
    setSelected(null);
    onChange("");
    setQuery("");
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`${wpInput} flex items-center justify-between gap-2 cursor-pointer text-left`}
      >
        <span className="flex items-center gap-2 flex-1 min-w-0">
          <Building2 size={13} className="text-gray-400 shrink-0" />
          <span className={`truncate ${selected ? "text-[#1d2327]" : "text-gray-400"}`}>
            {selected ? selected.name : "Sélectionner un annonceur…"}
          </span>
        </span>
        <span className="flex items-center gap-1 shrink-0">
          {selected && <span onClick={clear} className="text-gray-400 hover:text-gray-600"><X size={12} /></span>}
          <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-lg overflow-hidden">
          <div className="flex items-center gap-2 px-3 py-2 border-b border-gray-100">
            <Search size={13} className="text-gray-400 shrink-0" />
            <input ref={inputRef} value={query} onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher un annonceur…" className="flex-1 text-[13px] outline-none placeholder:text-gray-400" />
          </div>
          <ul className="max-h-52 overflow-y-auto divide-y divide-gray-50">
            {loading && <li className="px-3 py-3 text-[12px] text-gray-400 text-center">Chargement…</li>}
            {!loading && filtered.length === 0 && (
              <li className="px-3 py-3 text-[12px] text-gray-400 text-center">
                {query ? "Aucun résultat" : "Aucun annonceur"}
              </li>
            )}
            {!loading && filtered.map((o) => (
              <li key={o.documentId} onClick={() => select(o)}
                className={`px-3 py-2.5 text-[13px] cursor-pointer hover:bg-gray-50 truncate ${value === o.documentId ? "text-[#0A8A43] font-medium bg-green-50" : "text-[#1d2327]"}`}>
                {o.name}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function DownloadButton({
  href,
  label,
  disabled,
}: {
  href: string;
  label: string;
  disabled?: boolean;
}) {
  const [done, setDone] = useState(false);

  function handleClick() {
    if (disabled) return;
    setDone(true);
    setTimeout(() => setDone(false), 3000);
  }

  return (
    <a
      href={disabled ? undefined : href}
      onClick={handleClick}
      download
      className={`${btnPrimary} ${disabled ? "opacity-40 pointer-events-none" : done ? "bg-emerald-800" : ""}`}
    >
      {done ? <CheckCircle size={14} /> : <Download size={14} />}
      {done ? "Téléchargement lancé" : label}
    </a>
  );
}

function GlobalExport() {
  const [from, setFrom] = useState(daysAgo(30));
  const [to, setTo] = useState(todayUTC());
  const [includeCompleted, setIncludeCompleted] = useState(true);

  const href = `/api/sponsored/exports/global?from=${from}&to=${to}&includeCompleted=${includeCompleted}`;

  return (
    <Postbox title="Export global">
      <p className="text-[13px] text-gray-500 mb-4">
        Toutes les campagnes, tous les annonceurs. Une ligne par jour par campagne.
      </p>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className={wpLabel}>Du</label>
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={wpInput} />
        </div>
        <div>
          <label className={wpLabel}>Au</label>
          <input type="date" value={to} min={from} max={todayUTC()} onChange={(e) => setTo(e.target.value)} className={wpInput} />
        </div>
      </div>
      <label className="flex items-center gap-2 cursor-pointer text-[13px] text-gray-600 mb-4">
        <input
          type="checkbox"
          checked={includeCompleted}
          onChange={(e) => setIncludeCompleted(e.target.checked)}
          className="rounded border-gray-300"
        />
        Inclure les campagnes terminées / annulées
      </label>
      <DownloadButton href={href} label="Télécharger le CSV global" />
    </Postbox>
  );
}

function CampaignExport() {
  const [campaignId, setCampaignId] = useState("");
  const [from, setFrom] = useState(daysAgo(30));
  const [to, setTo] = useState(todayUTC());

  const href = `/api/sponsored/exports/campaign/${campaignId.trim()}?from=${from}&to=${to}`;
  const valid = campaignId.trim().length > 0;

  return (
    <Postbox title="Export par campagne">
      <p className="text-[13px] text-gray-500 mb-4">
        Stats journalières d&apos;une campagne : vues, clics, CTR, conversions.
      </p>
      <div className="mb-3">
        <label className={wpLabel}>Article sponsorisé</label>
        <CampaignSearchDropdown value={campaignId} onChange={setCampaignId} />
      </div>
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div>
          <label className={wpLabel}>Du</label>
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={wpInput} />
        </div>
        <div>
          <label className={wpLabel}>Au</label>
          <input type="date" value={to} min={from} max={todayUTC()} onChange={(e) => setTo(e.target.value)} className={wpInput} />
        </div>
      </div>
      <div className="flex items-center gap-2 flex-wrap">
        <DownloadButton href={href} label="Télécharger le CSV campagne" disabled={!valid} />
        <a
          href={valid ? `/api/sponsored/exports/campaign/${campaignId.trim()}/pdf?from=${from}&to=${to}` : undefined}
          target="_blank"
          rel="noopener noreferrer"
          className={`${btnSecondary} ${!valid ? "opacity-40 pointer-events-none" : ""}`}
        >
          <FileBarChart size={14} />
          Rapport PDF
        </a>
      </div>
    </Postbox>
  );
}

function AdvertiserExport() {
  const [advertiserId, setAdvertiserId] = useState("");
  const [from, setFrom] = useState(daysAgo(90));
  const [to, setTo] = useState(todayUTC());
  const [includeCompleted, setIncludeCompleted] = useState(true);

  const href = `/api/sponsored/exports/advertiser/${advertiserId.trim()}?from=${from}&to=${to}&includeCompleted=${includeCompleted}`;
  const valid = advertiserId.trim().length > 0;

  return (
    <Postbox title="Export par annonceur">
      <p className="text-[13px] text-gray-500 mb-4">
        Toutes les campagnes d&apos;un annonceur avec totaux stats sur la période.
      </p>
      <div className="mb-3">
        <label className={wpLabel}>Annonceur</label>
        <AdvertiserSearchDropdown value={advertiserId} onChange={setAdvertiserId} />
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div>
          <label className={wpLabel}>Du</label>
          <input type="date" value={from} max={to} onChange={(e) => setFrom(e.target.value)} className={wpInput} />
        </div>
        <div>
          <label className={wpLabel}>Au</label>
          <input type="date" value={to} min={from} max={todayUTC()} onChange={(e) => setTo(e.target.value)} className={wpInput} />
        </div>
      </div>
      <label className="flex items-center gap-2 cursor-pointer text-[13px] text-gray-600 mb-4">
        <input
          type="checkbox"
          checked={includeCompleted}
          onChange={(e) => setIncludeCompleted(e.target.checked)}
          className="rounded border-gray-300"
        />
        Inclure les campagnes terminées / annulées
      </label>
      <DownloadButton href={href} label="Télécharger le CSV annonceur" disabled={!valid} />
    </Postbox>
  );
}

export default function ExportsPanel() {
  return (
    <div className="max-w-[720px] space-y-4">
      <WpNotice type="info">
        Fichiers UTF-8 BOM — compatibles Excel FR (séparateur point-virgule).
        Limite : {Intl.NumberFormat("fr-FR").format(10_000)} lignes par fichier.
      </WpNotice>
      <GlobalExport />
      <CampaignExport />
      <AdvertiserExport />
    </div>
  );
}
