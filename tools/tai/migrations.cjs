'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const manifest = require('./migration-manifest.json');
// Migration maju yang disetujui Direktur (aditif). Ke-29 migration historis tetap dipin pada manifest di atas
// dan TIDAK boleh berubah; migration baru hanya sah bila tercantum di sini dengan hash tepat.
const additive = require('./additive-migrations.json');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
const normalize = bytes => Buffer.from(bytes.toString('utf8').replace(/\r\n/g,'\n'));
function verifyMap(expected, actual) {
  if (expected.length !== actual.length || expected.some(([file,id],i) => actual[i][0] !== file || actual[i][1] !== id)) throw Error('E_MIGRATION_MANIFEST');
}
function split(entries) {
  const extra = new Set(additive.map(([file]) => file));
  return {historical: entries.filter(([file]) => !extra.has(file)), added: entries.filter(([file]) => extra.has(file))};
}
function verify() {
  const git = (...args) => execFileSync('git',args);
  const dir = 'backend/prisma/migrations';
  const baseline = 'df7ef8874e80cd0dc4a257a4c2f5c076ad8c722e';
  const allowed = new Set(additive.map(([file]) => file));
  // Compare the complete staged directory, including the lock and any new files.
  const changes = git('diff','--cached','--name-only',baseline,'--',dir).toString().split('\n').filter(Boolean);
  if (changes.some(file => !allowed.has(file)) || manifest.length !== 29) throw Error('E_MIGRATION_MANIFEST');
  const files = git('ls-files','-z','--',dir).toString().split('\0').filter(f=>f.endsWith('/migration.sql'));
  const staged = split(files.map(f=>[f,hash(git('cat-file','blob',':'+f))]));
  verifyMap(manifest, staged.historical);
  verifyMap(additive, staged.added);
  const working = fs.readdirSync(dir,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>dir+'/'+e.name+'/migration.sql').sort();
  let rawMatches=0;
  const disk = split(working.map(f=>{
    const bytes=fs.readFileSync(f);
    if(manifest.some(([file,id])=>file===f&&id===hash(bytes))) rawMatches++;
    return [f,hash(normalize(bytes))];
  }));
  verifyMap(manifest, disk.historical);
  verifyMap(additive, disk.added);
  console.log('Migration integrity: historical '+manifest.length+' unchanged; additive '+additive.length+'; raw LF '+rawMatches+'/'+manifest.length);
}
if(require.main===module) {
  try {verify();} catch {console.error('E_MIGRATION_MANIFEST');process.exitCode=1;}
}
module.exports={verifyMap,split};
