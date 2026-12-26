import { cloudPublicDatabase, cloudReady } from './accountRegion';
import type { TrialLinkRow, TrialRow } from './therapyTrialMatcher';

export * from './therapyTrialMatcher';

export interface TrialsSnapshotState {
  rows: TrialRow[];
  relatedIds: Record<string, string[]>;
  snapshotDate: string;
}

const READ_PAGE_SIZE = 1000;
let cachedSnapshotPromise: Promise<TrialsSnapshotState> | null = null;

export function clearTrialsSnapshotCache() {
  cachedSnapshotPromise = null;
}

async function staticTrials(): Promise<TrialsSnapshotState> {
  const response = await fetch('/snapshots/trials.json');
  if (!response.ok) throw Error('Trial snapshot unavailable');
  const {snapshotDate,diseases} = await response.json();
  const rows: TrialRow[] = [];
  for (const disease of Object.keys(diseases)) {
    for (const payload of diseases[disease]) {
      rows.push({
        disease_code:disease as TrialRow['disease_code'], record_key:[disease,payload.src,payload.id].join(':'),
        source_id:payload.src, registry_id:payload.id, title:payload.title || payload.id,
        status:payload.status, phase:payload.phase, first_registered_on:payload.first,
        source_url:payload.url, snapshot_date:snapshotDate, payload,
      });
    }
  }
  if (!rows.length) throw Error('Empty trial snapshot');
  return {rows,snapshotDate,relatedIds:{}};
}

export function loadPublicTrialsSnapshot(): Promise<TrialsSnapshotState> {
  if (cachedSnapshotPromise) return cachedSnapshotPromise;

  cachedSnapshotPromise = (async () => {
    try {
      if (!cloudReady) return await staticTrials();
      const db = await cloudPublicDatabase();
      const rows: TrialRow[] = [];
      for (let offset = 0; ; offset += READ_PAGE_SIZE) {
        const result = await db
          .from('osintel_trial_entries')
          .select(
            'record_key,disease_code,source_id,registry_id,title,status,phase,first_registered_on,source_url,snapshot_date,payload'
          )
          .order('record_key')
          .range(offset, offset + READ_PAGE_SIZE - 1);
        if (result?.error) throw result.error;
        const batch = Array.isArray(result?.data) ? (result.data as TrialRow[]) : [];
        rows.push(...batch);
        if (batch.length < READ_PAGE_SIZE) break;
      }

      const idsByKey = new Map(rows.map((row) => [row.record_key, row.registry_id]));
      const relatedIds: Record<string, string[]> = {};
      try {
        for (let offset = 0; ; offset += READ_PAGE_SIZE) {
          const result = await db
            .from('osintel_trial_registry_links')
            .select('left_record_key,right_record_key')
            .order('left_record_key')
            .order('right_record_key')
            .range(offset, offset + READ_PAGE_SIZE - 1);
          if (result?.error) break;
          const batch = Array.isArray(result?.data) ? (result.data as TrialLinkRow[]) : [];
          for (const link of batch) {
            const leftId = idsByKey.get(link.left_record_key);
            const rightId = idsByKey.get(link.right_record_key);
            if (leftId && rightId) {
              (relatedIds[link.left_record_key] ??= []).push(rightId);
              (relatedIds[link.right_record_key] ??= []).push(leftId);
            }
          }
          if (batch.length < READ_PAGE_SIZE) break;
        }
      } catch {
        // Keep payload-level cross-references if the link table is unavailable.
      }

      const snapshotDate = rows.reduce(
        (latest, item) => (item.snapshot_date > latest ? item.snapshot_date : latest),
        ''
      );
      if (!rows.length) throw Error('No public records');
      return { rows, relatedIds, snapshotDate };
    } catch (error) {
      cachedSnapshotPromise = null;
      if (cloudReady) return staticTrials();
      throw error;
    }
  })();

  return cachedSnapshotPromise;
}

type TitleRow = {record_key:string;title:string;title_zh:string};
let fallbackTitles: Promise<TitleRow[]> | undefined;
export async function loadTrialTitles(keys:string[]): Promise<TitleRow[]> {
  if (cloudReady) {
    try {
      const db = await cloudPublicDatabase();
      const {data,error} = await db.from('v1_trial_titles_zh').select('record_key,title,title_zh').in('record_key',keys);
      if (!error && Array.isArray(data)) return data;
    } catch { /* Continue with the last published translations. */ }
  }
  fallbackTitles ??= fetch('/snapshots/titles.json').then(r=>r.json()).catch(error=>{
    fallbackTitles=undefined;
    throw error;
  });
  return (await fallbackTitles).filter(row=>keys.includes(row.record_key));
}
