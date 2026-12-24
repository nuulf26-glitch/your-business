import { ForbiddenException } from '@nestjs/common';

// Only the isolated commercial QA service and the dedicated AI staging service
// may opt in. A production process can never activate this path.
export function flexibleStagingMode(env:NodeJS.ProcessEnv=process.env): 'mock'|'live'|null {
  if(env.CYB_FLEX_BUILDER_ENABLED!=='true'||env.NODE_ENV==='production')return null;
  let database:URL;try{database=new URL(env.DATABASE_URL||'');}catch{return null;}
  const local=['127.0.0.1','localhost'].includes(database.hostname);
  // The local live harness uses an isolated database and a separately capped
  // provider bridge. It cannot enable this path on a deployed service.
  if(local && database.pathname==='/cyb_live_qa' && env.NODE_ENV==='test' &&
    env.CYB_LOCAL_LIVE_QA==='true' && !env.RENDER_SERVICE_ID &&
    env.CYB_FLEX_PROVIDER_MODE==='live' && env.CYB_FLEX_LIVE_APPROVED==='true' &&
    env.OPENAI_API_KEY==='staging-bridge-only')return 'live';
  const commercial=database.pathname==='/cyb_commercial_qa' && env.CYB_COMMERCIAL_QA==='true' &&
    (env.RENDER_SERVICE_ID==='srv-dck26tegekts739ntljg'||(local&&env.CYB_LOCAL_QA==='true'));
  const isolatedCi=local&&database.pathname==='/cyb_e2e'&&env.CYB_LOCAL_QA==='true';
  if((commercial||isolatedCi) && env.CYB_FLEX_PROVIDER_MODE==='mock' && env.NODE_ENV==='test')return 'mock';
  const aiStaging=env.RENDER_SERVICE_ID==='srv-dbf7a6u7bikc73cevhjg' &&
    env.PUBLIC_APP_URL?.replace(/\/$/,'')==='https://getcyb-staging-web.onrender.com' &&
    database.pathname==='/getcyb_staging_db' && env.NODE_ENV==='staging';
  if(aiStaging && env.CYB_FLEX_PROVIDER_MODE==='live' && env.CYB_FLEX_LIVE_APPROVED==='true')return 'live';
  return null;
}

export function requireFlexibleStaging(env:NodeJS.ProcessEnv=process.env) {
  const mode=flexibleStagingMode(env);
  if(!mode)throw new ForbiddenException('The flexible builder is unavailable in this environment.');
  return mode;
}

// The isolated fixture supplies structural examples only. It never calls a provider.
export function flexibleMockProvider(stage:'draft'|'layout',input:Record<string,unknown>) {
  if(stage==='layout'){
    const inventory=input.inventory as Array<{pageId:string;sections:Array<{id:string;type:string}>}>;
    return {pages:inventory.map(page=>{
      const nodes:any[]=[];const sections=page.sections;
      const leaf=(s:{id:string})=>({kind:'section',sectionId:s.id,span:{laptop:1,ipad:1,phone:1}});
      for(let i=0;i<sections.length;){
        const s=sections[i];
        const allowed=['heading','text','photo','gallery','about','services','menu','button','cta'];
        const next=sections[i+1];
        if(i>0&&i+1<sections.length-1&&allowed.includes(s.type)&&allowed.includes(next?.type)){
          const wide=page.pageId==='page-0' && sections.some(x=>x.type==='gallery');
          nodes.push({kind:'grid',layout:{tracks:{laptop:wide?[2,1]:[1,1],ipad:[1,1],phone:[1]},
            gap:wide?'wide':'normal',align:'start',inset:'none',motion:'none'},
            span:{laptop:1,ipad:1,phone:1},children:[leaf(s),leaf(next)]});i+=2;
        }else{nodes.push(leaf(s));i++;}
      }
      return {pageId:page.pageId,nodes};
    })};
  }
  const brief=String(input.brief||'');
  const ar=input.language==='ar';
  const type=/restaurant|café|cafe|مطعم|مقهى/i.test(brief)?'restaurant':
    /fashion|clothing|أزياء/i.test(brief)?'fashion':/software|technology|SaaS|برمج/i.test(brief)?'technology':'jewelry';
  const stories={
    jewelry:['Sculptural jewelry','The design approach','Commission inquiries','Explore form, material and surface.'],
    fashion:['The collection edit','Silhouette notes','Explore the edit','Explore shape, drape and styling.'],
    restaurant:['At the table','Menu notes','Plan a visit','Explore the dining experience and ask about the menu.'],
    technology:['The workflow','How it works','Explore the workflow','Follow the steps from request to review.']
  };
  const localized={
    jewelry:['تصميم المجوهرات','نهج التصميم','استفسارات التصميم','تعرّف على الأشكال والخامات والملامس.'],
    fashion:['مختارات الأزياء','تفاصيل التصاميم','استكشف المجموعة','تعرّف على القصّات وتنسيق الأزياء.'],
    restaurant:['تجربة المائدة','تفاصيل القائمة','خطط لزيارتك','تعرّف على تجربة الطعام واستفسر عن القائمة.'],
    technology:['سير العمل','كيف يعمل','استكشف سير العمل','تابع الخطوات من الطلب إلى المراجعة.']
  };
  const [hero,approach,visit,body]=ar?localized[type]:stories[type];
  const assets=input.assets as Array<{id:string}>||[];
  const capabilities=input.capabilities as any;
  const section=(type:string,title:string,body='',extra:Record<string,unknown>={})=>({
    type,title,body,eyebrow:'',assetId:'',assetIds:[],caption:'',targetPageSlug:'',buttonText:'',
    heroLayout:'split',design:{surface:'base',font:'Georgia',scale:type==='hero'?'display':'regular',spacing:'normal'},...extra
  });
  const home=[section('hero',hero,body,{assetId:assets[0]?.id||'',targetPageSlug:'approach',buttonText:ar?'اكتشف':'Explore',
    heroLayout:type==='fashion'?'image-first':type==='jewelry'?'masthead':type==='restaurant'?'overlay':'split'}),
    section('about',approach,body)];
  if(type==='fashion'||type==='jewelry')home.push(section('gallery',ar?'معرض الصور':'Visual study',ar?'صور مختارة للمراجعة.':'A visual study of the collection.',{assetIds:assets.slice(1,5).map(a=>a.id)}));
  if(type==='restaurant'&&capabilities?.menu)home.push(section('menu',ar?'القائمة':'Menu',''));
  if(type==='technology')home.push(section('text',ar?'خطوات العمل':'Request and review',body));
  if(capabilities?.booking)home.push(section('booking',ar?'الحجز':'Booking',''));
  home.push(section('footer',ar?'الصفحة الرئيسية':'Home'));
  const detail=[section('heading',approach),section('text',visit,body),section('button',ar?'اتصل بنا':'Contact','',
    {targetPageSlug:'contact',buttonText:ar?'اتصل بنا':'Contact'}),section('footer',ar?'الرئيسية':'Home')];
  return {palette:{primaryColor:'#554236',backgroundColor:'#f5f0e7',textColor:'#27221e',headingFont:'Georgia',bodyFont:'Arial'},
    pages:[{title:ar?'الرئيسية':'Home',slug:'',description:body,sections:home},
      {title:approach,slug:'approach',description:body,sections:detail},
      {title:ar?'اتصل بنا':'Contact',slug:'contact',description:body,sections:[section('contact',ar?'اتصل بنا':'Contact',body),section('footer',ar?'الرئيسية':'Home')]}]};
}
