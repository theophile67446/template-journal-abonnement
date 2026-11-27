/**
 * CT-DOC-SPONSOR-001 §M8.3 — Rapport PDF campagne
 * GET /api/sponsored/exports/campaign/[id]/pdf?from=YYYY-MM-DD&to=YYYY-MM-DD
 *
 * Retourne un document HTML optimisé @media print.
 * Le navigateur l'imprime en PDF via window.print() déclenché automatiquement.
 * Pas de dépendance externe — compatible toute taille (< 5 Mo pour 365j).
 *
 * Structure :
 *   1. En-tête Cameroon Tribune
 *   2. Bloc annonceur (nom, montant HT, devise, réf. contrat)
 *   3. Bloc campagne (article, période, modèle, forfait, boostDays)
 *   4. Tableau stats agrégées par semaine
 *   5. Top 3 sources de trafic
 *   6. Pied de page confidentialité
 */

import { NextRequest, NextResponse } from "next/server";
import { getValidSession, sessionExpiredResponse } from "@/lib/auth-session";
import { SPONSORED_EXPORT_MAX_ROWS } from "@/lib/sponsoredFlags";

const STRAPI = process.env.STRAPI_URL ?? "http://localhost:1337";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function sg(token: string, path: string) {
  return fetch(`${STRAPI}${path}`, {
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    cache: "no-store",
  });
}

function daysAgo(n: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}

function todayUTC() {
  return new Date().toISOString().slice(0, 10);
}

function fmtDate(iso?: string | null) {
  if (!iso) return "-";
  return new Date(iso).toLocaleDateString("fr-FR", {
    day: "2-digit", month: "long", year: "numeric",
  });
}

function fmtXAF(n: number) {
  return n.toLocaleString("fr-FR") + " XAF HT";
}

function isoWeek(dateStr: string): string {
  const d = new Date(dateStr);
  const jan4 = new Date(d.getFullYear(), 0, 4);
  const startOfWeek1 = new Date(jan4);
  startOfWeek1.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7));
  const diff = d.getTime() - startOfWeek1.getTime();
  const week = Math.floor(diff / (7 * 86400000)) + 1;
  return `S${String(week).padStart(2, "0")} ${d.getFullYear()}`;
}

function esc(s: unknown): string {
  if (s == null) return "";
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

const MODEL_LABELS: Record<string, string> = {
  evergreen:       "Evergreen (permanent)",
  featured_window: "À la une (fenêtre)",
  auto_archive:    "Auto-archivage",
  full_unpublish:  "Dépublication totale",
};

const STATUS_LABELS: Record<string, string> = {
  draft:       "Brouillon",
  scheduled:   "Planifiée",
  active:      "Active",
  boost_ended: "Boost expiré",
  completed:   "Terminée",
  cancelled:   "Annulée",
};

// ---------------------------------------------------------------------------
// Agréger les dailies par semaine ISO
// ---------------------------------------------------------------------------

interface Daily {
  date: string;
  pageViews: number;
  outboundClicks: number;
  ctr: number;
  conversionCount: number;
  uniqueSessions: number;
  topReferrers: { referrer?: string; count?: number }[] | null;
}

interface WeekRow {
  week: string;
  pageViews: number;
  outboundClicks: number;
  avgCTR: number;
  conversions: number;
}

function aggregateByWeek(dailies: Daily[]): WeekRow[] {
  const map: Record<string, { pv: number; cl: number; conv: number; days: number }> = {};
  for (const d of dailies) {
    const w = isoWeek(d.date);
    if (!map[w]) map[w] = { pv: 0, cl: 0, conv: 0, days: 0 };
    map[w].pv   += d.pageViews;
    map[w].cl   += d.outboundClicks;
    map[w].conv += d.conversionCount;
    map[w].days += 1;
  }
  return Object.entries(map).map(([week, v]) => ({
    week,
    pageViews:     v.pv,
    outboundClicks: v.cl,
    avgCTR:        v.pv > 0 ? Math.round((v.cl / v.pv) * 10000) / 100 : 0,
    conversions:   v.conv,
  }));
}

function topReferrers(dailies: Daily[], n = 3): { referrer: string; count: number }[] {
  const map: Record<string, number> = {};
  for (const d of dailies) {
    if (!Array.isArray(d.topReferrers)) continue;
    for (const r of d.topReferrers) {
      if (r?.referrer) map[r.referrer] = (map[r.referrer] ?? 0) + (r.count ?? 1);
    }
  }
  return Object.entries(map)
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([referrer, count]) => ({ referrer, count }));
}

// ---------------------------------------------------------------------------
// Template HTML
// ---------------------------------------------------------------------------

function buildHtml(data: {
  generatedAt: string;
  generatedBy: string;
  campaign: {
    documentId: string;
    status: string;
    sponsorshipModel: string;
    startAt?: string | null;
    endAt?: string | null;
    boostDays?: number | null;
    priceAmount?: number | null;
    priceCurrency?: string;
    contractRef?: string | null;
    contractReference?: string | null;
  };
  article: { title?: string; slug?: string } | null;
  advertiser: { name?: string; company_name?: string; email?: string; contact_email?: string } | null;
  adPackage: { name?: string } | null;
  period: { from: string; to: string };
  totalPV: number;
  totalCl: number;
  avgCTR: number;
  totalConv: number;
  weeks: WeekRow[];
  top3: { referrer: string; count: number }[];
}): string {
  const {
    generatedAt, generatedBy,
    campaign, article, advertiser, adPackage,
    period, totalPV, totalCl, avgCTR, totalConv,
    weeks, top3,
  } = data;

  const weekRows = weeks.map((w, i) => `
    <tr class="${i % 2 === 0 ? "row-even" : ""}">
      <td>${esc(w.week)}</td>
      <td class="num">${w.pageViews.toLocaleString("fr-FR")}</td>
      <td class="num">${w.outboundClicks}</td>
      <td class="num ctr">${w.avgCTR.toFixed(2)} %</td>
      <td class="num">${w.conversions}</td>
    </tr>`).join("");

  const refRows = top3.length
    ? top3.map((r, i) => `
    <tr>
      <td class="rank">${i + 1}</td>
      <td class="mono">${esc(r.referrer)}</td>
      <td class="num">${r.count} visites</td>
    </tr>`).join("")
    : `<tr><td colspan="3" style="color:#999;text-align:center;padding:12px">Aucune source enregistrée</td></tr>`;

  const priceBlock = (campaign.priceAmount ?? 0) > 0
    ? `<span class="amount">${fmtXAF(campaign.priceAmount!)}</span>`
    : `<span class="muted">Non renseigné</span>`;

  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Rapport campagne – ${esc(article?.title ?? campaign.documentId)}</title>
<style>
  /* ── Reset & base ── */
  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
  body {
    font-family: "Helvetica Neue", Helvetica, Arial, sans-serif;
    font-size: 12px;
    color: #1D2939;
    background: #fff;
    padding: 0;
    -webkit-print-color-adjust: exact;
    print-color-adjust: exact;
  }

  /* ── Layout ── */
  .page { padding: 32px 40px; max-width: 860px; margin: 0 auto; }

  /* ── En-tête ── */
  .header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-bottom: 16px;
    border-bottom: 3px solid #006B3F;
    margin-bottom: 24px;
  }
  .brand { display: flex; align-items: center; gap: 12px; }
  .brand-logo {
    width: 44px; height: 44px;
    background: #006B3F;
    border-radius: 6px;
    display: flex; align-items: center; justify-content: center;
    color: #fff; font-size: 18px; font-weight: 900; letter-spacing: -1px;
    flex-shrink: 0;
  }
  .brand-name { font-size: 18px; font-weight: 800; color: #006B3F; line-height: 1.1; }
  .brand-sub  { font-size: 10px; color: #667085; letter-spacing: .5px; text-transform: uppercase; }
  .header-meta { text-align: right; color: #667085; font-size: 10px; line-height: 1.6; }
  .badge-doc {
    display: inline-block;
    background: #006B3F; color: #fff;
    font-size: 9px; font-weight: 700; letter-spacing: .8px;
    padding: 2px 8px; border-radius: 20px; text-transform: uppercase;
    margin-bottom: 4px;
  }

  /* ── Titre rapport ── */
  .report-title {
    font-size: 17px; font-weight: 800; color: #1D2939;
    margin-bottom: 4px; line-height: 1.3;
  }
  .report-period {
    font-size: 11px; color: #667085; margin-bottom: 20px;
  }

  /* ── Grille blocs ── */
  .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 20px; }
  .block {
    border: 1px solid #E4E7EC;
    border-radius: 8px;
    padding: 14px 16px;
  }
  .block-title {
    font-size: 9px; font-weight: 700; color: #006B3F;
    letter-spacing: 1px; text-transform: uppercase;
    margin-bottom: 10px; padding-bottom: 6px;
    border-bottom: 1px solid #E4E7EC;
  }
  .info-row { display: flex; justify-content: space-between; padding: 3px 0; font-size: 11px; }
  .info-label { color: #667085; }
  .info-value { font-weight: 600; color: #1D2939; text-align: right; max-width: 60%; }
  .amount { color: #006B3F; font-weight: 700; font-size: 13px; }
  .muted  { color: #9ca3af; font-weight: 400; font-style: italic; }
  .status-badge {
    display: inline-block;
    background: #D1FAE5; color: #065F46;
    font-size: 9px; font-weight: 700; letter-spacing: .5px;
    padding: 1px 6px; border-radius: 20px; text-transform: uppercase;
  }

  /* ── KPI totaux ── */
  .kpi-row {
    display: grid; grid-template-columns: repeat(4, 1fr);
    gap: 12px; margin-bottom: 20px;
  }
  .kpi {
    border: 1px solid #E4E7EC; border-radius: 8px;
    padding: 12px 14px; text-align: center;
  }
  .kpi-label { font-size: 9px; color: #667085; letter-spacing: .5px; text-transform: uppercase; margin-bottom: 4px; }
  .kpi-value { font-size: 20px; font-weight: 800; color: #006B3F; }

  /* ── Section titre ── */
  .section-title {
    font-size: 11px; font-weight: 700; color: #1D2939;
    letter-spacing: .5px; text-transform: uppercase;
    margin-bottom: 10px; padding-bottom: 6px;
    border-bottom: 2px solid #006B3F;
  }
  .section { margin-bottom: 20px; }

  /* ── Tableau ── */
  table { width: 100%; border-collapse: collapse; font-size: 11px; }
  th {
    background: #006B3F; color: #fff;
    padding: 7px 10px; text-align: left;
    font-size: 9px; letter-spacing: .6px; text-transform: uppercase;
    font-weight: 700;
  }
  th.num, td.num { text-align: right; }
  td { padding: 6px 10px; border-bottom: 1px solid #F3F4F6; }
  .row-even td { background: #F9FAFB; }
  .ctr  { color: #006B3F; font-weight: 600; }
  .rank { width: 24px; font-weight: 700; color: #667085; }
  .mono { font-family: "Courier New", monospace; font-size: 10px; color: #374151; }

  /* ── Pied de page ── */
  .footer {
    margin-top: 28px; padding-top: 14px;
    border-top: 1px solid #E4E7EC;
    display: flex; justify-content: space-between; align-items: flex-end;
    gap: 16px; font-size: 9px; color: #9ca3af;
  }
  .confidential {
    background: #FEF3C7; color: #92400E;
    font-size: 9px; font-weight: 700; letter-spacing: .5px; text-transform: uppercase;
    padding: 3px 10px; border-radius: 20px; white-space: nowrap;
  }

  /* ── Impression ── */
  @media print {
    @page { size: A4; margin: 15mm 20mm 15mm 20mm; }
    body  { padding: 0; }
    .page { padding: 0; max-width: none; }
    .no-print { display: none !important; }
  }
  @media screen {
    body { background: #F3F4F6; }
    .page {
      background: #fff;
      box-shadow: 0 4px 24px rgba(0,0,0,.10);
      margin: 24px auto 48px;
      border-radius: 4px;
    }
    .print-btn {
      position: fixed; top: 16px; right: 16px;
      background: #006B3F; color: #fff;
      font-size: 13px; font-weight: 700;
      padding: 10px 20px; border-radius: 8px;
      cursor: pointer; border: none;
      box-shadow: 0 2px 8px rgba(0,0,0,.18);
      z-index: 100;
    }
    .print-btn:hover { background: #005a34; }
  }
</style>
</head>
<body>
<button class="print-btn no-print" onclick="window.print()">⬇ Imprimer / PDF</button>

<div class="page">

  <!-- ── 1. En-tête ── -->
  <div class="header">
    <div class="brand">
      <div class="brand-logo">CT</div>
      <div>
        <div class="brand-name">Cameroon Tribune</div>
        <div class="brand-sub">Rapport de campagne sponsorisée</div>
      </div>
    </div>
    <div class="header-meta">
      <div class="badge-doc">Confidentiel</div><br>
      Généré le ${esc(fmtDate(generatedAt))}<br>
      Par : ${esc(generatedBy)}<br>
      Réf. campagne : <strong>${esc(campaign.documentId.slice(0, 12))}…</strong>
    </div>
  </div>

  <!-- ── Titre ── -->
  <div class="report-title">${esc(article?.title ?? "Article non renseigné")}</div>
  <div class="report-period">
    Période analysée : ${esc(fmtDate(period.from))} → ${esc(fmtDate(period.to))} ·
    Statut : <span class="status-badge">${esc(STATUS_LABELS[campaign.status] ?? campaign.status)}</span>
  </div>

  <!-- ── 2+3. Blocs annonceur & campagne ── -->
  <div class="grid-2">
    <div class="block">
      <div class="block-title">Annonceur</div>
      <div class="info-row">
        <span class="info-label">Nom</span>
        <span class="info-value">${esc(advertiser?.company_name ?? advertiser?.name ?? "-")}</span>
      </div>
      ${advertiser?.email ? `
      <div class="info-row">
        <span class="info-label">Email</span>
        <span class="info-value" style="font-size:10px">${esc(advertiser.contact_email ?? advertiser.email ?? "")}</span>
      </div>` : ""}
      <div class="info-row">
        <span class="info-label">Montant HT</span>
        <span class="info-value">${priceBlock}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Devise</span>
        <span class="info-value">${esc(campaign.priceCurrency ?? "XAF")}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Réf. contrat</span>
        <span class="info-value">${campaign.contractReference ? esc(campaign.contractReference) : campaign.contractRef ? esc(campaign.contractRef) : `<span class="muted">—</span>`}</span>
      </div>
    </div>

    <div class="block">
      <div class="block-title">Campagne</div>
      <div class="info-row">
        <span class="info-label">Modèle</span>
        <span class="info-value">${esc(MODEL_LABELS[campaign.sponsorshipModel] ?? campaign.sponsorshipModel)}</span>
      </div>
      ${adPackage?.name ? `
      <div class="info-row">
        <span class="info-label">Forfait</span>
        <span class="info-value">${esc(adPackage.name)}</span>
      </div>` : ""}
      ${(campaign.boostDays ?? 0) > 0 ? `
      <div class="info-row">
        <span class="info-label">Boost</span>
        <span class="info-value">${campaign.boostDays} jours</span>
      </div>` : ""}
      <div class="info-row">
        <span class="info-label">Début</span>
        <span class="info-value">${esc(fmtDate(campaign.startAt))}</span>
      </div>
      <div class="info-row">
        <span class="info-label">Fin</span>
        <span class="info-value">${campaign.sponsorshipModel === "evergreen" ? "∞ permanent" : esc(fmtDate(campaign.endAt))}</span>
      </div>
    </div>
  </div>

  <!-- ── KPI globaux ── -->
  <div class="kpi-row">
    <div class="kpi">
      <div class="kpi-label">Vues totales</div>
      <div class="kpi-value">${totalPV.toLocaleString("fr-FR")}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Clics sortants</div>
      <div class="kpi-value">${totalCl.toLocaleString("fr-FR")}</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">CTR moyen</div>
      <div class="kpi-value">${avgCTR.toFixed(2)} %</div>
    </div>
    <div class="kpi">
      <div class="kpi-label">Conversions</div>
      <div class="kpi-value">${totalConv.toLocaleString("fr-FR")}</div>
    </div>
  </div>

  <!-- ── 5. Tableau stats par semaine ── -->
  <div class="section">
    <div class="section-title">Évolution hebdomadaire</div>
    ${weeks.length === 0
      ? `<p style="color:#9ca3af;text-align:center;padding:16px">Aucune donnée sur la période sélectionnée.</p>`
      : `<table>
      <thead>
        <tr>
          <th>Semaine</th>
          <th class="num">Vues</th>
          <th class="num">Clics</th>
          <th class="num">CTR</th>
          <th class="num">Conversions</th>
        </tr>
      </thead>
      <tbody>
        ${weekRows}
      </tbody>
    </table>`}
  </div>

  <!-- ── 6. Top 3 sources ── -->
  <div class="section">
    <div class="section-title">Top 3 sources de trafic</div>
    <table>
      <thead>
        <tr>
          <th style="width:32px">#</th>
          <th>Source / Référent</th>
          <th class="num">Visites</th>
        </tr>
      </thead>
      <tbody>
        ${refRows}
      </tbody>
    </table>
  </div>

  <!-- ── 7. Pied de page ── -->
  <div class="footer">
    <div>
      Rapport généré le <strong>${esc(generatedAt)}</strong> ·
      Cameroon Tribune – Direction commerciale<br>
      Données couvrant la période du ${esc(fmtDate(period.from))} au ${esc(fmtDate(period.to))}
    </div>
    <div class="confidential">🔒 Données confidentielles – usage interne annonceur</div>
  </div>

</div>

<script>
  // Auto-print si paramètre autoprint=1 dans l'URL
  if (new URLSearchParams(location.search).get("autoprint") === "1") {
    window.addEventListener("load", () => setTimeout(() => window.print(), 600));
  }
</script>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Route handler
// ---------------------------------------------------------------------------

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await getValidSession();
  if (!session) return sessionExpiredResponse();

  const { id } = await params;
  const { searchParams } = new URL(req.url);
  const from = searchParams.get("from") ?? daysAgo(30);
  const to   = searchParams.get("to")   ?? todayUTC();

  // Campagne complète
  const campQs = new URLSearchParams({
    "filters[documentId][$eq]": id,
    "populate[article][fields][0]": "title",
    "populate[article][fields][1]": "slug",
    "populate[advertiser][fields][0]": "company_name",
    "populate[advertiser][fields][1]": "contact_email",
    "populate[adPackage][fields][0]": "name",
    "fields[0]": "status",
    "fields[1]": "sponsorshipModel",
    "fields[2]": "startAt",
    "fields[3]": "endAt",
    "fields[4]": "boostDays",
    "fields[5]": "priceAmount",
    "fields[6]": "priceCurrency",
    "fields[7]": "contractReference",
    "pagination[limit]": "1",
  });

  const campRes = await sg(session.strapiToken, `/api/sponsored-campaigns?${campQs}`);
  const campJson = await campRes.json().catch(() => ({}));
  const campItem = campJson?.data?.[0];

  if (!campItem) {
    return new NextResponse("Campagne introuvable", { status: 404 });
  }

  // Agrégats daily (jusqu'à SPONSORED_EXPORT_MAX_ROWS jours)
  const dailyQs = new URLSearchParams({
    "filters[campaign][documentId][$eq]": id,
    "filters[date][$gte]": from,
    "filters[date][$lte]": to,
    "fields[0]": "date",
    "fields[1]": "pageViews",
    "fields[2]": "outboundClicks",
    "fields[3]": "ctr",
    "fields[4]": "conversionCount",
    "fields[5]": "uniqueSessions",
    "fields[6]": "topReferrers",
    "pagination[limit]": String(SPONSORED_EXPORT_MAX_ROWS),
    "sort": "date:asc",
  });

  const dailyRes = await sg(session.strapiToken, `/api/sponsored-analytics-dailies?${dailyQs}`);
  const dailyJson = await dailyRes.json().catch(() => ({}));
  const dailies: Daily[] = (dailyJson?.data ?? []).map((d: any) => ({
    date:            d.date ?? "",
    pageViews:       d.pageViews ?? 0,
    outboundClicks:  d.outboundClicks ?? 0,
    ctr:             d.ctr ?? 0,
    conversionCount: d.conversionCount ?? 0,
    uniqueSessions:  d.uniqueSessions ?? 0,
    topReferrers:    d.topReferrers ?? null,
  }));

  // Agrégation
  const totalPV   = dailies.reduce((s, d) => s + d.pageViews, 0);
  const totalCl   = dailies.reduce((s, d) => s + d.outboundClicks, 0);
  const totalConv = dailies.reduce((s, d) => s + d.conversionCount, 0);
  const avgCTR    = totalPV > 0 ? Math.round((totalCl / totalPV) * 10000) / 100 : 0;
  const weeks     = aggregateByWeek(dailies);
  const top3      = topReferrers(dailies, 3);

  const generatedAt = new Date().toISOString().slice(0, 10);
  const generatedBy = (session as any).email ?? (session as any).username ?? "Admin";

  const html = buildHtml({
    generatedAt,
    generatedBy,
    campaign: {
      documentId:       campItem.documentId ?? id,
      status:           campItem.status ?? "draft",
      sponsorshipModel: campItem.sponsorshipModel ?? "evergreen",
      startAt:          campItem.startAt ?? null,
      endAt:            campItem.endAt ?? null,
      boostDays:        campItem.boostDays ?? null,
      priceAmount:      campItem.priceAmount ?? null,
      priceCurrency:    campItem.priceCurrency ?? "XAF",
      contractRef:      campItem.contractReference ?? campItem.contractRef ?? null,
    },
    article:    campItem.article   ?? null,
    advertiser: campItem.advertiser ?? null,
    adPackage:  campItem.adPackage  ?? null,
    period:     { from, to },
    totalPV, totalCl, avgCTR, totalConv,
    weeks, top3,
  });

  return new NextResponse(html, {
    status: 200,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      // Pas de Content-Disposition : s'ouvre dans le navigateur pour impression PDF via Ctrl+P
    },
  });
}
