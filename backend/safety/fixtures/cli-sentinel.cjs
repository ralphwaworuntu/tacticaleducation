// Preload only in an empty temporary project. Refuse all transports and native
// database engines; allow the single inert seed refusal child used by Prisma.
const net = require('node:net');
const dns = require('node:dns');
const cp = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

function stop(kind) {
  fs.appendFileSync(process.env.TAI_SENTINEL_LOG, kind + '\n');
  throw Error('E_TEST_SENTINEL');
}
net.Socket.prototype.connect = () => stop('network');
dns.lookup = () => stop('dns');
global.fetch = () => stop('fetch');
const nativeLoad = process.dlopen;
process.dlopen = function(module, file, ...args) {
  const engines = path.resolve(__dirname,'../../node_modules/@prisma/engines');
  // The CLI performs two version probes before checking its arguments.
  // Expose only metadata to that probe; the native query library is never loaded.
  if (path.toNamespacedPath(path.resolve(file)) === path.toNamespacedPath(path.join(engines,'query_engine-windows.dll.node'))) {
    module.exports = {version:()=>({commit:require('@prisma/engines-version').enginesVersion,version:'5.22.0'})};
    return;
  }
  if (/query.engine|prisma|maria|mysql/i.test(file)) stop('native-engine');
  return nativeLoad.call(this,module,file,...args);
};
for (const key of ['exec','execFile','fork','spawn','execSync','execFileSync','spawnSync']) {
  const original = cp[key];
  cp[key] = function(file,args,options,...rest) {
    if (key === 'spawn' && ['node','node.exe'].includes(path.basename(file).toLowerCase()) &&
        Array.isArray(args) && args.join('\0') === 'safety/command.cjs\0forbidden' && !options?.shell) {
      return original.call(this,process.execPath,args,options,...rest);
    }
    // Windows npm run-script delegates this exact fixed script to cmd.exe.
    if (key === 'spawn' && ['cmd','cmd.exe'].includes(path.basename(file).toLowerCase()) &&
        Array.isArray(args) && args.slice(0,-1).map(x=>x.toLowerCase()).join(' ') === '/d /s /c' &&
        ['node safety/command.cjs forbidden','"node safety/command.cjs forbidden"'].includes(args.at(-1)) && !options?.shell) {
      return original.call(this,path.join(process.env.SystemRoot,'System32/cmd.exe'),args,options,...rest);
    }
    const schemaEngine = path.resolve(__dirname,'../../node_modules/@prisma/engines/schema-engine-windows.exe');
    if (key === 'spawn' && path.resolve(file) === schemaEngine && args?.length === 1 &&
        args[0] === '--version' && !options?.shell) return original.call(this,file,args,options,...rest);
    return stop('child-' + key);
  };
}
