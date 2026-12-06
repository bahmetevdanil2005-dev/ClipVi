const navItems=[...document.querySelectorAll(".nav-item")];
const views=[...document.querySelectorAll(".view")];
if(window.lucide){window.lucide.createIcons({attrs:{"stroke-width":1.8}});}
window.addEventListener("load",()=>{if(window.lucide)window.lucide.createIcons({attrs:{"stroke-width":1.8}});});
function showView(name){
  views.forEach(view=>view.classList.toggle("active",view.id==="view-"+name));
  navItems.forEach(button=>button.classList.toggle("active",button.dataset.view===name));
  if(window.lucide)window.lucide.createIcons({attrs:{"stroke-width":1.8}});
  window.scrollTo({top:0,behavior:"smooth"});
}
navItems.forEach(button=>button.addEventListener("click",()=>{showView(button.dataset.view);if(button.dataset.view==="projects")renderSavedProjects();}));
const createButton=document.querySelector(".nav-create");
createButton.addEventListener("click",()=>{
  createButton.classList.remove("pulse");
  void createButton.offsetWidth;
  createButton.classList.add("pulse");
  window.setTimeout(()=>createButton.classList.remove("pulse"),600);
});
document.getElementById("open-internet").addEventListener("click",()=>showView("internet"));
let selectedFormat="vertical";
let selectedQuality="1080p";
function bindChoices(groupId,onSelect){
  const group=document.getElementById(groupId);
  group.querySelectorAll(".choice-button").forEach(button=>button.addEventListener("click",()=>{
    group.querySelectorAll(".choice-button").forEach(item=>{
      const active=item===button;
      item.classList.toggle("active",active);
      item.setAttribute("aria-pressed",String(active));
    });
    onSelect(button.dataset.value);
  }));
}
bindChoices("format-choices",value=>{
  selectedFormat=value;
  const ratio={vertical:"9:16",horizontal:"16:9",square:"1:1"}[value];
  document.getElementById("ratio-tag").textContent=ratio;
  document.getElementById("preview-stage").style.aspectRatio=ratio.replace(":"," / ");
});
bindChoices("quality-choices",value=>{selectedQuality=value;});
document.getElementById("start-project").addEventListener("click",createVideoProject);
const WORKER_URL="https://video-radar-api.bahmetevdanil2005.workers.dev";
let activeVideoProject=null;
let renderFrame=0;
const PROJECT_DB_NAME="clipvi-projects-v1";
function openProjectDB(){return new Promise((resolve,reject)=>{const request=indexedDB.open(PROJECT_DB_NAME,1);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains("projects"))db.createObjectStore("projects",{keyPath:"id"});};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function saveProjectRecord(project){const db=await openProjectDB();const record={...project,id:project.id||"project-"+Date.now(),savedAt:Date.now()};return new Promise((resolve,reject)=>{const tx=db.transaction("projects","readwrite");tx.objectStore("projects").put(record);tx.oncomplete=()=>{db.close();resolve(record);};tx.onerror=()=>{db.close();reject(tx.error);};});}
async function getSavedProjects(){const db=await openProjectDB();return new Promise((resolve,reject)=>{const request=db.transaction("projects","readonly").objectStore("projects").getAll();request.onsuccess=()=>{db.close();resolve((request.result||[]).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0)));};request.onerror=()=>{db.close();reject(request.error);};});}
async function restoreSavedProject(id){const all=await getSavedProjects();const project=all.find(item=>item.id===id);if(!project)throw new Error("Сохранённый проект не найден");activeVideoProject={...project,audioUrl:URL.createObjectURL(project.audioBlob)};openVideoEditor(activeVideoProject);}
async function renderSavedProjects(){const pane=document.getElementById("projects-content");if(!pane)return;let host=document.getElementById("clipvi-saved-projects");if(!host){host=document.createElement("div");host.id="clipvi-saved-projects";host.className="clipvi-saved-projects";pane.appendChild(host);}try{const projects=await getSavedProjects();host.innerHTML="";if(!document.getElementById("clipvi-project-card-style")){const style=document.createElement("style");style.id="clipvi-project-card-style";style.textContent=".clipvi-saved-projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;margin-top:22px}.clipvi-project-card{padding:20px;border-radius:18px}.clipvi-project-card h3{margin:0 0 8px;font-size:18px}.clipvi-project-card p{opacity:.68;font-size:13px;margin:0 0 16px}.clipvi-project-card .primary-button{width:100%}";document.head.appendChild(style);}const empty=pane.querySelector(".projects-empty");if(empty)empty.hidden=projects.length>0;const count=pane.querySelector(".workspace-count");if(count)count.innerHTML='<i data-lucide="folder-check"></i> '+projects.length+' проектов';projects.forEach(project=>{const card=document.createElement("article");card.className="glass clipvi-project-card";const name=document.createElement("h3");name.textContent=project.title||"Без названия";const info=document.createElement("p");info.textContent="Сохранено · "+new Date(project.savedAt||project.createdAt||Date.now()).toLocaleString("ru-RU");const open=document.createElement("button");open.type="button";open.className="primary-button";open.textContent="Открыть проект";open.addEventListener("click",()=>restoreSavedProject(project.id).catch(error=>showError("Не удалось открыть проект",error)));card.append(name,info,open);host.appendChild(card);});if(window.lucide)window.lucide.createIcons({attrs:{"stroke-width":1.8}});}catch(error){showError("Не удалось загрузить сохранённые проекты",error);}}
function pcmToWav(base64,sampleRate=24000){
  const binary=atob(base64),pcm=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)pcm[i]=binary.charCodeAt(i);
  const buffer=new ArrayBuffer(44+pcm.length),view=new DataView(buffer);
  const write=(offset,value)=>{for(let i=0;i<value.length;i++)view.setUint8(offset+i,value.charCodeAt(i));};
  write(0,"RIFF");view.setUint32(4,36+pcm.length,true);write(8,"WAVE");write(12,"fmt ");
  view.setUint32(16,16,true);view.setUint16(20,1,true);view.setUint16(22,1,true);
  view.setUint32(24,sampleRate,true);view.setUint32(28,sampleRate*2,true);
  view.setUint16(32,2,true);view.setUint16(34,16,true);write(36,"data");view.setUint32(40,pcm.length,true);
  new Uint8Array(buffer,44).set(pcm);
  return new Blob([buffer],{type:"audio/wav"});
}

function buildLibraryAssetPlan(topic,segments){
 const text=(topic+" "+(segments||[]).map(x=>x.text||"").join(" ")).toLowerCase();
 const rules=[
  {k:["искусственн","нейросет","робот","алгоритм","технолог","компьютер","цифров"],i:"robot",b:"Матрица-лава",a:"Вращающиеся лучи",f:"Запрос к AI"},
  {k:["космос","планет","звезд","вселен","спутник"],i:"satellite-variant",b:"Гиперпрыжок",a:"Кольцо",f:"Кольцо прогресса"},
  {k:["природ","эколог","климат","лес","растен","животн","океан"],i:"leaf",b:"Аврора-поток",a:"Градиентный текст",f:"Знаете ли вы"},
  {k:["спорт","футбол","баскетбол","теннис","олимпи"],i:"trophy",b:"Пульс из центра",a:"Объёмный Pop",f:"Счётчик"},
  {k:["здоров","медицин","врач","сердц","организм"],i:"heart-pulse",b:"Пульс из центра",a:"Кольцо",f:"Кольцо прогресса"},
  {k:["эконом","финанс","деньг","бизнес","рынок","инвестиц","продаж"],i:"chart-line",b:"Волновая матрица",a:"Линия со свечением",f:"Линия тренда"},
  {k:["политик","государств","выбор","закон","президент"],i:"bank",b:"Диагональные полосы",a:"Маркер сбоку",f:"VS сравнение"},
  {k:["истори","войн","древн","цивилизац","прошл","эпох"],i:"book-open-variant",b:"Плавный градиент",a:"Мягкие скобки",f:"Дорожная карта"},
  {k:["образован","школ","обучен","наук","учен","студент"],i:"school",b:"Сетка вниз",a:"Градиентный текст",f:"Шаги"},
  {k:["музык","песн","звук","артист","концерт"],i:"music",b:"Волновой перелив",a:"Неоновое свечение",f:"Плеер"},
  {k:["путешеств","страна","город","туризм","географ"],i:"earth",b:"Аврора-поток",a:"Лучи со свечением",f:"Карусель по дуге"},
  {k:["автомобил","машин","транспорт","электромобил"],i:"car",b:"Гиперпрыжок",a:"Объёмный Pop",f:"До / После"},
  {k:["новост","медиа","журналист","интернет","соцсет"],i:"newspaper",b:"Бинарный дождь",a:"Линия со свечением",f:"Уведомление"}
 ];
 const hit=rules.find(r=>r.k.some(k=>text.includes(k)))||{i:"lightbulb",b:"Плавный градиент",a:"Градиентный текст",f:"Знаете ли вы"};
 const icon=(iconItems||[]).find(x=>x.name===hit.i)||{name:"lightbulb",category:"Безопасность и символы"};
 const infographics=["До / После","Счётчик","Кольцо прогресса","Столбцы роста","Линия тренда","VS сравнение","Чек-лист","Шаги","Отзыв","Рейтинг","Горизонтальные полосы","Рост %","Плашка с именем","Уведомление","Цена со скидкой","Таймер","Знаете ли вы","Круговая доля","Воронка","Лайки","Таймер подробный","Дорожная карта","Пункты","Обозначения","Платёжная карта","Операции","Статус этапов","Спидометр","Поиск в браузере","Запрос к AI","Терминал","Мессенджер","Плеер","Карусель по дуге","Колода","Колесо выбора","Встречные ленты","Шторка","Колесо тарифов","Одометр","Слот-ролики","Колесо даты","Круговая шторка","Диагональная шторка","Жалюзи","Сплит","Барабан","Колесо этапов","Колесо месяцев","Ленты отзывов","Вертикальные ленты","Слот-цифры","Слот-слова","Колесо времени","Колесо услуг","Колесо иконок","Колода отзывов","Колода карт","Колода уведомлений"];
 return {background:backgroundNames.includes(hit.b)?hit.b:"Плавный градиент",icon:icon.name,iconCategory:icon.category,accent:accentNames.includes(hit.a)?hit.a:"Градиентный текст",infographic:infographics.includes(hit.f)?hit.f:"Знаете ли вы"};
}
async function createVideoProject(){
  const title=document.getElementById("video-title").value.trim();
  const prompt=document.getElementById("video-topic").value.trim();
  if(!title){document.getElementById("video-title").focus();toast("Укажите название видео");return;}
  if(!prompt){document.getElementById("video-topic").focus();toast("Опишите тему видео");return;}
  const button=document.getElementById("start-project");
  button.disabled=true;button.innerHTML="<span>Создаём сценарий и озвучку…</span><span>◌</span>";
  try{
    const seconds=Number(document.getElementById("video-duration").value)||40;
    const scriptResponse=await fetch(WORKER_URL+"/script",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,tone:"документальный, живой и динамичный",seconds,bgs:["Сетка вниз","Лучи из центра","Пульс из центра","Аврора-поток"]})}).catch(()=>{throw new Error("Не удаётся подключиться к серверу ClipVi. Проверьте публикацию Cloudflare Worker и его адрес.")});
    const scriptData=await scriptResponse.json().catch(()=>({}));
    if(!scriptResponse.ok)throw new Error(scriptData.error||"Не удалось создать сценарий");
    if(!Array.isArray(scriptData.segments)||!scriptData.segments.length)throw new Error("Worker вернул пустой сценарий");
    const narration=scriptData.segments.map(s=>s.text).join(" ");
    const libraryPlan=buildLibraryAssetPlan(prompt,scriptData.segments);
    button.innerHTML="<span>Создаём озвучку…</span><span>◌</span>";
    const voiceResponse=await fetch(WORKER_URL+"/tts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:narration,voice:"Kore"})}).catch(()=>{throw new Error("Сервер ClipVi недоступен при создании озвучки. Проверьте Cloudflare Worker.")});
    const voiceData=await voiceResponse.json().catch(()=>({}));
    if(!voiceResponse.ok)throw new Error(voiceData.error||"Не удалось создать озвучку");
    if(!voiceData.pcm)throw new Error("Worker не вернул аудиодорожку");
    const audioBlob=pcmToWav(voiceData.pcm,voiceData.sampleRate||24000);
    activeVideoProject={id:"project-"+Date.now(),title,format:selectedFormat,quality:selectedQuality,script:scriptData,libraryPlan,audioBlob,audioUrl:URL.createObjectURL(audioBlob),createdAt:Date.now()};
    await saveProjectRecord(activeVideoProject);
    localStorage.setItem("clipvi-current-project",JSON.stringify({id:activeVideoProject.id,title,format:selectedFormat,quality:selectedQuality,script:scriptData,libraryPlan,createdAt:activeVideoProject.createdAt}));
    await renderSavedProjects();
    openVideoEditor(activeVideoProject);
    toast("Сценарий и озвучка готовы");
  }catch(error){
    toast(String(error.message||error).slice(0,180));
  }finally{
    button.disabled=false;button.innerHTML="<span>Создать видео</span><span>→</span>";
  }
}
function openVideoEditor(project){
  let view=document.getElementById("view-editor");
  if(!view){
    view=document.createElement("section");view.className="view editor-view";view.id="view-editor";
    document.getElementById("main-content").appendChild(view);
  }
  views.push(view);
  view.innerHTML="";
  const heading=document.createElement("div");heading.className="eyebrow";heading.textContent="VIDEO EDITOR";
  const title=document.createElement("h1");title.textContent=project.title;
  const lead=document.createElement("p");lead.className="lead";lead.textContent="Сценарий, озвучка и анимированные субтитры готовы к просмотру.";
  const layout=document.createElement("div");layout.className="editor-layout";
  const preview=document.createElement("section");preview.className="glass editor-preview";
  const canvas=document.createElement("canvas");canvas.className="video-canvas";
  const controls=document.createElement("div");controls.className="editor-controls";
  const play=document.createElement("button");play.className="primary-button editor-play";play.textContent="▶ Воспроизвести";
  const exportButton=document.createElement("button");exportButton.className="editor-export";exportButton.textContent="Скачать видео";
  const status=document.createElement("p");status.className="editor-status";status.textContent="Предпросмотр готов · экспорт в WebM";
  controls.append(play,exportButton);preview.append(canvas,controls,status);
  const side=document.createElement("section");side.className="glass editor-script";
  const scriptHead=document.createElement("h2");scriptHead.textContent="Сценарий";
  const segmentList=document.createElement("div");segmentList.className="editor-segments";
  project.script.segments.forEach((segment,index)=>{
    const item=document.createElement("article");item.className="editor-segment";
    const number=document.createElement("span");number.textContent=String(index+1).padStart(2,"0");
    const copy=document.createElement("p");copy.textContent=segment.text;
    item.append(number,copy);segmentList.appendChild(item);
  });
  const audio=document.createElement("audio");audio.src=project.audioUrl;audio.preload="auto";audio.className="editor-audio";audio.controls=true;
  const plan=project.libraryPlan||{background:"Плавный градиент",icon:"lightbulb",accent:"Градиентный текст",infographic:"Знаете ли вы"};
  const assetSummary=document.createElement("div");assetSummary.className="editor-asset-summary";
  [["Фон",plan.background],["Иконка",plan.icon],["Анимация",plan.accent],["Инфографика",plan.infographic]].forEach(([label,value])=>{const chip=document.createElement("span");chip.className="editor-asset-chip";chip.textContent=label+": "+value;assetSummary.appendChild(chip);});
  side.append(scriptHead,assetSummary,segmentList,audio);layout.append(preview,side);view.append(heading,title,lead,layout);
  showView("editor");
  setupVideoCanvas(canvas,project,audio,play,exportButton,status);
}
function setupVideoCanvas(canvas,project,audio,playButton,exportButton,status){
  if(renderFrame)cancelAnimationFrame(renderFrame);
  const ctx=canvas.getContext("2d"),size=project.format==="horizontal"?[1920,1080]:project.format==="square"?[1080,1080]:[1080,1920];
  canvas.width=size[0];canvas.height=size[1];
  const segments=project.script.segments;
  const wordCounts=segments.map(s=>Math.max(1,s.text.split(/\s+/).length));
  const total=wordCounts.reduce((a,b)=>a+b,0);
  let boundaries=[],cursor=0;
  segments.forEach((s,i)=>{const start=cursor;cursor+=wordCounts[i]/total;boundaries.push({index:i,start,end:cursor,text:s.text,words:s.text.split(/\s+/).filter(Boolean)});});

  const plan=project.libraryPlan||{background:"Плавный градиент",icon:"lightbulb",accent:"Градиентный текст",infographic:"Знаете ли вы"};
  let iconImage=null;
  fetch("https://api.iconify.design/mdi/"+encodeURIComponent(plan.icon)+".svg?color=%23ffffff").then(r=>r.ok?r.blob():Promise.reject()).then(blob=>{const url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{iconImage=img;URL.revokeObjectURL(url);paint(audio.currentTime||0);};img.src=url;}).catch(()=>{});
  function paintBackground(w,h,time,backgroundName){
    const g=ctx.createLinearGradient(0,0,w,h);g.addColorStop(0,"#050914");g.addColorStop(.5,"#102d50");g.addColorStop(1,"#02050c");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
    const n=backgroundName||plan.background,t=time;
    if(["Матрица-лава","Точечная лава","Волновая матрица"].includes(n)){for(let y=0;y<28;y++)for(let x=0;x<18;x++){const q=Math.sin(x*.48+y*.31+t)+Math.cos(x*.26-y*.43-t*.7);ctx.fillStyle="rgba(66,153,225,"+(.08+Math.max(0,q)*.12)+")";ctx.beginPath();ctx.arc((x+.5)*w/18,(y+.5)*h/28,w*.004*(1+Math.max(0,q)),0,Math.PI*2);ctx.fill();}}
    else if(["Бинарный дождь","Линейный дождь"].includes(n)){ctx.font=Math.max(12,w*.018)+"px monospace";ctx.fillStyle="rgba(115,190,255,.25)";for(let x=0;x<w;x+=34){const y=(x*83+t*95)%(h+200)-100;for(let j=0;j<7;j++)ctx.fillText((x+j+Math.floor(t*4))%2?"1":"0",x,y+j*24);}}
    else if(["Лучи из центра","Гиперпрыжок"].includes(n)){ctx.save();ctx.translate(w/2,h*.42);ctx.strokeStyle="rgba(106,174,255,.2)";for(let i=0;i<48;i++){const a=i*Math.PI/24+t*.04;ctx.beginPath();ctx.moveTo(Math.cos(a)*w*.08,Math.sin(a)*w*.08);ctx.lineTo(Math.cos(a)*w*.8,Math.sin(a)*h*.8);ctx.stroke();}ctx.restore();}
    else if(n==="Пульс из центра"){ctx.strokeStyle="rgba(86,160,255,.25)";for(let i=0;i<7;i++){ctx.beginPath();ctx.arc(w/2,h*.4,(t*75+i*w*.11)%(w*.75),0,Math.PI*2);ctx.stroke();}}
    else if(["Диагональные полосы","Сетка вниз"].includes(n)){ctx.strokeStyle="rgba(111,174,255,.16)";for(let x=-h;x<w+h;x+=Math.max(28,w*.045)){ctx.beginPath();if(n==="Сетка вниз"){ctx.moveTo(x,0);ctx.lineTo(x,h);}else{ctx.moveTo(x+t*35,0);ctx.lineTo(x-h+t*35,h);}ctx.stroke();}}
    else {const glow=ctx.createRadialGradient(w/2,h*.36,0,w/2,h*.36,w*.8);glow.addColorStop(0,"rgba(35,110,210,.32)");glow.addColorStop(1,"rgba(0,0,0,0)");ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);if(["Аврора-поток","Волновой перелив"].includes(n)){for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(0,h*(.2+i*.13));for(let x=0;x<=w;x+=w/24)ctx.lineTo(x,h*(.2+i*.13)+Math.sin(x/w*5+t+i)*h*.035);ctx.strokeStyle="rgba(70,160,230,.16)";ctx.lineWidth=h*.03;ctx.stroke();}}}
  }
  function paint(time){
    const w=canvas.width,h=canvas.height,progress=Math.max(0,Math.min(1,time/Math.max(audio.duration||1,1)));
    const active=boundaries.find(x=>progress>=x.start&&progress<x.end)||boundaries[boundaries.length-1],local=active?Math.max(0,(progress-active.start)/(active.end-active.start)):0;
    const bgList=backgroundNames.filter(name=>name!==plan.background);
    const bgName=active?(active.index===0?plan.background:bgList[(active.index-1)%Math.max(1,bgList.length)]):plan.background;
    paintBackground(w,h,time,bgName);
    const segmentFade=active?Math.min(1,local/.16,(1-local)/.16):1;
    ctx.fillStyle="rgba(255,255,255,"+(1-Math.max(0,segmentFade))*.16+")";ctx.fillRect(0,0,w,h);
    ctx.fillStyle="#a9d0ff";ctx.font="700 "+Math.round(w*.018)+"px Montserrat, sans-serif";ctx.textAlign="center";ctx.fillText((project.script.title||project.title).toLocaleUpperCase("ru-RU"),w/2,h*.09);
    if(iconImage){const iw=w*.13,ih=iw*(iconImage.height/iconImage.width||1);ctx.drawImage(iconImage,(w-iw)/2,h*.24,iw,ih);}

    const panelW=w*.78,panelH=h*.19,px=(w-panelW)/2,py=h*.4;
    ctx.save();ctx.fillStyle="rgba(5,13,27,.76)";ctx.strokeStyle="rgba(132,185,255,.46)";ctx.lineWidth=Math.max(1,w*.0015);ctx.beginPath();ctx.roundRect(px,py,panelW,panelH,w*.025);ctx.fill();ctx.stroke();
    ctx.fillStyle="#a9d0ff";ctx.textAlign="left";ctx.font="800 "+Math.round(w*.017)+"px Montserrat, sans-serif";ctx.fillText(plan.infographic.toUpperCase(),px+panelW*.06,py+panelH*.23);
    const facts=(project.script.segments||[]).slice(0,3).map((seg,i)=>seg.text.split(/[.!?]/)[0].slice(0,42).toLocaleUpperCase("ru-RU"));
    const kind=plan.infographic,centerX=px+panelW*.5,centerY=py+panelH*.64;
    if(["Кольцо прогресса","Круговая доля","Рейтинг","Спидометр"].includes(kind)){
      const radius=panelH*.25,progress=.62+.18*Math.sin(time*.7);
      ctx.beginPath();ctx.arc(centerX,centerY,radius,0,Math.PI*2);ctx.strokeStyle="rgba(255,255,255,.14)";ctx.lineWidth=Math.max(5,w*.012);ctx.stroke();
      ctx.beginPath();ctx.arc(centerX,centerY,radius,-Math.PI/2,-Math.PI/2+Math.PI*2*progress);ctx.strokeStyle="#68adff";ctx.lineWidth=Math.max(5,w*.012);ctx.lineCap="round";ctx.stroke();
      ctx.fillStyle="#fff";ctx.textAlign="center";ctx.font="800 "+Math.round(w*.032)+"px Montserrat, sans-serif";ctx.fillText(Math.round(progress*100)+"%",centerX,centerY+radius*.22);
      ctx.font="600 "+Math.round(w*.014)+"px Montserrat, sans-serif";ctx.fillStyle="#b7d8ff";ctx.fillText(facts[0]||"Ключевой показатель",centerX,py+panelH*.92);
    }else if(["Столбцы роста","Линия тренда","Рост %","Горизонтальные полосы","Одометр"].includes(kind)){
      const values=[.36,.62,.48,.86,.72],baseY=py+panelH*.86,barW=panelW*.09,gap=panelW*.055;
      if(kind==="Линия тренда"){ctx.beginPath();values.forEach((v,i)=>{const xx=px+panelW*.13+i*(barW+gap),yy=baseY-v*panelH*.54;if(i===0)ctx.moveTo(xx,yy);else ctx.lineTo(xx,yy);});ctx.strokeStyle="#79b8ff";ctx.lineWidth=Math.max(3,w*.006);ctx.stroke();}
      values.forEach((v,i)=>{const xx=px+panelW*.13+i*(barW+gap),hh=v*panelH*.54;ctx.fillStyle="rgba(95,164,255,"+(.42+i*.1)+")";ctx.fillRect(xx,baseY-hh,barW,hh);});
      ctx.fillStyle="#fff";ctx.textAlign="left";ctx.font="600 "+Math.round(w*.013)+"px Montserrat, sans-serif";ctx.fillText(facts[0]||"Динамика показателя",px+panelW*.7,py+panelH*.66,panelW*.25);
    }else if(["Шаги","Дорожная карта","Чек-лист","Пункты","Статус этапов"].includes(kind)){
      facts.forEach((fact,i)=>{const yy=py+panelH*(.43+i*.2),xx=px+panelW*.1;ctx.beginPath();ctx.arc(xx,yy-3,w*.012,0,Math.PI*2);ctx.fillStyle=i===0?"#8bc2ff":"rgba(139,194,255,.5)";ctx.fill();ctx.fillStyle="#fff";ctx.textAlign="left";ctx.font="600 "+Math.round(w*.015)+"px Montserrat, sans-serif";ctx.fillText(fact,xx+w*.035,yy,panelW*.78);if(i<2){ctx.strokeStyle="rgba(139,194,255,.3)";ctx.beginPath();ctx.moveTo(xx,yy+panelH*.07);ctx.lineTo(xx,yy+panelH*.15);ctx.stroke();}});
    }else if(["VS сравнение","До / После","Сплит"].includes(kind)){
      const gap=panelW*.06,cw=panelW*.38,ch=panelH*.48,yy=py+panelH*.4;
      [[px+panelW*.07,"ДО",facts[0]||"Исходная точка"],[px+panelW*.55,"ПОСЛЕ",facts[1]||"Новый результат"]].forEach(([xx,label,copy],i)=>{ctx.fillStyle=i?"rgba(65,145,235,.34)":"rgba(255,255,255,.08)";ctx.beginPath();ctx.roundRect(xx,yy,cw,ch,w*.012);ctx.fill();ctx.fillStyle="#8fc2ff";ctx.font="800 "+Math.round(w*.015)+"px Montserrat, sans-serif";ctx.fillText(label,xx+w*.018,yy+ch*.3);ctx.fillStyle="#fff";ctx.font="600 "+Math.round(w*.014)+"px Montserrat, sans-serif";ctx.fillText(copy,xx+w*.018,yy+ch*.7,cw-w*.035);});
    }else if(kind==="Плеер"){
      ctx.fillStyle="#fff";ctx.font="600 "+Math.round(w*.015)+"px Montserrat, sans-serif";ctx.fillText(facts[0]||"Аудиодорожка",px+panelW*.08,py+panelH*.5);
      for(let i=0;i<32;i++){const xx=px+panelW*(.08+i*.026),hh=(.08+Math.abs(Math.sin(i*.7+time*2))*.2)*panelH;ctx.fillStyle="rgba(105,175,255,.8)";ctx.fillRect(xx,py+panelH*.8-hh/2,w*.008,hh);}
    }else{
      facts.forEach((fact,i)=>{const yy=py+panelH*(.45+i*.2);ctx.fillStyle="#69adff";ctx.beginPath();ctx.arc(px+panelW*.09,yy-4,w*.009,0,Math.PI*2);ctx.fill();ctx.fillStyle="#fff";ctx.font="600 "+Math.round(w*.015)+"px Montserrat, sans-serif";ctx.textAlign="left";ctx.fillText(fact,px+panelW*.14,yy,panelW*.78);});
    }
    ctx.restore();
    const words=active?.words||[];
    const pairCount=Math.max(1,Math.ceil(words.length/2));
    const pairIndex=Math.min(Math.max(0,words.length-1),Math.floor(local*pairCount)*2);
    const shown=words.slice(pairIndex,pairIndex+2).map(word=>word.toLocaleUpperCase("ru-RU"));
    const stopWords=new Set(["ЭТО","ЭТОТ","ЭТА","ЭТИ","ИЛИ","ДЛЯ","ЧТО","КАК","ПРИ","НАД","ПОД","ЕГО","ЕЕ","ЕЁ","ОНИ","ОНА","ОНО","МЫ","ВЫ","ТАК","УЖЕ","ЕЩЕ","ЕЩЁ","БЫТЬ","БЫЛ","БЫЛА","БЫЛИ","БУДЕТ","МОЖЕТ","МОЖНО","КОГДА","ГДЕ","ПОТОМ","ТАКЖЕ","ОЧЕНЬ","БОЛЕЕ","МЕНЕЕ","СРЕДИ","ЧЕРЕЗ","ПОСЛЕ","ПЕРЕД","ЕСЛИ","ПОТОМУ","ЧТОБЫ","КОТОРЫЙ","КОТОРАЯ","КОТОРЫЕ","ВСЕГО","ПОЧТИ"]);
    const isKeyword=word=>{const clean=word.toLocaleUpperCase("ru-RU").replace(/[^\\p{L}\\p{N}-]/gu,"");return (clean.length>=6&&!stopWords.has(clean))||/\\d/.test(clean);};
    const layoutIndex=((active?.index||0)*7+3)%9;
    const grids=[
      [.5,.2],[.5,.5],[.5,.8],[.22,.3],[.78,.3],[.22,.68],[.78,.68],[.5,.34],[.5,.66]
    ];
    const target=grids[layoutIndex],layoutX=w*target[0],layoutY=h*target[1];
    const fade=Math.min(1,local/.12,(1-local)/.12),enter=Math.max(0,Math.min(1,local/.14));
    const font=Math.round(w*(project.format==="horizontal"?.064:.078));
    ctx.save();ctx.font="900 "+font+"px Montserrat, sans-serif";ctx.textAlign="center";ctx.textBaseline="middle";
    const space=font*.55,measured=shown.map(word=>({word,keyword:isKeyword(word)}));
    let fittedFont=font;
    const measure=()=>measured.reduce((sum,item)=>sum+ctx.measureText(item.word).width,0)+Math.max(0,measured.length-1)*space;
    let totalWidth=measure();
    while(totalWidth>w*.88&&fittedFont>w*.035){fittedFont*=.92;ctx.font="900 "+Math.round(fittedFont)+"px Montserrat, sans-serif";totalWidth=measure();}
    const lineY=layoutY+(1-enter)*font*.28,alpha=Math.max(0,fade);
    let x=layoutX-totalWidth/2;
    measured.forEach(item=>{
      const tw=ctx.measureText(item.word).width,center=x+tw/2;
      ctx.save();ctx.globalAlpha=alpha;
      if(item.keyword){
        const style=plan.accent||"Градиентный текст";
        ctx.shadowColor="#4d9dff";
        if(["Неоновое свечение","Лучи со свечением","Линия со свечением"].includes(style))ctx.shadowBlur=fittedFont*.7;
        if(style==="Маркер сбоку"){ctx.fillStyle="rgba(75,156,255,.92)";ctx.fillRect(x-fittedFont*.16,lineY-fittedFont*.52,fittedFont*.09,fittedFont*1.04);}
        if(style==="Кольцо"){ctx.strokeStyle="rgba(115,180,255,.95)";ctx.lineWidth=Math.max(3,fittedFont*.055);ctx.beginPath();ctx.arc(center,lineY,fittedFont*.82,0,Math.PI*2);ctx.stroke();}
        if(["Классические лучи","Лучи со свечением","Вращающиеся лучи"].includes(style)){ctx.save();ctx.translate(center,lineY);ctx.rotate(style==="Вращающиеся лучи"?time*.9:0);ctx.strokeStyle="rgba(125,185,255,.8)";ctx.lineWidth=Math.max(2,fittedFont*.035);for(let ray=0;ray<12;ray++){const angle=ray*Math.PI/6;ctx.beginPath();ctx.moveTo(Math.cos(angle)*(tw*.58+fittedFont*.16),Math.sin(angle)*(fittedFont*.58));ctx.lineTo(Math.cos(angle)*(tw*.58+fittedFont*.48),Math.sin(angle)*(fittedFont*1.1));ctx.stroke();}ctx.restore();}
        if(style==="Заливка цветом"||style==="Объёмный Pop"){ctx.fillStyle="rgba(65,139,235,.92)";ctx.beginPath();ctx.roundRect(x-fittedFont*.12,lineY-fittedFont*.58,tw+fittedFont*.24,fittedFont*1.16,fittedFont*.2);ctx.fill();}
        if(style==="Линия со свечением"){ctx.fillStyle="#6caeff";ctx.fillRect(x,lineY+fittedFont*.62,tw,fittedFont*.05);}
        if(style==="Градиентный текст"||style==="Неоновое свечение"){const grad=ctx.createLinearGradient(x,lineY,x+tw,lineY);grad.addColorStop(0,"#fff");grad.addColorStop(.5,"#9ccaff");grad.addColorStop(1,"#fff");ctx.fillStyle=grad;}else if(style!=="Заливка цветом"&&style!=="Объёмный Pop")ctx.fillStyle="#fff";
        if(style==="Мягкие скобки"){ctx.fillStyle="#8fc2ff";ctx.fillText("‹ "+item.word+" ›",center,lineY);}else{ctx.lineWidth=fittedFont*.14;ctx.strokeStyle="rgba(0,0,0,.86)";ctx.strokeText(item.word,center,lineY);ctx.fillText(item.word,center,lineY);}
        if(style==="Объёмный Pop"){ctx.fillStyle="rgba(255,255,255,.55)";ctx.fillText(item.word,center-fittedFont*.035,lineY-fittedFont*.04);}
      }else{ctx.fillStyle="#fff";ctx.shadowColor="rgba(0,0,0,.8)";ctx.shadowBlur=fittedFont*.18;ctx.fillText(item.word,center,lineY);}
      ctx.restore();x+=tw+space;
    });
    ctx.restore();
    ctx.fillStyle="rgba(255,255,255,.55)";ctx.font="600 "+Math.round(w*.014)+"px Montserrat, sans-serif";ctx.fillText("CLIPVI · "+bgName,w/2,h*.94);
  }
  function frame(){paint(audio.currentTime||0);if(!audio.paused&&!audio.ended)renderFrame=requestAnimationFrame(frame);}
  audio.addEventListener("loadedmetadata",()=>paint(0),{once:true});
  audio.addEventListener("timeupdate",()=>paint(audio.currentTime));
  playButton.addEventListener("click",async()=>{if(audio.paused){try{await audio.play();playButton.textContent="Ⅱ Пауза";frame();}catch(e){status.textContent="Не удалось воспроизвести аудио";}}else{audio.pause();playButton.textContent="▶ Продолжить";}});
  audio.addEventListener("ended",()=>{playButton.textContent="▶ Повторить";paint(0);});
  paint(0);
  if(document.fonts?.ready)document.fonts.ready.then(()=>paint(audio.currentTime||0));
  exportButton.addEventListener("click",async()=>{
    if(!window.MediaRecorder||!canvas.captureStream){status.textContent="Экспорт видео не поддерживается этим браузером";return;}
    exportButton.disabled=true;status.textContent="Записываем видео в реальном времени…";
    try{
      audio.pause();audio.currentTime=0;
      const videoStream=canvas.captureStream(30),audioStream=audio.captureStream?audio.captureStream():audio.mozCaptureStream();
      if(!audioStream)throw new Error("Браузер не позволяет записать аудиодорожку");
      const stream=new MediaStream([...videoStream.getVideoTracks(),...audioStream.getAudioTracks()]);
      const mime=["video/webm;codecs=vp9,opus","video/webm;codecs=vp8,opus","video/webm"].find(type=>MediaRecorder.isTypeSupported(type))||"";
      const recorder=new MediaRecorder(stream,mime?{mimeType:mime}:undefined),chunks=[];
      recorder.ondataavailable=event=>{if(event.data.size)chunks.push(event.data);};
      const finished=new Promise(resolve=>{recorder.onstop=()=>resolve(new Blob(chunks,{type:recorder.mimeType||"video/webm"}));});
      recorder.start(500);await audio.play();frame();
      await new Promise(resolve=>audio.addEventListener("ended",resolve,{once:true}));
      recorder.stop();const blob=await finished;
      const url=URL.createObjectURL(blob),link=document.createElement("a");link.href=url;link.download=(project.title.replace(/[^\p{L}\p{N}-]+/gu,"-")||"clipvi-video")+".webm";link.click();
      setTimeout(()=>URL.revokeObjectURL(url),60000);status.textContent="Видео экспортировано · WebM";
    }catch(error){status.textContent="Ошибка экспорта — подробности сохранены";showError("Не удалось экспортировать видео",error);}
    finally{exportButton.disabled=false;audio.pause();playButton.textContent="▶ Воспроизвести";}
  });
}
document.querySelectorAll(".source-tab").forEach(button=>button.addEventListener("click",()=>{
  document.querySelectorAll(".source-tab").forEach(tab=>tab.classList.toggle("active",tab===button));
  toast("Подключение поиска будет на следующем этапе");
}));
document.getElementById("search-button").addEventListener("click",()=>{
  const query=document.getElementById("internet-query").value.trim();
  if(!query){document.getElementById("internet-query").focus();return;}
  toast("Поиск пока не подключён — это следующий этап");
});
document.getElementById("internet-query").addEventListener("keydown",event=>{if(event.key==="Enter")document.getElementById("search-button").click();});
document.addEventListener("pointermove",event=>{
  const panel=event.target.closest&&event.target.closest(".glass");
  if(!panel)return;
  const rect=panel.getBoundingClientRect();
  panel.style.setProperty("--mx",(event.clientX-rect.left)+"px");
  panel.style.setProperty("--my",(event.clientY-rect.top)+"px");
});
let toastTimer;
function showError(message,error){
 const details=[String(message||"Неизвестная ошибка"),error?.stack||error?.message||""].filter(Boolean).join("\\n\\n");
 let panel=document.getElementById("clipvi-error-panel");
 if(!panel){
  panel=document.createElement("section");panel.id="clipvi-error-panel";panel.setAttribute("role","alert");panel.setAttribute("aria-live","assertive");
  panel.innerHTML='<div class="clipvi-error-head"><strong>Ошибка ClipVi</strong><button type="button" class="clipvi-error-close" aria-label="Закрыть">×</button></div><pre class="clipvi-error-details"></pre><div class="clipvi-error-actions"><button type="button" class="clipvi-error-copy">Скопировать ошибку</button><span class="clipvi-error-copy-status" aria-live="polite"></span></div>';
  const style=document.createElement("style");style.textContent="#clipvi-error-panel{position:fixed;z-index:99999;left:16px;right:16px;bottom:calc(18px + env(safe-area-inset-bottom));max-height: min(65vh,520px);overflow:auto;padding:16px;border:1px solid #ef6464;border-radius:16px;background:#171820;color:#fff;box-shadow:0 12px 48px #0008;font:14px/1.45 system-ui,sans-serif}#clipvi-error-panel .clipvi-error-head,#clipvi-error-panel .clipvi-error-actions{display:flex;align-items:center;justify-content:space-between;gap:12px}#clipvi-error-panel .clipvi-error-head{margin-bottom:10px}#clipvi-error-panel .clipvi-error-close{border:0;background:transparent;color:#fff;font-size:26px;cursor:pointer}#clipvi-error-panel .clipvi-error-details{white-space:pre-wrap;overflow-wrap:anywhere;max-height:35vh;overflow:auto;margin:0 0 12px;color:#ffd9d9;font:12px/1.5 ui-monospace,monospace}#clipvi-error-panel .clipvi-error-copy{border:0;border-radius:9px;padding:10px 14px;background:#fff;color:#171820;font-weight:650;cursor:pointer}#clipvi-error-panel .clipvi-error-copy-status{font-size:12px;color:#b8f2c8}";
  document.head.appendChild(style);document.body.appendChild(panel);
  panel.querySelector(".clipvi-error-close").addEventListener("click",()=>panel.remove());
  panel.querySelector(".clipvi-error-copy").addEventListener("click",async()=>{
   const value=panel.dataset.error||"";
   try{await navigator.clipboard.writeText(value);panel.querySelector(".clipvi-error-copy-status").textContent="Скопировано";}
   catch(copyError){const area=document.createElement("textarea");area.value=value;area.style.position="fixed";area.style.opacity="0";document.body.appendChild(area);area.select();const ok=document.execCommand("copy");area.remove();panel.querySelector(".clipvi-error-copy-status").textContent=ok?"Скопировано":"Не удалось скопировать — выделите текст ошибки вручную";}
  });
 }
 panel.dataset.error=details;panel.querySelector(".clipvi-error-details").textContent=details;panel.hidden=false;try{localStorage.setItem("clipvi-last-error",JSON.stringify({details,at:new Date().toISOString()}));}catch(storageError){}
}
window.addEventListener("DOMContentLoaded",()=>{try{const saved=JSON.parse(localStorage.getItem("clipvi-last-error")||"null");if(saved?.details)showError("Последняя ошибка (сохранена): "+saved.at,new Error(saved.details));}catch(error){}});
function toast(message){
 const text=String(message??"");
 if(/ошиб|не удалось|недоступ|не уда[её]тся|не хватает места|запретил запись/i.test(text)){showError(text);return;}
 const node=document.getElementById("toast");node.textContent=text;node.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("show"),5000);
}
window.addEventListener("error",event=>showError(event.message||"Ошибка JavaScript",event.error));
window.addEventListener("unhandledrejection",event=>showError("Необработанная ошибка Promise",event.reason));


// Projects workspace: switch between saved work and the future library.
const projectTabs=[...document.querySelectorAll("[data-projects-tab]")];
const projectPanes=[...document.querySelectorAll(".projects-pane")];
function setProjectsTab(name){
  projectTabs.forEach(tab=>{
    const active=tab.dataset.projectsTab===name;
    tab.classList.toggle("active",active);
    tab.setAttribute("aria-selected",String(active));
    tab.tabIndex=active?0:-1;
  });
  projectPanes.forEach(pane=>{
    const active=pane.id===(name==="projects"?"projects-content":"library-content");
    pane.classList.toggle("active",active);
    pane.hidden=!active;
  });
  const switcher=document.querySelector(".projects-switch");
  if(switcher)switcher.dataset.activeTab=name;
  if(window.lucide)window.lucide.createIcons({attrs:{"stroke-width":1.8}});
}
projectTabs.forEach((tab,index)=>{
  tab.addEventListener("click",()=>setProjectsTab(tab.dataset.projectsTab));
  tab.addEventListener("keydown",event=>{
    if(event.key!=="ArrowLeft"&&event.key!=="ArrowRight")return;
    event.preventDefault();
    const next=projectTabs[(index+(event.key==="ArrowRight"?1:-1)+projectTabs.length)%projectTabs.length];
    next.focus();next.click();
  });
});
document.querySelectorAll("[data-go-create]").forEach(button=>button.addEventListener("click",()=>showView("create")));


// Library filters and animated subtitle presets.
const libraryFilters=[...document.querySelectorAll(".library-filter")];
const libraryAssets=document.getElementById("library-assets");
const libraryBackgrounds=document.getElementById("library-backgrounds");
const libraryIconPanel=document.getElementById("library-icon-panel");
const libraryInfographicPanel=document.getElementById("library-infographic-panel");
const libraryMediaPanel=document.getElementById("library-media-panel");
const libraryUiPanel=document.getElementById("library-ui-panel");
const backgroundGrid=document.getElementById("background-grid");
const libraryEmptySpace=document.getElementById("library-empty-space");
const subtitleGrid=document.getElementById("subtitle-grid");
const subtitlePhrases=[
  "Создавайте магию в каждом кадре",
  "Ваши эмоции важнее всего",
  "Идеальный монтаж начинается здесь",
  "Добавьте динамику и ритм",
  "Цвет решает настроение сцены",
  "Звук погружает в атмосферу",
  "Субтитры делают контент доступным",
  "Экспериментируйте со стилями",
  "Найдите свой уникальный почерк",
  "Творите и вдохновляйте других"
];
const accentGrid=document.getElementById("accent-grid");
const accentNames=["Линия со свечением","Градиентный текст","Неоновое свечение","Маркер сбоку","Объёмный Pop","Мягкие скобки","Кольцо","Заливка цветом","Классические лучи","Лучи со свечением","Вращающиеся лучи"];
accentNames.forEach((name,index)=>{
  const card=document.createElement("article");
  card.className="accent-card kw-"+(index+1);
  card.innerHTML='<span class="subtitle-card-number">'+String(index+1).padStart(2,"0")+'</span><span class="kw-text">'+name+'</span>';
  accentGrid.appendChild(card);
});
function createAccentRays(card,mode){
  const ns="http://www.w3.org/2000/svg";
  const svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 400 235");
  svg.setAttribute("class","accent-rays");
  svg.setAttribute("aria-hidden","true");
  const defs=document.createElementNS(ns,"defs");
  const gradient=document.createElementNS(ns,"radialGradient");
  const gid="accent-ray-gradient-"+mode;
  gradient.setAttribute("id",gid);
  gradient.setAttribute("gradientUnits","userSpaceOnUse");
  gradient.setAttribute("cx","200");gradient.setAttribute("cy","117");gradient.setAttribute("r","130");
  [["0%","1"],["55%","1"],["95%","0"]].forEach(([offset,opacity])=>{
    const stop=document.createElementNS(ns,"stop");
    stop.setAttribute("offset",offset);stop.setAttribute("stop-color","#fff");stop.setAttribute("stop-opacity",opacity);
    gradient.appendChild(stop);
  });
  defs.appendChild(gradient);svg.appendChild(defs);
  const group=document.createElementNS(ns,"g");group.setAttribute("transform","translate(200 117)");svg.appendChild(group);
  const target=group;
  if(mode===11){
    const rotating=document.createElementNS(ns,"g");
    const anim=document.createElementNS(ns,"animateTransform");
    anim.setAttribute("attributeName","transform");anim.setAttribute("type","rotate");
    anim.setAttribute("from","0 0 0");anim.setAttribute("to","360 0 0");anim.setAttribute("dur","16s");anim.setAttribute("repeatCount","indefinite");
    rotating.appendChild(anim);group.appendChild(rotating);
    for(let i=0;i<12;i++){
      const line=document.createElementNS(ns,"line");
      line.setAttribute("x1","70");line.setAttribute("y1","0");line.setAttribute("x2","108");line.setAttribute("y2","0");
      line.setAttribute("transform","rotate("+(i*30)+")");line.setAttribute("stroke","#fff");line.setAttribute("stroke-width","1.5");line.setAttribute("stroke-linecap","round");rotating.appendChild(line);
    }
  }else{
    for(let i=0;i<12;i++){
      const line=document.createElementNS(ns,"line");
      line.setAttribute("x1","70");line.setAttribute("y1","0");line.setAttribute("x2","105");line.setAttribute("y2","0");
      line.setAttribute("transform","rotate("+(i*30)+")");
      line.setAttribute("stroke","#fff");line.setAttribute("stroke-width",mode===10?"2.2":"1.5");line.setAttribute("stroke-linecap","round");
      if(mode===10){line.setAttribute("filter","drop-shadow(0 0 3px #fff) drop-shadow(0 0 8px rgba(255,255,255,.9))");line.setAttribute("opacity","1");}
      target.appendChild(line);
    }
  }
  card.appendChild(svg);
}
[9,10,11].forEach(mode=>createAccentRays(accentGrid.children[mode-1],mode));
for(let i=1;i<=8;i++){
  const card=document.createElement("article");
  card.className="subtitle-card";
  card.innerHTML='<span class="subtitle-card-number">0'+i+'</span><div class="subtitle-demo anim-'+i+'"></div>';
  subtitleGrid.appendChild(card);
}
function startSubtitlePreview(card){
  const demo=card.querySelector(".subtitle-demo");
  if(card._subtitleTimer)clearInterval(card._subtitleTimer);
  let phraseIndex=0;
  const showNext=()=>{
    demo.querySelectorAll(".subtitle-line").forEach(old=>{
      old.style.opacity="0";
      window.setTimeout(()=>old.remove(),400);
    });
    const line=document.createElement("div");
    line.className="subtitle-line";
    line.textContent="";
    subtitlePhrases[phraseIndex].split(" ").forEach((word,index)=>{
      const span=document.createElement("span");
      span.className="subtitle-word";
      span.textContent=word;
      span.style.animationDelay=(index*.08)+"s";
      line.appendChild(span);
    });
    phraseIndex=(phraseIndex+1)%subtitlePhrases.length;
    demo.appendChild(line);
  };
  showNext();
  card._subtitleTimer=window.setInterval(showNext,2500);
}
function stopSubtitlePreview(card){
  if(card._subtitleTimer)clearInterval(card._subtitleTimer);
  card._subtitleTimer=null;
  const demo=card.querySelector(".subtitle-demo");
  if(demo)demo.innerHTML="";
}
subtitleGrid.querySelectorAll(".subtitle-card").forEach(card=>{
  card.addEventListener("mouseenter",()=>startSubtitlePreview(card));
  card.addEventListener("mouseleave",()=>stopSubtitlePreview(card));
  card.addEventListener("focusin",()=>startSubtitlePreview(card));
  card.addEventListener("focusout",()=>stopSubtitlePreview(card));
});
libraryFilters.forEach(button=>{
  button.addEventListener("click",()=>{
    libraryFilters.forEach(filter=>{
      const active=filter===button;
      filter.classList.toggle("active",active);
      filter.setAttribute("aria-pressed",String(active));
    });
    const category=button.textContent.trim();
    const showSubtitles=category==="Субтитры";
    const showBackgrounds=category==="Фоны";
    const showIcons=category==="Иконки";
    const showUi=category==="UI";const showInfographics=category==="Инфографика";const showMedia=["Фото","Видео","Гиф","Логотипы"].includes(category);
    libraryAssets.hidden=!showSubtitles;
    libraryBackgrounds.hidden=!showBackgrounds;
    libraryIconPanel.hidden=!showIcons;
    libraryMediaPanel.hidden=!showMedia;
    libraryUiPanel.hidden=!showUi;libraryInfographicPanel.hidden=!showInfographics;libraryEmptySpace.hidden=showSubtitles||showBackgrounds||showIcons||showMedia||showUi||showInfographics;
    if(showMedia)openMediaCategory(category);
    if(!showSubtitles)subtitleGrid.querySelectorAll(".subtitle-card").forEach(stopSubtitlePreview);
    if(showBackgrounds)startBackgroundCanvases();else stopBackgroundCanvases();
  });
});

const backgroundNames=["Сетка вниз","Лучи из центра","Точки вниз","Пульс из центра","Диагональные полосы","Плавный градиент","Матрица-лава","Точечная лава","Волновая матрица","Аврора-поток","Волновой перелив","Гиперпрыжок","Бинарный дождь","Линейный дождь"];
const backgroundCanvases=[];
let backgroundRunning=false;
backgroundNames.forEach((name,index)=>{
 const card=document.createElement("article");card.className="background-card";
 const stage=document.createElement("div");stage.className="background-stage s"+(index+1);
 if(index<6||index===9){const layer=document.createElement("div");layer.className="layer";stage.appendChild(layer);}
 if(index===3){
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 400 500");svg.setAttribute("preserveAspectRatio","xMidYMid meet");
  svg.innerHTML='<g fill="none" stroke="rgba(37,99,235,.5)" stroke-width="1.8" stroke-linecap="round">'+[0,1,2].map((n)=>'<circle cx="200" cy="250" r="15"><animate attributeName="r" values="15;240" dur="3.5s" '+(n?'begin="'+(n*1.166)+'s" ':'')+'repeatCount="indefinite"/><animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.18;0.72;1" dur="3.5s" '+(n?'begin="'+(n*1.166)+'s" ':'')+'repeatCount="indefinite"/><animate attributeName="stroke-width" values="2.2;1.2" dur="3.5s" '+(n?'begin="'+(n*1.166)+'s" ':'')+'repeatCount="indefinite"/></circle>').join("")+'</g>';
  stage.querySelector(".layer").appendChild(svg);
 }
 if(index>=6&&index<=8){
  const matrix=document.createElement("div");matrix.className="matrix";
  const cols=index===7?16:14,rows=Math.round(cols*4/3);
  for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
   const cell=document.createElement("div");cell.className="cell";
   if(index===6)cell.style.animationDelay=((Math.sin(x*.55+y*.35)+Math.cos(x*.30-y*.60))*.5*1.5-1.5)+"s";
   if(index===7){cell.style.animationDelay=(((Math.sin(x*.48+y*.32)+Math.cos(x*.27-y*.55)+Math.sin((x+y)*.18))/3)*1.6-1.6)+"s";}
   if(index===8){const cx=(cols-1)/2,cy=(rows-1)/2,maxD=Math.hypot(cx,cy)||1,d=Math.hypot(x-cx,y-cy)/maxD;cell.style.animationDelay=(-(1-d)*1.25)+"s";}
   matrix.appendChild(cell);
  }
  stage.appendChild(matrix);
 }
 if(index>=10){const canvas=document.createElement("canvas");canvas.className="background-canvas";canvas.dataset.effect=String(index+1);stage.appendChild(canvas);backgroundCanvases.push(canvas);}
 const label=document.createElement("span");label.className="background-card-label";label.textContent=String(index+1).padStart(2,"0")+" · "+name;
 stage.appendChild(label);card.appendChild(stage);backgroundGrid.appendChild(card);
});
function stopBackgroundCanvases(){
 backgroundRunning=false;
 backgroundCanvases.forEach(canvas=>{if(canvas._raf)cancelAnimationFrame(canvas._raf);canvas._raf=0;});
}
function startBackgroundCanvases(){
 stopBackgroundCanvases();backgroundRunning=true;
 backgroundCanvases.forEach(canvas=>{
  const effect=Number(canvas.dataset.effect),ctx=canvas.getContext("2d");
  let w=1,h=1,dpr=1,t=0,stars=[],columns=[],lines=[];
  function resize(){
   const rect=canvas.parentElement.getBoundingClientRect();w=Math.max(1,rect.width);h=Math.max(1,rect.height);dpr=Math.min(window.devicePixelRatio||1,2);
   canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);
   if(effect===12){stars=Array.from({length:250},()=>({x:(Math.random()-.5)*w*2,y:(Math.random()-.5)*h*2,z:Math.random()*w}));}
   if(effect===13){const fs=14;columns=Array.from({length:Math.floor(w/fs)},(_,i)=>({x:i*fs+fs/2,y:Math.random()*h-h,speed:1.5+Math.random()*2.5,chars:Array.from({length:Math.floor(Math.random()*12)+6},()=>Math.random()>.5?"1":"0")}));}
   if(effect===14){const gap=18;lines=Array.from({length:Math.floor(w/gap)},(_,i)=>({x:i*gap+gap/2,y:Math.random()*h,speed:3+Math.random()*4,length:20+Math.random()*40}));}
  }
  resize();canvas._resize=resize;
  function draw(){
   if(!backgroundRunning)return;
   if(effect!==12)ctx.clearRect(0,0,w,h);
   if(effect===11){
    ctx.lineWidth=2.5;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="rgba(37, 99, 235, 0.2)";
    const numLines=26;
    for(let i=0;i<numLines;i++){
     const yBase=(i/(numLines-1))*h,phase=i*.3,amp=15+Math.sin(i*1.5)*8,freq=.006+Math.sin(i*.8)*.002;
     ctx.beginPath();
     for(let x=-20;x<=w+20;x+=5){const y=yBase+Math.sin(x*freq+t+phase)*amp+Math.sin(x*.015-t*1.2+i*.5)*12;x===-20?ctx.moveTo(x,y):ctx.lineTo(x,y);}
     ctx.stroke();
    }
    ctx.globalCompositeOperation="source-atop";
    const shift1=(t*60)%(w*2)-w,grad1=ctx.createLinearGradient(shift1,0,shift1+w,0);
    grad1.addColorStop(0,"rgba(147, 197, 253, 0)");grad1.addColorStop(.5,"rgba(147, 197, 253, 0.85)");grad1.addColorStop(1,"rgba(147, 197, 253, 0)");ctx.fillStyle=grad1;ctx.fillRect(0,0,w,h);
    const shift2=(-t*35)%(w*2),grad2=ctx.createLinearGradient(shift2,0,shift2+w,0);
    grad2.addColorStop(0,"rgba(37, 99, 235, 0)");grad2.addColorStop(.5,"rgba(37, 99, 235, 0.9)");grad2.addColorStop(1,"rgba(37, 99, 235, 0)");ctx.fillStyle=grad2;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation="source-over";t+=.025;
   }else if(effect===12){
    ctx.fillStyle="rgba(246, 249, 253, 0.35)";ctx.fillRect(0,0,w,h);
    stars.forEach(star=>{const x=w/2+(star.x/star.z)*100,y=h/2+(star.y/star.z)*100,px=w/2+(star.x/(star.z+6))*100,py=h/2+(star.y/(star.z+6))*100;
     if(x>0&&x<w&&y>0&&y<h){ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);const alpha=Math.max(0,1-star.z/w);ctx.strokeStyle="rgba(37, 99, 235, "+alpha+")";ctx.lineWidth=alpha*2.5;ctx.stroke();}
     star.z-=4;if(star.z<2){star.z=w*1.2;star.x=(Math.random()-.5)*w*2;star.y=(Math.random()-.5)*h*2;}
    });
   }else if(effect===13){
    ctx.clearRect(0,0,w,h);ctx.font="bold 14px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
    columns.forEach(col=>{
     col.chars.forEach((char,index)=>{const alpha=(1-index/col.chars.length)*.8;ctx.fillStyle=index===0?"rgba(96, 165, 250, "+(alpha+.2)+")":"rgba(37, 99, 235, "+alpha+")";ctx.fillText(char,col.x,col.y-index*14);});
     col.y+=col.speed;if(col.y-col.chars.length*14>h){col.y=-28;col.speed=1.5+Math.random()*2.5;col.chars=Array.from({length:Math.floor(Math.random()*12)+6},()=>Math.random()>.5?"1":"0");}
     if(Math.random()<.1){const idx=Math.floor(Math.random()*col.chars.length);col.chars[idx]=Math.random()>.5?"1":"0";}
    });
   }else if(effect===14){
    ctx.lineWidth=1.8;ctx.lineCap="round";
    lines.forEach(line=>{const grad=ctx.createLinearGradient(line.x,line.y,line.x,line.y-line.length);grad.addColorStop(0,"rgba(37, 99, 235, 0.8)");grad.addColorStop(1,"rgba(37, 99, 235, 0)");ctx.strokeStyle=grad;ctx.beginPath();ctx.moveTo(line.x,line.y);ctx.lineTo(line.x,line.y-line.length);ctx.stroke();line.y+=line.speed;if(line.y-line.length>h){line.y=-line.length;line.speed=3+Math.random()*4;line.length=20+Math.random()*40;}});
   }
   canvas._raf=requestAnimationFrame(draw);
  }
  draw();
 });
}
window.addEventListener("resize",()=>{if(backgroundRunning)backgroundCanvases.forEach(canvas=>canvas._resize&&canvas._resize());});



// User media library: files are stored as Blobs in IndexedDB and survive page reloads.
const mediaInput=document.getElementById("media-file-input");
const mediaDropzone=document.getElementById("media-upload-zone");
const mediaGrid=document.getElementById("media-library-grid");
const mediaEmpty=document.getElementById("media-library-empty");
const mediaTitle=document.getElementById("media-panel-title");
const mediaCount=document.getElementById("media-total-count");
const mediaHint=document.getElementById("media-upload-hint");
const mediaStorageNote=document.getElementById("media-storage-note");
let currentMediaCategory="Фото";
let mediaDbPromise=null;
let mediaObjectUrls=[];
let brandObjectUrls=[];

// Curated official brand symbols from the Simple Icons open-source collection.
const popularBrands=[
 ["Adobe","adobe","EB1000","adobe"],["Amazon","amazon","111111","amazon"],["Apple","apple","111111","apple"],["Google","google","4285F4","google-icon"],["Microsoft","microsoft","5E5E5E","microsoft"],["Meta","meta","0866FF","meta"],["Instagram","instagram","E4405F","instagram"],["Facebook","facebook","0866FF","facebook"],["X","x","111111","x"],["TikTok","tiktok","111111","tiktok"],
 ["YouTube","youtube","FF0033","youtube"],["Netflix","netflix","E50914","netflix"],["Spotify","spotify","1DB954","spotify"],["Twitch","twitch","9146FF","twitch"],["Discord","discord","5865F2","discord"],["Telegram","telegram","26A5E4","telegram"],["WhatsApp","whatsapp","25D366","whatsapp"],["LinkedIn","linkedin","0A66C2","linkedin"],["GitHub","github","181717","github"],["Reddit","reddit","FF4500","reddit"],
 ["Figma","figma","F24E1E","figma"],["Canva","canva","00C4CC","canva"],["Slack","slack","4A154B","slack"],["Notion","notion","111111","notion"],["OpenAI","openai","412991","openai"],["NVIDIA","nvidia","76B900","nvidia"],["Samsung","samsung","1428A0","samsung"],["Sony","sony","000000","sony"],["PlayStation","playstation","003791","playstation"],["Xbox","xbox","107C10","xbox"],
 ["Nike","nike","111111","nike"],["Adidas","adidas","000000","adidas"],["Puma","puma","242B2F","puma"],["Coca-Cola","cocacola","E61D2B","cocacola"],["Pepsi","pepsi","004B93","pepsi"],["McDonald's","mcdonalds","FFC72C","mcdonalds"],["Starbucks","starbucks","006241","starbucks"],["Uber","uber","000000","uber"],["Airbnb","airbnb","FF5A5F","airbnb"],["Tesla","tesla","E82127","tesla"],
 ["Toyota","toyota","EB0A1E","toyota"],["Mastercard","mastercard","EB001B","mastercard"],["Visa","visa","1A1F71","visa"],["PayPal","paypal","003087","paypal"],["eBay","ebay","E53238","ebay"],["IKEA","ikea","0051BA","ikea"],["LEGO","lego","D01012","lego"],["Pinterest","pinterest","BD081C","pinterest"],["Snapchat","snapchat","FFFC00","snapchat"],["WordPress","wordpress","21759B","wordpress"],
 ["Яндекс","yandex","FC3F1D","yandex"],["Яндекс Маркет","yandex-market","FFCC00","yandex-market"],["Яндекс Go","yandex-go","FC3F1D","yandex-go"],["VK","vk","0077FF","vk"],["Одноклассники","odnoklassniki","EE8208","odnoklassniki"],["Касперский","kaspersky","009982","kaspersky"],["2ГИС","2gis","00A54F","2gis"],["Авито","avito","00AAFF","avito"],["Ozon","ozon","005BFF","ozon"],["Wildberries","wildberries","CB11AB","wildberries"],["Мегамаркет","megamarket","FF4B55","megamarket"],
 ["Сбер","sber","21A038","sber"],["Т-Банк","tbank","FFDD2D","tbank"],["Альфа-Банк","alfa-bank","EF3124","alfa-bank"],["ВТБ","vtb","00AEEF","vtb"],["Газпромбанк","gazprombank","0077C8","gazprombank"],["Россельхозбанк","rshb","78BE20","rshb"],["Совкомбанк","sovcombank","00AEEF","sovcombank"],["Почта Банк","pochtabank","F15A22","pochtabank"],["Открытие","otkritie","00AEEF","otkritie"],["Райффайзенбанк","raiffeisen","FEE600","raiffeisen"],
 ["МТС","mts","E30611","mts"],["Билайн","beeline","FFCC00","beeline"],["МегаФон","megafon","00B956","megafon"],["Ростелеком","rostelecom","7700FF","rostelecom"],["РЖД","rzd","D0003B","rzd"],["Госуслуги","gosuslugi","0066B3","gosuslugi"],["RuTube","rutube","FF0033","rutube"],["Кинопоиск","kinopoisk","FF5500","kinopoisk"],["Почта Mail","mailru","005FF9","mailru"],["HeadHunter","hh","D6001C","hh"],["СДЭК","cdek","6A2C91","cdek"],
 // 50 additional international brands
 ["Threads","threads","000000","threads"],["Bluesky","bluesky","0285FF","bluesky"],["Tumblr","tumblr","35465C","tumblr"],["Mastodon","mastodon","6364FF","mastodon"],["Pinterest Business","pinterest-business","BD081C","pinterest"],["Vimeo","vimeo","1AB7EA","vimeo"],["Dailymotion","dailymotion","0066DC","dailymotion"],["Kick","kick","53FC18","kick"],["Rumble","rumble","85C742","rumble"],["WeChat","wechat","07C160","wechat"],
 ["Line","line","00C300","line"],["KakaoTalk","kakaotalk","FFCD00","kakaotalk"],["Signal","signal","3A76F0","signal"],["Viber","viber","7360F2","viber"],["Skype","skype","00AFF0","skype"],["Zoom","zoom","2D8CFF","zoom"],["Microsoft Teams","microsoft-teams","6264A7","microsoftteams"],["Trello","trello","0052CC","trello"],["Asana","asana","F06A6A","asana"],["Jira","jira","0052CC","jira"],
 ["Dropbox","dropbox","0061FF","dropbox"],["Box","box","0061D5","box"],["Evernote","evernote","00A82D","evernote"],["Obsidian","obsidian","7C3AED","obsidian"],["Linear","linear","5E6AD2","linear"],["Shopify","shopify","7AB55C","shopify"],["Payoneer","payoneer","FF4800","payoneer"],["Stripe","stripe","635BFF","stripe"],["Wise","wise","9FE870","wise"],["Revolut","revolut","191C1F","revolut"],
 ["H&M","hm","E50010","hm"],["Zara","zara","000000","zara"],["Uniqlo","uniqlo","FF0000","uniqlo"],["Gucci","gucci","1B1B1B","gucci"],["Prada","prada","000000","prada"],["Louis Vuitton","louis-vuitton","8A6E4B","louisvuitton"],["Chanel","chanel","000000","chanel"],["Dior","dior","000000","dior"],["Burberry","burberry","000000","burberry"],["Lacoste","lacoste","004526","lacoste"],
 ["New Balance","new-balance","CF0A2C","newbalance"],["Under Armour","under-armour","1D1D1D","underarmour"],["Reebok","reebok","E41D2D","reebok"],["ASICS","asics","001E62","asics"],["The North Face","the-north-face","000000","thenorthface"],["Converse","converse","000000","converse"],["Vans","vans","000000","vans"],["Porsche","porsche","B12B28","porsche"],["Ferrari","ferrari","D40000","ferrari"],["Mercedes-Benz","mercedes-benz","000000","mercedes"],
 // 50 additional Russian brands and organizations
 ["Лента","lenta","0054A6","lenta"],["Магнит","magnit","E31E24","magnit"],["Пятёрочка","pyaterochka","E30613","pyaterochka"],["Перекрёсток","perekrestok","00A650","perekrestok"],["ВкусВилл","vkusvill","00A651","vkusvill"],["Дикси","dixy","E31E24","dixy"],["Самокат","samokat","FF4D4D","samokat"],["Яндекс Лавка","yandex-lavka","FC3F1D","yandex-lavka"],["Купер","kuper","6B4EFF","kuper"],["Lamoda","lamoda","000000","lamoda"],
 ["Циан","cian","00AEEF","cian"],["Домклик","domclick","21A038","domclick"],["СберМаркетинг","sbermarketing","21A038","sber"],["Роснефть","rosneft","E31E24","rosneft"],["Газпром","gazprom","0066B3","gazprom"],["Лукойл","lukoil","D71920","lukoil"],["Татнефть","tatneft","006B3F","tatneft"],["Новатэк","novatek","00529B","novatek"],["Норникель","nornickel","0072BC","nornickel"],["Северсталь","severstal","0066B3","severstal"],
 ["Полюс","polyus","E2B13C","polyus"],["ФосАгро","phosagro","006B3F","phosagro"],["Ростех","rostec","0072BC","rostec"],["Росатом","rosatom","E31E24","rosatom"],["Роскосмос","roscosmos","0055A4","roscosmos"],["Аэрофлот","aeroflot","003DA5","aeroflot"],["Победа","pobeda","FFCC00","pobeda"],["S7 Airlines","s7","B5D334","s7airlines"],["Уральские авиалинии","ural-airlines","D71920","uralairlines"],["Почта России","pochta","0055A4","pochta"],
 ["Т2","t2","000000","t2"],["Yota","yota","000000","yota"],["Дом.ru","domru","00AEEF","domru"],["Selectel","selectel","00AEEF","selectel"],["VK Музыка","vk-music","0077FF","vk"],["Дзен","dzen","000000","dzen"],["Читай-город","chitai-gorod","E31E24","chitai-gorod"],["Литрес","litres","F15A24","litres"],["IVI","ivi","FF4D4D","ivi"],["Okko","okko","000000","okko"],
 ["Матч ТВ","matchtv","00AEEF","matchtv"],["Чемпионат","championat","E31E24","championat"],["РБК","rbc","111111","rbc"],["Т⁠—Ж","tjournal","111111","tjournal"],["КонсультантПлюс","consultantplus","006B3F","consultantplus"],["1С","1c","D71920","1c"],["Контур","kontur","00AEEF","kontur"],["Точка","tochka","000000","tochka"],["ЮMoney","yoomoney","8B3FFD","yoomoney"],["QIWI","qiwi","FF6C00","qiwi"]
];
const brandSection=document.getElementById("brand-logo-section");
const brandGrid=document.getElementById("brand-logo-grid");
function brandCard(name,src){
 const card=document.createElement("article");card.className="brand-logo-card";
 const image=document.createElement("img");image.loading="lazy";image.alt=name;image.decoding="async";image.src=src;
 const label=document.createElement("span");label.className="brand-logo-name";label.textContent=name;
 card.append(image,label);
 card.addEventListener("click",()=>{if(navigator.clipboard?.writeText)navigator.clipboard.writeText(name).then(()=>toast("Бренд выбран · "+name)).catch(()=>toast("Выбран бренд · "+name));else toast("Выбран бренд · "+name);brandGrid.querySelectorAll(".brand-logo-card.selected").forEach(item=>item.classList.remove("selected"));card.classList.add("selected");});
 return card;
}
async function renderBrandLogos(){
 if(!brandGrid)return;
 brandObjectUrls.forEach(url=>URL.revokeObjectURL(url));brandObjectUrls=[];
 brandGrid.innerHTML="";
 const traceLogoUrls={
  yandex:"yandex.svg","yandex-market":"yandex-market.svg","yandex-go":"yandex-go.svg","2gis":"2gis.svg",avito:"avito.svg",megamarket:"mega-market.svg",
  sber:"sber.svg",tbank:"t-bank.svg","alfa-bank":"alfa-bank.svg",vtb:"vtb.svg",gazprombank:"https://trace-logos.ru/assets/logos/pngs/gazprom-bank.png",rshb:"rshb.svg",sovcombank:"sovcombank.svg",
  otkritie:"otkritie.svg",raiffeisen:"raiffeisen.svg",beeline:"beeline.svg",megafon:"megafon.svg",rzd:"rzd.svg",gosuslugi:"gosuslugi.svg",rutube:"rutube.svg",mailru:"mail-ru.svg",hh:"https://trace-logos.ru/assets/logos/pngs/apple/26/color/headhunter.png",cdek:"sdek.svg"
 };
 const iconifyBrandIds={
  "pobeda":"pobeda","s7":"s7-airlines","ural-airlines":"ural-airlines","pochta":"russian-post","t2":"t2","yota":"yota","domru":"domru","selectel":"selectel","vk-music":"vk","dzen":"dzen","chitai-gorod":"chitai-gorod","litres":"litres","ivi":"ivi","okko":"okko","matchtv":"matchtv","championat":"championat","rbc":"rbc","tjournal":"t-j","consultantplus":"consultantplus","1c":"1c","kontur":"kontur","tochka":"tochka","yoomoney":"yoomoney",
  "mercedes-benz":"mercedes-benz","lenta":"lenta","magnit":"magnit","pyaterochka":"pyaterochka","perekrestok":"perekrestok","vkusvill":"vkusvill","dixy":"dixy","samokat":"samokat","yandex-lavka":"yandex-lavka","kuper":"kuper","lamoda":"lamoda","cian":"cian","domclick":"domclick","sbermarketing":"sbermarketing","rosneft":"rosneft","gazprom":"gazprom","lukoil":"lukoil","tatneft":"tatneft","novatek":"novatek","nornickel":"nornickel","severstal":"severstal","polyus":"polyus","phosagro":"phosagro","rostec":"rostec","rosatom":"rosatom","roscosmos":"roscosmos",
  "asics":"asics","the-north-face":"thenorthface","converse":"converse","vans":"vans","burberry":"burberry","lacoste":"lacoste","new-balance":"newbalance","under-armour":"underarmour","gucci":"gucci","prada":"prada","louis-vuitton":"louisvuitton","chanel":"chanel","hm":"hm","microsoft-teams":"microsoft-teams","skype":"skype","pinterest-business":"pinterest",
  "rostelecom":"rostelecom","mts":"mts","pochtabank":"postbank"
 };
 const brandDomains={
  "pobeda":"flypobeda.ru","s7":"s7.ru","ural-airlines":"uralairlines.ru","pochta":"russianpost.ru","t2":"t2.ru","yota":"yota.ru","domru":"dom.ru","selectel":"selectel.ru","vk-music":"music.vk.com","dzen":"dzen.ru","chitai-gorod":"chitai-gorod.ru","litres":"litres.ru","ivi":"ivi.ru","okko":"okko.tv","matchtv":"matchtv.ru","championat":"championat.com","rbc":"rbc.ru","tjournal":"t-j.ru","consultantplus":"consultant.ru","1c":"1c.ru","kontur":"kontur.ru","tochka":"tochka.com","yoomoney":"yoomoney.ru",
  "mercedes-benz":"mercedes-benz.com","lenta":"lenta.com","magnit":"magnit.com","pyaterochka":"5ka.ru","perekrestok":"perekrestok.ru","vkusvill":"vkusvill.ru","dixy":"dixy.ru","samokat":"samokat.ru","yandex-lavka":"lavka.yandex.ru","kuper":"kuper.ru","lamoda":"lamoda.ru","cian":"cian.ru","domclick":"domclick.ru","sbermarketing":"sbermarketing.ru","rosneft":"rosneft.ru","gazprom":"gazprom.ru","lukoil":"lukoil.ru","tatneft":"tatneft.ru","novatek":"novatek.ru","nornickel":"nornickel.com","severstal":"severstal.com","polyus":"polyus.com","phosagro":"phosagro.ru","rostec":"rostec.ru","rosatom":"rosatom.ru","roscosmos":"roscosmos.ru",
  "asics":"asics.com","the-north-face":"thenorthface.com","converse":"converse.com","vans":"vans.com","burberry":"burberry.com","lacoste":"lacoste.com","new-balance":"newbalance.com","under-armour":"underarmour.com","gucci":"gucci.com","prada":"prada.com","louis-vuitton":"louisvuitton.com","chanel":"chanel.com","hm":"hm.com","microsoft-teams":"microsoft.com","skype":"skype.com","pinterest-business":"pinterest.com",
  "rostelecom":"rt.ru","mts":"mts.ru","pochtabank":"pochtabank.ru",
  "aeroflot":"aeroflot.ru","pobeda":"flypobeda.ru","s7airlines":"s7.ru","uralairlines":"uralairlines.ru"
 };
 const traceBase="https://trace-logos.ru/assets/logos/svgs/";
 const traceSlugs=new Set(Object.keys(traceLogoUrls));
 const officialLogoSlugs={adobe:"adobe",amazon:"amazon",google:"google",microsoft:"microsoft",linkedin:"linkedin",canva:"canva",slack:"slack",openai:"openai",xbox:"xbox",lego:"lego",yandex:"yandex",vk:"vk",kaspersky:"kaspersky",ozon:"ozon",wildberries:"wildberries",sber:"sber",tbank:"tbank",mts:"mts",beeline:"beeline",megafon:"megafon",avito:"avito"};
 popularBrands.forEach(([name,slug,color,iconifySlug])=>{
  const officialSlug=officialLogoSlugs[slug];
  const traceFile=traceLogoUrls[slug];
  const iconifyRussian={
  mts:["https://api.iconify.design/logos:mts.svg","https://logos-download.com/wp-content/uploads/2023/01/MTS_(Russia)_Logo_2023.svg"],
  rostelecom:["https://www.company.rt.ru/upload/iblock/brand/rostelecom_logo.png","https://api.iconify.design/logos:rostelecom.svg"],
  pochtabank:["https://api.iconify.design/logos:postbank.svg","https://api.iconify.design/logos:pochta-bank.svg"]
 };
  const iconifyId=iconifyBrandIds[slug];
  const simpleIconAliases={"s7":"s7airlines","ural-airlines":"uralairlines","pochta":"russianpost","t2":"tele2","domru":"domru","vk-music":"vk","tjournal":"tjournal","1c":"1c","yoomoney":"yoomoney","the-north-face":"thenorthface","new-balance":"newbalance","under-armour":"underarmour","louis-vuitton":"louisvuitton","pinterest-business":"pinterest"};
  const simpleSlug=simpleIconAliases[slug]||slug;
  const sources=[...(traceFile?[traceFile.startsWith("http")?traceFile:traceBase+traceFile]:[]),...(iconifySlug?["https://api.iconify.design/logos:"+iconifySlug+".svg"]:[]),...(iconifyRussian[slug]||[]),...(iconifyId&&iconifyId!==iconifySlug?["https://api.iconify.design/logos:"+iconifyId+".svg"]:[]),...(officialSlug?["https://thesvg.org/icons/"+officialSlug+"/default.svg"]:[]), "https://cdn.simpleicons.org/"+(iconifySlug||simpleSlug)+"/"+color, "https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/"+(iconifySlug||simpleSlug)+".svg", "https://cdn.simpleicons.org/"+simpleSlug+"/"+color, "https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/"+simpleSlug+".svg", ...(brandDomains[slug]?["https://www.google.com/s2/favicons?domain="+encodeURIComponent(brandDomains[slug])+"&sz=128"]:[])];
  if(slug==="pepsi")sources.unshift("https://cdn.simpleicons.org/pepsi/004B93","https://thesvg.org/icons/pepsi/default.svg");
  const uniqueSources=[...new Set(sources)];
  const card=brandCard(name,uniqueSources[0]);card.dataset.brand=name;
  const mark=card.querySelector("img");let sourceIndex=0;
  mark.addEventListener("error",()=>{
   sourceIndex++;
   if(sourceIndex<uniqueSources.length)mark.src=uniqueSources[sourceIndex];
   else{card.classList.add("logo-unavailable");mark.remove();}
  });
  if(slug==="google")mark.classList.add("brand-google-mark");
  if(slug==="tiktok")card.classList.add("brand-tiktok-card");
  brandGrid.appendChild(card);
 });
 try{
  const files=await mediaRequest("readonly",store=>store.getAll());
  files.filter(file=>file.category==="Логотипы").sort((a,b)=>a.createdAt-b.createdAt).forEach(file=>{
   const card=document.createElement("article");card.className="brand-logo-card user-brand-logo";
   const url=URL.createObjectURL(file.blob);brandObjectUrls.push(url);
   if(file.type.startsWith("image/")||/\\.svg$/i.test(file.name)){const image=document.createElement("img");image.src=url;image.alt=file.displayName||file.name;image.loading="lazy";card.appendChild(image);}
   else{const type=document.createElement("span");type.className="media-logo-file";type.textContent=/\\.pdf$/i.test(file.name)?"PDF":/\\.ai$/i.test(file.name)?"AI":"EPS";card.appendChild(type);}
   const nameInput=document.createElement("input");nameInput.type="text";nameInput.className="brand-logo-name-input";nameInput.value=file.displayName||file.name.replace(/\\.[^.]+$/,"");nameInput.placeholder="Название логотипа";nameInput.setAttribute("aria-label","Название логотипа");
   nameInput.addEventListener("click",event=>event.stopPropagation());
   nameInput.addEventListener("change",async()=>{const displayName=nameInput.value.trim()||file.name;nameInput.value=displayName;try{await mediaRequest("readwrite",store=>store.put({...file,displayName}));file.displayName=displayName;if(card.querySelector("img"))card.querySelector("img").alt=displayName;toast("Имя логотипа сохранено");}catch(error){toast("Не удалось сохранить имя");}});
   card.appendChild(nameInput);
   const remove=document.createElement("button");remove.type="button";remove.className="brand-logo-remove";remove.title="Удалить логотип";remove.innerHTML="×";
   remove.addEventListener("click",async event=>{event.stopPropagation();await mediaRequest("readwrite",store=>store.delete(file.id));toast("Логотип удалён");await renderBrandLogos();});
   card.appendChild(remove);brandGrid.appendChild(card);
  });
  const count=document.getElementById("brand-logo-count");if(count)count.textContent=popularBrands.length+files.filter(file=>file.category==="Логотипы").length+" логотипов";
 }catch(error){console.warn("Could not load uploaded brand logos",error);}
}
const mediaConfig={
 "Фото":{accept:"image/*",hint:"JPG, PNG, WebP и другие изображения"},
 "Видео":{accept:"video/*",hint:"MP4, WebM, MOV и другие видеоформаты"},
 "Гиф":{accept:".gif,image/gif",hint:"GIF-анимации"},
 "Логотипы":{accept:"image/*,.svg,.ai,.eps,.pdf",hint:"PNG, SVG, WebP и другие файлы логотипов"}
};
function openMediaDb(){
 if(mediaDbPromise)return mediaDbPromise;
 mediaDbPromise=new Promise((resolve,reject)=>{
  const request=indexedDB.open("clipvi-media-library",1);
  request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains("files")){const store=db.createObjectStore("files",{keyPath:"id",autoIncrement:true});store.createIndex("category","category",{unique:false});}};
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||new Error("Не удалось открыть хранилище"));
 });
 return mediaDbPromise;
}
async function mediaRequest(mode,action){
 const db=await openMediaDb();
 return new Promise((resolve,reject)=>{
  const tx=db.transaction("files",mode);
  const request=action(tx.objectStore("files"));
  request.onsuccess=()=>resolve(request.result);
  request.onerror=()=>reject(request.error||tx.error);
  tx.onabort=()=>reject(tx.error||new Error("Операция отменена"));
 });
}
async function openMediaCategory(category){
 currentMediaCategory=category;
 if(brandSection){brandSection.hidden=category!=="Логотипы";if(category==="Логотипы")await renderBrandLogos();}
 mediaTitle.textContent=category;
 mediaInput.accept=mediaConfig[category].accept;
 mediaHint.textContent=mediaConfig[category].hint+" · можно выбрать несколько файлов";
 await renderMediaLibrary();
}
function formatMediaSize(bytes){
 if(bytes<1024*1024)return (bytes/1024).toFixed(0)+" КБ";
 return (bytes/(1024*1024)).toFixed(1)+" МБ";
}
function releaseMediaUrls(){
 mediaObjectUrls.forEach(url=>URL.revokeObjectURL(url));
 mediaObjectUrls=[];
}
async function renderMediaLibrary(){
 releaseMediaUrls();
 try{
  const all=await mediaRequest("readonly",store=>store.getAll());
  const files=all.filter(file=>file.category===currentMediaCategory).sort((a,b)=>b.createdAt-a.createdAt);
  mediaGrid.innerHTML="";
  files.forEach(file=>{
   const card=document.createElement("article");card.className="media-library-card";
   const url=URL.createObjectURL(file.blob);mediaObjectUrls.push(url);
   const isVectorDoc=file.category==="Логотипы"&&/\\.(ai|eps|pdf)$/i.test(file.name)&&!file.type.startsWith("image/");
   const preview=document.createElement(file.category==="Видео"?"video":isVectorDoc?"div":"img");
   preview.className="media-library-preview"+(file.category==="Логотипы"?" media-logo-preview":"")+(isVectorDoc?" media-logo-file":"");
   if(file.category==="Видео"){preview.src=url;preview.controls=true;preview.preload="metadata";}
   else if(isVectorDoc){preview.textContent=/\\.pdf$/i.test(file.name)?"PDF":/\\.ai$/i.test(file.name)?"AI":"EPS";}
   else{preview.src=url;preview.alt=file.name;}
   const info=document.createElement("div");info.className="media-library-info";
   const name=document.createElement("input");name.type="text";name.className="media-library-name-input";name.value=file.displayName||file.name;name.placeholder="Название файла";name.setAttribute("aria-label","Название файла");
   name.addEventListener("change",async()=>{const displayName=name.value.trim()||file.name;name.value=displayName;try{await mediaRequest("readwrite",store=>store.put({...file,displayName}));toast("Название сохранено");}catch(error){toast("Не удалось сохранить название");}});
   const meta=document.createElement("span");meta.textContent=file.name+" · "+formatMediaSize(file.size);meta.title=file.name;
   info.append(name,meta);
   const remove=document.createElement("button");remove.type="button";remove.className="media-delete-button";remove.setAttribute("aria-label","Удалить "+file.name);remove.innerHTML='<i data-lucide="trash-2"></i>';
   remove.addEventListener("click",async()=>{try{await mediaRequest("readwrite",store=>store.delete(file.id));toast("Файл удалён");await renderMediaLibrary();}catch(error){toast("Не удалось удалить файл");}});
   card.append(preview,info,remove);mediaGrid.appendChild(card);
  });
  mediaCount.textContent=files.length+" файлов";
  mediaEmpty.hidden=files.length>0||currentMediaCategory==="Логотипы";
  mediaGrid.hidden=files.length===0||currentMediaCategory==="Логотипы";
  if(window.lucide)window.lucide.createIcons({attrs:{"stroke-width":1.8}});
 }catch(error){
  mediaStorageNote.textContent="Не удалось открыть локальное хранилище. Проверьте настройки браузера.";
  toast("Хранилище файлов недоступно");
 }
}
async function addMediaFiles(fileList){
 const files=[...fileList];
 if(!files.length)return;
 let added=0,skipped=0;
 try{
  const db=await openMediaDb();
  for(const file of files){
   const valid=currentMediaCategory==="Фото"?file.type.startsWith("image/")&&file.type!=="image/gif":
    currentMediaCategory==="Видео"?file.type.startsWith("video/"):
    currentMediaCategory==="Гиф"?(file.type==="image/gif"||file.name.toLowerCase().endsWith(".gif")):
    currentMediaCategory==="Логотипы"?(file.type.startsWith("image/")||/\\.(svg|ai|eps|pdf)$/i.test(file.name)):
    false;
   if(!valid){skipped++;continue;}
   await mediaRequest("readwrite",store=>store.add({category:currentMediaCategory,name:file.name,type:file.type,size:file.size,createdAt:Date.now(),blob:file}));
   added++;
  }
  await renderMediaLibrary();
  if(added)toast("Добавлено файлов: "+added);
  if(skipped)toast("Пропущено неподходящих файлов: "+skipped);
 }catch(error){
  mediaStorageNote.textContent="Не хватило места или браузер запретил запись. Попробуйте файлы меньшего размера.";
  toast("Не удалось сохранить файлы в браузере");
 }
 mediaInput.value="";
}
mediaDropzone.addEventListener("click",()=>mediaInput.click());
mediaInput.addEventListener("change",()=>addMediaFiles(mediaInput.files));
["dragenter","dragover"].forEach(type=>mediaDropzone.addEventListener(type,event=>{event.preventDefault();mediaDropzone.classList.add("drag-over");}));
["dragleave","drop"].forEach(type=>mediaDropzone.addEventListener(type,event=>{event.preventDefault();mediaDropzone.classList.remove("drag-over");}));
mediaDropzone.addEventListener("drop",event=>addMediaFiles(event.dataTransfer.files));

// Large curated Iconify collection: vector assets are imported on demand from open icon sets.
const iconPanel=document.getElementById("library-icon-panel");
const iconGrid=document.getElementById("icon-library-grid");
const iconSearch=document.getElementById("icon-search");
const iconCategoryList=document.getElementById("icon-category-list");
const iconCatalog=[
 ["IT и технологии", "laptop","desktop-classic","server","database","cloud","wifi","router-wireless","code-braces","terminal","bug","cpu-64-bit","chip","keyboard","mouse","harddisk","usb","web","api","network"],
 ["AI и наука", "robot","brain","brain","creation","auto-fix","atom","flask","microscope","dna","orbit","lightning-bolt","head-snowflake","eye","chart-bell-curve","math-integral","language-python","sparkles","weather-sunny","satellite-variant"],
 ["Новости и медиа", "newspaper","broadcast","radio","television","microphone","podcast","camera","video","video-vintage","filmstrip","youtube","rss","bullhorn","message-text","web","earth","earth-arrow-right","clock-alert","calendar"],
 ["Политика и общество", "bank","scale-balance","vote","account-group","account-voice","handshake","gavel","city","bank","flag","shield-account","feather","handshake","briefcase-account","clipboard-text","forum","bullhorn","map-marker","earth"],
 ["Игры и киберспорт", "controller","gamepad-variant","trophy","medal","sword-cross","chess-knight","dice-5","cards","puzzle","target","crosshairs","gamepad-variant","nintendo-switch","steam","headset","sword","shield","rocket-launch","podium"],
 ["Жизнь и люди", "account","account-heart","baby-face","home","heart","emoticon-happy","food-apple","coffee","bed","paw","shopping","gift","school","book-open-variant","party-popper","calendar-heart","camera","bike","airplane"],
 ["Транспорт и техника", "car","car-sports","motorbike","train","train-variant","airplane","helicopter","ship","rocket","truck","tractor","bus","submarine","drone","engine","gas-station","road-variant","traffic-light","ferry"],
 ["Бизнес и финансы", "chart-line","chart-bar","chart-pie","cash-multiple","credit-card","wallet","bank","briefcase","calculator","chart-line","currency-usd","currency-eur","hand-coin","receipt","shopping-outline","store","piggy-bank","trending-up","presentation"],
 ["Спорт и здоровье", "run","basketball","soccer","tennis","volleyball","dumbbell","meditation","bike","swim","ski","hiking","heart-pulse","hospital-box","medical-bag","pill","stethoscope","bandage","food-apple","timer"],
 ["Природа и путешествия", "pine-tree","flower","leaf","mountain","waves","weather-night","weather-cloudy","weather-lightning","sun-wireless","moon-waning-crescent","compass","map","map-marker-radius","tent","forest","water","fire","snowflake","binoculars"],
 ["Монтаж и дизайн", "scissors-cutting","content-cut","layers","layers-triple","image-multiple","image-edit","palette","brush","vector-square","crop","aspect-ratio","subtitles","closed-caption","music","music-note","volume-high","waveform","transition","animation"],
 ["Безопасность и символы", "shield-check","lock","key","eye-check","alert-circle","check-circle","information","help-circle","star","bookmark","flag-variant","fire","lightbulb","bell","link-variant","pin","tag","infinity","plus-circle"]
];
let activeIconCategory="Все";
const iconItems=iconCatalog.flatMap(([category,...names])=>names.map(name=>({category,name})));
iconItems.push(...["home","settings","magnify","menu","close","check","arrow-right","arrow-left","download","upload","share-variant","play","pause","stop","plus","minus","filter","sort","refresh","fullscreen"].map(name=>({category:"Интерфейс",name})));
const iconCategories=["Все",...iconCatalog.map(row=>row[0]),"Интерфейс"];
iconCategories.forEach(category=>{
 const button=document.createElement("button");button.type="button";button.className="icon-category"+(category==="Все"?" active":"");button.textContent=category;
 button.addEventListener("click",()=>{activeIconCategory=category;iconCategoryList.querySelectorAll("button").forEach(item=>item.classList.toggle("active",item===button));renderIconCatalog();});
 iconCategoryList.appendChild(button);
});
function renderIconCatalog(){
 const query=iconSearch.value.trim().toLowerCase();
 const filtered=iconItems.filter(item=>(activeIconCategory==="Все"||item.category===activeIconCategory)&&(!query||(item.name+" "+item.category).toLowerCase().includes(query)));
 iconGrid.innerHTML="";
 filtered.forEach((item,index)=>{
  const card=document.createElement("button");card.type="button";card.className="icon-library-card";card.style.setProperty("--icon-delay",Math.min(index%30,29)*18+"ms");
  card.innerHTML='<span class="icon-library-art"><iconify-icon icon="mdi:'+item.name+'" fallback="mdi:shape-outline"></iconify-icon></span><span class="icon-library-name">'+item.name.replace(/-/g," ")+'</span><span class="icon-library-topic">'+item.category+'</span>';
  card.addEventListener("click",()=>{
   iconGrid.querySelectorAll(".icon-library-card.selected").forEach(old=>old.classList.remove("selected"));
   card.classList.add("selected");
   const value="mdi:"+item.name;
   if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(value).then(()=>toast("Иконка выбрана · "+value)).catch(()=>toast("Выбрана иконка · "+value));
   else toast("Выбрана иконка · "+value);
  });
  iconGrid.appendChild(card);
 });
 document.getElementById("icon-total-count").textContent=filtered.length+" иконок";
 if(!filtered.length)iconGrid.innerHTML='<div class="icon-no-results">Ничего не найдено. Попробуйте другой запрос.</div>';
}
iconSearch.addEventListener("input",renderIconCatalog);
renderIconCatalog();




window.addEventListener("message",event=>{if(event.origin!==window.location.origin||event.data?.type!=="clipvi-infographic-height")return;const frame=document.querySelector(".infographic-reference-frame");if(frame&&Number.isFinite(event.data.height))frame.style.height=Math.max(500,event.data.height)+"px";});
