(()=>{const glow=document.querySelector(".cursor-glow");window.addEventListener("pointermove",e=>{if(glow){glow.style.left=e.clientX+"px";glow.style.top=e.clientY+"px";}},{passive:true});const menu=document.querySelector(".menu-toggle"),nav=document.querySelector(".topbar nav");menu?.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));});nav?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target);}}),{threshold:.12});document.querySelectorAll(".feature-card,.step,.plan-card,.section-heading,.manifesto-inner,.closing").forEach(el=>{el.classList.add("reveal");observer.observe(el);});const style=document.createElement("style");style.textContent=".reveal{opacity:0;transform:translateY(24px);transition:opacity .8s cubic-bezier(.2,.8,.2,1),transform .8s cubic-bezier(.2,.8,.2,1)}.reveal.visible{opacity:1;transform:translateY(0)}";document.head.appendChild(style);
const subtitle=document.querySelector("#promo-subtitle-line"),subtitleWrap=document.querySelector(".promo-subtitle");
const phrases=["Создавайте магию в каждом кадре","Ваши эмоции важнее всего","Идеальный монтаж начинается здесь","Добавьте динамику и ритм","Цвет решает настроение сцены","Звук погружает в атмосферу","Субтитры делают контент доступным","Экспериментируйте со стилями","Найдите свой уникальный почерк","Творите и вдохновляйте других"];
let phraseIndex=0;
function showSubtitle(index){if(!subtitle||!subtitleWrap)return;subtitleWrap.classList.remove("is-changing");const old=subtitle;old.style.opacity="0";old.style.transform="translateY(-8px)";old.style.filter="blur(3px)";window.setTimeout(()=>{if(!subtitle.isConnected)return;subtitle.innerHTML="";phrases[index].split(" ").forEach((word,i)=>{const span=document.createElement("span");span.className="subtitle-word";span.textContent=word;span.style.animationDelay=(i*.065)+"s";subtitle.appendChild(span)});subtitle.style.opacity="1";subtitle.style.transform="";subtitle.style.filter="";},300);}
window.setInterval(()=>{phraseIndex=(phraseIndex+1)%phrases.length;showSubtitle(phraseIndex)},3300);

const heroVideo=document.querySelector(".hero-background-video");
if(heroVideo){
  const revealVideo=()=>heroVideo.classList.add("video-ready");
  heroVideo.addEventListener("loadeddata",revealVideo,{once:true});
  heroVideo.addEventListener("canplay",revealVideo,{once:true});
  if(heroVideo.readyState>=2) revealVideo();
}
})();