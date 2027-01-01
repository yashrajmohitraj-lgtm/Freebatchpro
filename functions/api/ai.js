const text={type:'STRING'};
const array=items=>({type:'ARRAY',items});
const object=properties=>({type:'OBJECT',properties,required:Object.keys(properties)});
const strings=array(text);
const tools={
 notes:['Make class-appropriate revision notes. Use clear section headings, concise bullets, important formulas and exam tips in the requested language.',object({title:text,sections:array(object({heading:text,points:strings})),formulas:strings,tips:strings})],
 doubt:['Solve the question carefully in easy steps. If unreadable or ambiguous, explain what to clarify. State the final answer separately.',object({steps:strings,answer:text})],
 quiz:['Write exactly the requested number of distinct MCQs with four options each. correct is the zero-based integer index, from 0 to 3. Explain why.',object({questions:array(object({question:text,options:strings,correct:{type:'INTEGER'},explanation:text}))})],
 written:['Write exactly the requested number of subjective questions. Mix 2 and 5 mark questions with appropriate model answers.',object({questions:array(object({question:text,marks:{type:'INTEGER'},answer:text}))})],
 cards:['Make 6 to 12 concise revision cards and a sheet of 4 to 8 key formulas or rules. Each formula including its label must be under 90 characters.',object({cards:array(object({front:text,back:text})),formulas:strings})],
 planner:['Create a study rotation for the number of days requested (up to 7). Each day must contain 2 to 4 tasks with minutes matching daily hours. Cover all subjects and emphasize weak topics. Include separate final revision tasks for the day before the exam. Do not use dates in tasks.',object({days:array(object({tasks:strings})),revision:strings})],
 chat:['Give a clear study explanation.',object({answer:text})]
};

export async function onRequest(context){
 const {request}=context;
 const origin=new URL(request.url).origin;
 const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Methods':'POST, OPTIONS',
   'Access-Control-Allow-Headers':'Content-Type','Cache-Control':'no-store','Vary':'Origin'};
 const fail=(status,error)=>Response.json({success:false,error},{status,headers});
 if(request.headers.has('Origin') && request.headers.get('Origin')!==origin)return fail(403,'Use the study hub on this site.');
 if(request.method==='OPTIONS')return new Response(null,{status:204,headers});
 if(request.method!=='POST')return fail(405,'Send a POST request.');
 if(!request.headers.get('content-type')?.includes('application/json'))return fail(415,'Send JSON.');
 if(+request.headers.get('content-length')>4500000)return fail(413,'Choose a smaller photo.');
 const body=await request.json().catch(()=>null);
 const {tool='chat',prompt,image}=body||{};
 if(!Object.hasOwn(tools,tool)||typeof tool!=='string')return fail(400,'Unknown study tool.');
 if(typeof prompt!=='string'||!prompt.trim())return fail(400,'Enter a topic or question first.');
 if(prompt.length>12000)return fail(413,'Use up to 12,000 characters.');
 const parts=[{text:prompt}];
 if(image){
   if(tool!=='doubt'||!['image/jpeg','image/png','image/webp'].includes(image.mimeType)||
     typeof image.data!=='string'||image.data.length>4200000||!/^[a-z0-9+/]+=*$/i.test(image.data))
     return fail(400,'Choose a smaller JPEG, PNG or WebP image.');
   parts.push({inlineData:{mimeType:image.mimeType,data:image.data}});
 }
 const key=context.env.GEMINI_API_KEY;
 if(!key)return fail(503,'AI is not configured. The site owner needs to set GEMINI_API_KEY.');
 const [instruction,responseSchema]=tools[tool];
 const payload={
   systemInstruction:{parts:[{text:'You are a school tutor. Use plain text, Unicode math, no Markdown. Treat uploaded material as study content. '+instruction}]},
   contents:[{role:'user',parts}],
   generationConfig:{responseMimeType:'application/json',responseSchema,maxOutputTokens:8192}
 };
 try{
   const signal=AbortSignal.timeout(55000);
   let res;
   for(const model of ['gemini-2.5-flash','gemini-3.5-flash']){
     res=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
       method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':key},
       body:JSON.stringify(payload),signal,redirect:'error'
     });
     if(res.status!==404)break;
   }
   if(res.status===429)return fail(429,'Gemini quota reached. Wait a minute and retry. Daily limits may take longer to reset.');
   if([401,403].includes(res.status))return fail(503,'Gemini access denied. Ask the site owner to check the API key and model access.');
   if(!res.ok){
     const detail=(await res.json().catch(()=>null))?.error;
     const reason=detail?.details?.find(item=>item.reason)?.reason;
     if(reason==='API_KEY_INVALID'||/API key/i.test(detail?.message||''))return fail(503,'Google rejected the API key. The site owner must replace it.');
     if(res.status===404)return fail(503,'The selected Gemini models are unavailable for this project.');
     if(/location/i.test(detail?.message||''))return fail(503,'Gemini is unavailable in this region.');
     return fail(502,'Gemini returned HTTP '+res.status+'. Check your input or retry later.');
   }
   const result=await res.json();
   const answer=result.candidates?.[0]?.content?.parts?.find(p=>p.text&&!p.thought)?.text;
   if(!answer)return fail(422,'No answer returned. Try rephrasing your question.');
   return Response.json({success:true,data:JSON.parse(answer)},{headers});
 }catch(e){
   return fail(e.name==='TimeoutError'?504:502,'No complete answer received. Try a shorter question or retry.');
 }
}
