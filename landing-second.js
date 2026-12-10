(()=>{const root=document.querySelector(".how-section");if(!root)return;
const scenarios={
 ad:{name:"Рекламное видео",prompt:"Создай динамичное рекламное видео для новой кофейни. Покажи ароматный кофе, уютную атмосферу и утреннюю скидку 20%. Зацепи зрителя с первых секунд и закончи призывом зайти сегодня.",frames:[["НОВАЯ КОФЕЙНЯ","Твой новый <em>любимый</em> кофе","Место, куда хочется возвращаться"],["ВКУС В КАЖДОЙ ДЕТАЛИ","Начни утро <em>вкусно</em>","Свежая обжарка · Авторские напитки"],["ТОЛЬКО СЕГОДНЯ","Скидка <em>−20%</em>","На первый заказ до 12:00"],["ЖДЁМ ТЕБЯ","Загляни за <em>своим</em> кофе","Твоя кофейня рядом"]],caption:"Рекламный ролик собран: продукт → преимущества → предложение → призыв к действию."},
 news:{name:"Новостное видео",prompt:"Сделай короткий новостной ролик о запуске нового городского электробусного маршрута. Объясни, какие районы он соединит, кому это будет полезно и что изменится для пассажиров. Стиль — нейтральный новостной дайджест.",frames:[["ГОРОДСКИЕ НОВОСТИ","Новый маршрут <em>электробуса</em>","В городе запускают дополнительное направление"],["ЧТО ИЗМЕНИТСЯ","Свяжет <em>три района</em>","Больше вариантов для ежедневных поездок"],["ДЛЯ ПАССАЖИРОВ","Удобнее добираться","Новый маршрут дополнит транспортную сеть"],["ГЛАВНОЕ ЗА МИНУТУ","Новый маршрут — <em>короче путь</em>","Следите за обновлениями расписания"]],caption:"Новостной ролик собран: инфоповод → детали → польза → короткий итог."},
 edu:{name:"Образовательное видео",prompt:"Объясни простыми словами, почему металлическая деталь нагревается при обработке на станке. Покажи три причины: трение, скорость резания и охлаждение. Добавь понятные подписи и короткий вывод.",frames:[["РАЗБЕРЁМСЯ ПРОСТО","Почему металл <em>нагревается?</em>","Три причины за 30 секунд"],["ПРИЧИНА №1","Сила <em>трения</em>","Инструмент соприкасается с материалом"],["ПРИЧИНА №2 И №3","Скорость и <em>охлаждение</em>","Режим обработки влияет на температуру"],["ЗАПОМНИ","Контролируй <em>режим</em>","Правильные параметры помогают избежать перегрева"]],caption:"Обучающий ролик собран: вопрос → объяснение → примеры → вывод."}
};
const $=id=>document.getElementById(id);let run=0;
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function activate(kind){const data=scenarios[kind];if(!data)return;const token=++run;
root.querySelectorAll(".how-scenario").forEach(b=>b.classList.toggle("is-active",b.dataset.kind===kind));
$("how-preview-name").textContent=data.name.toUpperCase();$("how-preview-stage").dataset.kind=kind;$("how-preview-stage").dataset.frame="0";const infographic={ad:'<div class="how-info-ad"><span>ПЕРВЫЙ ЗАКАЗ</span><strong>−20%</strong><small>ДО 12:00</small></div>',news:'<div class="how-info-news"><div class="route-head"><span>НОВЫЙ МАРШРУТ</span><span>3 РАЙОНА</span></div><div class="route-line"><i></i><b></b><i></i><b></b><i></i></div><div class="route-foot"><span>СТАРТ</span><span>ЦЕНТР</span><span>ФИНИШ</span></div></div>',edu:'<div class="how-info-edu"><div class="edu-metric"><small>СКОРОСТЬ</small><strong>↑  RPM</strong></div><div class="edu-metric"><small>НАГРЕВ</small><strong>+ °C</strong></div><div class="edu-meter"><i></i></div></div>'};$("how-clip-graphic").innerHTML=infographic[kind];
$("how-prompt").innerHTML='<span class="how-placeholder">Здесь появится идея для видео...</span>';
$("how-status").textContent="ФОРМИРУЕМ ЗАПРОС";$("how-count").textContent="01 / 04";$("how-build-state").textContent="ОЖИДАНИЕ";
$("how-prompt-hint").textContent="Заполняем запрос по выбранной теме";$("how-progress-bar").style.width="0%";$("how-progress-value").textContent="0%";
$("how-progress-label").textContent="Анализируем идею";
root.querySelectorAll(".how-build-item").forEach(x=>x.classList.remove("is-working","is-done"));
root.querySelectorAll(".how-timeline i").forEach(x=>x.classList.remove("is-active"));
$("how-preview-title").innerHTML="Твоя идея<br>станет <em>видео</em>";$("how-preview-subtitle").textContent="ClipVi готовит сценарий";
$("how-preview-caption").textContent="Сначала формируем запрос, затем последовательно собираем ролик.";
(async()=>{
 let typed="";for(let i=0;i<data.prompt.length;i+=2){if(token!==run)return;typed=data.prompt.slice(0,i+2);$("how-prompt").textContent=typed;await sleep(22)}
 if(token!==run)return;
 $("how-prompt-hint").textContent="Идея превращена в подробный промпт";$("how-status").textContent="ИДЕЯ ГОТОВА · СОБИРАЕМ ВИДЕО";
 const labels=["Пишем структуру и реплики","Подбираем визуальный стиль и сцены","Добавляем субтитры и акценты","Сводим звук и готовим финал"];
 for(let i=0;i<4;i++){if(token!==run)return;$("how-count").textContent=String(i+1).padStart(2,"0")+" / 04";$("how-build-state").textContent="ЭТАП "+(i+1)+" ИЗ 4";
 const item=root.querySelector('[data-build="'+i+'"]');item.classList.add("is-working");
 $("how-progress-label").textContent=labels[i];$("how-progress-bar").style.width=((i+1)*25)+"%";$("how-progress-value").textContent=((i+1)*25)+"%";
 $("how-preview-stage").dataset.frame=String(i);$("how-preview-title").innerHTML=data.frames[i][0]+"<br>"+data.frames[i][1];$("how-preview-subtitle").textContent=data.frames[i][2];$("how-preview-eyebrow").textContent="СУБТИТРЫ · "+String(i+1).padStart(2,"0");$("how-visual-label").textContent="CLIPVI · СЦЕНА "+String(i+1).padStart(2,"0");$("how-visual-title").textContent=["ГЛАВНЫЙ ТЕЗИС","КЛЮЧЕВОЙ МОМЕНТ","ВИЗУАЛЬНЫЙ АКЦЕНТ","ИТОГОВЫЙ КАДР"][i];$("how-visual-note").textContent=["ПРОДУКТ И ПРЕИМУЩЕСТВА","ФАКТЫ И ПОДРОБНОСТИ","ПОЯСНЕНИЕ","ФИНАЛЬНЫЙ АКЦЕНТ"][i];$("how-scene-label").textContent="СЦЕНА 0"+(i+1)+" · "+["ЗАЦЕПКА","РАЗВИТИЕ","ДЕТАЛИ","ФИНАЛ"][i];$("how-scene-number").textContent="00:"+(String((i+1)*7).padStart(2,"0"));
 root.querySelectorAll(".how-timeline i").forEach((x,n)=>x.classList.toggle("is-active",n<=i));
 await sleep(1450);if(token!==run)return;item.classList.remove("is-working");item.classList.add("is-done");
 }
 $("how-status").textContent="РОЛИК СОБРАН";$("how-build-state").textContent="ГОТОВО";$("how-count").textContent="04 / 04";$("how-progress-label").textContent="Демонстрация завершена";$("how-preview-caption").textContent=data.caption;
 })();
}
root.querySelectorAll(".how-scenario").forEach(b=>b.addEventListener("click",()=>activate(b.dataset.kind)));
activate("ad");
})();