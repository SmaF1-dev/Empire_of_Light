const assert=require('node:assert/strict'),E=require('../engine');
const s=E.fresh();
assert.equal(s.phase,'break');
assert.equal(E.tick(s,100),null);
assert.equal(s.cash,30);
assert.equal(E.start(s),true);
E.tick(s,65);
assert.equal(s.history[0].profit,0);
assert.equal(s.history[0].soldN,0);
assert.equal(s.history[0].events.length,0);
assert.equal(s.phase,'report');
assert.ok(s.cash<30);
assert.equal(E.tick(s,120),null);
assert.equal(s.history.length,1);
E.next(s);assert.equal(s.phase,'break');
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
assert.equal(E.purchase(b,2),false);assert.equal(E.tick(b,65),null);assert.equal(E.start(b),true);assert.equal(b.cash,155);
assert.equal(E.move(b,{floor:1,x:38}),true);E.tick(b,7);assert.equal(b.shift.job,null);

function complete(state,k){
 assert.equal(E.begin(state,k),true,E.unavailable(state,k));
 E.tick(state,state.shift.job.duration);
}

// Shift 4 with seven pressed lamps and only one unit of electricity left.
const legacy=E.fresh();legacy.day=3;legacy.mask=1;legacy.cash=200;
E.start(legacy);
const h=legacy.shift;
for(let i=0;i<7;i++)complete(legacy,'craft');
assert.equal(h.energy,1);
assert.equal(h.normal,7);
assert.equal(h.parts,4);
const target=h.plan.target;
delete h.stamina;
for(const key of ['manualTime','manualCost','manualStamina','baseStamina','dimStamina','sellStamina','staminaMax','restTime','restGain','press'])delete h.c[key];
const resumed=E.normalize(JSON.parse(JSON.stringify(legacy)));
assert.equal(resumed.shift.plan.target,target);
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
tired.shift.stamina=7;
assert.equal(E.begin(tired,'craft'),false);
assert.match(E.unavailable(tired,'craft'),/выносливости/);
const beforeRest=tired.shift.left;
complete(tired,'rest');
assert.equal(tired.shift.stamina,37);
assert.ok(tired.shift.left<beforeRest-4);
assert.equal(tired.cash,30);
complete(tired,'craft');
assert.equal(tired.shift.energy,0);
assert.equal(tired.shift.stamina,29);
tired.shift.stamina=75;
complete(tired,'rest');
assert.equal(tired.shift.stamina,80);
assert.equal(E.begin(tired,'rest'),false);

const trainee=E.fresh();trainee.day=20;trainee.cash=1000;
assert.equal(E.purchase(trainee,128),false);
assert.equal(E.purchase(trainee,64),true);
assert.equal(trainee.cash,965);
assert.equal(E.purchase(trainee,128),false);
E.start(trainee);
assert.equal(trainee.shift.stamina,105);
E.finish(trainee);E.next(trainee);
assert.equal(E.purchase(trainee,128),true);
E.start(trainee);
assert.equal(trainee.shift.stamina,130);
assert.ok(E.plan(20,64).profit>E.plan(20,0).profit);

let ideal=E.fresh(),played=0;
for(let d=0;d<E.N;d++){
 const opt=E.decisions(d,ideal.mask,ideal.cash)[0];assert.ok(E.start(ideal,opt.id));
 const h=ideal.shift,p=h.plan;
 for(let i=0;i<p.manual;i++)complete(ideal,h.c.press?'manual':'craft');
 for(let i=0;i<p.press;i++)complete(ideal,'craft');
 for(let i=0;i<p.y;i++)complete(ideal,'upgrade');
 complete(ideal,'sell');
 assert.equal(h.soldN,p.x);
 assert.equal(h.soldD,p.y);
 assert.equal(E.profit(h),p.profit);
 if(ideal.phase==='shift')E.finish(ideal);
 played+=65-h.left;
 assert.ok(ideal.cash>=0);E.next(ideal);
}
assert.equal(ideal.phase,'end');assert.equal(ideal.history.length,30);assert.ok(ideal.cash>=2850);assert.ok(ideal.met>=21);
let cash=30;for(let d=0;d<E.N;d++){let p=E.plan(d,0);cash+=E.settle(p.profit,p.target,E.config(d,0).tax).net;}
assert.ok(cash<2850);
console.log('Tests passed. Optimal test campaign:',ideal.cash,'coins,',ideal.met,'plans,',ideal.totalSold,'sold,',Math.round(played/60),'minutes of actions. No upgrades:',cash,'coins.');
