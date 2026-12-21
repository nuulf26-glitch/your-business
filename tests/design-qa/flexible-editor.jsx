import {useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import WebsiteRenderer from '../../src/editor/WebsiteRenderer';
import LayoutControls from '../../src/editor/LayoutControls';
import {findSection,findLayoutParent,updateNestedSection} from '../../src/editor/structure';
export default function Harness(){
 const [model,setModel]=useState(null),[selected,setSelected]=useState('');
 useEffect(()=>{fetch('/artifacts/flexible-design/references.json').then(r=>r.json()).then(s=>setModel(s[1]));},[]);
 if(!model)return null;
 const sections=model.pages[0].sections, section=findSection(sections,selected),parent=findLayoutParent(sections,selected);
 const update=patch=>setModel(current=>{
  const next=updateNestedSection(current.pages[0].sections,selected,s=>({...s,...patch}));
  return {...current,sections:next,pages:current.pages.map((p,i)=>i?p:{...p,sections:next})};
 });
 return <><aside aria-label="Layout controls">
  <button onClick={()=>setSelected(sections[1].id)}>Select grid</button>
  <button onClick={()=>setSelected(sections[1].children[0].id)}>Select first image</button>
  <button onClick={()=>localStorage.setItem('cyb-flex-test',JSON.stringify(model))}>Save test document</button>
  <button onClick={()=>{const saved=localStorage.getItem('cyb-flex-test');if(saved)setModel(JSON.parse(saved));}}>Reopen test document</button>
  {section&&<LayoutControls section={section} parent={parent} update={update}/>}
 </aside><WebsiteRenderer model={model}/></>;
}
createRoot(document.getElementById('root')).render(<Harness/>);
