const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
// Run: node scroll-ink/runtime-check.cjs (from a repository checkout).
// Controlled DOM stand-ins only: this exercises the browser branch of the real script,
// not SVG geometry, sticky layout, assistive technology, browser or mobile behavior.
const source=fs.readFileSync(require('node:path').join(__dirname,'scroll-ink.js'),'utf8');
function mock({reduced=false,sticky=true,observer=true,badLength=false,throwDraw=false}={}){
 let rAF=new Map(),nextId=1,ob,rect={top:100,height:1500},events={},changed;
 const cls=new Set();
 const styles=()=>({removeProperty(k){delete this[k.replace(/-([a-z])/g,(_,x)=>x.toUpperCase())]}});
 const paths=[0,1,2].map(i=>({style:styles(),getTotalLength(){return badLength&&i===1?0:100}}));
 let fault=throwDraw;
 const scene={classList:{add(x){cls.add(x)},remove(x){cls.delete(x)}},querySelector:()=>({offsetHeight:500}),querySelectorAll:()=>paths,getBoundingClientRect(){if(fault)throw Error('draw failure');return rect}};
 const motion={matches:reduced,addEventListener(k,fn){changed=fn}};
 class IO {constructor(cb){this.cb=cb;this.observed=new Set();ob=this}observe(s){this.observed.add(s)}disconnect(){this.observed.clear()}}
 const window={matchMedia:()=>motion,IntersectionObserver:observer?IO:undefined,requestAnimationFrame:fn=>{const id=nextId++;rAF.set(id,fn);return id},CSS:{supports:()=>sticky},innerHeight:500,addEventListener(k,fn){events[k]=fn}};
 const document={querySelectorAll(sel){return sel.includes('.ink-ready')?cls.has('ink-ready')?[scene]:[]:[scene]}};
 vm.runInNewContext(source,{window,document,CSS:window.CSS,IntersectionObserver:IO,requestAnimationFrame:window.requestAnimationFrame,cancelAnimationFrame:id=>rAF.delete(id)});
 return {paths,scene,cls,events,rAF,ob,motion,rect,flush(){const all=[...rAF.values()];rAF.clear();all.forEach(fn=>fn())},setMotion(x){motion.matches=x;changed?.()},setFault(x){fault=x},setTop(x){rect.top=x}};
}
let n=0;
function test(name,fn){fn();console.log('PASS',name);n++}
function offsets(m){return m.paths.map(p=>Number(p.style.strokeDashoffset))}
function allVisible(m){assert(!m.cls.has('ink-ready'));for(const p of m.paths)for(const k of ['strokeDasharray','strokeDashoffset','visibility'])assert.equal(p.style[k],undefined)}
test('initial progress hides all strokes',()=>{const m=mock();assert(m.cls.has('ink-ready'));assert.deepEqual(offsets(m),[100,100,100]);assert(m.paths.every(p=>p.style.visibility==='hidden'))});
test('ordered intermediate progress',()=>{const m=mock();m.setTop(-470);m.events.scroll();m.flush();assert.deepEqual(offsets(m),[0,50,100]);assert.equal(m.paths[2].style.visibility,'hidden')});
test('reverse scroll and complete draw',()=>{const m=mock();m.setTop(-1000);m.events.scroll();m.flush();assert.deepEqual(offsets(m),[0,0,0]);m.setTop(100);m.events.scroll();m.flush();assert.deepEqual(offsets(m),[100,100,100])});
test('scroll events coalesce; resize reevaluates',()=>{const m=mock();m.events.scroll();m.events.scroll();m.events.resize();assert.equal(m.rAF.size,1);m.flush();assert.equal(m.rAF.size,0)});
test('initial reduced motion: all paths visible, no observer subscriptions',()=>{const m=mock({reduced:true});allVisible(m);assert.equal(m.ob.observed.size,0)});
test('toggle reduced motion with queued animation',()=>{const m=mock();m.events.scroll();assert.equal(m.rAF.size,1);m.setMotion(true);allVisible(m);assert.equal(m.rAF.size,0);assert.equal(m.ob.observed.size,0);m.setTop(-470);m.setMotion(false);assert.deepEqual(offsets(m),[0,50,100])});
test('unsupported sticky, missing observer, invalid length all fail open',()=>{for(const o of [{sticky:false},{observer:false},{badLength:true}])allVisible(mock(o))});
test('draw exception cleans the ready class and path styles',()=>{const m=mock();m.setFault(true);m.events.scroll();m.flush();allVisible(m);assert.equal(m.ob.observed.size,0)});
test('offscreen scene stops receiving writes; returns at new progress',()=>{const m=mock();m.ob.cb([{target:m.scene,isIntersecting:false}]);m.setTop(-1000);m.flush();assert.deepEqual(offsets(m),[100,100,100]);m.ob.cb([{target:m.scene,isIntersecting:true}]);m.flush();assert.deepEqual(offsets(m),[0,0,0])});
console.log('TOTAL',n);
