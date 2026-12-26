import React, { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Building2, ExternalLink, FlaskConical, LoaderCircle, Newspaper, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { groups, levels, matchesTherapy, reviewedOn, therapies, type Therapy } from '../lib/therapyEvidence';
import {
  loadPublicTrialsSnapshot,
  matchNewsForTherapy,
  matchTrialsForTherapy,
  textValue,
  type DiseaseCode,
  type TrialRow,
} from '../lib/clinicalTrialsStore';
import type { OSINTItem } from '../types';

const DISEASE_LABELS: Record<DiseaseCode, [string, string]> = {
  pancreatic: ['胰腺癌', 'Pancreatic'],
  lung: ['肺癌', 'Lung'],
  ovarian: ['卵巢癌', 'Ovarian'],
  breast: ['乳腺癌', 'Breast'],
  biliary: ['胆道癌', 'Biliary'],
  gastric: ['胃癌', 'Gastric'],
};

export default function HotspotDrugsView({
  items = [],
  onOpenTrials,
  onSnapshot,
}: {
  items?: OSINTItem[];
  onOpenTrials?: (query: string, disease?: DiseaseCode | 'all') => void;
  onSnapshot?: (date: string) => void;
}) {
  const { i18n } = useTranslation();
  const lang = i18n.language === 'en' ? 1 : 0;
  const label = (zh: string, en: string) => lang ? en : zh;
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState<Therapy['group'] | 'all'>('all');
  const [selected, setSelected] = useState(therapies[0]);
  const [trialRows, setTrialRows] = useState<TrialRow[]>([]);
  const [snapshotDate, setSnapshotDate] = useState('');
  const [trialsLoading, setTrialsLoading] = useState(true);
  const [trialsError, setTrialsError] = useState('');
  const [showAllTrials, setShowAllTrials] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setTrialsLoading(true);
      setTrialsError('');
      try {
        const snapshot = await loadPublicTrialsSnapshot();
        if (!cancelled) {
          setTrialRows(snapshot.rows);
          setSnapshotDate(snapshot.snapshotDate);
          if (snapshot.snapshotDate) onSnapshot?.(snapshot.snapshotDate);
        }
      } catch (cause) {
        if (!cancelled) setTrialsError(cause instanceof Error ? cause.message : String(cause));
      } finally {
        if (!cancelled) setTrialsLoading(false);
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [onSnapshot]);

  const matches = therapies.filter(d => matchesTherapy(d, query));
  const rows = matches.filter(d => group === 'all' || d.group === group);
  const current = rows.includes(selected) ? selected : rows[0];
  const filters = ['all', ...Object.keys(groups)] as const;
  const hint = label('按药名、靶点或登记号检索', 'Search by name, target or trial ID');

  useEffect(() => {
    setShowAllTrials(false);
  }, [current?.name]);

  const trialSummaryByDrug = useMemo(() => {
    const map = new Map<string, ReturnType<typeof matchTrialsForTherapy>>();
    if (!trialRows.length) return map;
    for (const drug of therapies) {
      map.set(drug.name, matchTrialsForTherapy(drug, trialRows));
    }
    return map;
  }, [trialRows]);

  const currentTrialMatch = current ? trialSummaryByDrug.get(current.name) : undefined;
  const currentNews = useMemo(
    () => (current ? matchNewsForTherapy(current, items, 5) : []),
    [current, items]
  );
  const visibleTrials = currentTrialMatch
    ? (showAllTrials ? currentTrialMatch.trials : currentTrialMatch.trials.slice(0, 6))
    : [];

  return <section className="space-y-5" id="hotspot-drugs-view-main">
    <header className="flex flex-wrap justify-between items-baseline gap-2">
      <h2 className="text-xl font-semibold text-zinc-100">{label('胰腺癌药物与疗法追踪', 'Pancreatic cancer therapies')}</h2>
      <p className="text-xs text-zinc-400">
        {label('人工核对', 'Reviewed')} · <time dateTime={reviewedOn}>{reviewedOn}</time>
        {snapshotDate && <> · {label('临床快照', 'Trial snapshot')} <time dateTime={snapshotDate}>{snapshotDate}</time></>}
      </p>
    </header>
    <div className="flex flex-wrap gap-3 items-center">
      <label className="flex flex-1 min-w-0 basis-64 items-center gap-2 px-3 rounded-lg bg-zinc-900 border border-white/10">
        <Search className="w-4 h-4 text-zinc-400 shrink-0" />
        <input type="search" className="w-full min-w-0 py-2.5 text-sm text-zinc-100" value={query}
          placeholder={hint} aria-label={hint} onChange={event => setQuery(event.target.value)} />
      </label>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={label('治疗类型', 'Treatment class')}>
        {filters.map(key => <button key={key} type="button" aria-pressed={group === key}
          onClick={() => setGroup(key as typeof group)} className="action-choice rounded-lg px-3 py-2 text-xs">
          {key === 'all' ? label('全部', 'All') : key === 'adc' ? 'ADC' : groups[key][lang]}
          <span className="ml-1.5 tabular-nums">{matches.filter(d => key === 'all' || d.group === key).length}</span>
        </button>)}
      </div>
    </div>
    {!current ? <div role="status" className="py-8 text-sm text-zinc-400">
      {label('当前分类没有匹配结果。', 'No matches in this category.')}
      <button type="button" className="action-link ml-2" onClick={() => { setQuery(''); setGroup('all'); }}>
        {label('重置筛选', 'Clear filters')}
      </button>
    </div> : <div className="grid md:grid-cols-[minmax(16rem,34%)_1fr] items-start gap-5">
      <div className="space-y-1.5 max-h-56 md:max-h-[60vh] overflow-y-auto p-1.5" aria-label={label('药物列表', 'Therapy list')}>
        {rows.map(drug => {
          const summary = trialSummaryByDrug.get(drug.name);
          return <button type="button" key={drug.name} aria-pressed={drug === current}
            onClick={() => setSelected(drug)} className="action-choice w-full block rounded-xl border p-3 text-left">
            <div className="flex items-start justify-between gap-2">
              <strong className="block text-sm">{drug.name}</strong>
              {summary && summary.trials.length > 0 && (
                <span className="shrink-0 rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] tabular-nums text-zinc-300">
                  {summary.trials.length} {label('项试验', 'trials')}
                </span>
              )}
            </div>
            <span className="block text-xs mt-1">{drug.target} · {groups[drug.group][lang]}</span>
          </button>;
        })}
      </div>
      <article className="rounded-2xl bg-zinc-950/60 border border-white/10 p-5 md:p-7 space-y-5" aria-live="polite">
        <div className="flex flex-wrap gap-2 items-center text-xs">
          <span className="text-zinc-400">{groups[current.group][lang]}</span>
          <span className={['negative','exploratory','external'].includes(current.level) ? 'text-amber-300' : 'text-(--choice)'}>
            {levels[current.level][lang]}
          </span>
        </div>
        <div>
          <h3 className="text-xl font-semibold text-zinc-100">{current.name}</h3>
          <p className="mt-2 text-sm font-mono text-(--choice)">{current.target}</p>
        </div>
        <p className="text-sm leading-7 text-zinc-200">{current.evidence[lang]}</p>
        <div className="border-t border-white/10 pt-4">
          <h4 className="text-xs text-zinc-400 mb-3">{label('研究与监管来源', 'Research and regulatory sources')}</h4>
          <div className="flex gap-2 flex-wrap">
            {current.refs.map(([title, url]) => <a key={url} href={url} target="_blank" rel="noreferrer"
              className="action-secondary border inline-flex items-center gap-2 text-xs px-3 py-2 rounded-lg">
              {title}<ExternalLink className="h-3.5 w-3.5" />
            </a>)}
          </div>
        </div>

        <div className="border-t border-white/10 pt-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-(--choice)" />
              <h4 className="text-xs font-medium text-zinc-200">
                {label('关联临床试验登记', 'Linked clinical trial records')}
              </h4>
              {!trialsLoading && currentTrialMatch && (
                <span className="text-xs text-zinc-400 tabular-nums">
                  {label(
                    `共 ${currentTrialMatch.trials.length} 条（胰腺癌 ${currentTrialMatch.pancreaticCount} · 招募中 ${currentTrialMatch.recruitingCount} · 含中国中心 ${currentTrialMatch.chinaCount}）`,
                    `${currentTrialMatch.trials.length} matched (Pancreatic ${currentTrialMatch.pancreaticCount} · Recruiting ${currentTrialMatch.recruitingCount} · China sites ${currentTrialMatch.chinaCount})`
                  )}
                </span>
              )}
            </div>
            {onOpenTrials && currentTrialMatch && (
              <button
                type="button"
                onClick={() => onOpenTrials(
                  currentTrialMatch.primaryQuery,
                  currentTrialMatch.pancreaticCount > 0 ? 'pancreatic' : 'all'
                )}
                className="action-secondary inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs"
              >
                {label('在临床试验大厅查看', 'Open in Clinical Trials')}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {trialsLoading && (
            <p className="flex items-center gap-2 text-xs text-zinc-400">
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
              {label('正在从 CloudBase 快照匹配临床登记…', 'Matching against the public CloudBase trial snapshot…')}
            </p>
          )}
          {!trialsLoading && trialsError && (
            <p className="text-xs text-amber-300">
              {label(`临床快照暂不可用：${trialsError}`, `Trial snapshot unavailable: ${trialsError}`)}
            </p>
          )}
          {!trialsLoading && !trialsError && currentTrialMatch && currentTrialMatch.trials.length === 0 && (
            <p className="text-xs text-zinc-400">
              {label(
                '当前 9,918 条快照中未匹配到该药物的直接登记记录，可点击上方官方研究链接核对最新状态。',
                'No direct matches in the current 9,918-row snapshot. Use the cited registry links above for live status.'
              )}
            </p>
          )}
          {!trialsLoading && !trialsError && visibleTrials.length > 0 && (
            <div className="space-y-2.5">
              {visibleTrials.map((item) => {
                const sponsor = textValue(item.row.payload.sponsor);
                const diseaseName = DISEASE_LABELS[item.row.disease_code]?.[lang] || item.row.disease_code;
                const isCrossCancer = item.row.disease_code !== 'pancreatic';
                return (
                  <div
                    key={item.row.record_key}
                    className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                          <span className="rounded bg-white/5 px-1.5 py-0.5 font-mono text-zinc-200">
                            {item.row.source_id} · {item.row.registry_id}
                          </span>
                          <span className={isCrossCancer ? 'rounded bg-amber-500/10 px-1.5 py-0.5 text-amber-300' : 'rounded bg-white/5 px-1.5 py-0.5 text-zinc-300'}>
                            {diseaseName}{isCrossCancer ? label('（跨癌种）', ' (cross-cancer)') : ''}
                          </span>
                          {item.row.phase && <span>{item.row.phase}</span>}
                          {item.row.status && (
                            <span className={item.isRecruiting ? 'text-teal-300 font-medium' : 'text-zinc-300'}>
                              {item.row.status}
                            </span>
                          )}
                          {item.displayDate && <span className="tabular-nums">{item.displayDate}</span>}
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-zinc-100 leading-snug">{item.row.title}</p>
                      </div>
                      {item.row.source_url && (
                        <a
                          href={item.row.source_url}
                          target="_blank"
                          rel="noreferrer"
                          className="action-link inline-flex shrink-0 items-center gap-1 text-xs"
                        >
                          {label('登记页', 'Registry')}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                    {(sponsor || item.cnSites) && (
                      <div className="space-y-1 text-xs text-zinc-400">
                        {sponsor && <p>{label('申办方', 'Sponsor')} · {sponsor}</p>}
                        {item.cnSites && (
                          <p className="flex items-start gap-1.5 text-zinc-300">
                            <Building2 className="h-3.5 w-3.5 mt-0.5 shrink-0 text-zinc-400" />
                            <span>{item.cnSites}</span>
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
              {currentTrialMatch && currentTrialMatch.trials.length > 6 && (
                <button
                  type="button"
                  onClick={() => setShowAllTrials((prev) => !prev)}
                  className="action-link text-xs"
                >
                  {showAllTrials
                    ? label('收起部分试验', 'Show fewer trials')
                    : label(`展开全部 ${currentTrialMatch.trials.length} 条关联试验`, `Show all ${currentTrialMatch.trials.length} matched trials`)}
                </button>
              )}
            </div>
          )}
        </div>

        <div className="border-t border-white/10 pt-4 space-y-2.5">
          <div className="flex items-center gap-2">
            <Newspaper className="h-4 w-4 text-(--choice)" />
            <h4 className="text-xs font-medium text-zinc-200">
              {label('相关最新研究进展', 'Related research updates')}
            </h4>
          </div>
          {currentNews.length === 0 ? (
            <p className="text-xs text-zinc-400">
              {label('当前情报流中暂无直接匹配的新增报道或论文。', 'No direct matches in the current intelligence feed.')}
            </p>
          ) : (
            <ul className="space-y-2">
              {currentNews.map((news) => (
                <li key={news.id} className="rounded-lg border border-white/10 bg-white/[0.02] px-3 py-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium text-zinc-100 leading-snug">{news.title}</p>
                      <p className="mt-1 text-[11px] text-zinc-400">
                        {news.source} · {news.publishedAt?.slice(0, 10) || ''} · {label('循证', 'Evidence')} {news.evidenceLevel}
                      </p>
                    </div>
                    {news.url && (
                      <a
                        href={news.url}
                        target="_blank"
                        rel="noreferrer"
                        className="action-link inline-flex shrink-0 items-center gap-1 text-xs"
                      >
                        {label('原文', 'Source')}
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <p className="text-xs leading-5 text-zinc-400">
          {label('标签说明所引证据。研究登记不代表正在招募，海外批准不代表国内获批。疗效需结合治疗线次、样本量和生物标志物解读。',
            'Labels describe the cited evidence. Registration does not imply active recruitment. Local approval may differ. Interpret outcomes by treatment line, cohort size and biomarker.')}
        </p>
      </article>
    </div>}
  </section>;
}
