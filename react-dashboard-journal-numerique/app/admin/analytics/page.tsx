import { requireSession } from "@/lib/require-session";
import { listEntries, UID } from "@/lib/strapi";
import { authCatch } from "@/lib/auth-catch";
import { fetchSubscriberStats, fetchTopReadArticles } from "@/lib/abonnement-stats";
import Link from "next/link";
import {
  Eye, FileText, MessageSquare, Star, TrendingUp,
  Zap, Globe, PenLine, BarChart3, Crown, ArrowRight,
  Newspaper, Users, RefreshCw, BookOpen, Mail, Smartphone,
  CheckCircle, XCircle, Clock, UserPlus, Layers,
} from "lucide-react";

// ── Helpers ────────────────────────────────────────────────────────────────────

const FR_DAYS   = ["dim.", "lun.", "mar.", "mer.", "jeu.", "ven.", "sam."];
const FR_MONTHS = ["janv.","févr.","mars","avr.","mai","juin","juil.","août","sept.","oct.","nov.","déc."];

function formatDate(d: Date) {
  return `${d.getDate()} ${FR_MONTHS[d.getMonth()]}`;
}

async function fetchCount(token: string, uid: string, params: Record<string, unknown> = {}) {
  try {
    const res = await listEntries(token, uid, { pageSize: 1, page: 1, ...params });
    return res?.pagination?.total ?? 0;
  } catch { return 0; }
}

// ── Sub-components ────────────────────────────────────────────────────────────

function SectionCard({ title, icon: Icon, children, badge }: {
  title: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  children: React.ReactNode;
  badge?: React.ReactNode;
}) {
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-[0_1px_2px_rgba(0,0,0,.04)] overflow-hidden">
      <div className="flex items-center justify-between gap-2 px-5 py-3.5 border-b border-gray-100/80">
        <div className="flex items-center gap-2">
          <Icon size={14} className="text-gray-400 shrink-0" />
          <h2 className="text-[13px] font-semibold text-[#1d2327] tracking-tight">{title}</h2>
        </div>
        {badge}
      </div>
      <div>{children}</div>
    </div>
  );
}

function StatCard({ label, value, sub, icon: Icon, color = "gray", href }: {
  label: string; value: number | string; sub?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  color?: "green" | "red" | "blue" | "amber" | "gray" | "purple";
  href?: string;
}) {
  const colorMap = {
    green:  "text-[#0A8A43] bg-[#0A8A43]/8",
    red:    "text-[#F21F26] bg-[#F21F26]/8",
    blue:   "text-[#1FA9E1] bg-[#1FA9E1]/8",
    amber:  "text-amber-600 bg-amber-50",
    gray:   "text-gray-500 bg-gray-50",
    purple: "text-purple-600 bg-purple-50",
  };
  const inner = (
    <div className="bg-white border border-gray-100 rounded-xl p-4 hover:border-gray-300 transition-all h-full">
      <div className={`w-9 h-9 rounded-lg flex items-center justify-center mb-3 ${colorMap[color]}`}>
        <Icon size={16} />
      </div>
      <div className="text-2xl font-black text-[#1d2327] tabular-nums leading-none mb-1">
        {typeof value === "number" ? value.toLocaleString("fr-FR") : value}
      </div>
      <div className="text-[12px] font-medium text-gray-500">{label}</div>
      {sub && <div className="text-[11px] text-gray-400 mt-0.5">{sub}</div>}
    </div>
  );
  if (href) return <Link href={href} className="block">{inner}</Link>;
  return <div>{inner}</div>;
}

function PublicationBar({ label, date, count, max, isToday }: {
  label: string; date: string; count: number; max: number; isToday: boolean;
}) {
  const pct = max > 0 ? Math.max((count / max) * 100, count > 0 ? 4 : 0) : 0;
  return (
    <div className="flex flex-col items-center gap-1.5 flex-1">
      <span className={`text-[11px] font-bold tabular-nums ${count > 0 ? (isToday ? "text-[#0A8A43]" : "text-gray-700") : "text-gray-300"}`}>
        {count > 0 ? count : "·"}
      </span>
      <div className="w-full flex items-end h-20">
        <div
          className={`w-full rounded-t-sm transition-all ${isToday ? "bg-[#0A8A43]" : "bg-[#0A8A43]/30"}`}
          style={{ height: `${pct}%` }}
        />
      </div>
      <span className={`text-[10px] font-semibold ${isToday ? "text-[#0A8A43]" : "text-gray-400"}`}>{label}</span>
      <span className="text-[9px] text-gray-300">{date}</span>
    </div>
  );
}

function DataRow({ label, value, sub, icon: Icon, iconClass }: {
  label: string; value: number | string; sub?: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
  iconClass: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2.5">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${iconClass}`}>
          <Icon size={14} />
        </div>
        <div>
          <div className="text-[13px] font-medium text-[#1d2327]">{label}</div>
          {sub && <div className="text-[11px] text-gray-500">{sub}</div>}
        </div>
      </div>
      <span className="text-lg font-bold tabular-nums text-[#1d2327]">
        {typeof value === "number" ? value.toLocaleString("fr-FR") : value}
      </span>
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function AnalyticsPage() {
  const session = await requireSession();
  const token   = session.strapiToken;

  const now         = Date.now();
  const thirtyAgo   = new Date(now - 30 * 86400000).toISOString();

  // ── Fetch all data in parallel ────────────────────────────────────────────
  // Note: Strapi CM API ne supporte pas les filtres publishedAt — on compte côté JS
  const [
    allArticlesRes,
    comments, commentsPending,
    breaking, factChecks, authors,
    newsletterTotal, newsletterConfirmed, newsletterActive,
    newsletterFooter, newsletterPage, newsletterBanner,
    kiosqueTotal, kiosqueThisMonth,
    last30Published,
    subscriberStats,
    topReadArticles,
  ] = await Promise.all([
    // ── Tous les articles (pour compter published/draft/premium côté JS) ──
    listEntries(token, UID.article, {
      pageSize: 600, page: 1, sort: "updatedAt:desc",
    }).catch(authCatch({ results: [] })),
    // ── Commentaires (format flat pour Strapi v5) ──
    fetchCount(token, UID.comment, { "filters[isActive][$eq]": true }),
    fetchCount(token, UID.comment, { "filters[isActive][$eq]": false }),
    fetchCount(token, UID.breakingNews),
    fetchCount(token, UID.factCheck),
    fetchCount(token, UID.author),
    // ── Newsletter ──
    fetchCount(token, UID.newsletterSubscriber),
    fetchCount(token, UID.newsletterSubscriber, { "filters[isConfirmed][$eq]": true }),
    fetchCount(token, UID.newsletterSubscriber, { "filters[isActive][$eq]": true }),
    fetchCount(token, UID.newsletterSubscriber, { "filters[source][$eq]": "footer" }),
    fetchCount(token, UID.newsletterSubscriber, { "filters[source][$eq]": "page" }),
    fetchCount(token, UID.newsletterSubscriber, { "filters[source][$eq]": "banner" }),
    // ── Kiosque ──
    fetchCount(token, UID.kiosqueEdition),
    fetchCount(token, UID.kiosqueEdition, { "filters[createdAt][$gte]": thirtyAgo }),
    // ── Chart 30j ──
    listEntries(token, UID.article, {
      pageSize: 600, sort: "updatedAt:desc",
    }).catch(authCatch({ results: [] })),
    // ── Abonnés (strapi-abonnement-numerique) ──
    fetchSubscriberStats(),
    fetchTopReadArticles(10, 30),
  ]);

  // ── Comptage articles côté JS (même logique que la Home) ─────────────────
  const allArticles: any[] = allArticlesRes?.results ?? [];
  const total = allArticles.length;
  let published = 0, draft = 0, premium = 0, free = 0;
  for (const a of allArticles) {
    const isPub = a.status === "published" || a.status === "modified" || !!a.publishedAt;
    if (isPub) {
      published++;
      if (a.isPremium) premium++; else free++;
    } else {
      draft++;
    }
  }

  // ── Chart: 30 jours (filtré en JS depuis allArticles) ────────────────────
  const days30 = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(now);
    d.setDate(d.getDate() - (29 - i));
    return {
      label: FR_DAYS[d.getDay()].replace(".", ""),
      date: formatDate(d),
      dateKey: d.toISOString().split("T")[0],
      count: 0,
      isToday: i === 29,
    };
  });

  const publishedArticles = allArticles.filter((a: any) =>
    a.status === "published" || a.status === "modified" || !!a.publishedAt
  );
  publishedArticles.forEach((a: any) => {
    const dateKey = (a.publishedAt ?? a.updatedAt ?? "").split("T")[0];
    const slot = days30.find((d) => d.dateKey === dateKey);
    if (slot) slot.count++;
  });
  const maxCount = Math.max(...days30.map((d) => d.count), 1);

  const sevenAgoStr = new Date(now - 7 * 86400000).toISOString();
  const last7Published = publishedArticles.filter((a: any) =>
    (a.publishedAt ?? a.updatedAt ?? "") >= sevenAgoStr
  ).length;

  // Top articles : priorité aux articles lus (reading history) sinon liste des publiés
  const topArticlesList: any[] = publishedArticles.slice(0, 10);
  const hasReadingData = topReadArticles.length > 0;

  const newsletterInactif = newsletterTotal - newsletterActive;
  const newsletterNonConfirme = newsletterTotal - newsletterConfirmed;

  return (
    <div className="flex-1 bg-[#F2F4F0] flex flex-col min-h-screen">

      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-[1400px] mx-auto px-6 lg:px-10 pt-6 pb-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-gray-50 flex items-center justify-center">
                <BarChart3 size={17} className="text-gray-400" />
              </div>
              <div>
                <h1 className="text-lg font-semibold text-[#1d2327]">Analytics éditorial</h1>
                <p className="text-sm text-gray-500">Données en temps réel — contenu, abonnés, lecture</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-gray-400">
              <RefreshCw size={11} />
              Mis à jour maintenant
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[1400px] mx-auto px-6 lg:px-10 py-6 space-y-6 w-full">

        {/* ── KPIs éditoriaux ─────────────────────────────────────────────── */}
        <div>
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">Contenu éditorial</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatCard label="Publiés"         value={published}  icon={Globe}         color="green" href="/admin/articles?status=published" />
            <StatCard label="Brouillons"      value={draft}      icon={PenLine}       color="amber" href="/admin/articles?status=draft" />
            <StatCard label="Premium"         value={premium}    icon={Crown}         color="amber" href="/admin/articles?status=premium" />
            <StatCard label="Commentaires"    value={comments}   icon={MessageSquare} color="blue"  href="/admin/commentaires" sub={commentsPending > 0 ? `${commentsPending} en attente` : "Tous approuvés"} />
            <StatCard label="Breaking news"   value={breaking}   icon={Zap}           color="red"   href="/admin/actualite-chaude/breaking-news" />
            <StatCard label="Auteurs actifs"  value={authors}    icon={Users}         color="gray"  href="/admin/auteurs" />
          </div>
        </div>

        {/* ── KPIs abonnés ────────────────────────────────────────────────── */}
        <div>
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">Abonnés numériques</p>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <StatCard label="Total abonnés"    value={subscriberStats.total}        icon={Users}      color="blue"   href="/admin/abonnes" />
            <StatCard label="Actifs"           value={subscriberStats.actif}        icon={CheckCircle} color="green" href="/admin/abonnes?status=actif" sub={subscriberStats.total > 0 ? `${Math.round((subscriberStats.actif / subscriberStats.total) * 100)}%` : undefined} />
            <StatCard label="Expirés"          value={subscriberStats.expire}       icon={XCircle}    color="red"    href="/admin/abonnes?status=expire" />
            <StatCard label="Suspendus"        value={subscriberStats.suspendu}     icon={Clock}      color="amber"  href="/admin/abonnes?status=suspendu" />
            <StatCard label="Nouveaux ce mois" value={subscriberStats.newThisMonth} icon={UserPlus}   color="purple" />
            <StatCard label="Appareils liés"   value={subscriberStats.devices}      icon={Smartphone} color="gray" />
          </div>
        </div>

        {/* ── Chart publications 30j ──────────────────────────────────────── */}
        <SectionCard
          title={`Publications — 30 derniers jours (${last7Published} cette semaine, ${publishedArticles.length} total)`}
          icon={TrendingUp}
        >
          <div className="px-5 pt-5 pb-4">
            <div className="flex items-end justify-between gap-0.5 overflow-x-auto">
              {days30.map((d, i) => (
                <PublicationBar key={i} label={d.label} date={d.date} count={d.count} max={maxCount} isToday={d.isToday} />
              ))}
            </div>
          </div>
        </SectionCard>

        {/* ── Ligne du bas ────────────────────────────────────────────────── */}
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">

          {/* Articles les plus lus (reading history abonnés) */}
          <SectionCard
            title={hasReadingData ? "Top 10 articles lus — 30 derniers jours (abonnés)" : "Top 10 articles les plus commentés"}
            icon={Eye}
            badge={
              hasReadingData
                ? <span className="text-[10px] font-semibold text-[#0A8A43] bg-[#0A8A43]/10 px-2 py-0.5 rounded-full">Données réelles</span>
                : <span className="text-[10px] text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">Par commentaires</span>
            }
          >
            {hasReadingData ? (
              <div>
                {topReadArticles.map((a, i) => (
                  <div key={a.articleSlug} className="flex items-center gap-4 px-5 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors">
                    <span className="text-xl font-black text-gray-200 w-7 text-right shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium text-[#1d2327] truncate leading-snug">
                        {a.articleTitle}
                      </div>
                      <div className="text-[10px] text-gray-400 font-mono truncate mt-0.5">{a.articleSlug}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="flex items-center gap-1 text-[13px] font-bold text-[#1d2327] tabular-nums">
                        <BookOpen size={12} className="text-gray-300" />
                        {a.reads.toLocaleString("fr-FR")}
                      </div>
                      <div className="text-[10px] text-gray-400">lectures</div>
                    </div>
                  </div>
                ))}
                <div className="px-5 py-3 border-t border-gray-100 text-[11px] text-gray-400">
                  Total lectures top 10 : <span className="font-semibold text-gray-600">{topReadArticles.reduce((s, a) => s + a.reads, 0).toLocaleString("fr-FR")}</span>
                </div>
              </div>
            ) : topArticlesList.length === 0 ? (
              <div className="px-5 py-10 text-center text-sm text-gray-400">
                Aucune donnée de lecture disponible
              </div>
            ) : (
              <div>
                {topArticlesList.map((a: any, i: number) => (
                  <div key={a.documentId} className="flex items-center gap-4 px-5 py-3 border-b border-gray-50 last:border-0 hover:bg-gray-50/60 transition-colors group">
                    <span className="text-xl font-black text-gray-200 w-7 text-right shrink-0">{i + 1}</span>
                    <div className="flex-1 min-w-0">
                      <Link href={`/admin/articles/${a.documentId}/modifier`}
                        className="text-[13px] font-medium text-[#1d2327] hover:text-[#0A8A43] transition-colors block truncate leading-snug">
                        {a.title ?? "Sans titre"}
                      </Link>
                      <div className="flex items-center gap-2 mt-0.5">
                        {a.isPremium && (
                          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-amber-600 bg-amber-50 border border-amber-100 px-1 rounded">
                            <Crown size={8} /> PREMIUM
                          </span>
                        )}
                        {a.rubric?.title && <span className="text-[10px] text-gray-400">{a.rubric.title}</span>}
                      </div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="flex items-center gap-1 text-[13px] font-bold text-[#1d2327] tabular-nums">
                        <MessageSquare size={12} className="text-gray-300" />
                        {(a.commentCount ?? a.views ?? 0).toLocaleString("fr-FR")}
                      </div>
                      <div className="text-[10px] text-gray-400">commentaires</div>
                    </div>
                    <Link href={`/admin/articles/${a.documentId}/modifier`} className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <div className="w-7 h-7 rounded-lg border border-gray-200 hover:border-gray-400 flex items-center justify-center text-gray-400">
                        <ArrowRight size={12} />
                      </div>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </SectionCard>

          {/* Colonne droite */}
          <div className="space-y-4">

            {/* Newsletter */}
            <SectionCard title="Newsletter" icon={Mail}>
              <div className="p-5 space-y-4">
                <div className="grid grid-cols-3 gap-3 text-center">
                  <div>
                    <div className="text-xl font-black text-[#1d2327] tabular-nums">{newsletterTotal.toLocaleString("fr-FR")}</div>
                    <div className="text-[10px] text-gray-500 mt-0.5">Total</div>
                  </div>
                  <div>
                    <div className="text-xl font-black text-[#0A8A43] tabular-nums">{newsletterActive.toLocaleString("fr-FR")}</div>
                    <div className="text-[10px] text-gray-500 mt-0.5">Actifs</div>
                  </div>
                  <div>
                    <div className="text-xl font-black text-amber-600 tabular-nums">{newsletterConfirmed.toLocaleString("fr-FR")}</div>
                    <div className="text-[10px] text-gray-500 mt-0.5">Confirmés</div>
                  </div>
                </div>

                <div className="h-px bg-gray-100" />

                {/* Barre confirmation */}
                <div>
                  <div className="flex justify-between text-[11px] mb-1.5">
                    <span className="text-gray-600 font-medium">Taux de confirmation</span>
                    <span className="text-gray-400">{newsletterTotal > 0 ? Math.round((newsletterConfirmed / newsletterTotal) * 100) : 0}%</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#0A8A43] rounded-full" style={{ width: newsletterTotal > 0 ? `${(newsletterConfirmed / newsletterTotal) * 100}%` : "0%" }} />
                  </div>
                </div>

                {/* Sources */}
                <div className="h-px bg-gray-100" />
                <div className="space-y-2">
                  <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Sources</p>
                  {[
                    { label: "Pied de page", value: newsletterFooter },
                    { label: "Page dédiée", value: newsletterPage },
                    { label: "Bannière", value: newsletterBanner },
                    { label: "Autre / non défini", value: Math.max(0, newsletterTotal - newsletterFooter - newsletterPage - newsletterBanner) },
                  ].map(({ label, value }) => (
                    <div key={label} className="flex items-center justify-between text-[12px]">
                      <span className="text-gray-600">{label}</span>
                      <span className="font-semibold text-[#1d2327] tabular-nums">{value.toLocaleString("fr-FR")}</span>
                    </div>
                  ))}
                </div>
              </div>
            </SectionCard>

            {/* Répartition contenu */}
            <SectionCard title="Contenu & Kiosque" icon={FileText}>
              <div className="p-5 space-y-4">
                {/* Premium vs Gratuit */}
                <div>
                  <div className="flex justify-between text-[12px] mb-1.5">
                    <span className="text-gray-600 font-medium">Premium vs Gratuit</span>
                    <span className="text-gray-400">{published} publiés</span>
                  </div>
                  <div className="h-2 bg-gray-100 rounded-full overflow-hidden flex">
                    <div className="h-full bg-amber-400 rounded-l-full" style={{ width: published > 0 ? `${(premium / published) * 100}%` : "0%" }} />
                    <div className="h-full bg-[#0A8A43] flex-1" />
                  </div>
                  <div className="flex justify-between text-[11px] mt-1.5">
                    <span className="flex items-center gap-1"><span className="w-2 h-2 bg-amber-400 rounded-sm inline-block" />{premium} premium ({published > 0 ? Math.round((premium / published) * 100) : 0}%)</span>
                    <span className="flex items-center gap-1"><span className="w-2 h-2 bg-[#0A8A43] rounded-sm inline-block" />{free} gratuits</span>
                  </div>
                </div>

                <div className="h-px bg-gray-100" />

                <DataRow label="Éditions kiosque" value={kiosqueTotal} sub={`${kiosqueThisMonth} ce mois`} icon={Layers} iconClass="bg-gray-50 text-gray-500" />
                <div className="h-px bg-gray-100" />
                <DataRow label="Fact-checks" value={factChecks} sub="Articles vérifiés publiés" icon={Newspaper} iconClass="bg-gray-50 text-gray-500" />
                <div className="h-px bg-gray-100" />
                <DataRow label="Total en base" value={total} sub={`${draft} brouillons, ${published} publiés`} icon={FileText} iconClass="bg-gray-50 text-gray-500" />
              </div>
            </SectionCard>

            {/* Actions rapides */}
            <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-gray-100/80">
                <h2 className="text-[13px] font-semibold text-[#1d2327] tracking-tight">Actions rapides</h2>
              </div>
              <div className="divide-y divide-gray-50">
                {[
                  { href: "/admin/commentaires", label: "Modérer les commentaires", count: commentsPending },
                  { href: "/admin/articles?status=draft", label: "Finaliser les brouillons", count: draft },
                  { href: "/admin/abonnes?status=expire", label: "Abonnés expirés", count: subscriberStats.expire },
                ].filter((l) => l.count > 0).map((l) => (
                  <Link key={l.href} href={l.href}
                    className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors group">
                    <span className="text-[13px] text-[#1d2327]">{l.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-bold text-[#F21F26] bg-red-50 border border-red-100 px-2 py-0.5 rounded-full">{l.count}</span>
                      <ArrowRight size={12} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                    </div>
                  </Link>
                ))}
                <Link href="/admin/articles/nouveau"
                  className="flex items-center justify-between px-5 py-3 hover:bg-gray-50 transition-colors group">
                  <span className="text-[13px] text-[#1d2327]">Nouvel article</span>
                  <ArrowRight size={12} className="text-gray-300 group-hover:text-gray-500 transition-colors" />
                </Link>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
