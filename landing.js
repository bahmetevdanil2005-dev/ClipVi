(()=>{const glow=document.querySelector(".cursor-glow");window.addEventListener("pointermove",e=>{if(glow){glow.style.left=e.clientX+"px";glow.style.top=e.clientY+"px";}},{passive:true});const menu=document.querySelector(".menu-toggle"),nav=document.querySelector(".topbar nav");menu?.addEventListener("click",()=>{const open=nav.classList.toggle("open");menu.setAttribute("aria-expanded",String(open));});nav?.querySelectorAll("a").forEach(a=>a.addEventListener("click",()=>nav.classList.remove("open")));const observer=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add("visible");observer.unobserve(entry.target);}}),{threshold:.12});document.querySelectorAll(".feature-card,.step,.plan-card,.section-heading,.manifesto-inner,.closing").forEach(el=>{el.classList.add("reveal");observer.observe(el);});const style=document.createElement("style");style.textContent=".reveal{opacity:0;transform:translateY(24px);transition:opacity .8s cubic-bezier(.2,.8,.2,1),transform .8s cubic-bezier(.2,.8,.2,1)}.reveal.visible{opacity:1;transform:translateY(0)}";document.head.appendChild(style);


const promoCopy=document.querySelector("#promo-copy");
if(promoCopy){
  const words=["ClipVi","помогает","создавать","профессиональные","видео","быстро","и","красиво","генерируйте","идеи","и","сценарии","добавляйте","выразительную","озвучку","выбирайте","динамичные","фоны","настраивайте","крупные","субтитры","меняйте","шрифты","выделяйте","важные","слова","добавляйте","графику","иконки","логотипы","и","инфографику","собирайте","визуальный","стиль","управляйте","темпом","используйте","собственные","материалы","сохраняйте","любимые","элементы","в","библиотеке","создавайте","вертикальные","и","горизонтальные","ролики","готовьте","контент","для","социальных","сетей","превращайте","обычный","текст","в","яркую","историю","и","проходите","путь","от","первой","задумки","до","готового","видео","в","одной","удобной","студии"];
  const measureCanvas=document.createElement("canvas");
  const measureContext=measureCanvas.getContext("2d");
  let index=0;
  const showNextWord=()=>{
    const word=document.createElement("span");
    word.className="promo-word";
    const text=words[index].toLocaleUpperCase("ru-RU");
    word.textContent=text;
    const availableWidth=Math.max(100,promoCopy.clientWidth-32);
    measureContext.font="900 100px Montserrat, Arial, sans-serif";
    const measuredWidth=measureContext.measureText(text).width;
    const fittedSize=Math.min(110,Math.max(12,availableWidth/(measuredWidth/100)));
    word.style.fontSize=fittedSize+"px";
    promoCopy.replaceChildren(word);
    index=(index+1)%words.length;
    window.setTimeout(showNextWord,520);
  };
  if(document.fonts?.ready) document.fonts.ready.then(showNextWord);
  else showNextWord();
}

const heroVideo=document.querySelector(".hero-background-video");
if(heroVideo){
  const revealVideo=()=>heroVideo.classList.add("video-ready");
  heroVideo.addEventListener("loadeddata",revealVideo,{once:true});
  heroVideo.addEventListener("canplay",revealVideo,{once:true});
  if(heroVideo.readyState>=2) revealVideo();
}
})();