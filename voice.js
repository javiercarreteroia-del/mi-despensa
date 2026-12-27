(() => {
 const button=document.getElementById('voice'),form=document.getElementById('add'),
  name=document.getElementById('name'),qty=document.getElementById('qty'),status=document.getElementById('status');
 if(!button||!form)return;
 const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;
 let active=null, transcript='', failed=false, cancelled=false, watchdog;
 function summarize(raw){
  let s=String(raw).trim().replace(/[.,;:!?]+$/g,'').trim();
  const prefix=/^(?:quiero que me apuntes|quiero que apuntes|ap[uú]nta(?:me)?|a[nñ]ade(?:me)?|agrega(?:me)?|pon(?:me)?|anota(?:me)?|necesito|quiero comprar|quiero|me falta(?:n)?|se me (?:est[aá]|est[aá]n) acabando|se me ha(?:n)? acabado|compra(?:me)?)(?:\s+(?:en la lista|a la lista|en la cesta))?\s+/i;
  for(let i=0;i<3&&prefix.test(s);i++)s=s.replace(prefix,'').trim();
  const numbers={uno:1,una:1,dos:2,tres:3,cuatro:4,cinco:5,seis:6,siete:7,ocho:8,nueve:9,diez:10};
  // Las cantidades habladas se aplican al producto, conservando el tamaño del envase.
  let amount=null;
  const number=s.match(/^(\d+|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez)\s+/i);
  if(number&&!/^(?:un|una)\s+(?:litro|kilo|kilogramo)\b/i.test(s)){
   amount=numbers[number[1].toLowerCase()]||Number(number[1]);
   if(amount>=1&&amount<=999)s=s.slice(number[0].length).trim();else amount=null;
  }
  s=s.replace(/^(?:un(?:a)?\s+)?(?:bricks?|botes?|paquetes?|bolsas?|botellas?|cart[oó]n(?:es)?|envases?|latas?|tarrinas?)\s+de\s+/i,'');
  s=s.replace(/^(?:el|la|los|las)\s+/i,'').trim();
  if(!s||/^(?:un|una|de|el|la|los|las|producto)$/i.test(s))return null;
  s=s.slice(0,100).trim();
  return {name:s[0].toLocaleUpperCase('es-ES')+s.slice(1).toLocaleLowerCase('es-ES'),qty:amount};
 }
 function reset(){
  clearTimeout(watchdog);active=null;button.textContent='🎙️ Dictar producto';button.setAttribute('aria-pressed','false');
 }
 function finish(rec){
  if(active!==rec)return;
  const result=!failed&&!cancelled?summarize(transcript):null;
  reset();
  if(cancelled){status.textContent='Dictado cancelado.';return}
  if(failed)return;
  if(!result){status.textContent='No he oído un producto. Pulsa el micrófono para intentarlo de nuevo.';return}
  name.value=result.name;
  if(result.qty)qty.value=result.qty;
  form.requestSubmit();
  status.textContent='Añadido por voz: '+result.name+(result.qty?' × '+result.qty:'')+'.';
 }
 button.addEventListener('click',()=>{
  if(active){
   button.textContent='Terminando…';button.disabled=true;
   const rec=active;
   try{rec.stop()}catch{finish(rec)}
   watchdog=setTimeout(()=>{if(active===rec){try{rec.abort()}catch{}finish(rec)}},1800);
   setTimeout(()=>{button.disabled=false},1900);
   return;
  }
  if(!Speech){status.textContent='Este navegador no permite dictar aquí. Prueba Chrome o usa el micrófono del teclado.';return}
  const rec=new Speech();active=rec;transcript='';failed=false;cancelled=false;
  rec.lang='es-ES';rec.continuous=false;rec.interimResults=true;
  button.textContent='🔴 Terminar dictado';button.setAttribute('aria-pressed','true');
  status.textContent='Permite el micrófono si te lo solicita y di el producto.';
  rec.onstart=()=>{if(active===rec)status.textContent='Escuchando. Di el producto y haz una pausa.'};
  rec.onresult=e=>{
   if(active!==rec)return;
   let text='';for(let i=0;i<e.results.length;i++)text+=e.results[i][0].transcript+' ';
   transcript=text.trim();status.textContent='He oído «'+transcript+'»';
  };
  rec.onerror=e=>{
   if(active!==rec||cancelled)return;
   if(e.error==='no-speech')return;
   failed=true;
   status.textContent=e.error==='not-allowed'||e.error==='service-not-allowed'?'Permite el acceso al micrófono en los ajustes del navegador.':'No se pudo usar el reconocimiento de voz. Comprueba la conexión o usa el teclado.';
  };
  rec.onend=()=>finish(rec);
  try{rec.start()}catch{failed=true;reset();status.textContent='No se pudo iniciar el micrófono.'}
 });
 window.addEventListener('pagehide',()=>{
  if(active){cancelled=true;try{active.abort()}catch{}reset();button.disabled=false}
 });
})();
