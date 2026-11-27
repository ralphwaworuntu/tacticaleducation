'use strict';
const {createHmac,randomBytes}=require('node:crypto');
const bcrypt=require('bcryptjs');
const {withGuard}=require('./guarded-transaction.cjs');

function records(key) {
  if(!Buffer.isBuffer(key)||key.length!==32) throw Error('E_SEED_OWNER_KEY');
  const id=name=>'tai-'+createHmac('sha256',key).update('tai-seed-v1/'+name).digest('hex').slice(0,32);
  const result=[];
  function add(model,name,data){const row={id:id(name),...data};result.push({model,row});return row.id;}
  for(let i=0;i<33;i++){
    const name=i===0?'admin':i<=2?'tutor-'+i:'siswa-'+(i-2);
    add('user',name,{name:'Simulasi '+name,email:name+'@example.test',role:i<=2?'ADMIN':'MEMBER',referralCode:id(name).slice(-16),isActive:false});
  }
  const pkg=add('membershipPackage','paket',{name:'Paket simulasi',slug:'tai-seed-paket',category:'Simulasi',description:'Paket fixture lokal',price:0,durationDays:30,features:[],isActive:false});
  const material=add('material','materi',{title:'Modul simulasi',category:'Simulasi',type:'PDF',fileUrl:'/dummy-modul.pdf',uploadedById:id('admin')});
  add('packageMaterial','akses',{packageId:pkg,materialId:material});
  for(const mode of ['practice','tryout']){
    const common={name:'Simulasi',slug:'tai-seed-'+mode};
    const categoryId=add(mode+'Category',mode+'-kategori',common);
    const subCategoryId=add(mode+'SubCategory',mode+'-sub',{...common,categoryId});
    let parent;
    if(mode==='practice'){
      const subSubCategoryId=add('practiceSubSubCategory','practice-subsub',{...common,subCategoryId});
      parent=add('practiceSet','latihan',{title:'Latihan simulasi',slug:'tai-seed-latihan',description:'Latihan lokal',totalQuestions:1,subSubCategoryId});
    }else{
      parent=add('tryout','tryout',{name:'Tryout simulasi',slug:'tai-seed-tryout',description:'Tryout lokal',summary:'Simulasi',totalQuestions:1,isPublished:false,subCategoryId});
    }
    const questionId=add(mode+'Question',mode+'-q',{[mode==='practice'?'setId':'tryoutId']:parent,prompt:'Berapa 2 + 2?',order:1});
    for(const label of ['4','5']) add(mode+'Option',mode+label,{label,isCorrect:label==='4',questionId});
  }
  const quizId=add('quiz','live',{title:'Live Quiz simulasi',settings:{},createdById:id('admin')});
  const questionId=add('quizQuestion','live-q',{quizId,order:1,prompt:'Berapa 2 + 2?'});
  for(const [order,label] of ['4','5'].entries()) add('quizOption','live-'+label,{questionId,label,order,isCorrect:label==='4'});
  return result;
}
// Preflight all unique keys and owned fields before writing. A concurrent conflict rolls back the transaction.
async function seedLite(config,openTransaction,key,{dryRun=true}={}) {
  if(!['local-dev','local-stg'].includes(config.profile)||config.role!=='seed'||typeof dryRun!=='boolean') throw Error('E_CMD_PROFILE');
  const plan=records(key);
  return withGuard(config,openTransaction,async tx=>{
    const pending=[];
    for(const {model,row} of plan){
      const predicates=['id','email','referralCode','slug'].filter(k=>k in row).map(k=>({[k]:row[k]}));
      if(model==='packageMaterial') predicates.push({packageId:row.packageId,materialId:row.materialId});
      const existing=await tx[model].findMany({where:{OR:predicates},take:2});
      if(!existing.length) pending.push({model,row});
      else if(existing.length!==1 || Object.entries(row).some(([k,v])=>JSON.stringify(existing[0][k])!==JSON.stringify(v))) throw Error('E_SEED_COLLISION');
    }
    if(!dryRun) for(const {model,row} of pending){
      const data=model==='user'?{...row,passwordHash:await bcrypt.hash(randomBytes(32).toString('base64url'),12)}:row;
      await tx[model].create({data});
    }
    return {planned:plan.length,pending:pending.length,created:dryRun?0:pending.length};
  });
}
module.exports={records,seedLite};
