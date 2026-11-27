'use strict';
// Operator-only acceptance functions for a disposable, separately authorized rehearsal.
// No executable entry point and no connections at import. Each adapter is bound to
// an independently pinned session and account by the provisioning operator.
const assert=require('node:assert/strict');
const {verifySession}=require('./mysql-session.cjs');
const {seedLite}=require('./seed-lite.cjs');
async function denied(action,codes) {
  await assert.rejects(action,e=>codes.includes(Number(e.errno??e.meta?.code)));
}
async function runCase(id,h) {
  assert.equal(h.disposable,true);
  const before=await h.snapshot(); // ordered row digests and schema for all three synthetic databases
  switch(id){
    case 'NS-22':
      await denied(()=>h.dev.query('SELECT id FROM tactical_education_test.User LIMIT 0'),[1044,1142]);break;
    case 'NS-23':
      await denied(()=>h.test.query('SELECT id FROM tactical_education_dev.User LIMIT 0'),[1044,1142]);break;
    case 'NS-24':
      assert.equal(await h.observer.tableExists('tai_probe'),false);
      await denied(()=>h.dev.query('CREATE TABLE tai_probe (id INT PRIMARY KEY)'),[1142,1044]);break;
    case 'NS-25':
      await assert.rejects(()=>verifySession(h.excess.config,h.excess.query,h.inspect),{message:'E_DB_PRIV_EXCESS'});break;
    case 'NS-26':
    case 'NS-45':
      // Exercise the actual MySQL permission check with an always-empty predicate.
      await denied(()=>h.seed.query('DELETE FROM User WHERE 1=0'),[1142,1044]);break;
    case 'NS-27':
      await assert.rejects(()=>verifySession({...h.dev.config,pin:{...h.dev.config.pin,uuid:h.wrongUUID}},h.dev.query,h.inspect),{message:'E_DB_IDENTITY'});break;
    case 'NS-46':
      assert.equal(await h.observer.hasForeignSeedEmail(),true);
      await assert.rejects(()=>seedLite(h.seed.config,h.seed.transaction,h.ownerKey,{dryRun:false}),{message:'E_SEED_COLLISION'});break;
    case 'NS-58': {
      const control=await h.observer.controlQuiz();
      assert.ok(control?.id && await h.observer.ownedQuizCount()>0);
      assert.ok(!h.ownedQuizIds.includes(control.id));
      const unownedBefore=await h.snapshotUnowned();
      await h.cleanupLiveData();
      assert.deepEqual(await h.observer.controlQuiz(),control);
      assert.equal(await h.observer.ownedQuizCount(),0);
      assert.deepEqual(await h.snapshotUnowned(),unownedBefore);
      return;
    }
    default: throw Error('E_UNKNOWN_SCENARIO');
  }
  assert.deepEqual(await h.snapshot(),before);
}
module.exports={runCase};
