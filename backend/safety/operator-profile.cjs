'use strict';
const {validateDatabase} = require('./database.cjs');
const fs=require('node:fs'), path=require('node:path');
const {parseEnv}=require('node:util');
const {checkProfile,checkProcess}=require('./environment.cjs');
function template(profile,role='app') {
  const mode={'local-dev':'development','local-stg':'production','local-test':'test','local-unit':'test'}[profile];
  if (!mode) throw Error('E_CMD_PROFILE');
  const fields={TAI_WORKTREE_ID:'tactical-ai-office-dev',NODE_ENV:mode};
  if(profile==='local-unit') {
    if(role!=='app') throw Error('E_CMD_PROFILE');
    return fields;
  }
  const prefix={'local-dev':'dev','local-stg':'stg','local-test':'test'}[profile];
  const suffix={app:'app',migration:'mig',seed:'seed'}[role];
  if(!suffix || (prefix==='test' && role==='seed')) throw Error('E_CMD_PROFILE');
  const key=prefix==='test'?'TEST_DATABASE_URL':'DATABASE_URL';
  const user=prefix==='test'?'tai_test':'tai_'+prefix+'_'+suffix;
  fields[key]='mysql://'+user+':<PRIVATE_PERCENT_ENCODED>@127.0.0.1:3316/tactical_education_'+prefix;
  if(role==='app') {
    const port={dev:5000,test:5001,stg:5002}[prefix], origin='http://127.0.0.1:'+({dev:5173,test:5174,stg:4173}[prefix]);
    Object.assign(fields,{PORT:String(port),APP_URL:origin,FRONTEND_URL:origin,JWT_ACCESS_SECRET:'<PRIVATE_ACCESS>',JWT_REFRESH_SECRET:'<PRIVATE_REFRESH>'});
  }
  return fields;
}
function loadOperator(profile,role) {
  // Migration credentials belong to a different Windows principal and are
  // never loaded by this worktree, including from a predictable user profile.
  if(role==='migration') throw Error('E_MIGRATION_PRINCIPAL');
  if(checkProcess(process.env)!==profile) throw Error('E_CMD_PROFILE');
  const expected=template(profile,role);
  if(profile==='local-unit') return expected;
  const root=String.raw`C:\Users\user\AppData\Local\TacticalAI\profiles`;
  const file=path.join(root,profile+(role==='app'?'':'.'+role)+'.env');
  if(fs.realpathSync(file).toLowerCase()!==file.toLowerCase()) throw Error('E_PROFILE_PATH');
  const fields=parseEnv(fs.readFileSync(file,'utf8'));
  if(Object.keys(fields).sort().join()!==Object.keys(expected).sort().join() || fields.NODE_ENV!==expected.NODE_ENV ||
    fields.TAI_WORKTREE_ID!==expected.TAI_WORKTREE_ID || Object.values(fields).some(v=>/[<>]/.test(v))) throw Error('E_PROFILE_FIELDS');
  if(role==='app') return checkProfile(profile,fields);
  validateDatabase(fields[profile==='local-test'?'TEST_DATABASE_URL':'DATABASE_URL'],profile,role);
  return fields;
}
// Operator supplies the seven role profiles in memory after provisioning.
function verifyCredentialSeparation(getFields) {
  const passwords=new Set();
  for(const profile of ['local-dev','local-test','local-stg']){
    const roles=profile==='local-test'?['app']:['app','migration','seed'];
    for(const role of roles){
      const fields=getFields(profile,role);
      const raw=fields[profile==='local-test'?'TEST_DATABASE_URL':'DATABASE_URL'];
      validateDatabase(raw,profile,role);
      const password=decodeURIComponent(new URL(raw).password);
      if(passwords.has(password)) throw Error('E_DB_SHARED_CREDENTIAL');
      passwords.add(password);
    }
  }
}
module.exports={template,loadOperator,verifyCredentialSeparation};
