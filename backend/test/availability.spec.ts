import { allocate } from '../src/availability';

const everyDay={0:{open:'00:00',close:'23:59'},1:{open:'00:00',close:'23:59'},2:{open:'00:00',close:'23:59'},3:{open:'00:00',close:'23:59'},4:{open:'00:00',close:'23:59'},5:{open:'00:00',close:'23:59'},6:{open:'00:00',close:'23:59'}};

describe('booking availability',()=>{
  it('does not offer a staff member with an overlapping confirmed booking',()=>{
    const start=Date.parse('2030-06-03T10:00:00.000Z');
    const catalog={timeZone:'UTC',hours:everyDay,services:[{id:'cut',name:'Cut',duration:30,price:40}],staff:[{id:'staff-1',active:true,serviceIds:['cut'],hours:everyDay,breaks:[]}]};
    expect(()=>allocate(catalog,{kind:'appointment',serviceId:'cut',start:new Date(start).toISOString()},[{status:'confirmed',staffId:'staff-1',start:new Date(start).toISOString(),end:new Date(start+30*60000).toISOString()}],start-1000)).toThrow('No staff member is available');
  });

  it('selects the smallest table that can fit a reservation',()=>{
    const start=Date.parse('2030-06-03T10:00:00.000Z');
    const catalog={timeZone:'UTC',hours:everyDay,reservationDuration:60,tables:[{id:'large',capacity:8},{id:'small',capacity:4}]};
    expect(allocate(catalog,{kind:'reservation',guests:3,start:new Date(start).toISOString()},[],start-1000).tableId).toBe('small');
  });

  it('allows staff to inherit business hours when custom staff hours are not configured',()=>{
    const start=Date.parse('2030-06-03T10:00:00.000Z');
    const catalog={timeZone:'UTC',hours:everyDay,services:[{id:'cut',name:'Cut',duration:30,price:40}],staff:[{id:'staff-1',active:true,serviceIds:['cut']}]};
    expect(allocate(catalog,{kind:'appointment',serviceId:'cut',start:new Date(start).toISOString()},[],start-1000)).toMatchObject({staffId:'staff-1',serviceName:'Cut'});
  });

  it('uses the visible default business hours when an existing catalog has no hours field',()=>{
    const start=Date.parse('2030-06-04T06:00:00.000Z');
    const staffHours=Object.fromEntries(Array.from({length:7},(_,day)=>[day,{open:'09:00',close:'18:00',closed:day===0}]));
    const catalog={timeZone:'Asia/Dubai',services:[{id:'cyb-service',name:'CYB QA booking service',duration:30,price:50}],staff:[{id:'cyb-staff',active:true,serviceIds:['cyb-service'],hours:staffHours,breaks:[]}]};
    expect(allocate(catalog,{kind:'appointment',serviceId:'cyb-service',start:new Date(start).toISOString()},[],start-1000)).toMatchObject({staffId:'cyb-staff',serviceName:'CYB QA booking service',start});
  });

  it('keeps explicitly closed business days unavailable when using default hours for missing weekdays',()=>{
    const start=Date.parse('2030-06-04T06:00:00.000Z');
    const catalog={timeZone:'Asia/Dubai',hours:{2:{closed:true}},services:[{id:'cut',name:'Cut',duration:30}],staff:[{id:'staff-1',active:true,serviceIds:['cut']}]};
    expect(()=>allocate(catalog,{kind:'appointment',serviceId:'cut',start:new Date(start).toISOString()},[],start-1000)).toThrow('No staff member is available');
  });

  it('fills visible default times when a weekday entry stores only its closed flag',()=>{
    const start=Date.parse('2030-06-04T06:00:00.000Z');
    const catalog={timeZone:'Asia/Dubai',hours:{2:{closed:false}},services:[{id:'cut',name:'Cut',duration:30}],staff:[{id:'staff-1',active:true,serviceIds:['cut'],hours:{2:{closed:false}}}]};
    expect(allocate(catalog,{kind:'appointment',serviceId:'cut',start:new Date(start).toISOString()},[],start-1000)).toMatchObject({staffId:'staff-1',start});
  });
});
