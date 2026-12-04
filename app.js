const navItems=[...document.querySelectorAll(".nav-item")];
const views=[...document.querySelectorAll(".view")];
function showView(name){
  views.forEach(view=>view.classList.toggle("active",view.id==="view-"+name));
  navItems.forEach(button=>button.classList.toggle("active",button.dataset.view===name));
  window.scrollTo({top:0,behavior:"smooth"});
}
navItems.forEach(button=>button.addEventListener("click",()=>showView(button.dataset.view)));
document.getElementById("open-internet").addEventListener("click",()=>showView("internet"));
const format=document.getElementById("video-format");
format.addEventListener("change",()=>{
  const ratio={vertical:"9:16",horizontal:"16:9",square:"1:1"}[format.value];
  document.getElementById("ratio-tag").textContent=ratio;
  document.getElementById("preview-stage").style.aspectRatio=ratio.replace(":"," / ");
});
document.getElementById("start-project").addEventListener("click",()=>{
  const title=document.getElementById("video-title").value.trim();
  if(!title){document.getElementById("video-title").focus();toast("Сначала придумайте название проекта");return;}
  try{localStorage.setItem("clipvi-current-project",JSON.stringify({title,format:format.value,quality:document.getElementById("video-quality").value,updatedAt:Date.now()}));toast("Черновик проекта создан");}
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
let toastTimer;
function toast(message){const node=document.getElementById("toast");node.textContent=message;node.classList.add("show");clearTimeout(toastTimer);toastTimer=setTimeout(()=>node.classList.remove("show"),2400);}
