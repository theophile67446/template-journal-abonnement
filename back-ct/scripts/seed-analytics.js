'use strict';

/**
 * Génère des analytics demo (sponsoring + publicités) — idempotent.
 */

const SPONSORED_MARKER = 'seed-session-sp';
const AD_MARKER = 'seed-session-ad';

function randomInt(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function daysAgoIso(days, hour = 12) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  d.setUTCHours(hour, randomInt(0, 59), randomInt(0, 59), 0);
  return d.toISOString();
}

function dateOnly(daysAgo) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - daysAgo);
  return d.toISOString().slice(0, 10);
}

function todayDateOnly() {
  return new Date().toISOString().slice(0, 10);
}

async function hasSponsoredSeed(strapi) {
  const rows = await strapi.db.query('api::sponsored-analytics-event.sponsored-analytics-event').findMany({
    where: { sessionId: { $startsWith: SPONSORED_MARKER } },
    limit: 1,
  });
  return rows.length > 0;
}

async function hasAdSeed(strapi) {
  const rows = await strapi.db.query('api::ad-analytics-event.ad-analytics-event').findMany({
    where: { sessionId: { $startsWith: AD_MARKER } },
    limit: 1,
  });
  return rows.length > 0;
}

async function seedSponsoredAnalytics(strapi, campaigns) {
  const eventUid = 'api::sponsored-analytics-event.sponsored-analytics-event';
  const dailyUid = 'api::sponsored-analytics-daily.sponsored-analytics-daily';

  if (await hasSponsoredSeed(strapi)) {
    console.log('[seed-analytics] Sponsored dailies déjà présents — skip');
    return;
  }

  const trackable = campaigns.filter((c) =>
    ['active', 'boost_ended', 'completed'].includes(c.status)
  );

  let dailyCount = 0;
  let eventCount = 0;

  for (const campaign of trackable) {
    const articleDocId = campaign.article?.documentId ?? '';
    const advertiserDocId = campaign.advertiser?.documentId ?? '';

    for (let day = 29; day >= 0; day -= 1) {
      const pv = randomInt(120, 480);
      const clicks = randomInt(8, Math.max(10, Math.floor(pv * 0.07)));
      const sessions = randomInt(Math.floor(pv * 0.55), Math.floor(pv * 0.85));
      const readComplete = randomInt(Math.floor(pv * 0.2), Math.floor(pv * 0.5));
      const conversions = randomInt(1, Math.max(2, Math.floor(clicks * 0.25)));
      const d = dateOnly(day);

      await strapi.db.query(dailyUid).create({
        data: {
          campaign: campaign.id,
          date: d,
          pageViews: pv,
          uniqueSessions: sessions,
          outboundClicks: clicks,
          readCompleteCount: readComplete,
          conversionCount: conversions,
          ctr: pv > 0 ? Math.round((clicks / pv) * 10000) / 100 : 0,
          avgDwellSeconds: randomInt(55, 210),
          topReferrers: [
            { referrer: 'https://google.com', count: Math.floor(pv * 0.32) },
            { referrer: 'https://facebook.com', count: Math.floor(pv * 0.18) },
            { referrer: 'direct', count: Math.floor(pv * 0.25) },
          ],
          isFrozen: d < todayDateOnly(),
        },
      });
      dailyCount += 1;

      const types = [
        ['page_view', 5],
        ['outbound_click', 2],
        ['read_progress', 3],
        ['read_complete', 2],
      ];
      for (const [eventType, n] of types) {
        for (let i = 0; i < n; i += 1) {
          await strapi.db.query(eventUid).create({
            data: {
              campaign: campaign.id,
              articleDocumentId: articleDocId,
              advertiserDocumentId: advertiserDocId,
              eventType,
              eventAt: daysAgoIso(day, randomInt(8, 21)),
              sessionId: `${SPONSORED_MARKER}-${campaign.documentId}-${day}-${i}`,
              payload: {
                referrer: i % 2 === 0 ? 'https://google.com' : 'https://srv1603650.hstgr.cloud:444',
                progressPct: eventType === 'read_progress' ? randomInt(25, 90) : undefined,
              },
            },
          });
          eventCount += 1;
        }
      }
    }
  }

  console.log(`[seed-analytics] ${dailyCount} sponsored dailies + ${eventCount} events créés`);
}

async function seedAdAnalytics(strapi, reservations) {
  const uid = 'api::ad-analytics-event.ad-analytics-event';

  if (await hasAdSeed(strapi)) {
    console.log('[seed-analytics] Ad events déjà présents — skip');
    return;
  }

  const trackable = reservations.filter((r) =>
    ['active', 'confirmed', 'completed'].includes(r.booking_status)
  );

  let eventCount = 0;

  for (const res of trackable) {
    const placementKey =
      res.ad_space?.placementKey ?? res.ad_space?.placement ?? 'header-leaderboard';
    const advertiserDocId = res.advertiser?.documentId ?? '';

    for (let day = 29; day >= 0; day -= 1) {
      const impressions = randomInt(15, 35);
      const clicks = randomInt(2, 8);

      for (let i = 0; i < impressions; i += 1) {
        await strapi.db.query(uid).create({
          data: {
            reservation: res.id,
            reservationDocumentId: res.documentId,
            placementKey,
            advertiserDocumentId: advertiserDocId,
            eventType: 'impression',
            eventAt: daysAgoIso(day, randomInt(7, 22)),
            sessionId: `${AD_MARKER}-${res.documentId}-${day}-i${i}`,
            payload: { placementKey, referrer: 'https://srv1603650.hstgr.cloud:444' },
          },
        });
        eventCount += 1;
      }

      for (let i = 0; i < clicks; i += 1) {
        await strapi.db.query(uid).create({
          data: {
            reservation: res.id,
            reservationDocumentId: res.documentId,
            placementKey,
            advertiserDocumentId: advertiserDocId,
            eventType: 'click',
            eventAt: daysAgoIso(day, randomInt(8, 23)),
            sessionId: `${AD_MARKER}-${res.documentId}-${day}-c${i}`,
            payload: { placementKey, url: res.link_url ?? '/publicite' },
          },
        });
        eventCount += 1;
      }
    }
  }

  console.log(`[seed-analytics] ${eventCount} ad analytics events créés`);
}

module.exports = { seedSponsoredAnalytics, seedAdAnalytics };
