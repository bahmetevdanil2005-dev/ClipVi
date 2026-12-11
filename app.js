const navItems=[...document.querySelectorAll(".nav-item")];
const views=[...document.querySelectorAll(".view")];
function ensureNavigationIcons(){
  const fallback={globe:"◎",folder:"▰",plus:"+",lightbulb:"✦","settings-2":"⚙"};
  document.querySelectorAll("nav.island .nav-item i[data-lucide]").forEach(node=>{
    if(node.querySelector("svg"))return;
    const name=node.getAttribute("data-lucide")||"";
    node.classList.add("clipvi-icon-fallback");
    node.textContent=fallback[name]||"◇";
    node.setAttribute("aria-hidden","true");
  });
}
function refreshClipViIcons(){
  if(window.lucide&&typeof window.lucide.createIcons==="function"){
    try{window.lucide.createIcons({attrs:{"stroke-width":1.8}});}catch(error){}
  }
  ensureNavigationIcons();
}
refreshClipViIcons();
document.addEventListener("DOMContentLoaded",refreshClipViIcons,{once:true});
window.addEventListener("load",refreshClipViIcons);
window.addEventListener("pageshow",refreshClipViIcons);
window.setTimeout(refreshClipViIcons,250);
window.setTimeout(refreshClipViIcons,900);

function showView(name){
  views.forEach(view=>view.classList.toggle("active",view.id==="view-"+name));
  navItems.forEach(button=>button.classList.toggle("active",button.dataset.view===name));
  refreshClipViIcons();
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


// ---------- единая цветовая палитра видео ----------
function cvHexToHue(hex){
  const n=parseInt(String(hex||"#5577ee").replace("#",""),16),r=((n>>16)&255)/255,g=((n>>8)&255)/255,b=(n&255)/255;
  const max=Math.max(r,g,b),min=Math.min(r,g,b),d=max-min;let h=0;
  if(d){if(max===r)h=((g-b)/d)%6;else if(max===g)h=(b-r)/d+2;else h=(r-g)/d+4;h=Math.round(h*60);if(h<0)h+=360}
  return h;
}
function cvHexRgb(hex){return (hex.match(/[0-9a-f]{2}/gi)||["55","77","ee"]).map(v=>parseInt(v,16))}
function cvHslHex(h,s,l){
 const f=n=>{const k=(n+h/30)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,Math.min(9-k,1)))};
 return "#"+[f(0),f(8),f(4)].map(v=>Math.round(v*255).toString(16).padStart(2,"0")).join("");
}
function cvPaletteFromColor(hex){
 const h=cvHexToHue(hex);
 return [hex,cvHslHex(h,.72,.34),cvHslHex(h,.82,.68),cvHslHex((h+28)%360,.68,.54),cvHslHex((h+180)%360,.58,.58)];
}
function cvApplyTheme(hex,palette,roles){
 const color=/^#[0-9a-f]{6}$/i.test(hex)?hex:"#5577ee";
 const colors=(Array.isArray(palette)&&palette.length?palette:[color]).slice(0,6);
 if(roles)localStorage.setItem("clipvi-theme-roles",JSON.stringify(roles));
 const activeRoles=cvThemeRoles();
 localStorage.setItem("clipvi-video-accent",color);
 localStorage.setItem("clipvi-video-palette",JSON.stringify(colors));
 document.documentElement.style.setProperty("--cv-accent",color);
 colors.forEach((c,i)=>document.documentElement.style.setProperty("--cv-palette-"+(i+1),c));
 document.documentElement.style.setProperty("--cv-palette-rgb-1",cvHexRgb(colors[0]||color).join(","));
 document.documentElement.style.setProperty("--cv-palette-rgb-2",cvHexRgb(colors[1]||colors[0]||color).join(","));
 const dot=document.getElementById("cv-theme-dot"),input=document.getElementById("cv-theme-color"),preview=document.getElementById("cv-theme-preview");
 if(dot)dot.style.background=color;if(input&&input.value.toLowerCase()!==color.toLowerCase())input.value=color;
 if(preview){preview.style.setProperty("--cv-accent",color);preview.querySelectorAll("span").forEach((el,i)=>el.style.background=colors[i%colors.length]);}
 const note=document.getElementById("cv-theme-note");if(note)note.textContent="Палитра из "+colors.length+" цветов применена к элементам библиотеки и новым видео.";
 cvApplyLibraryColors(colors,activeRoles);
}
function cvApplyLibraryColors(colors,roles=cvThemeRoles()){
 const root=document.documentElement;
 const colorAt=i=>colors[i%colors.length]||"#5577ee";const iconColors=Array.isArray(roles.icons)?roles.icons:colors,infoColors=Array.isArray(roles.infographic)?roles.infographic:colors;
 const p1=colorAt(0),p2=colorAt(1),p3=colorAt(2),p4=colorAt(3);
  let paletteStyle=document.getElementById("cv-library-palette-overrides");
  if(!paletteStyle){paletteStyle=document.createElement("style");paletteStyle.id="cv-library-palette-overrides";document.head.appendChild(paletteStyle);}
  paletteStyle.textContent=".background-stage{background:linear-gradient(145deg,"+p1+","+p2+")!important}"+
   ".background-stage.s1 .layer{background-image:linear-gradient(to right,"+p1+"88 2px,transparent 2px),linear-gradient(to bottom,"+p2+"88 2px,transparent 2px)!important}"+
   ".background-stage.s2 .layer:before{background:repeating-conic-gradient(from 0deg at 50% 50%,"+p1+"55 0deg 1.6deg,transparent 1.6deg 8deg)!important}"+
   ".background-stage.s3 .layer{background-image:radial-gradient(circle,"+p2+" 2.4px,transparent 3.1px)!important}"+
   ".background-stage.s4 svg [stroke]{stroke:"+p1+"!important}"+
   ".background-stage.s5 .layer:before{background:repeating-linear-gradient(45deg,transparent 0 22px,"+p1+"66 22px 25px,transparent 25px 48px)!important}"+
   ".background-stage.s6 .layer{background:conic-gradient(from 0deg at 50% 50%,"+p1+" 0deg,"+p2+" 90deg,"+p3+" 180deg,"+p4+" 270deg,"+p1+" 360deg)!important}"+
   ".background-stage.s7 .cell,.background-stage.s8 .cell,.background-stage.s9 .cell{background:"+p2+"!important}"+
   ".background-stage.s10 .layer{background:radial-gradient(ellipse 60% 50% at 30% 40%,"+p1+"bb,transparent 60%),radial-gradient(ellipse 60% 50% at 70% 60%,"+p2+"aa,transparent 60%),radial-gradient(ellipse 60% 50% at 50% 80%,"+p3+"bb,transparent 60%)!important}";
  document.querySelectorAll(".background-stage").forEach((stage,i)=>{
  stage.style.setProperty("background","linear-gradient(145deg,"+colorAt(i)+","+colorAt(i+1)+")","important");
  stage.style.setProperty("--bg-accent",colorAt(i));
  stage.style.setProperty("--bg-accent-2",colorAt(i+1));
 });
 document.querySelectorAll(".background-stage .layer,.background-stage .matrix").forEach((el,i)=>{
  el.style.setProperty("--accent",colorAt(i));
  el.style.setProperty("--accent-2",colorAt(i+1));
 });
 document.querySelectorAll(".background-stage svg [stroke]").forEach((el,i)=>el.setAttribute("stroke",colorAt(i)));
 document.querySelectorAll(".icon-library-art").forEach((el,i)=>{el.style.setProperty("color",iconColors[i%iconColors.length]||colorAt(i),"important");el.style.setProperty("--icon-color",iconColors[i%iconColors.length]||colorAt(i));});
 document.querySelectorAll(".icon-library-art").forEach((wrap,i)=>{
  const color=iconColors[i%iconColors.length]||colorAt(i),svg=wrap.querySelector("svg.icon-library-svg");
  if(svg){
   svg.querySelectorAll("[fill]").forEach(el=>{const v=el.getAttribute("fill");if(v&&v!=="none")el.setAttribute("fill",color);});
   svg.querySelectorAll("[stroke]").forEach(el=>{const v=el.getAttribute("stroke");if(v&&v!=="none")el.setAttribute("stroke",color);});
   svg.style.color=color;svg.style.filter="drop-shadow(0 0 7px "+color+"66)";
  }
 });
 document.querySelectorAll(".icon-library-card").forEach((el,i)=>el.style.setProperty("--icon-accent",colorAt(i)));
 document.querySelectorAll("#library-icon-panel svg").forEach((svg,i)=>{
  svg.querySelectorAll("[fill]").forEach((el,j)=>{if(el.getAttribute("fill")!=="none")el.setAttribute("fill",colorAt(i+j));});
  svg.querySelectorAll("[stroke]").forEach((el,j)=>{if(el.getAttribute("stroke")!=="none")el.setAttribute("stroke",colorAt(i+j));});
 });
 document.querySelectorAll("#library-infographic-panel [style]").forEach((el,i)=>{
  el.style.setProperty("--accent",colorAt(i));
  el.style.setProperty("--accent-2",colorAt(i+1));
 });
}
function cvExtractPalette(img){
 const canvas=document.createElement("canvas"),ctx=canvas.getContext("2d",{willReadFrequently:true});canvas.width=144;canvas.height=144;ctx.drawImage(img,0,0,144,144);
 const data=ctx.getImageData(0,0,144,144).data,bins=new Map();
 for(let i=0;i<data.length;i+=4){if(data[i+3]<180)continue;const r=data[i],g=data[i+1],b=data[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),light=(mx+mn)/510,sat=mx?(mx-mn)/mx:0;if(light<.16||light>.94||sat<.16)continue;
  const key=[r>>4,g>>4,b>>4].join(","),v=bins.get(key)||{n:0,r:0,g:0,b:0,score:0};v.n++;v.r+=r;v.g+=g;v.b+=b;v.score+=Math.max(.15,1-Math.abs(light-.58))*Math.min(1,sat*1.35);bins.set(key,v);}
 const ranked=[...bins.values()].sort((x,y)=>(y.score+y.n*.08)-(x.score+x.n*.08)),picked=[];
 for(const v of ranked){const c=[v.r/v.n,v.g/v.n,v.b/v.n].map(Math.round),hex="#"+c.map(x=>x.toString(16).padStart(2,"0")).join("");if(picked.every(q=>{const z=cvHexRgb(q);return Math.hypot(c[0]-z[0],c[1]-z[1],c[2]-z[2])>38}))picked.push(hex);if(picked.length===4)break;}
 if(!picked.length)picked.push("#68cf32");
 const rgb=picked.map(cvHexRgb),avg=[0,1,2].map(k=>rgb.reduce((n,c)=>n+c[k],0)/rgb.length),mix=(c,t)=>c.map((v,i)=>Math.round(v*(1-t)+avg[i]*t)),bright=(c,t)=>c.map(v=>Math.round(v+(255-v)*t)),dark=(c,t)=>c.map(v=>Math.round(v*(1-t))),hex=c=>"#"+c.map(v=>Math.max(0,Math.min(255,v)).toString(16).padStart(2,"0")).join("");
 const base=rgb[0],second=rgb[1]||bright(base,.25),third=rgb[2]||bright(base,.4),fourth=rgb[3]||bright(base,.5);
 return {background:[hex(dark(mix(base,.25),.25)),hex(mix(second,.15)),hex(bright(base,.25)),hex(bright(third,.18))],icons:[hex(bright(base,.32)),hex(bright(second,.28)),hex(bright(third,.22)),hex(bright(fourth,.3))],subtitles:hex(bright(base,.4)),infographic:[hex(bright(base,.3)),hex(bright(second,.3)),hex(bright(third,.25)),hex(bright(fourth,.3))]};
}
function cvThemeRoles(){try{return JSON.parse(localStorage.getItem("clipvi-theme-roles")||"{}")}catch(_){return {}}}
function cvRolePalette(role,fallback){const v=cvThemeRoles()[role];return Array.isArray(v)?v:(typeof v==="string"?[v]:fallback)}
function cvInitTheme(){
 let palette;try{palette=JSON.parse(localStorage.getItem("clipvi-video-palette")||"null")}catch(_){}
 const saved=localStorage.getItem("clipvi-video-accent")||"#5577ee";
 cvApplyTheme(saved,palette||cvPaletteFromColor(saved));
 const color=document.getElementById("cv-theme-color"),file=document.getElementById("cv-theme-image");
 color?.addEventListener("input",()=>cvApplyTheme(color.value,cvPaletteFromColor(color.value)));
 document.querySelectorAll("[data-theme-role]").forEach(input=>{const role=input.dataset.themeRole,saved=cvRolePalette(role,[]);if(saved.length)input.value=saved[0];input.addEventListener("input",()=>{const roles=cvThemeRoles();roles[role]=[input.value];cvApplyTheme(localStorage.getItem("clipvi-video-accent")||input.value,JSON.parse(localStorage.getItem("clipvi-video-palette")||"[]"),roles);});});
  file?.addEventListener("change",()=>{
  const image=file.files&&file.files[0];if(!image)return;
  const note=document.getElementById("cv-theme-note"),preview=document.getElementById("cv-theme-image-preview");
  if(!image.type.startsWith("image/")){if(note)note.textContent="Выбери файл изображения (PNG, JPG или WebP).";file.value="";return;}
  const url=URL.createObjectURL(image),img=new Image();
  img.onload=()=>{try{
   const roles=cvExtractPalette(img);
   if(!roles||!roles.background||!roles.background.length)throw new Error("Palette extraction failed");
   localStorage.removeItem("clipvi-video-background-image");
   cvApplyTheme(roles.background[0],roles.background,roles);
   if(preview){preview.src=url;preview.hidden=false;preview.alt="Загруженное изображение для цветовой палитры";}
   if(note)note.textContent="Фото загружено. Цвета подобраны отдельно для фонов, иконок, субтитров и инфографики.";
  }catch(e){URL.revokeObjectURL(url);if(note)note.textContent="Не удалось обработать фото. Попробуй JPG или PNG меньшего размера.";}
  file.value="";
  };
  img.onerror=()=>{URL.revokeObjectURL(url);if(note)note.textContent="Не удалось открыть изображение. Попробуй другой файл.";file.value="";};
  img.src=url;
 });}
cvInitTheme();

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
document.getElementById("start-project").addEventListener("click",createVideoProject);const clipviUserMedia=[];
function setupUserMediaPicker(){
  const panel=document.querySelector(".create-panel"),duration=document.getElementById("video-duration");
  if(!panel||document.getElementById("clipvi-user-media"))return;
  const box=document.createElement("section");
  box.id="clipvi-user-media";box.className="clipvi-user-media";
  box.innerHTML='<div class="clipvi-user-media-head"><div><span class="step-label">ДОПОЛНИТЕЛЬНО</span><h3>Свои материалы</h3></div><span class="clipvi-user-media-count">0 файлов</span></div><p>Добавьте фото, видео или GIF и укажите, где их использовать.</p><input type="file" id="clipvi-user-media-input" accept="image/*,video/*,.gif" multiple hidden><button type="button" class="clipvi-user-media-add" id="clipvi-user-media-add">＋ Добавить фото, видео или GIF</button><div class="clipvi-user-media-paste-hint">Или просто скопируйте фото и нажмите <kbd>Ctrl</kbd> + <kbd>V</kbd></div><div class="clipvi-user-media-list" id="clipvi-user-media-list"></div>';
  const st=document.createElement("style");
  st.textContent='.clipvi-user-media{margin:22px 0;padding:18px;border:1px solid #ffffff20;border-radius:18px;background:#ffffff08}.clipvi-user-media-head{display:flex;justify-content:space-between}.clipvi-user-media h3{margin:5px 0;font-size:17px}.clipvi-user-media p{font-size:13px;opacity:.65}.clipvi-user-media-add{width:100%;padding:13px;border:1px dashed #ffffff55;border-radius:12px;background:#ffffff0b;color:inherit;font:600 13px Montserrat}.clipvi-user-media-paste-hint{text-align:center;margin-top:10px;font-size:12px;opacity:.55}.clipvi-user-media-paste-hint kbd{padding:3px 6px;border:1px solid #ffffff30;border-radius:5px;font:inherit}.clipvi-user-media-item{display:grid;grid-template-columns:64px 1fr;gap:12px;margin-top:12px;padding:12px;border-radius:13px;background:#ffffff0d}.clipvi-user-media-item img,.clipvi-user-media-item video{width:64px;height:64px;object-fit:cover;border-radius:9px}.clipvi-user-media-item textarea,.clipvi-user-media-item select{width:100%;margin-top:7px;padding:9px;border-radius:8px;background:#151515;color:#fff;border:1px solid #ffffff24;font:12px Montserrat}.clipvi-user-media-item button{margin-top:6px;color:#ff8888;background:none;border:0}';
  document.head.appendChild(st);panel.insertBefore(box,duration.closest("label")||duration);
  const input=box.querySelector("input"),list=box.querySelector("#clipvi-user-media-list");
  const addFiles=files=>{
    [...files].forEach(file=>{
      if((file.type.startsWith("image/")||file.type.startsWith("video/"))&&file.size<=150*1024*1024){
        clipviUserMedia.push({id:"m"+Date.now()+Math.random(),file,blob:file,caption:"",mode:"card",url:URL.createObjectURL(file)});
      }
    });
    render();
  };
  const render=()=>{
    list.innerHTML="";
    box.querySelector(".clipvi-user-media-count").textContent=clipviUserMedia.length+" файлов";
    clipviUserMedia.forEach((m,i)=>{
      const item=document.createElement("div");item.className="clipvi-user-media-item";
      const th=document.createElement(m.file.type.startsWith("video/")?"video":"img");th.src=m.url;
      if(th.tagName==="VIDEO"){th.muted=true;th.loop=true;th.autoplay=true;th.playsInline=true}
      const f=document.createElement("div"),c=document.createElement("textarea");c.rows=2;c.placeholder="Подпись для ИИ";c.value=m.caption;c.addEventListener("input",()=>m.caption=c.value);
      const mode=document.createElement("select");mode.innerHTML='<option value="card">Показывать карточкой</option><option value="background">Использовать как фон</option>';mode.value=m.mode;mode.addEventListener("change",()=>m.mode=mode.value);
      const del=document.createElement("button");del.textContent="Удалить";del.addEventListener("click",()=>{URL.revokeObjectURL(m.url);clipviUserMedia.splice(i,1);render()});
      f.append(c,mode,del);item.append(th,f);list.appendChild(item);
    });
  };
  box.querySelector("button").addEventListener("click",()=>input.click());
  input.addEventListener("change",()=>{addFiles(input.files);input.value=""});
  document.addEventListener("paste",event=>{
    if(!panel.getClientRects().length)return;
    const target=event.target;
    if(target&&((target.isContentEditable)||/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName)))return;
    const pasted=[...(event.clipboardData?.items||[])].filter(item=>item.kind==="file").map(item=>item.getAsFile()).filter(Boolean);
    if(pasted.length){event.preventDefault();addFiles(pasted);}
  });
}
setupUserMediaPicker();
const WORKER_URL="https://video-radar-api.bahmetevdanil2005.workers.dev";
let activeVideoProject=null;
let renderFrame=0;
const PROJECT_DB_NAME="clipvi-projects-v1";
function openProjectDB(){return new Promise((resolve,reject)=>{const request=indexedDB.open(PROJECT_DB_NAME,1);request.onupgradeneeded=()=>{const db=request.result;if(!db.objectStoreNames.contains("projects"))db.createObjectStore("projects",{keyPath:"id"});};request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
async function saveProjectRecord(project){const db=await openProjectDB();const record={...project,id:project.id||"project-"+Date.now(),savedAt:Date.now()};return new Promise((resolve,reject)=>{const tx=db.transaction("projects","readwrite");tx.objectStore("projects").put(record);tx.oncomplete=()=>{db.close();resolve(record);};tx.onerror=()=>{db.close();reject(tx.error);};});}
async function getSavedProjects(){const db=await openProjectDB();return new Promise((resolve,reject)=>{const request=db.transaction("projects","readonly").objectStore("projects").getAll();request.onsuccess=()=>{db.close();resolve((request.result||[]).sort((a,b)=>(b.savedAt||0)-(a.savedAt||0)));};request.onerror=()=>{db.close();reject(request.error);};});}
async function restoreSavedProject(id){const all=await getSavedProjects();const project=all.find(item=>item.id===id);if(!project)throw new Error("Сохранённый проект не найден");activeVideoProject={...project,audioUrl:URL.createObjectURL(project.audioBlob)};await refreshUserLogoNames();openVideoEditor(activeVideoProject);}
async function renderSavedProjects(){const pane=document.getElementById("projects-content");if(!pane)return;let host=document.getElementById("clipvi-saved-projects");if(!host){host=document.createElement("div");host.id="clipvi-saved-projects";host.className="clipvi-saved-projects";pane.appendChild(host);}try{const projects=await getSavedProjects();host.innerHTML="";if(!document.getElementById("clipvi-project-card-style")){const style=document.createElement("style");style.id="clipvi-project-card-style";style.textContent=".clipvi-saved-projects{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:16px;margin-top:22px}.clipvi-project-card{padding:20px;border-radius:18px}.clipvi-project-card h3{margin:0 0 8px;font-size:18px}.clipvi-project-card p{opacity:.68;font-size:13px;margin:0 0 16px}.clipvi-project-card .primary-button{width:100%}";document.head.appendChild(style);}const empty=pane.querySelector(".projects-empty");if(empty)empty.hidden=projects.length>0;const count=pane.querySelector(".workspace-count");if(count)count.innerHTML='<i data-lucide="folder-check"></i> '+projects.length+' проектов';projects.forEach(project=>{const card=document.createElement("article");card.className="glass clipvi-project-card";const name=document.createElement("h3");name.textContent=project.title||"Без названия";const info=document.createElement("p");info.textContent="Сохранено · "+new Date(project.savedAt||project.createdAt||Date.now()).toLocaleString("ru-RU");const open=document.createElement("button");open.type="button";open.className="primary-button";open.textContent="Открыть проект";open.addEventListener("click",()=>restoreSavedProject(project.id).catch(error=>showError("Не удалось открыть проект",error)));card.append(name,info,open);host.appendChild(card);});refreshClipViIcons();}catch(error){showError("Не удалось загрузить сохранённые проекты",error);}}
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
  button.disabled=true;button.innerHTML="<span>Создаём сценарий…</span><span>◌</span>";
  try{
    const seconds=Number(document.getElementById("video-duration").value)||40;
    const theme={accent:localStorage.getItem("clipvi-video-accent")||"#5577ee",palette:JSON.parse(localStorage.getItem("clipvi-video-palette")||"[]"),roles:cvThemeRoles()};
    const lib=await ClipViStage.names().catch(()=>({info:[],ui:[]}));
    const scriptResponse=await fetch(WORKER_URL+"/script",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({prompt,tone:"документальный, живой и динамичный",seconds,assets:clipviUserMedia.map(m=>({caption:m.caption,mode:m.mode,type:m.file.type})),infographics:lib.info,uis:lib.ui,wps:Number(localStorage.getItem("clipvi-wps"))||0,bgs:backgroundNames,icons:[...new Set(iconItems.map(x=>x.name))],brands:popularBrands.map(b=>b[0])})}).catch(()=>{throw new Error("Не удаётся подключиться к серверу ClipVi. Проверьте публикацию Cloudflare Worker и его адрес.")});
    const scriptData=await scriptResponse.json().catch(()=>({}));
    if(!scriptResponse.ok)throw new Error(scriptData.error||"Не удалось создать сценарий");
    if(!Array.isArray(scriptData.segments)||!scriptData.segments.length)throw new Error("Worker вернул пустой сценарий");
    const narration=scriptData.segments.map(s=>s.text).join(" ");
    const libraryPlan=buildLibraryAssetPlan(prompt,scriptData.segments);
    const silentSeconds=Math.max(8,seconds);
    const audioBlob=pcmToWav(btoa("\0".repeat(24000*2*silentSeconds)),24000);
    const userMedia=clipviUserMedia.map(m=>({id:m.id,blob:m.blob,caption:m.caption,mode:m.mode,type:m.file.type,name:m.file.name}));
    activeVideoProject={id:"project-"+Date.now(),hasVoice:false,seconds,title,format:selectedFormat,quality:selectedQuality,script:scriptData,libraryPlan,theme,userMedia,audioBlob,audioUrl:URL.createObjectURL(audioBlob),createdAt:Date.now()};
    await saveProjectRecord(activeVideoProject);
    localStorage.setItem("clipvi-current-project",JSON.stringify({id:activeVideoProject.id,title,format:selectedFormat,quality:selectedQuality,script:scriptData,libraryPlan,createdAt:activeVideoProject.createdAt}));
    await renderSavedProjects();
    await refreshUserLogoNames();
    openVideoEditor(activeVideoProject);
    toast("Сценарий готов. Озвучить можно кнопкой в редакторе");
  }catch(error){
    toast(String(error.message||error).slice(0,180));
  }finally{
    button.disabled=false;button.innerHTML="<span>Создать видео</span><span>→</span>";
  }
}
async function makeVoice(project,button){
  const label=button.textContent;button.disabled=true;button.textContent="Озвучиваем…";
  try{
    const narration=project.script.segments.map(s=>s.text).join(" ");
    const response=await fetch(WORKER_URL+"/tts",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({text:narration,voice:"Kore"})}).catch(()=>{throw new Error("Сервер ClipVi недоступен при создании озвучки. Проверьте Cloudflare Worker.")});
    const data=await response.json().catch(()=>({}));
    if(!response.ok)throw new Error(data.error||"Не удалось создать озвучку");
    if(!data.pcm)throw new Error("Worker не вернул аудиодорожку");
    project.audioBlob=pcmToWav(data.pcm,data.sampleRate||24000);project.audioUrl=URL.createObjectURL(project.audioBlob);project.hasVoice=true;
    const spoken=(data.pcm.length*.75)/(2*(data.sampleRate||24000)),rate=narration.split(/\s+/).filter(Boolean).length/spoken;
    if(rate>1.2&&rate<4)localStorage.setItem("clipvi-wps",rate.toFixed(2));
    await saveProjectRecord(project);activeVideoProject=project;openVideoEditor(project);toast("Озвучка готова: "+Math.round(spoken)+" с"+(project.seconds?" из "+project.seconds:""));
  }catch(error){button.disabled=false;button.textContent=label;toast(String(error.message||error).slice(0,180));}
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
  const canvas=document.createElement("div");canvas.className="cv-view";
  const controls=document.createElement("div");controls.className="editor-controls";
  const play=document.createElement("button");play.className="primary-button editor-play";play.textContent="▶ Воспроизвести";
  const exportButton=document.createElement("button");exportButton.className="editor-export";exportButton.textContent="Скачать видео";
  const status=document.createElement("p");status.className="editor-status";status.textContent=project.hasVoice?"Предпросмотр готов · экспорт в mp4":"Видео без озвучки · нажмите «Озвучить», когда будет квота Gemini";
  const voiceButton=document.createElement("button");voiceButton.className="editor-export editor-voice";voiceButton.textContent=project.hasVoice?"Переозвучить":"Озвучить";
  voiceButton.addEventListener("click",()=>makeVoice(project,voiceButton));
  controls.append(play,voiceButton,exportButton);preview.append(canvas,controls,status);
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
  [["Фон",plan.background],["Анимация",plan.accent],["Инфографика",plan.infographic]].forEach(([label,value])=>{const chip=document.createElement("span");chip.className="editor-asset-chip";chip.textContent=label+": "+value;assetSummary.appendChild(chip);});
  side.append(scriptHead,assetSummary,segmentList,audio);layout.append(preview,side);view.append(heading,title,lead,layout);
  showView("editor");
  ClipViStage.mount(canvas,project,audio,play,exportButton,status);
  buildPlayer(canvas,audio,play,preview);
}

function buildPlayer(canvas,audio,playButton,preview){
  if(!document.getElementById("clipvi-player-style")){
    const st=document.createElement("style");st.id="clipvi-player-style";
    st.textContent=".cp-stage{position:relative;display:grid;place-items:center;border-radius:22px;overflow:hidden;background:#05070c;box-shadow:0 20px 60px rgba(0,0,0,.45)}.cp-stage canvas{display:block;max-width:100%;max-height:min(72vh,820px);width:auto;height:auto;cursor:pointer}.cp-stage:fullscreen{border-radius:0;background:#000}.cp-stage:fullscreen canvas{max-height:100vh;max-width:100vw}.cp-big{position:absolute;inset:0;margin:auto;width:84px;height:84px;border-radius:50%;border:1px solid rgba(255,255,255,.4);background:rgba(15,23,42,.55);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);display:grid;place-items:center;cursor:pointer;transition:.25s}.cp-big svg{width:36px;height:36px;fill:#fff;margin-left:4px}.cp-big.hide{opacity:0;visibility:hidden;pointer-events:none;transform:scale(.85)}.cp-bar{display:flex;align-items:center;gap:12px;margin-top:12px;padding:10px 14px;border-radius:99px;background:rgba(255,255,255,.07);border:1px solid rgba(255,255,255,.12)}.cp-bar button{width:38px;height:38px;flex:none;border:0;border-radius:50%;background:rgba(255,255,255,.1);display:grid;place-items:center;cursor:pointer}.cp-bar button svg{width:20px;height:20px;fill:#fff}.cp-time{font:700 12px/1 Montserrat,sans-serif;color:rgba(255,255,255,.72);white-space:nowrap;font-variant-numeric:tabular-nums}.cp-seek{flex:1;min-width:60px;-webkit-appearance:none;appearance:none;height:6px;border-radius:99px;outline:0;cursor:pointer;background:linear-gradient(90deg,#fff var(--p,0%),rgba(255,255,255,.2) var(--p,0%))}.cp-seek::-webkit-slider-thumb{-webkit-appearance:none;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 2px 8px rgba(0,0,0,.4)}.cp-seek::-moz-range-thumb{width:16px;height:16px;border:0;border-radius:50%;background:#fff}";
    document.head.appendChild(st);
  }
  const ic={play:'<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg>',vol:'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zm13.5 3a4.5 4.5 0 0 0-2.5-4v8a4.5 4.5 0 0 0 2.5-4z"/></svg>',mute:'<svg viewBox="0 0 24 24"><path d="M3 9v6h4l5 4V5L7 9zm13 .6L14.6 11l-1.4-1.4-1.4 1.4L13.2 12.4l-1.4 1.4 1.4 1.4 1.4-1.4 1.4 1.4 1.4-1.4-1.4-1.4 1.4-1.4z"/></svg>',full:'<svg viewBox="0 0 24 24"><path d="M5 5h5v2H7v3H5zm9 0h5v5h-2V7h-3zM5 14h2v3h3v2H5zm12 0h2v5h-5v-2h3z"/></svg>'};
  const stage=document.createElement("div");stage.className="cp-stage";canvas.replaceWith(stage);
  const big=document.createElement("button");big.type="button";big.className="cp-big";big.setAttribute("aria-label","Воспроизвести");big.innerHTML=ic.play;stage.append(canvas,big);
  const mk=(label,html)=>{const b=document.createElement("button");b.type="button";b.setAttribute("aria-label",label);b.innerHTML=html;return b;};
  const bar=document.createElement("div");bar.className="cp-bar";
  const pb=mk("Воспроизвести / пауза",ic.play),time=document.createElement("span"),seek=document.createElement("input"),mute=mk("Звук",ic.vol),fs=mk("На весь экран",ic.full);
  time.className="cp-time";seek.className="cp-seek";seek.type="range";seek.min=0;seek.max=1000;seek.value=0;seek.setAttribute("aria-label","Перемотка");
  bar.append(pb,time,seek,mute,fs);stage.after(bar);
  playButton.style.display="none";audio.controls=false;
  const fmt=s=>{s=Math.max(0,Math.floor(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0");};
  const dur=()=>isFinite(audio.duration)&&audio.duration>0?audio.duration:0;
  let running=false,seeking=false;
  let lastPlaying=null,lastTxt="",lastPct="";
  function ui(){const d=dur(),t=audio.currentTime||0,playing=!audio.paused&&!audio.ended,txt=fmt(t)+" / "+fmt(d);if(txt!==lastTxt){time.textContent=txt;lastTxt=txt}
    const pct=(d?t/d*100:0).toFixed(1);if(pct!==lastPct){if(!seeking)seek.value=d?Math.round(t/d*1000):0;seek.style.setProperty("--p",pct+"%");lastPct=pct}
    if(playing!==lastPlaying){pb.innerHTML=playing?ic.pause:ic.play;big.classList.toggle("hide",playing);lastPlaying=playing}}
  function tick(){canvas._clipviPaint(audio.currentTime||0,!audio.paused&&!audio.ended);ui();if(!audio.paused&&!audio.ended)requestAnimationFrame(tick);else running=false;}
  canvas._clipviKick=()=>{if(!running){running=true;requestAnimationFrame(tick);}};
  const toggle=()=>playButton.click();
  pb.addEventListener("click",toggle);big.addEventListener("click",toggle);canvas.addEventListener("click",toggle);
  seek.addEventListener("input",()=>{seeking=true;audio.currentTime=seek.value/1000*dur();canvas._clipviPaint(audio.currentTime,false);ui();});
  seek.addEventListener("change",()=>{seeking=false;});
  ["play","pause","ended","loadedmetadata","durationchange"].forEach(ev=>audio.addEventListener(ev,()=>{canvas._clipviPaint(audio.currentTime||0,!audio.paused&&!audio.ended);ui();}));
  mute.addEventListener("click",()=>{audio.muted=!audio.muted;mute.innerHTML=audio.muted?ic.mute:ic.vol;});
  fs.addEventListener("click",()=>{const f=stage.requestFullscreen||stage.webkitRequestFullscreen;if(f)f.call(stage);});
  preview.tabIndex=0;
  preview.addEventListener("keydown",ev=>{if(ev.target!==preview)return;if(ev.code==="Space"){ev.preventDefault();toggle();}else if(ev.code==="ArrowRight"||ev.code==="ArrowLeft"){audio.currentTime=Math.min(dur(),Math.max(0,(audio.currentTime||0)+(ev.code==="ArrowRight"?5:-5)));canvas._clipviPaint(audio.currentTime);ui();}});
  ui();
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
  const iconImages=new Map(),visualAssignments=new Map(),infographicImages=new Map(),libraryWordImages=new Map();
  let subtitleLibraryCss="";
  function readSubtitleLibraryCss(){
    const chunks=[];
    for(const sheet of [...document.styleSheets]){
      try{for(const rule of [...sheet.cssRules])chunks.push(rule.cssText);}catch{}
    }
    // Берём определения пресетов, все состояния акцентов и связанные keyframes.
    // Важно: селекторы .anim-* и .accent-card должны матчиться как CSS-классы,
    // а не как буквальная точка с обратным слешем.
    subtitleLibraryCss=chunks.filter(rule=>/(^|[\s,{])(:root|\.subtitle-demo|\.subtitle-line|\.subtitle-word|\.anim-|\.accent-card|\.kw-|\.accent-rays)|@keyframes/.test(rule)).join("\n");
  }
  readSubtitleLibraryCss();
  function makeLibraryWordImage(word,preset,accent){
    const key=[word,preset,accent].join("|");
    if(libraryWordImages.has(key))return libraryWordImages.get(key);
    const safeWord=String(word).replace(/[&<>"]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[ch]));
    const activeCss=subtitleLibraryCss.replace(/:hover/g,".active");
    const markup='<div xmlns="http://www.w3.org/1999/xhtml" style="width:620px;height:180px;display:grid;place-items:center;background:transparent;overflow:visible"><div class="subtitle-demo anim-'+preset+'" style="width:100%;height:100%;display:flex;align-items:center;justify-content:center;overflow:visible"><article class="accent-card kw-'+accent+' active" style="width:auto;height:auto;min-width:0;min-height:0;overflow:visible;border:0;background:transparent;box-shadow:none;padding:0;display:flex;align-items:center;justify-content:center"><span class="kw-text subtitle-word" style="font-family:Montserrat,sans-serif;font-size:88px;font-weight:900;white-space:nowrap">'+safeWord+'</span></article></div></div>';
    const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" width="620" height="180"><foreignObject width="620" height="180"><xhtml:div><xhtml:style>'+activeCss+'</xhtml:style>'+markup+'</xhtml:div></foreignObject></svg>';
    const img=new Image();img.onerror=()=>{libraryWordImages.delete(key);};
    img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    libraryWordImages.set(key,img);return img;
  }
  let infographicLibrary=null;
  function loadInfographicLibrary(){
    const frame=document.querySelector(".infographic-reference-frame");
    if(!frame)return;
    const read=()=>{try{const lib=frame.contentWindow?.clipviInfographicLibrary;if(lib?.templates?.length)infographicLibrary=lib;}catch{}};
    frame.addEventListener("load",read);read();
  }
  loadInfographicLibrary();
  function makeLibraryInfographic(segment){
    if(!infographicLibrary||!segment)return null;
    const key=segment.index;if(infographicImages.has(key))return infographicImages.get(key);
    const text=(segment.text||"").toLocaleLowerCase("ru-RU");
    const categories=[
      {keys:["рост","увелич","процент","доля","эффектив","результат","статист","данн"],names:["Столбцы роста","Линия тренда","Кольцо прогресса","Горизонтальные полосы","Рост %"]},
      {keys:["сравн","лучше","хуже","против","разниц"],names:["VS сравнение","До / После"]},
      {keys:["этап","шаг","процесс","сначала","затем","план"],names:["Шаги","Дорожная карта","Статус этапов"]},
      {keys:["отзыв","оценк","рейтинг","клиент"],names:["Отзыв","Рейтинг","Звёзды"]},
      {keys:["время","срок","таймер","дата"],names:["Таймер","Таймер подробный","Колесо даты"]},
      {keys:["список","задач","провер","готов"],names:["Чек-лист","Пункты"]}
    ];
    const category=categories.find(c=>c.keys.some(k=>text.includes(k)));
    const templates=infographicLibrary.templates;
    const selected=(category&&templates.find(t=>category.names.includes(t.name)))||templates.find(t=>t.name===plan.infographic)||templates[1];
    if(!selected)return null;
    const doc=document.implementation.createHTMLDocument("ClipVi infographic");
    const style=doc.createElement("style");style.textContent=infographicLibrary.css;doc.head.appendChild(style);
    const stage=doc.createElement("div");stage.className="stage";stage.style.cssText="width:640px;height:400px;aspect-ratio:16/10;display:grid;place-items:center;overflow:hidden;background:transparent;";
    stage.innerHTML=selected.html;
    const card=stage.querySelector(".c");if(card){card.style.width="88%";card.style.maxHeight="94%";}
    // Меняем только текстовые подписи внутри оригинального шаблона, сохраняя его структуру и стили.
    const phrase=(segment.text||"").replace(/[.!?].*$/,"").trim();
    const labelNodes=[...stage.querySelectorAll("small")];
    if(labelNodes.length&&phrase)labelNodes[0].textContent=phrase.slice(0,42);
    const titleNode=stage.querySelector(".c b");
    if(titleNode&&phrase&&titleNode.textContent.length<24)titleNode.textContent=phrase.slice(0,28);
    const infoPalette=cvRolePalette("infographic",cvRolePalette("background",["#5577ee"]));
    let infoColorIndex=0;
    const recolorInfo=value=>String(value||"").replace(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi,token=>{
      let r,g,b,a=null;
      if(token[0]==="#"){let h=token.slice(1);if(h.length===3||h.length===4)h=h.split("").map(x=>x+x).join("");r=parseInt(h.slice(0,2),16);g=parseInt(h.slice(2,4),16);b=parseInt(h.slice(4,6),16);if(h.length===8)a=parseInt(h.slice(6,8),16)/255;}
      else{const v=token.match(/[\d.]+/g)||[];r=+v[0];g=+v[1];b=+v[2];if(v.length>3)a=+v[3];}
      if(!Number.isFinite(r)||!Number.isFinite(g)||!Number.isFinite(b)||Math.max(r,g,b)-Math.min(r,g,b)<22)return token;
      const c=infoPalette[infoColorIndex++%infoPalette.length],rr=parseInt(c.slice(1,3),16),gg=parseInt(c.slice(3,5),16),bb=parseInt(c.slice(5,7),16);
      return token[0]==="#"?(a===null?c:"rgba("+rr+","+gg+","+bb+","+a+")"):"rgba("+rr+","+gg+","+bb+","+(a===null?1:a)+")";
    });
    const css=recolorInfo([...doc.querySelectorAll("style")].map(x=>x.textContent).join("\n"));
    [...stage.querySelectorAll("*")].forEach(el=>{for(const attr of ["style","fill","stroke","color","stop-color"]){const v=el.getAttribute(attr);if(v)el.setAttribute(attr,recolorInfo(v));}});
    const markup=stage.outerHTML;
    const svg='<svg xmlns="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" width="640" height="400"><foreignObject x="0" y="0" width="640" height="400"><xhtml:div style="width:640px;height:400px;overflow:hidden;background:transparent;--e:cubic-bezier(.22,1.35,.36,1)"><xhtml:style>'+css+'</xhtml:style>'+markup+'</xhtml:div></foreignObject></svg>';
    const img=new Image();img.onload=()=>{infographicImages.set(key,img);paint(audio.currentTime||0);};img.onerror=()=>{infographicImages.delete(key);console.warn("ClipVi: не удалось отобразить шаблон инфографики",selected.name);};img.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);
    infographicImages.set(key,img);return img;
  }
  const visualRules=[
    {keys:["робот","нейросет","искусственн","алгоритм","компьютер","технолог","цифров"],icon:"robot"},
    {keys:["космос","планет","звезд","вселен","спутник"],icon:"satellite"},
    {keys:["лес","растен","природ","эколог","животн","океан","климат"],icon:"leaf"},
    {keys:["спорт","футбол","баскетбол","теннис","побед","матч"],icon:"trophy"},
    {keys:["здоров","врач","медицин","сердц","организм"],icon:"heart-pulse"},
    {keys:["деньг","финанс","эконом","бизнес","рынок","инвестиц","продаж"],icon:"chart-line"},
    {keys:["закон","государств","политик","президент","выбор"],icon:"bank"},
    {keys:["истори","древн","войн","цивилизац","эпох"],icon:"book-open"},
    {keys:["школ","образован","учен","наук","студент"],icon:"school"},
    {keys:["музык","песн","звук","артист","концерт"],icon:"music"},
    {keys:["путешеств","страна","город","туризм"],icon:"earth"},
    {keys:["автомобил","машин","транспорт","дорог"],icon:"car"},
    {keys:["новост","медиа","журналист","интернет","соцсет"],icon:"newspaper"}
  ];
  const fallbackVisuals=["lightbulb","robot","satellite","leaf","trophy","heart-pulse","chart-line","bank","book-open","school","music","earth","car","newspaper","camera","rocket","brain","tree","palette","shield"];
  function visualForSegment(segment){
    if(!segment)return {image:null};
    if(visualAssignments.has(segment.index))return visualAssignments.get(segment.index);
    const value=(segment.text||"").toLocaleLowerCase("ru-RU");
    const match=visualRules.find(rule=>rule.keys.some(key=>value.includes(key)));
    const previous=visualAssignments.get(segment.index-1)?.name;
    let name=match?.icon||fallbackVisuals[segment.index%fallbackVisuals.length];
    if(name===previous)name=fallbackVisuals[(fallbackVisuals.indexOf(name)+1)%fallbackVisuals.length];
    const item={name,image:null};visualAssignments.set(segment.index,item);
    if(!iconImages.has(name)){
      iconImages.set(name,null);
      fetch("https://api.iconify.design/mdi/"+encodeURIComponent(name)+".svg?color="+encodeURIComponent(localStorage.getItem("clipvi-video-accent")||"#5577ee"))
        .then(response=>response.ok?response.blob():Promise.reject())
        .then(blob=>{const url=URL.createObjectURL(blob),img=new Image();img.onload=()=>{iconImages.set(name,img);item.image=img;URL.revokeObjectURL(url);paint(audio.currentTime||0);};img.src=url;})
        .catch(()=>{});
    }
    item.image=iconImages.get(name);return item;
  }
  // Чередуем настоящие SVG-иконки и UI-инфографику из набора библиотеки: один визуальный блок на фразу.
  
  const motionVideoStates=new Map();
  function paintBackground(w,h,time,backgroundName){
    const idx=backgroundNames.indexOf(backgroundName);
    if(idx<0)return;
    if(idx<legacyBackgroundNames.length){
      function paintLegacyBackground(w,h,time,backgroundName){
    const idx=Math.max(0,legacyBackgroundNames.indexOf(backgroundName));
    const t=time;
    let palette=[];try{palette=JSON.parse(localStorage.getItem("clipvi-video-palette")||"[]")}catch(_){}
    const colors=palette.length?palette:["#5577ee"];
    const rgb=hex=>{const h=hex.replace("#","");return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)].join(",")};
    const c1=rgb(colors[0]),c2=rgb(colors[1]||colors[0]),c3=rgb(colors[2]||colors[0]);
    const grad=ctx.createLinearGradient(0,0,w,h);
    grad.addColorStop(0,colors[0]);grad.addColorStop(.52,colors[1]||colors[0]);grad.addColorStop(1,colors[2]||colors[0]);
    ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
    ctx.save();
    const blue="rgba("+c1+",";
    if(idx===0||idx===1||idx===2||idx===4||idx===9||idx===10){
      if(idx===0||idx===9){
        ctx.strokeStyle=blue+".24)";ctx.lineWidth=Math.max(1,w*.0015);
        const shift=(t*28)%Math.max(28,w*.085),gap=Math.max(24,w*.085);
        for(let x=-gap+shift;x<w+gap;x+=gap){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,h);ctx.stroke();}
        for(let y=-gap+shift;y<h+gap;y+=gap){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(w,y);ctx.stroke();}
      }else if(idx===1){
        ctx.translate(w/2,h/2);ctx.rotate(t*.08);ctx.strokeStyle=blue+".18)";ctx.lineWidth=Math.max(2,w*.002);
        for(let n=0;n<36;n++){ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w*1.25,0);ctx.stroke();ctx.rotate(Math.PI/18);}
      }else if(idx===2){
        ctx.fillStyle=blue+".42)";
        const gap=Math.max(18,w*.06),offset=(t*24)%gap;
        for(let y=-gap+offset;y<h;y+=gap)for(let x=gap/2;x<w;x+=gap){ctx.beginPath();ctx.arc(x,y,Math.max(1,w*.002),0,Math.PI*2);ctx.fill();}
      }else if(idx===4){
        ctx.strokeStyle=blue+".2)";ctx.lineWidth=Math.max(2,w*.002);
        const shift=(t*42)%(w*.12);
        for(let n=-h;n<w+h;n+=Math.max(32,w*.085)){ctx.beginPath();ctx.moveTo(n+shift,0);ctx.lineTo(n-h+shift,h);ctx.stroke();}
      }else{
        const pulse=(t%3.5)/3.5;
        ctx.strokeStyle=blue+(1-pulse)*".7)";ctx.lineWidth=Math.max(2,w*.002);
        for(let n=0;n<3;n++){const r=((pulse+n/3)%1)*Math.max(w,h)*.8;ctx.beginPath();ctx.arc(w/2,h/2,r,0,Math.PI*2);ctx.stroke();}
      }
    }else if(idx>=6&&idx<=8){
      const cols=18,rows=30;
      for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){
        const wave=Math.sin(x*.48+y*.32+t*1.6)+Math.cos(x*.27-y*.55-t);
        const alpha=idx===6?.06+Math.max(0,wave)*.12:idx===7?.04+Math.max(0,Math.sin(x*1.8+y*.9+t*2))*.18:.04+Math.max(0,wave)*.1;
        ctx.fillStyle="rgba("+(idx===7?c2:c1)+","+alpha+")";
        const cw=w/cols,ch=h/rows;ctx.fillRect(x*cw+cw*.12,y*ch+ch*.12,cw*.72,ch*.72);
      }
    }else if(idx===11||idx===12||idx===13){
      const count=idx===11?90:idx===12?130:100;
      for(let n=0;n<count;n++){
        const x=((n*7919)%1000)/1000*w;
        const speed=idx===11?2.8:idx===12?1.8:3.4;
        const y=((n*3571/1000* h/1000+t*speed*60)%(h+80))-40;
        if(idx===12){
          ctx.fillStyle="rgba("+c2+",.7)";ctx.font=Math.max(10,w*.018)+"px monospace";ctx.fillText(n%2?"1":"0",x,y);
        }else{
          ctx.strokeStyle="rgba("+c1+",.45)";ctx.lineWidth=Math.max(1,w*.0015);ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x,y-(idx===11?24:42));ctx.stroke();
        }
      }
    }
    if(idx===5){
      const glow=ctx.createRadialGradient(w*.5,h*.45,0,w*.5,h*.45,w*.72);
      glow.addColorStop(0,"rgba(255,255,255,.2)");glow.addColorStop(1,"rgba(255,255,255,0)");
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    }else if(idx===9||idx===10){
      const glow=ctx.createRadialGradient(w*(.5+Math.sin(t*.2)*.18),h*(.45+Math.cos(t*.17)*.12),0,w*.5,h*.5,w*.8);
      glow.addColorStop(0,"rgba("+c2+",.18)");glow.addColorStop(1,"rgba("+c2+",0)");
      ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
    }
    ctx.restore();
  }
      paintLegacyBackground(w,h,time,backgroundName);
      return;
    }
    const effectIndex=idx-legacyBackgroundNames.length;
    const key=effectIndex+":"+w+":"+h;
    let state=motionVideoStates.get(key);
    if(!state){state=ClipViMotionBackgrounds.init(effectIndex,w,h);motionVideoStates.set(key,state);}
    let palette=[];try{palette=JSON.parse(localStorage.getItem("clipvi-video-palette")||"[]")}catch(_){}
    ClipViMotionBackgrounds.setPalette(palette);
    ClipViMotionBackgrounds.draw(effectIndex,ctx,w,h,time,.016,state);
  }
  function paintOld(time){
    const w=canvas.width,h=canvas.height,progress=Math.max(0,Math.min(1,time/Math.max(audio.duration||1,1)));
    const active=boundaries.find(x=>progress>=x.start&&progress<x.end)||boundaries[boundaries.length-1],local=active?Math.max(0,(progress-active.start)/(active.end-active.start)):0;
    const baseBackgroundIndex=Math.max(0,backgroundNames.indexOf(plan.background));
    const bgName=active?backgroundNames[(baseBackgroundIndex+active.index)%backgroundNames.length]:plan.background;
    paintBackground(w,h,time,bgName);
    const segmentFade=active?Math.min(1,local/.12,(1-local)/.12):1;
    ctx.fillStyle="rgba(255,255,255,"+(1-Math.max(0,segmentFade))*.16+")";ctx.fillRect(0,0,w,h);
    const hookDuration=1.6;
    if(time<hookDuration){const hookAlpha=Math.min(1,time/.18,(hookDuration-time)/.35);ctx.save();ctx.globalAlpha=Math.max(0,hookAlpha);ctx.textAlign="center";ctx.textBaseline="middle";let hookSize=Math.round(w*.105);ctx.font="900 "+hookSize+"px Montserrat,sans-serif";const hook=(project.script.title||project.title).toLocaleUpperCase("ru-RU");while(ctx.measureText(hook).width>w*.84&&hookSize>w*.045){hookSize=Math.round(hookSize*.94);ctx.font="900 "+hookSize+"px Montserrat,sans-serif";}ctx.fillStyle="#fff";ctx.fillText(hook,w/2,h*.5,w*.88);ctx.restore();}

    const words=active?.words||[];
    
    const wordIndex=Math.min(Math.max(0,words.length-1),Math.floor(local*Math.max(1,words.length)));
    const rawWord=(words[wordIndex]||"").toLocaleUpperCase("ru-RU");
    const word=rawWord.trim();
    const clean=word.replace(/[^\\p{L}\\p{N}-]/gu,"");
    const stopWords=new Set(["ЭТО","ЭТОТ","ЭТА","ЭТИ","ИЛИ","ДЛЯ","ЧТО","КАК","ПРИ","НАД","ПОД","ЕГО","ЕЁ","ОНИ","ОНА","МЫ","ВЫ","ТАК","УЖЕ","ЕЩЁ","БЫТЬ","БЫЛ","БЫЛА","БЫЛИ","БУДЕТ","МОЖЕТ","МОЖНО","КОГДА","ГДЕ","ПОСЛЕ","ПЕРЕД","ЕСЛИ","ЧТОБЫ"]);
    const hasDigit=/\\d/.test(clean);
    const originalWord=(words[wordIndex]||"").trim();
    const isAllCaps=originalWord.length>=2&&originalWord===originalWord.toLocaleUpperCase("ru-RU")&&/[A-ZА-ЯЁ]/.test(originalWord);
    const isBrandOrName=isAllCaps||(wordIndex>0&&/^[A-ZА-ЯЁ][a-zа-яё]{2,}$/.test(originalWord))||hasDigit;
    const isKeyword=(clean.length>=7&&!stopWords.has(clean))||hasDigit||isBrandOrName;
    const preset=(active?.index||0)%8+1;
    const elapsed=(local* Math.max(1,words.length))%1;
    const enter=Math.min(1,elapsed/.28),leave=Math.min(1,(1-elapsed)/.22);
    const alpha=Math.max(0,Math.min(1,enter,leave));
    const baseFont=Math.round(w*(project.format==="horizontal"?.095:.12));
    ctx.save();ctx.textAlign="center";ctx.textBaseline="middle";
    ctx.font="900 "+baseFont+"px Montserrat, sans-serif";
    let fitted=baseFont;
    const safeHeight=h*.22;
    while((ctx.measureText(word).width>w*.78||fitted>safeHeight)&&fitted>w*.035){fitted=Math.round(fitted*.94);ctx.font="900 "+fitted+"px Montserrat, sans-serif";}
    // Один визуальный объект на фразу. Он закреплён в своей зоне;
    // субтитр занимает только свободную часть кадра.
    const currentVisual=visualAssignments.get(active?.index)||visualForSegment(active);
    const visualIsInfographic=Boolean(active&&active.index%2===1);
    const visualSide=(active?.index||0)%2===0?"left":"right";
    const visualCenterX=visualSide==="left"?w*.245:w*.755;
    const textCenterX=visualSide==="left"?w*.70:w*.30;
    const visualCenterY=h*.50;
    const visualSize=Math.min(w*.34,h*.43);
    let offsetY=0,scale=1,scaleY=1,blur=0,rotate=0;
    if(preset===1)offsetY=(1-enter)*fitted*.65;
    if(preset===2)scale=.45+.55*enter;
    if(preset===3){scale=1.08-.08*enter;blur=(1-enter)*12;}
    if(preset===4)rotate=(1-enter)*Math.PI*.48;
    if(preset===5)offsetY=-(1-enter)*fitted*.8;
    if(preset===6)rotate=(1-enter)*Math.PI*.48;
    if(preset===7){scale=1.35-.35*enter;blur=(1-enter)*6;}
    if(preset===8){offsetY=-(1-enter)*fitted;scaleY=1.35-.35*enter;}
    ctx.save();ctx.globalAlpha=alpha;ctx.textAlign="center";ctx.textBaseline="middle";
    const textMaxWidth=w*.48;
    let fittedWord=baseFont;
    ctx.font="900 "+fittedWord+"px Montserrat,sans-serif";
    while((ctx.measureText(word).width>textMaxWidth||fittedWord>h*.22)&&fittedWord>w*.035){
      fittedWord=Math.round(fittedWord*.94);ctx.font="900 "+fittedWord+"px Montserrat,sans-serif";
    }
    ctx.translate(textCenterX,h*.5+offsetY);ctx.rotate(rotate);ctx.scale(scale,scaleY);
    if(blur)ctx.filter="blur("+blur+"px)";
    const segmentAccents=new Set((project.script.segments[active?.index]?.accents||[]).map(x=>String(x).trim().toLocaleUpperCase("ru-RU")));
    const isAccent=isKeyword||segmentAccents.has(String(words[wordIndex]||"").trim().toLocaleUpperCase("ru-RU"));
    ctx.shadowColor=isAccent?"rgba(105,145,255,.9)":"rgba(0,0,0,.35)";
    ctx.shadowBlur=isAccent?Math.max(8,fittedWord*.16):Math.max(2,fittedWord*.035);
    if(isAccent){
      const grad=ctx.createLinearGradient(0,-fittedWord*.55,0,fittedWord*.55);
      grad.addColorStop(0,"#ffffff");grad.addColorStop(.48,"#a9c2ff");grad.addColorStop(1,"#5b83ff");
      ctx.fillStyle=grad;
    }else ctx.fillStyle="#ffffff";
    ctx.fillText(word,0,0,textMaxWidth);
    ctx.restore();

    // Показываем исходный шаблон из библиотеки ClipVi без собственной перерисовки.
    if(visualIsInfographic){
      const infoAlpha=Math.max(0,Math.min(1,Math.min(local/.18,(1-local)/.16)));
      const libraryImage=makeLibraryInfographic(active);
      if(libraryImage?.complete&&libraryImage.naturalWidth){
        const cardW=Math.min(w*.62,h*.48),cardH=cardW*.625;
        ctx.save();ctx.globalAlpha=infoAlpha;
        const pop=.96+.04*Math.min(1,local/.2);ctx.translate(visualCenterX,visualCenterY);ctx.scale(pop,pop);
        ctx.drawImage(libraryImage,-cardW/2,-cardH/2,cardW,cardH);ctx.restore();
      }
    }

    // Анимированная SVG-пиктограмма из набора Material Design Icons.
    const visualIntro=Math.min(1,local/.2),visualOutro=Math.min(1,(1-local)/.18);
    const visualAlpha=Math.max(0,Math.min(1,visualIntro,visualOutro));
    if(!visualIsInfographic&&visualAlpha>.01&&currentVisual?.image){
      const iconSize=Math.min(w*.31,h*.34),pulse=1+.045*Math.sin(time*5);
      ctx.save();ctx.globalAlpha=visualAlpha;ctx.translate(visualCenterX,visualCenterY);
      ctx.rotate(Math.sin(time*1.6)*.055);
      ctx.scale((.72+.28*visualIntro)*pulse,(.72+.28*visualIntro)*pulse);
      ctx.shadowColor="rgba("+c1+",.25)";ctx.shadowBlur=w*.02;
      ctx.drawImage(currentVisual.image,-iconSize/2,-iconSize/2,iconSize,iconSize);
      ctx.restore();
    }
  }
  const engine=window.ClipViEngine.create(canvas,project,audio,()=>paint(audio.currentTime||0));
  function paint(time){engine.paint(time);}
  canvas._clipviPaint=paint;
  function frame(){if(canvas._clipviKick){canvas._clipviKick();return;}paint(audio.currentTime||0);if(!audio.paused&&!audio.ended)renderFrame=requestAnimationFrame(frame);}
  audio.addEventListener("loadedmetadata",()=>paint(0),{once:true});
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
  if(event.target.closest&&event.target.closest(".editor-preview,.video-canvas"))return;
  const panel=event.target.closest&&event.target.closest(".glass");
  if(!panel||panel.classList.contains("editor-preview"))return;
  const rect=panel.getBoundingClientRect();
  panel.style.setProperty("--mx",(event.clientX-rect.left)+"px");
  panel.style.setProperty("--my",(event.clientY-rect.top)+"px");
});
let toastTimer;
function showError(message,error,opts){
 const details=[String(message||"Неизвестная ошибка"),error?.stack||error?.message||""].filter(Boolean).join("\\n\\n");
 let panel=document.getElementById("clipvi-error-panel");
 if(!panel){
  panel=document.createElement("section");panel.id="clipvi-error-panel";panel.setAttribute("role","alert");panel.setAttribute("aria-live","assertive");
  panel.innerHTML='<div class="clipvi-error-head"><strong>Ошибка ClipVi</strong><button type="button" class="clipvi-error-close" aria-label="Закрыть">×</button></div><pre class="clipvi-error-details"></pre><div class="clipvi-error-actions"><button type="button" class="clipvi-error-copy">Скопировать ошибку</button><button type="button" class="clipvi-error-download">Скачать отчёт</button><span class="clipvi-error-copy-status" aria-live="polite"></span></div>';
  const style=document.createElement("style");style.textContent="#clipvi-error-panel{position:fixed;z-index:99999;left:16px;right:16px;bottom:calc(18px + env(safe-area-inset-bottom));max-height: min(65vh,520px);overflow:auto;padding:16px;border:1px solid #ef6464;border-radius:16px;background:#171820;color:#fff;box-shadow:0 12px 48px #0008;font:14px/1.45 system-ui,sans-serif}#clipvi-error-panel .clipvi-error-head,#clipvi-error-panel .clipvi-error-actions{display:flex;align-items:center;justify-content:space-between;gap:12px}#clipvi-error-panel .clipvi-error-head{margin-bottom:10px}#clipvi-error-panel .clipvi-error-close{border:0;background:transparent;color:#fff;font-size:26px;cursor:pointer}#clipvi-error-panel .clipvi-error-details{white-space:pre-wrap;overflow-wrap:anywhere;max-height:35vh;overflow:auto;margin:0 0 12px;color:#ffd9d9;font:12px/1.5 ui-monospace,monospace}#clipvi-error-panel .clipvi-error-copy{border:0;border-radius:9px;padding:10px 14px;background:#fff;color:#171820;font-weight:650;cursor:pointer}#clipvi-error-panel .clipvi-error-copy-status{font-size:12px;color:#b8f2c8}#clipvi-error-panel .clipvi-error-download{border:1px solid #ffffff55;border-radius:9px;padding:10px 14px;background:#282b36;color:#fff;font-weight:650;cursor:pointer}";
  document.head.appendChild(style);document.body.appendChild(panel);
  panel.querySelector(".clipvi-error-close").addEventListener("click",()=>panel.remove());
  panel.querySelector(".clipvi-error-download").addEventListener("click",()=>{const blob=new Blob([panel.dataset.error||""],{type:"text/plain;charset=utf-8"});const url=URL.createObjectURL(blob);const link=document.createElement("a");link.href=url;link.download="clipvi-error-report.txt";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);panel.querySelector(".clipvi-error-copy-status").textContent="Отчёт скачан";});
  panel.querySelector(".clipvi-error-copy").addEventListener("click",async()=>{
   const value=panel.dataset.error||"";
   try{await navigator.clipboard.writeText(value);panel.querySelector(".clipvi-error-copy-status").textContent="Скопировано";}
   catch(copyError){const area=document.createElement("textarea");area.value=value;area.style.position="fixed";area.style.opacity="0";document.body.appendChild(area);area.select();const ok=document.execCommand("copy");area.remove();panel.querySelector(".clipvi-error-copy-status").textContent=ok?"Скопировано":"Не удалось скопировать — выделите текст ошибки вручную";}
  });
 }
 panel.dataset.error=details;panel.querySelector(".clipvi-error-details").textContent=details;panel.hidden=false;if(!(opts&&opts.persist===false)){try{localStorage.setItem("clipvi-last-error",JSON.stringify({details,at:new Date().toISOString()}));}catch(storageError){}}
}
window.addEventListener("DOMContentLoaded",()=>{try{const saved=JSON.parse(localStorage.getItem("clipvi-last-error")||"null");if(saved?.details){localStorage.removeItem("clipvi-last-error");showError("Последняя ошибка (сохранена): "+saved.at,new Error(String(saved.details).split("Последняя ошибка (сохранена)")[0].trim()),{persist:false});}}catch(error){}});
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
  refreshClipViIcons();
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
const libraryIconPanel=document.getElementById("library-icon-panel")||document.createElement("section");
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
    const showUi=category==="UI";const showInfographics=category==="Инфографика";const showMedia=["Видео","Гиф","Логотипы"].includes(category);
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


const legacyBackgroundNames=["Сетка вниз","Лучи из центра","Точки вниз","Пульс из центра","Диагональные полосы","Плавный градиент","Матрица-лава","Точечная лава","Волновая матрица","Аврора-поток","Волновой перелив","Гиперпрыжок","Бинарный дождь","Линейный дождь"];
const backgroundCanvases=[];
let backgroundRunning=false;
legacyBackgroundNames.forEach((name,index)=>{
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
try{const saved=JSON.parse(localStorage.getItem("clipvi-video-palette")||"[]");if(saved.length)cvApplyLibraryColors(saved);}catch(_){}
function stopLegacyBackgroundCanvases(){
 backgroundRunning=false;
 backgroundCanvases.forEach(canvas=>{if(canvas._raf)cancelAnimationFrame(canvas._raf);canvas._raf=0;});
}
function startLegacyBackgroundCanvases(){
 stopLegacyBackgroundCanvases();backgroundRunning=true;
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
  let lastFrame=0;
  function draw(now=0){
   if(!backgroundRunning)return;
   if(now-lastFrame<33){canvas._raf=requestAnimationFrame(draw);return;}
   lastFrame=now;
   const palette=cvRolePalette("icons",JSON.parse(localStorage.getItem("clipvi-video-palette")||"[]"))
   const c1=palette[0]||"#5577ee",c2=palette[1]||c1;
   const rgb=hex=>{const h=hex.replace("#","");return [parseInt(h.slice(0,2),16),parseInt(h.slice(2,4),16),parseInt(h.slice(4,6),16)].join(",")};
   if(effect===12||effect===13||effect===14||effect===11)ctx.clearRect(0,0,w,h);
   if(effect===11){
    ctx.lineWidth=2.5;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="rgba("+rgb(c1)+", 0.35)";
    const numLines=26;
    for(let i=0;i<numLines;i++){
     const yBase=(i/(numLines-1))*h,phase=i*.3,amp=15+Math.sin(i*1.5)*8,freq=.006+Math.sin(i*.8)*.002;
     ctx.beginPath();
     for(let x=-20;x<=w+20;x+=5){const y=yBase+Math.sin(x*freq+t+phase)*amp+Math.sin(x*.015-t*1.2+i*.5)*12;x===-20?ctx.moveTo(x,y):ctx.lineTo(x,y);}
     ctx.stroke();
    }
    ctx.globalCompositeOperation="source-atop";
    const shift1=(t*60)%(w*2)-w,grad1=ctx.createLinearGradient(shift1,0,shift1+w,0);
    grad1.addColorStop(0,"rgba("+rgb(c2)+", 0)");grad1.addColorStop(.5,"rgba("+rgb(c2)+", 0.85)");grad1.addColorStop(1,"rgba("+rgb(c2)+", 0)");ctx.fillStyle=grad1;ctx.fillRect(0,0,w,h);
    const shift2=(-t*35)%(w*2),grad2=ctx.createLinearGradient(shift2,0,shift2+w,0);
    grad2.addColorStop(0,"rgba("+rgb(c2)+", 0)");grad2.addColorStop(.5,"rgba("+rgb(c2)+", 0.9)");grad2.addColorStop(1,"rgba("+rgb(c2)+", 0)");ctx.fillStyle=grad2;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation="source-over";t+=.025;
   }else if(effect===12){
    ctx.fillStyle="rgba("+rgb(c2)+", 0.10)";ctx.fillRect(0,0,w,h);
    stars.forEach(star=>{const x=w/2+(star.x/star.z)*100,y=h/2+(star.y/star.z)*100,px=w/2+(star.x/(star.z+6))*100,py=h/2+(star.y/(star.z+6))*100;
     if(x>0&&x<w&&y>0&&y<h){ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);const alpha=Math.max(0,1-star.z/w);ctx.strokeStyle="rgba("+rgb(c1)+","+alpha+")";ctx.lineWidth=alpha*2.5;ctx.stroke();}
     star.z-=4;if(star.z<2){star.z=w*1.2;star.x=(Math.random()-.5)*w*2;star.y=(Math.random()-.5)*h*2;}
    });
   }else if(effect===13){
    ctx.clearRect(0,0,w,h);ctx.font="bold 14px monospace";ctx.textAlign="center";ctx.textBaseline="middle";
    columns.forEach(col=>{
     col.chars.forEach((char,index)=>{const alpha=(1-index/col.chars.length)*.8;ctx.fillStyle=index===0?"rgba("+rgb(c2)+","+(alpha+.2)+")":"rgba("+rgb(c1)+","+alpha+")";ctx.fillText(char,col.x,col.y-index*14);});
     col.y+=col.speed;if(col.y-col.chars.length*14>h){col.y=-28;col.speed=1.5+Math.random()*2.5;col.chars=Array.from({length:Math.floor(Math.random()*12)+6},()=>Math.random()>.5?"1":"0");}
     if(Math.random()<.1){const idx=Math.floor(Math.random()*col.chars.length);col.chars[idx]=Math.random()>.5?"1":"0";}
    });
   }else if(effect===14){
    ctx.lineWidth=1.8;ctx.lineCap="round";
    lines.forEach(line=>{const grad=ctx.createLinearGradient(line.x,line.y,line.x,line.y-line.length);grad.addColorStop(0,"rgba("+rgb(c1)+", 0.8)");grad.addColorStop(1,"rgba("+rgb(c2)+", 0)");ctx.strokeStyle=grad;ctx.beginPath();ctx.moveTo(line.x,line.y);ctx.lineTo(line.x,line.y-line.length);ctx.stroke();line.y+=line.speed;if(line.y-line.length>h){line.y=-line.length;line.speed=3+Math.random()*4;line.length=20+Math.random()*40;}});
   }
   canvas._raf=requestAnimationFrame(draw);
  }
  draw();
 });
}
window.addEventListener("resize",()=>{if(backgroundRunning)backgroundCanvases.forEach(canvas=>canvas._resize&&canvas._resize());});



const backgroundNames=[...legacyBackgroundNames,...ClipViMotionBackgrounds.names];
const motionLibraryCanvases=[];
legacyBackgroundNames.length;
ClipViMotionBackgrounds.names.forEach((name,index)=>{
 const card=document.createElement("article");card.className="background-card";
 const stage=document.createElement("div");stage.className="background-stage motion-background-stage";
 const canvas=document.createElement("canvas");canvas.className="motion-background-canvas";canvas.dataset.effect=String(index);
 stage.appendChild(canvas);
 const label=document.createElement("span");label.className="background-card-label";label.textContent=String(legacyBackgroundNames.length+index+1).padStart(2,"0")+" · "+name;
 stage.appendChild(label);card.appendChild(stage);backgroundGrid.appendChild(card);motionLibraryCanvases.push(canvas);
});
function startMotionLibraryCanvases(){
 stopMotionLibraryCanvases();
 const palette=(()=>{try{return JSON.parse(localStorage.getItem("clipvi-video-palette")||"[]")}catch(_){return []}})();
 ClipViMotionBackgrounds.setPalette(palette);
 motionLibraryCanvases.forEach((canvas,index)=>{
  const ctx=canvas.getContext("2d");let w=1,h=1,dpr=1,t=0,last=performance.now(),state=null;
  function resize(){const rect=canvas.parentElement.getBoundingClientRect();w=Math.max(1,rect.width);h=Math.max(1,rect.height);dpr=Math.min(window.devicePixelRatio||1,2);canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);ctx.setTransform(dpr,0,0,dpr,0,0);state=ClipViMotionBackgrounds.init(index,w,h);}
  resize();canvas._resize=resize;
  function draw(now){if(!backgroundRunning)return;if(now-lastFrame<33){canvas._raf=requestAnimationFrame(draw);return;}const dt=Math.min(.05,Math.max(0,(now-last)/1000));last=now;lastFrame=now;t+=dt;ClipViMotionBackgrounds.draw(index,ctx,w,h,t,dt,state);canvas._raf=requestAnimationFrame(draw);}
  let lastFrame=0;
  canvas._raf=requestAnimationFrame(draw);
 });
}
function stopMotionLibraryCanvases(){motionLibraryCanvases.forEach(canvas=>{if(canvas._raf)cancelAnimationFrame(canvas._raf);canvas._raf=0;});}
function startBackgroundCanvases(){startLegacyBackgroundCanvases();startMotionLibraryCanvases();}
function stopBackgroundCanvases(){stopLegacyBackgroundCanvases();stopMotionLibraryCanvases();}
window.addEventListener("resize",()=>{if(backgroundRunning)motionLibraryCanvases.forEach(canvas=>canvas._resize&&canvas._resize());});
// User media library: files are stored as Blobs in IndexedDB and survive page reloads.
const mediaInput=document.getElementById("media-file-input");
const mediaDropzone=document.getElementById("media-upload-zone");
const mediaGrid=document.getElementById("media-library-grid");
const mediaEmpty=document.getElementById("media-library-empty");
const mediaTitle=document.getElementById("media-panel-title");
const mediaCount=document.getElementById("media-total-count");
const mediaHint=document.getElementById("media-upload-hint");
const mediaStorageNote=document.getElementById("media-storage-note");
let currentMediaCategory="Видео";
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
const BRAND_SOURCES={};
async function refreshUserLogoNames(){try{const files=await mediaRequest("readonly",s=>s.getAll());window.clipviUserLogoNames=files.filter(f=>f.category==="Логотипы").map(f=>f.displayName||f.name.replace(/\.[^.]+$/,""))}catch(_){}}
window.clipviLogoSources=async function(name){
 const low=String(name).toLowerCase();
 try{const files=await mediaRequest("readonly",s=>s.getAll());const f=files.find(x=>x.category==="Логотипы"&&String(x.displayName||x.name.replace(/\.[^.]+$/,"")).toLowerCase()===low&&((x.type||"").startsWith("image/")||/\.svg$/i.test(x.name)));if(f)return{user:URL.createObjectURL(f.blob)};}catch(_){}
 if(!Object.keys(BRAND_SOURCES).length)renderBrandLogos(true);
 return{urls:BRAND_SOURCES[low]||null};
};
async function renderBrandLogos(dry){
 if(!brandGrid&&!dry)return;
 if(!dry){brandObjectUrls.forEach(url=>URL.revokeObjectURL(url));brandObjectUrls=[];
 brandGrid.innerHTML="";}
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
  BRAND_SOURCES[name.toLowerCase()]=uniqueSources;if(dry)return;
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
 if(dry)return;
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
  refreshClipViIcons();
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
    const valid=currentMediaCategory==="Видео"?file.type.startsWith("video/"):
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
const iconPanel=document.getElementById("library-icon-panel")||document.createElement("section");
const iconGrid=document.getElementById("icon-library-grid")||document.createElement("div");
const iconSearch=document.getElementById("icon-search")||document.createElement("input");
const iconCategoryList=document.getElementById("icon-category-list")||document.createElement("div");
const ICON_SET="line-md";
const iconCatalog=[["Уведомления и связь", "bell-loop", "bell-alert-loop", "bell-twotone-loop", "email", "email-opened", "email-multiple", "email-alert", "chat-round-dots", "chat-bubble", "chat-alert", "phone-call-loop", "phone-incoming", "phone-outgoing", "telegram", "discord", "rss"], ["Интерфейс", "home", "home-twotone", "cog-loop", "cog-filled-loop", "search", "menu", "close", "confirm", "check-all", "plus-circle", "minus-circle", "filter", "edit", "link", "external-link", "switch", "switch-off", "grid-3", "list-3", "hash", "at", "arrow-right-circle", "arrow-up-circle", "arrow-down-circle", "backup-restore", "round-360", "log-in", "log-out"], ["Загрузка и данные", "download-loop", "upload-loop", "downloading-loop", "uploading-loop", "loading-loop", "loading-alt-loop", "cloud-alt-loop", "cloud-alt-download-loop", "cloud-alt-upload-loop", "cloud-alt-braces-loop", "cloud-alt-print-loop", "cloud-alt-tags-loop", "speed-loop", "speedometer-loop", "gauge-loop", "gauge-full"], ["Технологии", "computer", "laptop", "monitor", "cellphone", "tablet", "watch-loop", "engine", "document-code", "monitor-screenshot", "cellphone-screenshot"], ["Документы и файлы", "document", "document-list", "document-report", "document-add", "file-document", "file-search", "file-download", "file-upload", "folder", "folder-zip", "folder-multiple", "folder-network", "clipboard-list", "clipboard-check", "check-list-3", "text-box", "calendar", "image", "briefcase", "briefcase-check"], ["Люди и эмоции", "person", "person-add", "person-search", "account", "emoji-smile", "emoji-grin", "emoji-smile-wink", "emoji-neutral", "emoji-frown", "emoji-cry", "emoji-angry", "heart", "heart-filled", "thumbs-up", "thumbs-down", "star-pulsating-loop", "star-alt", "star"], ["Безопасность и символы", "security", "security-filled", "security-off", "alert-loop", "alert-circle-loop", "alert-square-loop", "question-circle", "hazard-lights-loop", "cookie-settings", "construction", "cancel", "close-circle", "lightbulb", "lightbulb-filled", "lightbulb-off-loop"], ["Навигация и транспорт", "map-marker-loop", "map-marker-alt-loop", "map-marker-multiple-loop", "my-location-loop", "compass-loop", "compass-filled-loop", "navigation-right-up", "turn-right", "u-turn-right", "roundabout-right", "car-light", "steering", "brake"], ["Медиа и звук", "play", "pause", "play-to-pause-transition", "volume-high", "volume-medium", "volume-low", "volume-high-off", "folder-music", "youtube"], ["Погода и природа", "sunny-loop", "sunny-filled-loop", "moon-loop", "moon-alt-loop", "light-dark-loop", "weather-cloudy-loop", "water", "paint-drop", "sun-rising-loop", "moon-rising-loop"], ["Еда и напитки", "coffee-loop", "beer-loop", "pizza", "taco", "cake", "cookie", "mushroom", "peanut"]];
let activeIconCategory="Все";
const iconItems=iconCatalog.flatMap(([category,...names])=>names.map(name=>({category,name})));
const iconCategories=["Все",...iconCatalog.map(row=>row[0])];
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
  const art=document.createElement("span");art.className="icon-library-art";
   const iconWrap=document.createElement("span");iconWrap.className="icon-library-svg";art.appendChild(iconWrap);
   const palette=(()=>{try{return JSON.parse(localStorage.getItem("clipvi-video-palette")||"[]")}catch(_){return []}})();
   const iconColor=palette.length?palette[index%palette.length]:(localStorage.getItem("clipvi-video-accent")||"#5577ee");
   const iconEl=document.createElement("iconify-icon");
   iconEl.setAttribute("icon",ICON_SET+":"+item.name);
   iconEl.setAttribute("width","27");
   iconEl.setAttribute("height","27");
   iconEl.style.color=iconColor;
   iconEl.style.display="block";
   iconWrap.appendChild(iconEl);
   card.appendChild(art);
   const name=document.createElement("span");name.className="icon-library-name";name.textContent=item.name.replace(/-/g," ");card.appendChild(name);
   const topic=document.createElement("span");topic.className="icon-library-topic";topic.textContent=item.category;card.appendChild(topic);
  card.addEventListener("click",()=>{
   iconGrid.querySelectorAll(".icon-library-card.selected").forEach(old=>old.classList.remove("selected"));
   card.classList.add("selected");
   const value=ICON_SET+":"+item.name;
   if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(value).then(()=>toast("Иконка выбрана · "+value)).catch(()=>toast("Выбрана иконка · "+value));
   else toast("Выбрана иконка · "+value);
  });
  iconGrid.appendChild(card);
 });
 const iconCount=document.getElementById("icon-total-count");if(iconCount)iconCount.textContent=filtered.length+" иконок";
 if(!filtered.length)iconGrid.innerHTML='<div class="icon-no-results">Ничего не найдено. Попробуйте другой запрос.</div>';
}
iconSearch.addEventListener("input",renderIconCatalog);
renderIconCatalog();




window.addEventListener("message",event=>{
 if(event.origin!==window.location.origin)return;
 if(event.data?.type==="clipvi-create-video"){
  const frame=document.querySelector(".ideas-embed iframe");
  if(!frame||event.source!==frame.contentWindow)return;
  const titleInput=document.getElementById("video-title");
  const promptInput=document.getElementById("video-topic");
  const title=String(event.data.title||"").trim();
  const prompt=String(event.data.prompt||"").trim();
  const formatValue=event.data.format==="horizontal"?"horizontal":"vertical";
  const formatButton=document.querySelector('#format-choices .choice-button[data-value="'+formatValue+'"]');
  if(formatButton)formatButton.click();
  if(!title||!prompt)return;
  titleInput.value=title.slice(0,80);
  promptInput.value=prompt;
  showView("create");
  titleInput.dispatchEvent(new Event("input",{bubbles:true}));
  promptInput.dispatchEvent(new Event("input",{bubbles:true}));
  requestAnimationFrame(()=>{promptInput.focus();promptInput.setSelectionRange(promptInput.value.length,promptInput.value.length);});
  return;
 }
 if(event.data?.type==="clipvi-news-height"){const frame=document.querySelector(".ideas-embed iframe");if(frame&&Number.isFinite(event.data.height))frame.style.height=Math.max(700,event.data.height)+"px";return;}if(event.data?.type!=="clipvi-infographic-height")return;const frame=document.querySelector(".infographic-reference-frame");if(frame&&Number.isFinite(event.data.height))frame.style.height=Math.max(500,event.data.height)+"px";
});
