// Generado por exportar.cjs desde el laboratorio del torogoz (Animaciones expresivas). No editar a mano.
// Motor del torogoz. Cada gesto es una función del tiempo que devuelve una pose.
// Cresta y cola no se animan a mano: persiguen al cuerpo con resortes.
const suave={
 lin:x=>x, in:x=>x*x*x, out:x=>1-(1-x)**3, io:x=>x<.5?4*x**3:1-(-2*x+2)**3/2,
 cae:x=>x*x, sube:x=>1-(1-x)**2,
 back:x=>1+2.9*(x-1)**3+1.9*(x-1)**2,
 el:x=>x<=0?0:x>=1?1:1+2**(-9*x)*Math.sin((x*9-.75)*2*Math.PI/3)
}
// Pista: [tiempo, valor, curva con la que se llega]
function K(t,...p){
 if(t<=p[0][0])return p[0][1]
 for(let i=1;i<p.length;i++)if(t<p[i][0]){
  const [a,v]=p[i-1],[b,w,e='io']=p[i]
  return v+(w-v)*suave[e]((t-a)/(b-a))
 }
 return p[p.length-1][1]
}
// Curva que atraviesa las poses sin frenar en cada una (Hermite monótona).
// Solo se detiene en los extremos, como en una mano que dibuja un arco.
function C(t,...p){
 const n=p.length-1
 if(t<=p[0][0])return p[0][1]
 if(t>=p[n][0])return p[n][1]
 const d=i=>(p[i+1][1]-p[i][1])/(p[i+1][0]-p[i][0])
 const m=i=>{if(i===0||i===n)return 0;const a=d(i-1),b=d(i);return a*b<=0?0:2*a*b/(a+b)}
 let i=0;while(t>p[i+1][0])i++
 const h=p[i+1][0]-p[i][0],u=(t-p[i][0])/h,u2=u*u,u3=u2*u
 return (2*u3-3*u2+1)*p[i][1]+(u3-2*u2+u)*h*m(i)+(3*u2-2*u3)*p[i+1][1]+(u3-u2)*h*m(i+1)
}
const S=(t,per,fase=0)=>Math.sin(2*Math.PI*(t/per+fase))
const parp=(t,...ts)=>Math.max(0,...ts.map(a=>K(t,[a,0],[a+.06,1,'out'],[a+.1,1],[a+.2,0,'io'])))
const base={x:0,y:0,rot:0,sq:0,agacha:0,tilt:0,bsq:0,head:0,hx:0,hy:0,hsq:0,px:0,py:0,pup:1,eye:1,
 lid:0,lidA:0,low:0,feliz:0,cerr:0,beak:0,alaD:0,alaDs:1,alaDa:0,alaT:0,alaTr:0,cresta:0,cola:0,
 pieD:0,pieT:0,lagrima:0,zzz:0,estrellas:0,libro:0,hoja:0,curva:0,cuello:0,panza:0,giro:0,nod:0,cruza:0,vuela:0,tren:0,pluma:0,boca:0,ceja:0}
// Respiración de 2,4 s: entra más rápido de lo que sale y descansa vacía
const aire=t=>C(((t%2.4)+2.4)%2.4,[0,0],[.95,1],[1.12,1],[2.15,0],[2.4,0])

const G={
 // Aprobado. Historia: respira tranquilo, algo le llama la atención, cambia el peso, te mira con curiosidad y se sacude.
 reposo:{dur:12,loop:true,poses:[[0,'Respira'],[1,'Inhala'],[3.3,'Algo pasó'],[5.75,'Cambia el peso'],[8,'¿Y vos?'],[10.42,'Se esponja'],[10.66,'Se sacude'],[11.5,'Calma']],f(t){
  const b=aire(t),b1=aire(t-.12),b2=aire(t-.22)
  // Los ojos salen primero, la cabeza los sigue y el pecho llega al final
  const ojoA=C(t,[2.5,0],[2.58,1],[4.25,1],[4.34,0]),cabA=C(t,[2.56,0],[2.86,1.08],[3.05,1],[4.3,.96],[4.72,-.06],[5,0]),pechoA=C(t,[2.66,0],[3.15,1],[4.35,1],[5,0])
  const ojoB=C(t,[7,0],[7.08,1],[9.3,1],[9.4,0]),cabB=C(t,[7.06,0],[7.44,1.07],[7.66,1],[9.32,.97],[9.8,-.05],[10.05,0]),pechoB=C(t,[7.18,0],[7.75,1],[9.4,1],[10,0])
  const ladea=C(t,[8.02,0],[8.26,1],[9.3,1],[9.74,0])
  const peso=C(t,[5.3,0],[5.75,1],[6.2,.85],[6.75,0])
  const infla=C(t,[10.15,0],[10.42,1],[10.58,.8],[11,.12],[11.5,0]),fz=C(t,[10.42,0],[10.5,1],[10.68,.7],[10.98,0]),sac=d=>fz*Math.sin(2*Math.PI*(t-10.42-d)/.15)
  return{
   agacha:5*(1-b)+7*peso+9*C(t,[10.1,0],[10.36,1],[10.6,-.2],[10.95,0]),
   bsq:.01*b,cuello:7*b-3+5*cabA+4*cabB-17*infla,panza:.016*b+.12*infla,
   curva:3.5*b-9*pechoA+7*pechoB+9*peso+3.5*sac(.03),tilt:1.7*peso-1*pechoA+.8*pechoB,
   head:-1.4*b1+4*cabA+3*cabB+10.5*ladea-2.4*peso-3*infla+4.2*sac(0),hy:-2*b1+3*infla,
   giro:.85*cabA-1*cabB+.3*sac(0),nod:.5*cabA-.35*cabB-.5*infla,
   px:-9*ojoA+4*ojoB+2*C(t,[3.5,0],[3.55,1],[3.9,1],[3.95,0]),py:-3*ojoA+2*ojoB+3*C(t,[8.6,0],[8.65,-1],[8.95,-1],[9,0]),
   alaD:-2.6*b1-2.5*peso-17*C(t,[10.18,0],[10.44,1],[10.7,.35],[11.1,0])+3*sac(.05),
   lid:Math.max(parp(t,1.25,2.52,5.3,7.03,8.72,8.98,11.35),C(t,[10.24,0],[10.36,1],[10.84,1],[10.96,0])),
   low:.1*cabB+.14*ladea,
   cresta:-1.6*b2-9*C(t,[2.55,0],[2.8,1],[3.4,.45],[4.4,.35],[4.9,0])-5*cabB-11*infla,
   cola:-1.2*b2+9*C(t,[5.45,0],[5.62,1],[5.82,-.45],[6.05,.2],[6.35,0])-3*pechoA+2.5*sac(.09),
   pieD:9*C(t,[5.52,0],[5.66,1],[5.82,0])
  }
 }},
 // Aprobado. Historia: te ve, toma impulso, sale el ala, dice "¡ho-la!" y se acomoda.
 saludar:{dur:3,poses:[[0,'Reposo'],[.09,'Te ve'],[.24,'Impulso'],[.4,'Sale'],[.56,'Ho…'],[.8,'…la'],[1.3,'Vaivén'],[2.02,'Suelta'],[2.3,'Se acomoda'],[3,'Reposo']],f(t){
  const per=.37,v=t-.5,fuerza=C(t,[.42,0],[.6,1],[1.3,.86],[1.72,.5],[1.98,0])
  const ola=d=>fuerza*Math.sin(2*Math.PI*(v-d)/per)
  const dentro=C(t,[.3,0],[.52,1],[1.75,1],[2.15,0])
  return{
   agacha:C(t,[.05,0],[.24,46],[.37,-10],[.53,24],[.7,4],[1.9,5],[2.02,-3],[2.24,24],[2.5,-3],[2.8,0]),
   y:-58*C(t,[.27,0],[.33,.62],[.4,1],[.46,.66],[.52,0]),
   sq:C(t,[.05,0],[.23,-.045],[.35,.075],[.53,-.04],[.7,.008],[.9,0],[2.05,.012],[2.25,-.025],[2.55,.006],[2.8,0]),
   tilt:C(t,[.05,0],[.24,-4.5],[.45,7],[.66,4.5],[1.75,4.5],[2.25,-1.6],[2.6,0])+1.3*ola(.05),
   curva:C(t,[.05,0],[.23,-20],[.43,30],[.66,17],[1.75,16],[2.24,-9],[2.55,3],[2.85,0])+7*ola(.07),
   cuello:C(t,[.06,0],[.23,-15],[.4,26],[.6,5],[.8,9],[1.8,7],[2.25,-9],[2.6,0]),
   panza:C(t,[.08,0],[.24,.055],[.38,-.045],[.54,.05],[.74,0],[2.1,-.01],[2.26,.03],[2.6,0]),
   head:C(t,[0,0],[.09,3],[.25,-8],[.5,13],[.72,8],[1.2,11],[1.75,8],[2.28,-4],[2.62,1],[2.9,0])-2.6*ola(.13),
   hy:C(t,[.07,0],[.26,7],[.42,-7],[.6,2],[.8,0]),
   alaT:C(t,[.22,0],[.33,.36],[.44,.95],[.58,.84],[1.8,.82],[1.95,.9],[2.1,.48],[2.28,0]),
   alaTr:23*ola(0)-7*C(t,[.08,0],[.24,1],[.32,0]),
   alaD:C(t,[.06,0],[.24,8],[.42,-17],[.6,-8],[1.8,-9],[2.22,3],[2.36,-7],[2.52,1.5],[2.7,0])+1.8*ola(.12),
   px:C(t,[0,0],[.06,9],[.22,9],[.4,2],[1.7,4],[2.5,4],[2.75,0]),py:C(t,[0,0],[.06,5],[.24,-3],[.45,2],[1.7,3],[2.5,3],[2.75,0]),
   eye:1+.055*C(t,[.02,0],[.09,1],[.24,.1],[.42,1],[.66,0]),
   lid:Math.max(.42*C(t,[.12,0],[.24,1],[.33,0]),parp(t,2.18)),
   low:.3*dentro,feliz:C(t,[.66,0],[.75,1],[1.52,1],[1.62,0]),
   beak:C(t,[.34,0],[.47,.62],[.58,.4],[.72,1.08],[.95,.72],[1.45,.55],[1.72,0]),
   cresta:C(t,[0,0],[.09,-7],[.25,8],[.44,-10],[.7,-4],[1.8,-3],[2.3,4],[2.7,0]),
   cola:C(t,[.08,0],[.25,-8],[.45,6],[.7,0])+1.6*ola(.2),
   pieD:10*C(t,[.3,0],[.4,1],[.5,0])
  }
 }},
 // Historia: "¡sí!", saltito con las alas arriba, las baja de golpe al caer ("¡eso!") y asiente dos veces.
 // Se ve en cada acierto: es corto y no lleva confeti, para que Celebrar siga siendo especial.
 feliz:{dur:1.8,poses:[[0,'Reposo'],[.07,'¿Sí?'],[.2,'Impulso'],[.3,'¡Sí!'],[.42,'Arriba'],[.64,'¡Eso!'],[.9,'Asiente'],[1.18,'Asiente'],[1.5,'Se acomoda'],[1.8,'Reposo']],f(t){
  const u=(t-.25)/.33,h=u<=0||u>=1?0:4*u*(1-u)
  const golpe=C(t,[.55,0],[.64,1],[.8,.12],[.92,0])
  // Asiente: dos cabeceos, el segundo más chico; el cuerpo los acompaña un poco antes
  const si=d=>C(t-d,[.76,0],[.9,1],[1.04,-.12],[1.18,.68],[1.34,-.05],[1.46,0])
  const alas=C(t,[.17,0],[.27,.45],[.4,1],[.52,1.04],[.64,.42],[.74,.5],[1.24,.42],[1.46,0])
  return{
   y:-115*h,
   agacha:C(t,[0,0],[.07,-6],[.18,46],[.29,-8],[.4,0],[.56,0],[.64,48],[.77,-6],[.88,3],[1.46,3],[1.6,0])+11*si(0),
   sq:C(t,[.03,0],[.18,-.05],[.3,.07],[.44,.01],[.55,.045],[.63,-.09],[.76,.03],[.9,0]),
   tilt:C(t,[.05,0],[.19,-3],[.32,5],[.5,3],[.64,-4],[.84,2],[1.4,2],[1.65,0]),
   curva:C(t,[.05,0],[.19,-13],[.38,18],[.5,19],[.64,-20],[.82,7],[1.4,5],[1.7,0])-6*si(.02),
   cuello:C(t,[0,0],[.07,9],[.19,-15],[.35,15],[.46,9],[.55,10],[.64,-18],[.79,9],[.95,4],[1.4,4],[1.65,0])-6*si(.02),
   panza:C(t,[.05,0],[.19,.06],[.29,-.04],[.45,0],[.55,-.02],[.64,.085],[.78,-.02],[.92,0]),
   head:C(t,[0,0],[.07,4],[.21,-8],[.41,11],[.52,9],[.65,-8],[.78,7],[1.4,6],[1.7,0])-15*si(.05),
   hy:6*golpe+7*si(.05),nod:-.55*si(.05)+.4*h,giro:-.35*C(t,[.7,0],[.85,1],[1.4,1],[1.65,0]),
   alaD:C(t,[.04,0],[.17,10],[.22,0])-82*alas+6*si(.08),alaDa:-4*alas,
   alaT:.86*alas,alaTr:-6*golpe+5*si(.08),
   pieD:38*C(t,[.27,0],[.36,.7],[.44,1],[.57,0]),pieT:50*C(t,[.27,0],[.38,1],[.5,.7],[.58,0]),
   eye:1+.08*C(t,[0,0],[.07,1],[.2,0]),
   feliz:C(t,[.16,0],[.24,1],[1.4,1],[1.5,0]),
   beak:C(t,[.02,0],[.08,.2],[.19,.06],[.3,1.12],[.5,.85],[.63,.4],[.8,.72],[1.3,.5],[1.5,0]),
   cresta:C(t,[0,0],[.07,-9],[.19,8],[.34,-7],[.64,5],[.85,-4],[1.4,-3],[1.7,0]),
   cola:C(t,[.05,0],[.19,-6],[.33,3],[.5,0])+2*si(.1)
  }
 }},
 // Variante de Feliz. Historia: te busca con la mirada, levanta el ala ("¡bien ahí!") y te guiña el ojo.
 guino:{de:'feliz',dur:1.7,poses:[[0,'Reposo'],[.08,'Te busca'],[.2,'Impulso'],[.4,'¡Bien ahí!'],[.62,'Guiño'],[1.08,'Cómplice'],[1.42,'Se acomoda'],[1.7,'Reposo']],f(t){
  const va=C(t,[.16,0],[.42,1.08],[.6,1],[1.14,.97],[1.45,-.05],[1.62,0]),mira=C(t,[0,0],[.08,1],[1.2,1],[1.3,0])
  const cab=C(t,[.2,0],[.5,1.08],[.68,1],[1.16,.96],[1.5,-.05],[1.66,0]),clic=C(t,[.5,0],[.62,1],[.82,.35],[1,0])
  return{
   agacha:C(t,[.04,0],[.19,36],[.36,-8],[.48,3],[1.2,3],[1.42,16],[1.58,-2],[1.68,0])+15*clic,
   sq:C(t,[.05,0],[.19,-.04],[.34,.045],[.48,0],[1.25,0],[1.42,-.018],[1.6,0]),
   tilt:4.5*va-3*C(t,[.05,0],[.19,1],[.32,0]),curva:13*va-14*C(t,[.05,0],[.19,1],[.34,0])+5*clic,
   cuello:9*va-14*C(t,[.05,0],[.19,1],[.34,0])-8*clic-6*C(t,[1.24,0],[1.42,1],[1.6,0]),
   panza:.05*C(t,[.05,0],[.19,1],[.32,0])+.025*clic,
   head:11*cab+8*clic-7*C(t,[.06,0],[.2,1],[.34,0]),hy:5*clic,giro:-1*mira,nod:.25*cab,
   // El ala de este lado: la otra ya es la de Saludar
   alaD:C(t,[.05,0],[.19,10],[.25,0],[.43,-101],[.56,-86],[1.14,-86],[1.28,-55],[1.47,5],[1.62,0])+12*clic-5*C(t,[.84,0],[.95,1],[1.08,0]),
   alaT:.1*C(t,[.25,0],[.42,1],[1.16,1],[1.38,0]),
   px:5*mira,py:2*mira,eye:1+.05*C(t,[0,0],[.08,1],[.24,0]),pup:1+.06*mira,
   feliz:C(t,[.5,0],[.57,1],[.88,1],[.98,0]),low:.34*C(t,[.3,0],[.45,1],[1.2,1],[1.4,0]),lid:parp(t,1.36),
   beak:C(t,[.24,0],[.4,.72],[.53,.3],[.62,.85],[.84,.5],[1.14,.42],[1.32,0]),
   cresta:C(t,[0,0],[.08,-7],[.2,6],[.42,-8],[1.15,-4],[1.45,3],[1.65,0]),
   cola:C(t,[.05,0],[.2,-6],[.42,4],[.6,0]),
   pieD:20*C(t,[.3,0],[.42,1],[.58,0])
  }
 }},
 // Variante de Feliz. Historia: se le escapa un bailecito, menea la cola y termina con un "¡ja!".
 bailecito:{de:'feliz',dur:1.9,poses:[[0,'Reposo'],[.08,'¿Sí?'],[.22,'Se agacha'],[.42,'Un lado'],[.63,'Otro lado'],[.84,'Un lado'],[1.05,'Otro lado'],[1.36,'¡Ja!'],[1.65,'Se acomoda'],[1.9,'Reposo']],f(t){
  const per=.42,m=C(t,[.2,0],[.36,1],[1.1,1],[1.28,0]),va=d=>m*Math.sin(2*Math.PI*(t-.31-d)/per),pum=d=>m*Math.cos(4*Math.PI*(t-.42-d)/per)
  const ja=C(t,[1.2,0],[1.36,1],[1.5,.7],[1.74,0]),abre=C(t,[.18,0],[.36,1],[1.16,.95],[1.36,1.15],[1.5,.85],[1.72,0])
  return{
   x:17*va(0),
   agacha:C(t,[0,0],[.08,-6],[.22,34],[.36,18],[1.12,18],[1.24,38],[1.38,-9],[1.56,0],[1.66,9],[1.85,0])+9*pum(0),
   sq:C(t,[.05,0],[.22,-.035],[.36,-.012],[1.12,-.012],[1.24,-.045],[1.38,.05],[1.56,0])-.01*pum(0),
   tilt:6.5*va(.02)+2*ja,curva:21*va(.05)+13*ja,cuello:C(t,[0,0],[.08,8],[.22,-12],[.4,0],[1.1,0],[1.24,-13],[1.38,17],[1.56,2],[1.8,0])-3*pum(.03),
   panza:.05*C(t,[.08,0],[.22,1],[.36,.4],[1.1,.4],[1.24,1.3],[1.38,-.5],[1.55,0]),
   head:C(t,[0,0],[.08,4],[.22,-6],[.42,3],[1.1,3],[1.24,-6],[1.42,11],[1.56,8],[1.8,0])-9*va(.09),hy:3*pum(.05),
   giro:.7*va(.07),nod:.4*ja,
   alaD:-64*abre+20*va(.04)*abre,alaT:.56*abre,alaTr:20*va(.04)*abre,alaDa:-3*abre,
   pieD:26*Math.max(0,va(0)),pieT:26*Math.max(0,-va(0)),
   eye:1+.07*C(t,[0,0],[.08,1],[.2,0]),feliz:C(t,[.18,0],[.27,1],[1.54,1],[1.64,0]),
   beak:C(t,[.02,0],[.08,.2],[.2,.1],[.4,.6],[1.1,.55],[1.22,.15],[1.36,1.05],[1.5,.75],[1.7,0])+.12*pum(.02),
   cresta:-4*m-7*ja,cola:9*va(.13)
  }
 }},
 // Historia: se da cuenta, contiene la emoción, explota en un salto, rebota, baila y se acomoda.
 celebrar:{dur:3.3,poses:[[0,'Reposo'],[.12,'¿Acertó?'],[.38,'Contiene'],[.52,'Explota'],[.74,'Arriba'],[1.05,'Aterriza'],[1.36,'Rebota'],[1.8,'Baila'],[2.16,'Baila'],[2.78,'Suspira'],[3.3,'Reposo']],f(t){
  // Saltos con parábola real: rápido abajo, flotando arriba
  const vuelo=(a,b)=>{const u=(t-a)/(b-a);return u<=0||u>=1?0:4*u*(1-u)}
  const s1=vuelo(.45,1.01),s2=vuelo(1.2,1.53)
  const baile=C(t,[1.58,0],[1.74,1],[2.34,1],[2.62,0]),paso=d=>baile*Math.sin(2*Math.PI*(t-1.62-d)/.72),pum=d=>baile*Math.cos(2*Math.PI*(t-1.62-d)/.36)
  const tiembla=C(t,[.24,0],[.38,1],[.44,0])*Math.sin(2*Math.PI*t/.055)
  const alas=C(t,[.38,0],[.5,.34],[.68,1],[.9,1.12],[1.05,.8],[1.2,.72],[1.36,1.05],[1.55,.86],[1.72,.92],[2.36,.92],[2.62,.35],[2.8,0])
  return{
   y:-240*s1-105*s2,x:3*tiembla,
   agacha:C(t,[.03,0],[.12,-6],[.37,68],[.46,-14],[.6,0],[1,0],[1.07,66],[1.2,-8],[1.34,0],[1.52,0],[1.59,38],[1.74,8],[2.4,8],[2.76,20],[3,-2],[3.2,0])+7*pum(0),
   sq:C(t,[.03,0],[.12,.02],[.37,-.07],[.48,.115],[.7,.012],[.98,.055],[1.06,-.12],[1.21,.06],[1.36,.01],[1.5,.03],[1.59,-.06],[1.74,0],[2.5,0],[2.76,-.02],[3,.006],[3.2,0])-.012*pum(0),
   tilt:C(t,[.1,0],[.37,-4],[.52,3],[.76,7],[1.05,-2],[1.34,-7],[1.6,0])+4.2*paso(.03),
   curva:C(t,[.08,0],[.37,-20],[.52,14],[.78,26],[1.06,-14],[1.34,-20],[1.6,0],[2.4,0],[2.78,-6],[3.1,0])+17*paso(.06),
   cuello:C(t,[.03,0],[.12,11],[.37,-20],[.52,26],[.76,8],[.98,12],[1.07,-20],[1.24,14],[1.4,5],[1.59,-10],[1.76,4],[2.4,4],[2.76,-10],[3,2],[3.2,0])-3*pum(.04),
   panza:C(t,[.08,0],[.37,.085],[.5,-.06],[.74,.02],[.98,-.03],[1.07,.11],[1.22,-.04],[1.38,0],[1.59,.06],[1.76,0],[2.5,0],[2.76,.035],[3.1,0]),
   head:C(t,[0,0],[.12,5],[.37,-13],[.56,14],[.78,9],[1.07,-9],[1.3,6],[1.6,-3],[1.78,8],[2.4,8],[2.8,-4],[3.05,1],[3.25,0])-6*paso(.14),
   hy:C(t,[.12,0],[.38,9],[.52,-6],[.7,0],[1,0],[1.09,10],[1.24,-3],[1.4,0]),
   giro:C(t,[.12,0],[.4,.4],[.7,-.6],[1.1,.3],[1.36,.7],[1.6,0])+.75*paso(.1),nod:.6*s1-.5*C(t,[.14,0],[.37,1],[.46,0]),
   alaD:C(t,[.08,0],[.37,13],[.44,8],[.46,0])-95*alas+13*pum(.05),alaDa:-5*alas,
   alaT:.93*Math.min(1.1,alas),alaTr:-14*pum(.05)+8*s2,
   pieD:62*C(t,[.47,0],[.62,.55],[.76,1],[.9,.35],[1,0])+30*s2+15*Math.max(0,paso(0)),
   pieT:62*C(t,[.47,0],[.6,1],[.76,.5],[.9,.75],[1,0])+44*s2+15*Math.max(0,-paso(0)),
   eye:1+.1*C(t,[.02,0],[.1,1],[.26,0]),pup:1-.12*C(t,[.02,0],[.1,1],[.26,0]),
   px:3*C(t,[2.62,0],[2.7,1],[3.05,1],[3.2,0]),
   lid:parp(t,2.98),feliz:C(t,[.24,0],[.32,1],[2.58,1],[2.68,0]),low:.25*C(t,[2.5,0],[2.6,1],[2.9,1],[3.2,0]),
   beak:C(t,[.02,0],[.1,.28],[.3,.05],[.42,.1],[.54,1.3],[.95,1.05],[1.07,.55],[1.32,1.15],[1.6,.7],[1.78,.95],[2.35,.85],[2.62,.3],[2.8,.34],[2.98,0])+.13*pum(.02),
   cresta:C(t,[0,0],[.11,-15],[.37,10],[.56,-8],[1,-4],[1.4,-8],[1.7,-5],[2.4,-4],[2.8,5],[3.1,0]),
   cola:C(t,[.1,0],[.37,-9],[.52,4],[.7,0])+4*paso(.18),
   estrellas:t<.47?0:Math.min(1,(t-.47)/2.6)
  }
 }},
 logro:{dur:2.8,f(t){
  const h=K(t,[.36,0],[.72,1,'sube'],[1.08,0,'cae'])
  const c=K(t,[0,0],[.32,1.35,'out'],[.42,0],[1.07,0],[1.16,1.35,'out'],[1.5,0,'back'])
  const br=K(t,[1.12,0],[1.34,1,'back'],[2.25,1],[2.55,0])
  const gir=K(t,[.4,0],[1.03,1,'io'])
  return{y:-370*h,rot:360*gir,agacha:58*c,sq:-.1*c+.05*h,pieD:42*h,pieT:52*h,
   alaD:-24*Math.min(1,h*2)-98*br+24*(t<.36?c:0),alaDs:1+.05*br,alaT:.35*Math.min(1,h*2)+br*(1-.35*Math.min(1,h*2)),
   head:-9*h+10*br,tilt:4*br,low:.5*h,feliz:K(t,[1.12,0],[1.22,1],[2.2,1],[2.32,0]),
   beak:K(t,[1.12,0],[1.3,1.2,'back'],[2,.8],[2.3,0]),estrellas:K(t,[1.1,0],[2.79,1,'lin']),cresta:-9*br}
 }},
 orgulloso:{dur:2.8,f(t){
  const a=K(t,[.18,0],[.52,1,'back'],[2.3,1],[2.65,0])
  return{agacha:K(t,[0,0],[.2,34,'out'],[.42,-6,'out'],[.7,0]),bsq:-.05*K(t,[0,0],[.2,1],[.36,0])+.035*a+.008*a*S(t,1),
   sq:.025*a,tilt:7*a,head:12*a+2*a*S(t,1),hy:-8*a,alaD:-24*a+3*a*S(t,1),alaT:.12*a,
   feliz:K(t,[.42,0],[.54,1],[2.2,1],[2.34,0]),cresta:-13*a,cola:-9*a}
 }},
 explicar:{dur:3.2,loop:true,f(t){
  const silabas=[.1,.32,.5,.78,1,1.18,1.62,1.84,2.06,2.24,2.5]
  const pico=silabas.reduce((m,a,i)=>Math.max(m,(i%3?.6:.95)*K(t,[a,0],[a+.07,1,'out'],[a+.18,0])),0)
  const g=K(t,[.05,.25],[.35,.9,'back'],[1.2,.9],[1.5,.25],[1.75,.25],[2,.75,'back'],[2.7,.75],[3.1,.25])
  const e=K(t,[1.5,0],[1.75,1,'back'],[2.6,1],[2.95,0])
  return{beak:pico,alaT:g,alaTr:9*S(t,.8),alaD:-8-38*e,agacha:8+7*S(t,.8),tilt:3*S(t,3.2),head:5*S(t,1.6)-3*pico+5*e,
   lid:parp(t,1.42,2.9),low:.18,px:-4+5*e,py:-3*e}
 }},
 pensar:{dur:4,loop:true,ent:.3,f(t){
  const o=K(t,[1.7,0],[1.95,1,'back'],[3.6,1],[3.9,0])
  return{alaD:153+3*S(t,.5),alaDs:.88,head:7-11*o,hx:4,px:9-21*o,py:-15,tilt:3-3*o,agacha:8+4*S(t,2),
   lid:Math.max(.2,parp(t,1.65,3.55)),low:.16,cresta:7*S(t,2),pieD:18*Math.max(0,S(t,.5))*K(t,[.2,0],[.3,1],[1.5,1],[1.6,0])}
 }},
 sorpresa:{dur:2,f(t){
  const a=K(t,[.1,0],[.26,1,'back'],[1.35,1],[1.7,0]),te=K(t,[.3,1],[1,0])
  return{agacha:K(t,[0,0],[.1,40,'out'],[.2,-10,'out'],[.5,0],[1.35,0],[1.55,24],[2,0,'back']),
   sq:K(t,[0,0],[.1,-.09,'out'],[.24,.12,'out'],[.5,.035,'back'],[1.35,.03],[1.6,-.02],[2,0]),
   y:-85*K(t,[.1,0],[.25,1,'sube'],[.42,0,'cae']),x:5*a*te*S(t,.07),tilt:6*a,head:5*a,
   eye:1+.17*a,pup:1-.36*a,beak:1.15*a,alaD:-68*a,alaT:.6*a,cresta:-24*a,cola:-14*a,lid:parp(t,1.32,1.55)}
 }},
 // Historia: no lo puede creer, suspira y se desinfla. Patea el piso, sorbe, se le escapa una lágrima y te mira con esperanza.
 // desde: el ciclo vuelve a ese instante, así el "no puede ser" se ve una sola vez.
 triste:{dur:10.2,desde:2.2,loop:true,poses:[[0,'Reposo'],[.14,'¿No era?'],[.62,'Inhala'],[1.35,'Se desinfla'],[2.2,'Abatido'],[3.1,'Patea el piso'],[4.78,'Sorbe'],[5.5,'Lágrima'],[7.5,'¿Otra vez?'],[9.5,'Se hunde']],f(t){
  const susto=C(t,[.02,0],[.14,1],[.36,.8],[.62,0]),toma=C(t,[.3,0],[.64,1],[.98,0])
  // El pecho cae primero, después los hombros y al final la cabeza
  const cae=C(t,[.62,0],[1.25,1.1],[1.7,.97],[2.1,1]),hombros=C(t,[.7,0],[1.4,1.12],[1.85,.97],[2.2,1]),cab=C(t,[.78,0],[1.5,1.13],[1.95,.97],[2.2,1]),ojos=C(t,[.5,0],[.8,1])
  const r=t<2.2?0:.5-.5*Math.cos(2*Math.PI*(t-2.2)/4),r1=t<2.45?0:.5-.5*Math.cos(2*Math.PI*(t-2.45)/4)
  const patea=C(t,[2.8,0],[3.04,1],[3.24,.12],[3.46,.85],[3.72,0]),peso=C(t,[2.6,0],[2.95,1],[3.6,1],[4.1,0])
  const sorbe=C(t,[4.62,0],[4.74,1],[4.86,.35],[4.98,1.1],[5.3,0])
  // Te mira: primero los ojos, después sube la cabeza
  const mOjo=C(t,[6.7,0],[6.8,1],[8.86,1],[9,0]),mCab=C(t,[6.76,0],[7.26,1.07],[7.55,1],[8.9,.96],[9.55,-.08],[9.95,0]),mPecho=C(t,[6.9,0],[7.5,1],[8.8,1],[9.5,-.06],[9.95,0])
  const pide=C(t,[7.6,0],[7.86,1],[8.7,1],[9.1,0])
  return{
   agacha:-7*susto-9*toma+52*cae-7*r-5*sorbe-14*mPecho+4*peso,
   cuello:9*susto+15*toma-46*cae+7*r+9*sorbe+30*mPecho,
   curva:7*susto+6*toma-38*hombros+4*r+5*sorbe+20*mPecho+5*peso,
   panza:.05*toma+.05*cae+.022*r+.035*sorbe,sq:.012*toma-.012*cae,
   tilt:1.5*susto-2.5*hombros+1.8*peso+1.5*mPecho,
   head:4*susto+3*toma-20*cab+2.4*r1+5.5*sorbe-3*peso+17*mCab+8*pide,hy:-3*toma+24*cab-3*r1-5*sorbe-18*mCab,hx:-5*cab+4*mCab,
   nod:-.75*cab+.25*sorbe+.95*mCab,giro:.35*cab-1.2*mCab,
   px:-3*susto-7*ojos-3*peso+13*mOjo,py:-3*susto+15*ojos-18*mOjo,
   eye:1+.08*susto+.035*mOjo,pup:1-.14*susto+.13*mOjo,
   lid:Math.max(.4*ojos-.2*mOjo,parp(t,.46,2.5,4.72,5.16,6.68,7.72,7.98,8.98),C(t,[1.05,0],[1.25,.85],[1.55,.85],[1.8,.2])),
   lidA:1.75*ojos-.35*mOjo,low:.12*ojos+.12*sorbe+.05*mOjo,
   beak:.3*C(t,[.05,0],[.16,1],[.5,.5],[.7,0])+.26*C(t,[.86,0],[1.02,1],[1.4,.5],[1.7,0])+.24*C(t,[7.9,0],[7.98,1],[8.1,.3],[8.2,.9],[8.42,0])+.16*C(t,[8.96,0],[9.12,1],[9.6,0]),
   boca:C(t,[.5,0],[.95,1]),
   alaD:-7*susto-5*toma+13*hombros-2*r1-4*sorbe-4*mPecho,
   cresta:-14*susto+36*cab-3*r1-7*sorbe-20*mCab,cola:3*susto-1*toma+4*cae-2*mPecho,
   pieD:27*patea,lagrima:K(t,[4.95,0],[6.7,1,'lin'])
  }
 }},
 // Triste corto, para cada error. Una sola emoción: se desinfla, se queda triste y se repone.
 casi:{de:'triste',dur:2.4,poses:[[0,'Reposo'],[.3,'Baja la mirada'],[.62,'Se desinfla'],[1.1,'Triste'],[1.5,'Suspira'],[2.05,'Se repone'],[2.4,'Reposo']],f(t){
  // Ojos, pecho, hombros y cabeza caen en ese orden; vuelven todos juntos y despacio
  const ojos=C(t,[.04,0],[.2,1],[1.84,1],[2.12,0]),cae=C(t,[.08,0],[.52,1.07],[.78,.98],[1.8,1],[2.32,0]),hombros=C(t,[.12,0],[.6,1.09],[.88,.98],[1.8,1],[2.34,0]),cab=C(t,[.16,0],[.68,1.1],[.98,.98],[1.78,1],[2.34,0])
  const suspira=C(t,[1.02,0],[1.3,1],[1.62,-.25],[1.84,0])
  return{
   agacha:54*cae-9*suspira,cuello:-47*cae+13*suspira,curva:-40*hombros+7*suspira,
   panza:.05*cae+.035*suspira,sq:-.014*cae,tilt:-3*hombros,
   head:-19*cab+4*suspira,hy:27*cab-5*suspira,hx:-5*cab,nod:-.8*cab,giro:.35*cab,
   px:-8*ojos,py:16*ojos,pup:1+.05*ojos,
   ceja:C(t,[.12,0],[.36,1],[1.8,1],[2.06,0]),lid:Math.max(.4*ojos,parp(t,.1),C(t,[1.36,0],[1.5,1],[1.6,1],[1.76,0])),lidA:3.3*ojos,low:.12*ojos,
   boca:ojos,alaD:13*hombros-4*suspira,cresta:38*cab-5*suspira,cola:4*cae
  }
 }},
 dormir:{dur:4,loop:true,ent:.5,f(t){
  const b=S(t,4,-.25)
  return{agacha:42-12*b,bsq:-.02+.035*b,head:-13+6*b,hy:10-6*b,hx:-4,tilt:-2,cerr:1,beak:.14+.12*b,alaD:5-3*b,cresta:17-5*b,cola:6,zzz:t/4}
 }},
 leer:{dur:5,loop:true,ent:.35,f(t){
  const l=K(t,[0,-8],[.95,5,'lin'],[1.1,-8,'out'],[2,5,'lin'],[2.15,-8,'out'],[3.1,5,'lin'],[3.3,-8,'out'],[4.8,0,'lin'],[5,-8])
  const r=K(t,[3.5,0],[3.65,1],[4.5,1],[4.65,0])
  return{libro:1,hoja:K(t,[2.95,0],[3.4,1,'io']),alaD:76+3*S(t,2.5)-9*K(t,[2.9,0],[3.1,1],[3.45,0]),alaDs:.86,
   head:-9+l*.35+8*r,px:-4+l,py:15*(1-r),lid:Math.max(.12,parp(t,1,3.4)),low:.12,feliz:r,beak:.35*r,agacha:10+4*S(t,2.5),tilt:-1}
 }}
}

// Variantes que se alternan: ave.variar('feliz') elige una distinta de la anterior
G.feliz.variantes=['feliz','guino','bailecito']

// Entradas: llega volando por la derecha y se posa. Después se queda (llegada) o se va por la izquierda (cruce).
// cruza va de 1 a -1; cada pantalla define cuánto recorre con la opción ancho.
const unir=(a,b,m)=>{const r={};for(const k in base){const x=a[k]??base[k],y=b[k]??base[k];r[k]=x+(y-x)*m}return r}
// En el cruce, el aplastamiento del segundo salto ya es el impulso para despegar.
const POSA=1.12,SALE=POSA+1.5
function llega(t){
 const aleteo=C(t,[0,1],[.5,1],[.64,.12],[.78,.2],[.88,1],[1.02,.6],[1.16,0]),w=Math.cos(2*Math.PI*t*5.4),freno=C(t,[.68,0],[.92,1],[1.08,.4],[1.2,0])
 const r=C(t,[0,-48],[.42,-45],[.66,-29],[.92,17],[1.12,2],[1.3,0]),piso=C(t,[1.1,0],[1.17,1],[1.32,-.12],[1.45,0])
 return{vuela:t<POSA+.03?1:0,cruza:C(t,[0,1],[.3,.66],[.6,.27],[.86,.045],[1.1,0]),
  y:C(t,[0,-560],[.34,-250],[.58,-150],[.82,-185],[.96,-120],[1.12,0])-22*aleteo*Math.sin(2*Math.PI*t*5.4),
  rot:r,head:(r<0?-.62:-.6)*r+3-9*piso,agacha:58*piso,sq:-.1*piso+.05*C(t,[.9,0],[1.04,1],[1.12,0]),panza:.09*piso,cuello:-14*piso+10*freno,curva:16*freno-10*piso,
  alaD:-54-60*w*aleteo-30*freno+40*piso,alaT:.62+.6*w*aleteo+.25*freno-.3*piso,
  tren:C(t,[.6,1],[.86,-.32],[1.02,-.12],[1.14,0]),beak:.7*C(t,[.1,0],[.3,1],[.9,1],[1.14,.2],[1.3,0]),
  px:-4,feliz:0,lid:parp(t,.66),low:.15,cresta:-6*freno,nod:.3*freno}
}
function parte(t){
 const v=t-.36,w=Math.cos(2*Math.PI*v*5.4),al=C(t,[.3,0],[.4,1],[1.4,1]),vuela=t>.34?1:0
 const r=C(t,[.1,0],[.32,8],[.5,-26],[.76,-45],[1.24,-48])
 return{vuela,cruza:-C(t,[.34,0],[.55,.12],[.8,.42],[1.2,1]),y:C(t,[.34,0],[.5,-120],[.75,-300],[1.2,-640])-20*al*Math.sin(2*Math.PI*v*5.4),
  rot:r,head:-(r<0?.66:.7)*r+7*C(t,[0,1],[.2,1],[.34,0]),agacha:C(t,[.02,0],[.3,60],[.42,-8],[.56,0]),sq:C(t,[.1,0],[.3,-.08],[.42,.1],[.6,0]),panza:.08*C(t,[.1,0],[.3,1],[.4,0]),
  curva:C(t,[.1,0],[.3,14],[.45,-12],[.7,0]),cuello:C(t,[.1,0],[.3,-14],[.44,18],[.7,4]),
  alaD:vuela?-54-62*w*al:-60*C(t,[0,1],[.12,.9],[.28,1.5]),alaT:vuela?.62+.6*w*al:.6*C(t,[0,1],[.12,.9],[.28,1.6]),
  tren:C(t,[.42,0],[.72,1]),px:3*C(t,[0,1],[.26,1],[.36,-1]),low:.3,beak:.6*C(t,[.34,0],[.46,1],[.8,0])}
}
function posarse(t){
 let p=llega(t);const m=suave.io(Math.max(0,Math.min(1,(t-POSA-.06)/.22)))
 if(m>0)p=unir(p,G.celebrar.f(t-POSA),m)
 p.vuela=t<POSA+.03?1:0
 return p
}
const confeti=(p,t)=>{const c=t-POSA-.47;p.estrellas=c<=0?0:Math.min(1,c/2.6);return p}
// golpes: instantes en que toca el piso, para mover la tarjeta o hacer sonar algo
G.llegada={dur:POSA+G.celebrar.dur,golpes:[POSA+.01,POSA+1.01,POSA+1.53],f:t=>confeti(posarse(t),t)}
G.cruce={dur:SALE+2.75,sale:true,golpes:[POSA+.01,POSA+1.01,POSA+1.53,SALE+.33],f(t){
 if(t<SALE)return confeti(posarse(t),t)
 const q=parte(t-SALE),p=unir(G.celebrar.f(t-POSA),q,suave.io(Math.min(1,(t-SALE)/.18)))
 p.vuela=q.vuela;p.pluma=Math.max(0,Math.min(1,(t-SALE-.4)/2.3))
 return confeti(p,t)
}}

const rot=(a,x,y)=>`rotate(${a.toFixed(3)} ${x} ${y})`
const tr=(x,y)=>`translate(${x.toFixed(2)} ${y.toFixed(2)})`
const esc=(a,b,x,y)=>`translate(${x} ${y}) scale(${a.toFixed(4)} ${b.toFixed(4)}) translate(${-x} ${-y})`
// Las piezas blandas se doblan punto por punto, no giran como cartón
function leer(d){
 const o=[];let x=0,y=0
 for(const [,c,resto] of d.matchAll(/([A-Z])([^A-Z]*)/g)){
  const v=(resto.match(/-?\d*\.?\d+/g)||[]).map(Number)
  if(c==='H'){x=v[0];o.push(['L',[x,y]])}
  else if(c==='V'){y=v[0];o.push(['L',[x,y]])}
  else{o.push([c,v]);if(v.length){x=v[v.length-2];y=v[v.length-1]}}
 }
 return o
}
const doblar=(x,y,bx,by,largo,grados)=>{
 const a=x-bx,b=y-by,s=Math.min(1.15,Math.hypot(a,b)/largo),g=grados*s*Math.PI/180,c=Math.cos(g),n=Math.sin(g)
 return[bx+a*c-b*n,by+a*n+b*c]
}
const lim=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))

const vistas={}
function crear(svg,opciones={}){
 const el={};svg.querySelectorAll('[id],[data-parte]').forEach(e=>{el[e.dataset.parte||e.id]=e;if(e.dataset&&e.dataset.pivot)e.removeAttribute('style')})
 let nombre='reposo',t=0,previa=null,mezcla=1,paso=.16,suelto=0,fuera=false,ancho=opciones.ancho||1500,fin=opciones.alTerminar||(()=>{})
 const blandas={}
 for(const k of ['cuerpo','marca-pecho','cresta-frontal','cresta-trasera','cola-cercana','cola-lejana',...['t','d'].flatMap(a=>[0,1,2,3,4].flatMap(i=>['abierta-'+a+'-l'+i,'abierta-'+a+'-m'+i]))]){
  const g=el[k];blandas[k]=(g.tagName==='path'?[g]:[...g.querySelectorAll('path')]).map(e=>[e,leer(e.getAttribute('d'))])
 }
 function deformar(k,f){
  for(const [e,orden] of blandas[k]){
   let d=''
   for(const [c,v] of orden){d+=c;for(let i=0;i<v.length;i+=2){const q=f(v[i],v[i+1]);d+=q[0].toFixed(1)+' '+q[1].toFixed(1)+' '}}
   e.setAttribute('d',d)
  }
 }
 // Resortes: ángulo de cabeza, altura y ángulo de cuerpo
 let fis={}
 const nuevo=()=>({c:null,vc:0,y:null,vy:0,q:null,vq:0,yq:null,vyq:0,p:null,vp:0,yp:null,vyp:0,a:null,va:0,b:null,vb:0,k:null,vk:0,x:null,vx:0})
 fis=nuevo()
 function muestra(){
  const p={...base,...G[nombre].f(t)}
  if(mezcla<1&&previa){const m=suave.io(mezcla);for(const k in base)if(k!=='libro')p[k]=previa[k]+(p[k]-previa[k])*m}
  return p
 }
 function seguir(k,v,obj,rig,am,dt){
  if(fis[k]===null)fis[k]=obj
  fis[v]+=((obj-fis[k])*rig-fis[v]*am)*dt
  fis[k]+=fis[v]*dt
 }
 function avanzar(dt){
  const n=Math.max(1,Math.ceil(dt*240)),h=dt/n
  let termino=false
  for(let i=0;i<n;i++){
   t+=h
   if(suelto>0&&(suelto+=h/2.6)>=1)suelto=0
   if(mezcla<1)mezcla=Math.min(1,mezcla+h/paso)
   if(t>=G[nombre].dur){if(G[nombre].loop)t-=G[nombre].dur-(G[nombre].desde||0);else if(G[nombre].sale){t=G[nombre].dur;if(!fuera){fuera=true;termino=nombre}}else{termino=nombre;poner('reposo')}}
   const p=muestra(),alto=p.y+p.agacha-p.cuello*.6
   seguir('x','vx',p.x+p.cruza*ancho,130,11,h)
   seguir('p','vp',p.head+p.tilt,120,9,h);seguir('yp','vyp',alto,110,9,h);seguir('k','vk',p.curva,130,10,h)
   seguir('a','va',112*p.alaT+p.alaTr,330,17,h);seguir('b','vb',p.alaD,330,17,h)
   seguir('c','vc',p.head+p.tilt,260,13,h);seguir('y','vy',alto,240,12,h)
   seguir('q','vq',p.tilt,150,9,h);seguir('yq','vyq',alto,150,9,h)
  }
  pintar()
  if(termino)fin(termino)
 }
 function poner(n){
  previa=muestra();previa.rot=((previa.rot+180)%360+360)%360-180
  suelto=previa.estrellas||suelto // el confeti en el aire termina de caer
  previa.estrellas=previa.zzz=previa.lagrima=previa.hoja=previa.pluma=0
  nombre=n;t=0;mezcla=0;fuera=false
  // Un ala que viene de lejos, o un cuerpo encogido, necesita más tiempo para no saltar
  paso=Math.max(G[n].ent||.16,Math.abs(previa.alaD-(G[n].f(.2).alaD||0))/480,Math.abs(previa.cuello-(G[n].f(.2).cuello||0))/125)
 }
 function variar(n){
  const op=(G[n].variantes||[n]).filter(v=>v!==vistas[n]),v=op.length?op[Math.floor(Math.random()*op.length)]:n
  vistas[n]=v;poner(v);return v
 }
 function ir(n,s){ // Reproduce desde cero: el mismo instante da siempre el mismo dibujo
  nombre=n;t=0;mezcla=1;previa=null;suelto=0;fuera=false;fis=nuevo();if(s>0)avanzar(Math.min(s,G[n].dur-.0001));else pintar()
 }
 const abanico=[-5,11,29,50,74]
 function abrir(k,donde,o,vaiven,visible){
  el[k].setAttribute('transform',donde);el[k].setAttribute('opacity',visible.toFixed(3))
  for(let i=0;i<5;i++){
   const a=18+(abanico[i]-18)*(.35+.65*o)+vaiven*.35
   el[k+'-l'+i].setAttribute('transform','translate(118 -6) '+rot(a,0,0))
   el[k+'-m'+i].setAttribute('transform','translate(96 -4) '+rot(a+5,0,0))
   const dob=vaiven*(.9+.12*i)
   deformar(k+'-l'+i,(x,y)=>doblar(x,y,0,0,260,dob));deformar(k+'-m'+i,(x,y)=>doblar(x,y,0,0,190,dob*.7))
  }
 }
 // La línea del pico: 0 sonríe, 1 cae en la comisura
 const alegre=[230,338,311,317,464,407,472,359,459,355,469,348,487,354,484,374,478,365,467,412,315,335,230,341],apenada=[230,338,311,317,418,340,470,404,461,403,465,412,480,412,481,401,476,395,430,349,315,335,230,341]
 let bocaDe=-1
 function curvarBoca(b){
  if(b===bocaDe)return
  bocaDe=b;const v=alegre.map((a,i)=>(a+(apenada[i]-a)*b).toFixed(1)),q=(...i)=>i.map(k=>v[2*k]+' '+v[2*k+1]).join(' ')
  el.sonrisa.setAttribute('d',`M${q(0)}C${q(1,2,3)}L${q(4)}C${q(5,6,7)}L${q(8)}C${q(9,10,11)}Z`)
 }
 function pintar(){
  const p=muestra(),A=(id,v)=>el[id].setAttribute('transform',v),O=(id,v)=>el[id].setAttribute('opacity',lim(v).toFixed(3))
  const alto=p.y+p.agacha-p.cuello*.6,resto=(k,v,m,l)=>fis[k]===null?0:lim((fis[k]-v)*m,-l,l)
  const dc=fis.c===null?0:lim((fis.c-p.head-p.tilt)*.9+(fis.y-alto)*.16,-34,34)
  const dq=fis.q===null?0:lim((fis.q-p.tilt)*1.1+(fis.yq-alto)*.13,-30,30)
  const X=p.x+p.cruza*ancho,viento=resto('x',X,1,150)
  A('torogoz',tr(X,p.y)+rot(p.rot,575,650)+esc(1-p.sq*.85,1+p.sq,575,1135))
  const cuerpo=tr(0,p.agacha)+rot(p.tilt,585,925)
  // En el piso la cola no puede bajar más; en el aire cuelga libre
  const libre=3+Math.max(0,-p.y)*.16,cae=v=>v>0?libre*Math.tanh(v/libre):v
  A('cola',cuerpo+rot(p.cola+cae(dq-viento*.12)-p.agacha*.1,727,866));A('cola-cercana',rot(dq*.25,726,866));A('cola-lejana',rot(-dq*.2,732,867))
  const pata=(id,x,l,k)=>A(id,tr(0,-l-34*Math.max(0,p.tren))+rot(-78*p.tren+(k>0?10:-4)*p.tren,x,930)+esc(1+p.agacha*.0012,1-(p.agacha-l*.4)/235,x,1140)+rot(l*k,x,930))
  pata('pata-delantera',650,p.pieD,-.35);pata('pata-trasera',520,p.pieT,.3)
  // Punta de la cresta y de la cola: resortes más lentos que la base
  const pc=resto('p',p.head+p.tilt,1.5,26)+resto('yp',alto,.2,30)+viento*.17,pq=cae(resto('p',p.head+p.tilt,.35,8)+resto('yp',alto,.13,24)+resto('k',p.curva,.4,12)-viento*.13)
  deformar('cresta-frontal',(x,y)=>doblar(x,y,492,200,290,pc));deformar('cresta-trasera',(x,y)=>doblar(x,y,528,166,235,pc*1.15))
  deformar('cola-cercana',(x,y)=>doblar(x,y,726,866,350,pq));deformar('cola-lejana',(x,y)=>doblar(x,y,732,867,400,pq*.85))
  // Columna: el pecho se arquea, el cuello se estira y la panza conserva volumen
  const piel=(x,y)=>{
   const u=lim((915-y)/475,0,1.1),w=u*u
   return[577+(x-577)*(1-p.bsq*.8+p.panza*Math.sin(Math.PI*Math.min(1,u))-p.cuello*.0009*u)+p.curva*w,915+(y-915)*(1+p.bsq)-p.cuello*w]
  }
  const hombro=(x,y)=>{const q=piel(x,y);return tr(q[0]-x,q[1]-y)}
  A('tronco',cuerpo);deformar('cuerpo',piel);deformar('marca-pecho',piel)
  A('ala-trasera',cuerpo+hombro(422,583))
  const sal=suave.io(lim(p.alaT/.22)),abT=p.vuela?1:lim(p.alaT/.8)
  A('ala-plegada',tr(85*(p.vuela?1:sal),0))
  abrir('abierta-t',tr(425,590)+rot(-72+112*p.alaT+p.alaTr,0,0)+`scale(${-(.58+.56*abT)} ${.58+.56*abT})`,abT,-resto('a',112*p.alaT+p.alaTr,1.1,34),p.vuela?1:lim(p.alaT*30))
  A('cabeza',tr(p.hx+p.curva,p.hy-p.bsq*330-p.cuello)+rot(p.head+p.curva*.1,585,440)+esc(1-p.hsq,1+p.hsq,568,434))
  A('cresta',rot(p.cresta+dc,505,187));A('cresta-trasera',rot(dc*.45+p.cresta*.25,528,166));A('cresta-frontal',rot(-dc*.12,492,200))
  A('ala-delantera',hombro(681,600)+rot(p.alaD,681,600)+esc(p.alaDs,p.alaDs,681,600))
  // Al separarse del cuerpo, el ala plegada deja paso al ala abierta
  const abD=p.vuela?1:lim((-p.alaD-26)/48),cam=p.vuela||p.alaD<-31?1:0
  O('ala-delantera',1-cam)
  abrir('abierta-d',hombro(681,600)+tr(690+62*abD,592-6*abD)+rot(52+p.alaD,0,0)+`scale(${(.86+.14*abD)*p.alaDs})`,abD,resto('b',p.alaD,1.1,34),cam)
  O('sombra-ala',.57*(1-lim(Math.abs(p.alaD)/22)))
  A('primarias',rot(p.alaDa,654,665));A('secundarias',rot(p.alaDa*.5,676,626))
  // Ojo
  // Giro de cabeza: lo que está más cerca se desplaza más
  const gx=-p.giro,gy=-p.nod
  A('antifaz',tr(5*gx,3*gy));A('pico',tr(9*gx,6*gy)+esc(1+.075*p.giro,1,504,386))
  A('ojo',tr(8*gx,5*gy)+esc(p.eye*(1-.035*p.giro),p.eye,587,353))
  A('iris',tr(p.px*.75,p.py*.65));A('pupila',tr(p.px*.35,p.py*.35)+esc(p.pup,p.pup,580,345))
  const f=p.feliz,l=Math.max(p.lid,p.cerr),q=Math.max(p.low,f),n=x=>x.toFixed(1)
  const la=p.lidA*(1-lim((l-.5)/.4)),ta=248+112*l,ti=ta-la*22,td=ta+la*52,ba=440-72*q,bc=ba-92*q
  el.parpados.setAttribute('d',`M500 ${n(ti)}Q587 ${n(ta+30*l-(p.lidA?16:0))} 676 ${n(td)}L676 ${n(ba)}Q587 ${n(bc)} 500 ${n(ba)}Z`)
  const cerr=Math.max(lim((l-.75)/.2),lim((f-.6)/.3)),cur=f>.3?1:0
  O('globo',1-lim((cerr-.5)*2));O('ojo-cerrado',cerr)
  el['ojo-cerrado'].setAttribute('d',cur?'M531 374Q587 278 645 370':'M532 352Q587 402 645 350')
  // Ceja triste: baja a su lugar mientras aparece
  O('ceja',p.ceja*1.6);A('ceja',tr(0,-16*(1-lim(p.ceja))+10*lim((l-.6)/.3)))
  // Pico
  const o=p.beak,g=20*o*Math.PI/180
  A('pico-inferior',rot(-20*o,504,386));A('pico-superior',rot(7*o,497,378));O('sonrisa',1-o*4);curvarBoca(p.boca);O('labio',o*4)
  const punto=(x,y)=>{const a=x-504,b=y-386;return n(504+a*Math.cos(g)+b*Math.sin(g))+' '+n(386-a*Math.sin(g)+b*Math.cos(g))}
  O('interior-pico',o*8)
  // Solo la lengua: nace en la comisura, se apoya en la mandíbula y levanta apenas la punta
  const le=lim((o-.12)/.6),al=30*le
  el.lengua.setAttribute('d',`M${punto(500,392)}L${punto(486,376-al*.5)}C${punto(440,364-al*1.05)} ${punto(385,352-al*1.15)} ${punto(345,346-al*.75)}C${punto(322,343-al*.45)} ${punto(318,360-al*.1)} ${punto(340,368)}C${punto(390,384)} ${punto(450,392)} ${punto(500,392)}Z`)
  O('lengua',(o-.12)*8)
  // Sombra y efectos
  const s=lim(1+p.y/560,.35,1)
  A('sombra-piso',tr(X+30,0)+esc(s*(1-p.sq*.8),s,575,1150));O('sombra-piso',.16*s*(1-lim((Math.abs(X)-120)/420)))
  A('libro',esc(p.libro,p.libro,400,790));O('libro',p.libro)
  const h=p.hoja;el['hoja-libro'].setAttribute('d',`M400 706Q${n(400+90*Math.cos(Math.PI*h))} ${n(690-46*Math.sin(Math.PI*h))} ${n(400+132*Math.cos(Math.PI*h))} ${n(694-46*Math.sin(Math.PI*h))}L400 722Z`);O('hoja-libro',h>0&&h<1?1:0)
  const lg=p.lagrima;const ang=(p.head+p.tilt)*Math.PI/180;A('lagrima',tr(-22*lim(lg*2)+p.hx+p.curva+60*Math.sin(ang),p.agacha+p.hy-p.cuello+K(lg,[0,0],[.35,34],[1,560,'in']))+esc(1.4*lim(lg*5),1.4*lim(lg*5),560,420));O('lagrima',lg>0&&lg<.98?1:0)
  for(let i=0;i<3;i++){const z=(p.zzz+i/3)%1;A('z'+i,tr(330-90*z+26*Math.sin(z*9),150-330*z)+`scale(${(.45+z*.8).toFixed(3)})`);O('z'+i,p.zzz>0?Math.min(z*5,(1-z)*3):0)}
  // Plumita que queda flotando después del despegue
  const pl=p.pluma,hm=Math.sin(pl*11)
  A('pluma-suelta',tr(690+130*hm*(1-pl*.35),640+470*pl-34*Math.abs(hm))+`rotate(${(78+48*Math.cos(pl*11)).toFixed(1)}) scale(1.55)`);O('pluma-suelta',pl>0&&pl<1?Math.min(pl*14,(1-pl)*6):0)
  const e=p.estrellas||suelto,T=e*2.6
  for(let i=0;i<26;i++){
   if(e<=0||e>=1){O('estrella'+i,0);continue}
   // Azar fijo por pieza, para que el mismo instante dé siempre el mismo dibujo
   const z=k=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v)}
   const lado=i%2?1:-1,q=Math.max(0,T-.05*z(5)),freno=2.9,ido=(1-Math.exp(-freno*q))/freno
   // Las piezas que pasan por delante salen abiertas, para no taparle la cara
   const frente=i>15,vx=lado*(frente?820+640*z(1):90+1330*z(1)),vy=-(700+1850*z(2)),cae=330+170*z(3)
   const xx=575+lado*(frente?250:90)+vx*ido+Math.sin(q*(4+3*z(4))+6*z(6))*32*Math.min(1,q)
   const yy=430+vy*ido+cae*(q-ido)
   const giro=z(7)*360+lado*(140+260*z(8))*q,cara=Math.cos(q*(5+6*z(9))+z(4)*6),tam=(1.05+.65*z(6))*Math.min(1,q*9)
   A('estrella'+i,tr(xx,yy)+`rotate(${giro.toFixed(1)}) scale(${(tam*(.25+.75*Math.abs(cara))).toFixed(3)} ${tam.toFixed(3)})`);O('estrella'+i,Math.min(1,(1-e)*4))
  }
 }
 pintar()
 return{poner,variar,ir,avanzar,pintar,el,set ancho(v){ancho=v},get nombre(){return nombre},get tiempo(){return t}}
}
export { crear, G as gestos }
