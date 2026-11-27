'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {checkProcessBoundary,checkGuestBoundary}=require('../../tools/tai/wsl-operator.cjs');
const status=['CapInh','CapPrm','CapEff','CapBnd','CapAmb'].map(k=>k+':\t0000000000000000').concat('NoNewPrivs:\t1').join('\n');
test('NS-48 checks active WSL interop and mounted Windows volumes independently of environment names',()=>{
  const clean='41 29 8:1 / / rw - ext4 /dev/sdc rw';
  checkGuestBoundary('ext4',clean,false);
  assert.throws(()=>checkGuestBoundary('ext4',clean,true),/E_OPERATOR_GUEST/);
  assert.throws(()=>checkGuestBoundary('9p',clean,false),/E_OPERATOR_GUEST/);
  for(const mount of ['52 41 0:1 / /data rw - drvfs C: rw','52 41 0:1 / /other rw - 9p drvfs rw,aname=drvfs','52 41 0:1 / /mnt/c rw - virtiofs hostfs rw']){
    assert.throws(()=>checkGuestBoundary('ext4',clean+'\n'+mount,false),/E_OPERATOR_MOUNT/);
  }
});
test('NS-48 rejects privilege-bearing Linux brokers before credential inspection',()=>{
  checkProcessBoundary(status,['PATH','LANG']);
  for(const k of ['CapInh','CapPrm','CapEff','CapBnd','CapAmb']){
    assert.throws(()=>checkProcessBoundary(status.replace(k+':\t0',k+':\t1'),[]),/E_OPERATOR_CAPABILITIES/);
  }
  assert.throws(()=>checkProcessBoundary(status.replace('NoNewPrivs:\t1','NoNewPrivs:\t0'),[]),/E_OPERATOR_PRIVILEGES/);
});
test('NS-48 rejects inherited Windows interop, credential and loader settings',()=>{
  for(const k of ['WSL_INTEROP','WSLENV','MYSQL_PWD','DIRECT_URL','TEST_DATABASE_URL','PRISMA_QUERY_ENGINE_LIBRARY','LD_PRELOAD','NODE_OPTIONS']){
    assert.throws(()=>checkProcessBoundary(status,[k]),/E_OPERATOR_ENV/);
  }
});
