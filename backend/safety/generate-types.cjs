// Generate schema types only. The local branch still refuses DB runtime.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const {checkProcess} = require('./environment.cjs');

function generate() {
  if (process.argv.length !== 2) throw Error('E_CMD_FORBIDDEN');
  checkProcess({...Object.fromEntries(Object.keys(process.env).map(k => [k, undefined])),
    TAI_APP_ENV:'local-unit', ...(process.env.NODE_ENV ? {NODE_ENV:process.env.NODE_ENV} : {NODE_ENV:'test'})});
  const root = fs.realpathSync(path.resolve(__dirname,'../..'));
  if (root.toLowerCase() !== 'c:\\users\\user\\documents\\tactical-ai-office-dev') throw Error('E_WORKTREE');
  const cwd = path.join(root, 'backend');
  for (const dir of [root,cwd,path.join(cwd,'prisma')]) {
    if (fs.readdirSync(dir).some(n => /^\.env(?:$|\.)/i.test(n) && n !== '.env.example')) throw Error('E_REPO_ENV');
  }
  const schema = fs.readFileSync(path.join(cwd,'prisma/schema.prisma'),'utf8');
  const generators = schema.match(/^\s*generator\s+[^}]+}/gm) || [];
  if (generators.length !== 1 || !/^\s*generator\s+client\s*\{\s*provider\s*=\s*"prisma-client-js"\s*\}$/.test(generators[0])) throw Error('E_GENERATOR');
  const engines = path.join(cwd,'node_modules/@prisma/engines');
  const env = {SystemRoot:process.env.SystemRoot, TEMP:process.env.TEMP, TMP:process.env.TMP,
    PATH:path.dirname(process.execPath), CHECKPOINT_DISABLE:'1', PRISMA_GENERATE_SKIP_AUTOINSTALL:'1',
    PRISMA_SCHEMA_ENGINE_BINARY:path.join(engines,'schema-engine-windows.exe'),
    PRISMA_QUERY_ENGINE_LIBRARY:path.join(engines,'query_engine-windows.dll.node')};
  for (const binary of [env.PRISMA_SCHEMA_ENGINE_BINARY,env.PRISMA_QUERY_ENGINE_LIBRARY]) fs.accessSync(binary);
  return spawnSync(process.execPath,['node_modules/prisma/build/index.js','generate','--no-engine','--schema','prisma/schema.prisma'],
    {cwd,env,stdio:'inherit',shell:false}).status ?? 1;
}
if (require.main === module) process.exitCode = generate();
