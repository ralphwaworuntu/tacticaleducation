'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { parseEnv } = require('node:util');
const { validateDatabase } = require('./database.cjs');

const ROOT = String.raw`C:\Users\user\Documents\tactical-ai-office-dev`;
const WORKTREE = 'tactical-ai-office-dev';
const modes = new Map([
  ['local-dev', 'development'], ['local-test', 'test'],
  ['local-stg', 'production'], ['local-unit', 'test'],
]);
const profileKeys = new Set([
  'TAI_WORKTREE_ID', 'NODE_ENV', 'PORT', 'DATABASE_URL', 'TEST_DATABASE_URL',
  'JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'ACCESS_TOKEN_TTL_MINUTES',
  'REFRESH_TOKEN_TTL_DAYS', 'FRONTEND_URL', 'APP_URL',
]);

function checkProcess(env) {
  const profile = env.TAI_APP_ENV;
  if (!profile) throw Error('E_ENV_MISSING');
  if (profile === 'production') throw Error('E_ENV_PROD_DISABLED');
  if (!modes.has(profile)) throw Error('E_ENV_UNKNOWN');
  for (const key of Object.keys(env)) {
    const name = key.toUpperCase();
    if (name === 'NODE_ENV') {
      if (env[key] !== modes.get(profile)) throw Error('E_NODEENV_MISMATCH');
    } else if (profileKeys.has(name) || /^(DIRECT_URL$|.*DATABASE_URL$|MYSQL|NODE_OPTIONS$|NODE_PATH$|PRISMA_|DOTENV_|SMTP_|OPENAI_|.*_PROXY$|API_URL$|VITE_|DEV_PROXY_TARGET$)/.test(name)) {
      throw Error('E_OS_OVERRIDE');
    }
  }
  return profile;
}

function checkProfile(profile, fields) {
  if (!modes.has(profile) || fields.NODE_ENV !== modes.get(profile)) throw Error('E_NODEENV_MISMATCH');
  if (fields.TAI_WORKTREE_ID !== WORKTREE) throw Error('E_WORKTREE_ID');
  if (Object.keys(fields).some(key => !profileKeys.has(key))) throw Error('E_ENV_FORBIDDEN_KEY');
  if (profile === 'local-unit') throw Error('E_UNIT_NO_DATABASE');
  const test = profile === 'local-test';
  const url = test ? fields.TEST_DATABASE_URL : fields.DATABASE_URL;
  if (test && !url) throw Error('E_TEST_URL_REQUIRED');
  if (test ? 'DATABASE_URL' in fields : 'TEST_DATABASE_URL' in fields) throw Error('E_ENV_FORBIDDEN_KEY');
  const ports = { 'local-dev':[5000,5173], 'local-stg':[5002,4173], 'local-test':[5001,5174] };
  const [backend, frontend] = ports[profile];
  const origin = 'http://127.0.0.1:' + frontend;
  if (fields.PORT !== String(backend) || fields.FRONTEND_URL !== origin || fields.APP_URL !== origin) throw Error('E_LOCAL_ORIGIN');
  validateDatabase(url, profile);
  return { ...fields, DATABASE_URL: url };
}

function loadProfile() {
  const profile = checkProcess(process.env);
  if (profile === 'local-unit') throw Error('E_UNIT_NO_DATABASE');
  const root = fs.realpathSync(path.resolve(__dirname, '../..'));
  const cwd = fs.realpathSync(process.cwd()).toLowerCase();
  if (root.toLowerCase() !== ROOT.toLowerCase() ||
      ![root, path.join(root, 'backend')].some(dir => dir.toLowerCase() === cwd)) throw Error('E_WORKTREE');
  // Reject repo dotenv files by name alone before any downstream package imports.
  for (const dir of [root, path.join(root,'backend'), path.join(root,'backend/prisma')]) {
    if (fs.readdirSync(dir).some(n => /^\.env(?:$|\.)/i.test(n) && n !== '.env.example')) throw Error('E_REPO_ENV');
  }
  const local = path.join(path.dirname(path.dirname(ROOT)), 'AppData', 'Local');
  if (process.env.LOCALAPPDATA?.toLowerCase() !== local.toLowerCase()) throw Error('E_PROFILE_PATH');
  const file = path.join(local, 'TacticalAI', 'profiles', profile + '.env');
  let fields;
  try {
    if (!path.isAbsolute(file) || fs.realpathSync(file).toLowerCase() !== file.toLowerCase() ||
        file.toLowerCase().startsWith(root.toLowerCase() + path.sep)) throw Error();
    fields = parseEnv(fs.readFileSync(file, 'utf8'));
  } catch { throw Error('E_PROFILE_READ'); }
  return checkProfile(profile, fields);
}

module.exports = { checkProcess, checkProfile, loadProfile };
