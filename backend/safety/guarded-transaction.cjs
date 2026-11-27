'use strict';
const {execFileSync}=require('node:child_process');
const path=require('node:path');
const {validateDatabase}=require('./database.cjs');
const {verifySession,checkPin}=require('./mysql-session.cjs');
const {checkListener}=require('./instance.cjs');
function observe() {
  const exe=path.join(process.env.SystemRoot,'System32/WindowsPowerShell/v1.0/powershell.exe');
  return JSON.parse(execFileSync(exe,['-NoProfile','-NonInteractive','-File',path.resolve(__dirname,'../../tools/tai/listener.ps1')],{encoding:'utf8',windowsHide:true,timeout:10000}));
}
// openTransaction is supplied by the authorized operator adapter. No public launcher enables it.
async function withGuard(config,openTransaction,work,inspect=observe) {
  validateDatabase(config.url,config.profile,config.role);
  checkPin(config.pin);
  const obs=await inspect();
  checkListener(obs.servicePid,obs.owners,obs.forwarded);
  if(obs.service!=='TacticalAI-MySQL8046'||!config.pin?.executable||path.win32.normalize(obs.executable).toLowerCase()!==path.win32.normalize(config.pin.executable).toLowerCase()) throw Error('E_LISTENER_OWNER');
  return openTransaction(async tx=>{
    await verifySession(config,sql=>tx.$queryRawUnsafe(sql),inspect,obs.servicePid);
    return work(tx);
  },{isolationLevel:'Serializable',timeout:120000});
}
module.exports={withGuard};
