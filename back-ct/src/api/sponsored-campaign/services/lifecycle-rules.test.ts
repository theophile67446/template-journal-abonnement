/**
 * Tests unitaires lifecycle-rules (M12 — 4 modèles × 3 transitions).
 * Exécution : npm run test:lifecycle-rules
 */
import assert from 'node:assert/strict';
import {
  validateCampaignPayload,
  computeBoostEndsAt,
  applyCampaignStart,
  applyBoostEnd,
  applyCampaignEnd,
  applyCampaignCancel,
  getPublicVisibility,
  type SponsoredCampaign,
  type ArticleRef,
} from './lifecycle-rules';

const baseCampaign = (over: Partial<SponsoredCampaign> = {}): SponsoredCampaign => ({
  sponsorshipModel: 'featured_window',
  status: 'scheduled',
  startAt: '2026-06-01T00:00:00.000Z',
  endAt: '2026-06-30T23:59:59.999Z',
  boostDays: 7,
  isPermanentBadge: false,
  article: { documentId: 'art-1' },
  advertiser: { documentId: 'adv-1' },
  ...over,
});

const baseArticle = (over: Partial<ArticleRef> = {}): ArticleRef => ({
  documentId: 'art-1',
  publishedAt: '2026-06-01T00:00:00.000Z',
  ...over,
});

function testValidateCampaignPayload() {
  const ok = validateCampaignPayload(baseCampaign());
  assert.ok(ok.valid, 'payload valide featured_window');

  const noEnd = validateCampaignPayload(
    baseCampaign({ sponsorshipModel: 'auto_archive', endAt: null })
  );
  assert.ok(!noEnd.valid, 'endAt requis hors evergreen');

  const evergreen = validateCampaignPayload(
    baseCampaign({
      sponsorshipModel: 'evergreen',
      endAt: null,
      isPermanentBadge: false,
    })
  );
  assert.ok(evergreen.valid);
  assert.equal(evergreen.corrections.isPermanentBadge, true);

  const badDates = validateCampaignPayload(
    baseCampaign({
      startAt: '2026-06-30T00:00:00.000Z',
      endAt: '2026-06-01T00:00:00.000Z',
    })
  );
  assert.ok(!badDates.valid);
}

function testApplyCampaignStart() {
  const c = baseCampaign({ boostDays: 3 });
  const m = applyCampaignStart(c, baseArticle());
  assert.equal(m.campaign.status, 'active');
  assert.equal(m.article.sponsoredBadgeActive, true);
  assert.equal(m.article.isFeatured, true);
  assert.ok(m.article.featuredUntil);
  assert.equal(m.articlePublishState, 'publish');
}

function testApplyBoostEndEvergreen() {
  const c = baseCampaign({ sponsorshipModel: 'evergreen', status: 'active' });
  const m = applyBoostEnd(c, baseArticle({ isFeatured: true }));
  assert.equal(m.campaign.status, 'boost_ended');
  assert.equal(m.article.isFeatured, false);
}

function testApplyBoostEndFeaturedWindow() {
  const c = baseCampaign({ status: 'active' });
  const m = applyBoostEnd(c, baseArticle());
  assert.equal(m.campaign.status, 'active');
}

function testApplyCampaignEndAllModels() {
  const models = [
    'evergreen',
    'featured_window',
    'auto_archive',
    'full_unpublish',
  ] as const;

  for (const model of models) {
    const c = baseCampaign({ sponsorshipModel: model, status: 'active' });
    const m = applyCampaignEnd(c, baseArticle());
    assert.equal(m.campaign.status, 'completed', model);

    const vis = getPublicVisibility(
      { ...c, status: 'completed' },
      { ...baseArticle(), ...m.article, publishedAt: model === 'full_unpublish' ? null : '2026-06-01' }
    );

    if (model === 'evergreen') {
      assert.equal(vis.badge, true);
      assert.equal(vis.directUrl, true);
    }
    if (model === 'featured_window') {
      assert.equal(vis.badge, false);
      assert.equal(vis.directUrl, true);
    }
    if (model === 'auto_archive') {
      assert.equal(vis.listed, false);
      assert.equal(vis.directUrl, true);
    }
    if (model === 'full_unpublish') {
      assert.equal(vis.directUrl, false);
    }
  }
}

function testApplyCampaignCancel() {
  const m = applyCampaignCancel(baseCampaign(), baseArticle({ isFeatured: true, sponsoredBadgeActive: true }));
  assert.equal(m.campaign.status, 'cancelled');
  assert.equal(m.article.sponsoredBadgeActive, false);
  assert.equal(m.article.isFeatured, false);
}

function testGetPublicVisibilityActive() {
  const vis = getPublicVisibility(
    baseCampaign({ status: 'active' }),
    baseArticle({ sponsoredBadgeActive: true, isFeatured: true })
  );
  assert.equal(vis.badge, true);
  assert.equal(vis.listed, true);
  assert.equal(vis.featured, true);
}

function testComputeBoostEndsAt() {
  const ends = computeBoostEndsAt(baseCampaign({ boostDays: 5, startAt: '2026-06-01T00:00:00.000Z' }));
  assert.ok(ends);
  assert.equal(ends!.getUTCDate(), 6);
}

function run() {
  testValidateCampaignPayload();
  testApplyCampaignStart();
  testApplyBoostEndEvergreen();
  testApplyBoostEndFeaturedWindow();
  testApplyCampaignEndAllModels();
  testApplyCampaignCancel();
  testGetPublicVisibilityActive();
  testComputeBoostEndsAt();
  console.log('[lifecycle-rules.test] all tests passed');
}

run();
