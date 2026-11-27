import { requireSession } from "@/lib/require-session";
import { listEntries, UID } from "@/lib/strapi";
import UrgentDraftsWidget from "./UrgentDraftsWidget";
import QuickDraftWidget from "./QuickDraftWidget";
import Link from "next/link";
import {
  FileText, BookMarked, Users, AlertTriangle,
  PenLine, Globe, MessageSquare, Star, Newspaper,
  Zap, BookOpen, TrendingUp, Clock, ArrowRight,
  Crown, BarChart3, Layers, Eye, User,
} from "lucide-react";

// ── Helpers ──────────────────────────────────────────────────────────────────

const FR_DAYS   = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const FR_MONTHS = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];

function todayLabel() {
  const d = new Date();
  return `${FR_DAYS[d.getDay()]} ${d.getDate()} ${FR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

async function fetchCount(token: string, uid: string, params = {}) {
  try {
    const data = await listEntries(token, uid, { pageSize: 1, page: 1, ...params });
    return data?.pagination?.total ?? 0;
  } catch { return 0; }
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "à l'instant";
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h}h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `il y a ${d}j`;
  return new Date(dateStr).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// ── Sub-components ───────────────────────────────────────────────────────────

function Postbox({ title, icon: Icon, action, children, className = "" }: {
  title: string;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
  action?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] overflow-hidden flex flex-col ${className}`}>
      <div className="flex items-center gap-2 px-5 py-3.5 border-b border-gray-100/80">
        {Icon && <Icon size={14} className="text-gray-400 shrink-0" />}
        <h2 className="text-[13px] font-semibold text-[#1d2327] flex-1 tracking-tight">{title}</h2>
        {action}
      </div>
      <div className="flex-1">{children}</div>
    </div>
  );
}

function StatCard({ label, value, icon: Icon, href }: {
  label: string; value: number; icon: any; href: string;
}) {
  return (
    <Link href={href} className="group block">
      <div className="bg-white border border-gray-100 rounded-xl p-4 hover:border-gray-300 transition-all duration-200">
        <div className="flex items-center justify-between mb-2">
          <Icon size={15} className="text-gray-400" />
          <ArrowRight size={12} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
        </div>
        <div className="text-xl font-bold text-[#1d2327] tabular-nums leading-none mb-1">
          {value}
        </div>
        <div className="text-[11px] text-gray-500 font-medium leading-tight">{label}</div>
      </div>
    </Link>
  );
}

function StatusBadge({ type }: { type: "published" | "draft" | "premium" }) {
  const map = {
    published: { icon: Globe, text: "Publié", className: "bg-emerald-50 text-emerald-700 border-emerald-100" },
    draft:     { icon: PenLine, text: "Brouillon", className: "bg-amber-50 text-amber-700 border-amber-100" },
    premium:   { icon: Crown, text: "Premium", className: "bg-yellow-50 text-yellow-700 border-yellow-100" },
  };
  const m = map[type];
  const Icon = m.icon;
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded border ${m.className}`}>
      <Icon size={9} /> {m.text}
    </span>
  );
}

function MiniChart({ data }: { data: { label: string; count: number; isToday: boolean }[] }) {
  const max = Math.max(...data.map(d => d.count), 1);
  return (
    <div className="px-5 py-5">
      <div className="flex items-end justify-between gap-3 h-28">
        {data.map((d, i) => (
          <div key={i} className="flex-1 flex flex-col items-center gap-2">
            <div className="w-full flex items-end justify-center h-20 relative">
              {/* Tooltip-like value on hover */}
              <div className={`w-full max-w-[22px] rounded-t-sm transition-all duration-500 ${d.isToday ? "bg-gray-700" : "bg-gray-200"}`}
                style={{ height: `${Math.max((d.count / max) * 100, 4)}%` }}
              />
            </div>
            <span className={`text-[10px] font-semibold ${d.isToday ? "text-gray-700" : "text-gray-400"}`}>
              {d.label}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-500">
        <span>Publications sur 7 jours</span>
        <span className="font-semibold text-gray-700">{data.reduce((s, d) => s + d.count, 0)} total</span>
      </div>
    </div>
  );
}

function ActionButton({ href, icon: Icon, label, variant = "primary" }: {
  href: string; icon: any; label: string; variant?: "primary" | "danger" | "ghost";
}) {
  const variants = {
    primary: "bg-[#1d2327] hover:bg-black text-white",
    danger:  "bg-[#F21F26] hover:bg-[#d63638] text-white",
    ghost:   "bg-white border border-gray-200 hover:border-gray-400 text-[#1d2327]",
  };
  return (
    <Link href={href} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-all ${variants[variant]}`}>
      <Icon size={13} /> {label}
    </Link>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

export default async function AdminDashboard() {
  const session = await requireSession();
  const token   = session.strapiToken;

  const now         = Date.now();
  const sevenDaysAgo = new Date(now - 7 * 24 * 60 * 60 * 1000).toISOString();

  // Récupérer tous les articles en une seule requête (CM), car l'API CM
  // ne supporte pas correctement les filtres publishedAt.
  const allArticlesRes = await listEntries(token, UID.article, {
    pageSize: 600,
    page: 1,
    sort: "updatedAt:desc",
    populate: ["author", "rubric"],
  }).catch(() => ({ results: [] as any[] }));

  const allArticles: any[] = allArticlesRes.results ?? [];
  const totalArticles = allArticles.length;

  // Compter par statut (JavaScript) — utiliser le champ status de Strapi CM
  let published = 0, drafts = 0, premium = 0;
  for (const a of allArticles) {
    const isPub = a.status === "published" || a.status === "modified" || !!a.publishedAt;
    if (isPub) {
      published++;
      if (a.isPremium) premium++;
    } else {
      drafts++;
    }
  }

  // Récupérer les autres compteurs (ne dépendent pas de publishedAt)
  const [
    editions, authors, comments, breakingCount, factChecks,
  ] = await Promise.all([
    fetchCount(token, UID.kiosqueEdition),
    fetchCount(token, UID.author),
    fetchCount(token, UID.comment, { "filters[isActive][$eq]": true }),
    fetchCount(token, UID.breakingNews),
    fetchCount(token, UID.factCheck),
  ]);

  // Activité récente : les 8 derniers articles triés par updatedAt desc
  const recent = [...allArticles]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 8);

  // Brouillons urgents : articles non publiés (status != published/modified) modifiés il y a plus de 7 jours
  const urgentDrafts = allArticles
    .filter((a) => !(a.status === "published" || a.status === "modified" || !!a.publishedAt) && a.updatedAt && a.updatedAt < sevenDaysAgo)
    .sort((a, b) => new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime())
    .slice(0, 8);

  // Chart days
  const chartDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (6 - i));
    return {
      label: FR_DAYS[d.getDay()].replace(".", "").charAt(0).toUpperCase() + FR_DAYS[d.getDay()].replace(".", "").slice(1),
      dateShort: `${d.getDate()}/${d.getMonth() + 1}`,
      dateKey: d.toISOString().split("T")[0],
      count: 0,
      isToday: i === 6,
    };
  });

  // Compter les articles mis à jour par jour sur les 7 derniers jours
  allArticles.forEach((a: any) => {
    if (!a.updatedAt) return;
    const d = new Date(a.updatedAt).toISOString().split("T")[0];
    const day = chartDays.find(cd => cd.dateKey === d);
    if (day) day.count++;
  });

  const glance = [
    { label: "Publiés",      value: published,     icon: Globe,         href: "/admin/articles?status=published" },
    { label: "Brouillons",   value: drafts,        icon: PenLine,       href: "/admin/articles?status=draft" },
    { label: "Premium",      value: premium,       icon: Star,          href: "/admin/articles?status=premium" },
    { label: "Commentaires", value: comments,      icon: MessageSquare, href: "/admin/commentaires" },
    { label: "Éditions PDF", value: editions,      icon: BookMarked,    href: "/admin/editions" },
    { label: "Auteurs",      value: authors,       icon: Users,         href: "/admin/auteurs" },
    { label: "Breaking",     value: breakingCount, icon: Zap,           href: "/admin/breaking-news" },
    { label: "Fact-checks",  value: factChecks,    icon: Newspaper,     href: "/admin/fact-checks" },
  ];

  const weekTotal = chartDays.reduce((s, d) => s + d.count, 0);

  return (
    <div className="flex-1 bg-[#F2F4F0] flex flex-col min-h-screen">

      {/* ── Welcome Header ───────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-10 pt-6 pb-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
                <User size={18} className="text-gray-400" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-[#1d2327] leading-tight">
                  Tableau de bord
                </h1>
                <p className="text-sm text-gray-500 mt-0.5">
                  {todayLabel()} · {" "}
                  <span className="text-gray-700 font-medium">{totalArticles}</span> articles ·{" "}
                  <span className="text-gray-700 font-medium">{published} publiés</span>
                  {drafts > 0 && <> · <span className="text-amber-600 font-medium">{drafts} brouillons</span></>}
                  {weekTotal > 0 && <> · <span className="text-gray-700 font-medium">{weekTotal} cette semaine</span></>}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <ActionButton href="/admin/articles/nouveau" icon={FileText} label="Nouvel article" variant="primary" />
              <ActionButton href="/admin/breaking-news/nouveau" icon={Zap} label="Breaking News" variant="danger" />
              <ActionButton href="/admin/editions/nouveau" icon={BookOpen} label="Édition" variant="ghost" />
              <ActionButton href="/admin/mediatheque" icon={Layers} label="Médiathèque" variant="ghost" />
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-6 lg:px-10 py-5 space-y-5 w-full">

        {/* ── Stats Row ──────────────────────────────────────────────── */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
          {glance.map((item) => (
            <StatCard key={item.label} {...item} />
          ))}
        </div>

        {/* ── Two-column layout ─────────────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5 items-start">

          {/* ── LEFT COLUMN ────────────────────────────────────────── */}
          <div className="space-y-5">

            {/* Activité récente */}
            <Postbox
              title="Activité récente"
              icon={Clock}
              action={<Link href="/admin/articles" className="text-[11px] font-medium text-gray-500 hover:text-[#1d2327] transition-colors flex items-center gap-0.5">Voir tout <ArrowRight size={11} /></Link>}
            >
              {recent.length === 0 ? (
                <div className="px-5 py-10 text-center">
                  <div className="w-12 h-12 bg-gray-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Clock size={20} className="text-gray-300" />
                  </div>
                  <p className="text-sm text-gray-500">Aucune activité récente</p>
                </div>
              ) : (
                <ul className="divide-y divide-gray-50">
                  {recent.map((a) => {
                    const isPublished = a.status === "published" || a.status === "modified" || !!a.publishedAt;
                    return (
                      <li key={a.documentId} className="flex items-center gap-3.5 px-5 py-3 hover:bg-gray-50/60 transition-colors group">
                        <div className="w-9 h-9 rounded-full bg-gray-100 shrink-0 flex items-center justify-center">
                          <User size={15} className="text-gray-400" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                            <StatusBadge type={isPublished ? "published" : "draft"} />
                            {a.isPremium && <StatusBadge type="premium" />}
                          </div>
                          <Link href={`/admin/articles/${a.documentId}/modifier`}
                            className="text-[13px] text-[#1d2327] hover:text-[#1d2327] font-medium block truncate leading-snug transition-colors">
                            {a.title}
                          </Link>
                          <p className="text-[11px] text-gray-500 mt-0.5">
                            {a.author?.name ?? "—"}{a.rubric?.title ? ` · ${a.rubric.title}` : ""} · {timeAgo(a.updatedAt)}
                          </p>
                        </div>
                        <Link href={`/admin/articles/${a.documentId}/modifier`}
                          className="opacity-0 group-hover:opacity-100 transition-opacity shrink-0">
                          <div className="w-7 h-7 rounded-lg border border-gray-200 hover:border-gray-400 text-gray-400 hover:text-gray-600 flex items-center justify-center transition-all">
                            <PenLine size={12} />
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Postbox>

            {/* Liens rapides */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { href: "/admin/articles", label: "Tous les articles", desc: "Gérer le contenu éditorial", icon: FileText },
                { href: "/admin/rubriques", label: "Rubriques", desc: "Organisation éditoriale", icon: BookMarked },
                { href: "/admin/auteurs", label: "Auteurs", desc: "Équipe rédactionnelle", icon: Users },
                { href: "/admin/commentaires", label: "Commentaires", desc: "Modération & réponses", icon: MessageSquare },
                { href: "/admin/publicites/reservations", label: "Réservations pub.", desc: "Gestion des espaces", icon: TrendingUp },
                { href: "/admin/mediatheque", label: "Médiathèque", desc: "Images et documents", icon: BookOpen },
              ].map((link) => (
                <Link key={link.href} href={link.href}
                  className="flex items-center gap-3.5 p-3.5 bg-white border border-gray-100 rounded-xl hover:border-gray-300 transition-all group">
                  <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center shrink-0">
                    <link.icon size={16} className="text-gray-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-[#1d2327] group-hover:text-[#1d2327] transition-colors">{link.label}</div>
                    <div className="text-[11px] text-gray-500">{link.desc}</div>
                  </div>
                  <ArrowRight size={14} className="text-gray-300 group-hover:text-gray-500 transition-all shrink-0" />
                </Link>
              ))}
            </div>

          </div>

          {/* ── RIGHT COLUMN ───────────────────────────────────────── */}
          <div className="space-y-5">

            {/* Quick Draft */}
            <QuickDraftWidget />

            {/* Mini Chart */}
            <Postbox title="Activité hebdomadaire" icon={BarChart3}>
              <MiniChart data={chartDays} />
            </Postbox>

            {/* Info cards - filled to avoid empty space */}
            <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100/80">
                <h2 className="text-[13px] font-semibold text-[#1d2327] tracking-tight">Vue d&apos;ensemble</h2>
              </div>
              <div className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
                      <Eye size={14} className="text-gray-400" />
                    </div>
                    <div>
                      <div className="text-[13px] font-medium text-[#1d2327]">Articles en ligne</div>
                      <div className="text-[11px] text-gray-500">Contenu accessible aux lecteurs</div>
                    </div>
                  </div>
                  <span className="text-lg font-bold text-[#1d2327] tabular-nums">{published}</span>
                </div>
                <div className="h-px bg-gray-100" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
                      <AlertTriangle size={14} className="text-gray-400" />
                    </div>
                    <div>
                      <div className="text-[13px] font-medium text-[#1d2327]">Brouillons en attente</div>
                      <div className="text-[11px] text-gray-500">Articles à finaliser</div>
                    </div>
                  </div>
                  <span className={`text-lg font-bold tabular-nums ${drafts > 0 ? "text-amber-600" : "text-[#1d2327]"}`}>{drafts}</span>
                </div>
                <div className="h-px bg-gray-100" />
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-gray-50 flex items-center justify-center">
                      <Star size={14} className="text-gray-400" />
                    </div>
                    <div>
                      <div className="text-[13px] font-medium text-[#1d2327]">Articles premium</div>
                      <div className="text-[11px] text-gray-500">Contenu réservé aux abonnés</div>
                    </div>
                  </div>
                  <span className="text-lg font-bold text-[#1d2327] tabular-nums">{premium}</span>
                </div>
              </div>
            </div>

          </div>
        </div>

        {/* ── Urgent drafts (full width, conditional) ───────────────── */}
        <UrgentDraftsWidget drafts={urgentDrafts} />

      </div>
    </div>
  );
}
