// 종이 오토마타 AR — 증기기관차 (MindAR 이미지 추적 + three.js)
// 받침판 인쇄(A5) 이미지를 인식해, 목업과 같은 '실제 부품' 3D를 받침판 좌표(mm) 그대로 겹쳐 보여 줍니다.
import * as THREE from 'three';
import {MindARThree} from './lib/mindar/mindar-image-three.prod.js';
let showReal=true,showFlow=true,tcur=0;
const S=new THREE.Group(),LO=new THREE.Group(),SREAL=[];
// ---------- 목업(web5)에서 그대로 가져온 모델 코드 ----------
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

const FAx=-85,FAy=33.5,FT=.25;            // A4 200 g: 크랭크 중심 A는 왼쪽·아래 가장자리에서 30 mm            // A4 받침판 왼쪽·아래 가장자리에서 46 mm                                   // 크랭크 중심 A (받침판 위 좌표)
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

// ---------- AR 연결 ----------
const LF=buildSteamFlat(true);
LF.G.rotation.set(0,0,0);LF.G.position.set(0,-PHY/2,0);              // 받침판 가운데 = 인식 이미지 가운데
LF.G.children.forEach(c=>{if(c!==LF.X)c.visible=false});LF.X.visible=true;   // 종이는 실물이 있으므로 실제 부품만
const root=new THREE.Group();root.scale.setScalar(1/(2*PWX));root.add(LO);       // 이미지 폭(210 mm) = 1
const $=id=>document.getElementById(id);
let mt=null,th=0,playing=true,last=performance.now(),found=false;
const tg=(id,f)=>{$(id).onclick=()=>{const on=$(id).getAttribute('aria-pressed')!=='true';$(id).setAttribute('aria-pressed',on);f(on)}};
tg('play',on=>playing=on);tg('flow',on=>showFlow=on);tg('real',on=>{LF.X.visible=on});
$('ang').oninput=e=>{th=+e.target.value*Math.PI/180;playing=false;$('play').setAttribute('aria-pressed',false)};
$('go').onclick=async()=>{
  $('start').style.display='none';
  mt=new MindARThree({container:$('ar'),imageTargetSrc:'./target.mind',filterMinCF:0.0001,filterBeta:0.001,uiScanning:'no'});
  const {renderer,scene,camera}=mt;renderer.localClippingEnabled=true;
  scene.add(new THREE.HemisphereLight(0xffffff,0x8a8070,1.1));const dl=new THREE.DirectionalLight(0xffffff,.9);dl.position.set(.4,1,.8);scene.add(dl);
  const anchor=mt.addAnchor(0);anchor.group.add(root);
  anchor.onTargetFound=()=>{found=true;$('st').textContent='받침판 인식됨';$('hint').style.display='none';$('cap').style.display='block'};
  anchor.onTargetLost=()=>{found=false;$('st').textContent='받침판을 찾는 중…';$('hint').style.display='block';$('cap').style.display='none'};
  try{await mt.start()}catch(e){$('st').textContent='카메라를 열 수 없어요 — 권한을 확인해 주세요';return}
  renderer.setAnimationLoop(()=>{const now=performance.now(),dt=Math.min(.05,(now-last)/1000);last=now;tcur+=dt;
    if(playing){th=(th+dt*1.6)%(Math.PI*2);$('ang').value=Math.round(th*180/Math.PI)}
    const r=poseSteamF(LF,th);if(found)$('cap').innerHTML=r.cap;
    renderer.render(scene,camera)});
};
