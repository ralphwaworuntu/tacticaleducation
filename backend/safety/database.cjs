'use strict';
// Static validation only. No DNS, sockets, Prisma or environment access.
const targets = new Map([
  ['local-dev', ['dev', { app:'tai_dev_app', migration:'tai_dev_mig', seed:'tai_dev_seed' }]],
  ['local-test', ['test', { app:'tai_test', migration:'tai_test' }]],
  ['local-stg', ['stg', { app:'tai_stg_app', migration:'tai_stg_mig', seed:'tai_stg_seed' }]],
]);
function validateDatabase(raw, profile, role = 'app') {
  if (!raw) throw Error('E_DB_URL_EMPTY');
  if (typeof raw !== 'string' || /[\s\\#\x00-\x1f\x7f]/.test(raw)) throw Error('E_DB_URL_MALFORMED');
  if (!raw.startsWith('mysql://')) throw Error('E_DB_PROTO');
  const parts = /^mysql:\/\/([A-Za-z0-9_]+):((?:[A-Za-z0-9._~-]|%[A-Fa-f0-9]{2})+)@([^:@/?]+):([0-9]+)\/([a-zA-Z0-9_]+)(?:\?([^#]+))?$/.exec(raw);
  if (!parts) throw Error('E_DB_URL_MALFORMED');
  const [, user, password, host, port, db, query] = parts;
  let url, decoded;
  try { url = new URL(raw); decoded = decodeURIComponent(password); } catch { throw Error('E_DB_URL_MALFORMED'); }
  if (/[\x00-\x1f\x7f]/.test(decoded) || url.username !== user || url.password !== password ||
      url.hostname !== host || url.port !== port || url.pathname !== '/' + db) throw Error('E_DB_URL_MALFORMED');
  if (host !== '127.0.0.1') throw Error('E_DB_HOST');
  if (port !== '3316') throw Error('E_DB_PORT');
  const target = targets.get(profile);
  if (!target || !Object.hasOwn(target[1],role)) throw Error('E_CMD_PROFILE');
  if (db !== 'tactical_education_' + target[0]) throw Error('E_DB_NAME');
  if (user !== target[1][role]) throw Error('E_DB_USER_MISMATCH');
  const seen = new Set();
  for (const item of query ? query.split('&') : []) {
    const param = /^(connection_limit|connect_timeout|pool_timeout)=([1-9][0-9]*)$/.exec(item);
    if (!param || seen.has(param[1]) || Number(param[2]) > (param[1] === 'connection_limit' ? 10 : 60)) throw Error('E_DB_PARAM');
    seen.add(param[1]);
  }
}
// Compare supplied profiles in memory. Never discover or open operator files.
function checkSeparation(profiles) {
  const passwords = new Set();
  for (const name of targets.keys()) {
    const fields = profiles[name];
    const raw = name === 'local-test' ? fields?.TEST_DATABASE_URL : fields?.DATABASE_URL;
    validateDatabase(raw, name);
    const password = decodeURIComponent(new URL(raw).password);
    if (passwords.has(password)) throw Error('E_DB_SHARED_CREDENTIAL');
    passwords.add(password);
  }
}
module.exports = { validateDatabase, checkSeparation };
