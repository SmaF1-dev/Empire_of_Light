const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const nodes=new Map(),events={},callbacks=[],saved=new Map();
function node(id){if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',hidden:false,style:{setProperty(k,v){this[k]=v;}},classList:{toggle(){}},scrollTop:0,addEventListener(k,fn){this[k]=fn;},click(){this.onclick?.();},getBoundingClientRect(){return {left:0,top:0,width:1000,height:740}}});return nodes.get(id);}
const ctx={document:{hidden:false,getElementById:node,addEventListener(k,fn){events[k]=fn}},performance:{now:()=>0},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},requestAnimationFrame(fn){callbacks.push(fn)},setTimeout(){},console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('engine.js','utf8'),ctx);vm.runInContext(fs.readFileSync('game.js','utf8'),ctx);
const act=k=>events.click({target:{closest:sel=>sel==='[data-action]'?{dataset:{action:k}}:null}});
const buy=id=>events.click({target:{closest:sel=>sel==='[data-buy]'?{dataset:{buy:id}}:null}});
const stored=()=>JSON.parse(saved.get('svetovoy-v3-save')).s;
assert.equal(node('home').hidden,false);node('tutorialBtn').onclick();
assert.equal(stored().phase,'break');assert.match(node('panel').innerHTML,/Твоя первая смена/);
let elapsed=0;function step(seconds){for(let i=0;i<seconds*4;i++){elapsed+=250;callbacks.shift()(elapsed);}}
step(70);assert.equal(stored().phase,'break');act('start');assert.equal(stored().phase,'shift');
const worker=node('worker'),idleFrame=worker.style.backgroundPosition,startingX=worker.style.left;
events.keydown({key:'d',code:'KeyD',target:{dataset:{}}});
step(1);assert.equal(worker.style.left,startingX,'WASD must not move the worker');
node('scene').click({target:{closest:()=>null},clientX:800,clientY:650});
assert.notEqual(worker.style.backgroundPosition,idleFrame,'walk sprite is different from idle');
let firstWalk=worker.style.backgroundPosition;step(.25);assert.notEqual(worker.style.backgroundPosition,firstWalk,'walk frame advances');
step(2);assert.equal(worker.style.left,'80%');
for(let i=0;i<5;i++){act('craft');step(6);}
assert.equal(stored().shift.normal,5);assert.match(node('stockVisual').innerHTML,/×5/);assert.equal((node('stockVisual').innerHTML.match(/<img/g)||[]).length,1);
act('sell');step(6);assert.equal(stored().shift.soldN,5);assert.equal(node('stockVisual').innerHTML,'');
step(70);assert.equal(stored().phase,'report');assert.match(node('panel').innerHTML,/Итоги смены/);assert.match(node('panel').innerHTML,/Продано: 5 обычных/);
act('next');assert.equal(stored().phase,'break');step(70);assert.equal(stored().phase,'break');
act('start');step(70);assert.equal(stored().history[1].profit,0);assert.match(node('panel').innerHTML,/Ни одной производственной операции/);
console.log('UI event flow passed');
// Mixed stock and stairs: load a legitimate later campaign state.
const late=ctx.Engine.fresh();late.day=12;late.mask=3;late.cash=1000;ctx.Engine.start(late,0);
late.shift.normal=8;late.shift.dim=3;
saved.set('svetovoy-v3-save',JSON.stringify({s:late,tutorial:false}));
node('continueBtn').onclick();
assert.match(node('stockVisual').innerHTML,/×8/);
assert.match(node('stockVisual').innerHTML,/×3/);
assert.equal((node('stockVisual').innerHTML.match(/<img/g)||[]).length,2);
node('scene').click({target:{closest:()=>null},clientX:660,clientY:120});
step(2);let left=Number.parseFloat(node('worker').style.left),bottom=Number.parseFloat(node('worker').style.bottom);
assert.ok(left<20,'worker approaches staircase');assert.ok(bottom>2.2,'worker climbs');
step(8);assert.equal(node('worker').style.left,'66%');assert.equal(node('worker').style.bottom,'67.9%');
const css=fs.readFileSync('style.css','utf8');
assert.match(css,/\.station:active:not\(:disabled\)\{transform:translate\(-50%,-50%\)\}/);
assert.doesNotMatch(css,/button:active:not\(:disabled\)\{[^}]*transform:translateY/);
console.log('Click movement, animation, mixed stock and fixed button anchors passed');

const lowPower=ctx.Engine.fresh();lowPower.day=3;lowPower.mask=1;lowPower.cash=150;
ctx.Engine.start(lowPower);
Object.assign(lowPower.shift,{energy:1,parts:4,normal:7,position:{floor:1,x:43}});
delete lowPower.shift.stamina;
saved.set('svetovoy-v3-save',JSON.stringify({s:lowPower,tutorial:false}));
node('continueBtn').onclick();
assert.match(node('panel').innerHTML,/data-action="craft" disabled/);
assert.match(node('panel').innerHTML,/Электричество: нужно 2, осталось 1/);
assert.doesNotMatch(node('panel').innerHTML,/data-action="manual" disabled/);
assert.match(node('stations').innerHTML,/data-action="manual"[^>]*>Верстак/);
function checkResourceMeters(expected){
 const bars=[...node('panel').innerHTML.matchAll(/<div class="resource"><div class="row"><span>([^<]+)<\/span><b class="">(\d+) \/ (\d+)<\/b><\/div><div class="meter [^"]+"><i style="width:([\d.]+)%"/g)];
 assert.deepEqual(bars.map(([,label,value,max])=>[label,Number(value),Number(max)]),expected);
 for(const [,label,value,max,fill] of bars)assert.equal(Number(fill),Number(value)/Number(max)*100,label);
}
checkResourceMeters([['Детали',4,11],['Электроэнергия',1,15],['Выносливость',80,80]]);
act('manual');step(10);
assert.equal(stored().shift.normal,8);
assert.equal(stored().shift.stamina,72);
checkResourceMeters([['Детали',3,11],['Электроэнергия',1,15],['Выносливость',72,80]]);
act('rest');step(6);
assert.equal(stored().shift.stamina,80);
checkResourceMeters([['Детали',3,11],['Электроэнергия',1,15],['Выносливость',80,80]]);
act('manual');step(6);
act('sell');step(5);
assert.equal(stored().shift.energy,1);
assert.equal(stored().shift.soldN,9);

const training=ctx.Engine.fresh();training.cash=200;
saved.set('svetovoy-v3-save',JSON.stringify({s:training,tutorial:false}));
node('continueBtn').onclick();
act('gym');
assert.match(node('panel').innerHTML,/Базовая тренировка/);
assert.match(node('panel').innerHTML,/data-buy="64"/);
assert.doesNotMatch(node('panel').innerHTML,/data-buy="128"/);
buy(64);
assert.match(node('panel').innerHTML,/Тренироваться за 35 мон/);
act('purchase');
assert.equal(stored().cash,165);
assert.match(node('panel').innerHTML,/105 ед/);
act('start');
assert.equal(stored().shift.stamina,105);
console.log('Low electricity, rest and gym flows passed');
