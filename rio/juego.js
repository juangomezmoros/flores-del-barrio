// Flores del Barrio: el río. Un mapa pensado para jugar, no el mapa real.
// Cadena del juego: hojas + pasto + orgánicos → paca → tierra → flores, orillas y huerta → comida → vecinos → el barrio revive.
import * as T from 'three';

// ======================= REGLAS (para ajustar fácil) =======================
const CAPA={hoja:4,pasto:3,organico:2};       // lo que lleva cada capa de la paca
const CAPAS=2, PISADAS=6;                      // capas por paca; puntos para compactar una capa (pisada perfecta vale 2)
const TIERRA_POR_PACA=10, MADURA=9;            // tierra que da una paca y segundos que tarda en estar lista
const CANASTA=[12,20,30], VEL=[7,9];           // capacidad de la canasta; velocidad descalzo y con botas
const BASURA=24, PREMIOS=[8,16,24];            // basura del río y a cuántas la recicladora te da una herramienta
const TIERRA={plantero:4,orilla:4,huerta:6}, COMIDA_OLLA=12;   // la huerta tiene 4 camas y cada una pide su tierra
const NOMBRE={hoja:['Hoja seca','Va a la paca'],pasto:['Pasto cortado','Va a la paca'],organico:['Sobras de cocina','Van a la paca'],
  basura:['Basura','Llévasela a doña Nubia'],tierra:['Tierra buena','Para sembrar'],comida:['Cosecha','Para la olla comunitaria']};
const ICO={};   // se llena con una foto de cada modelo: lo que ves en el rótulo es lo mismo que ves en el piso

// ======================= ESCENA =======================
const $=id=>document.getElementById(id), rnd=(a,b)=>a+Math.random()*(b-a), dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const render=new T.WebGLRenderer({canvas:$('juego'),antialias:true});
render.shadowMap.enabled=true; render.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(), SECO=new T.Color('#d8cdb8'), CIELO=new T.Color('#bfe6f5');
scene.background=SECO.clone(); scene.fog=new T.Fog(SECO.clone(),60,115);
const cam=new T.PerspectiveCamera(35,1,1,160), GIRO=.38, ALTO=.92; let lejos=30, zoom=1;
scene.add(new T.HemisphereLight('#ffffff','#a89878',1.7));
const sol=new T.DirectionalLight('#fff1d6',2.1); sol.castShadow=true; sol.shadow.mapSize.set(1024,1024);
Object.assign(sol.shadow.camera,{left:-20,right:20,top:24,bottom:-24,near:1,far:80}); sol.shadow.bias=-.0015; scene.add(sol,sol.target);
function ajustar(){ const w=innerWidth,h=innerHeight; render.setPixelRatio(Math.min(2,devicePixelRatio||1)); render.setSize(w,h,false);
  cam.aspect=w/h; cam.updateProjectionMatrix(); lejos=Math.max(27,Math.min(44,13.5/(.63*cam.aspect))); }
addEventListener('resize',ajustar); ajustar();

// Todo nace gris. El color vuelve en círculos ("focos") que crecen donde siembras.
const FOCOS=24, uFocos={value:Array.from({length:FOCOS},()=>new T.Vector3(0,0,-9))}, focos=[];
function foco(x,z,r,ya){ if(focos.length>=FOCOS) return; focos.push({x,z,r,v:ya?r:0}); }
const mats={};
function mat(color,fijo){ const k=color+(fijo?'f':''); if(mats[k]) return mats[k]; const m=mats[k]=new T.MeshLambertMaterial({color,flatShading:true});
  if(!fijo){ m.customProgramCacheKey=()=>'vivo'; m.onBeforeCompile=s=>{ s.uniforms.focos=uFocos;
    s.vertexShader='varying vec2 vPz;\n'+s.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      vec4 wpz=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        wpz=instanceMatrix*wpz;
      #endif
      vPz=(modelMatrix*wpz).xz;`);
    s.fragmentShader=`varying vec2 vPz;\nuniform vec3 focos[${FOCOS}];\n`+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
      float viv=0.; for(int i=0;i<${FOCOS};i++){ vec3 f=focos[i]; viv=max(viv,1.-smoothstep(f.z-1.,f.z+.5,distance(vPz,f.xy))); }
      float gr=dot(diffuseColor.rgb,vec3(.3,.59,.11));
      diffuseColor.rgb=mix(mix(vec3(gr),vec3(.46,.38,.29),.5),diffuseColor.rgb,viv);`); }; }
  return m; }
const caja=(w,h,d)=>new T.BoxGeometry(w,h,d), cil=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n), bola=(r,d=1)=>new T.IcosahedronGeometry(r,d), cono=(r,h,n=6)=>new T.ConeGeometry(r,h,n);
function M(geo,color,x,y,z,p,fijo){ const m=new T.Mesh(geo,mat(color,fijo)); m.position.set(x,y,z); m.castShadow=m.receiveShadow=true; (p||scene).add(m); return m; }
const G=(x=0,y=0,z=0,p)=>{ const g=new T.Group(); g.position.set(x,y,z); (p||scene).add(g); return g; };

// ======================= MAPA =======================
const rioX=z=>-13+2.2*Math.sin(z*.13), ANCHO=3.4, orillaX=z=>rioX(z)+ANCHO;
const LIM={x:17,z:21};
function plano(w,d,color,x,z,y){ const m=M(new T.PlaneGeometry(w,d),color,x,y,z); m.rotation.x=-Math.PI/2; m.castShadow=false; return m; }
plano(140,140,'#86c95f',0,0,0);
plano(3.4,60,'#e8d3a2',8.3,0,.02); plano(16,2.2,'#e8d3a2',1,4.4,.025); plano(13,9.5,'#9ed873',0,-11,.015); plano(7.5,7,'#ecd9ae',3.8,13,.03);
function franja(a,b,y,material){ const v=[],ix=[]; let n=0; for(let z=-60;z<=60;z+=1.5){ v.push(rioX(z)+a,y,z,rioX(z)+b,y,z); if(n){ const k=n*2; ix.push(k-2,k,k-1,k-1,k,k+1); } n++; }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(v,3)); g.setIndex(ix); g.computeVertexNormals(); const m=new T.Mesh(g,material); m.receiveShadow=true; scene.add(m); return m; }
franja(-ANCHO-.9,ANCHO+.9,.03,mat('#c9a86a'));
const AGUA_SUCIA=new T.Color('#7a6a45'), AGUA=new T.Color('#46b5e0'), aguaMat=new T.MeshLambertMaterial({color:AGUA_SUCIA.clone()}); franja(-ANCHO,ANCHO,.05,aguaMat);
const olas=new T.InstancedMesh(new T.PlaneGeometry(.12,1.3).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:'#ffffff',transparent:true,opacity:.35}),46); olas.frustumCulled=false; scene.add(olas);
const olaD=Array.from({length:46},()=>({z:rnd(-34,34),o:rnd(-2.9,2.9),v:rnd(1,2)}));

const choques=[];   // {x,z,r}
const ARBOLES=[[-5.5,-16.5],[.5,-18],[5.6,-14],[-7,-7.2],[5.8,-6.5],[-3.2,17.5],[4.8,18.6]];
const VERDES=['#4f9e45','#5fb04f','#3f8f55','#74b84e'];
function arbol(x,z,e,c){ const g=G(x,0,z); g.scale.setScalar(e); M(cil(.2,.36,1.9,8),'#8a5f3c',0,.95,0,g); [[.42,.3],[-.4,2.4],[.1,4.4]].forEach(([a,b])=>{ const r=M(cono(.2,.7,5),'#7d5433',Math.cos(b)*.32,.16,Math.sin(b)*.32,g); r.rotation.set(Math.sin(b)*.9,0,-Math.cos(b)*.9); }); M(cil(.08,.13,.9,6),'#8a5f3c',.4,1.9,.1,g).rotation.z=-.8;
  const claro='#'+new T.Color(c).lerp(new T.Color('#d8f08a'),.35).getHexString(), otono=['#e08a35','#d9662f','#e8b23c'];   // entre el verde se ven las hojas que se están secando
  [[1.3,c,0,2.8,0],[.95,c,.9,2.3,.4],[.95,c,-.85,2.4,-.35],[.85,claro,-.3,3.5,.35],[.8,claro,.55,3.2,-.5],[.7,otono[0],.75,2.7,.95],[.6,otono[1],-.95,2.9,.55],[.5,otono[2],.1,2.1,1.1]].forEach(([r,col,a,b,d])=>M(bola(r,2),col,a,b,d,g).rotation.set(rnd(0,3),rnd(0,3),0)); return g; }
ARBOLES.forEach(([x,z],i)=>{ arbol(x,z,1.15,VERDES[i%4]); choques.push({x,z,r:.75}); });
// bosque de adorno alrededor (instancias: casi no cuesta dibujarlo)
{ const p=[]; for(let i=0;i<150&&p.length<85;i++){ const x=rnd(-44,46), z=rnd(-46,40); if(Math.abs(x-rioX(z))<5||(x>orillaX(z)-1&&x<20.5&&Math.abs(z)<24.5)) continue; p.push([x,z,rnd(.9,1.7)]); }
  const tr=new T.InstancedMesh(cil(.22,.34,1.9,6),mat('#8a5f3c'),p.length), co=new T.InstancedMesh(bola(1.45),mat('#5fa64c'),p.length), m=new T.Matrix4(), q=new T.Quaternion();
  p.forEach(([x,z,e],i)=>{ m.compose(new T.Vector3(x,.9*e,z),q,new T.Vector3(e,e,e)); tr.setMatrixAt(i,m); m.compose(new T.Vector3(x,2.6*e,z),q.setFromEuler(new T.Euler(i,i*2,0)),new T.Vector3(e,e*1.15,e)); co.setMatrixAt(i,m); q.identity(); });
  [tr,co].forEach(k=>{ k.castShadow=k.receiveShadow=true; k.frustumCulled=false; scene.add(k); }); }
// los cerros, detrás
[[-20,-62,15,20],[2,-68,19,27],[26,-62,15,21],[-44,-50,14,17]].forEach(([x,z,r,h])=>{ const m=M(cono(r,h,7),'#5d9468',x,h/2-1,z); m.castShadow=false; });

// casas: un plantero seco al frente de cada una
const CASAS=[-14.5,-5,4.6,14.2].map((z,i)=>{ const x=14.6, g=G(x,0,z); const col=['#f2a65a','#e8705f','#6fa8dc','#b48ad6'][i];
  M(caja(4.4,3,4.4),'#fff1d8',0,1.5,0,g); M(caja(4.5,.7,4.5),col,0,.35,0,g); const t=M(cono(3.75,2,4),'#c4553f',0,4,0,g); t.rotation.y=Math.PI/4;
  M(caja(.15,1.8,1),'#8a5a34',-2.25,.95,-.9,g); [.95].forEach(k=>{ M(caja(.15,.95,1.15),'#ffffff',-2.24,1.75,k,g); M(caja(.17,.7,.9),'#8ed1ee',-2.25,1.75,k,g); });
  M(caja(4.9,.18,4.9),'#a84632',0,3.05,0,g); M(caja(.6,1.3,.6),'#c9a184',1.1,4.3,-1,g); M(caja(.75,.18,.75),'#8a5f4a',1.1,4.95,-1,g); M(caja(.5,.14,1.5),'#cfc3ae',-2.45,.07,-.9,g); M(bola(.07,1),'#ffd23f',-2.36,.95,-.6,g);
  M(caja(.5,.12,1.5),col,-2.45,2.5,.95,g).rotation.z=.35; M(caja(.06,.95,.07),'#ffffff',-2.35,1.75,.95,g); M(caja(.06,.07,1.15),'#ffffff',-2.35,1.75,.95,g); M(caja(.3,.25,1.2),'#a06c3e',-2.4,1.12,.95,g); [-.4,0,.4].forEach((k,q)=>M(bola(.15,1),['#f0508a','#ffc93c','#ffffff'][(i+q)%3],-2.45,1.32,.95+k,g));
  { const b=G(-3.55,0,-2.5,g); M(cil(.42,.34,.85,10),'#3f9e58',0,.45,0,b); M(cil(.47,.47,.1,10),'#2f7d44',0,.92,0,b); M(caja(.02,.34,.34),'#fff8e6',-.4,.5,0,b); choques.push({x:x-3.55,z:z-2.5,r:.45}); }   // caneca verde de las sobras
  choques.push({x:x-.2,z:z-1.1,r:2.1},{x:x-.2,z:z+1.1,r:2.1}); return {x,z,i,col,puerta:{x:11.6,z:z-.9},org:0}; });

// letrero y puente hacia el siguiente tramo
{ const g=G(8.3,0,-20.6); M(caja(4,.35,.35),'#a87442',0,1,0,g); M(caja(4,.35,.35),'#a87442',0,.5,0,g); [-1.8,1.8].forEach(x=>M(caja(.35,1.5,.35),'#8a5a34',x,.75,0,g)); }

// ======================= PERSONAS =======================
function persona({camisa,pantalon='#4a5a86',piel='#d99a6c',pelo='#3a2517',sombrero,pala}){ const g=G(), c={g}; const F=true;
  c.pi=G(-.17,.55,0,g); M(caja(.24,.55,.26),pantalon,0,-.27,0,c.pi,F); c.pd=G(.17,.55,0,g); M(caja(.24,.55,.26),pantalon,0,-.27,0,c.pd,F);
  M(cil(.32,.38,.75,8),camisa,0,.92,0,g,F); c.bi=G(-.42,1.2,0,g); M(caja(.17,.6,.2),camisa,0,-.27,0,c.bi,F); c.bd=G(.42,1.2,0,g); M(caja(.17,.6,.2),camisa,0,-.27,0,c.bd,F);
  M(bola(.33,2),piel,0,1.6,0,g,F); M(bola(.345,2),pelo,0,1.69,-.07,g,F); [-.12,.12].forEach(x=>M(bola(.05,1),'#2a1a10',x,1.62,.3,g,F)); M(caja(.14,.03,.03),'#8a3f30',0,1.47,.31,g,F); M(bola(.05,1),piel,0,1.55,.34,g,F); [c.bi,c.bd].forEach(b=>M(bola(.11,1),piel,0,-.6,0,b,F)); [c.pi,c.pd].forEach(b=>M(caja(.27,.14,.38),'#5a3b26',0,-.5,.06,b,F));
  if(sombrero){ M(cil(.62,.62,.07,12),sombrero,0,1.84,0,g,F); M(cil(.26,.34,.3,10),sombrero,0,2,0,g,F); M(cil(.35,.35,.08,10),'#c4553f',0,1.9,0,g,F); }
  if(pala){ const r=G(0,-.5,.1,c.bd); M(cil(.035,.035,1.9,5),'#9a6b3f',0,.2,.25,r,F); M(caja(.6,.07,.25),'#4fa64a',0,-.7,.3,r,F); r.rotation.x=.25; }
  return c; }
function caminar(c,t,v){ const s=Math.sin(t*11)*.75*v; c.pi.rotation.x=s; c.pd.rotation.x=-s; c.bi.rotation.x=-s*.8; c.bd.rotation.x=s*.8; c.g.position.y=Math.abs(Math.sin(t*11))*.08*v; }
const mirar=(g,dx,dz,dt)=>{ const a=Math.atan2(dx,dz); let d=a-g.rotation.y; d=Math.atan2(Math.sin(d),Math.cos(d)); g.rotation.y+=d*Math.min(1,dt*12); };

const yo={x:3.2,z:6.6,c:persona({camisa:'#e2574c',sombrero:'#f0d08a',pala:true}),carga:[],v:0,salto:0,vy:0,barrer:0};
const canasta=M(cil(.36,.26,.55,9),'#b98548',0,1.05,-.45,yo.c.g,true);
const jardinero={x:0,z:-11,c:persona({camisa:'#5fa7d8',sombrero:'#7ab35a'}),t:0,suelta:0};
{ const g=G(0,0,.95,jardinero.c.g); M(caja(.8,.35,.8),'#e2574c',0,.32,0,g,true); [-.4,.4].forEach(x=>[-.3,.3].forEach(z=>{ const r=M(cil(.17,.17,.1,8),'#333333',x,.17,z,g,true); r.rotation.z=Math.PI/2; })); }

// ======================= COSAS QUE SE RECOGEN =======================
// Une varias piezas de colores en una sola malla: [geometría, color, posición, giro, escala]
function unir(piezas){ const P=[],N=[],C=[], c=new T.Color(), m=new T.Matrix4(); for(const [g0,col,p=[0,0,0],r=[0,0,0],e=[1,1,1]] of piezas){ const g=g0.index?g0.toNonIndexed():g0.clone();
    m.compose(new T.Vector3(...p),new T.Quaternion().setFromEuler(new T.Euler(...r)),new T.Vector3(...e)); g.applyMatrix4(m); P.push(...g.attributes.position.array); N.push(...g.attributes.normal.array); c.set(col); for(let i=0;i<g.attributes.position.count;i++) C.push(c.r,c.g,c.b); }
  const g=new T.BufferGeometry(); g.setAttribute('position',new T.Float32BufferAttribute(P,3)); g.setAttribute('normal',new T.Float32BufferAttribute(N,3)); g.setAttribute('color',new T.Float32BufferAttribute(C,3)); return g; }
function hojaSeca(col,vena){ const d=[[.17,-.34],[.15,-.22],[.36,-.14],[.25,-.02],[.38,.14],[.2,.16],[.2,.32],[.08,.32]], f=new T.Shape(); f.moveTo(0,-.4); d.forEach(q=>f.lineTo(...q)); f.lineTo(0,.56); [...d].reverse().forEach(([x,y])=>f.lineTo(-x,y)); f.closePath();
  const g=new T.ExtrudeGeometry(f,{depth:.05,bevelEnabled:false,curveSegments:1}); g.rotateX(-Math.PI/2); const a=g.attributes.position; for(let i=0;i<a.count;i++) a.setY(i,a.getY(i)+Math.abs(a.getX(i))*.45+a.getZ(i)**2*.25);
  const ramas=[-.12,.1].flatMap(z=>[-1,1].map(l=>[caja(.3,.02,.03),vena,[l*.13,.12,z],[0,l*.6,l*.42]])); return unir([[g,col],[caja(.045,.03,.95),vena,[0,.085,-.02]],[caja(.05,.05,.3),'#7a4a24',[0,.05,.53],[.25,0,0]],...ramas]); }
function manojo(){ const p=[]; for(let i=0;i<16;i++){ const a=i*2.4, i2=.16+(i%4)*.13, h=.75+(i%3)*.16; p.push([cono(.06,h,3),['#58b23c','#79cf4c','#9be05f','#47a035'][i%4],[Math.cos(a)*i2*.75,h/2,Math.sin(a)*i2*.75],[Math.sin(a)*i2*1.5,0,-Math.cos(a)*i2*1.5]]); } p.push([cil(.2,.2,.1,9),'#e9c46a',[0,.2,0]],[caja(.16,.08,.08),'#d9ac45',[.2,.22,0]]); return unir(p); }
function cascara(){ const p=[[bola(.13,1),'#ffe15a',[0,.34,0]],[cil(.05,.07,.16,5),'#7a5a26',[0,.47,0]]]; for(let i=0;i<4;i++){ const a=i*1.57+.3, c=Math.cos(a), q=Math.sin(a); p.push([caja(.2,.05,.34),'#ffd426',[q*.2,.25,c*.2],[.75*1,a,0]],[caja(.19,.05,.34),'#ffe98a',[q*.45,.09,c*.45],[.15,a,0]],[caja(.1,.055,.08),'#8a6a2c',[q*.63,.07,c*.63],[.1,a,0]]); }
  p.forEach(k=>{ if(k[3]&&k[3][1]) k[0]=k[0]; }); return unir(p.map(k=>k[3]?[k[0].clone().rotateX(k[3][0]).rotateY(k[3][1]),k[1],k[2]]:k)); }
function manzana(){ return unir([[bola(.25,1),'#e23b34',[0,.5,0],[0,0,0],[1,.5,1]],[bola(.25,1),'#e23b34',[0,.1,0],[0,0,0],[1,.5,1]],[cil(.13,.13,.42,7),'#fff0c2',[0,.3,0]],[caja(.04,.08,.03),'#4a2a14',[0,.32,.13]],[cil(.02,.03,.18,4),'#6b4423',[0,.68,0],[0,0,.25]],[bola(.1,0),'#5fb04f',[.13,.7,0],[0,0,0],[1.3,.4,.7]]]); }
function botella(){ return unir([[cil(.2,.2,.5,9),'#7ccbf5',[0,.3,0]],[cil(.205,.205,.2,9),'#ffffff',[0,.3,0]],[cil(.21,.21,.06,9),'#2f7fd0',[0,.3,0]],[cil(.08,.2,.18,9),'#a5defa',[0,.64,0]],[cil(.075,.075,.1,7),'#a5defa',[0,.76,0]],[cil(.1,.1,.1,8),'#e8392f',[0,.85,0]]].map(([g,c,q])=>[g,c,[q[0],q[1]-.42,q[2]]])); }
function lata(){ return unir([[cil(.19,.19,.44,10),'#e2452f',[0,0,0]],[cil(.195,.195,.12,10),'#ffffff',[0,.02,0]],[cil(.15,.19,.06,10),'#cfd6dc',[0,.25,0]],[cil(.19,.15,.06,10),'#cfd6dc',[0,-.25,0]],[caja(.1,.03,.05),'#8d979e',[.03,.29,0]]]); }
function bolsa(){ return unir([[bola(.33,1),'#f4f6f8',[0,.28,0],[0,.4,0],[1,.88,1]],[cil(.06,.16,.14,7),'#e2e7ec',[0,.6,0]],[cono(.12,.26,5),'#ffffff',[-.13,.72,0],[0,0,.75]],[cono(.12,.26,5),'#ffffff',[.13,.72,0],[0,0,-.75]],[cil(.075,.075,.05,7),'#e8392f',[0,.63,0]]]); }
function terron(){ return unir([[bola(.32,1),'#5f3b1f',[0,.14,0],[0,0,0],[1.1,.75,1.1]],[bola(.1,0),'#7d5230',[.2,.28,.1]],[bola(.08,0),'#3f2613',[-.18,.27,.14]],[bola(.07,0),'#8a5f3a',[.02,.3,-.2]],[cil(.025,.03,.26,4),'#5fb04f',[0,.45,0]],[bola(.12,0),'#7ed957',[.11,.6,0],[0,0,.4],[1.2,.4,.7]],[bola(.12,0),'#7ed957',[-.11,.57,0],[0,0,-.4],[1.2,.4,.7]]]); }
function zanahoria(){ return unir([[cono(.19,.7,8),'#ff8420',[0,.3,0],[Math.PI,0,0]],[cil(.12,.19,.06,8),'#ff9a3f',[0,.67,0]],...[0,1,2,3].map(i=>[cono(.07,.42,4),['#4fa64a','#6cc455'][i%2],[Math.cos(i*1.6)*.1,.86,Math.sin(i*1.6)*.1],[Math.sin(i*1.6)*.45,0,-Math.cos(i*1.6)*.45]])]); }
function tomate(){ return unir([[bola(.28,2),'#ee3f32',[0,.28,0],[0,0,0],[1,.85,1]],...[0,1,2,3,4].map(i=>[cono(.05,.22,3),'#4fa64a',[Math.cos(i*1.26)*.1,.52,Math.sin(i*1.26)*.1],[Math.sin(i*1.26)*1.35,0,-Math.cos(i*1.26)*1.35]]),[cil(.025,.025,.12,4),'#3f8f3a',[0,.57,0]]]); }
const DEF={ hoja:{n:64,v:[hojaSeca('#dd7f2c','#8f4a18'),hojaSeca('#c8502a','#7c2c16'),hojaSeca('#eab23a','#9a6a1c')],e:1.05}, pasto:{n:34,v:[manojo()],e:.95}, organico:{n:26,v:[cascara(),manzana()],e:1},
  basura:{n:BASURA+6,v:[botella(),lata(),bolsa()],e:1}, tierra:{n:50,v:[terron()],e:1}, comida:{n:16,v:[zanahoria(),tomate()],e:.95} };
const TIPOS=Object.keys(DEF), cosas={}, inst={}, m4=new T.Matrix4(), qt=new T.Quaternion(), eu=new T.Euler(), v3=new T.Vector3(), e3=new T.Vector3();
const matCosa=new T.MeshLambertMaterial({vertexColors:true,flatShading:true});
TIPOS.forEach(t=>{ const d=DEF[t]; inst[t]=d.v.map(g=>{ const k=new T.InstancedMesh(g,matCosa,d.n+40); k.castShadow=true; k.frustumCulled=false; scene.add(k); return k; }); cosas[t]=Array.from({length:d.n},(_,i)=>({t,i,on:false,x:0,y:0,z:0,s:0,g:rnd(0,6)})); });
// foto de cada modelo para los rótulos
{ const r=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true}); r.setSize(96,96); const e=new T.Scene(), c=new T.PerspectiveCamera(30,1,.1,20); e.add(new T.HemisphereLight('#fff','#c9b79a',2.4)); const l=new T.DirectionalLight('#fff',2); l.position.set(-2,4,3); e.add(l);
  for(const t of TIPOS){ const m=new T.Mesh(DEF[t].v[0],matCosa); if(t==='hoja') m.rotation.set(1,0,0); if(t==='basura') m.rotation.z=-.35; e.add(m); const b=new T.Box3().setFromObject(m), k=b.getCenter(new T.Vector3()), R=b.getSize(new T.Vector3()).length()/2; c.position.set(k.x+R*.6,k.y+R*1.7,k.z+R*2.5); c.lookAt(k); r.render(e,c); ICO[t]=`<img class="ico" alt="${NOMBRE[t][0]}" src="${r.domElement.toDataURL()}">`; e.remove(m); } r.dispose(); r.forceContextLoss(); }
function soltar(t,x,z,y=.16){ const c=cosas[t].find(k=>!k.on&&k.s<=0); if(!c) return null; Object.assign(c,{on:true,x,z,y,s:.01}); return c; }
const hay=t=>cosas[t].filter(c=>c.on);
const vuelos=[];
function volar(t,ax,ay,az,destino,fin){ const m=new T.Mesh(DEF[t].v[0],matCosa); scene.add(m); vuelos.push({m,ax,ay,az,destino,fin,k:0}); }
const enEspalda=()=>({x:yo.x,y:1.4+yo.carga.length*.2,z:yo.z});

// partículas: polvo, hojas y confeti
const PN=170, pInst=new T.InstancedMesh(caja(.16,.05,.16),new T.MeshLambertMaterial({}),PN); pInst.frustumCulled=false; scene.add(pInst);
const part=Array.from({length:PN},(_,i)=>{ pInst.setColorAt(i,new T.Color('#fff')); return {v:0,x:0,y:0,z:0,a:0,b:0,c:0}; }); let pi=0;
function chispas(x,y,z,n,cols,f=3){ for(let i=0;i<n;i++){ const p=part[pi]; pInst.setColorAt(pi,new T.Color(cols[i%cols.length])); pi=(pi+1)%PN; Object.assign(p,{v:1,x,y,z,a:rnd(-f,f),b:rnd(f*.6,f*1.7),c:rnd(-f,f)}); } pInst.instanceColor.needsUpdate=true; }

// ======================= SONIDO =======================
let au=null, mudo=false;
function tono(f,d=.09,tipo='sine',vol=.12,desde=0,hasta){ if(mudo||!au) return; const t=au.currentTime+desde, o=au.createOscillator(), g=au.createGain(); o.type=tipo; o.frequency.setValueAtTime(f,t); if(hasta) o.frequency.exponentialRampToValueAtTime(hasta,t+d);
  g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(g).connect(au.destination); o.start(t); o.stop(t+d+.02); }
const arpegio=()=>[523,659,784,1047].forEach((f,i)=>tono(f,.22,'triangle',.13,i*.08));
addEventListener('pointerdown',()=>{ if(!au){ try{ au=new (window.AudioContext||window.webkitAudioContext)(); }catch(e){} } else if(au.state==='suspended') au.resume(); });
$('son').onclick=()=>{ mudo=!mudo; $('son').textContent=mudo?'🔇':'🔊'; };

// ======================= LUGARES =======================
const FLOR={abeja:'#ffc93c',mariposa:'#a184f0',colibri:'#f0508a'};
const planteros=CASAS.map(c=>{ const x=10.9, z=c.z+1.2, g=G(x,0,z); M(caja(1.3,.5,2.6),'#b5764a',0,.25,0,g); M(caja(1.05,.1,2.35),'#8d7a63',0,.5,0,g); return {tipo:'plantero',x,z,n:TIERRA.plantero,have:0,flor:null,g,casa:c}; });
const orillas=[-14,-2.5,16.5].map(z=>{ const x=orillaX(z)+1.3, g=G(x,0,z); for(let i=0;i<5;i++) M(bola(rnd(.22,.4),0),'#a79c8a',rnd(-.6,.6),.1,(i-2)*.75,g); return {tipo:'orilla',x,z,n:TIERRA.orilla,have:0,listo:false,g}; });
const camas=[[-4.5,9.6],[-1.7,9.6],[-4.5,12.3],[-1.7,12.3]].map(([x,z])=>{ const c={tipo:'huerta',x,z,n:TIERRA.huerta,have:0,listo:false,crece:0,matas:[],frutos:[]}, g=c.g=G(x,0,z); M(caja(2.4,.4,1.9),'#a06c3e',0,.2,0,g); M(caja(2.1,.1,1.6),'#a39176',0,.37,0,g);
  c.tierra=M(caja(2.1,.3,1.6),'#5f3b1f',0,.3,0,g,true); c.tierra.scale.y=.01; c.tierra.visible=false; for(let i=0;i<4;i++){ const h=M(cono(.26,.7,5),'#57b24a',-.55+(i%2)*1.1,.8,i<2?-.42:.42,g); h.scale.setScalar(.001); c.matas.push(h); } return c; });
const huerta={x:-3.1,z:11,get listo(){ return camas.some(c=>c.listo); }};

const olla={tipo:'olla',x:4,z:12.4,n:COMIDA_OLLA,have:0,listo:false};
{ const g=olla.g=G(olla.x,0,olla.z); for(let i=0;i<6;i++){ const a=i*1.05; M(bola(.25,0),'#8f877b',Math.cos(a)*.85,.12,Math.sin(a)*.85,g); } olla.o=M(cil(.8,.62,.8,12),'#4b4f58',0,.7,0,g); olla.sopa=M(cil(.7,.7,.06,12),'#e8803a',0,1.08,0,g); olla.sopa.visible=false;
  [[-2.4,0,0],[2.4,0,0],[0,2.4,1.57]].forEach(([x,z,r])=>{ const b=M(caja(.6,.4,2),'#a87442',x,.25,z,g); b.rotation.y=r; }); choques.push({x:olla.x,z:olla.z,r:1}); }
const recicladora={x:-5,z:1.2,ent:0,c:persona({camisa:'#2f9e8f',pelo:'#2a1a12',sombrero:'#3a78b5'})}; recicladora.c.g.position.set(-5,0,1.2); recicladora.c.g.rotation.y=.9;
{ const g=G(-6.6,0,.6); M(caja(1.5,.8,2.2),'#3a78b5',0,.75,0,g); [-.8,.8].forEach(x=>{ const r=M(cil(.45,.45,.14,10),'#3a3a3a',x,.45,0,g); r.rotation.z=Math.PI/2; }); [0,1,2].forEach(i=>M(bola(.4,0),['#e8f4fa','#6fb7ea','#ffffff'][i],rnd(-.3,.3),1.3,(i-1)*.65,g)); choques.push({x:-6.6,z:.6,r:1.2}); }

// La paca: un cajón de madera que se llena por capas y se pisa
const HUECOS=[[4.4,-1.8],[4.4,.7],[-2.4,2.2],[4.4,-4.2]], pacas=[];
const caj={x:.6,z:-.4,capa:0,have:{hoja:0,pasto:0,organico:0},sobra:{hoja:0,pasto:0,organico:0},fase:'llenar',pis:0,hechas:0,alt:[0,0],vis:[0,0]};
{ const g=caj.g=G(caj.x,0,caj.z); caj.tablas=G(0,0,0,g); [[0,1.12,2.3,.14],[0,-1.12,2.3,.14],[1.12,0,.14,2.1],[-1.12,0,.14,2.1]].forEach(([x,z,w,d])=>[.25,.72].forEach(y=>M(caja(w,.38,d),'#c08a4e',x,y,z,caj.tablas)));
  caj.mallas=[0,1].map(i=>{ const m=M(caja(2.08,1,2.08),['#a0713c','#8f8a3e'][i],0,0,0,g,true); m.visible=false; return m; }); choques.push({x:caj.x,z:caj.z,r:1.45,caj:true}); }
const llenas=()=>{ if(pacas.filter(p=>!p.fin).length>=HUECOS.length) return true; const pide=SITIOS.reduce((a,s)=>a+(s!==olla&&!s.listo&&!s.flor?s.n-s.have:0),0);
  return hay('tierra').length+pacas.reduce((a,p)=>a+(p.fin?0:p.sal),0)+cuenta('tierra')>=Math.max(6,pide); };
const falta=t=>caj.fase==='llenar'&&CAPA[t]&&!llenas()?CAPA[t]-caj.have[t]:0;
function meter(t){ caj.have[t]++; const s=caj.have.hoja+caj.have.pasto+caj.have.organico; caj.alt[caj.capa]=.75*s/9; tono(300+s*35,.07,'triangle',.08);
  if(s>=9){ caj.fase='pisar'; caj.pis=0; if(!vecinos.length) aviso('¡Súbete a pisarla!'); } }

function terminarPaca(ya){ let h=HUECOS.findIndex((_,i)=>!pacas.some(p=>p.h===i&&!p.fin)); if(h<0) h=0; pacas.filter(p=>p.h===h).forEach(p=>scene.remove(p.g)); const [x,z]=HUECOS[h], g=G(x,0,z);
  const b=M(caja(1.7,.95,1.7),'#8a6234',0,.48,0,g); [.25,.5,.75].forEach(y=>M(caja(1.74,.06,1.74),'#b0a04a',0,y,0,g)); const fl=G(0,.95,0,g);
  for(let i=0;i<6;i++){ const k=G(rnd(-.6,.6),0,rnd(-.6,.6),fl); M(cil(.03,.03,.4,4),'#4fa64a',0,.2,0,k); M(bola(.15,0),['#ffc93c','#f0508a','#ffffff'][i%3],0,.45,0,k); } fl.scale.setScalar(.001);
  pacas.push({h,x,z,g,b,fl,t:ya?MADURA:0,sal:TIERRA_POR_PACA,cosas:[],fin:false}); foco(x,z,2.4,ya); return pacas[pacas.length-1]; }

// ======================= ANIMALES Y VECINOS =======================
const bichos=[];
function bicho(tipo,x,z,ya){ for(let i=0;i<3;i++){ const g=G(x,1.6,z), F=true; let alas=[];
    if(tipo==='abeja'){ M(bola(.13,1),'#ffc93c',0,0,0,g,F); M(bola(.1,1),'#3a2a1c',0,0,-.12,g,F); alas=[-1,1].map(s=>M(caja(.2,.02,.12),'#ffffff',s*.14,.1,0,g,F)); }
    else if(tipo==='mariposa') alas=[-1,1].map(s=>{ const a=G(0,0,0,g); M(caja(.26,.02,.3),i%2?'#ff9d3c':'#7db8ff',s*.14,0,0,a,F); return a; });
    else { M(cono(.12,.45,6),'#2fae7a',0,0,0,g,F).rotation.x=-1.57; M(cil(.015,.015,.3,4),'#333333',0,0,.33,g,F).rotation.x=1.57; alas=[-1,1].map(s=>M(caja(.32,.02,.14),'#8fe0c0',s*.2,.04,0,g,F)); }
    bichos.push({g,alas,tipo,x,z,f:rnd(0,9),r:rnd(.8,2),w:rnd(.8,1.5)}); } if(!ya) tono(900,.3,'sine',.07,.3,1500); }
const cuantos=f=>planteros.filter(p=>p.flor===f).length;
const vecinos=[], PINTA=[{camisa:'#f2a65a',pelo:'#c9c2ba'},{camisa:'#e8705f',piel:'#a86a42'},{camisa:'#6fa8dc',piel:'#f0c49a',pelo:'#7a3f1c'},{camisa:'#b48ad6',piel:'#8a5636'}];
function llegaVecino(casa,ya){ const c=persona(PINTA[casa.i]), v={c,casa,i:casa.i,x:casa.puerta.x,z:casa.puerta.z,rol:'hoja',est:'ir',lleva:0,t:0,sube:0,sal:0,vy:0}; c.g.position.set(v.x,0,v.z); vecinos.push(v); if(!ya) chispas(v.x,1.5,v.z,10,['#fff','#ffc93c']); }
function fuente(rol,i){ if(rol==='hoja'){ const a=ARBOLES[Math.floor(rnd(0,5))]; return {x:a[0]+1.2,z:a[1]+1}; } if(rol==='pasto') return {x:rnd(-4,4),z:rnd(-14,-8)}; const h=CASAS[Math.floor(rnd(0,4))]; return {x:9.8,z:h.z-2.4}; }
function moverHacia(v,d,vel,dt){ const dx=d.x-v.x, dz=d.z-v.z, l=Math.hypot(dx,dz); if(l<.25){ caminar(v.c,0,0); return true; } const p=Math.min(l,vel*dt); v.x+=dx/l*p; v.z+=dz/l*p; v.t+=dt; mirar(v.c.g,dx,dz,dt); caminar(v.c,v.t,.8); v.c.g.position.x=v.x; v.c.g.position.z=v.z; return false; }
const CUPO=6;   // cuánto material de reserva juntan los vecinos por tipo
function queFalta(){ // el tipo que más se necesita, contando lo que ya traen otros
  const f=Object.keys(CAPA).map(t=>({t,n:Math.max(0,falta(t))+CUPO-caj.sobra[t]-vecinos.filter(o=>o.rol===t&&o.est!=='ir0').reduce((a,o)=>a+(o.lleva||3),0)})).sort((a,b)=>b.n-a.n)[0]; return f.n>0?f.t:null; }
function bajar(v){ if(v.sube>0){ v.sube=0; v.sal=0; v.x=caj.x+(v.i%2?2:-2); v.z=caj.z+1.9; v.c.g.position.set(v.x,0,v.z); } }
function vivirVecino(v,dt){ const vel=3.4*(1+.35*cuantos('mariposa')), orden=vecinos.indexOf(v);
  if(olla.listo&&fiesta>0){ bajar(v); const a=v.i*1.57+.8; if(moverHacia(v,{x:olla.x+Math.cos(a)*2.1,z:olla.z+Math.sin(a)*2.1},vel*1.5,dt)){ v.c.g.position.y=Math.abs(Math.sin(tiempo*7+v.i))*.55; mirar(v.c.g,olla.x-v.x,olla.z-v.z,dt); v.c.bi.rotation.x=v.c.bd.rotation.x=-2.8; } return; }
  // jalar entre todos lo que está atascado en el río
  if(jalon&&orden<jalon.nec){ bajar(v); const d={x:jalon.bx+1.5+orden*.75,z:jalon.z+(orden%2?.55:-.55)}; v.puesto=moverHacia(v,d,vel*2,dt); if(v.puesto){ mirar(v.c.g,-1,0,dt); tirar(v.c,orden); } return; } v.puesto=false;
  // pisar la paca: los dos primeros vecinos se encargan
  if(caj.fase==='pisar'&&orden<2&&!yo.pisando){ const q={x:caj.x+(orden?1.75:-1.75),z:caj.z+1.5};
    if(v.sube<=0){ if(moverHacia(v,q,vel*1.5,dt)) v.sube=.01; return; }
    v.sube=Math.min(1,v.sube+dt*3); const k=v.sube, lado=vecinos.length>1?(orden?.48:-.48):0, piso=.12+caj.vis[0]+caj.vis[1]; v.x=q.x+(caj.x+lado-q.x)*k; v.z=q.z+(caj.z-q.z)*k;
    if(k<1) v.c.g.position.set(v.x,piso*k+Math.sin(k*Math.PI)*.9,v.z); else { if(v.sal<=0){ v.esp2=(v.esp2||0)-dt; if(v.esp2<=0){ v.vy=6; v.sal=.001; } } else { v.vy-=23*dt; v.sal+=v.vy*dt; if(v.sal<=0){ v.sal=0; v.esp2=.3; aplastar(1,false); if(caj.fase!=='pisar') return; } }
      v.c.g.position.set(v.x,piso+v.sal,v.z); mirar(v.c.g,Math.sin(GIRO),Math.cos(GIRO),dt); v.c.pi.rotation.x=v.c.pd.rotation.x=0; v.c.bi.rotation.x=v.c.bd.rotation.x=v.sal>0?-2.3:-.2; } return; }
  bajar(v);
  if(v.est==='ir'){ if(!v.d){ const t=queFalta(); if(!t){ caminar(v.c,0,0); v.c.bd.rotation.x=-2.5+Math.sin(tiempo*6)*.25; mirar(v.c.g,yo.x-v.x,yo.z-v.z,dt); return; } v.rol=t; v.d=fuente(t,v.i); } if(moverHacia(v,v.d,vel,dt)){ v.est='juntar'; v.esp=1.3; } }
  else if(v.est==='juntar'){ v.esp-=dt; v.c.bd.rotation.x=Math.sin(tiempo*9)*.7-.5; if(v.esp<=0){ v.lleva=3; v.est='llevar'; const a=v.i*1.3+.4; v.d={x:caj.x+Math.cos(a)*2.3,z:caj.z+Math.sin(a)*2.3}; } }
  else if(moverHacia(v,v.d,vel,dt)){ v.esp-=dt; mirar(v.c.g,caj.x-v.x,caj.z-v.z,dt); if(v.esp<=0){ v.esp=.22; v.lleva--; volar(v.rol,v.x,2.2,v.z,()=>({x:caj.x,y:1,z:caj.z})); if(falta(v.rol)>0) meter(v.rol); else caj.sobra[v.rol]++; if(!v.lleva){ v.est='ir'; v.d=null; } } } }

// ======================= COSAS GRANDES ATASCADAS EN EL RÍO =======================
// Nadie puede solo: se necesitan vecinos. Al salir se convierten en algo para la cuadra.
let jalon=null;
const grandes=[{que:'la llanta',z:-7.8,nec:1,fin:'¡La llanta ahora es una matera!'},{que:'la nevera vieja',z:8.4,nec:3,fin:'¡La nevera ahora es una biblioteca!'}].map((o,i)=>{ o.bx=orillaX(o.z); o.x=o.bx+1.4; o.p=0; o.listo=false; const g=o.g=G(0,0,o.z); o.sucio=G(0,0,0,g); o.nuevo=G(0,0,0,g); o.nuevo.visible=false; const F=true;
  if(!i){ for(const [k,c] of [[o.sucio,'#3b3a3c'],[o.nuevo,'#f0508a']]){ const t=M(new T.TorusGeometry(.95,.42,8,18),c,0,.42,0,k,F); t.rotation.x=Math.PI/2; } M(cil(.62,.62,.2,12),'#8a8f78',0,.32,0,o.sucio,F); M(cil(.8,.8,.3,14),'#5f3b1f',0,.5,0,o.nuevo,F);
    for(let j=0;j<11;j++){ const a=j*2.4, r=j*.065, k=G(Math.cos(a)*r,.6,Math.sin(a)*r,o.nuevo), h=.35+(j%3)*.16; M(cil(.03,.03,h,4),'#4fa64a',0,h/2,0,k,F); M(bola(.17,1),['#ffc93c','#ffffff','#a184f0','#ff8a5c'][j%4],0,h,0,k,F); M(bola(.07,0),'#7a4a20',0,h+.13,0,k,F); } }
  else { const a=G(0,.35,0,o.sucio); a.rotation.set(0,.5,1.15); M(caja(1.25,2.3,1.1),'#c9cdc4',0,0,0,a,F); M(caja(1.27,.06,1.12),'#7d8078',0,.45,0,a,F); M(caja(.08,.5,.1),'#7d8078',-.5,0,.58,a,F); [[.3,-.5],[-.2,.8],[.35,.2]].forEach(([x,y])=>M(caja(.35,.3,.05),'#a3623a',x,y,.55,a,F));
    const n=o.nuevo; M(caja(.12,2.4,1.1),'#2f9e8f',-.62,1.25,0,n,F); M(caja(.12,2.4,1.1),'#2f9e8f',.62,1.25,0,n,F); M(caja(1.3,2.4,.12),'#237a6e',0,1.25,-.5,n,F); [.1,.85,1.6,2.45].forEach(y=>M(caja(1.3,.1,1.1),'#2f9e8f',0,y,0,n,F)); const p=M(caja(1.2,2.3,.1),'#3fc0ae',1.15,1.25,.75,n,F); p.rotation.y=-.9;
    [.15,.9,1.65].forEach((y,f)=>{ for(let j=0;j<6;j++) M(caja(.15,.5-(j*7+f)%3*.06,.55),['#e8705f','#ffc93c','#6fa8dc','#b48ad6','#7ed957','#ffffff'][(j+f*2)%6],-.45+j*.18,y+.27,.1,n,F); }); }
  return o; });
const cuerda=M(cil(.05,.05,1,5),'#e9d3a0',0,0,0,null,true); cuerda.visible=false;
function tirar(c,i){ const q=Math.sin(tiempo*9+i)*.12; c.g.rotation.x=-.28+q; c.pi.rotation.x=.5; c.pd.rotation.x=-.3; c.bi.rotation.x=c.bd.rotation.x=-1.45+q; c.g.position.y=0; }
function sacarGrande(o,ya){ o.listo=true; o.p=1; o.sucio.visible=false; o.nuevo.visible=true; o.nuevo.scale.setScalar(ya?1:.01); foco(o.x,o.z,6.5,ya); if(!ya){ arpegio(); golpe=.3; chispas(o.x,1.2,o.z,30,['#46b5e0','#ffffff','#ffc93c','#7ed957'],5); aviso(o.fin,3); guardar(); } }
function jalar(dt){ const o=grandes.find(k=>!k.listo&&vecinos.length>=k.nec&&Math.hypot(k.bx+1-yo.x,k.z-yo.z)<2.6), antes=jalon; jalon=!yo.pisando&&fiesta<=0&&o||null; if(antes&&!jalon) [yo,...vecinos].forEach(q=>q.c.g.rotation.x=0);
  if(!jalon) return; const listos=vecinos.slice(0,o.nec).every(v=>v.puesto); o.listos=listos; if(listos){ o.p=Math.min(1,o.p+dt*.05); if(o.p>=1){ jalon=null; [yo,...vecinos].forEach(q=>q.c.g.rotation.x=0); sacarGrande(o); } } }
function jalonazo(){ if(!jalon||!jalon.listos) return; jalon.p=Math.min(1,jalon.p+.06/jalon.nec+.03); tono(150+jalon.p*260,.1,'triangle',.18); golpe=.08; chispas(jalon.bx-1+jalon.p*2,.5,jalon.z,5,['#ffffff','#7ccbf5'],2.5); }

// ======================= PROGRESO =======================
let tiempo=0, fiesta=0, finVisto=false, pausa=false, perfectas=0;
const canNivel=()=>recicladora.ent>=PREMIOS[2]?2:recicladora.ent>=PREMIOS[0]?1:0, capacidad=()=>CANASTA[canNivel()], velocidad=()=>VEL[recicladora.ent>=PREMIOS[1]?1:0];
const limpieza=()=>.4*recicladora.ent/BASURA+.3*orillas.filter(o=>o.listo).length/orillas.length+.3*grandes.filter(o=>o.listo).length/grandes.length;
const vida=()=>planteros.filter(p=>p.flor).length*10+orillas.filter(o=>o.listo).length*8+Math.round(8*recicladora.ent/BASURA)+grandes.filter(o=>o.listo).length*4+Math.round(camas.filter(c=>c.listo).length*2.5)+(olla.listo?10:0);

function sembrarFlor(p,f,ya){ p.flor=f; p.have=p.n; p.fl=G(0,.5,0,p.g); for(let i=0;i<9;i++){ const k=G((i%3-1)*.33,0,(Math.floor(i/3)-1)*.75+rnd(-.12,.12),p.fl), h=rnd(.6,1); M(cil(.04,.04,h,4),'#4fa64a',0,h/2,0,k,true); M(bola(.24,0),FLOR[f],0,h,0,k,true); M(bola(.1,0),'#7a4a20',0,h+.17,0,k,true); }
  p.fl.scale.setScalar(ya?1:.01); foco(p.x+1.5,p.z,f==='colibri'?10:7,ya); bicho(f,p.x,p.z,ya); llegaVecino(p.casa,ya); if(!ya){ arpegio(); chispas(p.x,1.5,p.z,26,[FLOR[f],'#fff','#7ed957'],4); aviso(vecinos.length===1?'¡Llegó un vecino! Ahora él pisa la paca':'¡Llegó otro vecino a ayudar!',2.6); guardar(); } }
function sembrarOrilla(o,ya){ o.listo=true; o.have=o.n; o.fl=G(0,0,0,o.g); for(let i=0;i<14;i++){ const h=rnd(.9,1.7), x=rnd(-.8,.7), z=rnd(-1.8,1.8); M(cil(.04,.06,h,4),'#4fa64a',x,h/2,z,o.fl,true).rotation.z=rnd(-.15,.15); if(i%2) M(cil(.09,.09,.35,6),'#8a5230',x,h,z,o.fl,true); } o.fl.scale.setScalar(ya?1:.01); foco(o.x,o.z,6.5,ya);
  if(!ya){ arpegio(); chispas(o.x,1,o.z,22,['#46b5e0','#7ed957','#fff'],4); aviso('Los juncos filtran el río'); guardar(); } }
function sembrarHuerta(c,ya){ const primera=!huerta.listo; c.listo=true; c.have=c.n; foco(c.x,c.z,3.6,ya); if(!ya){ arpegio(); chispas(c.x,1,c.z,18,['#7ed957','#ff8a2e'],4); if(primera) aviso(cuantos('abeja')?'¡Las abejas ya la están visitando!':'Sin abejas da la mitad. ¡Siembra girasoles!'); guardar(); } }
function hacerFiesta(ya){ olla.listo=true; olla.have=olla.n; olla.sopa.visible=true; foco(1,2,vida()>=100?60:11,ya); if(!ya){ fiesta=16; arpegio(); aviso('¡Olla comunitaria!'); guardar(); } }
function entregarBasura(){ recicladora.ent++; tono(500+recicladora.ent*18,.08,'square',.04); const k=PREMIOS.indexOf(recicladora.ent); if(k>=0){ arpegio(); chispas(yo.x,2,yo.z,22,['#ffc93c','#fff'],4); aviso(['¡Canasta grande!','¡Botas rápidas!','¡Canasta gigante y río sin basura!'][k]); guardar(); } }

const recibe=(s,t)=>s.tipo==='olla'?t==='comida'&&!s.listo&&s.have<s.n:t==='tierra'&&!s.listo&&!s.flor&&s.have<s.n;
const SITIOS=[...planteros,...orillas,...camas,olla];
function sacar(t){ const i=yo.carga.lastIndexOf(t); if(i<0) return false; yo.carga.splice(i,1); return true; }
const sirve=t=>t==='tierra'?SITIOS.some(s=>recibe(s,t)):t==='comida'?!olla.listo:true;
function acciones(){ // cada 0,08 s: lo que pasa solo por estar cerca
  // lo que sobró de la capa anterior entra solo en la siguiente
  for(const t in CAPA) if(falta(t)>0&&caj.sobra[t]>0){ caj.sobra[t]--; meter(t); break; }
  if(yo.pisando) return;
  if(yo.carga.length<capacidad()) for(const t of TIPOS) for(const c of cosas[t]) if(c.on&&c.s>.8&&sirve(t)&&Math.hypot(c.x-yo.x,c.z-yo.z)<1.75&&yo.carga.length<capacidad()){ c.on=false; c.s=0; yo.carga.push(t); presentar(t); if(t==='hoja'||t==='pasto') yo.barrer=.35;
    yo.vuelan=(yo.vuelan||0)+1; volar(t,c.x,c.y,c.z,enEspalda,()=>yo.vuelan--); tono(420+yo.carga.length*28,.07,'sine',.09); return; }
  if(Math.hypot(caj.x-yo.x,caj.z-yo.z)<2.9) for(const t in CAPA) if(falta(t)>0&&sacar(t)){ volar(t,yo.x,1.8,yo.z,()=>({x:caj.x,y:1,z:caj.z})); meter(t); return; }
  // el sobrante se deja junto al cajón para no andar con la canasta llena
  if(Math.hypot(caj.x-yo.x,caj.z-yo.z)<2.9) for(const t of ['hoja','pasto','organico','tierra','comida']) if((CAPA[t]?falta(t)<=0:!sirve(t))&&sacar(t)){ if(CAPA[t]) caj.sobra[t]++; volar(t,yo.x,1.8,yo.z,()=>({x:caj.x-1.7,y:.2,z:caj.z+.9})); return; }
  if(Math.hypot(recicladora.x-yo.x,recicladora.z-yo.z)<2.6&&sacar('basura')){ volar('basura',yo.x,1.8,yo.z,()=>({x:-6.6,y:1.4,z:.6})); entregarBasura(); return; }
  for(const s of SITIOS) if(Math.hypot(s.x-yo.x,s.z-yo.z)<(s.tipo==='huerta'?2.1:2.3)) for(const t of ['tierra','comida']) if(recibe(s,t)&&sacar(t)){ s.have++; volar(t,yo.x,1.8,yo.z,()=>({x:s.x,y:.7,z:s.z})); tono(350+s.have*50,.08,'triangle',.09);
    if(s.have>=s.n){ if(s.tipo==='plantero') elegirFlor(s); else if(s.tipo==='orilla') sembrarOrilla(s); else if(s.tipo==='huerta') sembrarHuerta(s); else hacerFiesta(); } return; } }
function elegirFlor(p){ pausa=true; soltarJoy(); $('elegir').style.display='flex'; $('elegir').querySelectorAll('button').forEach(b=>b.onclick=()=>{ $('elegir').style.display='none'; pausa=false; sembrarFlor(p,b.dataset.f); }); }

// Pisar la paca: tocar para saltar; si tocas cuando el aro se cierra, vale doble
const RITMO=.95, fasePis=()=>(tiempo%RITMO)/RITMO;
function saltar(){ if(!yo.pisando||yo.salto>0) return; yo.perfecto=fasePis()>.68; yo.vy=7.2; yo.salto=.001; tono(yo.perfecto?520:330,.12,'sine',.1,0,yo.perfecto?900:480); }
function caer(){ if(yo.perfecto){ perfectas++; aviso('¡Perfecto!',.5); } golpe=.18; aplastar(yo.perfecto?2:1,true); }
function aplastar(n,mio){ caj.pis+=n; tono(mio?120:150,.16,'sine',mio?.3:.1,0,50); chispas(caj.x,1.1,caj.z,n>1?16:6,['#d98032','#6fc24a','#a0713c'],n>1?4:2.3);
  caj.alt[caj.capa]=.75-.33*Math.min(1,caj.pis/PISADAS); if(caj.pis<PISADAS) return;
  caj.have={hoja:0,pasto:0,organico:0}; caj.capa++; caj.fase='llenar'; if(yo.pisando){ yo.pisando=false; yo.x=caj.x; yo.z=caj.z+2.3; }
  if(caj.capa>=CAPAS){ caj.capa=0; caj.alt=[0,0]; caj.hechas++; terminarPaca(); if(mio) arpegio(); else tono(784,.25,'triangle',.07); chispas(caj.x,1.5,caj.z,mio?30:14,['#ffc93c','#7ed957','#fff'],5); aviso(mio?'¡Paca lista! Ahora se vuelve tierra':'¡Los vecinos hicieron una paca!'); } else if(mio) aviso('¡Bien pisada! Falta otra capa'); guardar(); }

// ======================= QUÉ HACER AHORA =======================
const cercano=l=>l.reduce((m,c)=>!m||Math.hypot(c.x-yo.x,c.z-yo.z)<Math.hypot(m.x-yo.x,m.z-yo.z)?c:m,null), cuenta=t=>yo.carga.filter(c=>c===t).length;
function meta(){
  if(yo.pisando) return ['Toca cuando el aro se cierre',null];
  if(vida()>=100) return ['Disfruta tu cuadra',null];
  if(jalon) return [jalon.listos?'¡Toca rápido para jalar '+jalon.que+'!':'Ya vienen los vecinos…',null];
  if(caj.fase==='pisar'&&!vecinos.length) return ['Súbete a pisar la paca',caj];
  const conTierra=SITIOS.filter(s=>recibe(s,'tierra')), libre=yo.carga.length<capacidad();
  if(cuenta('comida')&&!olla.listo&&(!hay('comida').length||!libre)) return ['Lleva la cosecha a la olla',olla,'comida'];
  if(cuenta('tierra')&&conTierra.length&&(!hay('tierra').length||!libre)){ const s=cercano(conTierra.some(k=>k.tipo==='plantero')&&!vecinos.length?planteros:conTierra); return [{plantero:'Siembra frente a una casa',orilla:'Siembra la orilla del río',huerta:'Lleva tierra a la huerta'}[s.tipo],s,'tierra']; }
  if(cuenta('basura')&&(!libre||!hay('basura').length||cuenta('basura')+recicladora.ent>=(PREMIOS.find(p=>p>recicladora.ent)||99))) return ['Llévale la basura a doña Nubia',recicladora,'basura'];
  const gr=grandes.find(o=>!o.listo&&vecinos.length>=o.nec); if(gr&&!cuenta('tierra')) return ['Saquen '+gr.que+' del río entre todos',{x:gr.bx+1,z:gr.z}];
  if(libre&&hay('tierra').length&&conTierra.length) return ['Recoge la tierra de la paca',cercano(hay('tierra')),'tierra'];
  if(libre&&hay('comida').length&&!olla.listo) return ['Cosecha la huerta',cercano(hay('comida')),'comida'];
  if(libre&&vecinos.length&&recicladora.ent<BASURA&&hay('basura').length) return ['Saca la basura del río',cercano(hay('basura')),'basura'];
  if(conTierra.length&&!pacas.some(p=>p.t<MADURA)){ for(const t in CAPA) if(falta(t)>cuenta(t)&&libre){ const c=cercano(hay(t)); return [{hoja:'Barre hojas bajo los árboles',pasto:'Recoge el pasto que cortan en el parque',organico:'Recoge las sobras frente a las casas'}[t],c||{hoja:{x:.5,z:-16},pasto:jardinero,organico:CASAS[1].puerta}[t],t]; } return Object.keys(CAPA).some(t=>falta(t)>0)||!libre?['Llena el cajón de la paca',caj]:['Los vecinos están haciendo más tierra',cercano(hay('basura'))]; }
  if(pacas.some(p=>p.t<MADURA)) return ['La paca se está volviendo tierra…',cercano(hay('basura'))];
  if(!olla.listo) return ['Espera a que crezca la huerta',cercano(camas)];
  const g2=grandes.find(o=>!o.listo); return g2?['Junta '+g2.nec+' vecinos para sacar '+g2.que,cercano(planteros.filter(p=>!p.flor))]:['Termina de limpiar el río',null]; }

// ======================= RÓTULOS Y AVISOS =======================
const rotulos=[]; function rotulo(x,y,z,fn){ const e=document.createElement('div'); e.className='rot'; e.style.display='none'; document.body.appendChild(e); rotulos.push({e,x,y,z,fn,t:null}); }
const cerca=(s,r)=>Math.hypot(s.x-yo.x,s.z-yo.z)<r;
rotulo(caj.x,2.6,caj.z,()=>yo.pisando?null:caj.fase==='pisar'?(vecinos.length?'🦶 Los vecinos la pisan':'🦶 ¡Písala!'):Object.keys(CAPA).map(t=>falta(t)?`<span class="${caj.have[t]+cuenta(t)>=CAPA[t]?'ok':''}">${ICO[t]}${falta(t)}</span>`:'').filter(Boolean).join(''));
planteros.forEach(p=>rotulo(p.x,1.9,p.z,()=>!p.flor&&(cuenta('tierra')||cerca(p,5))?ICO.tierra+' '+(p.n-p.have):null));
orillas.forEach(p=>rotulo(p.x,1.6,p.z,()=>!p.listo&&(cuenta('tierra')||cerca(p,5))?ICO.tierra+' '+(p.n-p.have):null));
camas.forEach(c=>rotulo(c.x,1.9,c.z,()=>!c.listo&&(cuenta('tierra')||cerca(c,5))?ICO.tierra+' '+(c.n-c.have):null));
rotulo(huerta.x,2.4,huerta.z,()=>huerta.listo&&cerca(huerta,5)&&!cuantos('abeja')&&!olla.listo?'🐝 Sin abejas da la mitad':null);
rotulo(olla.x,2.2,olla.z,()=>!olla.listo&&(huerta.listo||cerca(olla,5))?ICO.comida+' '+(olla.n-olla.have):null);
rotulo(recicladora.x,2.7,recicladora.z,()=>{ const p=PREMIOS.find(k=>k>recicladora.ent); return p&&(cuenta('basura')||cerca(recicladora,6))?ICO.basura+' '+(p-recicladora.ent)+' → '+['🧺','🥾','🧺'][PREMIOS.indexOf(p)]:null; });
grandes.forEach(o=>rotulo(o.bx-.4,2.3,o.z,()=>o.listo?null:jalon===o?`<span class="prog"><i style="width:${Math.round(o.p*100)}%"></i></span>`:cerca({x:o.bx,z:o.z},7)?(vecinos.length>=o.nec?'💪 ¡Entre todos!':'👥 '+vecinos.length+'/'+o.nec+' vecinos'):null));
rotulo(8.3,2.2,-20.6,()=>cerca({x:8.3,z:-20.6},6)?'El resto del río: muy pronto':null);
function pintarRotulos(){ for(const r of rotulos){ let t=r.fn(); if(t){ v3.set(r.x,r.y+(r===rotulos[0]&&caj.fase==='pisar'?1.9:0),r.z).project(cam); if(Math.abs(v3.x)>1.05||Math.abs(v3.y)>1.05) t=null; } if(t!==r.t){ r.t=t; r.e.style.display=t?'block':'none'; if(t) r.e.innerHTML=t; }
    if(t) r.e.style.transform=`translate(${(v3.x*.5+.5)*innerWidth}px,${(-v3.y*.5+.5)*innerHeight}px) translate(-50%,-50%)`; } }
let metaT='', visto={};
function presentar(t){ if(visto[t]) return; visto[t]=1; $('nuevo').innerHTML=ICO[t]+`<div><b>${NOMBRE[t][0]}</b>${NOMBRE[t][1]}</div>`; $('nuevo').className='ver'; clearTimeout(presentar.t); presentar.t=setTimeout(()=>$('nuevo').className='',3200); }
let avT=0; function aviso(t,s=1.8){ $('aviso').textContent=t; $('aviso').style.opacity=1; avT=s; }
const flecha=G(); { M(cono(.5,.7,4),'#ffc93c',0,0,0,flecha,true).rotation.x=Math.PI; M(caja(.34,.6,.34),'#ffc93c',0,.6,0,flecha,true); }
const brujula=G(); { const m=M(cono(.28,.8,4),'#ffc93c',0,.12,1.5,brujula,true); m.rotation.x=1.57; }

// ======================= GUARDADO =======================
const KEY='floresDelBarrio.rio.v2';
function guardar(){ try{ localStorage.setItem(KEY,JSON.stringify({pl:planteros.map(p=>[p.flor,p.have]),or:orillas.map(o=>[o.listo,o.have]),hu:camas.map(c=>[c.listo,c.have]),ol:[olla.listo,olla.have],ent:recicladora.ent,gr:grandes.map(o=>o.listo),carga:yo.carga,
  ti:hay('tierra').length+pacas.filter(p=>!p.fin).reduce((a,p)=>a+p.sal,0),caj:[caj.capa,caj.have,caj.fase,caj.sobra],hechas:caj.hechas,visto,fin:finVisto,perf:perfectas})); }catch(e){} }
function cargar(){ let s; try{ s=JSON.parse(localStorage.getItem(KEY)); }catch(e){} if(!s||!s.pl) return;
  recicladora.ent=s.ent; yo.carga=s.carga; caj.hechas=s.hechas; finVisto=s.fin; perfectas=s.perf||0; Object.assign(visto,s.visto||{}); [caj.capa,caj.have,caj.fase,caj.sobra]=s.caj; const n=caj.have.hoja+caj.have.pasto+caj.have.organico; for(let i=0;i<caj.capa;i++) caj.alt[i]=.42; caj.alt[caj.capa]=.75*n/9;
  s.pl.forEach(([f,h],i)=>{ if(f) sembrarFlor(planteros[i],f,true); else planteros[i].have=Math.min(h,planteros[i].n-1); }); s.or.forEach(([l,h],i)=>{ if(l) sembrarOrilla(orillas[i],true); else orillas[i].have=h; });
  (s.gr||[]).forEach((l,i)=>l&&sacarGrande(grandes[i],true)); const hu=Array.isArray(s.hu[0])?s.hu:s.hu[0]?[[true],[true]]:[]; hu.forEach(([l,h],i)=>{ if(l) sembrarHuerta(camas[i],true); else camas[i].have=h; }); olla.have=s.ol[1]; if(s.ol[0]) hacerFiesta(true); let ti=s.ti; while(ti>0){ const p=terminarPaca(true); p.sal=Math.min(TIERRA_POR_PACA,ti); ti-=p.sal; if(pacas.length>3) break; } }
foco(caj.x+1,caj.z+3,4.2,true); cargar();
{ // hojas, pasto, sobras y basura iniciales
  ARBOLES.forEach(([x,z])=>{ for(let i=0;i<8;i++) hojaEn(x,z); }); for(let i=0;i<10;i++) soltar('pasto',rnd(-5,5),rnd(-14.5,-7.5),.02); CASAS.forEach(c=>{ for(let i=0;i<3;i++) sobra(c); });
  const nb=BASURA-recicladora.ent-yo.carga.filter(c=>c==='basura').length; for(let i=0;i<nb;i++){ const z=-19.5+39*(i+.5)/BASURA*(BASURA/nb); soltar('basura',orillaX(z)+rnd(-.5,1.3),z,.2); } }
function hojaEn(x,z){ const a=rnd(0,6.28), r=rnd(1,2.9), hx=x+Math.cos(a)*r, hz=z+Math.sin(a)*r; if(hx<orillaX(hz)+.4||Math.abs(hz)>LIM.z) return null; return soltar('hoja',hx,hz,.1); }
function sobra(c){ const k=soltar('organico',rnd(9.6,10.6),c.z-rnd(1.5,3.5),.05); if(k){ k.casa=c.i; } }

// ======================= ACTUALIZAR =======================
let golpe=0, relojH=0, relojO=0, relojA=0, relojG=0;
function mover(dt){ let dx=0,dy=0; if(joy&&!yo.pisando){ const ex=joy.x-joy.x0, ey=joy.y-joy.y0, m=Math.hypot(ex,ey); if(m>7){ const f=Math.min(1,m/42); dx=ex/m*f; dy=ey/m*f; } }
  if(teclas.right)dx++; if(teclas.left)dx--; if(teclas.down)dy++; if(teclas.up)dy--; const l=Math.hypot(dx,dy); if(l>1){ dx/=l; dy/=l; }
  const wx=dx*Math.cos(GIRO)+dy*Math.sin(GIRO), wz=-dx*Math.sin(GIRO)+dy*Math.cos(GIRO), v=Math.min(1,l);
  if(v>.05){ yo.c.g.rotation.x=0; yo.x+=wx*velocidad()*dt; yo.z+=wz*velocidad()*dt; mirar(yo.c.g,wx,wz,dt); if(!yo.movio){ yo.movio=true; $('guia').style.display='none'; } }
  for(const c of choques){ const ex=yo.x-c.x, ez=yo.z-c.z, d=Math.hypot(ex,ez)||.01, r=c.r+.4; if(d<r){ yo.x=c.x+ex/d*r; yo.z=c.z+ez/d*r; } }
  yo.z=Math.max(-LIM.z+.9,Math.min(LIM.z,yo.z)); yo.x=Math.max(orillaX(yo.z)+.35,Math.min(LIM.x,yo.x)); yo.v+=(v-yo.v)*Math.min(1,dt*12); yo.barrer=Math.max(0,yo.barrer-dt);
  caminar(yo.c,tiempo,yo.v); if(yo.barrer>0){ yo.c.bd.rotation.x=-.7+Math.sin(tiempo*22)*.7; } }
function pisar(dt){ const arriba=.12+caj.vis[0]+caj.vis[1]; yo.x+=(caj.x-yo.x)*Math.min(1,dt*10); yo.z+=(caj.z-yo.z)*Math.min(1,dt*10); caminar(yo.c,0,0);
  if(yo.salto>0){ yo.vy-=25*dt; yo.salto+=yo.vy*dt; yo.c.bi.rotation.x=yo.c.bd.rotation.x=-2.4; if(yo.salto<=0){ yo.salto=0; caer(); if(!yo.pisando) return; } } yo.c.g.position.y=arriba+yo.salto; mirar(yo.c.g,Math.sin(GIRO),Math.cos(GIRO),dt); }
function update(dt){ tiempo+=dt; if(pausa) return;
  if(caj.fase==='pisar'&&!vecinos.length&&!yo.pisando&&Math.hypot(caj.x-yo.x,caj.z-yo.z)<2.05){ yo.pisando=true; soltarJoy(); }
  if(yo.pisando) pisar(dt); else mover(dt); yo.c.g.position.x=yo.x; yo.c.g.position.z=yo.z;
  relojA+=dt; while(relojA>.08){ relojA-=.08; acciones(); if(pausa) return; }
  // el jardinero corta el pasto del parque y lo va dejando
  const j=jardinero; j.t+=dt*.55; const jx=Math.sin(j.t)*4.6, jz=-10.9+Math.sin(j.t*.37)*3.1; mirar(j.c.g,jx-j.x,jz-j.z,dt); j.x=jx; j.z=jz; caminar(j.c,tiempo*.6,.6); j.c.g.position.x=jx; j.c.g.position.z=jz; j.c.bi.rotation.x=j.c.bd.rotation.x=-1.2;
  j.suelta+=dt; if(j.suelta>1.8){ j.suelta=0; if(hay('pasto').length<20){ soltar('pasto',jx,jz,.02); chispas(jx,.4,jz,4,['#6fc24a'],1.6); } }
  relojH+=dt; if(relojH>.7){ relojH=0; if(hay('hoja').length<50){ const a=ARBOLES[Math.floor(rnd(0,ARBOLES.length))], h=hojaEn(...a); if(h) h.cae=3; } }
  relojO+=dt; if(relojO>3){ relojO=0; const c=CASAS[Math.floor(rnd(0,4))]; if(cosas.organico.filter(k=>k.on&&k.casa===c.i).length<4) sobra(c); }
  relojG+=dt; if(relojG>4){ relojG=0; guardar(); }
  // la paca madura, echa flores y suelta tierra
  for(const p of pacas){ if(p.fin) continue; p.t+=dt; p.fl.scale.setScalar(Math.max(.001,Math.min(1,p.t/MADURA)));
    if(p.t>=MADURA&&p.sal>0){ p.rel=(p.rel||0)+dt; if(p.rel>.09){ p.rel=0; const a=p.sal*.52+.3, c=soltar('tierra',p.x+Math.cos(a)*1.5,p.z+Math.sin(a)*1.5,.03); if(c){ p.sal--; p.cosas.push(c); tono(260+p.sal*15,.05,'triangle',.05); } } }
    if(p.t>=MADURA&&!p.sal&&p.cosas.every(c=>!c.on)) p.fin=true; }
  pacas.forEach(p=>{ if(p.fin){ p.b.parent.children.forEach(m=>{ if(m!==p.fl) m.scale.y+=(.25-m.scale.y)*dt*3; }); p.fl.position.y+=(.28-p.fl.position.y)*dt*3; } });
  // huerta: con abejas da el doble
  for(const c of camas){ c.tierra.visible=c.have>0; c.tierra.scale.y+=(Math.max(.01,c.have/c.n)-c.tierra.scale.y)*Math.min(1,dt*8); c.tierra.position.y=.3+.15*c.tierra.scale.y;
    if(!c.listo) continue; const quedan=c.frutos.some(f=>f.on); if(!quedan) c.crece+=dt/10; c.matas.forEach(h=>h.scale.setScalar(Math.max(.001,Math.min(1,c.crece))));
    if(c.crece>=1&&!quedan&&!olla.listo){ c.crece=0; c.frutos=c.matas.slice(0,cuantos('abeja')?4:2).map(h=>soltar('comida',c.x+h.position.x,c.z+h.position.z,.6)).filter(Boolean); tono(700,.15,'triangle',.06); } }
  jalar(dt); vecinos.forEach(v=>vivirVecino(v,dt)); if(jalon&&yo.v<.1){ mirar(yo.c.g,-1,0,dt); if(jalon.listos) tirar(yo.c,3); } if(fiesta>0){ fiesta-=dt; if(Math.random()<dt*6) chispas(olla.x+rnd(-3,3),3.5,olla.z+rnd(-3,3),5,['#ffc93c','#f0508a','#46b5e0','#7ed957'],2.5); }
  [...planteros,...orillas].forEach(s=>{ if(s.fl&&s.fl.scale.x<1) s.fl.scale.setScalar(Math.min(1,s.fl.scale.x+dt*1.6)); });
  if(vida()>=100&&!finVisto&&fiesta<11){ finVisto=true; foco(0,0,70); arpegio(); guardar(); for(let i=0;i<6;i++) chispas(yo.x+rnd(-4,4),4,yo.z+rnd(-4,4),20,['#ffc93c','#f0508a','#46b5e0','#7ed957','#fff'],4);
    setTimeout(()=>{ $('finTxt').textContent=`Entre todos hicieron ${caj.hechas} pacas, limpiaste el río y juntaste a ${vecinos.length} vecinos. La llanta ahora es matera y la nevera es biblioteca. El río sigue más arriba, y allá todavía está gris.`; $('fin').style.display='flex'; },4500); } }
$('seguir').onclick=()=>$('fin').style.display='none';

function pintar(dt){ // solo lo visual
  focos.forEach((f,i)=>{ f.v+=(f.r-f.v)*Math.min(1,dt*1.6); uFocos.value[i].set(f.x,f.z,f.v); });
  const li=limpieza(), vi=vida()/100; aguaMat.color.lerp(v3c.copy(AGUA_SUCIA).lerp(AGUA,li),Math.min(1,dt*2)); scene.background.lerp(v3c.copy(SECO).lerp(CIELO,vi),Math.min(1,dt)); scene.fog.color.copy(scene.background);
  olaD.forEach((o,i)=>{ o.z+=o.v*dt; if(o.z>34) o.z=-34; m4.makeRotationY(Math.atan(.286*Math.cos(o.z*.13))); m4.setPosition(rioX(o.z)+o.o,.08,o.z); olas.setMatrixAt(i,m4); }); olas.instanceMatrix.needsUpdate=true; olas.material.opacity=.15+.45*li;
  grandes.forEach(o=>{ const k=o.p*o.p*(3-2*o.p); o.g.position.x=o.bx-1.9+(o.x-o.bx+1.9)*k; o.g.position.y=o.listo?0:-.35+.35*k+Math.sin(tiempo*1.6+o.z)*.05*(1-k); if(o.listo&&o.nuevo.scale.x<1) o.nuevo.scale.setScalar(Math.min(1,o.nuevo.scale.x+dt*1.8)); });
  cuerda.visible=!!(jalon&&jalon.listos); if(cuerda.visible){ const x0=jalon.g.position.x+.6, x1=jalon.bx+1.5+jalon.nec*.75; cuerda.position.set((x0+x1)/2,.95,jalon.z); cuerda.scale.y=x1-x0; cuerda.rotation.z=Math.PI/2; }
  patos.forEach((p,i)=>{ p.g.visible=li>.45; p.z+=dt*.5; if(p.z>19) p.z=-19; p.g.position.set(rioX(p.z)+p.o,.12+Math.sin(tiempo*2+i)*.04,p.z); }); peces.forEach((p,i)=>{ p.visible=li>.7; const t=(tiempo*.6+i*.7)%2.4, z=-14+i*9; p.position.set(rioX(z)+(i%2?1:-1),t<1?Math.sin(t*Math.PI)*1.3:-1,z+t); p.rotation.x=(t-.5)*2.6; });
  caj.alt.forEach((a,i)=>{ caj.vis[i]+=(a-caj.vis[i])*Math.min(1,dt*12); const m=caj.mallas[i], h=caj.vis[i]; m.visible=h>.01; m.scale.y=Math.max(.01,h); m.position.y=.1+(i?caj.vis[0]:0)+h/2; });
  // cosas en el piso y pila en la espalda (misma malla por tipo)
  const n={}, pone=(t,k)=>{ const i=k%inst[t].length; inst[t][i].setMatrixAt(n[t][i]++,m4); };
  for(const t of TIPOS){ n[t]=inst[t].map(()=>0); const pide=falta(t)>0||t==='tierra'||t==='comida', e=DEF[t].e*(pide?1.06+.1*Math.sin(tiempo*5):1);
    for(const c of cosas[t]) if(c.on){ c.s=Math.min(1,c.s+dt*4); if(c.cae>0) c.cae=Math.max(0,c.cae-dt*2.2); eu.set(c.cae?tiempo*4:0,c.g,t==='basura'&&c.i%3<2?1.35:0); m4.compose(v3.set(c.x,c.y+(c.cae||0),c.z),qt.setFromEuler(eu),e3.setScalar(c.s*e)); pone(t,c.i); } }
  const a=yo.c.g.rotation.y, vis=yo.carga.length-(yo.vuelan||0); yo.carga.forEach((t,i)=>{ if(i>=vis) return; const incl=i*.012*yo.v+Math.sin(tiempo*8+i*.4)*.006*i*yo.v; eu.set(0,a+i*.9,0); m4.compose(v3.set(yo.x-Math.sin(a)*(.55+incl),yo.c.g.position.y+1.35+i*.2,yo.z-Math.cos(a)*(.55+incl)),qt.setFromEuler(eu),e3.setScalar(.68)); pone(t,i); });
  // lo que cargan los vecinos también se ve
  vecinos.forEach(v=>{ for(let i=0;i<v.lleva;i++){ const b=v.c.g.rotation.y; eu.set(0,b+i,0); m4.compose(v3.set(v.x-Math.sin(b)*.5,v.c.g.position.y+1.25+i*.22,v.z-Math.cos(b)*.5),qt.setFromEuler(eu),e3.setScalar(.68)); pone(v.rol,i); } });
  for(const t of TIPOS) inst[t].forEach((k,i)=>{ k.count=n[t][i]; k.instanceMatrix.needsUpdate=true; }); canasta.scale.setScalar([1,1.25,1.5][canNivel()]);
  for(let i=vuelos.length-1;i>=0;i--){ const u=vuelos[i]; u.k+=dt/.28; const d=u.destino(), k=Math.min(1,u.k); u.m.position.set(u.ax+(d.x-u.ax)*k,u.ay+(d.y-u.ay)*k+Math.sin(k*Math.PI)*1.1,u.az+(d.z-u.az)*k); u.m.rotation.y+=dt*9; if(u.k>=1){ scene.remove(u.m); vuelos.splice(i,1); u.fin&&u.fin(); } }
  part.forEach((p,i)=>{ if(p.v>0){ p.v-=dt*.9; p.b-=9*dt; p.x+=p.a*dt; p.y=Math.max(.05,p.y+p.b*dt); p.z+=p.c*dt; } eu.set(p.v*9,p.v*7,0); m4.compose(v3.set(p.x,p.y,p.z),qt.setFromEuler(eu),e3.setScalar(Math.max(0,Math.min(1,p.v*2)))); pInst.setMatrixAt(i,m4); }); pInst.instanceMatrix.needsUpdate=true;
  bichos.forEach(b=>{ const t=tiempo*b.w+b.f, x=b.x+Math.cos(t)*b.r, z=b.z+Math.sin(t*1.3)*b.r; mirar(b.g,x-b.g.position.x,z-b.g.position.z,dt); b.g.position.set(x,1.7+Math.sin(t*2.1)*.35,z); const al=Math.sin(tiempo*(b.tipo==='mariposa'?14:45))*.8; b.alas[0].rotation.z=-al; b.alas[1].rotation.z=al; });
  // cámara
  golpe=Math.max(0,golpe-dt); zoom+=((yo.pisando?.68:1)-zoom)*Math.min(1,dt*4); const L=lejos*zoom, h=Math.cos(ALTO)*L; mira.x+=(yo.x-mira.x)*Math.min(1,dt*6); mira.z+=(yo.z-mira.z)*Math.min(1,dt*6);
  cam.position.set(mira.x+Math.sin(GIRO)*h,Math.sin(ALTO)*L+Math.sin(golpe*70)*golpe*1.5,mira.z+Math.cos(GIRO)*h); cam.lookAt(mira.x,1,mira.z); sol.position.set(mira.x-14,30,mira.z+10); sol.target.position.copy(mira);
  // interfaz
  const [txt,d,ic]=meta(), ht=(ic?ICO[ic]:'')+txt; if(metaT!==ht){ metaT=ht; $('meta').innerHTML=ht; } const ver=d&&!yo.pisando&&!pausa; flecha.visible=!!ver; brujula.visible=!!ver&&dist(d,yo)>5;
  if(ver){ flecha.position.set(d.x,(d===caj?3.5:d===olla||d===recicladora?3.4:2.1)+Math.abs(Math.sin(tiempo*4))*.5,d.z); flecha.rotation.y=tiempo*2; brujula.position.set(yo.x,.1,yo.z); brujula.rotation.y=Math.atan2(d.x-yo.x,d.z-yo.z); }
  $('vida').textContent='🌱 '+vida()+'% vivo'; $('lleno').style.width=vida()+'%'; $('carga').textContent='🧺 '+yo.carga.length+'/'+capacidad();
  $('pisar').style.display=yo.pisando?'block':'none'; if(yo.pisando){ const f=fasePis(), e=$('pisar').lastElementChild; e.style.transform='scale('+(2.1-1.1*f)+')'; e.className='aro'+(f>.68?' ya':''); }
  if(avT>0){ avT-=dt; if(avT<=0) $('aviso').style.opacity=0; } cam.updateMatrixWorld(); pintarRotulos(); }
const v3c=new T.Color(), mira=new T.Vector3(yo.x,0,yo.z);
const patos=[-10,0,9].map((z,i)=>{ const g=G(), F=true; M(bola(.35,1),'#ffffff',0,.1,0,g,F).scale.set(.8,.7,1.2); M(bola(.2,1),'#ffffff',0,.5,.3,g,F); M(cono(.08,.22,4),'#ff9d3c',0,.48,.55,g,F).rotation.x=1.57; return {g,z,o:[-1.6,.4,1.9][i]}; });
const peces=[0,1,2,3].map(()=>{ const g=G(); M(bola(.22,1),'#ff8a5c',0,0,0,g,true).scale.set(.6,.8,1.6); M(cono(.2,.3,4),'#ff8a5c',0,0,-.42,g,true).rotation.x=1.57; return g; });

// ======================= CONTROLES =======================
let joy=null; const teclas={}, cv=$('juego');
function soltarJoy(){ joy=null; $('joy').style.display='none'; }
cv.addEventListener('pointerdown',e=>{ e.preventDefault(); if(pausa) return; if(yo.pisando){ saltar(); return; } jalonazo(); if(joy) return; try{ cv.setPointerCapture(e.pointerId); }catch(_){}
  joy={id:e.pointerId,x0:e.clientX,y0:e.clientY,x:e.clientX,y:e.clientY}; const s=$('joy').style; s.left=e.clientX+'px'; s.top=e.clientY+'px'; s.display='block'; $('joy').firstElementChild.style.transform=''; });
cv.addEventListener('pointermove',e=>{ if(!joy||e.pointerId!==joy.id) return; joy.x=e.clientX; joy.y=e.clientY; const ex=joy.x-joy.x0, ey=joy.y-joy.y0, f=Math.min(1,42/(Math.hypot(ex,ey)||1)); $('joy').firstElementChild.style.transform=`translate(${ex*f}px,${ey*f}px)`; });
['pointerup','pointercancel'].forEach(k=>cv.addEventListener(k,e=>{ if(joy&&e.pointerId===joy.id) soltarJoy(); }));
const MAPA={ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right',w:'up',s:'down',a:'left',d:'right'};
addEventListener('keydown',e=>{ if(MAPA[e.key]){ teclas[MAPA[e.key]]=true; e.preventDefault(); } if(e.key===' '&&!e.repeat&&!pausa){ e.preventDefault(); saltar(); jalonazo(); } });
addEventListener('keyup',e=>{ if(MAPA[e.key]) teclas[MAPA[e.key]]=false; });
addEventListener('blur',()=>{ soltarJoy(); for(const k in teclas) teclas[k]=false; }); addEventListener('pagehide',guardar);

let antes=0; function ciclo(t){ const dt=Math.min(.05,(t-antes)/1000||0); antes=t; update(dt); pintar(dt); render.render(scene,cam); requestAnimationFrame(ciclo); }
requestAnimationFrame(ciclo);
// para probar desde la consola
window.J={camas,jalonazo,grandes,get jalon(){return jalon},cam,T,yo,caj,cosas,planteros,orillas,huerta,olla,recicladora,vecinos,pacas,meta,vida,update,pintar,saltar,fasePis,hay,capacidad,velocidad,KEY,choques,orillaX,render:()=>render.render(scene,cam),info:()=>render.info.render,get pausa(){return pausa},get tiempo(){return tiempo}};
