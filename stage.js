// ClipVi Stage: видео собирается из ОРИГИНАЛЬНЫХ элементов вашей библиотеки (CSS/HTML/SVG), без перерисовки.
// Предпросмотр — живой DOM; экспорт — покадровая растеризация тех же узлов в mp4 (WebCodecs).
(function(){
"use strict";
const REF=360,cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const mulberry=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const SMALL=new Set("в во на и с со к ко о об у по из за от до не а но или что как для при без над под про же ли бы то это так".split(" "));
const strip=s=>String(s).replace(/[^\p{L}\p{N}%-]/gu,""),wt=w=>strip(w).length+2+(/[,;:—-]$/.test(w)?6:0)+(/[.!?…]$/.test(w)?12:0);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

// ---------- тайминг: слова по одному, границы фраз по паузам озвучки ----------
function chunks(ws){const out=[];let i=0;while(i<ws.length){const c=[ws[i++]];if(i<ws.length&&SMALL.has(strip(c[0]).toLowerCase())&&c[0].length<=4&&!/[.!?…,;:]$/.test(c[0]))c.push(ws[i++]);out.push(c)}return out}
function analyse(buf){const d=buf.getChannelData(0),hop=Math.round(buf.sampleRate*.01),n=Math.floor(d.length/hop),e=new Float32Array(n);let pk=0;
  for(let i=0;i<n;i++){let s=0;for(let j=0;j<hop;j+=2){const v=d[i*hop+j];s+=v*v}e[i]=Math.sqrt(s/(hop/2));if(e[i]>pk)pk=e[i]}
  const th=Math.max(.004,pk*.05);let a=0,b=n-1;while(a<n&&e[a]<th)a++;while(b>a&&e[b]<th)b--;const gaps=[];let run=0;
  for(let i=a;i<=b;i++){if(e[i]<th)run++;else{if(run>=12)gaps.push((i-run/2)*.01);run=0}}return{start:a*.01,end:(b+1)*.01,gaps}}
function timeline(project,dur,sp){
  const segs=project.script.segments.map((s,i)=>{const ch=chunks(String(s.text).replace(/\s+/g," ").trim().split(" ").filter(Boolean)).map(c=>({words:c,w:c.reduce((a,x)=>a+wt(x),0)}));return{i,seg:s,ch,w:ch.reduce((a,c)=>a+c.w,0)}});
  const tot=segs.reduce((a,s)=>a+s.w,0),t0=sp?sp.start:.1,t1=sp?sp.end:dur-.15;let acc=0;
  segs.forEach(s=>{s.a=t0+(t1-t0)*acc/tot;acc+=s.w;s.b=t0+(t1-t0)*acc/tot});
  if(sp)for(let k=0;k<segs.length-1;k++){const b=segs[k].b;let best=null;sp.gaps.forEach(g=>{if(Math.abs(g-b)<.8&&g>segs[k].a+.4&&(best===null||Math.abs(g-b)<Math.abs(best-b)))best=g});if(best!==null){segs[k].b=best;segs[k+1].a=best}}
  segs[0].a=0;segs[segs.length-1].b=Math.max(dur,segs[segs.length-1].b);
  segs.forEach(s=>{let c=s.a;const sw=s.ch.reduce((a,x)=>a+x.w,0),L=s.b-s.a;let o=0;s.ch.forEach(x=>{x.a=c;c+=L*x.w/sw;x.b=c;x.o=o;o+=x.words.length})});
  return segs;
}

// ---------- ассеты библиотеки ----------
let ASSETS=null;
function loadAssets(){return ASSETS||(ASSETS=(async()=>{
  const rules=[];for(const sh of document.styleSheets){try{for(const r of sh.cssRules)rules.push(r.cssText)}catch(_){}}
  const BLUE="#2563eb",recolor=r=>/\.kw-|\.accent-/.test(r)?r.replace(/rgba?\(\s*255,\s*255,\s*255(?:,\s*([\d.]+))?\s*\)/gi,(m,al)=>al!==undefined?"rgba(37,99,235,"+al+")":"rgb(37,99,235)").replace(/#fff(?![0-9a-f])|#ffffff|(?<![-\w])white(?![-\w])/gi,BLUE).replace(/rgb\(\s*184,\s*197,\s*216\s*\)|#b8c5d8/gi,"rgb(29,78,216)").replace(/rgb\(\s*8,\s*8,\s*8\s*\)|#080808/gi,"rgb(255,255,255)"):r;
  const pick=(re,fn)=>rules.filter(r=>re.test(r)).map(fn||(x=>x)).join("\n").replace(/:root/g,":host");
  const bgCss=pick(/\.background-stage|\.background-layer|\.background-canvas|\.background-matrix|\.bg-\d|\.s\d+[\s>{.:,]|\.layer\b|\.matrix\b|\.cell\b|@keyframes/);
  const subCss=pick(/(^|[\s,{])(:root|\.subtitle-demo|\.subtitle-line|\.subtitle-word|\.anim-|\.accent-card|\.kw-|\.accent-rays)|@keyframes/,recolor).replace(/:hover/g,".active");
  let ui={names:[],html:[],css:""};
  try{const doc=new DOMParser().parseFromString(await (await fetch("./ui-reference.html")).text(),"text/html");
    ui.css=[...doc.querySelectorAll("style")].map(s=>s.textContent).join("\n").replace(/:root/g,":host").replace(/:hover/g,".active")+"\n.stage{background:transparent!important;border:0!important;box-shadow:none!important}";
    doc.querySelectorAll(".stage").forEach(st=>{const lb=st.querySelector(".label");ui.names.push(lb?lb.textContent.trim():"");if(lb)lb.remove();ui.html.push(st.outerHTML)})}catch(e){console.warn("ClipVi: UI-библиотека недоступна",e)}
  let info=null,created=false,tmp=null;
  try{let f=document.querySelector(".infographic-reference-frame");if(!f){created=true;f=document.createElement("iframe");f.src="./infographic-reference.html";f.style.cssText="position:fixed;left:-9999px;width:800px;height:600px";document.body.appendChild(f);tmp=f}
    for(let i=0;i<120&&!info;i++){try{const l=f.contentWindow.clipviInfographicLibrary;if(l&&l.templates&&l.templates.length)info=l}catch(_){}if(!info)await sleep(100)}}catch(_){}
  if(info){let css=info.css;try{const f=document.querySelector(".infographic-reference-frame")||[...document.querySelectorAll("iframe")].find(x=>{try{return x.contentWindow.clipviInfographicLibrary}catch(_){return false}});
      css=[...f.contentDocument.querySelectorAll("style")].map(n=>n.textContent).join("\n")}catch(_){}
    if(tmp)tmp.remove();
    info={templates:info.templates,css:css.replace(/:root/g,":host")+"\n.stage{background:transparent!important;border:0!important;box-shadow:none!important}"}}
  return{bgCss,subCss,ui,info};
})())}

// ---------- слоты текста шаблонов: демо-тексты заменяются смыслом фразы ----------
const DESC={"До / После": "сравнение двух состояний: было и стало", "Счётчик": "большое число, которое растёт, с подписью", "Кольцо прогресса": "процент выполнения в кольце", "Столбцы роста": "столбчатая диаграмма по периодам", "Линия тренда": "линия роста или падения с процентом", "VS сравнение": "две стороны с показателями, противопоставление", "Чек-лист": "список из четырёх пунктов с галочками", "Шаги": "последовательность из трёх шагов", "Отзыв": "цитата с автором", "Рейтинг": "оценка в звёздах и число отзывов", "Горизонтальные полосы": "три показателя в процентах", "Рост %": "крупный процент роста с подписью", "Плашка с именем": "карточка человека: имя и должность", "Уведомление": "всплывающее уведомление: заголовок и текст", "Цена со скидкой": "скидка, старая и новая цена", "Таймер": "обратный отсчёт в секундах", "Знаете ли вы": "карточка с интересным фактом", "Круговая доля": "кольцевая диаграмма из двух долей", "Воронка": "воронка из четырёх этапов с числами", "Лайки": "счётчик лайков", "Таймер подробный": "обратный отсчёт: дни, часы, минуты", "Дорожная карта": "четыре этапа по порядку", "Пункты": "список из трёх пунктов", "Обозначения": "легенда из четырёх частей с процентами", "Операции": "список денежных операций", "Статус этапов": "этапы со статусами: готово, в работе, скоро", "Спидометр": "стрелочный счётчик скорости", "Поиск в браузере": "поисковый запрос и подсказки в браузере", "Запрос к AI": "диалог: запрос к нейросети и ответ", "Мессенджер": "переписка из трёх сообщений", "Плеер": "музыкальный плеер с названием трека", "Карусель по дуге": "карусель из семи карточек с заголовком", "Колода": "стопка из четырёх карточек: заголовок и описание", "Колесо выбора": "барабан из шести вариантов", "Встречные ленты": "бегущие ленты ключевых слов", "Шторка": "три факта: число, подпись, пояснение", "Колесо тарифов": "барабан тарифов с ценами", "Одометр": "цифры-барабан с подписью", "Слот-ролики": "слот-машина с итоговой фразой", "Колесо даты": "выбор даты колесом", "Круговая шторка": "три блока: заголовок и пояснение", "Диагональная шторка": "три этапа: номер, заголовок, пояснение", "Жалюзи": "три отзыва с авторами", "Сплит": "три пары: заголовок и пояснение", "Барабан": "барабан показателей: число и подпись", "Колесо этапов": "барабан из пяти этапов", "Колесо месяцев": "барабан показателей по месяцам", "Ленты отзывов": "бегущие ленты коротких отзывов", "Вертикальные ленты": "ленты показателей: число и подпись", "Слот-цифры": "слот с цифрами и итоговой подписью", "Слот-слова": "слот со словами и итоговой фразой", "Колесо времени": "выбор времени колесом", "Колесо услуг": "барабан услуг с ценами", "Колесо иконок": "барабан из шести вариантов с иконками", "Колода отзывов": "стопка из четырёх отзывов", "Колода уведомлений": "стопка из четырёх уведомлений", "01. Watch Activity Ring": "кольца активности: цели, прогресс, привычки", "02. MagSafe Battery": "зарядка, энергия, батарея", "03. Face ID Scan": "сканирование лица: безопасность, личность, доступ", "04. 3D Toggle": "переключатель вкл/выкл: настройки, VPN", "05. Siri AI Orb": "шар ИИ-ассистента: нейросети, голосовые помощники", "06. Windows Cursor": "курсор Windows: клик, выбор, интерфейс", "07. Windows Folder": "папка: файлы, данные, архив", "08. Windows 11 Window": "окно Windows: программы, компьютер", "09. MacBook": "ноутбук MacBook: работа, компьютер", "10. macOS Dock": "док macOS: приложения, сервисы", "11. Traffic Lights": "кнопки окна macOS: окна, программы", "12. AirDrop": "передача файлов по воздуху: отправка, обмен", "13. Telegram Send": "отправка сообщения в Telegram", "14. Telegram Chat": "сообщение в чате Telegram", "15. Voice Message": "голосовое сообщение: голос, аудио", "16. Reactions": "реакции и эмодзи: лайки, популярность", "17. Clock": "часы: время, сроки", "18. Windows Monitor": "монитор: экран, компьютер", "19. iPhone": "смартфон iPhone: приложения, мобильные"};
const EXCLUDE=new Set(["Платёжная карта","Колода карт","Терминал"]);
const ONLY={"Колесо даты":["Запуск проекта"],"Колесо времени":["Созвон"],"Слот-цифры":["Скидка на запуск"],"Слот-слова":["Проект от идеи до запуска"],"Одометр":["клиентов за год"],"Таймер подробный":["До запуска акции"],"Плеер":["Night Drive","Synthwave · 2026"]};
const NOEDIT=/^(VS|→|\)\)\)|─ ☐ ✕|‹ › ⟳|google\.com|[:•\s]+)$/i;
const SLOTC=new Map();
function extractSlots(name,html){
  if(SLOTC.has(name))return SLOTC.get(name);
  const doc=new DOMParser().parseFromString("<body>"+html+"</body>","text/html"),out=[],seen=new Set(),only=ONLY[name];
  const w=doc.createTreeWalker(doc.body,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode())){
    if(n.nodeType===1){const ds=n.dataset||{};
      if(ds.to!==undefined&&!only&&!seen.has("n"+ds.to+(ds.suf||""))){seen.add("n"+ds.to+(ds.suf||""));out.push({k:"n",text:ds.to+(ds.suf||"")})}
      else if(ds.t&&!only&&!seen.has("t"+ds.t)){seen.add("t"+ds.t);out.push({k:"t",text:ds.t})}
      continue}
    const t=n.nodeValue.trim();if(!t||t.length>70||seen.has("x"+t)||n.parentElement.closest("style,script,[data-to]"))continue;
    if(only){if(!only.includes(t))continue}else if(!(/\p{L}{2,}/u.test(t)||(/\d/.test(t)&&!/^\d{1,2}$/.test(t)))||NOEDIT.test(t))continue;
    seen.add("x"+t);out.push({k:"x",text:t});
  }
  const r=out.slice(0,14);SLOTC.set(name,r);return r;
}
function applySlots(root,slots,vals){
  const m=new Map();slots.forEach((s,i)=>{const v=vals&&vals[i];if(v!=null&&String(v).trim())m.set(s.k+s.text,String(v).trim())});
  if(!m.size)return;const lim=(v,o)=>v.slice(0,Math.max(26,Math.round(o.length*1.7)));
  root.querySelectorAll("*").forEach(el=>{const ds=el.dataset;if(!ds)return;
    if(ds.to!==undefined){const key="n"+ds.to+(ds.suf||"");if(m.has(key)){const mm=/^(\D*?)(\d[\d\s.,]*)(.*)$/.exec(m.get(key));if(mm){ds.to=mm[2].replace(/\s/g,"").replace(",",".");ds.pre=mm[1];ds.suf=mm[3];if(ds.from!==undefined&&+ds.from>+ds.to)ds.from="0"}}}
    if(ds.t&&m.has("t"+ds.t))ds.t=lim(m.get("t"+ds.t),ds.t)});
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];let n;while((n=w.nextNode()))nodes.push(n);
  nodes.forEach(n=>{const t=n.nodeValue.trim();if(t&&m.has("x"+t)&&!n.parentElement.closest("style,script")){const v=lim(m.get("x"+t),t);n.nodeValue=n.nodeValue.replace(t,()=>v)}});
}
const words3=t=>String(t).toLowerCase().match(/\p{L}{3,}/gu)||[];
function isCopy(v,phrase){const w=words3(v);if(w.length<3)return String(v).trim().toLowerCase()===String(phrase).trim().toLowerCase();const p=words3(phrase);
  return w.filter(x=>p.some(y=>y===x||(x.length>4&&y.length>4&&x.slice(0,5)===y.slice(0,5)))).length/w.length>=.6}
function slotsValid(name,html,vals,pd){ // числа берём только из фразы; демо-цифры и демо-имена не оставляем
  const sl=extractSlots(name,html);if(!vals||!vals.length)return false;let need=0,got=0;
  for(let i=0;i<sl.length;i++){const s=sl[i],v=vals[i]==null?"":String(vals[i]).trim(),isNum=s.k==="n"||/\d/.test(s.text);
    if(isNum){if(!v)return false;const nums=(v.replace(/\s/g,"").match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>x.replace(",","."));if(!nums.length||!nums.every(x=>pd.includes(x)))return false}
    else{need++;if(v)got++}}
  return need===0||got/need>=.7;
}
function autoVals(name,slots,plan){
  const v=slots.map(()=>null);if(name==="Знаете ли вы"){const i=slots.findIndex((s,j)=>s.k==="x"&&j>0);if(i>0)v[i]=plan.topic.slice(0,90);return v}
  let tx=false,nm=false;slots.forEach((s,i)=>{if(s.k==="n"&&!nm&&plan.num){v[i]=plan.num+(plan.pct?"%":((s.text.match(/[^\d\s.,]+$/)||[""])[0]));nm=true}else if(s.k==="x"&&!tx){v[i]=plan.title;tx=true}});return v}
const lineOf=(name,slots)=>name+" — "+(DESC[name]||"")+(slots.length?". Слоты: "+slots.map((s,i)=>(i+1)+")"+((s.k==="n"||/\d/.test(s.text))?"#":"")+"«"+s.text+"»").join(" "):". Слотов нет");

// ---------- выбор элемента по смыслу (библиотечные имена) ----------
const RULES=[
[/безопас|защит|парол|взлом|личност|паспорт|слежк|доступ/,["u3"]],[/vpn|впн|включ|отключ|настрой|обход|блокир/,["u4"]],
[/нейросет|искусственн|ассистент|чат-бот|алгоритм|(^|[^а-я])ии([^а-я]|$)/,["u5","i:Запрос к AI"]],[/сообщен|мессенджер|переписк|чат|написал|телеграм/,["u14","i:Мессенджер","u13"]],
[/голос|аудио|подкаст|озвуч|говор|музык/,["u15","i:Плеер"]],[/лайк|реакци|соцсет|подписчик|просмотр|популярн/,["u16","i:Лайки"]],
[/программ|windows|виндовс|компьютер|ноутбук|интерфейс|сайт/,["u8","u9","i:Поиск в браузере"]],[/смартфон|телефон|приложени|айфон/,["u19","u12"]],
[/файл|документ|архив|данные|папк|баз[аы]/,["u7"]],[/батаре|заряд|энерги|аккумулятор/,["u2"]],[/цель|целей|прогресс|привычк|результат/,["u1","i:Кольцо прогресса"]],
[/срок|дедлайн|время|час|истори|год/,["u17","i:Таймер","i:Колесо даты"]],[/цен[аыуе]|стоимост|рубл|дорог|дешев|скидк/,["i:Цена со скидкой","i:Платёжная карта","i:Операции"]],
[/отзыв|оценк|рейтинг|клиент/,["i:Отзыв","i:Рейтинг","i:Колода отзывов"]],[/сравн|против|лучше|хуже|разниц/,["i:VS сравнение","i:До / После","i:Сплит"]],
[/этап|шаг|сначала|затем|потом|план|процесс/,["i:Шаги","i:Дорожная карта","i:Статус этапов"]],[/поиск|найти|гугл|яндекс|интернет/,["i:Поиск в браузере"]],
[/воронк|продаж|заявк/,["i:Воронка"]],[/уведомлен|новост|событи/,["i:Уведомление","i:Колода уведомлений"]],[/список|перечень|пункт|провер/,["i:Чек-лист","i:Пункты"]]];
const ICONKW=[[/робот|нейросет|искусственн|алгоритм/,"cog-loop"],[/космос|планет|звезд|спутник/,"star-pulsating-loop"],[/деньг|финанс|эконом|рубл|доллар|цен[аыуе]/,"briefcase-check"],[/безопас|защит|взлом|хакер|утечк/,"security"],[/закон|суд|прав[оа]/,"document-report"],[/государств|власт|политик|президент/,"home"],[/здоров|врач|медицин|любов|сердц/,"heart"],[/игр[аыуео]|геймер|весел|смех/,"emoji-grin"],[/видео|ролик|кино|фильм/,"play"],[/новост|сми|журналист|уведомлен/,"bell-alert-loop"],[/автомобил|машин|дорог|путь/,"car-light"],[/спорт|футбол|побед|успех/,"star-pulsating-loop"],[/люд|общество|пользовател/,"person"],[/почт|письм|email/,"email"],[/сообщен|чат|переписк/,"chat-round-dots"],[/звонок|телефон/,"phone-call-loop"],[/загрузк|скачива/,"download-loop"],[/облак|сервер|хранилищ/,"cloud-alt-loop"],[/файл|документ/,"document"],[/идея|мысл|придума/,"lightbulb"],[/скорост|быстр/,"speed-loop"],[/место|карта|город|страна/,"map-marker-loop"],[/погод|солнц|тепл/,"sunny-loop"],[/ночь|сон|тёмн/,"moon-loop"],[/внимани|опасн|предупрежд|угроз/,"alert-loop"]];
const ALIAS={"ютуб":"YouTube","телеграм":"Telegram","телеграмм":"Telegram","вконтакте":"VK","гугл":"Google","вайлдберриз":"Wildberries","озон":"Ozon","сбербанк":"Сбер","тинькофф":"Т-Банк","инстаграм":"Instagram","фейсбук":"Facebook","тикток":"TikTok","нетфликс":"Netflix","спотифай":"Spotify","майкрософт":"Microsoft","чатгпт":"OpenAI","ватсап":"WhatsApp","дискорд":"Discord","твич":"Twitch","нвидиа":"NVIDIA","самсунг":"Samsung"};
const COMMON=new Set(["Точка","Победа","Лента","Магнит","Контур","Купер","Полюс","Открытие","Дзен","Чемпионат"]);
function findBrands(text){
  const lib=typeof popularBrands!=="undefined"?popularBrands:[],L=text.toLowerCase(),found=[];
  const re=n=>new RegExp("(?<![\\p{L}\\p{N}])"+n.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"[а-яё]{0,3}(?![\\p{L}\\p{N}])","u");
  lib.forEach(b=>{const n=b[0];if(n.length<2||COMMON.has(n))return;const lat=/^[\x00-\x7f]+$/.test(n);if(lat&&n.length<4&&n!==n.toUpperCase())return;const m=lat?re(n).exec(text):re(n.toLowerCase()).exec(L);if(m)found.push({name:n,idx:m.index})});
  (window.clipviUserLogoNames||[]).forEach(n=>{if(n.length<3)return;const m=re(n.toLowerCase()).exec(L);if(m)found.push({name:n,idx:m.index})});
  Object.keys(ALIAS).forEach(k=>{const m=re(k).exec(L);if(m)found.push({name:ALIAS[k],idx:m.index})});
  const out=[];found.sort((a,b)=>a.idx-b.idx||b.name.length-a.name.length).forEach(f=>{if(!out.some(o=>o.name===f.name||o.idx===f.idx))out.push(f)});
  return out.map(f=>({name:f.name,at:text.slice(0,f.idx).split(/\s+/).length-1}));
}
const GENERIC=["Счётчик","Кольцо прогресса","Рост %","Линия тренда","Знаете ли вы","Таймер"];
const NEEDNUM=new Set(["Счётчик","Кольцо прогресса","Рост %","Линия тренда","Таймер"]);
function planEl(seg,i,used,A,topic){
  const s=seg.text,low=s.toLowerCase(),e=seg.el||{},num=s.match(/\d[\d\s.,]*\d|\d/),pct=/%|процент/i.test(s),pd=(s.match(/\d+(?:[.,]\d+)?/g)||[]).map(x=>x.replace(",","."));
  const brands=findBrands(s);(seg.brands||[]).forEach(b=>{if(b&&b.name&&!brands.some(x=>x.name.toLowerCase()===b.name.toLowerCase()))brands.push({name:b.name,at:0})});
  const iN=A.info?A.info.templates.map(t=>t.name):[],uN=A.ui.names;
  const slotsIn=Array.isArray(e.slots)?e.slots.map(v=>(v&&isCopy(v,s))?"":v):[];
  let key=null,vals=null;const nm=String(e.name||"").split(" — ")[0].trim();
  if(e.kind==="none")key=null;else if(e.kind==="icon")key="icon";
  else if(nm){const ui=uN.findIndex(n=>n===nm||n.replace(/^\d+\.\s*/,"")===nm);
    if(ui>=0){key="u"+(ui+1);if(slotsIn.length)vals=slotsIn}
    else if(iN.includes(nm)&&!EXCLUDE.has(nm)){const tpl=A.info.templates.find(t=>t.name===nm);
      if(slotsValid(nm,tpl.html,slotsIn,pd)){key="i:"+nm;vals=slotsIn}else if(GENERIC.includes(nm)&&(!NEEDNUM.has(nm)||num))key="i:"+nm}}
  if((key==="none"||!key)&&brands.length)key="logo";
  if(!key){
    const has=c=>c[0]==="u"?uN[+c.slice(1)-1]!=null:c[0]==="i"?(iN.includes(c.slice(2))&&GENERIC.includes(c.slice(2))&&(!NEEDNUM.has(c.slice(2))||!!num)):true;
    let cands=null;const r=RULES.find(r=>r[0].test(low));if(r)cands=r[1];
    else if(num&&pct)cands=["i:Кольцо прогресса","i:Круговая доля"];else if(num&&/рост|увелич|вырос|подорож|упал/.test(low))cands=["i:Рост %","i:Линия тренда"];else if(num)cands=["i:Счётчик"];
    cands=(cands||[]).filter(has);
    key=cands.length?(cands.find(c=>!used.has(c))||cands[0]):(ICONKW.some(r=>r[0].test(low))?"icon":"none");
  }
  used.add(key);
  const kw=ICONKW.find(r=>r[0].test(low)),ws=s.replace(/[.!?…]+$/,"").split(/\s+/);
  if(key==="icon"&&!e.icon&&!kw)key="none";
  return{key,vals,topic:String(topic||"").slice(0,90),brands,mainLogo:key==="logo",phrase:s.replace(/[.!?…]+$/,""),pct,title:((e.title&&!isCopy(e.title,s)?e.title:"")||((seg.accents&&seg.accents[0]&&/\p{L}{3,}/u.test(seg.accents[0]))?seg.accents[0]:"")||String(topic||ws.slice(0,2).join(" "))).slice(0,28),num:num?num[0].replace(/\s/g,"").replace(",","."):"",icon:(typeof iconItems!=="undefined"&&e.icon&&iconItems.some(x=>x.name===e.icon))?e.icon:(kw?kw[1]:"star-pulsating-loop")};
}
// ---------- картинки: иконки и логотипы как data-URL (внутри SVG внешние ссылки не грузятся) ----------
const IMG={};
const toDataUrl=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=()=>r(null);f.readAsDataURL(b)});
const WARM=[];
function getImg(key,loader,done){if(key in IMG)return IMG[key];IMG[key]=null;(async()=>{try{IMG[key]=await loader()||false}catch(_){IMG[key]=false}if(IMG[key]&&String(IMG[key]).startsWith("data:")){const w=new Image();w.src=IMG[key];WARM.push(w);try{await w.decode()}catch(_){}}done&&done()})();return null}
const SET=()=>typeof ICON_SET!=="undefined"?ICON_SET:"line-md";
const iconSvg=(n,done)=>getImg("s:"+n,async()=>{const palette=cvStagePalette("icons",ACTIVE_THEME_PALETTE);const color=palette[0]||"#5577ee";const r=await fetch("https://api.iconify.design/"+SET()+"/"+encodeURIComponent(n)+".svg?color="+encodeURIComponent(color));if(!r.ok)return null;const t=await r.text();return /<svg/.test(t)?t.replace(/<svg([^>]*)>/,(m,x)=>"<svg"+x.replace(/\s(width|height)="[^"]*"/g,"")+">"):null},done);
function logoUrl(name,done){return getImg("b:"+name.toLowerCase(),async()=>{
  const r=window.clipviLogoSources?await window.clipviLogoSources(name):null,list=r?(r.user?[r.user]:(r.urls||[])):[],W=typeof WORKER_URL!=="undefined"?WORKER_URL:"";
  for(const u of list){try{const res=await fetch(r.user?u:W+"/logo?u="+encodeURIComponent(u));if(!res.ok)continue;const b=await res.blob(),d=await toDataUrl(b);if(d)return d}catch(_){}}return null},done)}

// ---------- фоны: оригинальная разметка библиотеки; canvas-эффекты 12–14 — тот же код, но по кадрам ----------
function canvasBg(effect,w,h,Q){
  const themeA=ACTIVE_THEME_PALETTE[0]||"#5577ee",themeB=ACTIVE_THEME_PALETTE[1]||themeA;
  const rgbA=[parseInt(themeA.slice(1,3),16),parseInt(themeA.slice(3,5),16),parseInt(themeA.slice(5,7),16)].join(","),rgbB=[parseInt(themeB.slice(1,3),16),parseInt(themeB.slice(3,5),16),parseInt(themeB.slice(5,7),16)].join(",");
  const cv=document.createElement("canvas");cv.className="background-canvas";cv.width=Math.round(w*Q);cv.height=Math.round(h*Q);const ctx=cv.getContext("2d");
  let rnd,stars,columns,lines,frame=-1,t=0;
  function init(){rnd=mulberry(effect*7919);frame=0;t=0;ctx.setTransform(Q,0,0,Q,0,0);ctx.clearRect(0,0,w,h);
    if(effect===12)stars=Array.from({length:250},()=>({x:(rnd()-.5)*w*2,y:(rnd()-.5)*h*2,z:rnd()*w}));
    if(effect===13){const fs=14;columns=Array.from({length:Math.floor(w/fs)},(_,i)=>({x:i*fs+fs/2,y:rnd()*h-h,speed:1.5+rnd()*2.5,chars:Array.from({length:Math.floor(rnd()*12)+6},()=>rnd()>.5?"1":"0")}))}
    if(effect===14){const gap=18;lines=Array.from({length:Math.floor(w/gap)},(_,i)=>({x:i*gap+gap/2,y:rnd()*h,speed:3+rnd()*4,length:20+rnd()*40}))}}
  function step(draw){
    if(draw)ctx.clearRect(0,0,w,h);
    if(effect===11){if(!draw)return;ctx.lineWidth=2.5;ctx.lineCap="round";ctx.lineJoin="round";ctx.strokeStyle="rgba("+rgbA+",0.2)";const n=26;t=frame*.025;
      for(let i=0;i<n;i++){const yb=(i/(n-1))*h,ph=i*.3,amp=15+Math.sin(i*1.5)*8,fr=.006+Math.sin(i*.8)*.002;ctx.beginPath();for(let x=-20;x<=w+20;x+=5){const y=yb+Math.sin(x*fr+t+ph)*amp+Math.sin(x*.015-t*1.2+i*.5)*12;x===-20?ctx.moveTo(x,y):ctx.lineTo(x,y)}ctx.stroke()}
      ctx.globalCompositeOperation="source-atop";const s1=(t*60)%(w*2)-w,g1=ctx.createLinearGradient(s1,0,s1+w,0);g1.addColorStop(0,"rgba("+rgbB+",0)");g1.addColorStop(.5,"rgba("+rgbB+",0.85)");g1.addColorStop(1,"rgba("+rgbB+",0)");ctx.fillStyle=g1;ctx.fillRect(0,0,w,h);
      const s2=(-t*35)%(w*2),g2=ctx.createLinearGradient(s2,0,s2+w,0);g2.addColorStop(0,"rgba("+rgbA+",0)");g2.addColorStop(.5,"rgba("+rgbA+",0.9)");g2.addColorStop(1,"rgba("+rgbA+",0)");ctx.fillStyle=g2;ctx.fillRect(0,0,w,h);ctx.globalCompositeOperation="source-over"}
    else if(effect===12){
      stars.forEach(s=>{if(draw){const x=w/2+(s.x/s.z)*100,y=h/2+(s.y/s.z)*100,px=w/2+(s.x/(s.z+6))*100,py=h/2+(s.y/(s.z+6))*100;if(x>0&&x<w&&y>0&&y<h){ctx.beginPath();ctx.moveTo(px,py);ctx.lineTo(x,y);const a=Math.max(0,1-s.z/w);ctx.strokeStyle="rgba("+rgbA+","+a+")";ctx.lineWidth=a*2.5;ctx.stroke()}}
        s.z-=4;if(s.z<2){s.z=w*1.2;s.x=(rnd()-.5)*w*2;s.y=(rnd()-.5)*h*2}})}
    else if(effect===13){if(draw){ctx.font="bold 14px monospace";ctx.textAlign="center";ctx.textBaseline="middle"}
      columns.forEach(c=>{if(draw)c.chars.forEach((ch,i)=>{const a=(1-i/c.chars.length)*.8;ctx.fillStyle=i===0?"rgba("+rgbB+","+ (a+.2)+")":"rgba("+rgbA+","+a+")";ctx.fillText(ch,c.x,c.y-i*14)});
        c.y+=c.speed;if(c.y-c.chars.length*14>h){c.y=-28;c.speed=1.5+rnd()*2.5;c.chars=Array.from({length:Math.floor(rnd()*12)+6},()=>rnd()>.5?"1":"0")}
        if(rnd()<.1){const i=Math.floor(rnd()*c.chars.length);c.chars[i]=rnd()>.5?"1":"0"}})}
    else if(effect===14){if(draw){ctx.lineWidth=1.8;ctx.lineCap="round"}
      lines.forEach(l=>{if(draw){const g=ctx.createLinearGradient(l.x,l.y,l.x,l.y-l.length);g.addColorStop(0,"rgba("+rgbA+",0.8)");g.addColorStop(1,"rgba("+rgbA+",0)");ctx.strokeStyle=g;ctx.beginPath();ctx.moveTo(l.x,l.y);ctx.lineTo(l.x,l.y-l.length);ctx.stroke()}
        l.y+=l.speed;if(l.y-l.length>h){l.y=-l.length;l.speed=3+rnd()*4;l.length=20+rnd()*40}})}
    frame++;
  }
  return{cv,seek(n){if(frame<0||n<frame)init();if(effect===11){frame=n;step(true);return}while(frame<n){step(effect===12?n-frame<=40:n-frame<=1)}}};
}
function makeBg(index,WR,HR,Q,A){
  const stage=document.createElement("div");stage.className="background-stage s"+(index+1);stage.style.cssText="width:"+WR+"px;height:"+HR+"px;aspect-ratio:auto";
   const a=ACTIVE_THEME_PALETTE[0]||"#5577ee",b=ACTIVE_THEME_PALETTE[1]||a;
   const bgStyle=document.createElement("style");bgStyle.textContent=".background-stage{--bg-accent:"+a+";--bg-accent-2:"+b+";background:linear-gradient(145deg,"+a+","+b+")!important}.background-stage:before{background:radial-gradient(ellipse at center,transparent 35%,rgba(0,0,0,.32) 100%)!important}.background-stage:after{opacity:.08!important}.background-stage .layer,.background-stage .matrix{--accent:"+a+";--accent-2:"+b+"}";stage.appendChild(bgStyle);
  if(index<6||index===9){const l=document.createElement("div");l.className="layer";stage.appendChild(l)}
  if(index===3){const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");svg.setAttribute("viewBox","0 0 400 500");svg.setAttribute("preserveAspectRatio","xMidYMid meet");
    svg.innerHTML='<g fill="none" stroke="rgba("+rgbA+",.5)" stroke-width="1.8" stroke-linecap="round">'+[0,1,2].map(n=>'<circle cx="200" cy="250" r="15"><animate attributeName="r" values="15;240" dur="3.5s" '+(n?'begin="'+(n*1.166)+'s" ':'')+'repeatCount="indefinite"/><animate attributeName="opacity" values="0;0.9;0.9;0" keyTimes="0;0.18;0.72;1" dur="3.5s" '+(n?'begin="'+(n*1.166)+'s" ':'')+'repeatCount="indefinite"/><animate attributeName="stroke-width" values="2.2;1.2" dur="3.5s" '+(n?'begin="'+(n*1.166)+'s" ':'')+'repeatCount="indefinite"/></circle>').join("")+"</g>";
    stage.querySelector(".layer").appendChild(svg)}
  if(index>=6&&index<=8){const m=document.createElement("div");m.className="matrix";const cols=index===7?16:14,rows=Math.round(cols*HR/WR);
    m.style.gridTemplateRows="repeat("+rows+",1fr)";
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const c=document.createElement("div");c.className="cell";
      if(index===6)c.style.animationDelay=((Math.sin(x*.55+y*.35)+Math.cos(x*.30-y*.60))*.5*1.5-1.5)+"s";
      if(index===7)c.style.animationDelay=(((Math.sin(x*.48+y*.32)+Math.cos(x*.27-y*.55)+Math.sin((x+y)*.18))/3)*1.6-1.6)+"s";
      if(index===8){const cx=(cols-1)/2,cy=(rows-1)/2,maxD=Math.hypot(cx,cy)||1,d=Math.hypot(x-cx,y-cy)/maxD;c.style.animationDelay=(-(1-d)*1.25)+"s"}
      m.appendChild(c)}stage.appendChild(m)}
  let cb=null;if(index>=10){cb=canvasBg(index+1,WR,HR,Q);stage.appendChild(cb.cv)}
  return{html:stage.outerHTML,node:stage,css:A.bgCss,canvas:cb};
}

// ---------- узлы сцены ----------
let ACTIVE_THEME_FILTER="";
let ACTIVE_THEME_PALETTE=["#5577ee"];
let ACTIVE_THEME_ROLES={};
let ACTIVE_THEME_INFO_PALETTE=["#5577ee"];
let ACTIVE_THEME_ICON_PALETTE=["#5577ee"];
const cvStagePalette=(role,fallback)=>{const v=ACTIVE_THEME_ROLES&&ACTIVE_THEME_ROLES[role];return Array.isArray(v)&&v.length?v:fallback};
const SHEETS=new Map();
function sheet(css){let h=SHEETS.get(css);if(h===undefined){try{h=new CSSStyleSheet();h.replaceSync(css)}catch(_){h=null}SHEETS.set(css,h)}return h}
function makeItem(css,node,recolor=true,paletteOverride=null){
  const host=document.createElement("div");host.className="cv-item";host.style.cssText="position:absolute;left:0;top:0;transform-origin:0 0;will-change:transform";
  let colorIndex=0;
  const palette=paletteOverride&&paletteOverride.length?paletteOverride:(ACTIVE_THEME_PALETTE.length?ACTIVE_THEME_PALETTE:["#5577ee"]);
  const pick=()=>palette[(colorIndex++)%palette.length];
  const recolorValue=value=>String(value||"").replace(/#[0-9a-f]{3,8}\b|rgba?\([^)]*\)/gi,token=>{
    let r,g,b,a=null;
    if(token[0]==="#"){let h=token.slice(1);if(h.length===3||h.length===4)h=h.split("").map(x=>x+x).join("");r=parseInt(h.slice(0,2),16);g=parseInt(h.slice(2,4),16);b=parseInt(h.slice(4,6),16);if(h.length===8)a=parseInt(h.slice(6,8),16)/255;}
    else{const v=token.match(/[\d.]+/g)||[];r=+v[0];g=+v[1];b=+v[2];if(v.length>3)a=+v[3];}
    if(!Number.isFinite(r)||!Number.isFinite(g)||!Number.isFinite(b)||Math.max(r,g,b)-Math.min(r,g,b)<22)return token;
    const c=pick(),rr=parseInt(c.slice(1,3),16),gg=parseInt(c.slice(3,5),16),bb=parseInt(c.slice(5,7),16);
    if(token.startsWith("#"))return a===null?c:("rgba("+rr+","+gg+","+bb+","+a+")");
    return "rgba("+rr+","+gg+","+bb+","+(a===null?1:a)+")";
  });
  css=String(css||"");
  if(recolor){
    css=recolorValue(css);
    const all=[node,...(node.querySelectorAll?[...node.querySelectorAll("*")]:[])];
    all.forEach(el=>{
      for(const attr of ["fill","stroke","color","stop-color","style"]){const v=el.getAttribute&&el.getAttribute(attr);if(v)el.setAttribute(attr,recolorValue(v));}
    });
  }
  const sr=host.attachShadow({mode:"open"}),sh=sheet(css+"\n:host{display:block;contain:layout style}");
  if(sh&&"adoptedStyleSheets" in sr){sr.adoptedStyleSheets=[sh];sr.append(node)}else{const st=document.createElement("style");st.textContent=css+"\n:host{display:block}";sr.append(st,node)}
  return{host,sr,css,node,box:{x:0,y:0,s:1},meta:null,refresh:true};
}
function place(it,x,y,s,z){it.box={x,y,s};it.host.style.transform="translate("+x+"px,"+y+"px) scale("+s+")";it.host.style.zIndex=z}
const POP="@keyframes cvpop{from{opacity:0;transform:scale(.4)}to{opacity:1;transform:scale(1)}}";
const UNIQ="width:auto;height:auto;min-width:0;min-height:0;overflow:visible;border:0;background:transparent;box-shadow:none;padding:0;display:flex;align-items:center;justify-content:center";
function makeSub(words,spec,A,accSet){
  const demo=document.createElement("div");demo.className="subtitle-demo anim-"+(Number(spec&&spec.preset)||1);
  const subAccent=cvStagePalette("subtitles",ACTIVE_THEME_PALETTE)[0]||"#5577ee";
  demo.style.cssText="width:max-content;height:auto;overflow:visible;padding:0;display:flex;gap:.28em;align-items:center;justify-content:center;font-family:Montserrat,sans-serif;font-size:64px;font-weight:900;line-height:1.15;white-space:nowrap";
  const acc=[];
  words.forEach((w,i)=>{const up=w.toLocaleUpperCase("ru-RU"),k=strip(w).toLowerCase(),isA=accSet.size?accSet.has(k):(/\d/.test(w)||(strip(w).length>=2&&strip(w)===strip(w).toUpperCase()&&/[A-ZА-ЯЁ]/.test(strip(w))));
    const sp=document.createElement("span");sp.className="subtitle-word";sp.textContent=up;
    sp.style.cssText="font-family:Montserrat,sans-serif;font-weight:900;white-space:nowrap;color:"+(isA?subAccent:"#fff")+";text-shadow:0 2px 5px rgba(0,0,0,.72)";
    demo.appendChild(sp);
    if(isA)acc.push(sp);
    if(i>0)sp.style.animationDelay=(i*.08)+"s";
  });
  const it=makeItem("",demo);it.acc=acc;it.local=true;return it;
}
function makeInfo(tpl,A,plan){
  const stage=document.createElement("div");stage.className="stage";stage.style.cssText="width:360px;height:225px;aspect-ratio:16/10;display:grid;place-items:center;overflow:visible;background:transparent;--e:cubic-bezier(.22,1.35,.36,1)";stage.innerHTML=tpl.html;
  const slots=extractSlots(tpl.name,tpl.html);applySlots(stage,slots,plan.vals||autoVals(tpl.name,slots,plan));
  const it=makeItem(A.info.css,stage);it.local=true;it.dyn=true;return it;
}
function makeUi(idx,A,plan){const w=document.createElement("div");w.className="grid";w.style.cssText="display:block;width:250px;perspective:1500px";w.innerHTML=A.ui.html[idx];
  if(plan&&plan.vals)applySlots(w,extractSlots(A.ui.names[idx],A.ui.html[idx]),plan.vals);const it=makeItem(A.ui.css,w);it.local=true;return it}
function makeIcon(name,redraw){
  const d=document.createElement("div");d.className="ic";
  const it=makeItem(".ic{width:230px;height:230px;display:grid;place-items:center}.ic svg{width:200px;height:200px;overflow:visible}",d,true,ACTIVE_THEME_ICON_PALETTE);it.local=true;
  const put=()=>{const t=IMG["s:"+name];if(t&&!d.firstChild){d.innerHTML=t;
    const recolorSvg=el=>{const palette=ACTIVE_THEME_ICON_PALETTE.length?ACTIVE_THEME_ICON_PALETTE:["#5577ee"];let n=0;
      const paint=v=>String(v||"").replace(/#[0-9a-f]{3,8}\\b|rgba?\\([^)]*\\)/gi,token=>{
        let r,g,b;if(token[0]==="#"){let h=token.slice(1);if(h.length===3||h.length===4)h=h.split("").map(x=>x+x).join("");r=parseInt(h.slice(0,2),16);g=parseInt(h.slice(2,4),16);b=parseInt(h.slice(4,6),16);}
        else{const a=token.match(/[\\d.]+/g)||[];r=+a[0];g=+a[1];b=+a[2];}
        if(!Number.isFinite(r)||!Number.isFinite(g)||!Number.isFinite(b)||Math.max(r,g,b)-Math.min(r,g,b)<22)return token;
        const c=palette[n++%palette.length];return token.startsWith("#")?c:c.replace("#","rgba(").replace(/^rgba\\((.{2})(.{2})(.{2})\\)$/,(m,a,b,c)=>"rgba("+parseInt(a,16)+","+parseInt(b,16)+","+parseInt(c,16)+",1)");
      });
      [el,...el.querySelectorAll("*")].forEach(node=>["fill","stroke","color","stop-color","style"].forEach(attr=>{const v=node.getAttribute(attr);if(v)node.setAttribute(attr,paint(v));}));
    };
    const svg=d.querySelector("svg");if(svg)recolorSvg(svg);it.refresh=true;}};
  const t0=iconSvg(name,()=>{put();redraw&&redraw()});if(t0)put();
  return it;
}
function logoTile(name,size,redraw){
  const t=document.createElement("div");t.className="lg";t.style.cssText="width:"+size+"px;height:"+size+"px";const img=document.createElement("img");img.alt="";
  const stub=()=>{img.remove();t.innerHTML='<div class="dot">'+esc(name.charAt(0).toUpperCase())+'</div><div class="nm">'+esc(name)+'</div>'};
  const apply=()=>{const u=IMG["b:"+name.toLowerCase()];if(u)img.src=u;else if(u===false)stub()};
  const u0=logoUrl(name,()=>{apply();redraw&&redraw()});t.appendChild(img);if(u0)img.src=u0;else if(u0===false)stub();return t;
}
const LOGO_CSS=".row{display:flex;gap:26px;align-items:center;justify-content:center}.lg{border-radius:22%;background:transparent;box-shadow:none;display:flex;flex-direction:column;align-items:center;justify-content:center;animation:cvpop .6s cubic-bezier(.34,1.56,.64,1) both}.lg img{width:88%;height:88%;object-fit:contain;border-radius:14%}.dot{width:42%;aspect-ratio:1;border-radius:50%;background:#e0e7ff;color:#2563eb;font:900 40px/1 Montserrat,sans-serif;display:grid;place-items:center}.nm{margin-top:8px;font:800 15px/1.1 Montserrat,sans-serif;color:#64748b;max-width:86%;text-align:center}"+POP;
function makeLogos(brands,size,redraw){const r=document.createElement("div");r.className="row";brands.forEach((b,i)=>{const t=logoTile(b.name,size,redraw);t.style.animationDelay=(i*.12)+"s";r.appendChild(t)});const it=makeItem(LOGO_CSS,r);it.local=true;return it}

// ---------- детерминированные «JS»-части шаблонов (копия логики библиотеки) ----------
function applyDyn(it,lt){
  const root=it.sr;if(!it._n){it._n=[...root.querySelectorAll(".n")];it._ty=[...root.querySelectorAll(".ty")]}
  it._n.forEach(e=>{const d=e.dataset;if(d.to===undefined)return;const f=+(d.from||0),t=+d.to,dec=+(d.dec||0),dur=Math.max(1,+(d.dur||1500)),p=Math.min(1,Math.max(0,lt*1000/dur)),k=d.lin?p:1-Math.pow(1-p,4),v=f+(t-f)*k,txt=d.pad?String(Math.round(v)).padStart(2,"0"):(d.pre||"")+v.toLocaleString("ru",{minimumFractionDigits:dec,maximumFractionDigits:dec})+(d.suf||"");if(e.textContent!==txt)e.textContent=txt});
  it._ty.forEach(e=>{const t=e.dataset.t||"",dl=+(e.dataset.delay||600),sp=+(e.dataset.sp||45),n=Math.max(0,Math.min(t.length,Math.floor((lt*1000-dl)/sp))),txt=t.slice(0,n);e.classList.toggle("on",lt*1000>=dl);e.classList.toggle("done",n>=t.length);if(e.textContent!==txt)e.textContent=txt});
}
function liveAnims(it){try{const a=it.host.getAnimations({subtree:true});if(a.length||!it.sr.querySelectorAll)return a}catch(_){}const out=[];it.sr.querySelectorAll("*").forEach(e=>{try{out.push(...e.getAnimations())}catch(_){}});return out}

// ---------- сцена ----------
async function mount(view,project,audio,playBtn,exportBtn,status){
  const accent=(project.theme&&project.theme.accent)||localStorage.getItem("clipvi-video-accent")||"#5577ee";
  ACTIVE_THEME_ROLES=(project.theme&&project.theme.roles)||(()=>{try{return JSON.parse(localStorage.getItem("clipvi-theme-roles")||"{}")}catch(_){return {}}})();
  ACTIVE_THEME_PALETTE=(ACTIVE_THEME_ROLES.background&&ACTIVE_THEME_ROLES.background.length?ACTIVE_THEME_ROLES.background:(project.theme&&project.theme.palette&&project.theme.palette.length?project.theme.palette:JSON.parse(localStorage.getItem("clipvi-video-palette")||"[]"))).slice(0,6);if(!ACTIVE_THEME_PALETTE.length)ACTIVE_THEME_PALETTE=[accent];
  ACTIVE_THEME_INFO_PALETTE=cvStagePalette("infographic",ACTIVE_THEME_PALETTE);
  ACTIVE_THEME_ICON_PALETTE=cvStagePalette("icons",ACTIVE_THEME_PALETTE);
  const rgb=accent.match(/[0-9a-f]{2}/gi)||["55","77","ee"],[rr,gg,bb]=rgb.map(v=>parseInt(v,16)/255),mx=Math.max(rr,gg,bb),mn=Math.min(rr,gg,bb),delta=mx-mn;let hue=0;if(delta){if(mx===rr)hue=((gg-bb)/delta)%6;else if(mx===gg)hue=(bb-rr)/delta+2;else hue=(rr-gg)/delta+4;hue=(hue*60+360)%360}ACTIVE_THEME_FILTER="";
  const fmt=project.format,[W,H]=fmt==="horizontal"?[1920,1080]:fmt==="square"?[1080,1080]:[1080,1920],S=Math.min(W,H)/REF,WR=W/S,HR=H/S;
  let ctrl=null;view._clipviPaint=(t,p)=>{ctrl&&ctrl.setTime(t,p)};
  view.style.cssText="position:relative;overflow:hidden;background:#080b12;margin:auto;aspect-ratio:"+W+"/"+H+";width:min(100%,calc(min(72vh,820px)*"+W+"/"+H+"))";
  const world=document.createElement("div");world.className="cv-world";world.style.cssText="pointer-events:none;position:absolute;left:0;top:0;transform-origin:0 0;width:"+WR+"px;height:"+HR+"px;overflow:hidden";view.appendChild(world);
  const mediaCanvas=document.createElement("canvas");mediaCanvas.width=W;mediaCanvas.height=H;mediaCanvas.style.cssText="position:absolute;inset:0;width:"+WR+"px;height:"+HR+"px;pointer-events:none;z-index:3";world.appendChild(mediaCanvas);const mediaCtx=mediaCanvas.getContext("2d"),mediaRuntime=(project.userMedia||[]).map(m=>{const url=URL.createObjectURL(m.blob),el=m.type&&m.type.startsWith("video/")?document.createElement("video"):new Image(),item={...m,url,el,ready:false,error:null};const ready=()=>{if(item.ready)return;item.ready=true;ctrl&&ctrl.refresh()};const failed=()=>{item.error=true;console.warn("ClipVi: не удалось загрузить пользовательский файл",m.name||m.id)};el.addEventListener(el.tagName==="VIDEO"?"loadeddata":"load",ready,{once:true});el.addEventListener("error",failed,{once:true});if(el.tagName==="VIDEO"){el.muted=true;el.loop=true;el.playsInline=true;el.preload="auto";el.src=url;el.load();el.play().catch(()=>{})}else{el.decoding="async";el.src=url;if(el.complete&&el.naturalWidth>0)ready()}return item});function paintUserMedia(t,k){
    mediaCtx.clearRect(0,0,W,H);
    const active=mediaRuntime.find(m=>m.ready&&!m.error&&m.segmentIndex===k);
    if(!active)return;
    const el=active.el,localProgress=cl((t-(ctrl?.segs?.[k]?.a||0))/Math.max(.01,(ctrl?.segs?.[k]?.b||t+1)-(ctrl?.segs?.[k]?.a||0)),0,1);
    if(el.tagName==="VIDEO"&&el.readyState>=2){
      const target=localProgress*Math.max(0,(el.duration||0)-.05);
      if(Math.abs(el.currentTime-target)>.2)try{el.currentTime=target}catch(_){}
    }
    const iw=el.videoWidth||el.naturalWidth,ih=el.videoHeight||el.naturalHeight;
    if(!iw||!ih)return;
    // Пользовательские фото и видео всегда занимают отдельную центральную зону.
    // Режим background намеренно не растягивает фото на весь кадр: это перекрывало бы текст.
    let x,y,bw,bh;
    if(vertical){bw=W*.84;bh=H*(square?.48:.39);x=(W-bw)/2;y=H*(square?.26:.30)}
    else{bw=W*.42;bh=H*.76;x=W*.29;y=H*.12}
    const sc=Math.min(bw/iw,bh/ih),w=iw*sc,h=ih*sc,dx=x+(bw-w)/2,dy=y+(bh-h)/2;
    mediaCtx.save();mediaCtx.shadowColor="rgba(0,0,0,.24)";mediaCtx.shadowBlur=Math.min(W,H)*.018;
    mediaCtx.beginPath();mediaCtx.roundRect(dx,dy,w,h,Math.min(30,w*.045,h*.045));mediaCtx.clip();
    mediaCtx.drawImage(el,dx,dy,w,h);mediaCtx.restore();
  }

  const fit=()=>{world.style.transform="scale("+(view.clientWidth/WR)+")"};fit();if(window.ResizeObserver)new ResizeObserver(fit).observe(view);
  const A=await loadAssets();try{await Promise.race([Promise.all([500,600,700,800,900].map(w=>document.fonts.load(w+' 40px Montserrat','Аб Ab 12'))),sleep(2500)])}catch(_){}
  const redraw=()=>ctrl&&ctrl.refresh();
  let segs=timeline(project,audio.duration>0&&isFinite(audio.duration)?audio.duration:project.seconds||20,null),sp=null;
  const topic=project.script.title||project.title||"",used=new Set(),plans=project.script.segments.map((s,i)=>planEl(s,i,used,A,topic));
  const mediaWords=s=>String(s||"").toLocaleLowerCase("ru-RU").match(/[\\p{L}\\p{N}]{3,}/gu)||[];
  const mediaLoad=project.script.segments.map(()=>0);
  mediaRuntime.forEach((m,mi)=>{
    const keys=mediaWords(m.caption);let best=-1,score=0;
    project.script.segments.forEach((seg,i)=>{
      const ws=mediaWords(seg.text),n=keys.filter(k=>ws.some(w=>w.includes(k)||k.includes(w))).length;
      if(n>score){score=n;best=i}
    });
    if(best<0)best=mi%project.script.segments.length;
    const minLoad=Math.min(...mediaLoad);
    if(score===0||mediaLoad[best]>minLoad)best=mediaLoad.indexOf(minLoad);
    m.segmentIndex=best;mediaLoad[best]++;
  });
  plans.forEach(p=>p.brands.forEach(b=>logoUrl(b.name,redraw)));
  const rnd=mulberry(project.title.length*131+7),order=[1,2,3,4,5,6,7,8].map(x=>({x,r:rnd()})).sort((a,b)=>a.r-b.r).map(o=>o.x);
  const base=Math.max(0,["Сетка вниз","Лучи из центра","Точки вниз","Пульс из центра","Диагональные полосы","Плавный градиент","Матрица-лава","Точечная лава","Волновая матрица","Аврора-поток","Волновой перелив","Гиперпрыжок","Бинарный дождь","Линейный дождь"].indexOf((project.libraryPlan||{}).background));
  const accSets=project.script.segments.map(s=>new Set((s.accents||[]).map(a=>strip(a).toLowerCase()).filter(Boolean)));
  const bgOf=k=>(base+k*5)%14,vertical=W<=H*1.2,square=W===H;
  let Q=Math.min(S,1.5),built=0;const mounted=new Map();
  function zones(k){const top=k%2===0;
    if(mediaRuntime.some(m=>m.segmentIndex===k)){
      if(!vertical)return{el:{x:.025*WR,y:.08*HR,w:.22*WR,h:.84*HR},sub:{cx:.86*WR,cy:.5*HR,mw:.25*WR}};
      return{el:{x:.05*WR,y:.035*HR,w:.90*WR,h:(square?.19:.22)*HR},sub:{cx:.5*WR,cy:(square?.89:.89)*HR,mw:.90*WR}};
    }
    if(!vertical){const L=top;return{el:{x:(L?.04:.52)*WR,y:.14*HR,w:.44*WR,h:.72*HR},sub:{cx:(L?.74:.26)*WR,cy:.5*HR,mw:.44*WR}}}
    const eh=square?.46:.39,ey=top?(square?.03:.06):(square?.51:.55);return{el:{x:.04*WR,y:ey*HR,w:.92*WR,h:eh*HR},sub:{cx:.5*WR,cy:(top?(square?.76:.77):(square?.24:.23))*HR,mw:.92*WR}}}
  const zonesOf=k=>{const r=zones(k);if(plans[k]&&plans[k].key==="none")r.sub={cx:.5*WR,cy:.5*HR,mw:(vertical?.92:.8)*WR};return r};
  function buildEl(k){const p=plans[k],key=p.key;let it;
    if(key==="none"||key==="logo")return null;
    if(key[0]==="u")it=makeUi(+key.slice(1)-1,A,p);
    else if(key.slice(0,2)==="i:"&&A.info){const tpl=A.info.templates.find(t=>t.name===key.slice(2));it=tpl?makeInfo(tpl,A,p):makeIcon(p.icon,redraw)}
    else it=makeIcon(p.icon,redraw);
    return it}
  function fitIn(it,z,cap){const w=it.node.offsetWidth||it.host.offsetWidth||250,h=it.node.offsetHeight||it.host.offsetHeight||250,s=Math.min(z.w/w,z.h/h,cap||1.2);place(it,z.x+(z.w-w*s)/2,z.y+(z.h-h*s)/2,s,3)}
  function ensure(key,factory,t0){let it=mounted.get(key);if(!it){built++;it=factory();it.t0=t0;it.key=key;it.host.style.visibility="hidden";world.appendChild(it.host);mounted.set(key,it)}return it}
  const useBg=i=>ensure("bg:"+i,()=>{const b=makeBg(i,WR,HR,Q,A),x=makeItem(b.css,b.node);x.bg=b;return x},0);
  const useEl=k=>{if(plans[k].key==="none"||plans[k].key==="logo")return null;const it=ensure("el:"+k,()=>buildEl(k),segs[k].a);if(!it.placed){fitIn(it,zones(k).el);it.placed=true}return it};
  function useSub(k,ci){const ch=segs[k].ch[ci],g=segs.slice(0,k).reduce((a,x)=>a+x.ch.length,0)+ci;
    const it=ensure("sub:"+k+":"+ci,()=>makeSub(ch.words,{preset:order[g%8],accent:((k*3+g)%11)+1},A,accSets[k]),ch.a);
    if(!it.placed){const z=zonesOf(k).sub,w=it.node.offsetWidth||200,h=it.node.offsetHeight||70,sc=Math.min(1,z.mw/w);place(it,z.cx-w*sc/2,z.cy-h*sc/2,sc,5);it.placed=true;if(it.acc&&it.acc.length){void it.host.offsetWidth;it.acc.forEach(a=>a.classList.add("active"));it.refresh=true}}
    return it}
  function pickRef(it){let r=null;for(const a of it.anims){if(a.playState!=="running")continue;if(!r)r=a;try{if(a.effect.getComputedTiming().endTime===Infinity){r=a;break}}catch(_){}}return r}
  function setAll(it,lt,play){for(const a of it.anims){try{if(play){a.currentTime=lt*1000;if(a.playState!=="running")a.play()}else{if(a.playState!=="paused")a.pause();a.currentTime=lt*1000}}catch(_){}}}
  function driveSmil(it,lt,playing,pre){
  if(!it.svgs)it.svgs=[...it.sr.querySelectorAll("svg")].filter(v=>v.pauseAnimations&&v.querySelector("animate,animateTransform,animateMotion,set"));
  for(const v of it.svgs){try{
    if(playing&&!pre){if(!it.smilRun||Math.abs(v.getCurrentTime()-lt)>.25){v.setCurrentTime(lt);v.unpauseAnimations()}}
    else{v.pauseAnimations();if(it.smilLt!==lt)v.setCurrentTime(lt)}}catch(_){}}
  it.smilRun=playing&&!pre;it.smilLt=lt;
}
function drive(it,lt,playing){
    it.lt=lt;const lt0=Math.max(0,lt);
    if(it.refresh||(it.dyn&&(it.tick=(it.tick||0)+1)%20===0)){it.anims=liveAnims(it);it.svgs=null;it.refresh=false}
    if(playing){
      let need=!it.running;
      if(!need&&it.ref&&it.ref.playState==="running"&&Math.abs((it.ref.currentTime||0)/1000-lt)>.2)need=true;
      if(need){setAll(it,lt,true);it.running=true;it.ref=pickRef(it)}
      else if(!it.ref||it.ref.playState!=="running"){if((it.rc=(it.rc||0)+1)%30===0)it.ref=pickRef(it)}
    }else if(it.running||it.lastLt!==lt){setAll(it,lt,false);it.running=false}
    driveSmil(it,lt0,playing,!!it.pre);it.lastLt=lt;
    if(it.dyn)applyDyn(it,lt0);
    if(it.bg&&it.bg.canvas)it.bg.canvas.seek(Math.round(lt0*60));
  }
  function setTime(t,playing){
    t=Math.max(0,t);built=0;let k=segs.findIndex(s=>t>=s.a&&t<s.b);if(k<0)k=t<segs[0].a?0:segs.length-1;const s=segs[k],z=zonesOf(k),want=new Set();
    let ci=s.ch.findIndex(c=>t>=c.a&&t<c.b);if(ci<0)ci=t<s.a?0:s.ch.length-1;
    const fade=k>0&&t-s.a<.3,mark=(key,it,pre)=>{want.add(key);it.pre=!!pre;it.host.style.visibility="visible";if(pre){it.host.style.opacity="0.01";it.dim=true}else if(it.dim){it.host.style.opacity="1";it.dim=false}return it};
    if(fade){const i=bgOf(k-1);mark("bg:"+i,useBg(i)).host.style.zIndex=1}
    const bgi=mark("bg:"+bgOf(k),useBg(bgOf(k)));bgi.host.style.zIndex=2;bgi.host.style.opacity=fade?String(cl((t-s.a)/.3)):"1";
    const P=plans[k],hasPhoto=mediaRuntime.some(m=>m.segmentIndex===k),hasLogo=!hasPhoto&&P.brands.length>0,ei=hasPhoto||hasLogo?null:useEl(k),lastSeg=k===segs.length-1,exitF=lastSeg?1:cl((s.b-t)/.25);
    let logoT=null;if(hasLogo){const wc=s.ch.find(c=>P.brands[0].at<c.o+c.words.length)||s.ch[0];logoT=wc.a}
    const logoOn=logoT!==null&&t>=logoT;
    if(ei){mark("el:"+k,ei);ei.host.style.opacity=String(exitF*(logoOn?1-cl((t-logoT)/.25):1))}
    mark("sub:"+k+":"+ci,useSub(k,ci));
    if(logoOn){const lk="lg:"+k,n=Math.min(3,P.brands.length),lz=z.el,base=Math.min(280,lz.h*(vertical&&!square?.48:.62),lz.w*.82),li=ensure(lk,()=>makeLogos(P.brands.slice(0,3),Math.round(n===1?base:n===2?base*.9:base*.78),redraw),logoT);
      if(!li.placed){const w=li.node.offsetWidth||base,h=li.node.offsetHeight||base;place(li,lz.x+(lz.w-w)/2,lz.y+(lz.h-h)/2,Math.min(1,lz.w*.9/w,lz.h*.9/h),4);li.placed=true}
      mark(lk,li);li.host.style.opacity=String(exitF)}
    // предсборка следующих узлов: разбор стилей и раскладка происходят заранее, а не в нужный кадр
    // предсборка следующих узлов по одному за кадр: тяжёлый разбор не складывается в один кадр
    const nx=ci+1<s.ch.length?[k,ci+1]:(k+1<segs.length?[k+1,0]:null);
    const keep=(key,fn)=>{if(want.has(key))return;if(mounted.has(key)||built===0){const x=fn();if(x)mark(key,x,true)}};
    if(nx)keep("sub:"+nx[0]+":"+nx[1],()=>useSub(nx[0],nx[1]));
    if(k+1<segs.length){const rest=s.b-t;
      if(rest<3.2)keep("el:"+(k+1),()=>useEl(k+1));
      if(rest<2.4){const ni=bgOf(k+1);keep("bg:"+ni,()=>{const x=useBg(ni);x.host.style.zIndex=2;return x})}}
    for(const [key,it] of [...mounted]){if(!want.has(key)){it.host.remove();mounted.delete(key)}}
    for(const it of mounted.values())drive(it,it.pre?(it.local?t-it.t0:t):(it.local?Math.max(0,t-it.t0):t),!!playing);
    paintUserMedia(t,k);
    ctrl.cur={t,k,ci,items:[...mounted.values()].filter(i=>!i.pre)};
  }
  ctrl={setTime,debugSvgs(t){setTime(t);return ctrl.cur.items.map(it=>{it.fonts=!it.bg;return [it.key,snap(it,ctrl,'')]})},async renderFrame(t){setTime(t);const c=document.createElement('canvas');c.width=W;c.height=H;await renderFrame(ctrl,await fontCss(),c.getContext('2d'));return c},refresh(){setTime(audio.currentTime||0,!audio.paused&&!audio.ended)},W,H,S,WR,HR,world,A,mounted,mediaCanvas,
    get segs(){return segs},setQ(q){Q=q;mounted.forEach(it=>it.host.remove());mounted.clear()},getQ:()=>Q,cur:null};
  const rebuild=()=>{const d=audio.duration;if(isFinite(d)&&d>0){segs=timeline(project,d,sp);ctrl.refresh()}};
  audio.addEventListener("loadedmetadata",rebuild);audio.addEventListener("durationchange",rebuild);
  if(project.hasVoice!==false){(async()=>{try{const ab=await project.audioBlob.arrayBuffer(),buf=await new (window.OfflineAudioContext||window.webkitOfflineAudioContext)(1,1,24000).decodeAudioData(ab);sp=analyse(buf);segs=timeline(project,buf.duration,sp);ctrl.refresh()}catch(e){console.warn("ClipVi: озвучка не разобрана",e)}})()}
  if(!document.getElementById("cv-play-style")){const st=document.createElement("style");st.id="cv-play-style";st.textContent=".cv-playing .glass,.cv-playing .island{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}";document.head.appendChild(st)}
  audio.addEventListener("play",()=>document.documentElement.classList.add("cv-playing"));
  ["pause","ended"].forEach(ev=>audio.addEventListener(ev,()=>document.documentElement.classList.remove("cv-playing")));
  playBtn.addEventListener("click",async()=>{if(audio.paused){try{if(audio.ended)audio.currentTime=0;await audio.play();view._clipviKick&&view._clipviKick();playBtn.textContent="Ⅱ Пауза"}catch(e){status.textContent="Не удалось воспроизвести аудио"}}else{audio.pause();playBtn.textContent="▶ Продолжить"}});
  audio.addEventListener("ended",()=>{playBtn.textContent="▶ Повторить";ctrl.setTime(0)});
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>ctrl.refresh());
  ctrl.setTime(0);
  view._clipviExport=()=>exportVideo(ctrl,project,audio,exportBtn,status);
  exportBtn.addEventListener("click",()=>view._clipviExport());
  view._ctrl=ctrl;return ctrl;
}
window.ClipViStage={mount,names:async()=>{const A=await loadAssets();return{info:A.info?A.info.templates.filter(t=>!EXCLUDE.has(t.name)).map(t=>lineOf(t.name,extractSlots(t.name,t.html))):[],ui:A.ui.names.map((n,i)=>lineOf(n,extractSlots(n,A.ui.html[i])))}}};

// ---------- экспорт: те же узлы, кадр за кадром, mp4 ----------
let FONT=null;
async function fontCss(){
  if(FONT!==null)return FONT;FONT="";
  try{const css=await (await fetch("https://fonts.googleapis.com/css2?family=Montserrat:wght@400..900&display=swap",{signal:AbortSignal.timeout(7000)})).text(),re=/\/\*\s*([a-z-]+)\s*\*\/\s*@font-face\s*\{([^}]*)\}/g;let m;
    while((m=re.exec(css))){if(!/^(cyrillic|latin)$/.test(m[1]))continue;const u=/url\(([^)]+)\)/.exec(m[2]);if(!u)continue;const d=await toDataUrl(await (await fetch(u[1])).blob());FONT+="@font-face{"+m[2].replace(u[0],"url("+d+")")+"}"}}catch(e){console.warn("ClipVi: шрифт Montserrat не встроен",e)}
  return FONT;
}
function liveEls(it){const out=[];[...it.sr.children].forEach(n=>{if(n.tagName==="STYLE")return;out.push(n);n.querySelectorAll("*").forEach(x=>out.push(x))});return out}
function animMeta(it){
  if(it.meta)return it.meta;const arr=[];
  liveEls(it).forEach((e,i)=>{for(const ps of ["","::before","::after"]){let cs;try{cs=getComputedStyle(e,ps||null)}catch(_){continue}if(cs.animationName&&cs.animationName!=="none")arr.push({i,ps,delays:cs.animationDelay.split(",").map(x=>parseFloat(x)||0)})}});
  return it.meta=arr;
}
function snap(it,ctrl,fonts){
  const lt=it.lt||0,live=liveEls(it),host=document.createElement("div");host.className="cvhost";host.style.cssText=it.host.style.cssText;
  [...it.sr.children].forEach(n=>{if(n.tagName!=="STYLE")host.appendChild(n.cloneNode(true))});
  const cl=[...host.querySelectorAll("*")];let rules="";
  live.forEach((e,i)=>{if(e.tagName==="CANVAS"){const im=document.createElement("img");im.className=e.className;im.setAttribute("style",e.getAttribute("style")||"");im.src=e.toDataURL();cl[i].replaceWith(im)}});
  animMeta(it).forEach((d,j)=>{cl[d.i].setAttribute("data-cv",j);rules+='[data-cv="'+j+'"]'+d.ps+"{animation-delay:"+d.delays.map(x=>(x-lt).toFixed(4)+"s").join(",")+"!important;animation-play-state:paused!important}"});
  let n=0;const bake=new Map();
  for(const a of it.host.getAnimations({subtree:true})){if(!a.transitionProperty)continue;const tg=a.effect.target,ps=a.effect.pseudoElement||"",i=live.indexOf(tg);if(i<0)continue;
    const key=i+ps,v=getComputedStyle(tg,ps||null).getPropertyValue(a.transitionProperty);let b=bake.get(key);if(!b){b={i,ps,id:n++,css:""};bake.set(key,b)}b.css+=a.transitionProperty+":"+v+"!important;"}
  bake.forEach(b=>{cl[b.i].setAttribute("data-cvt",b.id);rules+='[data-cvt="'+b.id+'"]'+b.ps+"{"+b.css+"transition:none!important}"});
  live.forEach((e,i)=>{ // SMIL: фиксируем состояние анимации на момент кадра прямо в атрибутах
    const anims=[...e.children].filter(c=>/^(animate|animateTransform|set)$/.test(c.localName));if(!anims.length||!cl[i])return;
    const names=new Set(anims.map(c=>c.localName==="animateTransform"?"transform":c.getAttribute("attributeName")).filter(Boolean));
    names.forEach(n=>{try{
      if(n==="transform"){const m=e.transform&&e.transform.animVal.consolidate();if(m){const x=m.matrix;cl[i].setAttribute("transform","matrix("+[x.a,x.b,x.c,x.d,x.e,x.f].join(" ")+")")}}
      else{let v=getComputedStyle(e).getPropertyValue(n);if(!v)return;if(n==="d"){const mm=/path\(["'](.*)["']\)/.exec(v);if(!mm)return;v=mm[1]}cl[i].setAttribute(n,v)}}catch(_){}});
  });
  host.querySelectorAll("animate,animateTransform,animateMotion,set").forEach(a=>a.remove());
  const html=new XMLSerializer().serializeToString(host),{W,H,WR,HR}=ctrl;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+W+'" height="'+H+'" viewBox="0 0 '+WR+" "+HR+'"><foreignObject x="0" y="0" width="'+WR+'" height="'+HR+'"><div xmlns="http://www.w3.org/1999/xhtml" style="position:relative;width:'+WR+"px;height:"+HR+'px;overflow:hidden"><style><![CDATA['+(it.fonts?(fonts||"@font-face{font-family:Montserrat;src:local(Arial),local(Helvetica),local('Segoe UI')}"):"")+it.css.replace(/:host/g,".cvhost")+rules+"]]></style>"+html+"</div></foreignObject></svg>";
}
async function raster(svg){const im=new Image();im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg);await im.decode();return im}
const stable=new WeakMap();
async function renderFrame(ctrl,fonts,g,items){
  const {W,H}=ctrl;items=items||ctrl.cur.items.slice().sort((a,b)=>(+a.host.style.zIndex)-(+b.host.style.zIndex));
  const imgs=await Promise.all(items.map(it=>{it.fonts=!it.bg;const svg=snap(it,ctrl,fonts),c=stable.get(it);if(c&&c.svg===svg)return c.img;const p=raster(svg);stable.set(it,{svg,img:p});return p}));
  g.fillStyle="#fff";g.fillRect(0,0,W,H);if(ctrl.mediaCanvas)g.drawImage(ctrl.mediaCanvas,0,0,W,H);imgs.forEach(im=>g.drawImage(im,0,0));
}
async function exportVideo(ctrl,project,audio,btn,status){
  if(!window.VideoEncoder||typeof Mp4Muxer==="undefined"){status.textContent="Экспорт mp4 не поддерживается этим браузером: нужен Chrome, Edge или Safari 16.4+";return}
  btn.disabled=true;audio.pause();const resume=audio.currentTime||0;
  try{
    const fps=30,dur=audio.duration>0&&isFinite(audio.duration)?audio.duration:project.seconds||20,N=Math.ceil(dur*fps),{W,H}=ctrl;
    status.textContent="Подготовка шрифтов…";const fonts=await fontCss();ctrl.setQ(ctrl.S);
    let vc=null;for(const c of [{codec:"avc1.640032",mux:"avc"},{codec:"vp09.00.40.08",mux:"vp9"}]){const cfg={codec:c.codec,width:W,height:H,bitrate:8e6,framerate:fps};try{if((await VideoEncoder.isConfigSupported(cfg)).supported){vc={cfg,mux:c.mux};break}}catch(_){}}
    if(!vc)throw new Error("Браузер не умеет кодировать видео");
    let abuf=null;if(project.hasVoice!==false&&window.AudioEncoder){try{abuf=await new OfflineAudioContext(1,1,48000).decodeAudioData(await project.audioBlob.arrayBuffer())}catch(_){}}
    let ac=null;if(abuf){for(const c of [{codec:"mp4a.40.2",mux:"aac"},{codec:"opus",mux:"opus"}]){const cfg={codec:c.codec,sampleRate:48000,numberOfChannels:1,bitrate:96000};try{if((await AudioEncoder.isConfigSupported(cfg)).supported){ac={cfg,mux:c.mux};break}}catch(_){}}}
    const muxer=new Mp4Muxer.Muxer({target:new Mp4Muxer.ArrayBufferTarget(),video:{codec:vc.mux,width:W,height:H,frameRate:fps},audio:ac?{codec:ac.mux,numberOfChannels:1,sampleRate:48000}:undefined,fastStart:"in-memory"});
    let fail=null;const venc=new VideoEncoder({output:(c,m)=>muxer.addVideoChunk(c,m),error:e=>{fail=e}});venc.configure(vc.cfg);
    let aenc=null;if(ac){aenc=new AudioEncoder({output:(c,m)=>muxer.addAudioChunk(c,m),error:e=>console.warn(e)});aenc.configure(ac.cfg);
      const d=abuf.getChannelData(0),step=4800;for(let o=0;o<d.length;o+=step){const part=d.slice(o,Math.min(d.length,o+step));aenc.encode(new AudioData({format:"f32-planar",sampleRate:48000,numberOfFrames:part.length,numberOfChannels:1,timestamp:Math.round(o/48000*1e6),data:part}))}}
    const canvas=document.createElement("canvas");canvas.width=W;canvas.height=H;const g=canvas.getContext("2d"),t0=performance.now();
    for(let i=0;i<N;i++){
      if(fail)throw fail;
      ctrl.setTime(i/fps);const items=ctrl.cur.items.slice().sort((a,b)=>(+a.host.style.zIndex)-(+b.host.style.zIndex));
      await renderFrame(ctrl,fonts,g,items);
      const f=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)});venc.encode(f,{keyFrame:i%60===0});f.close();
      while(venc.encodeQueueSize>6)await sleep(5);
      if(i%3===0){const el=(performance.now()-t0)/1000,eta=i?Math.round(el/i*(N-i)):0;status.textContent="Рендер кадров "+i+" / "+N+(eta?" · осталось ~"+eta+" с":"");await sleep(0)}
    }
    await venc.flush();if(aenc)await aenc.flush();if(fail)throw fail;muxer.finalize();
    const blob=new Blob([muxer.target.buffer],{type:"video/mp4"}),url=URL.createObjectURL(blob),a=document.createElement("a");
    a.href=url;a.download=(project.title.replace(/[^\p{L}\p{N}-]+/gu,"-")||"clipvi-video")+".mp4";a.click();setTimeout(()=>URL.revokeObjectURL(url),60000);
    status.textContent="Видео готово · mp4"+(ac?"":project.hasVoice===false?" (без озвучки)":" (звук не записан: браузер не умеет кодировать аудио)");window.__clipviLastExport={bytes:blob.size,codec:vc.mux,audio:ac&&ac.mux,frames:N,blob};
  }catch(e){status.textContent="Ошибка экспорта — подробности сохранены";if(typeof showError==="function")showError("Не удалось экспортировать видео",e);else console.error(e)}
  finally{btn.disabled=false;ctrl.setQ(1.5);ctrl.setTime(resume)}
}
})();
