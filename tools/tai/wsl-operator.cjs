'use strict';
const fs=require('node:fs');
const root='/etc/tactical-ai/migration';
function checkOwnership({uid,gid,operatorUid,operatorGid,groups},entries){
  if(entries.length!==4)throw Error('E_MIGRATION_ACL');
  if(!Number.isSafeInteger(uid)||uid<=0||uid!==operatorUid||gid!==operatorGid||gid<=0||groups.some(g=>g!==gid))throw Error('E_MIGRATION_PRINCIPAL');
  for(const [i,s] of entries.entries()){
    const file=i===entries.length-1;
    if(s.isSymbolicLink() || (file?!s.isFile():!s.isDirectory()) || (i<2 ? s.uid!==0 || (s.mode&0o022)!==0 :
      s.uid!==uid || s.gid!==gid || (s.mode&0o7777)!==(file?0o600:0o700)) || (file&&s.nlink!==1)) throw Error('E_MIGRATION_ACL');
  }
}
// Metadata only. The broker must reopen with O_NOFOLLOW and fstat the same
// descriptor at authorized dispatch. This worktree never reads the secret.
function inspect(profile,operatorUid,operatorGid){
  if(process.platform!=='linux'||!['local-dev','local-stg'].includes(profile))throw Error('E_MIGRATION_PRINCIPAL');
  checkOwnership({uid:process.geteuid(),gid:process.getegid(),operatorUid,operatorGid,groups:process.getgroups()},
    ['/etc','/etc/tactical-ai',root,root+'/'+profile+'.env'].map(p=>fs.lstatSync(p)));
}
module.exports={inspect,checkOwnership};
