import { WebsiteController } from '../src/routes';

describe('guarded image generation', () => {
  const saved={...process.env}, originalFetch=global.fetch;
  afterEach(()=>{process.env={...saved};global.fetch=originalFetch;});
  function setup() {
    const tx={$queryRaw:jest.fn().mockResolvedValue([{id:'reserved'}])};
    const db={subscription:{findUnique:jest.fn().mockResolvedValue({status:'ACTIVE',billingType:'ONE_TIME',currentPeriodEndsAt:null,cancelAtPeriodEnd:false})},
      $transaction:jest.fn(async fn=>fn(tx)),apiThrottleBucket:{deleteMany:jest.fn().mockResolvedValue({count:1})}};
    const storage={status:()=>({configured:true}),uploadSmall:jest.fn().mockResolvedValue({publicUrl:'/api/v1/uploads/media/123'})};
    return {controller:new WebsiteController(db as any,storage as any),storage};
  }
  it('never calls the provider when disabled',async()=>{
    delete process.env.CYB_AI_IMAGES_ENABLED;
    global.fetch=jest.fn() as any;
    const {controller}=setup();
    await expect(controller.aiImage({user:{id:'owner'}} as any,{prompt:'Luxury jewelry photography'})).rejects.toThrow('unavailable');
    expect(global.fetch).not.toHaveBeenCalled();
  });
  it('stores a generated PNG under the requesting owner',async()=>{
    Object.assign(process.env,{CYB_AI_IMAGES_ENABLED:'true',OPENAI_API_KEY:'fixture'});
    global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({data:[{b64_json:Buffer.from([137,80,78,71,13,10,26,10]).toString('base64')}]})}) as any;
    const {controller,storage}=setup();
    const result=await controller.aiImage({user:{id:'owner'}} as any,{prompt:'Luxury jewelry photography'});
    expect(result.url).toContain('/api/v1/uploads/media/');
    expect(storage.uploadSmall).toHaveBeenCalledWith('owner','image/png',expect.any(Buffer));
  });
  it('rejects malformed provider output without saving media',async()=>{
    Object.assign(process.env,{CYB_AI_IMAGES_ENABLED:'true',OPENAI_API_KEY:'fixture'});
    global.fetch=jest.fn().mockResolvedValue({ok:true,json:async()=>({data:[{b64_json:'bm90IGEgcG5n'}]})}) as any;
    const {controller,storage}=setup();
    await expect(controller.aiImage({user:{id:'owner'}} as any,{prompt:'Luxury jewelry photography'})).rejects.toThrow('invalid');
    expect(storage.uploadSmall).not.toHaveBeenCalled();
  });
});
