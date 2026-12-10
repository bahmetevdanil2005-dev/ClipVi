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

  // Demonstrate the actual subtitle animation presets and accent-card styles from the ClipVi library.
  const subtitle=root.querySelector("#cap-subtitle-demo");
  if(subtitle){
    const words=[
      ["Слова",false,2],["появляются",false,2],["в",false,1],["ритме",true,3],
      ["вашего",false,1],["видео",true,5],["—",false,1],["с",false,2],
      ["акцентами",true,7]
    ];
    let index=0;
    const showWord=()=>{
      const [word,accent,preset]=words[index];
      subtitle.innerHTML="";
      subtitle.className="subtitle-live-demo subtitle-demo anim-"+preset;
      const node=document.createElement("span");
      node.className="subtitle-word";
      node.textContent=word;
      if(accent){
        const card=document.createElement("span");
        card.className="accent-card kw-"+([3,5,7][index%3])+" is-demo-active";
        const text=document.createElement("span");
        text.className="kw-text";
        text.textContent=word;
        card.appendChild(text);
        node.textContent="";
        node.appendChild(card);
      }
      subtitle.appendChild(node);
      requestAnimationFrame(()=>node.classList.add("is-visible"));
      index=(index+1)%words.length;
    };
    showWord();
    setInterval(showWord,1150);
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