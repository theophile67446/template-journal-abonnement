/**
 * Tests slot-conflict — npm run test:slot-conflict
 */
import assert from 'node:assert/strict';
import {
  detectSlotConflicts,
  resolveBreakingSlotWindow,
  timeWindowsOverlap,
  exclusiveChannelsForEntry,
} from './slot-conflict';

function testWindowOverlap() {
  const a = { startMs: Date.parse('2026-06-01T00:00:00Z'), endMs: Date.parse('2026-06-10T00:00:00Z') };
  const b = { startMs: Date.parse('2026-06-05T00:00:00Z'), endMs: Date.parse('2026-06-15T00:00:00Z') };
  const c = { startMs: Date.parse('2026-06-11T00:00:00Z'), endMs: null };

  assert.equal(timeWindowsOverlap(a, b), true);
  assert.equal(timeWindowsOverlap(a, c), false);
}

function testTickerDoesNotConflictOnChannel() {
  const candidate = {
    documentId: 'new',
    title: 'Nouvelle',
    status: 'active',
    startAt: '2026-06-01T08:00:00.000Z',
    expiresAt: '2026-06-30T23:59:59.000Z',
    displayModes: ['ticker'],
  };
  const existing = {
    documentId: 'existing',
    title: 'Existante',
    status: 'active',
    startAt: '2026-06-01T08:00:00.000Z',
    expiresAt: '2026-06-30T23:59:59.000Z',
    displayModes: ['ticker', 'banner'],
  };

  assert.deepEqual(detectSlotConflicts(candidate, [existing]), []);
}

function testBannerConflict() {
  const candidate = {
    documentId: 'b',
    title: 'B',
    status: 'scheduled',
    startAt: '2026-06-05T08:00:00.000Z',
    expiresAt: '2026-06-20T23:59:59.000Z',
    displayModes: ['ticker', 'banner'],
  };
  const existing = {
    documentId: 'a',
    title: 'A',
    status: 'active',
    startAt: '2026-06-01T08:00:00.000Z',
    expiresAt: '2026-06-15T23:59:59.000Z',
    displayModes: ['banner'],
  };

  const conflicts = detectSlotConflicts(candidate, [existing]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0]?.channel, 'banner');
  assert.equal(conflicts[0]?.documentId, 'a');
}

function testNonOverlappingPeriodsOk() {
  const candidate = {
    status: 'scheduled',
    startAt: '2026-07-01T08:00:00.000Z',
    expiresAt: '2026-07-31T23:59:59.000Z',
    displayModes: ['popup'],
  };
  const existing = {
    documentId: 'a',
    title: 'A',
    status: 'active',
    startAt: '2026-06-01T08:00:00.000Z',
    expiresAt: '2026-06-30T23:59:59.000Z',
    displayModes: ['popup'],
  };

  assert.deepEqual(detectSlotConflicts(candidate, [existing]), []);
}

function testExcludeSelfOnUpdate() {
  const candidate = {
    documentId: 'same',
    status: 'active',
    startAt: '2026-06-01T08:00:00.000Z',
    displayModes: ['banner'],
  };
  const existing = { ...candidate, title: 'Self' };

  assert.deepEqual(
    detectSlotConflicts(candidate, [existing], { excludeDocumentId: 'same' }),
    []
  );
}

function testDraftDoesNotBlock() {
  const w = resolveBreakingSlotWindow({ status: 'draft', displayModes: ['banner'] });
  assert.equal(w, null);
  assert.deepEqual(exclusiveChannelsForEntry({ displayModes: ['ticker', 'banner'] }), ['banner']);
}

function run() {
  testWindowOverlap();
  testTickerDoesNotConflictOnChannel();
  testBannerConflict();
  testNonOverlappingPeriodsOk();
  testExcludeSelfOnUpdate();
  testDraftDoesNotBlock();
  console.log('slot-conflict tests OK');
}

run();
