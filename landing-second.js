(()=>{const root=document.querySelector(".how-section");if(!root)return;
const scenarios={
 ad:{name:"Рекламное видео",prompt:"Создай динамичное рекламное видео для новой кофейни. Покажи ароматный кофе, уютную атмосферу и утреннюю скидку 20%. Зацепи зрителя с первых секунд и закончи призывом зайти сегодня.",frames:[
 ["НОВАЯ КОФЕЙНЯ","Твой новый любимый кофе","Место, куда хочется возвращаться","Кофе с собой"],
 ["ВКУС В КАЖДОЙ ДЕТАЛИ","Начни утро вкусно","Свежая обжарка и авторские напитки","Свежая обжарка"],
 ["ТОЛЬКО СЕГОДНЯ","Скидка −20% на первый заказ","Предложение действует до 12:00","−20% сегодня"],
 ["ЖДЁМ ТЕБЯ","Загляни за своим кофе","Твоя кофейня рядом — заходи сегодня","Заходи сегодня"]],caption:"Рекламный ролик собран: продукт → преимущества → предложение → призыв."},
 news:{name:"Новостное видео",prompt:"Сделай короткий новостной ролик о запуске нового городского электробусного маршрута. Объясни, какие районы он соединит, кому это будет полезно и что изменится для пассажиров. Стиль — нейтральный новостной дайджест.",frames:[
 ["ГОРОДСКИЕ НОВОСТИ","Новый маршрут электробуса","В городе запускают дополнительное направление","Новый маршрут"],
 ["ЧТО ИЗМЕНИТСЯ","Свяжет три района","Больше вариантов для ежедневных поездок","Три района"],
 ["ДЛЯ ПАССАЖИРОВ","Удобнее добираться","Новый маршрут дополнит транспортную сеть","Удобнее поездки"],
 ["ГЛАВНОЕ ЗА МИНУТУ","Новый маршрут — короче путь","Следите за обновлениями расписания","Короче путь"]],caption:"Новостной ролик собран: инфоповод → детали → польза → итог."},
 edu:{name:"Образовательное видео",prompt:"Объясни простыми словами, почему металлическая деталь нагревается при обработке на станке. Покажи три причины: трение, скорость резания и охлаждение. Добавь понятные подписи и короткий вывод.",frames:[
 ["РАЗБЕРЁМСЯ ПРОСТО","Почему металл нагревается?","Три причины — коротко и понятно","Почему нагрев?"],
 ["ПРИЧИНА №1","Инструмент создаёт трение","При контакте часть энергии превращается в тепло","Сила трения"],
 ["ПРИЧИНА №2 И №3","Скорость и охлаждение","Режим обработки влияет на температуру","Скорость и СОЖ"],
 ["ЗАПОМНИ","Контролируй режим резания","Правильные параметры помогают избежать перегрева","Без перегрева"]],caption:"Обучающий ролик собран: вопрос → объяснение → причины → вывод."}
};
const $=id=>document.getElementById(id),sleep=ms=>new Promise(r=>setTimeout(r,ms));let run=0,library=null,libraryCss="";
const frame=root.querySelector(".how-infographic-source");
function readLibrary(){try{const lib=frame.contentWindow?.clipviInfographicLibrary;if(lib?.templates?.length){library=lib;libraryCss=lib.css||"";return true}}catch{}return false}
frame.addEventListener("load",()=>{readLibrary();if(library)renderCurrentScene()});
const sceneTemplates={ad:[["Уведомления","Колода уведомлений"],["Рейтинг","Звёзды","Столбцы роста"],["До / После","VS сравнение"],["Слот-цифры","Колесо услуг"]],
news:[["Дорожная карта","Шаги","Статус этапов"],["Линия тренда","Столбцы роста"],["Пункты","Чек-лист"],["Таймер","Колесо даты"]],
edu:[["Шаги","Дорожная карта"],["Столбцы роста","Горизонтальные полосы"],["VS сравнение","До / После"],["Пункты","Чек-лист"]]};
let activeKind="ad",activeScene=0;
function renderInfographic(kind,index){const target=$("how-clip-graphic");if(!target)return;target.innerHTML="";
 if(!library?.templates?.length){target.innerHTML='<div class="how-infographic-loading">Загружаем инфографику ClipVi…</div>';return}
 const names=sceneTemplates[kind][index],used=library.templates.filter(t=>names.includes(t.name));
 const selected=used[0]||library.templates[(kind==="ad"?0:kind==="news"?12:24)+index]||library.templates[index];
 if(!selected)return;
 const stageMarkup=selected.html;
 const phrase=scenarios[kind].frames[index][3];
 const isolated='<!doctype html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="./styles.css"><style>'+libraryCss+'html,body{width:100%;height:100%;margin:0!important;padding:0!important;overflow:hidden!important;background:transparent!important}.stage{width:100%!important;height:100%!important;max-height:none!important;aspect-ratio:auto!important;display:grid;place-items:center;overflow:visible!important;background:transparent!important;box-shadow:none!important}.c{width:auto!important;max-width:100%!important;max-height:100%!important;box-sizing:border-box!important;transform:scale(.88);transform-origin:center!important}</style></head><body><div class="stage">'+stageMarkup+'</div></body></html>';
 const previewFrame=document.createElement("iframe");previewFrame.className="how-infographic-frame";previewFrame.title="Инфографика сцены ClipVi";previewFrame.setAttribute("sandbox","allow-scripts allow-same-origin");previewFrame.srcdoc=isolated;target.appendChild(previewFrame);
 previewFrame.addEventListener("load",()=>{try{const doc=previewFrame.contentDocument;const small=doc.querySelector("small");if(small)small.textContent=phrase;const title=doc.querySelector(".c b");if(title&&title.textContent.length<24)title.textContent=scenarios[kind].frames[index][0];doc.querySelectorAll(".n").forEach(n=>{if(n.dataset.to)n.textContent=(n.dataset.pre||"")+n.dataset.to+(n.dataset.suf||"")});doc.querySelectorAll(".ty").forEach(n=>{if(n.dataset.t)n.textContent=n.dataset.t})}catch{}});
}
function renderSubtitle(kind,index){const data=scenarios[kind].frames[index],line=$("how-subtitle-line");if(!line)return;
 const words=data[1].split(/\s+/),preset=[2,3,1,5][index],accent=[2,3,4,1][index];
 const safe=s=>s.replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
 line.className="subtitle-line";line.innerHTML=words.map((word,i)=>'<article class="accent-card kw-'+accent+' active" style="height:auto;min-width:0;padding:0;border:0;background:transparent;box-shadow:none;overflow:visible"><span class="kw-text subtitle-word" style="font-size:clamp(17px,2.4vw,27px);animation-delay:'+(i*380)+'ms">'+safe(word)+'</span></article>').join("");
 const demo=line.closest(".subtitle-demo");demo.className="subtitle-demo anim-"+preset;
 $("how-preview-eyebrow").textContent="СУБТИТРЫ · "+String(index+1).padStart(2,"0");
 $("how-preview-subtitle").textContent=data[2];
}
function renderCurrentScene(){renderInfographic(activeKind,activeScene);renderSubtitle(activeKind,activeScene)}
function activate(kind){const data=scenarios[kind];if(!data)return;const token=++run;activeKind=kind;activeScene=0;
 root.querySelectorAll(".how-scenario").forEach(b=>b.classList.toggle("is-active",b.dataset.kind===kind));
 $("how-preview-name").textContent=data.name.toUpperCase();$("how-preview-stage").dataset.kind=kind;$("how-preview-stage").dataset.frame="0";$("how-preview-caption").textContent="Собираем четыре сцены выбранного формата…";
 $("how-prompt").innerHTML='<span class="how-placeholder">Здесь появится идея для видео...</span>';
 $("how-status").textContent="ФОРМИРУЕМ ЗАПРОС";$("how-count").textContent="01 / 04";$("how-build-state").textContent="ОЖИДАНИЕ";
 $("how-prompt-hint").textContent="Заполняем запрос по выбранной теме";$("how-progress-bar").style.width="0%";$("how-progress-value").textContent="0%";$("how-progress-label").textContent="Анализируем идею";
 root.querySelectorAll(".how-build-item").forEach(x=>x.classList.remove("is-working","is-done"));
 root.querySelectorAll(".how-timeline i").forEach(x=>x.classList.remove("is-active"));
 $("how-scene-label").textContent="СЦЕНА 01 · ЗАЦЕПКА";$("how-scene-number").textContent="00:07";
 (async()=>{let typed="";for(let i=0;i<data.prompt.length;i+=2){if(token!==run)return;typed=data.prompt.slice(0,i+2);$("how-prompt").textContent=typed;await sleep(16)}
 if(token!==run)return;$("how-prompt-hint").textContent="Идея превращена в подробный промпт";$("how-status").textContent="ИДЕЯ ГОТОВА · СОБИРАЕМ ВИДЕО";
 const labels=["Пишем структуру и реплики","Подбираем визуальный стиль и сцены","Добавляем субтитры и акценты","Сводим звук и готовим финал"];
 for(let i=0;i<4;i++){if(token!==run)return;activeScene=i;$("how-count").textContent=String(i+1).padStart(2,"0")+" / 04";$("how-build-state").textContent="ЭТАП "+(i+1)+" ИЗ 4";
 const item=root.querySelector('[data-build="'+i+'"]');item.classList.add("is-working");
 $("how-progress-label").textContent=labels[i];$("how-progress-bar").style.width=((i+1)*25)+"%";$("how-progress-value").textContent=((i+1)*25)+"%";
 $("how-preview-stage").dataset.frame=String(i);$("how-scene-label").textContent="СЦЕНА 0"+(i+1)+" · "+["ЗАЦЕПКА","РАЗВИТИЕ","ДЕТАЛИ","ФИНАЛ"][i];$("how-scene-number").textContent="00:"+String((i+1)*7).padStart(2,"0");
 renderCurrentScene();root.querySelectorAll(".how-timeline i").forEach((x,n)=>x.classList.toggle("is-active",n<=i));
 await sleep(7000);if(token!==run)return;item.classList.remove("is-working");item.classList.add("is-done");
 }
 $("how-status").textContent="РОЛИК СОБРАН";$("how-build-state").textContent="ГОТОВО";$("how-count").textContent="04 / 04";$("how-progress-label").textContent="Демонстрация завершена";$("how-preview-caption").textContent=data.caption;
 })();
}
root.querySelectorAll(".how-scenario").forEach(b=>b.addEventListener("click",()=>activate(b.dataset.kind)));
activate("ad");if(frame.contentDocument?.readyState==="complete")readLibrary();
})();