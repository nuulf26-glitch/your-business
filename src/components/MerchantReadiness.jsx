import { useEffect, useState } from 'react';
import { customBackendRequest } from '../services/customBackendSession';

export default function MerchantReadiness({brief}) {
  const [questions,setQuestions]=useState(null);
  useEffect(()=>{
    if(brief.trim().length<8)return;
    let active=true;
    const timer=setTimeout(()=>{
      customBackendRequest('/businesses/mine/design-readiness',{method:'POST',body:JSON.stringify({data:{brief}})})
        .then(result=>{if(active)setQuestions(result.questions||[]);})
        .catch(()=>{if(active)setQuestions(null);});
    },400);
    return ()=>{active=false;clearTimeout(timer);};
  },[brief]);
  if(brief.trim().length<8||!questions?.length)return null;
  return <details className="merchant-content" open>
    <summary>Business details to confirm</summary>
    <p>Answer in your business workspace or provide verified details in the brief. Missing facts will remain unverified.</p>
    <ul>{questions.map(q=><li key={q.key}>{q.question} <strong>{q.destination}</strong></li>)}</ul>
  </details>;
}
