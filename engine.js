(function(root){
'use strict';
const N=30,T=65,UP=[
{id:1,name:'Этаж корпусов',price:45,art:'press',desc:'Открывает второй этаж и пресс. Сборка занимает 2,8 с вместо 4,4 с. Каждый корпус требует на 1 монету меньше, но расход энергии выше.',need:0},
{id:2,name:'Этаж электроники',price:65,art:'board',desc:'Открывает третий этаж. Обычные лампы можно оснащать диммером и продавать дороже. На переделку нужны 2 энергии, 3 монеты и 3,5 с.',need:0},
{id:4,name:'Профессиональный верстак',price:105,art:'lamp',desc:'Снижает время сборки на 0,9 с и добавляет 3 места под детали. Не увеличивает спрос.',need:1},
{id:8,name:'Склад материалов',price:145,art:'press',desc:'Аренда отдельного помещения. Добавляет 7 комплектов деталей на смену. Не ускоряет станки.',need:1},
{id:16,name:'Подстанция',price:180,art:'board',desc:'Увеличивает запас энергии на 18 единиц. Требует 4 монеты обслуживания за смену.',need:2},
{id:32,name:'Сбытовая сеть',price:245,art:'dimmer',desc:'Открывает оптовый канал. Спрос на оба вида ламп растёт на 6 заказов, продажа быстрее. Обслуживание стоит 5 монет за смену.',need:8}];
const markets=[
['Район','Первые заказы от соседей. Нужно наладить ручное производство.',7,0,11,9,0,15,2],
['Город','Магазины просят больше ламп. Появился спрос на диммеры.',9,6,14,9,18,22,3],
['Сеть магазинов','Обычные лампы нужны массово, улучшенные дороже.',13,5,16,10,19,27,5],
['Деловой район','Дорогие лампы в дефиците. Следите за энергией.',7,12,20,8,23,25,7],
['Регион','Большие оптовые партии. Склад и логистика важны.',15,11,23,10,22,37,9],
['Мировой рынок','Конкуренты снижают цены. Выигрывает эффективный цех.',13,16,25,11,25,39,12]];
const has=(m,b)=>!!(m&b);
function config(day,m){
 const phase=Math.min(5,Math.floor(day/5)), a=markets[phase],v=day%5, jitter=[0,1,-1,2,-2][v];
 const bulletin=['Обычный рабочий день','Поставщик снизил цену деталей на 1 монету','Энергосеть ограничила выдачу на 4 единицы','Срочный заказ: обычные лампы дороже на 2 монеты','Проверка: дополнительные расходы 3 монеты'][v];
 return {phase,market:a[0],story:a[1],bulletin,seconds:T, normalDemand:Math.max(1,a[2]+jitter+(has(m,32)?6:0)),dimDemand:Math.max(0,a[3]-jitter+(has(m,32)?6:0)),parts:a[4]+(has(m,4)?3:0)+(has(m,8)?7:0),price: a[5]+(v===3?2:0),dimPrice:a[6]+(v===2?2:0),energy:a[7]+(has(m,16)?18:0)-(v===2?4:0),tax:a[8]+(v===4?3:0)+(has(m,16)?4:0)+(has(m,32)?5:0),baseTime:(has(m,1)?2.8:4.4)-(has(m,4)?.9:0),baseCost:(has(m,1)?2:3)-(v===1?1:0),baseEnergy:has(m,1)?2:1,dimTime:3.5,dimCost:3,dimEnergy:2,sellTime:has(m,32)?1:2,dim:has(m,2)};
}
// Primal simplex, origin feasible, slack basis. Variables ordinary and dimmer.
function simplex(rows,profit){
 const n=2,m=rows.length,w=n+m+1;
 const a=rows.map((r,i)=>{const z=Array(w).fill(0);z[0]=r[0];z[1]=r[1];z[n+i]=1;z[w-1]=r[2];return z;});
 const obj=Array(w).fill(0);obj[0]=-profit[0];obj[1]=-profit[1];a.push(obj);
 const basis=rows.map((_,i)=>n+i);
 for(let step=0;step<100;step++){
  let col=-1;for(let j=0;j<w-1;j++)if(a[m][j]<-1e-8){col=j;break;}
  if(col<0)break;let r=-1,ratio=Infinity;
  for(let i=0;i<m;i++)if(a[i][col]>1e-8){let v=a[i][w-1]/a[i][col];if(v<ratio-1e-8){ratio=v;r=i;}}
  if(r<0)break;
  const p=a[r][col];a[r]=a[r].map(v=>v/p);
  for(let i=0;i<=m;i++)if(i!==r){const f=a[i][col];for(let j=0;j<w;j++)a[i][j]-=f*a[r][j];}
  basis[r]=col;
 }
 const x=[0,0];basis.forEach((b,i)=>{if(b<2)x[b]=a[i][w-1];});
 return {x:x[0],y:x[1],profit:a[m][w-1]};
}
const cache=new Map();
function plan(day,mask){
 const key=day+':'+mask;if(cache.has(key))return cache.get(key);
 const c=config(day,mask),time=T-(c.dim?19:has(mask,1)?12:4)-c.sellTime;
 const rows=[[1,1,c.parts],[c.baseEnergy,c.baseEnergy+c.dimEnergy,c.energy],[c.baseTime,c.baseTime+c.dimTime,time],[1,0,c.normalDemand],[0,1,c.dim?c.dimDemand:0]];
 const p=[c.price-c.baseCost,c.dimPrice-c.baseCost-c.dimCost],lp=simplex(rows,p);
 // Integer feasible plan, bounded by shop capacities; lamps cannot be fractional.
 let best={x:0,y:0,profit:0};
 for(let x=0;x<=c.normalDemand;x++)for(let y=0;y<=(c.dim?c.dimDemand:0);y++){
  if(rows.some(([a,b,k])=>a*x+b*y>k+1e-8))continue;
  const profit=p[0]*x+p[1]*y;if(profit>best.profit)best={x,y,profit};
 }
 const result={...best,upper:lp.profit,target:Math.max(1,Math.min(best.profit,Math.ceil(lp.profit*.72)))};cache.set(key,result);return result;
}
function allowed(mask,cash){return UP.filter(u=>!(mask&u.id)&&(mask&u.need)===u.need&&cash>=u.price+20);}
function settle(profit,target,tax){let bonus=profit>=target?Math.floor((profit-target)*.15)+3:-Math.ceil((target-profit)*.2);return {bonus,tax,net:profit+bonus-tax};}
// Bellman recurrence implemented as a forward dominance DP: for a given day and mask a higher cash state dominates a lower one.
function branch(day,mask,cash,choice){
 const u=UP.find(z=>z.id===choice);if(u){if(!allowed(mask,cash).includes(u))return null; mask|=u.id;cash-=u.price;}
 let p=plan(day,mask),c=config(day,mask);cash+=settle(p.profit,p.target,c.tax).net;
 if(cash<0)return null;
 let states=new Map([[mask,{cash,route:[choice]}]]);
 for(let d=day+1;d<N;d++){
  let next=new Map();
  for(const [m,s] of states)for(const a of [null,...allowed(m,s.cash)]){
   let nm=m|(a?.id||0),bal=s.cash-(a?.price||0);let pl=plan(d,nm),co=config(d,nm);bal+=settle(pl.profit,pl.target,co.tax).net;
   if(bal<0)continue;let old=next.get(nm);if(!old||bal>old.cash)next.set(nm,{cash:bal,route:s.route.concat(a?.id||0)});
  }
  states=next;
 }
 return [...states.values()].sort((a,b)=>b.cash-a.cash)[0]||null;
}
function decisions(day,mask,cash){
 return [0,...allowed(mask,cash).map(u=>u.id)].map(id=>({id,...(branch(day,mask,cash,id)||{cash:-Infinity,route:[]})})).sort((a,b)=>b.cash-a.cash);
}
function fresh(){return {day:0,cash:30,mask:0,phase:'break',history:[],totalSold:0,met:0,investment:null};}
function purchase(s,choice){
 if(s.phase!=='break'||s.investment)return false;
 const opts=decisions(s.day,s.mask,s.cash),chosen=opts.find(o=>o.id===choice);if(!chosen)return false;
 const u=UP.find(z=>z.id===choice);
 s.investment={id:choice,chosen:chosen.cash,best:opts[0].cash,bestId:opts[0].id};
 if(u){s.cash-=u.price;s.mask|=u.id;}return true;
}
function start(s,choice=0){
 if(s.phase!=='break')return false;
 if(!s.investment&&!purchase(s,choice))return false;
 const c=config(s.day,s.mask);s.phase='shift';
 s.shift={c,plan:plan(s.day,s.mask),left:T,parts:c.parts,energy:c.energy,normal:0,dim:0,soldN:0,soldD:0,spent:0,revenue:0,events:[],job:null,position:{x:57,floor:0},startedCash:s.cash};return true;
}
function profit(sh){return sh.revenue-sh.spent;}
function available(s,k){
 let h=s.shift;if(!h||s.phase!=='shift'||h.job)return false;let c=h.c;
 if(k==='craft')return h.parts>0&&h.energy>=c.baseEnergy&&s.cash>=c.baseCost;
 if(k==='upgrade')return c.dim&&h.normal>0&&h.energy>=c.dimEnergy&&s.cash>=c.dimCost;
 if(k==='sell')return (h.normal>0&&h.soldN<c.normalDemand)||(h.dim>0&&h.soldD<c.dimDemand);
 return false;
}
function targetPos(s,k){return k==='craft'?{floor:has(s.mask,1)?1:0,x:has(s.mask,1)?43:57}:k==='upgrade'?{floor:2,x:66}: {floor:0,x:88};}
function travel(a,b){return Math.abs(a.floor-b.floor)*1.9+(a.floor===b.floor?Math.abs(a.x-b.x):Math.abs(a.x-12)+Math.abs(b.x-12))*.035;}
function jobTime(s,k){let h=s.shift,c=h.c;return travel(h.position,targetPos(s,k))+(k==='craft'?c.baseTime:k==='upgrade'?c.dimTime:c.sellTime);}
function copyH(h){return {...h,position:{...h.position}};}
function effect(h,k){
 let c=h.c,delta=0,label='';
 if(k==='craft'){h.parts--;h.energy-=c.baseEnergy;h.normal++;h.spent+=c.baseCost;delta=-c.baseCost;label='Собрана обычная лампа';}
 else if(k==='upgrade'){h.normal--;h.dim++;h.energy-=c.dimEnergy;h.spent+=c.dimCost;delta=-c.dimCost;label='Установлен диммер';}
 else if(k==='sell'){let n=Math.min(h.normal,c.normalDemand-h.soldN),d=Math.min(h.dim,c.dimDemand-h.soldD);h.normal-=n;h.dim-=d;h.soldN+=n;h.soldD+=d;delta=n*c.price+d*c.dimPrice;h.revenue+=delta;label='Продано: '+n+' обычных, '+d+' с диммером';}
 return {delta,label};
}
// Feasible optimistic production continuation (integer enumeration, current stock and resource limits).
function estimate(h){
 let c=h.c,best=profit(h);const budget=h.left-c.sellTime-travel(h.position,{floor:0,x:88});if(budget<0)return best;
 for(let n=0;n<=h.parts;n++)for(let d=0;d<=h.normal+n;d++){
  if(!c.dim&&d>0)continue;
  if(n*c.baseEnergy+d*c.dimEnergy>h.energy||n*c.baseTime+d*c.dimTime>budget)continue;
  const a=Math.min(h.normal+n-d,c.normalDemand-h.soldN),b=Math.min(h.dim+d,c.dimDemand-h.soldD);
  const value=profit(h)-n*c.baseCost-d*c.dimCost+(budget>=0?a*c.price+b*c.dimPrice:0);
  if(value>best)best=value;
 }
 return best;
}
function alternatives(s,k){
 let h=s.shift,opts=[];
 for(let a of ['craft','upgrade','sell'])if(available(s,a)){
  let v=copyH(h),t=jobTime(s,a);if(t>v.left)continue;v.left-=t;v.position=targetPos(s,a);effect(v,a);opts.push({k:a,value:estimate(v)});
 }
 const chosen=opts.find(a=>a.k===k),best=opts.sort((a,b)=>b.value-a.value)[0];
 return chosen&&best?{chosen:chosen.value,best:best.value,bestK:best.k}:null;
}
function begin(s,k){
 if(!available(s,k))return false;let h=s.shift,duration=jobTime(s,k);if(duration>h.left)return false;
 h.job={k,from:{...h.position},to:targetPos(s,k),travel:travel(h.position,targetPos(s,k)),duration,elapsed:0,alt:alternatives(s,k)};return true;
}
function move(s,pos){let h=s.shift;if(s.phase!=='shift'||h.job)return false;let duration=travel(h.position,pos);if(duration<.1||duration>h.left)return false;h.job={k:'move',from:{...h.position},to:pos,travel:duration,duration,elapsed:0};return true;}
function tick(s,dt){
 if(s.phase!=='shift')return null;let h=s.shift;dt=Math.min(dt,h.left);h.left=Math.max(0,h.left-dt);let completed=null;
 if(h.job){let j=h.job;j.elapsed+=dt;if(j.elapsed>=j.duration-1e-7){h.position=j.to;h.job=null;if(j.k!=='move'){let r=effect(h,j.k);s.cash+=r.delta;completed={...r,k:j.k,time:T-h.left,alt:j.alt};h.events.push(completed);}else completed={k:'move'};}}
 if(h.left<=1e-7){finish(s);return {ended:true,completed};}return {completed};
}
function finish(s){
 if(s.phase!=='shift')return false;let h=s.shift,p=profit(h),r=settle(p,h.plan.target,h.c.tax);s.cash+=r.bonus-r.tax;s.totalSold+=h.soldN+h.soldD;if(p>=h.plan.target)s.met++;
 s.history.push({day:s.day,cash:s.cash,profit:p,bonus:r.bonus,tax:r.tax,target:h.plan.target,plan:h.plan,soldN:h.soldN,soldD:h.soldD,unsold:h.normal+h.dim,events:h.events,investment:s.investment,interrupted:!!h.job});h.job=null;s.phase='report';return true;
}
function next(s){if(s.phase!=='report')return false;if(s.day===N-1||s.cash<0){s.phase='end';return true;}s.day++;s.phase='break';s.shift=null;s.investment=null;return true;}
const API={N,T,UP,markets,has,config,simplex,plan,allowed,settle,decisions,fresh,purchase,start,available,targetPos,travel,jobTime,profit,begin,move,tick,finish,next};
if(typeof module!=='undefined')module.exports=API;else root.Engine=API;
})(globalThis);
