(function(root){
'use strict';
const N=30,T=120,UP=[
{id:1,name:'Этаж корпусов',price:45,art:'press',desc:'Открывает второй этаж и пресс. Сборка занимает 2,8 с вместо 4,4 с. Каждый корпус требует на 1 монету меньше, но расход энергии выше. Ручная сборка остаётся доступна.',need:0},
{id:2,name:'Этаж электроники',price:65,art:'board',desc:'Открывает третий этаж. Обычные лампы можно оснащать диммером и продавать дороже. На переделку нужны 2 энергии, 3 монеты и 3,5 с.',need:0},
{id:4,name:'Профессиональный верстак',price:105,art:'lamp',desc:'Снижает время сборки на 0,9 с и добавляет 3 места под детали. Не увеличивает спрос.',need:1},
{id:8,name:'Склад материалов',price:145,art:'press',desc:'Аренда отдельного помещения. Добавляет 7 комплектов деталей на смену. Не ускоряет станки.',need:1},
{id:16,name:'Подстанция',price:180,art:'board',desc:'Увеличивает запас энергии на 18 единиц. Требует 4 монеты обслуживания за смену.',need:2},
{id:32,name:'Сбытовая сеть',price:245,art:'dimmer',desc:'Открывает оптовый канал. Спрос на оба вида ламп растёт на 6 заказов, продажа быстрее. Обслуживание стоит 5 монет за смену.',need:8},
{id:64,name:'Базовая тренировка',price:35,art:'gym',stamina:25,desc:'Добавляет 25 единиц выносливости на каждую смену.',need:0},
{id:128,name:'Продвинутая тренировка',price:70,art:'gym',stamina:25,desc:'Добавляет ещё 25 единиц выносливости на каждую смену.',need:64}];
const markets=[
['Район','Первые заказы от соседей. Нужно наладить ручное производство.',7,0,11,9,0,15,2],
['Город','Магазины просят больше ламп. Появился спрос на диммеры.',9,6,14,9,18,22,3],
['Сеть магазинов','Обычные лампы нужны массово, улучшенные дороже.',13,5,16,10,19,27,5],
['Деловой район','Дорогие лампы в дефиците. Следите за энергией.',7,12,20,8,23,25,7],
['Регион','Большие оптовые партии. Склад и логистика важны.',15,11,23,10,22,37,9],
['Мировой рынок','Конкуренты снижают цены. Выигрывает эффективный цех.',13,16,25,11,25,39,12]];
const has=(m,b)=>!!(m&b);
const CHOICE_SECONDS=3;
const REFUND_FEE=3;
const workActions=['craft','manual','upgrade','sell','rest','recharge'];
function shiftRules(day,m){
 const phase=Math.min(5,Math.floor(day/5)), a=markets[phase],v=day%5, jitter=[0,1,-1,2,-2][v];
 const bulletin=['Обычный рабочий день','Поставщик снизил цену деталей на 1 монету','Энергосеть ограничила выдачу на 4 единицы','Срочный заказ: обычные лампы дороже на 2 монеты','Проверка: дополнительные расходы 3 монеты'][v];
 const press=has(m,1),bench=has(m,4),manualTime=4.4-(bench?.9:0),manualCost=3-(v===1?1:0);
 const staminaMax=UP.reduce((total,u)=>total+(has(m,u.id)?u.stamina||0:0),36);
 const wholesale=has(m,32)?6:0,dimMarket=a[3]>0&&a[6]>0;
 return {phase,market:a[0],story:a[1],bulletin,
  normalDemand:Math.max(1,a[2]+jitter+wholesale),
  dimDemand:dimMarket?Math.max(0,a[3]-jitter+wholesale):0,
  price:a[5]+(v===3?2:0),dimPrice:dimMarket?a[6]+(v===2?2:0):0,
  parts:a[4]+(bench?3:0)+(has(m,8)?7:0),energy:a[7]+(has(m,16)?18:0)-(v===2?4:0),
  tax:a[8]+(v===4?3:0)+(has(m,16)?4:0)+(has(m,32)?5:0),
  baseTime:press?2.8-(bench?.9:0):manualTime,baseCost:manualCost-(press?1:0),baseEnergy:press?2:0,
  manualTime,manualCost,manualStamina:8,baseStamina:press?4:8,dimStamina:6,sellStamina:2,
  staminaMax,restTime:4,restGain:30,rechargeTime:3,rechargeAmount:8,rechargePrice:1,
  press,dimTime:3.5,dimCost:3,dimEnergy:2,sellTime:has(m,32)?1:2,dim:has(m,2)};
}
function config(day,mask){return {...shiftRules(day,mask),seconds:plan(day,mask).seconds};}
// The origin is feasible, so slack variables form the initial basis.
function simplex(rows,profit){
 const n=profit.length,m=rows.length,w=n+m+1;
 const a=rows.map((r,i)=>{const z=Array(w).fill(0);for(let j=0;j<n;j++)z[j]=r[j];z[n+i]=1;z[w-1]=r[n];return z;});
 const obj=Array(w).fill(0);for(let j=0;j<n;j++)obj[j]=-profit[j];a.push(obj);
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
 const x=Array(n).fill(0);basis.forEach((b,i)=>{if(b<n)x[b]=a[i][w-1];});
 return {x:x[0],y:x[1],values:x,profit:a[m][w-1]};
}
const cache=new Map();
function plan(day,mask){
 const key=day+':'+mask;if(cache.has(key))return cache.get(key);
 // Keep the production budget fixed, then add decision time to the chosen route.
 const c={...shiftRules(day,mask),seconds:T};
 // The relaxation allows fractional rest and electricity purchases and omits walking.
 const rows=[
  [1,1,0,0,0,c.parts],
  [0,c.baseEnergy,c.dimEnergy,0,-1,c.energy],
  [c.manualTime,c.baseTime,c.dimTime,c.restTime,c.rechargeTime/c.rechargeAmount,c.seconds-c.sellTime],
  [1,1,-1,0,0,c.normalDemand],[0,0,1,0,0,c.dim?c.dimDemand:0],[-1,-1,1,0,0,0],
  [0,1,0,0,0,c.press?c.parts:0],
  [c.manualStamina,c.baseStamina,c.dimStamina,-c.restGain,0,c.staminaMax-c.sellStamina]
 ];
 const margins=[c.price-c.manualCost,c.price-c.baseCost,c.dimPrice-c.price-c.dimCost,0,-c.rechargePrice];
 const {profit:upper}=simplex(rows,margins);
 const best=projectBatch({phase:'shift',mask,cash:Infinity,shift:newShift(c,Infinity)});
 const seconds=Math.max(T,Math.ceil(routeSeconds(best)-1e-8));
 const target=Math.max(1,Math.min(Math.ceil(best.profit*.85),Math.ceil(upper*.72)));
 const result={...best,seconds,upper,target,net:settle(best.profit,target,c.tax).net};
 cache.set(key,result);return result;
}
function allowed(mask,cash){return UP.filter(u=>!(mask&u.id)&&(mask&u.need)===u.need&&cash>=u.price+20);}
function settle(profit,target,tax){let bonus=profit>=target?Math.floor((profit-target)*.15)+3:-Math.ceil((target-profit)*.2);return {bonus,tax,net:profit+bonus-tax};}
const bundleCache=new Map();
function bundles(mask){
 if(bundleCache.has(mask))return bundleCache.get(mask);
 const choices=[{mask,cost:0,ids:[]}];
 for(const u of UP){
  for(const entry of choices.slice()){
   if(!has(entry.mask,u.id)&&(entry.mask&u.need)===u.need){
    choices.push({mask:entry.mask|u.id,cost:entry.cost+u.price,ids:[...entry.ids,u.id]});
   }
  }
 }
 bundleCache.set(mask,choices);
 return choices;
}
// For each upgrade mask, a higher cash balance dominates lower balances.
function projectDay(day,states,canBuy){
 const next=new Map();
 for(const [mask,state] of states){
  const options=canBuy?bundles(mask):[{mask,cost:0,ids:[]}];
  for(const option of options){
   const cash=state.cash-option.cost;
   if(option.cost&&cash<20)continue;
   const balance=cash+plan(day,option.mask).net;
   const previous=next.get(option.mask);
   if(balance>=0&&(!previous||balance>previous.cash)){
    next.set(option.mask,{cash:balance,route:[...state.route,option.ids]});
   }
  }
 }
 return next;
}
function branch(day,mask,cash,choice){
 const u=UP.find(z=>z.id===choice);
 if(u){mask|=u.id;cash-=u.price;}
 let states=projectDay(day,new Map([[mask,{cash,route:[]}]]),Boolean(u));
 for(let d=day+1;d<N;d++)states=projectDay(d,states,true);
 const best=[...states.values()].sort((a,b)=>b.cash-a.cash)[0];
 if(best&&u){
  const [first,...rest]=best.route;
  return {...best,route:[[choice,...first],...rest]};
 }
 return best;
}
function decisions(day,mask,cash){
 return [0,...allowed(mask,cash).map(u=>u.id)].map(id=>({id,...(branch(day,mask,cash,id)||{cash:-Infinity,route:[]})})).sort((a,b)=>b.cash-a.cash);
}
function investments(s){
 return s.investments??(s.investment?[s.investment]:[]);
}
function fresh(){return {day:0,cash:30,mask:0,phase:'break',history:[],totalSold:0,met:0,investments:[]};}
function investmentDecision(s,id){
 const opts=decisions(s.day,s.mask,s.cash),chosen=opts.find(o=>o.id===id);
 return {id,chosen:chosen.cash,best:opts[0].cash,bestId:opts[0].id};
}
function purchase(s,id){
 if(s.phase!=='break')return false;
 const u=allowed(s.mask,s.cash).find(item=>item.id===id);
 if(!u)return false;
 s.investments=[...investments(s),investmentDecision(s,id)];
 s.cash-=u.price;
 s.mask|=u.id;
 return true;
}
function refundBlocker(s,id){
 return UP.find(u=>has(s.mask,u.id)&&has(u.need,id));
}
function undoPurchase(s,id){
 if(s.phase!=='break')return false;
 const pending=investments(s),u=UP.find(item=>item.id===id);
 if(!u||!has(s.mask,id)||!pending.some(purchase=>purchase.id===id)||refundBlocker(s,id))return false;
 s.mask&=~u.id;
 s.cash+=u.price-REFUND_FEE;
 s.investments=pending.filter(purchase=>purchase.id!==id);
 return true;
}
function start(s,choice=0){
 if(s.phase!=='break')return false;
 if(choice&&!purchase(s,choice))return false;
 const c=config(s.day,s.mask);
 const pending=investments(s).filter(u=>u.id);
 s.shift=newShift(c,s.cash);
 s.shift.plan=plan(s.day,s.mask);
 s.shift.investments=pending.length?pending:[investmentDecision(s,0)];
 s.phase='shift';
 return true;
}
function newShift(c,cash){
 return {c,left:c.seconds,parts:c.parts,energy:c.energy,stamina:c.staminaMax,normal:0,dim:0,soldN:0,soldD:0,spent:0,revenue:0,events:[],job:null,position:{x:57,floor:0},startedCash:cash};
}
function profit(sh){return sh.revenue-sh.spent;}
function recipe(c,k,energy=c.energy){
 if(k==='craft')return {time:c.baseTime,cost:c.baseCost,energy:c.baseEnergy,stamina:c.baseStamina};
 if(k==='manual')return {time:c.manualTime,cost:c.manualCost,energy:0,stamina:c.manualStamina};
 if(k==='upgrade')return {time:c.dimTime,cost:c.dimCost,energy:c.dimEnergy,stamina:c.dimStamina};
 if(k==='sell')return {time:c.sellTime,cost:0,energy:0,stamina:c.sellStamina};
 if(k==='rest')return {time:c.restTime,cost:0,energy:0,stamina:0};
 if(k==='recharge'){
  const gain=Math.min(c.rechargeAmount,c.energy-energy);
  return {time:c.rechargeTime,cost:gain*c.rechargePrice,energy:0,stamina:0,gain};
 }
 return null;
}
function unavailable(s,k){
 let h=s.shift;if(!h||s.phase!=='shift')return 'Начни смену';
 if(h.job)return 'Работник занят';
 const c=h.c,r=recipe(c,k,h.energy);if(!r)return 'Недоступно';
 if(k==='manual'&&!c.press)return 'Верстак уже доступен';
 if(k==='upgrade'&&!c.dimDemand)return 'На этом рынке нет спроса на диммеры';
 if(k==='upgrade'&&!c.dim)return 'Нужен этаж электроники';
 if(k==='upgrade'&&h.dim+h.soldD>=c.dimDemand)return 'Все заказы на диммеры покрыты';
 if((k==='craft'||k==='manual')&&h.parts<=0)return 'Нет деталей';
 if(k==='upgrade'&&h.normal<=0)return 'Нет обычных ламп';
 if(k==='sell'&&!((h.normal>0&&h.soldN<c.normalDemand)||(h.dim>0&&h.soldD<c.dimDemand)))return 'Нет готовых ламп для доступных заказов';
 if(k==='rest'&&h.stamina>=c.staminaMax)return 'Выносливость полная';
 if(k==='recharge'&&r.gain<=0)return 'Запас электричества полон';
 if(h.energy<r.energy)return 'Электричество: нужно '+r.energy+', осталось '+h.energy;
 if(s.cash<r.cost)return 'Нужно '+r.cost+' мон.';
 if(h.stamina<r.stamina)return 'Не хватает выносливости. Передохни.';
 if(jobTime(s,k)>h.left)return 'Не хватит времени с учётом пути';
 return '';
}
function available(s,k){return !unavailable(s,k);}
function targetPos(s,k){
 if(k==='craft')return {floor:has(s.mask,1)?1:0,x:has(s.mask,1)?43:57};
 if(k==='manual')return {floor:0,x:57};
 if(k==='upgrade')return {floor:2,x:66};
 if(k==='rest')return {floor:0,x:32};
 if(k==='recharge')return s.shift.position;
 return {floor:0,x:88};
}
function travel(a,b){return Math.abs(a.floor-b.floor)*1.9+(a.floor===b.floor?Math.abs(a.x-b.x):Math.abs(a.x-12)+Math.abs(b.x-12))*.035;}
function jobTime(s,k){let h=s.shift;return travel(h.position,targetPos(s,k))+recipe(h.c,k).time;}
function effect(h,k){
 let c=h.c,delta=0,label='',r=recipe(c,k,h.energy);
 h.stamina=Math.max(0,h.stamina-r.stamina);
 if(k==='craft'||k==='manual'){h.parts--;h.energy-=r.energy;h.normal++;h.spent+=r.cost;delta=-r.cost;label=k==='manual'||!c.press?'Лампа собрана вручную':'Лампа собрана на прессе';}
 else if(k==='upgrade'){h.normal--;h.dim++;h.energy-=c.dimEnergy;h.spent+=c.dimCost;delta=-c.dimCost;label='Установлен диммер';}
 else if(k==='rest'){let old=h.stamina;h.stamina=Math.min(c.staminaMax,h.stamina+c.restGain);label='Восстановлено '+(h.stamina-old)+' ед. выносливости';}
 else if(k==='recharge'){h.energy+=r.gain;h.spent+=r.cost;delta=-r.cost;label='Куплено '+r.gain+' ед. электричества';}
 else if(k==='sell'){let n=Math.min(h.normal,c.normalDemand-h.soldN),d=Math.min(h.dim,c.dimDemand-h.soldD);h.normal-=n;h.dim-=d;h.soldN+=n;h.soldD+=d;delta=n*c.price+d*c.dimPrice;h.revenue+=delta;label='Продано: '+n+' обычных, '+d+' с диммером';}
 return {delta,label};
}
function routeSeconds({workSeconds,walkSeconds,actions}){
 return workSeconds+walkSeconds+CHOICE_SECONDS*actions;
}
function copyShift(s){return {workSeconds:0,walkSeconds:0,actions:0,...s,shift:{...s.shift}};}
function projectStep(s,k){
 if(!available(s,k))return false;
 const h=s.shift,to=targetPos(s,k),walk=travel(h.position,to),work=recipe(h.c,k).time;
 h.left-=work+walk;
 h.position=to;
 s.cash+=effect(h,k).delta;
 s.workSeconds+=work;
 s.walkSeconds+=walk;
 s.actions++;
 return true;
}
function projectWork(s,k){
 const h=s.shift,r=recipe(h.c,k);
 if(h.stamina<r.stamina&&!projectStep(s,'rest'))return false;
 if(h.energy<r.energy&&!projectStep(s,'recharge'))return false;
 return projectStep(s,k);
}
// Try batch sizes in workshop order, with breaks and power purchases as needed.
function projectBatch(s){
 const h=s.shift,c=h.c,manualKey=c.press?'manual':'craft';
 const dimOrders=c.dim?c.dimDemand-h.soldD:0;
 const openOrders=c.normalDemand-h.soldN+Math.max(0,dimOrders-h.dim)-h.normal;
 const limit=Math.max(0,Math.min(h.parts,openOrders));
 let best={x:h.soldN,y:h.soldD,manual:0,press:0,profit:profit(h),workSeconds:0,walkSeconds:0,actions:0};
 const manual=copyShift(s);
 for(let m=0;m<=limit;m++){
  const press=copyShift(manual);
  const pressLimit=c.press?limit-m:0;
  for(let q=0;q<=pressLimit;q++){
   const dim=copyShift(press);
   const dimLimit=Math.min(dim.shift.normal,Math.max(0,dimOrders-dim.shift.dim));
   for(let d=0;d<=dimLimit;d++){
    const sale=copyShift(dim);
    if(projectWork(sale,'sell')){
     const value=profit(sale.shift);
     if(value>best.profit||(value===best.profit&&routeSeconds(sale)<routeSeconds(best))){
      const {workSeconds,walkSeconds,actions}=sale;
      best={x:sale.shift.soldN,y:sale.shift.soldD,manual:m,press:q,profit:value,workSeconds,walkSeconds,actions};
     }
    }
    if(d===dimLimit||!projectWork(dim,'upgrade'))break;
   }
   if(q===pressLimit||!projectWork(press,'craft'))break;
  }
  if(m===limit||!projectWork(manual,manualKey))break;
 }
 return best;
}
function alternatives(s,k){
 const opts=[];
 for(const a of workActions){
  const projected=copyShift(s);
  if(projectStep(projected,a))opts.push({k:a,value:projectBatch(projected).profit});
 }
 const chosen=opts.find(a=>a.k===k),best=opts.sort((a,b)=>b.value-a.value)[0];
 return chosen&&best?{chosen:chosen.value,best:best.value,bestK:best.k}:null;
}
function begin(s,k){
 if(!available(s,k))return false;let h=s.shift,duration=jobTime(s,k);
 h.job={k,from:{...h.position},to:targetPos(s,k),travel:travel(h.position,targetPos(s,k)),duration,elapsed:0,alt:alternatives(s,k)};return true;
}
function move(s,pos){let h=s.shift;if(s.phase!=='shift'||h.job)return false;let duration=travel(h.position,pos);if(duration<.1||duration>h.left)return false;h.job={k:'move',from:{...h.position},to:pos,travel:duration,duration,elapsed:0};return true;}
function tick(s,dt){
 if(s.phase!=='shift')return null;let h=s.shift;dt=Math.min(dt,h.left);h.left=Math.max(0,h.left-dt);let completed=null;
 if(h.job){let j=h.job;j.elapsed+=dt;if(j.elapsed>=j.duration-1e-7){h.position=j.to;h.job=null;if(j.k!=='move'){let r=effect(h,j.k);s.cash+=r.delta;completed={...r,k:j.k,time:h.c.seconds-h.left,alt:j.alt};h.events.push(completed);}else completed={k:'move'};}}
 if(h.left<=1e-7){finish(s);return {ended:true,completed};}return {completed};
}
function finish(s){
 if(s.phase!=='shift')return false;let h=s.shift,p=profit(h),r=settle(p,h.plan.target,h.c.tax);s.cash+=r.bonus-r.tax;s.totalSold+=h.soldN+h.soldD;if(p>=h.plan.target)s.met++;
 s.history.push({day:s.day,cash:s.cash,profit:p,bonus:r.bonus,tax:r.tax,target:h.plan.target,plan:h.plan,soldN:h.soldN,soldD:h.soldD,unsold:h.normal+h.dim,events:h.events,investments:h.investments??investments(s),interrupted:!!h.job});h.job=null;s.phase='report';return true;
}
function next(s){
 if(s.phase!=='report')return false;
 const r=s.history.at(-1);
 if(!r||r.day!==s.day||r.profit<r.target)return false;
 if(s.day===N-1||s.cash<0){s.phase='end';return true;}
 s.day++;s.phase='break';s.shift=null;s.investments=[];
 return true;
}
function canReplay(s){
 if(!s.shift)return false;
 if(s.phase==='shift')return true;
 return (s.phase==='report'||s.phase==='end')&&s.history.at(-1)?.day===s.day;
}
function replay(s){
 if(!canReplay(s))return false;
 const h=s.shift,r=s.phase==='shift'?null:s.history.at(-1);
 // Older saves can recover the starting cash from the balance and settlement.
 const net=r?r.profit+r.bonus-r.tax:profit(h);
 const startedCash=Number.isFinite(h.startedCash)?h.startedCash:s.cash-net;
 if(r){
  s.history.pop();
  s.totalSold-=r.soldN+r.soldD;
  if(r.profit>=r.target)s.met--;
 }
 s.cash=startedCash;
 s.phase='break';
 s.shift=null;
 return true;
}
function normalize(s){
 if(s?.investment){
  if(s.phase==='shift'&&s.shift&&!s.shift.investments)s.shift.investments=[s.investment];
  s.investments=investments(s).filter(u=>u.id);
  delete s.investment;
 }
 if(s?.shift&&s.phase==='shift'){
  const h=s.shift,c=config(s.day,s.mask);
  h.c={...c,...h.c,baseEnergy:c.baseEnergy};
  if(!c.dimPrice){
   // Honor lamps already made or in progress on a legacy shift.
   const committed=h.soldD+h.dim+Number(h.job?.k==='upgrade');
   h.c.dimDemand=Math.min(h.c.dimDemand,committed);
   if(!h.c.dimDemand)h.c.dimPrice=0;
  }
  if(!Number.isFinite(h.stamina))h.stamina=h.c.staminaMax;
 }
 return s;
}
const API={N,T,UP,REFUND_FEE,markets,workActions,has,config,simplex,plan,allowed,settle,decisions,fresh,investments,purchase,refundBlocker,undoPurchase,start,available,unavailable,recipe,normalize,targetPos,travel,jobTime,profit,begin,move,tick,finish,next,canReplay,replay};
if(typeof module!=='undefined')module.exports=API;else root.Engine=API;
})(globalThis);
