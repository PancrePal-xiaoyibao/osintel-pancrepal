import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { filterAndRankFeedItems } from '../src/lib/news/qualityRanking.ts';

const NOW = new Date('2026-12-26T12:00:00Z');

function makeItem(overrides) {
  return {
    id: 'id-1',
    title: 'Sample PDAC item',
    url: 'https://example.org/item',
    source: 'PubMed',
    publishedAt: '2026-12-20T00:00:00Z',
    country: 'Global',
    category: 'drug',
    entities: ['PDAC'],
    importanceScore: 7,
    summary: 'Clinical study in patients with metastatic pancreatic ductal adenocarcinoma.',
    evidenceLevel: 'B',
    ...overrides,
  };
}

describe('PDAC news recency, quality, and patient-relevance ranking', () => {
  it('filters out 20-30 year old papers and pure preclinical animal/cell-line studies by default', () => {
    const items = [
      makeItem({
        id: 'old-1998',
        title: 'Classic 1998 gemcitabine pancreatic cancer study',
        publishedAt: '1998-05-01T00:00:00Z',
        category: 'drug',
      }),
      makeItem({
        id: 'old-news-2024',
        title: '2024 oncology guideline commentary',
        publishedAt: '2024-03-01T00:00:00Z',
        category: 'oncology',
      }),
      makeItem({
        id: 'mouse-only',
        title: 'Novel compound suppresses pancreatic xenograft in murine mouse model in vitro',
        summary: 'Tested exclusively in cell line and mouse xenograft assays.',
        publishedAt: '2026-12-24T00:00:00Z',
        category: 'drug',
      }),
      makeItem({
        id: 'recent-phase3',
        title: 'FDA approves Daraxonrasib (RMC-6236) Phase III trial in metastatic PDAC patients',
        source: 'FDA',
        summary: 'Phase III randomized trial showed overall survival improvement in KRAS-mutant pancreatic adenocarcinoma patients.',
        publishedAt: '2026-12-22T00:00:00Z',
        evidenceLevel: 'A',
        category: 'drug',
      }),
    ];

    const strict = filterAndRankFeedItems(items, { now: NOW });
    assert.equal(strict.items.length, 1);
    assert.equal(strict.items[0].id, 'recent-phase3');
    assert.equal(strict.rejectedByReason.too_old, 2);
    assert.equal(strict.rejectedByReason.preclinical_only, 1);
    assert.ok(strict.items[0].importanceScore >= 8.5);

    const withArchive = filterAndRankFeedItems(items, {
      now: NOW,
      includeArchive: true,
      includePreclinical: true,
    });
    assert.equal(withArchive.items.length, 4);
    assert.equal(withArchive.items[0].id, 'recent-phase3');
    assert.ok(withArchive.items[0].importanceScore > withArchive.items[withArchive.items.length - 1].importanceScore);
  });

  it('ranks recent high-evidence clinical updates above older or missing-summary items', () => {
    const items = [
      makeItem({
        id: 'stub-2025',
        title: 'KRAS G12D pancreatic cancer review',
        source: 'OpenAlex',
        summary: '',
        publishedAt: '2025-02-01T00:00:00Z',
        evidenceLevel: 'C',
      }),
      makeItem({
        id: 'recent-nccn',
        title: 'NCCN 2026 Pancreatic Adenocarcinoma Guideline Update for first-line NALIRIFOX',
        source: 'NCCN',
        summary: 'Updated first-line treatment recommendations for metastatic PDAC patients.',
        publishedAt: '2026-12-20T00:00:00Z',
        evidenceLevel: 'A',
        category: 'policy',
      }),
      makeItem({
        id: 'recent-phase2',
        title: 'Phase II CLDN18.2 ADC IBI343 in pretreated PDAC patients',
        source: 'ASCO',
        summary: 'Encouraging response rate in previously treated CLDN18.2-positive pancreatic cancer patients.',
        publishedAt: '2026-12-10T00:00:00Z',
        evidenceLevel: 'B',
        category: 'drug',
      }),
    ];

    const ranked = filterAndRankFeedItems(items, { now: NOW });
    assert.deepEqual(
      ranked.items.map((i) => i.id),
      ['recent-nccn', 'recent-phase2', 'stub-2025']
    );
    assert.ok(ranked.items[0].importanceScore > ranked.items[1].importanceScore);
    assert.ok(ranked.items[1].importanceScore > ranked.items[2].importanceScore);
  });
});
