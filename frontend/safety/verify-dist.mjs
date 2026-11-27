import {readFileSync,readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';

const allowed = new Set(['http://127.0.0.1:4173','http://127.0.0.1:5002','ws://127.0.0.1:5002','ws://127.0.0.1:4173']);
const namespaces = new Set(['http://www.w3.org/2000/svg','http://www.w3.org/1999/xlink','http://www.w3.org/1999/xhtml']);
export function verifyText(text) {
  for(const [raw] of text.matchAll(/(?:https?|wss?):\/\/[^"'<>\\\s)]+/gi)) {
    if(namespaces.has(raw)) continue;
    let origin;
    try { origin = new URL(raw).origin; } catch { throw Error('E_DIST_URL'); }
    if(!allowed.has(origin)) throw Error('E_DIST_URL');
  }
}
export function verifyDirectory(dir) {
  for(const item of readdirSync(dir,{withFileTypes:true})) {
    const file=join(dir,item.name);
    if(item.isSymbolicLink()) throw Error('E_DIST_LINK');
    if(item.isDirectory()) verifyDirectory(file);
    else if(/\.(?:html|js|css|json|webmanifest)$/i.test(item.name)) {
      try { verifyText(readFileSync(file,'utf8')); } catch { throw Error('E_DIST_URL: '+item.name); }
    }
  }
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const dir=fileURLToPath(new URL('../dist/',import.meta.url));
  readFileSync(join(dir,'index.html'));
  verifyDirectory(dir);
}
