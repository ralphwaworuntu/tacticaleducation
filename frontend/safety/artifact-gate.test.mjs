import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import sites from './reviewed-url-sites.json' with {type:'json'};
import {fileURLToPath} from 'node:url';
import {verifyText,verifyDirectory,verifyBinary} from './verify-dist.mjs';
import {localTarget} from '../src/lib/local-target.ts';

test('each reviewed literal is inert only at its attested site in the built bundle',()=>{
  const dir = new URL('../dist/assets/',import.meta.url);
  const seen=new Set();
  for(const f of readdirSync(dir).filter(f=>f.endsWith('.js'))){
    const js=readFileSync(new URL(f,dir),'utf8');
    const hash=createHash('sha256').update(js).digest('hex');
    const rows=sites[hash];
    if(!rows) continue;
    verifyText(js,'.js');
    const lines=js.split('\n');
    for(const [line,col,literal,source,reason] of rows){
      assert.ok(lines[line-1].slice(col).startsWith(literal),source);
      assert.ok(reason.length>0);
      assert.throws(()=>verifyText('fetch('+JSON.stringify(literal)+')','.js'),/E_DIST_URL/);
    }
    assert.throws(()=>verifyText(js+'\nfetch("https://example.invalid")','.js'),/E_DIST_URL/);
    seen.add(hash);
  }
  assert.deepEqual([...seen].sort(),Object.keys(sites).sort());
});
test('SVG namespaces are accepted as declarations only',()=>{
  verifyText('<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink"></svg>','.svg');
  for(const markup of ['<image href="http://www.w3.org/2000/svg"/>','<svg xmlns="https://example.invalid"/>',
    '<svg onload="foo()"/>','<svg><foreignObject/></svg>']) assert.throws(()=>verifyText(markup,'.svg'));
});
test('exact local CSP tokens and staging endpoints are allowed, external and credentialed targets fail',()=>{
  verifyText('<meta http-equiv="Content-Security-Policy" content="connect-src http://127.0.0.1:5002;">','.html');
  for(const literal of ['//example.invalid/a','https://example.invalid/a','http://u@127.0.0.1:5002/a','http://127.0.0.1:5000']) {
    assert.throws(()=>verifyText('<script src="'+literal+'"></script>','.html'),/E_DIST_URL/);
  }
  assert.throws(()=>verifyText('JWT_ACCESS_'+'SECRET=synthetic'),/E_SECRET/);
  assert.throws(()=>verifyText('%PDF-1.4 /OpenAction 1 0 R','.pdf'),/E_DIST/);
  assert.ok(verifyDirectory(fileURLToPath(new URL('../dist/',import.meta.url)))>0);
});
test('pinned XMP namespaces and exact KaTeX fonts do not exempt other binary content',()=>{
  const png=readFileSync(new URL('../public/Alumni.png',import.meta.url));
  verifyBinary(png,'Alumni.png');
  assert.throws(()=>verifyBinary(Buffer.concat([png,Buffer.from('https://example.invalid')]),'Alumni.png'),/E_DIST_URL/);
  assert.throws(()=>verifyBinary(Buffer.from('not an image'),'fake.png'),/E_DIST_FILE_TYPE/);
  const reference=readFileSync(new URL('../public/cermat-reference.png',import.meta.url));
  verifyBinary(reference,'cermat-reference.png');
  assert.throws(()=>verifyBinary(reference,'unknown.png'),/E_DIST_FILE_TYPE/);
  const font=readFileSync(new URL('../node_modules/katex/dist/fonts/KaTeX_Main-Regular.ttf',import.meta.url));
  verifyBinary(font,'KaTeX_Main-Regular-fixture.ttf');
  assert.throws(()=>verifyBinary(Buffer.concat([font,Buffer.from('x')]),'KaTeX_Main-Regular-fixture.ttf'),/E_DIST_FONT/);
});
test('operator-provided links stay inside the active local pair',()=>{
  const front='http://127.0.0.1:4173',api='http://127.0.0.1:5002';
  assert.equal(localTarget('/public',front,api),front+'/public');
  assert.equal(localTarget(api+'/uploads/demo',front,api),api+'/uploads/demo');
  for(const value of ['//example.invalid','https://example.invalid','mailto:test@example.test','javascript:void(0)','http://u@127.0.0.1:5002/a']){
    assert.equal(localTarget(value,front,api),undefined);
  }
});
