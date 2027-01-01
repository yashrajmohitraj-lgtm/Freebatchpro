const $=s=>document.querySelector(s);
function make(tag,text,cls){
  const e=document.createElement(tag);
  if(text!=null)e.textContent=text;
  if(cls)e.className=cls;
  return e;
}
function button(text,click,cls){
  const b=make('button',text,cls);
  b.type='button'; b.onclick=click;
  return b;
}
const form=$('form'), out=$('#result'), statusLine=$('[role=status]'), submit=$('#generate');
function theme(mode){
  document.documentElement.dataset.theme=mode;
  $('#theme').textContent=mode==='dark'?'Light mode':'Dark mode';
}
try{theme(JSON.parse(localStorage.getItem('fbp_theme'))==='dark'?'dark':'light')}catch{}
$('#theme').onclick=()=>{
  const mode=document.documentElement.dataset.theme==='dark'?'light':'dark';
  theme(mode);
  try{localStorage.setItem('fbp_theme',JSON.stringify(mode))}catch{}
};

const grade=['Class','text','e.g. 10'];
const topic=['Topic or chapter','text','e.g. Laws of motion'];
const language=['Language',['English','Hindi','Hinglish']];
const tools={
 notes:['Notes','Notes maker','Make notes',[grade,['Subject','text','Physics'],topic,language,['Detail level',['Quick Revision','Detailed Notes']]],'Your notes and PDF download will appear here.'],
 doubt:['Doubt solver','Solve a doubt','Explain step by step',[['Question','textarea','Type a question or attach a photo'],['Photo (optional)','file'],language],'Get a worked solution and a highlighted answer.'],
 quiz:['Exam prep','Exam practice','Generate questions',[grade,topic,['Question count',['5','10','15']],['Type',['MCQ Quiz','2 & 5-Mark Subjective']],language],'Choose an interactive quiz or written practice.'],
 cards:['Flashcards','Flashcards & formulas','Create revision cards',[['Topic or pasted text','textarea','Enter a topic or paste your notes'],language],'Flip cards to review, then print your formula sheet.'],
 planner:['Planner','Daily study planner','Create timetable',[['Exam date','date'],['Subjects','text','Maths, Biology'],['Daily hours','number','2'],['Weak topics (optional)','textarea','Which areas need more practice?']],'Your plan and progress are saved in this browser.']
};
let mode,request;
const planKey='fbp-study-plan-v1';
function today(){
  const now=new Date();
  return new Date(now-now.getTimezoneOffset()*60000).toISOString().slice(0,10);
}
function busy(state){
  form.setAttribute('aria-busy',String(state));
  submit.disabled=state;
  submit.textContent=state?'Generating…':tools[mode][2];
}
function openTool(){
  request?.abort();request=null;
  const hash=location.hash.slice(1);
  mode=Object.hasOwn(tools,hash)?hash:'notes';
  $('nav').replaceChildren();
  for(const [key,[label]] of Object.entries(tools)){
    const b=button(label,()=>{location.hash=key});
    if(key===mode)b.setAttribute('aria-current','page');
    $('nav').append(b);
  }
  $('#heading').textContent=tools[mode][1];
  $('#fields').replaceChildren();
  for(const [name,type,placeholder] of tools[mode][3]){
    const label=make('label',name);
    const field=make(Array.isArray(type)?'select':type==='textarea'?'textarea':'input');
    if(Array.isArray(type))type.forEach(x=>field.add(new Option(x,x)));
    else if(type!=='textarea')field.type=type;
    if(placeholder)field.placeholder=placeholder;
    field.name=name;
    field.required=!name.includes('optional')&&name!=='Question';
    if(type==='date')field.min=today();
    if(type==='number')Object.assign(field,{min:0.5,max:24,step:0.5});
    if(type==='file')field.accept='image/png,image/jpeg,image/webp';
    if(type==='textarea'||type==='text')field.maxLength=type==='textarea'?10000:160;
    label.append(field);$('#fields').append(label);
  }
  busy(false);statusLine.textContent='';
  out.replaceChildren(make('p',tools[mode][4],'empty'));
  if(mode==='planner'){
    try{const saved=JSON.parse(localStorage.getItem(planKey));if(saved)showPlan(saved)}catch{}
  }
}
window.onhashchange=openTool;
openTool();

function list(values,tag='ul'){
  const ul=make(tag);
  for(const v of values)ul.append(make('li',v));
  return ul;
}
function renderNotes(data){
  const paper=make('div');
  paper.append(make('small','FreeBatchPro'),make('h2',data.title));
  for(const s of data.sections)paper.append(make('h3',s.heading),list(s.points));
  if(data.formulas.length)paper.append(make('h3','Formulas'),list(data.formulas));
  paper.append(make('h3','Key tips'),list(data.tips));
  const download=button('Download PDF',async()=>{
    download.disabled=true;
    try{
      const copy=paper.cloneNode(true);
      copy.className='export';
      await window.html2pdf().set({margin:13,filename:'FreeBatchPro-notes.pdf',
        html2canvas:{scale:2,backgroundColor:'#ffffff'},jsPDF:{unit:'mm',format:'a4',orientation:'portrait'},
        pagebreak:{mode:['css','legacy']}}).from(copy).save();
    }catch{download.textContent='PDF unavailable · Retry'}
    finally{download.disabled=false}
  });
  out.append(download,paper);
}
function exam(data,written){
  let answered=0,score=0;
  const counter=make('h2',written?'Written practice':'Answered 0 of '+data.questions.length);
  out.append(counter);
  data.questions.forEach((q,i)=>{
    const box=make('article');
    box.append(make('h3',(i+1)+'. '+q.question));
    if(written){
      const answer=make('p',q.answer,'highlight');answer.hidden=true;
      const toggle=button('Show Model Answer',()=>{
        answer.hidden=!answer.hidden;
        toggle.textContent=answer.hidden?'Show Model Answer':'Hide Model Answer';
        toggle.setAttribute('aria-expanded',String(!answer.hidden));
      });
      box.append(make('p',q.marks+' marks'),toggle,answer);
    }else{
      if(q.options.length!==4||!Number.isInteger(q.correct)||q.correct<0||q.correct>3)throw Error('Invalid quiz. Please regenerate.');
      q.options.forEach((option,j)=>{
        const b=button(option,()=>{
          const right=j===q.correct;
          answered++;if(right)score++;
          box.querySelectorAll('button').forEach((el,n)=>{
            el.disabled=true;
            if(n===q.correct)el.classList.add('correct');
          });
          if(!right)b.classList.add('wrong');
          box.append(make('p',(right?'Correct. ':'Correct answer — '+q.options[q.correct]+'. ')+q.explanation));
          counter.textContent=(answered===data.questions.length?'Final score ':'Score ')+score+' / '+data.questions.length+' · '+answered+' answered';
          if(answered===data.questions.length)out.append(make('h2',counter.textContent));
        },'choice');
        box.append(b);
      });
    }
    out.append(box);
  });
}
function cards(data){
  out.append(make('h2','Tap a card to flip'));
  for(const card of data.cards){
    const b=button(card.front,()=>{
      const flipped=b.getAttribute('aria-pressed')!=='true';
      b.setAttribute('aria-pressed',String(flipped));
      b.textContent=flipped?card.back:card.front;
    },'flip');
    out.append(b);
  }
  const sheet=make('div');sheet.id='sheet';
  sheet.append(make('h3','FreeBatchPro · Formula sheet'),list(data.formulas.slice(0,8)));
  out.append(sheet,button('Print formula sheet',()=>window.print()));
}
function persist(plan){
  try{localStorage.setItem(planKey,JSON.stringify(plan))}
  catch{statusLine.textContent='Storage unavailable. This timetable will only last until you leave the page.'}
}
function showPlan(plan){
  out.replaceChildren(make('h2','Exam · '+plan.exam));
  const days=plan.data.days;
  let cursor=0;
  const more=button('Show next 14 days',appendDays);
  function appendDays(){
    const end=Math.min(plan.count,cursor+14);
    for(;cursor<end;cursor++){
      const date=new Date(Date.parse(plan.start)+cursor*86400000).toISOString().slice(0,10);
      const box=make('article');
      box.append(make('h3',date));
      const tasks=cursor===plan.count-1&&plan.count>1 ? plan.data.revision : days[cursor%days.length].tasks;
      tasks.forEach((task,i)=>{
        const key=date+'-'+i;
        const label=make('label');
        const check=make('input');check.type='checkbox';check.checked=!!plan.done[key];
        check.onchange=()=>{plan.done[key]=check.checked;persist(plan)};
        label.append(check,' '+task);box.append(label);
      });
      out.append(box);
    }
    if(cursor<plan.count)out.append(more);else more.remove();
  }
  if(plan.count>7)out.append(make('p','The weekly rotation repeats until final revision.','hint'));
  appendDays();
}
async function photo(file){
  if(!file?.size)return;
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>12000000)
    throw Error('Choose a JPEG, PNG or WebP under 12 MB.');
  const bitmap=await createImageBitmap(file);
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  return {mimeType:'image/jpeg',data:canvas.toDataURL('image/jpeg',0.85).split(',')[1]};
}
form.onsubmit=async e=>{
  e.preventDefault();
  const controller=request=new AbortController();
  const timeout=setTimeout(()=>controller.abort(),65000);
  statusLine.textContent='';
  const inputs=new FormData(form);
  const fields=Object.fromEntries([...inputs].filter(([,v])=>typeof v==='string').map(([k,v])=>[k,v.trim()]));
  const tool=mode==='quiz'&&fields.Type.startsWith('2')?'written':mode;
  const start=today(),examDate=fields['Exam date'];
  const count=Math.max(1,(Date.parse(examDate)-Date.parse(start))/86400000);
  busy(true);
  try{
    const image=await photo(inputs.get('Photo (optional)'));
    if(tool==='doubt'&&!fields.Question&&!image)throw Error('Add a question or photo.');
    if(Object.entries(fields).some(([k,v])=>!v&&k!=='Question'&&!k.includes('optional')))throw Error('Fill in the required fields.');
    if(tool==='planner')fields['Rotation days']=Math.min(7,count);
    const res=await fetch('/api/ai',{method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({tool,prompt:JSON.stringify(fields),image}),signal:controller.signal});
    const result=await res.json();
    if(!result.success)throw Error(result.error||'Please try again.');
    const d=result.data;
    if(tool==='quiz'||tool==='written'){
      if(d.questions?.length!==Number(fields['Question count']))throw Error('Incomplete question set. Please retry.');
    }
    out.replaceChildren();
    if(tool==='notes')renderNotes(d);
    if(tool==='doubt')out.append(make('h2','Step by step'),list(d.steps,'ol'),make('h3','Final answer'),make('div',d.answer,'highlight'));
    if(tool==='quiz'||tool==='written')exam(d,tool==='written');
    if(tool==='cards')cards(d);
    if(tool==='planner'){
      if(!d.days?.length||!d.revision?.length)throw Error('Incomplete timetable. Please retry.');
      const plan={data:d,exam:examDate,start,count,done:{}};
      showPlan(plan);persist(plan);
    }
    out.focus();
    out.scrollIntoView({block:'start'});
  }catch(err){
    if(request===controller)statusLine.textContent=controller.signal.aborted?'Request timed out. Try again.':
      err instanceof SyntaxError||err instanceof TypeError?'Unable to load an answer. Please retry.':err.message;
  }finally{
    clearTimeout(timeout);
    if(request===controller)busy(false);
  }
};
