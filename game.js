(function(){
'use strict';
const E=Engine,$=id=>document.getElementById(id),KEY='svetovoy-v3-save',GOAL=2850,NEED=21;
let s=null,shown='home',choice=0,tutorial=false,paused=false,last=performance.now(),now=0,saveAt=0,shopOpen=false,viewTree=false,marketKey='',statusKey='',stockKey='',lastPanel='',notice='',labelsKey='',stationsKey='';
const names={craft:'Сборка',upgrade:'Установка диммера',sell:'Продажа',move:'Ходьба'};
const fmt=n=>Number.isFinite(n)?Math.round(n).toLocaleString('ru-RU'):'нет';
const sign=n=>(n>0?'+':'')+fmt(n);
const time=n=>{let a=Math.max(0,Math.ceil(n));return String(Math.floor(a/60)).padStart(2,'0')+':'+String(a%60).padStart(2,'0')};
const asset=n=>'assets/'+n+'.webp';
const upName=id=>E.UP.find(u=>u.id===id)?.name||'Сохранить деньги';
function load(){try{const o=JSON.parse(localStorage.getItem(KEY));return o&&o.s&&o.s.day>=0&&o.s.day<E.N?o:null;}catch{return null;}}
function save(){try{if(s)localStorage.setItem(KEY,JSON.stringify({s,tutorial}));}catch{}}
function clearSave(){try{localStorage.removeItem(KEY);}catch{}}
function openHome(){paused=true;shown='home';$('home').hidden=false;$('game').hidden=true;$('menuBtn').hidden=true;$('status').innerHTML='';$('continueBtn').hidden=!load();closeDialog();}
function showGame(){shown='game';paused=false;$('home').hidden=true;$('game').hidden=false;$('menuBtn').hidden=false;last=performance.now();lastPanel='';marketKey='';statusKey='';render(true);}
function newGame(t){s=E.fresh();tutorial=t;choice=0;shopOpen=false;viewTree=false;notice='';save();showGame();}
function confirmNew(t){if(load()){dialog('<h2>Начать сначала?</h2><p>Текущее прохождение будет заменено.</p><div class="actions"><button data-dialog="cancel">Отмена</button><button class="primary" data-dialog="'+(t?'tutorial':'new')+'">Начать</button></div>');}else newGame(t);}
function dialog(html){paused=true;$('overlay').hidden=false;$('dialog').innerHTML=html;}
function closeDialog(){$('overlay').hidden=true;paused=shown==='home';last=performance.now();}
function meter(v,max,cl=''){return '<div class="meter '+cl+'"><i style="width:'+Math.max(0,Math.min(100,max?v/max*100:0))+'%"></i></div>';}
function row(label,value,cl=''){return '<div class="row"><span>'+label+'</span><b class="'+cl+'">'+value+'</b></div>';}
function order(type,title,sub,count){return '<div class="order"><img src="'+asset(type)+'" alt=""><div class="details"><b>'+title+'</b><small>'+sub+'</small></div><strong>'+count+'</strong></div>';}
function act(k,title,sub,art,i,disabled){return '<button class="action '+(k==='sell'?'primary':'')+'" data-action="'+k+'" '+(disabled?'disabled':'')+'><img src="'+asset(art)+'" alt=""><span class="details"><b>'+title+'</b><small>'+sub+'</small></span><span class="key">'+i+'</span></button>';}
function tutorialMessage(){
 if(!tutorial||s.day!==0)return '';
 if(s.phase==='break')return 'Твоя первая смена. Начни работу, затем нажми на верстак. Лампу можно продать на стойке справа.';
 if(s.phase==='shift'){let h=s.shift;if(h.events.length===0)return 'Нажми «Собрать лампу» или на верстак в цеху. Рабочий подойдёт к нему и соберёт лампу.';if(h.soldN===0)return h.normal>0?'Лампа готова! Нажми «Продать готовые» или на стойку сбыта. Только после продажи деньги поступят в кассу.':'Собери ещё одну лампу.';return 'Отлично! Теперь собери партию и продай её. Следи за деталями, энергией и спросом. Чтобы выполнить смену, набери указанную прибыль.';}
 return 'В отчёте видно, что ты сделал. В перерыве можно купить оборудование и расширить цех.';
}
function tip(){let m=tutorialMessage();return m?'<div class="tutorial-tip">'+m+'</div>':'';}
function status(){
 let h=s.shift,html='<span class="stat">Касса <b class="cash">'+fmt(s.cash)+'</b></span><span class="stat">Смена <b>'+(s.day+1)+' / '+E.N+'</b></span>';
 if(s.phase==='shift')html+='<span class="stat">Время <b class="'+(h.left<12?'urgent':'')+'">'+time(h.left)+'</b></span>';
 else html+='<span class="stat">Рынок <b>'+(Math.floor(s.day/5)+1)+' / 6</b></span>';
 if(html!==statusKey){$('status').innerHTML=html;statusKey=html;}
}
function world(){
 const h=s.shift,c=E.config(s.day,s.mask),live=s.phase==='shift',pos=live?h.position:{floor:0,x:57};
 $('electronicArt').hidden=!E.has(s.mask,2);$('machineArt').hidden=!E.has(s.mask,1);
 const labels='<span class="floor-tag '+(!E.has(s.mask,2)?'locked':'')+'" style="top:2%">03 · '+(E.has(s.mask,2)?'Электроника':'Закрытое помещение')+'</span><span class="floor-tag '+(!E.has(s.mask,1)?'locked':'')+'" style="top:33.4%">02 · '+(E.has(s.mask,1)?'Корпусной участок':'Закрытое помещение')+'</span><span class="floor-tag" style="top:65%">01 · Мастерская</span>';
 if(labelsKey!==labels){labelsKey=labels;$('floorLabels').innerHTML=labels;}
 let stations=[];
 if(live){
  stations.push(['craft',E.has(s.mask,1)?'Пресс':'Верстак',E.has(s.mask,1)?43:57,E.has(s.mask,1)?46:79]);
  if(c.dim)stations.push(['upgrade','Диммеры',66,15]);
  stations.push(['sell','Сбыт',88,79]);
 }else if(s.phase==='break')stations.push(['shop','Доска улучшений',70,79]);
 const markup=stations.map(([k,title,x,y])=>'<button class="station '+(h?.job?.k===k?'active':'')+'" data-action="'+k+'" style="left:'+x+'%;top:'+y+'%" '+(live&&!E.available(s,k)?'disabled':'')+'>'+title+'</button>').join('');
 if(stationsKey!==markup){stationsKey=markup;$('stations').innerHTML=markup;}
 let p={...pos},j=live?h.job:null,walk=false;
 if(j){let a=j.from,b=j.to,k=Math.min(1,j.travel?j.elapsed/j.travel:1);walk=k<1;
   if(a.floor!==b.floor){if(k<.33){p.x=a.x+(12-a.x)*k/.33;p.floor=a.floor;}else if(k<.67){p.x=12;p.floor=a.floor+(b.floor-a.floor)*(k-.33)/.34;}else{p.floor=b.floor;p.x=12+(b.x-12)*(k-.67)/.33;}}
   else {p.x=a.x+(b.x-a.x)*k;p.floor=a.floor;}
 }
 $('worker').style.left=p.x+'%';$('worker').style.bottom=(2.2+p.floor*33.1)+'%';$('worker').classList.toggle('walking',walk);
 if(j&&j.k!=='move'){$('workBubble').hidden=false;$('workBubble').style.left=p.x+'%';$('workBubble').style.top=(78-p.floor*33.1)+'%';$('workBubble').textContent=walk?'Иду к участку':names[j.k]+' · '+Math.ceil(j.duration-j.elapsed)+' с';}else $('workBubble').hidden=true;
 let inv=live?h.normal+':'+h.dim:'0:0';if(inv!==stockKey){stockKey=inv;$('stockVisual').innerHTML=live?Array.from({length:Math.min(4,h.normal)},()=>'<img src="'+asset('lamp')+'" alt="">').concat(Array.from({length:Math.min(4-Math.min(4,h.normal),h.dim)},()=>'<img src="'+asset('dimmer')+'" alt="">')).join(''):'';}
 let hint=notice||(live?(j?(walk?'Рабочий перемещается по цеху.':names[j.k]+'. Дождись завершения операции.'):'Выбери участок или действие справа.'):s.phase==='break'?'Цех закрыт. Купи оборудование или начни смену.':s.phase==='report'?'Смена окончена. Посмотри отчёт и решения.':'Контракт завершён.');
 $('hint').textContent=hint;
 let mk=s.day+':'+s.phase;if(mk!==marketKey){marketKey=mk;$('market').innerHTML='<b>'+c.market+'</b><small>'+c.story+'</small>';$('chapterProgress').innerHTML=Array.from({length:6},(_,i)=>'<span class="'+(i<c.phase?'done':i===c.phase?'current':'')+'" title="'+E.markets[i][0]+'"></span>').join('');}
}
function breakPanel(){
 const m=s.mask|choice,c=E.config(s.day,m),p=E.plan(s.day,m),base=E.plan(s.day,s.mask),tax=c.tax;
 let html='<h2>Перед сменой</h2>'+tip()+'<div class="section bulletin">'+c.bulletin+'</div><div class="section">'+row('План прибыли',fmt(p.target),'gold')+row('Налог и расходы',fmt(tax))+row('Время смены','1 мин 05 с')+row('Цель контракта',fmt(GOAL),'green')+row('Выполнено планов',s.met+' / '+NEED)+'</div>';
 html+='<div class="section"><h3>Заказы на сегодня</h3>'+order('lamp','Обычная лампа','Цена '+c.price+' · себестоимость '+c.baseCost,c.normalDemand)+(c.dimDemand?'<hr style="border:0;border-top:1px solid #34465d;margin:9px 0">'+order('dimmer','Лампа с диммером','Цена '+c.dimPrice+(c.dim?' · себестоимость '+(c.baseCost+c.dimCost):' · нужен участок'),c.dimDemand):'')+'</div>';
 html+='<button class="buttonwide" data-action="shop">'+(shopOpen?'Скрыть улучшения':'Доска улучшений')+'</button>';
 if(shopOpen){
 if(s.investment)html+='<p class="note">В этом перерыве оборудование уже приобретено. Следующая закупка после смены.</p>';
 html+='<div class="shop"><div class="item '+(choice===0?'selected':'')+'" '+(!s.investment?'data-buy="0" tabindex="0" role="button"':'')+'><b>Оставить деньги в кассе</b><p>Без расходов на закупку. Можно накопить на следующий этаж.</p></div>';
 for(let u of E.UP){let owned=E.has(s.mask,u.id),open=(s.mask&u.need)===u.need,aff=s.cash>=u.price+20,ok=!s.investment&&!owned&&open&&aff,up=E.plan(s.day,s.mask|u.id),delta=up.profit-base.profit,tc=E.config(s.day,s.mask|u.id).tax-E.config(s.day,s.mask).tax;
 html+='<div class="item '+(choice===u.id?'selected ':'')+(!ok?'unavailable':'')+'" '+(ok?'data-buy="'+u.id+'" tabindex="0" role="button"':'')+'><div class="row"><img src="'+asset(u.art)+'" alt=""><div class="details"><b>'+u.name+'</b><div class="row"><small>Цена</small><b class="gold">'+fmt(u.price)+'</b></div></div></div><p>'+u.desc+'</p>'+(!owned&&open?'<small>Прибыль: было '+fmt(base.profit)+', станет '+fmt(up.profit)+' <b class="'+(delta-tc>=0?'green':'red')+'">('+sign(delta-tc)+' с учётом расходов)</b></small>':'')+'<div><small class="'+(owned?'owned':'muted')+'">'+(owned?'Установлено':!open?'Сначала: '+upName(u.need):!aff?'Нужно ещё '+fmt(u.price+20-s.cash)+' (резерв 20)':'Доступно')+'</small></div></div>';}
 html+='</div>';
 }
 if(choice)html+='<div class="section" style="margin-top:10px">'+row('Выбрано',upName(choice))+row('После покупки',fmt(s.cash-E.UP.find(u=>u.id===choice).price),'gold')+'</div>';
 html+='<div class="sticky-bottom">'+(choice?'<button class="primary buttonwide" data-action="purchase">Купить за '+fmt(E.UP.find(u=>u.id===choice).price)+'</button>':'<button class="primary buttonwide" data-action="start">Начать смену</button>')+'</div>';return html;
}
function shiftPanel(){
 let h=s.shift,c=h.c,p=E.profit(h),left=h.left,j=h.job,live=j?Math.min(100,j.elapsed/j.duration*100):0;
 let html='<h2>Рабочая смена</h2>'+tip()+'<div class="section bulletin">'+c.bulletin+'</div><div class="section">'+row('Прибыль / план',fmt(p)+' / '+fmt(h.plan.target),p>=h.plan.target?'green':p<0?'red':'gold')+meter(p,h.plan.target,p<0?'danger':'')+row('Выручка',fmt(h.revenue))+row('Материалы',fmt(h.spent))+'</div>';
 html+='<div class="actions">'+act('craft','Собрать лампу',c.baseTime.toFixed(1).replace('.',',')+' с · '+c.baseCost+' мон. / '+c.baseEnergy+' эн.','lamp','1',!E.available(s,'craft'))+act('upgrade','Установить диммер',c.dim?'3,5 с · 3 мон. / 2 эн.':'Нужен этаж электроники','dimmer','2',!E.available(s,'upgrade'))+act('sell','Продать готовые','Все доступные заказы · '+c.sellTime+' с','lamp','3',!E.available(s,'sell'))+'</div>';
 html+='<div class="section" id="jobBox" '+(!j?'hidden':'')+'>'+row(j?names[j.k]:'Работа','<span id="jobPercent">'+Math.round(live)+'%</span>')+'<div class="meter goldbar"><i id="jobMeter" style="width:'+live+'%"></i></div></div>';
 html+='<div class="section"><h3>Заказы покупателей</h3>'+order('lamp','Обычная','Цена '+c.price+' · осталось '+Math.max(0,c.normalDemand-h.soldN),h.soldN+' / '+c.normalDemand)+(c.dimDemand?'<hr style="border:0;border-top:1px solid #34465d;margin:9px 0">'+order('dimmer','С диммером','Цена '+c.dimPrice+(c.dim?' · осталось '+(c.dimDemand-h.soldD):' · участок закрыт'),h.soldD+' / '+c.dimDemand):'')+'</div>';
 html+='<div class="section">'+row('Детали',h.parts+' / '+c.parts)+meter(h.parts,c.parts)+row('Энергия',h.energy+' / '+c.energy)+meter(h.energy,c.energy,'goldbar')+row('Готовые на складе',h.normal+' обыч. / '+h.dim+' дим.')+'</div>';
 html+='<button class="buttonwide" data-action="finish">Завершить смену</button>';return html;
}
function investNode(r){let a=r.investment;if(!a)return '';let diff=a.best-a.chosen;return '<div class="node '+(diff>0?'warn':'')+'"><b>'+upName(a.id)+'</b>'+(diff>0?'<div class="branch">В этой точке выгоднее: '+upName(a.bestId)+'. Потенциальный итог контракта выше на '+fmt(diff)+' мон. при лучшем дальнейшем выпуске.</div>':'<div class="note">Решение не уступает другим доступным вариантам в расчёте.</div>')+'</div>';}
function tree(r){
 let h='<div class="tree">'+investNode(r);
 if(!r.events.length)h+='<div class="node warn">Ни одной производственной операции.</div>';
 for(let e of r.events){let diff=e.alt?e.alt.best-e.alt.chosen:0;
 h+='<div class="node '+(diff>0?'warn':'')+'"><time>'+time(e.time)+'</time>'+e.label+' <b class="'+(e.delta>=0?'green':'gold')+'">'+sign(e.delta)+'</b>'+(diff>=2?'<div class="branch">В тот момент выгоднее могла быть операция «'+names[e.alt.bestK]+'». Оценка доступной прибыли выше на '+fmt(diff)+' мон.</div>':'')+'</div>';}
 if(r.interrupted)h+='<div class="node warn">Незавершённое действие отменено.</div>';
 if(r.unsold)h+='<div class="node warn">Осталось '+r.unsold+' непроданных ламп. Их стоимость не вернулась в кассу.</div>';
 let missed=Math.max(0,r.plan.profit-r.profit);h+='<div class="node"><b>Итог смены: '+sign(r.profit)+'</b>'+(missed>0?'<div class="branch">Расчётный потенциал: '+r.plan.x+' обычных и '+r.plan.y+' с диммером; прибыль '+fmt(r.plan.profit)+'. Разница '+fmt(missed)+'.</div>':'')+'</div></div>';return h;
}
function reportPanel(){
 let r=s.history.at(-1),met=r.profit>=r.target;
 let h='<h2>Итоги смены</h2>'+tip()+'<div class="section"><b class="'+(met?'green':'red')+'">'+(met?'План выполнен':'План не выполнен')+'</b>'+meter(r.profit,r.target)+row('Прибыль / план',fmt(r.profit)+' / '+fmt(r.target))+'</div><div class="section report-list"><div><span>Продано обычных</span><b>'+r.soldN+'</b></div><div><span>Продано с диммером</span><b>'+r.soldD+'</b></div><div><span>Прибыль от продаж</span><b class="'+(r.profit>=0?'green':'red')+'">'+sign(r.profit)+'</b></div><div><span>'+(r.bonus>=0?'Премия':'Штраф')+'</span><b class="'+(r.bonus>=0?'green':'red')+'">'+sign(r.bonus)+'</b></div><div><span>Налог и обслуживание</span><b class="red">-'+fmt(r.tax)+'</b></div><div><span>Касса</span><b class="gold total">'+fmt(r.cash)+'</b></div></div>';
 h+='<button class="primary buttonwide" data-action="next">'+(s.cash<0||s.day===E.N-1?'Итог контракта':'Перерыв между сменами')+'</button>';
 h+='<button class="buttonwide" data-action="tree">'+(viewTree?'Скрыть дерево решений':'Дерево решений')+'</button>';
 if(viewTree)h+='<p class="note">Фактическая ветка и оценка альтернатив. Прогноз учитывает доступные ресурсы, но не все перемещения рабочего.</p>'+tree(r);
 return h;
}
function endPanel(){let win=s.cash>=GOAL&&s.met>=NEED&&s.day===E.N-1;
 return '<h2 class="end-title">'+(win?'Международная сеть':s.cash<0?'Банкротство':'Контракт завершён')+'</h2><div class="section">'+row('Итоговая касса',fmt(s.cash)+' / '+fmt(GOAL),s.cash>=GOAL?'green':'red')+row('Успешные смены',s.met+' / '+NEED,s.met>=NEED?'green':'red')+row('Продано ламп',s.totalSold)+row('Оборудование',E.UP.filter(u=>E.has(s.mask,u.id)).length+' / '+E.UP.length)+'</div><p class="note">'+(win?'Ты выполнил контракт и превратил маленький цех в международного поставщика.':'Для победы нужно завершить все смены, накопить '+fmt(GOAL)+' монет и выполнить минимум '+NEED+' планов.')+'</p><button class="buttonwide" data-action="history">Весь путь компании</button><button class="primary buttonwide" data-action="home">Главное меню</button>';
}
function render(force=false){
 if(!s||shown!=='game')return;status();world();
 if(s.phase==='shift'&&!force){let j=s.shift.job;if(j&&$('jobMeter')){let pct=Math.min(100,j.elapsed/j.duration*100);$('jobMeter').style.width=pct+'%';$('jobPercent').textContent=Math.round(pct)+'%';}return;}
 let html=s.phase==='break'?breakPanel():s.phase==='shift'?shiftPanel():s.phase==='report'?reportPanel():endPanel();
 if(html!==lastPanel||force){let old=$('panel').scrollTop;$('panel').innerHTML=html;$('panel').scrollTop=old;lastPanel=html;}
}
function notify(msg){notice=msg;setTimeout(()=>{if(notice===msg)notice='';},2200);}
function action(k){
 if(!s||shown!=='game'||paused)return;
 if(k==='shop'&&s.phase==='break'){shopOpen=!shopOpen;render(true);return;}
 if(k==='purchase'&&s.phase==='break'&&choice){if(E.purchase(s,choice)){choice=0;notice='Оборудование установлено.';save();render(true);}return;}
 if(k==='start'&&s.phase==='break'){if(E.start(s,0)){choice=0;shopOpen=false;notice='';save();$('panel').scrollTop=0;render(true);}return;}
 if(['craft','upgrade','sell'].includes(k)){if(s.phase!=='shift')return;if(E.begin(s,k)){save();render(true);}else notify(s.shift.job?'Дождись окончания операции.':'Не хватает времени, материалов или заказов.');return;}
 if(k==='finish'&&s.phase==='shift'){let p=E.profit(s.shift);dialog('<h2>Закончить работу?</h2><p>Прибыль сейчас: '+fmt(p)+' из '+fmt(s.shift.plan.target)+'. Непроданные лампы не принесут денег. Незавершённая операция будет отменена.</p><div class="actions"><button data-dialog="cancel">Вернуться</button><button class="primary" data-dialog="finish">Завершить</button></div>');return;}
 if(k==='tree'){viewTree=!viewTree;render(true);return;}
 if(k==='next'){E.next(s);choice=0;viewTree=false;shopOpen=s.day===1;save();$('panel').scrollTop=0;render(true);return;}
 if(k==='home'){openHome();return;}
 if(k==='history'){dialog('<h2>Путь компании</h2>'+s.history.map(r=>'<details><summary>Смена '+(r.day+1)+' · касса '+fmt(r.cash)+'</summary>'+tree(r)+'</details>').join('')+'<button class="buttonwide" data-dialog="cancel">Закрыть</button>');}
}
$('newBtn').onclick=()=>confirmNew(false);$('tutorialBtn').onclick=()=>confirmNew(true);
$('continueBtn').onclick=()=>{let o=load();if(!o)return;s=o.s;tutorial=o.tutorial;choice=0;viewTree=false;shopOpen=false;showGame();};
$('menuBtn').onclick=()=>dialog('<h2>Пауза</h2><p>Время остановлено. Прогресс сохранён.</p><div class="actions"><button data-dialog="home">Главное меню</button><button class="primary" data-dialog="cancel">Продолжить</button></div>');
$('dialog').addEventListener('click',e=>{let k=e.target.closest('[data-dialog]')?.dataset.dialog;if(!k)return;if(k==='cancel')closeDialog();if(k==='new'||k==='tutorial'){closeDialog();newGame(k==='tutorial');}if(k==='home'){save();openHome();}if(k==='finish'){closeDialog();E.finish(s);viewTree=true;save();$('panel').scrollTop=0;render(true);}});
document.addEventListener('click',e=>{let t=e.target.closest('[data-action]');if(t&&!t.disabled){action(t.dataset.action);return;}let b=e.target.closest('[data-buy]');if(b&&!paused&&s?.phase==='break'){choice=Number(b.dataset.buy);render(true);}});
$('scene').addEventListener('click',e=>{if(e.target.closest('button')||paused||s?.phase!=='shift'||s.shift.job)return;let z=$('scene').getBoundingClientRect(),x=Math.max(8,Math.min(94,(e.clientX-z.left)/z.width*100)),y=(e.clientY-z.top)/z.height;let f=y<.313?2:y<.629?1:0;if(f===2&&!E.has(s.mask,2)||f===1&&!E.has(s.mask,1)){notify('Сначала открой этот этаж.');return;}if(E.move(s,{x,floor:f}))render(true);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('overlay').hidden)closeDialog();else if(shown==='game')$('menuBtn').click();return;}if(e.key==='Enter'&&e.target.dataset.buy!==undefined){e.target.click();return;}if(paused||shown!=='game'||s.phase!=='shift'||e.repeat)return;let k=e.code;
 if(['Digit1','Digit2','Digit3'].includes(k)){e.preventDefault();action(['craft','upgrade','sell'][Number(k.at(-1))-1]);return;}
 if(!['KeyW','KeyS','KeyA','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(k)||s.shift.job)return;e.preventDefault();let p={...s.shift.position};if(k==='KeyW'||k==='ArrowUp'){if(p.floor===0&&E.has(s.mask,1))p.floor=1;else if(p.floor<=1&&E.has(s.mask,2))p.floor=2;}if(k==='KeyS'||k==='ArrowDown')p.floor=p.floor===2&&E.has(s.mask,1)?1:0;if(k==='KeyA'||k==='ArrowLeft')p.x=Math.max(8,p.x-12);if(k==='KeyD'||k==='ArrowRight')p.x=Math.min(94,p.x+12);if(E.move(s,p))render(true);
});
document.addEventListener('visibilitychange',()=>{if(document.hidden){save();if(shown==='game'&&s.phase==='shift'&&$('overlay').hidden)$('menuBtn').click();}});
function frame(t){let dt=Math.min(.25,(t-last)/1000);last=t;if(!paused&&shown==='game'&&s?.phase==='shift'){let res=E.tick(s,dt);if(res?.ended){viewTree=true;save();$('panel').scrollTop=0;render(true);}else if(res?.completed){if(res.completed.k!=='move')notify(res.completed.label+' · '+sign(res.completed.delta)+' мон.');else notice='';save();render(true);}else render();if(t-saveAt>1000){saveAt=t;save();}}requestAnimationFrame(frame);}
openHome();requestAnimationFrame(frame);
})();
