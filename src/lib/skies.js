// Each artist and each playlist gets a cover, always the same one, whatever colors the site has on: one of the looks of the photo page, a little faded.
export const seed=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);return(h^h>>>13)>>>0};
const SUNSET=[['#2b1720','#66629d','#ac6ca0','#f05c5e'],['#2e1b24','#7a3f6a','#f05c5e','#fe6a1c'],['#35305e','#6b81b4','#8e6ba3','#d36a83'],['#3b2f5c','#8e6ba3','#d36a83','#f8774e'],['#241420','#5b2c4a','#c2474e','#fe5402'],['#2c2a52','#66629d','#7b8eb7','#d99aa8'],['#2b1720','#4f4a82','#d36a83','#ff7a2a']].map(p=>p.map(c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16))));
// What colors.svelte.js put on: { night, skies, covers }, or nothing for the sunset.
let worn=null;export const wear=look=>{worn=look||null};
const rgb3=c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)),mid=(a,b,f)=>a.map((v,e)=>v+(b[e]-v)*f);
// Dark, middle, light, another one and the light that leaks in, of every look but the sunset (haze.js). Seven covers are made from each.
const TONES=['#3a0526 #ff2f6e #ffc3cf #c01fa8 #ff2a4a','#1b0b5c #ff3fa0 #fff06a #00b8d8 #ff7a1a','#04202e #1f7f94 #d9f5e4 #3a4fae #66d6c0','#6b5a78 #e9bfa6 #fffbee #b9a6dc #ffe2a8','#1f2a22 #8f8a4e #f3e3b4 #4f7a68 #d9682a','#0a0f1c #6d7c92 #f2f5fa #495a80 #aebfe0','#0a0d09 #7c4120 #cdb27c #4d5c36 #7a2c12','#040404 #5a5a5a #ededed #4a4a4a #3c3c3c','#2a0f3a #d03c78 #ffd3c2 #5f4fd0 #ff5a86','#544f9c #e884ac #fff1e2 #6fa3e8 #ffa98e','#0c0614 #a52a48 #ffa468 #3a3596 #fe5402','#4a0512 #ee1935 #fff0ec #c40f2c #fff4f0'].map(five=>{const [d,m,p,o,l]=five.split(' ').map(rgb3),n=mid(d,m,.08);
return[[n,o,m,p],[n,d,m,l],[o,mid(o,m,.5),m,p],[d,o,mid(m,p,.5),p],[n,mid(d,m,.5),m,l],[d,m,p,o],[n,o,mid(o,p,.5),m]]});
// The same faded print on all of them, so they look like one shelf.
const FADED=[...TONES.slice(0,11),SUNSET,...TONES.slice(11)].map(seven=>seven.map(four=>four.map(c=>mid(mid(c,Array(3).fill(c[0]*.3+c[1]*.59+c[2]*.11),.16),[92,70,96],.08))));
// Which look a name gets. Bands that made one of those records get their own. The others get one of the first twelve:
// a new look goes at the end of NAMES, and no cover changes because of it.
export const NAMES=['loveless','colour trip','souvlaki','treasure','stratosphere','nowhere','pipe dreams','around','pink haze','pastel','noise','sunset','seabed sunset'];
// And so do the covers of moods that have to look like their name.
const CLOUDS='#4f6fc0 #a79be6 #f6bfdc #fff4ec';
const OWN={'list dreamy':CLOUDS,'list electronic':'#06120e #0f3a2a #2f9a63 #b4f5c4',whirr:'pipe dreams','ringo deathstarr':'colour trip','sinking summer':'seabed sunset'};
export const lookOf=name=>OWN[name.toLowerCase()]??NAMES[(seed(name)>>>4)%12];
// The four colors of a cover. themed: in the colors that are on, for what belongs to the site and not to a band. look: a chosen one, in place of the one that comes with the name.
// Or four colors of its own, from dark to light, as the real cover has them: '#3a3a3a #5f5f5f #7a7a7a #acacac'.
const fade=c=>mid(mid(c,Array(3).fill(c[0]*.3+c[1]*.59+c[2]*.11),.16),[92,70,96],.08),own=new Map(),ownOf=look=>{if(!own.has(look))own.set(look,look.split(' ').map(c=>fade(rgb3(c))));return own.get(look)};
export const tones=(name,themed,look=lookOf(name))=>{const n=seed(name);return look[0]==='#'&&!themed?ownOf(look):themed?(worn?.covers||SUNSET)[n%7]:FADED[NAMES.indexOf(look)][n%7]};
export const paint=(cv,name,themed,look)=>{const n=seed(name),N=cv.width,x=cv.getContext('2d'),im=x.createImageData(N,N),sky=tones(name,themed,look),ox=n%997,oy=(n>>>9)%991;
const rnd=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+n|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),p=rnd(i,j),q=rnd(i,j+1);return(p+(rnd(i+1,j)-p)*s)*(1-t)+(q+(rnd(i+1,j+1)-q)*s)*t};
const fog=(a,b,o)=>{let v=0,m=.5;while(o--){v+=m*noise(a,b);a=a*2+7.3;b=b*2+3.1;m/=2}return v};
const lean=((n>>>5)%100/100-.5)*.7,wide=1.1+(n>>>13)%100/70,sun=[.15+(n>>>7)%70/100,.25+(n>>>17)%55/100],flip=n>>>20&1,sea=(n>>>22)%4==0?.62:2;
for(let j=0;j<N;j++)for(let i=0;i<N;i++){let u=i/N,v=j/N,below=v>sea;if(below)v=sea-(v-sea)*1.2;const w=fog(u*2+ox,v*3+oy,3),c=fog(u*wide+w*1.5+ox,(v+u*lean)*4.4+w*1.5+oy,5);
const d=Math.hypot((u-sun[0])*1.1,v-sun[1]),glow=Math.exp(-d*d*9);let k=(flip?1-v:v)*.42+(c-.3)*1.25+glow*.34-.06;if(below)k=k*.8+noise(u*9+ox,j*.75)*.16-.05;k=Math.max(0,Math.min(.999,k))*3;
const a=sky[k|0],b=sky[(k|0)+1],f=k%1,o=(j*N+i)*4;for(let e=0;e<3;e++)im.data[o+e]=a[e]+(b[e]-a[e])*f;im.data[o+3]=255}
x.putImageData(im,0,0)};
// The sky behind the page. It never ends and never comes back: every mood has three skies, and each new one is
// a different blend of two of them with its colours turned a little, so it stays in its mood.
// One sky: [stops from top to bottom], near clouds, far clouds, how much cloud, and what else is in it.
// 1: it is up in the clouds (Dreamy), with big soft ones everywhere. 2: rows of signs fall through the fog, like on an old screen (Electronic).
const DUSKS={
none:[['#50528c,#61609f,#7468a6,#6985b8,#c2797e,#fe4623,#fe5a08,#b8473c','#e8626f','#94669f',.9],
['#3f3f7d,#5a4c93,#85589b,#a86a9c,#d97a72,#ff6a35,#ff8a2a,#b8553c','#f08a72','#6f5fae',.9],
['#3b4a86,#4a6aa6,#5f86b8,#8a86b8,#c86f8e,#f0405a,#fa4f30,#a83f48','#d9608c','#6a7fc0',.85]],
hazy:[['#66698c,#77769a,#8780a3,#9489a4,#a08d9f,#b3949a,#b58f8e,#7f5d68','#c9a9b4','#a9a6c6',.75],
['#5f7288,#6f8296,#8190a2,#93989f,#a39a9a,#b5a094,#b89a86,#80655f','#c4b7ae','#9db0c0',.75],
['#71658a,#836f94,#95799b,#a2849c,#b08d98,#bd9691,#ba8f86,#825b64','#d6b0ae','#a898c4',.75]],
dreamy:[['#5f7fc8,#7b92d6,#9a9edd,#b9a6df,#d5add9,#e6b3cf,#e9b6c6,#7f6f9c','#f6d3e6','#7ea2e2',1,1],
['#5a8ac6,#78a0d4,#98addc,#b6b2e0,#d2b3dc,#e6b6d2,#ecbccb,#7a719c','#f8dbe8','#86b6de',1,1],
['#7379cc,#8e8bd8,#ab9bde,#c6a6dc,#deadd4,#eab5ca,#efbfbf,#866d98','#fbd9e2','#8f9ce6',1,1]],
electronic:[['#060c0b,#08130f,#0b1d17,#0e2a20,#123a2b,#1b5a3f,#54d98b,#123526','#2a8a5c','#0f4a44',.55,2],
['#070b0f,#09141a,#0c2024,#0f2e2c,#134236,#1d6650,#6be0a4,#143a30','#2f8f78','#12464f',.55,2],
['#080c08,#0c160c,#112211,#173117,#1f4420,#2f6a30,#8fe06a,#203a1c','#4a8a3c','#14483a',.55,2]],
colorful:[['#3a3d9c,#6a3fae,#b8439a,#2f8fb8,#f0a03c,#ff4f6d,#ff7a1a,#b8473c','#ff5c8f','#25a0b0',1],
['#1f5f9e,#2387a4,#3f6fc0,#9a45b0,#f0508a,#ff7a3a,#ffa52a,#b8583c','#ffb04a','#7a4fd0',1],
['#7a2f8e,#b03a86,#e0566a,#d9803a,#3f9f9a,#e84a80,#ff6030,#a83f50','#38b0a8','#ff7a5a',1]],
dark:[['#0e0a16,#150f20,#1c1226,#24142a,#3a1722,#7c1f12,#b83408,#4a1c1a','#3d1a30','#271c40',.8],
['#080d18,#0d1524,#12202f,#182836,#262534,#4a1c30,#7a2030,#3a1824','#1c3a48','#1a2048',.8],
['#140812,#200c1a,#2c0f20,#381224,#4a1420,#8a1a18,#a82a10,#481a1c','#54182a','#1c1430',.8]],
melancholic:[['#26344f,#32466a,#415a80,#547294,#7389a3,#8b9cb0,#75859b,#434a60','#7f93b3','#3f5682',.85],
['#2c2f50,#3d4068,#52567f,#696f95,#8486a2,#9a98ae,#807e98,#48465f','#9a8fb0','#4a4c80',.85],
['#1f3a48,#2b4f5f,#3c6675,#527e8a,#728f98,#8fa2a4,#788c92,#434f5c','#86a5a8','#34607a',.85]]};
const hex=c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)),blend=(a,b,f)=>a.map((v,e)=>v+(b[e]-v)*f);
const luck=(n,k)=>{let h=Math.imul(n+1,374761393)+Math.imul(k+7,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
// Turns a colour around the grey axis, and makes it a little lighter or darker.
const turn=([r,g,b],rad,lum)=>{const c=Math.cos(rad),q=(1-c)/3,w=Math.sin(rad)*Math.sqrt(1/3),d=c+q;return[r*d+g*(q-w)+b*(q+w),r*(q+w)+g*d+b*(q-w),r*(q-w)+g*(q+w)+b*d].map(v=>Math.max(0,Math.min(255,v*lum)))};
// Sky number n of a mood: [stops, near clouds, far clouds, how much cloud].
const skyOf=(skies,n)=>{const [a,near,far,much,puff]=skies[n%3],[b,near2,far2]=skies[(n+1+(luck(n,1)>.5))%3],f=luck(n,2)*.5,rad=(luck(n,3)-.5)*.55,lum=.93+luck(n,4)*.12,one=(x,y)=>turn(blend(hex(x),hex(y),f),rad,lum),bs=b.split(',');
return[[...a.split(',').map((c,k)=>one(c,bs[k])),hex(worn?.night||'#2b1720')],one(near,near2),one(far,far2),much,puff]};
const AT=[0,.28,.52,.74,.83,.88,.92,.95,1];
// `at` is the time in steps: a new sky every 4 steps, clouds move a little with each one, unless `still`. `top` and `end`: only these rows.
export const dusk=(cv,mood,at=0,top=0,end=cv.height,still=false)=>{const skies=DUSKS[mood]||worn?.skies||DUSKS.none,i=Math.floor(at/4),[stops,near,far,much,puff]=skyOf(skies,i),[stops2,near2,far2]=skyOf(skies,i+1),go=at/4%1,move=still?0:at*.05;const W=cv.width,H=cv.height,x=cv.getContext('2d'),im=x.createImageData(W,end-top);
const R=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296},S=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),p=R(i,j),q=R(i,j+1);return(p+(R(i+1,j)-p)*s)*(1-t)+(q+(R(i+1,j+1)-q)*s)*t},F=(a,b)=>S(a,b)*.5+S(a*2+5,b*2+9)*.27+S(a*4+3,b*4+1)*.15+S(a*8,b*8+7)*.08;
// The signs: most columns have one row that falls, bright at its end. Every step they are a little lower.
const rain=(i,j,w)=>{const a=i>>2,b=Math.floor(j/5),n=8+R(a,5)*14,rows=H/5+n,p=(R(a,2)*rows+Math.round(at*(1+R(a,3)*2)))%rows,d=p-b;if(R(a,1)<.34||d<0||d>=n)return 0;const on=i%4<3&&j%5<4&&R(a*7+i%4,b*11+j%5)>.42;return(1-d/n)**1.5*(on?1:.2)*(d<1?1.5:1)*clip((w-.3)*3.2)};
const mix=blend,clip=v=>Math.max(0,Math.min(1,v));
const G=stops.map((c,k)=>[AT[k],mix(c,stops2[k],go)]),pink=mix(near,near2,go),mauve=mix(far,far2,go);
for(let j=top;j<end;j++)for(let i=0;i<W;i++){const u=i/W,v=j/H,x0=u+move,w=F(x0*3,v*5+move),y=clip(v+(w-.5)*.05*(v<.95));let k=1;while(k<G.length-1&&G[k][0]<y)k++;
let c=mix(G[k-1][1],G[k][1],clip((y-G[k-1][0])/(G[k][0]-G[k-1][0])));const z=F(x0*2.2+w,(v-u*.32)*7+w*1.4),veil=clip((z-.42)*3.4)*clip((v-.05)*3)*clip((.9-v)*9);
if(puff===1){const big=F(x0*1.5+w*1.5+3,(v+u*.14)*3.1+w*1.5+7),k=clip((big-.2)*1.55+(.5-v)*.16-clip((.3-v)*4)*.34)*2.6,ramp=[G[0][1],mix(G[1][1],G[3][1],.35),mix(G[4][1],pink,.25),pink],l=Math.floor(k);c=mix(c,mix(ramp[l],ramp[l+1],k-l),clip((.94-v)*9))}
c=mix(c,mix(mauve,pink,clip(v*1.5-.25+u*.15)),puff===1?0:veil*much);if(puff===2)c=mix(c,[190,255,205],clip(rain(i,j,w)*.5*clip(v*5+.25)*clip((.86-v)*6)));const o=((j-top)*W+i)*4;im.data.set([...c,255],o)}
x.putImageData(im,0,top)};
