import { cloudPublicDatabase } from '../lib/accountRegion';
import PublicTranslation from './PublicTranslation';
import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ExternalLink, LoaderCircle, Search } from 'lucide-react';
import {
  cleanSiteSummary,
  loadPublicTrialsSnapshot,
  stringList,
  textValue,
  type DiseaseCode,
  type TrialRow,
} from '../lib/clinicalTrialsStore';
import { LanguageCode } from '../translations';

const PAGE_SIZE = 20;
const DISEASES: Array<{ id: DiseaseCode | 'all'; zh: string; en: string }> = [
  { id: 'all', zh: '全部癌种', en: 'All cancers' },
  { id: 'pancreatic', zh: '胰腺癌', en: 'Pancreatic' },
  { id: 'lung', zh: '肺癌', en: 'Lung' },
  { id: 'ovarian', zh: '卵巢癌', en: 'Ovarian' },
  { id: 'breast', zh: '乳腺癌', en: 'Breast' },
  { id: 'biliary', zh: '胆道癌', en: 'Biliary' },
  { id: 'gastric', zh: '胃癌', en: 'Gastric' },
];

const text = textValue;
const strings = stringList;

function searchText(row: TrialRow) {
  const p = row.payload;
  const content = [
    row.title, row.registry_id, row.source_id, row.status, row.phase,
    p.protocol, p.subtype, p.sponsor, p.cnSites, p.note, p.kind,
    ...strings(p.conditions), ...strings(p.countries), ...strings(p.modalities),
    ...strings(p.targets), ...strings(p.drugs),
  ].filter(Boolean).join(' ').toLocaleLowerCase();
  return content;
}

const countryNames: Record<string, string> = {
  China: '中国（含港澳台）', 'United States': '美国', France: '法国', Spain: '西班牙', 'South Korea': '韩国',
  Italy: '意大利', Canada: '加拿大', Australia: '澳大利亚', 'United Kingdom': '英国', Japan: '日本',
  Germany: '德国', Belgium: '比利时', Netherlands: '荷兰', Taiwan: '中国台湾', 'Hong Kong': '中国香港',
};
const defaults = { source: '', country: '', target: '', status: '' };
type Filter = keyof typeof defaults;
const keys = Object.keys(defaults) as Filter[];

function indexRow(row: TrialRow) {
  const countries = new Set(strings(row.payload.countries).flatMap(c => c.split('、'))
    .map(c => c.trim() === '中国' ? 'China' : c.trim()).filter(c => c && c !== '国际多中心'));
  if (row.payload.cn === true) countries.add('China');
  const targets = strings(row.payload.targets).flatMap(tag =>
    /HER2|BRCA|PARP|KRAS|MET|RET|ALK|ROS1|TROP2|CLDN|PI3K|AKT|mTOR|CDK/i.test(tag)
      ? tag.split(/\s+\/\s+/).map(part => part === 'G12C' ? 'KRAS G12C' : part) : [tag]);
  return {
    row, search: searchText(row),
    date: text(row.payload.date) || row.first_registered_on || '',
    source: [row.source_id], country: [...countries], status: row.status ? [row.status] : [],
    target: [...new Set(targets)],
  };
}

export default function ClinicalTrialsView({
  language,
  cloudSignedIn,
  onSnapshot,
  initialQuery,
  initialDisease,
  onConsumeInitialFilter,
}: {
  language: LanguageCode;
  cloudSignedIn?: boolean;
  onSnapshot: (date: string) => void;
  initialQuery?: string;
  initialDisease?: DiseaseCode | 'all';
  onConsumeInitialFilter?: () => void;
}) {
  const english = language === 'EN';
  const [trials, setTrials] = useState<TrialRow[]>([]);
  const [relatedIds, setRelatedIds] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [disease, setDisease] = useState<DiseaseCode | 'all'>(initialDisease ?? 'all');
  const [query, setQuery] = useState(initialQuery ?? '');
  const [filters, setFilters] = useState(defaults);
  const [expanded, setExpanded] = useState<Partial<Record<Filter, boolean>>>({});
  const [page, setPage] = useState(1);

  useEffect(() => {
    if (initialQuery === undefined && initialDisease === undefined) return;
    if (initialQuery !== undefined) setQuery(initialQuery);
    if (initialDisease !== undefined) setDisease(initialDisease);
    setFilters(defaults);
    setPage(1);
    onConsumeInitialFilter?.();
  }, [initialQuery, initialDisease, onConsumeInitialFilter]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const snapshot = await loadPublicTrialsSnapshot();
        if (!cancelled) {
          setTrials(snapshot.rows);
          setRelatedIds(snapshot.relatedIds);
        }
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  const index = useMemo(() => trials.map(indexRow).sort((a, b) =>
    b.date.localeCompare(a.date) || a.row.record_key.localeCompare(b.row.record_key)), [trials]);
  const { filtered, facets } = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    const pool = index.filter(item => (disease === 'all' || item.row.disease_code === disease) && item.search.includes(term));
    const matches = (item: ReturnType<typeof indexRow>, skip?: Filter) =>
      keys.every(key => key === skip || !filters[key] || item[key].includes(filters[key]));
    const facets = keys.map(key => {
      const candidates = pool.filter(item => matches(item, key));
      const counts = new Map<string, number>();
      if (filters[key]) counts.set(filters[key], 0);
      for (const item of candidates) {
        for (const value of item[key]) counts.set(value, (counts.get(value) ?? 0) + 1);
      }
      const rank = (value: string) => {
        if (filters[key] === value) return -2;
        if (key === 'country' && value === 'China') return -1;
        if (key === 'target' && /KRAS|HER2|EGFR|BRCA|CLDN|ALK|VEGF|MET|TROP2/.test(value)) return -1;
        return 0;
      };
      const options = [...counts].sort(([a, n], [b, m]) => rank(a) - rank(b) || m - n);
      return { key, options, total: candidates.length };
    });
    return { filtered: pool.filter(item => matches(item)).map(item => item.row), facets };
  }, [index, disease, query, filters]);

  useEffect(() => setPage(1), [disease, query, filters]);

  const snapshotDate = trials.reduce((latest, item) => item.snapshot_date > latest ? item.snapshot_date : latest, '');
  useEffect(() => onSnapshot(snapshotDate), [snapshotDate, onSnapshot]);
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const [translated, setTranslated] = useState<Record<string,{title:string;title_zh:string}>>({});
  const visibleKeys = english ? '' : visible.filter(row=>row.source_id === 'NCT').map(row=>row.record_key).join(',');
  useEffect(() => {
    if (!visibleKeys) return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const db = await cloudPublicDatabase();
        const {data,error} = await db.from('v1_trial_titles_zh').select('record_key,title,title_zh').in('record_key',visibleKeys.split(','));
        if (!error && active) setTranslated(Object.fromEntries(data.map(row=>[row.record_key,row])));
      } catch { /* The original title and local translation remain available. */ }
    },200);
    return () => { active=false; clearTimeout(timer); };
  }, [visibleKeys]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const label = (zh: string, en: string) => english ? en : zh;

  const titles = {
    source: label('登记来源', 'Source'), country: label('国家 / 地区', 'Country / region'),
    target: label('代表靶点 / 主题', 'Target / topic'), status: label('招募状态', 'Recruitment'),
  };
  return (
    <section className="mx-auto max-w-7xl space-y-5">
      <header className="rounded-2xl border border-white/10 bg-zinc-950/75 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>

            <h1 className="mt-2 text-2xl font-semibold text-white">{label('临床试验登记', 'Clinical trials')}</h1>
            <p className="mt-1 text-sm text-zinc-400">
              {loading ? label('正在读取 CloudBase 公共登记快照…', 'Loading the public CloudBase registry snapshot…') :
                label(`共 ${trials.length.toLocaleString()} 条 · 数据快照 ${snapshotDate || '日期未知'}`, `${trials.length.toLocaleString()} records · snapshot ${snapshotDate || 'date unknown'}`)}
            </p>
          </div>
          {disease === 'all' && <p className="text-sm text-zinc-400">{label('当前展示六癌种快照，可选择胰腺癌单独查看。', 'Showing six cancers. Select Pancreatic to narrow the list.')}</p>}
          <div className="flex flex-wrap gap-2">
            {DISEASES.map(item => (
              <button key={item.id} type="button" aria-pressed={disease === item.id} onClick={() => setDisease(item.id)}
                className="action-choice min-h-10 rounded-full border px-3 py-1.5 text-xs transition">
                {english ? item.en : item.zh}
              </button>
            ))}
          </div>
        </div>
        <label className="mt-5 flex max-w-2xl items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-zinc-400">
          <Search className="h-4 w-4 shrink-0" />
          <input type="search" aria-label={label('检索登记', 'Search trials')} value={query} onChange={event => setQuery(event.target.value)}
            placeholder={label('搜索登记号、药物、靶点、方案号、机构或关键词', 'Search registry ID, drug, target, protocol, center, or keyword')}
            className="w-full bg-transparent text-sm text-white placeholder:text-zinc-400" />
        </label>
        {!loading && !error && <>
          {facets.map(({key, options, total}) => {
            const limit = key === 'country' || key === 'target' ? 8 : options.length;
            return <div className="trial-filter" role="group" aria-label={titles[key]} key={key}>
              <strong>{titles[key]}</strong>
              {([['', total], ...options.slice(0, expanded[key] ? undefined : limit)] as [string, number][]).map(([value, count]) =>
                <button type="button" key={value} aria-pressed={filters[key] === value}
                  onClick={() => setFilters({...filters, [key]: filters[key] === value ? '' : value})}>
                  {value ? (key === 'country' && !english ? countryNames[value] || value : value) : label('全部', 'All')}
                  <span className="text-xs">{count}</span>
                </button>)}
              {options.length > limit && <button type="button" aria-expanded={!!expanded[key]}
                onClick={() => setExpanded({...expanded, [key]: !expanded[key]})}>
                {expanded[key] ? label('收起', 'Less') : label('更多', 'More')}
              </button>}
            </div>;
          })}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/10 pt-3 text-sm">
            <span role="status">{label('匹配登记', 'Matches')} {filtered.length.toLocaleString()} · {label('按登记展示日期从新到旧', 'Newest registry date first')}</span>
            <button type="button" className="action-link py-2 underline underline-offset-4" onClick={() => {
              setQuery(''); setDisease('all'); setFilters(defaults); setExpanded({}); setPage(1);
            }}>{label('重置筛选', 'Reset filters')}</button>
          </div>
        </>}
      </header>

      {error && <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div><strong>{label('临床快照暂不可用', 'Trial snapshot is unavailable')}</strong><p className="mt-1 break-words text-amber-100/70">{error}</p></div>
      </div>}
      {loading && <div className="flex items-center gap-2 py-10 text-sm text-zinc-400"><LoaderCircle className="h-4 w-4 animate-spin" />{label('读取分批进行中', 'Reading in bounded pages')}</div>}
      {!loading && !error && visible.length === 0 && <div className="rounded-xl border border-white/10 p-8 text-center text-sm text-zinc-400">{label('没有匹配的登记记录。', 'No matching registry records.')}</div>}

      <div className="grid gap-3">
        {visible.map(row => {
          const cached = translated[row.record_key];
          const titleZh = !english && cached?.title === row.title ? cached.title_zh : undefined;
          const p = row.payload;
          const conditions = strings(p.conditions);
          const countries = strings(p.countries);
          const modalities = strings(p.modalities);
          const keywords = strings(p.targets);
          const interventions = strings(p.drugs);
          const siteSummary = cleanSiteSummary(p.cnSites);
          const sourceDate = text(p.date) || row.first_registered_on || '';
          const linkedIds = relatedIds[row.record_key] || [];
          const related = linkedIds.length ? linkedIds.join(', ') : text(p.other);
          return <article key={row.record_key} className="wrap-anywhere rounded-2xl border border-white/10 bg-zinc-950/65 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold leading-6 text-zinc-100">{row.title || text(p.title) || label('未提供标题', 'Title unavailable')}</h2>
                <PublicTranslation trial translationZh={titleZh} glmPretranslated={!!titleZh}
                  liveTrial={cloudSignedIn && row.source_id === 'NCT' && !english} id={row.record_key} title={row.title || text(p.title)} />
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="rounded-md bg-white/5 px-2 py-1">{DISEASES.find(d => d.id === row.disease_code)?.[english ? 'en' : 'zh']} · {row.source_id} · {row.registry_id}</span>
                  {row.phase && <span>{row.phase}</span>}
                  {row.status && <span className="text-teal-300">{row.status}</span>}
                  {sourceDate && <span>{text(p.label) || label('日期', 'Date')}: {sourceDate}</span>}
                </div>
              </div>
              {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="action-secondary inline-flex shrink-0 items-center gap-1 rounded-lg border px-3 py-2 text-xs">
                {label('登记来源', 'Registry source')}<ExternalLink className="h-3.5 w-3.5" />
              </a>}
            </div>
            <div className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              <p><span className="text-zinc-400">{label('适应症/疾病', 'Indication / condition')}</span><span className="ml-2 text-zinc-200">{conditions.join(' · ') || label('未注明', 'Not provided')}</span></p>
              <p><span className="text-zinc-400">{label('登记机构/申办方', 'Sponsor')}</span><span className="ml-2 text-zinc-200">{text(p.sponsor) || label('未注明', 'Not provided')}</span></p>
              <p><span className="text-zinc-400">{label('国家/地区', 'Countries / regions')}</span><span className="ml-2 text-zinc-200">{countries.join('、') || label('未核实', 'Unverified')}</span></p>
              <p><span className="text-zinc-400">{label('试验方案号', 'Protocol')}</span><span className="ml-2 text-zinc-200">{text(p.protocol) || label('未注明', 'Not provided')}</span></p>
            </div>
            {siteSummary && <p className="mt-3 text-sm"><span className="text-zinc-400">{label('国内中心摘要', 'China site summary')}</span><span className="ml-2 text-zinc-200">{siteSummary}</span></p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[text(p.subtype), ...modalities, ...keywords].filter(Boolean).map((tag, index) => <span key={`${tag}-${index}`} className="max-w-full wrap-anywhere rounded-lg border border-white/10 bg-white/[0.025] px-2 py-1 text-xs text-zinc-400">{tag}</span>)}
              {related && <span className="rounded-full border border-sky-500/20 bg-sky-500/5 px-2 py-1 text-[11px] text-sky-300">{label('关联登记', 'Related registry')}: {related}</span>}
            </div>
            {interventions.length > 0 && <p className="mt-3 text-sm leading-relaxed wrap-anywhere">
              <span className="mr-2 text-zinc-400">{label('干预措施', 'Interventions')}</span>{interventions.join(' · ')}
            </p>}
            {text(p.note) && <p className="mt-3 border-t border-white/5 pt-3 text-xs text-zinc-400">{text(p.note)}</p>}
          </article>;
        })}
      </div>

      {!loading && filtered.length > PAGE_SIZE && <div role="navigation" aria-label={label('登记分页', 'Trial pages')} className="flex flex-wrap items-center justify-center gap-4 py-3 text-sm text-zinc-400">
        <button type="button" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="action-secondary rounded-lg border px-3 py-2 disabled:opacity-40">{label('上一页', 'Previous')}</button>
        <span aria-current="page" aria-live="polite">{page} / {pageCount} · {filtered.length.toLocaleString()}</span>
        <button type="button" disabled={page >= pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))} className="action-secondary rounded-lg border px-3 py-2 disabled:opacity-40">{label('下一页', 'Next')}</button>
      </div>}
    </section>
  );
}
