// The projection uses the very same parameters as the 3D model.
// For parametric paths without a simpler implicit equation we project the
// sampled curve itself onto Oxy. Vector arrows are kept in the spatial view.
window.LessonFigure=(()=>{
 const plane={
  D2120:'x>=0;y>=0;x^2+y^2<=1',D2200:'0<=y<=a;(a-y)/3<=x<=2*(a-y)/3',
  D2217:'x^2/4+y^2<=1',D2218:'y^2<=a*x;x<=a',D2219:'x^2+y^2<=2a*x',
  D2250:'x^2+y^2<=3*R^2/4',D2254:'x^2+y^2<=R^2',D2263:'x^2+y^2<=a*x',
  D2265:'0<=x<=a;0<=y<=b',D2266:'x>=0;y>=0;x/a+y/b<=1;x^2+y^2<=c^2',
  D2348:'x^2/a^2+y^2/b^2<=(b/c)^2',D2390:'x^2+y^2<=a^2',D2391:'x^2+y^2<=R^2',D2392:'x^2+y^2<=R^2',
  D2393:'x^2+y^2<=a^2',D2394:'x^2+y^2=R^2',D2395:'x^2+y^2<=R^2',
  D2349:'x>=0;y>=0;x+y<=a',D2350:'x^2/a^2+y^2/b^2<=1',D2351:'x^2+y^2<=a^2',
  D2356:'x^2+y^2+(x+y)^2<=a^2',D2357:'x^2+y^2<=1',D2366:'x>=0;y>=0;x+y<=a',
  D2379:'x^2/a^2+y^2/b^2<=1',D2380:'x^2+y^2<=1',
  'B2·2.1':'x^2+y^2<=2x','B2·2.2':'0<=y<=1;0<=x<=2sqrt(y)',
  'B2·3.1':'x^2+y^2<=16','B2·3.2':'x^2+y^2<=2',
  'B2·4.1':'x>=0;y>=0;x/4+y/3<=1','B2·4.2':'0<=x<=2;0<=y<=2x',
  'B3·1.1':'0<=y<=2-x^2','B3·1.2':'y^2<=2x;x<=1',
  'B3·2.1':'x^2+y^2<=4','B3·2.2':'x^2+y^2<=4',
  'B3·3.1':'x^2+y^2<=9','B3·3.2':'x^2+y^2<=9',
  'B3·4.1':'x^2+y^2<=4','B3·4.2':'x^2+y^2<=4',
  M2331:'x>=0;y>=0;x+y<=4',M2340:'x^2+y^2<=a^2',M2345:'x^2/a^2+y^2/b^2<=1',
  M2363:'x^2+y^2<=a^2',M2367:'x^2+y^2<=3a^2',M2369:'x^2+y^2<=a^2/3',
  M2370:'x^2+y^2<=a^2/2',M2372:'x>=0;y>=0;x+y<=a',
  M2412:'x^2+y^2<=a^2',M2414:'x^2/a^2+y^2/b^2<=1',M2415:'x^2+y^2<=1',
  M2416:'x^2+y^2<=a^2',M2417:'y=x;0<=x<=1',M2418:'x>=0;y>=0;x+y<=a',M2419:'x^2+y^2<=a^2'
 };
 function build(t){
  if(!t.expressions?.length)return null;
  const scene=GraphEditor.make(t.expressions,t.range||3);
  scene.dim=GraphEditor.get3d(scene)?3:2;
  scene.drawings=scene.rows.map(row=>({color:row.color,geo:LabMath.geometry(LabMath.compile(row.value),scene)}));
  return scene
 }
 function projected(t,model){
  if(model?.dim!==3)return null;
  const expr=t.projection||plane[t.id]||window.TaskSolutions?.records[t.id]?.projection;
  const state=expr?build({expressions:[expr].flat(),range:model.extent}):
   {...model,dim:2,mesh:false,opacity:.7,drawings:model.drawings.map(({geo,color})=>({color,geo:{...geo,arrows:geo.arrows.filter(([a])=>Math.abs(a[2])<1e-8)}}))};
  const pts=[];
  for(const {geo} of state.drawings){
   for(const [a,b] of geo.arrows)pts.push(a,b);
   if(geo.flat.length)pts.push(...geo.flat.slice(0,50000));
   for(const face of geo.faces)pts.push(face[0]);
   for(const line of geo.lines)pts.push(...line);
   for(const pt of geo.points)pts.push(pt);
  }
  if(!pts.length)return null;
  state.fitPoints=pts;
  return state
 }
 function mount(host,model,title){
  const figure=document.createElement('figure'),caption=document.createElement('figcaption'),canvas=document.createElement('canvas');
  caption.textContent=title;canvas.setAttribute('aria-label',title);
  figure.className='sl-figure';figure.append(caption,canvas);host.append(figure);
  PlotView(canvas,()=>model,()=>{}).draw()
 }
 function pair(host,t,scene){
  host.replaceChildren();
  if(!scene)return;
  const proj=projected(t,scene);
  if(proj)mount(host,proj,'Проекция на Oxy');
  mount(host,scene,scene.dim===3?'В пространстве':'На плоскости')
 }
 // Independent subproblems must not be drawn as overlapping constraints.
 function single(t,i=0){
  if(t.variants?.length)return {...t,...t.variants[i]};
  if(t.id==='D2348')return {...t,expressions:[t.expressions[i]],projection:i?'x^2+y^2<=a^2':plane.D2348};
  if(!['D2152','D2135','D2220'].includes(t.id))return t;
  const projection=TaskSolutions.records[t.id].projection?.[i];
  const range=({D2135:[1.35,1.25,1.2,1.25,3.4],D2152:[3.5,1.9,3.4]})[t.id]?.[i]||t.range;
  return {...t,projection,range,expressions:[t.expressions[i]]}
 }
 function variants(host,t,paint,initial=0){
  const group=document.createElement('div');
  function show(i){
   [...group.children].forEach((b,n)=>b.setAttribute('aria-pressed',String(i===n)));
   paint(single(t,i),i)
  }
  if(single(t)!==t){
   group.className='sl-variants';
   (t.variants||t.expressions).forEach((_,i)=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=t.variants?.[i]?.label||(t.id==='D2348'?['Конус из условия','Конус из ответа'][i]:'Пункт '+'абвгдежзикл'[i]);b.onclick=()=>show(i);
    group.append(b)
   });
   host.append(group)
  }
  show(initial)
 }
 return {plane,build,projected,mount,pair,variants,single}
})();
