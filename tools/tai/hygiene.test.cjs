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
test('only the approved additive migration is split from the 29 historical entries',()=>{
  const {split}=require('./migrations.cjs');
  const additive=require('./additive-migrations.json');
  const result=split([['backend/prisma/migrations/20251224081327_tactical_db/migration.sql','h'],...additive]);
  assert.equal(result.historical.length,1);
  assert.deepEqual(result.added,additive);
  assert.equal(additive.length,1);
  assert.match(additive[0][0],/_add_director_tutor_roles\/migration\.sql$/);
});
