import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { cloudTranslate, useCloudTranslation } from '../lib/accountRegion';
import { localTranslator } from '../lib/localTranslator';
import { translatePublic, type PublicText, type Target } from '../lib/publicTranslation';

export default function PublicTranslation({ id, title, summary }: PublicText) {
  const { i18n } = useTranslation();
  const target = i18n.language === 'en' ? 'en' : 'zh-CN';
  if (!title || !(target === 'en' ? /[一-鿿]/ : /[a-zA-Z]{4}/).test(title + (summary || ''))) return null;
  return <div key={JSON.stringify([id, title, summary, target])}>
    <TranslationControl item={{ id, title, summary }} target={target} />
  </div>;
}

function TranslationControl({ item, target }: { item: PublicText; target: Target }) {
  const { t } = useTranslation();
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState('');
  const [error, setError] = useState('');
  const [download, setDownload] = useState(false);
  async function toggle() {
    if (result) return setResult('');
    setBusy(true);
    setError('');
    try {
      if (useCloudTranslation) {
        setResult(await translatePublic(item, target, cloudTranslate));
      } else {
        setResult(await translatePublic(item, target, (text, lang) => localTranslator(text, lang, download), 'browser'));
        setDownload(false);
      }
    } catch (e) {
      const code = e instanceof Error ? e.message : '';
      if (code === 'download') setDownload(true);
      else setError(['unsupported', 'tooLong', 'account', 'inactive'].includes(code) ? code : 'unavailable');
    } finally {
      setBusy(false);
    }
  }
  return <div className="my-2 text-xs leading-relaxed" onClick={event => event.stopPropagation()}>
    <button type="button" className="action-link py-1 font-medium" title={t(useCloudTranslation ? 'sourceHint' : 'localHint')}
      aria-expanded={!!result} disabled={busy} onClick={toggle}>
      {!busy && !result && !download && (useCloudTranslation ? 'CloudBase · ' : t('local') + ' · ')}
      {t(busy ? 'pending' : result ? 'hide' : download ? 'download' : 'translate')}
    </button>
    <div role="status">
      {error && <span className="text-zinc-400">{t(error)}</span>}
      {result && <div className="rounded-lg border border-white/10 p-3">
        <span className="text-zinc-400">{t(useCloudTranslation ? 'label' : 'localLabel')}</span>
        <p lang={target} className="whitespace-pre-wrap text-sm text-zinc-200">{result}</p>
      </div>}
    </div>
  </div>;
}
