const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const {run}=require('./command.cjs');
const cwd=path.resolve(__dirname,'..');
const clean={SystemRoot:process.env.SystemRoot};
test('NS-41',()=>{
  for(const file of ['http-test-cermat.ts','http-test-practice.ts']){
    for(const target of ['https://api.example.invalid/api/v1','https://api.tacticaleducation.id/api/v1']){
      const r=spawnSync(process.execPath,['-e',"global.fetch=()=>{throw Error('NETWORK_CALLED')};require('./scripts/'+process.argv[1])",file],
        {cwd,env:{...clean,TAI_APP_ENV:'local-test',API_URL:target},encoding:'utf8'});
      assert.equal(r.status,1); assert.equal(r.stderr.trim(),'E_API_TARGET');
    }
  }
});
test('NS-49',()=>{
  const code="require('dotenv').config=()=>{throw Error('DOTENV_CALLED')};require('./src/config/prisma.ts')";
  for(const [overrides,reason] of [[{},'E_UNIT_NO_DATABASE'],[{DATABASE_URL:'fake'},'E_OS_OVERRIDE']]){
    const r=spawnSync(process.execPath,['-r','ts-node/register/transpile-only','-e',code],
      {cwd,env:{...clean,TAI_APP_ENV:'local-unit',...overrides},encoding:'utf8'});
    assert.equal(r.status,1);assert.match(r.stderr,new RegExp(reason));assert.doesNotMatch(r.stderr,/Error: DOTENV_CALLED/);
  }
});
test('NS-51',()=>{
  const canary='CANARY-DO-NOT-LOG-001';
  const code="try{require('./safety/database.cjs').validateDatabase(['mysql:','//tai_dev_app:',process.argv[1],'@example.invalid:3316/db'].join(''),'local-dev')}catch(e){console.error(e.message);process.exitCode=1}";
  const r=spawnSync(process.execPath,['-e',code,canary],{cwd,env:clean,encoding:'utf8'});
  assert.equal(r.status,1);assert.equal(r.stderr.trim(),'E_DB_HOST');assert.ok(!(r.stdout+r.stderr).includes(canary));
});
test('NS-47',()=>{
  for(const profile of ['local-test','production']){
    const r=spawnSync(process.execPath,['safety/command.cjs','seed-lite'],{cwd,env:{...clean,TAI_APP_ENV:profile},encoding:'utf8'});
    assert.equal(r.status,1);assert.equal(r.stderr.trim(),'E_CMD_PROFILE');
  }
});
test('NS-44 and NS-48 launcher refusal',()=>{
  for(const cmd of ['seed','migrate reset','db push','migrate dev'])assert.throws(()=>run(cmd,[]),{message:'E_CMD_FORBIDDEN'});
});
