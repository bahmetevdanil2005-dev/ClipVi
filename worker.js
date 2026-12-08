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
    "Access-Control-Allow-Headers": "Content-Type",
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
function parseScript(data) {
  try {
    const raw = getText(data).replace(/^\x60\x60\x60(?:json)?\s*/i, "").replace(/\s*\x60\x60\x60$/, "");
    const out = JSON.parse(raw);
    if (!out || typeof out.title !== "string" || typeof out.background !== "string" || !Array.isArray(out.segments)) return null;
    out.segments = out.segments.map(s => ({
      text: String(s.text || "").trim(),
      ad: Boolean(s.ad),
      brands: Array.isArray(s.brands) ? s.brands.filter(x => x && x.name).map(x => ({
        name: String(x.name).trim(), domain: String(x.domain || "").trim()
      })) : [],
      el: s.el && typeof s.el === "object" ? {
        type: String(s.el.type || "").trim(),
        title: String(s.el.title || "").trim().slice(0, 48),
        value: String(s.el.value || "").trim().slice(0, 24),
        items: Array.isArray(s.el.items) ? s.el.items.map(x => String(x).trim().slice(0, 36)).slice(0, 16) : [],
        icon: String(s.el.icon || "").trim()
      } : {},
      infographic: String(s.infographic || "").trim().slice(0, 64)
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
"Длительность: используй seconds из запроса. Ориентир — 1.9–2.1 русских слова в секунду: 60 секунд ≈ 115–125 слов, 30 секунд ≈ 55–65, 90 секунд ≈ 170–190.",
"Реплики предназначены для озвучки: без эмодзи, хештегов, скобок и режиссёрских ремарок. Числа пиши словами.",
"Выбери фон из переданного списка. Названные в реплике компании/сервисы добавляй в brands: name и domain. Не выдумывай бренды.",
"Для КАЖДОЙ реплики отдельно спроектируй el: выбирай тип только из списка допустимых типов, исходя из главной мысли именно этой реплики. Не ставь график, кольцо, счётчик или сравнение, если в тексте нет конкретных чисел, измерений или явного сравнения.",
"Допустимые типы el.type: stat, bars, ring, line, versus, checklist, steps, notify, search, ai, fact, icon, ui_rings, ui_battery, ui_faceid, ui_toggle, ui_orb, ui_window, ui_chat, ui_voice, ui_reactions, ui_clock, ui_folder. Если нет точного подходящего элемента — используй fact или icon.",
"el.title — короткий смысловой заголовок 2–5 слов, не обрезок первой фразы. el.value — только реально названное в реплике число/значение, иначе пустая строка. el.items — массив коротких текстов для ВСЕХ текстовых надписей внутри выбранного шаблона, в порядке чтения сверху вниз и слева направо (до 16 элементов). Перепиши каждую надпись под текущую реплику: заголовки, подписи, кнопки, статусы, названия карточек и значения. Если конкретное значение/цифра не названы в сценарии, не выдумывай их: замени нейтральной подписью без числа. Не оставляй слова из исходной темы шаблона (например, сайт, заявка, макет, запуск), если реплика не о них. Не добавляй лишних сущностей. el.icon — короткое имя подходящей иконки из списка, иначе пустая строка.",
"Выбирай infographic только из переданного списка инфографики и только когда конкретная структура подходит смыслу реплики. Если подходящего шаблона нет, верни пустую строку. Не вставляй текст всей реплики в подпись инфографики.",
"Избегай одинаковых визуалов в соседних репликах. Не повторяй элемент ради заполнения экрана: простая иконка или чистая типографика лучше неуместной инфографики.",
"Верни только JSON: title, background, segments. У каждой реплики поля text, ad, brands, el, infographic."
].join("\n");

async function makeScript(b, env) {
  const prompt = String(b.prompt || "").trim();
  if (!prompt) throw new Error("Укажи тему видео");
  const seconds = Math.min(600, Math.max(10, Number(b.seconds) || 40));
  const bgs = Array.isArray(b.bgs) ? b.bgs.filter(x => typeof x === "string").slice(0, 100) : [];
  const ad = b.ad && b.ad.name ? b.ad : null;
  const userText = "Тема: " + prompt + "\nТон: " + (b.tone || "дерзкий") +
    "\nseconds: " + seconds + "\nСписок фонов: " + bgs.join(", ") +
    "\nДоступные шаблоны инфографики: " + (Array.isArray(b.infographics) ? b.infographics.join(", ") : "") +
    "\nДоступные UI-шаблоны библиотеки: " + (Array.isArray(b.uis) ? b.uis.join(", ") : "") +
    "\nДоступные иконки: " + (Array.isArray(b.icons) ? b.icons.join(", ") : "") +
    "\nСоставляй визуальное описание отдельно для каждой реплики, не по теме видео в целом." +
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
        el: { type: "OBJECT", properties: {
          type: { type: "STRING" }, title: { type: "STRING" }, value: { type: "STRING" },
          items: { type: "ARRAY", items: { type: "STRING" } }, icon: { type: "STRING" }
        }, required: ["type", "title", "value", "items", "icon"] },
        infographic: { type: "STRING" }
      }, required: ["text", "ad", "brands"] } }
    },
    required: ["title", "background", "segments"]
  };
  const data = await callGemini(modelList(env.SCRIPT_MODEL, SCRIPT_MODELS), {
    systemInstruction: { parts: [{ text: system }] },
    contents: [{ role: "user", parts: [{ text: userText }] }],
    generationConfig: { temperature: 0.9, maxOutputTokens: 8192, responseMimeType: "application/json", responseSchema: schema }
  }, env, parseScript, { timeout: 25000, budget: 70000, retries: 1 });
  const result = parseScript(data);
  result.model = data._model;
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

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: headers(env) });
    const path = new URL(request.url).pathname;
    if (path === "/health" && request.method === "GET") {
      return reply({ ok: true, service: "ClipVi Worker", configured: Boolean(env.GEMINI_API_KEY), endpoints: ["/script", "/tts"] }, 200, env);
    }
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
