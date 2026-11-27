'use strict';
const {randomBytes}=require('node:crypto');
const bcrypt=require('bcryptjs');
const {records}=require('./seed-lite.cjs');
const {withGuard}=require('./guarded-transaction.cjs');
// A single dev MEMBER is enabled only inside the verified transaction. An
// independent HTTP process cannot see this activation. No tokens are issued.
async function rehearseLogin(config,openTransaction,key) {
  if(config.profile!=='local-dev'||config.role!=='seed') throw Error('E_CMD_PROFILE');
  const fixture=records(key).find(x=>x.model==='user'&&x.row.email==='siswa-1@example.test').row;
  const rolledBack=new Error('E_REHEARSAL_ROLLBACK');
  try{
    await withGuard(config,openTransaction,async tx=>{
      const password=randomBytes(32).toString('base64url');
      const result=await tx.user.updateMany({where:{...fixture,isEmailVerified:false},data:{passwordHash:await bcrypt.hash(password,12),isActive:true,isEmailVerified:true}});
      if(result.count!==1) throw Error('E_FIXTURE_OWNER');
      const member=await tx.user.findUnique({where:{id:fixture.id}});
      if(!member?.isActive || !member.isEmailVerified || member.role!=='MEMBER' || !(await bcrypt.compare(password,member.passwordHash))) throw Error('E_FIXTURE_LOGIN');
      throw rolledBack;
    });
  }catch(error){if(error===rolledBack)return;throw error;}
  throw Error('E_FIXTURE_ROLLBACK');
}
module.exports={rehearseLogin};
