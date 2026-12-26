// Calculate a proposed shared launch window without changing configuration.
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {launch}=require('../dist/subscriptions.js');
const start=process.argv[2];
if(!start){console.error('Provide the actual launch timestamp in ISO format with +04:00.');process.exit(1);}
try{
 const window=launch(start, '');
 const dubai=d=>new Date(+d+4*3600000).toISOString().slice(0,19)+'+04:00';
 console.log(JSON.stringify({activation:false,start:dubai(window.begins),end:dubai(window.expires)},null,2));
}catch{console.error('Invalid Dubai launch timestamp.');process.exitCode=1;}
