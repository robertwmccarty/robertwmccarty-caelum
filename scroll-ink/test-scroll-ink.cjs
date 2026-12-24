const assert = require("node:assert/strict");
const {readFileSync} = require("node:fs");
const vm = require("node:vm");
const source = readFileSync("./scroll-ink.js","utf8");
const {progressAt,strokeOffset} = require("./scroll-ink.js");
assert.deepEqual([strokeOffset(0,10,20),strokeOffset(20,10,20),strokeOffset(31,10,20)],[20,10,0]);
assert.deepEqual([progressAt(1000,500,600),progressAt(-500,500,600)],[0,1]);
assert.ok(progressAt(-280,500,600)>progressAt(-100,500,600));
assert.ok(progressAt(-280,500,600)<1);
function simulate({reduced=false,bad=false}={}) {
  let top=300, frame;
  const listeners={};
  const paths=[40,bad?0:60].map(l=>({
    style:{removeProperty(k){delete this[k.replace(/-([a-z])/g,(_,v)=>v.toUpperCase())]}},
    getTotalLength(){return l}
  }));
  const classes = new Set();
  const scene = {
    classList:{add(x){classes.add(x)},remove(x){classes.delete(x)}},
    getBoundingClientRect(){return {top,height:900}},
    querySelector(){return {offsetHeight:400}},
    querySelectorAll(){return paths}
  };
  const motion={matches:reduced,addEventListener(_,fn){listeners.motion=fn}};
  class O {observe(){} disconnect(){}}
  const raf=fn=>{frame=fn;return 1};
  vm.runInNewContext(source,{
    document:{querySelectorAll(){return [scene]}}, CSS:{supports:()=>true},
    window:{CSS:{supports:()=>true},IntersectionObserver:O,innerHeight:600,matchMedia:()=>motion,
      requestAnimationFrame:raf,addEventListener(k,v){listeners[k]=v}},
    IntersectionObserver:O,requestAnimationFrame:raf,cancelAnimationFrame(){frame=null}
  });
  return {paths,classes,motion,listeners,move(y){top=y;listeners.scroll();const cb=frame;frame=null;cb()}};
}
const s=simulate();
const a=s.paths.map(p=>p.style);
assert.ok(s.classes.has("ink-ready"));
assert.deepEqual(a.map(x=>x.visibility),["hidden","hidden"]);
s.move(-214); // 50% of combined path length, so path two is partially written.
assert.deepEqual(a.map(x=>Number(x.strokeDashoffset)),[0,50]);
s.move(-500);
assert.deepEqual(a.map(x=>Number(x.strokeDashoffset)),[0,0]);
s.move(300);
assert.deepEqual(a.map(x=>x.visibility),["hidden","hidden"]);
s.motion.matches=true;s.listeners.motion();
assert.equal(s.classes.size,0);
assert.deepEqual(a.map(x=>x.strokeDashoffset),[undefined,undefined]);
const r=simulate({reduced:true});
assert.equal(r.classes.size,0);
assert.ok(r.paths.every(x=>x.style.visibility===undefined));
assert.equal(simulate({bad:true}).classes.size,0);
console.log("17 assertions passed (geometry and mocked browser lifecycle).");
