const assert=require('node:assert/strict'),E=require('../engine');
const s=E.fresh();
assert.equal(s.phase,'break');
assert.equal(E.tick(s,100),null);
assert.equal(s.cash,30);
assert.equal(E.start(s),true);
assert.equal(s.shift.left,120);
E.tick(s,119);
assert.equal(s.phase,'shift');
E.tick(s,1);
assert.equal(s.history[0].profit,0);
assert.equal(s.history[0].soldN,0);
assert.equal(s.history[0].events.length,0);
assert.equal(s.phase,'report');
assert.ok(s.cash<30);
assert.equal(E.tick(s,120),null);
assert.equal(s.history.length,1);
assert.equal(E.next(s),false);
assert.equal(s.phase,'report');
assert.equal(E.replay(s),true);
assert.equal(s.phase,'break');
assert.equal(s.day,0);
assert.equal(s.cash,30);
assert.equal(E.tick(s,65),null);
assert.equal(E.simplex([[2,1,10],[1,2,8]],[4,5]).profit,26);
assert.deepEqual(E.simplex([[1,1,1,5]],[1,2,3]).values,[0,0,5]);
let a=E.fresh();
E.start(a);
assert.equal(E.begin(a,'sell'),false);
assert.equal(E.begin(a,'craft'),true);
assert.equal(E.begin(a,'craft'),false);
E.tick(a,2);
assert.equal(a.shift.normal,0);
E.tick(a,3);
assert.equal(a.shift.normal,1);
assert.equal(a.shift.revenue,0);
assert.equal(E.profit(a.shift),-3);
assert.equal(E.begin(a,'sell'),true);
E.tick(a,10);
assert.equal(a.shift.normal,0);
assert.equal(E.profit(a.shift),6);
assert.equal(E.begin(a,'upgrade'),false);
E.finish(a);assert.equal(a.history[0].soldN,1);
let b=E.fresh();b.cash=200;
assert.equal(E.purchase(b,1),true);assert.equal(b.phase,'break');assert.equal(b.cash,155);
assert.equal(E.purchase(b,1),false);assert.equal(E.tick(b,65),null);assert.equal(E.start(b),true);assert.equal(b.cash,155);
assert.equal(E.move(b,{floor:1,x:38}),true);E.tick(b,7);assert.equal(b.shift.job,null);

function complete(state,k){
 assert.equal(E.begin(state,k),true,E.unavailable(state,k));
 E.tick(state,state.shift.job.duration);
}

const refund=E.fresh();refund.cash=300;
assert.equal(E.undoPurchase(refund,64),false);
assert.equal(E.purchase(refund,1),true);
assert.equal(E.purchase(refund,4),true);
assert.equal(E.purchase(refund,64),true);
assert.equal(E.undoPurchase(refund,1),false);
assert.equal(E.refundBlocker(refund,1).id,4);
assert.equal(refund.cash,115);
assert.equal(E.undoPurchase(refund,64),true);
assert.equal(E.undoPurchase(refund,64),false);
assert.equal(refund.cash,147);
assert.equal(refund.mask,5);
assert.equal(E.undoPurchase(refund,4),true);
assert.equal(refund.cash,249);
assert.equal(refund.mask,1);
assert.deepEqual(refund.investments.map(u=>u.id),[1]);

const legacyPurchase=E.normalize({...E.fresh(),cash:55,mask:1,investments:undefined,investment:{id:1}});
assert.equal(E.undoPurchase(legacyPurchase,1),true);
assert.equal(legacyPurchase.cash,97);

const encore=E.fresh();encore.cash=100;
assert.equal(E.replay(encore),false);
assert.equal(E.start(encore,1),true);
const original=structuredClone(encore.shift);
complete(encore,'craft');complete(encore,'sell');
assert.equal(E.begin(encore,'craft'),true);
E.tick(encore,1);
assert.equal(E.replay(encore),true);
assert.equal(encore.phase,'break');
assert.equal(encore.shift,null);
assert.equal(E.start(encore),true);
assert.deepEqual(encore.shift,original);
assert.equal(encore.cash,55);
assert.equal(encore.mask,1);
assert.equal(encore.investments[0].id,1);

for(let i=0;i<6;i++)complete(encore,'craft');
complete(encore,'sell');
E.finish(encore);
assert.equal(encore.totalSold,6);
assert.equal(encore.met,1);
delete encore.shift.startedCash;
assert.equal(E.replay(encore),true);
assert.equal(encore.history.length,0);
assert.equal(encore.totalSold,0);
assert.equal(encore.met,0);
assert.equal(encore.cash,55);
assert.equal(E.start(encore),true);
for(let i=0;i<7;i++)complete(encore,'craft');
complete(encore,'sell');
E.finish(encore);E.next(encore);
assert.equal(encore.totalSold,7);
assert.equal(encore.met,1);
const previousResult=encore.history[0],beforeTraining=encore.cash;
assert.equal(E.start(encore,64),true);
E.finish(encore);
assert.equal(E.next(encore),false);
assert.equal(E.replay(encore),true);
assert.equal(E.undoPurchase(encore,1),false);
assert.equal(E.undoPurchase(encore,64),true);
assert.equal(encore.phase,'break');
assert.equal(encore.shift,null);
assert.equal(encore.cash,beforeTraining-E.REFUND_FEE);
assert.equal(encore.mask,1);
assert.deepEqual(encore.investments,[]);
assert.equal(encore.totalSold,7);
assert.equal(encore.met,1);
assert.deepEqual(encore.history,[previousResult]);
assert.equal(E.purchase(encore,2),true);

const broke=E.fresh();broke.cash=2;E.start(broke);
E.finish(broke);
assert.equal(E.next(broke),false);
assert.equal(broke.phase,'report');
assert.equal(E.replay(broke),true);
assert.equal(broke.phase,'break');
assert.equal(broke.cash,2);
assert.equal(broke.history.length,0);

for(let day=0;day<E.N;day++){
 const market=E.config(day,255);
 if(day<5){
  assert.equal(market.dimDemand,0);
  assert.equal(market.dimPrice,0);
 }else{
  assert.ok(market.dimDemand>0);
  assert.ok(market.dimPrice>market.price+market.dimCost);
 }
}
const oldDistrict=E.fresh();oldDistrict.day=2;oldDistrict.mask=3;
E.start(oldDistrict);
Object.assign(oldDistrict.shift.c,{dimDemand:1,dimPrice:2});
oldDistrict.shift.normal=1;
const district=E.normalize(structuredClone(oldDistrict));
assert.equal(district.shift.c.dimDemand,0);
assert.equal(district.shift.c.dimPrice,0);
assert.match(E.unavailable(district,'upgrade'),/нет спроса/);
oldDistrict.shift.dim=1;
E.normalize(oldDistrict);
complete(oldDistrict,'sell');
assert.equal(oldDistrict.shift.soldD,1);
assert.equal(oldDistrict.shift.revenue,11);
assert.equal(E.begin(oldDistrict,'upgrade'),false);

// Shift 4 with seven pressed lamps and only one unit of electricity left.
const legacy=E.fresh();legacy.day=3;legacy.mask=1;legacy.cash=200;
E.start(legacy);
const h=legacy.shift;
for(let i=0;i<7;i++)complete(legacy,'craft');
assert.equal(h.energy,1);
assert.equal(h.normal,7);
assert.equal(h.parts,4);
const target=h.plan.target;
h.left-=E.T-65;
h.c.seconds=65;
delete h.stamina;
for(const key of ['manualTime','manualCost','manualStamina','baseStamina','dimStamina','sellStamina','staminaMax','restTime','restGain','press'])delete h.c[key];
h.c.staminaMax=80;
const resumed=E.normalize(JSON.parse(JSON.stringify(legacy)));
assert.equal(resumed.shift.plan.target,target);
assert.equal(resumed.shift.c.seconds,65);
assert.equal(resumed.shift.left,h.left);
assert.deepEqual(resumed.shift.position,{floor:1,x:43});
assert.equal(E.begin(resumed,'craft'),false);
assert.match(E.unavailable(resumed,'craft'),/осталось 1/);
complete(resumed,'manual');
complete(resumed,'manual');
assert.equal(resumed.shift.energy,1);
assert.equal(resumed.shift.stamina,64);
assert.equal(resumed.shift.normal,9);
complete(resumed,'sell');
assert.equal(resumed.shift.soldN,9);

const tired=E.fresh();E.start(tired);
tired.shift.energy=0;
tired.shift.stamina=5;
assert.equal(E.begin(tired,'craft'),false);
assert.match(E.unavailable(tired,'craft'),/выносливости/);
const beforeRest=tired.shift.left;
complete(tired,'rest');
assert.equal(tired.shift.stamina,35);
assert.ok(tired.shift.left<beforeRest-4);
assert.equal(tired.cash,30);
complete(tired,'craft');
assert.equal(tired.shift.energy,0);
assert.equal(tired.shift.stamina,27);
tired.shift.stamina=32;
complete(tired,'rest');
assert.equal(tired.shift.stamina,36);
assert.equal(E.begin(tired,'rest'),false);

const first=E.fresh();E.start(first);
for(let i=0;i<4;i++)complete(first,'craft');
assert.match(E.unavailable(first,'craft'),/выносливости/);
complete(first,'sell');
assert.ok(E.profit(first.shift)<first.shift.plan.target);
complete(first,'rest');
for(let i=0;i<2;i++)complete(first,'craft');
complete(first,'sell');
assert.ok(E.profit(first.shift)>=first.shift.plan.target);

const power=E.fresh();power.mask=1;power.cash=30;E.start(power);
assert.equal(E.begin(power,'recharge'),false);
power.shift.energy=0;
const lowCash=structuredClone(power);lowCash.cash=7;
assert.equal(E.begin(lowCash,'recharge'),false);
assert.equal(E.begin(power,'recharge'),true);
assert.equal(E.begin(power,'recharge'),false);
E.tick(power,2);
assert.equal(power.shift.energy,0);
assert.equal(power.cash,30);
const powerResumed=E.normalize(structuredClone(power));
E.tick(powerResumed,1);
assert.equal(powerResumed.shift.energy,8);
assert.equal(powerResumed.shift.spent,8);
assert.equal(powerResumed.cash,22);
assert.equal(powerResumed.shift.events.at(-1).time,3);
complete(powerResumed,'recharge');
assert.equal(powerResumed.shift.energy,15);
assert.equal(powerResumed.shift.spent,15);
assert.equal(E.profit(powerResumed.shift),-15);

const trainee=E.fresh();trainee.day=20;trainee.cash=1000;
assert.equal(E.purchase(trainee,128),false);
assert.equal(E.purchase(trainee,64),true);
assert.equal(trainee.cash,965);
E.start(trainee);
assert.equal(trainee.shift.stamina,61);
assert.equal(E.replay(trainee),true);
assert.equal(E.purchase(trainee,128),true);
E.start(trainee);
assert.equal(trainee.shift.stamina,86);
assert.ok(E.plan(19,95).profit>E.plan(19,31).profit);

let ideal=E.fresh(),played=0,rests=0,recharges=0,longShifts=0;
function choose(k){
 E.tick(ideal,3);
 complete(ideal,k);
}
function work(k){
 const h=ideal.shift,r=E.recipe(h.c,k);
 if(h.stamina<r.stamina){choose('rest');rests++;}
 if(h.energy<r.energy){choose('recharge');recharges++;}
 choose(k);
}
for(let d=0;d<E.N;d++){
 const opt=E.decisions(d,ideal.mask,ideal.cash)[0];
 for(const id of opt.route[0])assert.equal(E.purchase(ideal,id),true);
 assert.equal(E.start(ideal),true);
 const h=ideal.shift,p=h.plan;
 for(let i=0;i<p.manual;i++)work(h.c.press?'manual':'craft');
 for(let i=0;i<p.press;i++)work('craft');
 for(let i=0;i<p.y;i++)work('upgrade');
 work('sell');
 assert.equal(h.soldN,p.x);
 assert.equal(h.soldD,p.y);
 assert.equal(E.profit(h),p.profit);
 const elapsed=h.c.seconds-h.left,expected=p.workSeconds+p.walkSeconds+3*p.actions;
 assert.equal(h.events.length,p.actions);
 assert.ok(Math.abs(elapsed-expected)<1e-7);
 assert.equal(h.c.seconds,Math.max(120,Math.ceil(expected-1e-8)));
 if(h.c.seconds>120)longShifts++;
 if(ideal.phase==='shift')E.finish(ideal);
 played+=elapsed;
 assert.ok(ideal.cash>=0);assert.equal(E.next(ideal),true);
}
assert.equal(ideal.phase,'end');assert.equal(ideal.history.length,30);assert.ok(ideal.cash>=2850);assert.equal(ideal.met,30);
assert.ok(rests>0&&recharges>0&&longShifts>0);
let cash=30;for(let d=0;d<E.N;d++){let p=E.plan(d,0);cash+=E.settle(p.profit,p.target,E.config(d,0).tax).net;}
assert.ok(cash<2850);
console.log('Campaign:',ideal.cash,'coins,',ideal.met,'plans,',ideal.totalSold,'sold,',rests,'rests,',recharges,'power purchases,',longShifts,'longer shifts,',Math.round(played/60),'minutes including decision time. No upgrades:',cash,'coins.');
