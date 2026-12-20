import {createRoot} from 'react-dom/client';
import {BrowserRouter,Routes,Route} from 'react-router-dom';
import Checkout from '../../src/pages/Checkout';
import Payment from '../../src/pages/Payment';
import BookingWidget from '../../src/business/BookingWidget';
import '../../src/editor/website.css';
const catalog={businessCategory:'services',timeZone:'Asia/Dubai',
  services:[{id:'consult',name:'استشارة',duration:30,price:0,active:true}],
  staff:[{id:'staff',name:'فريق',serviceIds:['consult'],active:true}]};
createRoot(document.getElementById('root')).render(<BrowserRouter><Routes>
  <Route path="/checkout" element={<Checkout/>}/>
  <Route path="/payment" element={<Payment/>}/>
  <Route path="*" element={<BookingWidget storeUrl="synthetic" catalog={catalog} language="ar"/>}/>
</Routes></BrowserRouter>);
