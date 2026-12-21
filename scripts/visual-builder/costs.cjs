const {DatabaseSync}=require('node:sqlite');
const path=require('node:path');
const db=new DatabaseSync(path.resolve('artifacts/visual-builder/budget.sqlite'),{readOnly:true});
try{
 const rows=db.prepare('SELECT stage,model,count(*) AS calls,sum(reserved) AS reservedMicroUsd,sum(actual) AS estimatedMicroUsd,sum(CASE WHEN actual IS NULL THEN 1 ELSE 0 END) AS unknown FROM reservations GROUP BY stage,model ORDER BY stage,model').all();
 const total=rows.reduce((a,r)=>({reservedMicroUsd:a.reservedMicroUsd+r.reservedMicroUsd,
  estimatedMicroUsd:a.estimatedMicroUsd+(r.estimatedMicroUsd||0),unknown:a.unknown+r.unknown}),
  {reservedMicroUsd:0,estimatedMicroUsd:0,unknown:0});
 console.log(JSON.stringify({total,rows},null,2));
}finally{db.close();}
