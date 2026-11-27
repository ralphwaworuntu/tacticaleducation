'use strict';
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { checkProcess } = require('./environment.cjs');

function childEnv(parent, profile) {
  const env = { TAI_APP_ENV:profile, NODE_ENV:'test' };
  for (const key of ['SystemRoot','WINDIR','TEMP','TMP','LOCALAPPDATA']) {
    if (parent[key]) env[key] = parent[key];
  }
  return env;
}
function run(command, extra) {
  if (command === 'seed-lite' && !['local-dev','local-stg'].includes(process.env.TAI_APP_ENV)) throw Error('E_CMD_PROFILE');
  if (extra.length || !['unit','integration'].includes(command)) throw Error('E_CMD_FORBIDDEN');
  const profile = command === 'unit' ? 'local-unit' : 'local-test';
  if (process.env.TAI_APP_ENV && process.env.TAI_APP_ENV !== profile) throw Error('E_CMD_PROFILE');
  // Inspect inherited names without copying unrelated token values.
  const snapshot = Object.fromEntries(Object.keys(process.env).map(key => [key, undefined]));
  snapshot.TAI_APP_ENV = profile;
  if (process.env.NODE_ENV !== undefined) snapshot.NODE_ENV = process.env.NODE_ENV;
  checkProcess(snapshot);
  if (command === 'integration') throw Error('E_DB_PROVISIONING_PENDING');
  const cwd = path.resolve(__dirname,'..');
  const runner = path.join(cwd,'node_modules/vitest/vitest.mjs');
  const result = spawnSync(process.execPath,[runner,'run','--config','vitest.config.ts'],{
    cwd, shell:false, stdio:'inherit', env:childEnv(process.env,profile),
  });
  return result.status ?? 1;
}
if (require.main === module) {
  try { process.exitCode = run(process.argv[2],process.argv.slice(3)); }
  catch (e) { console.error(e.message); process.exitCode = 1; }
}
module.exports = {childEnv,run};
