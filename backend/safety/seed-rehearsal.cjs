'use strict';
const assert=require('node:assert/strict');
const {seedLite}=require('./seed-lite.cjs');
// A future disposable dev fixture with no seed-owned rows. No CLI entry point.
async function rehearseSeed(config,transaction,key,snapshot) {
  if(config.profile!=='local-dev'||config.role!=='seed') throw Error('E_CMD_PROFILE');
  const baseline=await snapshot();
  const preview=await seedLite(config,transaction,key);
  assert.ok(preview.pending===preview.planned && preview.pending>0);
  assert.deepEqual(await snapshot(),baseline);
  const stop=new Error('E_PROBE_ROLLBACK');
  const abort=(work,options)=>transaction(async tx=>{await work(tx);throw stop;},options);
  await assert.rejects(()=>seedLite(config,abort,key,{dryRun:false}),err=>err===stop);
  assert.deepEqual(await snapshot(),baseline);
  const first=await seedLite(config,transaction,key,{dryRun:false});
  assert.equal(first.created,preview.pending);
  const committed=await snapshot();
  const again=await seedLite(config,transaction,key,{dryRun:false});
  assert.equal(again.created,0);
  assert.deepEqual(await snapshot(),committed);
}
module.exports={rehearseSeed};
