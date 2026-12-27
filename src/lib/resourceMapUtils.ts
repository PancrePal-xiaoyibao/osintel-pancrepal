import type { ResourceCenter } from '../types';

export type ResourceCategory = 'treatment' | 'complication' | 'psychology' | 'nutrition';
export type ResourceCategoryFilter = 'all' | ResourceCategory;
export type ResourceCountryFilter =
  | '全部'
  | '中国'
  | '美国'
  | '日本'
  | '德国'
  | '韩国'
  | '荷兰'
  | '意大利'
  | '法国'
  | '英国';

export const COUNTRY_FILTER_OPTIONS: ResourceCountryFilter[] = [
  '全部',
  '中国',
  '美国',
  '日本',
  '德国',
  '韩国',
  '荷兰',
  '意大利',
  '法国',
  '英国',
];

export interface ResourceFilterState {
  activeTab: ResourceCategoryFilter;
  selectedCountry: ResourceCountryFilter;
  selectedCity: string;
  searchQuery: string;
}

export interface GlobeFocusTarget {
  rotateX: number;
  rotateY: number;
  scale: number;
  label: string;
}

export const CHINA_CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  上海: { lat: 31.23, lng: 121.47 },
  北京: { lat: 39.9, lng: 116.4 },
  南京: { lat: 32.06, lng: 118.8 },
  杭州: { lat: 30.27, lng: 120.15 },
  成都: { lat: 30.67, lng: 104.07 },
  广州: { lat: 23.13, lng: 113.26 },
  苏州: { lat: 31.3, lng: 120.62 },
  武汉: { lat: 30.59, lng: 114.31 },
  重庆: { lat: 29.56, lng: 106.55 },
  济南: { lat: 36.65, lng: 117.12 },
  天津: { lat: 39.13, lng: 117.2 },
  福建: { lat: 26.07, lng: 119.3 },
  河北: { lat: 38.04, lng: 114.51 },
  郑州: { lat: 34.75, lng: 113.62 },
  大连: { lat: 38.92, lng: 121.65 },
  太原: { lat: 37.76, lng: 112.56 },
};

export const COUNTRY_FOCUS_COORDS: Record<ResourceCountryFilter, { lat: number; lng: number; scale: number }> = {
  全部: { lat: 32.0, lng: 105.0, scale: 152 },
  中国: { lat: 32.5, lng: 113.5, scale: 185 },
  美国: { lat: 35.5, lng: -98.0, scale: 175 },
  日本: { lat: 35.5, lng: 137.0, scale: 205 },
  德国: { lat: 49.4, lng: 8.7, scale: 210 },
  韩国: { lat: 37.5, lng: 127.0, scale: 215 },
  荷兰: { lat: 52.1, lng: 4.9, scale: 220 },
  意大利: { lat: 45.4, lng: 10.0, scale: 210 },
  法国: { lat: 46.8, lng: 2.5, scale: 205 },
  英国: { lat: 52.4, lng: -1.5, scale: 210 },
};

const PREFERRED_CHINA_CITY_ORDER = [
  '全部',
  '上海',
  '北京',
  '南京',
  '杭州',
  '成都',
  '广州',
  '苏州',
  '武汉',
  '重庆',
  '济南',
  '天津',
  '福建',
  '河北',
  '郑州',
  '大连',
  '太原',
];

export function getCenterCategory(center: ResourceCenter): ResourceCategory {
  if (center.explicitCategory) {
    return center.explicitCategory;
  }
  const text = `${center.name} ${center.description} ${center.specialties.join(' ')}`.toLowerCase();

  if (
    text.includes('心理') ||
    text.includes('精神') ||
    text.includes('安宁') ||
    text.includes('舒缓') ||
    text.includes('抑郁') ||
    text.includes('睡眠') ||
    text.includes('失眠') ||
    text.includes('安定')
  ) {
    return 'psychology';
  }
  if (
    text.includes('营养') ||
    text.includes('口服短肽') ||
    text.includes('代乳') ||
    text.includes('膳食') ||
    text.includes('厌食') ||
    text.includes('消瘦') ||
    text.includes('pei') ||
    text.includes('胰酶') ||
    text.includes('pert')
  ) {
    return 'nutrition';
  }
  if (
    text.includes('阻塞') ||
    text.includes('梗阻') ||
    text.includes('出血') ||
    text.includes('栓塞') ||
    text.includes('胰瘘') ||
    text.includes('漏') ||
    text.includes('急救') ||
    text.includes('重症') ||
    text.includes('icu') ||
    text.includes('ptcd') ||
    text.includes('ercp') ||
    text.includes('介入') ||
    text.includes('减黄')
  ) {
    return 'complication';
  }
  return 'treatment';
}

export function getCenterCountryKey(center: ResourceCenter): ResourceCountryFilter | '其他' {
  const textCountry = center.country.toLowerCase();
  if (textCountry.includes('中国') || textCountry.includes('china')) return '中国';
  if (textCountry.includes('美国') || textCountry.includes('usa')) return '美国';
  if (textCountry.includes('日本') || textCountry.includes('japan')) return '日本';
  if (textCountry.includes('德国') || textCountry.includes('germany')) return '德国';
  if (textCountry.includes('韩国') || textCountry.includes('korea')) return '韩国';
  if (textCountry.includes('荷兰') || textCountry.includes('netherlands')) return '荷兰';
  if (textCountry.includes('意大利') || textCountry.includes('italy')) return '意大利';
  if (textCountry.includes('法国') || textCountry.includes('france')) return '法国';
  if (textCountry.includes('英国') || textCountry.includes('united kingdom') || textCountry.includes('uk')) return '英国';
  return '其他';
}

export function getCenterCity(center: ResourceCenter): string {
  const countryKey = getCenterCountryKey(center);
  if (countryKey !== '中国') {
    return countryKey;
  }
  const text = `${center.name} ${center.country} ${center.description}`.toLowerCase();
  if (text.includes('上海') || text.includes('shanghai')) return '上海';
  if (text.includes('北京') || text.includes('beijing')) return '北京';
  if (text.includes('南京') || text.includes('nanjing') || text.includes('鼓楼') || text.includes('苗毅')) return '南京';
  if (
    text.includes('杭州') ||
    text.includes('hangzhou') ||
    text.includes('浙二') ||
    text.includes('浙大二院') ||
    text.includes('浙大一院') ||
    text.includes('浙江大学') ||
    text.includes('邵逸夫') ||
    text.includes('浙江省人民')
  ) {
    return '杭州';
  }
  if (text.includes('成都') || text.includes('chengdu') || text.includes('华西') || text.includes('四川省人民')) return '成都';
  if (text.includes('广州') || text.includes('guangzhou') || text.includes('中肿') || text.includes('黄埔')) return '广州';
  if (text.includes('苏州') || text.includes('suzhou')) return '苏州';
  if (text.includes('重庆') || text.includes('chongqing') || text.includes('西南') || text.includes('新桥')) return '重庆';
  if (text.includes('武汉') || text.includes('wuhan') || text.includes('同济') || text.includes('协和')) return '武汉';
  if (text.includes('济南') || text.includes('jinan') || text.includes('山东') || text.includes('齐鲁')) return '济南';
  if (text.includes('天津') || text.includes('tianjin')) return '天津';
  if (text.includes('福建') || text.includes('厦门') || text.includes('福州')) return '福建';
  if (text.includes('河北') || text.includes('石家庄') || text.includes('保定')) return '河北';
  if (text.includes('郑州') || text.includes('河南') || text.includes('郑大')) return '郑州';
  if (text.includes('大连') || text.includes('dalian')) return '大连';
  if (text.includes('太原') || text.includes('山西') || text.includes('白求恩') || text.includes('taiyuan')) return '太原';
  return '其他';
}

export function getAvailableChinaCities(centers: ResourceCenter[]): string[] {
  const citySet = new Set<string>(['全部']);
  for (const center of centers) {
    if (getCenterCountryKey(center) === '中国') {
      citySet.add(getCenterCity(center));
    }
  }
  const ordered: string[] = [];
  for (const city of PREFERRED_CHINA_CITY_ORDER) {
    if (citySet.has(city)) {
      ordered.push(city);
      citySet.delete(city);
    }
  }
  for (const remaining of citySet) {
    ordered.push(remaining);
  }
  return ordered;
}

export function matchesSearchQuery(center: ResourceCenter, searchQuery: string): boolean {
  const trimmed = searchQuery.trim().toLowerCase();
  if (!trimmed) return true;
  const doctors = (center.leadDoctors || []).join(' ');
  const hvTag = center.highVolumeCenter ? '高通量中心 6大高通量' : '';
  const haystack = `${center.name} ${center.country} ${getCenterCity(center)} ${doctors} ${hvTag} ${center.description} ${center.specialties.join(' ')}`.toLowerCase();
  return haystack.includes(trimmed);
}

export function filterResourceCenters(
  centers: ResourceCenter[],
  filters: ResourceFilterState
): ResourceCenter[] {
  const { activeTab, selectedCountry, selectedCity, searchQuery } = filters;
  const matched = centers.filter((center) => {
    if (activeTab !== 'all' && getCenterCategory(center) !== activeTab) {
      return false;
    }
    if (selectedCountry !== '全部' && getCenterCountryKey(center) !== selectedCountry) {
      return false;
    }
    if (selectedCountry === '中国' && selectedCity !== '全部' && getCenterCity(center) !== selectedCity) {
      return false;
    }
    if (!matchesSearchQuery(center, searchQuery)) {
      return false;
    }
    return true;
  });
  return matched.sort((a, b) => Number(Boolean(b.highVolumeCenter)) - Number(Boolean(a.highVolumeCenter)));
}

export function computeFilterCounts(
  centers: ResourceCenter[],
  filters: ResourceFilterState
): {
  categoryCounts: Record<ResourceCategoryFilter, number>;
  countryCounts: Record<ResourceCountryFilter, number>;
  cityCounts: Record<string, number>;
} {
  const categoryCounts: Record<ResourceCategoryFilter, number> = {
    all: 0,
    treatment: 0,
    complication: 0,
    psychology: 0,
    nutrition: 0,
  };
  const countryCounts: Record<ResourceCountryFilter, number> = {
    全部: 0,
    中国: 0,
    美国: 0,
    日本: 0,
    德国: 0,
    韩国: 0,
    荷兰: 0,
    意大利: 0,
    法国: 0,
    英国: 0,
  };
  const cityCounts: Record<string, number> = {
    全部: 0,
  };

  for (const center of centers) {
    if (!matchesSearchQuery(center, filters.searchQuery)) continue;

    const cat = getCenterCategory(center);
    const country = getCenterCountryKey(center);
    const city = getCenterCity(center);

    // Country counts reflect current category + search
    if (filters.activeTab === 'all' || cat === filters.activeTab) {
      countryCounts['全部'] += 1;
      if (country !== '其他') {
        countryCounts[country] += 1;
      }
      if (country === '中国') {
        cityCounts['全部'] += 1;
        cityCounts[city] = (cityCounts[city] || 0) + 1;
      }
    }

    // Category counts reflect current country + city + search
    const matchesCountry = filters.selectedCountry === '全部' || country === filters.selectedCountry;
    const matchesCity =
      filters.selectedCountry !== '中国' ||
      filters.selectedCity === '全部' ||
      city === filters.selectedCity;
    if (matchesCountry && matchesCity) {
      categoryCounts.all += 1;
      categoryCounts[cat] += 1;
    }
  }

  return { categoryCounts, countryCounts, cityCounts };
}

export function projectOrthographic(
  lat: number,
  lng: number,
  width: number,
  height: number,
  rotateX: number,
  rotateY: number,
  scale: number
) {
  const phi = (lat * Math.PI) / 180;
  const lambda = (lng * Math.PI) / 180;
  const rX = (rotateX * Math.PI) / 180;
  const rY = (rotateY * Math.PI) / 180;

  const x = Math.cos(phi) * Math.sin(lambda);
  const y = Math.sin(phi);
  const z = Math.cos(phi) * Math.cos(lambda);

  // Rotate Y-axis (Yaw): centering on lng requires rotateX = -lng
  const cosX = Math.cos(rX);
  const sinX = Math.sin(rX);
  const x1 = x * cosX + z * sinX;
  const z1 = -x * sinX + z * cosX;
  const y1 = y;

  // Rotate X-axis (Pitch): centering on lat requires rotateY = +lat
  const cosY = Math.cos(rY);
  const sinY = Math.sin(rY);
  const x2 = x1;
  const y2 = y1 * cosY - z1 * sinY;
  const z2 = y1 * sinY + z1 * cosY;

  return {
    x: width / 2 + x2 * scale,
    y: height / 2 - y2 * scale,
    isFront: z2 > 0,
    depth: z2,
  };
}

export function normalizeLongitude(deg: number): number {
  let next = ((deg + 180) % 360 + 360) % 360 - 180;
  if (next === -180) next = 180;
  return next;
}

export function shortestAngleDelta(fromDeg: number, toDeg: number): number {
  return ((toDeg - fromDeg + 540) % 360) - 180;
}

export function computeGlobeFocusTarget(params: {
  activeCenter: ResourceCenter | null;
  filteredCenters: ResourceCenter[];
  selectedCountry: ResourceCountryFilter;
  selectedCity: string;
}): GlobeFocusTarget {
  const { activeCenter, filteredCenters, selectedCountry, selectedCity } = params;

  if (activeCenter) {
    return {
      rotateX: normalizeLongitude(-activeCenter.longitude),
      rotateY: Math.max(-80, Math.min(80, activeCenter.latitude)),
      scale: 235,
      label: activeCenter.name.split(' ')[0],
    };
  }

  if (filteredCenters.length === 1) {
    const only = filteredCenters[0];
    return {
      rotateX: normalizeLongitude(-only.longitude),
      rotateY: Math.max(-80, Math.min(80, only.latitude)),
      scale: 225,
      label: only.name.split(' ')[0],
    };
  }

  if (filteredCenters.length > 1) {
    // Spherical centroid handles antimeridian / global spread cleanly
    let sumX = 0;
    let sumY = 0;
    let sumZ = 0;
    let minLat = 90;
    let maxLat = -90;
    let minLng = 180;
    let maxLng = -180;

    for (const c of filteredCenters) {
      const phi = (c.latitude * Math.PI) / 180;
      const lam = (c.longitude * Math.PI) / 180;
      sumX += Math.cos(phi) * Math.cos(lam);
      sumY += Math.cos(phi) * Math.sin(lam);
      sumZ += Math.sin(phi);
      if (c.latitude < minLat) minLat = c.latitude;
      if (c.latitude > maxLat) maxLat = c.latitude;
      if (c.longitude < minLng) minLng = c.longitude;
      if (c.longitude > maxLng) maxLng = c.longitude;
    }

    const norm = Math.hypot(sumX, sumY, sumZ);
    const centerLat = norm > 1e-6 ? (Math.atan2(sumZ, Math.hypot(sumX, sumY)) * 180) / Math.PI : 32;
    const centerLng = norm > 1e-6 ? (Math.atan2(sumY, sumX) * 180) / Math.PI : 114;

    const span = Math.max(maxLat - minLat, maxLng - minLng);
    let targetScale = 160;
    if (span < 3) targetScale = 220;
    else if (span < 12) targetScale = 200;
    else if (span < 30) targetScale = 185;
    else targetScale = 158;

    const areaLabel =
      selectedCountry === '全部'
        ? `全球 (${filteredCenters.length} 家)`
        : selectedCountry === '中国' && selectedCity !== '全部'
          ? `中国 · ${selectedCity} (${filteredCenters.length} 家)`
          : `${selectedCountry} (${filteredCenters.length} 家)`;

    return {
      rotateX: normalizeLongitude(-centerLng),
      rotateY: Math.max(-80, Math.min(80, centerLat)),
      scale: targetScale,
      label: areaLabel,
    };
  }

  // Fallback when filter combination yields 0 results
  if (selectedCountry === '中国' && selectedCity !== '全部' && CHINA_CITY_COORDS[selectedCity]) {
    const coord = CHINA_CITY_COORDS[selectedCity];
    return {
      rotateX: normalizeLongitude(-coord.lng),
      rotateY: coord.lat,
      scale: 210,
      label: `中国 · ${selectedCity} (0 家)`,
    };
  }

  const fallback = COUNTRY_FOCUS_COORDS[selectedCountry] || COUNTRY_FOCUS_COORDS['全部'];
  return {
    rotateX: normalizeLongitude(-fallback.lng),
    rotateY: fallback.lat,
    scale: fallback.scale,
    label: selectedCountry === '全部' ? '全球 (0 家)' : `${selectedCountry} (0 家)`,
  };
}

export function matchesCountryBound(selectedCountry: ResourceCountryFilter, boundName: string): boolean {
  const map: Record<string, ResourceCountryFilter> = {
    China: '中国',
    USA: '美国',
    Japan: '日本',
    Germany: '德国',
    'South Korea': '韩国',
    Netherlands: '荷兰',
    Italy: '意大利',
    France: '法国',
    'United Kingdom': '英国',
  };
  return map[boundName] === selectedCountry;
}
