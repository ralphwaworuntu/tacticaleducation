'use strict';
const {createHash}=require('node:crypto');
const {withGuard}=require('./guarded-transaction.cjs');
const {identitySQL}=require('./mysql-session.cjs');
const {validateDatabase}=require('./database.cjs');
function serialize(value) {
  return JSON.stringify(value,(_,v)=>typeof v==='bigint'?{bigint:v.toString()}:v);
}
function session(binding) {
  const {config,transaction}=binding;
  validateDatabase(config.url,config.profile,config.role);
  return fn=>withGuard(config,transaction,fn);
}
async function digest(tx,excludedQuizzes=[]) {
  const tables=await tx.$queryRawUnsafe("SELECT TABLE_NAME AS name FROM information_schema.tables WHERE TABLE_SCHEMA=DATABASE() AND TABLE_TYPE='BASE TABLE' ORDER BY TABLE_NAME");
  const result={};
  for(const {name} of tables){
    if(!/^[a-z0-9_]+$/i.test(name)) throw Error('E_FIXTURE_TABLE');
    const all=await tx.$queryRawUnsafe('SELECT * FROM \x60'+name+'\x60');
    const rows=name.toLowerCase()==='quiz'?all.filter(row=>!excludedQuizzes.includes(row.id)):all;
    const hash=createHash('sha256');
    for(const row of rows.map(serialize).sort()) hash.update(row).update('\n');
    result[name]=[rows.length,hash.digest('hex')];
  }
  return result;
}
// Bind clients to pre-provisioned, synthetic databases. No credentials in options or output logs.
function acceptanceFixture(bindings,controls) {
  for(const [key,profile,role] of [['dev','local-dev','app'],['test','local-test','app'],['stg','local-stg','app'],['seed','local-dev','seed']]){
    if(bindings[key]?.config.profile!==profile||bindings[key].config.role!==role) throw Error('E_FIXTURE_BINDING');
  }
  const db=Object.fromEntries(Object.entries(bindings).filter(([k])=>['dev','test','stg','seed'].includes(k)).map(([k,v])=>[k,session(v)]));
  const statements=new Set(['SELECT id FROM tactical_education_test.User LIMIT 0','SELECT id FROM tactical_education_dev.User LIMIT 0','CREATE TABLE tai_probe (id INT PRIMARY KEY)','DELETE FROM User WHERE 1=0']);
  function actor(key){
    return {...bindings[key],query(sql){
      if(!statements.has(sql)&&sql!==identitySQL&&sql!=='SHOW GRANTS'&&sql!=='SELECT CONNECTION_ID() AS connectionId') throw Error('E_FIXTURE_QUERY');
      return db[key](tx=>/^(CREATE|DELETE)/.test(sql)?tx.$executeRawUnsafe(sql):tx.$queryRawUnsafe(sql));
    }};
  }
  return {...controls,dev:actor('dev'),test:actor('test'),seed:actor('seed'),
    async snapshot(){
      const data={};
      for(const k of ['dev','test','stg']) data[k]=await db[k](digest);
      return data;
    },
    observer:{
      tableExists:()=>db.dev(async tx=>(await tx.$queryRawUnsafe("SELECT 1 FROM information_schema.tables WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='tai_probe'")).length!==0),
      hasForeignSeedEmail:()=>db.dev(async tx=>{const r=await tx.user.findUnique({where:{email:'admin@example.test'}});return !!r && r.id!==require('./seed-lite.cjs').records(controls.ownerKey)[0].row.id;}),
      controlQuiz:()=>db.test(tx=>tx.quiz.findUnique({where:{id:controls.controlQuizId}})),
      ownedQuizCount:()=>db.test(tx=>tx.quiz.count({where:{createdById:{in:controls.ownedUserIds}}})),
    },
    snapshotUnowned:()=>db.test(tx=>digest(tx,controls.ownedQuizIds)),
  };
}
module.exports={acceptanceFixture};
