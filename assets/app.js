'use strict';
const read=name=>fetch(`data/${name}.json`,{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(name);return r.json()});
Promise.all([read('songs'),read('links')]).then(([data,links])=>main(data.songs.map(s=>{const x=links[s.id]||{};return{...s,album:s.album||x.album,year:s.year||(s.album?undefined:x.year),links:{...x.links,...s.links},artistLinks:x.artistLinks}})))
.catch(e=>{console.error(e);document.getElementById('artist').textContent='the songs did not load. try again in a minute.'});
function main(songs){
const $=i=>document.getElementById(i),mk=(t,p={},...k)=>{const n=Object.assign(document.createElement(t),p);n.append(...k);return n};
const key=a=>a.replace(/^the\s+/i,'').replace(/^[^\p{L}\p{N}]+/u,'').normalize('NFKD').replace(/\p{M}/gu,'').toUpperCase();
const letter=a=>/^[A-Z]/.test(key(a))?key(a)[0]:'#';
const recs=songs.filter(s=>s.artist&&s.videos?.length).map(s=>({...s,k:key(s.artist),l:letter(s.artist)})).sort((a,b)=>(a.l=='#')-(b.l=='#')||a.k.localeCompare(b.k,'en'));
const seed=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);return(h^h>>>13)>>>0};
// Each artist gets a sky, always the same one, in colours read from one real sunset.
const SKIES=[['#2b1720','#66629d','#ac6ca0','#f05c5e'],['#2e1b24','#7a3f6a','#f05c5e','#fe6a1c'],['#35305e','#6b81b4','#8e6ba3','#d36a83'],['#3b2f5c','#8e6ba3','#d36a83','#f8774e'],['#241420','#5b2c4a','#c2474e','#fe5402'],['#2c2a52','#66629d','#7b8eb7','#d99aa8'],['#2b1720','#4f4a82','#d36a83','#ff7a2a']].map(p=>p.map(c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16))));
const paint=(cv,name)=>{const n=seed(name),N=150,x=cv.getContext('2d'),im=x.createImageData(N,N),sky=SKIES[n%7],ox=n%997,oy=(n>>>9)%991;
const rnd=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+n|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),p=rnd(i,j),q=rnd(i,j+1);return(p+(rnd(i+1,j)-p)*s)*(1-t)+(q+(rnd(i+1,j+1)-q)*s)*t};
const fog=(a,b,o)=>{let v=0,m=.5;while(o--){v+=m*noise(a,b);a=a*2+7.3;b=b*2+3.1;m/=2}return v};
const lean=((n>>>5)%100/100-.5)*.7,wide=1.1+(n>>>13)%100/70,sun=[.15+(n>>>7)%70/100,.25+(n>>>17)%55/100],flip=n>>>20&1,sea=(n>>>22)%4==0?.62:2;
for(let j=0;j<N;j++)for(let i=0;i<N;i++){let u=i/N,v=j/N,below=v>sea;if(below)v=sea-(v-sea)*1.2;const w=fog(u*2+ox,v*3+oy,3),c=fog(u*wide+w*1.5+ox,(v+u*lean)*4.4+w*1.5+oy,5);
const d=Math.hypot((u-sun[0])*1.1,v-sun[1]),glow=Math.exp(-d*d*9);let k=(flip?1-v:v)*.42+(c-.3)*1.25+glow*.34-.06;if(below)k=k*.8+noise(u*9+ox,j*.75)*.16-.05;k=Math.max(0,Math.min(.999,k))*3;
const a=sky[k|0],b=sky[(k|0)+1],f=k%1,o=(j*N+i)*4;for(let e=0;e<3;e++)im.data[o+e]=a[e]+(b[e]-a[e])*f;im.data[o+3]=255}
x.putImageData(im,0,0);cv.done=1};
const dusk=()=>{const cv=$('dusk'),W=cv.width,H=cv.height,x=cv.getContext('2d'),im=x.createImageData(W,H);
const R=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296},S=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),p=R(i,j),q=R(i,j+1);return(p+(R(i+1,j)-p)*s)*(1-t)+(q+(R(i+1,j+1)-q)*s)*t},F=(a,b)=>S(a,b)*.5+S(a*2+5,b*2+9)*.27+S(a*4+3,b*4+1)*.15+S(a*8,b*8+7)*.08;
const C=c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)),G=[[0,'#50528c'],[.28,'#61609f'],[.52,'#7468a6'],[.74,'#6985b8'],[.83,'#c2797e'],[.88,'#fe4623'],[.92,'#fe5a08'],[.95,'#b8473c'],[1,'#2b1720']].map(([p,c])=>[p,C(c)]),pink=C('#e8626f'),mauve=C('#94669f');
const mix=(a,b,f)=>a.map((v,e)=>v+(b[e]-v)*f),clip=v=>Math.max(0,Math.min(1,v));
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/W,v=j/H,w=F(u*3,v*5),y=clip(v+(w-.5)*.05*(v<.95));let k=1;while(k<G.length-1&&G[k][0]<y)k++;
let c=mix(G[k-1][1],G[k][1],clip((y-G[k-1][0])/(G[k][0]-G[k-1][0])));const z=F(u*2.2+w,(v-u*.32)*7+w*1.4),veil=clip((z-.42)*3.4)*clip((v-.05)*3)*clip((.9-v)*9);
c=mix(c,mix(mauve,pink,clip(v*1.5-.25+u*.15)),veil*.9);const o=(j*W+i)*4;im.data.set([...c,255],o)}
x.putImageData(im,0,0)};dusk();
const crate=$('crate'),els=recs.map((r,i)=>{const disc=mk('div',{className:'disc'}),cover=mk('div',{className:'cover'},mk('canvas',{width:150,height:150}),mk('b',{textContent:r.artist,className:r.artist.length>16?'long':''}),mk('span',{textContent:r.title})),rec=mk('div',{className:'rec',onclick:()=>i==at?$('play').click():go(i)},disc,cover);
disc.style.setProperty('--c',['#ac6ca0','#7b8eb7','#d36a83','#f8574e'][seed(r.artist)%4]);const li=mk('li',{},rec);li.setAttribute('aria-label',r.artist+', '+r.title);return li});
crate.append(...els);
let at=-1,tick=0,on=-1,player=null,ready=false,running=false;
/* The player is YouTube's own, always in sight. It loads on the first play. */
const face=()=>{const live=running&&on===at;document.body.classList.toggle('playing',live);$('play').setAttribute('aria-label',live?'Pause':'Play')};
const start=()=>{const x=recs[on].videos[0];player.loadVideoById({videoId:x.v,startSeconds:x.t})};
function play(i){on=i;$('oops').textContent='';$('screen').hidden=false;if(ready)start();else if(!window.onYouTubeIframeAPIReady){
window.onYouTubeIframeAPIReady=()=>{player=new YT.Player('player',{playerVars:{playsinline:1,rel:0},events:{onReady(){ready=true;start()},
onStateChange(e){running=e.data===1||e.data===3;face();if(e.data===0)after()},
onError(){running=false;face();$('oops').textContent='youtube will not play this one here. use the youtube link below.'}}})};
document.head.append(mk('script',{src:'https://www.youtube.com/iframe_api'}))}}
const after=()=>{if(on+1<recs.length){const i=on+1;if(at===on)go(i);play(i)}};
const turn=i=>{const was=running;go(i);if(was)play(i)};
/* A song in a long mix ends where the next one starts. */
setInterval(()=>{const end=recs[on]?.videos[0].e;if(!ready||!end||player.getPlayerState?.()!==1)return;const t=player.getCurrentTime();if(t>=end&&t<end+5)after()},500);
const step=()=>els[1].offsetLeft-els[0].offsetLeft;
const calm=matchMedia('(prefers-reduced-motion:reduce)');
function go(i,jump){i=Math.max(0,Math.min(recs.length-1,i));crate.scrollTo({left:i*step(),behavior:jump||calm.matches||Math.abs(i-at)>12?'auto':'smooth'})}
function show(i){if(i==at)return;els[at]?.classList.remove('on');at=i;els[i].classList.add('on');const r=recs[i],q=encodeURIComponent(r.artist+' '+r.title);
$('artist').textContent=r.artist;$('song').textContent=r.title;$('album').textContent=[r.album,r.year].filter(Boolean).join(', ');$('oops').textContent='';
const video=r.videos[0],site=(name,search)=>[r.links?.[name],r.artistLinks?.[name]].find(x=>/^https:/.test(x||''))||search+q;
$('yt').href=`https://www.youtube.com/watch?v=${video.v}&t=${video.t}s`;$('bc').href=site('bandcamp','https://bandcamp.com/search?q=');$('sc').href=site('soundcloud','https://soundcloud.com/search?q=');face();
$('prev').disabled=!i;$('next').disabled=i==recs.length-1;
for(const b of $('az').children)b.textContent==r.l?b.setAttribute('aria-current','true'):b.removeAttribute('aria-current')}
function draw(){tick=0;const p=crate.scrollLeft/step();els.forEach((li,i)=>{const d=i-p,m=Math.abs(d);li.style.visibility=m>7?'hidden':'';if(m>7)return;const cv=li.querySelector('canvas');if(!cv.done)paint(cv,recs[i].artist);const c=Math.max(-1,Math.min(1,d));
li.style.zIndex=100-Math.round(m*2);li.firstChild.style.transform=`translateX(${c*16}%) translateZ(${-Math.min(m,1)*150}px) rotateY(${-c*48}deg)`});show(Math.max(0,Math.min(recs.length-1,Math.round(p))))}
crate.addEventListener('scroll',()=>{tick||=requestAnimationFrame(draw)});
$('az').append(...[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ#'].map(l=>{const i=recs.findIndex(r=>r.l==l);return mk('button',{textContent:l,disabled:i<0,onclick:()=>go(i)})}));
$('cat').append(...[...new Set(recs.map(r=>r.l))].map(l=>mk('section',{},mk('h3',{textContent:l}),...recs.map((r,i)=>r.l==l?mk('button',{onclick:()=>{go(i,true);scrollTo({top:0,behavior:calm.matches?'auto':'smooth'})}},r.artist,mk('small',{textContent:r.title})):null).filter(Boolean))));
$('play').onclick=()=>{if(on!==at)play(at);else if(ready)running?player.pauseVideo():player.playVideo()};$('prev').onclick=()=>turn(at-1);$('next').onclick=()=>turn(at+1);$('all').onclick=()=>$('index').scrollIntoView({behavior:calm.matches?'auto':'smooth'});$('any').onclick=()=>{let i;do i=Math.floor(Math.random()*recs.length);while(i==at);turn(i)};
crate.addEventListener('keydown',e=>{const m={ArrowLeft:-1,ArrowRight:1}[e.key];if(m){e.preventDefault();go(at+m)}if(e.key=='Enter')$('play').click()});
const wide=new ResizeObserver(()=>{const i=Math.max(at,0);crate.scrollLeft=i*step();draw()});wide.observe(crate);
crate.scrollLeft=8*step();draw()
}
