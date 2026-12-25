import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import WebsiteGuidedCreation from '../../src/components/WebsiteGuidedCreation';
import '../../src/styles/aiDesigner.css';
export function Fixture(){
  const ref=useRef(null);
  const [open,setOpen]=useState(true),[result,setResult]=useState(null);
  return <>{open?<><button onClick={async()=>{await ref.current.flush();setOpen(false);}}>Close intake</button>
    <WebsiteGuidedCreation ref={ref} busy={false} onGenerate={async data=>setResult(data)}/></>:<button onClick={()=>setOpen(true)}>Reopen intake</button>}
    {result&&<pre data-testid="generated">{JSON.stringify(result)}</pre>}</>;
}
createRoot(document.getElementById('root')).render(<Fixture/>);
