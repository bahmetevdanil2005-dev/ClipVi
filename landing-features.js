(() => {
  const root=document.querySelector(".capabilities");
  if(!root)return;

  // Prompt is typed like a real project brief; the video preview stays black and never plays.
  const prompt=root.querySelector("#cap-prompt-text");
  const promptText="Объясни, почему металл нагревается при обработке детали, простым языком.";
  if(prompt){
    let pos=0;
    const type=()=>{
      prompt.textContent=promptText.slice(0,pos++);
      if(pos<=promptText.length)setTimeout(type,34);
      else setTimeout(()=>{pos=0;prompt.textContent="";type();},2600);
    };
    setTimeout(type,550);
  }

  // Re-run the actual ClipVi word entrance patterns, one word after another.
  const subtitle=root.querySelector("#cap-subtitle-demo");
  if(subtitle){
    const words=[...subtitle.querySelectorAll(".subtitle-word")];
    const accents=[2,3,4,5,6,7,8,9,10,11];
    let animation=2,accent=0;
    const playWords=()=>{
      subtitle.className="subtitle-live-demo anim-"+animation;
      words.forEach((word,index)=>{
        word.style.animationDelay=(index*.28)+"s";
        word.style.animationIterationCount="1";
        word.querySelector(".kw-text")?.parentElement?.classList.remove(...accents.map(n=>"kw-"+n));
      });
      const accentWords=words.filter(word=>word.querySelector(".kw-text"));
      accentWords.forEach((word,index)=>{
        const kw=accents[(accent+index)%accents.length];
        word.classList.add("kw-"+kw);
      });
      accent=(accent+1)%accents.length;
      animation=animation%8+1;
    };
    playWords();
    setInterval(playWords,5200);
  }

  // Sound visualization only: no audio is played on the landing page.
  const wave=root.querySelector("#cap-voice-wave");
  if(wave){
    wave.querySelectorAll("i").forEach((bar,index)=>{
      bar.style.animationDelay=((index%9)*-.11)+"s";
    });
  }

  // Show five real cards from the existing ClipVi UI and infographic libraries.
  const frameStyles={
    ".cap-ui-frame":`
      html,body{margin:0!important;padding:0!important;min-height:0!important;height:auto!important;overflow:hidden!important;background:transparent!important}
      .header{display:none!important}
      .grid{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:7px!important;justify-content:stretch!important;max-width:none!important;width:100%!important;perspective:none!important}
      .stage:nth-child(n+6){display:none!important}
      .stage{height:178px!important;min-width:0!important;aspect-ratio:auto!important;border-radius:10px!important;border:1px solid rgba(123,153,255,.32)!important;background:linear-gradient(145deg,#182545,#0b1222)!important;box-shadow:none!important}
      .label{font-size:6px!important}
      @media(max-width:600px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}.stage:nth-child(n+4){display:none!important}.stage{height:125px!important}}
    `,
    ".cap-info-frame":`
      html,body{margin:0!important;padding:0!important;min-height:0!important;height:auto!important;overflow:hidden!important;background:transparent!important}
      header{display:none!important}
      .grid{display:grid!important;grid-template-columns:repeat(5,minmax(0,1fr))!important;gap:7px!important;max-width:none!important;width:100%!important;margin:0!important}
      .card:nth-child(n+6){display:none!important}
      .card{min-width:0!important;border-radius:9px!important;border:1px solid rgba(123,153,255,.25)!important;background:#101a31!important}
      .stage{aspect-ratio:1/1!important;min-height:130px!important;background:radial-gradient(ellipse at 50% 0%,rgba(75,111,225,.28),transparent 75%),#0b1325!important}
      .name{font-size:6px!important;left:6px!important;bottom:5px!important;color:#b9c9f8!important}
      @media(max-width:600px){.grid{grid-template-columns:repeat(3,minmax(0,1fr))!important}.card:nth-child(n+4){display:none!important}.stage{min-height:105px!important}}
    `
  };

  frameStyles[".cap-news-frame"]=`
    html,body{margin:0!important;padding:0!important;min-height:0!important;height:auto!important;overflow:hidden!important;background:#080d19!important}
    body{padding:0!important}
    .bg,.top,.news-tabs{display:none!important}
    .wrap{max-width:none!important;margin:0!important;padding:0!important}
    #app{padding:0!important;animation:none!important}
    #app .st{display:none!important}
    #app .fh{padding:8px!important;margin:0 0 7px!important;border-radius:8px!important}
    #app .fh .srch,#app .fh .row3{display:none!important}
    #app .fc{display:flex!important;overflow:hidden!important;gap:4px!important}
    #app .fc button{padding:4px 6px!important;font-size:6px!important;white-space:nowrap!important}
    .nl{display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:7px!important}
    .nc{min-width:0!important;padding:9px!important;border-radius:9px!important;background:linear-gradient(145deg,#172442,#0e172a)!important;border:1px solid #34466f!important}
    .nc .nh{display:none!important}
    .nc .nbody{padding:0!important}
    .nc h4{font-size:8px!important;line-height:1.4!important;color:#edf2ff!important;margin:0!important}
    .nc .nd{font-size:7px!important;line-height:1.4!important;color:#9eadd0!important;margin-top:5px!important}
    .nc .nf,.nc .more{display:none!important}
    @media(max-width:600px){.nl{grid-template-columns:repeat(2,minmax(0,1fr))!important}.nc h4{font-size:7px!important}}
  `;
  Object.entries(frameStyles).forEach(([selector,css])=>{
    const frame=root.querySelector(selector);
    if(!frame)return;
    const inject=()=>{
      try{
        const doc=frame.contentDocument;
        if(!doc||!doc.head)return;
        let style=doc.getElementById("clipvi-landing-frame-style");
        if(!style){style=doc.createElement("style");style.id="clipvi-landing-frame-style";doc.head.appendChild(style);}
        style.textContent=css;
      }catch(error){}
    };
    frame.addEventListener("load",inject);
    inject();
  });
})();