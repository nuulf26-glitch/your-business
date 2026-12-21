const path=require('node:path');
const webpack=require('../../backend/node_modules/webpack');
const fs=require('node:fs');
const root=path.resolve(__dirname,'../..');
webpack({
  plugins:[new webpack.DefinePlugin({__CYB_PHASE_TWO__:process.env.CYB_PHASE_TWO==='1'?'true':'false',__CYB_RESUME_ROW__:process.env.CYB_RESUME_ROW?fs.readFileSync(process.env.CYB_RESUME_ROW,'utf8'):'null'})],
  mode:'production',target:'node',entry:path.join(__dirname,'strategic-pilot.cjs'),
  output:{path:'/private/tmp/cyb-strategic-build',filename:'runner.cjs'},
  resolve:{modules:[path.join(root,'node_modules'),path.join(root,'backend/node_modules'),'node_modules']},
  externalsPresets:{node:true},resolveLoader:{modules:['node_modules']},
  optimization:{minimize:false},stats:'errors-warnings'
},(error,stats)=>{
  if(error||stats.hasErrors()){console.error(error||stats.toString({all:false,errors:true}));process.exitCode=1;}
  else console.log('Built staging runner.',stats.toString({all:false,warnings:true}));
});
