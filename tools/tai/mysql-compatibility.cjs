'use strict';
const fs=require('node:fs');
const path=require('node:path');
const manifest=require('./migration-manifest.json');
function review() {
  const spellings=new Map(), rows=[];
  for(const [file] of manifest){
    const sql=fs.readFileSync(path.resolve(__dirname,'../..',file),'utf8').replace(/--[^\n]*/g,'');
    const refs=[...sql.matchAll(/(?:CREATE TABLE|ALTER TABLE|REFERENCES|DROP TABLE|INSERT INTO|UPDATE|(?:CREATE (?:UNIQUE )?INDEX\s+\x60[^\x60]+\x60\s+ON))\s+\x60([^\x60]+)\x60/gi)].map(m=>m[1]);
    for(const name of refs){
      const base=name.toLowerCase();
      if(!spellings.has(base))spellings.set(base,new Set());
      spellings.get(base).add(name);
    }
    rows.push({file,tables:[...new Set(refs)]});
  }
  return rows.map(({file,tables})=>({file,casing:tables.filter(t=>spellings.get(t.toLowerCase()).size>1)}));
}
if(require.main===module) console.log(JSON.stringify(review(),null,2));
module.exports={review};
