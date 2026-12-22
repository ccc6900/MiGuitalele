'use strict';
const $=id=>document.getElementById(id), E=MG;
const prefs=['mode','maxFingers','minStrings','maxFret','maxSpan','barres','avoidCrowding','avoidRing','preferOpen','rootBass','preferAllStrings','preferShapes'];
const defaults=Object.fromEntries(prefs.map(k=>[k,$(k).type==='checkbox'?$(k).checked:$(k).value]));
function read(key,fallback){try{return JSON.parse(localStorage.getItem('miguitalele:'+key))??fallback}catch{return fallback}}
function write(key,value){try{localStorage.setItem('miguitalele:'+key,JSON.stringify(value))}catch{}}
let favorites=read('favorites',[]), saved=read('prefs',{}), activeTab='single', songRun=false, audio, limit=9;
for(const k of prefs)if(Object.hasOwn(saved,k)){if($(k).type==='checkbox')$(k).checked=!!saved[k];else if([...$(k).options].some(o=>o.value===String(saved[k])))$(k).value=saved[k];}
function options(){return Object.fromEntries(prefs.map(k=>[k,$(k).type==='checkbox'?$(k).checked:k==='mode'?$(k).value:Number($(k).value)]))}
function target(c){return E.transpose(c,$('mode').value==='shape'?5:0)}
function el(tag,cls,txt){let e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
function makeButton(txt,fn,cls){let b=el('button',cls,txt);b.type='button';b.onclick=fn;return b}
const qualities={'':'Mayor',m:'Menor','7':'Séptima dominante',m7:'Menor séptima',maj7:'Mayor séptima',mMaj7:'Menor con séptima mayor',sus2:'Suspendido 2',sus4:'Suspendido 4','6':'Sexta',m6:'Menor sexta',dim:'Disminuido',dim7:'Disminuido séptima',aug:'Aumentado',m7b5:'Semidisminuido',add9:'Mayor add9',madd9:'Menor add9','9':'Novena',m9:'Menor novena','5':'Quinta (power chord)'};
for(const [i,n] of E.names.entries())$('root').add(new Option(n,i));for(const k of ['', 'm', '7', 'm7', 'maj7', 'mMaj7', '6', 'm6', 'sus2', 'sus4', 'dim', 'dim7', 'aug', 'm7b5', 'add9', 'madd9', '9', 'm9', '5'])$('quality').add(new Option(qualities[k],k));
$('quality').value='';
$('root').value='9';
function diagram(pos){
 const canvas=el('canvas','diagram');canvas.width=416;canvas.height=370;canvas.setAttribute('role','img');canvas.setAttribute('aria-label','Cuerdas 6 a 1: '+pos.f.map(x=>x<0?'no tocar':x===0?'al aire':'traste '+x).join(', ')+'. '+pos.groups.map(g=>'Dedo '+g.finger+', traste '+g.fret+', cuerda '+(6-g.start)+(g.end>g.start?' a '+(6-g.end):'')).join('; '));
 const c=canvas.getContext('2d');c.scale(2,2);
 const start=Math.min(...pos.f.filter(n=>n>0)),base=start>4?start:1,rows=Math.max(4,Math.max(...pos.f)-base+1),top=32,step=115/rows,xx=i=>37+i*27,yy=f=>top+(f-base+.5)*step;
 c.strokeStyle='#69776f';c.fillStyle='#45574d';c.font='11px system-ui';c.textAlign='center';c.textBaseline='middle';
 for(let i=0;i<6;i++){c.lineWidth=1+i*.04;c.beginPath();c.moveTo(xx(i),top);c.lineTo(xx(i),top+115);c.stroke();if(pos.f[i]<=0){if(pos.f[i]===0){c.beginPath();c.arc(xx(i),19,4.2,0,Math.PI*2);c.stroke()}else c.fillText('×',xx(i),19)}c.fillText(['La','Re','Sol','Do','Mi','La'][i],xx(i),162);}
 for(let i=0;i<=rows;i++){c.lineWidth=i===0&&base===1?4:1;c.beginPath();c.moveTo(xx(0),top+i*step);c.lineTo(xx(5),top+i*step);c.stroke();if(i<rows){c.fillStyle='#69776f';c.fillText(String(base+i),12,top+(i+.5)*step)}}
 for(const g of pos.groups){const y=yy(g.fret);c.strokeStyle='#286c58';c.lineWidth=19;c.lineCap='round';c.beginPath();c.moveTo(xx(g.start),y);c.lineTo(xx(g.end),y);c.stroke();c.fillStyle='#286c58';c.beginPath();c.arc(xx(g.start),y,9.5,0,Math.PI*2);c.fill();c.fillStyle='white';c.font='bold 11px system-ui';c.fillText(String(g.finger),(xx(g.start)+xx(g.end))/2,y)}
 return canvas;
}
function same(c,p,f){return E.label(c)===E.label(f.c)&&p.f.join(',')===f.p.f.join(',')}
function favorite(c,p){let i=favorites.findIndex(f=>same(c,p,f));if(i>=0)favorites.splice(i,1);else favorites.push({c,p});write('favorites',favorites);refreshStars();if(activeTab==='fav')showFavorites()}
function refreshStars(){ $('favoriteCount').textContent=favorites.length?'('+favorites.length+')':'';document.querySelectorAll('.star').forEach(b=>{let yes=favorites.some(f=>same(b.chord,b.pos,f));b.textContent=yes?'★':'☆';b.setAttribute('aria-pressed',String(yes));b.title=yes?'Quitar de favoritos':'Guardar favorito'})}
function play(p){try{audio??=new (window.AudioContext||window.webkitAudioContext)();audio.resume();const t=audio.currentTime;let count=0;for(let i=0;i<6;i++)if(p.f[i]>=0){const st=t+count++*.045;const n=E.tuning[i]+p.f[i];for(let harmonic=1;harmonic<=3;harmonic++){const o=audio.createOscillator(),g=audio.createGain();o.type='sine';o.frequency.value=440*2**((n-69)/12)*harmonic;g.gain.setValueAtTime(0.0001,st);g.gain.exponentialRampToValueAtTime(.12/harmonic,st+.012);g.gain.exponentialRampToValueAtTime(.0001,st+1.3/harmonic);o.connect(g);g.connect(audio.destination);o.start(st);o.stop(st+1.35)}}}catch{alert('El navegador no permite reproducir audio.')}}
function card(c,p,best=false){
 const a=el('article','chord'+(best?' best':'')),head=el('div','chord-top');head.append(el('h3','',p.fingers+' dedo'+(p.fingers!==1?'s':'')));const star=makeButton('☆',()=>favorite(c,p),'star');star.chord=c;star.pos=p;star.setAttribute('aria-label','Favorito para '+E.label(c));head.append(star);a.append(head);
 if(best)a.append(el('span','tag','Recomendada'));
 if(p.active.length===6)a.append(el('div','details','✓ Rasguea las seis cuerdas'));
 const shape=p.shape??E.identifyShape(p.f);
 if(shape)a.append(el('div','details','Forma de '+shape.name+(shape.shift?' +'+shape.shift+' trastes':'')+(shape.full?'':' (parcial)')));
 a.append(diagram(p),el('div','fretcode',p.f.map(x=>x<0?'×':x).join(' ')),el('div','notes',p.active.map(n=>E.names[n]).join(' · ')));
 let bars=p.groups.filter(g=>g.end>g.start);
 a.append(el('div','details',p.active.length+' cuerdas · '+(bars.length?bars.map(b=>'cejilla '+(b.end-b.start+1)+' cuerdas').join(' + '):'sin cejilla')));
 a.append(makeButton('Escuchar',()=>play(p),'listen'));return a;
}
function getPositions(c){let pos=E.search(c,options());return pos}
function resultHeader(source,c,count){let d=el('div','result-header'),left=el('div');left.append(el('h2','',E.label(source)+' → '+E.label(c)),el('small','',count+' posiciones válidas · suena '+E.label(c)));d.append(left);return d}
function empty(){return el('p','notice','No hay posiciones con estos límites. Prueba permitir más dedos, 3 cuerdas, inversiones (desactivar bajo fundamental) o ampliar el rango de trastes.')}
function renderSingle(){const source={root:Number($('root').value),type:$('quality').value,bass:null},c=target(source),results=getPositions(c),out=$('singleResults');out.replaceChildren(resultHeader(source,c,results.length));if(!results.length){out.append(empty());return}let grid=el('div','cards');results.slice(0,limit).forEach((p,i)=>grid.append(card(c,p,i===0)));out.append(grid);if(results.length>limit)out.append(makeButton('Ver más posiciones',()=>{limit+=12;renderSingle()},'more'));refreshStars()}
function renderSong(){songRun=true;let items=E.parseSong($('songInput').value),out=$('songResults');out.replaceChildren();if(!items.length){out.append(el('p','notice','Escribe una sucesión de acordes.'));return}let summary=el('div','panel');summary.append(el('h2','','Sucesión convertida'),el('p','',items.map(i=>i.chord?E.label(target(i.chord)):'? ('+i.token+')').join('  ·  ')));out.append(summary);
 const cache=new Map();for(const item of items){let block=el('div','song-block');if(!item.chord){block.append(el('p','notice','No se reconoce: '+item.token));out.append(block);continue}let c=target(item.chord),key=E.label(c);if(!cache.has(key))cache.set(key,getPositions(c));let ps=cache.get(key);block.append(resultHeader(item.chord,c,ps.length));if(!ps.length)block.append(empty());else{const grid=el('div','cards');let fav=favorites.find(f=>E.label(f.c)===key&&ps.some(p=>p.f.join(',')===f.p.f.join(',')));let first=fav?ps.find(p=>p.f.join(',')===fav.p.f.join(',')):ps[0];[first,...ps.filter(p=>p!==first)].slice(0,3).forEach((p,i)=>grid.append(card(c,p,i===0)));block.append(grid)}out.append(block)}refreshStars()}
function showFavorites(){let out=$('favorites');out.replaceChildren();if(!favorites.length){out.append(el('p','notice','Pulsa la estrella de cualquier postura para guardarla aquí.'));return}let grid=el('div','cards');for(const f of favorites){let a=card(f.c,f.p),h=el('h2','',E.label(f.c));h.style.marginBottom='8px';a.prepend(h);grid.append(a)}out.append(grid);refreshStars()}
function prefsChange(){write('prefs',options());$('modeHint').textContent=$('mode').value==='shape'?'Se conserva la tonalidad de las formas de guitarra (+5 semitonos), buscando posturas más cómodas.':'Se buscan posiciones para que suene el mismo acorde que en guitarra.';limit=9;if(activeTab==='single')renderSingle();if(activeTab==='song'&&songRun)renderSong()}
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{activeTab=b.dataset.tab;document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('selected',x===b));document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==activeTab);if(activeTab==='fav')showFavorites();else prefsChange()});
$('chordForm').onsubmit=e=>{e.preventDefault();limit=9;renderSingle()};$('convert').onclick=renderSong;$('sample').onclick=()=>{$('songInput').value='La Re Mi La Fam Do#m Sim Mi7';renderSong()};
for(const k of prefs)$(k).onchange=prefsChange;
$('reset').onclick=()=>{for(const k of prefs){if($(k).type==='checkbox')$(k).checked=defaults[k];else $(k).value=defaults[k]}prefsChange()};
$('togglePrefs').onclick=()=>{const p=document.querySelector('.prefs'),open=p.classList.toggle('expanded');$('togglePrefs').textContent=open?'Ocultar ajustes':'Mostrar ajustes';$('togglePrefs').setAttribute('aria-expanded',String(open))};
prefsChange();refreshStars();

