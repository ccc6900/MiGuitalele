const assert=require('node:assert/strict'), E=require('./engine.js');
assert.equal(E.label(E.transpose(E.parse('La mayor'),5)),'Re');
assert.equal(E.label(E.transpose(E.parse('Am'),5)),'Rem');
assert.equal(E.label(E.parse('Bbmaj7')),'Si♭maj7');
assert.equal(E.label(E.parse('C/E')),'Do/Mi');
assert.equal(E.label(E.parse('Sol menor')),'Solm');
assert.deepEqual(E.fingering([-1,0,2,2,2,0]),[{fret:2,start:2,end:4}]);
assert.equal(E.fingering([-1,0,2,2,2,0],false).length,3);
assert.equal(E.fingering([1,0,1,1,2,1]).length,3);
const pos=E.search(E.parse('Re'),{maxFingers:1,maxFret:7,minStrings:4});
assert(pos.some(p=>p.f.join(',')==='-1,0,2,2,2,0'));
let checked=0;
for(let root=0;root<12;root++)for(const type of Object.keys(E.types)){
 const c={root,type,bass:null};
 for(const p of E.search(c,{minStrings:3,maxFingers:4,maxFret:7,rootBass:false})){
  const actual=p.f.map((f,i)=>f<0?null:E.mod(E.tuning[i]+f)).filter(x=>x!==null);
  const target=E.notes(c);
  assert.deepEqual([...new Set(actual)].sort(),[...target].sort());
  assert.equal(p.fingers,p.groups.length);assert(p.fingers<=4);assert(actual.length>=3);
  for(const g of p.groups){assert(p.f.slice(g.start,g.end+1).every(f=>f>=g.fret));assert(p.f[g.start]===g.fret);assert(p.f[g.end]===g.fret)}
  for(let i=0;i<6;i++)if(p.f[i]>0)assert(p.groups.some(g=>g.start<=i&&i<=g.end&&g.fret===p.f[i]));
  checked++;
 }
}
for(const p of E.search(E.parse('C/E'),{rootBass:true,minStrings:3}))assert.equal(p.active[0],4);
for(const p of E.search(E.parse('Re'),{avoidRing:true,barres:false,maxFingers:4}))assert(p.groups.every(g=>g.finger!==3&&g.start===g.end));
assert.equal(E.parseSong('La mayor | Re menor C/E G7').length,4);
console.log('OK: '+checked+' digitaciones verificadas para 12 notas y '+Object.keys(E.types).length+' tipos de acordes.');


for(const [f,name] of [[[-1,-1,0,2,3,1],'Re menor'],[[0,2,2,1,0,0],'Mi mayor'],[[3,2,0,0,0,3],'Sol mayor'],[[-1,3,2,0,1,0],'Do mayor']]){
 const open=E.identifyShape(f);assert.equal(open.name,name);assert.equal(open.shift,0);assert(open.full);
 const shifted=E.identifyShape(f.map(x=>x<0?x:x+2));assert.equal(shifted.name,name);assert.equal(shifted.shift,2);
}
for(const type of ['', 'm'])for(let root=0;root<12;root++){
 const c={root,type,bass:null},r=E.search(c,{maxFingers:4});
 if(r.some(p=>p.active.length===6))assert.equal(r[0].active.length,6);
}
const simple=E.search(E.parse('Re'),{preferAllStrings:false,preferShapes:true});
assert.equal(simple[0].fingers,1);
assert.deepEqual(simple[0].f,[-1,0,2,2,2,0]);
const g=E.search(E.parse('Do'),{preferAllStrings:true,preferShapes:true});
assert.equal(g[0].shape.name,'Sol mayor');
assert(g[0].shape.full);
console.log('OK: formas preferidas, desplazamientos y prioridad a las seis cuerdas');
