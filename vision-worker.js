let engine;
async function load(progress) {
 if(engine) return engine;
 const {AutoProcessor,AutoModelForVision2Seq,RawImage,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
 env.backends.onnx.wasm.numThreads=1;
 const id='HuggingFaceTB/SmolVLM-256M-Instruct';
 const callback=p=>{if(p.status==='progress'&&p.total) progress(Math.round(p.loaded/p.total*100),p.file)};
 const processor=await AutoProcessor.from_pretrained(id,{progress_callback:callback});
 const model=await AutoModelForVision2Seq.from_pretrained(id,{dtype:'q8',device:'wasm',progress_callback:callback});
 return engine={processor,model,RawImage};
}
self.onmessage=async e=>{
 try {
  const {processor,model,RawImage}=await load((percent,file)=>self.postMessage({type:'download',percent,file}));
  self.postMessage({type:'analyze'});
  const image=await RawImage.read(e.data.file);
  const messages=[{role:'user',content:[
   {type:'image'},
   {type:'text',text:'What single grocery or household product is in this photo? Give only its short product name in Spanish. Include the variety only if clearly visible on the package. If you cannot identify it, answer desconocido.'}
  ]}];
  const prompt=processor.apply_chat_template(messages,{add_generation_prompt:true});
  const inputs=await processor(prompt,[image],{});
  const ids=await model.generate({...inputs,max_new_tokens:32,do_sample:false});
  const tail=ids.slice(null,[inputs.input_ids.dims.at(-1),null]);
  const answer=processor.batch_decode(tail,{skip_special_tokens:true})[0]||'';
  self.postMessage({type:'result',answer});
 } catch(err) {self.postMessage({type:'error',message:String(err?.message||err)})}
};
