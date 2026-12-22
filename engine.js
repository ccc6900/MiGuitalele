(function(global){
'use strict';
const tuning=[45,50,55,60,64,69], names=['Do','Do♯','Re','Mi♭','Mi','Fa','Fa♯','Sol','Sol♯','La','Si♭','Si'];
const types={ '':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],maj7:[0,4,7,11],mMaj7:[0,3,7,11],sus2:[0,2,7],sus4:[0,5,7],'6':[0,4,7],m6:[0,3,7,9],dim:[0,3,6],dim7:[0,3,6,9],aug:[0,4,8],m7b5:[0,3,6,10],add9:[0,2,4,7],madd9:[0,2,3,7],'9':[0,2,4,7,10],m9:[0,2,3,7,10], '5':[0,7]};
types['6']=[0,4,7,9];
const roots={C:0,D:2,E:4,F:5,G:7,A:9,B:11,DO:0,RE:2,MI:4,FA:5,SOL:7,LA:9,SI:11};
const mod=n=>(n%12+12)%12;
function rootValue(s){let m=s.match(/^(Do|Re|Mi|Fa|Sol|La|Si|[A-G])([#b♯♭]?)$/i); if(!m)return null;return mod(roots[m[1].toUpperCase()]+(['#','♯'].includes(m[2])?1:['b','♭'].includes(m[2])?-1:0))}
function parse(s){
 s=s.trim().replace(/\s+mayor\b/gi,'').replace(/\s+menor\b/gi,'m').replace(/\s+/g,'');
 let m=s.match(/^(Do|Re|Mi|Fa|Sol|La|Si|[A-G])([#b♯♭]?)([^/]*)(?:\/(Do|Re|Mi|Fa|Sol|La|Si|[A-G])([#b♯♭]?))?$/i);
 if(!m)return null;
 let q=m[3], aliases={M:'',maj:'',min:'m','-':'m','+':'aug','°':'dim','ø':'m7b5',M7:'maj7',Maj7:'maj7',sus:'sus4',minor:'m',major:''};
 q=Object.hasOwn(aliases,q)?aliases[q]:q;
 if(!Object.hasOwn(types,q))return null;
 return {root:rootValue(m[1]+m[2]),type:q,bass:m[4]?rootValue(m[4]+m[5]):null};
}
function label(c){return names[c.root]+c.type+(c.bass!=null?'/'+names[c.bass]:'')}
function transpose(c,n){return {...c,root:mod(c.root+n),bass:c.bass==null?null:mod(c.bass+n)}}
function notes(c){return types[c.type].map(v=>mod(c.root+v))}
function fingering(f,barres=true) {
 let groups=[];
 for (let fret of [...new Set(f.filter(x=>x>0))].sort((a,b)=>a-b)){
   let hits=f.map((x,i)=>x===fret?i:-1).filter(x=>x>=0);
   while(hits.length){
     let start=hits.shift(),end=start;
     if(barres)while(hits.length&&f.slice(start,hits[0]+1).every(x=>x>=fret)){end=hits.shift()}
     groups.push({fret,start,end});
   }
 }
 return groups;
}
// Familiar guitar shapes in string order 6 to 1; open strings become the
// base fret when shifted. A truncated shape may omit only outer strings.
const preferredShapes=[
 {name:'Re menor',f:[-1,-1,0,2,3,1]},
 {name:'Mi mayor',f:[0,2,2,1,0,0]},
 {name:'Sol mayor',f:[3,2,0,0,0,3]},
 {name:'Sol mayor',f:[3,2,0,0,3,3]},
 {name:'Do mayor',f:[-1,3,2,0,1,0]}
];
function identifyShape(f){
 let best=null;
 for(const t of preferredShapes){
   const active=f.map((x,i)=>x>=0?i:-1).filter(i=>i>=0);
   if(active.length<3||active.some(i=>t.f[i]<0))continue;
   const shift=f[active[0]]-t.f[active[0]];
   if(shift<0||!active.every(i=>f[i]===t.f[i]+shift))continue;
   const full=active.length===t.f.filter(x=>x>=0).length;
   const strength=(full?28:13)-Math.min(shift,12)*1.3;
   if(!best||strength>best.strength)best={name:t.name,shift,full,strength};
 }
 return best;
}
function search(c,opt={}){
 const {maxFingers=3,maxFret=7,maxSpan=3,minStrings=4,barres=true,avoidCrowding=true,rootBass=true,avoidRing=false,preferOpen=true,preferShapes=true,preferAllStrings=true}=opt;
 const target=notes(c), needed=new Set(target), allowed=new Set(target.concat(c.bass==null?[]:[c.bass]));
 const choices=tuning.map(n=>[-1,...Array.from({length:maxFret+1},(_,i)=>i).filter(i=>allowed.has(mod(n+i)))]);
 const found=[];
 function rec(f,started=false,ended=false,lo=99,hi=0){
  if(f.length===6){
   const active=f.map((x,i)=>x>=0?mod(tuning[i]+x):null).filter(x=>x!==null);
   if(active.length<minStrings||![...needed].every(n=>active.includes(n)))return;
   if(c.bass!=null?active[0]!==c.bass:rootBass&&active[0]!==c.root)return;
   const groups=fingering(f,barres), fingers=groups.length, available=avoidRing?[1,2,4]:[1,2,3,4];
   if(fingers>Math.min(maxFingers,available.length))return;
   groups.forEach((g,i)=>g.finger=available[i]);
   let crowded=0; for(let i=0;i<groups.length;i++)for(let j=i+1;j<groups.length;j++) if(groups[i].fret===groups[j].fret)crowded++;
   const open=f.filter(x=>x===0).length, max=Math.max(...f), span=hi?hi-lo:0, bigBar=groups.reduce((s,g)=>s+Math.max(0,g.end-g.start-2),0);
   const score=fingers*12+Math.max(0,lo===99?0:lo-1)*2.8+span*2.7+(6-active.length)*3.2+(avoidCrowding?crowded*6:0)+bigBar*1.6+(active[0]===c.root?0:4)-(preferOpen?open*1.1:0)+max*.35;
   const shape=identifyShape(f);
   // Do not reward a familiar shape by changing allowed notes or rejecting other shapes.
   const adjusted=preferShapes&&shape&&fingers>1?Math.max(19,score-Math.max(0,shape.strength)):score;
   found.push({f,groups,fingers,active,score:adjusted,span,shape});return;
  }
  for(const x of choices[f.length]){
    if(x>=0&&ended)continue;
    let low=x>0?Math.min(lo,x):lo,high=Math.max(hi,x);
    if(high&&high-low>maxSpan)continue;
    rec([...f,x],started||x>=0,ended||(started&&x<0),low,high);
  }
 }
 rec([]);
 return found.sort((a,b)=>(preferAllStrings?Number(b.active.length===6)-Number(a.active.length===6):0)||a.score-b.score||b.active.length-a.active.length||a.f.join(',').localeCompare(b.f.join(',')));
}
function parseSong(s){return s.replace(/\s+(mayor|menor)\b/gi,(_,q)=>q.toLowerCase()==='menor'?'m':'').split(/[\s,;|–—]+/).filter(Boolean).map(t=>({token:t,chord:parse(t)}))}
const api={tuning,names,types,mod,parse,label,transpose,notes,fingering,search,parseSong,identifyShape};
if(typeof module!=='undefined')module.exports=api;else global.MG=api;
})(typeof globalThis!=='undefined'?globalThis:this);

