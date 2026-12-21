// The solution, its sections and the full editor use the same expressions.
window.BankDrawing=(viewer,display)=>{
 const $=id=>document.getElementById(id);
 const plane=PlaneDrawing($('bk-cut'),v=>cut(v));
 const plot=$('bk-plot'),flat=$('bk-cut'),nav=$('bk-views'),controls=$('bk-controls');
 const axis=$('bk-x'),middle=$('bk-y');
 const num=n=>Math.abs(n)<1e-9?'0':Number(n.toFixed(3)).toLocaleString('ru',{maximumFractionDigits:3});
 const valid=pairs=>pairs.filter(([l,h])=>Number.isFinite(l+h)&&l<=h+1e-9);
 let region,source,original,active,sol,solid,mode,vars,main,section;
 function cut(value){
  if(!sol)return;
  const a=sol.parts[0].lo,b=sol.parts.at(-1).hi;
  if(Number.isFinite(value))axis.value=1000*(value-a)/(b-a);
  const t=a+(b-a)*axis.value/1000;
  const part=sol.parts.find(p=>p.lo<=t+1e-10&&p.hi>=t-1e-10);
  let slices=part?valid(sol.slice(t)):[];
  if(part&&!slices.length&&!solid)slices=valid(part.bands.map(b=>[b.lo(t),b.hi(t)]));
  axis.previousElementSibling.textContent=vars[0]+' = '+num(t);
  const lo=slices[0]?.[0]??0,hi=slices.at(-1)?.[1]??0;
  const s=lo+(hi-lo)*middle.value/1000;
  const lines=solid?(slices.length?valid(sol.line(t,s)):[]):slices;
  middle.previousElementSibling.textContent=vars[1]+' = '+num(s);
  middle.disabled=lo===hi;
  const cut={solution:sol,t,s,mode,part,slices,lines};
  if(solid){section.cut=cut;viewer.draw()}else plane.update(cut);
  $('bk-bounds').textContent=lines.length?lines.map(([l,h])=>num(l)+' ≤ '+vars.at(-1)+' ≤ '+num(h)).join('  ∪  '):'Сечение не пересекает область';
 }
 axis.oninput=middle.oninput=()=>cut();
 function choose(k){
  for(const b of nav.children)b.setAttribute('aria-pressed',String(b.dataset.bkplot===k));
  controls.hidden=true;flat.hidden=true;plot.hidden=false;
  if(k==='full'){
   active=original;display(main);return
  }
  if(!sol){
   const params=main.params,extent=main.extent;
   const config={source,mode,params,extent};
   const model=(solid?SolidSections:PlaneSections).solve(config);
   if(!model.parts.length||model.clipped)throw Error();
   if(solid){
    const geo=SolidSections.planarFaces(config)||LabMath.geometry(region,{params,extent,dim:3,resolution:43});
    section={...GraphEditor.make([source],extent),params,dim:3,mesh:false,opacity:.25,fitPoints:geo.vertices||geo.faces.map(f=>f[0]),drawings:[{color:'#0e8375',geo}]};
   }
   sol=model;
  }
  active={...original,expressions:[source],options:{...original.options,slicing:true,mode}};
  plot.hidden=!solid;flat.hidden=solid;controls.hidden=false;
  middle.parentElement.hidden=!solid;
  if(solid)display(section);
  cut()
 }
 function pick(k){
  try{choose(k)}catch{
   choose('full');nav.hidden=true;
   $('bk-note').textContent='Для сечений проверьте границы и масштаб в редакторе.'
  }
 }
 nav.onclick=e=>{if(e.target.dataset.bkplot)pick(e.target.dataset.bkplot)};
 function bind(data,state){
  active=original=data;main=state;section=sol=null;nav.hidden=true;
  middle.value=425;axis.value=480;
  pick('full');
  const regionSource=data.expressions.find(v=>LabMath.compile(v).type==='region');
  if(!regionSource||(!data.options?.slicing&&!data.options?.mode))return;
  source=regionSource;region=LabMath.compile(source);solid=region.usesZ;
  mode=data.options?.mode||(solid?'xyz':'xy');
  vars=({polar:'φr',radial:'rφ',sph:'φθρ',cyl:'φrz'})[mode]||mode;
  if(vars.length!==(solid?3:2))return;
  nav.innerHTML='<button data-bkplot="full">Чертёж</button><button data-bkplot="cut">'+(!solid&&state.dim===3?'Проекция и сечения':'Сечения')+'</button>';
  nav.hidden=false;
  pick(data.options.slicing&&data.expressions.length===1?'cut':'full');
 }
 return {bind,selected:()=>active}
};
