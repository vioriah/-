// A short-lived, same-origin worker. No image or transcript leaves this browser.
'use strict';
importScripts('tesseract-core-lstm.js');
const tick=(progress,status)=>self.postMessage({progress,status});
const bound=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
async function asset(path){
 const response=await fetch(new URL(path,self.location.href));
 if(!response.ok)throw Error('Модуль распознавания ещё не загружен. Проверьте соединение и повторите попытку.');
 const data=new Uint8Array(await response.arrayBuffer());
 // Some static hosts unpack .gz; others serve these bytes unchanged.
 if(data[0]!==31||data[1]!==139)return data;
 if(!self.DecompressionStream)throw Error('Обновите браузер, чтобы открыть языковые модели.');
 const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'));
 return new Uint8Array(await new Response(stream).arrayBuffer());
}
function prepare({w,h,rgba}){
 const src=new Uint8Array(rgba),gray=new Uint8Array(w*h),hist=new Uint32Array(256);
 for(let i=0;i<gray.length;i++){
  const k=i*4,g=(77*src[k]+150*src[k+1]+29*src[k+2])>>8;
  gray[i]=g;hist[g]++;
 }
 function percentile(f){
  let n=gray.length*f;
  for(let i=0;i<256;i++)if((n-=hist[i])<=0)return i;
  return 255
 }
 const reverse=percentile(.5)<105,lo=percentile(.002),hi=percentile(.998);
 if(hi-lo<10)throw Error('На фото почти не видно текста. Добавьте света и снимите задачу крупнее.');
 const scale=255/(hi-lo);
 for(let i=0;i<gray.length;i++)gray[i]=bound(((reverse?hi-gray[i]:gray[i]-lo)*scale+.5)|0,0,255);
 // Suppress gradients from desk lighting, while retaining thin math operators.
 if(percentile(reverse?.2:.8)-percentile(reverse?.1:.6)>12){
  const stride=w+1,sums=new Uint32Array(stride*(h+1)),r=bound(Math.round(w/24),24,96);
  for(let y=0;y<h;y++){
   let sum=0;
   for(let x=0;x<w;x++){
    sum+=gray[y*w+x];sums[(y+1)*stride+x+1]=sums[y*stride+x+1]+sum;
   }
  }
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const l=Math.max(0,x-r),t=Math.max(0,y-r),b=Math.min(h,y+r),a=Math.min(w,x+r);
   const avg=(sums[b*stride+a]-sums[t*stride+a]-sums[b*stride+l]+sums[t*stride+l])/((b-t)*(a-l));
   const i=y*w+x;
   gray[i]=bound(255+(gray[i]-avg-5)*1.55,0,255);
  }
 }
 return {w,h,gray};
}
function pgm({gray,w,h}){
 const header=new TextEncoder().encode('P5\n'+w+' '+h+'\n255\n');
 const out=new Uint8Array(header.length+gray.length);out.set(header);out.set(gray,header.length);
 return out;
}
// Measure the ink in horizontal bands. A printed ≤ frequently comes back as
// an equals sign even though the two diagonals remain clear in the photo.
function ink({w,h,gray},{x0,y0,x1,y1}){
 const a=Math.max(0,x0),b=Math.min(x1,w),rows=[];
 for(let y=Math.max(0,y0);y<Math.min(y1,h);y++){
  let sum=0,n=0;
  for(let x=a;x<b;x++)if(gray[y*w+x]<145){sum+=x-a;n++}
  rows.push({fill:n/(b-a),centre:n?sum/n/(b-a):0.5})
 }
 while(rows.length&&!rows[0].fill)rows.shift();
 while(rows.length&&!rows.at(-1).fill)rows.pop();
 return rows;
}
function comparison(image,s){
 const b=s.bbox,dx=.25*(b.y1-b.y0);
 const parts=pieces(image,{...b,x0:b.x0-dx,x1:b.x1+dx});
 const box=parts.find(p=>p.x0<(b.x0+b.x1)/2&&p.x1>(b.x0+b.x1)/2);
 const rows=ink(image,box||b),n=rows.length;
 if(n<8)return s.text;
 const band=(a,b)=>rows.slice(Math.floor(a*n),Math.ceil(b*n));
 const center=(a,b)=>{
  const seg=band(a,b);return seg.reduce((t,r)=>t+r.centre,0)/seg.length;
 };
 const high=center(0,.15),mid=center(.28,.46),low=center(.58,.72);
 if(band(.76,1).some(r=>r.fill>.65)&&!band(0,.22).some(r=>r.fill>.68)){
  if(high-mid>.22&&low-mid>.18)return '<=';
  if(mid-high>.22&&mid-low>.18)return '>=';
 }
 return s.text;
}
// Tesseract may fragment one typeset row into two lines around a raised digit.
// Join only disjoint horizontal fragments sharing the same baseline.
function joinRows(lines){
 const rows=[];
 for(const line of lines.sort((a,b)=>a.baseline.y0-b.baseline.y0)){
  const prior=rows.at(-1);
  if(prior&&Math.abs(line.baseline.y0-prior.baseline.y0)<.22*Math.min(line.rowAttributes.rowHeight,prior.rowAttributes.rowHeight)&&
     (line.bbox.x1<=prior.bbox.x0||prior.bbox.x1<=line.bbox.x0)){
   prior.words.push(...line.words);prior.words.sort((a,b)=>a.bbox.x0-b.bbox.x0);
   prior.text=prior.words.map(w=>w.text).join(' ');
   prior.bbox.x0=Math.min(prior.bbox.x0,line.bbox.x0);prior.bbox.x1=Math.max(prior.bbox.x1,line.bbox.x1);
   prior.baseline.x0=prior.bbox.x0;prior.baseline.x1=prior.bbox.x1;
  }else rows.push(line);
 }
 return rows;
}
// Separate touching OCR boxes at empty pixel columns. Unlike the word
// boundaries, these preserve a small exponent next to the preceding letter.
function pieces({w,h,gray},{x0,x1,y0,y1}){
 const parts=[];
 let current;
 for(let x=Math.max(0,Math.floor(x0));x<Math.min(x1,w);x++){
  let lo=h,hi=-1;
  for(let y=Math.max(0,Math.floor(y0));y<Math.min(y1,h);y++)if(gray[y*w+x]<145){
   lo=Math.min(lo,y);hi=y;
  }
  if(hi<0){current=null;continue}
  if(!current){current={x0:x,y0:lo,x1:x+1,y1:hi+1};parts.push(current)}
  current.y0=Math.min(current.y0,lo);current.y1=Math.max(current.y1,hi+1);current.x1=x+1;
 }
 return parts.filter(b=>b.y1-b.y0>2&&b.x1-b.x0>1);
}
function looksSquared(image,b){
 const rows=ink(image,b);
 return rows.length>=6&&rows.slice(-Math.ceil(rows.length*.24)).some(r=>r.fill>.72)&&
        rows.slice(Math.floor(rows.length*.3),Math.ceil(rows.length*.48)).some(r=>r.centre>.59);
}
function plus(image,box){
 const rows=ink(image,box),n=rows.length;
 if(n<7)return false;
 const sample=r=>rows[Math.floor(n*r)];
 return rows.slice(Math.floor(n*.35),Math.ceil(n*.65)).some(r=>r.fill>.74)&&
  [.16,.84].every(k=>sample(k).fill>.02&&sample(k).fill<.38&&Math.abs(sample(k).centre-.5)<.18)
}
function recoverMath(image,s,prev,unit){
 let {x0,x1,y0,y1}=s.bbox;
 if(prev&&/^(?:\^\d|[xyzху])$/.test(prev.text)&&/^[хуxyz]$/i.test(s.text)&&
    x0-prev.bbox.x1>unit*.49&&x0-prev.bbox.x1<unit*1.5){
  const b={x0:prev.bbox.x1,x1:x0,y0:Math.min(y0,prev.bbox.y0),y1};
  const marks=pieces(image,{...b,x1:x0+.26*unit});
  if(marks.length&&plus(image,marks[0]))prev.text+='+';
 }
 if(/^[сcхxуy]$/i.test(s.text)&&x1-x0>unit*.73){
  const p=pieces(image,s.bbox);
  const opening=p.length>1&&(p[0].y1-p[0].y0)>(p[0].x1-p[0].x0)*2.8;
  if(opening&&/^[сc]$/i.test(s.text)&&p[1].x1-p[1].x0>.35*unit)s.text='(x';
  if(p.length>=2&&/^[xyу]|^\(x/i.test(s.text)){
   const last=p.at(-1),body=p.at(-2);
   if(last.y1<body.y1-unit*.19&&last.y0<body.y0&&looksSquared(image,last))s.text+='^2';
  }
 }
 if(/^[еe]$/.test(s.text)&&prev?.text==='(x'&&y1<prev.bbox.y1-.2*unit&&looksSquared(image,s.bbox))s.text='^2';
}

// A small 0 may be merged with a large integral's bounding box. Recover it
// only from a closed, hollow ellipse below the integrand, never by default.
function lowerZero(image,b){
 const H=b.y1-b.y0;
 const scan={x0:b.x0+.46*(b.x1-b.x0),x1:b.x1+.4*H,y0:b.y1-.25*H,y1:b.y1+.42*H};
 const {w,gray}=image;
 for(const item of pieces(image,scan)){
  const a=item.x1-item.x0,h=item.y1-item.y0;
  if(h<H*.12||h>H*.43||a/h<.42||a/h>.94)continue;
  const column=Math.floor(item.x0+a*.5);
  let upper=false,lower=false,bridged=false;
  for(let j=0;j<h;j++)if(gray[(item.y0+j)*w+column]<145){
   if(j<h*.27)upper=true;
   else if(j>h*.73)lower=true;
   else bridged=true;
  }
  if(!upper||!lower||bridged)continue;
  let good=true;
  for(let y=item.y0+Math.ceil(h*.24);y<item.y1-h*.24;y++){
   let l=false,r=false;
   for(let x=item.x0;x<item.x1;x++)if(gray[y*w+x]<145){
    if(x<column)l=true;
    if(x>column)r=true;
   }
   if(!l||!r)good=false;
  }
  if(good)return true;
 }
 return false;
}
function piGlyph(image,b){
 const rows=ink(image,b),m=rows.length;
 if(m<7||b.x1-b.x0<m*.72)return false;
 return rows.slice(0,Math.ceil(.25*m)).some(r=>r.fill>.68)&&
   rows.slice(Math.floor(.3*m),Math.ceil(.75*m)).every(r=>r.fill<.65&&r.centre>.24&&r.centre<.76);
}

// A scan of a printed formula often gives a separate line of detached
// exponents. Use the local baseline and actual position, never word order:
// the third digit may be over the fourth variable, for example.
function rejoinPowers(lines,image){
 for(const [i,row] of lines.entries()){
  const unit=Math.max(8,row.rowAttributes.rowHeight-row.rowAttributes.descenders);
  const bases=[];
  for(const word of row.words){
   if(!/^[xyzху)\d+\-(*=.,'"‘’°?^]+$/i.test(word.text))continue;
   for(const [index,symbol] of word.symbols.entries()){
    if(!/^[xyzху)]$/i.test(symbol.text))continue;
    const next=word.symbols[index+1];
    if(next&&!/^['"‘’°?]$/.test(next.text))continue;
    const b=symbol.bbox;
    if(b.y1-b.y0<.48*unit)continue;
    const base=row.baseline;
    const y=base.y0+(base.y1-base.y0)*(b.x1-base.x0)/Math.max(1,base.x1-base.x0);
    bases.push({symbol,next,y,x:b.x1});
   }
  }
  if(!bases.length)continue;
  for(const other of lines.slice(Math.max(0,i-3),i)){
   if(other.skip)continue;
   for(const word of other.words){
    if(word.skip)continue;
    const b=word.bbox;
    const numeric=/^\d$/.test(word.text);
    if(!numeric&&!(/^[й?'’°"]$/i.test(word.text)&&looksSquared(image,b)))continue;
    if(b.y1-b.y0<.28*unit||b.y1-b.y0>.84*unit||b.x1-b.x0>.81*unit)continue;
    const base=bases.find(e=>!e.used&&b.x0>=e.x-.1*unit&&b.x0<=e.x+.36*unit&&
      b.y1<e.y-.31*unit&&b.y1>e.y-1.06*unit&&b.y0<e.symbol.bbox.y0-.1*unit);
    if(!base)continue;
    base.symbol.text+='^'+(numeric?word.text:'2');
    if(base.next)base.next.text='';
    base.used=word.skip=true;
   }
   if(other.words.some(w=>w.skip)&&other.words.every(w=>w.skip||w.text==='|'&&w.bbox.x1>=image.w-2))other.skip=true;
  }
 }
}

function symbols(word){return word.symbols.map(s=>s.text).join('')}
function restoreBounds(lines,image){
 for(const [index,line] of lines.entries()){
  if(line.skip||!/[dаaЧ][хуxyztr]|интеграл|вычисли/i.test(line.text))continue;
  const unit=Math.max(8,line.rowAttributes.rowHeight-line.rowAttributes.descenders);
  // A single recognition box may contain both the integral and dx.
  line.words=line.words.flatMap(word=>{
   const [first,...rest]=word.symbols;
   if(!/^[|I∫Jl\[]([aаd][xyzху])$/i.test(word.text)||!first||!rest.length||first.bbox.y1-first.bbox.y0<unit*1.25)return [word];
   return [{...first,symbols:[first]},{...word,text:word.text.slice(1),symbols:rest,bbox:{...word.bbox,x0:rest[0].bbox.x0}}];
  });
  for(const word of line.words){
   const uncertain=/^(?:I\)|\/)$/.test(word.text);
   if(!uncertain&&!/^[|I∫fJl[\]]{1,3}$/.test(word.text))continue;
   const {x0,x1,y0,y1}=word.bbox,H=y1-y0;
   if(H<unit*1.25)continue;
   const limits={};
   for(const other of lines.slice(Math.max(0,index-3),index+4)){
    if(line===other||other.skip)continue;
    // Several nested integral signs can have all upper or lower limits
    // returned in a single line. Match each word to its integral by centre.
    for(const w of other.words){
     if(w.skip||w.confidence<60&&other.words.length>1)continue;
     const b=w.bbox;
     const text=symbols(w).replace(/^[оОoO]$/,'0').replace(/^[пП]$/,'π').replace('−','-').toLowerCase().replace('а','a').replace('х','x').replace('у','y');
     if(!/^-?(?:\d+|\d*[πаabхуxyz](?:\^\d+)?)$/.test(text)||b.y1-b.y0>H*.61)continue;
     const x=.5*(b.x0+b.x1),y=.5*(b.y0+b.y1);
     if(x<x0-H*.18||x>x1+H*.8)continue;
     const position=Math.abs(y-y0)<H*.45?'top':Math.abs(y-y1)<H*.45?'bottom':'';
     if(!position)continue;
     // Avoid reading the numerator of a fraction as the whole limit.
     if(position==='bottom'&&b.y1<image.h-1){
      const rows=ink(image,{x0:b.x0-2,x1:b.x1+2,y0:b.y1+1,y1:b.y1+.16*H});
      if(rows.some(r=>r.fill>.8))continue;
     }
     const distance=Math.abs(x-(x1+x0)/2);
     if(!limits[position]||distance<limits[position].distance)limits[position]={text,w,distance};
    }
   }
   let {top,bottom}=limits;
   if(!top){
    const over=line.words.find(w=>/^[‘’'пπ]$/.test(w.text)&&w.bbox.x0>=x1-H*.15&&w.bbox.x1<x1+H*.74&&Math.abs(w.bbox.y1-y0)<H*.23);
    if(over&&piGlyph(image,over.bbox))top={text:'π',w:over};
   }
   if(top&&!bottom&&lowerZero(image,word.bbox))bottom={text:'0'};
   if(uncertain&&(!top||!bottom))continue;
   word.integral='∫';
   if(top&&bottom){
    const fmt=s=>/^-?(?:\d+|[πabxyz])$/.test(s)?s:'{'+s+'}';
    word.integral+='_'+fmt(bottom.text)+'^'+fmt(top.text);
    top.w.skip=true;
    if(bottom.w)bottom.w.skip=true;
   }
  }
 }
}

function render(data,image){
 const lines=joinRows(data.blocks.flatMap(block=>block.paragraphs.flatMap(p=>p.lines)));
 for(const line of lines){
  const {rowHeight,descenders}=line.rowAttributes;
  const unit=Math.max(8,rowHeight-descenders);
  const baseline=x=>line.baseline.y0+(x-line.baseline.x0)*(line.baseline.y1-line.baseline.y0)/Math.max(1,line.baseline.x1-line.baseline.x0);
  let prev;
  for(const word of line.words){
   for(const sym of word.symbols){
    const {x0,y0,x1,y1}=sym.bbox;
    const tall=y1-y0,wide=x1-x0;
    recoverMath(image,sym,prev,unit);
    if(/^[=<>≤≥ж]$/.test(sym.text))sym.text=comparison(image,sym);
    if(sym.text==='7'&&tall<unit*.9){
     const rows=ink(image,sym.bbox);
     if(rows.slice(-Math.ceil(tall*.24)).some(r=>r.fill>.72))sym.text='z';
    }
    if(prev&&/[хуxyzабa-z()0-9]/i.test(prev.text)&&x0-prev.bbox.x1<unit*.3&&tall<unit*.79&&
       y1<baseline(x0)-unit*.22&&y0<baseline(x0)-unit*.55){
     if(/^[0-9]$/.test(sym.text))sym.text='^'+sym.text;
     else if(/^[?²‘’”°"]$/.test(sym.text)&&wide>.14*unit){
      const rows=ink(image,sym.bbox);
      if(rows.slice(-Math.ceil(tall*.25)).some(r=>r.fill>.64))sym.text='^2';
     }
    }
    prev=sym;
   }
  }
 }
 rejoinPowers(lines,image);
 restoreBounds(lines,image);
 const numbered=lines.findIndex(line=>/^\d{2,4}[.*%,]/.test(line.text.trim()));
 return lines.filter((line,i)=>!line.skip&&!(i===0&&numbered===1&&line.bbox.y0===0&&line.confidence<45&&line.words.length>4))
  .map(line=>line.words.filter(w=>!w.skip).map(w=>w.integral||symbols(w)).join(' ')).filter(Boolean).join('\n');
}
async function read(pixels){
 tick(.05,'Подготовка снимка');
 const image=prepare(pixels);
 let count=0;
 tick(.1,'Загрузка распознавания и словарей');
 const [wasmBinary,rus,eng]=await Promise.all(['tesseract-core-lstm.wasm.gz','rus.traineddata.gz','eng.traineddata.gz'].map(async path=>{
  const bytes=await asset(path);tick(.1+(++count)*.09,'Загрузка распознавания и словарей');return bytes;
 }));
 let floor=.44;
 const core=await TesseractCore({wasmBinary,TesseractProgress(p){
  const next=.5+bound((p-30)/70,0,1)*.46;
  if(next>floor+.012){floor=next;tick(next,'Распознавание текста и формул')}
 }});
 core.FS.writeFile('/rus.traineddata',rus);core.FS.writeFile('/eng.traineddata',eng);
 const api=new core.TessBaseAPI();
 if(api.Init(null,'rus+eng',1))throw Error('Не удалось открыть языковые модели.');
 api.SetVariable('user_defined_dpi','250');
 api.SetVariable('tessedit_pageseg_mode','6');
 core.FS.writeFile('/input',pgm(image));
 if(api.SetImageFile(1,0))throw Error('Не удалось открыть фото. Попробуйте сохранить снимок как PNG.');
 tick(.49,'Распознавание текста и формул');
 api.Recognize(null);
 const data=JSON.parse(api.GetJSONText());
 let text=render(data,image);
 // Short textbook crops can split a numbered formula into several tiny
 // lines. Try sparse layout once, retaining a complete alternative only
 // when it restores the printed number or a missing f(x, y).
 const number=s=>s.match(/^\s*(\d{3,4})[.,*%]\s/m)?.[1];
 const hasFunction=s=>/f\(x,\s*[yу]\)/.test(s);
 if(image.h<530&&text.split('\n').length>=2&&/[∫|]/.test(text)&&
    (!number(text)||(!hasFunction(text)&&/[|∫].*[|∫]/.test(text)))){
  api.SetVariable('tessedit_pageseg_mode','11');
  if(!api.SetImageFile(1,0)){
   api.Recognize(null);
   const alternative=render(JSON.parse(api.GetJSONText()),image);
   const old=number(text),alt=number(alternative);
   if(alt&&(!old||old===alt&&!hasFunction(text)&&hasFunction(alternative))&&
      /[dаa][xyzху]/.test(alternative)&&alternative.includes('∫')&&
      alternative.split('∫_').length>=text.split('∫_').length)text=alternative;
  }
 }
 api.End();
 tick(.98,'Проверка степеней и знаков');
 return text;
}
self.onmessage=async event=>{
 try{self.postMessage({text:await read(event.data)})}
 catch(e){self.postMessage({error:/[а-яё]/i.test(e?.message||'')?e.message:'Не удалось прочитать фото. Проверьте соединение, попробуйте другой снимок или введите условие вручную.'})}
};
