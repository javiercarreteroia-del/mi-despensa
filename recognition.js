// Reconocimiento local. El texto del envase solo se usa para identificar productos conocidos.
const fold = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const rules = [
 [/\b(leche|milk)\b/, 'Leche'],
 [/\b(yogur|yoghurt|yogurt)\b/, 'Yogur'],
 [/\b(queso|cheese)\b/, 'Queso'],
 [/\b(mantequilla|butter)\b/, 'Mantequilla'],
 [/\b(aceite|olive oil)\b/, 'Aceite'],
 [/\b(arroz|rice)\b/, 'Arroz'],
 [/\b(macarrones|espaguetis|spaghetti|pasta)\b/, 'Pasta'],
 [/\b(cafe|coffee)\b/, 'Café'],
 [/\b(azucar|sugar)\b/, 'Azúcar'],
 [/\b(harina|flour)\b/, 'Harina'],
 [/\b(galletas|biscuits|cookies)\b/, 'Galletas'],
 [/\b(chocolate)\b/, 'Chocolate'],
 [/\b(cereales|cereal)\b/, 'Cereales'],
 [/\b(agua mineral|mineral water)\b/, 'Agua mineral'],
 [/\b(zumo|jugo|juice)\b/, 'Zumo'],
 [/\b(tomate frito|fried tomato)\b/, 'Tomate frito'],
 [/\b(atun|tuna)\b/, 'Atún'],
 [/\b(papel higienico|toilet paper)\b/, 'Papel higiénico'],
 [/\b(detergente|detergent)\b/, 'Detergente'],
 [/\b(champu|shampoo)\b/, 'Champú'],
 [/\b(jabon|soap)\b/, 'Jabón'],
 [/\b(huevos|eggs)\b/, 'Huevos'],
 [/\b(pan integral|whole wheat bread)\b/, 'Pan integral'],
 [/\b(pan de molde|sliced bread)\b/, 'Pan de molde']
];
export function identifyText(raw) {
 const t=fold(raw);
 // Evitar confundir ingredientes con el nombre comercial del producto.
 const lines=raw.split(/\n/).map(fold).filter(Boolean);
 const primary=lines.filter(x=>!/(ingredientes|ingredients|puede contener|trazas|informacion nutricional|por 100|valores nutricionales)/.test(x));
 if (!primary.length) return null;
 const joined=primary.join(' ');
 if (/\b(chocolate con leche|chocolatada|batido|leche condensada|leche evaporada|leche en polvo|bebida de avena|bebida de soja)\b/.test(joined)) {
  const special=[['chocolate con leche','Chocolate con leche'],['chocolatada','Chocolatada'],['batido','Batido'],['leche condensada','Leche condensada'],['leche evaporada','Leche evaporada'],['leche en polvo','Leche en polvo'],['bebida de avena','Bebida de avena'],['bebida de soja','Bebida de soja']];
  return special.find(([k])=>joined.includes(k))?.[1]||null;
 }
 // Dar prioridad a una denominación reconocida en las primeras líneas.
 for (const line of primary.slice(0,12)) {
  const hits=rules.filter(([re])=>re.test(line));
  if(!hits.length) continue;
  if(hits.length>1) return null;
  let name=hits[0][1];
  if(name==='Leche') {
   const nearby=joined.replace(/semi\s*desn[ao]tad[ao]/g,'semidesnatada');
   if(/\b(semidesnatada|semi skimmed|semi skim)\b/.test(nearby)) name+=' semidesnatada';
   else if(/\b(desnatada|skimmed)\b/.test(nearby)) name+=' desnatada';
   else if(/\b(entera|whole milk|full fat)\b/.test(nearby)) name+=' entera';
   if(/\b(sin lactosa|lactose free)\b/.test(joined)) name+=' sin lactosa';
   if(/\buht\b/.test(joined)) name+=' UHT';
  }
  return name;
 }
 // El subtipo puede estar separado de la palabra leche por un salto de línea.
 if(/\bsemi\s*desnatada\b/.test(t)) return 'Leche semidesnatada';
 return null;
}
const aliases=[
 [/\b(leche|milk)\b/,'Leche'],[/\b(yogur|yoghurt|yogurt)\b/,'Yogur'],
 [/\b(queso|cheese)\b/,'Queso'],[/\b(mantequilla|butter)\b/,'Mantequilla'],
 [/\b(aceite|olive oil)\b/,'Aceite'],[/\b(arroz|rice)\b/,'Arroz'],
 [/\b(pasta|macarrones|espaguetis|spaghetti)\b/,'Pasta'],[/\b(cafe|coffee)\b/,'Café'],
 [/\b(azucar|sugar)\b/,'Azúcar'],[/\b(harina|flour)\b/,'Harina'],
 [/\b(galletas|biscuits|cookies)\b/,'Galletas'],[/\b(chocolate)\b/,'Chocolate'],
 [/\b(cereales|cereal)\b/,'Cereales'],[/\b(agua|water)\b/,'Agua'],
 [/\b(zumo|jugo|juice)\b/,'Zumo'],[/\b(tomate|tomato)\b/,'Tomate'],
 [/\b(atun|tuna)\b/,'Atún'],[/\b(papel higienico|toilet paper)\b/,'Papel higiénico'],
 [/\b(detergente|detergent)\b/,'Detergente'],[/\b(champu|shampoo)\b/,'Champú'],
 [/\b(jabon|soap)\b/,'Jabón'],[/\b(huevos|eggs)\b/,'Huevos'],
 [/\b(pan|bread)\b/,'Pan'],[/\b(platano|banana)\b/,'Plátanos'],
 [/\b(manzana|apple)\b/,'Manzanas'],[/\b(servilletas|napkins)\b/,'Servilletas'],
 [/\b(lejia|bleach)\b/,'Lejía'],[/\b(mermelada|jam)\b/,'Mermelada'],
 [/\b(plant based|oat milk|soy milk|almond milk|bebida de avena|bebida de soja)\b/,'Bebida vegetal'],
 [/\b(chocolate con leche|chocolate milk)\b/,'Batido de chocolate']
];
export function productName(answer){
 const t=fold(answer).slice(0,200);
 if(!t||/\b(desconocido|unknown|cannot|unable|not sure|no puedo)\b/.test(t))return '';
 for(const label of ['Bebida vegetal','Batido de chocolate']){
  if(aliases.find(x=>x[1]===label)[0].test(t))return label;
 }
 const matches=aliases.slice(0,-2).filter(([r])=>r.test(t));
 if(matches.length!==1)return '';
 let name=matches[0][1];
 if(name==='Leche'){
  if(/\b(semidesnatada|semi desnatada|semi skimmed|semi skim)\b/.test(t))name+=' semidesnatada';
  else if(/\b(desnatada|skimmed)\b/.test(t))name+=' desnatada';
  else if(/\b(entera|whole milk|full fat)\b/.test(t))name+=' entera';
  if(/\b(sin lactosa|lactose free)\b/.test(t))name+=' sin lactosa';
 }
 if(name==='Aceite'&&/\b(oliva|olive)\b/.test(t))name+=' de oliva';
 if(name==='Arroz'&&/\b(blanco|white)\b/.test(t))name+=' blanco';
 if(name==='Arroz'&&/\b(integral|brown)\b/.test(t))name+=' integral';
 return name;
}
async function resize(file){
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  const scale=Math.min(1,1024/Math.max(img.naturalWidth,img.naturalHeight));
  const canvas=document.createElement('canvas');canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);
  canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
  return await new Promise((ok,no)=>canvas.toBlob(b=>b?ok(b):no(Error('imagen')),'image/jpeg',0.9));
 }finally{URL.revokeObjectURL(url)}
}
let worker=null;
function reset(){if(worker)worker.terminate();worker=null}
function run(file,progress){
 return new Promise((resolve,reject)=>{
  if(!worker){
   worker=new Worker(new URL('./vision-worker.js?v=3',import.meta.url),{type:'module'});
  }
  const cleanup=()=>{clearTimeout(timer);window.removeEventListener('despensa-cancel',cancel)};
  const cancel=()=>{cleanup();reset();const err=Error('Cancelado');err.name='AbortError';reject(err)};
  const timer=setTimeout(()=>{cleanup();reset();reject(Error('Tiempo agotado'))},240000);
  window.addEventListener('despensa-cancel',cancel,{once:true});
  worker.onmessage=e=>{
   const m=e.data;
   if(m.type==='download')progress('Descargando IA gratuita… '+m.percent+'% de un archivo. La primera vez puede tardar.');
   if(m.type==='analyze')progress('La IA está identificando el producto…');
   if(m.type==='result'){cleanup();resolve(m.answer)}
   if(m.type==='error'){cleanup();reset();reject(Error(m.message))}
  };
  worker.onerror=()=>{cleanup();reset();reject(Error('No se pudo iniciar la IA'))};
  worker.postMessage({file});
 });
}
async function readLabel(file){
 let ocr, timer, cancel;
 const stopped=new Promise((_,reject)=>{
  const stop=()=>{const err=Error('Cancelado');err.name='AbortError';reject(err)};
  cancel=stop;window.addEventListener('despensa-cancel',cancel,{once:true});
  timer=setTimeout(()=>reject(Error('Lectura agotada')),30000);
 });
 try{
  return await Promise.race([stopped,(async()=>{
   if(!window.Tesseract)await new Promise((ok,no)=>{
    const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.append(s);
   });
   ocr=await window.Tesseract.createWorker('spa');
   return (await ocr.recognize(file)).data.text||'';
  })()]);
 }finally{clearTimeout(timer);window.removeEventListener('despensa-cancel',cancel);if(ocr)await ocr.terminate()}
}
export async function recognize(file,progress){
 let answer='',name='';
 try{
  progress('Preparando la foto…');
  const small=await resize(file);
  progress('Cargando la IA gratuita. La primera vez descarga unos 260 MB…');
  answer=await run(small,progress);
  name=productName(answer);
  if(name==='Leche'){
   try{
    const label=identifyText(await readLabel(file));
    if(label&&/^Leche\b/.test(label))name=label;
   }catch(err){if(err.name==='AbortError')return {name:'',review:true,cancelled:true}}
  }
  if(!name){
   // Una respuesta breve fuera del diccionario se ofrece para revisión.
   const suggestion=answer.trim().replace(/[.!]$/,'').trim();
   if(/^[a-záéíóúüñ][a-záéíóúüñ ]{2,48}$/i.test(suggestion)&&suggestion.split(/\s+/).length<=6&&!/\b(desconocido|unknown|cannot|unable|puedo|parece|perhaps)\b/i.test(suggestion))
    return {name:suggestion[0].toUpperCase()+suggestion.slice(1).toLowerCase(),review:true};
  }
  return {name,review:!name};
 }catch(err){
  if(err.name==='AbortError')return {name:'',review:true,cancelled:true};
  // Lectura de etiqueta como respaldo cuando el dispositivo no puede ejecutar el modelo.
  try{
   progress('La IA no está disponible. Intentando leer la etiqueta…');
   const label=identifyText(await readLabel(file));
   return {name:label||'',review:true,unavailable:true};
  }catch(err){return {name:'',review:true,unavailable:true,cancelled:err.name==='AbortError'}}
 }
}
