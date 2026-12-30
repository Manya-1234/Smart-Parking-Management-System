/* ===== UI ===== */
if(typeof document!=='undefined') (()=>{
const $=id=>document.getElementById(id), KEY='spms-v1';
let S, tab='Driver', sel='', pass='', tests=null;
try{S=JSON.parse(localStorage.getItem(KEY))}catch(e){}
if(!S||!S.slots) S=newState();
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const esc=v=>String(v).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const tm=t=>new Date(t).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
const say=r=>{$('msg').textContent=r.msg;$('msg').className='msg '+(r.ok?'ok':'bad')};
const table=(h,rows)=>rows.length?`<div class="scroll"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`:'<div style="color:var(--mut)">Nothing here yet.</div>';
const card=(t,h)=>`<section class="card"><h2>${t}</h2>${h}</section>`;
const active=()=>S.bookings.filter(b=>['BOOKED','CHECKED_IN'].includes(b.status));

function drawLive(){
  $('clock').textContent='Demo time '+tm(now(S));
  const count=k=>S.slots.filter(x=>x.status===k).length;
  $('legend').innerHTML=['AVAILABLE','RESERVED','OCCUPIED','MAINTENANCE'].map(k=>`<span class="${k}"><span class="dot"></span>${k.toLowerCase()} ${count(k)}</span>`).join('');
  $('stats').innerHTML=`<span><b>${S.slots.length}</b> slots</span> · <span><b>${count('AVAILABLE')}</b> free</span> · <span><b>Rs ${S.payments.reduce((a,p)=>a+p.amount,0)}</b> revenue</span>`;
  $('map').innerHTML=['Standard','Compact','EV','Accessible'].map(c=>`<h3>${c}</h3><div class="slots">${S.slots.filter(x=>x.cat===c).map(x=>`<button class="slot ${x.status} ${x.id===sel?'sel':''}" data-slot="${x.id}" title="${x.status}">${x.id}<small>${x.status==='MAINTENANCE'?'service':x.status.toLowerCase()}</small></button>`).join('')}</div>`).join('');
}
function draw(){
  expireHolds(S); save(); drawLive();
  $('tabs').innerHTML=['Driver','Gate','Admin','Tests'].map(t=>`<button role="tab" data-tab="${t}" aria-selected="${t===tab}">${t}</button>`).join('');
  let h='';
  if(tab==='Driver'){
    const b=S.bookings.find(b=>b.id===pass);
    h=card('Reserve a slot',`<form id="book" class="row">
     <label>Driver name<input id="name" value="Mayank"></label><label>Number plate<input id="plate" placeholder="UP14AB1234"></label>
     <label>Vehicle<select id="type"><option value="4W">4 wheeler</option><option value="2W">2 wheeler</option><option>EV</option><option>Other</option></select></label>
     <label>Arriving in<select id="eta"><option value="0">now</option><option value="15">15 min</option><option value="25">25 min</option><option value="60">1 hour</option></select></label>
     <label>Slot<input id="slot" readonly value="${sel}" placeholder="auto-assign"></label>
     <label style="display:flex;align-items:center;gap:6px"><input type="checkbox" id="acc" style="width:auto">Accessible bay needed</label>
     <button class="p">Reserve slot</button></form>`)
    +(b?card('Parking pass',`<div class="pass"><b>${b.id}</b> · ${b.slot} · ${b.plate}<br>Arrival ${tm(b.eta)} · Rs ${b.rate}/hr · ${b.status}<div id="qr"></div><code>${b.token}</code>${b.status==='BOOKED'?`<div class="row" style="margin-top:8px"><button class="p" data-in="${b.token}">Scan at entry gate</button></div>`:''}</div>`):'')
    +card('Bookings',table(['ID','Slot','Plate','Status',''],S.bookings.map(b=>[b.id,b.slot,b.plate,b.status,`<button data-pass="${b.id}">Pass</button>${b.status==='BOOKED'?` <button data-cancel="${b.id}">Cancel</button>`:''}`])));
  }
  if(tab==='Gate'){
    h=card('Entry gate',`<form id="scan" class="row"><label>QR token<input id="tok" placeholder="Paste token from the pass"></label><button class="p">Scan</button></form>`
      +table(['Booking','Plate',''],active().filter(b=>b.status==='BOOKED').map(b=>[b.id,b.plate,`<button data-in="${b.token}">Scan this QR</button>`])))
    +card('Exit gate and payment',`<label style="margin-bottom:8px">Payment method (mock)<select id="method"><option>UPI</option><option>Card</option><option>Wallet</option></select></label>`
      +table(['Booking','Plate','Time','Fee',''],active().filter(b=>b.status==='CHECKED_IN').map(b=>{const f=fee(S,b);return [b.id,b.plate,f.min+' min','Rs '+f.amount,`<button class="p" data-out="${b.id}">Pay and exit</button>`]})))
    +card('Receipts',table(['Ref','Plate','Min','Rs','Via'],S.payments.map(p=>[p.ref,p.plate,p.min,p.amount,p.method])));
  }
  if(tab==='Admin'){
    const opts=S.slots.map(x=>`<option ${x.id===sel?'selected':''}>${x.id}</option>`).join('');
    h=card('Slot control and sensor simulator',`<div class="row"><label>Slot<select id="aslot">${opts}</select></label><button id="sense">Sensor: car in / out</button><button id="maint">Toggle maintenance</button></div><div class="row" style="margin-top:8px"><button id="override">Manual gate override</button></div>`)
    +card('Tariff, Rs per hour',`<div class="row">${Object.entries(S.tariff).map(([k,v])=>`<label>${k}<input type="number" min="0" data-rate="${k}" value="${v}"></label>`).join('')}</div>`)
    +card('Revenue report',`<button id="csv">Copy CSV</button>`+table(['Time','Booking','Rs'],S.payments.map(p=>[tm(p.t),p.booking,p.amount])))
    +card('Audit log',table(['Time','Event'],S.audit.slice(0,60).map(a=>[tm(a.t),esc(a.a)])));
  }
  if(tab==='Tests'){
    h=card('Test cases',`<p>Runs on a fresh copy of the data, so your demo is not changed.</p><button class="p" id="run">Run tests</button>`
      +(tests?`<p><b>${tests.filter(t=>t.ok).length} of ${tests.length} passed</b></p>`+table(['ID','Check','Result'],tests.map(t=>[t.id,t.name,t.ok?'✅ Pass':'❌ Fail'])):''));
  }
  $('panel').innerHTML=h; $('panel').style.display='grid';
  const q=$('qr'), b=S.bookings.find(b=>b.id===pass);
  if(q&&b&&window.QRCode) new QRCode(q,{text:b.token,width:128,height:128,colorDark:'#000',colorLight:'#fff'});
}
const act=r=>{say(r);draw()};
document.addEventListener('submit',e=>{
  e.preventDefault();
  if(e.target.id==='book'){
    const v=id=>$(id).value, keep={name:v('name'),plate:v('plate'),type:v('type'),eta:v('eta'),acc:$('acc').checked};
    const r=reserve(S,{name:keep.name,plate:keep.plate,type:keep.type,slot:sel||null,etaMin:+keep.eta,accessible:keep.acc});
    if(r.ok){pass=r.booking.id;sel=''}
    act(r);
    if(!r.ok){['name','plate','type','eta'].forEach(k=>$(k).value=keep[k]);$('acc').checked=keep.acc}
  }
  if(e.target.id==='scan') act(checkIn(S,$('tok').value));
});
document.addEventListener('change',e=>{
  const k=e.target.dataset.rate; if(!k) return;
  const v=Number(e.target.value); if(!(v>=0)) return;
  S.tariff[k]=v; log(S,`Tariff ${k} set to Rs ${v}`); act({ok:true,msg:`${k} rate is Rs ${v}. Active bookings keep their old rate.`});
});
document.addEventListener('click',e=>{
  const t=e.target.closest('button'); if(!t) return; const d=t.dataset;
  if(d.tab){tab=d.tab;draw()}
  else if(d.slot){
    sel=sel===d.slot?'':d.slot; drawLive();
    for(const id of ['slot','aslot']) if($(id)) $(id).value=sel||(id==='aslot'?S.slots[0].id:'');
  }
  else if(d.skip){S.offset+=+d.skip;draw()}
  else if(d.pass){pass=d.pass;draw()}
  else if(d.cancel) act(cancel(S,d.cancel));
  else if(d.in) act(checkIn(S,d.in));
  else if(d.out) act(checkOut(S,d.out,$('method').value));
  else if(t.id==='sense') {sel=$('aslot').value;act(sensor(S,sel))}
  else if(t.id==='maint') {sel=$('aslot').value;act(maintenance(S,sel))}
  else if(t.id==='override'){log(S,'Manual gate override used');act({ok:true,msg:'Barrier opened by manual override. Logged in the audit log.'})}
  else if(t.id==='csv'){
    const csv='ref,booking,plate,minutes,amount,method\n'+S.payments.map(p=>[p.ref,p.booking,p.plate,p.min,p.amount,p.method].join()).join('\n');
    const no=()=>say({ok:false,msg:'Copy is blocked here. Open the downloaded file in a browser and try again.'});
    navigator.clipboard?navigator.clipboard.writeText(csv).then(()=>say({ok:true,msg:'CSV copied. Paste it into Excel.'}),no):no();
  }
  else if(t.id==='run'){tests=runTests();draw()}
  else if(t.id==='reset'){S=newState();sel=pass='';tests=null;act({ok:true,msg:'Demo data reset.'})}
});
setInterval(()=>{const n=S.bookings.filter(b=>b.status==='EXPIRED').length;expireHolds(S);if(S.bookings.filter(b=>b.status==='EXPIRED').length!==n)draw();else drawLive()},15000);
draw();
})();
