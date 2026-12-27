import test from 'node:test';
import assert from 'node:assert/strict';
import { INITIAL_RESOURCE_CENTERS } from '../src/seed-data.ts';
import {
  getCenterCategory,
  getCenterCountryKey,
  getCenterCity,
  getAvailableChinaCities,
  filterResourceCenters,
  computeFilterCounts,
  projectOrthographic,
  computeGlobeFocusTarget,
  matchesCountryBound,
  shortestAngleDelta,
  normalizeLongitude,
} from '../src/lib/resourceMapUtils.ts';

test('computeGlobeFocusTarget centers active hospital at (250, 250) on front hemisphere', () => {
  const targets = [
    INITIAL_RESOURCE_CENTERS.find((c) => c.country.includes('德国')),
    INITIAL_RESOURCE_CENTERS.find((c) => c.country.includes('美国')),
    INITIAL_RESOURCE_CENTERS.find((c) => c.country.includes('日本')),
    INITIAL_RESOURCE_CENTERS.find((c) => c.country.includes('上海')),
    INITIAL_RESOURCE_CENTERS.find((c) => c.country.includes('北京')),
  ];

  for (const center of targets) {
    assert.ok(center, 'expected sample center to exist');
    const focus = computeGlobeFocusTarget({
      activeCenter: center,
      filteredCenters: [center],
      selectedCountry: '全部',
      selectedCity: '全部',
    });
    const projected = projectOrthographic(
      center.latitude,
      center.longitude,
      500,
      500,
      focus.rotateX,
      focus.rotateY,
      focus.scale
    );
    assert.equal(projected.isFront, true, `${center.name} must be on front hemisphere`);
    assert.ok(Math.abs(projected.x - 250) < 0.5, `${center.name} x should be centered, got ${projected.x}`);
    assert.ok(Math.abs(projected.y - 250) < 0.5, `${center.name} y should be centered, got ${projected.y}`);
    assert.ok(projected.depth > 0.999, `${center.name} depth should be ~1, got ${projected.depth}`);
  }
});

test('all Chinese centers map to known cities with none falling into 其他', () => {
  const chinaCenters = INITIAL_RESOURCE_CENTERS.filter((c) => getCenterCountryKey(c) === '中国');
  assert.ok(chinaCenters.length > 40);
  const unmapped = chinaCenters.filter((c) => getCenterCity(c) === '其他');
  assert.deepEqual(
    unmapped.map((c) => c.name),
    [],
    'no Chinese center should fall into 其他'
  );

  const cities = getAvailableChinaCities(INITIAL_RESOURCE_CENTERS);
  assert.equal(cities[0], '全部');
  for (const expected of ['上海', '北京', '南京', '杭州', '成都', '广州', '苏州', '武汉', '重庆', '济南', '天津', '福建', '河北', '郑州']) {
    assert.ok(cities.includes(expected), `expected city ${expected} in available cities`);
  }
});

test('filterResourceCenters and computeFilterCounts stay consistent across filter combinations', () => {
  const filters = {
    activeTab: 'all',
    selectedCountry: '中国',
    selectedCity: '全部',
    searchQuery: '',
  };
  const chinaAll = filterResourceCenters(INITIAL_RESOURCE_CENTERS, filters);
  const counts = computeFilterCounts(INITIAL_RESOURCE_CENTERS, filters);

  assert.equal(chinaAll.length, counts.categoryCounts.all);
  assert.equal(
    counts.categoryCounts.treatment +
      counts.categoryCounts.complication +
      counts.categoryCounts.psychology +
      counts.categoryCounts.nutrition,
    counts.categoryCounts.all
  );
  assert.equal(counts.countryCounts['中国'], chinaAll.length);
  assert.equal(counts.cityCounts['全部'], chinaAll.length);

  // Filter by a specific city + category
  const wuhanTreatment = filterResourceCenters(INITIAL_RESOURCE_CENTERS, {
    activeTab: 'treatment',
    selectedCountry: '中国',
    selectedCity: '武汉',
    searchQuery: '',
  });
  assert.ok(wuhanTreatment.length > 0);
  for (const c of wuhanTreatment) {
    assert.equal(getCenterCategory(c), 'treatment');
    assert.equal(getCenterCity(c), '武汉');
  }
});

test('matchesCountryBound maps Chinese country filters to English border keys', () => {
  assert.equal(matchesCountryBound('中国', 'China'), true);
  assert.equal(matchesCountryBound('美国', 'USA'), true);
  assert.equal(matchesCountryBound('日本', 'Japan'), true);
  assert.equal(matchesCountryBound('德国', 'Germany'), true);
  assert.equal(matchesCountryBound('全部', 'China'), false);
  assert.equal(matchesCountryBound('中国', 'USA'), false);
});

test('shortestAngleDelta chooses shortest path across antimeridian', () => {
  assert.equal(shortestAngleDelta(170, -170), 20);
  assert.equal(shortestAngleDelta(-170, 170), -20);
  assert.equal(normalizeLongitude(-190), 170);
  assert.equal(normalizeLongitude(190), -170);
});
