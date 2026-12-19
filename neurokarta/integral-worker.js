// Keep repeated quadrature off the main thread while the user moves a slice.
self.window=self;
importScripts('math-engine.js','plane-sections.js','solid-sections.js','quadrature.js');
self.onmessage=({data})=>{
 const {is3,config,density}=data;
 try{
  const engine=is3?SolidSections:PlaneSections;
  const sol=engine.solve(config);
  const result=(is3?SolidSections:Quadrature).integrate(sol,{...config,source:density});
  // Supply an exact answer from a second representation only when the
  // independently integrated values agree and the limits have no numeric gaps.
  if(!is3&&['xy','yx'].includes(config.mode)&&!result.exactTex&&!result.warning&&!sol.approximate&&config.source.length<180&&/\^2|²/.test(config.source)){
   try{
    const polar=engine.solve({...config,mode:'polar'});
    if(!polar.approximate&&!polar.clipped&&polar.parts.length&&polar.parts.length<9){
     const other=Quadrature.integrate(polar,{...config,mode:'polar',source:density});
     if(!other.warning&&other.exactTex&&Math.abs(other.value-result.value)<1e-9*Math.max(1,Math.abs(result.value))){
      result.exactTex=other.exactTex;result.viaPolar=true
     }
    }
   }catch{}
  }
  self.postMessage(result)
 }catch(e){self.postMessage({value:NaN,warning:e.message})}
};
