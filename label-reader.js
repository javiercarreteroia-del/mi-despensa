(() => {
 const base=new URL('./',document.currentScript.src);
 const path=name=>new URL(name,base).href;
 const fold=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
 const rules=[
  ['Bebida de avena',/\b(?:bebida|leche) (?:de )?avena\b/],
  ['Bebida de soja',/\b(?:bebida|leche) (?:de )?soja\b/],
  ['Chocolate con leche',/\bchocolate con leche\b/],
  ['Leche condensada',/\bleche condensada\b/],
  ['Gel de ducha',/\bgel (?:de )?ducha\b/],
  ['Pasta de dientes',/\b(?:pasta|dentifrico) (?:de )?dientes\b/],
  ['Leche',/\b(?:leche|milk)\b/],['Yogur',/\byogur(?:t)?(?:s|es)?\b/],
  ['Queso',/\bquesos?\b/],['Mantequilla',/\bmantequilla\b/],
  ['Aceite de oliva',/\baceite (?:de )?oliva\b/],['Aceite',/\baceite\b/],
  ['Arroz',/\barroz\b/],['Pasta',/\b(?:pasta|macarrones|espaguetis|spaghetti)\b/],
  ['Café',/\bcafe\b/],['Azúcar',/\bazucar\b/],['Harina',/\bharina\b/],
  ['Galletas',/\bgalletas?\b/],['Chocolate',/\bchocolate\b/],
  ['Cereales',/\bcereales?\b/],['Agua mineral',/\bagua mineral\b/],['Agua',/\bagua\b/],
  ['Zumo',/\b(?:zumo|jugo)\b/],['Tomate frito',/\btomate frito\b/],
  ['Atún',/\batun\b/],['Detergente',/\bdetergente\b/],['Champú',/\bchampu\b/],
  ['Suavizante',/\bsuavizante\b/],['Lejía',/\blejia\b/],
  ['Papel higiénico',/\bpapel higienico\b/],['Desodorante',/\bdesodorante\b/],
  ['Jabón',/\bjabon\b/],['Huevos',/\bhuevos?\b/],['Pan',/\bpan\b/],
  ['Lentejas',/\blentejas?\b/],['Garbanzos',/\bgarbanzos?\b/],
  ['Manzanas',/\bmanzanas?\b/],['Plátanos',/\bplatanos?\b/],
  ['Naranjas',/\bnaranjas?\b/],['Fresas',/\bfresas?\b/],
  ['Tomates',/\btomates?\b/],['Patatas',/\bpatatas?\b/],
  ['Pizza',/\bpizzas?\b/],['Helado',/\bhelados?\b/]
 ];
 function identify(raw){
  // Evitar leer la lista de ingredientes como si fuese el producto.
  let t=fold(String(raw).split(/\b(?:ingredientes|informaci[oó]n nutricional|valores nutricionales)\b/i)[0]);
  t=t.replace(/\bsemi\s+desnatada\b/g,'semidesnatada');
  let hits=rules.filter(([,re])=>re.test(t));
  const names=hits.map(([name])=>name);
  if(names.includes('Aceite de oliva'))hits=hits.filter(([n])=>n!=='Aceite');
  if(names.includes('Agua mineral'))hits=hits.filter(([n])=>n!=='Agua');
  if(names.includes('Tomate frito'))hits=hits.filter(([n])=>n!=='Tomates');
  if(names.includes('Chocolate con leche'))hits=hits.filter(([n])=>n!=='Leche'&&n!=='Chocolate');
  if(names.includes('Leche condensada')||names.includes('Bebida de avena')||names.includes('Bebida de soja'))
   hits=hits.filter(([n])=>n!=='Leche');
  if(names.includes('Gel de ducha'))hits=hits.filter(([n])=>n!=='Jabón');
  if(names.includes('Zumo'))hits=hits.filter(([n])=>!['Naranjas','Manzanas'].includes(n));
  if(!hits.length)return {name:'',review:true};
  let name=hits[0][0];
  if(hits.length!==1)return {name:'',review:true};
  if(name==='Leche'){
   if(/\bsemidesnatada\b/.test(t))name+=' semidesnatada';
   else if(/\bdesnatada\b/.test(t))name+=' desnatada';
   else if(/\bentera\b/.test(t))name+=' entera';
   if(/\bsin lactosa\b/.test(t))name+=' sin lactosa';
   if(/\buht\b/.test(t))name+=' UHT';
  }
  if(name==='Arroz'){
   if(/\bblanco\b/.test(t))name+=' blanco';
   else if(/\bintegral\b/.test(t))name+=' integral';
  }
  if(/\bcongelad[oa]s?\b/.test(t))name+=' congelado';
  return {name,review:false};
 }
 let workerPromise=null, scriptPromise=null;
 function loadScript(){
  if(window.Tesseract)return Promise.resolve();
  if(!scriptPromise)scriptPromise=new Promise((ok,no)=>{
   const s=document.createElement('script');s.src=path('tesseract.min.js');s.onload=ok;s.onerror=no;document.head.append(s);
  }).catch(e=>{scriptPromise=null;throw e});
  return scriptPromise;
 }
 function getWorker(){
  if(!workerPromise)workerPromise=(async()=>{
   await loadScript();
   const w=await window.Tesseract.createWorker('spa',1,{
    workerPath:path('worker.min.js'),corePath:path('tesseract-core-lstm.wasm.js'),
    langPath:base.href.replace(/\/$/,''),workerBlobURL:false
   });
   await w.setParameters({tessedit_pageseg_mode:'11'});
   return w;
  })().catch(e=>{workerPromise=null;throw e});
  return workerPromise;
 }
 function reset(){
  const old=workerPromise;workerPromise=null;
  if(old)old.then(w=>w.terminate()).catch(()=>{});
 }
 async function imageCanvas(file){
  const u=URL.createObjectURL(file);
  try{
   const img=new Image();img.src=u;await img.decode();
   const scale=Math.min(1,1500/Math.max(img.naturalWidth,img.naturalHeight));
   const c=document.createElement('canvas');c.width=Math.round(img.naturalWidth*scale);c.height=Math.round(img.naturalHeight*scale);
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);return c;
  }finally{URL.revokeObjectURL(u)}
 }
 window.readProductLabel=async(file,progress)=>{
  let timer,cancel;
  const stopped=new Promise((_,no)=>{
   cancel=()=>{const e=Error('Cancelado');e.name='AbortError';no(e)};
   window.addEventListener('despensa-cancel',cancel,{once:true});
   timer=setTimeout(()=>no(Error('Tiempo agotado')),30000);
  });
  try{
   progress('Leyendo el texto del frontal. La primera vez se carga el lector…');
   const result=await Promise.race([stopped,(async()=>{
    const [w,img]=await Promise.all([getWorker(),imageCanvas(file)]);
    progress('Identificando el producto en la etiqueta…');
    return await w.recognize(img);
   })()]);
   const found=identify(result.data.text||'');
   if(result.data.confidence<35)found.review=true;
   return found;
  }catch(e){
   reset();
   return {name:'',review:true,unavailable:e.name!=='AbortError',cancelled:e.name==='AbortError'};
  }finally{clearTimeout(timer);window.removeEventListener('despensa-cancel',cancel)}
 };
 // Disponible para pruebas locales de las reglas.
 window.identifyProductLabel=identify;
})();
