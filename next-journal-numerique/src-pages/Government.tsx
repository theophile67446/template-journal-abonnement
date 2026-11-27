"use client";

import Link from "next/link";
import { useRouter, usePathname, useParams } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Briefcase,
  Building2,
  Calendar,
  ChevronRight,
  Clock3,
  Filter,
  GitCompareArrows,
  Landmark,
  LayoutGrid,
  Layers,
  List,
  Search,
  Sparkles,
  Table2,
  Users,
} from "lucide-react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PersonalityAvatar from "@/components/PersonalityAvatar";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";
import {
  ComparisonChange,
  formatGovernmentDate,
  GOVERNMENT_PAGE_NAME,
  GOVERNMENT_REFERENCE_DATE,
  GOVERNMENT_ROUTE,
  GovernmentBranch,
  GovernmentPersonality,
  GovernmentFunction,
  GovernmentMandate,
  GovernmentEvent,
} from "@/lib/governmentData";
import { useGovernmentCore, useCurrentMandates, usePaginatedGovernmentEvents, useAllMandatesForTools } from "@/lib/hooks";
import { useI18n } from "@/i18n/client";

const branchMeta: Record<
  GovernmentBranch,
  { label: string; icon: typeof Landmark; color: string; accent: string }
> = {
  presidence: {
    label: "Présidence",
    icon: Landmark,
    color: "#066833",
    accent: "from-[#066833] to-[#0A8A43]",
  },
  primature: {
    label: "Primature",
    icon: Building2,
    color: "#0A8A43",
    accent: "from-[#0A8A43] to-[#066833]",
  },
  ministeres: {
    label: "Ministères",
    icon: Briefcase,
    color: "#0A8A43",
    accent: "from-[#0A8A43] to-[#E8C21A]",
  },
};

const eventTypeMeta: Record<string, { label: string; color: string }> = {
  nomination:    { label: "Nomination",   color: "#066833" },
  remaniement:   { label: "Remaniement",  color: "#F21F26" },
  reaffectation: { label: "Réaffectation", color: "#1FA9E1" },
  sortie:        { label: "Sortie",       color: "#475467" },
  discours:      { label: "Discours",     color: "#9333EA" },
  ceremonie:     { label: "Cérémonie",    color: "#D97706" },
  autre:         { label: "Autre",        color: "#667085" },
};

type PeriodFilter = "all" | "since-2015" | "since-2018" | "since-2019";
type StatusFilter = "all" | "current" | "former";

function resolveQueryParams() {
  if (typeof window === "undefined") {
    return new URLSearchParams();
  }

  return new URLSearchParams(window.location.search);
}

function matchesPeriod(date: string, period: PeriodFilter) {
  if (period === "all") {
    return true;
  }

  const target = new Date(date).getTime();

  if (period === "since-2019") {
    return target >= new Date("2019-01-01").getTime();
  }

  if (period === "since-2018") {
    return target >= new Date("2018-01-01").getTime();
  }

  return target >= new Date("2015-01-01").getTime();
}

interface GovernmentProps {
  initialCore?: { personalities: GovernmentPersonality[]; functions: GovernmentFunction[] };
  initialCurrentMandates?: GovernmentMandate[];
  initialEventsPaginated?: { items: GovernmentEvent[]; pagination: any };
}

export default function Government({ initialCore, initialCurrentMandates, initialEventsPaginated }: GovernmentProps = {}) {
  const { t } = useI18n();
  const location = usePathname() ?? "/"; const router = useRouter(); const navigate = (href: string, opts?: any) => router.push(href, opts);
  const queryParams = useMemo(resolveQueryParams, [location]);
  const highlightedPersonId = queryParams.get("personne") || "";
  const functionFromQuery = queryParams.get("fonction") || "";

  // === NEW PERFORMANCE-FIRST DATA LOADING ===
  // Core refs (small, always): personalities + functions for names, branches, lookups
  const { data: core } = useGovernmentCore();
  const personalities = initialCore?.personalities ?? core?.personalities ?? [];
  const functions = initialCore?.functions ?? core?.functions ?? [];

  // Current composition only (light initial payload, isCurrent filtered server-side)
  const currentMandatesRaw: GovernmentMandate[] = initialCurrentMandates ?? (useCurrentMandates().data ?? []) as GovernmentMandate[];

  // Paginated events (progressive / lazy more pages)
  const [eventsPage, setEventsPage] = useState(1);
  const EVENTS_PAGE_SIZE = 8;
  const { data: eventsPaginated } = usePaginatedGovernmentEvents(eventsPage, EVENTS_PAGE_SIZE);
  // For SSR: use initial for page 1, hook for subsequent pages
  const currentEventsData = (eventsPage === 1 && initialEventsPaginated) ? initialEventsPaginated : eventsPaginated;
  const pagedEvents = currentEventsData?.items ?? [];
  const currentPagination = currentEventsData?.pagination ?? null;

  // Full mandates only loaded on demand for history tools + comparison (avoids 500 records on first paint)
  const [loadFullHistory, setLoadFullHistory] = useState(false);
  const { data: allMandatesData } = useAllMandatesForTools(loadFullHistory);
  const fullMandatesRaw: GovernmentMandate[] = (loadFullHistory ? (allMandatesData ?? []) : []) as GovernmentMandate[];
  const fullMandatesLoading = loadFullHistory && !fullMandatesRaw.length; // simplistic

  // Unified mandates for lookups (current + full when loaded). Dedup by id.
  const allMandates = useMemo(() => {
    const map = new Map<string, GovernmentMandate>();
    [...currentMandatesRaw, ...fullMandatesRaw].forEach(m => { if (m?.id) map.set(m.id, m); });
    return Array.from(map.values());
  }, [currentMandatesRaw, fullMandatesRaw]);

  // Use currentMandates for main view (fast), full for tools/history when loaded
  const mandatesForCurrent = currentMandatesRaw;
  const mandatesForTools = allMandates; // or full when available

  // Local helpers — closed over live data (improved reverse lookup for events)
  const getPersonalityById = (id: string) => personalities.find(p => p.id === id);
  const getFunctionById = (id: string) => functions.find(f => f.id === id);
  const getEventById = (id: string) => pagedEvents.find(e => e.id === id) || /* fallback if needed */ undefined;

  // FIXED: reverse link via mandate.eventId (more reliable than empty affectedMandateIds)
  const getEventMandates = (eventId: string) =>
    allMandates.filter(m => m.eventId === eventId);

  const getPeopleForEvent = (eventId: string) =>
    Array.from(
      new Map(
        getEventMandates(eventId)
          .map(m => getPersonalityById(m.personalityId))
          .filter(Boolean)
          .map(p => [p!.id, p!])
      ).values()
    );

  const [searchQuery, setSearchQuery] = useState("");
  const [activeBranch, setActiveBranch] = useState<GovernmentBranch | "all">("all");
  const [activePeriod, setActivePeriod] = useState<PeriodFilter>("all");
  const [activeStatus, setActiveStatus] = useState<StatusFilter>("all");

  // Progressive rendering states (pagination + lazy sections to avoid huge initial DOM + data)
  const COMPOSITION_PAGE_SIZE = 9;
  const [compositionVisible, setCompositionVisible] = useState(COMPOSITION_PAGE_SIZE);
  const [showComparisonTool, setShowComparisonTool] = useState(false);
  const [showEventsSection, setShowEventsSection] = useState(true); // start open but paged

  const [historyVisibleCount, setHistoryVisibleCount] = useState(5);
  const [showGallery, setShowGallery] = useState(false);

  const ensureFullData = () => {
    if (!loadFullHistory) setLoadFullHistory(true);
  };

  // Reset progressive pagination when filters/search change (better UX)
  useEffect(() => {
    setCompositionVisible(COMPOSITION_PAGE_SIZE);
  }, [activeBranch, searchQuery]);

  const comparisonOptions = useMemo(() => [
    ...pagedEvents.map(event => ({
      id: event.id,
      label: `${formatGovernmentDate(event.date)} · ${event.title}`,
      date: event.date,
    })),
    {
      id: "current",
      label: `Composition au ${formatGovernmentDate(GOVERNMENT_REFERENCE_DATE)}`,
      date: GOVERNMENT_REFERENCE_DATE,
    },
  ], [pagedEvents]);

  const [previousSnapshotId, setPreviousSnapshotId] = useState("current");
  const [currentSnapshotId, setCurrentSnapshotId] = useState("current");
  const [selectedFunctionId, setSelectedFunctionId] = useState(functionFromQuery || "prime-minister");

  useEffect(() => {
    if (functionFromQuery) {
      setSelectedFunctionId(functionFromQuery);
    }
  }, [functionFromQuery]);

  const currentCards = useMemo<Array<{ mandate: GovernmentMandate; person: GovernmentPersonality; function: GovernmentFunction }>>(() =>
    mandatesForCurrent
      .filter(m => m.isCurrent)
      .sort((a, b) => {
        const fa = getFunctionById(a.functionId);
        const fb = getFunctionById(b.functionId);
        if (!fa || !fb) return 0;
        if (fa.branch !== fb.branch) return fa.branch.localeCompare(fb.branch);
        return fa.order - fb.order;
      })
      .map(mandate => {
        const person = getPersonalityById(mandate.personalityId);
        const fn = getFunctionById(mandate.functionId);
        if (!person || !fn) return null;
        return { mandate, person, function: fn };
      })
      .filter(Boolean) as Array<{ mandate: GovernmentMandate; person: GovernmentPersonality; function: GovernmentFunction }>,
  [mandatesForCurrent, functions, personalities]);

  const editorialHighlights = useMemo(() => [
    "Le module suit les fonctions exécutives documentées et leurs mouvements dans le temps.",
    "Le remaniement du 2 mars 2018 et la formation du 4 janvier 2019 structurent l'essentiel des évolutions visibles ici.",
    "Les fiches personnalité peuvent désormais afficher l'historique de fonction et renvoyer vers le suivi gouvernemental.",
  ], []);

  const trackedFunctions = useMemo(() => {
    return functions.filter(item => allMandates.some(m => m.functionId === item.id)).sort((a, b) => {
      if (a.branch !== b.branch) {
        return a.branch.localeCompare(b.branch);
      }

      return a.order - b.order;
    });
  }, [functions, allMandates]);

  useEffect(() => {
    if (!trackedFunctions.some((item) => item.id === selectedFunctionId) && trackedFunctions[0]) {
      setSelectedFunctionId(trackedFunctions[0].id);
    }
  }, [selectedFunctionId, trackedFunctions]);

  const filteredCurrentCards = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return currentCards.filter(({ person, function: fn }) => {
      const matchesBranch = activeBranch === "all" || fn.branch === activeBranch;
      const matchesSearch =
        query.length === 0 ||
        person.name.toLowerCase().includes(query) ||
        person.function.toLowerCase().includes(query) ||
        fn.title.toLowerCase().includes(query) ||
        fn.institution.toLowerCase().includes(query);

      return matchesBranch && matchesSearch;
    });
  }, [activeBranch, currentCards, searchQuery]);

  const filteredGroups = useMemo(() => {
    return {
      presidence: filteredCurrentCards.filter((item) => item.function.branch === "presidence"),
      primature: filteredCurrentCards.filter((item) => item.function.branch === "primature"),
      ministeres: filteredCurrentCards.filter((item) => item.function.branch === "ministeres"),
    };
  }, [filteredCurrentCards]);

  // === PAGINATED VISIBLE COMPOSITION (progressive render, avoid dumping 50-100 cards at once) ===
  const allFilteredComposition = filteredCurrentCards;
  const visibleComposition = allFilteredComposition.slice(0, compositionVisible);
  const hasMoreComposition = allFilteredComposition.length > compositionVisible;
  const loadMoreComposition = () => {
    setCompositionVisible(v => v + COMPOSITION_PAGE_SIZE);
  };

  const canLoadMoreEvents = !!(currentPagination && eventsPage < (currentPagination.pageCount || 1));
  const loadMoreEvents = () => {
    if (canLoadMoreEvents) setEventsPage((p) => p + 1);
  };

  const visibleGroups = useMemo(() => ({
    presidence: visibleComposition.filter((item) => item.function.branch === "presidence"),
    primature: visibleComposition.filter((item) => item.function.branch === "primature"),
    ministeres: visibleComposition.filter((item) => item.function.branch === "ministeres"),
  }), [visibleComposition]);

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    // Note: pagedEvents is current page. "Load more" appends pages. For full filter across all we could accumulate, here we filter the loaded page(s).
    const base = pagedEvents;

    return base.filter((event) => {
      const matchesSearch =
        query.length === 0 ||
        event.title.toLowerCase().includes(query) ||
        event.summary.toLowerCase().includes(query) ||
        event.highlight.toLowerCase().includes(query);
      const matchesBranch =
        activeBranch === "all" ||
        getEventMandates(event.id).some((mandate) => {
          const governmentFunction = getFunctionById(mandate.functionId);
          return governmentFunction?.branch === activeBranch;
        });

      return matchesSearch && matchesBranch && matchesPeriod(event.date, activePeriod);
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [activeBranch, activePeriod, searchQuery, pagedEvents, allMandates, functions]);

  // === CLUSTERING by year for the timeline (groupage performant + UX) ===
  const clusteredEvents = useMemo(() => {
    const byYear: Record<number, typeof filteredEvents> = {};
    filteredEvents.forEach((ev) => {
      const y = new Date(ev.date).getFullYear();
      if (!byYear[y]) byYear[y] = [];
      byYear[y].push(ev);
    });
    return Object.keys(byYear)
      .map((k) => Number(k))
      .sort((a, b) => b - a) // most recent first
      .map((year) => ({ year, events: byYear[year] }));
  }, [filteredEvents]);

  const selectedFunction = useMemo(() => getFunctionById(selectedFunctionId), [selectedFunctionId, functions]);
  const functionHistory = useMemo(() => {
    // Uses allMandates (current + full when loadFullHistory enabled). Initial limited to current if not loaded.
    return allMandates
      .filter(m => m.functionId === selectedFunctionId)
      .sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime())
      .map(mandate => {
        const person = getPersonalityById(mandate.personalityId);
        const event = mandate.eventId ? getEventById(mandate.eventId) : undefined;
        if (!person) return null;
        return { mandate, person, event };
      })
      .filter(Boolean)
      .filter((item) => {
        if (activeStatus === "all") return true;
        return activeStatus === "current" ? item!.mandate.isCurrent : !item!.mandate.isCurrent;
      }) as Array<{ mandate: GovernmentMandate; person: GovernmentPersonality; event?: GovernmentEvent }>;
  }, [activeStatus, selectedFunctionId, allMandates, personalities]);

  const previousSnapshot =
    comparisonOptions.find((option) => option.id === previousSnapshotId) || comparisonOptions[0];
  const currentSnapshot =
    comparisonOptions.find((option) => option.id === currentSnapshotId) ||
    comparisonOptions[comparisonOptions.length - 1];

  const comparison = useMemo(() => {
    if (!previousSnapshot || !currentSnapshot) {
      return {
        nominations: [],
        departures: [],
        roleChanges: [],
      };
    }

    const sourceMandates = allMandates.length > 0 ? allMandates : mandatesForCurrent; // prefer full when loaded
    const getSnapshotAtDate = (date: string) => {
      const t = new Date(date).getTime();
      return sourceMandates.filter(m => {
        const start = new Date(m.startDate).getTime();
        const end = m.endDate ? new Date(m.endDate).getTime() : Number.POSITIVE_INFINITY;
        return start <= t && t <= end;
      });
    };
    const prevSnap = getSnapshotAtDate(previousSnapshot.date);
    const currSnap = getSnapshotAtDate(currentSnapshot.date);
    const prevByFn = new Map(prevSnap.map(m => [m.functionId, m]));
    const currByFn = new Map(currSnap.map(m => [m.functionId, m]));
    const fnIds = Array.from(new Set([...prevByFn.keys(), ...currByFn.keys()]));
    const nominations: ComparisonChange[] = [];
    const departures: ComparisonChange[] = [];
    const roleChanges: ComparisonChange[] = [];
    fnIds.forEach(fId => {
      const prevM = prevByFn.get(fId);
      const currM = currByFn.get(fId);
      const fn = getFunctionById(fId);
      if (!fn) return;
      const prevHolder = prevM ? getPersonalityById(prevM.personalityId) : undefined;
      const currHolder = currM ? getPersonalityById(currM.personalityId) : undefined;
      if (!prevM && currM) { nominations.push({ functionId: fId, functionTitle: fn.title, branch: fn.branch, currentHolder: currHolder }); return; }
      if (prevM && !currM) { departures.push({ functionId: fId, functionTitle: fn.title, branch: fn.branch, previousHolder: prevHolder }); return; }
      if (prevM && currM && prevM.personalityId !== currM.personalityId) { roleChanges.push({ functionId: fId, functionTitle: fn.title, branch: fn.branch, previousHolder: prevHolder, currentHolder: currHolder }); }
    });
    return { nominations, departures, roleChanges };
  }, [currentSnapshot, previousSnapshot, allMandates, mandatesForCurrent, functions, personalities]);

  function handleFunctionSelection(functionId: string) {
    setSelectedFunctionId(functionId);
    ensureFullData(); // load full history + tools data progressively when user explores
    navigate(`${GOVERNMENT_ROUTE}?fonction=${functionId}#fonctions`, { replace: true });
  }

  return (
    <div className="min-h-screen bg-[#F8F8F5]">
      <Header />

      <section className="relative overflow-hidden bg-gradient-to-br from-[#0E1A12] via-[#163022] to-[#1D2939]">
        <div
          className="absolute inset-0 opacity-10"
          style={{
            backgroundImage:
              "radial-gradient(circle at 20% 20%, rgba(232,194,26,0.35), transparent 30%), radial-gradient(circle at 80% 10%, rgba(31,169,225,0.25), transparent 28%), radial-gradient(circle at 50% 80%, rgba(10,138,67,0.35), transparent 40%)",
          }}
        />
        <div
          className="absolute inset-0 opacity-[0.05]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.7) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.7) 1px, transparent 1px)",
            backgroundSize: "24px 24px",
          }}
        />

        <div className="relative z-10 mx-auto max-w-[1280px] px-4 pb-20 pt-8 lg:px-8 lg:pb-24">
          <nav className="mb-8 flex items-center gap-2 text-xs text-green-100/70">
            <Link href="/" className="transition-colors hover:text-white">
              {t("nav.home")}
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-white">{GOVERNMENT_PAGE_NAME}</span>
          </nav>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <h1 className="mb-5 text-4xl font-black leading-[0.95] text-white sm:text-5xl lg:text-7xl">
                {GOVERNMENT_PAGE_NAME}
                <span className="block text-[#E8C21A] mt-2">Composition & Institutions</span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-green-50/90 lg:text-xl">
                {t("government.subtitle")}
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[28px] border border-white/10 bg-white/10 p-6 backdrop-blur-xl">
                <p className="mb-4 text-2xl font-black text-white">
                  {formatGovernmentDate(GOVERNMENT_REFERENCE_DATE)}
                </p>
                <div className="space-y-3">
                  {editorialHighlights.map((item) => (
                    <div
                      key={item}
                      className="flex items-start gap-3 rounded-2xl bg-black/15 px-4 py-3 text-sm text-green-50/85"
                    >
                      <span className="mt-1 h-2 w-2 rounded-full bg-[#E8C21A]" />
                      <span>{item}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-4 lg:grid-cols-4">
            {[
              { label: t("government.stats.functions"), value: currentCards.length, color: "#E8C21A" },
              { label: t("government.stats.events"), value: currentPagination?.total ?? pagedEvents.length, color: "#1FA9E1" },
              { label: t("government.stats.personalities"), value: currentCards.length, color: "#0A8A43" },
              { label: t("government.stats.updated"), value: "28/03/2026", color: "#FFFFFF" },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-3xl border border-white/10 bg-white/5 p-6 backdrop-blur-md hover:bg-white/10 transition-colors"
              >
                <p className="mb-1 text-4xl font-black text-white">{item.value}</p>
                <p className="text-[11px] font-black tracking-[0.05em]" style={{ color: item.color }}>
                  {item.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <main className="mx-auto max-w-[1280px] px-4 py-10 lg:px-8 lg:py-14">
        <ScrollReveal variant="fadeUp">
          <CompositionSection
            allFilteredComposition={allFilteredComposition}
            highlightedPersonId={highlightedPersonId}
            handleFunctionSelection={handleFunctionSelection}
            branchMeta={branchMeta}
          />
        </ScrollReveal>


        <ScrollReveal variant="fadeUp">
          <TimelineSection
            clusteredEvents={clusteredEvents}
            getPeopleForEvent={getPeopleForEvent}
            eventTypeMeta={eventTypeMeta}
            canLoadMoreEvents={canLoadMoreEvents}
            loadMoreEvents={loadMoreEvents}
            EVENTS_PAGE_SIZE={EVENTS_PAGE_SIZE}
            pagedEvents={pagedEvents}
          />
        </ScrollReveal>


        <ScrollReveal variant="fadeUp">
          <FunctionHistorySection
            trackedFunctions={trackedFunctions}
            selectedFunctionId={selectedFunctionId}
            selectedFunction={selectedFunction ?? null}
            functionHistory={functionHistory}
            historyVisibleCount={historyVisibleCount}
            setHistoryVisibleCount={setHistoryVisibleCount}
            handleFunctionSelection={handleFunctionSelection}
            ensureFullData={ensureFullData}
          />
        </ScrollReveal>
      </main>

      <Footer />
    </div>
  );
}

// ── Section Timeline ─────────────────────────────────────────────────────────
function TimelineSection({
  clusteredEvents,
  getPeopleForEvent,
  eventTypeMeta,
  canLoadMoreEvents,
  loadMoreEvents,
  EVENTS_PAGE_SIZE,
  pagedEvents,
}: {
  clusteredEvents: { year: number; events: GovernmentEvent[] }[];
  getPeopleForEvent: (id: string) => GovernmentPersonality[];
  eventTypeMeta: Record<string, { label: string; color: string }>;
  canLoadMoreEvents: boolean;
  loadMoreEvents: () => void;
  EVENTS_PAGE_SIZE: number;
  pagedEvents: GovernmentEvent[];
}) {
  const [q, setQ] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const allTypes = useMemo(() => {
    const types = new Set<string>();
    pagedEvents.forEach(e => types.add(e.type));
    return Array.from(types);
  }, [pagedEvents]);

  const filteredClusters = useMemo(() => {
    const s = q.trim().toLowerCase();
    return clusteredEvents.map(cluster => ({
      ...cluster,
      events: cluster.events.filter(e =>
        (typeFilter === "all" || e.type === typeFilter) &&
        (!s || e.title.toLowerCase().includes(s) || e.summary.toLowerCase().includes(s))
      ),
    })).filter(c => c.events.length > 0);
  }, [q, typeFilter, clusteredEvents]);

  const totalVisible = filteredClusters.reduce((acc, c) => acc + c.events.length, 0);

  function toggle(id: string) {
    setExpanded(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  return (
    <section className="mb-12 rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h2 className="text-2xl font-black text-[#1D2939] lg:text-3xl">Nominations & remaniements</h2>
          <p className="mt-1 text-sm text-[#667085]">{totalVisible} événement{totalVisible > 1 ? "s" : ""}</p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Recherche */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#98A2B3]" />
            <input value={q} onChange={e => setQ(e.target.value)}
              placeholder="Rechercher un événement…"
              className="pl-9 pr-4 py-2.5 rounded-2xl border border-gray-200 bg-[#F8F8F5] text-sm text-[#1D2939] outline-none focus:border-[#0A8A43] focus:bg-white transition-colors w-52" />
          </div>

          {/* Filtre par type */}
          <div className="flex items-center gap-1 bg-[#F8F8F5] rounded-xl p-1 border border-gray-200 flex-wrap">
            <button onClick={() => setTypeFilter("all")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${typeFilter === "all" ? "bg-white text-[#1D2939] shadow-sm" : "text-[#98A2B3] hover:text-[#475467]"}`}>
              Tous
            </button>
            {allTypes.map(t => {
              const meta = eventTypeMeta[t];
              return (
                <button key={t} onClick={() => setTypeFilter(t)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${typeFilter === t ? "bg-white shadow-sm" : "text-[#98A2B3] hover:text-[#475467]"}`}
                  style={typeFilter === t ? { color: meta?.color } : {}}>
                  {meta?.label || t}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Timeline groupée par année */}
      {filteredClusters.length === 0 && (
        <p className="py-10 text-center text-sm text-[#98A2B3]">Aucun événement pour ces critères.</p>
      )}

      <div className="space-y-6">
        {filteredClusters.map(cluster => (
          <div key={cluster.year}>
            {/* Séparateur année */}
            <div className="flex items-center gap-3 mb-4">
              <span className="text-xs font-bold text-[#98A2B3] uppercase tracking-widest">{cluster.year}</span>
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-xs text-[#98A2B3]">{cluster.events.length} mouvement{cluster.events.length > 1 ? "s" : ""}</span>
            </div>

            {/* Événements de l'année */}
            <div className="space-y-2">
              {cluster.events.map(event => {
                const people = getPeopleForEvent(event.id);
                const meta = eventTypeMeta[event.type] ?? { label: event.type, color: "#667085" };
                const isOpen = expanded.has(event.id);

                return (
                  <div key={event.id} className="rounded-2xl border border-gray-100 overflow-hidden">
                    {/* Ligne principale — toujours visible */}
                    <button
                      onClick={() => toggle(event.id)}
                      className="w-full flex items-center gap-4 px-5 py-3.5 hover:bg-[#FAFAF8] transition-colors text-left"
                    >
                      {/* Type badge */}
                      <span className="shrink-0 w-24 text-[10px] font-bold uppercase tracking-wide" style={{ color: meta.color }}>
                        {meta.label}
                      </span>

                      {/* Date */}
                      <span className="shrink-0 w-28 text-xs text-[#98A2B3] whitespace-nowrap">
                        {formatGovernmentDate(event.date)}
                      </span>

                      {/* Titre */}
                      <span className="flex-1 font-semibold text-[13px] text-[#1D2939] text-left line-clamp-1">
                        {event.title}
                      </span>

                      {/* Personnes concernées */}
                      {people.length > 0 && (
                        <div className="shrink-0 hidden sm:flex items-center -space-x-1.5">
                          {people.slice(0, 4).map(p => (
                            <div key={p.id} className="h-6 w-6 rounded-full border-2 border-white bg-[#F2F4F7] flex items-center justify-center overflow-hidden">
                              {p.photo
                                ? <img src={p.photo} alt={p.name} className="h-full w-full object-cover" />
                                : <Users className="h-3 w-3 text-[#98A2B3]" />}
                            </div>
                          ))}
                          {people.length > 4 && <span className="text-[10px] text-[#98A2B3] pl-2">+{people.length - 4}</span>}
                        </div>
                      )}

                      {/* Toggle */}
                      <ChevronRight className={`shrink-0 h-4 w-4 text-[#98A2B3] transition-transform ${isOpen ? "rotate-90" : ""}`} />
                    </button>

                    {/* Détail — expandable */}
                    {isOpen && (
                      <div className="px-5 pb-5 pt-1 border-t border-gray-50 bg-[#FAFAF8]">
                        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mt-3">
                          {/* Résumé */}
                          <div className="lg:col-span-2 space-y-3">
                            <p className="text-sm leading-relaxed text-[#475467]">{event.summary}</p>
                            {event.highlight && (
                              <div className="border-l-2 pl-3" style={{ borderColor: meta.color }}>
                                <p className="text-[11px] font-bold text-[#98A2B3] mb-1">Point clé</p>
                                <p className="text-sm text-[#1D2939] leading-relaxed">{event.highlight}</p>
                              </div>
                            )}
                            <Link
                              href={`/recherche?q=${encodeURIComponent(event.relatedSearch || event.title)}`}
                              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0A8A43] hover:underline"
                            >
                              Voir la couverture <ArrowRight className="h-3.5 w-3.5" />
                            </Link>
                          </div>

                          {/* Personnes */}
                          {people.length > 0 && (
                            <div>
                              <p className="text-[11px] font-bold text-[#98A2B3] mb-2 uppercase tracking-wide">Personnalités concernées</p>
                              <ul className="space-y-1.5">
                                {people.map(p => (
                                  <li key={p.id}>
                                    <Link href={`/personnalite/${p.id}`}
                                      className="flex items-center gap-2.5 text-[13px] text-[#1D2939] hover:text-[#0A8A43] transition-colors">
                                      <div className="h-7 w-7 rounded-full border border-gray-100 bg-[#F2F4F7] flex items-center justify-center overflow-hidden shrink-0">
                                        {p.photo
                                          ? <img src={p.photo} alt={p.name} className="h-full w-full object-cover" />
                                          : <Users className="h-3.5 w-3.5 text-[#98A2B3]" />}
                                      </div>
                                      <span className="font-medium truncate">{p.name}</span>
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Charger plus */}
      {canLoadMoreEvents && (
        <div className="mt-6 flex justify-center">
          <button onClick={loadMoreEvents}
            className="px-5 py-2.5 rounded-2xl border border-gray-200 text-sm font-semibold text-[#475467] hover:border-[#0A8A43] hover:text-[#0A8A43] transition-colors">
            Charger {EVENTS_PAGE_SIZE} événements supplémentaires
          </button>
        </div>
      )}
    </section>
  );
}

// ── Section Composition actuelle ─────────────────────────────────────────────
type CompositionView = "table" | "grid" | "list" | "grouped";

const VIEW_OPTIONS: { id: CompositionView; icon: typeof Table2; label: string }[] = [
  { id: "table",   icon: Table2,      label: "Tableau" },
  { id: "grid",    icon: LayoutGrid,  label: "Grille" },
  { id: "list",    icon: List,        label: "Liste" },
  { id: "grouped", icon: Layers,      label: "Par bloc" },
];

function Avatar32({ photo, name }: { photo?: string; name: string }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <div className="h-8 w-8 shrink-0 rounded-full overflow-hidden border border-gray-100 bg-[#F2F4F7] flex items-center justify-center">
      {photo && !failed
        ? <img src={photo} alt={name} className="h-full w-full object-cover" onError={() => setFailed(true)} />
        : <Users className="h-4 w-4 text-[#98A2B3]" />}
    </div>
  );
}

function Avatar56({ photo, name }: { photo?: string; name: string }) {
  const [failed, setFailed] = React.useState(false);
  return (
    <div className="h-14 w-14 shrink-0 rounded-full overflow-hidden border-2 border-gray-100 bg-[#F2F4F7] flex items-center justify-center">
      {photo && !failed
        ? <img src={photo} alt={name} className="h-full w-full object-cover" onError={() => setFailed(true)} />
        : <Users className="h-6 w-6 text-[#98A2B3]" />}
    </div>
  );
}

function PaginationBar({ page, totalPages, pageSize, total, filtered: filteredLen, setPage, setPageSize }: {
  page: number; totalPages: number; pageSize: number; total: number; filtered: number;
  setPage: (fn: (p: number) => number) => void; setPageSize: (n: number) => void;
}) {
  return (
    <div className="px-5 py-3 border-t border-gray-100 bg-[#FAFAF8] flex flex-wrap items-center justify-between gap-3">
      <div className="flex items-center gap-3 text-xs text-[#98A2B3]">
        <span>{(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filteredLen)} / {filteredLen}</span>
        <span className="text-gray-200">|</span>
        <span>Par page :</span>
        {[10, 20, 50].map(n => (
          <button key={n} onClick={() => setPageSize(n)}
            className={`px-2 py-0.5 rounded font-semibold transition-colors ${pageSize === n ? "bg-[#0A8A43] text-white" : "hover:text-[#0A8A43]"}`}>
            {n}
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2 text-xs">
        <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
          className="px-3 py-1.5 rounded-lg border border-gray-200 font-semibold text-[#475467] hover:border-[#0A8A43] hover:text-[#0A8A43] disabled:opacity-30 disabled:pointer-events-none transition-colors">
          ‹ Précédent
        </button>
        <span className="px-2 text-[#98A2B3]">Page {page} / {totalPages}</span>
        <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
          className="px-3 py-1.5 rounded-lg border border-gray-200 font-semibold text-[#475467] hover:border-[#0A8A43] hover:text-[#0A8A43] disabled:opacity-30 disabled:pointer-events-none transition-colors">
          Suivant ›
        </button>
      </div>
    </div>
  );
}

function CompositionSection({
  allFilteredComposition,
  highlightedPersonId,
  handleFunctionSelection,
  branchMeta,
}: {
  allFilteredComposition: Array<{ mandate: GovernmentMandate; person: GovernmentPersonality; function: GovernmentFunction }>;
  highlightedPersonId: string;
  handleFunctionSelection: (id: string) => void;
  branchMeta: Record<GovernmentBranch, { label: string; icon: typeof Landmark; color: string; accent: string }>;
}) {
  const [q, setQ] = useState("");
  const [view, setView] = useState<CompositionView>("table");
  const [pageSize, setPageSize] = useState(20);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return allFilteredComposition;
    return allFilteredComposition.filter(({ person, function: fn }) =>
      person.name.toLowerCase().includes(s) ||
      fn.title.toLowerCase().includes(s) ||
      fn.institution.toLowerCase().includes(s)
    );
  }, [q, allFilteredComposition]);

  React.useEffect(() => { setPage(1); }, [q, pageSize, view]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const pageRows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const branches: GovernmentBranch[] = ["presidence", "primature", "ministeres"];

  return (
    <section className="mb-12 rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm lg:p-8">
      {/* Header */}
      <div className="flex items-center justify-between gap-4 mb-6 flex-wrap">
        <div>
          <h2 className="text-2xl font-black text-[#1D2939] lg:text-3xl">Composition actuelle documentée</h2>
          <p className="mt-1 text-sm text-[#667085]">{filtered.length} membre{filtered.length > 1 ? "s" : ""}</p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Recherche */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#98A2B3]" />
            <input value={q} onChange={e => setQ(e.target.value)}
              placeholder="Rechercher…"
              className="pl-9 pr-4 py-2.5 rounded-2xl border border-gray-200 bg-[#F8F8F5] text-sm text-[#1D2939] outline-none focus:border-[#0A8A43] focus:bg-white transition-colors w-56" />
          </div>

          {/* Sélecteur de vue */}
          <div className="flex items-center gap-1 bg-[#F8F8F5] rounded-xl p-1 border border-gray-200">
            {VIEW_OPTIONS.map(({ id, icon: Icon, label }) => (
              <button key={id} onClick={() => setView(id)} title={label}
                className={`p-2 rounded-lg transition-colors ${view === id ? "bg-white text-[#0A8A43] shadow-sm" : "text-[#98A2B3] hover:text-[#475467]"}`}>
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* ── Vue Tableau ─────────────────────────────────────────────────────── */}
      {view === "table" && (
        <div className="overflow-hidden rounded-2xl border border-gray-100">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F8F8F5] border-b border-gray-100">
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3]">Nom</th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3]">Fonction</th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3] hidden md:table-cell">Institution</th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3] hidden lg:table-cell">Bloc</th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3] hidden lg:table-cell">Depuis</th>
                <th className="px-5 py-3 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3]"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {pageRows.length === 0 && (
                <tr><td colSpan={6} className="px-5 py-10 text-center text-sm text-[#98A2B3]">Aucun résultat.</td></tr>
              )}
              {pageRows.map(({ mandate, person, function: fn }) => {
                const meta = branchMeta[fn.branch as GovernmentBranch];
                return (
                  <tr key={mandate.id} className={`hover:bg-[#FAFAF8] transition-colors ${highlightedPersonId === person.id ? "bg-[#FFFBEB]" : ""}`}>
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <Avatar32 photo={person.photo} name={person.name} />
                        <Link href={`/personnalite/${person.id}`} className="font-semibold text-[#1D2939] hover:text-[#0A8A43] transition-colors">{person.name}</Link>
                      </div>
                    </td>
                    <td className="px-5 py-3.5 text-[#475467] max-w-[200px]"><span className="line-clamp-2 leading-snug">{fn.shortLabel || fn.title}</span></td>
                    <td className="px-5 py-3.5 text-[#98A2B3] text-xs hidden md:table-cell max-w-[180px]"><span className="line-clamp-1">{fn.institution}</span></td>
                    <td className="px-5 py-3.5 hidden lg:table-cell">
                      {meta && <span className="inline-block rounded-full px-2.5 py-1 text-[10px] font-semibold" style={{ backgroundColor: `${meta.color}15`, color: meta.color }}>{meta.label}</span>}
                    </td>
                    <td className="px-5 py-3.5 text-[#475467] text-xs hidden lg:table-cell whitespace-nowrap">{mandate.startLabel || "—"}</td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-3">
                        <button onClick={() => handleFunctionSelection(fn.id)} className="text-xs font-semibold text-[#667085] hover:text-[#0A8A43] transition-colors">Poste</button>
                        <Link href={`/personnalite/${person.id}`} className="text-xs font-semibold text-[#0A8A43] hover:underline">Profil →</Link>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <PaginationBar page={page} totalPages={totalPages} pageSize={pageSize} total={allFilteredComposition.length} filtered={filtered.length} setPage={setPage} setPageSize={setPageSize} />
        </div>
      )}

      {/* ── Vue Grille ──────────────────────────────────────────────────────── */}
      {view === "grid" && (
        <div>
          {pageRows.length === 0 && <p className="py-10 text-center text-sm text-[#98A2B3]">Aucun résultat.</p>}
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
            {pageRows.map(({ mandate, person, function: fn }) => {
              const meta = branchMeta[fn.branch as GovernmentBranch];
              return (
                <Link key={mandate.id} href={`/personnalite/${person.id}`}
                  className="flex flex-col items-center gap-3 p-4 rounded-2xl border border-gray-100 bg-[#FAFAF8] hover:border-[#0A8A43] hover:bg-white transition-all text-center group">
                  <Avatar56 photo={person.photo} name={person.name} />
                  <div className="min-w-0 w-full">
                    <p className="font-bold text-[13px] text-[#1D2939] group-hover:text-[#0A8A43] transition-colors line-clamp-2 leading-snug">{person.name}</p>
                    <p className="mt-1 text-[11px] text-[#667085] line-clamp-2 leading-snug">{fn.shortLabel || fn.title}</p>
                    {meta && <span className="mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: `${meta.color}15`, color: meta.color }}>{meta.label}</span>}
                  </div>
                </Link>
              );
            })}
          </div>
          <div className="mt-4 border-t border-gray-100">
            <PaginationBar page={page} totalPages={totalPages} pageSize={pageSize} total={allFilteredComposition.length} filtered={filtered.length} setPage={setPage} setPageSize={setPageSize} />
          </div>
        </div>
      )}

      {/* ── Vue Liste compacte ──────────────────────────────────────────────── */}
      {view === "list" && (
        <div className="overflow-hidden rounded-2xl border border-gray-100">
          {pageRows.length === 0 && <p className="py-10 text-center text-sm text-[#98A2B3]">Aucun résultat.</p>}
          <ul className="divide-y divide-gray-50">
            {pageRows.map(({ mandate, person, function: fn }) => {
              const meta = branchMeta[fn.branch as GovernmentBranch];
              return (
                <li key={mandate.id} className="flex items-center gap-4 px-4 py-2.5 hover:bg-[#FAFAF8] transition-colors">
                  <Avatar32 photo={person.photo} name={person.name} />
                  <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-3 gap-x-4 items-center">
                    <Link href={`/personnalite/${person.id}`} className="font-semibold text-[13px] text-[#1D2939] hover:text-[#0A8A43] truncate transition-colors">{person.name}</Link>
                    <span className="text-[12px] text-[#475467] truncate hidden sm:block">{fn.shortLabel || fn.title}</span>
                    <span className="text-[11px] text-[#98A2B3] truncate hidden sm:block">{fn.institution}</span>
                  </div>
                  {meta && <span className="shrink-0 hidden md:inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ backgroundColor: `${meta.color}15`, color: meta.color }}>{meta.label}</span>}
                </li>
              );
            })}
          </ul>
          <PaginationBar page={page} totalPages={totalPages} pageSize={pageSize} total={allFilteredComposition.length} filtered={filtered.length} setPage={setPage} setPageSize={setPageSize} />
        </div>
      )}

      {/* ── Vue Groupée par bloc ─────────────────────────────────────────────── */}
      {view === "grouped" && (
        <div className="space-y-8">
          {filtered.length === 0 && <p className="py-10 text-center text-sm text-[#98A2B3]">Aucun résultat.</p>}
          {branches.map(branch => {
            const items = filtered.filter(i => i.function.branch === branch);
            if (items.length === 0) return null;
            const meta = branchMeta[branch];
            return (
              <div key={branch}>
                <div className="flex items-center gap-2 mb-3 pb-2 border-b border-gray-100">
                  <h3 className="font-bold text-[#1D2939] text-sm">{meta.label}</h3>
                  <span className="text-xs text-[#98A2B3]">· {items.length}</span>
                </div>
                <ul className="divide-y divide-gray-50 rounded-2xl border border-gray-100 overflow-hidden">
                  {items.map(({ mandate, person, function: fn }) => (
                    <li key={mandate.id} className="flex items-center gap-4 px-4 py-2.5 hover:bg-[#FAFAF8] transition-colors">
                      <Avatar32 photo={person.photo} name={person.name} />
                      <div className="flex-1 min-w-0 grid grid-cols-1 sm:grid-cols-2 gap-x-4 items-center">
                        <Link href={`/personnalite/${person.id}`} className="font-semibold text-[13px] text-[#1D2939] hover:text-[#0A8A43] truncate transition-colors">{person.name}</Link>
                        <span className="text-[12px] text-[#475467] truncate hidden sm:block">{fn.shortLabel || fn.title}</span>
                      </div>
                      <span className="shrink-0 text-[11px] text-[#98A2B3] hidden md:block whitespace-nowrap">{mandate.startLabel || ""}</span>
                      <Link href={`/personnalite/${person.id}`} className="shrink-0 text-xs font-semibold text-[#0A8A43] hover:underline">→</Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

// ── Section Historique d'une fonction ────────────────────────────────────────
function FunctionHistorySection({
  trackedFunctions,
  selectedFunctionId,
  selectedFunction,
  functionHistory,
  historyVisibleCount,
  setHistoryVisibleCount,
  handleFunctionSelection,
  ensureFullData,
}: {
  trackedFunctions: GovernmentFunction[];
  selectedFunctionId: string;
  selectedFunction: GovernmentFunction | null;
  functionHistory: Array<{ mandate: GovernmentMandate; person: GovernmentPersonality; event?: GovernmentEvent }>;
  historyVisibleCount: number;
  setHistoryVisibleCount: React.Dispatch<React.SetStateAction<number>>;
  handleFunctionSelection: (id: string) => void;
  ensureFullData: () => void;
}) {
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const institutions = useMemo(() => {
    const seen = new Set<string>();
    return trackedFunctions.filter(f => {
      if (seen.has(f.institution)) return false;
      seen.add(f.institution);
      return true;
    });
  }, [trackedFunctions]);

  const filteredFunctions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return trackedFunctions;
    return trackedFunctions.filter(f =>
      f.title.toLowerCase().includes(q) ||
      f.institution.toLowerCase().includes(q) ||
      (f.shortLabel || "").toLowerCase().includes(q)
    );
  }, [trackedFunctions, search]);

  const visibleRows = functionHistory.slice(0, historyVisibleCount);

  return (
    <section id="fonctions" className="mb-12 rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm lg:p-8">
      {/* Header */}
      <div className="flex items-start justify-between gap-6 mb-6">
        <div>
          <h2 className="text-2xl font-black text-[#1D2939] lg:text-3xl">Historique d'une fonction</h2>
          {selectedFunction && (
            <p className="mt-1 text-sm text-[#667085]">
              {selectedFunction.institution} · {functionHistory.length} titulaire{functionHistory.length > 1 ? "s" : ""}
            </p>
          )}
        </div>

        {/* Select custom avec recherche */}
        <div className="relative shrink-0 w-72">
          <button
            onClick={() => setOpen(o => !o)}
            className="w-full flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-[#F8F8F5] px-4 py-3 text-sm text-[#1D2939] hover:border-[#0A8A43] transition-colors"
          >
            <span className="truncate font-medium">
              {selectedFunction ? (selectedFunction.shortLabel || selectedFunction.title) : "Choisir une fonction"}
            </span>
            <ChevronRight className={`h-4 w-4 text-[#98A2B3] shrink-0 transition-transform ${open ? "rotate-90" : ""}`} />
          </button>

          {open && (
            <div className="absolute right-0 top-full mt-2 z-50 w-96 rounded-2xl border border-gray-200 bg-white shadow-xl overflow-hidden">
              {/* Recherche */}
              <div className="p-3 border-b border-gray-100">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#98A2B3]" />
                  <input
                    autoFocus
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Rechercher une fonction, un ministère…"
                    className="w-full pl-9 pr-3 py-2 text-sm bg-[#F8F8F5] rounded-xl border border-gray-100 outline-none focus:border-[#0A8A43]"
                  />
                </div>
              </div>
              {/* Liste */}
              <div className="max-h-72 overflow-y-auto">
                {filteredFunctions.length === 0 && (
                  <p className="px-4 py-3 text-sm text-[#98A2B3]">Aucun résultat</p>
                )}
                {filteredFunctions.map(fn => (
                  <button
                    key={fn.id}
                    onClick={() => { handleFunctionSelection(fn.id); setOpen(false); setSearch(""); }}
                    className={`w-full text-left px-4 py-3 text-sm transition-colors hover:bg-[#F8F8F5] ${fn.id === selectedFunctionId ? "bg-green-50 text-[#0A8A43] font-semibold" : "text-[#1D2939]"}`}
                  >
                    <span className="block font-medium truncate">{fn.shortLabel || fn.title}</span>
                    <span className="block text-xs text-[#98A2B3] truncate">{fn.institution}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Overlay pour fermer le dropdown */}
      {open && (
        <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
      )}

      {/* Tableau */}
      {selectedFunction && (
        <div className="overflow-hidden rounded-2xl border border-gray-100">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-[#F8F8F5] border-b border-gray-100">
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3]">Nom</th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3]">Prise de poste</th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3]">Fin</th>
                <th className="px-5 py-3 text-left text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3]">Statut</th>
                <th className="px-5 py-3 text-right text-[11px] font-bold uppercase tracking-[0.08em] text-[#98A2B3]"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {visibleRows.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-sm text-[#98A2B3]">
                    Aucun titulaire documenté pour cette fonction.
                  </td>
                </tr>
              )}
              {visibleRows.map(({ mandate, person }) => (
                <tr key={mandate.id} className="hover:bg-[#FAFAF8] transition-colors">
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 shrink-0 rounded-full overflow-hidden border border-gray-100 bg-[#F2F4F7] flex items-center justify-center">
                        {person.photo ? (
                          <img src={person.photo} alt={person.name} className="h-full w-full object-cover" />
                        ) : (
                          <Users className="h-4 w-4 text-[#98A2B3]" />
                        )}
                      </div>
                      <Link
                        href={`/personnalite/${person.id}`}
                        className="font-semibold text-[#1D2939] hover:text-[#0A8A43] transition-colors"
                      >
                        {person.name}
                      </Link>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-[#475467]">{mandate.startLabel || "—"}</td>
                  <td className="px-5 py-3.5 text-[#475467]">{mandate.endLabel || "—"}</td>
                  <td className="px-5 py-3.5">
                    {mandate.isCurrent ? (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-[#0A8A43]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#0A8A43]" />
                        En poste
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-2.5 py-1 text-[11px] font-semibold text-[#667085]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#98A2B3]" />
                        Ancien
                      </span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <Link
                      href={`/personnalite/${person.id}`}
                      className="text-xs font-semibold text-[#0A8A43] hover:underline"
                    >
                      Profil →
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {functionHistory.length > historyVisibleCount && (
            <div className="px-5 py-3 border-t border-gray-100 bg-[#FAFAF8] flex items-center justify-between">
              <span className="text-xs text-[#98A2B3]">{visibleRows.length} / {functionHistory.length} titulaires</span>
              <button
                onClick={() => { ensureFullData(); setHistoryVisibleCount(c => c + 10); }}
                className="text-xs font-semibold text-[#0A8A43] hover:underline"
              >
                Afficher plus
              </button>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

function ComparisonColumn({
  title,
  color,
  items,
  emptyLabel,
}: {
  title: string;
  color: string;
  items: ComparisonChange[];
  emptyLabel: string;
}) {
  return (
    <div className="rounded-[26px] border border-gray-100 bg-[#FCFCFA] p-5">
      <div className="mb-4">
        <p className="text-[11px] font-bold tracking-[0.05em]" style={{ color }}>
          {title}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl bg-white p-4 text-sm leading-relaxed text-[#667085]">
          {emptyLabel}
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div
              key={`${item.functionId}-${item.currentHolder?.id || item.previousHolder?.id || "empty"}`}
              className="rounded-2xl bg-white p-4"
            >
              <p className="text-sm font-black text-[#1D2939]">{item.functionTitle}</p>
              <div className="mt-3 flex flex-col gap-2 text-sm text-[#475467]">
                {item.previousHolder && (
                  <span>
                    Avant :{" "}
                    <Link
                      href={`/personnalite/${item.previousHolder.id}`}
                      className="font-bold text-[#1D2939] transition-colors hover:text-[#0A8A43]"
                    >
                      {item.previousHolder.name}
                    </Link>
                  </span>
                )}
                {item.currentHolder && (
                  <span>
                    Apres :{" "}
                    <Link
                      href={`/personnalite/${item.currentHolder.id}`}
                      className="font-bold text-[#1D2939] transition-colors hover:text-[#0A8A43]"
                    >
                      {item.currentHolder.name}
                    </Link>
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
