'use strict';
const path = require('node:path').win32;
const {validateDatabase} = require('./database.cjs');
const {checkListener} = require('./instance.cjs');
const wsl=require('./wsl-instance.cjs');

const identitySQL = 'SELECT CONNECTION_ID() AS connectionId, @@server_uuid AS uuid, @@version AS version, @@version_comment AS vendor, @@port AS port, @@datadir AS dir, CURRENT_USER() AS account, DATABASE() AS db, CURRENT_ROLE() AS roles, @@partial_revokes AS partialRevokes';
const required = {
  app: ['SELECT','INSERT','UPDATE','DELETE'],
  seed: ['SELECT','INSERT'],
  migration: ['SELECT','INSERT','UPDATE','DELETE','CREATE','ALTER','DROP','INDEX','REFERENCES'],
};
function grants(rows, db, account, role, literalScopes, batchRights) {
  const minimum=role==='migration'?batchRights:required[role];
  if (!Array.isArray(minimum) || !minimum.length || minimum.some(r=>!required[role].includes(r))) throw Error('E_DB_PRIV_PLAN');
  const found = new Set();
  for (const row of rows) {
    const values = Object.values(row);
    const match = values.length === 1 && /^GRANT ([A-Z ,]+) ON (.+) TO (.+)$/.exec(values[0]);
    if (!match || match[3] !== account) throw Error('E_DB_PRIV_EXCESS');
    if (match[1] === 'USAGE' && match[2] === '*.*') continue;
    const scope = literalScopes ? db : db.replaceAll('_','\\_');
    if (match[2] !== '\x60'+scope+'\x60.*') throw Error('E_DB_PRIV_EXCESS');
    for (const right of match[1].split(', ')) {
      const allowed=role==='seed' ? [...minimum,'UPDATE'] : minimum;
      if (!allowed.includes(right)) throw Error(role === 'app' && ['CREATE','ALTER','DROP','INDEX'].includes(right) ? 'E_DB_PRIV_DDL_RUNTIME' : 'E_DB_PRIV_EXCESS');
      found.add(right);
    }
  }
  if (!minimum.every(r=>found.has(r))) throw Error('E_DB_PRIV_MISSING');
}
function localPath(value) {
  if (typeof value !== 'string' || !/^[a-z]:[\\/]/i.test(value) || value.split(/[\\/]/).some(x=>x==='..'||x.toLowerCase()==='xampp')) throw Error('E_DB_IDENTITY');
  return path.normalize(value).replace(/[\\]+$/,'').toLowerCase();
}
// query must be bound to the physical transaction/session used for all following work.
function checkPin(pin) {
  if (!pin || !/^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/i.test(pin.uuid) ||
      !['127.0.0.1','localhost'].includes(pin.accountHost)) throw Error('E_DB_IDENTITY');
  if(pin.platform==='wsl2'){wsl.checkPin(pin);return pin.dataDir;}
  if(pin.platform!==undefined || path.basename(localPath(pin.executable))!=='mysqld.exe') throw Error('E_DB_IDENTITY');
  return localPath(pin.dataDir);
}
function listenerPid(pin,obs) {
    if(pin.platform==='wsl2')return wsl.checkObservation(pin,obs);
    checkListener(obs.servicePid,obs.owners,obs.forwarded);
    if (obs.service !== 'TacticalAI-MySQL8046' || localPath(obs.executable)!==localPath(pin.executable)) throw Error('E_LISTENER_OWNER');
    return obs.servicePid;
}
async function verifySession({profile,role,url,pin,batchRights}, query, observe, openingPid) {
  validateDatabase(url,profile,role);
  const dataDir=checkPin(pin);
  const linux=pin.platform==='wsl2';
  const listener=async()=>listenerPid(pin,await observe());
  const pid=await listener();
  if (openingPid!==undefined && pid!==openingPid) throw Error('E_LISTENER_OWNER');
  const rows=await query(identitySQL);
  const target=new URL(url), db=target.pathname.slice(1), account=target.username+'@'+pin.accountHost;
  const s=rows[0];
  if(rows.length!==1 || s.uuid!==pin.uuid || (linux ? s.version!==wsl.version || s.vendor!=='(Ubuntu)' : s.version!=='8.0.46' || !/^MySQL Community Server\b/.test(s.vendor)) ||
     Number(s.port)!==3316 || (linux ? ![dataDir,dataDir+'/'].includes(s.dir) : localPath(s.dir)!==dataDir) || s.account!==account || s.db!==db || s.roles!=='NONE' ||
     !['0','1'].includes(String(s.partialRevokes))) throw Error('E_DB_IDENTITY');
  if (!/^[1-9][0-9]*$/.test(String(s.connectionId))) throw Error('E_DB_SESSION');
  if(linux)wsl.checkSettings(await query(wsl.settingsSQL));
  grants(await query('SHOW GRANTS'),db,'\x60'+target.username+'\x60@\x60'+pin.accountHost+'\x60',role,Number(s.partialRevokes)===1,batchRights);
  const end=await query('SELECT CONNECTION_ID() AS connectionId');
  if(end.length!==1 || String(end[0].connectionId)!==String(s.connectionId)) throw Error('E_DB_SESSION');
  if (await listener()!==pid) throw Error('E_LISTENER_OWNER');
}
module.exports={verifySession,grants,identitySQL,checkPin,listenerPid};
