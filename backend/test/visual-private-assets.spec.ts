import {prepareVisualAssets} from '../src/visual-private-assets';
describe('private visual assets',()=>{
 const url='/api/v1/uploads/media/12345678-1234-1234-1234-123456789abc';
 it('rewrites only the rendering copy and deduplicates ownership-checked reads',async()=>{
  const load=jest.fn().mockResolvedValue('data:image/png;base64,AA==');
  const original={image:url,media:[{type:'image',url}]};
  const copy=await prepareVisualAssets(original,load);
  expect(load).toHaveBeenCalledTimes(1);
  expect(copy.image).toBe('data:image/png;base64,AA==');
  expect(original.image).toBe(url);
 });
 it('fails closed when the owner cannot read the asset',async()=>{
  await expect(prepareVisualAssets({image:url},async()=>{throw Error('not owned');})).rejects.toThrow('not owned');
 });
});
