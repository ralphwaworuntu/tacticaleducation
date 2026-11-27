'use strict';
const { execFileSync } = require('node:child_process');
const examples = new Set(['backend/.env.example','frontend/.env.example']);
function checkName(file) {
  const parts = file.toLowerCase().split('/');
  const name = parts.at(-1);
  if (examples.has(file)) return;
  if (/^\.env(?:$|\.)|\.env$|^credentials|^(?:id_rsa|id_ed25519|id_ecdsa)$|^service-account.*\.json$|\.(?:key|pem|pfx|p12|dump|bak|sql\.gz)$|^(?:backup|dump).*\.sql$/i.test(name) ||
      parts.some(part => ['secrets','credentials','.ssh','.aws','backup','backups','dump','dumps','.tai-private'].includes(part))) throw Error('E_SECRET_PATH');
}
function checkText(text) {
  const patterns = [
    /mysql:\/\/[^\s/'":]+:[^\s@]+@/i,
    /-----BEGIN (?:[A-Z0-9 ]* )?PRIVATE KEY-----/,
    /\b(?:ghp_[A-Za-z0-9]{30,}|AKIA[A-Z0-9]{16}|sk-[A-Za-z0-9_-]{20,}|eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)\b/,
    /^\s*(?:export\s+)?(?:JWT_(?:ACCESS|REFRESH)_SECRET|OPENAI_API_KEY|SMTP_PASS)\s*=\s*["']?[^\s"'#]/im,
  ];
  if (patterns.some(pattern => pattern.test(text))) throw Error('E_SECRET_CONTENT');
}
function scanStaged() {
  const git = args => execFileSync('git',args,{stdio:['ignore','pipe','pipe'],maxBuffer:32*1024*1024});
  const files = git(['diff','--cached','--no-renames','--name-only','--diff-filter=ACMT','-z']).toString().split('\0').filter(Boolean);
  files.forEach(checkName);
  for (const file of files) {
    const blob = git(['cat-file','blob',':'+file]);
    // Text sources only. Unreviewable binary changes require separate review.
    if (blob.includes(0)) throw Error('E_BINARY_REVIEW');
    const content = blob.toString('utf8');
    checkText(content);
    if (examples.has(file) && content.split(/\r?\n/).some(line => line.trim() && !line.trimStart().startsWith('#'))) throw Error('E_ACTIVE_EXAMPLE');
  }
}
if (require.main === module) {
  try {scanStaged();} catch (e) {console.error(/^E_[A-Z_]+$/.test(e.message)?e.message:'E_SCAN_FAILED'); process.exitCode=1;}
}
module.exports={checkText,checkName};
