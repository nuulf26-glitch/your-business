import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import MerchantContentFields from '../../src/components/MerchantContentFields';
export function Harness() {
  const [value,setValue]=useState({facts:'',assets:[]});
  const [busy,setBusy]=useState(false);
  return <><h1>Merchant content</h1><MerchantContentFields value={value} onChange={setValue} onBusyChange={setBusy}/><output data-testid="value">{JSON.stringify(value)}</output><span data-testid="busy">{String(busy)}</span></>;
}
createRoot(document.getElementById('root')).render(<Harness/>);
