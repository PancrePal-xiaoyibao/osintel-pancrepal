import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { translateTrialTitle, cloudTranslate, useCloudTranslation } from '../lib/accountRegion';
import { localTranslator } from '../lib/localTranslator';
import { translatePublic, type PublicText, type Target } from '../lib/publicTranslation';

export default function PublicTranslation({ id, title, summary, translationZh, glmNewsHash, glmPretranslated, localOnly = false, trial = false, liveTrial = false }: PublicText & { translationZh?: string; glmNewsHash?: string; glmPretranslated?: boolean; localOnly?: boolean; trial?: boolean; liveTrial?: boolean }) {
  const { i18n } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const target = i18n.language.startsWith('en') ? 'en' : 'zh-CN';
  if ((!trial && target === 'en') || !title || !(target === 'en' ? /[一-鿿]/ : /[a-zA-Z]{4}/).test(title + (summary || ''))) return null;
  if (translationZh) return (
    <div className="my-2 text-xs leading-relaxed" onClick={event => event.stopPropagation()}>
      <button type="button" className="action-link py-1 font-medium" aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}>{expanded ? '收起译文' : '查看中文译文'}</button>
      {expanded && <div role="status" className="rounded-lg border border-white/10 p-3">
        <span className="text-zinc-400">{glmPretranslated ? 'GLM-4.7-Flash 预译' : '内置译文'} · 请以原文为准</span>
        <p lang="zh-CN" className="whitespace-pre-wrap text-sm text-zinc-200">{translationZh}</p>
      </div>}
    </div>
  );
  return <div key={JSON.stringify([id, title, summary, target, localOnly, glmNewsHash, liveTrial])}>
    <TranslationControl liveTrial={liveTrial} item={{ id, title, summary }} target={target} localOnly={localOnly} hash={target === 'zh-CN' && !trial && !localOnly ? glmNewsHash : undefined} />
  </div>;
}

function TranslationControl({ item, target, localOnly, hash, liveTrial }: { liveTrial:boolean; hash?: string; item: PublicText; target: Target; localOnly: boolean }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [local, setLocal] = useState(localOnly || (!liveTrial && !hash && !useCloudTranslation));
  const [download, setDownload] = useState(false);
  async function toggle() {
    if (result) return setResult('');
    setBusy(true);
    setError('');
    try {
      if (!local && liveTrial) {
        setResult(await translatePublic(item,target,() => translateTrialTitle(item.id,item.title),'glm-trial'));
      } else if (!local && hash) {
        const response = await fetch('/api/news/translate/' + encodeURIComponent(hash), {
          method: 'POST', credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(35000),
        });
        if (!response.ok) throw Error(response.status === 429 ? 'busy' : 'unavailable');
        const data = await response.json();
        if (!data.translation) throw Error('invalid');
        setResult(data.translation);
      } else if (!local) {
        setResult(await translatePublic(item, target, cloudTranslate));
      } else {
        setResult(await translatePublic(item, target, (text, lang) => localTranslator(text, lang, download), 'browser'));
        setDownload(false);
      }
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      if (!local) setLocal(true);
      if (code === 'download') setDownload(true);
      else setError(['busy', 'unsupported', 'tooLong', 'account', 'inactive', 'invalid'].includes(code) ? code : 'unavailable');
    } finally {
      setBusy(false);
    }
  }
  return <div className="my-2 text-xs leading-relaxed" onClick={event => event.stopPropagation()}>
    <button type="button" className="action-link py-1 font-medium" title={!local && liveTrial ? '仅发送登记号，云函数查找公开标题并由智谱翻译' : !local && hash ? '仅将已审核的公开标题和摘要提交给智谱翻译' : t(!local ? 'sourceHint' : 'localHint')}
      aria-expanded={!!result} disabled={busy} onClick={toggle}>
      {!busy && !result && !download && (local ? t('local') + ' · ' : (hash || liveTrial) ? 'GLM-4.7-Flash · ' : 'CloudBase · ')}
      {t(busy ? 'pending' : result ? 'hide' : download ? 'download' : 'translate')}
    </button>
    <div role="status">
      {error && <span className="text-zinc-400">{error === 'busy' ? '免费模型繁忙，可改用本机翻译。' : t(error)}</span>}
      {result && <div className="rounded-lg border border-white/10 p-3">
        <span className="text-zinc-400">{!local && (hash || liveTrial) ? 'GLM-4.7-Flash 机翻 · 请以原文为准' : t(!local ? 'label' : 'localLabel')}</span>
        <p lang={target} className="whitespace-pre-wrap text-sm text-zinc-200">{result}</p>
      </div>}
    </div>
  </div>;
}
