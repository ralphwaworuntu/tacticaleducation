const assert=require('node:assert/strict');
const {test}=require('node:test');
const {checkInstance,checkListener}=require('./instance.cjs');
test('NS-28',()=>{
  for(const engine of ['mariadb','mysql']){
    const expected={engine,version:'fixture',dataDir:'C:\\isolated\\data',marker:'fixture-instance'};
    const seen={...expected,host:'127.0.0.1',port:3316};
    checkInstance(expected,seen);
    assert.throws(()=>checkInstance(expected,{...seen,engine:'mariadb',dataDir:'C:\\xampp\\mysql\\data'}),{message:'E_DB_IDENTITY'});
  }
});
test('NS-29',()=>{
  const row={pid:123,port:3316,address:'127.0.0.1',image:'mysqld.exe'};
  checkListener(123,[row],false);
  assert.throws(()=>checkListener(123,[{...row,image:'ssh.exe'}],false),{message:'E_LISTENER_OWNER'});
  assert.throws(()=>checkListener(123,[row],true),{message:'E_LISTENER_OWNER'});
});
