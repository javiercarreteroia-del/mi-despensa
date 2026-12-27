(() => {
 let promptEvent=null;
 const panel=document.getElementById('install-panel');
 const button=document.getElementById('install-app');
 const help=document.getElementById('install-help');
 if(!panel||!button||!help)return;
 const standalone=()=>window.matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;
 function refresh(){panel.hidden=standalone()}
 function message(text){help.textContent=text;help.hidden=false}
 window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();promptEvent=event;refresh();
 });
 window.addEventListener('appinstalled',()=>{
  promptEvent=null;button.hidden=true;message('Mi Despensa se ha instalado. Busca su icono en la pantalla de inicio.');
 });
 button.addEventListener('click',async()=>{
  if(promptEvent){
   const event=promptEvent;promptEvent=null;
   try{await event.prompt();const choice=await event.userChoice;
    if(choice?.outcome==='accepted')message('Instalación solicitada. Busca el icono de Mi Despensa.');
    else message('Puedes instalarla desde el menú del navegador cuando quieras.');
   }catch{message('Abre el menú del navegador y busca la opción de instalar o añadir a inicio.')}
  }else if(/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1)){
   message('En Safari pulsa Compartir y después Añadir a pantalla de inicio. Si aparece «Abrir como app web», actívalo y pulsa Añadir.');
  }else{
   message('En Chrome pulsa ⋮ y busca «Instalar aplicación» o «Añadir a pantalla de inicio». Si ya está instalada, abre su icono.');
  }
 });
 refresh();
})();
