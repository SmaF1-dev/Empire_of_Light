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
let ideal=E.fresh(),played=0;
for(let d=0;d<E.N;d++){
 const opt=E.decisions(d,ideal.mask,ideal.cash)[0];assert.ok(E.start(ideal,opt.id));
 const h=ideal.shift,p=h.plan;
 function job(k){if(!E.begin(ideal,k))return false;E.tick(ideal,h.job.duration+.001);return true;}
 for(let i=0;i<p.x+p.y;i++){if(!job('craft')){job('sell');assert.ok(job('craft'));}}
 for(let i=0;i<p.y;i++)assert.ok(job('upgrade'));
 assert.ok(job('sell'));if(ideal.phase==='shift')E.finish(ideal);
 played+=65-h.left;
 assert.ok(ideal.cash>=0);E.next(ideal);
}
assert.equal(ideal.phase,'end');assert.equal(ideal.history.length,30);assert.ok(ideal.cash>=2850);assert.ok(ideal.met>=21);
let cash=30;for(let d=0;d<E.N;d++){let p=E.plan(d,0);cash+=E.settle(p.profit,p.target,E.config(d,0).tax).net;}
assert.ok(cash<2850);
console.log('Tests passed. Optimal test campaign:',ideal.cash,'coins,',ideal.met,'plans,',ideal.totalSold,'sold,',Math.round(played/60),'minutes of actions. No upgrades:',cash,'coins.');
