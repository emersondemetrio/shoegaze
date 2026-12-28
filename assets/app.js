'use strict';
// GitHub Pages lets a browser keep an old page for ten minutes. If there is a newer one, take it, once.
fetch(location.pathname,{cache:'no-cache'}).then(r=>r.text()).then(html=>{const v=html.match(/app\.js\?v=(\d+)/)?.[1],mine=document.currentScript?.src||document.querySelector('script[src*="app.js"]').src;
if(v&&!mine.endsWith('v='+v)&&sessionStorage.getItem('shoegaze.v')!==v){sessionStorage.setItem('shoegaze.v',v);location.reload()}}).catch(()=>{});
const read=name=>fetch(`data/${name}.json`,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(name);return r.json()});
Promise.all([read('songs'),read('links'),read('playlists'),read('spotify'),read('mine')]).then(([data,links,lists,spotify,own])=>main(data.songs.map(s=>{const x=links[s.id]||{};return{...s,album:s.album||x.album,year:s.year||(s.album?undefined:x.year),links:{...x.links,...s.links},artistLinks:x.artistLinks}}),withSpotify(lists.playlists,spotify),own))
.catch(e=>{console.error(e);document.getElementById('artist').textContent='the songs did not load. try again in a minute.'});
// Volumes that have no tracklist yet are on the shelf too, with a link to the same playlist on Spotify.
function withSpotify(playlists,spotify){const by=new Map(playlists.map(p=>[p.n,p]));
return Object.keys(spotify).map(Number).sort((a,b)=>a-b).map(n=>({name:`Shoegaze Compilation #${n}`,n,videos:[],songs:[],...by.get(n),spotify:spotify[n]}))}
function main(songs,playlists,own){
const $=i=>document.getElementById(i),mk=(t,p={},...k)=>{const n=Object.assign(document.createElement(t),p);n.append(...k);return n};
const key=a=>a.replace(/^the\s+/i,'').replace(/^[^\p{L}\p{N}]+/u,'').normalize('NFKD').replace(/\p{M}/gu,'').toUpperCase();
const letter=a=>/^[A-Z]/.test(key(a))?key(a)[0]:'#';
const byId=new Map(songs.map(s=>[s.id,{...s,name:s.artist.replace(/\s+\(\d+\)$/,''),k:key(s.artist),l:letter(s.artist)}]));
const everything=[...byId.values()].sort((a,b)=>(a.l=='#')-(b.l=='#')||a.k.localeCompare(b.k,'en')).map(s=>({s,x:s.videos?.[0]}));
const seed=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);return(h^h>>>13)>>>0};
// Each artist gets a sky, always the same one, in colours read from one real sunset.
const SKIES=[['#2b1720','#66629d','#ac6ca0','#f05c5e'],['#2e1b24','#7a3f6a','#f05c5e','#fe6a1c'],['#35305e','#6b81b4','#8e6ba3','#d36a83'],['#3b2f5c','#8e6ba3','#d36a83','#f8774e'],['#241420','#5b2c4a','#c2474e','#fe5402'],['#2c2a52','#66629d','#7b8eb7','#d99aa8'],['#2b1720','#4f4a82','#d36a83','#ff7a2a']].map(p=>p.map(c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16))));
const paint=(cv,name)=>{const n=seed(name),N=cv.width,x=cv.getContext('2d'),im=x.createImageData(N,N),sky=SKIES[n%7],ox=n%997,oy=(n>>>9)%991;
const rnd=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+n|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),p=rnd(i,j),q=rnd(i,j+1);return(p+(rnd(i+1,j)-p)*s)*(1-t)+(q+(rnd(i+1,j+1)-q)*s)*t};
const fog=(a,b,o)=>{let v=0,m=.5;while(o--){v+=m*noise(a,b);a=a*2+7.3;b=b*2+3.1;m/=2}return v};
const lean=((n>>>5)%100/100-.5)*.7,wide=1.1+(n>>>13)%100/70,sun=[.15+(n>>>7)%70/100,.25+(n>>>17)%55/100],flip=n>>>20&1,sea=(n>>>22)%4==0?.62:2;
for(let j=0;j<N;j++)for(let i=0;i<N;i++){let u=i/N,v=j/N,below=v>sea;if(below)v=sea-(v-sea)*1.2;const w=fog(u*2+ox,v*3+oy,3),c=fog(u*wide+w*1.5+ox,(v+u*lean)*4.4+w*1.5+oy,5);
const d=Math.hypot((u-sun[0])*1.1,v-sun[1]),glow=Math.exp(-d*d*9);let k=(flip?1-v:v)*.42+(c-.3)*1.25+glow*.34-.06;if(below)k=k*.8+noise(u*9+ox,j*.75)*.16-.05;k=Math.max(0,Math.min(.999,k))*3;
const a=sky[k|0],b=sky[(k|0)+1],f=k%1,o=(j*N+i)*4;for(let e=0;e<3;e++)im.data[o+e]=a[e]+(b[e]-a[e])*f;im.data[o+3]=255}
x.putImageData(im,0,0)};
const dusk=()=>{const cv=$('dusk'),W=cv.width,H=cv.height,x=cv.getContext('2d'),im=x.createImageData(W,H);
const R=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296},S=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),p=R(i,j),q=R(i,j+1);return(p+(R(i+1,j)-p)*s)*(1-t)+(q+(R(i+1,j+1)-q)*s)*t},F=(a,b)=>S(a,b)*.5+S(a*2+5,b*2+9)*.27+S(a*4+3,b*4+1)*.15+S(a*8,b*8+7)*.08;
const C=c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)),G=[[0,'#50528c'],[.28,'#61609f'],[.52,'#7468a6'],[.74,'#6985b8'],[.83,'#c2797e'],[.88,'#fe4623'],[.92,'#fe5a08'],[.95,'#b8473c'],[1,'#2b1720']].map(([p,c])=>[p,C(c)]),pink=C('#e8626f'),mauve=C('#94669f');
const mix=(a,b,f)=>a.map((v,e)=>v+(b[e]-v)*f),clip=v=>Math.max(0,Math.min(1,v));
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/W,v=j/H,w=F(u*3,v*5),y=clip(v+(w-.5)*.05*(v<.95));let k=1;while(k<G.length-1&&G[k][0]<y)k++;
let c=mix(G[k-1][1],G[k][1],clip((y-G[k-1][0])/(G[k][0]-G[k-1][0])));const z=F(u*2.2+w,(v-u*.32)*7+w*1.4),veil=clip((z-.42)*3.4)*clip((v-.05)*3)*clip((.9-v)*9);
c=mix(c,mix(mauve,pink,clip(v*1.5-.25+u*.15)),veil*.9);const o=(j*W+i)*4;im.data.set([...c,255],o)}
x.putImageData(im,0,0)};dusk();

/* ---------- the crate: thousands of records, but only the ones near the middle are built ---------- */
const crate=$('crate'),calm=matchMedia('(prefers-reduced-motion:reduce)'),small=matchMedia('(max-width:600px)').matches;
const store={get(k){try{return localStorage.getItem('shoegaze.'+k)}catch{return null}},set(k,v){try{localStorage.setItem('shoegaze.'+k,v)}catch{}}};
// Songs cut from their video, videos blocked here, and videos that failed today.
const dead=new Set(playlists.flatMap(p=>p.videos.filter(v=>v.blocked).map(v=>v.v)));
/* ---------- stars and grades: kept in this browser at once, and in the repo after "keep" ---------- */
let marks={};try{marks=JSON.parse(store.get('marks'))||{}}catch{}
const loved=s=>marks[s.id]?.star??s.loved??'',gradeOf=s=>marks[s.id]?.grade??s.grade??0;
// What the repo does not have yet.
const unsaved=()=>Object.entries(marks).flatMap(([id,m])=>{const s=byId.get(id);if(!s)return[];return[...(m.star!==undefined&&!m.star!==!s.loved?[`${m.star?'love':'unlove'} ${id}`]:[]),...(m.grade!==undefined&&m.grade!==(s.grade||0)?[`grade ${id} ${m.grade}`]:[])]});
const [STAR,STARRED,RANK]=$('icons').content.children;
function setMark(s,m){marks[s.id]={...marks[s.id],...m};store.set('marks',JSON.stringify(marks));for(const b of document.querySelectorAll(`[data-id="${s.id}"]`))b.classList.contains('star')?starFace(b,s):gradeFace(b,s);keep()}
function starFace(b,s){const on=!!loved(s);b.dataset.id=s.id;b.replaceChildren((on?STARRED:STAR).cloneNode(true));b.setAttribute('aria-pressed',on);b.title='favorite';b.setAttribute('aria-label',`Favorite: ${s.name}, ${s.title}`);b.onclick=()=>setMark(s,{star:loved(s)?'':new Date().toISOString()});return b}
function gradeFace(b,s){const g=gradeOf(s);b.dataset.id=s.id;b.replaceChildren(g?String(g):RANK.cloneNode(true));b.classList.toggle('set',!!g);b.title='grade';b.setAttribute('aria-label',`${g?`Grade ${g} of 10`:'Grade'}: ${s.name}, ${s.title}`);b.onclick=()=>rate(s);return b}
function rate(s){const g=gradeOf(s),give=n=>()=>{setMark(s,{grade:n});$('rate').close()};$('rate-h').textContent=s.name;$('rate-s').textContent=s.title;
$('rate-n').replaceChildren(...Array.from({length:10},(_,i)=>{const b=mk('button',{textContent:i+1,onclick:give(i+1)});b.setAttribute('aria-pressed',g===i+1);return b}));$('rate-none').hidden=!g;$('rate-none').onclick=give(0);$('rate').showModal()}
$('rate-close').onclick=()=>$('rate').close();$('rate').onclick=e=>{if(e.target===$('rate'))$('rate').close()};
// A link holds about 250 changes. The rest shows up again after the first ones are saved.
function keep(){const all=unsaved();$('keep').hidden=!all.length||!MINE.includes(list);$('keep').textContent=`${all.length} ${all.length>1?'changes':'change'} only in this browser. keep on github`;
$('keep').href='https://github.com/emersondemetrio/shoegaze/issues/new?title=wall&body='+encodeURIComponent(all.slice(0,250).join('\n'))}
const MINE=[{n:'favorites',name:'Favorites',videos:[],empty:'tap the star on a song and it lands here',get songs(){return[...byId.values()].filter(loved).sort((a,b)=>loved(b).localeCompare(loved(a))).map(s=>s.id)}},
{n:'best',name:'Best songs',videos:[],empty:'grade a song and it lands here',get songs(){return[...byId.values()].filter(gradeOf).sort((a,b)=>gradeOf(b)-gradeOf(a)||!!loved(b)-!!loved(a)||a.k.localeCompare(b.k,'en')).map(s=>s.id)}}];
const findList=n=>[...MINE,...own,...playlists].find(p=>String(p.n)===n);
// A song can be in many videos. Take one that plays here.
for(const r of everything)r.x=r.s.videos?.find(v=>!dead.has(v.v))||r.x;
const playable=r=>!!r?.x&&!dead.has(r.x.v);
var now=null,player=null,ready=false,running=false; // now: {recs, i, name}
var list=null,recs=[],els=[],at=-1,tick=0,settle=0,built=new Set(),toPaint=[],painting=0;
const skies=new Map();
function sky(name){let c=skies.get(name);if(!c){c=mk('canvas',{width:small?104:150,height:small?104:150});c.name=name;skies.set(name,c);toPaint.push(c);
if(skies.size>90)for(const [n,old] of skies){if(!old.isConnected&&old!==c){skies.delete(n);break}}}return c}
// One sky per frame, nearest first, so swiping stays smooth on a phone.
function paintNext(){painting=0;toPaint=toPaint.filter(c=>c.isConnected);if(!toPaint.length)return;const d=c=>Math.abs(+c.closest('li').dataset.i-at);toPaint.sort((a,b)=>d(a)-d(b));const c=toPaint.shift();paint(c,c.name);painting=requestAnimationFrame(paintNext)}
function build(i){const {s,x}=recs[i],disc=mk('div',{className:'disc'}),cover=mk('div',{className:'cover'},sky(s.artist),mk('b',{textContent:s.name,className:s.name.length>16?'long':''}),mk('span',{textContent:s.title}));
const n=seed(s.artist);cover.style.background=`rgb(${SKIES[n%7][1]})`;disc.style.setProperty('--c',['#ac6ca0','#7b8eb7','#d36a83','#f8574e'][n%4]);
els[i].append(mk('div',{className:'rec'+(playable(recs[i])?'':' cutout'),onclick:()=>i===at?$('play').click():tap(i)},disc,cover));built.add(i)}
// Measured across the whole crate: a rounded pixel per record adds up over thousands.
const step=()=>els.length>1?(els.at(-1).getBoundingClientRect().left-els[0].getBoundingClientRect().left)/(els.length-1):1;
let wide1=1,going=-1;
function go(i,jump){i=Math.max(0,Math.min(recs.length-1,i));going=i;crate.scrollTo({left:i*wide1,behavior:jump||calm.matches||Math.abs(i-at)>12?'auto':'smooth'})}
function draw(){tick=0;const p=crate.scrollLeft/wide1,from=Math.max(0,Math.floor(p)-7),to=Math.min(recs.length-1,Math.ceil(p)+7);
for(const i of [...built])if(i<from||i>to){els[i].replaceChildren();built.delete(i)}
for(let i=from;i<=to;i++){if(!built.has(i))build(i);const d=i-p,m=Math.abs(d),c=Math.max(-1,Math.min(1,d)),li=els[i];li.style.zIndex=100-Math.round(m*2);li.firstChild.style.transform=`translateX(${c*16}%) rotateY(${-c*48}deg)`}
show(Math.max(0,Math.min(recs.length-1,Math.round(p))));painting||=requestAnimationFrame(paintNext);place()}
crate.addEventListener('scroll',()=>{tick||=requestAnimationFrame(draw);clearTimeout(settle);settle=setTimeout(rest,160)},{passive:true});
// Some phones stop between two records. This nudges the crate to the nearest one.
let held=false;for(const [e,v] of [['touchstart',true],['touchend',false],['touchcancel',false]])crate.addEventListener(e,()=>{held=v;if(!v){clearTimeout(settle);settle=setTimeout(rest,200)}},{passive:true});
function rest(){if(held)return;going=-1;place();const off=crate.scrollLeft/wide1;if(Math.abs(off-Math.round(off))>.03)go(Math.round(off))}

// Puts the player on the record that plays, or below the buttons while you look at other records.
function place(){const tv=$('tv');if(!now||tv.hidden||!els.length){$('slot').hidden=true;return}
const here=now.recs===recs&&(at===now.i||going===now.i);if($('slot').hidden!==here)$('slot').hidden=here;let x,y,w,h;
if(here){const box=els[at].getBoundingClientRect(),size=box.height,view=document.documentElement.clientWidth,off=at===now.i?(now.i-crate.scrollLeft/wide1)*wide1:0;
w=Math.min(size*16/9,view);h=Math.max(200,w*9/16);x=(view-w)/2+(Math.abs(off)>2&&going!==now.i?off:0);y=box.top+scrollY+(size-h)/2}
else{const box=$('hole').getBoundingClientRect();x=box.left;y=box.top+scrollY;w=box.width;h=box.height}
tv.style.cssText=`left:${x}px;top:${y}px;width:${w}px;height:${h}px`}

/* ---------- what is in the middle ---------- */
function show(i){if(i===at)return;els[at]?.classList.remove('on');at=i;els[i].classList.add('on');const {s,x}=recs[i],q=encodeURIComponent(s.name+' '+s.title);
$('artist').textContent=s.name;$('song').textContent=s.title;$('album').textContent=[s.album,s.year].filter(Boolean).join(', ');
mute();
$('find').href='https://www.google.com/search?q='+encodeURIComponent(`shoegaze song "${s.title}" by band "${s.name}"${s.album?` ${s.album}`:''}${s.year?` ${s.year}`:''}`.replace('"title unknown" ',''));
const site=(name,search)=>[s.links?.[name],s.artistLinks?.[name]].find(u=>/^https:/.test(u||''))||search+q;
$('yt').href=x?`https://www.youtube.com/watch?v=${x.v}&t=${x.t}s`:'https://www.youtube.com/results?search_query='+q;
$('bc').href=site('bandcamp','https://bandcamp.com/search?q=');$('sp').href=(s.links?.spotify||'https://open.spotify.com/search/'+encodeURIComponent(`${s.title==='title unknown'?'':s.title} artist:"${s.name}"`.trim()));$('sc').href=site('soundcloud','https://soundcloud.com/search?q=');
starFace($('star'),s);gradeFace($('grade'),s);$('prev').disabled=!i;$('next').disabled=i===recs.length-1;face();
if(list)store.set('at.'+list.n,i);else if($('cat').dataset.l!==s.l){group(ABC.find(g=>g.some(x=>x.l===s.l)));catalogue()}
for(const b of $('cat').querySelectorAll('button[data-i]'))+b.dataset.i===i?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current')}

function mute(){const r=recs[at],ok=playable(r);$('play').disabled=!ok;document.body.classList.toggle('muted',!ok);$('oops').textContent=ok?'':document.body.classList.contains('bare')?'':r.x?'youtube does not play this one here':r.s.links?.spotify?'no video yet. spotify has it':'cut from the video for copyright'}

/* ---------- playlists and A to Z ---------- */
function mark(value){for(const b of $('strip').children){if(b.dataset.v!==String(value))b.removeAttribute('aria-current');else if(!b.hasAttribute('aria-current')){b.setAttribute('aria-current','true');$('strip').scrollTo({left:b.offsetLeft-($('strip').clientWidth-b.offsetWidth)/2,behavior:'auto'})}}}
// Playlists come in tens: pick a group on top, then a playlist below.
const TENS=[];for(const p of playlists){const g=Math.min(Math.ceil(p.n/10),Math.floor(playlists.length/10))-1;(TENS[g]??=[]).push(p)}
const label=g=>`${g[0].n}-${g.at(-1).n}`;
// A to Z works the same way: a group of letters, then the letter.
const ABC=['ABCDE','FGHIJ','KLMNO','PQRST','UVWXYZ','#'].map(g=>[...g].map(l=>({l,i:everything.findIndex(r=>r.s.l===l)})));
const span=g=>g.length>1?`${g[0].l}-${g.at(-1).l}`:g[0].l;
function group(g){$('tens').hidden=!g;if(!g){mark(own.includes(list)?'My playlists':list.name);return}mark(list?label(g):span(g));$('tens').replaceChildren(...g.map(p=>{const b=list?mk('button',{textContent:p.n,onclick:()=>visit(p)}):mk('button',{textContent:p.l,disabled:p.i<0,onclick:()=>go(p.i,true)});
b.setAttribute('aria-label',list?p.name:p.l==='#'?'Other letters':p.l);if(list?p===list:p.l===recs[at]?.s.l)b.setAttribute('aria-current','page');return b}))}
function open(next,start){list=next;at=-1;built.clear();toPaint=[];
recs=list?list.songs.map(id=>byId.get(id)).filter(Boolean).map(s=>({s,x:s.videos?.find(v=>list.videos.some(y=>y.v===v.v&&!y.blocked))||s.videos?.find(v=>!dead.has(v.v))||s.videos?.[0]})):everything;
const bare=list&&!recs.length;document.body.classList.toggle('bare',!!bare);
if(now&&now.name===list){const j=recs.findIndex(r=>r.s===now.recs[now.i].s);if(j>=0){now.recs=recs;now.i=j}}if(bare)recs=[{s:{id:'v'+list.n,artist:list.name,name:list.name,title:list.spotify?'not listed yet':'nothing here yet',l:'#'},x:null}];
els=recs.map((r,i)=>{const li=document.createElement('li');li.dataset.i=i;li.setAttribute('aria-label',r.s.name+', '+r.s.title);return li});crate.replaceChildren(...els);wide1=step();
$('mode-lists').setAttribute('aria-pressed',!!list);$('mode-all').setAttribute('aria-pressed',!list);
$('strip').replaceChildren(...(list?MINE:[]).map(p=>mk('button',{textContent:p.name,onclick:()=>visit(p)})),...(list?[mk('button',{textContent:'My playlists',onclick:()=>openShelf(true)})]:[]),...(list?TENS:ABC).map(g=>mk('button',{textContent:list?label(g):span(g),onclick:()=>g.length>1?group(g):go(g[0].i,true)})));
for(const b of $('strip').children){b.dataset.v=b.textContent;if(list&&/\d/.test(b.textContent))b.setAttribute('aria-label','Playlists '+b.textContent)}
$('list-name').textContent=list?list.name:'All songs';$('list-size').textContent=bare?list.empty||'songs still to be listed':`${recs.length.toLocaleString('en')} ${recs.length===1?'song':'songs'}`;keep();
$('spot-open').hidden=!bare||!list.spotify;if(bare)$('spot-open').href='https://open.spotify.com/playlist/'+list.spotify;
store.set('mode',list?list.n:'all');if(list)store.set('list',list.n);delete $('cat').dataset.l;if(list){group(TENS.find(g=>g.includes(list)));catalogue()}
if(!start)start=Math.max(0,recs.findIndex(playable));crate.scrollLeft=start*wide1;draw()}
const shelf=()=>$('shelf-list').replaceChildren(...[...MINE,'my playlists',...own.filter(p=>!p.mix),'mixes i saved',...own.filter(p=>p.mix),'compilations',...playlists].map((p,at)=>{if(typeof p==='string')return mk('h3',{textContent:p});const fav=MINE.includes(p),num=typeof p.n==='number'?p.n:fav?at*5+4:seed(p.n)%97,c=SKIES[(num*3)%7].map(x=>`rgb(${x})`),i=fav?mk('i',{},(at?RANK:STARRED).cloneNode(true)):mk('i',{textContent:typeof p.n==='number'?p.n:p.name.match(/[\p{L}\p{N}]/u)[0].toUpperCase()});i.style.background=`radial-gradient(75% 55% at ${20+num*37%60}% ${35+num*23%40}%,${c[3]},transparent),linear-gradient(${num*47%360}deg,${c[1]},${c[2]})`;
const b=mk('button',{onclick:()=>{$('shelf').close();visit(p)}},i,mk('span',{},p.name,mk('small',{textContent:!p.songs.length?p.empty||'not listed yet':`${p.songs.length} ${p.songs.length===1?'song':'songs'}${p.videos.length&&p.videos.every(v=>v.blocked)?', youtube blocked in Brazil':''}`})));b.dataset.n=p.n;return b}));
// In A to Z the same button opens every song, at the letter you are on. Built the first time it is opened.
function allSongs(){const box=$('song-list');if(!box.children.length){let l='';box.append(...everything.flatMap((r,i)=>{const row=songRow(r,i,()=>{$('shelf').close();tap(i,true)});if(r.s.l===l)return[row];l=r.s.l;return[mk('h3',{textContent:l==='#'?'Other letters':l}),row]}))}
box.querySelector('[aria-current]')?.removeAttribute('aria-current');const here=box.querySelector(`[data-i="${at}"]`);here?.setAttribute('aria-current','true');return here}
$('shelf-open').onclick=()=>openShelf();
function openShelf(toMine){$('shelf-h').textContent=list?'playlists':'all songs';$('shelf-list').hidden=!list;$('song-list').hidden=!!list;
if(!list){const here=allSongs();$('shelf').showModal();here?.scrollIntoView({block:'center'});return}
shelf();for(const b of $('shelf-list').children)list&&b.dataset.n===String(list.n)?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current');$('shelf').showModal();if(toMine){$('shelf').scrollTop=0;$('shelf').scrollTop=$('shelf-list').querySelector('h3').offsetTop-70}else $('shelf-list').querySelector('[aria-current]')?.scrollIntoView({block:'center'})}
$('shelf-close').onclick=()=>$('shelf').close();$('shelf').onclick=e=>{if(e.target===$('shelf'))$('shelf').close()};
const visit=p=>{const h='#'+(p?p.n:'all');scrollTo({top:0});if(location.hash!==h)location.hash=h};
function songRow(r,i,onclick){const b=mk('button',{className:'pick',onclick},...(list?[mk('i',{textContent:i+1})]:[]),mk('div',{},r.s.name,mk('small',{textContent:r.s.title})));b.dataset.i=i;if(!playable(r))b.classList.add('off');return mk('div',{className:'row'},b,starFace(mk('button',{className:'star'}),r.s),gradeFace(mk('button',{className:'grade'}),r.s))}
function catalogue(){const pick=i=>()=>{tap(i,true);scrollTo({top:0,behavior:calm.matches?'auto':'smooth'})};
const item=(r,i)=>songRow(r,i,pick(i));
const l=list?'':recs[Math.max(at,0)].s.l;$('cat').dataset.l=l;$('cat-title').textContent=list?list.name:l==='#'?'Other letters':l;
$('cat').replaceChildren(...recs.map((r,i)=>list||r.s.l===l?item(r,i):null).filter(Boolean))}
function route(){const h=location.hash.slice(1)||store.get('mode')||'',p=findList(h);
if(h==='all')open(null,0);else{const q=p||playlists.find(x=>x.songs.length&&!x.videos.every(v=>v.blocked))||playlists[0];open(q,MINE.includes(q)?0:Math.max(0,Math.min(+store.get('at.'+q.n)||0,q.songs.length-1)))}}
addEventListener('hashchange',()=>{route();scrollTo({top:0})});

/* ---------- the player is YouTube's own, always in sight. it loads on the first play ---------- */
const isNow=()=>now&&recs[at]?.s===now.recs[now.i].s;
function face(){const live=running&&isNow();document.body.classList.toggle('playing',!!live);$('play').setAttribute('aria-label',live?'Pause':'Play')}
const start=()=>{const x=now.recs[now.i].x;player.loadVideoById({videoId:x.v,startSeconds:x.t})};
function play(from,i,name){now={recs:from,i,name};const {s}=from[i];$('tv').hidden=false;$('playing').textContent=`playing: ${s.name}, ${s.title}`;
if(ready)start();else loadPlayer();face();place()}
// Loaded ahead of time, so that the first tap plays at once.
function loadPlayer(){if(window.onYouTubeIframeAPIReady)return;
window.onYouTubeIframeAPIReady=()=>{player=new YT.Player('player',{playerVars:{playsinline:1,rel:0},events:{onReady(){ready=true;if(now)start()},
onStateChange(e){running=e.data===1||e.data===3;face();if(e.data===0)after()},
onError(){running=false;const r=now.recs[now.i];dead.add(r.x.v);$('tv').hidden=true;for(const i of built)els[i].firstChild.classList.toggle('cutout',!playable(recs[i]));mute();face();$('playing').textContent=`youtube does not play ${r.s.name} here`;after()}}})};
document.head.append(mk('script',{src:'https://www.youtube.com/iframe_api'}))}
// One tap on a song plays it. A song that cannot play is only shown.
function tap(i,jump){go(i,jump);if(playable(recs[i])){if(now?.recs[now.i]?.s===recs[i].s&&running)return;play(recs,i,list)}}
const nextFrom=(from,i,by)=>{do i+=by;while(from[i]&&!playable(from[i]));return from[i]?i:-1};
function after(){const i=nextFrom(now.recs,now.i,1);if(i<0)return;const follow=now.recs===recs&&isNow();play(now.recs,i,now.name);if(follow)go(i)}
// While a song plays, back and next change the song. Otherwise they only flip the records.
function turn(by){if(running&&isNow()){const i=nextFrom(recs,at,by);if(i<0)return;play(recs,i,list);go(i)}else go(at+by)}
setInterval(()=>{const x=now?.recs[now.i].x;if(!ready||!x||player.getPlayerState?.()!==1)return;const t=player.getCurrentTime();if(t>=x.e&&t<x.e+5)after()},500);
$('playing').onclick=()=>{if(!now)return;if(now.recs!==recs){if(now.name)store.set('at.'+now.name.n,now.i);const same=()=>{if(now.recs===recs)go(now.i,true)};open(now.name,now.i);history.replaceState(null,'','#'+(now.name?now.name.n:'all'));same()}else go(now.i);scrollTo({top:0,behavior:calm.matches?'auto':'smooth'})};
$('play').onclick=()=>{if(!playable(recs[at]))return;if(!isNow())play(recs,at,list);else if(ready)running?player.pauseVideo():player.playVideo()};
$('prev').onclick=()=>turn(-1);$('next').onclick=()=>turn(1);
$('any').onclick=()=>{if(!recs.some((r,i)=>i!==at&&playable(r)))return;let i;do i=Math.floor(Math.random()*recs.length);while(recs.length>1&&(i===at||!playable(recs[i])));const was=running&&isNow();go(i,true);if(was)play(recs,i,list)};
$('to-list').onclick=()=>$('index').scrollIntoView({behavior:calm.matches?'auto':'smooth'});
$('mode-all').onclick=()=>visit(null);$('mode-lists').onclick=()=>{if(!list)visit(findList(store.get('list'))||playlists.find(x=>x.songs.length&&!x.videos.every(v=>v.blocked)))};
crate.addEventListener('keydown',e=>{const m={ArrowLeft:-1,ArrowRight:1}[e.key];if(m){e.preventDefault();turn(m)}if(e.key==='Enter')$('play').click()});
// Only a real change of size moves the records. A phone's address bar sliding away does not.
let width=0;const sized=new ResizeObserver(()=>{const w=step();if(crate.clientWidth===width&&Math.abs(w-wide1)<.01)return;const i=Math.max(at,0);width=crate.clientWidth;wide1=w;crate.scrollLeft=i*wide1;draw()});sized.observe(crate);
new ResizeObserver(place).observe(document.body);
setTimeout(loadPlayer,900);
// The video covers the records on a phone, so a swipe over the song name flips them too.
let from=null;for(const id of ['now','ctl'])$(id).addEventListener('touchstart',e=>{from=e.touches[0]},{passive:true}),$(id).addEventListener('touchend',e=>{const t=e.changedTouches[0],dx=t.clientX-from?.clientX,dy=t.clientY-from?.clientY;if(Math.abs(dx)>45&&Math.abs(dx)>2*Math.abs(dy))go(at+(dx<0?1:-1))},{passive:true});
route();
}
