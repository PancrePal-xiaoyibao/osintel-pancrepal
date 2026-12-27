import React, { useState, useEffect, useMemo } from 'react';
import {
  FileText,
  ExternalLink,
  Bookmark,
  Calendar,
  Info,
  Search,
  CheckCircle2,
  ShieldAlert,
  SlidersHorizontal,
  BookOpen,
  RefreshCw,
  AlertTriangle,
  Languages,
} from 'lucide-react';
import {
  BASELINE_GUIDELINES_SNAPSHOT,
  GuidelinesSnapshot,
  GuidelineRecord,
  loadGuidelinesSnapshot,
  normalizeGuidelineLocale,
} from '../lib/guidelinesData';

interface GuidelinesViewProps {
  language?: string;
}

type DisplayMode = 'zh' | 'en' | 'bilingual';

function formatCheckDate(iso: string | undefined, locale: 'zh' | 'en'): string {
  if (!iso) return locale === 'zh' ? '待核验' : 'Pending';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleDateString(locale === 'zh' ? 'zh-CN' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export default function GuidelinesView({ language = 'zh' }: GuidelinesViewProps) {
  const globalLocale = normalizeGuidelineLocale(language);
  const [displayMode, setDisplayMode] = useState<DisplayMode>(globalLocale);
  const [snapshot, setSnapshot] = useState<GuidelinesSnapshot>(BASELINE_GUIDELINES_SNAPSHOT);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRegion, setSelectedRegion] = useState('all');
  const [activeGuidelineId, setActiveGuidelineId] = useState<string>(
    BASELINE_GUIDELINES_SNAPSHOT.guidelines[0].id
  );

  useEffect(() => {
    setDisplayMode(globalLocale);
  }, [globalLocale]);

  useEffect(() => {
    let cancelled = false;
    loadGuidelinesSnapshot().then((loaded) => {
      if (!cancelled) {
        setSnapshot(loaded);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const uiLocale: 'zh' | 'en' = displayMode === 'en' ? 'en' : 'zh';
  const showZh = displayMode === 'zh' || displayMode === 'bilingual';
  const showEn = displayMode === 'en' || displayMode === 'bilingual';

  const regionOptions = useMemo(() => {
    const map = new Map<string, { zh: string; en: string }>();
    for (const g of snapshot.guidelines) {
      if (!map.has(g.regionKey)) {
        map.set(g.regionKey, {
          zh:
            g.regionKey === 'usa'
              ? '美国 (NCCN / ASCO)'
              : g.regionKey === 'europe'
                ? '欧洲 (ESMO)'
                : g.regionKey === 'uk'
                  ? '英国 (NICE)'
                  : g.regionKey === 'japan'
                    ? '日本 (JPS)'
                    : '中国 (CSCO / CACA)',
          en:
            g.regionKey === 'usa'
              ? 'United States (NCCN / ASCO)'
              : g.regionKey === 'europe'
                ? 'Europe (ESMO)'
                : g.regionKey === 'uk'
                  ? 'United Kingdom (NICE)'
                  : g.regionKey === 'japan'
                    ? 'Japan (JPS)'
                    : 'China (CSCO / CACA)',
        });
      }
    }
    return Array.from(map.entries());
  }, [snapshot.guidelines]);

  const filteredGuidelines = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return snapshot.guidelines.filter((g) => {
      const matchesRegion = selectedRegion === 'all' || g.regionKey === selectedRegion;
      if (!matchesRegion) return false;
      if (!q) return true;
      const haystack = [
        g.name,
        g.fullName.zh,
        g.fullName.en,
        g.latestVersion.zh,
        g.latestVersion.en,
        g.description.zh,
        g.description.en,
        ...g.tags.zh,
        ...g.tags.en,
        ...g.keyUpdates.zh,
        ...g.keyUpdates.en,
      ]
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [snapshot.guidelines, searchTerm, selectedRegion]);

  const activeGuideline: GuidelineRecord | null = useMemo(() => {
    const found = filteredGuidelines.find((g) => g.id === activeGuidelineId);
    return found || filteredGuidelines[0] || null;
  }, [filteredGuidelines, activeGuidelineId]);

  useEffect(() => {
    if (activeGuideline && activeGuideline.id !== activeGuidelineId) {
      setActiveGuidelineId(activeGuideline.id);
    }
  }, [activeGuideline, activeGuidelineId]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Disclaimer & Monthly Sync Status Box */}
      <div className="p-4 bg-zinc-950/50 border border-white/10 rounded-xl flex flex-col md:flex-row md:items-start justify-between gap-4 glass">
        <div className="flex items-start gap-3">
          <ShieldAlert className="h-5 w-5 text-rose-400 shrink-0 mt-0.5 animate-pulse" />
          <div className="text-xs sm:text-sm space-y-1">
            <p className="font-serif font-semibold text-white text-base">
              {uiLocale === 'zh'
                ? '全球权威胰腺癌临床实践指南与月度自动核验手册'
                : 'Global Pancreatic Cancer Clinical Guidelines & Monthly Verification Hub'}
            </p>
            <p className="text-zinc-400 leading-normal font-sans">
              {uiLocale === 'zh'
                ? `覆盖全球 ${snapshot.guidelines.length} 大核心指南（NCCN、ESMO、CSCO、CACA、JPS、ASCO、NICE NG85），每月 1 日通过 GitHub Actions 自动核验官方链接有效性、PubMed 新版本索引与双语摘要。`
                : `Covers ${snapshot.guidelines.length} major guidelines (NCCN, ESMO, CSCO, CACA, JPS, ASCO, NICE NG85) with automated monthly verification of official links, PubMed edition indexing, and bilingual summaries.`}
              <strong className="text-rose-400 ml-1">
                {uiLocale === 'zh'
                  ? '（仅用于学术参考与医患沟通准备，严禁自行调整处方与治疗方案。）'
                  : '(For educational and clinical-discussion reference only; never modify treatment without physician oversight.)'}
              </strong>
            </p>
          </div>
        </div>

        {/* Display language toggle & cadence metadata */}
        <div className="flex flex-col items-start md:items-end gap-2 shrink-0">
          <div className="inline-flex items-center gap-1 bg-black/60 p-1 rounded-lg border border-white/10 text-[11px]">
            <Languages className="h-3.5 w-3.5 text-blue-400 mx-1" />
            {(
              [
                { id: 'zh', label: '中文' },
                { id: 'en', label: 'EN' },
                { id: 'bilingual', label: uiLocale === 'zh' ? '中英对照' : 'Bilingual' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setDisplayMode(opt.id)}
                aria-pressed={displayMode === opt.id}
                className="action-choice px-2 py-0.5 rounded text-[11px] font-medium cursor-pointer transition"
              >
                {opt.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2 text-[10px] font-mono text-zinc-400">
            <RefreshCw className="h-3 w-3 text-emerald-400" />
            <span>
              {uiLocale === 'zh'
                ? `每月自动核验 · 最近核验 ${formatCheckDate(snapshot.updatedAt, 'zh')}`
                : `Monthly auto-check · Verified ${formatCheckDate(snapshot.updatedAt, 'en')}`}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left Side: Navigation Links & Filter bar */}
        <div className="lg:col-span-1 bg-zinc-950/60 border border-white/10 rounded-xl p-5 space-y-6 self-start glass">
          <h3 className="text-sm font-semibold text-white uppercase tracking-wider flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-blue-400" />
            {uiLocale === 'zh' ? '指南维度精确定向' : 'Guideline Filters'}
          </h3>

          {/* Search */}
          <div className="space-y-2">
            <label className="text-xs text-zinc-400 font-medium block">
              {uiLocale === 'zh'
                ? '搜索关键词（如 Daraxonrasib、NALIRIFOX、S-1）'
                : 'Search keywords (e.g. Daraxonrasib, NALIRIFOX, S-1)'}
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-zinc-500" />
              <input
                type="text"
                placeholder={uiLocale === 'zh' ? '搜索指南内容或术语...' : 'Search guidelines or regimens...'}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-black border border-white/10 rounded-lg py-2 pl-9 pr-3 text-sm font-medium text-white placeholder-zinc-500 focus:outline-none focus:border-(--choice)"
              />
            </div>
          </div>

          {/* Region filter */}
          <div className="space-y-2">
            <label className="text-xs text-zinc-400 font-medium block font-sans">
              {uiLocale === 'zh' ? '按指南地域筛选' : 'Filter by Region'}
            </label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full bg-black border border-white/10 rounded-lg py-2 px-3 text-sm text-zinc-300 focus:outline-none focus:border-(--choice)"
            >
              <option value="all">{uiLocale === 'zh' ? '显示全部地域' : 'All Regions'}</option>
              {regionOptions.map(([key, label]) => (
                <option key={key} value={key}>
                  {label[uiLocale]}
                </option>
              ))}
            </select>
          </div>

          <div className="h-px bg-white/10 my-4" />

          {/* Quick list of matches */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-zinc-400 block uppercase tracking-wider">
              {uiLocale === 'zh'
                ? `匹配学术指南大纲 (${filteredGuidelines.length})`
                : `Matched Guidelines (${filteredGuidelines.length})`}
            </span>
            {filteredGuidelines.length === 0 ? (
              <p className="text-xs text-zinc-500 italic">
                {uiLocale === 'zh' ? '无匹配指南结果，请放宽条件' : 'No matching guidelines found.'}
              </p>
            ) : (
              <div className="flex flex-col gap-1.5">
                {filteredGuidelines.map((g) => {
                  const isActive = activeGuideline?.id === g.id;
                  return (
                    <button
                      key={g.id}
                      aria-current={isActive ? 'true' : undefined}
                      onClick={() => setActiveGuidelineId(g.id)}
                      className="action-choice text-left w-full py-2.5 px-3 rounded text-xs transition duration-150 flex justify-between items-center gap-2 cursor-pointer"
                    >
                      <span className="truncate pr-1 font-medium">📖 {g.name}</span>
                      <span className="text-[10px] opacity-75 shrink-0 font-mono bg-white/5 py-0.5 px-1.5 rounded">
                        {g.latestVersion[uiLocale]}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Warning Advice Section */}
          <div className="bg-black/80 border border-white/5 rounded-lg p-3 text-[10px] text-zinc-400 leading-relaxed font-sans mt-4">
            <Info className="h-4 w-4 text-blue-400 mb-1" />
            {uiLocale === 'zh'
              ? '注：系统每月 1 日自动核验各指南官方链接与 PubMed 最新索引版本。中国 CSCO/CACA 与日本 JPS 往往包含东亚人群耐受性与国内药物可及性细化，与 NCCN/ESMO 不可简单混用。'
              : 'Note: Official URLs and PubMed guideline editions are automatically verified on the 1st of each month. CSCO, CACA, and JPS include East Asian dosing and regional drug access considerations that differ from NCCN/ESMO.'}
          </div>
        </div>

        {/* Right Side: Detailed Guideline analysis sheet block */}
        <div className="lg:col-span-3 space-y-4">
          {activeGuideline ? (
            <div className="bg-zinc-950/60 border border-white/10 rounded-xl p-6 space-y-6 glass animate-fade-in">
              {/* Card Title Header */}
              <div className="flex flex-col sm:flex-row justify-between sm:items-start gap-4 border-b border-white/5 pb-4">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className="text-xs uppercase tracking-wider font-mono bg-blue-500/15 text-blue-300 border border-blue-500/25 py-0.5 px-2 rounded">
                      🛡️ {activeGuideline.region[uiLocale]}
                    </span>
                    <span className="text-[10px] font-mono bg-purple-500/15 text-purple-300 border border-purple-500/25 py-0.5 px-2 rounded">
                      {activeGuideline.latestVersion[uiLocale]}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${
                        activeGuideline.evidenceTier === 'High'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/25'
                          : 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/25'
                      }`}
                    >
                      {uiLocale === 'zh'
                        ? `循证等级: ${activeGuideline.evidenceTier === 'High' ? 'A类 极高' : 'B类 中高等'}`
                        : `Evidence: ${activeGuideline.evidenceTier}`}
                    </span>
                    <span
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded inline-flex items-center gap-1 ${
                        activeGuideline.verification.status === 'unreachable'
                          ? 'bg-rose-500/10 text-rose-300 border border-rose-500/25'
                          : 'bg-emerald-500/10 text-emerald-300 border border-emerald-500/25'
                      }`}
                    >
                      {activeGuideline.verification.status === 'unreachable' ? (
                        <AlertTriangle className="h-3 w-3" />
                      ) : (
                        <CheckCircle2 className="h-3 w-3" />
                      )}
                      {activeGuideline.verification.status === 'unreachable'
                        ? uiLocale === 'zh'
                          ? '链接待复核'
                          : 'Link check warning'
                        : uiLocale === 'zh'
                          ? `链接已核验${activeGuideline.verification.httpStatus ? ` (${activeGuideline.verification.httpStatus})` : ''}`
                          : `Verified${activeGuideline.verification.httpStatus ? ` (${activeGuideline.verification.httpStatus})` : ''}`}
                    </span>
                    <span className="text-xs text-zinc-500 font-mono flex items-center gap-1 ml-auto">
                      <Calendar className="h-3 w-3" />
                      {uiLocale === 'zh'
                        ? `发布时间：${activeGuideline.releaseDate.zh}`
                        : `Released: ${activeGuideline.releaseDate.en}`}
                    </span>
                  </div>
                  {showZh && (
                    <h2 className="text-xl sm:text-2xl font-serif font-light text-white tracking-tight leading-snug">
                      {activeGuideline.fullName.zh}
                    </h2>
                  )}
                  {showEn && (
                    <p
                      className={
                        showZh
                          ? 'text-sm text-zinc-300 mt-1'
                          : 'text-xl sm:text-2xl font-serif font-light text-white tracking-tight leading-snug'
                      }
                    >
                      {activeGuideline.fullName.en}
                    </p>
                  )}
                  {showZh && (
                    <p className="text-xs text-zinc-400 mt-2 font-sans leading-relaxed">
                      {activeGuideline.description.zh}
                    </p>
                  )}
                  {showEn && (
                    <p className="text-xs text-zinc-400 mt-1.5 font-sans italic leading-relaxed">
                      {activeGuideline.description.en}
                    </p>
                  )}
                  {activeGuideline.citation && (
                    <p className="text-[11px] font-mono text-zinc-500 mt-2">{activeGuideline.citation}</p>
                  )}
                </div>

                <div className="shrink-0 pt-1 flex flex-col gap-2">
                  <a
                    href={activeGuideline.primaryURL}
                    target="_blank"
                    referrerPolicy="no-referrer"
                    className="action-primary inline-flex items-center justify-center gap-1.5 text-xs font-semibold py-1.5 px-3 rounded-lg transition duration-150 cursor-pointer"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    {uiLocale === 'zh' ? '官方指南链接' : 'Official Guideline'}
                  </a>
                  {activeGuideline.secondaryURLs &&
                    activeGuideline.secondaryURLs.map((link) => (
                      <a
                        key={link.url}
                        href={link.url}
                        target="_blank"
                        referrerPolicy="no-referrer"
                        className="action-secondary inline-flex items-center justify-center gap-1.5 text-[11px] py-1 px-2.5 rounded-lg border transition duration-150 cursor-pointer"
                      >
                        <ExternalLink className="h-3 w-3" />
                        {link.label[uiLocale]}
                      </a>
                    ))}
                </div>
              </div>

              {/* Grid content */}
              <div className="space-y-4">
                {/* Section 1: Key Updates */}
                <div className="space-y-3">
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2 font-serif text-blue-400">
                    <Bookmark className="h-4.5 w-4.5 text-blue-400" />
                    {uiLocale === 'zh'
                      ? `核心最新版更新要点解构 (${activeGuideline.latestVersion.zh})`
                      : `Key Clinical Updates (${activeGuideline.latestVersion.en})`}
                  </h4>
                  <div className="space-y-2.5">
                    {Array.from({
                      length: Math.max(
                        activeGuideline.keyUpdates.zh.length,
                        activeGuideline.keyUpdates.en.length
                      ),
                    }).map((_, idx) => {
                      const zhText = activeGuideline.keyUpdates.zh[idx];
                      const enText = activeGuideline.keyUpdates.en[idx];
                      return (
                        <div
                          key={idx}
                          className="p-3 bg-white/[0.03] border border-white/5 rounded-lg flex items-start gap-2.5"
                        >
                          <span className="h-5 w-5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                            {idx + 1}
                          </span>
                          <div className="space-y-1.5 text-xs sm:text-sm leading-relaxed font-sans">
                            {showZh && zhText && <p className="text-zinc-200">{zhText}</p>}
                            {showEn && enText && (
                              <p className={showZh ? 'text-zinc-400 text-xs italic' : 'text-zinc-200'}>
                                {enText}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Section 2: Recommended Regimens Table */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-sm font-semibold text-white flex items-center gap-2 font-serif text-emerald-400">
                    <BookOpen className="h-4.5 w-4.5 text-emerald-400" />
                    {uiLocale === 'zh'
                      ? '推荐治疗分期用药目录 (Clinical Staging Regimens)'
                      : 'Recommended Stage-Based Regimens'}
                  </h4>
                  <div className="border border-white/10 rounded-lg overflow-hidden bg-black/40">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-white/10 bg-white/5 text-zinc-400">
                          <th className="py-2.5 px-3 font-medium">
                            {uiLocale === 'zh' ? '适应分期' : 'Clinical Stage'}
                          </th>
                          <th className="py-2.5 px-3 font-medium">
                            {uiLocale === 'zh' ? '标准方案推荐' : 'Recommended Regimen'}
                          </th>
                          <th className="py-2.5 px-3 font-medium">
                            {uiLocale === 'zh' ? '临床注意事项与适用人群' : 'Clinical Notes'}
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5">
                        {activeGuideline.recommendedRegimens.map((reg, idx) => (
                          <tr key={idx} className="hover:bg-white/[0.02]">
                            <td className="py-3 px-3 font-medium text-blue-300 align-top whitespace-nowrap">
                              {showZh && <div>{reg.stage.zh}</div>}
                              {showEn && (
                                <div className={showZh ? 'text-[10px] text-zinc-400 font-normal' : ''}>
                                  {reg.stage.en}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-white font-semibold align-top font-mono">
                              {showZh && <div>{reg.regimen.zh}</div>}
                              {showEn && (
                                <div className={showZh ? 'text-[11px] text-zinc-300 font-normal mt-0.5' : ''}>
                                  {reg.regimen.en}
                                </div>
                              )}
                            </td>
                            <td className="py-3 px-3 text-zinc-400 align-top leading-relaxed">
                              {showZh && <div>{reg.note.zh}</div>}
                              {showEn && (
                                <div className={showZh ? 'text-[11px] italic mt-0.5 text-zinc-500' : ''}>
                                  {reg.note.en}
                                </div>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Section 3: Associated Keyword Tags */}
                <div className="pt-2 flex flex-wrap gap-2 items-center text-[11px]">
                  <span className="text-zinc-500 font-mono text-[10px]">
                    {uiLocale === 'zh' ? '关键标签:' : 'Taxonomy:'}
                  </span>
                  {activeGuideline.tags[uiLocale].map((tag, idx) => (
                    <span
                      key={idx}
                      className="bg-zinc-900 border border-white/10 text-zinc-300 px-2.5 py-0.5 rounded-full font-sans"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-zinc-950/60 border border-white/10 rounded-xl p-12 text-center glass">
              <FileText className="h-10 w-10 text-zinc-600 mx-auto mb-3" />
              <p className="text-sm text-zinc-400">
                {uiLocale === 'zh'
                  ? '请在左侧大纲选择一个临床指南查看详情'
                  : 'Select a clinical guideline from the left panel to inspect details.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
