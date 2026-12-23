import { useState } from 'react';
import MediaDisplay from '../media/MediaDisplay';
import { mediaItems } from '../media/media';

export default function ProductGallery({product,language='en'}) {
  const [selected,setSelected]=useState(0);
  const media=mediaItems(product);
  if(!media.length)return <div className="product-page-image-card"><span>{product.name?.charAt(0).toUpperCase()}</span></div>;
  const index=Math.min(selected,media.length-1);
  return <div className="product-gallery">
    <div className="product-page-image-card"><MediaDisplay value={{media:[media[index]]}} title={product.name} priority/></div>
    {media.length>1&&<div className="product-gallery-thumbs" role="group" aria-label={language==='ar'?'صور المنتج':'Product images'}>
      {media.map((item,i)=><button type="button" key={item.id||i} aria-pressed={index===i}
        aria-label={language==='ar'?`الصورة ${i+1}`:`View image ${i+1}`} onClick={()=>setSelected(i)}>
        {item.type==='video'?<span>{language==='ar'?'فيديو':'Video'}</span>:<MediaDisplay value={{media:[item]}} title=""/>}
      </button>)}
    </div>}
  </div>;
}
