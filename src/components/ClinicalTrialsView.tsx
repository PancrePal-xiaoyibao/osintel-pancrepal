import React, { useEffect, useMemo, useState } from 'react';
import { AlertCircle, ExternalLink, LoaderCircle, Search } from 'lucide-react';
import { cloudPublicDatabase } from '../lib/accountRegion';
import { LanguageCode } from '../translations';

type DiseaseCode = 'pancreatic' | 'lung' | 'ovarian' | 'breast' | 'biliary' | 'gastric';

interface TrialRow {
  record_key: string;
  disease_code: DiseaseCode;
  source_id: string;
  registry_id: string;
  title: string;
  status: string | null;
  phase: string | null;
  first_registered_on: string | null;
  source_url: string | null;
  snapshot_date: string;
  payload: Record<string, unknown>;
}
interface TrialLinkRow {
  left_record_key: string;
  right_record_key: string;
}

const PAGE_SIZE = 20;
const READ_PAGE_SIZE = 1000;
const DISEASES: Array<{ id: DiseaseCode | 'all'; zh: string; en: string }> = [
  { id: 'all', zh: '全部癌种', en: 'All cancers' },
  { id: 'pancreatic', zh: '胰腺癌', en: 'Pancreatic' },
  { id: 'lung', zh: '肺癌', en: 'Lung' },
  { id: 'ovarian', zh: '卵巢癌', en: 'Ovarian' },
  { id: 'breast', zh: '乳腺癌', en: 'Breast' },
  { id: 'biliary', zh: '胆道癌', en: 'Biliary' },
  { id: 'gastric', zh: '胃癌', en: 'Gastric' },
];

function text(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string' && item.length > 0) : [];
}

function matchesQuery(row: TrialRow, query: string) {
  const p = row.payload;
  const content = [
    row.title, row.registry_id, row.source_id, row.status, row.phase,
    p.protocol, p.subtype, p.sponsor, p.cnSites, p.note, p.kind,
    ...strings(p.conditions), ...strings(p.countries), ...strings(p.modalities),
    ...strings(p.targets), ...strings(p.drugs),
  ].filter(Boolean).join(' ').toLocaleLowerCase();
  return content.includes(query);
}

export default function ClinicalTrialsView({ language }: { language: LanguageCode }) {
  const english = language === 'EN';
  const [trials, setTrials] = useState<TrialRow[]>([]);
  const [relatedIds, setRelatedIds] = useState<Record<string, string[]>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [disease, setDisease] = useState<DiseaseCode | 'all'>('all');
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const db = await cloudPublicDatabase();
        const rows: TrialRow[] = [];
        for (let offset = 0; ; offset += READ_PAGE_SIZE) {
          const result = await db.from('osintel_trial_entries')
            .select('record_key,disease_code,source_id,registry_id,title,status,phase,first_registered_on,source_url,snapshot_date,payload')
            .range(offset, offset + READ_PAGE_SIZE - 1);
          if (result?.error) throw result.error;
          const batch = Array.isArray(result?.data) ? result.data as TrialRow[] : [];
          rows.push(...batch);
          if (batch.length < READ_PAGE_SIZE) break;
        }
        const idsByKey = new Map(rows.map(row => [row.record_key, row.registry_id]));
        const related: Record<string, string[]> = {};
        try {
          for (let offset = 0; ; offset += READ_PAGE_SIZE) {
            const result = await db.from('osintel_trial_registry_links')
              .select('left_record_key,right_record_key')
              .range(offset, offset + READ_PAGE_SIZE - 1);
            if (result?.error) break; // The forward migration may not have been applied yet.
            const batch = Array.isArray(result?.data) ? result.data as TrialLinkRow[] : [];
            for (const link of batch) {
              const leftId = idsByKey.get(link.left_record_key);
              const rightId = idsByKey.get(link.right_record_key);
              if (leftId && rightId) {
                (related[link.left_record_key] ??= []).push(rightId);
                (related[link.right_record_key] ??= []).push(leftId);
              }
            }
            if (batch.length < READ_PAGE_SIZE) break;
          }
        } catch {
          // Keep source-provided payload links until the migration is available.
        }
        if (!cancelled) setTrials(rows);
        if (!cancelled) setRelatedIds(related);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLocaleLowerCase();
    return trials.filter(row => (disease === 'all' || row.disease_code === disease) && (!normalized || matchesQuery(row, normalized)))
      .sort((a, b) => text(b.payload.date || b.first_registered_on).localeCompare(text(a.payload.date || a.first_registered_on)));
  }, [trials, disease, query]);

  useEffect(() => setPage(1), [disease, query]);

  const snapshotDate = trials.reduce((latest, item) => item.snapshot_date > latest ? item.snapshot_date : latest, '');
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const label = (zh: string, en: string) => english ? en : zh;

  return (
    <section className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
      <header className="rounded-2xl border border-white/10 bg-zinc-950/75 p-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-teal-300">OSIntel · Clinical Registry</p>
            <h1 className="mt-2 text-2xl font-semibold text-white">{label('临床试验登记', 'Clinical trials')}</h1>
            <p className="mt-1 text-sm text-zinc-400">
              {loading ? label('正在读取 CloudBase 公共登记快照…', 'Loading the public CloudBase registry snapshot…') :
                label(`共 ${trials.length.toLocaleString()} 条 · 数据快照 ${snapshotDate || '日期未知'}`, `${trials.length.toLocaleString()} records · snapshot ${snapshotDate || 'date unknown'}`)}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {DISEASES.map(item => (
              <button key={item.id} type="button" onClick={() => setDisease(item.id)}
                className={`rounded-full border px-3 py-1.5 text-xs transition ${disease === item.id ? 'border-teal-400/40 bg-teal-400/10 text-teal-200' : 'border-white/10 text-zinc-400 hover:bg-white/5'}`}>
                {english ? item.en : item.zh}
              </button>
            ))}
          </div>
        </div>
        <label className="mt-5 flex max-w-2xl items-center gap-2 rounded-xl border border-white/10 bg-black/20 px-3 py-2.5 text-zinc-400">
          <Search className="h-4 w-4 shrink-0" />
          <input value={query} onChange={event => setQuery(event.target.value)}
            placeholder={label('搜索登记号、药物、靶点、方案号、机构或关键词', 'Search registry ID, drug, target, protocol, center, or keyword')}
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-zinc-600" />
        </label>
      </header>

      {error && <div className="flex items-start gap-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-4 text-sm text-amber-200">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
        <div><strong>{label('临床快照暂不可用', 'Trial snapshot is unavailable')}</strong><p className="mt-1 break-words text-amber-100/70">{error}</p></div>
      </div>}
      {loading && <div className="flex items-center gap-2 py-10 text-sm text-zinc-400"><LoaderCircle className="h-4 w-4 animate-spin" />{label('读取分批进行中', 'Reading in bounded pages')}</div>}
      {!loading && !error && visible.length === 0 && <div className="rounded-xl border border-white/10 p-8 text-center text-sm text-zinc-400">{label('没有匹配的登记记录。', 'No matching registry records.')}</div>}

      <div className="grid gap-3">
        {visible.map(row => {
          const p = row.payload;
          const conditions = strings(p.conditions);
          const countries = strings(p.countries);
          const modalities = strings(p.modalities);
          const keywords = strings(p.targets);
          const interventions = strings(p.drugs);
          const siteSummary = text(p.cnSites);
          const sourceDate = text(p.date) || row.first_registered_on || '';
          const linkedIds = relatedIds[row.record_key] || [];
          const related = linkedIds.length ? linkedIds.join(', ') : text(p.other);
          return <article key={row.record_key} className="rounded-2xl border border-white/10 bg-zinc-950/65 p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <h2 className="text-base font-semibold leading-6 text-zinc-100">{row.title || text(p.title) || label('未提供标题', 'Title unavailable')}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                  <span className="rounded-md bg-white/5 px-2 py-1">{row.source_id} · {row.registry_id}</span>
                  {row.phase && <span>{row.phase}</span>}
                  {row.status && <span className="text-teal-300">{row.status}</span>}
                  {sourceDate && <span>{text(p.label) || label('日期', 'Date')}: {sourceDate}</span>}
                </div>
              </div>
              {row.source_url && <a href={row.source_url} target="_blank" rel="noreferrer" className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 px-3 py-2 text-xs text-zinc-300 hover:bg-white/5">
                {label('登记来源', 'Registry source')}<ExternalLink className="h-3.5 w-3.5" />
              </a>}
            </div>
            <div className="mt-4 grid gap-x-8 gap-y-2 text-sm sm:grid-cols-2">
              <p><span className="text-zinc-500">{label('适应症/疾病', 'Indication / condition')}</span><span className="ml-2 text-zinc-200">{conditions.join(' · ') || label('未注明', 'Not provided')}</span></p>
              <p><span className="text-zinc-500">{label('登记机构/申办方', 'Sponsor')}</span><span className="ml-2 text-zinc-200">{text(p.sponsor) || label('未注明', 'Not provided')}</span></p>
              <p><span className="text-zinc-500">{label('国家/地区', 'Countries / regions')}</span><span className="ml-2 text-zinc-200">{countries.join('、') || label('未核实', 'Unverified')}</span></p>
              <p><span className="text-zinc-500">{label('试验方案号', 'Protocol')}</span><span className="ml-2 text-zinc-200">{text(p.protocol) || label('未注明', 'Not provided')}</span></p>
            </div>
            {siteSummary && <p className="mt-3 text-sm"><span className="text-zinc-500">{label('国内中心摘要', 'China site summary')}</span><span className="ml-2 text-zinc-200">{siteSummary}</span></p>}
            <div className="mt-3 flex flex-wrap gap-1.5">
              {[text(p.subtype), ...modalities, ...keywords, ...interventions].filter(Boolean).map((tag, index) => <span key={`${tag}-${index}`} className="rounded-full border border-white/10 bg-white/[0.025] px-2 py-1 text-[11px] text-zinc-400">{tag}</span>)}
              {related && <span className="rounded-full border border-sky-500/20 bg-sky-500/5 px-2 py-1 text-[11px] text-sky-300">{label('关联登记', 'Related registry')}: {related}</span>}
            </div>
            {text(p.note) && <p className="mt-3 border-t border-white/5 pt-3 text-xs text-zinc-500">{text(p.note)}</p>}
          </article>;
        })}
      </div>

      {!loading && filtered.length > PAGE_SIZE && <div className="flex items-center justify-center gap-4 py-3 text-sm text-zinc-400">
        <button type="button" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">{label('上一页', 'Previous')}</button>
        <span>{page} / {pageCount} · {filtered.length.toLocaleString()}</span>
        <button type="button" disabled={page >= pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))} className="rounded-lg border border-white/10 px-3 py-2 disabled:opacity-40">{label('下一页', 'Next')}</button>
      </div>}
    </section>
  );
}
