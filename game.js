(function(){
'use strict';
const E=Engine,$=id=>document.getElementById(id),KEY='svetovoy-v3-save',GOAL=2850,NEED=21;
let s=null,shown='home',choice=0,tutorial=false,paused=false,last=performance.now(),now=0,saveAt=0,investmentView='',viewTree=false,marketKey='',statusKey='',stockKey='',lastPanel='',notice='',labelsKey='',stationsKey='',facing=1,actionKey='';
const names={craft:'Сборка',manual:'Ручная сборка',rest:'Отдых',upgrade:'Установка диммера',sell:'Продажа',recharge:'Покупка электричества',move:'Ходьба'};
const fmt=n=>Number.isFinite(n)?Math.round(n).toLocaleString('ru-RU'):'нет';
const sign=n=>(n>0?'+':'')+fmt(n);
const time=n=>{let a=Math.max(0,Math.ceil(n));return String(Math.floor(a/60)).padStart(2,'0')+':'+String(a%60).padStart(2,'0')};
const asset=n=>'assets/'+n+'.webp';
const upName=id=>E.UP.find(u=>u.id===id)?.name||'Сохранить деньги';
function load(){try{const o=JSON.parse(localStorage.getItem(KEY));return o&&o.s&&o.s.day>=0&&o.s.day<E.N?(o.s=E.normalize(o.s),o):null;}catch{return null;}}
function save(){try{if(s)localStorage.setItem(KEY,JSON.stringify({s,tutorial}));}catch{}}
function clearSave(){try{localStorage.removeItem(KEY);}catch{}}
function openHome(){paused=true;shown='home';$('home').hidden=false;$('game').hidden=true;$('menuBtn').hidden=true;$('status').innerHTML='';$('continueBtn').hidden=!load();closeDialog();}
function showGame(){shown='game';paused=false;$('home').hidden=true;$('game').hidden=false;$('menuBtn').hidden=false;last=performance.now();lastPanel='';marketKey='';statusKey='';render(true);}
function newGame(t){s=E.fresh();tutorial=t;choice=0;investmentView='';viewTree=false;notice='';save();showGame();}
function confirmNew(t){if(load()){dialog('<h2>Начать сначала?</h2><p>Текущее прохождение будет заменено.</p><div class="actions"><button data-dialog="cancel">Отмена</button><button class="primary" data-dialog="'+(t?'tutorial':'new')+'">Начать</button></div>');}else newGame(t);}
function dialog(html){paused=true;$('overlay').hidden=false;$('dialog').innerHTML=html;}
function closeDialog(){$('overlay').hidden=true;paused=shown==='home';last=performance.now();}
function replayButton(primary=false){
 return '<button class="buttonwide'+(primary?' primary':'')+'" data-action="replay">Переиграть смену</button>';
}
function showPause(){
 const replay=s.phase==='shift'?'<button class="buttonwide" data-dialog="ask-replay">Переиграть смену</button>':'';
 dialog('<h2>Пауза</h2><p>Время остановлено. Прогресс сохранён.</p><div class="actions"><button data-dialog="home">Главное меню</button><button class="primary" data-dialog="cancel">Продолжить</button></div>'+replay);
}
function refundTerms(u){
 return 'Возврат '+fmt(u.price-E.REFUND_FEE)+' мон. Штраф '+fmt(E.REFUND_FEE)+' мон.';
}
function confirmUndoPurchase(id){
 if(s.phase!=='break'||!E.investments(s).some(purchase=>purchase.id===id)||E.refundBlocker(s,id))return;
 const u=E.UP.find(item=>item.id===id);
 if(!u)return;
 dialog('<h2>Отменить '+(u.stamina?'тренировку':'покупку')+'?</h2><p>'+u.name+'. '+refundTerms(u)+'</p><div class="actions"><button data-dialog="cancel">Назад</button><button class="primary" data-dialog="undo-purchase" data-upgrade="'+u.id+'">Подтвердить отмену</button></div>');
}
function confirmReplay(fromPause=false){
 if(!E.canReplay(s))return;
 const back=fromPause?'pause':'cancel';
 dialog('<h2>Переиграть смену '+(s.day+1)+'?</h2><p>Результат попытки будет удалён, а касса вернётся к началу смены. В перерыве можно купить или отменить отдельные улучшения перед новым стартом.</p><div class="actions"><button data-dialog="'+back+'">Назад</button><button class="primary" data-dialog="replay">Вернуться в перерыв</button></div>');
}
function meter(v,max,cl=''){return '<div class="meter '+cl+'"><i style="width:'+Math.max(0,Math.min(100,max?v/max*100:0))+'%"></i></div>';}
function row(label,value,cl=''){return '<div class="row"><span>'+label+'</span><b class="'+cl+'">'+value+'</b></div>';}
function resourceMeter(label,value,max,color,control=''){
 return '<div class="resource">'+row(label,value+' / '+max)+meter(value,max,color)+control+'</div>';
}
function electricityControl(h){
 const {c,energy}=h;
 if(!c.press&&!(c.dim&&c.dimDemand))return '';
 const {gain,cost,time}=E.recipe(c,'recharge',energy),reason=E.unavailable(s,'recharge');
 const label=gain?'Купить '+gain+' ед. за '+cost+' мон. · '+time+' с':'Купить электричество';
 return '<button class="resource-buy" data-action="recharge" '+(reason?'disabled title="'+reason+'"':'')+'>'+label+'</button>';
}
function order(type,title,sub,count){return '<div class="order"><img src="'+asset(type)+'" alt=""><div class="details"><b>'+title+'</b><small>'+sub+'</small></div><strong>'+count+'</strong></div>';}
function act(k,title,sub,art){
 const reason=E.unavailable(s,k);
 const explain=reason&&reason!=='Работник занят'&&reason!==sub;
 return '<button class="action '+(k==='sell'?'primary':'')+'" data-action="'+k+'" '+(reason?'disabled':'')+' title="'+(reason||title)+'"><img src="'+asset(art)+'" alt=""><span class="details"><b>'+title+'</b><small'+(explain?' class="why"':'')+'>'+(explain?reason:sub)+'</small></span></button>';
}
function recipeText(k){let r=E.recipe(s.shift.c,k);return String(r.time).replace('.',',')+' с · '+r.cost+' мон. · '+r.energy+' эн. · '+r.stamina+' вын.';}
function tutorialMessage(){
 if(!tutorial||s.day!==0)return '';
 if(s.phase==='break')return 'Твоя первая смена. Начни работу, затем нажми на верстак. Лампу можно продать на стойке справа.';
 if(s.phase==='shift'){let h=s.shift;if(h.events.length===0)return 'Нажми «Собрать вручную» или на верстак в цеху. Механик подойдёт к нему и соберёт лампу.';if(h.soldN===0)return h.normal>0?'Лампа готова! Нажми «Продать готовые» или на стойку сбыта. Деньги поступят в кассу после продажи.':'Собери ещё одну лампу.';return 'Собери и продай партию ламп, чтобы выполнить план прибыли. Если кончится выносливость, нажми «Передохнуть».';}
 return 'В перерыве можно купить оборудование или сходить в спортзал.';
}
function tip(){let m=tutorialMessage();return m?'<div class="tutorial-tip">'+m+'</div>':'';}
function status(){
 let h=s.shift,html='<span class="stat">Касса <b class="cash">'+fmt(s.cash)+'</b></span><span class="stat">Смена <b>'+(s.day+1)+' / '+E.N+'</b></span>';
 if(s.phase==='shift')html+='<span class="stat">Время <b class="'+(h.left<12?'urgent':'')+'">'+time(h.left)+'</b></span>';
 else html+='<span class="stat">Рынок <b>'+(Math.floor(s.day/5)+1)+' / 6</b></span>';
 if(html!==statusKey){$('status').innerHTML=html;statusKey=html;}
}
// Use the same travel timing as the engine, but animate along the visible stairs.
const floorHeights=[2.2,38.1,67.9];
function floorBottom(floor){
 const lo=Math.max(0,Math.min(2,Math.floor(floor))),hi=Math.min(2,lo+1);
 return floorHeights[lo]+(floorHeights[hi]-floorHeights[lo])*(floor-lo);
}
function workerPose(pos,j){
 if(!j)return {position:pos,moving:false,climbing:false,direction:0};
 let a=j.from,b=j.to,t=Math.min(j.elapsed,j.travel);
 if(!j.travel||j.elapsed>=j.travel)return {position:b,moving:false,climbing:false,direction:0};
 const line=(from,to,progress,climbing=false)=>({position:{x:from.x+(to.x-from.x)*progress,floor:from.floor+(to.floor-from.floor)*progress},moving:true,climbing,direction:Math.sign(to.x-from.x)});
 if(a.floor===b.floor)return line(a,b,t/j.travel);
 const first=Math.abs(a.x-12)*.035,last=Math.abs(b.x-12)*.035;
 if(first&&t<first)return line(a,{x:12,floor:a.floor},t/first);
 t-=first;
 const stairTime=Math.abs(a.floor-b.floor)*1.9;
 if(t<stairTime){
  let steps=t/1.9,level=Math.floor(steps),part=steps-level,sign=Math.sign(b.floor-a.floor),base=a.floor+level*sign;
  const mid={x:4.4,floor:base+sign*.5},from={x:12,floor:base},to={x:12,floor:base+sign};
  return part<.5?line(from,mid,part*2,true):line(mid,to,(part-.5)*2,true);
 }
 return line({x:12,floor:b.floor},b,last?Math.min(1,(t-stairTime)/last):1);
}
function world(){
 const h=s.shift,live=s.phase==='shift',c=live?h.c:E.config(s.day,s.mask),pos=live?h.position:{floor:0,x:57};
 $('electronicArt').hidden=!E.has(s.mask,2);$('machineArt').hidden=!E.has(s.mask,1);
 const labels='<span class="floor-tag '+(!E.has(s.mask,2)?'locked':'')+'" style="top:2%">03 · '+(E.has(s.mask,2)?'Электроника':'Закрытое помещение')+'</span><span class="floor-tag '+(!E.has(s.mask,1)?'locked':'')+'" style="top:33.4%">02 · '+(E.has(s.mask,1)?'Корпусной участок':'Закрытое помещение')+'</span><span class="floor-tag" style="top:65%">01 · Мастерская</span>';
 if(labelsKey!==labels){labelsKey=labels;$('floorLabels').innerHTML=labels;}
 let stations=[];
 if(live){
  stations.push(['craft',c.press?'Пресс':'Верстак',c.press?43:57,c.press?42:79]);
  if(c.press)stations.push(['manual','Верстак',57,79]);
  stations.push(['rest','Отдых',32,79]);
  if(c.dim&&c.dimDemand)stations.push(['upgrade','Диммеры',66,15]);
  stations.push(['sell','Сбыт',88,79]);
 }else if(s.phase==='break'){stations.push(['shop','Доска улучшений',70,79]);stations.push(['gym','Спортзал',32,79]);}
 const markup=stations.map(([k,title,x,y])=>'<button class="station '+(h?.job?.k===k?'active':'')+'" data-action="'+k+'" style="left:'+x+'%;top:'+y+'%" '+(live&&!E.available(s,k)?'disabled title="'+E.unavailable(s,k)+'"':'')+'>'+title+'</button>').join('');
 if(stationsKey!==markup){stationsKey=markup;$('stations').innerHTML=markup;}
 let j=live?h.job:null,pose=workerPose(pos,j),p=pose.position,walk=pose.moving;
 if(pose.direction)facing=pose.direction;
 const worker=$('worker'),frameIndex=walk?(pose.climbing?10+Math.floor(j.elapsed*7)%4:2+Math.floor(j.elapsed*8)%5):j&&['craft','manual','upgrade','sell'].includes(j.k)?14+Math.floor(j.elapsed*4)%2:Math.floor(now/100)%40===39?1:0;
 worker.style.left=p.x+'%';worker.style.bottom=floorBottom(p.floor)+'%';
 worker.style.setProperty('--facing',String(facing));worker.style.backgroundPosition=(frameIndex/15*100)+'% 0';
 if(j&&j.k!=='move'){$('workBubble').hidden=false;$('workBubble').style.left=p.x+'%';$('workBubble').style.top=(78-floorBottom(p.floor))+'%';$('workBubble').textContent=walk?'Перехожу к участку':names[j.k]+' · '+Math.ceil(j.duration-j.elapsed)+' с';}else $('workBubble').hidden=true;
 let inv=live?h.normal+':'+h.dim:'0:0';if(inv!==stockKey){
  stockKey=inv;
  const counter=(type,title,n)=>n>0?'<span class="stock-count" title="'+title+': '+n+'" aria-label="'+title+': '+n+'"><img src="'+asset(type)+'" alt=""><b>×'+n+'</b></span>':'';
  $('stockVisual').innerHTML=live?counter('lamp','Обычные лампы',h.normal)+counter('dimmer','Лампы с диммером',h.dim):'';
 }

 let hint=notice||(live?(j?(walk?'Механик перемещается по цеху.':names[j.k]+'. Дождись завершения операции.'):'Нажми на свободное место, чтобы пройти туда, или на участок, чтобы работать.'):s.phase==='break'?'В перерыве можно купить оборудование или потренироваться.':s.phase==='report'?'Смена окончена. Посмотри отчёт и решения.':'Контракт завершён.');
 $('hint').textContent=hint;
 let mk=s.day+':'+s.phase;if(mk!==marketKey){marketKey=mk;$('market').innerHTML='<b>'+c.market+'</b><small>'+c.story+'</small>';$('chapterProgress').innerHTML=Array.from({length:6},(_,i)=>'<span class="'+(i<c.phase?'done':i===c.phase?'current':'')+'" title="'+E.markets[i][0]+'"></span>').join('');}
}
function breakPanel(){
 const m=s.mask|choice,c=E.config(s.day,m),p=E.plan(s.day,m),base=E.plan(s.day,s.mask),tax=c.tax,gym=investmentView==='gym';
 const selected=E.UP.find(u=>u.id===choice),purchased=new Set(E.investments(s).map(u=>u.id));
 let html='<h2>Перед сменой</h2>'+tip()+'<div class="section bulletin">'+c.bulletin+'</div><div class="section">'+row('План прибыли',fmt(p.target),'gold')+row('Налог и расходы',fmt(tax))+row('Выносливость на смену',c.staminaMax+' ед.')+row('Время смены',time(c.seconds))+row('Цель контракта',fmt(GOAL),'green')+row('Выполнено планов',s.met+' / '+E.N)+'</div>';
 html+='<div class="section"><h3>Спрос на сегодня</h3>'+order('lamp','Обычная лампа','Цена '+c.price+' · себестоимость '+c.baseCost,c.normalDemand)+(c.dimDemand?'<hr style="border:0;border-top:1px solid #34465d;margin:9px 0">'+order('dimmer','Лампа с диммером','Цена '+c.dimPrice+(c.dim?' · себестоимость '+(c.baseCost+c.dimCost):' · нужен участок'),c.dimDemand):'')+'</div>';
 html+='<div class="break-options"><button class="buttonwide" data-action="shop" aria-expanded="'+(investmentView==='shop')+'">Доска улучшений</button><button class="buttonwide" data-action="gym" aria-expanded="'+gym+'">Спортзал</button></div>';
 if(investmentView){
 if(gym)html+='<p class="note">В начале каждой смены запас выносливости полный.</p>';
 html+='<p class="note">Можно отменить покупки перед этой сменой. Штраф за каждую отмену 3 мон.</p>';
 html+='<div id="investmentOptions" class="shop">';
 if(!gym)html+='<div class="item '+(choice===0?'selected':'')+'" data-buy="0" tabindex="0" role="button"><b>Оставить деньги в кассе</b><p>Можно накопить на следующий этаж.</p></div>';
 for(let u of E.UP.filter(u=>Boolean(u.stamina)===gym)){
  const owned=E.has(s.mask,u.id),open=(s.mask&u.need)===u.need,aff=s.cash>=u.price+20,ok=!owned&&open&&aff;
  const up=E.plan(s.day,s.mask|u.id),delta=up.profit-base.profit,tc=E.config(s.day,s.mask|u.id).tax-E.config(s.day,s.mask).tax;
  const pending=purchased.has(u.id),blocker=pending?E.refundBlocker(s,u.id):null;
  const state=owned?(gym?'Пройдено':'Установлено'):!open?'Требуется «'+upName(u.need)+'»':!aff?'Нужно ещё '+fmt(u.price+20-s.cash)+' мон. с учётом резерва':'Доступно';
  const refund=pending?'<button class="item-refund" data-action="undo-purchase" data-upgrade="'+u.id+'"'+(blocker?' disabled':'')+'>'+(gym?'Отменить тренировку':'Отменить покупку')+'</button>'+(blocker?'<small class="refund-blocker">Сначала отмени «'+blocker.name+'»</small>':''):'';
  html+='<div class="item '+(choice===u.id?'selected ':'')+(!ok&&!pending?'unavailable':'')+'" '+(ok?'data-buy="'+u.id+'" tabindex="0" role="button"':'')+'><div class="row"><img src="'+asset(u.art)+'" alt=""><div class="details"><b>'+u.name+'</b><div class="row"><small>Цена покупки</small><b class="gold">'+fmt(u.price)+' мон.</b></div></div></div><p>'+u.desc+'</p><div><small>Цена продажи '+fmt(u.price-E.REFUND_FEE)+' мон. · штраф '+fmt(E.REFUND_FEE)+' мон.</small></div>'+(!owned&&open?'<small>Прибыль по прогнозу: '+fmt(up.profit)+' <b class="'+(delta-tc>=0?'green':'red')+'">('+sign(delta-tc)+' с учётом расходов)</b></small>':'')+'<div><small class="'+(owned?'owned':'muted')+'">'+state+'</small></div>'+refund+'</div>';
 }
 html+='</div>';
 }
 if(selected)html+='<div class="section" style="margin-top:10px">'+row('Выбрано',selected.name)+row('Останется в кассе',fmt(s.cash-selected.price),'gold')+'</div>';
 html+='<div class="sticky-bottom">'+(selected?'<button class="primary buttonwide" data-action="purchase">'+(gym?'Тренироваться за ':'Купить за ')+fmt(selected.price)+' мон.</button>':'<button class="primary buttonwide" data-action="start">Начать смену</button>')+'</div>';return html;
}
function shiftPanel(){
 let h=s.shift,c=h.c,p=E.profit(h),j=h.job,live=j?Math.min(100,j.elapsed/j.duration*100):0;
 let html='<h2>Рабочая смена</h2>'+tip()+'<div class="section bulletin">'+c.bulletin+'</div><div class="section">'+row('Прибыль / план',fmt(p)+' / '+fmt(h.plan.target),p>=h.plan.target?'green':p<0?'red':'gold')+meter(p,h.plan.target,p<0?'danger':'')+row('Выручка',fmt(h.revenue))+row('Расходы смены',fmt(h.spent))+'</div>';
 html+='<div class="section resource-panel">'+resourceMeter('Детали',h.parts,c.parts,'parts-bar')+resourceMeter('Электроэнергия',h.energy,c.energy,'goldbar',electricityControl(h))+resourceMeter('Выносливость',h.stamina,c.staminaMax,'stamina-bar')+row('Готовые на складе',h.normal+' обыч. / '+h.dim+' дим.')+'</div>';
 html+='<div class="actions">'+act('craft',c.press?'Собрать на прессе':'Собрать вручную',recipeText('craft'),c.press?'press':'lamp')+(c.press?act('manual','Собрать вручную',recipeText('manual'),'lamp'):'')+(c.dimDemand?act('upgrade','Установить диммер',c.dim?recipeText('upgrade'):'Нужен этаж электроники','dimmer'):'')+act('sell','Продать готовые','Все доступные заказы · '+c.sellTime+' с · '+c.sellStamina+' вын.','lamp')+act('rest','Передохнуть','+'+c.restGain+' выносливости · '+c.restTime+' с + путь до места отдыха','gym')+'</div>';
 html+='<div class="section" id="jobBox" '+(!j?'hidden':'')+'>'+row(j?names[j.k]:'Работа','<span id="jobPercent">'+Math.round(live)+'%</span>')+'<div class="meter goldbar"><i id="jobMeter" style="width:'+live+'%"></i></div></div>';
 html+='<div class="section"><h3>Спрос покупателей</h3><p class="note">Выполнение смены зависит от прибыли. Здесь видно, сколько ламп ещё готовы купить.</p>'+order('lamp','Обычная','Цена '+c.price+' · осталось '+Math.max(0,c.normalDemand-h.soldN),h.soldN+' / '+c.normalDemand)+(c.dimDemand?'<hr style="border:0;border-top:1px solid #34465d;margin:9px 0">'+order('dimmer','С диммером','Цена '+c.dimPrice+(c.dim?' · осталось '+(c.dimDemand-h.soldD):' · участок закрыт'),h.soldD+' / '+c.dimDemand):'')+'</div>';
 html+='<button class="buttonwide" data-action="finish">Завершить смену</button>';return html;
}
function investNode(a){let diff=a.best-a.chosen;return '<div class="node '+(diff>0?'warn':'')+'"><b>'+upName(a.id)+'</b>'+(diff>0?'<div class="branch">В этой точке выгоднее: '+upName(a.bestId)+'. Потенциальный итог контракта выше на '+fmt(diff)+' мон. при лучшем дальнейшем выпуске.</div>':'<div class="note">Решение не уступает другим доступным вариантам в расчёте.</div>')+'</div>';}
function tree(r){
 let h='<div class="tree">'+E.investments(r).map(investNode).join('');
 if(!r.events.length)h+='<div class="node warn">Ни одной производственной операции.</div>';
 for(let e of r.events){let diff=e.alt?e.alt.best-e.alt.chosen:0;
 h+='<div class="node '+(diff>0?'warn':'')+'"><time>'+time(e.time)+'</time>'+e.label+(e.delta?' <b class="'+(e.delta>0?'green':'gold')+'">'+sign(e.delta)+'</b>':'')+(diff>=2?'<div class="branch">В тот момент выгоднее могла быть операция «'+names[e.alt.bestK]+'». Оценка доступной прибыли выше на '+fmt(diff)+' мон.</div>':'')+'</div>';}
 if(r.interrupted)h+='<div class="node warn">Незавершённое действие отменено.</div>';
 if(r.unsold)h+='<div class="node warn">Осталось '+r.unsold+' непроданных ламп. Их стоимость не вернулась в кассу.</div>';
 let missed=Math.max(0,r.plan.profit-r.profit);h+='<div class="node"><b>Итог смены: '+sign(r.profit)+'</b>'+(missed>0?'<div class="branch">Расчётный потенциал: '+r.plan.x+' обычных и '+r.plan.y+' с диммером; прибыль '+fmt(r.plan.profit)+'. Разница '+fmt(missed)+'.</div>':'')+'</div></div>';return h;
}
function reportPanel(){
 let r=s.history.at(-1),met=r.profit>=r.target;
 let h='<h2>Итоги смены</h2>'+tip()+'<div class="section"><b class="'+(met?'green':'red')+'">'+(met?'План выполнен':'План не выполнен')+'</b>'+meter(r.profit,r.target)+row('Прибыль / план',fmt(r.profit)+' / '+fmt(r.target))+'</div><div class="section report-list"><div><span>Продано обычных</span><b>'+r.soldN+'</b></div><div><span>Продано с диммером</span><b>'+r.soldD+'</b></div><div><span>Прибыль от продаж</span><b class="'+(r.profit>=0?'green':'red')+'">'+sign(r.profit)+'</b></div><div><span>'+(r.bonus>=0?'Премия':'Штраф')+'</span><b class="'+(r.bonus>=0?'green':'red')+'">'+sign(r.bonus)+'</b></div><div><span>Налог и обслуживание</span><b class="red">-'+fmt(r.tax)+'</b></div><div><span>Касса</span><b class="gold total">'+fmt(r.cash)+'</b></div></div>';
 if(met)h+='<button class="primary buttonwide" data-action="next">'+(s.cash<0||s.day===E.N-1?'Итог контракта':'Перерыв между сменами')+'</button>';
 else h+='<p class="note">Выполни план этой смены, чтобы перейти к следующей.</p>';
 if(E.canReplay(s))h+=replayButton(!met);
 h+='<button class="buttonwide" data-action="tree">'+(viewTree?'Скрыть дерево решений':'Дерево решений')+'</button>';
 if(viewTree)h+='<p class="note">Прогноз сравнивает выпуск партиями. В расчёт входят переходы, отдых и покупка электричества.</p>'+tree(r);
 return h;
}
function endPanel(){let win=s.cash>=GOAL&&s.met>=NEED&&s.day===E.N-1;
 return '<h2 class="end-title">'+(win?'Международная сеть':s.cash<0?'Банкротство':'Контракт завершён')+'</h2><div class="section">'+row('Итоговая касса',fmt(s.cash)+' / '+fmt(GOAL),s.cash>=GOAL?'green':'red')+row('Успешные смены',s.met+' / '+E.N,s.met>=NEED?'green':'red')+row('Продано ламп',s.totalSold)+row('Улучшения',E.UP.filter(u=>E.has(s.mask,u.id)).length+' / '+E.UP.length)+'</div><p class="note">'+(win?'Ты выполнил контракт и превратил маленький цех в международного поставщика.':'Для победы нужно завершить кампанию и накопить '+fmt(GOAL)+' монет.')+'</p><button class="buttonwide" data-action="history">Весь путь компании</button>'+(E.canReplay(s)?replayButton():'')+'<button class="primary buttonwide" data-action="home">Главное меню</button>';
}
function render(force=false){
 if(!s||shown!=='game')return;status();world();
 if(s.phase==='shift'){let signature=E.workActions.map(k=>E.unavailable(s,k)).join('|');if(signature!==actionKey){force=true;actionKey=signature;}}
 if(s.phase==='shift'&&!force){let j=s.shift.job;if(j&&$('jobMeter')){let pct=Math.min(100,j.elapsed/j.duration*100);$('jobMeter').style.width=pct+'%';$('jobPercent').textContent=Math.round(pct)+'%';}return;}
 let html=s.phase==='break'?breakPanel():s.phase==='shift'?shiftPanel():s.phase==='report'?reportPanel():endPanel();
 if(html!==lastPanel||force){let old=$('panel').scrollTop;$('panel').innerHTML=html;$('panel').scrollTop=old;lastPanel=html;}
}
function notify(msg){notice=msg;setTimeout(()=>{if(notice===msg)notice='';},2200);}
function action(k,upgrade){
 if(!s||shown!=='game'||paused)return;
 if((k==='gym'||k==='shop')&&s.phase==='break'){
  investmentView=investmentView===k?'':k;choice=0;render(true);
  if(investmentView)$('investmentOptions')?.scrollIntoView?.({block:'nearest'});
  return;
 }
 if(k==='purchase'&&s.phase==='break'&&choice){if(E.purchase(s,choice)){notice=investmentView==='gym'?'Тренировка завершена. Максимум выносливости вырос.':'Оборудование установлено.';choice=0;save();render(true);}return;}
 if(k==='undo-purchase'){confirmUndoPurchase(upgrade);return;}
 if(k==='replay'){confirmReplay();return;}
 if(k==='start'&&s.phase==='break'){if(E.start(s,0)){choice=0;investmentView='';notice='';save();$('panel').scrollTop=0;render(true);}return;}
 if(E.workActions.includes(k)){if(s.phase!=='shift')return;if(E.begin(s,k)){save();render(true);}else notify(E.unavailable(s,k)||'Действие недоступно.');return;}
 if(k==='finish'&&s.phase==='shift'){let p=E.profit(s.shift);dialog('<h2>Закончить работу?</h2><p>Прибыль сейчас: '+fmt(p)+' из '+fmt(s.shift.plan.target)+'. Непроданные лампы не принесут денег. Незавершённая операция будет отменена.</p><div class="actions"><button data-dialog="cancel">Вернуться</button><button class="primary" data-dialog="finish">Завершить</button></div>');return;}
 if(k==='tree'){viewTree=!viewTree;render(true);return;}
 if(k==='next'){if(E.next(s)){choice=0;viewTree=false;investmentView=s.day===1?'shop':'';save();$('panel').scrollTop=0;render(true);}return;}
 if(k==='home'){openHome();return;}
 if(k==='history'){dialog('<h2>Путь компании</h2>'+s.history.map(r=>'<details><summary>Смена '+(r.day+1)+' · касса '+fmt(r.cash)+'</summary>'+tree(r)+'</details>').join('')+'<button class="buttonwide" data-dialog="cancel">Закрыть</button>');}
}
$('newBtn').onclick=()=>confirmNew(false);$('tutorialBtn').onclick=()=>confirmNew(true);
$('continueBtn').onclick=()=>{let o=load();if(!o)return;s=o.s;tutorial=o.tutorial;choice=0;viewTree=false;investmentView='';notice='';showGame();};
$('menuBtn').onclick=showPause;
$('dialog').addEventListener('click',e=>{
 const button=e.target.closest('[data-dialog]'),k=button?.dataset.dialog;
 if(k==='cancel')closeDialog();
 if(k==='new'||k==='tutorial'){closeDialog();newGame(k==='tutorial');}
 if(k==='home'){save();openHome();}
 if(k==='finish'){closeDialog();E.finish(s);viewTree=true;save();$('panel').scrollTop=0;render(true);}
 if(k==='pause')showPause();
 if(k==='ask-replay')confirmReplay(true);
 if(k==='undo-purchase'){
  const id=Number(button.dataset.upgrade);
  if(E.undoPurchase(s,id)){
   const u=E.UP.find(item=>item.id===id);
   closeDialog();
   choice=0;
   notice='Возвращено '+fmt(u.price-E.REFUND_FEE)+' мон. Штраф '+fmt(E.REFUND_FEE)+' мон.';
   save();render(true);
  }
 }
 if(k==='replay'){
  if(E.replay(s)){
   closeDialog();
   choice=0;viewTree=false;facing=1;
   investmentView='shop';notice='';
   save();$('panel').scrollTop=0;render(true);
  }
 }
});
document.addEventListener('click',e=>{let t=e.target.closest('[data-action]');if(t&&!t.disabled){action(t.dataset.action,Number(t.dataset.upgrade));return;}let b=e.target.closest('[data-buy]');if(b&&!paused&&s?.phase==='break'){choice=Number(b.dataset.buy);render(true);}});
$('scene').addEventListener('click',e=>{if(e.target.closest('button')||paused||s?.phase!=='shift'||s.shift.job)return;let z=$('scene').getBoundingClientRect(),x=Math.max(8,Math.min(94,(e.clientX-z.left)/z.width*100)),y=(e.clientY-z.top)/z.height;let f=y<.313?2:y<.629?1:0;if(f===2&&!E.has(s.mask,2)||f===1&&!E.has(s.mask,1)){notify('Сначала открой этот этаж.');return;}if(E.move(s,{x,floor:f}))render(true);});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){if(!$('overlay').hidden)closeDialog();else if(shown==='game')$('menuBtn').click();return;}
 if(e.key==='Enter'&&e.target.dataset?.buy!==undefined)e.target.click();
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(shown==='game'&&s.phase==='shift'&&$('overlay').hidden)$('menuBtn').click();}});
function frame(t){now=t;let dt=Math.min(.25,(t-last)/1000);last=t;if(!paused&&shown==='game'&&s?.phase==='shift'){let res=E.tick(s,dt);if(res?.ended){viewTree=true;save();$('panel').scrollTop=0;render(true);}else if(res?.completed){const {k,label,delta}=res.completed;if(k!=='move')notify(label+(delta?' · '+sign(delta)+' мон.':''));else notice='';save();render(true);}else render();if(t-saveAt>1000){saveAt=t;save();}}else if(!paused&&shown==='game'&&s)world();requestAnimationFrame(frame);}
openHome();requestAnimationFrame(frame);
})();
