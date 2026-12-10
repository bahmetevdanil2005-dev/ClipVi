(() => {
  const root=document.querySelector(".capabilities");
  if(!root)return;

  // Type the prompt, move the cursor onto Create, then reveal the black video player.
  const prompt=root.querySelector("#cap-prompt-text");
  const stage=root.querySelector("#cap-script-stage");
  const createButton=root.querySelector("#cap-create-button");
  const promptText="Создай короткое видео о том, почему металл нагревается при обработке на станке. Объясни простыми словами и добавь наглядные примеры.";
  if(prompt&&stage){
    let pos=0;
    const run=()=>{
      if(createButton){
        const stageRect=stage.getBoundingClientRect();
        const buttonRect=createButton.getBoundingClientRect();
        const cursor=root.querySelector("#cap-demo-cursor");
        if(cursor){cursor.style.left=`${buttonRect.left-stageRect.left+buttonRect.width/2-1}px`;cursor.style.top=`${buttonRect.top-stageRect.top+buttonRect.height/2-1}px`;}
      }
      stage.classList.remove("is-generated","is-cursor");
      prompt.textContent="";
      pos=0;
      const type=()=>{
        prompt.textContent=promptText.slice(0,pos++);
        if(pos<=promptText.length)setTimeout(type,24);
        else setTimeout(()=>{
          stage.classList.add("is-cursor");
          setTimeout(()=>{
            stage.classList.remove("is-cursor");
            stage.classList.add("is-generated");
            setTimeout(run,4800);
          },950);
        },650);
      };
      type();
    };
    run();
  }
  if(createButton)createButton.addEventListener("click",event=>event.preventDefault());

  // Show one large word at a time; every fifth word uses the real Library accent preset.
  const subtitle=root.querySelector("#cap-subtitle-demo");
  if(subtitle){
    const words=["СОЗДАВАЙ","ВИДЕО","БЫСТРО","КРАСИВО","ДОБАВЛЯЙ","СУБТИТРЫ","ВЫБИРАЙ","СТИЛЬ","ПУБЛИКУЙ","МОНТИРУЙ","ОЗВУЧИВАЙ","ОФОРМЛЯЙ","ПРИВЛЕКАЙ","ЗРИТЕЛЕЙ","РАЗВИВАЙСЯ"];
    let wordIndex=0;
    const addAccentRays=(card,mode)=>{
      const ns="http://www.w3.org/2000/svg";
      const svg=document.createElementNS(ns,"svg");
      svg.setAttribute("viewBox","0 0 400 235");
      svg.setAttribute("class","accent-rays");
      svg.setAttribute("aria-hidden","true");
      const group=document.createElementNS(ns,"g");
      group.setAttribute("transform","translate(200 117)");
      svg.appendChild(group);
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
          line.setAttribute("transform","rotate("+(i*30)+")");line.setAttribute("stroke","#fff");line.setAttribute("stroke-width","1.5");line.setAttribute("stroke-linecap","round");
          rotating.appendChild(line);
        }
      }else{
        for(let i=0;i<12;i++){
          const line=document.createElementNS(ns,"line");
          line.setAttribute("x1","70");line.setAttribute("y1","0");line.setAttribute("x2","105");line.setAttribute("y2","0");
          line.setAttribute("transform","rotate("+(i*30)+")");line.setAttribute("stroke","#fff");line.setAttribute("stroke-width",mode===10?"2.2":"1.5");line.setAttribute("stroke-linecap","round");
          if(mode===10){line.setAttribute("filter","drop-shadow(0 0 3px #fff) drop-shadow(0 0 8px rgba(255,255,255,.9))");line.setAttribute("opacity","1");}
          target.appendChild(line);
        }
      }
      card.appendChild(svg);
    };
    const fitWord=(element,word)=>{
      const available=Math.max(40,subtitle.clientWidth-48);
      const context=document.createElement("canvas").getContext("2d");
      let size=Math.min(76,subtitle.clientHeight*.58);
      if(context){
        context.font=`900 ${size}px Montserrat, sans-serif`;
        while(size>18&&context.measureText(word).width>available){size-=1;context.font=`900 ${size}px Montserrat, sans-serif`;}
      }
      element.style.fontSize=`${size}px`;
    };
    const showNextWord=()=>{
      const line=document.createElement("div");
      line.className="subtitle-line";
      const current=words[wordIndex];
      let element;
      if((wordIndex+1)%5===0){
        const preset=((wordIndex+1)/5-1)%11+1;
        element=document.createElement("span");
        element.className="accent-card kw-"+preset+" is-demo-active";
        const text=document.createElement("span");
        text.className="kw-text";
        text.textContent=current;
        element.appendChild(text);
        if(preset>=9)addAccentRays(element,preset);
      }else{
        element=document.createElement("span");
        element.className="subtitle-word";
        element.textContent=current;
      }
      line.appendChild(element);
      subtitle.replaceChildren(line);
      fitWord(element,current);
      wordIndex=(wordIndex+1)%words.length;
      window.setTimeout(showNextWord,520);
    };
    showNextWord();
  }

  // Cycle through real UI library examples one at a time. Siri orb is skipped; Windows Folder is shown instead.
  const frame=root.querySelector(".cap-ui-frame");
  if(frame){
    const inject=()=>{
      try{
        const doc=frame.contentDocument;
        if(!doc||!doc.head)return;
        let style=doc.getElementById("clipvi-landing-frame-style");
        if(!style){style=doc.createElement("style");style.id="clipvi-landing-frame-style";doc.head.appendChild(style);}
        style.textContent=`
          html,body{margin:0!important;padding:0!important;min-height:0!important;height:100%!important;overflow:hidden!important;background:transparent!important}
          .header{display:none!important}
          .grid{position:relative!important;display:block!important;width:100%!important;height:205px!important;max-width:none!important;margin:0!important;perspective:none!important}
          .stage{position:absolute!important;inset:0!important;width:100%!important;height:205px!important;min-width:0!important;aspect-ratio:auto!important;display:flex!important;align-items:center!important;justify-content:center!important;opacity:0!important;visibility:hidden!important;transform:translateY(9px) scale(.97)!important;transition:opacity .55s ease,transform .65s ease,visibility .55s!important;border:1px solid rgba(123,153,255,.32)!important;border-radius:12px!important;background:linear-gradient(145deg,#172442,#0b1222)!important;box-shadow:none!important}
          .stage.cap-active{opacity:1!important;visibility:visible!important;transform:translateY(0) scale(1)!important}
          .stage .label{font-size:8px!important;top:10px!important;left:11px!important}
          .stage:nth-child(5){display:none!important}
          @media(max-width:620px){.grid,.stage{height:220px!important}.stage .label{font-size:7px!important}}
        `;
        const stages=[...doc.querySelectorAll(".grid > .stage")];
        const indices=[0,1,2,6,7];
        stages.forEach((stage,i)=>{stage.classList.toggle("cap-active",i===indices[0]);});
        let active=0;
        if(frame.dataset.capTimer)return;
        frame.dataset.capTimer="1";
        setInterval(()=>{
          const selected=indices[active];
          stages.forEach((stage,i)=>stage.classList.toggle("cap-active",i===selected));
          active=(active+1)%indices.length;
        },2500);
      }catch(error){}
    };
    frame.addEventListener("load",inject);
    if(frame.contentDocument?.readyState==="complete")inject();
  }
})();