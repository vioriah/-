// Local OCR. Images are decoded in this tab and sent only to its own worker.
(()=>{
 'use strict';
 const base=new URL('ocr/reader.js?v=9',document.currentScript?.src||document.baseURI);
 const superscripts='⁰¹²³⁴⁵⁶⁷⁸⁹';
 const letters={х:'x',у:'y',а:'a',с:'c',р:'p',е:'e',т:'t',Х:'x',У:'y',А:'A',С:'C',Р:'P',Е:'E',О:'O',В:'B'};
 function normalize(value){
  const clean=String(value??'').normalize('NFC')
    .replace(/^(\d{3,4})[*%]+[.,]?(?=\s+[А-ЯЁ])/gm,'$1.')
    .replace(/[\u00AD\u200B\u200E\u200F\uFEFF]/g,'').replace(/\r\n?/g,'\n')
    .replace(/([а-яё])[-‐]\n\s*([а-яё])/g,'$1$2')
    .replace(/[−–—‑‐]/g,'-').replace(/[×⋅·∙]/g,'*').replace(/[∕÷]/g,'/')
    .replace(/[﹤＜]/g,'<').replace(/[﹥＞]/g,'>').replace(/[＝]/g,'=')
    .replace(/(?:≤|⩽|<\s*=|=<)/g,'<=').replace(/(?:≥|⩾|>\s*=|=>)/g,'>=')
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,s=>'^'+[...s].map(ch=>superscripts.indexOf(ch)).join(''))
    .replace(/√\s*\(/g,'sqrt(').replace(/√\s*([а-яa-z]|\d+(?:[.,]\d+)?)/gi,'sqrt($1)')
    .replace(/(?:№|N[oоº°]\.?|N°|#)\s*(?=\d)/gi,'№ ')
    .replace(/№\s*(\d)\s+(\d)\s+(\d)\s+(\d)(?!\d)/g,'№ $1$2$3$4')
    .replace(/(?<=[a-zа-яёA-ZА-ЯЁ)\d])\s*\^\s*(?=[-\d])/g,'^')
    .replace(/([хуxyz])\s*и\s*([хуxyz])(?=\s*[=<>])/gi,'$1 и $2')
    .replace(/^(\s*)[рРдД]\s*:\s*(?=[хуxyz0-9(])/gim,'$1D: ');
  return clean.split('\n').map(line=>{
   line=line.replace(/(?<=\d)\s*go\s*(?=[-\d])/g,' до ').replace(/[ОOоo](?=[<>]=?)/g,'0');
   if(/(?:^|\s)[гrρ]\s*(?:со[всs]|cos|соs)\s*[фφϕ]\s*=/iu.test(line))line=line
    .replace(/(^|\s)[гrρ]\s*(?:со[всs]|cos|соs)\s*[фφϕ]\s*=/giu,'$1r cos φ =')
    .replace(/(^|\s)[гrρ]\s*=(?=\s*[\dаa])/giu,'$1r =');
   const double=/[dа][хуxyz]\s*[dа][хуxyz]/i.test(line);
   if(double)line=line.replace(/^(?:Л|JI|II|JJ|∬)(?=\s|\()/,'∫∫');
   const hasIntegral=/интеграл|∫|[dд][хуxyz]/i.test(line)||/(?:^|\s)[JIl|\[]/.test(line)&&/а[хуxyz]/i.test(line);
   line=line.replace(/(?<![а-яё])[dд][хуxyz](?=$|[^а-яё])/gi,s=>'d'+(letters[s[1]]||s[1]).toLowerCase());
   if(hasIntegral){
    // In the form ∫ dx ∫ f(x,y) dy the leading d may look like a.
    // Only correct it directly between integrals or in a pair of differentials.
    line=line.replace(/(∫(?:_\S+)?\s*)[aа]([хуxyz])(?=\s*∫)/g,(_,pre,v)=>pre+'d'+(letters[v]||v));
    if(/∫.*∫|∬/.test(line))line=line
     .replace(/([dаa][хуxyz])\s*([dаaЧ][хуxyz])(?=\s|$|[.,;])/g,(_,a,b)=>'d'+(letters[a[1]]||a[1])+' d'+(letters[b[1]]||b[1]));
   }
   if(double||hasIntegral)line=line.replace(/(?<![а-яё\d])[а][хуxyz](?=$|\s+d[xyz]|\s+а[ху]|\s+от)/gi,s=>'d'+(letters[s[1]]||s[1]).toLowerCase());
   line=line.replace(/[a-zа-яё]+/gi,(word,pos,str)=>{
    if(/[а-яё]/i.test(word)){
     if(!/^[ахусерХУСАРЕВxyzXYZabcdeqrtp]+$/.test(word)||word.length>4)return word;
     if(!/[хХxyzXYZ]/.test(word)&&word.length>1&&!/^[уУ]+$/.test(word))return word;
     if(word.length===1&&/[сае]/i.test(word)&&!/[=+*/^()<>\d,-]/.test(str.slice(Math.max(0,pos-2),pos+3)))return word;
    }
    return [...word].map(ch=>letters[ch]||ch).join('').replace(/[XYZ]/g,ch=>ch.toLowerCase());
   });
   if(hasIntegral)line=line.replace(/(^|\s)[\[|JIl∫]{1,3}(?=\s|_|[a-z](?:\b|\^))/g,(s,prefix)=>prefix+'∫'.repeat(Math.min(3,s.trim().length)));
   if(hasIntegral)line=line.replace(/∫\s+∫/g,'∫∫');
   return line.replace(/[ \t\u00a0]+/g,' ').trim();
  }).filter(Boolean).join('\n')
   .replace(/(∫∫[^\n]*?d[xy] d[xy][.,]?)\n[({]5\)(?=\nесли S )/gi,'$1\n(S)');
 }
 async function decode(blob){
  if(!(blob instanceof Blob)||!blob.size)throw Error('Выберите фотографию или снимок экрана.');
  if(blob.size>32*1024*1024)throw Error('Файл больше 32 МБ. Обрежьте снимок до одной задачи.');
  let image,url;
  try{
   if(window.createImageBitmap)image=await createImageBitmap(blob,{imageOrientation:'from-image'}).catch(()=>null);
   if(!image){
    url=URL.createObjectURL(blob);image=new Image();image.src=url;await image.decode();
   }
   const w=image.width,h=image.height;
   if(w<12||h<12)throw Error();
   const scale=Math.min(3,2600/Math.max(w,h),Math.sqrt(4000000/(w*h)),Math.max(1,990/w));
   const canvas=document.createElement('canvas');
   canvas.width=Math.round(w*scale);canvas.height=Math.round(h*scale);
   const ctx=canvas.getContext('2d',{willReadFrequently:true});
   ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
   ctx.imageSmoothingQuality='high';ctx.drawImage(image,0,0,canvas.width,canvas.height);
   const data=ctx.getImageData(0,0,canvas.width,canvas.height);
   canvas.width=canvas.height=1;
   return {rgba:data.data.buffer,w:data.width,h:data.height};
  }catch{
   throw Error('Не удалось прочитать снимок. Выберите чёткое изображение в PNG, JPEG или WebP.');
  }finally{
   if(url)URL.revokeObjectURL(url);image?.close?.();
  }
 }
 async function read(file,progress=()=>{},signal){
  if(!window.Worker||!window.WebAssembly)throw Error('В этом браузере нет поддержки распознавания. Введите условие вручную.');
  progress(.01,'Подготовка изображения');
  const pixels=await decode(file);
  return new Promise((resolve,reject)=>{
   let task,timer;
   function finish(text,error){
    clearTimeout(timer);task?.terminate();signal?.removeEventListener('abort',cancel);
    if(error)reject(error);else {progress(1,'Готово');resolve(text)}
   }
   function cancel(){finish(null,new DOMException('Распознавание отменено','AbortError'))}
   if(signal?.aborted)return cancel();
   try{task=new Worker(base)}catch{return finish(null,Error('Не удалось запустить распознавание в браузере.'))}
   signal?.addEventListener('abort',cancel,{once:true});
   timer=setTimeout(()=>finish(null,Error('Не удалось прочитать снимок за две минуты. Обрежьте фото до одной задачи.')),120000);
   task.onerror=()=>finish(null,Error('Не удалось запустить модуль распознавания. Обновите страницу или введите условие вручную.'));
   task.onmessage=({data})=>{
    if(data.error)return finish(null,Error(data.error));
    if(data.progress!=null)return progress(data.progress,data.status);
    const text=normalize(data.text);
    if(!/[\p{L}\p{N}]/u.test(text))return finish(null,Error('Не удалось различить условие. Обрежьте фото до одной задачи или введите текст вручную.'));
    finish(text);
   };
   task.postMessage(pixels,[pixels.rgba]);
  });
 }
 window.PhotoOCR={read,normalize};
})();
