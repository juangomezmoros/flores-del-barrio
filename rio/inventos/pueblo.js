// El pueblo que inventa. Las reglas del mundo son fijas; las soluciones no están aquí: las proponen los vecinos y las traduce un juez (ver criterios.md).
export const DIAS=16, TURNOS=3, CAMAS=6;
export const ACCIONES={
  paca:'Hacer una paca: en 2 días da 5 de tierra', huerta:'Sembrar una cama (3 de tierra): en 3 días da 3 comidas, 4 si hay 4 flores', cosechar:'Cosechar hasta 2 camas listas',
  limpiar:'Limpiar el río: +5 de limpieza y +2 de reciclaje (botellas, plástico, llantas)', materiales:'Buscar 2 ramas y 2 piedras', pescar:'Pescar si el río está en 50 o más; los peces se pueden acabar',
  arbol:'Sembrar un árbol (2 de tierra)', flores:'Sembrar flores (1 de tierra): traen abejas', mejora:'Construir bancas o juegos (4 de reciclaje): dan ánimo y descanso',
  rebuscar:'Buscar frutas silvestres: 1 comida; hay pocas al día', olla:'Olla comunitaria: 3 comidas alimentan a los 4 esta noche', cuidar:'Darle 1 comida al vecino que peor está', descansar:'Recuperar energía' };
export const PROBLEMAS={creciente:'Creció el río y entró a la huerta',sequia:'Dos días de sol sin lluvia',plaga:'Una plaga se comió las matas',helada:'Cayó una helada en la madrugada'};
const t10=v=>Math.max(0,Math.min(10,v)), entre=(v,a,b)=>Math.max(a,Math.min(b,Number(v)||0));
export const comidas=s=>s.verdura+s.pescado+s.fruta;
const comer=s=>{ for(const t of ['pescado','fruta','verdura']) if(s[t]>0){ s[t]--; return true; } return false; };
export function nuevoPueblo(sorteo){ return {dia:1,verdura:8,pescado:0,fruta:0,tierra:3,reciclaje:0,ramas:0,piedras:0,silvestre:3,rio:20,peces:3,pacas:[],camas:Array(CAMAS).fill(null),arboles:[],flores:0,mejoras:0,hambres:0,perdidas:0,producido:0,seca:0,inventos:[],eventos:sorteo.eventos,dados:sorteo.dados,
  vecinos:['Rosa','Mateo','Sofi','Luis'].map(n=>({n,ayuno:0,energia:10,animo:6}))}; }
// Los efectos de todos los inventos que ya funcionan, sumados y con tope
export function suma(s,k){ const f=s.inventos.filter(i=>i.estado==='funciona').map(i=>i.efectos||{}); if(['creciente','sequia','plaga','helada'].includes(k)) return Math.min(.9,1-f.reduce((a,e)=>a*(1-entre(e[k],0,.8)),1)); return Math.min({camas:4,cosecha:2,comida:2,energia:2,rio:4}[k],f.reduce((a,e)=>a+entre(e[k],0,{camas:3,cosecha:1,comida:1,energia:1,rio:3}[k]),0)); }
export const vida=s=>Math.round(s.rio*.35+Math.min(10,s.arboles.length)*2.5+Math.min(10,s.flores)+Math.min(1,s.camas.filter(c=>c!==null).length/CAMAS)*15+Math.min(3,s.mejoras)*5);
// El juez entrega el invento así: {nombre,idea,quien,costo:{tierra,reciclaje,ramas,piedras},jornadas,riesgo,efectos,dibujo}
export function agregarInvento(s,i){ s.inventos.push({...i,estado:i.posible===false?'imposible':'idea',hecho:0,pagado:false,intentos:0,desde:s.dia}); }
export function hacer(s,v,a){ const no=txt=>({ok:false,a,txt}), suave=['rebuscar','descansar','olla','cuidar'];
  if(v.ayuno>=3) return {ok:false,a:'cama',txt:'está en cama por el hambre'}; if(v.ayuno===2&&!suave.includes(a)) return no('está muy débil para ese trabajo');
  const cuesta=v.ayuno===1?4:2; if(a!=='descansar'&&v.energia<cuesta){ v.energia=t10(v.energia+2); return {ok:false,a:'descansar',txt:'no le dio la energía'}; } const si=(txt,m)=>{ v.energia-=cuesta; return {ok:true,a,txt,...m}; };
  if(a.startsWith('inventar')){ const n=Number(a.split(':')[1]||1)-1, i=s.inventos[n]; if(!i||i.estado==='funciona'||i.estado==='imposible') return no('no había nada que construir'); const c=i.costo||{}, mitad=i.intentos?.5:1, K=['tierra','reciclaje','ramas','piedras'];
    if(!i.pagado){ const f=K.filter(k=>s[k]<Math.ceil((c[k]||0)*mitad)); if(f.length) return no('faltaba '+f.join(' y ')); K.forEach(k=>s[k]-=Math.ceil((c[k]||0)*mitad)); i.pagado=true; i.hecho=0; }
    i.hecho++; if(i.hecho<Math.max(1,Math.round(i.jornadas*mitad))){ i.estado='en obra'; return si('avanzó en '+i.nombre,{inv:n}); }
    const dado=s.dados[(n*3+i.intentos)%s.dados.length], riesgo=i.riesgo/(1+2*i.intentos); i.intentos++; i.pagado=false; if(dado<riesgo){ i.estado='falló'; return si('probó '+i.nombre+' y falló',{inv:n,prueba:'falló'}); }
    i.estado='funciona'; i.listo=s.dia; for(let k=0;k<entre((i.efectos||{}).camas,0,3)&&s.camas.length<CAMAS+4;k++) s.camas.push(null); s.vecinos.forEach(o=>o.animo=t10(o.animo+2)); return si('logró que funcionara '+i.nombre,{inv:n,prueba:'funciona'}); }
  switch(a){
    case 'descansar': v.energia=t10(v.energia+3); return {ok:true,a,txt:'descansó'};
    case 'paca': s.pacas.push(0); return si('armó una paca');
    case 'huerta': { const i=s.camas.indexOf(null); if(i<0) return no('no había camas libres'); if(s.tierra<3) return no('no había tierra'); s.tierra-=3; s.camas[i]=0; return si('sembró una cama',{cama:i}); }
    case 'cosechar': { let n=0,k=0; for(let i=0;i<s.camas.length&&k<2;i++) if(s.camas[i]>=3){ s.camas[i]=null; n+=3+(s.flores>=4?1:0)+suma(s,'cosecha'); k++; } if(!k) return no('no había nada listo'); n=Math.round(n); s.verdura+=n; s.producido+=n; return si('cosechó '+n); }
    case 'limpiar': s.rio=Math.min(100,s.rio+5); s.reciclaje+=2; return si('limpió el río');
    case 'materiales': s.ramas+=2; s.piedras+=2; return si('trajo ramas y piedras');
    case 'pescar': { if(s.rio<50) return no('el río sigue sucio'); const n=Math.min(3,Math.floor(s.peces*.35)); if(!n) return no('no picó nada'); s.peces-=n; s.pescado+=n; s.producido+=n; return si('pescó '+n); }
    case 'arbol': if(s.tierra<2) return no('no había tierra'); s.tierra-=2; s.arboles.push(0); return si('sembró un árbol');
    case 'flores': if(s.tierra<1) return no('no había tierra'); s.tierra--; s.flores++; return si('sembró flores');
    case 'mejora': if(s.reciclaje<4) return no('faltaba reciclaje'); s.reciclaje-=4; s.mejoras++; s.vecinos.forEach(o=>o.animo=t10(o.animo+1)); return si('construyó algo para todos');
    case 'rebuscar': if(s.silvestre<1) return no('ya no quedaban frutas silvestres'); s.silvestre--; s.fruta++; return si('encontró frutas silvestres');
    case 'olla': if(s.olla) return no('ya había olla'); if(comidas(s)<3) return no('no había comida'); for(let i=0;i<3;i++) comer(s); s.olla=true; s.vecinos.forEach(o=>o.animo=t10(o.animo+1)); return si('hizo una olla para todos');
    case 'cuidar': { const o=[...s.vecinos].filter(o=>o!==v).sort((a,b)=>b.ayuno-a.ayuno)[0]; if(!o.ayuno) return no('nadie lo necesitaba'); if(!comer(s)) return no('no había comida'); o.ayuno=Math.max(0,o.ayuno-2); o.animo=t10(o.animo+1); return si('le llevó comida a '+o.n); } }
  return no('no supo qué hacer'); }
function golpe(s,e){ const maduros=s.arboles.filter(a=>a>=3).length, p=suma(s,e), vivas=s.camas.map((c,i)=>c===null?-1:i).filter(i=>i>=0); let sev={creciente:.9*(1-Math.min(.4,maduros*.08)),plaga:.65*(s.flores>=4?.75:1),helada:.75,sequia:.35}[e]*(1-p);
  const n=Math.round(vivas.length*sev); vivas.sort((a,b)=>s.camas[a]-s.camas[b]).slice(0,n).forEach(i=>s.camas[i]=null); s.perdidas+=n; if(e==='creciente') s.rio=Math.max(0,s.rio-15); if(e==='sequia'){ s.seca=p>=.5?0:2; s.peces*=.7; }
  return {e,n,de:vivas.length,txt:PROBLEMAS[e]+(vivas.length?n?`: ${n===1?'se perdió':'se perdieron'} ${n} de ${vivas.length} ${vivas.length===1?'cama':'camas'}`:': no se perdió ninguna cama':'')}; }
export function noche(s){ const ev=[]; let dano=null; const e=s.eventos[s.dia]; if(e){ dano=golpe(s,e); ev.push(dano.txt); }
  s.fruta+=suma(s,'comida'); s.producido+=suma(s,'comida');
  for(const v of [...s.vecinos].sort((a,b)=>b.ayuno-a.ayuno)){ if(s.olla||comer(s)){ v.ayuno=Math.max(0,v.ayuno-(v.ayuno>1?2:1)); } else { v.ayuno=Math.min(4,v.ayuno+1); s.hambres++; v.animo=t10(v.animo-2); ev.push(v.n+' no cenó'); }
    v.animo=t10(v.animo-1+(s.flores>=5?1:0)); v.energia=t10(v.energia+4+Math.min(1,s.mejoras)+Math.min(1,suma(s,'energia'))-(v.animo<3?1:0)); }
  s.olla=false; s.pacas=s.pacas.map(p=>p+1).filter(p=>{ if(p>=2){ s.tierra+=5; return false; } return true; }); if(s.seca>0) s.seca--; else s.camas=s.camas.map(c=>c===null?null:c+1); s.arboles=s.arboles.map(a=>a+1); const f=s.arboles.filter(a=>a>=7&&a%2).length; s.fruta+=f; s.producido+=f;
  s.silvestre=s.seca?1:3; s.rio=Math.max(0,Math.min(100,s.rio-Math.max(0,4-.5*s.arboles.filter(a=>a>=3).length)+suma(s,'rio'))); const K=Math.max(0,s.rio-30)*.35; s.peces=K?Math.max(0,s.peces+.35*Math.max(1,s.peces)*(1-s.peces/K)):Math.max(0,s.peces-.5); s.dia++; return {ev,dano}; }
export function jugarDia(s,plan){ const r=[]; for(let t=0;t<TURNOS;t++) s.vecinos.forEach((v,i)=>r.push({t,i,...hacer(s,v,(plan[i]||[])[t]||'descansar')})); return {r,...noche(s)}; }
export function azar(semilla){ let x=semilla*7919+1; const n=()=>(x=(x*48271)%2147483647)/2147483647, k=Object.keys(ACCIONES); return s=>s.vecinos.map(v=>[0,1,2].map(()=>{ const o=v.ayuno>=2?['rebuscar','descansar','cuidar','olla']:k; return o[Math.floor(n()*o.length)]; })); }
// Reglas fijas: lo primero que se pueda de una lista. Nunca inventa.
export function reglas(s){ let tierra=s.tierra, listas=s.camas.filter(c=>c>=3).length, libres=s.camas.filter(c=>c===null).length, rec=s.reciclaje, pacas=s.pacas.length, sil=s.silvestre, com=comidas(s), mal=s.vecinos.filter(v=>v.ayuno>=3).length;
  return s.vecinos.map((v,i)=>{ let e=v.energia; const g=v.ayuno===1?4:2; return [0,1,2].map(()=>{ if(e<g){ e+=3; return 'descansar'; } e-=g; if(mal&&com){ mal--; com--; return 'cuidar'; } if(v.ayuno===2){ if(sil){ sil--; return 'rebuscar'; } return 'descansar'; }
    if(listas>0){ listas-=2; libres+=2; return 'cosechar'; } if(tierra>=3&&libres>0){ tierra-=3; libres--; return 'huerta'; } if(com<4&&sil){ sil--; com++; return 'rebuscar'; } if(s.rio>=50&&i===3) return 'pescar'; if(pacas<2){ pacas++; return 'paca'; } if(tierra>=2){ tierra-=2; return 'arbol'; } if(rec>=4&&s.mejoras<3){ rec-=4; return 'mejora'; } rec+=2; return 'limpiar'; }); }); }
