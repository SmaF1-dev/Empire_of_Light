const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm');
const nodes=new Map(),events={},callbacks=[],saved=new Map();
function node(id){if(!nodes.has(id))nodes.set(id,{id,innerHTML:'',textContent:'',hidden:false,style:{},classList:{toggle(){}},scrollTop:0,addEventListener(k,fn){this[k]=fn;},click(){this.onclick?.();},getBoundingClientRect(){return {left:0,top:0,width:1000,height:740}}});return nodes.get(id);}
const ctx={document:{hidden:false,getElementById:node,addEventListener(k,fn){events[k]=fn}},performance:{now:()=>0},localStorage:{getItem:k=>saved.get(k),setItem:(k,v)=>saved.set(k,v),removeItem:k=>saved.delete(k)},requestAnimationFrame(fn){callbacks.push(fn)},setTimeout(){},console};
vm.createContext(ctx);vm.runInContext(fs.readFileSync('engine.js','utf8'),ctx);vm.runInContext(fs.readFileSync('game.js','utf8'),ctx);
const act=k=>events.click({target:{closest:sel=>sel==='[data-action]'?{dataset:{action:k}}:null}});
const stored=()=>JSON.parse(saved.get('svetovoy-v3-save')).s;
assert.equal(node('home').hidden,false);node('tutorialBtn').onclick();
assert.equal(stored().phase,'break');assert.match(node('panel').innerHTML,/Твоя первая смена/);
let elapsed=0;function step(seconds){for(let i=0;i<seconds*4;i++){elapsed+=250;callbacks.shift()(elapsed);}}
step(70);assert.equal(stored().phase,'break');act('start');assert.equal(stored().phase,'shift');act('craft');step(6);assert.equal(stored().shift.normal,1);act('sell');step(6);assert.equal(stored().shift.soldN,1);
step(70);assert.equal(stored().phase,'report');assert.match(node('panel').innerHTML,/Итоги смены/);assert.match(node('panel').innerHTML,/Продано: 1 обычных/);
act('next');assert.equal(stored().phase,'break');step(70);assert.equal(stored().phase,'break');
act('start');step(70);assert.equal(stored().history[1].profit,0);assert.match(node('panel').innerHTML,/Ни одной производственной операции/);
console.log('UI event flow passed');
