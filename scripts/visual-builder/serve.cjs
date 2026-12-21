const path=require('node:path');
const {createServer}=require('vite');
const {imageMiddleware}=require('./images.cjs');
async function main(){
 const server=await createServer({configFile:'vite.config.js',plugins:[{name:'isolated-review-images',configureServer(s){
  s.middlewares.use(imageMiddleware(path.resolve('artifacts/visual-builder/assets')));
 }}],server:{host:'127.0.0.1',port:4192,strictPort:true}});
 await server.listen();
 console.log('Local review gallery http://127.0.0.1:4192/scripts/visual-builder/gallery.html');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
