import { cloudPublicDatabase } from './accountRegion';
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

export function loadPublicTrialsSnapshot(): Promise<TrialsSnapshotState> {
  if (cachedSnapshotPromise) return cachedSnapshotPromise;

  cachedSnapshotPromise = (async () => {
    try {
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
      return { rows, relatedIds, snapshotDate };
    } catch (error) {
      cachedSnapshotPromise = null;
      throw error;
    }
  })();

  return cachedSnapshotPromise;
}
