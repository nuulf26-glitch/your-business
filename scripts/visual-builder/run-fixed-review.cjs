// Run the bounded, explicitly requested live review with a private local renderer.
const {spawn}=require('node:child_process'),crypto=require('node:crypto');
const env={...process.env,CYB_VISUAL_RENDERER_TOKEN:crypto.randomBytes(32).toString('hex'),
 CYB_CHROMIUM_PATH:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',CYB_VISUAL_RENDERER_PORT:'4781'};
const renderer=spawn(process.execPath,['scripts/visual-builder/render-service.cjs'],{env,stdio:['ignore','ignore','ignore']});
const timer=setTimeout(()=>{
 if(renderer.exitCode!==null){console.error('Renderer failed to start.');process.exitCode=1;return;}
 const child=spawn(process.execPath,['scripts/visual-builder/live-restaurant-review.cjs','--execute'],{env,stdio:'inherit'});
 child.on('exit',code=>{renderer.kill();process.exitCode=code??1;});
},3000);
process.on('SIGTERM',()=>{clearTimeout(timer);renderer.kill();process.exit(1);});
