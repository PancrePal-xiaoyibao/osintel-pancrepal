import {readFile,writeFile,mkdir,readdir} from 'node:fs/promises';
import {DISEASE_CONFIG} from './trials-adapters/common.mjs';
const root='data/trials/snapshots';
const snapshotDate=(await readdir(root)).filter(name=>/^\d{4}-\d{2}-\d{2}$/.test(name)).sort().at(-1);
const diseases={};
for (const [disease,{file}] of Object.entries(DISEASE_CONFIG)) {
  const rows=JSON.parse(await readFile(root+'/'+snapshotDate+'/'+file,'utf8'));
  if (!rows.length || !rows.every(row=>row.id && row.src && (!row.url || /^https?:\/\//i.test(row.url)))) throw Error('Invalid snapshot: '+disease);
  diseases[disease]=rows;
}
await mkdir('dist/snapshots',{recursive:true});
await writeFile('dist/snapshots/trials.json',JSON.stringify({snapshotDate,diseases}));
