'use strict';
const fs=require('node:fs');
const {execFileSync}=require('node:child_process');
const dataDir='/var/lib/tactical-ai/mysql';
const executable='/usr/sbin/mysqld';
const version='8.0.46-0ubuntu0.24.04.5';
const sqlMode='ONLY_FULL_GROUP_BY,STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';
const settingsSQL='SELECT @@lower_case_table_names AS casing, @@character_set_server AS charset, @@character_set_client AS clientCharset, @@character_set_results AS resultCharset, @@character_set_connection AS connectionCharset, @@collation_server AS serverCollation, @@collation_database AS dbCollation, @@collation_connection AS connectionCollation, @@SESSION.sql_mode AS sessionMode, @@GLOBAL.sql_mode AS globalMode';
function checkSettings(rows){
  const s=rows[0], modes=v=>typeof v==='string' && v.split(',').sort().join()===sqlMode.split(',').sort().join();
  if(rows.length!==1 || String(s.casing)!=='0' || ![s.charset,s.clientCharset,s.resultCharset,s.connectionCharset].every(v=>v==='utf8mb4') || s.serverCollation!=='utf8mb4_0900_ai_ci' || s.dbCollation!=='utf8mb4_unicode_ci' || s.connectionCollation!=='utf8mb4_general_ci' || !modes(s.sessionMode)||!modes(s.globalMode)) throw Error('E_DB_PARITY');
}
function checkPin(pin){
  if(!/^[a-f0-9]{32}$/.test(pin.machineId)||pin.executable!==executable||pin.dataDir!==dataDir)throw Error('E_DB_IDENTITY');
}
function checkObservation(pin,o){
  checkPin(pin);
  if(!Number.isSafeInteger(o.mysqlUid)||o.mysqlUid<=0||o.dataUid!==o.mysqlUid||
    !Array.isArray(o.processUids)||o.processUids.length!==4||!o.processUids.every(uid=>uid===o.mysqlUid))throw Error('E_SERVICE_UID');
  if(o.machineId!==pin.machineId || o.fsType!=='ext4' || o.dataDir!==dataDir || o.executable!==executable || o.unit!=='tai-mysql.service' || o.user!=='mysql' || o.sameNet!==true || !Number.isSafeInteger(o.servicePid) || o.servicePid<=1 || !/^\S*WSL2\S*$/i.test(o.kernel.trim()))throw Error('E_LISTENER_OWNER');
  const tcp=o.listeners.trim().split('\n').filter(Boolean).map(l=>l.trim().split(/\s+/));
  const owned=row=>row.slice(5).join(' ').includes('"mysqld",pid='+o.servicePid+',');
  const relevant=tcp.filter(r=>r[3]?.endsWith(':3316')||owned(r));
  if(relevant.length!==1 || relevant[0][0]!=='LISTEN' || relevant[0][3]!=='127.0.0.1:3316' || !owned(relevant[0]))throw Error('E_LISTENER_OWNER');
  return o.servicePid;
}
function observe(){
  if(process.platform!=='linux')throw Error('E_WSL_REQUIRED');
  const cmd=(exe,args)=>execFileSync(exe,args,{encoding:'utf8',timeout:5000,env:{LANG:'C',PATH:'/usr/sbin:/usr/bin:/sbin:/bin'}}).trim();
  const prop=k=>cmd('/usr/bin/systemctl',['show','tai-mysql.service','--property='+k,'--value']);
  const pid=Number(prop('MainPID'));
  if(!Number.isSafeInteger(pid)||pid<=1||prop('ActiveState')!=='active')throw Error('E_LISTENER_OWNER');
  const status=fs.readFileSync('/proc/'+pid+'/status','utf8');
  const uidFields=/^Uid:[ \t]+(\d+[ \t]+\d+[ \t]+\d+[ \t]+\d+)$/m.exec(status);
  if(!uidFields)throw Error('E_SERVICE_UID');
  return {machineId:fs.readFileSync('/etc/machine-id','utf8').trim(),kernel:fs.readFileSync('/proc/sys/kernel/osrelease','utf8'),servicePid:pid,
    mysqlUid:Number(cmd('/usr/bin/id',['-u','mysql'])),dataUid:fs.statSync(dataDir).uid,processUids:uidFields[1].split(/\s+/).map(Number),
    unit:prop('Id'),user:prop('User'),executable:fs.readlinkSync('/proc/'+pid+'/exe'),sameNet:fs.readlinkSync('/proc/self/ns/net')===fs.readlinkSync('/proc/'+pid+'/ns/net'),
    dataDir:fs.realpathSync(dataDir),fsType:cmd('/usr/bin/findmnt',['-n','-o','FSTYPE','-T',dataDir]),listeners:cmd('/usr/bin/ss',['-H','-lntp'])};
}
module.exports={dataDir,executable,version,sqlMode,settingsSQL,checkSettings,checkPin,checkObservation,observe};
