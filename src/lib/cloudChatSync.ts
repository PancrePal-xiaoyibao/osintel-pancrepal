import { cloudDatabase } from './accountRegion';
import { redactLikelyApiKeys } from './chatPrivacy';

export const CHAT_SYNC_POLICY_VERSION = '2026-12-26';

export interface CloudChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

function assertNoError(result: any) {
  if (result?.error) throw result.error;
  return result?.data;
}

export async function getActiveChatConsent(): Promise<string | null> {
  const db = await cloudDatabase();
  const data = assertNoError(await db.from('osintel_privacy_consents')
    .select('consent_id')
    .eq('purpose', 'chat_cloud_sync')
    .is('withdrawn_at', null)
    .order('consented_at', { ascending: false })
    .limit(1));
  return Array.isArray(data) ? data[0]?.consent_id ?? null : null;
}

export async function createChatConsent(): Promise<string> {
  const db = await cloudDatabase();
  const data = assertNoError(await db.from('osintel_privacy_consents')
    .insert({ purpose: 'chat_cloud_sync', policy_version: CHAT_SYNC_POLICY_VERSION })
    .select('consent_id'));
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.consent_id) throw new Error('CloudBase did not return a consent id');
  return row.consent_id;
}

export async function withdrawChatConsent(consentId: string) {
  const db = await cloudDatabase();
  assertNoError(await db.from('osintel_privacy_consents')
    .update({ withdrawn_at: new Date().toISOString() })
    .eq('consent_id', consentId));
}

export async function createCloudConversation(consentId: string, title: string) {
  const db = await cloudDatabase();
  const data = assertNoError(await db.from('osintel_chat_conversations')
    .insert({ consent_id: consentId, title: redactLikelyApiKeys(title).slice(0, 160) })
    .select('conversation_id'));
  const row = Array.isArray(data) ? data[0] : data;
  if (!row?.conversation_id) throw new Error('CloudBase did not return a conversation id');
  return row.conversation_id;
}

export async function appendCloudMessages(conversationId: string, messages: CloudChatMessage[]) {
  if (!messages.length) return;
  const db = await cloudDatabase();
  assertNoError(await db.from('osintel_chat_messages').insert(messages.map(message => ({
    conversation_id: conversationId,
    role: message.role,
    content: redactLikelyApiKeys(message.content),
  }))));
}
