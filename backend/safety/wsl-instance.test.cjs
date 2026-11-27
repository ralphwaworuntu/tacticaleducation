'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const w=require('./wsl-instance.cjs'),{withGuard}=require('./guarded-transaction.cjs');
const {template}=require('./operator-profile.cjs');
const {checkOwnership}=require('../../tools/tai/wsl-operator.cjs');
const pin={platform:'wsl2',machineId:'a'.repeat(32),uuid:'12345678-1234-4321-a123-123456789abc',dataDir:w.dataDir,executable:w.executable,accountHost:'127.0.0.1'};
const sock='LISTEN 0 128 127.0.0.1:3316 0.0.0.0:* users:(("mysqld",pid=510,fd=5))';
const obs={...pin,fsType:'ext4',kernel:'6.6-microsoft-standard-WSL2',servicePid:510,unit:'tai-mysql.service',user:'mysql',mysqlUid:105,dataUid:105,processUids:[105,105,105,105],sameNet:true,listeners:sock};
test('WSL service requires actual unprivileged process and datadir ownership',()=>{
  for(const changed of [{mysqlUid:0},{dataUid:0},{processUids:[105,0,105,105]},{processUids:[105]},{processUids:undefined}])
    assert.throws(()=>w.checkObservation(pin,{...obs,...changed}),/E_SERVICE_UID/);
});
const settings={casing:0,charset:'utf8mb4',clientCharset:'utf8mb4',resultCharset:'utf8mb4',connectionCharset:'utf8mb4',dbCollation:'utf8mb4_unicode_ci',serverCollation:'utf8mb4_0900_ai_ci',connectionCollation:'utf8mb4_general_ci',sessionMode:w.sqlMode,globalMode:w.sqlMode};
test('WSL observer rejects wrong guest, mounts, PID and additional daemon listeners',()=>{
  assert.equal(w.checkObservation(pin,obs),510);
  for(const change of [{machineId:'x'},{dataDir:'/mnt/c/data'},{fsType:'9p'},{kernel:'linux'},{sameNet:false},{listeners:sock.replace('mysqld','ssh')},{listeners:sock.replace('127.0.0.1','0.0.0.0')},{listeners:sock+'\n'+sock.replace(':3316',':33060')}]){
    assert.throws(()=>w.checkObservation(pin,{...obs,...change}));
  }
});
test('Ubuntu MySQL guard checks production session settings before work',async()=>{
  const config={profile:'local-dev',role:'app',pin,url:template('local-dev').DATABASE_URL.replace('<PRIVATE_PERCENT_ENCODED>','fixture')};
  const s={connectionId:42,uuid:pin.uuid,version:w.version,vendor:'(Ubuntu)',port:3316,dir:w.dataDir,account:'tai_dev_app@127.0.0.1',db:'tactical_education_dev',roles:'NONE',partialRevokes:1};
  const grant='GRANT SELECT, INSERT, UPDATE, DELETE ON \x60tactical_education_dev\x60.* TO \x60tai_dev_app\x60@\x60127.0.0.1\x60';
  let work=0;const call=change=>withGuard(config,callback=>callback({$queryRawUnsafe:sql=>sql===w.settingsSQL?[{...settings,...change}]:sql==='SHOW GRANTS'?[{g:grant}]:[s]}),()=>++work,()=>obs);
  await call({});
  for(const change of [{casing:1},{casing:null},{dbCollation:'utf8mb4_general_ci'},{globalMode:''},{connectionCollation:'utf8mb4_unicode_ci'}]) await assert.rejects(()=>call(change),/E_DB_PARITY/);
  assert.equal(work,1);
});
test('NS-48 Linux operator metadata checks fail closed on shared files and principals',()=>{
  const id={uid:2012,gid:2012,operatorUid:2012,operatorGid:2012,groups:[2012]};
  const item=(uid,mode,file=false)=>({uid,gid:uid,mode,nlink:1,isDirectory:()=>!file,isFile:()=>file,isSymbolicLink:()=>false});
  const entries=[item(0,0o755),item(0,0o755),item(2012,0o700),item(2012,0o600,true)];
  checkOwnership(id,entries);
  for(const actor of [{uid:0},{uid:1000},{groups:[27,2012]}])assert.throws(()=>checkOwnership({...id,...actor},entries));
  for(const delta of [{mode:0o640},{nlink:2},{isSymbolicLink:()=>true}])assert.throws(()=>checkOwnership(id,[...entries.slice(0,3),{...entries[3],...delta}]));
});
