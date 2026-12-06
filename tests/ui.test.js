const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const nodes=new Map(),events={},callbacks=[],saved=new Map();
function node(id){if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',hidden:false,style:{setProperty(k,v){this[k]=v;}},classList:{toggle(){}},scrollTop:0,addEventListener(k,fn){this[k]=fn;},click(){this.onclick?.();},getBoundingClientRect(){return {left:0,top:0,width:1000,height:740}}});return nodes.get(id);}
const ctx={document:{hidden:false,getElementById:node,addEventListener(k,fn){events[k]=fn}},performance:{now:()=>0},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},requestAnimationFrame(fn){callbacks.push(fn)},setTimeout(){},console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('engine.js','utf8'),ctx);vm.runInContext(fs.readFileSync('game.js','utf8'),ctx);
const act=k=>events.click({target:{closest:sel=>sel==='[data-action]'?{dataset:{action:k}}:null}});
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
