const {test} = require('node:test');
const assert = require('node:assert/strict');
const {validateDatabase} = require('./database.cjs');
const valid = 'mysql://tai_dev_app:FAKE@127.0.0.1:3316/tactical_education_dev';
test('exact authority, role and database, without connections', () => {
  validateDatabase(valid,'local-dev');
  validateDatabase(valid + '?connection_limit=2&pool_timeout=5','local-dev');
  for (const host of ['localhost','127.1','[::1]','2130706433','0x7f.1','example.invalid','192.168.0.1','127.0.0.1@other']) {
    assert.throws(() => validateDatabase(valid.replace('127.0.0.1',host),'local-dev'));
  }
  for (const value of ['', ' ', valid.replace('mysql:', 'postgres:'), valid.replace('3316','3306'), valid.replace('dev_app','test'),valid.replace('dev_app','root'), valid.replace('_dev$', '_test')+'#',valid+'%00',valid+'?socket=x',valid+'?connection_limit=1&connection_limit=2']) {
    assert.throws(() => validateDatabase(value,'local-dev'));
  }
  assert.throws(() => validateDatabase(valid,'local-stg'));
  assert.throws(() => validateDatabase(valid,'local-unit'));
  assert.throws(() => validateDatabase(valid,'local-test','seed'));
  for(const [profile,suffix] of [['local-dev','dev'],['local-stg','stg']]){
    for(const [role,account] of [['app','app'],['migration','mig'],['seed','seed']]){
      validateDatabase('mysql://tai_'+suffix+'_'+account+':FAKE@127.0.0.1:3316/tactical_education_'+suffix,profile,role);
    }
  }
  validateDatabase('mysql://tai_test:FAKE@127.0.0.1:3316/tactical_education_test','local-test');
});
