// ClipVi engine v1: точный тайминг по аудио, фоны библиотеки, субтитры, акценты и элементы кадра.
// Всё рисуется детерминированно от времени (t) — одинаково в предпросмотре и при покадровом экспорте.
(function(){
"use strict";
const TAU=Math.PI*2,ACC="#2563eb",INK="#0b1220",MUTE="#64748b",F='Montserrat,"Segoe UI",Arial,sans-serif';
const cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,eo=x=>1-Math.pow(1-cl(x),3),bk=x=>{x=cl(x);return 1+2.70158*Math.pow(x-1,3)+1.70158*Math.pow(x-1,2)};
const rn=n=>{const s=Math.sin(n*127.1+311.7)*43758.5453;return s-Math.floor(s)},mod=(a,n)=>((a%n)+n)%n,pulse=p=>(1-Math.cos(mod(p,1)*TAU))/2;
const SMALL=new Set("в во на и с со к ко о об у по из за от до не а но или что как для при без над под про же ли бы то это так".split(" "));
const strip=s=>String(s).replace(/[^\p{L}\p{N}%-]/gu,"");
const wt=w=>strip(w).length+2+(/[,;:—-]$/.test(w)?6:0)+(/[.!?…]$/.test(w)?12:0);

// ---------- разбивка на кусочки по 1–2 слова (предлоги не остаются в конце) ----------
function chunks(ws){
  const out=[];let i=0;
  while(i<ws.length){
    const c=[ws[i++]];
    while(i<ws.length&&c.length<3&&!/[.!?…]$/.test(c[c.length-1])&&(SMALL.has(strip(c[c.length-1]).toLowerCase())||(c.length<2&&c.join(" ").length+ws[i].length<15&&strip(ws[i]).length<=5&&!/[,;:]$/.test(c[0]))))c.push(ws[i++]);
    out.push(c);
  }
  const l=out[out.length-1];
  if(out.length>1&&l.length===1&&SMALL.has(strip(l[0]).toLowerCase()))out[out.length-2].push(out.pop()[0]);
  return out;
}
// ---------- анализ озвучки: границы речи и паузы ----------
function analyse(buf){
  const d=buf.getChannelData(0),hop=Math.round(buf.sampleRate*.01),n=Math.floor(d.length/hop),e=new Float32Array(n);let pk=0;
  for(let i=0;i<n;i++){let s=0;for(let j=0;j<hop;j+=2){const v=d[i*hop+j];s+=v*v}e[i]=Math.sqrt(s/(hop/2));if(e[i]>pk)pk=e[i]}
  const th=Math.max(.004,pk*.05);let a=0,b=n-1;while(a<n&&e[a]<th)a++;while(b>a&&e[b]<th)b--;
  const gaps=[];let run=0;
  for(let i=a;i<=b;i++){if(e[i]<th)run++;else{if(run>=12)gaps.push((i-run/2)*.01);run=0}}
  return{start:a*.01,end:(b+1)*.01,gaps};
}
function timeline(project,dur,sp){
  const segs=project.script.segments.map((s,i)=>{
    const ch=chunks(String(s.text).replace(/\s+/g," ").trim().split(" ").filter(Boolean)).map(c=>({words:c,w:c.reduce((a,x)=>a+wt(x),0)}));
    return{i,seg:s,ch,w:ch.reduce((a,c)=>a+c.w,0)};
  });
  const tot=segs.reduce((a,s)=>a+s.w,0),t0=sp?sp.start:.1,t1=sp?sp.end:dur-.15;let acc=0;
  segs.forEach(s=>{s.a=t0+(t1-t0)*acc/tot;acc+=s.w;s.b=t0+(t1-t0)*acc/tot});
  if(sp)for(let k=0;k<segs.length-1;k++){ // граница фразы — в ближайшую настоящую паузу
    const b=segs[k].b;let best=null;
    sp.gaps.forEach(g=>{if(Math.abs(g-b)<.8&&g>segs[k].a+.4&&(best===null||Math.abs(g-b)<Math.abs(best-b)))best=g});
    if(best!==null){segs[k].b=best;segs[k+1].a=best}
  }
  segs[0].a=0;segs[segs.length-1].b=Math.max(dur,segs[segs.length-1].b);
  segs.forEach(s=>{let c=s.a;const sw=s.ch.reduce((a,x)=>a+x.w,0),L=s.b-s.a;s.ch.forEach(x=>{x.a=c;c+=L*x.w/sw;x.b=c})});
  return segs;
}
// ---------- план элемента кадра (всегда есть, даже если ИИ недоступен) ----------
const TYPES=["stat","bars","ring","line","versus","checklist","steps","notify","search","ai","fact","logo"];
function planEl(seg,i){
  const s=seg.text,e=seg.el||{},num=s.match(/\d[\d\s.,]*/),pct=/%|процент/i.test(s);
  let type=TYPES.includes(e.type)?e.type:"";
  if(!type){
    if((seg.brands||[]).length||seg.ad)type="logo";
    else if(num&&pct)type="ring";else if(num)type="stat";
    else if(/против|лучше|хуже|сравн|разниц/i.test(s))type="versus";
    else if(/шаг|этап|сначала|затем|потом|план/i.test(s))type="steps";
    else if(/рост|увелич|вырос|подорож|упал|снизил|снижен/i.test(s))type="line";
    else if(/нейросет|искусственн|ИИ\b|запрос|промт/i.test(s))type="ai";
    else if(/найти|поиск|гугл|яндекс|интернет|сайт/i.test(s))type="search";
    else type=["fact","notify","bars","checklist","line","steps","ai","stat"][i%8];
  }
  const ws=s.replace(/[.!?…]+$/,"").split(/\s+/),parts=s.split(/[,;:—]| и /).map(x=>x.trim()).filter(x=>x.length>2&&x.length<30);
  const items=(e.items&&e.items.length?e.items:parts.length>1?parts:ws.reduce((a,w,k)=>{k%2?a[a.length-1]+=" "+w:a.push(w);return a},[])).slice(0,4);
  const val=e.value||(num?num[0].replace(/\s/g,"").replace(",","."):String(10+Math.floor(rn(i+3)*80)));
  return{type,title:(e.title||ws.slice(0,3).join(" ")).slice(0,30),value:val+(pct&&!/%/.test(val)?"%":""),items,brands:seg.brands||[],ad:!!seg.ad};
}
// ---------- логотипы брендов (без «грязного» canvas) ----------
const imgs={};
function logo(name,domain,done){
  const key=name.toLowerCase();if(key in imgs)return imgs[key];imgs[key]=null;
  const p=typeof popularBrands!=="undefined"?popularBrands.find(b=>b[0].toLowerCase()===key):null,slug=(p&&(p[3]||p[1]))||key.replace(/[^a-z0-9]/g,""),urls=[];
  if(slug){urls.push("https://api.iconify.design/logos:"+slug+".svg","https://cdn.jsdelivr.net/npm/simple-icons@latest/icons/"+slug+".svg")}
  if(domain)urls.push("https://www.google.com/s2/favicons?domain="+encodeURIComponent(domain)+"&sz=128");
  (async()=>{for(const u of urls){try{const r=await fetch(u);if(!r.ok)continue;const url=URL.createObjectURL(await r.blob()),im=new Image();await new Promise((ok,no)=>{im.onload=ok;im.onerror=no;im.src=url});imgs[key]=im;done();return}catch(_){}}imgs[key]=false})();
  return null;
}
// ---------- фоны библиотеки (1–14) ----------
function makeBg(cv){
  const L=document.createElement("canvas"),lc=L.getContext("2d");
  const lin=(c,w,h,a,b,diag)=>{const g=diag?c.createLinearGradient(0,0,w,h):c.createLinearGradient(0,0,0,h);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,w,h)};
  const rad=(c,w,h,a,b,y=.5)=>{const g=c.createRadialGradient(w/2,h*y,0,w/2,h*y,Math.hypot(w/2,h/2));g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.fillRect(0,0,w,h)};
  function mask(c,w,h,s0,s1,circle){ // radial mask: прозрачность от s0 до s1
    c.save();c.globalCompositeOperation="destination-in";
    if(circle){const R=Math.hypot(w,h)/2,g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,R);g.addColorStop(0,"#000");g.addColorStop(s0,"#000");g.addColorStop(s1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(0,0,w,h)}
    else{c.setTransform(w/h,0,0,1,w/2,h/2);const R=h*.7071,g=c.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,"#000");g.addColorStop(s0,"#000");g.addColorStop(s1,"rgba(0,0,0,0)");c.fillStyle=g;c.fillRect(-h*3,-h*3,h*6,h*6)}
    c.restore();
  }
  function matrix(c,w,h,u,t,o){ // o:{cols,gap,pad,dot,phase,per,lo,hi,s0,color}
    const rows=Math.round(o.cols*h/w),px=o.padX*u,py=o.padY*u,g=o.gap*u,cw=(w-2*px-(o.cols-1)*g)/o.cols,ch=(h-2*py-(rows-1)*g)/rows;
    c.fillStyle=o.color;
    for(let y=0;y<rows;y++)for(let x=0;x<o.cols;x++){
      const f=pulse((t+o.phase(x,y,o.cols,rows))/o.per),cx=px+x*(cw+g)+cw/2,cy=py+y*(ch+g)+ch/2,s=o.s0+(1-o.s0)*f;
      c.globalAlpha=o.lo+(o.hi-o.lo)*f;
      if(o.dot){c.beginPath();c.arc(cx,cy,o.dot*u*s,0,TAU);c.fill()}else c.fillRect(cx-cw*s/2,cy-ch*s/2,cw*s,ch*s);
    }
    c.globalAlpha=1;
  }
  const draw=[
  (c,w,h,u,t)=>{lin(c,w,h,"#f6f9fd","#e5eef9");lc.clearRect(0,0,w,h);lc.strokeStyle="rgba(80,125,180,.34)";lc.lineWidth=2*u;const s=44*u,o=(t/3.5%1)*s;
    for(let x=0;x<w+s;x+=s){lc.beginPath();lc.moveTo(x,0);lc.lineTo(x,h);lc.stroke()}for(let y=o-s;y<h+s;y+=s){lc.beginPath();lc.moveTo(0,y);lc.lineTo(w,y);lc.stroke()}mask(lc,w,h,.2,.92);c.drawImage(L,0,0)},
  (c,w,h,u,t)=>{rad(c,w,h,"#f3f9ff","#dbe7f5");lc.clearRect(0,0,w,h);lc.save();lc.translate(w/2,h/2);lc.rotate(t/48*TAU);lc.fillStyle="rgba(37,99,235,.22)";const R=Math.hypot(w,h);
    for(let a=0;a<360;a+=8){lc.beginPath();lc.moveTo(0,0);lc.arc(0,0,R,a*TAU/360,(a+1.6)*TAU/360);lc.closePath();lc.fill()}lc.restore();mask(lc,w,h,.3,.85,true);c.drawImage(L,0,0)},
  (c,w,h,u,t)=>{lin(c,w,h,"#f6f9fd","#e5eef9");lc.clearRect(0,0,w,h);lc.fillStyle="rgba(37,99,235,.55)";const s=26*u,o=(t/3%1)*s;
    for(let y=o-s;y<h+s;y+=s)for(let x=s/2;x<w+s;x+=s){lc.beginPath();lc.arc(x,y,2.4*u,0,TAU);lc.fill()}mask(lc,w,h,.2,.92);c.drawImage(L,0,0)},
  (c,w,h,u,t)=>{rad(c,w,h,"#f4f9ff","#dbe7f5");const s=Math.min(w/400,h/500);c.strokeStyle="rgba(37,99,235,.5)";
    for(let n=0;n<3;n++){const p=mod(t/3.5-n*.333,1),a=p<.18?p/.18*.9:p<.72?.9:(1-p)/.28*.9;c.globalAlpha=a;c.lineWidth=(2.2-p)*s;c.beginPath();c.arc(w/2,h/2,(15+225*p)*s,0,TAU);c.stroke()}c.globalAlpha=1},
  (c,w,h,u,t)=>{lin(c,w,h,"#f6f9fd","#e5eef9",true);lc.clearRect(0,0,w,h);lc.strokeStyle="rgba(37,99,235,.2)";lc.lineWidth=3*u;const P=48*u*Math.SQRT2,o=(t/3.5%1)*P;
    for(let k=-h-P*2+o;k<w+P;k+=P){lc.beginPath();lc.moveTo(k,0);lc.lineTo(k+h,h);lc.stroke()}mask(lc,w,h,.2,.92);c.drawImage(L,0,0)},
  (c,w,h,u,t)=>{if(c.createConicGradient){const g=c.createConicGradient(t/22*TAU,w/2,h/2);[[0,"#f6f9fd"],[1/6,"#bfdbfe"],[1/3,"#dbe7f5"],[.5,"#93c5fd"],[2/3,"#e5eef9"],[5/6,"#dbe7f5"],[1,"#f6f9fd"]].forEach(a=>g.addColorStop(a[0],a[1]));c.fillStyle=g;c.fillRect(0,0,w,h)}else rad(c,w,h,"#bfdbfe","#f6f9fd")},
  (c,w,h,u,t)=>{c.fillStyle="#e8eef7";c.fillRect(0,0,w,h);matrix(c,w,h,u,t,{cols:14,gap:3,padX:6,padY:6,per:3,lo:.08,hi:.85,s0:.8,color:"rgba(37,99,235,.7)",phase:(x,y)=>(Math.sin(x*.55+y*.35)+Math.cos(x*.3-y*.6))*.75-1.5})},
  (c,w,h,u,t)=>{rad(c,w,h,"#f6f9fd","#dbe7f5",.4);lc.clearRect(0,0,w,h);matrix(lc,w,h,u,t,{cols:16,gap:6,padX:12,padY:14,dot:2.5,per:3,lo:.1,hi:.85,s0:.5,color:"rgb(37,99,235)",phase:(x,y)=>((Math.sin(x*.48+y*.32)+Math.cos(x*.27-y*.55)+Math.sin((x+y)*.18))/3)*1.6-1.6});mask(lc,w,h,.25,.95);c.drawImage(L,0,0)},
  (c,w,h,u,t)=>{rad(c,w,h,"#f4f9ff","#dbe7f5");lc.clearRect(0,0,w,h);matrix(lc,w,h,u,t,{cols:14,gap:3,padX:6,padY:6,per:2.5,lo:.05,hi:.9,s0:.75,color:"rgba(37,99,235,.8)",phase:(x,y,C,R)=>-(1-Math.hypot(x-(C-1)/2,y-(R-1)/2)/Math.hypot((C-1)/2,(R-1)/2))*1.25});mask(lc,w,h,.2,.95);c.drawImage(L,0,0)},
  (c,w,h,u,t)=>{lin(c,w,h,"#f6f9fd","#dbe7f5");const bl=(x,y,rx,ry,col)=>{c.save();c.translate(x,y);c.scale(rx,ry);const g=c.createRadialGradient(0,0,0,0,0,1);g.addColorStop(0,col);g.addColorStop(.6,"rgba(147,197,253,0)");c.fillStyle=g;c.beginPath();c.arc(0,0,1,0,TAU);c.fill();c.restore()},d=Math.sin(t/18*Math.PI)**2,sx=1+.1*d;
    c.save();c.translate(w*.08*d,-h*.05*d);c.translate(w/2,h/2);c.scale(sx,sx);c.translate(-w/2,-h/2);bl(w*.3,h*.4,w*.9,h*.5,"rgba(147,197,253,.7)");bl(w*.7,h*.6,w*.9,h*.5,"rgba(96,165,250,.6)");bl(w*.5,h*.8,w*.8,h*.4,"rgba(191,219,254,.7)");bl(w*.6,h*.3,w*.6,h*.3,"rgba(147,197,253,.65)");bl(w*.4,h*.7,w*.7,h*.4,"rgba(96,165,250,.5)");c.restore()},
  (c,w,h,u,t)=>{lin(c,w,h,"#f6f9fd","#e5eef9");const T=t*1.5;lc.clearRect(0,0,w,h);lc.lineWidth=2.5*u;lc.lineCap="round";lc.strokeStyle="rgba(37,99,235,.2)";
    for(let i=0;i<26;i++){const yb=i/25*h,ph=i*.3,am=(15+Math.sin(i*1.5)*8)*u,fr=(.006+Math.sin(i*.8)*.002)/u;lc.beginPath();for(let x=-20;x<=w+20;x+=5*u){const y=yb+Math.sin(x*fr+T+ph)*am+Math.sin(x*.015/u-T*1.2+i*.5)*12*u;x<0?lc.moveTo(x,y):lc.lineTo(x,y)}lc.stroke()}
    lc.globalCompositeOperation="source-atop";let s1=mod(T*60*u,w*2)-w,g=lc.createLinearGradient(s1,0,s1+w,0);g.addColorStop(0,"rgba(147,197,253,0)");g.addColorStop(.5,"rgba(147,197,253,.85)");g.addColorStop(1,"rgba(147,197,253,0)");lc.fillStyle=g;lc.fillRect(0,0,w,h);
    s1=mod(-T*35*u,w*2);g=lc.createLinearGradient(s1,0,s1+w,0);g.addColorStop(0,"rgba(37,99,235,0)");g.addColorStop(.5,"rgba(37,99,235,.9)");g.addColorStop(1,"rgba(37,99,235,0)");lc.fillStyle=g;lc.fillRect(0,0,w,h);lc.globalCompositeOperation="source-over";c.drawImage(L,0,0)},
  (c,w,h,u,t)=>{lin(c,w,h,"#f6f9fd","#e5eef9");const W=320,H=320*h/w,P=Z=>100*u;c.lineCap="round";
    for(let i=0;i<250;i++){const x0=(rn(i)-.5)*2*W,y0=(rn(i+500)-.5)*2*H,z=mod(rn(i+900)*W-240*t,W*1.2)+2,x=w/2+x0/z*100*u,y=h/2+y0/z*100*u,px=w/2+x0/(z+6)*100*u,py=h/2+y0/(z+6)*100*u,a=Math.max(0,1-z/W);
      if(x>0&&x<w&&y>0&&y<h){c.strokeStyle="rgba(37,99,235,"+a+")";c.lineWidth=Math.max(.5,a*2.5*u);c.beginPath();c.moveTo(px,py);c.lineTo(x,y);c.stroke()}}},
  (c,w,h,u,t)=>{lin(c,w,h,"#f6f9fd","#e5eef9");const fs=14*u,cols=Math.floor(w/fs);c.font="bold "+fs+"px monospace";c.textAlign="center";c.textBaseline="middle";
    for(let i=0;i<cols;i++){const n=6+Math.floor(rn(i+7)*12),sp=(1.5+rn(i+31)*2.5)*60*u,per=h+n*fs+2*fs,y=mod(rn(i+55)*per+sp*t,per)-n*fs;
      for(let k=0;k<n;k++){const a=(1-k/n)*.8;c.fillStyle=k?"rgba(37,99,235,"+a+")":"rgba(96,165,250,1)";c.fillText(rn(i*97+k*13+Math.floor(t*2+k))>.5?"1":"0",i*fs+fs/2,y-k*fs)}}},
  (c,w,h,u,t)=>{lin(c,w,h,"#f6f9fd","#e5eef9");c.lineWidth=1.8*u;c.lineCap="round";const gap=18*u,cols=Math.floor(w/gap);
    for(let i=0;i<cols;i++){const len=(20+rn(i+3)*40)*u,sp=(3+rn(i+9)*4)*60*u,per=h+len*2,y=mod(rn(i+21)*per+sp*t,per)-len,g=c.createLinearGradient(0,y,0,y-len);g.addColorStop(0,"rgba(37,99,235,.8)");g.addColorStop(1,"rgba(37,99,235,0)");c.strokeStyle=g;c.beginPath();c.moveTo(i*gap+gap/2,y);c.lineTo(i*gap+gap/2,y-len);c.stroke()}}
  ];
  return(c,k,t,w,h)=>{if(L.width!==w||L.height!==h){L.width=w;L.height=h}draw[k%14](c,w,h,w/320,t);
    const g=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.hypot(w,h)/2);g.addColorStop(0,"rgba(30,55,90,0)");g.addColorStop(1,"rgba(30,55,90,.10)");c.fillStyle=g;c.fillRect(0,0,w,h)};
}
// ---------- примитивы ----------
function rr(c,x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function fit(c,text,size,maxW,weight){c.font=weight+" "+size+"px "+F;const m=c.measureText(text).width;return m>maxW?size*maxW/m:size}
function wrapText(c,text,maxW,maxL){const ws=text.split(" "),ls=[];let cur="";ws.forEach(w=>{const n=cur?cur+" "+w:w;if(c.measureText(n).width>maxW&&cur){ls.push(cur);cur=w}else cur=n});if(cur)ls.push(cur);return ls.slice(0,maxL)}

// ---------- элементы кадра ----------
function drawEl(c,z,e,q,t,u,redraw){
  c.save();c.shadowColor="rgba(30,64,175,.22)";c.shadowBlur=40*u;c.shadowOffsetY=14*u;c.fillStyle="rgba(255,255,255,.9)";rr(c,z.x,z.y,z.w,z.h,34*u);c.fill();c.restore();
  c.strokeStyle="rgba(37,99,235,.16)";c.lineWidth=2*u;rr(c,z.x,z.y,z.w,z.h,34*u);c.stroke();
  const P=28*u,x0=z.x+P,y0=z.y+P,iw=z.w-2*P,ih=z.h-2*P,cx=z.x+z.w/2;
  c.textBaseline="middle";c.textAlign="left";c.fillStyle=MUTE;c.font="800 "+Math.round(19*u)+"px "+F;
  c.fillText(e.type==="logo"&&e.ad?"РЕКЛАМА":e.title.toUpperCase(),x0,y0+10*u,iw);
  const by=y0+34*u,bh=ih-34*u,e1=eo(q),T=s=>String(s).toUpperCase();
  c.textAlign="center";
  if(e.type==="stat"||e.type==="fact"){
    const m=String(e.value).match(/^([^\d]*)(\d+(?:\.\d+)?)(.*)$/),big=m?(m[1]+(+m[2]*e1).toFixed(m[2].includes(".")?1:0).replace(/\B(?=(\d{3})+(?!\d))/g," ")+m[3]):e.value;
    c.fillStyle=ACC;c.font="900 "+fit(c,big,bh*.62,iw,900)+"px "+F;c.fillText(big,cx,by+bh*.42);
    c.fillStyle=INK;c.font="700 "+Math.round(23*u)+"px "+F;wrapText(c,e.items[0]||"",iw,2).forEach((l,i)=>c.fillText(l,cx,by+bh*.82+i*28*u));
  }else if(e.type==="ring"){
    const p=cl(parseFloat(e.value)||60,1,100)/100,R=Math.min(bh,iw)*.42,cy=by+bh/2;c.lineWidth=R*.2;c.lineCap="round";c.strokeStyle="rgba(37,99,235,.14)";c.beginPath();c.arc(cx,cy,R,0,TAU);c.stroke();
    c.strokeStyle=ACC;c.beginPath();c.arc(cx,cy,R,-Math.PI/2,-Math.PI/2+TAU*p*e1);c.stroke();c.fillStyle=INK;c.font="900 "+R*.55+"px "+F;c.fillText(Math.round(p*100*e1)+"%",cx,cy);
  }else if(e.type==="bars"){
    const n=Math.max(3,Math.min(4,e.items.length)),bw=iw/(n*1.5),base=by+bh*.8;
    for(let i=0;i<n;i++){const hh=bh*.62*(.35+.65*rn(i*7+e.title.length))*eo(q*1.6-i*.2),x=x0+iw/n*(i+.5)-bw/2;c.fillStyle=i===n-1?ACC:"rgba(37,99,235,.35)";rr(c,x,base-hh,bw,hh,8*u);c.fill();c.fillStyle=MUTE;c.font="700 "+Math.round(16*u)+"px "+F;c.fillText((e.items[i]||"").slice(0,12),x+bw/2,base+22*u)}
  }else if(e.type==="line"){
    const n=6,pts=[];for(let i=0;i<n;i++)pts.push([x0+iw*i/(n-1),by+bh*(.85-.7*(i/(n-1))*(.6+.4*rn(i+e.title.length))-.08*rn(i*3))]);
    c.strokeStyle=ACC;c.lineWidth=7*u;c.lineJoin="round";c.lineCap="round";c.beginPath();const k=e1*(n-1);let lx=pts[0][0],ly=pts[0][1];c.moveTo(lx,ly);
    for(let i=1;i<n;i++){if(k>=i){c.lineTo(pts[i][0],pts[i][1]);lx=pts[i][0];ly=pts[i][1]}else{const f=cl(k-(i-1));lx=pts[i-1][0]+(pts[i][0]-pts[i-1][0])*f;ly=pts[i-1][1]+(pts[i][1]-pts[i-1][1])*f;c.lineTo(lx,ly);break}}c.stroke();
    c.shadowColor=ACC;c.shadowBlur=20*u;c.fillStyle=ACC;c.beginPath();c.arc(lx,ly,11*u,0,TAU);c.fill();c.shadowBlur=0;c.fillStyle=INK;c.font="900 "+Math.round(34*u)+"px "+F;c.fillText(e.value,cx,by+bh*.12);
  }else if(e.type==="versus"){
    const a=e.items[0]||"ДО",b=e.items[1]||"ПОСЛЕ",w2=iw*.44,y=by+bh*.12,hh=bh*.76;
    [[x0,a,"rgba(37,99,235,.1)",INK],[x0+iw-w2,b,ACC,"#fff"]].forEach((o,i)=>{const s=bk(q*1.4-i*.25);c.save();c.translate(o[0]+w2/2,y+hh/2);c.scale(s,s);c.fillStyle=o[2];rr(c,-w2/2,-hh/2,w2,hh,22*u);c.fill();c.fillStyle=o[3];c.font="800 "+Math.round(24*u)+"px "+F;wrapText(c,T(o[1]),w2-24*u,4).forEach((l,k,A)=>c.fillText(l,0,(k-(A.length-1)/2)*32*u));c.restore()});
    c.fillStyle="#fff";c.strokeStyle=ACC;c.lineWidth=4*u;c.beginPath();c.arc(cx,y+hh/2,28*u*bk(q*2),0,TAU);c.fill();c.stroke();c.fillStyle=ACC;c.font="900 "+Math.round(22*u)+"px "+F;c.fillText("VS",cx,y+hh/2);
  }else if(e.type==="checklist"||e.type==="steps"){
    const n=Math.max(2,e.items.length),rh=bh/n,st=e.type==="steps";c.textAlign="left";
    for(let i=0;i<n;i++){const p=eo(q*n*.9-i*.7),y=by+rh*i+rh/2,r=Math.min(rh*.34,22*u);c.globalAlpha=p;
      if(st&&i<n-1){c.strokeStyle="rgba(37,99,235,.25)";c.lineWidth=4*u;c.beginPath();c.moveTo(x0+r,y+r);c.lineTo(x0+r,y+rh-r);c.stroke()}
      c.fillStyle=ACC;c.beginPath();c.arc(x0+r,y,r*p,0,TAU);c.fill();c.fillStyle="#fff";c.strokeStyle="#fff";c.lineWidth=4*u;
      if(st){c.font="900 "+r*1.1+"px "+F;c.textAlign="center";c.fillText(i+1,x0+r,y);c.textAlign="left"}else{c.beginPath();c.moveTo(x0+r*.5,y);c.lineTo(x0+r*.9,y+r*.4);c.lineTo(x0+r*1.5,y-r*.4);c.stroke()}
      c.fillStyle=INK;c.font="800 "+Math.round(25*u)+"px "+F;c.fillText((e.items[i]||"").slice(0,34),x0+r*2+16*u,y,iw-r*2-16*u);c.globalAlpha=1}
  }else if(e.type==="notify"){
    const s=bk(q*1.3),y=by+bh*.15,hh=bh*.7;c.save();c.translate(cx,y+hh/2);c.scale(s,s);c.fillStyle="#f1f5fb";rr(c,-iw/2,-hh/2,iw,hh,26*u);c.fill();c.fillStyle=ACC;rr(c,-iw/2+20*u,-hh/2+20*u,hh*.4,hh*.4,14*u);c.fill();
    c.fillStyle="#fff";c.beginPath();c.arc(-iw/2+20*u+hh*.2,-hh/2+20*u+hh*.19,hh*.1,0,TAU);c.fill();c.textAlign="left";c.fillStyle=INK;c.font="900 "+Math.round(26*u)+"px "+F;c.fillText(e.title.slice(0,24),-iw/2+40*u+hh*.4,-hh/2+20*u+hh*.12,iw*.7);
    c.fillStyle=MUTE;c.font="700 "+Math.round(21*u)+"px "+F;wrapText(c,(e.items.join(", ")||e.value),iw*.74,2).forEach((l,i)=>c.fillText(l,-iw/2+40*u+hh*.4,-hh/2+20*u+hh*.3+i*26*u));c.restore();
  }else if(e.type==="search"||e.type==="ai"){
    const txt=(e.type==="ai"?e.items[0]||e.title:e.title),n=Math.ceil(txt.length*cl(q*2.2)),ai=e.type==="ai",y=by+bh*.05;c.textAlign="left";
    c.fillStyle="#f1f5fb";rr(c,x0,y,iw,bh*.26,bh*.13);c.fill();c.fillStyle=MUTE;c.strokeStyle=MUTE;c.lineWidth=4*u;c.beginPath();c.arc(x0+34*u,y+bh*.12,11*u,0,TAU);c.stroke();c.beginPath();c.moveTo(x0+42*u,y+bh*.12+8*u);c.lineTo(x0+52*u,y+bh*.12+18*u);c.stroke();
    c.fillStyle=INK;c.font="700 "+Math.round(25*u)+"px "+F;c.fillText(txt.slice(0,n)+(Math.floor(t*2)%2?"|":""),x0+70*u,y+bh*.13,iw-90*u);
    for(let i=0;i<3;i++){const p=eo(q*3-1-i*.5);c.globalAlpha=p;c.fillStyle=i?"rgba(100,116,139,.25)":ACC;rr(c,x0,y+bh*.36+i*bh*.2,iw*(i?.85-.15*i:.5),(i?14:20)*u,8*u);c.fill();c.fillStyle="rgba(100,116,139,.18)";rr(c,x0,y+bh*.36+i*bh*.2+26*u,iw*(.7-.1*i),12*u,6*u);c.fill();c.globalAlpha=1}
  }else if(e.type==="logo"){
    const bs=e.brands.length?e.brands.slice(0,3):[{name:e.title,domain:""}],n=bs.length,sz=Math.min(bh*.8,iw/n*.82);
    bs.forEach((b,i)=>{const s=bk(q*1.4-i*.2),x=x0+iw/n*(i+.5),y=by+bh/2;c.save();c.translate(x,y);c.scale(s,s);c.fillStyle="#fff";c.shadowColor="rgba(30,64,175,.2)";c.shadowBlur=24*u;rr(c,-sz/2,-sz/2,sz,sz,sz*.22);c.fill();c.shadowBlur=0;
      const im=logo(b.name,b.domain,redraw);if(im){const r=Math.min(sz*.62/im.width,sz*.62/im.height)||0;const d=im.width&&im.height?[im.width*r,im.height*r]:[sz*.62,sz*.62];c.drawImage(im,-d[0]/2,-d[1]/2,d[0],d[1])}
      else{c.fillStyle=INK;c.font="900 "+fit(c,b.name,sz*.3,sz*.8,900)+"px "+F;c.fillText(b.name,0,0)}c.restore()});
  }
}
// ---------- акценты (слова-выделения) ----------
function accentWord(c,kind,w,x,cy,ww,sz,t){
  c.save();c.textAlign="left";c.fillStyle=ACC;const cxw=x+ww/2,pop=1+.04*Math.sin(t*8);
  if(kind===0){c.fillText(w,x,cy);c.shadowColor=ACC;c.shadowBlur=sz*.2;rr(c,x,cy+sz*.5,ww,sz*.09,sz*.05);c.fill()}
  else if(kind===1){const g=c.createLinearGradient(x,0,x+ww,0);g.addColorStop(0,"#1d4ed8");g.addColorStop(.5,"#06b6d4");g.addColorStop(1,"#1d4ed8");c.fillStyle=g;c.fillText(w,x,cy)}
  else if(kind===2){c.shadowColor=ACC;c.shadowBlur=sz*.45;c.fillText(w,x,cy);c.fillText(w,x,cy)}
  else if(kind===3){rr(c,x-sz*.28,cy-sz*.5,sz*.12,sz,sz*.06);c.fill();c.fillText(w,x,cy)}
  else if(kind===4){c.fillStyle="#1e3a8a";for(let i=7;i>0;i--)c.fillText(w,x+i*sz*.014,cy+i*sz*.02);c.fillStyle=ACC;c.fillText(w,x,cy)}
  else if(kind===5){c.fillStyle=INK;c.fillText(w,x,cy);c.strokeStyle=ACC;c.lineWidth=sz*.07;c.lineCap="round";[[x-sz*.2,-1],[x+ww+sz*.2,1]].forEach(o=>{c.beginPath();c.moveTo(o[0]-o[1]*sz*.18,cy-sz*.5);c.lineTo(o[0],cy-sz*.5);c.lineTo(o[0],cy+sz*.5);c.lineTo(o[0]-o[1]*sz*.18,cy+sz*.5);c.stroke()})}
  else if(kind===6){c.fillStyle=INK;c.fillText(w,x,cy);c.strokeStyle=ACC;c.lineWidth=sz*.07;rr(c,x-sz*.25,cy-sz*.62,ww+sz*.5,sz*1.24,sz*.62);c.stroke()}
  else if(kind===7){rr(c,x-sz*.25,cy-sz*.6,ww+sz*.5,sz*1.2,sz*.6);c.fill();c.fillStyle="#fff";c.fillText(w,x,cy)}
  else{c.fillText(w,x,cy);c.strokeStyle=ACC;c.lineWidth=sz*.05;c.lineCap="round";for(let i=0;i<12;i++){const a=i*TAU/12+t*.6,r1=Math.max(ww*.6,sz)*.9,r2=r1+sz*.3;c.beginPath();c.moveTo(cxw+Math.cos(a)*r1,cy+Math.sin(a)*r1*.55);c.lineTo(cxw+Math.cos(a)*r2,cy+Math.sin(a)*r2*.55);c.stroke()}}
  c.restore();
}
// ---------- движок ----------
function create(cv,project,audio,repaint){
  const c=cv.getContext("2d"),bg=makeBg(cv),dur0=20;
  let segs=timeline(project,audio.duration||dur0,null);
  const els=project.script.segments.map((s,i)=>planEl(s,i)),base=Math.max(0,["Сетка вниз","Лучи из центра","Точки вниз","Пульс из центра","Диагональные полосы","Плавный градиент","Матрица-лава","Точечная лава","Волновая матрица","Аврора-поток","Волновой перелив","Гиперпрыжок","Бинарный дождь","Линейный дождь"].indexOf((project.libraryPlan||{}).background));
  const order=[0,1,2,3,4,5,6,7].map((x,i)=>({x,r:rn(i*13+project.title.length)})).sort((a,b)=>a.r-b.r).map(o=>o.x);
  const accSets=project.script.segments.map(s=>new Set((s.accents||[]).map(a=>strip(a).toLowerCase()).filter(Boolean)));
  const bgOf=k=>(base+k*5)%14;
  (async()=>{if(project.hasVoice===false)return;try{const ab=await project.audioBlob.arrayBuffer(),ctx=new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,24000),buf=await ctx.decodeAudioData(ab);segs=timeline(project,buf.duration,analyse(buf));repaint&&repaint()}catch(e){console.warn("ClipVi: не удалось выровнять озвучку",e)}})();
  if(document.fonts)document.fonts.load("900 40px Montserrat").then(()=>repaint&&repaint());
  const vertical=cv.width<=cv.height*1.2;
  function lay(i,w,h){
    if(!vertical){const Lf=i%2===0;return{el:{x:Lf?w*.05:w*.51,y:h*.14,w:w*.44,h:h*.72},sub:{cx:Lf?w*.745:w*.255,cy:h*.5,mw:w*.44}}}
    const top=i%2===0;return{el:{x:w*.07,y:top?h*.08:h*.53,w:w*.86,h:h*.39},sub:{cx:w/2,cy:top?h*.73:h*.27,mw:w*.88}};
  }
  function subtitle(s,t,L,ci,global){
    const ch=s.ch[ci],base=Math.min(cv.width*.115,cv.height*.13),mw=L.mw,words=ch.words;
    const up=words.map(x=>x.toLocaleUpperCase("ru-RU")),a=Math.floor(global)%8,p=cl((t-ch.a)/.38),e=eo(p);
    let lines=[up.join(" ")],sz=fit(c,lines[0],base,mw,900);
    if(words.length>1&&sz<base*.62){const m=Math.ceil(words.length/2);lines=[up.slice(0,m).join(" "),up.slice(m).join(" ")];sz=Math.min(base*.9,fit(c,lines[0],base,mw,900),fit(c,lines[1],base,mw,900))}
    const lh=sz*1.12,y0=L.cy-(lines.length-1)*lh/2+((ci%3)-1)*cv.height*.012;
    const isAcc=w=>{const k=strip(w).toLowerCase(),o=words.find(x=>x===w);return accSets[s.i].has(k)||(!accSets[s.i].size&&(/\d/.test(w)||(strip(w).length>=2&&strip(w)===strip(w).toUpperCase()&&/[A-ZА-ЯЁ]/.test(strip(w)))))};
    c.save();c.translate(L.cx,L.cy);
    const lastFade=ci===s.ch.length-1?cl((s.b-t)/.12):1;c.globalAlpha=cl(p*1.6)*lastFade;
    let sx=1,sy=1,ty=0,bl=0;
    if(a===0)ty=(1-e)*sz*.35;else if(a===1)sx=sy=.5+.5*bk(p);else if(a===2){bl=10*(1-e);sx=sy=1.1-.1*e}else if(a===3)sy=Math.max(.02,e);else if(a===4)ty=-(1-e)*sz*.5;else if(a===5)sx=Math.max(.02,e);else if(a===6){sx=sy=1.5-.5*e;bl=5*(1-e)}else{ty=-(1-e)*sz*.8;sy=1.5-.5*e}
    c.translate(0,ty);c.scale(sx,sy);c.translate(-L.cx,-L.cy);if(bl>.4&&"filter" in c)c.filter="blur("+bl.toFixed(1)+"px)";
    c.font="900 "+sz+"px "+F;c.textBaseline="middle";c.textAlign="left";
    lines.forEach((ln,li)=>{
      const ws=ln.split(" "),gap=sz*.28,wd=ws.map(x=>c.measureText(x).width),tot=wd.reduce((q,x)=>q+x,0)+gap*(ws.length-1);let x=Math.max(cv.width*.04,Math.min(cv.width*.96-tot,L.cx-tot/2));const y=y0+li*lh;
      ws.forEach((w,k)=>{const orig=words[li?Math.ceil(words.length/2)+k:k]||w;c.font="900 "+sz+"px "+F;
        if(isAcc(orig))accentWord(c,(s.i*3+Math.floor(global))%9,w,x,y,wd[k],sz,t);else{c.fillStyle=INK;c.fillText(w,x,y)}x+=wd[k]+gap});
    });
    c.restore();
  }
  let gIndex=[];(function(){let g=0;segs.forEach(s=>{gIndex.push(g);g+=s.ch.length})})();
  return{paint(time){
    const w=cv.width,h=cv.height,t=Math.max(0,time||0);let k=segs.findIndex(s=>t>=s.a&&t<s.b);if(k<0)k=t<segs[0].a?0:segs.length-1;const s=segs[k];
    c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.filter="none";
    const since=t-s.a;
    if(k>0&&since<.3){bg(c,bgOf(k-1),t,w,h);c.globalAlpha=eo(since/.3)}
    bg(c,bgOf(k),t,w,h);c.globalAlpha=1;
    const L=lay(k,w,h),e=els[k],q=cl((t-s.a-.2)/Math.max(.8,Math.min(3,(s.b-s.a)*.6)));
    const ea=cl((t-s.a)/.35)*cl((s.b-t)/.25),u=Math.min(L.el.w/540,L.el.h/340);
    if(ea>.01){const sc=.86+.14*bk((t-s.a)/.55);c.save();c.globalAlpha=ea;c.translate(L.el.x+L.el.w/2,L.el.y+L.el.h/2);c.scale(sc,sc);c.translate(-L.el.x-L.el.w/2,-L.el.y-L.el.h/2);drawEl(c,L.el,e,q,t,u,repaint);c.restore()}
    let ci=s.ch.findIndex(x=>t>=x.a&&t<x.b);if(ci<0)ci=t<s.a?0:s.ch.length-1;
    subtitle(s,t,L.sub,ci,order[(gIndex[k]+ci)%8]+Math.floor((gIndex[k]+ci)/8)*8);
  }};
}
window.ClipViEngine={create};
})();
