import { translationModel, translationPrompt, type Target } from './publicTranslation';
import { edgeEmail, edgeEmailClient } from './edgeEmail';
const env = (import.meta as any).env;
export const edgeAuth = env.VITE_EDGE_EMAIL_AUTH === 'true' && Boolean(env.VITE_CLOUDBASE_ENV_ID);
export const cloudReady = !edgeAuth && Boolean(env.VITE_CLOUDBASE_ENV_ID && env.VITE_CLOUDBASE_ACCESS_KEY);
export const firebaseReady = Boolean(env.VITE_FIREBASE_API_KEY);
const selected = new URLSearchParams(location.search).get('account');
const regionKey = 'osintel.account.region';
function region() {
  try {
    if (selected === 'cn' || selected === 'global') localStorage.setItem(regionKey, selected);
    const saved = localStorage.getItem(regionKey);
    if (saved === 'cn' || saved === 'global') return saved;
  } catch {}
  return selected === 'cn' || selected === 'global' ? selected :
    Intl.DateTimeFormat().resolvedOptions().timeZone === 'Asia/Shanghai' ? 'cn' : 'global';
}
export const domestic = region() === 'cn';

export function changeRegion(cn: boolean) {
  const url = new URL(location.href);
  url.searchParams.set('account', cn ? 'cn' : 'global');
  location.replace(url);
}

async function initCloud() {
  if (!domestic || !cloudReady) throw new Error('CloudBase unavailable for domestic authentication');
  const { default: cloudbase } = await import('@cloudbase/js-sdk');
  return cloudbase.init({
    env: env.VITE_CLOUDBASE_ENV_ID,
    region: env.VITE_CLOUDBASE_REGION || 'ap-shanghai',
    accessKey: env.VITE_CLOUDBASE_ACCESS_KEY,
  });
}
async function initPublicCloud() {
  if (!cloudReady) throw new Error('Public trial database is not configured');
  if (domestic) return cloud ??= initCloud();
  const { default: cloudbase } = await import('@cloudbase/js-sdk');
  return cloudbase.init({
    env: env.VITE_CLOUDBASE_ENV_ID,
    region: env.VITE_CLOUDBASE_REGION || 'ap-shanghai',
    accessKey: env.VITE_CLOUDBASE_ACCESS_KEY,
  });
}
let cloud: ReturnType<typeof initCloud> | undefined;
let cloudAuthClient: Promise<any> | undefined;
let publicCloudDatabaseClient: Promise<any> | undefined;
export function cloudAuth(): Promise<any> {
  if (domestic && edgeAuth) return cloudAuthClient ??= Promise.resolve(edgeEmailClient());
  return cloudAuthClient ??= (cloud ??= initCloud()).then(app => app.auth({ persistence: 'local' })).catch(err => {
    cloud = undefined;
    cloudAuthClient = undefined;
    throw err;
  });
}
export async function cloudDatabase() {
  const app = await (cloud ??= initCloud().catch(err => { cloud = undefined; throw err; }));
  return app.rdb();
}
/** Anonymous read client for RLS-public datasets. Never use this for user-owned tables. */
export function cloudPublicDatabase() {
  return publicCloudDatabaseClient ??= initPublicCloud()
    .then(app => app.rdb())
    .catch(err => {
      publicCloudDatabaseClient = undefined;
      throw err;
    });
}
export async function cloudUser() {
  if (domestic && edgeAuth) return (await edgeEmail({ action: 'session' })).account ?? null;
  const { data, error } = await (await cloudAuth()).getSession();
  if (error) throw error;
  const user = data?.session?.user;
  if (!user || user.is_anonymous || !user.id) return null;
  return { uid: 'cloudbase:' + user.id, email: user.email, displayName: user.email || 'CloudBase' };
}

// Explicit deployment opt-in only after verifying billing and model access in this environment.
export const useCloudTranslation = domestic && cloudReady && env.VITE_CLOUDBASE_TRANSLATION === translationModel;
export async function cloudTranslate(text: string, target: Target) {
  if (!useCloudTranslation) throw Error('inactive');
  if (!domestic || !await cloudUser()) throw Error('account');
  const app = await (cloud ??= initCloud());
  const model = app.ai().createModel('cloudbase');
  const response = await model.generateText({
    model: translationModel,
    messages: [{ role: 'user', content: translationPrompt(text, target) }],
    abortSignal: AbortSignal.timeout(30000),
  });
  if (response.error || !response.text) throw Error('unavailable');
  return response.text;
}

export async function translateTrialTitle(recordKey: string, original: string) {
  if (!domestic || !await cloudUser()) throw Error('account');
  const app = await (cloud ??= initCloud());
  const {result} = await app.callFunction({name:'translate-trial',data:{recordKey}}, undefined, {timeout:45000});
  const row = typeof result === 'string' ? JSON.parse(result) : result;
  if (row?.error === 'busy') throw Error('busy');
  if (row?.title !== original || !row?.translation) throw Error('invalid');
  return row.translation as string;
}
