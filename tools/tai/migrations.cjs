'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const {execFileSync} = require('node:child_process');
const manifest = require('./migration-manifest.json');
const hash = bytes => crypto.createHash('sha256').update(bytes).digest('hex');
function verifyMap(expected, actual) {
  if (expected.length !== actual.length || expected.some(([file,id],i) => actual[i][0] !== file || actual[i][1] !== id)) throw Error('E_MIGRATION_MANIFEST');
}
function verify() {
  const git = (...args) => execFileSync('git',args);
  const dir = 'backend/prisma/migrations';
  const baseline = 'df7ef8874e80cd0dc4a257a4c2f5c076ad8c722e';
  // Compare the complete staged directory, including the lock and any new files.
  const changes = git('diff','--cached','--name-only',baseline,'--',dir).toString();
  if (changes || manifest.length !== 29) throw Error('E_MIGRATION_MANIFEST');
  const files = git('ls-files','-z','--',dir).toString().split('\0').filter(f=>f.endsWith('/migration.sql'));
  verifyMap(manifest,files.map(f=>[f,hash(git('cat-file','blob',':'+f))]));
  const working = fs.readdirSync(dir,{withFileTypes:true}).filter(e=>e.isDirectory()).map(e=>dir+'/'+e.name+'/migration.sql').sort();
  let rawMatches=0;
  verifyMap(manifest, working.map((f,i)=>{
    const bytes=fs.readFileSync(f);
    if(hash(bytes)===manifest[i]?.[1]) rawMatches++;
    return [f,hash(Buffer.from(bytes.toString('utf8').replace(/\r\n/g,'\n')))];
  }));
  console.log('Migration integrity: index and normalized files '+files.length+'; raw LF '+rawMatches+'/'+files.length);
}
if(require.main===module) {
  try {verify();} catch {console.error('E_MIGRATION_MANIFEST');process.exitCode=1;}
}
module.exports={verifyMap};
