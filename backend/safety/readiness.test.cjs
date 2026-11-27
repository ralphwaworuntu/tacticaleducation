'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises'),path=require('node:path'),os=require('node:os');
const {envelope}=require('../../tools/tai/backup-envelope.cjs');
const {template}=require('./operator-profile.cjs');
const {records}=require('./seed-lite.cjs');
const {verifySession,identitySQL}=require('./mysql-session.cjs');
const {withGuard}=require('./guarded-transaction.cjs');
const config={profile:'local-dev',role:'app',url:template('local-dev').DATABASE_URL.replace('<PRIVATE_PERCENT_ENCODED>','fixture'),
  pin:{uuid:'12345678-1234-4321-a123-123456789abc',executable:'C:/TacticalAI/bin/mysqld.exe',accountHost:'localhost',dataDir:'C:/TacticalAI/data'}};
const obs={service:'TacticalAI-MySQL8046',servicePid:12,owners:[{pid:12,address:'127.0.0.1',port:3316,image:'mysqld.exe'}],forwarded:false,executable:config.pin.executable};
const identity={connectionId:42,uuid:config.pin.uuid,version:'8.0.46',vendor:'MySQL Community Server - GPL',port:3316,dir:config.pin.dataDir,account:'tai_dev_app@localhost',db:'tactical_education_dev',roles:'NONE',partialRevokes:1};
const statement='GRANT SELECT, INSERT, UPDATE, DELETE ON \x60tactical_education_dev\x60.* TO \x60tai_dev_app\x60@\x60localhost\x60';
function probe(changes={},grant=statement){return sql=>sql===identitySQL?[{...identity,...changes}]:sql==='SHOW GRANTS'?[{grant}]:[{connectionId:42}];}
test('D.3B identity and exact grants verified on same session',async()=>{
  await verifySession(config,probe(),()=>obs);
  for(const change of [{connectionId:43},{uuid:'other'},{vendor:'MariaDB'},{version:'8.4'},{db:'tactical_education'},{account:'root@localhost'},{roles:'active'},{partialRevokes:0},{dir:'C:/xampp/data'}])
    await assert.rejects(()=>verifySession(config,probe(change),()=>obs));
  for(const grant of [statement.replace('SELECT','CREATE'),statement+' WITH GRANT OPTION',statement.replace('tactical_education_dev','tactical_education_test'),statement.replace('SELECT, INSERT, UPDATE, DELETE','SELECT')])
    await assert.rejects(()=>verifySession(config,probe({},grant),()=>obs));
});
test('guard refuses invalid target or listener before opening transaction',async()=>{
  let opens=0;
  for(const [c,o] of [[{...config,url:''},obs],[config,{...obs,forwarded:true}],[config,{...obs,executable:'C:/other/mysqld.exe'}]])
    await assert.rejects(()=>withGuard(c,()=>++opens,()=>{},()=>o));
  assert.equal(opens,0);
});
test('private profile templates separate all seven identities and unit has no URL',()=>{
  const users=new Set();
  for(const profile of ['local-dev','local-stg','local-test']){
    for(const role of profile==='local-test'?['app','migration']:['app','migration','seed']){
      const fields=template(profile,role);
      const raw=fields.DATABASE_URL??fields.TEST_DATABASE_URL;
      users.add(new URL(raw).username);
      assert.equal('TEST_DATABASE_URL' in fields,profile==='local-test');
    }
  }
  assert.equal(users.size,7);assert.equal(Object.keys(template('local-unit')).length,2);
});
test('fixture manifest is deterministic, scoped and inert',()=>{
  const a=records(Buffer.alloc(32,1));
  assert.deepEqual(a,records(Buffer.alloc(32,1)));
  assert.notEqual(a[0].row.id,records(Buffer.alloc(32,2))[0].row.id);
  assert.equal(new Set(a.map(x=>x.row.id)).size,a.length);
  assert.equal(a.filter(x=>x.model==='user'&&x.row.role==='ADMIN').length,3);
  assert.equal(a.filter(x=>x.model==='user'&&x.row.role==='MEMBER').length,30);
  const {Prisma}=require('@prisma/client');
  for(const {model,row} of a){
    const schema=Prisma.dmmf.datamodel.models.find(m=>m.name.toLowerCase()===model.toLowerCase());
    assert.ok(schema,model);
    for(const key of Object.keys(row)) assert.ok(schema.fields.some(f=>f.name===key),model+'.'+key);
    for(const f of schema.fields.filter(f=>f.isRequired && !f.isList && f.kind!=='object' && !f.isUpdatedAt && !f.hasDefaultValue))
      assert.ok(f.name in row || (model==='user' && f.name==='passwordHash'),model+'.'+f.name);
  }
});
test('doctor rejects password reuse across operator roles',()=>{
  const {verifyCredentialSeparation}=require('./operator-profile.cjs');
  function get(profile,role,shared){
    const f=template(profile,role),key=profile==='local-test'?'TEST_DATABASE_URL':'DATABASE_URL';
    f[key]=f[key].replace('<PRIVATE_PERCENT_ENCODED>',shared?'fixture':profile+'-'+role);
    return f;
  }
  verifyCredentialSeparation((p,r)=>get(p,r,false));
  assert.throws(()=>verifyCredentialSeparation((p,r)=>get(p,r,true)),/E_DB_SHARED_CREDENTIAL/);
});
test('runtime acceptance harness rejects mixed profiles before any adapter runs',()=>{
  const {acceptanceFixture}=require('./acceptance-fixture.cjs');
  assert.throws(()=>acceptanceFixture({dev:{config:{...config,profile:'local-stg'}}},{}),/E_FIXTURE_BINDING/);
});
test('encrypted backup round trip and tamper refusal on synthetic bytes',async t=>{
  const dir=await fs.mkdtemp(path.join(os.tmpdir(),'tai-envelope-'));
  t.after(()=>fs.rm(dir,{recursive:true,force:true}));
  const file=n=>path.join(dir,n),key=Buffer.alloc(32,17);
  await fs.writeFile(file('fixture'),'synthetic rows');
  await envelope(file('fixture'),file('encrypted'),key);
  await envelope(file('encrypted'),file('restored'),key,true);
  assert.equal(await fs.readFile(file('restored'),'utf8'),'synthetic rows');
  const bytes=await fs.readFile(file('encrypted'));bytes[20]^=1;
  await fs.writeFile(file('altered'),bytes);
  await assert.rejects(()=>envelope(file('altered'),file('untrusted'),key,true));
  await assert.rejects(()=>fs.access(file('untrusted')));
});
