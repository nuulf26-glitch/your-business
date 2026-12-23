import React from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from './editor/WebsiteRenderer';
const data=window.__CYB_VISUAL_INPUT__;
if(data)createRoot(document.getElementById('root')).render(
  <WebsiteRenderer model={data.model} products={data.products||[]} catalog={data.catalog||{}}
    slug={data.slug||''} device={data.device==='mobile'?'phone':'laptop'} baseUrl="/visual"/>
);
