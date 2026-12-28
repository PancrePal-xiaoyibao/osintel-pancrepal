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
  for (const expected of ['上海', '北京', '南京', '杭州', '成都', '广州', '苏州', '武汉', '重庆', '济南', '天津', '福建', '河北', '郑州', '大连', '太原']) {
    assert.ok(cities.includes(expected), `expected city ${expected} in available cities`);
  }
});

test('6 China high-volume centers & international flagship centers are marked and sorted first, and new hospitals are searchable', () => {
  const chinaHighVolume = INITIAL_RESOURCE_CENTERS.filter(
    (c) => c.highVolumeCenter && getCenterCountryKey(c) === '中国'
  );
  assert.deepEqual(
    chinaHighVolume.map((c) => c.id).sort(),
    [
      'res-js-shengrenmin',
      'res-sh-changhai',
      'res-sh-fudan-tumor',
      'res-sh-huashan',
      'res-sh-ruijin',
      'res-sh-zhongshan',
    ]
  );

  const chinaTreatment = filterResourceCenters(INITIAL_RESOURCE_CENTERS, {
    activeTab: 'treatment',
    selectedCountry: '中国',
    selectedCity: '全部',
    searchQuery: '',
  });
  // All 6 China high-volume centers should be pinned at the top
  assert.equal(chinaTreatment.slice(0, 6).every((c) => c.highVolumeCenter), true);

  // Expanded US / Germany / Japan centers
  assert.ok(filterResourceCenters(INITIAL_RESOURCE_CENTERS, { activeTab: 'all', selectedCountry: '美国', selectedCity: '全部', searchQuery: '' }).length >= 7);
  assert.ok(filterResourceCenters(INITIAL_RESOURCE_CENTERS, { activeTab: 'all', selectedCountry: '德国', selectedCity: '全部', searchQuery: '' }).length >= 4);
  assert.ok(filterResourceCenters(INITIAL_RESOURCE_CENTERS, { activeTab: 'all', selectedCountry: '日本', selectedCity: '全部', searchQuery: '' }).length >= 5);
  // Expanded South Korea / Netherlands / Italy / France / UK high-volume network centers
  for (const country of ['韩国', '荷兰', '意大利', '法国', '英国']) {
    assert.ok(
      filterResourceCenters(INITIAL_RESOURCE_CENTERS, { activeTab: 'all', selectedCountry: country, selectedCity: '全部', searchQuery: '' }).length >= 3,
      `expected at least 3 centers in ${country}`
    );
  }

  // Newly requested centers & lead doctors are searchable
  for (const q of [
    '李晌',
    '郭亚荣',
    '苏一附院',
    '鼓楼医院',
    '江苏省人民医院',
    '梅奥',
    '霍普金斯',
    'MSKCC',
    '夏里特',
    '癌研有明',
    '峨山',
    'Amsterdam UMC',
    '维罗纳',
    '博容',
    '皇家马斯登',
    '冯威',
    '徐柳青',
  ]) {
    const found = filterResourceCenters(INITIAL_RESOURCE_CENTERS, {
      activeTab: 'all',
      selectedCountry: '全部',
      selectedCity: '全部',
      searchQuery: q,
    });
    assert.ok(found.length >= 1, `expected search "${q}" to match at least 1 center`);
  }

  // Fudan Tumor psychology (冯威) & nutrition (徐柳青) categorize cleanly under Shanghai
  const fudanPsych = filterResourceCenters(INITIAL_RESOURCE_CENTERS, {
    activeTab: 'psychology',
    selectedCountry: '中国',
    selectedCity: '上海',
    searchQuery: '冯威',
  });
  assert.equal(fudanPsych.length, 1);
  assert.equal(fudanPsych[0].id, 'res-sh-fudan-tumor-psych');

  const fudanNutrition = filterResourceCenters(INITIAL_RESOURCE_CENTERS, {
    activeTab: 'nutrition',
    selectedCountry: '中国',
    selectedCity: '上海',
    searchQuery: '徐柳青',
  });
  assert.equal(fudanNutrition.length, 1);
  assert.equal(fudanNutrition[0].id, 'res-sh-fudan-tumor-nutrition');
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
  assert.equal(matchesCountryBound('韩国', 'South Korea'), true);
  assert.equal(matchesCountryBound('荷兰', 'Netherlands'), true);
  assert.equal(matchesCountryBound('意大利', 'Italy'), true);
  assert.equal(matchesCountryBound('法国', 'France'), true);
  assert.equal(matchesCountryBound('英国', 'United Kingdom'), true);
  assert.equal(matchesCountryBound('全部', 'China'), false);
  assert.equal(matchesCountryBound('中国', 'USA'), false);
});

test('shortestAngleDelta chooses shortest path across antimeridian', () => {
  assert.equal(shortestAngleDelta(170, -170), 20);
  assert.equal(shortestAngleDelta(-170, 170), -20);
  assert.equal(normalizeLongitude(-190), 170);
  assert.equal(normalizeLongitude(190), -170);
});
