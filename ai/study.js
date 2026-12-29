const $=s=>document.querySelector(s);
const tools={
 ai:['Tutor','What are you studying?','Ask a question, then follow up in the same session.','Why does ice float on water?','Explain clearly with an example.'],
 doubt:['Photo doubt','Solve a question','Type your question or scan a photo and correct the text before solving.','Solve 3x + 7 = 22','Explain each step and check the answer.'],
 notes:['Notes','Make revision notes','Paste a chapter excerpt. Quick notes pick key sentences without downloading AI.','Paste study material here…','Summarize the supplied text as concise revision bullets.','Quick notes'],
 test:['Mock test','Test your recall','Paste a passage with at least three distinct facts. Make a scored fill-in-the-blank quiz or ask AI for practice questions.','Paste a paragraph from your notes…','Write three practice questions from the text, then a separate answer key.','Scored quiz'],
 planner:['Planner','Plan your week','List subjects or chapters, separated by commas or new lines.','Physics, Algebra, Biology','Create a day-by-day timetable for the requested duration.','Quick timetable']
};
const mode=location.pathname.split('/')[1]||'ai';
const [label,title,intro,example,instruction,quick]=tools[mode];
document.title=label+' · FreeBatchPro AI';
for(const [id,[name]] of Object.entries(tools)){
 const a=document.createElement('a');
 a.href='/'+id+'/';a.textContent=name;
 if(mode===id)a.setAttribute('aria-current','page');
 $('nav').append(a);
}
$('h1').textContent=title;
$('#intro').textContent=intro;
const input=$('textarea'),status=$('[role=status]'),output=$('#result'),go=$('#go');
input.placeholder=example;
$('#photo').hidden=mode!=='doubt';
$('#time').hidden=mode!=='planner';
$('#local').hidden=!quick;
$('#local').textContent=quick||'';
go.textContent='Load AI & '+({test:'write questions',notes:'summarize',planner:'plan'}[mode]||'ask');
let history=[],worker,timer;
function card(heading,body){
 const box=document.createElement('article'),h=document.createElement('strong');
 h.textContent=heading;box.append(h,body);output.append(box);$('#clear').hidden=false;
 return box;
}
function reset(){
 output.replaceChildren();status.textContent='';history=[];$('#clear').hidden=true;
}
$('#clear').onclick=()=>{reset();input.value='';$('input[type=file]').value='';input.focus()};
function busy(value){
 for(const el of $('form').elements)el.disabled=value;
 $('#clear').disabled=value;
 if(!value)$('#cancel').hidden=true;
}
function quiz(lines){
 const used=new Set(),items=[];
 for(const line of lines){
  const word=(line.match(/[\p{L}\p{M}]{4,}/gu)||[]).sort((a,b)=>b.length-a.length).find(w=>!used.has(w.toLowerCase()));
  if(word && line.length>word.length+6){
   used.add(word.toLowerCase());items.push({word,line});
  }
  if(items.length===10)break;
 }
 if(items.length<3){status.textContent='Add at least three sentences with different keywords.';return}
 let correct=0,done=0;
 const score=()=>status.textContent=done+' of '+items.length+' answered · '+correct+' correct';
 score();
 items.forEach(({word,line},i)=>{
  const box=card('Question '+(i+1),line.replaceAll(word,'_____'));
  const choices=[word,items[(i+1)%items.length].word,items[(i+2)%items.length].word];
  while(choices.length){
   const btn=document.createElement('button');
   btn.textContent=choices.splice(Math.floor(Math.random()*choices.length),1)[0];
   btn.onclick=()=>{
    const ok=btn.textContent===word;
    for(const b of box.querySelectorAll('button'))b.disabled=true;
    box.append(ok?'✓ Correct':'Answer: '+word);done++;if(ok)correct++;score();
   };
   box.append(btn);
  }
 });
}
$('#local').onclick=()=>{
 if(!$('form').reportValidity())return;
 reset();
 const text=input.value.trim(),lines=text.split(/(?<=[.!?।])\s+|\n+/).filter(Boolean);
 if(!text){status.textContent='Enter study material first.';return}
 if(mode==='test')return quiz(lines);
 if(mode==='planner'){
  const topics=text.split(/[,\n]+/).map(x=>x.trim()).filter(Boolean);
  if(!topics.length){status.textContent='Enter a subject.';return}
  const days=+$('#days').value,minutes=+$('#minutes').value,review=Math.round(minutes/5);
  for(let i=0;i<days;i++){
   const focus=topics.filter((_,n)=>n%days===i).join(', ')||topics[i%topics.length];
   card('Day '+(i+1),focus+' · '+(minutes-review)+' min\nRecall and practice · '+review+' min');
  }
 }else{
  const words=s=>s.toLowerCase().match(/[\p{L}\p{M}]{4,}/gu)||[];
  const freq=new Map();
  for(const w of words(text))freq.set(w,(freq.get(w)||0)+1);
  const ranked=lines.map((line,i)=>({line,i,score:words(line).reduce((n,w)=>n+freq.get(w),0)/Math.sqrt(line.length)}));
  card('Key sentences',ranked.sort((a,b)=>b.score-a.score).slice(0,6).sort((a,b)=>a.i-b.i).map(x=>'• '+x.line).join('\n\n'));
 }
};
$('input[type=file]').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;
 reset();input.value='';
 if(file.size>6000000){status.textContent='Choose an image under 6 MB.';return}
 busy(true);status.textContent='Loading text scanner and reading photo…';
 try{
  const {default:ocr}=await import('https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/+esm');
  const result=await ocr.recognize(file,'eng');
  input.value=result.data.text.trim().slice(0,12000);
  status.textContent=input.value?'Check the scanned text before asking.':'No text found. Try a clearer crop.';
 }catch{status.textContent='Scan unavailable. Type the question instead.'}
 finally{busy(false)}
};
$('#cancel').onclick=()=>{
 clearTimeout(timer);worker?.terminate();worker=null;busy(false);
 status.textContent='AI stopped. Your question is still here.';
};
function failed(){
 clearTimeout(timer);worker?.terminate();worker=null;busy(false);
 status.textContent='AI could not load or respond. Check your connection and available memory, or try a shorter question.';
}
// Only handle complete, simple arithmetic questions. Never evaluate user code.
function calculate(text){
 const parsed=text.match(/^(?:what is |calculate |solve )?(-?\d{1,7})\s*([+*/×÷−-])\s*(-?\d{1,7})\s*(?:=|\?(?:\s*answer in one word\.?)?)?$/i);
 if(!parsed)return;
 const [,left,op,right]=parsed,a=Number(left),b=Number(right);
 const value={'+':a+b,'-':a-b,'−':a-b,'*':a*b,'×':a*b,'/':a/b,'÷':a/b}[op];
 return Number.isFinite(value)?a+' '+op+' '+b+' = '+value:'Division by zero is undefined.';
}
$('form').onsubmit=e=>{
 e.preventDefault();
 const text=input.value.trim();
 if(!text || text.length>3000){status.textContent='Enter 1–3,000 characters for AI.';return}
 if(mode!=='ai')reset();
 const computed=['ai','doubt'].includes(mode) && calculate(text);
 if(computed){
  status.textContent='Calculated on this device.';
  card('Calculator',computed);
  if(mode==='ai'){
   history.push({role:'user',content:text},{role:'assistant',content:computed});
   input.value='';
  }
  return;
 }
 const prompt=mode==='planner'?text+'; '+$('#days').value+' days, '+$('#minutes').value+' minutes per day':text;
 const messages=[{role:'system',content:'You are a study tutor. '+instruction+' Reply in '+$('select').value+'.'},...history.slice(-4),{role:'user',content:prompt}];
 busy(true);status.textContent=worker?'Thinking…':'Starting on-device AI…';
 try{
  worker??=new Worker('/ai/model.js',{type:'module'});
  worker.onerror=failed;
  $('#cancel').hidden=false;
  timer=setTimeout(failed,300000);
  worker.onmessage=({data})=>{
   if(data.progress){clearTimeout(timer);timer=setTimeout(failed,300000);status.textContent=data.progress;return}
   if(!data.answer?.trim())return failed();
   clearTimeout(timer);busy(false);status.textContent='';
   if(mode==='ai'){
    history.push(messages.at(-1),{role:'assistant',content:data.answer});
    card('You',text);input.value='';
   }
   card('AI draft · Verify facts and calculations',data.answer).scrollIntoView({block:'nearest'});
   go.textContent='Ask AI';
  };
  worker.postMessage(messages);
 }catch{failed()}
};
