"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Loader2, Building2, FileText, Search, AlertCircle, ExternalLink,
  Infinity as InfinityIcon, Clock, Archive, EyeOff, Tag,
  Calendar, Zap, Flag, Calculator, ChevronLeft, ChevronRight, X,
} from "lucide-react";
import { cmCollectionUrl, SPONSORED_CM } from "@/lib/sponsored/cm-paths";
import { stripSponsoredCmPublicationStatus } from "@/lib/sponsored/cm-payload";
import { MODEL_META, type SponsorshipModel, type SponsorshipModelConfig } from "@/lib/sponsored/model-config";
import {
  computeScheduleFromDuration,
  computeTotalPrice,
  fmtFrDate,
  fmtXAF,
  scheduleToPayload,
  commercialPackageCode,
} from "@/lib/sponsored/pricing";
import { documentIdFromCmResponse } from "@/lib/sponsored/cm-response";
import { CampaignStatusBadge } from "@/components/pages/sponsored/CampaignStatusBadge";

interface ArticleCampaignConflict {
  documentId: string;
  status: string;
  sponsorshipModel?: string;
}

interface Advertiser {
  documentId: string;
  name: string;
  email?: string;
  company?: string;
}

interface ArticleOption {
  documentId: string;
  title: string;
  isSponsored?: boolean;
  blockingCampaign?: ArticleCampaignConflict | null;
}

const MODELS: {
  model: SponsorshipModel;
  Icon: React.ComponentType<{ size?: number; className?: string }>;
}[] = [
  { model: "evergreen", Icon: InfinityIcon },
  { model: "featured_window", Icon: Clock },
  { model: "auto_archive", Icon: Archive },
  { model: "full_unpublish", Icon: EyeOff },
];

const modelCardActive = "border-[#1d2327] bg-gray-50";
const pillActive = "border-[#1d2327] bg-gray-50 text-[#1d2327]";

import {
  Metabox,
  wpInput,
  wpLabel,
  btnPrimary,
  btnSecondary,
  WpNotice,
} from "./SponsoringUi";

function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

function clampDuration(value: number, config: SponsorshipModelConfig): number {
  return Math.min(config.maxDurationDays, Math.max(config.minDurationDays, value));
}

interface CampaignWizardProps {
  preselectedArticle?: { documentId: string; title: string } | null;
  preselectedConflict?: ArticleCampaignConflict | null;
  initialAdvertisers?: Advertiser[];
}

export default function CampaignWizard({
  preselectedArticle,
  preselectedConflict = null,
  initialAdvertisers = [],
}: CampaignWizardProps) {
  const router = useRouter();

  const [modelConfigs, setModelConfigs] = useState<SponsorshipModelConfig[]>([]);
  const [modelsLoading, setModelsLoading] = useState(true);

  const [articleId, setArticleId] = useState(preselectedArticle?.documentId ?? "");
  const [articleTitle, setArticleTitle] = useState(preselectedArticle?.title ?? "");
  const [articleQuery, setArticleQuery] = useState("");
  const [articleResults, setArticleResults] = useState<ArticleOption[]>([]);
  const [articleTotal, setArticleTotal] = useState(0);
  const [articlePage, setArticlePage] = useState(1);
  const [articleSearching, setArticleSearching] = useState(false);
  const [articleDropOpen, setArticleDropOpen] = useState(false);
  const [articleConflict, setArticleConflict] = useState<ArticleCampaignConflict | null>(
    preselectedConflict
  );
  const [conflictChecking, setConflictChecking] = useState(false);
  const dropRef = useRef<HTMLDivElement>(null);
  const PAGE_SIZE = 8;

  const advertisers = initialAdvertisers;
  const [advertiserId, setAdvertiserId] = useState("");

  const [model, setModel] = useState<SponsorshipModel | "">("");
  const [durationDays, setDurationDays] = useState(0);
  const [startAt, setStartAt] = useState("");
  const [contractRef, setContractRef] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selectedConfig = useMemo(
    () => modelConfigs.find((m) => m.model === model) ?? null,
    [modelConfigs, model]
  );

  const computedPrice = useMemo(() => {
    if (!selectedConfig || durationDays <= 0) return 0;
    return computeTotalPrice(selectedConfig.pricePerDay, durationDays);
  }, [selectedConfig, durationDays]);

  const schedule = useMemo(() => {
    if (!selectedConfig || !startAt || durationDays <= 0) return null;
    return computeScheduleFromDuration(selectedConfig, durationDays, startAt);
  }, [selectedConfig, durationDays, startAt]);

  useEffect(() => {
    fetch("/api/sponsored/models")
      .then((r) => r.json())
      .then((json) => {
        if (json.models?.length) setModelConfigs(json.models);
      })
      .finally(() => setModelsLoading(false));
  }, []);

  async function checkArticleConflict(targetArticleId: string): Promise<ArticleCampaignConflict | null> {
    if (!targetArticleId) return null;
    const res = await fetch(
      `/api/sponsored/campaigns/check-article?articleId=${encodeURIComponent(targetArticleId)}`
    );
    if (!res.ok) return null;
    const json = await res.json();
    return json.blocked ? (json.campaign as ArticleCampaignConflict) : null;
  }

  useEffect(() => {
    if (!articleId) {
      setArticleConflict(null);
      return;
    }
    let cancelled = false;
    setConflictChecking(true);
    checkArticleConflict(articleId)
      .then((conflict) => {
        if (!cancelled) setArticleConflict(conflict);
      })
      .finally(() => {
        if (!cancelled) setConflictChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [articleId]);

  const loadArticles = useCallback(async (query: string, page: number) => {
    if (preselectedArticle) return;
    setArticleSearching(true);
    try {
      const qs = new URLSearchParams({
        pageSize: String(PAGE_SIZE),
        page: String(page),
        "fields[0]": "title",
        "fields[1]": "isSponsored",
        sort: "updatedAt:desc",
      });
      if (query.length >= 2) {
        qs.set("filters[title][$containsi]", query);
      }
      const res = await fetch(cmCollectionUrl(SPONSORED_CM.article, qs.toString()));
      if (!res.ok) return;
      const json = await res.json();
      const mapped: ArticleOption[] = (json.results ?? []).map((a: Record<string, unknown>) => ({
        documentId: String(a.documentId ?? ""),
        title: String(a.title ?? ""),
        isSponsored: Boolean(a.isSponsored),
      }));
      setArticleTotal(json.pagination?.total ?? 0);

      if (mapped.length > 0) {
        const checkQs = mapped.map((a) => `articleId=${encodeURIComponent(a.documentId)}`).join("&");
        const checkRes = await fetch(`/api/sponsored/campaigns/check-article?${checkQs}`);
        const checkJson = checkRes.ok ? await checkRes.json() : null;
        const conflicts = (checkJson?.conflicts ?? {}) as Record<string, ArticleCampaignConflict | null>;
        setArticleResults(mapped.map((a) => ({ ...a, blockingCampaign: conflicts[a.documentId] ?? null })));
      } else {
        setArticleResults([]);
      }
    } finally {
      setArticleSearching(false);
    }
  }, [preselectedArticle]);

  // Debounce search query changes — reset to page 1
  useEffect(() => {
    if (preselectedArticle) return;
    if (!articleDropOpen) return;
    const t = setTimeout(() => {
      setArticlePage(1);
      loadArticles(articleQuery, 1);
    }, articleQuery.length >= 2 ? 300 : 0);
    return () => clearTimeout(t);
  }, [articleQuery, articleDropOpen, preselectedArticle, loadArticles]);

  // Reload when page changes
  useEffect(() => {
    if (preselectedArticle || !articleDropOpen) return;
    loadArticles(articleQuery, articlePage);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [articlePage]);

  // Close dropdown on outside click
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setArticleDropOpen(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function selectModel(m: SponsorshipModel) {
    const cfg = modelConfigs.find((c) => c.model === m);
    setModel(m);
    if (cfg) {
      const preset = cfg.durationPresets[0] ?? cfg.minDurationDays;
      setDurationDays(preset);
    }
  }

  function selectDuration(days: number) {
    if (!selectedConfig) return;
    setDurationDays(clampDuration(days, selectedConfig));
  }

  function selectArticle(a: ArticleOption) {
    if (a.blockingCampaign) return;
    setArticleId(a.documentId);
    setArticleTitle(a.title);
    setArticleQuery(a.title);
    setArticleDropOpen(false);
    setArticleConflict(null);
  }

  function clearArticle() {
    setArticleId("");
    setArticleTitle("");
    setArticleQuery("");
    setArticleConflict(null);
  }

  const canSubmit =
    !!articleId &&
    !articleConflict &&
    !conflictChecking &&
    !!advertiserId &&
    !!selectedConfig &&
    durationDays >= (selectedConfig?.minDurationDays ?? 1) &&
    !!startAt &&
    !!schedule &&
    computedPrice > 0;

  async function submit() {
    if (!canSubmit || !schedule || !selectedConfig || !model) return;
    setSubmitting(true);
    setError(null);
    try {
      const conflict = await checkArticleConflict(articleId);
      if (conflict) {
        setArticleConflict(conflict);
        throw new Error(
          "Cet article a déjà une campagne en cours. Terminez ou annulez-la avant d'en créer une nouvelle."
        );
      }

      const dates = scheduleToPayload(schedule);
      const payload: Record<string, unknown> = stripSponsoredCmPublicationStatus({
        article: { connect: [{ documentId: articleId }] },
        advertiser: { connect: [{ documentId: advertiserId }] },
        sponsorshipModel: model,
        status: "draft",
        ...dates,
        priceAmount: computedPrice,
        priceCurrency: "XAF",
        contractReference: contractRef.trim() || null,
        commercialPackage: commercialPackageCode(model, durationDays),
      });
      if (selectedConfig.documentId) {
        payload.adPackage = { connect: [{ documentId: selectedConfig.documentId }] };
      }

      // 1. Créer la campagne
      const res = await fetch(
        "/api/strapi/collection-types/api::sponsored-campaign.sponsored-campaign",
        { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }
      );
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg = String(err?.error?.message ?? err?.message ?? "");
        const details = err?.error?.details ?? {};
        if (details.conflictingCampaignDocumentId || msg.includes("déjà une campagne")) {
          if (details.conflictingCampaignDocumentId) {
            setArticleConflict({
              documentId: details.conflictingCampaignDocumentId,
              status: details.conflictingCampaignStatus ?? "active",
            });
          }
          // Ne pas afficher l'erreur texte — le bloc de conflit l'affiche déjà
          setSubmitting(false);
          return;
        }
        throw new Error(msg || `Erreur serveur ${res.status}`);
      }
      const created = await res.json();
      const docId = documentIdFromCmResponse(created);

      if (docId) {
        // 2. Publier directement (pas de brouillon)
        const pubRes = await fetch(
          `/api/strapi/collection-types/api::sponsored-campaign.sponsored-campaign/${docId}/actions/publish`,
          { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" }
        ).catch(() => null);
        if (pubRes && !pubRes.ok) {
          console.warn("[CampaignWizard] Échec publication auto, on tente activation quand même");
        }

        // 3. Activer automatiquement (le statut passera à scheduled puis active)
        await fetch(`/api/sponsored/campaigns/${docId}/activate`, {
          method: "POST",
        }).catch(() => undefined);
      }

      router.push(
        docId ? `/admin/articles-sponsorises/campagnes/${docId}` : "/admin/articles-sponsorises/tableau-de-bord"
      );
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Erreur inconnue");
      setSubmitting(false);
    }
  }

  return (
    <div className="w-full">
      {error && <WpNotice type="error">{error}</WpNotice>}

      {modelsLoading && (
        <div className="flex items-center gap-2 text-sm text-gray-400 mb-4">
          <Loader2 size={14} className="animate-spin" /> Chargement des tarifs…
        </div>
      )}

      <div className="flex gap-5 items-start">
        <div className="flex-1 min-w-0 space-y-4">
          <Metabox title="Article à sponsoriser">
            {articleConflict && (
              <div className="mb-3 p-3 rounded-lg border border-amber-200 bg-amber-50 flex items-start gap-2.5">
                <AlertCircle size={15} className="text-amber-600 shrink-0 mt-0.5" />
                <div className="text-[13px] text-amber-900 space-y-2">
                  <p>
                    Cet article a déjà une campagne en cours. Vous ne pouvez pas en créer une seconde
                    tant qu&apos;elle n&apos;est pas terminée ou annulée.
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <CampaignStatusBadge status={articleConflict.status} />
                    <Link
                      href={`/admin/articles-sponsorises/campagnes/${articleConflict.documentId}`}
                      className="text-ct-green underline font-medium"
                    >
                      Voir la campagne existante
                    </Link>
                  </div>
                </div>
              </div>
            )}

            {preselectedArticle ? (
              <div className="flex items-center gap-3 p-3 bg-gray-50 border border-gray-200 rounded-lg">
                <FileText size={15} className="text-gray-500 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[13px] font-medium text-[#1d2327] line-clamp-2">{preselectedArticle.title}</p>
                </div>
                <a
                  href={`/admin/articles/${preselectedArticle.documentId}/modifier`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-500 hover:text-[#1d2327]"
                >
                  <ExternalLink size={13} />
                </a>
              </div>
            ) : (
              <div className="space-y-2" ref={dropRef}>
                {/* Champ déclencheur */}
                {articleId ? (
                  <div className="flex items-center gap-2 p-2.5 bg-gray-50 border border-gray-200 rounded-lg">
                    <FileText size={13} className="text-gray-400 shrink-0" />
                    <p className="text-[13px] font-medium text-[#1d2327] flex-1 line-clamp-1">{articleTitle}</p>
                    <button type="button" onClick={clearArticle} className="text-gray-400 hover:text-gray-600">
                      <X size={14} />
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => { setArticleDropOpen(true); loadArticles(articleQuery, articlePage); }}
                    className="w-full flex items-center gap-2 px-3 py-2 border border-gray-200 rounded-lg text-[13px] text-gray-400 hover:border-gray-400 hover:text-gray-600 transition-colors text-left"
                  >
                    <Search size={13} />
                    Sélectionner un article…
                  </button>
                )}

                {/* Dropdown */}
                {articleDropOpen && !articleId && (
                  <div className="border border-gray-200 rounded-lg shadow-lg bg-white overflow-hidden">
                    {/* Barre de recherche */}
                    <div className="p-2 border-b border-gray-100 relative">
                      <Search size={12} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                      <input
                        autoFocus
                        value={articleQuery}
                        onChange={(e) => setArticleQuery(e.target.value)}
                        placeholder="Filtrer par titre…"
                        className="w-full pl-7 pr-3 py-1.5 text-[13px] border border-gray-200 rounded focus:outline-none focus:border-gray-400"
                      />
                      {articleSearching && (
                        <Loader2 size={11} className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
                      )}
                    </div>

                    {/* Liste */}
                    <ul className="max-h-56 overflow-y-auto divide-y divide-gray-50">
                      {articleResults.length === 0 && !articleSearching && (
                        <li className="px-3 py-4 text-[13px] text-gray-400 text-center">
                          {articleQuery.length >= 2 ? "Aucun résultat" : "Aucun article"}
                        </li>
                      )}
                      {articleResults.map((a) => {
                        const blocked = !!a.blockingCampaign;
                        return (
                          <li key={a.documentId}>
                            <button
                              type="button"
                              disabled={blocked}
                              onClick={() => selectArticle(a)}
                              className={`w-full flex items-start gap-2.5 px-3 py-2.5 text-left ${
                                blocked ? "opacity-50 cursor-not-allowed bg-gray-50" : "hover:bg-gray-50"
                              }`}
                            >
                              <FileText size={13} className="text-gray-400 mt-0.5 shrink-0" />
                              <div className="flex-1 min-w-0">
                                <p className="text-[13px] font-medium line-clamp-1">{a.title}</p>
                                {blocked && a.blockingCampaign ? (
                                  <p className="text-[11px] text-amber-700 mt-0.5">
                                    Campagne existante · <CampaignStatusBadge status={a.blockingCampaign.status} />
                                  </p>
                                ) : a.isSponsored ? (
                                  <p className="text-[11px] text-gray-500">Marqué sponsorisé (sans campagne active)</p>
                                ) : null}
                              </div>
                            </button>
                          </li>
                        );
                      })}
                    </ul>

                    {/* Pagination */}
                    {articleTotal > PAGE_SIZE && (
                      <div className="flex items-center justify-between px-3 py-2 border-t border-gray-100 bg-gray-50">
                        <span className="text-[11px] text-gray-400">
                          {Math.min((articlePage - 1) * PAGE_SIZE + 1, articleTotal)}–{Math.min(articlePage * PAGE_SIZE, articleTotal)} / {articleTotal}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={articlePage <= 1}
                            onClick={() => setArticlePage((p) => p - 1)}
                            className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ChevronLeft size={14} />
                          </button>
                          <button
                            type="button"
                            disabled={articlePage * PAGE_SIZE >= articleTotal}
                            onClick={() => setArticlePage((p) => p + 1)}
                            className="p-1 rounded hover:bg-gray-200 disabled:opacity-30 disabled:cursor-not-allowed"
                          >
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </Metabox>

          <Metabox title="Modèle & durée">
            <p className="text-[12px] text-gray-500 mb-3">
              Tarifs issus de la{" "}
              <Link href="/admin/articles-sponsorises" className="text-ct-green underline">
                grille modèles
              </Link>
              . Le montant total = prix journalier × nombre de jours.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-4">
              {MODELS.map(({ model: m, Icon }) => {
                const cfg = modelConfigs.find((c) => c.model === m);
                const meta = MODEL_META[m];
                const active = model === m;
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => selectModel(m)}
                    disabled={modelsLoading}
                    className={`flex items-start gap-3 p-3.5 rounded-lg border text-left transition-all focus:outline-none disabled:opacity-50 ${
                      active ? modelCardActive : "border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                    }`}
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${active ? "bg-gray-200" : "bg-gray-100"}`}>
                      <Icon size={16} className={active ? "text-[#1d2327]" : "text-gray-400"} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-[13px] font-semibold ${active ? "text-[#1d2327]" : "text-[#1d2327]"}`}>
                        {meta.label}
                      </p>
                      {cfg && (
                        <p className="text-[11px] text-gray-500 mt-0.5">
                          {fmtXAF(cfg.pricePerDay)}/jour
                        </p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {selectedConfig && (
              <div className="space-y-3 pt-3 border-t border-gray-100">
                <p className="text-[12px] font-semibold text-gray-600 uppercase tracking-wide">Durée (jours)</p>
                <div className="flex flex-wrap gap-2">
                  {selectedConfig.durationPresets.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => selectDuration(d)}
                      className={`px-4 py-2 rounded-lg text-[13px] font-medium border transition-colors ${
                        durationDays === d ? pillActive : "border-gray-200 hover:border-gray-300"
                      }`}
                    >
                      {d} j · {fmtXAF(computeTotalPrice(selectedConfig.pricePerDay, d))}
                    </button>
                  ))}
                </div>
                <div className="max-w-xs">
                  <input
                    type="number"
                    min={selectedConfig.minDurationDays}
                    max={selectedConfig.maxDurationDays}
                    value={durationDays || ""}
                    onChange={(e) => selectDuration(parseInt(e.target.value) || selectedConfig.minDurationDays)}
                    className={wpInput}
                    placeholder="Nombre de jours"
                  />
                </div>
              </div>
            )}
          </Metabox>

          {selectedConfig && durationDays > 0 && (
            <Metabox title="Calendrier">
              <div className="space-y-4">
                <div className="max-w-xs">
                  <label className={wpLabel}>
                    Date de début <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={startAt}
                    min={todayISO()}
                    onChange={(e) => setStartAt(e.target.value)}
                    className={wpInput}
                  />
                </div>

                {schedule && (
                  <div className="rounded-xl border border-gray-100 bg-gray-50/80 p-4 space-y-3">
                    <div className="flex items-start gap-3">
                      <Calendar size={15} className="text-gray-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[12px] text-gray-500">Début</p>
                        <p className="text-[13px] font-semibold">{fmtFrDate(schedule.startDate)}</p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Zap size={15} className="text-gray-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[12px] text-gray-500">Mise en une ({schedule.boostDays} j)</p>
                        <p className="text-[13px] font-semibold">
                          {fmtFrDate(schedule.startDate)}
                          {schedule.boostEndDate && schedule.boostEndDate !== schedule.startDate && (
                            <> → {fmtFrDate(schedule.boostEndDate)}</>
                          )}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <Flag size={15} className="text-gray-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-[12px] text-gray-500">{selectedConfig.endLabel}</p>
                        <p className="text-[13px] font-semibold">
                          {schedule.isPermanent ? (
                            <span className="inline-flex items-center gap-1">
                              <InfinityIcon size={14} /> Permanent
                            </span>
                          ) : (
                            fmtFrDate(schedule.endDate)
                          )}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </Metabox>
          )}

          {selectedConfig && durationDays > 0 && (
            <Metabox title="Montant & contrat" defaultOpen>
              <div className="mb-4 p-4 rounded-lg bg-gray-50 border border-gray-200 flex items-start gap-3">
                <Calculator size={16} className="text-gray-500 mt-0.5 shrink-0" />
                <div className="text-[13px] space-y-1">
                  <p className="font-semibold text-[#1d2327] text-base">
                    {fmtXAF(computedPrice)} HT
                  </p>
                  <p className="text-[12px] text-gray-600">
                    {fmtXAF(selectedConfig.pricePerDay)}/jour × {durationDays} jours
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Montant calculé automatiquement selon le modèle et la durée choisis.
                  </p>
                </div>
              </div>

              <div className="max-w-md">
                <label className={wpLabel}>Référence contrat (optionnel)</label>
                <input
                  type="text"
                  value={contractRef}
                  placeholder="Ex : CT-2026-0042"
                  onChange={(e) => setContractRef(e.target.value)}
                  className={wpInput}
                />
              </div>
            </Metabox>
          )}
        </div>

        <div className="w-[272px] shrink-0 space-y-3">
          <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] p-4 space-y-3">
            <p className="text-[13px] font-semibold text-[#1d2327]">Publier</p>
            <div className="text-[12px] text-gray-500 space-y-1.5">
              {[
                { ok: !!articleId && !articleConflict, label: "Article disponible" },
                { ok: !!advertiserId, label: "Annonceur" },
                { ok: !!model && durationDays > 0, label: "Modèle & durée" },
                { ok: !!startAt, label: "Date de début" },
                { ok: computedPrice > 0, label: "Montant calculé" },
              ].map(({ ok, label: lbl }) => (
                <div key={lbl} className="flex items-center gap-2">
                  <span className={`w-2 h-2 rounded-full ${ok ? "bg-[#1d2327]" : "bg-gray-300"}`} />
                  {lbl}
                </div>
              ))}
            </div>
            <button
              type="button"
              onClick={submit}
              disabled={!canSubmit || submitting}
              className={`w-full ${btnPrimary}`}
            >
              {submitting && <Loader2 size={13} className="animate-spin" />}
              Lancer la campagne
            </button>
          </div>

          <Metabox title="Annonceur">
            {advertisers.length === 0 ? (
              <p className="text-[12px] text-gray-500">Aucun annonceur — créez-en un d&apos;abord.</p>
            ) : (
              <div className="space-y-1.5 max-h-64 overflow-y-auto">
                {advertisers.map((a) => {
                  const sel = a.documentId === advertiserId;
                  return (
                    <button
                      key={a.documentId}
                      type="button"
                      onClick={() => setAdvertiserId(a.documentId)}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg border text-left text-[13px] ${
                        sel ? pillActive : "border-gray-200 hover:bg-gray-50"
                      }`}
                    >
                      <Building2 size={13} className={sel ? "text-[#1d2327]" : "text-gray-400"} />
                      <span className="line-clamp-1">{a.name}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </Metabox>

          {selectedConfig && durationDays > 0 && (
            <div className="bg-white border border-gray-100 rounded-xl p-4">
              <p className="text-[13px] font-semibold mb-2 flex items-center gap-1">
                <Tag size={13} /> Récap
              </p>
              <p className="text-[13px] font-medium text-[#1d2327]">{selectedConfig.label}</p>
              <p className="text-[12px] text-gray-500 mt-1">{durationDays} j · {fmtXAF(computedPrice)} HT</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export type { SponsorshipModel };
