import type { Target } from './publicTranslation';

interface Pair { sourceLanguage: string; targetLanguage: string }
interface LocalAPI {
  availability(pair: Pair): Promise<string>;
  create(pair: Pair): Promise<{ translate(text: string): Promise<string>; destroy(): void }>;
}

export async function localTranslator(text: string, target: Target, consent: boolean,
  api = (globalThis as typeof globalThis & { Translator?: LocalAPI }).Translator) {
  if (!api) throw Error('unsupported');
  const pair = target === 'en'
    ? { sourceLanguage: 'zh', targetLanguage: 'en' }
    : { sourceLanguage: 'en', targetLanguage: 'zh' };
  if (!consent) {
    const state = await api.availability(pair);
    if (state === 'unavailable') throw Error('unsupported');
    if (state !== 'available') throw Error('download');
  }
  const translator = await api.create(pair);
  try {
    return await translator.translate(text);
  } finally {
    translator.destroy();
  }
}
