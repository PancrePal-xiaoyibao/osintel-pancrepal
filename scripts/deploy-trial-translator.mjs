import { build } from 'esbuild';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { parse } from 'dotenv';

const envId = 'adequate-crane-d9g1u83s670d801d0';
const local = parse(readFileSync('.env.local'));
const name = 'translate-trial';
if (local.VITE_CLOUDBASE_ENV_ID !== envId || !local.VITE_CLOUDBASE_ACCESS_KEY || !local.GLM_API_KEY) throw Error('Missing local configuration');
const root = await mkdtemp(path.join(tmpdir(),'osintel-translator-'));
try {
  const dir = path.join(root,'functions',name);
  await mkdir(dir,{recursive:true});
  await build({entryPoints:['cloudfunctions/translate-trial/entry.ts'],bundle:true,platform:'node',format:'cjs',outfile:path.join(dir,'index.js')});
  const fn = {name,timeout:45,memorySize:1024,runtime:'Nodejs24.11',handler:'index.main',installDependency:false,
    envVariables:{GLM_API_KEY:local.GLM_API_KEY,PUBLIC_READ_KEY:local.VITE_CLOUDBASE_ACCESS_KEY}};
  await writeFile(path.join(root,'cloudbaserc.json'),JSON.stringify({version:'2.0',envId,region:'ap-shanghai',functionRoot:'./functions',functions:[fn]}),{mode:0o600});
  try {
    execFileSync('tcb',['fn','deploy',name,'-e',envId,'--force'],{cwd:root,timeout:110000,stdio:['ignore','pipe','pipe']});
    console.log('Deployment submitted:',name);
  } catch(e) {
    const detail = [e.stdout,e.stderr].join(' ').replaceAll(local.GLM_API_KEY,'[redacted]').replaceAll(local.VITE_CLOUDBASE_ACCESS_KEY,'[redacted]');
    console.error(detail.replace(/[a-zA-Z0-9_\-]{38,}/g,'[redacted]').slice(-800));
    process.exitCode=1;
  }
} finally {
  await rm(root,{recursive:true,force:true});
}
