// El pueblo del experimento: cuatro vecinos que deben vivir de lo que producen. Sin azar: las mismas decisiones dan siempre el mismo resultado.
export const DIAS=14, TURNOS=3, CRECIENTE=8;      // al final del día 8 crece el río
export const COSTO={huerta:3,arbol:2,flores:1,mejora:4,olla:3};
export const ACCIONES={
  paca:'Hacer una paca: en 2 días da 5 de tierra',
  huerta:'Sembrar una cama (3 de tierra): en 3 días da 3 comidas, 4 si hay 4 flores',
  cosechar:'Cosechar hasta 2 camas listas',
  limpiar:'Limpiar el río: +5 de limpieza y +2 de reciclaje',
  pescar:'Pescar, si el río está en 50 o más. Si se pesca demasiado, los peces se acaban',
  arbol:'Sembrar un árbol (2 de tierra): sujeta la orilla desde los 3 días y da fruta desde los 7',
  flores:'Sembrar flores (1 de tierra): traen abejas y alegran',
  mejora:'Construir algo para todos con 4 de reciclaje: da ánimo y descanso',
  olla:'Olla comunitaria: con 3 comidas alimenta a los 4 y sube el ánimo',
  descansar:'Descansar: +3 de energía' };
export const MEJORAS=['la biblioteca','las bancas','el parque de juegos','el techo para la lluvia'];
const tope=v=>Math.max(0,Math.min(10,v)), comida=s=>s.verdura+s.pescado+s.fruta;
export function nuevoPueblo(){ return {dia:1,verdura:8,pescado:0,fruta:0,tierra:3,reciclaje:0,rio:20,peces:3,pacas:[],camas:Array(8).fill(null),arboles:[],flores:0,mejoras:0,hambres:0,producido:0,creciente:null,
  vecinos:['Rosa','Mateo','Sofi','Luis'].map(n=>({n,saciedad:8,energia:10,animo:6}))}; }
export const sujetan=s=>s.arboles.filter(a=>a>=3).length;
export const comidas=comida;
export function vida(s){ return Math.round(s.rio*.35+Math.min(10,s.arboles.length)*2.5+Math.min(10,s.flores)+s.camas.filter(c=>c!==null).length/8*15+Math.min(3,s.mejoras)*5); }
function comer(s){ for(const t of ['pescado','fruta','verdura']) if(s[t]>0){ s[t]--; return t; } return null; }
// Una acción de un vecino. Devuelve {ok, a (lo que de verdad hizo), txt}
export function hacer(s,v,a){ const no=txt=>({ok:false,a,txt});
  if(a!=='descansar'&&v.saciedad<=1) return {ok:false,a:'descansar',txt:'está muy débil por el hambre'};
  if(a!=='descansar'&&v.energia<2){ v.energia=tope(v.energia+2); return {ok:false,a:'descansar',txt:'no le dio la energía'}; }
  const si=txt=>{ v.energia-=2; return {ok:true,a,txt}; };
  if(a==='descansar'){ v.energia=tope(v.energia+3); return {ok:true,a,txt:'descansó'}; }
  if(a==='paca'){ s.pacas.push(0); return si('armó una paca'); }
  if(a==='huerta'){ const i=s.camas.indexOf(null); if(i<0) return no('no había camas libres'); if(s.tierra<3) return no('no había tierra'); s.tierra-=3; s.camas[i]=0; return {...si('sembró una cama'),i}; }
  if(a==='cosechar'){ let n=0,k=0; for(let i=0;i<s.camas.length&&k<2;i++) if(s.camas[i]>=3){ s.camas[i]=null; n+=s.flores>=4?4:3; k++; } if(!k) return no('no había nada listo'); s.verdura+=n; s.producido+=n; return si('cosechó '+n); }
  if(a==='limpiar'){ s.rio=Math.min(100,s.rio+5); s.reciclaje+=2; return si('limpió el río'); }
  if(a==='pescar'){ if(s.rio<50) return no('el río sigue sucio'); const n=Math.min(3,Math.floor(s.peces*.35)); if(!n) return no('no picó nada'); s.peces-=n; s.pescado+=n; s.producido+=n; return si('pescó '+n); }
  if(a==='arbol'){ if(s.tierra<2) return no('no había tierra'); s.tierra-=2; s.arboles.push(0); return si('sembró un árbol'); }
  if(a==='flores'){ if(s.tierra<1) return no('no había tierra'); s.tierra--; s.flores++; return si('sembró flores'); }
  if(a==='mejora'){ if(s.reciclaje<4) return no('faltaba reciclaje'); s.reciclaje-=4; s.mejoras++; s.vecinos.forEach(o=>o.animo=tope(o.animo+1)); return si('construyó '+(MEJORAS[s.mejoras-1]||'otro arreglo')); }
  if(a==='olla'){ if(comida(s)<3) return no('no había comida'); for(let i=0;i<3;i++) comer(s); s.vecinos.forEach(o=>{ o.saciedad=tope(o.saciedad+4); o.animo=tope(o.animo+2); }); return si('hizo una olla para todos'); }
  return no('no supo qué hacer'); }
// La noche: se come, se duerme, crece todo y el río vuelve a traer mugre
export function noche(s){ const ev=[];
  for(const v of [...s.vecinos].sort((a,b)=>a.saciedad-b.saciedad)){ v.saciedad=tope(v.saciedad-4); if(v.saciedad<=6&&comer(s)) v.saciedad=tope(v.saciedad+4);
    if(v.saciedad<=1){ s.hambres++; v.animo=tope(v.animo-2); ev.push(v.n+' se acostó con hambre'); } else v.animo=tope(v.animo-1+(s.flores>=5?1:0)); v.energia=tope(v.energia+4+Math.min(2,s.mejoras)-(v.animo<3?2:0)); }
  s.pacas=s.pacas.map(p=>p+1).filter(p=>{ if(p>=2){ s.tierra+=5; return false; } return true; }); s.camas=s.camas.map(c=>c===null?null:c+1); s.arboles=s.arboles.map(a=>a+1);
  const fruta=s.arboles.filter(a=>a>=7&&a%2).length; s.fruta+=fruta; s.producido+=fruta;
  s.rio=Math.max(0,s.rio-Math.max(0,4-.5*sujetan(s))); const K=Math.max(0,s.rio-30)*.35; s.peces=K?Math.max(0,s.peces+.35*Math.max(1,s.peces)*(1-s.peces/K)):Math.max(0,s.peces-.5);
  if(s.dia===CRECIENTE){ const n=sujetan(s); if(n>=5){ s.creciente='resistió'; ev.push('Creció el río y los árboles sujetaron la orilla'); } else { s.creciente='se inundó'; s.camas=s.camas.map(()=>null); s.rio=Math.max(0,s.rio-25); ev.push('La creciente se llevó la huerta'); } }
  s.dia++; return ev; }
export function jugarDia(s,plan){ const r=[]; for(let t=0;t<TURNOS;t++) s.vecinos.forEach((v,i)=>r.push({t,i,...hacer(s,v,(plan[i]||[])[t]||'descansar')})); return {r,ev:noche(s)}; }

// ---------- mentes de comparación ----------
export function azar(semilla){ let x=semilla*7919+1; const n=()=>(x=(x*48271)%2147483647)/2147483647, k=Object.keys(ACCIONES); return ()=>[0,1,2,3].map(()=>[0,1,2].map(()=>k[Math.floor(n()*k.length)])); }
// Reglas fijas: cada quien hace lo primero que se pueda de una lista. No mira el futuro.
export function reglas(s){ let tierra=s.tierra, listas=s.camas.filter(c=>c>=3).length, libres=s.camas.filter(c=>c===null).length, rec=s.reciclaje, pacas=s.pacas.length;
  return s.vecinos.map((v,i)=>{ let e=v.energia; return [0,1,2].map(()=>{ if(e<2){ e+=3; return 'descansar'; } e-=2;
    if(listas>0){ listas-=2; libres+=2; return 'cosechar'; } if(tierra>=3&&libres>0){ tierra-=3; libres--; return 'huerta'; } if(s.rio>=50&&i===3) return 'pescar'; if(pacas<2){ pacas++; return 'paca'; } if(tierra>=2){ tierra-=2; return 'arbol'; } if(rec>=4&&s.mejoras<3){ rec-=4; return 'mejora'; } rec+=2; return 'limpiar'; }); }); }
