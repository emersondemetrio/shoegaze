// Each artist gets a sky, always the same one, in colours read from one real sunset.
export const seed=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);h^=h>>>15;h=Math.imul(h,2246822507);return(h^h>>>13)>>>0};
export const SKIES=[['#2b1720','#66629d','#ac6ca0','#f05c5e'],['#2e1b24','#7a3f6a','#f05c5e','#fe6a1c'],['#35305e','#6b81b4','#8e6ba3','#d36a83'],['#3b2f5c','#8e6ba3','#d36a83','#f8774e'],['#241420','#5b2c4a','#c2474e','#fe5402'],['#2c2a52','#66629d','#7b8eb7','#d99aa8'],['#2b1720','#4f4a82','#d36a83','#ff7a2a']].map(p=>p.map(c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16))));
export const paint=(cv,name)=>{const n=seed(name),N=cv.width,x=cv.getContext('2d'),im=x.createImageData(N,N),sky=SKIES[n%7],ox=n%997,oy=(n>>>9)%991;
const rnd=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)+n|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296};
const noise=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),p=rnd(i,j),q=rnd(i,j+1);return(p+(rnd(i+1,j)-p)*s)*(1-t)+(q+(rnd(i+1,j+1)-q)*s)*t};
const fog=(a,b,o)=>{let v=0,m=.5;while(o--){v+=m*noise(a,b);a=a*2+7.3;b=b*2+3.1;m/=2}return v};
const lean=((n>>>5)%100/100-.5)*.7,wide=1.1+(n>>>13)%100/70,sun=[.15+(n>>>7)%70/100,.25+(n>>>17)%55/100],flip=n>>>20&1,sea=(n>>>22)%4==0?.62:2;
for(let j=0;j<N;j++)for(let i=0;i<N;i++){let u=i/N,v=j/N,below=v>sea;if(below)v=sea-(v-sea)*1.2;const w=fog(u*2+ox,v*3+oy,3),c=fog(u*wide+w*1.5+ox,(v+u*lean)*4.4+w*1.5+oy,5);
const d=Math.hypot((u-sun[0])*1.1,v-sun[1]),glow=Math.exp(-d*d*9);let k=(flip?1-v:v)*.42+(c-.3)*1.25+glow*.34-.06;if(below)k=k*.8+noise(u*9+ox,j*.75)*.16-.05;k=Math.max(0,Math.min(.999,k))*3;
const a=sky[k|0],b=sky[(k|0)+1],f=k%1,o=(j*N+i)*4;for(let e=0;e<3;e++)im.data[o+e]=a[e]+(b[e]-a[e])*f;im.data[o+3]=255}
x.putImageData(im,0,0)};
// The sky behind the page. A mood has its own: [stops from top to bottom], [near clouds], [far clouds], how much cloud.
const DUSKS={
none:['#50528c,#61609f,#7468a6,#6985b8,#c2797e,#fe4623,#fe5a08,#b8473c','#e8626f','#94669f',.9],
hazy:['#66698c,#77769a,#8780a3,#9489a4,#a08d9f,#b3949a,#b58f8e,#7f5d68','#c9a9b4','#a9a6c6',.75],
colorful:['#3a3d9c,#6a3fae,#b8439a,#2f8fb8,#f0a03c,#ff4f6d,#ff7a1a,#b8473c','#ff5c8f','#25a0b0',1],
dark:['#0e0a16,#150f20,#1c1226,#24142a,#3a1722,#7c1f12,#b83408,#4a1c1a','#3d1a30','#271c40',.8],
melancholic:['#26344f,#32466a,#415a80,#547294,#7389a3,#8b9cb0,#75859b,#434a60','#7f93b3','#3f5682',.85]};
const AT=[0,.28,.52,.74,.83,.88,.92,.95,1];
export const dusk=(cv,mood)=>{const[stops,near,far,much]=DUSKS[mood]||DUSKS.none;const W=cv.width,H=cv.height,x=cv.getContext('2d'),im=x.createImageData(W,H);
const R=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263);h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296},S=(a,b)=>{const i=Math.floor(a),j=Math.floor(b),u=a-i,v=b-j,s=u*u*(3-2*u),t=v*v*(3-2*v),p=R(i,j),q=R(i,j+1);return(p+(R(i+1,j)-p)*s)*(1-t)+(q+(R(i+1,j+1)-q)*s)*t},F=(a,b)=>S(a,b)*.5+S(a*2+5,b*2+9)*.27+S(a*4+3,b*4+1)*.15+S(a*8,b*8+7)*.08;
const C=c=>[1,3,5].map(k=>parseInt(c.slice(k,k+2),16)),G=(stops+',#2b1720').split(',').map((c,i)=>[AT[i],C(c)]),pink=C(near),mauve=C(far);
const mix=(a,b,f)=>a.map((v,e)=>v+(b[e]-v)*f),clip=v=>Math.max(0,Math.min(1,v));
for(let j=0;j<H;j++)for(let i=0;i<W;i++){const u=i/W,v=j/H,w=F(u*3,v*5),y=clip(v+(w-.5)*.05*(v<.95));let k=1;while(k<G.length-1&&G[k][0]<y)k++;
let c=mix(G[k-1][1],G[k][1],clip((y-G[k-1][0])/(G[k][0]-G[k-1][0])));const z=F(u*2.2+w,(v-u*.32)*7+w*1.4),veil=clip((z-.42)*3.4)*clip((v-.05)*3)*clip((.9-v)*9);
c=mix(c,mix(mauve,pink,clip(v*1.5-.25+u*.15)),veil*much);const o=(j*W+i)*4;im.data.set([...c,255],o)}
x.putImageData(im,0,0)};
