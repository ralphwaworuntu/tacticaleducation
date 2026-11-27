import {readFileSync, readdirSync} from 'node:fs';
import {join, extname} from 'node:path';
import {createHash} from 'node:crypto';
import {fileURLToPath,pathToFileURL} from 'node:url';
import sites from './reviewed-url-sites.json' with {type:'json'};
import scanner from '../../tools/tai/secret-scan.cjs';

const allowed = new Set(['http://127.0.0.1:4173','http://127.0.0.1:5002','ws://127.0.0.1:5002','ws://127.0.0.1:4173']);
const xmlNamespaces = new Map([['xmlns','http://www.w3.org/2000/svg'],['xmlns:xlink','http://www.w3.org/1999/xlink']]);
const textFiles = new Set(['.html','.js','.css','.json','.webmanifest','.svg','.txt','.csv','.pdf']);
const binaryFiles = new Set(['.png','.ico','.woff','.woff2','.ttf']);
const digest = text => createHash('sha256').update(text).digest('hex');
const alumniDigest = '1d0ca0d1c78b983725126f5aa521801b5aca054e78e6a441f68295303ce78505';
const binaryMagic = {'.png':'89504e470d0a1a0a','.ico':'00000100','.ttf':'00010000','.woff':'774f4646','.woff2':'774f4632'};

export function verifyBinary(bytes, name) {
  const ext = extname(name).toLowerCase();
  const legacyJpeg = /^(?:cermat-kolom-(?:[1-9]|10)-source|cermat-reference(?:-v2)?)\.png$/.test(name) &&
    bytes.subarray(0,4).equals(Buffer.from('ffd8ffe0','hex')) && bytes.subarray(-2).equals(Buffer.from('ffd9','hex')) &&
    bytes.equals(readFileSync(new URL('../public/'+name,import.meta.url)));
  if (!legacyJpeg && (!binaryMagic[ext] || !bytes.subarray(0,binaryMagic[ext].length/2).equals(Buffer.from(binaryMagic[ext],'hex')))) {
    throw Error('E_DIST_FILE_TYPE');
  }
  let text = bytes.toString('latin1');
  scanner.checkText(text);
  if (['.woff','.woff2','.ttf'].includes(ext)) {
    const font = /^(KaTeX_[A-Za-z0-9]+-[A-Za-z]+)-[\w-]+\.(woff2?|ttf)$/.exec(name);
    if (!font || !bytes.equals(readFileSync(new URL('../node_modules/katex/dist/fonts/'+font[1]+'.'+font[2],import.meta.url)))) throw Error('E_DIST_FONT');
  }
  if (name === 'Alumni.png' && digest(bytes) === alumniDigest) {
    for (const declaration of ["xmlns:rdf='http://www.w3.org/1999/02/22-rdf-syntax-ns#'",
      "xmlns:Attrib='http://ns.attribution.com/ads/1.0/'","xmlns:dc='http://purl.org/dc/elements/1.1/'"]) {
      text = text.replace(declaration,'');
    }
  }
  if (/(?:https?|wss?):\/\//i.test(text)) throw Error('E_DIST_URL');
}

function namespaceAttribute(line, index, raw) {
  const before = line.slice(0,index);
  const tag = before.slice(before.lastIndexOf('<'));
  const name = /^<svg\b[^<>]*\s(xmlns(?::xlink)?)=["']$/.exec(tag)?.[1];
  return xmlNamespaces.get(name) === raw;
}

// Each JS exception binds the entire emitted byte sequence AND one literal site.
// A changed build needs a new source-map review; never regenerate approval from dist alone.
export function verifyText(text, ext = '') {
  scanner.checkText(text);
  const reviewed = ext === '.js' ? sites[digest(text)] : undefined;
  if (ext === '.svg' && /<(?:script|foreignObject)\b|\son\w+\s*=|<!ENTITY/i.test(text)) throw Error('E_DIST_ACTIVE_SVG');
  if (ext === '.pdf' && /\/(?:URI|JavaScript|Launch|OpenAction|AA|EmbeddedFile|SubmitForm|Filter)\b/.test(text)) throw Error('E_DIST_ACTIVE_PDF');
  if (/(?:["'`]|url\(\s*)\/\/(?:\[[\da-f:]+\]|[\w-]+(?:\.[\w-]+)+)(?:[:/?"'`]|$)/i.test(text)) throw Error('E_DIST_URL');
  for (const [row,line] of text.split('\n').entries()) {
    for (const match of line.matchAll(/(?:https?|wss?):\/\/[^"'`<>\\\s)]+/gi)) {
      const raw = match[0];
      if (reviewed?.some(([lineNo,col,literal])=>lineNo===row+1 && col===match.index && literal===raw)) continue;
      if (ext === '.svg' && namespaceAttribute(line,match.index,raw)) continue;
      if (ext === '.html' && /^\s*<meta http-equiv="Content-Security-Policy" content="/.test(line) &&
          raw.endsWith(';') && allowed.has(raw.slice(0,-1))) continue;
      let url;
      try {url = new URL(raw);} catch {throw Error('E_DIST_URL');}
      if (!allowed.has(url.origin) || url.username || url.password || !raw.startsWith(url.origin)) throw Error('E_DIST_URL');
    }
  }
}

export function verifyDirectory(dir) {
  let count = 0;
  for(const item of readdirSync(dir,{withFileTypes:true})) {
    const file=join(dir,item.name);
    if(item.isSymbolicLink()) throw Error('E_DIST_LINK');
    if(item.isDirectory()) {count+=verifyDirectory(file);continue;}
    const bytes = readFileSync(file);
    const ext = extname(file).toLowerCase();
    try {
      if (textFiles.has(ext)) verifyText(bytes.toString(ext === '.pdf' ? 'latin1' : 'utf8'),ext);
      else if (binaryFiles.has(ext)) verifyBinary(bytes,item.name);
      else throw Error('E_DIST_UNREVIEWED_TYPE');
    } catch (error) {throw Error(error.message+': '+item.name);}
    count++;
  }
  return count;
}
if(process.argv[1] && pathToFileURL(process.argv[1]).href===import.meta.url) {
  const dir=fileURLToPath(new URL('../dist/',import.meta.url));
  readFileSync(join(dir,'index.html'));
  console.log('Verified frontend artifacts:',verifyDirectory(dir));
}
