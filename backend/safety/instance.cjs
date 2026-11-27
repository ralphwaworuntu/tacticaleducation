'use strict';
const path = require('node:path').win32;
// D.3B will supply independently collected observations on the same DB session.
function checkInstance(expected, seen) {
  if (!expected || !seen || !['mysql','mariadb'].includes(expected.engine) ||
      !['engine','version','dataDir','marker'].every(key => typeof expected[key] === 'string' && expected[key]) ||
      !path.isAbsolute(expected.dataDir) || path.normalize(expected.dataDir).split(path.sep).some(s=>s.toLowerCase()==='xampp') ||
      seen.port !== 3316 || seen.host !== '127.0.0.1' || seen.engine !== expected.engine ||
      seen.version !== expected.version || seen.marker !== expected.marker || typeof seen.dataDir !== 'string' ||
      path.normalize(seen.dataDir).toLowerCase() !== path.normalize(expected.dataDir).toLowerCase() ||
      (expected.uuid && seen.uuid !== expected.uuid)) throw Error('E_DB_IDENTITY');
}
function checkListener(expectedPid, owners, forwarded) {
  if (!Number.isSafeInteger(expectedPid) || expectedPid <= 0 || forwarded !== false ||
      !Array.isArray(owners) || !owners.length ||
      owners.some(row=>row.pid!==expectedPid || row.address!=='127.0.0.1' || row.port!==3316 ||
        !['mysqld.exe','mariadbd.exe'].includes(row.image))) throw Error('E_LISTENER_OWNER');
}
module.exports = {checkInstance,checkListener};
