const {test} = require('node:test');
const assert = require('node:assert/strict');
const {checkText,checkName} = require('./secret-scan.cjs');
const {verifyMap} = require('./migrations.cjs');
test('secret names and synthetic staged values are rejected',()=>{
  for(const f of ['backend/.env.development','nested/credentials-x.json','backups/db.sql','a/private.pem']) assert.throws(()=>checkName(f));
  checkName('backend/.env.example');
  for(const s of ['mysql://'+'user:FAKE'+'@fake.invalid/db','JWT_REFRESH_SECRET'+'=canary','ghp_'+'a'.repeat(36)]) assert.throws(()=>checkText(s));
  checkText('# JWT_REFRESH_SECRET=');
});
test('renames, missing entries and changed bytes fail the migration manifest',()=>{
  const expected=[['a','hash']];
  verifyMap(expected,[['a','hash']]);
  for(const entries of [[],[['b','hash']],[['a','other']]]) assert.throws(()=>verifyMap(expected,entries));
});
