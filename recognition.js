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
const candidates=[
 ['a milk carton','Leche'],['a water bottle','Agua'],['a bottle of olive oil','Aceite de oliva'],
 ['a loaf of bread','Pan'],['a carton of eggs','Huevos'],['a yogurt cup','Yogur'],
 ['a piece of cheese','Queso'],['a packet of pasta','Pasta'],['a bag of rice','Arroz'],
 ['a bag of flour','Harina'],['a bag of sugar','Azúcar'],['a packet of cookies','Galletas'],
 ['a bar of chocolate','Chocolate'],['a jar of coffee','Café'],['a box of breakfast cereal','Cereales'],
 ['a carton of juice','Zumo'],['a can of tuna','Atún'],['a roll of toilet paper','Papel higiénico'],
 ['a bottle of laundry detergent','Detergente'],['a bottle of shampoo','Champú'],['a bar of soap','Jabón'],
 ['a carton of plant based oat drink','Bebida vegetal'],['a random household object','Objeto desconocido']
];
let vision;
export async function recognize(file, progress) {
 let raw='';
 try {
  progress('Leyendo la etiqueta del envase…');
  if(!window.Tesseract) await new Promise((ok,no)=>{
   const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';s.onload=ok;s.onerror=no;document.head.append(s);
  });
  const result=await window.Tesseract.recognize(file,'spa');
  raw=result.data.text||'';
  const name=identifyText(raw);
  if(name) return {name,review:false};
 } catch { /* Si no hay etiqueta legible, probar la imagen. */ }
 try {
  progress('Analizando la imagen. La primera vez puede tardar y descargar un modelo grande…');
  if(!vision) vision=(async()=>{
   const {pipeline}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
   return pipeline('zero-shot-image-classification','Xenova/clip-vit-base-patch32',{dtype:'q8',device:'wasm'});
  })().catch(e=>{vision=null;throw e});
  const classify=await vision;
  const url=URL.createObjectURL(file);
  try {
   const ranks=await classify(url,candidates.map(x=>x[0]));
   const best=candidates.find(x=>x[0]===ranks[0]?.label);
   const name=best && best[1]!=='Objeto desconocido'?best[1]:'';
   // La puntuación compara las opciones disponibles y puede equivocarse.
   const clear=!!name && ranks[0].score>=0.65 && ranks[0].score-(ranks[1]?.score||0)>=0.30;
   return {name,review:!clear};
  } finally {URL.revokeObjectURL(url)}
 } catch {return {name:'',review:true}}
}
