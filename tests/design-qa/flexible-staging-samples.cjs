// Non-billable fixtures exercise the same compiler and staging provider adapter.
const {runFlexibleWebsiteExperiment}=require('../../backend/dist/flexible-website-generator');
const {flexibleMockProvider}=require('../../backend/dist/flexible-staging');
const fs=require('node:fs');
const samples=[
 ['Sculptural jewelry commissions','filigree-ring.jpg','filigree-necklace.jpg'],
 ['Fashion evening clothing editorial','fashion-evening.jpg','fashion-dress.jpg'],
 ['Restaurant dining menu','food-table.jpg','food-plating.jpg'],
 ['Software technology workflow','approval-flow.svg','analytics-screen.jpg'],
 ['مطعم وقائمة الطعام','food-table.jpg','food-plating.jpg']
];
(async()=>{
 const models=[];
 for(const [brief,hero,detail] of samples){
  const assets=[hero,detail].map((file,i)=>({id:'sample-'+i,url:'/images/editorial/'+file,alt:brief+' illustration '+(i+1)}));
  const result=await runFlexibleWebsiteExperiment({name:'Synthetic studio '+(models.length+1),brief,
   language:models.length===4?'ar':'en',industry:brief,assets,capabilities:{menu:models.length===2||models.length===4}},
   async(stage,input)=>flexibleMockProvider(stage,input));
  models.push(result.model);
 }
 fs.mkdirSync('artifacts/flexible-staging',{recursive:true});
 fs.writeFileSync('artifacts/flexible-staging/samples.json',JSON.stringify(models));
})();
