'use strict';
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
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
function checkGuestBoundary(vaultFs,mountInfo,interopEnabled){
  if(vaultFs!=='ext4'||interopEnabled!==false)throw Error('E_OPERATOR_GUEST');
  const mounts=mountInfo.trim().split('\n');
  for(const line of mounts){
    const [fields,driver]=line.split(' - ');
    if(!driver||fields.split(' ').length<6)throw Error('E_OPERATOR_MOUNT');
    const mountpoint=fields.split(' ')[4], [type,source,options]=driver.split(' ');
    if(type==='drvfs'||(type==='9p'&&/aname=drvfs/i.test(options))||
      (['9p','virtiofs'].includes(type)&&(/^\/mnt\/[a-z](?:\/|$)/i.test(mountpoint)||/^[a-z]:/i.test(source))))throw Error('E_OPERATOR_MOUNT');
  }
}
// Inspect kernel-reported process state, independently of the file owner.
function checkProcessBoundary(status,envNames){
  for(const field of ['CapInh','CapPrm','CapEff','CapBnd','CapAmb']){
    const value=status.match(new RegExp('^'+field+':\\s*([0-9a-fA-F]+)$','m'))?.[1];
    if(!value || !/^0+$/.test(value))throw Error('E_OPERATOR_CAPABILITIES');
  }
  if(!/^NoNewPrivs:\s*1$/m.test(status))throw Error('E_OPERATOR_PRIVILEGES');
  if(envNames.some(k=>/^(WSL_INTEROP|WSLENV|.*DATABASE_URL|DIRECT_URL|MYSQL.*|PRISMA_.*|NODE_OPTIONS|NODE_PATH|LD_.*)$/i.test(k)))throw Error('E_OPERATOR_ENV');
}
// Metadata only. The broker must reopen with O_NOFOLLOW and fstat the same
// descriptor at authorized dispatch. This worktree never reads the secret.
function inspect(profile,operatorUid,operatorGid){
  if(process.platform!=='linux'||!['local-dev','local-stg'].includes(profile))throw Error('E_MIGRATION_PRINCIPAL');
  if(process.getuid()!==process.geteuid()||process.getgid()!==process.getegid())throw Error('E_MIGRATION_PRINCIPAL');
  checkProcessBoundary(fs.readFileSync('/proc/self/status','utf8'),Object.keys(process.env));
  const binfmt='/proc/sys/fs/binfmt_misc';
  const status=fs.readFileSync(binfmt+'/status','utf8').trim();
  if(!['enabled','disabled'].includes(status))throw Error('E_OPERATOR_GUEST');
  const winInterop=status==='enabled'&&fs.readdirSync(binfmt).filter(name=>!['status','register'].includes(name)).some(name=>{
    const handler=fs.readFileSync(binfmt+'/'+name,'utf8');
    return /^enabled$/m.test(handler)&&(/^WSLInterop/i.test(name)||/^interpreter \/init$/m.test(handler)||/^magic 4d5a/i.test(handler));
  });
  const fsType=execFileSync('/usr/bin/findmnt',['-n','-o','FSTYPE','-T',root+'/'+profile+'.env'],{encoding:'utf8',timeout:5000,env:{LANG:'C'}}).trim();
  checkGuestBoundary(fsType,fs.readFileSync('/proc/self/mountinfo','utf8'),winInterop);
  checkOwnership({uid:process.geteuid(),gid:process.getegid(),operatorUid,operatorGid,groups:process.getgroups()},
    ['/etc','/etc/tactical-ai',root,root+'/'+profile+'.env'].map(p=>fs.lstatSync(p)));
}
module.exports={inspect,checkOwnership,checkProcessBoundary,checkGuestBoundary};
