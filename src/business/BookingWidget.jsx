import { useEffect, useState } from 'react';
import { translateStore, storeLanguage, storeDirection, storeLocale } from '../services/storefrontLocale';
import { businessCall } from './api';
import { bookingStartIso, formatBookingTime } from './bookingTime';
export default function BookingWidget({ storeUrl, catalog, language: requestedLanguage }) {
  const language=storeLanguage(requestedLanguage);
  const t=text=>translateStore(language,text);
  const isRestaurant = catalog.businessCategory === 'restaurant';
  const services = (catalog.services || []).filter(item => item.active !== false);
  const staff = (catalog.staff || []).filter(item => item.active !== false);
  const tables = (catalog.tables || []).filter(item => item.active !== false);
  const [serviceId,setServiceId]=useState('');
  const [staffId,setStaffId]=useState('');
  const [date,setDate]=useState('');
  const [guests,setGuests]=useState(2);
  const requestKey=JSON.stringify([storeUrl,date,serviceId,staffId,guests,isRestaurant]);
  const shouldLoad=Boolean(date&&(isRestaurant||serviceId));
  const [availability,setAvailability]=useState({key:'',slots:[],message:''});
  const [selection,setSelection]=useState({key:'',value:''});
  const [submitting,setSubmitting]=useState(false);
  const slots=availability.key===requestKey?availability.slots:[];
  const selected=selection.key===requestKey?selection.value:'';
  const message=availability.key===requestKey?availability.message:'';
  const busy=submitting||(shouldLoad&&availability.key!==requestKey);
  const [confirmation,setConfirmation]=useState(null);
  const hasBookingSetup = isRestaurant
    ? tables.some(table => Number(table.capacity) >= 1)
    : services.length > 0 && staff.some(member => member.serviceIds?.some(id => services.some(service => service.id === id)));
  useEffect(() => {
    let active=true;
    if (!date || (!isRestaurant && !serviceId)) return;
    businessCall('bookingOptions',{ storeUrl,date,serviceId,staffId,guests:Number(guests),kind:isRestaurant?'reservation':'appointment' }).then(result => { if(active) setAvailability({key:requestKey,slots:result,message:result.length?'':translateStore(language,'No times available on this date. Choose another date or contact the business.')}); }).catch(() => { if(active) setAvailability({key:requestKey,slots:[],message:translateStore(language,'Availability could not be checked. Please try again.')}); });
    return () => {active=false;};
  },[storeUrl,date,serviceId,staffId,guests,isRestaurant,requestKey,language]);
  if (confirmation) return <div className="cyb-form" lang={language} dir={storeDirection(language)} role="status"><h3>{t(isRestaurant?'Your table is confirmed.':'Your appointment is confirmed.')}</h3><p>{new Intl.DateTimeFormat(storeLocale(language),{ timeZone:confirmation.timeZone,dateStyle:'full',timeStyle:'short' }).format(new Date(confirmation.start))}</p><small>{t("Confirmation")}: {confirmation.id}</small><p>{t('Keep this reference when contacting the business. Email confirmation is not enabled.')}</p></div>;
  if (!hasBookingSetup) return <div className="cyb-form" lang={language} dir={storeDirection(language)} role="status"><h3>{t('Online booking is not set up yet.')}</h3><p>{t(isRestaurant?'The business needs to add a table that fits your party size.':'The business needs to add a service and assign an available team member.')} {t('Please contact the business to book in the meantime.')}</p></div>;
  return <form className="cyb-form" lang={language} dir={storeDirection(language)} onSubmit={async event => {
    event.preventDefault(); if(!selected) return;
    const data=Object.fromEntries(new FormData(event.currentTarget)); setSubmitting(true);setAvailability(current=>({...current,key:requestKey,message:''}));
    try { setConfirmation(await businessCall('createBooking',{...data,storeUrl,serviceId,staffId,guests:Number(guests),start:bookingStartIso(selected),kind:isRestaurant?'reservation':'appointment'})); }
    catch{ setAvailability(current=>({...current,key:requestKey,message:t("Booking could not be completed. Please try again.")})); } finally{setSubmitting(false);}
  }}>
    {!isRestaurant && <><label>{t('Service')}<select required value={serviceId} onChange={event=>setServiceId(event.target.value)}><option value="">{t('Choose a service')}</option>{services.map(item=><option key={item.id} value={item.id}>{item.name} · {item.duration} min · ${Number(item.price).toFixed(2)}</option>)}</select></label><label>{t('Staff')}<select value={staffId} onChange={event=>setStaffId(event.target.value)}><option value="">{t('Any available team member')}</option>{staff.filter(item=>item.serviceIds?.includes(serviceId)).map(item=><option key={item.id} value={item.id}>{item.name}</option>)}</select></label>{serviceId&&!staff.some(item=>item.serviceIds?.includes(serviceId))&&<p role="status">{t('No team member is assigned to this service yet. Please contact the business to book.')}</p>}</>}
    {isRestaurant && <label>{t('Guests')}<input type="number" min="1" max="100" required value={guests} onChange={event=>setGuests(event.target.value)} /></label>}
    <label>{t("Date")} ({catalog.timeZone})<input type="date" min={new Date().toLocaleDateString('en-CA',{timeZone:catalog.timeZone})} required value={date} onChange={event=>{setDate(event.target.value);setSelection({key:'',value:''});}} /></label>
    <label>{t('Available time')}<select required value={selected} onChange={event=>setSelection({key:requestKey,value:event.target.value})}><option value="">{busy?t('Checking availability…'):t('Choose a time')}</option>{slots.map(slot=><option key={slot.start} value={slot.start}>{formatBookingTime(slot.start,catalog.timeZone,storeLocale(language))}</option>)}</select></label>
    <label>{t('Your name')}<input name="name" required maxLength={120} autoComplete="name" /></label><label>{t('Email')}<input name="email" type="email" required autoComplete="email" /></label><label>{t('Phone')}<input name="phone" type="tel" maxLength={40} autoComplete="tel" /></label><button className="cyb-action" disabled={busy || !selected}>{busy?t('Please wait…'):t('Confirm booking')}</button><p role="status">{message}</p>
  </form>;
}
