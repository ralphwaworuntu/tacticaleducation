'use strict';
const test=require('node:test'), assert=require('node:assert/strict');
const {prepare}=require('../../tools/tai/migration-request.cjs');
const {render}=require('../../tools/tai/mysql-service-config.cjs');
const {loadOperator}=require('./operator-profile.cjs');
const {grants}=require('./mysql-session.cjs');
const {rehearseLogin}=require('./fixture-login.cjs');
test('NS-48 deploy review is credential-free, sealed and non-executing',()=>{
  for(const args of [['migrate','reset'],['db','push'],['migrate','dev'],['review-deploy','local-test'],['review-deploy','local-dev','extra']])
    assert.throws(()=>prepare(args,{}),/E_CMD_FORBIDDEN/);
  for(const k of ['Database_Url','DIRECT_URL','MYSQL_PWD','PRISMA_SCHEMA_ENGINE_BINARY'])
    assert.throws(()=>prepare(['review-deploy','local-dev'],{[k]:'fixture'}),/E_OS_OVERRIDE/);
  const p=prepare(['review-deploy','local-dev'],{});
  const {checkProcess}=require('./environment.cjs');
  for(const key of ['direct_url','SHADOW_DATABASE_URL','MYSQL_PWD'])
    assert.throws(()=>checkProcess({TAI_APP_ENV:'local-dev',[key]:'fixture'}),/E_OS_OVERRIDE/);
  assert.equal(p.execution,'HOLD');assert.equal(p.migrations.length,29);
  assert.throws(()=>loadOperator('local-dev','migration'),/E_MIGRATION_PRINCIPAL/);
});
test('test runtime and migration batches reject excess database rights',()=>{
  const db='tactical_education_test', account='\x60tai_test\x60@\x60localhost\x60';
  const stmt=rights=>[{g:'GRANT '+rights+' ON \x60'+db+'\x60.* TO '+account}];
  assert.throws(()=>grants(stmt('SELECT, INSERT, UPDATE, DELETE, CREATE'),db,account,'app',true),/E_DB_PRIV_DDL_RUNTIME/);
  assert.throws(()=>grants(stmt('SELECT, INSERT'),db,account,'migration',true),/E_DB_PRIV_PLAN/);
  grants(stmt('SELECT, INSERT'),db,account,'migration',true,['SELECT','INSERT']);
  assert.throws(()=>grants(stmt('SELECT, INSERT, DROP'),db,account,'migration',true,['SELECT','INSERT']),/E_DB_PRIV_EXCESS/);
});
test('service config requires verified Windows casing and validated inputs',()=>{
  const s={lowerCase:1,charset:'utf8mb4',collation:'utf8mb4_unicode_ci',sqlMode:'STRICT_TRANS_TABLES'};
  for(const bad of [{lowerCase:0},{lowerCase:undefined},{charset:'utf8'},{sqlMode:'A\nport=1'}])
    assert.throws(()=>render({...s,...bad}));
  assert.match(render(s),/bind-address=127\.0\.0\.1\nport=3316\nmysqlx=OFF/);
});
test('fixture activation refuses non-dev or non-seed before opening a session',async()=>{
  for(const [profile,role] of [['local-test','seed'],['local-stg','seed'],['local-dev','app']])
    await assert.rejects(()=>rehearseLogin({profile,role},()=>assert.fail('session opened')),/E_CMD_PROFILE/);
});
