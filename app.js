const $=id=>document.getElementById(id);
let items=[],client=null,user=null,storageKey='mi-despensa-local',busy=false;
const status=s=>$('status').textContent=s;
function load(){try{items=JSON.parse(localStorage.getItem(storageKey)||'[]')}catch{items=[]}render()}
function render(){
 $('items').replaceChildren();$('count').textContent='('+items.length+')';$('finish').disabled=!items.length;
 if(!items.length){let li=document.createElement('li');li.textContent='La cesta está vacía.';$('items').append(li)}
 const groups=new Map(FAMILY_ORDER.map(f=>[f,[]]));
 for(const item of items)groups.get(familyOf(item.name)).push(item);
 for(const [family,products] of groups){
 if(!products.length)continue;
 const heading=document.createElement('li'),title=document.createElement('h3');
 heading.className='family-heading';title.textContent=family;heading.append(title);$('items').append(heading);
 for(const item of products){let li=document.createElement('li'),c=document.createElement('input'),s=document.createElement('span'),del=document.createElement('button');
 c.type='checkbox';c.checked=!!item.bought;c.setAttribute('aria-label','Comprado: '+item.name);c.onchange=()=>{item.bought=c.checked;save()};
 s.textContent='🛒 '+item.name+' × '+item.qty;del.textContent='Quitar';del.onclick=()=>{items=items.filter(x=>x.id!==item.id);save();render()};let edit=document.createElement('button');edit.textContent='Editar';edit.onclick=()=>{let n=prompt('Descripción',item.name);if(n&&n.trim()){item.name=n.trim();save();render()}};li.append(c,s,edit,del);$('items').append(li)}
 }
}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(items))}catch{status('No se pudo guardar en el dispositivo.');return}if(client&&user){let snapshot=JSON.parse(JSON.stringify(items)),uid=user.id;queue=queue.catch(()=>{}).then(async()=>{let {error}=await client.from('despensa_cestas').upsert({user_id:uid,items:snapshot,updated_at:new Date().toISOString()});if(error)status('No se pudo sincronizar: '+error.message)})}}
let queue=Promise.resolve();
function add(name,qty){items.push({id:crypto.randomUUID(),name,qty,bought:false});save();render()}
$('add').onsubmit=e=>{e.preventDefault();let n=$('name').value.trim();if(!n)return;add(n,Number($('qty').value));$('name').value='';$('qty').value=1;status('Producto añadido.')};
function script(src){return new Promise((ok,no)=>{let s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)})}
$('photo').onchange=async e=>{
 const input=e.target,f=input.files[0];if(!f||busy)return;
 busy=true;input.disabled=true;
 const owner=storageKey,qty=Number($('qty').value)||1;
 const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Cancelar análisis';
 $('status').after(cancel);
 cancel.onclick=()=>window.dispatchEvent(new Event('despensa-cancel'));
 try {
  const recognize=window.readProductLabel;
  const result=await recognize(f,status);
  if(result.cancelled){status('Análisis cancelado.');return}
  if(owner!==storageKey){status('La cuenta cambió. Vuelve a fotografiar el producto.');return}
  if(result.name&&!result.review){
   add(result.name,qty);status('Añadido: '+result.name+'. Puedes editarlo en la lista.');
  } else {
   $('name').value=result.name||'';$('qty').value=qty;
   status(result.unavailable?'No se pudo leer la etiqueta. '+(result.name?'Etiqueta leída: '+result.name+'. Confirma con «Añadir a la cesta».':'Escribe el nombre y pulsa «Añadir a la cesta».'):(result.name?'Sugerencia: '+result.name+'. Confirma el nombre con «Añadir a la cesta».':'No pude identificarlo con seguridad. Escribe el nombre y pulsa «Añadir a la cesta».'));
   $('name').focus();
  }
 } catch {
  status('No se pudo analizar la foto. Comprueba Internet o escribe el nombre.');
 } finally {cancel.remove();busy=false;input.disabled=false;input.value=''}
};
$('finish').onclick=()=>$('dialog').showModal();$('cancel').onclick=()=>$('dialog').close();
$('all').onclick=()=>{if(!confirm('¿Confirmas que has comprado todos los productos?'))return;items=[];save();render();$('dialog').close();status('Cesta vaciada.')};
$('partial').onclick=()=>{items=items.filter(x=>!x.bought);save();render();$('dialog').close();status('Los pendientes siguen en la cesta.')};
async function session(u){if(user?.id===u?.id)return;user=u;storageKey=u?'mi-despensa-'+u.id:'mi-despensa-local';load();$('logout').hidden=!u;$('account').textContent=u?'Conectado: '+u.email:'Sin sesión';if(u){let {data,error}=await client.from('despensa_cestas').select('items').eq('user_id',u.id).maybeSingle();if(error){status(error.message);return}if(data){items=data.items||[];localStorage.setItem(storageKey,JSON.stringify(items));render()}else if(items.length)save()}}
async function init(){load();if('serviceWorker'in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});if(!CONFIG.url||!CONFIG.key)return;
 try{await script('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2');client=window.supabase.createClient(CONFIG.url,CONFIG.key);let {data}=await client.auth.getSession();await session(data.session?.user||null);client.auth.onAuthStateChange((_event,s)=>{setTimeout(()=>session(s?.user||null),0)})}catch{status('No se pudo conectar con Supabase.')}}
async function auth(register){if(!client){$('account').textContent='Configura config.js primero.';return}let credentials={email:$('email').value,password:$('password').value};let {error}=register?await client.auth.signUp(credentials):await client.auth.signInWithPassword(credentials);$('account').textContent=error?error.message:register?'Cuenta creada. Revisa tu correo si se solicita.':'Sesión iniciada.'}
$('login').onsubmit=e=>{e.preventDefault();auth(false)};$('register').onclick=()=>{if($('login').reportValidity())auth(true)};$('logout').onclick=async()=>{if(client){let {error}=await client.auth.signOut();if(!error)await session(null);else $('account').textContent=error.message}};
init();
