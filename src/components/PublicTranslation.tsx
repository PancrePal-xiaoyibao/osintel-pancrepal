import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cloudTranslate, useCloudTranslation } from '../lib/accountRegion';
import { localTranslator } from '../lib/localTranslator';
import { translatePublic, type PublicText, type Target } from '../lib/publicTranslation';

export default function PublicTranslation({ id, title, summary, translationZh, localOnly = false, trial = false }: PublicText & { translationZh?: string; localOnly?: boolean; trial?: boolean }) {
  const { i18n } = useTranslation();
  const [expanded, setExpanded] = useState(false);
  const target = i18n.language.startsWith('en') ? 'en' : 'zh-CN';
  if ((!trial && target === 'en') || !title || !(target === 'en' ? /[一-鿿]/ : /[a-zA-Z]{4}/).test(title + (summary || ''))) return null;
  if (translationZh) return (
    <div className="my-2 text-xs leading-relaxed" onClick={event => event.stopPropagation()}>
      <button type="button" className="action-link py-1 font-medium" aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}>{expanded ? '收起译文' : '查看中文译文'}</button>
      {expanded && <div role="status" className="rounded-lg border border-white/10 p-3">
        <span className="text-zinc-400">内置译文 · 请以原文为准</span>
        <p lang="zh-CN" className="whitespace-pre-wrap text-sm text-zinc-200">{translationZh}</p>
      </div>}
    </div>
  );
  return <div key={JSON.stringify([id, title, summary, target, localOnly])}>
    <TranslationControl item={{ id, title, summary }} target={target} localOnly={localOnly} />
  </div>;
}

function TranslationControl({ item, target, localOnly }: { item: PublicText; target: Target; localOnly: boolean }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [local, setLocal] = useState(localOnly || !useCloudTranslation);
  const [download, setDownload] = useState(false);
  async function toggle() {
    if (result) return setResult('');
    setBusy(true);
    setError('');
    try {
      if (!local) {
        setResult(await translatePublic(item, target, cloudTranslate));
      } else {
        setResult(await translatePublic(item, target, (text, lang) => localTranslator(text, lang, download), 'browser'));
        setDownload(false);
      }
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      if (!local) setLocal(true);
      if (code === 'download') setDownload(true);
      else setError(['unsupported', 'tooLong', 'account', 'inactive', 'invalid'].includes(code) ? code : 'unavailable');
    } finally {
      setBusy(false);
    }
  }
  return <div className="my-2 text-xs leading-relaxed" onClick={event => event.stopPropagation()}>
    <button type="button" className="action-link py-1 font-medium" title={t(!local ? 'sourceHint' : 'localHint')}
      aria-expanded={!!result} disabled={busy} onClick={toggle}>
      {!busy && !result && !download && (!local ? 'CloudBase · ' : t('local') + ' · ')}
      {t(busy ? 'pending' : result ? 'hide' : download ? 'download' : 'translate')}
    </button>
    <div role="status">
      {error && <span className="text-zinc-400">{t(error)}</span>}
      {result && <div className="rounded-lg border border-white/10 p-3">
        <span className="text-zinc-400">{t(!local ? 'label' : 'localLabel')}</span>
        <p lang={target} className="whitespace-pre-wrap text-sm text-zinc-200">{result}</p>
      </div>}
    </div>
  </div>;
}
