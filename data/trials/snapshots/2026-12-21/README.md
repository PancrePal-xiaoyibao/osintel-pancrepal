# Clinical trial seed snapshot

- Source repository: `PancrePal-xiaoyibao/xyb-trials-site`, commit `4ed47a3` (`2026-12-21`).
- Source files: site root `data/built_v2.json` for pancreatic cancer and `data/diseases/{lung,ovarian,breast,btc,gastric}/built_v2.json` for the other five categories.
- Snapshot date: 2026-12-21. The source records identify NCT, CDE and ChiCTR registries and keep the original registry ID and URL in each JSON record.
- Row counts: pancreatic 1,175; lung 3,119; ovarian 940; breast 3,316; biliary 444; gastric 924; total 9,918 disease-associated rows.
- These snapshots contain 8,250 distinct `(source, registry ID)` pairs. 1,013 pairs occur in more than one disease snapshot and the disease-specific payloads differ. Preserve all 9,918 rows and key them by disease, source and registry ID; do not collapse them into a first-row-wins global deduplication.
- This is a reproducible site snapshot, not proof that the Unified Trials MCP's configured canonical database contains the same full six-disease baseline. At verification time its `trialDatabase` path was unset and the default local `work/trials.db` did not exist. Keep the MCP adapter migration and reconciliation work open in Plan 007.
- The source repository has no checked-in `LICENSE` file. Preserve record-level source IDs/URLs and this attribution. Recheck source terms before redistributing records through any new channel.

This directory is seed input only. It is not imported into the frontend bundle. The CloudBase migration and `scripts/prepare-cloudbase-trial-seed.mjs` define the target mapping and validation.
