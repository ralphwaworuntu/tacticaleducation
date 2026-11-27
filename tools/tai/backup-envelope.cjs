'use strict';
// Input is a completed private dump. Restore consumers receive only authenticated plaintext.
const fs=require('node:fs');
const {promises:fsp}=fs;
const path=require('node:path');
const crypto=require('node:crypto');
const {pipeline}=require('node:stream/promises');
const magic=Buffer.from('TAIDUMP1');
async function envelope(input,output,key,restore=false) {
  if(!Buffer.isBuffer(key)||key.length!==32) throw Error('E_BACKUP_KEY');
  const parent=await fsp.realpath(path.dirname(output));
  const temp=await fsp.mkdtemp(path.join(parent,'.tai-backup-'));
  const tmp=path.join(temp,'payload');
  let handle;
  try {
    handle=await fsp.open(input,'r');
    const {size}=await handle.stat();
    if(size<=(restore?36:0)) throw Error('E_BACKUP_EMPTY');
    let header, transform;
    if(restore){
      header=Buffer.alloc(20);
      const tag=Buffer.alloc(16);
      await handle.read(header,0,20,0);await handle.read(tag,0,16,size-16);
      if(!header.subarray(0,8).equals(magic)) throw Error('E_BACKUP_FORMAT');
      transform=crypto.createDecipheriv('aes-256-gcm',key,header.subarray(8));
      transform.setAuthTag(tag);
    }else{
      header=Buffer.concat([magic,crypto.randomBytes(12)]);
      transform=crypto.createCipheriv('aes-256-gcm',key,header.subarray(8));
      await fsp.writeFile(tmp,header,{flag:'wx',mode:0o600});
    }
    transform.setAAD(header);
    await pipeline(handle.createReadStream({start:restore?20:0,end:size-(restore?17:1),autoClose:false}),transform,
      fs.createWriteStream(tmp,{flags:restore?'wx':'a',mode:0o600}));
    if(!restore) await fsp.appendFile(tmp,transform.getAuthTag());
    await fsp.link(tmp,output); // atomic publication, refuses overwrite
  }finally{
    await handle?.close();
    await fsp.rm(temp,{recursive:true,force:true});
  }
}
module.exports={envelope};
