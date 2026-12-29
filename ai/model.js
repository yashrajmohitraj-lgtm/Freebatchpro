let generator,last=0;
self.onmessage = async ({data}) => {
  try {
    if (!generator) {
      const {pipeline,env}=await import('https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.7.2/dist/transformers.min.js');
      env.allowLocalModels=false;
      env.backends.onnx.wasm.numThreads=1;
      generator=await pipeline('text-generation','onnx-community/Qwen2.5-0.5B-Instruct',{
        device:'wasm',dtype:'q4',
        progress_callback:p=>{
          if(p.status==="progress" && p.total>10000000 && (p.loaded-last>1000000 || p.loaded===p.total)){ last=p.loaded;
            postMessage({progress:'Loading model · '+Math.round(p.loaded/1000000)+' / '+Math.round(p.total/1000000)+' MB'});
          } if(p.status==="ready") postMessage({progress:'Preparing answer…'});
        }
      });
    }
    const [item]=await generator(data,{max_new_tokens:360,do_sample:false,return_full_text:false});
    const answer=item.generated_text;
    postMessage({answer:typeof answer==='string'?answer:answer.at(-1).content});
  } catch { postMessage({error:true}); }
};
