#!/usr/bin/env node
/**
 * Source of the nine Clinical Frailty Scale pictures (original drawings, not copies of the official pictograms).
 * One skeleton for all figures: person() takes joint positions and angles in degrees (0 = down, + = forward).
 * Canvas 120 x 104, ground line y = 110.
 * Usage: node scripts/cfs_figures.mjs   prints CFS_FIGURES; paste it into app/todua_preop_questionnaire_source.html
 */
const R=n=>Math.round(n*10)/10, rad=d=>d*Math.PI/180;
const add=(p,a,l)=>[p[0]+l*Math.sin(rad(a)),p[1]+l*Math.cos(rad(a))]; // 0=down, +=forward(right)
// tapered hull of two circles
function hull([x0,y0],r0,[x1,y1],r1){const dx=x1-x0,dy=y1-y0,d=Math.hypot(dx,dy)||.01,a=Math.atan2(dy,dx),b=Math.acos(Math.max(-1,Math.min(1,(r0-r1)/d)));
 const P=(x,y,r,t)=>`${R(x+r*Math.cos(t))} ${R(y+r*Math.sin(t))}`;
 return `M${P(x0,y0,r0,a+b)}A${r0} ${r0} 0 ${b<Math.PI/2?1:0} 1 ${P(x0,y0,r0,a-b)}L${P(x1,y1,r1,a-b)}A${r1} ${r1} 0 ${b>Math.PI/2?1:0} 1 ${P(x1,y1,r1,a+b)}Z`;}
function smooth(p){let s=`M${R(p[0][0])} ${R(p[0][1])}`;const n=p.length,g=i=>p[(i+n)%n];for(let i=0;i<n;i++){const[a,b,c,d]=[g(i-1),g(i),g(i+1),g(i+2)];s+=`C${R(b[0]+(c[0]-a[0])/6)} ${R(b[1]+(c[1]-a[1])/6)} ${R(c[0]-(d[0]-b[0])/6)} ${R(c[1]-(d[1]-b[1])/6)} ${R(c[0])} ${R(c[1])}`}return s+'Z';}
const C={top:'#2B7A84',topF:'#1F626C',cufF:'#184E56',topE:'#1D5F68',tr:'#3A4860',trF:'#5F6D86',trE:'#2A3548',shoe:'#1B2433',shoeF:'#3D485C',skin:'#E8BF9F',skinF:'#D3A381',skinE:'#CF9F7D',hair:'#A9B4C2',prop:'#64748B',propL:'#94A3B8'};
const CARE={top:'#B4C1D0',topF:'#9FAFC1',cufF:'#8A9CB1',topE:'#93A4B8',tr:'#9DADBF',trF:'#8595A9',trE:'#8596AB',shoe:'#74859B',shoeF:'#9AA9BC',skin:'#EAD5C5',skinF:'#E0C8B6',skinE:'#D3B8A4',hair:'#7F8FA4'};
const BEDP={...C,top:'#5E9FA8',topF:'#4B8790',topE:'#3F7F89',cufF:'#3F7F89'},PALE={...BEDP,skin:'#E6D2C2',skinE:'#CDB39F',hair:'#BCC5D0'};
const f=(d,c,x='')=>`<path d="${d}" fill="${c}"${x}/>`;
const group=(ds,c,e,w=1.6)=>(e?`<path d="${ds.join('')}" fill="${e}" stroke="${e}" stroke-width="${w}" stroke-linejoin="round"/>`:'')+f(ds.join(''),c);
const line=(d,w=3.2,c=C.prop)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const TH=23,SH=21,UA=16.5,FA=14.5;
function ik(a,t,l1,l2,s){const dx=t[0]-a[0],dy=t[1]-a[1];let d=Math.hypot(dx,dy);const m=l1+l2-.15;let T=t;if(d>m){T=[a[0]+dx*m/d,a[1]+dy*m/d];d=m}const base=Math.atan2(T[0]-a[0],T[1]-a[1]);const c=Math.acos((l1*l1+d*d-l2*l2)/(2*l1*d));const j=base+s*c;return[[a[0]+l1*Math.sin(j),a[1]+l1*Math.cos(j)],T];}
const rot=(x,y,a)=>`transform="translate(${R(x)} ${R(y)}) rotate(${R(a)})"`;
// smooth tapered limb along a rounded joint; round cap at start, flat end
function limb(p,j,e,r0,r1,r2,q=9){const L=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],d1=Math.hypot(j[0]-p[0],j[1]-p[1]),d2=Math.hypot(e[0]-j[0],e[1]-j[1]);
 const A=L(j,p,q/d1),B=L(j,e,q/d2),c=[[p,r0],[L(p,A,.5),(r0+r1)/2+.2]];for(const t of[0,.5,1]){const m=L(L(A,j,t),L(j,B,t),t);c.push([m,r1])}c.push([L(B,e,.5),(r1+r2)/2+.15],[e,r2]);
 const l=[],g=[];c.forEach(([m,w],k)=>{const a=c[Math.max(0,k-1)][0],b=c[Math.min(c.length-1,k+1)][0],n=Math.hypot(b[0]-a[0],b[1]-a[1]),x=(b[0]-a[0])/n,y=(b[1]-a[1])/n;l.push([m[0]+y*w,m[1]-x*w]);g.push([m[0]-y*w,m[1]+x*w])});
 const S=a=>{let o='';for(let k=0;k<a.length-1;k++){const z=a[Math.max(0,k-1)],b=a[k],c2=a[k+1],d=a[Math.min(a.length-1,k+2)];o+=`C${R(b[0]+(c2[0]-z[0])/6)} ${R(b[1]+(c2[1]-z[1])/6)} ${R(c2[0]-(d[0]-b[0])/6)} ${R(c2[1]-(d[1]-b[1])/6)} ${R(c2[0])} ${R(c2[1])}`}return o};const P=a=>`${R(a[0])} ${R(a[1])}`;
 return{d:`M${P(l[0])}${S(l)}L${P(g[6])}${S([...g].reverse())}A${r0} ${r0} 0 0 1 ${P(l[0])}Z`,edge:`M${P(l[1])}${S(l.slice(1))}M${P(g[1])}${S(g.slice(1))}`,full:`M${P(l[0])}${S(l)}M${P(g[0])}${S(g)}`};}
function shoe(p,a,c){return `<path ${rot(p[0],p[1],a)} d="M-3.9 -2.5C-4.8 0 -4.9 2.6 -4.5 4H10.2C11.3 4 11.3 2 9.9 1.3C7.4 .5 5.4 -.4 3.9 -2.7Z" fill="${c}"/>`;}
function leg(hip,l,pal,far){let knee,ank;if(l.to){[knee,ank]=ik(hip,l.to,TH,SH,1)}else{knee=add(hip,l.a[0],TH);ank=add(knee,l.a[1],SH)}
 const m=limb(hip,knee,ank,5.9,5.3,4.3,7);return shoe(ank,l.f||0,far?pal.shoeF:pal.shoe)+f(m.d,far?pal.trF:pal.tr)+(far?'':line(m.full,.9,pal.trE));}
function arm(sh,l,pal,far,grip){let el,wr;if(l.to){[el,wr]=ik(sh,l.to,UA,FA,-1)}else{el=add(sh,l.a[0],UA);wr=add(el,l.a[1],FA)}
 const ang=Math.atan2(wr[0]-el[0],wr[1]-el[1])*180/Math.PI,ha=l.h??ang;const tip=add(wr,ha,5),th=add(add(wr,ha,1.5),ha+48,4);
 const sk=far?pal.skinF:pal.skin;const hand=l.grip?f(hull(add(wr,ang,1),2.3,add(wr,ang,3.4),3),sk):f(hull(add(wr,ang,-.5),2,tip,2.3)+hull(add(wr,ha,1.2),1.2,th,1.1),sk);
 const m=limb(sh,el,add(wr,ang,-.4),5,4.1,3.3,8);const cf=line(`M${R(wr[0]-Math.cos(rad(ang))*2.7-Math.sin(rad(ang))*1)} ${R(wr[1]+Math.sin(rad(ang))*2.7-Math.cos(rad(ang))*1)}L${R(wr[0]+Math.cos(rad(ang))*2.7-Math.sin(rad(ang))*1)} ${R(wr[1]-Math.sin(rad(ang))*2.7-Math.cos(rad(ang))*1)}`,1.5,far?pal.cufF:pal.topE);
 return hand+f(m.d,far?pal.topF:pal.top)+(far?'':line(m.edge,1,pal.topE))+cf;}
function head(x,y,a,pal,s=1,shut=false){return `<g transform="translate(${R(x)} ${R(y)}) rotate(${R(a)}) scale(${s})"><path d="M5.2 -4C5.3 -2.8 5.2 -2 5.5 -1.2C6.2 .2 7.2 1.3 7.5 2C7.6 2.6 6.8 2.9 6 2.9C6.1 3.6 6.3 4 6 4.6C6 5.4 5.9 5.7 5.6 6.1C5.5 7.5 4.6 8.4 3 8.3C1.3 8.1 -.2 7.3 -1.5 6.3L-5 6C-7.2 3 -7.3 -1 -6.6 -3.5C-5.6 -7.5 -2.6 -8.6 .3 -8.6C3.4 -8.5 5.2 -6.5 5.2 -4Z" fill="${pal.skin}"/><path d="M5.4 -4.6C3.6 -5.3 1.7 -5 .8 -3.6C.2 -2.6 .3 -1.2 .1 .4L-1.2 .2C-3.2 -.6 -3.7 1 -2.9 2.7C-2.6 4 -3 5.5 -4 6.7C-6 6.9 -7.7 4 -7.9 .5C-8.2 -5 -5 -9.7 .3 -9.7C3.8 -9.7 6 -7.3 5.4 -4.6Z" fill="${pal.hair}"/><path d="M-2.3 .6C-.9 -.2 .1 .8 -.2 2.1C-.5 3.3 -1.6 3.8 -2.2 3.1" fill="${pal.skinE}"/>${shut?`<path d="M2.4 -.9Q3.4 .1 4.5 -.7" fill="none" stroke="#4A3F3A" stroke-width=".9"/>`:`<circle cx="3.6" cy="-1" r=".75" fill="#4A3F3A"/>`}</g>`;}
// trunk: hip -> neck along curved spine. lean = lower angle, up = upper angle (from vertical, forward +)
function spine(hip,lean,up,len=30){const pts=[];const n=10;let p=[hip[0],hip[1]];pts.push([p,lean]);for(let i=1;i<=n;i++){const t=(i-.5)/n;const a=lean+(up-lean)*t;p=[p[0]+len/n*Math.sin(rad(a)),p[1]-len/n*Math.cos(rad(a))];pts.push([p,lean+(up-lean)*i/n]);}return pts;}
function trunk(sp,pal,drop=7){const prof=[[0,7.2,6.8],[2,7,7.2],[4,7.1,7.4],[6,7.8,7.6],[8,7.6,7.2],[9.4,5.6,5.4]];const B=[],F=[];
 const at=i=>{const k=Math.floor(i),u=i-k,a=sp[k],b=sp[Math.min(k+1,10)];return[[a[0][0]+(b[0][0]-a[0][0])*u,a[0][1]+(b[0][1]-a[0][1])*u],a[1]+(b[1]-a[1])*u]};
 for(const[i,b,fr]of prof){const[q,a]=at(i);const nx=Math.cos(rad(a)),ny=Math.sin(rad(a));B.push([q[0]-nx*b,q[1]-ny*b]);F.push([q[0]+nx*fr,q[1]+ny*fr]);}
 const a=sp[0][1],h=sp[0][0],dn=[-Math.sin(rad(a))*drop,Math.cos(rad(a))*drop],nx=Math.cos(rad(a)),ny=Math.sin(rad(a));
 const b0=[h[0]-nx*6.7+dn[0],h[1]-ny*6.7+dn[1]],f0=[h[0]+nx*7+dn[0],h[1]+ny*7+dn[1]];const top=sp[10];
 return smooth([b0,...B,[top[0][0],top[0][1]+.6],...F.reverse(),f0]);}
function person(o){const pal=o.pal||C;const sp=spine(o.hip,o.lean,o.up,o.tl||30);const nk=sp[10][0];const sh=(()=>{const[q,a]=sp[8];return[q[0]-Math.cos(rad(a))*.4,q[1]-Math.sin(rad(a))*.4+1]})();
 const hd=[nk[0]+Math.sin(rad(o.neck))*9.4,nk[1]-Math.cos(rad(o.neck))*9.4];let s='';
 const parts={farArm:o.fa?arm(sh,o.fa,pal,true):'',farLeg:o.fl?leg([o.hip[0]+.6,o.hip[1]],o.fl,pal,true):'',nearLeg:o.nl?leg(o.hip,o.nl,pal,false):'',
  body:f(hull([nk[0]-(hd[0]-nk[0])*.2,nk[1]-(hd[1]-nk[1])*.2],3.6,hd,3.2),pal.skinE)+f(trunk(sp,pal,o.drop??7),pal.top)+f(hull([nk[0]-(hd[0]-nk[0])*.1,nk[1]-(hd[1]-nk[1])*.1],4.7,[nk[0]+(hd[0]-nk[0])*.1,nk[1]+(hd[1]-nk[1])*.1],4.3),pal.topE)+head(hd[0],hd[1],o.head||0,pal,.86,o.shut),nearArm:o.na?arm(sh,o.na,pal,false):''};
 return Object.assign(parts,{sh,nk,hd});}
const shadow=(x,w)=>`<ellipse cx="${x}" cy="110.8" rx="${w}" ry="1.7" fill="#E2E8F0"/>`;
const ord=(p,mid='')=>p.farArm+p.farLeg+p.nearLeg+p.body+mid+p.nearArm;
const FIGS={
1(){const p=person({hip:[56,66.5],lean:9,up:12,neck:18,head:0,nl:{a:[62,-12],f:-8},fl:{a:[-18,-58],f:48},na:{a:[-52,42],grip:1},fa:{a:[36,122],grip:1}});return shadow(52,30)+ord(p)},
2(){const p=person({hip:[58,63],lean:3,up:5,neck:12,head:0,nl:{to:[75,104.5],f:-14},fl:{to:[41.5,102.5],f:26},na:{a:[-28,2]},fa:{a:[24,52]}});return shadow(58,30)+ord(p)},
3(){const p=person({hip:[57,62.8],lean:2,up:6,neck:14,head:1,nl:{to:[48.5,104.5],f:12},fl:{to:[67.5,105.8],f:-3},na:{a:[2,14],grip:1},fa:{a:[-27,-8]}});
 const bag=`<path d="M57 78V76C57 70.5 65 70.5 65 76V78" fill="none" stroke="#B45309" stroke-width="1.8"/><path d="M54.5 77.5H67.5L68.8 91H53.2Z" fill="#D9A066"/>`;return shadow(60,24)+p.farArm+p.farLeg+p.nearLeg+p.body+`<g transform="translate(1.5 1.5)">${bag}</g>`+p.nearArm},
4(){const p=person({hip:[56,63.5],lean:4,up:22,neck:32,head:14,drop:6,nl:{to:[62,106]},fl:{to:[50,105]  ,f:6},na:{a:[8,20]},fa:{a:[-13,-3]}});return shadow(59,20)+ord(p)},
5(){const p=person({hip:[52,64],lean:8,up:28,neck:37,head:10,drop:6,nl:{to:[47,105.5],f:6},fl:{to:[59,106]},na:{to:[79,65],grip:1},fa:{a:[8,18]}});return shadow(60,26)+p.farArm+p.farLeg+p.nearLeg+p.body+line('M81.8 67L82.8 109',3.2)+line('M77.5 66.2H87',4)+p.nearArm},
6(){const c=person({pal:CARE,hip:[29,62.2],lean:3,up:10,neck:18,head:6,nl:{to:[33,106]},fl:{to:[23,106]},na:{to:[54,59]},fa:null,tl:31});
 const p=person({hip:[55,64.5],lean:12,up:39,neck:47,head:12,drop:6,nl:{to:[63,106]},fl:{to:[51.5,105.5],f:4},na:{to:[80,65.5],grip:1},fa:{to:[83,66],grip:1}});
 const w=line('M77.5 67.5H88Q91 67.5 91.7 70.5L99 105',3.4)+line('M84.5 68.5L79.5 105',3.4)+line('M82.5 86H95',2.8)+[79.5,99].map(x=>`<circle cx="${x}" cy="105.8" r="4.2" fill="${C.prop}"/><circle cx="${x}" cy="105.8" r="1.5" fill="#fff"/>`).join('');
 return shadow(60,46)+c.farLeg+c.nearLeg+c.body+p.farArm+p.farLeg+w+p.nearLeg+p.body+c.nearArm+p.nearArm},
7(){const c=person({pal:CARE,hip:[21,62.4],lean:8,up:14,neck:20,head:8,nl:{to:[26,106]},fl:{to:[12,105],f:10},na:{to:[43,58],grip:1},fa:null,tl:31});
 const p=person({hip:[62,75],lean:-4,up:36,neck:48,head:24,drop:1.5,nl:{to:[88,95.5],f:4},fl:null,na:{to:[79,69]},fa:null});
 const wh=`<circle cx="60" cy="92" r="17" fill="none" stroke="${C.prop}" stroke-width="3.2"/><circle cx="60" cy="92" r="12.8" fill="none" stroke="${C.propL}" stroke-width="1.4"/><circle cx="60" cy="92" r="2.6" fill="${C.prop}"/><circle cx="83" cy="105" r="4.4" fill="none" stroke="${C.prop}" stroke-width="2.6"/>`;
 const fr=line('M43.5 59.5L51.5 60.5L53.5 84H78',3.4)+line('M78 84L85 101H100',3)+line('M80 85L83 101',2.6);
 return shadow(56,50)+c.farLeg+c.nearLeg+c.body+fr+p.nearLeg+p.body+wh+line('M55 75.5H79V84',3)+p.nearArm+c.nearArm},
8(){const p=person({pal:BEDP,hip:[57,78],lean:-46,up:-38,neck:-40,head:-34,drop:3,na:{to:[67,70.5],h:80}});
 return shadow(60,54)+bedFrame()+f('M50 84L24 52L13 84Z','#E2E8F0')+line('M50 83L23 50',5,'#CBD5E1')+f('M15.5 48C13 42 19 36 24.5 39L38 53C41 57 37 62 32 60Z','#F4F7FA',' stroke="#B8C4D2" stroke-width="1"')
 +p.body+blanket('M48 90C47 79 50 73.5 56 72C64 71.5 70 69 76 66C82 63.5 87 68 92 73.5C96 76 98 71 102 71C106 71.5 108.5 78 108.5 90Q108.5 92 106.5 92H50Q48 92 48 90Z','M48 90C47 79 50 73.5 56 72L61 71.7C55.5 75 53 80 53 92H50Q48 92 48 90Z')+p.nearArm},
9(){const c=person({pal:CARE,hip:[53,75],lean:6,up:28,neck:36,head:20,drop:3,nl:{to:[63,106]},fl:{to:[57,106]},na:{a:[-8,80],h:92}});
 const p=person({pal:PALE,shut:true,hip:[67,78.5],lean:-82,up:-76,neck:-68,head:-70,drop:1,na:{a:[84,92],h:88}});
 const flip=x=>`<g transform="translate(150 0) scale(-1 1)">${x}</g>`;
 return shadow(60,54)+flip(line('M47 86V109',3,'#94A3B8')+c.farLeg+c.nearLeg+c.body)+bedFrame()+f('M14 80C12 73 17 69 23 70L37 73C41 75 41 82 37 83.5H17Z','#F4F7FA',' stroke="#B8C4D2" stroke-width="1"')
 +p.body+f('M12 84H107V90H12Z','#CBD5E1')+blanket('M49 90C48 79 49.5 71.5 54 69.8C62 67.8 74 69.5 86 72.5C93 73 97 75 101 72.5C105 71 108.5 75 108.5 90Q108.5 92 106.5 92H51Q49 92 49 90Z','M49 90C48 79 49.5 71.5 54 69.8L59 69C55 74 54 81 54 92H51Q49 92 49 90Z')+p.nearArm+flip(c.nearArm)}};
const bedFrame=()=>line('M9 56V109',3.6)+line('M112 72V109',3.6)+line('M9 97H112',4)+f('M12 84H107Q110 84 110 87V95H12Z','#CBD5E1');
const blanket=(a,b)=>f(a,'#8FB9C9')+f(b,'#C3DCE5');

const tidy = s => s.replace(/(\d)\.0(?=\D)/g, '$1').replace(/ (?=-)/g, ' ');
console.log('  const CFS_FIGURES = {');
for (const n of Object.keys(FIGS)) console.log(`    ${n}: '${tidy(FIGS[n]())}'${n === '9' ? '' : ','}`);
console.log('  };');
