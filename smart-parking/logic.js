/* ===== CORE LOGIC (backend ka kaam) ===== */
const MIN=60000, EARLY=10, HOLD=30, FREE=15;
function newState(){
  const slots=[];
  [['S','Standard',12],['C','Compact',6],['EV','EV',4],['A','Accessible',2]].forEach(([p,cat,n])=>{
    for(let i=1;i<=n;i++) slots.push({id:p+'-'+String(i).padStart(2,'0'),cat,status:'AVAILABLE'});});
  return {offset:0,slots,bookings:[],payments:[],audit:[],tariff:{'2W':20,'4W':40,'EV':60,'Other':50},seq:1001};
}
const COMPAT={'2W':['Compact'],'4W':['Standard','Accessible'],'EV':['EV','Standard','Accessible'],'Other':['Standard']};
const now=s=>Date.now()+s.offset*MIN;
const log=(s,a)=>s.audit.unshift({t:now(s),a});
const slotOf=(s,id)=>s.slots.find(x=>x.id===id);
const fail=m=>({ok:false,msg:m}), done=(m,x)=>({ok:true,msg:m,...x});
const validPlate=p=>/^[A-Z]{2}\d{1,2}[A-Z]{1,3}\d{4}$/.test(String(p).toUpperCase().replace(/[\s-]/g,''));
function token(){const a=new Uint8Array(8);crypto.getRandomValues(a);return 'SPMS-'+[...a].map(b=>b.toString(16).padStart(2,'0')).join('')}

function expireHolds(s){
  s.bookings.filter(b=>b.status==='BOOKED'&&now(s)>b.eta+HOLD*MIN).forEach(b=>{
    b.status='EXPIRED'; slotOf(s,b.slot).status='AVAILABLE'; log(s,`Booking ${b.id} expired (no-show), ${b.slot} freed`);});
}
function reserve(s,{name,plate,type,slot,etaMin=0,accessible=false}){
  expireHolds(s);
  if(!String(name||'').trim()) return fail('Enter the driver name.');
  if(!validPlate(plate)) return fail('Invalid number plate. Use a format like UP14AB1234.');
  plate=plate.toUpperCase().replace(/[\s-]/g,'');
  if(s.bookings.some(b=>b.plate===plate&&['BOOKED','CHECKED_IN'].includes(b.status))) return fail('This vehicle already has an active booking.');
  const cats=COMPAT[type].filter(c=>accessible||c!=='Accessible');
  if(accessible&&cats.includes('Accessible')) cats.sort((a,b)=>(b==='Accessible')-(a==='Accessible'));
  const sl=slot?slotOf(s,slot):cats.flatMap(c=>s.slots.filter(x=>x.cat===c)).find(x=>x.status==='AVAILABLE');
  if(!sl) return fail('No compatible slot is free.');
  if(!cats.includes(sl.cat)) return fail(`${sl.id} (${sl.cat}) is not allowed for this vehicle.`);
  if(sl.status!=='AVAILABLE') return fail(`${sl.id} is ${sl.status}. Pick another slot.`);
  sl.status='RESERVED';   // single-threaded JS: check + lock ek saath hota hai
  const b={id:'BK'+s.seq++,token:token(),name:name.trim(),plate,type,slot:sl.id,eta:now(s)+etaMin*MIN,rate:s.tariff[type],status:'BOOKED'};
  s.bookings.unshift(b); log(s,`${b.id} reserved ${sl.id} for ${plate}`);
  return done(`Booked ${sl.id}. Booking ID ${b.id}. Hold lasts till 30 min after arrival time.`,{booking:b});
}
function cancel(s,id){
  const b=s.bookings.find(b=>b.id===id&&b.status==='BOOKED'); if(!b) return fail('Only an unused booking can be cancelled.');
  b.status='CANCELLED'; slotOf(s,b.slot).status='AVAILABLE'; log(s,`${b.id} cancelled`); return done(`${b.id} cancelled.`);
}
function checkIn(s,tok){
  if(!String(tok||'').trim()) return fail('Invalid token: nothing was scanned.');
  const b=s.bookings.find(b=>b.token===tok.trim());
  if(!b) return fail('Entry denied: QR is not registered.');
  if(b.status==='BOOKED'&&now(s)<b.eta-EARLY*MIN) return fail('Entry denied: too early. Gate accepts you from 10 min before arrival time.');
  expireHolds(s);
  if(b.status==='EXPIRED') return fail('Entry denied: hold expired and the slot was released.');
  if(b.status!=='BOOKED') return fail(`Entry denied: booking is ${b.status}.`);
  b.status='CHECKED_IN'; b.entry=now(s); slotOf(s,b.slot).status='OCCUPIED';   // simulated sensor: car bay me aa gayi log(s,`${b.id} entry, barrier opened`);
  return done(`Barrier OPEN. ${b.plate} go to ${b.slot}.`,{booking:b});
}
function fee(s,b){
  const min=Math.floor((now(s)-b.entry)/MIN);
  return {min,amount:min<=FREE?0:Math.ceil(min/60)*b.rate};
}
function checkOut(s,id,method){
  const b=s.bookings.find(b=>b.id===id&&b.status==='CHECKED_IN'); if(!b) return fail('No active parking session for this booking.');
  const f=fee(s,b); b.status='COMPLETED'; b.exit=now(s);
  const p={ref:'TXN'+s.seq++,booking:id,plate:b.plate,min:f.min,amount:f.amount,method,t:b.exit};
  s.payments.unshift(p); slotOf(s,b.slot).status='AVAILABLE'; log(s,`${id} paid Rs ${f.amount} via ${method}, exit opened`);
  return done(`Paid Rs ${f.amount}. Exit barrier OPEN.`,{payment:p});
}
function sensor(s,id){
  const sl=slotOf(s,id), b=s.bookings.find(b=>b.slot===id&&['BOOKED','CHECKED_IN'].includes(b.status));
  if(sl.status==='MAINTENANCE') return fail(`${id} is under maintenance.`);
  if(sl.status==='OCCUPIED') sl.status=b?'RESERVED':'AVAILABLE';
  else if(b&&b.status==='BOOKED') return fail(`${id} is reserved. Check the driver in at the gate first.`);
  else sl.status='OCCUPIED';
  log(s,`Sensor: ${id} is ${sl.status}`); return done(`Sensor update: ${id} is ${sl.status}.`);
}
function maintenance(s,id){
  const sl=slotOf(s,id);
  if(!['AVAILABLE','MAINTENANCE'].includes(sl.status)) return fail(`${id} is in use. Free it before maintenance.`);
  sl.status=sl.status==='MAINTENANCE'?'AVAILABLE':'MAINTENANCE'; log(s,`Admin set ${id} ${sl.status}`);
  return done(`${id} is now ${sl.status}.`);
}

