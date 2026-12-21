import { defaultLayoutSpec, layoutDevices } from './layoutSpec';

const patterns = [[1],[1,1],[2,1],[1,2],[1,1,1],[2,1,1],[1,1,1,1]];
const deviceNames = {laptop:'Desktop',ipad:'Tablet',phone:'Mobile'};
export default function LayoutControls({section, parent, update}) {
  const group=['group','container','columns'].includes(section.type);
  const spec=section.layoutSpec;
  const changeSpec=patch=>{
    const next={...spec,...patch};
    // Children that no longer fit return to one track on that device.
    const children=(section.children||[]).map(child=>{
      if(!child.layoutSpan)return child;
      const span={...child.layoutSpan};
      for(const device of layoutDevices) if((span[device]||1)>next.tracks[device].length)span[device]=1;
      return {...child,layoutSpan:span};
    });
    update({layoutSpec:next,children});
  };
  return <>
    {section.type==='hero'&&<label className="property-field"><span>Hero arrangement</span><select value={section.heroLayout||'split'} onChange={e=>update({heroLayout:e.target.value})}><option value="split">Split</option><option value="masthead">Masthead</option><option value="image-first">Image first</option><option value="overlay">Image with text panel</option></select></label>}
    {group&&<label className="property-field"><span><input type="checkbox" checked={!!spec} onChange={e=>e.target.checked?changeSpec(defaultLayoutSpec()):update({layoutSpec:undefined})}/> Responsive grid</span></label>}
    {group&&spec&&<>
      {layoutDevices.map(device=>{
        const value=spec.tracks[device].join(',');
        const choices=patterns.map(p=>p.join(','));
        if(!choices.includes(value))choices.push(value);
        return <label className="property-field" key={device}><span>{deviceNames[device]} tracks</span><select value={value} onChange={e=>changeSpec({tracks:{...spec.tracks,[device]:e.target.value.split(',').map(Number)}})}>{choices.map(p=><option key={p} value={p}>{p.replaceAll(',',' : ')}</option>)}</select></label>;
      })}
      {[['gap',['none','tight','normal','wide']],['align',['start','center','end','stretch']],['inset',['none','small','medium','large']],['motion',['none','fade']]].map(([key,values])=><label className="property-field" key={key}><span>{key}</span><select value={spec[key]} onChange={e=>changeSpec({[key]:e.target.value})}>{values.map(value=><option key={value} value={value}>{value}</option>)}</select></label>)}
    </>}
    {parent?.layoutSpec&&layoutDevices.map(device=><label className="property-field" key={device}><span>{deviceNames[device]} track span</span><select value={section.layoutSpan?.[device]||1} onChange={e=>update({layoutSpan:{...section.layoutSpan,[device]:Number(e.target.value)}})}>{Array.from({length:parent.layoutSpec.tracks[device].length},(_,i)=><option key={i+1} value={i+1}>{i+1}</option>)}</select></label>)}
  </>;
}
