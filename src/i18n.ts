import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { TRANSLATIONS } from './translations';

const zh = {
  ...TRANSLATIONS.ZH,
  tabTrials: '临床试验', translate: '翻译为中文', pending: '翻译中…', hide: '收起译文',
  localLabel: '浏览器本机翻译 · 请以原文为准', localHint: '仅用浏览器本机翻译，首次使用可能需要下载语言包',
  download: '下载语言包并翻译', unsupported: '此浏览器不支持本机翻译，请查看原文。', local: '本机翻译',
  label: '混元机翻 · 请以原文为准', unavailable: '翻译暂不可用，已保留原文。',
  inactive: '此环境尚未启用混元翻译。', account: '请使用国内 CloudBase 账号登录后翻译。',
  invalid: '译文中的编号或数值未通过核对，请查看原文。',
  tooLong: '内容过长，未发送。', sourceHint: '仅将本条公开文本发送给腾讯云混元',
  results: '找到 {{count}} 条情报', refresh: '刷新情报', empty: '无符合筛选的情报',
};
const en: Record<keyof typeof zh, string> = {
  ...TRANSLATIONS.EN,
  tabTrials: 'Clinical trials', translate: 'Translate to English', pending: 'Translating…', hide: 'Hide translation',
  localLabel: 'On-device translation · Check the original', localHint: 'On-device only. A language pack may be required.',
  download: 'Download language pack and translate', unsupported: 'On-device translation unavailable. Hunyuan is disabled.', local: 'On device',
  label: 'Hunyuan machine translation · Check the original', unavailable: 'Translation unavailable. Original retained.',
  inactive: 'Hunyuan translation is not enabled for this environment.', account: 'Sign in with a domestic CloudBase account to translate.',
  invalid: 'Translation failed identifier checks.',
  tooLong: 'Text too long. Nothing was sent.', sourceHint: 'Send only this public text to Tencent Cloud Hunyuan',
  results: '{{count}} results', refresh: 'Refresh feed', empty: 'No matching results',
};

void i18n.use(initReactI18next).init({
  resources: { 'zh-CN': { translation: zh }, en: { translation: en } },
  lng: 'zh-CN', fallbackLng: 'zh-CN', load: 'currentOnly',
  interpolation: { escapeValue: false },
});
export default i18n;
