/* ===== TEST CASES (Practical 11 & 12) ===== */
function runTests(){
  const car=(s,o={})=>reserve(s,{name:'Test',plate:'UP14AB1234',type:'4W',...o});
  const parked=(mins,type='4W')=>{const s=newState(),b=car(s,{type}).booking;checkIn(s,b.token);s.offset+=mins;return {s,b}};
  const T=[
   ['UT01','Available slot becomes RESERVED',()=>{const s=newState();car(s,{slot:'S-01'});return slotOf(s,'S-01').status==='RESERVED'}],
   ['UT02','Duplicate booking of same slot rejected',()=>{const s=newState();car(s,{slot:'S-01'});return !car(s,{slot:'S-01',plate:'DL01CD5678'}).ok}],
   ['UT03','Valid QR grants entry',()=>{const s=newState();return checkIn(s,car(s).booking.token).ok}],
   ['UT04','Null QR returns error',()=>!checkIn(newState(),null).ok],
   ['UT05','Hold timer releases bay',()=>{const s=newState();car(s,{slot:'S-01'});s.offset=31;expireHolds(s);return slotOf(s,'S-01').status==='AVAILABLE'}],
   ['UT06','Dwell of 15 min or less is free',()=>{const {s,b}=parked(15);return fee(s,b).amount===0}],
   ['WB01','Unregistered QR denied',()=>!checkIn(newState(),'SPMS-fake').ok],
   ['WB02','25 min early denied',()=>{const s=newState();return !checkIn(s,car(s,{etaMin:25}).booking.token).ok}],
   ['WB03','35 min late expires booking',()=>{const s=newState(),b=car(s).booking;s.offset=35;return !checkIn(s,b.token).ok&&b.status==='EXPIRED'}],
   ['WB05','Rate depends on vehicle type',()=>['2W','4W','EV','Other'].every(t=>{const {s,b}=parked(30,t);return fee(s,b).amount===s.tariff[t]})],
   ['EP01','Valid plate accepted',()=>validPlate('UP14AB1234')],
   ['EP02','Empty or symbol plate rejected',()=>!validPlate('')&&!validPlate('@@##1234')],
   ['BVA01','16 min is charged one hour',()=>{const {s,b}=parked(16);return fee(s,b).amount===40}],
   ['BVA02','Valid at 29 min, expired at 31 min',()=>[29,31].every(m=>{const s=newState(),b=car(s).booking;s.offset=m;return checkIn(s,b.token).ok===(m===29)})],
   ['IT04','95 min EV fee settled by UPI',()=>{const {s,b}=parked(95,'EV');return checkOut(s,b.id,'UPI').payment.amount===120}],
   ['FT06','Maintenance slot cannot be booked',()=>{const s=newState();maintenance(s,'S-08');return !car(s,{slot:'S-08'}).ok}],
   ['RT01','Tariff change keeps locked rate',()=>{const {s,b}=parked(30);s.tariff['4W']=99;return fee(s,b).amount===40}],
  ];
  return T.map(([id,name,f])=>{let ok=false;try{ok=!!f()}catch(e){}return {id,name,ok}});
}

