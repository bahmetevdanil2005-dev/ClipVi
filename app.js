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
navItems.forEach(button=>button.addEventListener("click",()=>showView(button.dataset.view)));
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
document.getElementById("start-project").addEventListener("click",()=>{
  const title=document.getElementById("video-title").value.trim();
  if(!title){document.getElementById("video-title").focus();toast("Сначала придумайте название проекта");return;}
  try{localStorage.setItem("clipvi-current-project",JSON.stringify({title,format:selectedFormat,quality:selectedQuality,updatedAt:Date.now()}));toast("Черновик проекта создан");}
  catch(error){toast("Не удалось сохранить черновик в этом браузере");}
});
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
function toast(message){const node=document.getElementById("toast");node.textContent=message;node.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("show"),2400);}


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
    libraryAssets.hidden=!showSubtitles;
    libraryBackgrounds.hidden=!showBackgrounds;
    libraryEmptySpace.hidden=showSubtitles||showBackgrounds;
    if(!showSubtitles)subtitleGrid.querySelectorAll(".subtitle-card").forEach(stopSubtitlePreview);
    if(showBackgrounds)startBackgroundCanvases();else stopBackgroundCanvases();
  });
});

const backgroundNames=["Сетка вниз","Лучи из центра","Точки вниз","Пульс из центра","Диагональные полосы","Плавный градиент","Матрица-лава","Точечная лава","Волновая матрица","Аврора-поток","Волновой перелив","Гиперпрыжок","Бинарный дождь","Линейный дождь"];
let backgroundRaf=[];
backgroundNames.forEach((name,index)=>{
 const card=document.createElement("article");card.className="background-card";
 const stage=document.createElement("div");stage.className="background-stage bg-"+(index+1);
 const label=document.createElement("span");label.className="background-card-label";label.textContent=String(index+1).padStart(2,"0")+" · "+name;
 if(index<6){const layer=document.createElement("div");layer.className="background-layer";stage.appendChild(layer);}
 if(index>=6&&index<=8){const matrix=document.createElement("div");matrix.className="background-matrix";const cols=index===7?16:14;const rows=Math.round(cols*4/3);for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const cell=document.createElement("i");const w1=Math.sin(x*.52+y*.34),w2=Math.cos(x*.29-y*.57);cell.style.animationDelay=(((w1+w2)*.5*1.5)-1.5)+"s";if(index===7)cell.classList.add("dot");if(index===8)cell.style.animationDelay=(-Math.hypot(x-(cols-1)/2,y-(rows-1)/2)*.12)+"s";matrix.appendChild(cell);}stage.appendChild(matrix);}
 if(index>=9){const canvas=document.createElement("canvas");canvas.className="background-canvas";canvas.dataset.effect=String(index+1);stage.appendChild(canvas);}
 stage.appendChild(label);card.appendChild(stage);backgroundGrid.appendChild(card);
});
function stopBackgroundCanvases(){backgroundRaf.forEach(cancelAnimationFrame);backgroundRaf=[];}
function startBackgroundCanvases(){
 stopBackgroundCanvases();
 backgroundGrid.querySelectorAll("canvas").forEach(canvas=>{
  const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,2),w=Math.max(1,rect.width),h=Math.max(1,rect.height);
  canvas.width=w*dpr;canvas.height=h*dpr;const ctx=canvas.getContext("2d");ctx.scale(dpr,dpr);
  const effect=Number(canvas.dataset.effect),stars=Array.from({length:110},()=>({x:Math.random()*w,y:Math.random()*h,z:Math.random()*w}));
  const drops=Array.from({length:Math.ceil(w/(effect===13?13:18))},(_,i)=>({x:i*(effect===13?13:18)+8,y:Math.random()*h,s:1.5+Math.random()*2.5,len:18+Math.random()*38}));let t=0;
  function draw(){
   ctx.clearRect(0,0,w,h);
   if(effect===11){ctx.lineWidth=1.5;for(let i=0;i<24;i++){ctx.beginPath();for(let x=0;x<=w;x+=5){const y=i/23*h+Math.sin(x*.012+t+i*.3)*12+Math.sin(x*.02-t+i*.5)*7;x===0?ctx.moveTo(x,y):ctx.lineTo(x,y);}ctx.strokeStyle="rgba(125,170,255,.32)";ctx.stroke();}const g=ctx.createLinearGradient((t*42)%(w*2)-w,0,(t*42)%(w*2),0);g.addColorStop(0,"rgba(125,170,255,0)");g.addColorStop(.5,"rgba(125,170,255,.5)");g.addColorStop(1,"rgba(125,170,255,0)");ctx.fillStyle=g;ctx.fillRect(0,0,w,h);}
   else if(effect===12){ctx.fillStyle="rgba(7,10,18,.28)";ctx.fillRect(0,0,w,h);stars.forEach(s=>{const x=w/2+(s.x-w/2)*(w/(s.z+30)),y=h/2+(s.y-h/2)*(w/(s.z+30));ctx.strokeStyle="rgba(130,175,255,"+Math.max(0,1-s.z/w)+")";ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(w/2+(s.x-w/2)*(w/(s.z+45)),h/2+(s.y-h/2)*(w/(s.z+45)));ctx.stroke();s.z-=3;if(s.z<2){s.z=w;s.x=Math.random()*w;s.y=Math.random()*h;}});}
   else drops.forEach(d=>{if(effect===13){ctx.font="bold 12px monospace";for(let n=0;n<7;n++){ctx.fillStyle="rgba(120,165,255,"+(1-n/8)*.72+")";ctx.fillText(Math.random()>.5?"1":"0",d.x,d.y-n*13);}}else{const g=ctx.createLinearGradient(d.x,d.y,d.x,d.y-d.len);g.addColorStop(0,"rgba(130,175,255,.8)");g.addColorStop(1,"rgba(130,175,255,0)");ctx.strokeStyle=g;ctx.lineWidth=1.5;ctx.beginPath();ctx.moveTo(d.x,d.y);ctx.lineTo(d.x,d.y-d.len);ctx.stroke();}d.y+=d.s;if(d.y-d.len>h){d.y=-d.len;d.s=1.5+Math.random()*2.5;d.len=18+Math.random()*38;}});
   t+=.025;backgroundRaf.push(requestAnimationFrame(draw));
  }draw();
 });
}
