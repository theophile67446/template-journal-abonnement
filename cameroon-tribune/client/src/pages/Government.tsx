import { useEffect, useMemo, useState } from "react";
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
  Search,
  Sparkles,
  Users,
} from "lucide-react";
import { Link, useLocation } from "wouter";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import PersonalityAvatar from "@/components/PersonalityAvatar";
import { ScrollReveal, StaggerContainer, StaggerItem } from "@/components/ScrollReveal";
import {
  ComparisonChange,
  formatGovernmentDate,
  getComparisonOptions,
  compareGovernmentSnapshots,
  getCurrentGovernmentCards,
  getFunctionOccupants,
  getGovernmentEditorialHighlights,
  getGovernmentFunctionById,
  getGovernmentPersonalityById,
  GOVERNMENT_EVENTS,
  GOVERNMENT_FUNCTIONS,
  GOVERNMENT_MANDATES,
  GOVERNMENT_PAGE_NAME,
  GOVERNMENT_REFERENCE_DATE,
  GOVERNMENT_ROUTE,
  GovernmentBranch,
} from "@/lib/governmentData";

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

const eventTypeMeta = {
  nomination: { label: "Nomination", color: "#066833" },
  remaniement: { label: "Remaniement", color: "#F21F26" },
  reaffectation: { label: "Reaffectation", color: "#1FA9E1" },
  sortie: { label: "Sortie", color: "#475467" },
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

function getEventMandates(eventId: string) {
  const event = GOVERNMENT_EVENTS.find((item) => item.id === eventId);

  if (!event) {
    return [];
  }

  return event.affectedMandateIds
    .map((mandateId) => GOVERNMENT_MANDATES.find((mandate) => mandate.id === mandateId))
    .filter(Boolean);
}

function getPeopleForEvent(eventId: string) {
  return Array.from(
    new Map(
      getEventMandates(eventId)
        .map((mandate) => getGovernmentPersonalityById(mandate!.personalityId))
        .filter(Boolean)
        .map((person) => [person!.id, person!])
    ).values()
  );
}

export default function Government() {
  const [location, navigate] = useLocation();
  const queryParams = useMemo(resolveQueryParams, [location]);
  const highlightedPersonId = queryParams.get("personne") || "";
  const functionFromQuery = queryParams.get("fonction") || "";

  const [searchQuery, setSearchQuery] = useState("");
  const [activeBranch, setActiveBranch] = useState<GovernmentBranch | "all">("all");
  const [activePeriod, setActivePeriod] = useState<PeriodFilter>("all");
  const [activeStatus, setActiveStatus] = useState<StatusFilter>("all");

  const comparisonOptions = useMemo(() => getComparisonOptions(), []);
  const [previousSnapshotId, setPreviousSnapshotId] = useState(
    comparisonOptions[comparisonOptions.length - 2]?.id || comparisonOptions[0]?.id || "current"
  );
  const [currentSnapshotId, setCurrentSnapshotId] = useState("current");
  const [selectedFunctionId, setSelectedFunctionId] = useState(functionFromQuery || "prime-minister");

  useEffect(() => {
    if (functionFromQuery) {
      setSelectedFunctionId(functionFromQuery);
    }
  }, [functionFromQuery]);

  const currentCards = useMemo(() => getCurrentGovernmentCards(), []);
  const editorialHighlights = useMemo(() => getGovernmentEditorialHighlights(), []);
  const trackedFunctions = useMemo(() => {
    return GOVERNMENT_FUNCTIONS.filter((item) => getFunctionOccupants(item.id).length > 0).sort((a, b) => {
      if (a.branch !== b.branch) {
        return a.branch.localeCompare(b.branch);
      }

      return a.order - b.order;
    });
  }, []);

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

  const filteredEvents = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return GOVERNMENT_EVENTS.filter((event) => {
      const matchesSearch =
        query.length === 0 ||
        event.title.toLowerCase().includes(query) ||
        event.summary.toLowerCase().includes(query) ||
        event.highlight.toLowerCase().includes(query);
      const matchesBranch =
        activeBranch === "all" ||
        getEventMandates(event.id).some((mandate) => {
          const governmentFunction = getGovernmentFunctionById(mandate!.functionId);
          return governmentFunction?.branch === activeBranch;
        });

      return matchesSearch && matchesBranch && matchesPeriod(event.date, activePeriod);
    }).sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [activeBranch, activePeriod, searchQuery]);

  const selectedFunction = useMemo(() => getGovernmentFunctionById(selectedFunctionId), [selectedFunctionId]);
  const functionHistory = useMemo(() => {
    return getFunctionOccupants(selectedFunctionId).filter((item) => {
      if (activeStatus === "all") {
        return true;
      }

      return activeStatus === "current" ? item.mandate.isCurrent : !item.mandate.isCurrent;
    });
  }, [activeStatus, selectedFunctionId]);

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

    return compareGovernmentSnapshots(previousSnapshot.date, currentSnapshot.date);
  }, [currentSnapshot, previousSnapshot]);

  function handleFunctionSelection(functionId: string) {
    setSelectedFunctionId(functionId);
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
              Accueil
            </Link>
            <ChevronRight className="h-3 w-3" />
            <span className="text-white">{GOVERNMENT_PAGE_NAME}</span>
          </nav>

          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/10 px-4 py-1.5 text-[11px] font-bold tracking-[0.05em] text-[#E8C21A]">
                <Sparkles className="h-3.5 w-3.5" />
                Suivi institutionnel premium
              </div>
              <h1 className="mb-5 text-4xl font-black leading-[0.95] text-white sm:text-5xl lg:text-7xl">
                {GOVERNMENT_PAGE_NAME}
                <span className="block text-[#E8C21A] mt-2">Composition & Institutions</span>
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-green-50/90 lg:text-xl">
                Suivez en temps réel l'organisation de l'exécutif camerounais.
                Une immersion dans les arcanes de la République à travers ses personnalités, ses fonctions et son histoire évolutive.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="rounded-[28px] border border-white/10 bg-white/10 p-6 backdrop-blur-xl">
                <div className="mb-4 flex items-center gap-2 text-[11px] font-bold tracking-[0.05em] text-[#E8C21A]">
                  <Clock3 className="h-4 w-4" />
                  Mise à jour éditoriale
                </div>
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
              { label: "Fonctions suivies", value: currentCards.length, color: "#E8C21A" },
              { label: "Evenements structurants", value: GOVERNMENT_EVENTS.length, color: "#1FA9E1" },
              { label: "Personnalites reliees", value: currentCards.length, color: "#0A8A43" },
              { label: "Date de mise à jour", value: "28/03/2026", color: "#FFFFFF" },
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

      <div className="relative z-20 mx-auto -mt-10 max-w-[1280px] px-4 lg:px-8">
        <div className="rounded-[28px] border border-gray-200 bg-white p-5 shadow-2xl shadow-[rgba(16,24,40,0.08)] lg:p-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            <div className="relative lg:col-span-5">
              <Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Rechercher un nom, une fonction, un ministere..."
                className="h-12 w-full rounded-2xl border border-gray-200 bg-[#F8F8F5] pl-11 pr-4 text-sm text-[#1D2939] outline-none transition-all focus:border-[#0A8A43] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-7">
              <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-[#F8F8F5] px-4">
                <Filter className="h-4 w-4 text-[#667085]" />
                <select
                  value={activeBranch}
                  onChange={(event) => setActiveBranch(event.target.value as GovernmentBranch | "all")}
                  className="h-12 w-full bg-transparent text-sm text-[#1D2939] outline-none"
                >
                  <option value="all">Tous les blocs</option>
                  <option value="presidence">Presidence</option>
                  <option value="primature">Primature</option>
                  <option value="ministeres">Ministeres</option>
                </select>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-[#F8F8F5] px-4">
                <Calendar className="h-4 w-4 text-[#667085]" />
                <select
                  value={activePeriod}
                  onChange={(event) => setActivePeriod(event.target.value as PeriodFilter)}
                  className="h-12 w-full bg-transparent text-sm text-[#1D2939] outline-none"
                >
                  <option value="all">Toutes les periodes</option>
                  <option value="since-2015">Depuis 2015</option>
                  <option value="since-2018">Depuis 2018</option>
                  <option value="since-2019">Depuis 2019</option>
                </select>
              </div>

              <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-[#F8F8F5] px-4">
                <Users className="h-4 w-4 text-[#667085]" />
                <select
                  value={activeStatus}
                  onChange={(event) => setActiveStatus(event.target.value as StatusFilter)}
                  className="h-12 w-full bg-transparent text-sm text-[#1D2939] outline-none"
                >
                  <option value="all">Tous les statuts</option>
                  <option value="current">Mandats en cours</option>
                  <option value="former">Mandats anterieurs</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-[1280px] px-4 py-10 lg:px-8 lg:py-14">
        <ScrollReveal variant="fadeUp">
          <section className="mb-12 rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm lg:p-8">
            <div className="mb-6 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-[0.05em] text-[#0A8A43]">
                  <Landmark className="h-4 w-4" />
                  Vue d'ensemble
                </div>
                <h2 className="text-2xl font-black text-[#1D2939] lg:text-3xl">
                  Composition actuelle documentee
                </h2>
              </div>
              <p className="max-w-xl text-sm leading-relaxed text-[#667085]">
                Chaque carte relie la fonction en cours, la date de nomination et la fiche personnalite
                correspondante pour garder une lecture claire de l'executif.
              </p>
            </div>

            <div className="space-y-8">
              {(Object.keys(branchMeta) as GovernmentBranch[]).map((branch) => {
                const items = filteredGroups[branch];
                const meta = branchMeta[branch];
                const Icon = meta.icon;

                if (items.length === 0) {
                  return null;
                }

                return (
                  <div key={branch}>
                    <div className="mb-4 flex items-center gap-3">
                      <div
                        className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${meta.accent} text-white shadow-lg`}
                      >
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-black text-[#1D2939]">{meta.label}</h3>
                        <p className="text-xs font-bold tracking-[0.05em]" style={{ color: meta.color }}>
                          {items.length} mandat{items.length > 1 ? "s" : ""} documenté
                          {items.length > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>

                    <StaggerContainer
                      className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3"
                      staggerDelay={0.06}
                    >
                      {items.map(({ mandate, person, function: fn }) => (
                        <StaggerItem key={mandate.id} variant="fadeUp">
                          <div
                            className={`rounded-[24px] border bg-[#FCFCFA] p-5 transition-all hover:-translate-y-1 hover:shadow-xl ${highlightedPersonId === person.id
                                ? "border-[#E8C21A] shadow-[0_10px_40px_rgba(232,194,26,0.15)]"
                                : "border-gray-100"
                              }`}
                          >
                            <div className="mb-4 flex items-start gap-4">
                              <PersonalityAvatar
                                name={person.name}
                                category={person.category}
                                imageUrl={person.photo}
                                size="md"
                                enableRealImages={person.id === "paul-biya"}
                                className="h-16 w-16 rounded-2xl"
                              />
                              <div className="min-w-0 flex-1">
                                <div className="mb-1 flex items-center gap-2">
                                  <span
                                    className="rounded-full bg-[#F2F4F0] px-2.5 py-1 text-[10px] font-bold tracking-[0.05em]"
                                    style={{ color: meta.color }}
                                  >
                                    {meta.label}
                                  </span>
                                  {highlightedPersonId === person.id && (
                                    <span className="rounded-full bg-[#E8C21A]/15 px-2.5 py-1 text-[10px] font-bold tracking-[0.05em] text-[#B8960A]">
                                      À suivre
                                    </span>
                                  )}
                                </div>
                                <h4 className="truncate text-base font-black text-[#1D2939]">{person.name}</h4>
                                <p className="mt-1 text-sm leading-snug text-[#475467]">{fn.title}</p>
                                <p className="mt-1 text-xs uppercase tracking-[0.18em] text-[#98A2B3]">
                                  {fn.institution}
                                </p>
                              </div>
                            </div>

                            <div className="mb-4 rounded-2xl border border-gray-100 bg-white p-4">
                              <div className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-[0.05em] text-[#667085]">
                                <Calendar className="h-3.5 w-3.5" />
                                Date de nomination
                              </div>
                              <p className="text-sm font-semibold text-[#1D2939]">{mandate.startLabel}</p>
                              <p className="mt-2 text-xs leading-relaxed text-[#667085]">{mandate.context}</p>
                            </div>

                            <div className="flex gap-2">
                              <Link
                                href={`/personnalite/${person.id}`}
                                className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#1D2939] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-black"
                              >
                                Voir la fiche <ArrowRight className="h-4 w-4" />
                              </Link>
                              <button
                                onClick={() => handleFunctionSelection(fn.id)}
                                className="inline-flex items-center justify-center rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-[#0A8A43] transition-colors hover:border-[#0A8A43] hover:bg-green-50"
                              >
                                Poste
                              </button>
                            </div>
                          </div>
                        </StaggerItem>
                      ))}
                    </StaggerContainer>
                  </div>
                );
              })}
            </div>
          </section>
        </ScrollReveal>

        <div className="mb-12 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <ScrollReveal variant="fadeUp" className="lg:col-span-7">
            <section className="h-full rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm lg:p-8 flex flex-col">
              <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#066833] text-white mb-2 sm:mb-0">
                  <Sparkles className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold tracking-[0.05em] text-[#0A8A43]">
                    Bloc éditorial
                  </p>
                  <h2 className="text-2xl font-black text-[#1D2939]">Ce qu'il faut retenir</h2>
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {[
                  "Le périmètre privilégie les postes exécutifs les plus structurants et les personnalités déjà suivies dans l'écosystème éditorial.",
                  "La lecture par mandat permet de comparer les périodes, d'identifier les réaffectations et de visualiser la continuité des portefeuilles.",
                  "Les mouvements du 2 mars 2018 et du 4 janvier 2019 servent ici de pivots chronologiques pour l'analyse.",
                  "Le module complète 'Personnalités' sans en modifier la mise en page ni la logique d'exploration éditoriale.",
                ].map((item) => (
                  <div key={item} className="rounded-2xl bg-[#F8F8F5] p-4 text-sm leading-relaxed text-[#475467]">
                    {item}
                  </div>
                ))}
              </div>
            </section>
          </ScrollReveal>

          <ScrollReveal variant="fadeUp" className="lg:col-span-5">
            <section className="h-full rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm lg:p-8 flex flex-col">
              <div className="mb-6 flex flex-col sm:flex-row items-start sm:items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1FA9E1] text-white mb-2 sm:mb-0">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-bold tracking-[0.05em] text-[#1FA9E1]">
                    Navigation croisée
                  </p>
                  <h2 className="text-2xl font-black text-[#1D2939]">Connexions utiles</h2>
                </div>
              </div>
              <div className="flex flex-col gap-3">
                <Link
                  href="/personnalites"
                  className="flex items-center justify-between rounded-2xl border border-gray-100 px-4 py-4 text-sm font-bold text-[#1D2939] transition-colors hover:border-[#0A8A43] hover:text-[#0A8A43]"
                >
                  Explorer les profils "Personnalités"
                  <ChevronRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/recherche?q=gouvernement"
                  className="flex items-center justify-between rounded-2xl border border-gray-100 px-4 py-4 text-sm font-bold text-[#1D2939] transition-colors hover:border-[#0A8A43] hover:text-[#0A8A43]"
                >
                  Voir la couverture liée au gouvernement
                  <ChevronRight className="h-4 w-4" />
                </Link>
                <Link
                  href="#comparaison"
                  className="flex items-center justify-between rounded-2xl border border-gray-100 px-4 py-4 text-sm font-bold text-[#1D2939] transition-colors hover:border-[#0A8A43] hover:text-[#0A8A43]"
                >
                  Comparer deux périodes
                  <ChevronRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/grands-evenements"
                  className="flex items-center justify-between rounded-2xl border border-gray-100 px-4 py-4 text-sm font-bold text-[#1D2939] transition-colors hover:border-[#0A8A43] hover:text-[#0A8A43]"
                >
                  Revenir vers les grands événements
                  <ChevronRight className="h-4 w-4" />
                </Link>
              </div>
            </section>
          </ScrollReveal>
        </div>

        <ScrollReveal variant="fadeUp">
          <section className="mb-12 rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm lg:p-8">
            <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-[0.05em] text-[#F21F26]">
                  <Calendar className="h-4 w-4" />
                  Chronologie gouvernementale
                </div>
                <h2 className="text-2xl font-black text-[#1D2939] lg:text-3xl">
                  Timeline des nominations et remaniements
                </h2>
              </div>
              <p className="max-w-2xl text-sm leading-relaxed text-[#667085]">
                Chaque sequence resume le contexte, les personnalites concernees et la porte d'entree
                vers les contenus editoriaux lies.
              </p>
            </div>

            <div className="space-y-6">
              {filteredEvents.map((event) => {
                const people = getPeopleForEvent(event.id);
                const eventMeta = eventTypeMeta[event.type];

                return (
                  <div
                    key={event.id}
                    className="rounded-[28px] border border-gray-100 bg-[#FCFCFA] p-5 lg:p-6"
                  >
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12 lg:items-start">
                      <div className="lg:col-span-3">
                        <p className="text-[11px] font-bold tracking-[0.2em]" style={{ color: eventMeta.color }}>
                          {eventMeta.label}
                        </p>
                        <p className="mt-2 text-lg font-black text-[#1D2939]">
                          {formatGovernmentDate(event.date)}
                        </p>
                      </div>

                      <div className="lg:col-span-9">
                        <div className="mb-3 flex flex-wrap items-center gap-2">
                          <span
                            className="rounded-full px-2.5 py-1 text-[10px] font-bold tracking-[0.18em]"
                            style={{ backgroundColor: `${eventMeta.color}15`, color: eventMeta.color }}
                          >
                            {eventMeta.label}
                          </span>
                          <span className="rounded-full bg-[#F2F4F0] px-2.5 py-1 text-[10px] font-bold tracking-[0.18em] text-[#667085]">
                            {people.length} personnalite{people.length > 1 ? "s" : ""} concernee
                            {people.length > 1 ? "s" : ""}
                          </span>
                        </div>

                        <h3 className="text-xl font-black text-[#1D2939]">{event.title}</h3>
                        <p className="mt-3 text-sm leading-relaxed text-[#475467]">{event.summary}</p>
                        <div className="mt-4 rounded-2xl border border-gray-100 bg-white p-4">
                          <p className="text-[11px] font-bold tracking-[0.2em] text-[#667085]">
                            Point cle
                          </p>
                          <p className="mt-2 text-sm leading-relaxed text-[#1D2939]">{event.highlight}</p>
                        </div>

                        {people.length > 0 && (
                          <div className="mt-4 flex flex-wrap gap-2">
                            {people.map((person) => (
                              <Link
                                key={person.id}
                                href={`/personnalite/${person.id}`}
                                className="inline-flex items-center gap-2 rounded-full border border-gray-200 bg-white px-3 py-2 text-xs font-bold text-[#1D2939] transition-colors hover:border-[#0A8A43] hover:text-[#0A8A43]"
                              >
                                <span className="h-2 w-2 rounded-full bg-[#0A8A43]" />
                                {person.name}
                              </Link>
                            ))}
                          </div>
                        )}

                        <div className="mt-5 flex flex-wrap gap-3">
                          <Link
                            href={`/recherche?q=${encodeURIComponent(event.relatedSearch || event.title)}`}
                            className="inline-flex items-center gap-2 rounded-2xl bg-[#1D2939] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-black"
                          >
                            Voir la couverture associee <ArrowRight className="h-4 w-4" />
                          </Link>
                          <a
                            href="#comparaison"
                            className="inline-flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-[#0A8A43] transition-colors hover:border-[#0A8A43] hover:bg-green-50"
                          >
                            Comparer son impact
                          </a>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </ScrollReveal>

        <ScrollReveal variant="fadeUp">
          <section id="comparaison" className="mb-12 rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm lg:p-8">
            <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-[0.2em] text-[#1FA9E1]">
                  <GitCompareArrows className="h-4 w-4" />
                  Vue comparative
                </div>
                <h2 className="text-2xl font-black text-[#1D2939] lg:text-3xl">
                  Comparer deux etats du gouvernement
                </h2>
              </div>
              <p className="max-w-2xl text-sm leading-relaxed text-[#667085]">
                Cette comparaison met en evidence les nouvelles nominations, les sorties et les changements
                de titulaire sur les fonctions suivies.
              </p>
            </div>

            <div className="mb-8 grid grid-cols-1 gap-4 lg:grid-cols-2">
              <div className="rounded-2xl border border-gray-200 bg-[#F8F8F5] px-4">
                <select
                  value={previousSnapshotId}
                  onChange={(event) => setPreviousSnapshotId(event.target.value)}
                  className="h-12 w-full bg-transparent text-sm font-semibold text-[#1D2939] outline-none"
                >
                  {comparisonOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="rounded-2xl border border-gray-200 bg-[#F8F8F5] px-4">
                <select
                  value={currentSnapshotId}
                  onChange={(event) => setCurrentSnapshotId(event.target.value)}
                  className="h-12 w-full bg-transparent text-sm font-semibold text-[#1D2939] outline-none"
                >
                  {comparisonOptions.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
              <ComparisonColumn
                title="Nouvelles nominations"
                color="#0A8A43"
                items={comparison.nominations}
                emptyLabel="Aucune nouvelle entree visible sur ce perimetre."
              />
              <ComparisonColumn
                title="Sorties ou fonctions vacantes"
                color="#F21F26"
                items={comparison.departures}
                emptyLabel="Aucune sortie detectee sur ce perimetre."
              />
              <ComparisonColumn
                title="Changements de titulaire"
                color="#1FA9E1"
                items={comparison.roleChanges}
                emptyLabel="Pas de changement de titulaire sur les fonctions suivies."
              />
            </div>
          </section>
        </ScrollReveal>

        <ScrollReveal variant="fadeUp">
          <section id="fonctions" className="rounded-[30px] border border-gray-100 bg-white p-6 shadow-sm lg:p-8">
            <div className="mb-8 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div>
                <div className="mb-2 flex items-center gap-2 text-[11px] font-bold tracking-[0.05em] text-[#066833]">
                  <Briefcase className="h-4 w-4" />
                  Navigation croisée
                </div>
                <h2 className="text-2xl font-black text-[#1D2939] lg:text-3xl">Historique d'une fonction</h2>
              </div>
              <p className="max-w-2xl text-sm leading-relaxed text-[#667085]">
                Choisissez un poste pour voir son titulaire actuel, les occupants anterieurs et les
                contextes de nomination ou de reaffectation.
              </p>
            </div>

            <div className="mb-4 flex flex-wrap gap-2">
              {trackedFunctions.map((item) => (
                <button
                  key={item.id}
                  onClick={() => handleFunctionSelection(item.id)}
                  className={`rounded-full px-4 py-2 text-xs font-bold uppercase tracking-[0.18em] transition-colors ${selectedFunctionId === item.id
                      ? "bg-[#0A8A43] text-white"
                      : "bg-[#F8F8F5] text-[#475467] hover:bg-green-50 hover:text-[#0A8A43]"
                    }`}
                >
                  {item.shortLabel || item.title}
                </button>
              ))}
            </div>

            {selectedFunction && (
              <div className="mb-6 rounded-[26px] border border-gray-100 bg-[#FCFCFA] p-5">
                <p className="mb-2 text-[11px] font-bold tracking-[0.05em] text-[#1FA9E1]">
                  {selectedFunction.institution}
                </p>
                <h3 className="text-2xl font-black text-[#1D2939]">{selectedFunction.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#667085]">
                  {functionHistory.length} titulaire{functionHistory.length > 1 ? "s" : ""} documente
                  {functionHistory.length > 1 ? "s" : ""} sur cette fonction dans le perimetre actuel.
                </p>
              </div>
            )}

            <div className="space-y-4">
              {functionHistory.map(({ mandate, person, event }) => (
                <div key={mandate.id} className="rounded-[24px] border border-gray-100 bg-[#F8F8F5] p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="flex items-center gap-4">
                      <PersonalityAvatar
                        name={person.name}
                        category={person.category}
                        imageUrl={person.photo}
                        size="md"
                        enableRealImages={person.id === "paul-biya"}
                        className="h-14 w-14 rounded-2xl"
                      />
                      <div>
                        <Link
                          href={`/personnalite/${person.id}`}
                          className="text-base font-black text-[#1D2939] transition-colors hover:text-[#0A8A43]"
                        >
                          {person.name}
                        </Link>
                        <p className="mt-1 text-sm text-[#475467]">
                          {mandate.isCurrent ? "Titulaire actuel" : "Titulaire anterieur"}
                        </p>
                      </div>
                    </div>

                    <div className="flex-1 rounded-2xl bg-white px-4 py-4">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#667085]">
                        <span>{mandate.startLabel}</span>
                        {mandate.endLabel && <span>{`-> ${mandate.endLabel}`}</span>}
                        {event && (
                          <span className="rounded-full bg-[#1FA9E1]/10 px-2 py-1 text-[#1FA9E1]">
                            {event.title}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 text-sm leading-relaxed text-[#475467]">{mandate.context}</p>
                    </div>

                    <div className="flex gap-2">
                      <Link
                        href={`/personnalite/${person.id}`}
                        className="inline-flex items-center gap-2 rounded-2xl bg-[#1D2939] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-black"
                      >
                        Profil <ArrowRight className="h-4 w-4" />
                      </Link>
                      <Link
                        href={`/recherche?q=${encodeURIComponent(person.name)}`}
                        className="inline-flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm font-bold text-[#0A8A43] transition-colors hover:border-[#0A8A43] hover:bg-green-50"
                      >
                        Articles
                      </Link>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>
        <ScrollReveal variant="fadeUp">
          <section className="mb-20 rounded-[40px] overflow-hidden bg-[#101820] p-10 lg:p-16 relative">
            <div className="absolute top-0 right-0 w-96 h-96 bg-[#0A8A43]/10 blur-[100px] -mr-48 -mt-48" />
            <div className="absolute bottom-0 left-0 w-96 h-96 bg-[#E8C21A]/5 blur-[100px] -ml-48 -mb-48" />

            <div className="relative z-10">
              <div className="mb-10 flex flex-col md:flex-row md:items-end md:justify-between gap-6">
                <div>
                  <div className="mb-3 inline-flex items-center gap-2 text-[11px] font-bold tracking-[0.05em] text-[#E8C21A]">
                    <Sparkles className="h-4 w-4" />
                    Mémoire & Archives Visuelles
                  </div>
                  <h2 className="text-3xl lg:text-5xl font-black text-white">Galerie Exceptionnelle</h2>
                </div>
                <p className="max-w-md text-gray-400 text-sm leading-relaxed">
                  Retrouvez les moments forts de l'histoire institutionnelle du Cameroun à travers une sélection de clichés patrimoniaux.
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  { title: "Grand Sommet de l'Union Africaine", year: "2018", img: "https://images.unsplash.com/photo-1529107386315-e1a2ed48a620?w=600&h=400&fit=crop" },
                  { title: "Visite d'État Historique", year: "2019", img: "https://images.unsplash.com/photo-1541870230285-06042940212e?w=600&h=400&fit=crop" },
                  { title: "Célébration de la Fête Nationale", year: "2022", img: "https://images.unsplash.com/photo-1517048676732-d65bc937f952?w=600&h=400&fit=crop" }
                ].map((item, i) => (
                  <div key={i} className="group relative aspect-[4/3] rounded-3xl overflow-hidden border border-white/5 cursor-pointer">
                    <img src={item.img} alt={item.title} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 grayscale group-hover:grayscale-0" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                    <div className="absolute bottom-0 left-0 right-0 p-6 translate-y-4 group-hover:translate-y-0 transition-transform duration-500">
                      <p className="text-[#E8C21A] text-[10px] font-black mb-1">{item.year}</p>
                      <h4 className="text-white font-bold text-lg">{item.title}</h4>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-12 flex justify-center">
                <Link href="/archives" className="inline-flex items-center gap-3 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 px-8 py-4 text-sm font-bold text-white transition-all">
                  Consulter l'intégrale des archives <ArrowRight className="h-5 w-5" />
                </Link>
              </div>
            </div>
          </section>
        </ScrollReveal>
      </main>

      <Footer />
    </div>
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
