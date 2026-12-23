import { ServiceUnavailableException } from '@nestjs/common';

// Only rewrite managed image URLs in an ephemeral rendering copy. The saved
// document retains its original references and ownership checks.
export async function prepareVisualAssets<T>(value:T,load:(id:string)=>Promise<string>):Promise<T>{
  const copy=structuredClone(value);
  const cache=new Map<string,Promise<string>>();
  let total=0;
  async function visit(node:any):Promise<any>{
    if(typeof node==='string'){
      const match=node.match(/^\/api\/v1\/uploads\/media\/([a-f0-9-]{36})$/i);
      if(!match)return node;
      let pending=cache.get(match[1]);
      if(!pending){
        if(cache.size>=32)throw new ServiceUnavailableException('Too many private images for visual review.');
        pending=load(match[1]).then(data=>{
          if(!/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/]+=*$/.test(data))
            throw new ServiceUnavailableException('Invalid private image.');
          total+=Buffer.byteLength(data);
          if(total>28_000_000)throw new ServiceUnavailableException('Private images exceed the rendering limit.');
          return data;
        });
        cache.set(match[1],pending);
      }
      return pending;
    }
    if(Array.isArray(node))return Promise.all(node.map(visit));
    if(node&&typeof node==='object'){
      if(node.type==='video')return node;
      for(const key of Object.keys(node))node[key]=await visit(node[key]);
    }
    return node;
  }
  return visit(copy);
}
