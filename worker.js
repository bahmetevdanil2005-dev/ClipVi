// ClipVi Cloudflare Worker: сценарии и озвучка
// Secrets: GEMINI_API_KEY (обязательно), SCRIPT_MODEL/TTS_MODEL (необязательно).
// GET /health | POST /script {prompt,tone,seconds,bgs} | POST /tts {text,voice}

const API = "https://generativelanguage.googleapis.com/v1beta/models/";
const SCRIPT_MODELS = ["gemini-3.8-flash", "gemini-3.6-flash", "gemini-3.5-flash-lite"];
const TTS_MODELS = ["gemini-3.8-flash-tts", "gemini-3.1-flash-tts-preview"];

function headers(env) {
  return {
    "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, x-app-token",
    "Content-Type": "application/json; charset=utf-8"
  };
}
function reply(data, status, env) {
  return new Response(JSON.stringify(data), { status: status || 200, headers: headers(env) });
}
function modelList(preferred, defaults) {
  return Array.from(new Set([preferred].concat(defaults).filter(Boolean)));
}
function getText(data) {
  const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
  return (parts || []).map(p => p.text || "").join("").trim();
}
const EL_TYPES = ["icon","ui_rings","ui_battery","ui_faceid","ui_toggle","ui_orb","ui_window","ui_chat","ui_voice","ui_reactions","ui_clock","ui_folder","stat","bars","ring","line","versus","checklist","steps","notify","search","ai","fact","logo"];
function parseScript(data) {
  try {
    const raw = getText(data).replace(/^\x60\x60\x60(?:json)?\s*/i, "").replace(/\s*\x60\x60\x60$/, "");
    const out = JSON.parse(raw);
    if (!out || typeof out.title !== "string" || typeof out.background !== "string" || !Array.isArray(out.segments)) return null;
    out.segments = out.segments.map(s => ({
      text: String(s.text || "").trim(),
      ad: Boolean(s.ad),
      accents: Array.isArray(s.accents) ? s.accents.map(x => String(x).trim()).filter(Boolean).slice(0, 2) : [],
      el: s.el && typeof s.el === "object" ? {
        kind: ["infographic", "ui", "icon", "none"].includes(s.el.kind) ? s.el.kind : "",
        name: String(s.el.name || "").trim().slice(0, 60),
        title: String(s.el.title || "").trim().slice(0, 40),
        icon: String(s.el.icon || "").trim().slice(0, 40),
        value: String(s.el.value || "").trim().slice(0, 16),
        items: Array.isArray(s.el.items) ? s.el.items.map(x => String(x).trim().slice(0, 34)).filter(Boolean).slice(0, 4) : [],
        slots: Array.isArray(s.el.slots) ? s.el.slots.slice(0, 16).map(x => String(x == null ? "" : x).trim().slice(0, 80)) : []
      } : null,
      brands: Array.isArray(s.brands) ? s.brands.filter(x => x && x.name).map(x => ({
        name: String(x.name).trim(), domain: String(x.domain || "").trim()
      })) : []
    })).filter(s => s.text);
    return out.segments.length >= 3 ? out : null;
  } catch (_) { return null; }
}
function delayFrom(value) {
  const m = String(value || "").match(/^(\d+(?:\.\d+)?)\s*(ms|s)?$/i);
  return m ? Number(m[1]) * (m[2] && m[2].toLowerCase() === "ms" ? 1 : 1000) : 0;
}
function sleep(ms) { return new Promise(resolve => setTimeout(resolve, ms)); }

async function callGemini(models, body, env, valid, opts) {
  const timeout = opts.timeout || 20000;
  const deadline = Date.now() + (opts.budget || 65000);
  const logs = [];
  let quota = false;
  for (const model of models) {
    let retry = 0;
    while (true) {
      const remaining = deadline - Date.now();
      if (remaining < 250) throw new Error((quota ? "Gemini: исчерпана квота. " : "Истекло время ожидания. ") + logs.join("; "));
      let status = 0, message = "", wait = 0;
      try {
        const response = await fetch(API + model + ":generateContent", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY },
          body: JSON.stringify(body),
          signal: AbortSignal.timeout(Math.min(timeout, remaining))
        });
        status = response.status;
        const data = await response.json().catch(() => ({}));
        if (response.ok && (!valid || valid(data))) {
          data._model = model;
          return data;
        }
        message = response.ok ? "пустой или некорректный ответ" : ((data.error && data.error.message) || "ошибка Gemini");
        const details = data.error && data.error.details || [];
        const info = details.find(x => String(x["@type"] || "").includes("RetryInfo"));
        wait = delayFrom(info && info.retryDelay);
      } catch (e) {
        status = e && (e.name === "TimeoutError" || e.name === "AbortError") ? 524 : 0;
        message = String(e && e.message || e).slice(0, 80);
      }
      logs.push(model + ": " + (status || "NET") + " " + message.slice(0, 100));
      if (status === 401 || status === 403) throw new Error("Gemini отклонил API-ключ: " + message);
      if (status === 429) {
        quota = true;
        if (retry < 1 && wait > 0 && wait <= 2500) { retry++; await sleep(wait); continue; }
        break;
      }
      if ([408, 500, 502, 503, 504, 524].includes(status) && retry < (opts.retries || 1)) {
        retry++;
        await sleep(Math.min(500 + Math.random() * 300, Math.max(0, deadline - Date.now() - 250)));
        continue;
      }
      break;
    }
  }
  throw new Error((quota ? "Gemini вернул 429: лимит или квота. " : "Все модели Gemini недоступны. ") + logs.join("; "));
}

const SYSTEM = [
"Ты — опытный автор документальных YouTube-разборов и сценарист коротких видео. Пиши на языке запроса: живо, разговорно, умно, с напряжением и ясной драматургией, без крикливого кликбейта.",
"Выбери одну главную историю или максимум 2–3 тесно связанные истории. Начни с конкретной интриги, конфликта или неожиданного последствия. Не начинай с приветствия.",
"Развивай мысль последовательно и объясняй незнакомые имена, термины и причинно-следственные связи простым языком.",
"Не выдумывай факты, цитаты, мотивы, даты, статистику и последствия. Неуверенные сведения обозначай как неподтверждённые.",
"Пиши естественными фразами по 8–22 слова, используй плавные переходы, избегай воды и повторов. Финал должен дать ясный вывод.",
"Длительность определяется ЧИСЛОМ СЛОВ: озвучка идёт с постоянной скоростью. В запросе указан target_words — суммарное число слов всех реплик должно быть в пределах ±5% от него. Считай слова, не недобирай и не перебирай.",
"Реплики предназначены для озвучки: без эмодзи, хештегов, скобок и режиссёрских ремарок. Числа пиши словами.",
"Выбери фон из переданного списка. Названные в реплике компании/сервисы добавляй в brands: name и domain. Не выдумывай бренды.",
"Реплика = одна законченная мысль (5–20 слов). Для КАЖДОЙ реплики выбери элемент кадра el СТРОГО ПО СМЫСЛУ из готовой библиотеки: он должен дополнять сказанное, а не украшать. kind: infographic (name — название из списка инфографики), ui (name — название из списка UI-элементов), icon (name пустая, icon — одно имя из списка иконок) или none. Название пиши ТОЧНО как в списке (часть до « — »), ничего не придумывай.",
"Читай описание элемента и подбирай тот, что реально подходит реплике: число или процент в реплике — счётчики, кольца, графики; сравнение — сравнивающие карточки; этапы — шаги и дорожные карты; безопасность — Face ID; включить/отключить/VPN — переключатель; ИИ — шар Siri или запрос к AI; сообщения — чаты; голос — голосовое; лайки — реакции; программа — окно Windows. Если ни один элемент не подходит по смыслу — kind none (не чаще, чем для одной реплики из четырёх). Не повторяй один name подряд, чередуй infographic, ui и icon.",
"У инфографики слоты — это тексты внутри шаблона. В slots верни новые тексты для ВСЕХ слотов в том же порядке, что в списке: коротко (не длиннее исходного текста слота, лучше короче), строго по смыслу реплики и темы видео. Демо-тексты шаблонов (про студию разработки, отзывы, цены, имена) оставлять НЕЛЬЗЯ — перепиши каждый слот. Слоты с # числовые: заполняй ТОЛЬКО числами, которые прямо есть в реплике (цифрами, с единицей, например 73%); если нужного числа в реплике нет — выбери элемент без числовых слотов, UI-элемент или icon. Не выдумывай имена, цены, проценты и факты. Для ui и icon slots — пустой массив (кроме UI со слотами). title — до 3 слов, value — число из реплики или пустая строка, items — пустой массив.",
"Если в реплике названа компания или сервис из переданного списка брендов, добавь её в brands (name строго как в списке, domain — сайт).",
"accents: 1–2 самых сильных слова реплики (число, имя, ключевой термин) — записывай ТОЧНО так, как они стоят в text.",
"Верни только JSON: title, background, segments. У каждой реплики поля text, ad, brands, accents, el."
].join("\n");

async function makeScript(b, env) {
  const prompt = String(b.prompt || "").trim();
  if (!prompt) throw new Error("Укажи тему видео");
  const seconds = Math.min(600, Math.max(10, Number(b.seconds) || 40));
  const wps = Math.min(3.4, Math.max(1.6, Number(b.wps) || 2.4));
  const target = Math.round(seconds * wps);
  const bgs = Array.isArray(b.bgs) ? b.bgs.filter(x => typeof x === "string").slice(0, 100) : [];
  const icons = Array.isArray(b.icons) ? b.icons.filter(x => typeof x === "string").slice(0, 400) : [];
  const brandList = Array.isArray(b.brands) ? b.brands.filter(x => typeof x === "string").slice(0, 400) : [];
  const infographics = Array.isArray(b.infographics) ? b.infographics.filter(x => typeof x === "string").slice(0, 120) : [];
  const uis = Array.isArray(b.uis) ? b.uis.filter(x => typeof x === "string").slice(0, 40) : [];
  const ad = b.ad && b.ad.name ? b.ad : null;
  const userText = "Тема: " + prompt + "\nТон: " + (b.tone || "дерзкий") +
    "\nseconds: " + seconds + "\ntarget_words: " + target + "\nСписок фонов: " + bgs.join(", ") +
    "\nСписок инфографики: " + infographics.join("; ") + "\nСписок UI-элементов: " + uis.join("; ") + "\nСписок иконок: " + icons.join(", ") + "\nСписок брендов: " + brandList.join(", ") +
    (ad ? "\nРеклама: " + ad.name + "\nИдея: " + String(ad.idea || "").slice(0, 1200) +
      "\nСсылка: " + String(ad.link || "не указана") : "");
  const system = SYSTEM + (ad ? "\nРЕКЛАМА: размести её во второй половине, не в начале и не в финале. Сделай естественный переход. 2–4 реплики подряд с ad=true, остальные ad=false. Не выдумывай свойства, цены и обещания. После рекламы вернись к теме." : "");
  const schema = {
    type: "OBJECT",
    properties: {
      title: { type: "STRING" },
      background: { type: "STRING" },
      segments: { type: "ARRAY", items: { type: "OBJECT", properties: {
        text: { type: "STRING" }, ad: { type: "BOOLEAN" },
        brands: { type: "ARRAY", items: { type: "OBJECT", properties: {
          name: { type: "STRING" }, domain: { type: "STRING" }
        }, required: ["name", "domain"] } },
        accents: { type: "ARRAY", items: { type: "STRING" } },
        el: { type: "OBJECT", properties: {
          kind: { type: "STRING" }, name: { type: "STRING" }, title: { type: "STRING" }, value: { type: "STRING" }, icon: { type: "STRING" },
          slots: { type: "ARRAY", items: { type: "STRING" } },
          items: { type: "ARRAY", items: { type: "STRING" } }
        }, required: ["kind", "name", "title", "value", "icon", "items", "slots"] }
      }, required: ["text", "ad", "brands", "accents", "el"] } }
    },
    required: ["title", "background", "segments"]
  };
  const ask = (contents, budget) => callGemini(modelList(env.SCRIPT_MODEL, SCRIPT_MODELS), {
    systemInstruction: { parts: [{ text: system }] }, contents,
    generationConfig: { temperature: 0.9, maxOutputTokens: 8192, responseMimeType: "application/json", responseSchema: schema }
  }, env, parseScript, { timeout: 25000, budget, retries: 1 });
  const count = r => r.segments.reduce((a, s) => a + s.text.split(/\s+/).filter(Boolean).length, 0);
  const first = [{ role: "user", parts: [{ text: userText }] }];
  let data = await ask(first, 70000), result = parseScript(data), n = count(result);
  if (n < target * 0.92 || n > target * 1.1) { // длительность должна заполнять заказанное время
    try {
      const fix = (n < target ? "Добавь содержания без выдумок: детали, причины, примеры, последствия, новые реплики." : "Сократи, убрав лишнее.") +
        " Сейчас " + n + " слов, нужно " + target + " (±5%). Верни полный сценарий в том же JSON-формате.";
      const data2 = await ask(first.concat([{ role: "model", parts: [{ text: JSON.stringify({ title: result.title, background: result.background, segments: result.segments }) }] }, { role: "user", parts: [{ text: fix }] }]), 45000);
      const r2 = parseScript(data2);
      if (r2 && Math.abs(count(r2) - target) < Math.abs(n - target)) { data = data2; result = r2; n = count(r2); }
    } catch (_) {}
  }
  result.model = data._model;
  result.words = n; result.targetWords = target;
  return result;
}

async function makeTts(b, env) {
  const text = String(b.text || "").trim().slice(0, 30000);
  if (!text) throw new Error("Пустой текст для озвучки");
  const getAudio = data => {
    const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
    const part = (parts || []).find(p => p.inlineData && p.inlineData.data);
    return part && part.inlineData.data;
  };
  const data = await callGemini(modelList(env.TTS_MODEL, TTS_MODELS), {
    contents: [{ role: "user", parts: [{ text }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: String(b.voice || "Kore") } } }
    }
  }, env, getAudio, { timeout: 75000, budget: 145000, retries: 1 });
  return { pcm: getAudio(data), format: "pcm_s16le", sampleRate: 24000, channels: 1, model: data._model };
}

const LOGO_HOSTS = ["trace-logos.ru","api.iconify.design","thesvg.org","cdn.simpleicons.org","cdn.jsdelivr.net","www.google.com","logos-download.com","www.company.rt.ru"];
async function proxyLogo(request, env) {
  let t; try { t = new URL(new URL(request.url).searchParams.get("u") || ""); } catch (_) { return reply({ error: "Некорректный адрес" }, 400, env); }
  if (t.protocol !== "https:" || !LOGO_HOSTS.includes(t.hostname) || (t.hostname === "www.google.com" && !t.pathname.startsWith("/s2/favicons"))) return reply({ error: "Хост не разрешён" }, 403, env);
  let r; try { r = await fetch(t.toString(), { headers: { "User-Agent": "Mozilla/5.0 ClipVi" }, cf: { cacheTtl: 86400, cacheEverything: true }, signal: AbortSignal.timeout(8000) }); } catch (_) { return reply({ error: "Источник недоступен" }, 502, env); }
  if (!r.ok) return reply({ error: "Источник вернул " + r.status }, 404, env);
  const buf = await r.arrayBuffer(); if (buf.byteLength > 2000000) return reply({ error: "Файл слишком большой" }, 413, env);
  const head = new TextDecoder().decode(buf.slice(0, 120)).trim().toLowerCase(), u8 = new Uint8Array(buf.slice(0, 4));
  let type = r.headers.get("content-type") || "";
  if (head.startsWith("<svg") || head.startsWith("<?xml")) type = "image/svg+xml"; else if (u8[0] === 0x89 && u8[1] === 0x50) type = "image/png"; else if (u8[0] === 0xff && u8[1] === 0xd8) type = "image/jpeg"; else if (!type.startsWith("image/")) return reply({ error: "Не изображение" }, 404, env);
  return new Response(buf, { status: 200, headers: { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*", "Content-Type": type, "Cache-Control": "public, max-age=86400" } });
}

async function imageProxy(request, env) {
  let target; try { target = new URL(new URL(request.url).searchParams.get("url") || ""); } catch (_) { return reply({ error: "Нужен корректный URL изображения" }, 400, env); }
  const blocked = h => /^(localhost|.*\\.localhost|.*\\.local|127\\.|10\\.|192\\.168\\.|172\\.(1[6-9]|2[0-9]|3[01])\\.)/i.test(h);
  if (target.protocol !== "https:" || !target.hostname || target.username || target.password || blocked(target.hostname) || target.hostname === new URL(request.url).hostname) return reply({ error: "Адрес изображения не разрешён" }, 403, env);
  try {
    const upstream = await fetch(target.toString(), { headers: { "User-Agent": "Mozilla/5.0 (compatible; ClipVi/1.0)", "Accept": "image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8" }, redirect: "follow", signal: AbortSignal.timeout(12000) });
    const finalUrl = new URL(upstream.url || target.toString());
    if (!upstream.ok || finalUrl.protocol !== "https:" || blocked(finalUrl.hostname)) return reply({ error: "Изображение недоступно" }, 502, env);
    const type = (upstream.headers.get("content-type") || "").split(";")[0].trim().toLowerCase();
    if (!type.startsWith("image/")) return reply({ error: "Источник вернул не изображение" }, 415, env);
    const data = await upstream.arrayBuffer(); if (data.byteLength > 5000000) return reply({ error: "Изображение слишком большое" }, 413, env);
    return new Response(data, { status: 200, headers: { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*", "Content-Type": type, "Cache-Control": "public, max-age=86400" } });
  } catch (e) { return reply({ error: "Не удалось загрузить фото" }, 502, env); }
}

async function searchPhotos(b, env) {
  const segments = Array.isArray(b.segments) ? b.segments.slice(0, 40) : [];
  if (!segments.length) throw new Error("Нет сцен для поиска фотографий");
  const format = ["vertical", "horizontal", "square"].includes(b.format) ? b.format : "vertical";
  const schema = { type: "OBJECT", properties: { queries: { type: "ARRAY", items: { type: "STRING" } } }, required: ["queries"] };
  let queries = [];
  if (env.GEMINI_API_KEY) {
    try {
      const prompt = "For each numbered Russian video scene, write one concise, specific English image-search query for a realistic editorial photograph. Identify concrete people, places, objects or events. Avoid abstract concepts, illustrations, logos, text, collages and generic stock-photo wording. Keep scene order. Return JSON {queries:[...]}. Scenes:\n" + segments.map((s,i)=>(i+1)+". "+String(s.text||"").slice(0,500)).join("\n");
      const data = await callGemini(modelList(env.SCRIPT_MODEL, SCRIPT_MODELS), {
        contents: [{ role: "user", parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.25, maxOutputTokens: 3000, responseMimeType: "application/json", responseSchema: schema }
      }, env, d => { try { const x=JSON.parse(getText(d)); return Array.isArray(x.queries) && x.queries.length===segments.length; } catch (_) { return false; } }, { timeout: 18000, budget: 35000, retries: 1 });
      queries = JSON.parse(getText(data)).queries;
    } catch (_) {}
  }
  const clean = (x, provider) => ({
    id: x.id || "",
    url: x.url || (x.imageinfo && x.imageinfo[0] && x.imageinfo[0].url) || "",
    thumbnail: x.thumbnail || (x.imageinfo && x.imageinfo[0] && x.imageinfo[0].thumburl) || "",
    title: String(x.title || (x.imageinfo && x.imageinfo[0] && x.imageinfo[0].extmetadata && x.imageinfo[0].extmetadata.ObjectName && x.imageinfo[0].extmetadata.ObjectName.value) || "").replace(/^File:/, "").slice(0,180),
    creator: String(x.creator || (x.imageinfo && x.imageinfo[0] && x.imageinfo[0].extmetadata && x.imageinfo[0].extmetadata.Artist && x.imageinfo[0].extmetadata.Artist.value) || "").replace(/<[^>]*>/g,"").slice(0,120),
    license: x.license || (x.imageinfo && x.imageinfo[0] && x.imageinfo[0].extmetadata && x.imageinfo[0].extmetadata.LicenseShortName && x.imageinfo[0].extmetadata.LicenseShortName.value) || "",
    license_version: x.license_version || "",
    license_url: x.license_url || (x.imageinfo && x.imageinfo[0] && x.imageinfo[0].extmetadata && x.imageinfo[0].extmetadata.LicenseUrl && x.imageinfo[0].extmetadata.LicenseUrl.value) || "",
    attribution: x.attribution || "",
    source: provider,
    width: x.width || (x.imageinfo && x.imageinfo[0] && x.imageinfo[0].width) || 0,
    height: x.height || (x.imageinfo && x.imageinfo[0] && x.imageinfo[0].height) || 0,
    landing: x.foreign_landing_url || (x.imageinfo && x.imageinfo[0] && x.imageinfo[0].descriptionurl) || ""
  });
  async function openverse(q) {
    const params = new URLSearchParams({ q, page_size: "20", license_type: "commercial" });
    const res = await fetch("https://api.openverse.org/v1/images/?" + params.toString(), {
      headers: { "Accept": "application/json", "User-Agent": "ClipVi/1.1" },
      signal: AbortSignal.timeout(18000)
    });
    if (!res.ok) throw new Error("Openverse HTTP " + res.status + (res.status===429 ? "; Retry-After " + (res.headers.get("Retry-After") || "2") : ""));
    const data = await res.json();
    return (data.results || []).filter(x => String(x.url || "").startsWith("https://") && (x.width||0)>=700 && (x.height||0)>=500)
      .map(x => clean(x,"Openverse"));
  }
  async function commons(q) {
    const context = segments.map(x=>String(x.text||"").match(/[A-Za-z][A-Za-z0-9-]{2,}/g)||[]).flat().filter((x,i,a)=>a.indexOf(x)===i).slice(0,5).join(" ");
    const terms = (String(q||"").trim()+" "+context).trim().slice(0,180);
    if (!terms) return [];
    const params = new URLSearchParams({
      action:"query", format:"json", origin:"*", generator:"search", gsrnamespace:"6",
      gsrsearch:terms, gsrlimit:"50",
      prop:"imageinfo", iiprop:"url|size|mime|extmetadata", iiurlwidth:"1000"
    });
    const res = await fetch("https://commons.wikimedia.org/w/api.php?" + params.toString(), {
      headers: { "Accept":"application/json", "User-Agent":"ClipVi/1.2 (photo search; contact: support@clipvi.app)" },
      signal: AbortSignal.timeout(22000)
    });
    if (!res.ok) throw new Error("Wikimedia Commons HTTP " + res.status);
    const data = await res.json();
    const pages=Object.values(data.query && data.query.pages || {});
    const wanted=String(q||"").toLowerCase().split(/[^a-z0-9]+/).filter(x=>x.length>2);
    return pages.map(p=>{
      const ii=p.imageinfo&&p.imageinfo[0], meta=ii&&ii.extmetadata||{};
      const lic=String(meta.LicenseShortName&&meta.LicenseShortName.value||"").toLowerCase();
      const mime=String(ii&&ii.mime||"").toLowerCase(), title=String(p.title||"").toLowerCase();
      const words=title.replace(/^file:/,"").split(/[^a-z0-9]+/).filter(x=>x.length>2);
      const score=wanted.filter(x=>words.includes(x)).length;
      return {p,score,lic,mime,title,ii};
    }).filter(x=>{
      return x.ii && x.ii.url && String(x.ii.url).startsWith("https://") && x.mime.startsWith("image/") && !/\.(pdf|djvu|svg|tif|tiff)$/i.test(x.title) && x.ii.width>=700 && x.ii.height>=500 &&
        (x.lic.includes("cc0") || x.lic.includes("public domain") || x.lic.includes("cc by") || x.lic.includes("cc-by")) && x.score>=1;
    }).sort((a,b)=>b.score-a.score).slice(0,20).map(x=>clean(x.p,"Wikimedia Commons"));
  }
  const results = await Promise.all(segments.map(async (seg,i) => {
    const q=String(queries[i]||seg.text||"").slice(0,180);
    let errors=[], candidates=[];
    // Wikimedia is the primary source: Openverse may temporarily rate-limit shared Worker IPs.
    try { candidates=await commons(q); } catch(e) { errors.push(String(e.message||e).slice(0,120)); }
    if (!candidates.length) {
      // Retry Openverse briefly on rate limits, honoring Retry-After when supplied.
      for (let attempt=0; attempt<2 && !candidates.length; attempt++) {
        try {
          candidates=await openverse(q);
        } catch(e) {
          const message=String(e.message||e);
          errors.push(message.slice(0,120));
          if (!/HTTP 429/.test(message) || attempt===1) break;
          const wait=Number((message.match(/Retry-After ([0-9.]+)/)||[])[1]||2);
          if (wait>30) break;
          await new Promise(resolve=>setTimeout(resolve,Math.min(8000,Math.max(1000,wait*1000))));
        }
      }
    }
    const seen=new Set();
    candidates=candidates.filter(x=>{
      if(!x.url||seen.has(x.url))return false;
      seen.add(x.url);
      const vertical=x.height>=x.width;
      if(format==="vertical"&&!vertical&&x.width/x.height>1.25)return false;
      if(format==="horizontal"&&vertical&&x.height/x.width>1.25)return false;
      return true;
    }).slice(0,12);
    return {index:i,query:q,candidates,error:!candidates.length?(errors.length?errors.join("; "):"Wikimedia Commons не вернула подходящие файлы; Openverse временно ограничил запросы"):null};
  }));
  return { provider:"Wikimedia Commons + Openverse", format, results };
}

async function newsProxy(request, env) {
  let target; try { target = new URL(new URL(request.url).searchParams.get("url") || ""); } catch (_) { return reply({ error: "Нужен корректный параметр url" }, 400, env); }
  if (target.protocol !== "https:" || !target.hostname || target.username || target.password ||
      /^(localhost|.*\.localhost|.*\.local|127\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/i.test(target.hostname) ||
      target.hostname === new URL(request.url).hostname) return reply({ error: "Адрес источника не разрешён" }, 403, env);
  try {
    const upstream = await fetch(target.toString(), { headers: { "User-Agent": "Mozilla/5.0 (compatible; ClipViNewsRadar/1.0)", "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, text/html, */*" }, redirect: "follow", signal: AbortSignal.timeout(14000) });
    if (!upstream.ok) return reply({ error: "Источник вернул HTTP " + upstream.status }, 502, env);
    const finalUrl = new URL(upstream.url || target.toString());
    if (finalUrl.protocol !== "https:" || /^(localhost|.*\.localhost|.*\.local|127\.|10\.|192\.168\.|172\.(1[6-9]|2[0-9]|3[01])\.)/i.test(finalUrl.hostname)) return reply({ error: "Недопустимый адрес перенаправления" }, 403, env);
    const text = await upstream.text();
    if (text.length > 2500000) return reply({ error: "Ответ источника слишком большой" }, 413, env);
    return new Response(text, { status: 200, headers: { "Access-Control-Allow-Origin": env.ALLOWED_ORIGIN || "*", "Content-Type": upstream.headers.get("content-type") || "text/plain; charset=utf-8", "Cache-Control": "public, max-age=180" } });
  } catch (e) { return reply({ error: "Источник недоступен: " + String(e.message || e).slice(0, 120) }, 502, env); }
}
async function newsAI(request, env) {
  if (env.APP_TOKEN && request.headers.get("x-app-token") !== env.APP_TOKEN) return reply({ error: "Неверный токен доступа Worker" }, 401, env);
  let body; try { body = await request.json(); } catch (_) { return reply({ error: "Некорректный JSON" }, 400, env); }
  const system = String(body.system || "").slice(0, 18000), user = String(body.user || "").slice(0, 30000), max = Math.min(8192, Math.max(256, Number(body.max) || 5000));
  if (!user) return reply({ error: "Пустой запрос для ИИ" }, 400, env);
  try {
    if (env.ANTHROPIC_API_KEY) {
      const model = env.CLAUDE_MODEL || "claude-sonnet-5-5";
      const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_API_KEY, "anthropic-version": "2023-06-01" }, body: JSON.stringify({ model, max_tokens: max, system, messages: [{ role: "user", content: user }] }), signal: AbortSignal.timeout(110000) });
      const d = await r.json().catch(() => ({})); if (!r.ok) return reply({ error: d.error && d.error.message || "Claude HTTP " + r.status }, 502, env);
      return reply({ text: (d.content || []).map(x => x.text || "").join(""), model }, 200, env);
    }
    if (env.GEMINI_API_KEY) {
      const model = env.GEMINI_MODEL || "gemini-3.8-flash";
      const r = await fetch(API + model + ":generateContent", { method: "POST", headers: { "content-type": "application/json", "x-goog-api-key": env.GEMINI_API_KEY }, body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: "user", parts: [{ text: user }] }], generationConfig: { maxOutputTokens: max, responseMimeType: "application/json" } }), signal: AbortSignal.timeout(110000) });
      const d = await r.json().catch(() => ({})); if (!r.ok) return reply({ error: d.error && d.error.message || "Gemini HTTP " + r.status }, 502, env);
      return reply({ text: getText(d), model }, 200, env);
    }
    return reply({ error: "В Worker не задан Secret ANTHROPIC_API_KEY или GEMINI_API_KEY" }, 503, env);
  } catch (e) { return reply({ error: "Ошибка ИИ: " + String(e.message || e).slice(0, 180) }, 502, env); }
}

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(env) });
    const path = new URL(request.url).pathname;
    if (path === "/health" && request.method === "GET") {
      return reply({ ok: true, service: "ClipVi Worker", configured: Boolean(env.GEMINI_API_KEY), endpoints: ["/script", "/tts", "/logo", "/image", "/photos", "/ai", "/?url="], newsAI: Boolean(env.ANTHROPIC_API_KEY || env.GEMINI_API_KEY) }, 200, env);
    }
    if (path === "/logo" && request.method === "GET") return proxyLogo(request, env);
    if (path === "/image" && request.method === "GET") return imageProxy(request, env);
    if (path === "/photos" && request.method === "POST") { let body; try { body = await request.json(); } catch (_) { return reply({ error: "Некорректный JSON" }, 400, env); } try { return reply(await searchPhotos(body, env), 200, env); } catch (e) { return reply({ error: String(e.message || e).slice(0, 300) }, 502, env); } }
    if (path === "/ai" && request.method === "POST") return newsAI(request, env);
    if ((path === "/" || path === "/proxy") && request.method === "GET" && new URL(request.url).searchParams.has("url")) return newsProxy(request, env);
    if (path !== "/script" && path !== "/tts") return reply({ error: "Маршрут не найден" }, 404, env);
    if (request.method !== "POST") return reply({ error: "Нужен POST" }, 405, env);
    if (!env.GEMINI_API_KEY) return reply({ error: "В Cloudflare не задан Secret GEMINI_API_KEY" }, 500, env);
    let body;
    try { body = await request.json(); }
    catch (_) { return reply({ error: "Тело запроса должно быть корректным JSON" }, 400, env); }
    try {
      const result = path === "/script" ? await makeScript(body, env) : await makeTts(body, env);
      return reply(result, 200, env);
    } catch (e) {
      const message = String(e && e.message || e).slice(0, 1200);
      return reply({ error: message }, /Пустой|Укажи/.test(message) ? 400 : 502, env);
    }
  }
};
