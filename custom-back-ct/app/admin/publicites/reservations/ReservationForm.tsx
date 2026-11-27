"use client";

import { useState, useTransition, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import { Save, Loader2, ChevronDown } from "lucide-react";
import MediaPicker from "@/components/MediaPicker";

const UID = "api::ad-reservation.ad-reservation";

interface AdSpace {
  documentId: string;
  name: string;
  placement?: string;
  placementKey?: string;
  format?: string;
  pricingMonthly?: number;
  isActive?: boolean;
}

interface Advertiser { documentId: string; company_name: string }

interface Reservation {
  documentId: string;
  start_date?: string;
  end_date?: string;
  booking_status?: string;
  status?: string;  // legacy column (migration copies to booking_status)
  total_price?: number;
  notes?: string;
  cancellation_reason?: string;
  headline?: string;
  body?: string;
  image_url?: string;
  link_url?: string;
  cta_label?: string;
  is_simple_image?: boolean;
  background_color?: string;
  text_color?: string;
  ad_space?: { documentId: string };
  advertiser?: { documentId: string };
}

interface Props {
  item?: Reservation;
  adSpaces: AdSpace[];
  advertisers: Advertiser[];
  defaultSpaceId?: string;
  defaultAdvertiserId?: string;
  onSuccess?: () => void;
  onCancel?: () => void;
}

interface PlacementConfig {
  label: string;
  format: string;
  visibility: string;
  previewHeight: number;      // hauteur CSS du preview en px
  previewLabel: string;
  showImage: boolean;
  showBody: boolean;
  showCta: boolean;
  headlineMax: number;
  bodyMax: number;
}

const PLACEMENTS: PlacementConfig[] = [
  {
    label: "Bannière haute", format: "Leaderboard 728×90",
    visibility: "Toutes les pages de rubrique",
    previewHeight: 90, previewLabel: "Leaderboard",
    showImage: true, showBody: false, showCta: true,
    headlineMax: 50, bodyMax: 0,
  },
  {
    label: "Rectangle milieu", format: "Bandeau 970×250",
    visibility: "Page d'accueil",
    previewHeight: 200, previewLabel: "Bandeau",
    showImage: true, showBody: true, showCta: true,
    headlineMax: 70, bodyMax: 100,
  },
  {
    label: "In-article", format: "Encart 620×350",
    visibility: "Pages articles (entre paragraphes)",
    previewHeight: 220, previewLabel: "In-article",
    showImage: true, showBody: true, showCta: true,
    headlineMax: 60, bodyMax: 120,
  },
  {
    label: "Sidebar", format: "Rectangle 300×250",
    visibility: "Colonne droite - pages rubrique",
    previewHeight: 200, previewLabel: "Sidebar",
    showImage: true, showBody: false, showCta: true,
    headlineMax: 45, bodyMax: 0,
  },
  {
    label: "Mobile banner", format: "Bannière 320×100",
    visibility: "Tous les écrans mobiles (bas de page)",
    previewHeight: 80, previewLabel: "Mobile",
    showImage: false, showBody: false, showCta: true,
    headlineMax: 35, bodyMax: 0,
  },
];

function Metabox({ title, children, defaultOpen = true }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)]">
      <button type="button" onClick={() => setOpen(!open)} className="flex items-center justify-between w-full px-4 py-3 border-b border-gray-100/80 text-[13px] font-semibold text-[#1d2327] hover:bg-gray-50/50 text-left transition-colors">
        {title}
        <ChevronDown size={14} className={`text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

const wpInput = "w-full text-[13px] px-3 py-2 border border-gray-200 rounded-lg bg-white focus:border-gray-400 focus:outline-none transition-colors";
const wpLabel = "text-[13px] text-[#1d2327] font-medium mb-1.5 block";

const STATUS_OPTS = [
  { value: "pending",   label: "En attente" },
  { value: "confirmed", label: "Confirmée"  },
  { value: "active",    label: "Active"     },
  { value: "completed", label: "Terminée"   },
  { value: "cancelled", label: "Annulée"    },
];

function getPlacementConfig(placement?: string) {
  if (!placement) return PLACEMENTS[0];
  const p = placement.toLowerCase().replace(/[-_ ]/g, '');
  if (p.includes('banniere') || p.includes('leaderboard') || p.includes('header')) return PLACEMENTS[0]; // Bannière haute / header
  if (p.includes('homeleaderboard') || p.includes('contentleaderboard')) return PLACEMENTS[0];
  if (p.includes('homemrec') || p.includes('rectangle') || p.includes('mrec') || p.includes('bandeau') || p.includes('970')) return PLACEMENTS[1]; // Rectangle / home mrec
  if (p.includes('rubriquemrec')) return PLACEMENTS[3]; // Sidebar
  if (p.includes('inarticle') || p.includes('articleincontent')) return PLACEMENTS[2]; // In-article
  if (p.includes('articlesidebar')) return PLACEMENTS[3]; // Sidebar
  if (p.includes('sidebar')) return PLACEMENTS[3]; // Sidebar
  if (p.includes('skyscraper')) return PLACEMENTS[3]; // Sidebar
  if (p.includes('mobile')) return PLACEMENTS[4]; // Mobile banner
  return PLACEMENTS[0]; // fallback → Bannière haute
}

function parseDim(format?: string) {
  const m = format?.match(/(\d+)[×x](\d+)/i);
  return m ? { w: parseInt(m[1]), h: parseInt(m[2]) } : { w: 0, h: 0 };
}

function fmtPrice(n?: number) {
  return n ? n.toLocaleString("fr-FR") + " FCFA" : "-";
}

function LivePreview({
  placement,
  headline,
  body,
  imageUrl,
  ctaLabel,
  advertiser,
  isSimpleImage = false,
}: {
  placement?: string;
  format?: string;
  headline: string;
  body: string;
  imageUrl: string;
  ctaLabel: string;
  advertiser: string;
  isSimpleImage?: boolean;
}) {
  const cfg = useMemo(() => getPlacementConfig(placement), [placement]); // placement here is the pkg key like banniere-haute or placementKey

  const baseWrap = "rounded-lg overflow-hidden border border-gray-200 bg-gray-50";

  // ── Mobile banner ──
  if (placement === "mobile-banner" || (placement || "").toLowerCase().includes("mobile")) {
    return (
      <div className={baseWrap} style={{ height: cfg.previewHeight }}>
        {isSimpleImage ? (
          <div className="h-full flex items-center justify-center px-4">
            <span className="text-[10px] text-gray-400">Image publicitaire simple</span>
          </div>
        ) : (
          <div className="h-full flex items-center justify-between px-4">
            <div className="min-w-0">
              <p className="text-[8px] font-semibold uppercase tracking-wider text-gray-400 mb-0.5">Pub · {advertiser || "Annonceur"}</p>
              <p className="text-xs font-semibold text-[#1d2327] truncate">{headline || "Votre message ici"}</p>
            </div>
            <span className="ml-3 shrink-0 px-2.5 py-1 bg-[#1d2327] text-white text-[9px] font-semibold rounded-full">{ctaLabel || "Voir"}</span>
          </div>
        )}
      </div>
    );
  }

  // ── Sidebar (box vertical) ──
  if (placement === "sidebar" || (placement || "").toLowerCase().includes("sidebar") || (placement || "").toLowerCase().includes("rubrique") || (placement || "").toLowerCase().includes("article-side")) {
    return (
      <div className={baseWrap} style={{ minHeight: cfg.previewHeight }}>
        {isSimpleImage ? (
          <div className="h-full flex items-center justify-center text-center p-4">
            <span className="text-[10px] text-gray-400">Image simple</span>
          </div>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center p-4">
            <p className="text-[8px] font-semibold uppercase tracking-wider text-gray-400 mb-1.5">Publicité</p>
            <h4 className="text-sm font-semibold text-[#1d2327] leading-tight line-clamp-2 mb-2">{headline || "Votre accroche"}</h4>
            <span className="px-3 py-1.5 bg-[#1d2327] text-white text-[10px] font-semibold rounded-full">{ctaLabel || "En savoir plus"}</span>
          </div>
        )}
      </div>
    );
  }

  // ── Bannière haute (leaderboard header) — supporte aussi header-leaderboard et anciens noms
  if (placement === "banniere-haute" || placement === "header-leaderboard" || (placement || "").toLowerCase().includes("header")) {
    return (
      <div className={baseWrap} style={{ height: cfg.previewHeight }}>
        {isSimpleImage ? (
          <div className="h-full flex items-center justify-center px-5">
            <span className="text-[10px] text-gray-400">Visuel publicitaire (image simple)</span>
          </div>
        ) : (
          <div className="h-full flex items-center justify-between px-5">
            <div className="min-w-0 flex-1">
              <p className="text-[8px] font-semibold uppercase tracking-wider text-gray-400 mb-0.5">Publicité · {advertiser || "Annonceur"}</p>
              <p className="text-sm font-semibold text-[#1d2327] truncate">{headline || "Votre message publicitaire"}</p>
            </div>
            <span className="ml-4 shrink-0 px-3 py-1.5 bg-[#1d2327] text-white text-[10px] font-semibold rounded-full">{ctaLabel || "En savoir plus"}</span>
          </div>
        )}
      </div>
    );
  }

  // ── In-article — supporte article-incontent ──
  if (placement === "in-article" || placement === "article-incontent" || (placement || "").toLowerCase().includes("in-article") || (placement || "").toLowerCase().includes("article-incontent")) {
    return (
      <div className={baseWrap} style={{ minHeight: cfg.previewHeight }}>
        {isSimpleImage ? (
          <div className="h-full flex items-center justify-center p-4">
            <span className="text-[10px] text-gray-400">Visuel publicitaire (image simple)</span>
          </div>
        ) : (
          <div className="h-full flex flex-col justify-end p-4">
            <p className="text-[8px] font-semibold uppercase tracking-wider text-gray-400 mb-1">Publicité · {advertiser || "Annonceur"}</p>
            <h4 className="text-base font-semibold text-[#1d2327] leading-tight line-clamp-1 mb-1">{headline || "Votre accroche principale"}</h4>
            <p className="text-xs text-gray-500 line-clamp-2 mb-2.5">{body || "Texte de description de l'offre publicitaire…"}</p>
            <span className="self-start px-3 py-1.5 bg-[#1d2327] text-white text-[10px] font-semibold rounded-full">{ctaLabel || "En savoir plus"}</span>
          </div>
        )}
      </div>
    );
  }

  // ── Rectangle milieu (default) ──
  return (
    <div className={baseWrap} style={{ minHeight: cfg.previewHeight }}>
      {isSimpleImage ? (
        <div className="h-full flex items-center justify-center p-5">
          <span className="text-[11px] text-gray-400">Visuel publicitaire (image simple)</span>
        </div>
      ) : (
        <div className="h-full flex items-center justify-between p-5">
          <div className="min-w-0 flex-1">
            <p className="text-[8px] font-semibold uppercase tracking-wider text-gray-400 mb-1">Publicité · {advertiser || "Annonceur"}</p>
            <h4 className="text-lg font-semibold text-[#1d2327] leading-tight line-clamp-1 mb-1">{headline || "Votre message publicitaire"}</h4>
            <p className="text-xs text-gray-500 line-clamp-1 hidden md:block">{body || "Description courte de l'offre…"}</p>
          </div>
          <span className="ml-5 shrink-0 px-4 py-2 bg-[#1d2327] text-white text-[11px] font-semibold rounded-full">{ctaLabel || "En savoir plus"}</span>
        </div>
      )}
    </div>
  );
}


export default function ReservationForm({ item, adSpaces, advertisers, defaultSpaceId, defaultAdvertiserId, onSuccess, onCancel }: Props) {
  const router = useRouter();
  const [, start]  = useTransition();
  const [saving,   setSaving]   = useState(false);
  const [error,    setError]    = useState("");
  const [conflict, setConflict] = useState("");

  // Extrait le documentId d'une relation, en gérant TOUS les formats possibles de Strapi v5
  // Format 1: "docId" (string simple)
  // Format 2: { documentId: "..." } (flat CM list)
  // Format 3: { data: { documentId: "..." } } (nested REST populate)
  // Format 4: { connect: [{ documentId: "..." }] } (CM edit format)
  // Format 5: { id: ... } (legacy)
  const getDocId = (o: any): string => {
    if (!o) return "";
    if (typeof o === "string") return o;
    if (typeof o === "number") return String(o);

    // Format connect: { connect: [{ documentId: "..." }] }
    const connect = o.connect as unknown[];
    if (Array.isArray(connect) && connect.length > 0) {
      const first = connect[0] as Record<string, unknown>;
      return String(first?.documentId ?? first?.id ?? "");
    }

    // Format nested data: { data: { documentId: "..." } }
    const inner = o.data as Record<string, unknown> | undefined;
    if (inner && typeof inner === "object") {
      return String(inner?.documentId ?? inner?.id ?? "");
    }

    // Format flat: { documentId: "..." }
    return String(o.documentId ?? o.id ?? "");
  };

  // Fallback: si getDocId ne trouve pas le documentId, tenter de matcher par nom
  function resolveSpaceId(itemRel: unknown, spaces: AdSpace[]): string {
    const id = getDocId(itemRel);
    if (id) return id;
    // Fallback : chercher par nom dans la liste
    if (itemRel && typeof itemRel === "object") {
      const rel = itemRel as Record<string, unknown>;
      const name = String(rel.name ?? rel.title ?? "");
      if (name) {
        const match = spaces.find((s: any) => String(s.name ?? "").toLowerCase() === name.toLowerCase()) as any;
        if (match) return String(match.documentId ?? match.id ?? "");
      }
    }
    return "";
  }

  function resolveAdvertiserId(itemRel: unknown, advs: Advertiser[]): string {
    const id = getDocId(itemRel);
    if (id) return id;
    // Fallback : chercher par company_name dans la liste
    if (itemRel && typeof itemRel === "object") {
      const rel = itemRel as Record<string, unknown>;
      const name = String(rel.company_name ?? rel.name ?? "");
      if (name) {
        const match = advs.find((a: any) => String(a.company_name ?? "").toLowerCase() === name.toLowerCase()) as any;
        if (match) return String(match.documentId ?? match.id ?? "");
      }
    }
    return "";
  }
  const isEdit        = !!item?.documentId;
  const [spaceId,      setSpaceId]      = useState(resolveSpaceId(item?.ad_space, adSpaces) || defaultSpaceId || "");
  const [advertiserId, setAdvertiserId] = useState(resolveAdvertiserId(item?.advertiser, advertisers) || defaultAdvertiserId || "");
  const [startDate,    setStartDate]    = useState(item?.start_date             ?? "");
  const [endDate,      setEndDate]      = useState(item?.end_date               ?? "");
  const [bookingStatus, setBookingStatus] = useState(item?.booking_status ?? item?.status ?? "pending");
  const [notes,        setNotes]        = useState(item?.notes                  ?? "");
  const [cancelReason, setCancelReason] = useState(item?.cancellation_reason    ?? "");

  // Robust client-side force for edit: ensure pre-selected values even if initial useState
  // had mismatch (Strapi v5 serialisation shape, timing, list hydration).
  // Uses useRef to run once on mount + functional updaters to avoid stale closures.
  const editInitRef = useRef(false);
  useEffect(() => {
    if (!isEdit || !item || editInitRef.current) return;
    editInitRef.current = true;

    const resolvedSpace = resolveSpaceId(item.ad_space, adSpaces) || defaultSpaceId || "";
    const resolvedAdv = resolveAdvertiserId(item.advertiser, advertisers) || defaultAdvertiserId || "";
    const itemStatus = item.booking_status ?? item.status;

    setSpaceId((prev) => (resolvedSpace && resolvedSpace !== prev ? resolvedSpace : prev));
    setAdvertiserId((prev) => (resolvedAdv && resolvedAdv !== prev ? resolvedAdv : prev));
    setBookingStatus((prev) => (itemStatus && itemStatus !== prev ? itemStatus : prev));
  }, [isEdit, item, defaultSpaceId, defaultAdvertiserId, adSpaces, advertisers]);

  // Contenu visuel — uniquement image (publicité image, plus d'option texte overlay)
  const [imageUrl, setImageUrl] = useState(item?.image_url ?? "");
  const [imageW,   setImageW]   = useState<number | null>(null);
  const [imageH,   setImageH]   = useState<number | null>(null);
  const [linkUrl,  setLinkUrl]  = useState(item?.link_url  ?? "");
  const [ctaLabel, setCtaLabel] = useState(item?.cta_label ?? "En savoir plus");
  const isSimpleImage = true; // Toujours image pure maintenant (option texte retirée)

  const selectedSpace = adSpaces.find((s: any) => String(s.documentId ?? s.id ?? "") === spaceId) as any;

  // En mode édition, s'assurer que l'espace et l'annonceur de l'item sont dans les listes
  // même s'ils ont été exclus par les filtres serveur (ex: annonceur désactivé).
  const safeAdSpaces = useMemo(() => {
    if (!isEdit || !item) return adSpaces;
    const resolved = resolveSpaceId(item.ad_space, adSpaces) || defaultSpaceId || "";
    if (resolved && !adSpaces.some((s: any) => String(s.documentId ?? s.id ?? "") === resolved)) {
      const flat = item.ad_space as any;
      const flatObj = flat?.data || flat || {};
      const injected = { documentId: resolved, name: flatObj?.name || flat?.name || "(espace courant)", ...flatObj };
      return [injected as any, ...adSpaces];
    }
    return adSpaces;
  }, [adSpaces, isEdit, item, defaultSpaceId]);

  const safeAdvertisers = useMemo(() => {
    if (!isEdit || !item) return advertisers;
    const resolved = resolveAdvertiserId(item.advertiser, advertisers) || defaultAdvertiserId || "";
    if (resolved && !advertisers.some((a: any) => String(a.documentId ?? a.id ?? "") === resolved)) {
      const flat = item.advertiser as any;
      const flatObj = flat?.data || flat || {};
      const injected = { documentId: resolved, company_name: flatObj?.company_name || flat?.company_name || "(annonceur courant)", ...flatObj };
      return [injected as any, ...advertisers];
    }
    return advertisers;
  }, [advertisers, isEdit, item, defaultAdvertiserId]);

  const pkgPlacement = selectedSpace?.placementKey || selectedSpace?.placement;
  const cfg           = useMemo(() => getPlacementConfig(pkgPlacement), [pkgPlacement]);
  const dim           = useMemo(() => parseDim(selectedSpace?.format), [selectedSpace?.format]);

  const dimMismatch = useMemo(() => {
    if (!imageUrl || !dim.w || !dim.h || !imageW || !imageH) return null;
    const reqRatio = dim.w / dim.h;
    const actRatio = imageW / imageH;
    const diff = Math.abs(reqRatio - actRatio) / reqRatio;
    if (diff > 0.15)
      return `Ratio incorrect : image ${imageW}×${imageH}px (${actRatio.toFixed(2)}) — requis ${dim.w}×${dim.h}px (${reqRatio.toFixed(2)}). Veuillez utiliser une image au bon format.`;
    if (imageW < dim.w * 0.5 || imageH < dim.h * 0.5)
      return `Image trop petite : ${imageW}×${imageH}px — minimum recommandé ${dim.w}×${dim.h}px.`;
    return null;
  }, [imageUrl, imageW, imageH, dim]);

  // Calcul durée & prix
  const days = startDate && endDate
    ? Math.max(0, Math.round((new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1)
    : 0;
  const pricePerDay    = selectedSpace?.pricingMonthly ?? null;
  const estimatedPrice = pricePerDay && days > 0 ? Math.round(pricePerDay * days) : null;

  // Plages réservées pour l'emplacement sélectionné
  const [bookedRanges, setBookedRanges] = useState<{ start: string; end: string; advertiser: string }[]>([]);
  useEffect(() => {
    if (!spaceId) { setBookedRanges([]); return; }
    const ctrl = new AbortController();
    const params = new URLSearchParams({
      "filters[ad_space][documentId][$eq]": spaceId,
      "filters[booking_status][$in][0]":   "pending",
      "filters[booking_status][$in][1]":   "confirmed",
      "filters[booking_status][$in][2]":   "active",
      "populate[0]":                        "advertiser",
      "pageSize":                           "100",
    });
    if (isEdit) params.set("filters[documentId][$ne]", item!.documentId);
    fetch(`/api/strapi/collection-types/${UID}?${params}`, { signal: ctrl.signal })
      .then(r => r.json())
      .then(data => {
        const list = data.results ?? data.data ?? [];
        setBookedRanges(list.map((r: any) => ({
          start: r.start_date,
          end:   r.end_date,
          advertiser: r.advertiser?.company_name ?? "Réservé",
        })));
      })
      .catch(() => {});
    return () => ctrl.abort();
  }, [spaceId]);

  // Vérifie si une date tombe dans une plage réservée
  function isDateBooked(dateStr: string): string | null {
    if (!dateStr) return null;
    const d = new Date(dateStr);
    for (const r of bookedRanges) {
      if (new Date(r.start) <= d && d <= new Date(r.end)) return r.advertiser;
    }
    return null;
  }

  const startConflict = isDateBooked(startDate);
  const endConflict   = isDateBooked(endDate);

  // Chevauchements (validation globale)
  useEffect(() => {
    if (!spaceId || !startDate || !endDate) { setConflict(""); return; }
    const s = new Date(startDate);
    const e = new Date(endDate);
    const hit = bookedRanges.find(r => new Date(r.start) <= e && s <= new Date(r.end));
    setConflict(hit
      ? `Conflit : "${hit.advertiser}" est déjà réservé du ${new Date(hit.start).toLocaleDateString("fr-FR")} au ${new Date(hit.end).toLocaleDateString("fr-FR")}.`
      : ""
    );
  }, [spaceId, startDate, endDate, bookedRanges]);

  async function save() {
    if (!spaceId)   { setError("L'espace publicitaire est obligatoire"); return; }
    if (!startDate) { setError("La date de début est obligatoire");      return; }
    if (!endDate)   { setError("La date de fin est obligatoire");        return; }
    if (new Date(endDate) < new Date(startDate)) { setError("La date de fin doit être postérieure ou égale au début"); return; }
    if (!linkUrl)   { setError("L'URL de destination est obligatoire");   return; }
    if (conflict)    { setError("Résolvez le conflit de planning avant d'enregistrer"); return; }

    setError(""); setSaving(true);
    try {
      const payload: Record<string, unknown> = {
        start_date: startDate, end_date: endDate,
        booking_status: bookingStatus || "pending",
        total_price: estimatedPrice ?? undefined,
        notes:       notes      || undefined,
        // Pub image uniquement : pas d'overlay texte (headline/body retirés de l'UI)
        headline: undefined,
        body: undefined,
        image_url:   imageUrl   || undefined,
        link_url:    linkUrl,
        cta_label:   ctaLabel   || undefined,
        is_simple_image: true,
        ad_space:   { connect: [{ documentId: spaceId }] },
        advertiser: advertiserId ? { connect: [{ documentId: advertiserId }] } : undefined,
        cancellation_reason: (isEdit && bookingStatus === "cancelled") ? (cancelReason || undefined) : undefined,
        cancelled_at: (isEdit && bookingStatus === "cancelled" && !item?.cancellation_reason) ? new Date().toISOString() : undefined,
      };
      const res = await fetch(
        isEdit ? `/api/strapi/collection-types/${UID}/${item!.documentId}` : `/api/strapi/collection-types/${UID}`,
        { method: isEdit ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
      );
      if (!res.ok) throw new Error((await res.json())?.error?.message ?? "Erreur");
      if (onSuccess) {
        onSuccess();
      } else {
        start(() => router.push("/admin/publicites/reservations"));
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur");
    } finally {
      setSaving(false);
    }
  }

  const advName = safeAdvertisers.find((a: any) => String(a.documentId ?? a.id ?? "") === String(advertiserId))?.company_name ?? "";

  return (
    <div className="w-full max-w-5xl">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 text-sm rounded-lg mb-4">{error}</div>
      )}
      {conflict && (
        <div className="bg-orange-50 border border-orange-200 text-orange-700 px-4 py-3 text-sm rounded-lg mb-4">{conflict}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Left: form */}
        <div className="lg:col-span-3 space-y-4">
          <Metabox title="Espace publicitaire">
            <div className="space-y-4">
              <div>
                <label className={wpLabel}>Package publicitaire <span className="text-red-500">*</span></label>
                <select value={spaceId} onChange={(e) => setSpaceId(e.target.value)} className={wpInput}>
                  <option value="">Sélectionner un espace…</option>
                  {safeAdSpaces.map((s: any) => {
                    const val = String(s.documentId ?? s.id ?? "");
                    const key = s.placementKey || s.placement || "";
                    return <option key={val} value={val}>{s.name}{key ? ` — ${key}` : ""}</option>;
                  })}
                </select>
              </div>

              {selectedSpace && (
                <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-xs grid grid-cols-2 gap-x-4 gap-y-2">
                  <div><span className="text-gray-500">Emplacement :</span> <span className="font-medium text-[#1d2327]">{cfg.label}</span></div>
                  <div><span className="text-gray-500">Format :</span> <span className="font-medium text-[#1d2327]">{selectedSpace.format || cfg.format}</span></div>
                  <div className="col-span-2"><span className="text-gray-500">Clé technique :</span> <code className="font-mono text-emerald-700">{selectedSpace?.placementKey || selectedSpace?.placement || "—"}</code></div>
                  <div><span className="text-gray-500">Dimensions :</span> <span className="font-medium text-[#1d2327]">{dim.w > 0 ? `${dim.w}×${dim.h} px` : "-"}</span></div>
                  <div><span className="text-gray-500">Tarif / jour :</span> <span className="font-medium text-[#1d2327]">{fmtPrice(selectedSpace.pricingMonthly)}</span></div>
                </div>
              )}
            </div>
          </Metabox>

          <Metabox title="Période et annonceur">
            <div className="space-y-4">
              {/* Plages occupées */}
              {bookedRanges.length > 0 && (
                <div className="bg-amber-50 border border-amber-100 rounded-lg px-3 py-2 space-y-1">
                  <p className="text-[11px] font-semibold text-amber-700 mb-1">Dates déjà réservées pour cet emplacement :</p>
                  {bookedRanges.map((r, i) => (
                    <p key={i} className="text-[11px] text-amber-700">
                      {new Date(r.start).toLocaleDateString("fr-FR")} → {new Date(r.end).toLocaleDateString("fr-FR")}
                      <span className="text-amber-500 ml-1">· {r.advertiser}</span>
                    </p>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={wpLabel}>Date de début <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className={`${wpInput} ${startConflict ? "border-red-400 bg-red-50" : ""}`}
                  />
                  {startConflict && (
                    <p className="text-[11px] text-red-600 mt-1">Cette date est occupée par "{startConflict}"</p>
                  )}
                </div>
                <div>
                  <label className={wpLabel}>Date de fin <span className="text-red-500">*</span></label>
                  <input
                    type="date"
                    value={endDate}
                    min={startDate || undefined}
                    onChange={(e) => setEndDate(e.target.value)}
                    className={`${wpInput} ${endConflict ? "border-red-400 bg-red-50" : ""}`}
                  />
                  {endConflict && (
                    <p className="text-[11px] text-red-600 mt-1">Cette date est occupée par "{endConflict}"</p>
                  )}
                </div>
              </div>

              <div>
                <label className={wpLabel}>Annonceur</label>
                <select value={advertiserId} onChange={(e) => setAdvertiserId(e.target.value)} className={wpInput}>
                  <option value="">Sélectionner un annonceur…</option>
                  {safeAdvertisers.map((a: any) => {
                    const val = String(a.documentId ?? a.id ?? "");
                    return <option key={val} value={val}>{a.company_name}</option>;
                  })}
                </select>
              </div>

              {days > 0 && (
                <div className="bg-gray-50 border border-gray-100 rounded-lg px-3 py-2 text-[13px] flex items-center justify-between">
                  <span className="text-gray-600">{days} jour{days > 1 ? "s" : ""}</span>
                  {pricePerDay && <span className="text-[11px] text-gray-500">{pricePerDay.toLocaleString("fr-FR")} FCFA/jour</span>}
                  {estimatedPrice !== null && <span className="font-semibold text-[#1d2327]">{estimatedPrice.toLocaleString("fr-FR")} FCFA</span>}
                </div>
              )}
            </div>
          </Metabox>

          <Metabox title="Contenu publicitaire">
            <div className="space-y-4">
              {/* Mode image uniquement (options publicités texte retirées) */}

              {cfg.showImage && (
                <div>
                  <label className={wpLabel}>Visuel publicitaire <span className="text-red-500">*</span></label>
                  <MediaPicker
                    label=""
                    accept="image"
                    large
                    dropzoneText="Importer ou glissez/déposez l'image de la publicité"
                    value={imageUrl ? { id: 0, url: imageUrl, name: 'ad' } : undefined}
                    onChange={(file) => {
                      setImageUrl(file?.url ?? '');
                      setImageW(file?.width ?? null);
                      setImageH(file?.height ?? null);
                    }}
                  />
                  {dim.w > 0 && (
                    <p className="text-[11px] text-gray-500 mt-1.5">Format requis : <span className="font-medium text-[#1d2327]">{dim.w}×{dim.h} px</span> (ratio {(dim.w / dim.h).toFixed(2)})</p>
                  )}
                  {imageW && imageH && dim.w > 0 && !dimMismatch && (
                    <p className="text-[11px] text-emerald-600 mt-1">✓ Dimensions valides ({imageW}×{imageH}px)</p>
                  )}
                  {dimMismatch && (
                    <div className="mt-2 bg-amber-50 border border-amber-200 text-amber-700 text-[11px] px-3 py-2 rounded"> {dimMismatch} L’image sera recadrée automatiquement à l’affichage.</div>
                  )}
                </div>
              )}

              <div>
                <label className={wpLabel}>URL de destination <span className="text-red-500">*</span></label>
                <input value={linkUrl} onChange={(e) => setLinkUrl(e.target.value)} className={wpInput} placeholder="https://exemple.com/offre" />
              </div>

              {/* CTA conservé pour compatibilité preview / certains formats (option texte overlay retirée) */}
              {cfg.showCta && (
                <div>
                  <label className={wpLabel}>Texte du bouton (optionnel)</label>
                  <input value={ctaLabel} onChange={(e) => setCtaLabel(e.target.value)} className={wpInput} placeholder="En savoir plus" />
                </div>
              )}
            </div>
          </Metabox>

          {isEdit && (
            <Metabox title="Statut et gestion">
              <div className="space-y-4">
                <div>
                  <label className={wpLabel}>Statut</label>
                  <select value={bookingStatus} onChange={(e) => setBookingStatus(e.target.value)} className={wpInput}>
                    {STATUS_OPTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                  </select>
                </div>
                {bookingStatus === "cancelled" && (
                  <div>
                    <label className={wpLabel}>Motif d'annulation</label>
                    <input value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} className={wpInput} placeholder="Raison de l'annulation" />
                  </div>
                )}
              </div>
            </Metabox>
          )}

          <Metabox title="Notes internes" defaultOpen={false}>
            <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} className={wpInput} placeholder="Instructions particulières, conditions, remarques…" />
          </Metabox>

          <div className="flex justify-end gap-3 lg:hidden pt-2">
            <button onClick={() => { if (onCancel) onCancel(); else router.back(); }} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-[#1d2327] hover:bg-gray-50">Annuler</button>
            <button onClick={save} disabled={saving || !!conflict} className="flex items-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium disabled:opacity-60">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
              {isEdit ? "Mettre à jour" : "Créer la réservation"}
            </button>
          </div>
        </div>

        {/* Right: preview + checklist */}
        <div className="lg:col-span-2">
          <div className="lg:sticky lg:top-4 space-y-4">
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-gray-100 text-[13px] font-semibold text-[#1d2327]">Aperçu en direct</div>
              <div className="p-4 space-y-3">
                <div className="flex items-center gap-2 text-xs">
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded">{cfg.previewLabel}</span>
                  {dim.w > 0 && <span className="text-gray-500">{dim.w} × {dim.h} px</span>}
                </div>
                <LivePreview
                  placement={selectedSpace?.placement}
                  format={selectedSpace?.format}
                  headline={""}
                  body={""}
                  imageUrl={imageUrl}
                  ctaLabel={ctaLabel}
                  advertiser={advName}
                  isSimpleImage={true}
                />
                <div className="bg-gray-50 border border-gray-100 rounded-lg p-3 text-[11px] grid grid-cols-2 gap-y-1">
                  <div className="text-gray-500">Emplacement</div><div className="text-right font-medium text-[#1d2327]">{cfg.label}</div>
                  <div className="text-gray-500">Visibilité</div><div className="text-right font-medium text-[#1d2327]">{cfg.visibility}</div>
                  <div className="text-gray-500">Image</div><div className="text-right font-medium text-[#1d2327]">{cfg.showImage ? "Recommandée" : "Non utilisée"}</div>
                  <div className="text-gray-500">Texte</div><div className="text-right font-medium text-[#1d2327]">{cfg.showBody ? "Accroche + desc." : "Accroche seule"}</div>
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-xl p-4 text-xs">
              <div className="font-semibold text-gray-500 uppercase tracking-wider mb-2 text-[11px]">Avant publication</div>
              <ul className="space-y-1">
                {[
                  { ok: true, txt: "Mode image publicitaire" },
                  { ok: !!linkUrl, txt: "URL de destination" },
                  { ok: !!startDate && !!endDate, txt: "Dates définies" },
                  { ok: !conflict, txt: "Aucun conflit" },
                  { ok: cfg.showImage ? !!imageUrl : true, txt: cfg.showImage ? "Visuel ajouté" : "Visuel non requis" },
                  { ok: cfg.showImage && dim.w > 0 ? !dimMismatch : true, txt: "Format image correct" },
                ].map((it, i) => (
                  <li key={i} className={it.ok ? "text-gray-600" : "text-gray-300"}> {it.ok ? "✓" : "○"} {it.txt}</li>
                ))}
              </ul>
            </div>

            <div className="hidden lg:flex justify-end gap-3">
              <button onClick={() => { if (onCancel) onCancel(); else router.back(); }} className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-white bg-white">Annuler</button>
              <button onClick={save} disabled={saving || !!conflict} className="flex items-center justify-center gap-2 px-5 py-2 bg-[#1d2327] hover:bg-black text-white rounded-lg text-sm font-medium disabled:opacity-60">
                {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                {isEdit ? "Mettre à jour" : "Créer la réservation"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
