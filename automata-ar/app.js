// 종이 오토마타 AR — 2D 작품 통합 (증기기관 · 증기기관차 · 와이퍼 · 지게차)
// 받침판 인쇄 그림 4장을 한 인식 파일(target.mind)에 넣어, 비춘 받침판이 어느 작품인지 자동으로 알아봅니다.
import * as THREE from 'three';
import {MindARThree} from './lib/mindar/mindar-image-three.prod.js';
let showReal=true,showFlow=true,tcur=0;
const scene=new THREE.Group(),renderer={};          // 목업 코드가 쓰는 이름 (AR에서는 아래에서 다시 연결)
const S=new THREE.Group(),LO=new THREE.Group(),SREAL=[];
// ---------- 3D 목업(web5)과 같은 모델 코드 ----------
const EDGE=new THREE.LineBasicMaterial({color:0x2b2d31,transparent:true,opacity:.45});
const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.9,side:THREE.DoubleSide},o));
const PAPER=mat(0xf3efe4),PAPER2=mat(0xe6dfcd);
function add(geo,m,parent,edge=true){const o=new THREE.Mesh(geo,m);o.castShadow=o.receiveShadow=true;if(edge)o.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,30),EDGE));parent.add(o);return o}
function box(w,h,d,m,x,y,z,parent,edge){const o=add(new THREE.BoxGeometry(w,h,d),m,parent,edge);o.position.set(x,y,z);return o}
function cylX(r,len,m,x,y,z,parent,seg=24,open=false){const o=add(new THREE.CylinderGeometry(r,r,len,seg,1,open),m,parent);o.rotation.z=Math.PI/2;o.position.set(x,y,z);return o}
function cylZ(r,len,m,x,y,z,parent,seg=24,open=false){const o=add(new THREE.CylinderGeometry(r,r,len,seg,1,open),m,parent);o.rotation.x=Math.PI/2;o.position.set(x,y,z);return o}
function cylY(r,len,m,x,y,z,parent,seg=24,open=false){const o=add(new THREE.CylinderGeometry(r,r,len,seg,1,open),m,parent);o.position.set(x,y,z);return o}
function tube(pts,r,m,parent,seg=40){const c=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p)));return add(new THREE.TubeGeometry(c,seg,r,10,false),m,parent,false)}
function dotTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,2,32,32,30);gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
const DOT=dotTex();
function particles(n,color,size){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(n*3),3));
  const p=new THREE.Points(g,new THREE.PointsMaterial({size,color,map:DOT,transparent:true,depthWrite:false,toneMapped:false}));p.frustumCulled=false;return p}
const FLa=15,FLb=68,FLc=21,FLd=70;           // A5 와이퍼: 크랭크 15 · 연결대 68 · 흔들대 21 · 고정대 70 (15+70 ≤ 21+68)
function fourBarF(th){const Bx=FLa*Math.cos(th),By=FLa*Math.sin(th),dx=FLd-Bx,dy=-By,L=Math.hypot(dx,dy);
  const x=(FLb*FLb-FLc*FLc+L*L)/(2*L),h=Math.sqrt(Math.max(0,FLb*FLb-x*x));
  const Cx=Bx+dx*x/L-dy*h/L,Cy=By+dy*x/L+dx*h/L;return{Bx,By,Cx,Cy,psi:Math.atan2(Cy,Cx-FLd)}}
let FP0=1e9,FP1=-1e9;for(let i=0;i<720;i++){const p=fourBarF(i*Math.PI/360).psi;FP0=Math.min(FP0,p);FP1=Math.max(FP1,p)}
const F_OFF=18*Math.PI/180-FP0,F_MID=(FP0+FP1)/2;
let FCm=[0,0];for(let i=0;i<36;i++){const f=fourBarF(i*Math.PI/18);FCm[0]+=(f.Bx+f.Cx)/72;FCm[1]+=(f.By+f.Cy)/72}
const FAx=-55,FAy=29,FT=.25;            // A4 200 g: 크랭크 중심 A는 왼쪽·아래 가장자리에서 30 mm            // A4 받침판 왼쪽·아래 가장자리에서 46 mm                                   // 크랭크 중심 A (받침판 위 좌표)
const JAP=5*Math.cos(Math.PI/6),JHOLE=5.25,JBOSS=11,JBAR=8;
function hexPath(cx,cy){const p=new THREE.Path();for(let k=0;k<=6;k++){const a=Math.PI/6+k*Math.PI/3,x=cx+5*Math.cos(a),y=cy+5*Math.sin(a);k?p.lineTo(x,y):p.moveTo(x,y)}return p}
function circPath(cx,cy,r){const p=new THREE.Path();p.absarc(cx,cy,r,0,Math.PI*2,true);return p}
function rodShape(L,Rb,hw){const s=new THREE.Shape(),x=Math.sqrt(Rb*Rb-hw*hw),a=Math.atan2(hw,x);
  s.moveTo(x,hw);s.lineTo(L-x,hw);s.absarc(L,0,Rb,Math.PI-a,-(Math.PI-a),true);s.lineTo(x,-hw);s.absarc(0,0,Rb,-a,a,true);s.closePath();return s}
const PINK=new THREE.MeshStandardMaterial({color:0x111214,metalness:.3,roughness:.5});
function pinHead(parent,x,y,z,r){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.9,32).rotateX(Math.PI/2),PINK);o.position.set(x,y,z);parent.add(o);return o}
function barShape(L){const s=new THREE.Shape(),x=Math.sqrt(JBOSS*JBOSS-JBAR*JBAR),a=Math.atan2(JBAR,x);
  s.moveTo(x,JBAR);s.lineTo(L-x,JBAR);s.absarc(L,0,JBOSS,Math.PI-a,-(Math.PI-a),true);s.lineTo(x,-JBAR);s.absarc(0,0,JBOSS,-a,a,true);s.closePath();return s}
const flatMat=c=>mat(c),RELIEF=new THREE.MeshBasicMaterial({color:0x2C2C2A});
// 꽃잎 6장 + 칼집 끝 구멍 + 뚜껑 — parent 조각의 (x,y), z0 = 그 조각의 꽃잎이 나오는 면, dir = +1 위로 / -1 아래로, H = 세우는 높이
function petalJoint(parent,x,y,z0,dir,H,col){const g=new THREE.Group();g.position.set(x,y,z0);if(dir<0)g.rotation.x=Math.PI;parent.add(g);
  const SS=5,WW=SS*(1-H/JAP),M_=flatMat(col);
  for(let k=0;k<6;k++){const a=Math.PI/6+k*Math.PI/3;const d=new THREE.Mesh(new THREE.CircleGeometry(.5,12),RELIEF);d.position.set(5*Math.cos(a),5*Math.sin(a),.02);g.add(d)}
  for(let k=0;k<6;k++){const f=k*Math.PI/3;const G=new THREE.Group();G.position.set(JAP*Math.cos(f),JAP*Math.sin(f),0);G.rotation.z=f+Math.PI/2;g.add(G);
    const Hg=new THREE.Group();Hg.rotation.x=Math.PI/2;G.add(Hg);
    const b=new THREE.Shape();b.moveTo(-SS/2+.45,0);b.lineTo(SS/2-.45,0);b.lineTo(WW/2,H);b.lineTo(-WW/2,H);b.closePath();
    add(new THREE.ExtrudeGeometry(b,{depth:.12,bevelEnabled:false}),M_,Hg).position.z=-.12;
    const Tg=new THREE.Group();Tg.position.y=H;Tg.rotation.x=Math.PI/2;Hg.add(Tg);
    const t=new THREE.Shape();t.moveTo(-WW/2,0);t.lineTo(WW/2,0);t.lineTo(.25,JAP-H-.15);t.lineTo(-.25,JAP-H-.15);t.closePath();
    add(new THREE.ExtrudeGeometry(t,{depth:.12,bevelEnabled:false}),M_,Tg).position.z=-.12}
  const cap=add(new THREE.CylinderGeometry(8.5,8.5,FT,40).rotateX(Math.PI/2),flatMat(0xC9C6BB),g);cap.position.z=H+FT/2+.13;return g}
function mkWDisc(){const K=window.EXPORT_SCALE||1,c=document.createElement('canvas');c.width=c.height=832*K;const g=c.getContext('2d'),C=416,k=8;g.scale(K,K);
  g.fillStyle='#dfe3e8';g.fillRect(0,0,832,832);
  g.fillStyle='#c3c9d0';g.beginPath();g.arc(C,C,45*k,0,Math.PI*2);g.arc(C,C,31*k,0,Math.PI*2,true);g.fill();
  g.strokeStyle='#5b636c';g.lineWidth=1.6*k;for(let i=0;i<20;i++){const a=i*Math.PI/10;g.beginPath();g.moveTo(C+35*k*Math.cos(a),C+35*k*Math.sin(a));g.lineTo(C+42*k*Math.cos(a),C+42*k*Math.sin(a));g.stroke()}
  g.fillStyle='#6f767e';g.beginPath();for(let i=0;i<60;i++){const a=i*Math.PI/30,r=i%2?27:24.5;i?g.lineTo(C+r*k*Math.cos(a),C+r*k*Math.sin(a)):g.moveTo(C+r*k*Math.cos(a),C+r*k*Math.sin(a))}g.closePath();g.fill();   // 웜휠 톱니 (30개)
  g.fillStyle='#aab0b8';g.beginPath();g.arc(C,C,22.5*k,0,Math.PI*2);g.fill();
  g.strokeStyle='#8a939c';g.lineWidth=4*k;for(let i=0;i<4;i++){const a=i*Math.PI/2+Math.PI/4;g.beginPath();g.moveTo(C+7*k*Math.cos(a),C+7*k*Math.sin(a));g.lineTo(C+21*k*Math.cos(a),C+21*k*Math.sin(a));g.stroke()}
  g.strokeStyle='#33373c';g.lineWidth=12*k;g.lineCap='round';g.beginPath();g.moveTo(C,C);g.lineTo(C+FLa*k,C);g.stroke();   // 크랭크 팔 인쇄
  g.fillStyle='#4a4f56';g.beginPath();g.arc(C,C,8*k,0,Math.PI*2);g.fill();
  g.fillStyle='#6b7179';g.font='600 '+(3.4*k)+'px "Noto Sans KR",sans-serif';g.textAlign='center';g.fillText('웜휠 · 크랭크',C,C+29.5*k);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.repeat.set(1/104,1/104);t.offset.set(.5,.5);return t}
const W_DISC=mkWDisc();
function mkWTex(){const K=window.EXPORT_SCALE||1,c=document.createElement('canvas');c.width=840*K;c.height=592*K;const g=c.getContext('2d');g.scale(K,K);
  const WS=.74,DX=FAx+FLd,DY=FAy,X0=x=>(x+105)*4,X=x=>X0(DX+(x-40.5)*WS),Y=y=>(148-(DY+(y-49)*WS))*4;   // A5: 인쇄 단위 → mm 0.74배
  g.fillStyle='#f5f3ee';g.fillRect(0,0,840,592);
  const poly=(pts,fill)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.closePath();g.fillStyle=fill;g.fill()};
  poly([[-6,-40],[230,-40],[230,44],[-2,44]],'#2f5f9e');                                        // 보닛 (빨간 차)
  poly([[-2,44],[230,44],[230,50],[0,52]],'#244a7d');
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=6;g.beginPath();g.moveTo(X(30),Y(4));g.quadraticCurveTo(X(60),Y(30),X(150),Y(38));g.stroke();
  poly([[0,52],[230,50],[230,58],[2,60]],'#1d1f22');                                        // 카울 (검은 그릴)
  for(let x=8;x<230;x+=8){g.fillStyle='#34383d';g.fillRect(X(x),Y(57),9,Y(53)-Y(57))}
  poly([[2,60],[230,58],[214,188],[0,188]],'#244a7d');                                     // 필러·지붕
  poly([[10,62],[222,62],[200,178],[4,178]],'#cfe0ec');                                    // 앞유리
  poly([[150,172],[166,172],[150,70],[138,70]],'rgba(255,255,255,.5)');
  poly([[80,150],[88,150],[76,100],[70,100]],'rgba(255,255,255,.35)');
  g.fillStyle='#2a2d31';g.fillRect(X(110),Y(178),X(124)-X(110),Y(166)-Y(178));               // 룸미러
  g.fillStyle='rgba(90,120,145,.18)';g.beginPath();g.moveTo(X0(DX),(148-DY)*4);g.arc(X0(DX),(148-DY)*4,90*4,-Math.PI*.59,-Math.PI*.083);g.closePath();g.fill();   // 닦이는 자리
  poly([[-6,40],[60,40],[60,52],[-4,52]],'#1d2024');for(let x=0;x<58;x+=6){g.fillStyle='#2c3035';g.fillRect(X(x),Y(51),7,Y(41)-Y(51))}
  g.fillStyle='rgba(255,255,255,.55)';g.font='500 11px "Noto Sans KR",sans-serif';g.fillText('카울 속 — 링크 통로',X(2),Y(41)-5);
  {let sd=7;const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;g.fillStyle='rgba(90,140,190,.45)';
   for(let i=0;i<140;i++){const u=rnd(),v=rnd(),y=66+108*v,xl=6+(4-6)*(y-62)/116+4,xr=222+(200-222)*(y-62)/116-4,x=xl+(xr-xl)*u;g.beginPath();g.ellipse(X(x),Y(y),1.6+rnd()*2,2.4+rnd()*2.4,0,0,Math.PI*2);g.fill()}}
  {const ox=FAx-21.5*.778,oy=FAy-21.5*.628,d=[Math.cos(2.25),Math.sin(2.25)];g.save();g.translate(X0(ox+d[0]*20),(148-(oy+d[1]*20))*4);g.rotate(-2.25);
   g.fillStyle='#3b3f45';g.fillRect(0,-36,40*4,72);g.fillStyle='#8c939b';g.fillRect(0,-38,16,76);g.fillStyle='#1d1f22';g.fillRect(38*4,-14,20,28);
   for(let x=24;x<36*4;x+=18){g.fillStyle='#2a2d31';g.fillRect(x,-36,3,72)}g.restore();
   g.fillStyle='#6b665a';g.font='500 13px "Noto Sans KR",sans-serif';g.fillText('와이퍼 모터',X0(ox+d[0]*44)+28,(148-(oy+d[1]*44))*4)}
  g.fillStyle='#3b3f45';g.font='700 26px "Noto Sans KR",sans-serif';g.fillText('4절 링크 와이퍼',X0(-100),(148-138)*4);
  g.fillStyle='#8a8f95';g.font='500 17px "Noto Sans KR",sans-serif';g.fillText('원판 아래쪽을 잡고 돌려요',X0(-100),(148-130)*4);
  g.fillStyle='#b0b4b9';g.font='15px "Noto Sans KR",sans-serif';g.fillText('실제 차는 모터가',X0(-100),(148-123.5)*4);g.fillText('원판(웜휠)을 돌려요',X0(-100),(148-119)*4);
  const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.repeat.set(1/210,1/148);t.offset.set(.5,0);return t}
const W_TEX2=mkWTex();
function buildWiperFlat(){
  // A5 200 g. 받침판·흔들대 = 한 장(0.25), 크랭크 원판·연결대 = 두 장 겹침(0.5)
  const G=new THREE.Group();scene.add(G);G.visible=false;G.rotation.x=-Math.PI/2;G.position.set(0,.6,74);
  const La=FLa,Lb=FLb,Lc=FLc,Ld=FLd,T1=FT,T2=2*FT,RD=45,SD=20,SL=41;
  const bs=new THREE.Shape();bs.moveTo(-105,0);bs.lineTo(105,0);bs.lineTo(105,148);bs.lineTo(-105,148);bs.closePath();
  bs.holes.push(hexPath(FAx,FAy));bs.holes.push(hexPath(FAx+Ld,FAy));
  for(const sy of[FAy-SD,FAy+SD]){const w=.45,p=new THREE.Path();p.moveTo(FAx-SL,sy-w);p.lineTo(FAx+SL,sy-w);p.lineTo(FAx+SL,sy+w);p.lineTo(FAx-SL,sy+w);p.closePath();bs.holes.push(p);
    for(const sx of[FAx-SL,FAx+SL]){const d=new THREE.Mesh(new THREE.CircleGeometry(.8,12),RELIEF);d.position.set(sx,sy,T1+.01);G.add(d)}}
  const bm=new THREE.Mesh(new THREE.ExtrudeGeometry(bs,{depth:T1,bevelEnabled:false,curveSegments:40}),mat(0xffffff,{map:W_TEX2}));bm.receiveShadow=true;G.add(bm);
  const PSIDE=mat(0xf7f3ea,{roughness:1});const Z1=T1+.1,ZD=Z1+T2,ZAcap=T1+(ZD-T1+.1)+T1+.13,Z2=ZAcap+.12,ZR=Z1;
  petalJoint(G,FAx,FAy,T1,1,ZD-T1+.1,0xf5f3ee);
  petalJoint(G,FAx+Ld,FAy,T1,1,ZR+T1-T1+.1,0x1d1f22);
  const A=new THREE.Group();A.position.set(FAx,FAy,0);G.add(A);
  // 크랭크 원판 지름 103 (두 장 겹침): 가운데 띠만 받침판 위, 위·아래는 일자 칼집으로 받침판 밑. 아래쪽 20 mm는 받침판 밖으로 나와 손으로 잡음
  const crank=new THREE.Group();A.add(crank);
  {renderer.localClippingEnabled=true;
   const cs=new THREE.Shape();cs.absarc(0,0,RD,0,Math.PI*2,false);cs.holes.push(circPath(0,0,JHOLE));cs.holes.push(hexPath(La,0));
   const geo=new THREE.ExtrudeGeometry(cs,{depth:T2,bevelEnabled:false,curveSegments:90});
   const zw=y=>74-y;
   const band=[new THREE.Plane(new THREE.Vector3(0,0,-1),zw(FAy-SD)),new THREE.Plane(new THREE.Vector3(0,0,1),-zw(FAy+SD))];
   const out=[new THREE.Plane(new THREE.Vector3(0,0,1),-zw(FAy-SD)),new THREE.Plane(new THREE.Vector3(0,0,-1),zw(FAy+SD))];
   for(const [pl,z,inter] of[[band,Z1,false],[out,-T2-.05,true]]){
     const m=new THREE.Mesh(geo,[mat(0xffffff,{map:W_DISC,roughness:1,clippingPlanes:pl,clipIntersection:inter}),mat(0xf7f3ea,{roughness:1,clippingPlanes:pl,clipIntersection:inter})]);m.position.z=z;m.castShadow=false;m.receiveShadow=true;crank.add(m);
     }
   petalJoint(crank,La,0,Z1+T2,1,Z2+T2+.1-(Z1+T2),0xdfe3e8)}
  const coup=new THREE.Group();A.add(coup);
  {const s_=barShape(Lb);s_.holes.push(circPath(0,0,JHOLE));s_.holes.push(circPath(Lb,0,JHOLE));
   add(new THREE.ExtrudeGeometry(s_,{depth:T2,bevelEnabled:false,curveSegments:40}),[mat(0xb9bec5,{roughness:1}),PSIDE],coup).position.z=Z2;
   box(Lb-30,2.2,.04,mat(0xe1e4e8),Lb/2,2,Z2+T2+.03,coup,false);box(Lb-30,.8,.04,mat(0x6f767e),Lb/2,-3.4,Z2+T2+.03,coup,false)}
  // 흔들대 + 와이퍼 팔 + 블레이드 (검정 인쇄 한 장) + 실물처럼 인쇄 무늬
  const rock=new THREE.Group();rock.position.set(Ld,0,0);A.add(rock);
  {const o=F_OFF,u=[Math.cos(o),Math.sin(o)],n=[-Math.sin(o),Math.cos(o)],R=11,hw=8,AL=76,BL0=40,BL1=92;
   const P=(t,k)=>[t*u[0]+k*n[0],t*u[1]+k*n[1]];
   const W=t=>t<24?8:t<AL-6?8-4.5*(t-24)/(AL-30):3.5;
   const tD=Math.sqrt(R*R-hw*hw),xb=tD;
   const ex=n[0]*hw-Lc,ey=n[1]*hw,b2=2*(u[0]*ex+u[1]*ey),c2=ex*ex+ey*ey-R*R,disc=b2*b2-4*c2;
   const s_=new THREE.Shape();s_.moveTo(...P(tD,-hw));
   for(let t=tD+4;t<BL0;t+=4)s_.lineTo(...P(t,-W(t)));
   s_.lineTo(...P(BL0,-W(BL0)));s_.lineTo(...P(BL0,-10.5));s_.lineTo(...P(BL1-3,-10.5));s_.lineTo(...P(BL1,-9));s_.lineTo(...P(BL1,-6));s_.lineTo(...P(BL1-3,-4.5));
   s_.lineTo(...P(AL,-3.5));s_.lineTo(...P(AL+3,0));s_.lineTo(...P(AL,3.5));
   if(disc>0){const tq=(-b2-Math.sqrt(disc))/2;for(let t=AL-4;t>tq;t-=4)s_.lineTo(...P(t,W(t)));s_.lineTo(...P(tq,hw));
     s_.absarc(Lc,0,R,Math.atan2(P(tq,hw)[1],P(tq,hw)[0]-Lc),Math.atan2(hw,-xb),false)}
   else{for(let t=AL-4;t>tD;t-=4)s_.lineTo(...P(t,W(t)));const cs=P(tD,hw);s_.lineTo(...cs);
     // 팔과 C 끝이 떨어져 있으면 흔들대 아래 변(y=-8)을 따라 C로 이어 줌
     s_.lineTo(Lc-xb,-hw);s_.absarc(Lc,0,R,Math.atan2(-hw,-xb),Math.atan2(hw,-xb)+2*Math.PI,false)}
   s_.lineTo(xb,hw);s_.absarc(0,0,R,Math.atan2(hw,xb),Math.atan2(P(tD,-hw)[1],P(tD,-hw)[0])+2*Math.PI,false);s_.closePath();
   s_.holes.push(circPath(0,0,JHOLE));s_.holes.push(hexPath(Lc,0));
   add(new THREE.ExtrudeGeometry(s_,{depth:T1,bevelEnabled:false,curveSegments:40}),[mat(0x222428,{roughness:1}),PSIDE],rock).position.z=ZR;
   const zt=ZR+T1+.03,strip=(t0,t1,k,w,c)=>{const b=box(t1-t0,w,.04,mat(c),0,0,zt,rock);b.rotation.z=o;b.position.set(...P((t0+t1)/2,k),zt);return b};
   strip(12,36,0,11,0x33363b);strip(14,34,0,1,0x55595f);                          // 스프링 덮개 + 이음선
   strip(36,AL-2,1.2,.8,0x4a4e54);                                                // 팔 윗면 하이라이트
   strip(BL0+1,BL1-2,-7.5,3.4,0x6f757c);                                          // 블레이드 프레임(은색)
   for(let t=BL0+6;t<BL1-4;t+=10)strip(t,t+2.5,-7.5,4.4,0xa8adb3);                // 프레임 마디
   strip(BL0+1,BL1-1,-10,1,0x0b0c0d);                                             // 고무날
   strip(AL-10,AL-1,0,5,0x3d4146);                                                 // 팔 끝 고리
   petalJoint(rock,Lc,0,ZR+T1,1,Z2+T2+.1-(ZR+T1),0x222428)}
  // ---------- 실제 부품 (실제 모습에서만): 와이퍼 모터 · 두 번째 피벗 · 평행 링크 · 조수석 와이퍼 — 종이 모형 위에 겹쳐 보임
  const X_=new THREE.Group();G.add(X_);X_.visible=false;
  const METL=mat(0xaab0b8,{metalness:.7,roughness:.32}),DARK=mat(0x1e2024,{metalness:.35,roughness:.45}),GLASSY=mat(0x9aa3ad,{metalness:.6,roughness:.3,transparent:true,opacity:.55,depthWrite:false});
  const motor=new THREE.Group();motor.position.set(FAx,FAy,0);X_.add(motor);
  // 높이: 바닥판 1.0~1.4 · 웜휠 1.4~3.6 · 웜 축 3.4 · 크랭크 팔 6~7.5 · 구동 링크 9~10.2 (종이 관절 뚜껑 ≈2.3보다 모두 위)
  add(new THREE.CylinderGeometry(25,25,.4,48).rotateX(Math.PI/2),DARK,motor).position.z=1.2;
  const wheelR=new THREE.Group();motor.add(wheelR);
  {const gs=new THREE.Shape();for(let i=0;i<60;i++){const a=i*Math.PI/30,r=i%2?19.5:17.6;i?gs.lineTo(r*Math.cos(a),r*Math.sin(a)):gs.moveTo(r*Math.cos(a),r*Math.sin(a))}gs.closePath();gs.holes.push(circPath(0,0,3));
   add(new THREE.ExtrudeGeometry(gs,{depth:2.2,bevelEnabled:false}),mat(0x9a7b45,{metalness:.55,roughness:.35}),wheelR).position.z=1.4;
   for(let i=0;i<4;i++){const b=box(12,2.4,.6,DARK,0,0,3.7,wheelR);const a=i*Math.PI/2+Math.PI/4;b.position.set(9*Math.cos(a),9*Math.sin(a),3.7);b.rotation.z=a}
   const ca=new THREE.Group();ca.position.z=6;wheelR.add(ca);const cs=rodShape(FLa,7,4.5);cs.holes.push(circPath(0,0,3));add(new THREE.ExtrudeGeometry(cs,{depth:1.5,bevelEnabled:false,curveSegments:32}),METL,ca);pinHead(ca,0,0,1.95,3.4);
   add(new THREE.CylinderGeometry(2.4,2.4,3.4,16).rotateX(Math.PI/2),METL,wheelR).position.set(FLa,0,8.9)}      // 볼 스터드 B
  const wormG=new THREE.Group();motor.add(wormG);
  const arm=new THREE.Group();arm.rotation.z=2.25;arm.position.set(-21.5*.778,-21.5*.628,0);wormG.add(arm);
  const worm=new THREE.Group();worm.position.z=3.4;arm.add(worm);
  {const pts=[];for(let t=-12;t<=14;t+=.25)pts.push(new THREE.Vector3(t,1.7*Math.cos(t*2.6),1.7*Math.sin(t*2.6)));
   worm.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),260,.55,6,false),mat(0xc6a15b,{metalness:.6,roughness:.3})));
   add(new THREE.CylinderGeometry(1.3,1.3,30,12).rotateZ(Math.PI/2),METL,worm).position.x=1}
  const body=add(new THREE.CylinderGeometry(9,9,40,28).rotateZ(Math.PI/2),mat(0x2f3338,{metalness:.5,roughness:.4}),arm);body.position.set(40,0,9.3);
  add(new THREE.CylinderGeometry(9.4,9.4,4,28).rotateZ(Math.PI/2),METL,arm).position.set(22,0,9.3);
  box(10,7,6,mat(0x111111),62,0,9.3,arm);box(5,18,15.5,DARK,18,0,8.1,arm);
  const shaft=add(new THREE.CylinderGeometry(3,3,6,20).rotateX(Math.PI/2),METL,X_);shaft.position.set(FAx,FAy,4.3);
  const dLink=new THREE.Group();X_.add(dLink);
  {const s4=rodShape(Lb,5.5,3);s4.holes.push(circPath(0,0,2.6));s4.holes.push(circPath(Lb,0,2.6));const m=add(new THREE.ExtrudeGeometry(s4,{depth:1.2,bevelEnabled:false,curveSegments:32}),METL,dLink);m.position.z=9;pinHead(dLink,0,0,10.7,3.2);pinHead(dLink,Lb,0,10.7,3.2)}
  const studC=add(new THREE.CylinderGeometry(2.4,2.4,8.4,16).rotateX(Math.PI/2),METL,X_);
  const D2x=FAx+Ld+50,D2y=FAy;   // 조수석 피벗
  // 조수석 피벗 하우징 + 흔들대 2
  add(new THREE.CylinderGeometry(7,7,3,28).rotateX(Math.PI/2),METL,X_).position.set(D2x,D2y,1.5);
  const rock2=new THREE.Group();rock2.position.set(D2x,D2y,0);X_.add(rock2);
  {const s2=barShape(Lc);s2.holes.push(circPath(0,0,3));add(new THREE.ExtrudeGeometry(s2,{depth:.8,bevelEnabled:false}),METL,rock2).position.z=3;
   const ball=add(new THREE.SphereGeometry(2.6,16,12),METL,rock2);ball.position.set(Lc,0,4.2)}
  // 평행 막대: 운전석 흔들대 C ↔ 조수석 흔들대 C2
  const link=new THREE.Group();X_.add(link);
  {const s3=rodShape(50,5,2.6);s3.holes.push(circPath(0,0,2.5));s3.holes.push(circPath(50,0,2.5));const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s3,{depth:.8,bevelEnabled:false,curveSegments:32}),METL);m.position.z=5;link.add(m);pinHead(link,50,0,6.3,3);
   add(new THREE.SphereGeometry(2.6,16,12),METL,link).position.set(0,0,4.8)}
  // 조수석 와이퍼 팔 + 블레이드 (실제 금속·고무)
  const arm2=new THREE.Group();arm2.position.set(D2x,D2y,0);X_.add(arm2);
  {const a2=new THREE.Group();a2.rotation.z=F_OFF;arm2.add(a2);
   add(new THREE.CylinderGeometry(6.5,6.5,4,28).rotateX(Math.PI/2),DARK,a2).position.z=2;
   const s=new THREE.Shape();s.moveTo(0,-5);s.lineTo(20,-4.5);s.lineTo(52,-2.6);s.lineTo(55,0);s.lineTo(52,2.6);s.lineTo(20,4.5);s.lineTo(0,5);s.closePath();
   add(new THREE.ExtrudeGeometry(s,{depth:1.6,bevelEnabled:false}),DARK,a2).position.z=.7;
   box(22,9,1.4,mat(0x2a2d32,{metalness:.4}),16,0,2.6,a2);
   const bl=new THREE.Group();bl.position.set(43,-6,0);a2.add(bl);
   box(36,3.2,1.6,mat(0x6f757c,{metalness:.6,roughness:.35}),0,0,1.6,bl);box(36,1.1,1.2,mat(0x0b0c0d),0,-2.2,.9,bl);
   for(let k=-2;k<=2;k++)box(2.4,4.6,1.9,METL,k*10,0,1.7,bl)}
  // 운전석 와이퍼 (실제) — 종이 팔 위에 겹침 (종이 관절 뚜껑 2.4 위 · 평행 막대 5 아래)
  const arm1=new THREE.Group();arm1.position.set(FAx+Ld,FAy,2.5);X_.add(arm1);
  {const a1=new THREE.Group();a1.rotation.z=F_OFF;arm1.add(a1);
   add(new THREE.CylinderGeometry(7,7,2.6,28).rotateX(Math.PI/2),DARK,a1).position.z=1.3;
   const s=new THREE.Shape();s.moveTo(0,-5.5);s.lineTo(24,-5);s.lineTo(72,-2.8);s.lineTo(76,0);s.lineTo(72,2.8);s.lineTo(24,5);s.lineTo(0,5.5);s.closePath();
   add(new THREE.ExtrudeGeometry(s,{depth:1.4,bevelEnabled:false}),DARK,a1).position.z=.4;
   box(26,9.5,1.2,mat(0x2a2d32,{metalness:.4}),18,0,1.9,a1);
   const bl=new THREE.Group();bl.position.set(66,-7.5,0);a1.add(bl);
   box(52,3.4,1.4,mat(0x6f757c,{metalness:.6,roughness:.35}),0,0,1.2,bl);box(52,1.2,1.1,mat(0x0b0c0d),0,-2.3,.6,bl);
   for(let k=-2;k<=2;k++)box(2.4,4.8,1.7,METL,k*12,0,1.3,bl)}
  // 빗방울 (흐름 켜면): 앞유리 인쇄 위, 블레이드가 지나간 자리는 지워짐
  {const wx=x=>FAx+FLd+(x-40.5)*.74,wy=y=>FAy+(y-49)*.74;const gp=[[10,62],[222,62],[200,178],[4,178]].map(([x,y])=>[Math.min(105,wx(x)),wy(y)]);
   const gs=new THREE.Shape();gp.forEach(([x,y],i)=>i?gs.lineTo(x,y):gs.moveTo(x,y));gs.closePath();
   const gm=new THREE.Mesh(new THREE.ShapeGeometry(gs),new THREE.MeshPhysicalMaterial({color:0x7fa8c8,transparent:true,opacity:.22,roughness:.05,metalness:.1,depthWrite:false}));gm.position.z=.3;X_.add(gm);
   for(let i=0;i<4;i++){const a=gp[i],b=gp[(i+1)%4];if(a[0]>=148&&b[0]>=148)continue;const d=Math.hypot(b[0]-a[0],b[1]-a[1]);const f=box(d,2.4,1.2,mat(0x111214),(a[0]+b[0])/2,(a[1]+b[1])/2,.9,X_);f.rotation.z=Math.atan2(b[1]-a[1],b[0]-a[0])}}
  const NDR=360,drops=particles(NDR,0x3f8fd6,3.2);drops.position.z=.6;X_.add(drops);
  const dXY=new Float32Array(NDR*2),dT=new Float32Array(NDR);
  const WY0=FAy+13*.74+2,WY1=FAy+129*.74-2,inWS=(x,y)=>{if(y<WY0||y>WY1)return false;const t=(y-WY0)/(WY1-WY0),l=FAx+FLd+(6.5-40.5)*.74+(-2.5*.74)*t;return x>l+2&&x<103};
  const newD=i=>{for(;;){const x=-20+Math.random()*125,y=WY0+Math.random()*(WY1-WY0);if(inWS(x,y)){dXY[2*i]=x;dXY[2*i+1]=y;return}}};
  for(let i=0;i<NDR;i++){newD(i);dT[i]=-1}
  let prev=null;
  function rain(a,show,tnow){X_.visible;const P=drops.geometry.attributes.position;drops.visible=show;
    if(prev!==null&&show){const lo=Math.min(prev,a)-.03,hi=Math.max(prev,a)+.03;
      for(let i=0;i<NDR;i++){if(dT[i]>tnow)continue;if(dT[i]>=0){newD(i);dT[i]=-1}
        for(const [px,py,r0,r1] of[[FAx+Ld,FAy,40,92],[D2x,D2y,26,60]]){const dx=dXY[2*i]-px,dy=dXY[2*i+1]-py,r=Math.hypot(dx,dy),an=Math.atan2(dy,dx);
          if(r>r0&&r<r1&&an>=lo&&an<=hi){dT[i]=tnow+.8+Math.random()*2.5;break}}}}
    prev=a;for(let i=0;i<NDR;i++){P.setXYZ(i,dXY[2*i],dT[i]>tnow?-999:dXY[2*i+1],0)}P.needsUpdate=true}
  
  let pmin=1e9,pmax=-1e9;for(let i=0;i<720;i++){const q=fourBarF(i*Math.PI/360).psi;pmin=Math.min(pmin,q);pmax=Math.max(pmax,q)}
  const SW=new THREE.Group();G.add(SW);
  const fanM=new THREE.MeshBasicMaterial({color:0x2f8fe0,transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide}),fanL=new THREE.LineBasicMaterial({color:0x2f8fe0,transparent:true,opacity:.8});
  const fan=(cx,cy,r0,r1,par)=>{const m=new THREE.Mesh(new THREE.RingGeometry(r0,r1,64,1,pmin+F_OFF,pmax-pmin),fanM);m.position.set(cx,cy,T1+.05);par.add(m);
    for(const a of[pmin,pmax])par.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(cx+r0*Math.cos(a+F_OFF),cy+r0*Math.sin(a+F_OFF),T1+.06),new THREE.Vector3(cx+r1*Math.cos(a+F_OFF),cy+r1*Math.sin(a+F_OFF),T1+.06)]),fanL))};
  fan(FAx+Ld,FAy,40,92,SW);{const f2g=new THREE.Group();SW.add(f2g);f2g.userData.real=true;fan(D2x,D2y,26,60,f2g)}
  {const AM=new THREE.MeshBasicMaterial({color:0xe8731a,side:THREE.DoubleSide}),a0=Math.PI*.86,a1=Math.PI*1.12,zr=ZD+.6;
   const arc=new THREE.Mesh(new THREE.RingGeometry(38.5,41.5,24,1,a0,a1-a0),AM);arc.position.set(FAx,FAy,zr);SW.add(arc);
   const hs=new THREE.Shape();hs.moveTo(36,0);hs.lineTo(44,0);hs.lineTo(40,6.5);hs.closePath();const hd=new THREE.Mesh(new THREE.ShapeGeometry(hs),AM);hd.rotation.z=a1;hd.position.set(FAx,FAy,zr);SW.add(hd)}
  const swing=Math.round((pmax-pmin)*180/Math.PI);
  return{SW,swing,G,crank,coup,rock,arm1,wheelR,worm,dLink,studC,pinC:new THREE.Group(),X:X_,shaft,rock2,link,arm2,rain,D2x,D2y}}


// ==================================================== ⑦ 증기기관 — 평면(2D) 종이: A5 한 장(가로 210×148) + 플라이휠 원판 + 연결대 + 피스톤 막대 (꽃잎 관절 3개)
// 관절 최소 치수는 그대로: 크랭크 15 (구멍 사이 5 mm 이상), 남는 종이 폭 5 mm 이상
const SAx=-55,SAy=29,SLa=15,SLb=64,SPO=64,ST1=.25,ST2=.5,STX0=37,STX1=49,SCY0=50,SCY1=96,SVC=73;
const SPW=14,SBORE=12,PWX=105,PHY=148,PGZ=74;              // A5: x −105~105, y 0~148
function steamC(th){const bx=SAx+SLa*Math.cos(th),by=SAy+SLa*Math.sin(th);return{bx,by,cx:bx+Math.sqrt(SLb*SLb-(by-SAy)**2)}}
function a5canvas(){const K=window.EXPORT_SCALE||1,c=document.createElement('canvas');c.width=PWX*8*K;c.height=PHY*4*K;const g=c.getContext('2d');g.scale(K,K);
  const X=x=>(x+PWX)*4,Y=y=>(PHY-y)*4,R=(x0,y0,x1,y1,f,s)=>{g.fillStyle=f;g.fillRect(X(x0),Y(y1),X(x1)-X(x0),Y(y0)-Y(y1));if(s){g.strokeStyle=s;g.lineWidth=2;g.strokeRect(X(x0),Y(y1),X(x1)-X(x0),Y(y0)-Y(y1))}};
  const dot=(x,y,r,f)=>{g.fillStyle=f;g.beginPath();g.arc(X(x),Y(y),r*4,0,Math.PI*2);g.fill()};
  const poly=(pts,f)=>{g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.closePath();g.fillStyle=f;g.fill()};
  const pipe=(pts,w,col)=>{g.strokeStyle=col;g.lineWidth=w*4;g.lineJoin='round';g.lineCap='round';g.beginPath();pts.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.stroke()};
  const tx=(t,x,y,f,col)=>{g.font=f;g.fillStyle=col;g.fillText(t,X(x),Y(y))};
  g.fillStyle='#f4efe2';g.fillRect(0,0,PWX*8,PHY*4);return{c,g,X,Y,R,dot,poly,pipe,tx}}
function a5tex(c){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.repeat.set(1/(2*PWX),1/PHY);t.offset.set(.5,0);return t}
// 실린더·밸브 상자·터널·안내 막대 (두 판 공통) — lag: 실린더 덮개 색
function drawCyl(P,lag,lagLine){const {g,X,Y,R,dot}=P;
  for(const s of[-1,1])R(-14,SAy+s*9-1.2,STX0,SAy+s*9+1.2,'#4a4f56');
  R(STX1,SAy-17,SCY1+6,SAy+17,lag,lagLine);for(let y=SAy-17;y<SAy+17;y+=3.4)R(STX1,y,SCY1+6,y+.4,'rgba(40,30,15,.25)');
  R(SCY0,SAy-SBORE,SCY1,SAy+SBORE,'#ece6d8','#5b6168');R(SCY1,SAy-15,SCY1+6,SAy+15,'#7d848c','#3b3f45');for(const y of[-11,0,11])dot(SCY1+3,SAy+y,.9,'#2a2d31');
  R(SCY0+3,SAy+SBORE,SCY0+8,SAy+16,'#cdbf9f');R(SCY1-8,SAy+SBORE,SCY1-3,SAy+16,'#cdbf9f');R(SVC-2.5,SAy+16,SVC+2.5,SAy+18,'#9aa3ad');
  R(SVC-21,SAy+16,SVC+21,SAy+31,'#8c939b','#3b3f45');R(SVC-19,SAy+18,SVC+19,SAy+29,'#d9d3c4');P.tx('밸브 상자',SVC-14,SAy+21.5,'500 13px "Noto Sans KR",sans-serif','#6b665a');
  R(STX0,SAy-15,STX1,SAy+15,'#7d848c','#3b3f45');for(const y of[-12,12])dot((STX0+STX1)/2,SAy+y,.9,'#2a2d31');
  for(const x of[STX0,STX1]){g.strokeStyle='#c4472f';g.lineWidth=5;g.beginPath();g.moveTo(X(x),Y(SAy-8));g.lineTo(X(x),Y(SAy+8));g.stroke()}}
function mkSTex(){const P=a5canvas(),{g,X,Y,R,dot,pipe,tx}=P;
  R(-14,6,104,54,'#d9b79c');g.strokeStyle='rgba(120,70,45,.35)';g.lineWidth=2;                       // 벽돌 받침
  for(let y=6,r=0;y<54;y+=6,r++){g.beginPath();g.moveTo(X(-14),Y(y));g.lineTo(X(104),Y(y));g.stroke();for(let x=-14+(r%2?6:0);x<104;x+=12){g.beginPath();g.moveTo(X(x),Y(y));g.lineTo(X(x),Y(y+6));g.stroke()}}
  pipe([[52,80],[52,70],[SVC,64],[SVC,SAy+31]],4.4,'#9c8d6e');pipe([[52,80],[52,70],[SVC,64],[SVC,SAy+31]],2,'#c9b68c');       // 증기관
  pipe([[SVC+21,SAy+23],[101,SAy+23],[101,80],[95,88]],4.4,'#5b6168');pipe([[SVC+21,SAy+23],[101,SAy+23],[101,80],[95,88]],2,'#7d848c');   // 배기관
  drawCyl(P,'#a8743f','#6b4520');
  // 보일러: 화실 + 몸통 + 굴뚝 + 압력계 + 물높이 유리
  R(-38,76,0,122,'#3b3f45','#1d1f22');R(-32,82,-6,98,'#2a1a10');
  for(let i=0;i<5;i++){g.fillStyle=['#e8731a','#f2a623','#d14520'][i%3];g.beginPath();g.moveTo(X(-30+i*5),Y(82));g.lineTo(X(-28+i*5),Y(90+(i%2)*4));g.lineTo(X(-26+i*5),Y(82));g.fill()}
  R(0,80,98,114,'#6d747c','#2f3338');for(let x=10;x<98;x+=12){R(x,80,x+.6,114,'#4a5057');for(let y=83;y<114;y+=5)dot(x+2,y,.45,'#3b3f45')}
  R(0,96,98,99,'rgba(255,255,255,.12)');R(84,114,96,142,'#2a2d31');R(82,139,98,143,'#1d1f22');
  dot(30,121,5,'#e8e4da');g.strokeStyle='#2a2d31';g.lineWidth=3;g.beginPath();g.arc(X(30),Y(121),20,0,Math.PI*2);g.stroke();g.beginPath();g.moveTo(X(30),Y(121));g.lineTo(X(33),Y(124));g.stroke();
  pipe([[30,116],[30,114]],1.4,'#2a2d31');R(-28,104,-24,118,'#bfe0f2','#2a2d31');R(-28,104,-24,111,'#5aa3d6');
  tx('보일러',40,94,'500 14px "Noto Sans KR",sans-serif','#e8e4da');
  tx('증기기관 (복동식)',-100,138,'700 26px "Noto Sans KR",sans-serif','#3b3f45');
  tx('원판 아래쪽을 잡고 돌려요',-100,130,'500 18px "Noto Sans KR",sans-serif','#8a8f95');
  tx('실제 기관은 거꾸로 — 증기가 피스톤을 밀어',-100,123.5,'16px "Noto Sans KR",sans-serif','#b0b4b9');tx('바퀴를 돌려요',-100,118.5,'16px "Noto Sans KR",sans-serif','#b0b4b9');
  return a5tex(P.c)}
const S_TEX=mkSTex();
function flyCanvas(){const K=window.EXPORT_SCALE||1,c=document.createElement('canvas');c.width=c.height=832*K;const g=c.getContext('2d');g.scale(K,K);return{c,g,C:416,k:8}}
function flyTex(c){const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.repeat.set(1/104,1/104);t.offset.set(.5,.5);return t}
function mkSFly(){const {c,g,C,k}=flyCanvas();
  g.fillStyle='#dcd6c8';g.fillRect(0,0,832,832);
  g.fillStyle='#4a4f56';g.beginPath();g.arc(C,C,45*k,0,Math.PI*2);g.arc(C,C,37*k,0,Math.PI*2,true);g.fill();
  g.strokeStyle='#6b7179';g.lineWidth=5;for(let a=0;a<Math.PI*2;a+=Math.PI/10){g.beginPath();g.moveTo(C+40*k*Math.cos(a),C+40*k*Math.sin(a));g.lineTo(C+44*k*Math.cos(a),C+44*k*Math.sin(a));g.stroke()}
  g.strokeStyle='#5b6168';g.lineWidth=3.6*k;g.lineCap='round';for(let i=0;i<6;i++){const a=i*Math.PI/3+Math.PI/6;g.beginPath();g.moveTo(C+9*k*Math.cos(a),C+9*k*Math.sin(a));g.lineTo(C+37*k*Math.cos(a),C+37*k*Math.sin(a));g.stroke()}
  g.fillStyle='#5b6168';g.beginPath();g.arc(C,C,10*k,0,Math.PI*2);g.fill();
  g.fillStyle='#8c939b';g.beginPath();g.arc(C+SLa*k,C,8*k,0,Math.PI*2);g.fill();
  return flyTex(c)}
const S_FLY=mkSFly();
// ---------- 증기기관차 판: 같은 종이 기구 + 기관차 옆모습 인쇄 (오른쪽이 앞). full=false: 실제 모습용(몸체 그림 없음)
function mkLTex(full){const P=a5canvas(),{g,X,Y,R,dot,poly,pipe,tx}=P;
  R(-PWX,0,PWX,3.2,'#6b7179');R(-PWX,2.4,PWX,3.2,'#aab0b8');                                   // 레일
  if(full){
   R(-PWX,60,PWX,66,'#a33a2a','#6b2318');for(let x=-100;x<PWX;x+=9)dot(x,63,.6,'#5a1d14');         // 차대
   R(-102,66,-30,126,'#2e5e45','#1d3a2b');g.strokeStyle='#e0c36a';g.lineWidth=2;g.strokeRect(X(-99),Y(123),X(-33)-X(-99),Y(69)-Y(123));  // 기관실
   for(const x0 of[-92,-62]){R(x0,98,x0+20,118,'#bcd7e6','#1d1f22');R(x0+9.5,98,x0+10.5,118,'#1d1f22')}
   R(-105,124,-24,131,'#1d1f22');R(-74,78,-58,88,'#c6a15b','#7a5f2c');g.fillStyle='#3b2a10';g.font='700 28px "Noto Sans KR",sans-serif';g.textAlign='center';g.fillText('7',X(-66),Y(80));g.textAlign='left';
   R(-30,66,72,102,'#2a2d31','#111');for(const x of[-10,18,46])R(x,66,x+2.4,102,'#c6a15b');R(-30,92,72,95,'rgba(255,255,255,.12)');   // 보일러
   poly([[0,102],[16,102],[14,110],[8,114],[2,110]],'#c6a15b');poly([[34,102],[46,102],[44,108],[36,108]],'#2e5e45');R(-27,102,-24,110,'#c6a15b');
   R(72,63,92,106,'#1d1f22','#000');dot(82,84,7,'#2a2d31');R(77,106,88,134,'#1d1f22');R(74,132,91,138,'#111');   // 연기실 · 연통
   dot(98,98,3.5,'#f2d36b');R(93,94,95,102,'#2a2d31');
   R(99,22,105,36,'#a33a2a','#6b2318');
   dot(84,14,13,'#5b6168');dot(84,14,10.5,'#a33a2a');dot(84,14,8.5,'#efe9dc');g.strokeStyle='#a33a2a';g.lineWidth=6;for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(X(84),Y(14));g.lineTo(X(84+9*Math.cos(a)),Y(14+9*Math.sin(a)));g.stroke()}dot(84,14,2.6,'#a33a2a');   // 앞바퀴 (실린더 밑)
   poly([[99,2],[105,2],[105,20],[101,20]],'#a33a2a')}
  pipe([[SVC+21,SAy+23],[90,SAy+26],[90,64]],4,'#5b6168');
  drawCyl(P,'#2e5e45','#1d3a2b');for(const x of[62,82])R(x,SAy-17,x+2,SAy+17,'#c6a15b');
  tx('증기기관차 (복동식)',-20,141,'700 24px "Noto Sans KR",sans-serif','#3b3f45');
  tx('바퀴(원판) 아래쪽을 잡고 굴려요',-20,134,'500 16px "Noto Sans KR",sans-serif','#8a8f95');
  tx('실제 기관차는 증기가 피스톤을 밀어 바퀴를 굴려요',-20,128,'14px "Noto Sans KR",sans-serif','#b0b4b9');
  return a5tex(P.c)}
const L_TEX=mkLTex(true),L_TEXR=mkLTex(false);
function mkLFly(){const {c,g,C,k}=flyCanvas();
  g.fillStyle='#efe9dc';g.fillRect(0,0,832,832);
  g.fillStyle='#8c939b';g.beginPath();g.arc(C,C,45*k,0,Math.PI*2);g.arc(C,C,40*k,0,Math.PI*2,true);g.fill();
  g.fillStyle='#a33a2a';g.beginPath();g.arc(C,C,40*k,0,Math.PI*2);g.arc(C,C,36*k,0,Math.PI*2,true);g.fill();
  g.beginPath();g.arc(C,C,35*k,Math.PI-.75,Math.PI+.75);g.arc(C,C,16*k,Math.PI+.75,Math.PI-.75,true);g.closePath();g.fill();
  g.strokeStyle='#a33a2a';g.lineWidth=3*k;for(let i=0;i<12;i++){const a=i*Math.PI/6+Math.PI/12;g.beginPath();g.moveTo(C+8*k*Math.cos(a),C+8*k*Math.sin(a));g.lineTo(C+37*k*Math.cos(a),C+37*k*Math.sin(a));g.stroke()}
  g.fillStyle='#a33a2a';g.beginPath();g.arc(C,C,10*k,0,Math.PI*2);g.fill();
  g.fillStyle='#8c939b';g.beginPath();g.arc(C+SLa*k,C,8*k,0,Math.PI*2);g.fill();
  return flyTex(c)}
const L_FLY=mkLFly();
function buildSteamFlat(L){const EXTRA={};
  const G=new THREE.Group();(L?LO:S).add(G);G.rotation.x=-Math.PI/2;G.position.set(0,.6,PGZ);
  const T1=ST1,T2=ST2,RD=45,SD=20,SL=41,PSIDE=mat(0xf7f3ea,{roughness:1});
  const bs=new THREE.Shape();bs.moveTo(-PWX,0);bs.lineTo(PWX,0);bs.lineTo(PWX,PHY);bs.lineTo(-PWX,PHY);bs.closePath();
  bs.holes.push(hexPath(SAx,SAy));
  const slit=(x0,y0,x1,y1)=>{const p=new THREE.Path();p.moveTo(x0,y0);p.lineTo(x1,y0);p.lineTo(x1,y1);p.lineTo(x0,y1);p.closePath();bs.holes.push(p)};
  for(const sy of[SAy-SD,SAy+SD]){slit(SAx-SL,sy-.45,SAx+SL,sy+.45);for(const sx of[SAx-SL,SAx+SL]){const d=new THREE.Mesh(new THREE.CircleGeometry(.8,12),RELIEF);d.position.set(sx,sy,T1+.01);G.add(d)}}
  for(const x of[STX0,STX1]){slit(x-.45,SAy-8,x+.45,SAy+8);for(const y of[SAy-8,SAy+8]){const d=new THREE.Mesh(new THREE.CircleGeometry(.8,12),RELIEF);d.position.set(x,y,T1+.01);G.add(d)}}
  const bm=new THREE.Mesh(new THREE.ExtrudeGeometry(bs,{depth:T1,bevelEnabled:false,curveSegments:40}),[mat(0xffffff,{map:L?L_TEX:S_TEX,roughness:1}),PSIDE]);EXTRA.baseMat=bm.material[0];bm.receiveShadow=true;G.add(bm);
  const Z1=T1+.1,ZD=Z1+T2,ZAcap=T1+(ZD-T1+.1)+T1+.13,Z2=ZAcap+.12,ZS=T1+.1;
  petalJoint(G,SAx,SAy,T1,1,ZD-T1+.1,0xf5f3ee);
  const A=new THREE.Group();A.position.set(SAx,SAy,0);G.add(A);
  // ② 플라이휠 원판 (지름 104, 두 장 겹침) — 가운데 띠만 받침판 위
  const crank=new THREE.Group();A.add(crank);
  {const cs=new THREE.Shape();cs.absarc(0,0,RD,0,Math.PI*2,false);cs.holes.push(circPath(0,0,JHOLE));cs.holes.push(hexPath(SLa,0));
   const geo=new THREE.ExtrudeGeometry(cs,{depth:T2,bevelEnabled:false,curveSegments:90});const zw=y=>PGZ-y;
   const band=[new THREE.Plane(new THREE.Vector3(0,0,-1),zw(SAy-SD)),new THREE.Plane(new THREE.Vector3(0,0,1),-zw(SAy+SD))];
   const out=[new THREE.Plane(new THREE.Vector3(0,0,1),-zw(SAy-SD)),new THREE.Plane(new THREE.Vector3(0,0,-1),zw(SAy+SD))];
   for(const [pl,z,inter] of[[band,Z1,false],[out,-T2-.05,true]]){
     const m=new THREE.Mesh(geo,[mat(0xffffff,{map:L?L_FLY:S_FLY,roughness:1,clippingPlanes:pl,clipIntersection:inter}),mat(0xf7f3ea,{roughness:1,clippingPlanes:pl,clipIntersection:inter})]);m.position.z=z;m.castShadow=false;m.receiveShadow=true;crank.add(m)}
   petalJoint(crank,SLa,0,Z1+T2,1,Z2+T2+.1-(Z1+T2),0x8c939b)}
  // ③ 연결대 90 (두 장 겹침, 놋쇠 인쇄)
  const coup=new THREE.Group();A.add(coup);
  {const s_=barShape(SLb);s_.holes.push(circPath(0,0,JHOLE));s_.holes.push(circPath(SLb,0,JHOLE));
   add(new THREE.ExtrudeGeometry(s_,{depth:T2,bevelEnabled:false,curveSegments:40}),[mat(0xc9a35e,{roughness:1}),PSIDE],coup).position.z=Z2;
   box(SLb-30,2.2,.04,mat(0xe3c98f),SLb/2,1.8,Z2+T2+.03,coup);box(SLb-30,.8,.04,mat(0x8f7036),SLb/2,-3.2,Z2+T2+.03,coup)}
  // ④ 피스톤 막대 + 피스톤 (두 장 겹침 한 조각) — 터널 밑으로 미끄러짐. 피스톤 날개 5 mm 두 장은 터널에 끼운 뒤 펼침
  const slider=new THREE.Group();slider.position.set(0,SAy,0);G.add(slider);
  {const a=Math.atan2(6,Math.sqrt(121-36)),xb=Math.sqrt(121-36),P0=SPO-SPW/2,P1=SPO+SPW/2;
   const s_=new THREE.Shape();s_.moveTo(xb,-6);s_.lineTo(P0,-6);s_.lineTo(P0,-11);s_.lineTo(P1,-11);s_.lineTo(P1,11);s_.lineTo(P0,11);s_.lineTo(P0,6);s_.lineTo(xb,6);s_.absarc(0,0,11,a,2*Math.PI-a,false);
   s_.holes.push(hexPath(0,0));
   const geo=new THREE.ExtrudeGeometry(s_,{depth:T2,bevelEnabled:false,curveSegments:40});
   const top=[new THREE.Plane(new THREE.Vector3(-1,0,0),STX0),new THREE.Plane(new THREE.Vector3(1,0,0),-STX1)];
   const und=[new THREE.Plane(new THREE.Vector3(1,0,0),-STX0),new THREE.Plane(new THREE.Vector3(-1,0,0),STX1)];
   for(const [pl,z,inter] of[[top,ZS,true],[und,-T2-.05,false]]){const m=new THREE.Mesh(geo,[mat(0xb7bdc4,{roughness:1,clippingPlanes:pl,clipIntersection:inter}),mat(0xf7f3ea,{roughness:1,clippingPlanes:pl,clipIntersection:inter})]);m.position.z=z;m.castShadow=false;slider.add(m)}
   const zt=ZS+T2+.03;box(P1-P0,22,.04,mat(0x6f767e),SPO,0,zt,slider);for(const y of[-6,6])box(P1-P0,.5,.05,mat(0x2a2d31),SPO,y,zt+.01,slider);
   for(const x of[-4.5,0,4.5])box(.8,21,.05,mat(0x9aa1a9),SPO+x,0,zt+.02,slider);
   const hl=box(P0-14,1.2,.04,mat(0xdfe3e8),14+(P0-14)/2,2,zt,slider,false);hl.material.clippingPlanes=top;hl.material.clipIntersection=true;
   petalJoint(slider,0,0,ZS+T2,1,Z2+T2+.1-(ZS+T2),0xb7bdc4)}
  // ---------- 실제 부품 (실제 모습에서만)
  const X_=new THREE.Group();G.add(X_);X_.visible=false;
  const IRON=mat(0x4a4f56,{metalness:.55,roughness:.4}),STEEL=mat(0xaab0b8,{metalness:.7,roughness:.3}),BRS=mat(0xc6a15b,{metalness:.65,roughness:.3}),DK=mat(0x2a2d31,{metalness:.4,roughness:.5});
  // 무쇠 플라이휠 (림 + 바퀴살) — 원판과 함께 돎
  const flyR=new THREE.Group();flyR.position.set(SAx,SAy,0);X_.add(flyR);
  {const rs=new THREE.Shape();rs.absarc(0,0,45,0,Math.PI*2,false);rs.holes.push(circPath(0,0,37));const WH=L?mat(0xa33a2a,{metalness:.3,roughness:.45}):IRON;add(new THREE.ExtrudeGeometry(rs,{depth:7,bevelEnabled:false,curveSegments:80}),L?STEEL:IRON,flyR).position.z=Z1;
   if(L){const cw=new THREE.Shape();cw.absarc(0,0,35,Math.PI-.75,Math.PI+.75,false);cw.absarc(0,0,16,Math.PI+.75,Math.PI-.75,true);add(new THREE.ExtrudeGeometry(cw,{depth:3,bevelEnabled:false,curveSegments:24}),WH,flyR).position.z=Z1}
   for(let i=0;i<(L?12:6);i++){const s=box(28,L?2.2:3,2.4,WH,0,0,0,flyR);const a=L?i*Math.PI/6+Math.PI/12:i*Math.PI/3+Math.PI/6;s.position.set(22.5*Math.cos(a),22.5*Math.sin(a),Z1+1.4);s.rotation.z=a}
   add(new THREE.CylinderGeometry(7,7,6,28).rotateX(Math.PI/2),WH,flyR).position.z=Z1+3;
   add(new THREE.CylinderGeometry(6.5,6.5,2,24).rotateX(Math.PI/2),IRON,flyR).position.set(SLa,0,Z1+1);      // 크랭크 핀 받침
   add(new THREE.CylinderGeometry(3.2,3.2,12,16).rotateX(Math.PI/2),STEEL,flyR).position.set(SLa,0,Z1+6)}   // 크랭크 핀 (바퀴 위로 솟음)
  // 실제 커넥팅 로드: 바퀴(높이 7)보다 위층 z≈10.5 — 바퀴·크로스헤드와 걸리지 않음
  const HZ=L?5.6:0,MECH=new THREE.Group();MECH.position.z=HZ;X_.add(MECH);   // 기관차: 피스톤 묶음을 앞바퀴(≤5.4) 위층으로
  if(L)add(new THREE.CylinderGeometry(3.2,3.2,HZ+1,16).rotateX(Math.PI/2),STEEL,flyR).position.set(SLa,0,Z1+12+HZ/2);
  const conR=new THREE.Group();MECH.add(conR);
  {const s3=rodShape(SLb,7,3.6);s3.holes.push(circPath(0,0,3.4));s3.holes.push(circPath(SLb,0,3.4));const m=new THREE.Mesh(new THREE.ExtrudeGeometry(s3,{depth:2,bevelEnabled:false,curveSegments:48}),STEEL);m.position.z=9.6;pinHead(conR,0,0,12.6,3.6);pinHead(conR,SLb,0,12.6,3.6);m.castShadow=true;conR.add(m);m.add(new THREE.LineSegments(new THREE.EdgesGeometry(m.geometry,30),EDGE))}
  // 크로스헤드 + 안내 막대
  for(const s of[-1,1])box(STX0+14,3,6,STEEL,(STX0-14)/2,SAy+s*10.5,3.2,MECH);
  const xh=new THREE.Group();MECH.add(xh);box(16,17,7,STEEL,0,0,4,xh);add(new THREE.CylinderGeometry(3.2,3.2,5,16).rotateX(Math.PI/2),STEEL,xh).position.z=10;
  // 피스톤 막대 · 실린더(위를 잘라 낸 단면) · 피스톤
  const prod=add(new THREE.CylinderGeometry(2.4,2.4,1,16).rotateZ(Math.PI/2),STEEL,MECH);
  for(const s of[-1,1])box(SCY1-STX1+6,4,14,IRON,(STX1+SCY1+6)/2,SAy+s*14,7,MECH);
  box(6,32,14,IRON,SCY1+3,SAy,7,MECH);box(8,14,12,IRON,STX1-4,SAy,6,MECH);
  const pist=box(8,22,12,STEEL,0,SAy,6.5,MECH);for(const x of[-2.5,2.5])box(.8,22.4,12.4,DK,x,0,0,pist);
  const SM=new THREE.MeshBasicMaterial({color:0xf0a35a,transparent:true,opacity:.5,depthWrite:false}),EM=new THREE.MeshBasicMaterial({color:0x9aa6b2,transparent:true,opacity:.45,depthWrite:false});
  const chF=new THREE.Mesh(new THREE.BoxGeometry(1,23,11),SM),chB=new THREE.Mesh(new THREE.BoxGeometry(1,23,11),EM);chF.position.set(0,SAy,6.5);chB.position.set(0,SAy,6.5);MECH.add(chF,chB);
  // 밸브 상자 + 슬라이드 밸브 (피스톤보다 90° 앞섬)
  for(const s of[-1,1])box(44,3,10,IRON,SVC,SAy+23.5+s*6,5,MECH);for(const x of[SVC-22,SVC+22])box(3,15,10,IRON,x,SAy+23.5,5,MECH);
  const valve=box(24,9,6,BRS,SVC,SAy+22,3.5,MECH);box(10,9.4,3,DK,0,0,-1.6,valve);
  if(L){// 증기기관차 차체 (실제, 큰 동륜 2개 + 작은 앞바퀴 2개) — 받침판 밖으로 나가도 됨. 초록 기관실은 큰 바퀴 두 개 위에
   // 높이 규칙: 바퀴 ≤7.4 · 연결봉 7.8~9.2 · 피스톤 묶음 +5.6 (메인 로드 15.2~17.2) · 차대 10.5~13(y≥60) · 차체 ≥13(y≥66)
   const GRN=mat(0x2e5e45,{metalness:.3,roughness:.45}),BLK=mat(0x1f2124,{metalness:.4,roughness:.4}),RED=mat(0xa33a2a,{metalness:.3,roughness:.45}),GLD=mat(0xd9a23a,{metalness:.5,roughness:.35});
   const DX2=SAx-96;                                                                          // 뒤 동륜 중심
   box(SVC-22-(DX2-48),6,2.5,RED,(DX2-48+SVC-22)/2,63,11.75,X_);box(122-(SVC+22),6,2.5,RED,(SVC+22+122)/2,63,11.75,X_);   // 차대 (밸브 상자 위는 비움)
   box(140,72,30,GRN,-110,102,28,X_);                                            // 기관실 — 두 동륜 위 (x −193~−19 중 −191~−59)
   box(148,9,4,RED,-110,142,45,X_);
   for(const x0 of[-158,-122,-86])box(24,26,.6,mat(0xbcd7e6,{metalness:.2,roughness:.1}),x0,116,43.3,X_);
   box(100,14,.6,GLD,-110,80,43.3,X_);box(10,12,.6,mat(0x2a1a10),-48,82,43.4,X_);   // 기관실 아래 판 + 화실 문
   const SZ=.64,cyl=(r,len,m,x,y,z,ax,r2)=>{const o=add(new THREE.CylinderGeometry(r2??r,r,len,40),m,X_);if(ax==='x')o.rotation.z=Math.PI/2;o.position.set(x,y,z);o.scale.z=SZ;return o};
   const B0=-40,B1=72,BC=(B0+B1)/2,BY=84,BR=18;                                           // 보일러: 기관실 앞 ~ 연기실 (짧게)
   cyl(BR,B1-B0,BLK,BC,BY,13+BR*SZ,'x');for(const x of[B0+20,B0+50,B0+80])cyl(BR+.6,2.4,BRS,x,BY,13+BR*SZ,'x');
   {const hr=add(new THREE.CylinderGeometry(.8,.8,B1-B0-6,8).rotateZ(Math.PI/2),GLD,X_);hr.position.set(BC,BY+11,13+BR*SZ+10)}
   cyl(21,20,BLK,82,BY,13+21*SZ,'x');cyl(21.5,2.4,RED,92,BY,13+21*SZ,'x');
   cyl(6,30,BLK,82,121,13+21*SZ,'y',11);cyl(12,3,BLK,82,137,13+21*SZ,'y');                      // 나팔 모양 연통
   for(const [x,r] of[[B0+14,9],[B0+52,6]]){const d=add(new THREE.SphereGeometry(r,24,16),RED,X_);d.position.set(x,BY+BR,13+BR*SZ);d.scale.z=SZ;const cap=add(new THREE.CylinderGeometry(r*.9,r*.9,2.2,24),GLD,X_);cap.position.set(x,BY+BR+r*.8,13+BR*SZ);cap.scale.z=SZ}
   {const w=add(new THREE.CylinderGeometry(1.4,1.4,11,12),BRS,X_);w.position.set(B0+4,BY+BR+4,13+BR*SZ)}
   {const h=add(new THREE.CylinderGeometry(4.5,4.5,6,20).rotateZ(Math.PI/2),mat(0xf2d36b,{emissive:0x8a6a10}),X_);h.position.set(99,BY+14,13+21*SZ)}
   box(7,18,7,RED,110,29,16.5,X_);for(const y of[24,34])add(new THREE.CylinderGeometry(2.2,2.2,6,12).rotateZ(Math.PI/2),STEEL,X_).position.set(116,y,16.5);
   {const cs=new THREE.Shape();cs.moveTo(104,2);cs.lineTo(140,2);cs.lineTo(112,22);cs.lineTo(104,22);cs.closePath();add(new THREE.ExtrudeGeometry(cs,{depth:8,bevelEnabled:false}),RED,X_).position.z=9}
   tube([[52,72,16],[56,64,12],[SVC,SAy+30,6+HZ]],2,BRS,X_);tube([[SVC+21,SAy+23,5+HZ],[90,SAy+26,10],[88,64,16]],2.4,BLK,X_);
   // 큰 동륜 하나 더 (뒤) + 연결봉
   const d2=new THREE.Group();d2.position.set(DX2,SAy,0);X_.add(d2);
   {const rs=new THREE.Shape();rs.absarc(0,0,45,0,Math.PI*2,false);rs.holes.push(circPath(0,0,37));add(new THREE.ExtrudeGeometry(rs,{depth:7,bevelEnabled:false,curveSegments:80}),STEEL,d2).position.z=Z1;
    const cw=new THREE.Shape();cw.absarc(0,0,35,Math.PI-.75,Math.PI+.75,false);cw.absarc(0,0,16,Math.PI+.75,Math.PI-.75,true);add(new THREE.ExtrudeGeometry(cw,{depth:3,bevelEnabled:false,curveSegments:24}),RED,d2).position.z=Z1;
    for(let i=0;i<12;i++){const s=box(28,2.2,2.4,RED,0,0,0,d2);const a=i*Math.PI/6+Math.PI/12;s.position.set(22.5*Math.cos(a),22.5*Math.sin(a),Z1+1.4);s.rotation.z=a}
    add(new THREE.CylinderGeometry(7,7,6,28).rotateX(Math.PI/2),RED,d2).position.z=Z1+3;
    add(new THREE.CylinderGeometry(6,6,2,24).rotateX(Math.PI/2),IRON,d2).position.set(SLa,0,Z1+1);
    add(new THREE.CylinderGeometry(3.2,3.2,8,16).rotateX(Math.PI/2),STEEL,d2).position.set(SLa,0,Z1+4)}
   const cpl=new THREE.Group();X_.add(cpl);
   {const s5=rodShape(96,6,3);s5.holes.push(circPath(0,0,3.4));s5.holes.push(circPath(96,0,3.4));add(new THREE.ExtrudeGeometry(s5,{depth:1.4,bevelEnabled:false,curveSegments:40}),STEEL,cpl).position.z=7.8;pinHead(cpl,0,0,9.6,3.6)}
   // 작은 앞바퀴 2개 — 실린더 밑 (실린더 묶음이 5.6 높여 걸침)
   EXTRA.pony=[];for(const px of[66,100]){const pony=new THREE.Group();pony.position.set(px,16,0);X_.add(pony);
    const rs=new THREE.Shape();rs.absarc(0,0,16,0,Math.PI*2,false);rs.holes.push(circPath(0,0,13));add(new THREE.ExtrudeGeometry(rs,{depth:5,bevelEnabled:false,curveSegments:48}),STEEL,pony).position.z=.35;
    const rr=new THREE.Shape();rr.absarc(0,0,13,0,Math.PI*2,false);rr.holes.push(circPath(0,0,11.2));add(new THREE.ExtrudeGeometry(rr,{depth:3.6,bevelEnabled:false,curveSegments:48}),RED,pony).position.z=.35;
    for(let i=0;i<5;i++){const s=box(23,1.8,1.8,RED,0,0,1.6,pony);s.rotation.z=i*Math.PI/5}add(new THREE.CylinderGeometry(3.4,3.4,4,20).rotateX(Math.PI/2),GLD,pony).position.z=2.4;EXTRA.pony.push(pony)}
   box(34,4,.5,BLK,83,16,5.2,X_);
   EXTRA.d2=d2;EXTRA.cpl=cpl;EXTRA.DX2=DX2}
  else{// 증기기관: 화실 · 몸통 · 증기 돔 · 굴뚝 · 압력계 (판 위쪽)
  box(38,46,34,DK,-19,99,17,X_);box(26,12,1,mat(0x2a1a10),-19,88,34.3,X_);
  {const b=add(new THREE.CylinderGeometry(17,17,98,36).rotateZ(Math.PI/2),IRON,X_);b.position.set(49,97,17);
   for(let x=10;x<98;x+=12)add(new THREE.TorusGeometry(17.3,.5,6,36).rotateY(Math.PI/2),STEEL,X_).position.set(x,97,17);
   add(new THREE.SphereGeometry(7,24,16,0,Math.PI*2,0,Math.PI/2).rotateX(Math.PI/2),BRS,X_).position.set(52,97,33);
   add(new THREE.CylinderGeometry(5,6,40,24).rotateX(Math.PI/2),DK,X_).position.set(90,97,52);
   add(new THREE.CylinderGeometry(7.5,7.5,3,24).rotateX(Math.PI/2),DK,X_).position.set(90,97,72);
   add(new THREE.CylinderGeometry(4,4,2,24).rotateX(Math.PI/2),BRS,X_).position.set(30,97,34.5)}
  tube([[52,97,33],[52,80,24],[60,66,12],[SVC,SAy+30,6]],2.2,BRS,X_);
  tube([[SVC+21,SAy+23,5],[101,SAy+24,6],[101,80,12],[95,92,24],[90,97,32]],2.6,DK,X_)}
  // 흐름 입자: 새 증기 · 배기 · 불 · 연기
  const sIn=particles(90,0xffa24d,5.6),sEx=particles(90,0x7d8792,5.2),fire=particles(50,0xff8a2a,6),smoke=particles(60,0x9aa1a9,10);X_.add(sIn,sEx,fire,smoke);
  // 돌리는 방향 화살표
  const SW=new THREE.Group();G.add(SW);
  {const AM=new THREE.MeshBasicMaterial({color:0xe8731a,side:THREE.DoubleSide}),a0=Math.PI*.86,a1=Math.PI*1.12,zr=ZD+.6;
   const arc=new THREE.Mesh(new THREE.RingGeometry(33.5,36.5,24,1,a0,a1-a0),AM);arc.position.set(SAx,SAy,zr);SW.add(arc);
   const hs=new THREE.Shape();hs.moveTo(31,0);hs.lineTo(39,0);hs.lineTo(35,6.5);hs.closePath();const hd=new THREE.Mesh(new THREE.ShapeGeometry(hs),AM);hd.rotation.z=a1;hd.position.set(SAx,SAy,zr);SW.add(hd)}
  
  return{L,HZ,EXTRA,G,X:X_,SW,crank,coup,conR,slider,flyR,xh,prod,pist,chF,chB,valve,sIn,sEx,fire,smoke}}
// ==================================================== ⑨ 지게차 — 평면(2D) A5: 원판 크랭크 핀이 포크 판의 가로 홈을 밀어 올림(스카치 요크), 포크 판 띠는 마스트 터널 2개로 수직 안내
const KX=-40,KY=29,KR=15,KRD=45,KSD=20,KSL=41,KT=[[82,92],[100,110]],KLS=85;   // 원판 중심 · 크랭크 · 원판 반지름 · 칼집 · 터널(가로 칼집 쌍) · 마스트 띠 길이
const FK=new THREE.Group();scene.add(FK);FK.visible=false;const FREAL=[];
function mkFTex(){const P=a5canvas(),{g,X,Y,R,dot,poly,pipe,tx}=P;
  R(-PWX,0,PWX,3,'#8a8f95');                                                                  // 바닥
  // 차체(노랑) · 무게추 · 뒷바퀴
  poly([[-8,8],[70,8],[70,62],[-8,62]],'#f2b705');R(-8,58,70,62,'#c99700');
  poly([[66,8],[103,8],[103,58],[96,72],[66,72]],'#3b3f45');for(let y=16;y<70;y+=8)R(70,y,100,y+1.2,'#2a2d31');
  dot(70,20,19,'#1d1f22');dot(70,20,11,'#f2b705');dot(70,20,4,'#3b3f45');
  // 머리 보호대 · 좌석 · 운전대
  for(const x of[-14,58])R(x,62,x+4,126,'#1d1f22');R(-18,124,66,131,'#1d1f22');for(let x=-12;x<62;x+=8)R(x,124,x+1.5,131,'#3b3f45');
  R(26,62,46,70,'#2a2d31');R(40,70,46,92,'#2a2d31');g.strokeStyle='#1d1f22';g.lineWidth=12;g.beginPath();g.moveTo(X(8),Y(62));g.lineTo(X(16),Y(84));g.stroke();
  g.lineWidth=10;g.beginPath();g.ellipse(X(16),Y(86),26,8,-.4,0,Math.PI*2);g.stroke();
  // 마스트 (레일 2줄 + 가로대 = 터널)
  for(const x of[KX-18,KX+14])R(x,6,x+4,140,'#6b7179','#3b3f45');R(KX-18,136,KX+18,141,'#4a4f56');
  for(const [a,b] of KT){R(KX-18,a,KX+18,b,'#7d848c','#3b3f45');for(const x of[KX-14,KX+14])dot(x,(a+b)/2,.9,'#2a2d31');
    for(const y of[a,b]){g.strokeStyle='#c4472f';g.lineWidth=5;g.beginPath();g.moveTo(X(KX-8),Y(y));g.lineTo(X(KX+8),Y(y));g.stroke()}}
  // 바닥의 팔레트 자리
  R(-102,3,-66,7,'#b48a5a');for(const x of[-100,-86,-72])R(x,3,x+5,7,'#8a6640');
  tx('지게차',-6,141,'700 24px "Noto Sans KR",sans-serif','#3b3f45');
  tx('원판(앞바퀴) 아래쪽을 잡고 돌려요',-6,116,'500 13px "Noto Sans KR",sans-serif','#3b3f45');
  tx('포크가 수평 그대로 오르내려요',-6,111,'13px "Noto Sans KR",sans-serif','#6b665a');
  tx('실제 지게차는 유압 실린더 + 체인',-6,104,'12px "Noto Sans KR",sans-serif','#8a8f95');
  return a5tex(P.c)}
const F_TEX=mkFTex();
function mkFFly(){const {c,g,C,k}=flyCanvas();
  g.fillStyle='#e6e1d4';g.fillRect(0,0,832,832);
  g.fillStyle='#1d1f22';g.beginPath();g.arc(C,C,45*k,0,Math.PI*2);g.arc(C,C,31*k,0,Math.PI*2,true);g.fill();   // 타이어
  g.strokeStyle='#3b3f45';g.lineWidth=2*k;for(let i=0;i<24;i++){const a=i*Math.PI/12;g.beginPath();g.moveTo(C+36*k*Math.cos(a),C+36*k*Math.sin(a));g.lineTo(C+44*k*Math.cos(a),C+44*k*Math.sin(a));g.stroke()}
  g.fillStyle='#f2b705';g.beginPath();g.arc(C,C,31*k,0,Math.PI*2);g.fill();
  g.fillStyle='#c99700';for(let i=0;i<5;i++){const a=i*2*Math.PI/5+.3;g.beginPath();g.arc(C+22*k*Math.cos(a),C+22*k*Math.sin(a),4*k,0,Math.PI*2);g.fill()}
  g.fillStyle='#3b3f45';g.beginPath();g.arc(C,C,10*k,0,Math.PI*2);g.fill();
  g.fillStyle='#8c939b';g.beginPath();g.arc(C+KR*k,C,8*k,0,Math.PI*2);g.fill();
  return flyTex(c)}
const F_FLY=mkFFly();
function buildForkFlat(){
  const G=new THREE.Group();FK.add(G);G.rotation.x=-Math.PI/2;G.position.set(0,.6,PGZ);
  const T1=ST1,T2=ST2,PSIDE=mat(0xf7f3ea,{roughness:1});
  const bs=new THREE.Shape();bs.moveTo(-PWX,0);bs.lineTo(PWX,0);bs.lineTo(PWX,PHY);bs.lineTo(-PWX,PHY);bs.closePath();
  bs.holes.push(hexPath(KX,KY));
  const slit=(x0,y0,x1,y1)=>{const p=new THREE.Path();p.moveTo(x0,y0);p.lineTo(x1,y0);p.lineTo(x1,y1);p.lineTo(x0,y1);p.closePath();bs.holes.push(p)};
  const dotR=(x,y)=>{const d=new THREE.Mesh(new THREE.CircleGeometry(.8,12),RELIEF);d.position.set(x,y,T1+.01);G.add(d)};
  for(const sy of[KY-KSD,KY+KSD]){slit(KX-KSL,sy-.45,KX+KSL,sy+.45);dotR(KX-KSL,sy);dotR(KX+KSL,sy)}
  for(const [a,b] of KT)for(const y of[a,b]){slit(KX-8,y-.45,KX+8,y+.45);dotR(KX-8,y);dotR(KX+8,y)}
  const bm=new THREE.Mesh(new THREE.ExtrudeGeometry(bs,{depth:T1,bevelEnabled:false,curveSegments:40}),[mat(0xffffff,{map:F_TEX,roughness:1}),PSIDE]);bm.receiveShadow=true;G.add(bm);
  const Z1=T1+.1,ZD=Z1+T2,ZAcap=T1+(ZD-T1+.1)+T1+.13,Z2=ZAcap+.12;
  const pjA=petalJoint(G,KX,KY,T1,1,ZD-T1+.1,0xf5f3ee);
  const A=new THREE.Group();A.position.set(KX,KY,0);G.add(A);
  const zw=y=>PGZ-y;
  // ② 원판 (앞바퀴 인쇄, 두 장) — 가운데 띠만 받침판 위
  const crank=new THREE.Group();A.add(crank);
  {const cs=new THREE.Shape();cs.absarc(0,0,KRD,0,Math.PI*2,false);cs.holes.push(circPath(0,0,JHOLE));cs.holes.push(hexPath(KR,0));
   const geo=new THREE.ExtrudeGeometry(cs,{depth:T2,bevelEnabled:false,curveSegments:90});
   const band=[new THREE.Plane(new THREE.Vector3(0,0,-1),zw(KY-KSD)),new THREE.Plane(new THREE.Vector3(0,0,1),-zw(KY+KSD))];
   const out=[new THREE.Plane(new THREE.Vector3(0,0,1),-zw(KY-KSD)),new THREE.Plane(new THREE.Vector3(0,0,-1),zw(KY+KSD))];
   for(const [pl,z,inter] of[[band,Z1,false],[out,-T2-.05,true]]){
     const m=new THREE.Mesh(geo,[mat(0xffffff,{map:F_FLY,roughness:1,clippingPlanes:pl,clipIntersection:inter}),mat(0xf7f3ea,{roughness:1,clippingPlanes:pl,clipIntersection:inter})]);m.position.z=z;m.castShadow=false;m.receiveShadow=true;crank.add(m)}
   petalJoint(crank,KR,0,Z1+T2,1,Z2+T2+.1-(Z1+T2),0x8c939b)}
  // ③ 포크 판 (두 장 한 조각): 가로 홈(핀이 좌우로 미끄러짐) + 포크 + 짐 상자 + 마스트 띠(터널 2개를 지나감)
  const plate=new THREE.Group();plate.position.set(KX,KY,0);G.add(plate);
  const SLH=KR+JHOLE+.5;                                                                         // 홈 반길이
  {const s_=new THREE.Shape();s_.moveTo(-60,-11);s_.lineTo(26,-11);s_.lineTo(26,11);s_.lineTo(6,11);s_.lineTo(6,11+KLS);s_.lineTo(-6,11+KLS);s_.lineTo(-6,11);s_.lineTo(-26,11);s_.lineTo(-26,-5);
   s_.lineTo(-30,-5);s_.lineTo(-30,20);s_.lineTo(-58,20);s_.lineTo(-58,-5);s_.lineTo(-60,-5);s_.closePath();
   const h=new THREE.Path();h.moveTo(-SLH+JHOLE,-JHOLE);h.lineTo(SLH-JHOLE,-JHOLE);h.absarc(SLH-JHOLE,0,JHOLE,-Math.PI/2,Math.PI/2,false);h.lineTo(-SLH+JHOLE,JHOLE);h.absarc(-SLH+JHOLE,0,JHOLE,Math.PI/2,Math.PI*1.5,false);s_.holes.push(h);
   const geo=new THREE.ExtrudeGeometry(s_,{depth:T2,bevelEnabled:false,curveSegments:32});
   // 터널 구간(y∈[82,92]∪[100,110])은 받침판 밑으로: 위 조각 3개 + 밑 조각 2개를 잘라 그림
   const P=(n,c)=>new THREE.Plane(new THREE.Vector3(0,0,n),c);    // n=+1: z≥ -c  ↔  y ≤ PGZ+c
   const top=[[[P(1,-zw(KT[0][0]))],false],[[P(-1,zw(KT[0][1])),P(1,-zw(KT[1][0]))],false],[[P(-1,zw(KT[1][1]))],false]];
   const und=[[[P(-1,zw(KT[0][0])),P(1,-zw(KT[0][1]))],false],[[P(-1,zw(KT[1][0])),P(1,-zw(KT[1][1]))],false]];
   const M=(pl,inter,face,side)=>[mat(face,{roughness:1,clippingPlanes:pl,clipIntersection:inter,...(side||{})}),mat(0xf7f3ea,{roughness:1,clippingPlanes:pl,clipIntersection:inter})];
   for(const [pl,inter] of top){const m=new THREE.Mesh(geo,M(pl,inter,0xf2b705));m.position.z=Z2;m.castShadow=false;plate.add(m)}
   for(const [pl,inter] of und){const m=new THREE.Mesh(geo,M(pl,inter,0xf2b705));m.position.z=-T2-.05;m.castShadow=false;plate.add(m)}
   const zt=Z2+T2+.03,pb=(w,h,c,x,y)=>box(w,h,.04,mat(c),x,y,zt,plate,false);
   pb(34,6,0x3b3f45,-43,-8);pb(28,25,0xc8a06a,-44,7.5);pb(28,3,0xe3c27f,-44,7);pb(3,25,0xe3c27f,-44,7.5);   // 포크 · 짐 상자(테이프)
   pb(52,3,0x1d1f22,0,9.5);pb(52,3,0x1d1f22,0,-9.5)}
  // ---------- 실제 부품
  const X_=new THREE.Group();G.add(X_);X_.visible=false;
  const STEEL=mat(0xaab0b8,{metalness:.7,roughness:.3}),DK=mat(0x2a2d31,{metalness:.4,roughness:.5}),YEL=mat(0xf2b705,{metalness:.25,roughness:.45}),RUB=mat(0x1a1b1d,{roughness:.85}),WOOD=mat(0xb48a5a,{roughness:.9}),CARD=mat(0xc8a06a,{roughness:.95});
  // 마스트 (높이 ≤ 6) — 포크 묶음보다 아래층
  for(const x of[KX-16,KX+16])box(4,134,6,STEEL,x,73,3.4,X_);box(36,5,6,STEEL,KX,138.5,3.4,X_);for(const [a,b] of KT)box(36,b-a,2,STEEL,KX,(a+b)/2,1.4,X_);
  // 유압 실린더(고정) + 피스톤 막대(포크의 절반만 움직임) + 도르래 + 체인
  const cyl=add(new THREE.CylinderGeometry(4.5,4.5,56,24),mat(0xb8402e,{metalness:.4,roughness:.4}),X_);cyl.position.set(KX,62,9);
  const rod=add(new THREE.CylinderGeometry(2.2,2.2,1,16),STEEL,X_);
  const sheave=new THREE.Group();X_.add(sheave);add(new THREE.CylinderGeometry(5,5,3,24).rotateX(Math.PI/2),DK,sheave).position.z=9;
  const chainM=mat(0x3b3f45,{metalness:.5,roughness:.4}),ch1=box(1,1.6,1.6,chainM,0,0,0,X_,false),ch2=box(1,1.6,1.6,chainM,0,0,0,X_,false);
  // 포크 묶음(캐리지 · 포크 · 팔레트 · 짐) — 실린더 위층 z 13~
  const car=new THREE.Group();X_.add(car);
  box(52,22,3,DK,0,0,14.5,car);for(const y of[-6,6])box(52,2,1,STEEL,0,y,16.5,car);
  box(40,5,4,STEEL,-46,-8.5,14,car);box(5,22,4,STEEL,-27,0,14,car);                                  // 포크 (L자)
  for(const x of[-62,-48,-34])box(5,5,6,WOOD,x,-3,19,car);box(36,1.6,8,WOOD,-48,-.5,19,car);           // 팔레트
  box(30,24,22,CARD,-48,12,30,car);box(30,2.4,22.2,mat(0xe3c27f),-48,12,30,car);                     // 짐 상자 (테이프)
  // 차체 (실제) · 무게추 · 머리 보호대 · 좌석 · 뒷바퀴 · 앞바퀴
  box(56,50,22,YEL,42,37,11,X_);box(22,30,10,YEL,3,47,18,X_);box(37,64,26,DK,84.5,40,13,X_);
  for(const x of[-12,60])box(4,64,4,DK,x,94,36,X_);box(84,7,4,DK,24,127.5,38,X_);
  box(20,8,8,DK,36,66,26,X_);box(6,22,8,DK,43,81,26,X_);
  {const w=add(new THREE.TorusGeometry(6,1.2,8,24),DK,X_);w.position.set(16,86,28);w.rotation.y=.4}
  {const rw=add(new THREE.CylinderGeometry(19,19,8,40).rotateX(Math.PI/2),RUB,X_);rw.position.set(70,20,4.4);add(new THREE.CylinderGeometry(11,11,8.4,30).rotateX(Math.PI/2),YEL,X_).position.set(70,20,4.4)}
  {const fw=add(new THREE.CylinderGeometry(22,22,7,40).rotateX(Math.PI/2),RUB,X_);fw.position.set(KX+30,22,4);add(new THREE.CylinderGeometry(13,13,7.4,30).rotateX(Math.PI/2),YEL,X_).position.set(KX+30,22,4)}
  // 모터 · 유압 펌프 · 기름관 · 탱크
  {const mo=add(new THREE.CylinderGeometry(8,8,22,24).rotateZ(Math.PI/2),mat(0x2f5f9e,{metalness:.4,roughness:.4}),X_);mo.position.set(30,40,24);
   add(new THREE.BoxGeometry(12,14,12),mat(0x8c939b,{metalness:.5,roughness:.4}),X_).position.set(14,40,24);
   box(22,16,12,mat(0x4a4f56,{metalness:.4}),52,22,24,X_)}
  tube([[8,40,24],[-4,48,20],[KX+8,40,12],[KX+5,36,9]],1.6,mat(0x1d1f22),X_);
  const oil=particles(60,0xe0522a,4.5);X_.add(oil);
  {const RE=new THREE.LineBasicMaterial({color:0x2b2d31,transparent:true,opacity:.45});X_.traverse(o=>{if(o.isLineSegments&&o.material!==EDGE)o.material=RE})}
  // 돌리는 방향 화살표
  const SW=new THREE.Group();G.add(SW);
  {const AM=new THREE.MeshBasicMaterial({color:0xe8731a,side:THREE.DoubleSide}),a0=Math.PI*.86,a1=Math.PI*1.12,zr=ZD+.6;
   const arc=new THREE.Mesh(new THREE.RingGeometry(33.5,36.5,24,1,a0,a1-a0),AM);arc.position.set(KX,KY,zr);SW.add(arc);
   const hs=new THREE.Shape();hs.moveTo(31,0);hs.lineTo(39,0);hs.lineTo(35,6.5);hs.closePath();const hd=new THREE.Mesh(new THREE.ShapeGeometry(hs),AM);hd.rotation.z=a1;hd.position.set(KX,KY,zr);SW.add(hd)}
  return{G,X:X_,SW,crank,plate,car,rod,sheave,ch1,ch2,oil,pjA}}
const sPath=(P,u)=>{const n=P.length-1,f=Math.min(n-1e-6,Math.max(0,u*n)),i=Math.floor(f),t=f-i;return[P[i][0]+(P[i+1][0]-P[i][0])*t,P[i][1]+(P[i+1][1]-P[i][1])*t,P[i][2]+(P[i+1][2]-P[i][2])*t]};
function poseSteamF(F_,th){
  const {bx,by,cx}=steamC(th),px=cx+SPO;
  F_.crank.rotation.z=th;F_.flyR.rotation.z=th;
  F_.coup.position.set(bx-SAx,by-SAy,0);F_.coup.rotation.z=Math.atan2(SAy-by,cx-bx);
  F_.slider.position.x=cx;F_.xh.position.set(cx,SAy,0);F_.conR.position.set(bx,by,0);F_.conR.rotation.z=Math.atan2(SAy-by,cx-bx);F_.coup.visible=!showReal;F_.crank.visible=!showReal;   // 실제 모습: 받침판 밑을 들락거리는 종이 원판은 숨기고 실제 바퀴만 (늘 종이 위)
  F_.prod.scale.x=px-cx;F_.prod.position.set((cx+px)/2,SAy,6.5);F_.pist.position.x=px;
  const fwd=Math.sin(th)<0;                         // 피스톤이 뒤(오른쪽)로 나감 → 앞 칸에 새 증기
  const pl=px-4,pr=px+4,fC=[(SCY0+pl)/2,pl-SCY0],bC=[(pr+SCY1)/2,SCY1-pr];
  const [nC,oC]=fwd?[fC,bC]:[bC,fC],[nM,oM]=fwd?[F_.chF,F_.chB]:[F_.chB,F_.chF];
  nM.material.color.set(0xf0a35a);nM.material.opacity=.5;oM.material.color.set(0x9aa6b2);oM.material.opacity=.4;
  F_.chF.scale.x=Math.max(.1,fC[1]);F_.chF.position.x=fC[0];F_.chB.scale.x=Math.max(.1,bC[1]);F_.chB.position.x=bC[0];
  F_.valve.position.x=SVC-6*Math.sin(th);if(F_.L){F_.EXTRA.pony.forEach(p=>p.rotation.z=th*45/16);F_.EXTRA.d2.rotation.z=th;F_.EXTRA.cpl.position.set(F_.EXTRA.DX2+SLa*Math.cos(th),SAy+SLa*Math.sin(th),0);const want=showReal?L_TEXR:L_TEX,bmm=F_.EXTRA.baseMat;if(bmm.map!==want){bmm.map=want;bmm.needsUpdate=true}}
  F_.SW.visible=showFlow;
  const on=showFlow&&showReal;[F_.sIn,F_.sEx,F_.fire,F_.smoke].forEach(p=>p.visible=on);
  if(on){const pin=fwd?SCY0+5.5:SCY1-5.5,pex=fwd?SCY1-5.5:SCY0+5.5,eC=fwd?bC[0]:fC[0];
    const IN=F_.L?[[52,72,11],[56,64,7],[SVC,SAy+30,7],[SVC,SAy+24,6.5],[pin,SAy+20,6.5],[pin,SAy+13,6.5],[nC[0],SAy,7]]:[[52,97,33],[52,80,24],[60,66,12],[SVC,SAy+30,6],[SVC,SAy+24,5],[pin,SAy+20,5],[pin,SAy+13,5],[nC[0],SAy,6]];
    const EX=F_.L?[[eC,SAy,7],[pex,SAy+13,6.5],[pex,SAy+19,6.5],[SVC,SAy+21,6.5],[SVC+21,SAy+23,6],[90,SAy+26,5],[88,64,10]]:[[eC,SAy,6],[pex,SAy+13,5],[pex,SAy+19,4],[SVC,SAy+21,4],[SVC+21,SAy+23,5],[101,SAy+24,6],[101,80,12],[95,92,24],[90,97,34],[90,97,74]];
    if(F_.HZ){IN.forEach(q=>q[2]+=F_.HZ);EX.forEach(q=>q[2]+=F_.HZ)}
    const P1=F_.sIn.geometry.attributes.position,P2=F_.sEx.geometry.attributes.position,F=F_.fire.geometry.attributes.position,M=F_.smoke.geometry.attributes.position;
    for(let i=0;i<90;i++){const u=((i/90+tcur*.35)%1),j=((i*7)%5-2)*.6,k=((i*13)%9-4)/4;const a=sPath(IN,u),ja=u>.82?k*nC[1]*.42*(u-.82)/.18:j;P1.setXYZ(i,a[0]+ja,a[1]+((i*3)%5-2)*(u>.82?2.4:.6),a[2]);const b=sPath(EX,u),jb=u<.15?k*oC[1]*.42*(1-u/.15):j;P2.setXYZ(i,b[0]+jb,b[1]+((i*5)%5-2)*(u<.15?2.4:.6),b[2])}
    for(let i=0;i<50;i++){const u=((i/50+tcur*.9)%1);F_.L?F.setXYZ(i,-53+10*((i*37)%50)/50,77+((i*13)%10),44+u*4):F.setXYZ(i,-31+24*((i*37)%50)/50,84+((i*13)%6),34.5+u*6)}
    for(let i=0;i<60;i++){const u=((i/60+tcur*.25)%1);F_.L?M.setXYZ(i,82-u*70+u*10*Math.sin(i*2.3),139+u*28+u*8*Math.cos(i*1.7),27+u*24):M.setXYZ(i,90+u*24*Math.sin(i)+u*16,97+u*10*Math.cos(i*1.7),74+u*56)}
    P1.needsUpdate=P2.needsUpdate=F.needsUpdate=M.needsUpdate=true}
  return{phase:fwd?'나감':'들어옴',seg:fwd?1:0,
    cap:(showReal?(fwd?'<b>앞 칸에 새 증기</b>밸브가 앞 통로를 열어 보일러 증기가 피스톤을 뒤로 밀어요. 뒤 칸의 다 쓴 증기는 밸브 밑을 지나 '+(F_.L?'연통으로 칙칙 뿜어져':'굴뚝으로')+' 나가요'
      :'<b>뒤 칸에 새 증기</b>밸브가 뒤 통로로 옮겨 가 이번엔 피스톤을 앞으로 밀어요 — 갈 때도 올 때도 일하는 복동식. 연결대가 이 왕복을 '+(F_.L?'바퀴(동륜)':'플라이휠')+'의 회전으로 바꿔요')
     :(fwd?'<b>피스톤 나감</b>원판을 돌리면 연결대가 피스톤 막대를 밀어, 막대가 터널 밑으로 미끄러지며 피스톤이 실린더 뒤쪽으로 가요'
      :'<b>피스톤 들어옴</b>같은 방향으로 계속 돌리면 연결대가 막대를 당겨 피스톤이 앞쪽으로 돌아와요 — 한 바퀴 = 한 번 왕복 (30 mm)'))}}

function poseFork(th){
  const v=KR*Math.sin(th),up=Math.cos(th)>0;
  FF.crank.rotation.z=th;FF.plate.position.y=KY+v;FF.car.position.set(KX,KY+v,0);
  FF.crank.visible=FF.plate.visible=FF.pjA.visible=!showReal;
  // 실린더 막대는 포크의 절반만 (체인 도르래 2배)
  const rt=92+v/2;FF.rod.scale.y=rt-88;FF.rod.position.set(KX,(rt+88)/2,9);FF.sheave.position.set(KX,rt,0);
  const seg=(m,x0,y0,x1,y1,z)=>{const L=Math.hypot(x1-x0,y1-y0);m.scale.x=L;m.position.set((x0+x1)/2,(y0+y1)/2,z);m.rotation.z=Math.atan2(y1-y0,x1-x0)};
  seg(FF.ch1,KX+5,rt,KX+5,66,10.5);seg(FF.ch2,KX-5,rt,KX-5,KY+v+11,10.5);
  FF.SW.visible=showFlow;
  const on=showFlow&&showReal;FF.oil.visible=on;
  if(on){const P=FF.oil.geometry.attributes.position,path=[[14,40,24],[8,40,24],[-4,48,20],[KX+8,40,12],[KX+5,36,9],[KX,40,9],[KX,80,9]];
    for(let i=0;i<60;i++){let u=((i/60+tcur*.4)%1);if(!up)u=1-u;const q=sPath(path,u);P.setXYZ(i,q[0],q[1],q[2]+1)}P.needsUpdate=true}
  const deg=Math.round(((th%(2*Math.PI))+2*Math.PI)%(2*Math.PI)*180/Math.PI),sg=deg<90?0:deg<270?1:2;
  return{phase:up?'올라감':'내려옴',seg:sg,
    cap:(showReal?(up?'<b>올라감</b>전기 모터가 유압 펌프를 돌려 기름을 실린더로 보내요. 실린더 막대가 올라가면 도르래에 걸린 체인이 포크를 <b style="color:inherit">2배</b> 높이로 끌어올려요'
      :'<b>내려옴</b>밸브를 열면 짐 무게로 기름이 탱크로 돌아가며 포크가 천천히 내려와요 — 포크는 마스트를 따라 수평 그대로')
     :(up?'<b>올라감</b>원판을 돌리면 크랭크 핀이 포크 판의 가로 홈을 밀어 올려요 — 핀은 홈을 따라 옆으로 미끄러지고, 포크 판은 마스트 터널을 따라 위로만 움직여요'
      :'<b>내려옴</b>계속 같은 방향으로 돌리면 핀이 아래로 내려가며 포크도 내려와요 — 한 바퀴 = 한 번 오르내림 (30 mm)'))+` <span style="opacity:.7">· 포크 ${v>=0?'+':''}${v.toFixed(0)} mm</span>`}}

// ---------- 종이 엔진 모형 (web/src.html 3D 코드 그대로, 화면 조작 부분만 뺌)
const ENG_STATE={desc:''};
const ENG=(()=>{const ENG_ROOT=new THREE.Group();
const BW=90,BD=31,BH=195,ZC=45,R=20,LR=90,RW=24,RB=16,RS=12,DISC=30,PD=48,PH=44,PO=12,PY=0,BR=25.5,BRB=26.1,ZL=100,BAND=[105,155],PART_Y=13,PART_H=91,PX=40,PB=5,FOOT=30;
const W=(x,y,z)=>new THREE.Vector3(x,z,-y);           // 도안 좌표 → 3D
const renderer={setPixelRatio(){},shadowMap:{},domElement:null};
renderer.setPixelRatio(Math.min(2,devicePixelRatio));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;

const scene=ENG_ROOT;scene.background=new THREE.Color(0xc9d3c1);scene.fog=new THREE.Fog(0xc9d3c1,900,2200);renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=.85;
const cam=new THREE.PerspectiveCamera(32,1,1,3000);
scene.add(new THREE.HemisphereLight(0xffffff,0x8a9682,.55));
const sun=new THREE.DirectionalLight(0xffffff,1.1);sun.position.set(160,320,240);sun.castShadow=true;
Object.assign(sun.shadow.camera,{left:-220,right:220,top:260,bottom:-120,near:10,far:900});sun.shadow.mapSize.set(2048,2048);sun.shadow.bias=-.0004;sun.shadow.normalBias=.6;scene.add(sun);
const fill=new THREE.DirectionalLight(0xffffff,.35);fill.position.set(-60,120,400);scene.add(fill);
const mat=(c,o={})=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:.92,metalness:0,side:THREE.DoubleSide},o));
const PAPER=mat(0xf3efe4),PAPER2=mat(0xe9e3d3),ORG=mat(0xf0a36b),SHAFT=mat(0xe9cf96),GREY=mat(0xa7adb6,{roughness:.5,metalness:.25});
const ghostables=[PAPER,PAPER2,GREY];
let CUR='';function add(geo,m,parent=scene){const o=new THREE.Mesh(geo,m);o.userData.part=CUR;o.castShadow=o.receiveShadow=true;parent.add(o);return o}
function box(w,h,d,m,p,parent){const o=add(new THREE.BoxGeometry(w,h,d),m,parent);o.position.copy(p);return o}
function cylZ(r,len,m,p,parent,seg=48){const o=add(new THREE.CylinderGeometry(r,r,len,seg),m,parent);o.rotation.x=Math.PI/2;o.position.copy(p);return o}
function holeShape(pts,holes){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1])));
  for(const [hx,hy,hr] of holes){const h=new THREE.Path();h.absarc(hx,hy,hr,0,Math.PI*2,true);s.holes.push(h)}return s}
// 탁자(매트)
const mat0=add(new THREE.PlaneGeometry(2000,2000),mat(0xa9b89f));mat0.rotation.x=-Math.PI/2;mat0.position.y=-12.01;
// ---------- 몸체 (뒤쪽 절반)
const body=new THREE.Group();scene.add(body);
CUR='plinth';const PL=12;box(BW,PL,BD+FOOT,PAPER,W(0,(BD-FOOT)/2,-PL/2),body);                 // 받침 상자 (두께 12)
CUR='shell';box(BW,1,BD,PAPER2,W(0,BD/2,.5),body);
const back=add(new THREE.ExtrudeGeometry(holeShape([[-BW/2,0],[BW/2,0],[BW/2,BH],[-BW/2,BH]],[[0,ZC,4.6]]),{depth:1,bevelEnabled:false}),PAPER,body);back.position.z=-(BD+1);
for(const s of[-1,1])box(1,BH,BD,PAPER,W(s*(BW/2+.5),BD/2,BH/2),body);
// 앞 틀: 직육면체 앞면에서 크랭크 홈(네모)과 실린더(반원기둥)를 뺀 모양
CUR='frame';const frame=add(new THREE.ExtrudeGeometry(holeShape([[-BW/2,0],[BW/2,0],[BW/2,BH],[BR,BH],[BR,ZL],[PX,ZL],[PX,PB],[-PX,PB],[-PX,ZL],[-BR,ZL],[-BR,BH],[-BW/2,BH]],[]),{depth:1,bevelEnabled:false}),PAPER,body);frame.position.z=-1;
// 크랭크 홈: 깊이 PART_Y, 뒤판(축받이)·바닥·옆 테두리
CUR='tray';const pocket=add(new THREE.ExtrudeGeometry(holeShape([[-PX,PB],[PX,PB],[PX,PART_H],[-PX,PART_H]],[[0,ZC,4.6]]),{depth:1,bevelEnabled:false}),PAPER2,body);pocket.position.z=-(PART_Y+1);
box(2*PX,1,PART_Y,PAPER2,W(0,PART_Y/2,PB-.5),body);
for(const s of[-1,1])box(1,PART_H-PB,PART_Y,PAPER2,W(s*(PX+.5),PART_Y/2,(PB+PART_H)/2),body);
// 실린더 블록: 직육면체에서 반원기둥(반지름 BR, 중심 = 앞면)을 뺀 모양
function blockPlate(z){const pts=[[-BW/2,0],[-BR,0]];
  for(let k=1;k<48;k++){const a=Math.PI-k*Math.PI/48;pts.push([BR*Math.cos(a),BR*Math.sin(a)])}
  pts.push([BR,0],[BW/2,0],[BW/2,BD],[-BW/2,BD]);const o=add(new THREE.ExtrudeGeometry(holeShape(pts,[]),{depth:1,bevelEnabled:false}),PAPER,body);
  o.rotation.x=-Math.PI/2;o.position.y=z-1;}
CUR='uplate';blockPlate(ZL);CUR='frame';blockPlate(BH);CUR='liner';
const liner=add(new THREE.CylinderGeometry(BR,BR,BH-ZL,72,1,true,Math.PI/2,Math.PI),GREY,body);liner.position.copy(W(0,0,(ZL+BH)/2));
// 둥근 제목 띠 (실린더 앞쪽 반원을 감쌈)
function bandTex(){const c=document.createElement('canvas');c.width=1000;c.height=620;const g=c.getContext('2d');
  g.fillStyle='#f3efe4';g.fillRect(0,0,1000,620);g.textAlign='center';g.fillStyle='#4a78c8';g.font='900 150px "Noto Sans KR",sans-serif';g.fillText('엔진 모형',500,250);
  g.fillStyle='#333';g.font='500 56px "Noto Sans KR",sans-serif';g.fillText('2011. 01',500,395);g.fillText('교사: 박병규',500,500);
  const t=new THREE.CanvasTexture(c);t.anisotropy=8;t.encoding=THREE.sRGBEncoding;return t}
const bandMat=mat(0xffffff,{map:bandTex(),side:THREE.FrontSide});
CUR='band';const band=new THREE.Group();scene.add(band);
const bh=BAND[1]-BAND[0];
const bf=add(new THREE.CylinderGeometry(BRB,BRB,bh,72,1,true,-Math.PI/2,Math.PI),bandMat,band);bf.position.copy(W(0,0,(BAND[0]+BAND[1])/2));
const bi=add(new THREE.CylinderGeometry(BRB-.3,BRB-.3,bh,72,1,true,-Math.PI/2,Math.PI),mat(0xe9e3d3,{side:THREE.BackSide}),band);bi.position.copy(bf.position);
document.fonts&&document.fonts.ready.then(()=>{bandMat.map=bandTex();bandMat.needsUpdate=true});
// ---------- 크랭크 (축은 앞뒤 방향)
CUR='crank';const crank=new THREE.Group();crank.position.set(0,ZC,0);scene.add(crank);
cylZ(DISC,6,PAPER,new THREE.Vector3(0,0,-7.5),crank,72);
box(6,6,45.5,SHAFT,new THREE.Vector3(0,0,-(4.5+50)/2),crank);
cylZ(9,.5,ORG,new THREE.Vector3(0,0,-4.25),crank);
box(6,6,16,SHAFT,new THREE.Vector3(0,R,-2.5),crank);
cylZ(9,1,ORG,new THREE.Vector3(0,R,4.5),crank);
// 손으로 돌리는 원기둥 (뒷벽 바깥)
function gripTex(){const c=document.createElement('canvas');c.width=512;c.height=64;const g=c.getContext('2d');g.fillStyle='#f2d2a8';g.fillRect(0,0,512,64);
  g.fillStyle='#d9ab76';for(let k=0;k<24;k++)g.fillRect(k*512/24,0,8,64);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t}
const DRUM_L=15;const drum=cylZ(22,DRUM_L,mat(0xffffff,{map:gripTex()}),new THREE.Vector3(0,0,-(BD+2+DRUM_L/2)),crank,64);
cylZ(22.6,1,mat(0xe9b989),new THREE.Vector3(0,0,-(BD+2.5)),crank,64);cylZ(22.6,1,mat(0xe9b989),new THREE.Vector3(0,0,-(BD+2.5+DRUM_L-1)),crank,64);
// ---------- 커넥팅 로드 (작은 끝이 원점, 큰 끝이 아래)
function rodShape(){const w=RW/2,j=Math.sqrt(RB*RB-w*w),s=new THREE.Shape();
  s.moveTo(RS,0);s.absarc(0,0,RS,0,Math.PI,false);
  const a0=Math.atan2(j,-w);s.lineTo(-w,-LR+j);s.absarc(0,-LR,RB,a0,Math.atan2(j,w),false);s.lineTo(RS,0);
  for(const cy of[0,-LR]){const h=new THREE.Path();h.absarc(0,cy,4.5,0,Math.PI*2,true);s.holes.push(h)}return s}
const RT=8;
CUR='rod';const rod=add(new THREE.ExtrudeGeometry(rodShape(),{depth:RT,bevelEnabled:false,curveSegments:32}),PAPER);
// ---------- 원기둥 피스톤
function ringTex(){const c=document.createElement('canvas');c.width=64;c.height=440;const g=c.getContext('2d');
  g.fillStyle='#f6f4ee';g.fillRect(0,0,64,440);g.fillStyle='#6d6d6d';for(const z of[40,100,160])g.fillRect(0,z,64,32);
  const t=new THREE.CanvasTexture(c);t.wrapS=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t}
CUR='piston';const piston=new THREE.Group();scene.add(piston);
add(new THREE.CylinderGeometry(PD/2,PD/2,PH,64,1,true),mat(0xffffff,{map:ringTex()}),piston).position.y=PH/2-PO;
const ptop=add(new THREE.CircleGeometry(PD/2,64),PAPER,piston);ptop.rotation.x=-Math.PI/2;ptop.position.y=PH-PO;
box(6,6,PD,SHAFT,new THREE.Vector3(0,0,0),piston);
cylZ(6,1,ORG,new THREE.Vector3(0,0,PD/2+.5),piston);
// ================= 실제 엔진 부품 (종이 모형에 겹쳐 보기) =================
CUR='real';const REAL={head:new THREE.Group(),valve:new THREE.Group(),plug:new THREE.Group(),gas:new THREE.Group()};
for(const g of Object.values(REAL))scene.add(g);
const METAL=new THREE.MeshStandardMaterial({color:0x8c96a3,metalness:.7,roughness:.35});
const HEADM=new THREE.MeshStandardMaterial({color:0x7d8794,metalness:.6,roughness:.4,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide});
const HT=26,ZCAM=241,VX=13,LIFT=6;
// 실린더 헤드 (뒤쪽 절반, 반투명) + 캠축 받침
const head=add(new THREE.BoxGeometry(BW,HT,BD),HEADM,REAL.head);head.position.copy(W(0,BD/2,BH+HT/2));head.castShadow=false;
for(const s2 of[-1,1]){const p=box(4,ZCAM-BH-HT+4,8,METAL,W(s2*(BW/2-6),4,(BH+HT+ZCAM)/2),REAL.head)}
const camShaft=new THREE.Group();camShaft.position.copy(W(0,0,ZCAM));REAL.head.add(camShaft);
const cs=add(new THREE.CylinderGeometry(2.5,2.5,BW-6,20),METAL,camShaft);cs.rotation.z=Math.PI/2;
function camMesh(x,color){const sh=new THREE.Shape();const n=48;
  for(let k=0;k<=n;k++){const t=k/n*Math.PI*2,r=5+6*Math.pow(Math.max(0,Math.cos(t)),3);const p=[r*Math.cos(t),r*Math.sin(t)];k?sh.lineTo(...p):sh.moveTo(...p)}
  const piv=new THREE.Group();piv.position.x=x;camShaft.add(piv);
  const m=add(new THREE.ExtrudeGeometry(sh,{depth:6,bevelEnabled:false}),new THREE.MeshStandardMaterial({color,metalness:.5,roughness:.4}),piv);
  m.rotation.y=Math.PI/2;m.position.x=-3;return piv}
// 캠: 캠축은 크랭크의 절반 속도. 로브가 아래를 가리키는 순간 = 밸브 최대 열림 (흡기 90°, 배기 630°)
const camI=camMesh(-VX,0x5d82c4),camE=camMesh(VX,0xb86a4c);
// 밸브 + 스프링
function springGeo(h){const pts=[];for(let k=0;k<=120;k++){const t=k/120;pts.push(new THREE.Vector3(4.2*Math.cos(t*Math.PI*10),t*h,4.2*Math.sin(t*Math.PI*10)))}
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),240,.5,6)}
function valve(x,color){const g=new THREE.Group();REAL.valve.add(g);
  const vm=new THREE.MeshStandardMaterial({color,metalness:.6,roughness:.35});
  const hd=add(new THREE.CylinderGeometry(3,8,3,32),vm,g);hd.position.y=1.5;
  const st=add(new THREE.CylinderGeometry(1.4,1.4,ZCAM-5-BH,12),vm,g);st.position.y=(ZCAM-5-BH)/2;
  const ret=add(new THREE.CylinderGeometry(5,5,1.5,20),METAL,g);ret.position.y=ZCAM-5-BH-6;
  const spring=add(springGeo(12),METAL,g);
  g.position.copy(W(x,0,BH));return {g,spring,ret}}
const vI=valve(-VX,0x5d82c4),vE=valve(VX,0xb86a4c);
// 흡기·배기 통로
function port(sx,color){const c=new THREE.CatmullRomCurve3([W(sx*VX,0,BH+3),W(sx*(VX+4),4,BH+12),W(sx*(BW/2-2),8,BH+16),W(sx*(BW/2+26),8,BH+16)]);
  const m=new THREE.MeshStandardMaterial({color,metalness:.4,roughness:.5,transparent:true,opacity:.5,side:THREE.DoubleSide,depthWrite:false});
  add(new THREE.TubeGeometry(c,60,4.5,16,false),m,REAL.valve).castShadow=false;return c}
const portI=port(-1,0x6f8fb8),portE=port(1,0xa8624a);
// 점화 플러그
const plugTip=W(0,0,BH-1.5);
add(new THREE.CylinderGeometry(3,3,22,20),new THREE.MeshStandardMaterial({color:0xf4f4f0,roughness:.3}),REAL.plug).position.copy(W(0,0,BH+HT-6));
add(new THREE.CylinderGeometry(4.6,4.6,5,6),METAL,REAL.plug).position.copy(W(0,0,BH+5));
add(new THREE.CylinderGeometry(1,1,6,8),METAL,REAL.plug).position.copy(W(0,0,BH+1));
const spark=add(new THREE.SphereGeometry(2.2,16,12),new THREE.MeshBasicMaterial({color:0xffffcc,transparent:true,opacity:0}),REAL.plug);spark.position.copy(plugTip);spark.castShadow=false;
const fire=new THREE.PointLight(0xff7a2a,0,160);REAL.plug.add(fire);
// 연소실 속 기체 (혼합기·연소가스·배기가스)
const gasM=new THREE.MeshBasicMaterial({color:0x5ea0ff,transparent:true,opacity:0,depthWrite:false});
const gas=add(new THREE.CylinderGeometry(PD/2-.3,PD/2-.3,1,48),gasM,REAL.gas);gas.castShadow=false;
const flameM=new THREE.MeshBasicMaterial({color:0xff9a3a,transparent:true,opacity:0,depthWrite:false});
const flame=add(new THREE.SphereGeometry(1,32,16,0,Math.PI*2,0,Math.PI/2),flameM,REAL.plug);flame.rotation.x=Math.PI;flame.castShadow=false;
// ---------- 연료 입자 시뮬레이션 (크랭크 각도로 계산 → 되감기·손으로 돌리기도 그대로 맞음)
const NP=220,rnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
const PT=[];for(let i=0;i<NP;i++)PT.push({fuel:rnd(i,1)<.32,t:12+rnd(i,2)*150,r:Math.sqrt(rnd(i,3))*.9,ph:rnd(i,4)*Math.PI*2,h:.06+rnd(i,5)*.88,e:548+rnd(i,6)*150,sw:.6+rnd(i,7)*.8});
const pGeo=new THREE.BufferGeometry();const pPos=new Float32Array(NP*3),pCol=new Float32Array(NP*3);
pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3));pGeo.setAttribute('color',new THREE.BufferAttribute(pCol,3));
function dotTex(){const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');const gr=g.createRadialGradient(32,32,2,32,32,30);
  gr.addColorStop(0,'rgba(255,255,255,1)');gr.addColorStop(.55,'rgba(255,255,255,.9)');gr.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);return new THREE.CanvasTexture(c)}
const pMat=new THREE.PointsMaterial({size:4.6,vertexColors:true,map:dotTex(),transparent:true,depthWrite:false,alphaTest:.05,toneMapped:false});
const parts=new THREE.Points(pGeo,pMat);parts.frustumCulled=false;REAL.gas.add(parts);
const C_AIR=new THREE.Color(0x4f9dff),C_FUEL=new THREE.Color(0xffd23a),C_HOT=new THREE.Color(0xfff6c8),C_FIRE=new THREE.Color(0xff6a1a),C_SMOKE=new THREE.Color(0x7b7b7b),C_SQ=new THREE.Color(0xb88cff);
const tmpC=new THREE.Color(),tmpV=new THREE.Vector3(),tip=new THREE.Vector3(0,0,BH-1.5);
const sm=x=>x<=0?0:x>=1?1:x*x*(3-2*x);
function chamberPos(p,a,pt){const ang=p.ph+a*.012*p.sw,rr=p.r*(PD/2-1.2);
  return [rr*Math.cos(ang),rr*Math.sin(ang),pt+p.h*Math.max(.6,BH-pt)]}
function particles(a,pt){
  const valveI=[-VX,0,BH-2],valveE=[VX,0,BH-2];let n=0;
  for(let i=0;i<NP;i++){const p=PT[i];let x,y,z,vis=1;const base=p.fuel?C_FUEL:C_AIR;tmpC.copy(base);
    if(a<p.t){ // 흡기 통로 안에서 들어오는 중
      const k=(p.t-a)/55;if(k>1){vis=0;x=y=z=0}else{tmpV.copy(portI.getPoint(k));x=tmpV.x;y=-tmpV.z;z=tmpV.y}}
    else{
      let [cx,cy,cz]=chamberPos(p,a,pt);
      const ent=sm((a-p.t)/22);x=valveI[0]+(cx-valveI[0])*ent;y=valveI[1]+(cy-valveI[1])*ent;z=valveI[2]+(cz-valveI[2])*ent;
      // 압축: 공간이 좁아질수록 보라빛으로 뜨거워짐
      if(a>=180&&a<358)tmpC.lerp(C_SQ,sm((a-180)/178)*.55);
      // 폭발: 플러그에서 불꽃 앞면이 퍼짐
      if(a>=358){const d=Math.hypot(x-tip.x,y-tip.y,z-tip.z),fr=(a-358)*1.25;
        if(d<fr){const since=(fr-d)/1.25;                       // 불붙은 뒤 지난 각도
          if(since<14)tmpC.copy(C_HOT);else if(since<70)tmpC.copy(C_HOT).lerp(C_FIRE,sm((since-14)/56));else tmpC.copy(C_FIRE).lerp(C_SMOKE,sm((since-70)/110));
          const burst=1+.16*Math.sin(Math.min(1,since/40)*Math.PI);x*=burst;y*=burst}
        else tmpC.lerp(C_SQ,.55)}
      // 배기: 배기 밸브로 빠져나감
      if(a>=p.e){const out=(a-p.e)/30;
        if(out<1){x+=(valveE[0]-x)*sm(out);y+=(valveE[1]-y)*sm(out);z+=(valveE[2]-z)*sm(out)}
        else{const k=(out-1)*.55;if(k>1)vis=0;else{tmpV.copy(portE.getPoint(k));x=tmpV.x;y=-tmpV.z;z=tmpV.y}}}
    }
    if(!vis){pPos[n*3]=0;pPos[n*3+1]=-999;pPos[n*3+2]=0}else{const w=W(x,y,z);pPos[n*3]=w.x;pPos[n*3+1]=w.y;pPos[n*3+2]=w.z}
    pCol[n*3]=tmpC.r;pCol[n*3+1]=tmpC.g;pCol[n*3+2]=tmpC.b;n++}
  pGeo.attributes.position.needsUpdate=true;pGeo.attributes.color.needsUpdate=true}
function lift(a,s){const t=a-s;return t>0&&t<180?LIFT*Math.sin(Math.PI*t/180):0}
const DESC=['흡입: 흡기 밸브가 열리고 피스톤이 내려가며 공기(파랑)와 연료(노랑) 입자를 빨아들여요.',
 '압축: 두 밸브가 닫히고 피스톤이 올라가 입자들을 좁은 공간에 꽉 눌러요(뜨거워져 보랏빛).',
 '폭발: 플러그 불꽃에서 불길이 퍼지며 입자가 타고(흰→주황), 커진 압력이 피스톤을 밀어 내려요.',
 '배기: 배기 밸브가 열리고 피스톤이 올라가며 타고 남은 가스(회색)를 밀어내요.'];
let lastA=0;
function realPose(a,pt,dt){
  const ph=a*Math.PI/360;
  camI.rotation.x=-(ph-Math.PI/4)-Math.PI/2;
  camE.rotation.x=-(ph-Math.PI*7/4)-Math.PI/2;
  const li=lift(a,0),le=lift(a,540);
  for(const [v,l] of[[vI,li],[vE,le]]){v.g.position.y=BH-l;const top=ZCAM-5-BH-6,bot=HT+l+.5;
    v.spring.position.y=bot;const hh=Math.max(1,top-bot);if(Math.abs((v.h||0)-hh)>.05){v.spring.geometry.dispose();v.spring.geometry=springGeo(hh);v.h=hh}v.ret.position.y=top+.75}
  // 기체
  const h=Math.max(.5,BH-pt);gas.scale.y=h;gas.position.copy(W(0,0,pt+h/2));
  let col=0x5ea0ff,op=0;
  if(a<180){col=0x5ea0ff;op=.06+.08*a/180}else if(a<360){col=0x6b5fe0;op=.14+.2*(a-180)/180}
  else if(a<450){const t=(a-360)/90;col=new THREE.Color(0xffb347).lerp(new THREE.Color(0x9a8f86),t).getHex();op=.45-.3*t}
  else if(a<540){col=0x9a8f86;op=.15}else{col=0x8a8a8a;op=.15*(1-(a-540)/180)}
  gasM.color.setHex(col);gasM.opacity=op;
  // 불꽃·화염
  const sp=a>=352&&a<366?1:0;spark.material.opacity=sp*(.6+.4*Math.random());spark.scale.setScalar(.6+Math.random()*.8);
  const f=a>=358&&a<450?Math.max(0,1-(a-358)/92):0;flameM.opacity=f*.8;
  const fr=Math.min(PD/2-1,2+(a-358)*1.2);flame.scale.set(fr,Math.min(h,fr*.6+1),fr);flame.position.copy(W(0,0,BH));
  fire.position.copy(W(0,-10,BH-4));fire.intensity=(sp*1.5+f*2.5);
  particles(a,pt);
  const st=Math.floor(a/180);ENG_STATE.desc=DESC[st];
}
// ---------- 움직임
function kin(th){const px=R*Math.sin(th),pz=ZC+R*Math.cos(th);return[px,pz,pz+Math.sqrt(LR*LR-px*px)]}
// 종이 부분(몸체·크랭크·피스톤·제목 띠)은 실물이 있으니 숨기고, 실제 부품(실린더 헤드·밸브·플러그·연소 가스)만 겹침
ENG_ROOT.children.slice().forEach(c=>{if(c.isLight||c===mat0)ENG_ROOT.remove(c)});
const RL=Object.values(REAL),PAPERS=ENG_ROOT.children.filter(c=>!RL.includes(c));
RL.forEach(g=>g.visible=true);
function setPaper(on){PAPERS.forEach(c=>c.visible=on)}setPaper(true);
function pose(ang){const th=ang*Math.PI/180,[px,pz,ppz]=kin(th);crank.rotation.z=-th;piston.position.copy(W(0,PY,ppz));
  rod.position.copy(W(0,RT/2,ppz));rod.rotation.z=Math.atan2(px,ppz-pz);const a=((ang%720)+720)%720;realPose(a,ppz-PO+PH,1/60);return ENG_STATE.desc}
return{root:ENG_ROOT,pose,setPaper}})();

// ---------- 작품 4종 만들기 ----------
const SF=buildSteamFlat(false),LF=buildSteamFlat(true),WP2=buildWiperFlat(),FF=buildForkFlat();
function poseWiperAR(th){const f2=fourBarF(th);
  WP2.crank.rotation.z=th;WP2.rock.rotation.z=f2.psi;WP2.coup.position.set(f2.Bx,f2.By,0);WP2.coup.rotation.z=Math.atan2(f2.Cy-f2.By,f2.Cx-f2.Bx);
  WP2.shaft.rotation.z=th;WP2.wheelR.rotation.z=th;WP2.worm.rotation.x=th*30;WP2.dLink.position.set(FAx+f2.Bx,FAy+f2.By,0);WP2.dLink.rotation.z=Math.atan2(f2.Cy-f2.By,f2.Cx-f2.Bx);
  WP2.studC.position.set(FAx+f2.Cx,FAy+f2.Cy,6.4);WP2.rock2.rotation.z=f2.psi;WP2.arm2.rotation.z=f2.psi;WP2.arm1.rotation.z=f2.psi;WP2.link.position.set(FAx+f2.Cx,FAy+f2.Cy,0);
  WP2.rain(f2.psi+F_OFF,showFlow,tcur);
  const up=fourBarF(th+.02).psi>f2.psi;
  return{cap:up?'<b>올라가며 닦기</b>모터가 웜기어로 원판을 돌리면 크랭크 → 연결대 → 흔들대가 회전을 왕복으로 바꾸고, 평행 막대가 조수석 와이퍼도 함께 움직여요'
    :'<b>내려오며 닦기</b>모터는 계속 같은 방향으로 돌지만 흔들대가 되돌아와 두 와이퍼가 함께 내려와요'}}
// 받침판(가로 210 mm) 가운데 = 인식 이미지 가운데, 이미지 폭 = 1
const MODELS=[
  {name:'⑦ 증기기관',G:SF.G,X:SF.X,pose:th=>poseSteamF(SF,th)},
  {name:'⑦-2 증기기관차',G:LF.G,X:LF.X,pose:th=>poseSteamF(LF,th)},
  {name:'⑧ 4절 링크 와이퍼',G:WP2.G,X:WP2.X,pose:poseWiperAR},
  {name:'⑨ 지게차',G:FF.G,X:FF.X,pose:poseFork}];
for(const m of MODELS){m.root=new THREE.Group();m.root.scale.setScalar(1/(2*PWX));m.root.add(m.G);
  m.G.visible=true;m.G.rotation.set(0,0,0);m.G.position.set(0,-PHY/2,0);
  m.G.children.forEach(c=>{if(c!==m.X)c.visible=false});m.X.visible=true}
// ④ 종이 엔진: 입체 모형은 A5 'AR 받침 카드' 뒤쪽 점선 자리에 세우고, 앞쪽 무늬로 인식 → 카드를 인식해 엔진 위치를 앎
{const card=new THREE.Group();card.scale.setScalar(1/210);const eg=new THREE.Group();eg.position.set(0,37,12);eg.rotation.x=Math.PI/2;eg.add(ENG.root);card.add(eg);
 {const cv=document.createElement('canvas');cv.width=cv.height=128;const x=cv.getContext('2d'),gr=x.createRadialGradient(64,64,10,64,64,64);
  gr.addColorStop(0,'rgba(0,0,0,.55)');gr.addColorStop(.6,'rgba(0,0,0,.3)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,128,128);
  const sh=new THREE.Mesh(new THREE.PlaneGeometry(120,88),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(cv),transparent:true,depthWrite:false}));
  sh.position.set(0,36.5,.4);sh.renderOrder=-1;card.add(sh)}   // 받침 아래 그림자 → 바닥에 붙어 보이게
 MODELS.push({eng:1,name:'④ 종이 엔진 모형',root:card,X:ENG.root,pose:th=>{const d=ENG.pose(th*360/Math.PI);const k=d.indexOf(':');return{cap:'<b>'+d.slice(0,k)+'</b>'+d.slice(k+1)}}})}
const $=id=>document.getElementById(id);
let mt=null,th=0,playing=true,last=performance.now(),cur=-1;
const tg=(id,f)=>{$(id).onclick=()=>{const on=$(id).getAttribute('aria-pressed')!=='true';$(id).setAttribute('aria-pressed',on);f(on)}};
tg('play',on=>playing=on);tg('flow',on=>showFlow=on);tg('real',on=>MODELS.forEach(m=>m.X.visible=on));tg('paper',on=>ENG.setPaper(on));
$('ang').oninput=e=>{th=+e.target.value*Math.PI/180;playing=false;$('play').setAttribute('aria-pressed',false)};
// ---------- 바닥 안정화: 중력 센서로 기울기 보정 + 부드럽게 + 잠깐 가려져도 유지 ----------
const GRAV=new THREE.Vector3(),gS=new THREE.Vector3();let gOK=false,iOS=false;
let gSign=1,dotAvg=0,nFr=0;
function onMotion(e){const a=e.accelerationIncludingGravity;if(!a||a.x==null)return;
  const k=gSign,ang=((screen.orientation&&screen.orientation.angle)||window.orientation||0)*Math.PI/180;
  const gx=a.x*k,gy=a.y*k,gz=a.z*k,c=Math.cos(ang),s2=Math.sin(ang);
  gS.set(gx*c+gy*s2,-gx*s2+gy*c,gz);if(gS.length()<3)return;gS.normalize();
  if(!gOK){GRAV.copy(gS);gOK=true}else GRAV.lerp(gS,.1).normalize()}
const FOOT_C=new THREE.Vector3(0,37.5/210,0);   // 엔진 받침 자리(카드 단위)
const tp=new THREE.Vector3(),tq=new THREE.Quaternion(),ts=new THREE.Vector3(),sp=new THREE.Vector3(),sq=new THREE.Quaternion(),ss=new THREE.Vector3(1,1,1);
const nv=new THREE.Vector3(),pv=new THREE.Vector3(),yv=new THREE.Vector3(),xv=new THREE.Vector3(),bm=new THREE.Matrix4(),ZERO=new THREE.Vector3();let lev=false,stT=0;
let anchors=[],seen=-1,lostAt=0,have=false,FOL=null;
{const q=new URLSearchParams(location.search).get('fov');self.MINDAR_FOV_LONG=q?+q:72}   // 카메라 화각(긴 변, 도) — 기종에 따라 ?fov=65 처럼 바꿀 수 있음
$('go').onclick=async()=>{
  $('start').style.display='none';
  try{if(typeof DeviceMotionEvent!=='undefined'&&DeviceMotionEvent.requestPermission){gSign=-1;await DeviceMotionEvent.requestPermission()}}catch(e){}
  addEventListener('devicemotion',onMotion);
  mt=new MindARThree({container:$('ar'),imageTargetSrc:'./target.mind',maxTrack:1,filterMinCF:0.001,filterBeta:0.01,missTolerance:8,warmupTolerance:3,uiScanning:'no'});
  const r=mt.renderer,sc=mt.scene,cam=mt.camera;r.localClippingEnabled=true;
  sc.add(new THREE.HemisphereLight(0xffffff,0x8a8070,1.1));const dl=new THREE.DirectionalLight(0xffffff,.9);dl.position.set(.4,1,.8);sc.add(dl);
  FOL=new THREE.Group();FOL.matrixAutoUpdate=false;FOL.visible=false;sc.add(FOL);
  const show=i=>{if(cur!==i){FOL.clear();FOL.add(MODELS[i].root);have=false}cur=i;FOL.visible=true;
    $('st').textContent=MODELS[i].name+' 인식됨';$('hint').style.display='none';$('cap').style.display='block';$('paper').style.display=MODELS[i].eng?'':'none'};
  MODELS.forEach((m,i)=>{const a=mt.addAnchor(i);anchors.push(a);
    a.onTargetFound=()=>{seen=i;show(i)};
    a.onTargetLost=()=>{if(seen===i){seen=-1;lostAt=performance.now()}}});
  try{await mt.start()}catch(e){$('st').textContent='카메라를 열 수 없어요 — 권한을 확인해 주세요';return}
  r.setAnimationLoop(()=>{const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;tcur+=dt;
    if(playing){th=(th+dt*1.6)%(Math.PI*2);$('ang').value=Math.round(th*180/Math.PI)}
    if(cur>=0&&seen===cur){
      anchors[cur].group.matrix.decompose(tp,tq,ts);
      if(gOK){   // 받침판은 책상 위에 평평 → 위쪽은 중력 센서로, 카드에서는 위치와 방향(돌림)만 가져옴
        nv.set(0,0,1).applyQuaternion(tq);dotAvg=dotAvg*.97+nv.dot(GRAV)*.03;nFr++;
        if(nFr>45&&dotAvg<-.25){gSign*=-1;GRAV.negate();dotAvg=-dotAvg}     // 기종마다 센서 부호가 달라 스스로 맞춤
        if(nFr>20&&dotAvg>.25){
          const pc=MODELS[cur].eng?FOOT_C:ZERO;pv.copy(pc).multiply(ts).applyQuaternion(tq).add(tp);
          yv.set(0,1,0).applyQuaternion(tq);yv.addScaledVector(GRAV,-yv.dot(GRAV)).normalize();xv.crossVectors(yv,GRAV);
          bm.makeBasis(xv,yv,GRAV);tq.setFromRotationMatrix(bm);
          tp.copy(pv).sub(pc.clone().multiply(ts).applyQuaternion(tq));lev=true}else lev=false}
      if(!have){sp.copy(tp);sq.copy(tq);ss.copy(ts);have=true}
      else{const k=MODELS[cur].eng?.2:.4;sp.lerp(tp,k);sq.slerp(tq,k);ss.lerp(ts,k)}
      FOL.matrix.compose(sp,sq,ss);FOL.visible=true;
      if(now-stT>500){stT=now;$('st').textContent=MODELS[cur].name+(lev?' · 수평 보정 중':gOK?' · 수평 맞추는 중':' · 기울기 센서 없음')}}
    else if(cur>=0&&now-lostAt>1500){FOL.visible=false;cur=-1;have=false;$('st').textContent='받침판을 찾는 중…';$('hint').style.display='block';$('cap').style.display='none'}
    if(cur>=0){const o=MODELS[cur].pose(th);$('cap').innerHTML=o.cap}
    r.render(sc,cam)});
};

// ---------- 바닥 고정 모드 (WebXR · ARCore) : 바닥(책상)을 3D로 추적 → 모형이 그 자리에 붙어 있음 ----------
if(/KAKAOTALK/i.test(navigator.userAgent)){$('kakao').style.display='block';
  $('toChrome').href='intent://'+location.host+location.pathname+'#Intent;scheme=https;package=com.android.chrome;end'}
MODELS.forEach((m,i)=>{const o=document.createElement('option');o.value=i;o.textContent=m.name;$('mdl').appendChild(o)});$('mdl').value=MODELS.length-1;
$('xr').onclick=async()=>{
  let ok=false;try{ok=navigator.xr&&await navigator.xr.isSessionSupported('immersive-ar')}catch(e){}
  if(!ok){alert('이 브라우저(기기)는 바닥 고정 모드를 지원하지 않아요.\n안드로이드 휴대폰의 Chrome 앱에서 주소를 열어 주세요.\n(카카오톡·삼성 인터넷 안에서는 안 될 수 있어요. Google Play 서비스(AR) 필요)');return}
  const r=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(2,devicePixelRatio));r.setSize(innerWidth,innerHeight);
  r.xr.enabled=true;r.localClippingEnabled=true;$('ar').appendChild(r.domElement);
  const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,innerWidth/innerHeight,.01,50);
  sc.add(new THREE.HemisphereLight(0xffffff,0x8a8070,1.1));const dl=new THREE.DirectionalLight(0xffffff,.9);dl.position.set(.3,1,.4);sc.add(dl);
  const ret=new THREE.Mesh(new THREE.RingGeometry(.025,.035,40).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0xffffff}));ret.matrixAutoUpdate=false;ret.visible=false;sc.add(ret);
  // 놓인 자리(PL) → 돌림(Y) → 받침판 좌표(가로 210 mm = 1, 실제 크기 0.21 m)
  const PL=new THREE.Group();PL.visible=false;sc.add(PL);
  const holder=new THREE.Group();holder.scale.setScalar(.21);holder.rotation.x=-Math.PI/2;PL.add(holder);
  const A5=[[-.5,-74/210],[.5,-74/210],[.5,74/210],[-.5,74/210]].map(([x,y])=>new THREE.Vector3(x,y,.002));
  const frameL=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(A5),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.8}));holder.add(frameL);
  // 놓기 전 미리보기 테두리(받침판 크기)
  const ghostPts=oy=>A5.map(v=>new THREE.Vector3(v.x*.21,0,-(v.y+oy)*.21));const ghost=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(ghostPts(0)),new THREE.LineBasicMaterial({color:0xffffff}));ghost.matrixAutoUpdate=false;ghost.visible=false;sc.add(ghost);
  let sel=+$('mdl').value,placing=true;
  const pick=i=>{sel=i;holder.children.slice().forEach(c=>{if(c!==frameL)holder.remove(c)});const m=MODELS[i];const oy=m.eng?-37.5/210:0;holder.position.set(0,0,0);holder.userData.oy=oy;ghost.geometry.setFromPoints(ghostPts(oy));m.root.position.set(0,oy,0);frameL.position.set(0,oy,0);
    $('hint').textContent=m.eng?'책상을 천천히 비추다가 원이 나타나면, 엔진 받침 상자 자리(점선) 가운데에 원을 맞추고 화면을 톡 치세요':'책상을 천천히 비추다가 원이 나타나면, 받침판 가운데에 원을 맞추고 화면을 톡 치세요';m.root.quaternion.identity();m.root.scale.setScalar(m.eng?1/210:1/(2*PWX));holder.add(m.root);
    $('paper').style.display=m.eng?'':'none'};
  MODELS.forEach(m=>m.root.traverse(o=>{if(o.isPoints){const mt=o.material;if(mt.userData.s0==null)mt.userData.s0=mt.size;mt.size=mt.userData.s0*.001}}));  // 입자 크기 mm → m
  pick(sel);$('mdl').onchange=e=>pick(+e.target.value);
  const say=t=>{$('st').textContent=t};
  $('start').style.display='none';
  ['mdl','rotL','rotR','replace'].forEach(id=>$(id).style.display='');
  $('rotL').onclick=()=>PL.rotation.y+=Math.PI/36;$('rotR').onclick=()=>PL.rotation.y-=Math.PI/36;
  $('replace').onclick=()=>{placing=true;PL.visible=false;$('hint').style.display='block';$('cap').style.display='none'};
  document.querySelectorAll('.bar,#cap,select,button').forEach(e=>e.addEventListener('beforexrselect',ev=>ev.preventDefault()));
  let sess;try{sess=await navigator.xr.requestSession('immersive-ar',{requiredFeatures:['hit-test'],optionalFeatures:['dom-overlay'],domOverlay:{root:document.body}})}
  catch(e){alert('AR을 시작할 수 없어요: '+e.message);location.reload();return}
  r.xr.setReferenceSpaceType('local');await r.xr.setSession(sess);
  r.domElement.style.display='none';document.documentElement.style.background=document.body.style.background='transparent';
  const vs=await sess.requestReferenceSpace('viewer');const hs=await sess.requestHitTestSource({space:vs});
  sess.addEventListener('end',()=>location.reload());
  const cp=new THREE.Vector3();
  sess.addEventListener('select',()=>{if(!placing||!ret.visible)return;
    PL.position.setFromMatrixPosition(ret.matrix);r.xr.getCamera().getWorldPosition(cp);
    PL.rotation.set(0,Math.atan2(cp.x-PL.position.x,cp.z-PL.position.z),0);    // 받침판 앞쪽이 나를 보게
    PL.visible=true;placing=false;ret.visible=ghost.visible=false;$('hint').style.display='none';$('cap').style.display='block'});
  say('바닥 고정 모드');
  r.setAnimationLoop((t,frame)=>{const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;tcur+=dt;
    if(playing){th=(th+dt*1.6)%(Math.PI*2);$('ang').value=Math.round(th*180/Math.PI)}
    if(frame&&placing){const hits=frame.getHitTestResults(hs);
      if(hits.length){const p=hits[0].getPose(r.xr.getReferenceSpace());ret.matrix.fromArray(p.transform.matrix);ret.visible=true;
        // 미리보기 테두리: 원 위치에, 받침판 앞쪽이 나를 보게
        const q=new THREE.Vector3().setFromMatrixPosition(ret.matrix);r.xr.getCamera().getWorldPosition(cp);
        const oy=holder.userData.oy||0;ghost.position.set(0,0,0);
        ghost.matrix.compose(q,new THREE.Quaternion().setFromEuler(new THREE.Euler(0,Math.atan2(cp.x-q.x,cp.z-q.z),0)),new THREE.Vector3(1,1,1));ghost.visible=true}
      else ret.visible=ghost.visible=false}
    if(PL.visible){const o=MODELS[sel].pose(th);$('cap').innerHTML=o.cap;say(MODELS[sel].name+' · 바닥 고정')}
    r.render(sc,cam)});
};

// 안내 문구(cap)를 아래 메뉴 바로 위에
const fitCap=()=>{const b=document.querySelector('.bar.bot');if(b)$('cap').style.bottom=(b.offsetHeight+8)+'px'};
addEventListener('resize',fitCap);setInterval(fitCap,500);fitCap();
