const $ = (s) => document.querySelector(s);
const view = $("#view");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const LIC = { free: "бесплатный", open_source: "открытый код", freemium: "бесплатный тариф", paid: "платный" };
const avText = (x) => ({ open: "Доступен", available: `Свободно лицензий: ${x.seatsFree} из ${x.seatsTotal}`, full: "Лицензий нет", deprecated: "Устарел" })[x.availability];
const usable = (x) => x.availability === "open" || x.availability === "available";
const date = (d) => new Date(d).toLocaleDateString("ru-RU");
const inDays = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);

let token = localStorage.getItem("token");
let me = JSON.parse(localStorage.getItem("me") || "null");

// Сообщения сервера на русском
const RU = {
  "Authentication required": "Войдите в систему",
  "Forbidden": "Недостаточно прав",
  "Invalid email or password": "Неверный email или пароль",
  "Email already registered": "Этот email уже зарегистрирован",
  "License is already returned": "Лицензия уже возвращена",
  "You already have a license for this tool": "Лицензия на этот инструмент у вас уже есть",
  "Tool is deprecated": "Инструмент устарел",
  "Tool has no license limit: no need to request it": "Для этого инструмента лицензия не нужна",
  "Tool is already linked to this task": "Инструмент уже входит в эту задачу",
  "Invalid or expired token": "Сессия истекла, войдите снова",
  "Validation failed": "Проверьте введённые данные",
  "AI assistant is not configured": "ИИ-помощник не настроен",
  "AI service unavailable": "ИИ-сервис недоступен, попробуйте позже",
  "AI returned an invalid answer": "Помощник не смог сформировать ответ, переформулируйте запрос",
  "Too many AI requests, try again later": "Лимит запросов к помощнику исчерпан, попробуйте через час"
};
const ru = (m) => RU[m] || (m.startsWith("No free licenses") ? "Свободных лицензий не осталось" : m);

async function api(path, { method = "GET", body } = {}) {
  const res = await fetch("/api" + path, {
    method,
    headers: { ...(body && { "Content-Type": "application/json" }), ...(token && { Authorization: "Bearer " + token }) },
    body: body && JSON.stringify(body)
  });
  const data = await res.json().catch(() => null);
  if (data === null) throw new Error("API не отвечает. Откройте сайт по адресу http://localhost:3000 (запустите npm start)");
  if (!res.ok) {
    if (res.status === 401 && token) logout(false);
    const more = data.details ? ": " + data.details.map((d) => d.msg).join("; ") : "";
    throw new Error(ru(data.error || "Ошибка запроса") + more);
  }
  return data;
}

let timer;
function toast(msg, err = false) {
  const t = $("#toast");
  t.textContent = msg;
  t.className = "show" + (err ? " err" : "");
  clearTimeout(timer);
  timer = setTimeout(() => (t.className = ""), 3500);
}
const guard = (fn) => async (...a) => { try { await fn(...a); } catch (e) { toast(e.message, true); } };

function setSession(data) {
  token = data?.accessToken ?? null;
  me = data?.user ?? null;
  token ? localStorage.setItem("token", token) : localStorage.removeItem("token");
  me ? localStorage.setItem("me", JSON.stringify(me)) : localStorage.removeItem("me");
}
function logout(go = true) { setSession(null); if (go) location.hash = "#/"; render(); }

function nav(path) {
  const a = (h, t) => `<a href="#${h}" class="${path === h ? "on" : ""}">${t}</a>`;
  $("#nav").innerHTML = a("/", "Подбор по задаче") + a("/tools", "Каталог") +
    (me ? a("/loans", "Мои лицензии") + `<span>${esc(me.name)}</span><button id="out">Выйти</button>` : a("/login", "Войти"));
  $("#out")?.addEventListener("click", () => logout());
}

const badge = (x) => `<span class="badge ${x.availability}">${avText(x)}</span>`;

// ---------- Подбор по задаче ----------
async function home() {
  const tasks = await api("/tasks");
  const admin = me?.role === "admin";
  const ai = (await api("/assistant/status").catch(() => ({ enabled: false }))).enabled;
  view.innerHTML = `
    <h1>Что нужно разработать?</h1>
    <p class="lead">Выберите задачу, и сервис покажет, какие инструменты разработки для неё нужны, чем они отличаются и доступны ли сейчас.</p>
    ${ai ? (me ? `<form id="ask" class="panel"><h3>ИИ-помощник</h3>
      <p class="sub">Опишите задачу своими словами, и помощник подберёт инструменты из каталога.</p>
      <div class="inline"><input id="aq" class="grow" style="flex:1 1 18rem" required minlength="3" maxlength="500" aria-label="Описание задачи"
        placeholder="Например: чат с авторизацией и хранением сообщений в базе">
      <button class="btn" id="askBtn">Подобрать</button></div><div id="askOut"></div></form>`
      : `<div class="panel"><h3>ИИ-помощник</h3><p class="sub"><a href="#/login">Войдите</a>, чтобы описать задачу своими словами и получить подбор инструментов.</p></div>`) : ""}
    <input id="q" class="big" placeholder="Например: REST API, база данных, интерфейс" autocomplete="off" aria-label="Поиск задачи">
    <ul id="list" class="rows"></ul>
    ${admin ? `<form id="newTask" class="panel stack"><h3>Новая задача</h3>
      <label for="tn">Название</label><input id="tn" required minlength="2" maxlength="150">
      <label for="td">Описание</label><input id="td" maxlength="500">
      <p><button class="btn">Добавить задачу</button></p></form>` : ""}`;
  const draw = () => {
    const q = $("#q").value.trim().toLowerCase();
    const f = tasks.filter((t) => (t.name + " " + (t.description || "")).toLowerCase().includes(q));
    $("#list").innerHTML = f.length
      ? f.map((t) => `<li class="row"><div class="grow"><a class="t" href="#/task/${t.id}">${esc(t.name)}</a>
          <div class="sub">${esc(t.description || "")}</div></div><span class="sub">Инструментов: ${t._count.tools}</span></li>`).join("")
      : `<li class="empty">Такой задачи нет в списке. Попробуйте другое слово.</li>`;
  };
  $("#q").addEventListener("input", draw);
  draw();
  $("#ask")?.addEventListener("submit", guard(async (e) => {
    e.preventDefault();
    const btn = $("#askBtn");
    btn.disabled = true; btn.textContent = "Подбираю…";
    $("#askOut").innerHTML = "";
    try {
      const r = await api("/assistant", { method: "POST", body: { query: $("#aq").value } });
      $("#askOut").innerHTML = `<p>${esc(r.summary)}</p>` + (r.tools.length
        ? `<ul class="rows">${r.tools.map((x) => `<li class="row s-${x.availability}"><div class="grow">
            <a class="t" href="#/tool/${x.id}">${esc(x.name)}</a> <span class="sub">${x.isRequired ? "обязателен" : "желателен"}</span>
            <div class="sub">${esc(x.reason)}</div></div>${badge(x)}
            ${x.website ? `<a class="btn ghost" href="${esc(x.website)}" target="_blank" rel="noopener">Сайт</a>` : ""}</li>`).join("")}</ul>` : "");
    } finally { btn.disabled = false; btn.textContent = "Подобрать"; }
  }));
  $("#newTask")?.addEventListener("submit", guard(async (e) => {
    e.preventDefault();
    const t = await api("/tasks", { method: "POST", body: { name: $("#tn").value, description: $("#td").value || null } });
    location.hash = "#/task/" + t.id;
  }));
}

async function task(id) {
  const t = await api("/tasks/" + id);
  const admin = me?.role === "admin";
  const req = t.tools.filter((x) => x.isRequired);
  const opt = t.tools.filter((x) => !x.isRequired);
  const ok = req.filter(usable);
  const seats = req.filter((x) => x.availability === "available");
  const linked = new Set(t.tools.map((x) => x.id));
  const all = admin ? (await api("/tools")).filter((x) => !linked.has(x.id)) : [];

  const row = (x) => `<li class="row s-${x.availability}"><div class="grow"><a class="t" href="#/tool/${x.id}">${esc(x.name)}</a>
    <div class="sub">${LIC[x.licenseType]}${x.version ? ", версия " + esc(x.version) : ""}, ${esc(x.platform.name)}${x.note ? ". " + esc(x.note) : ""}</div></div>
    ${badge(x)}
    ${x.availability === "available" && me ? `<button class="btn" data-take="${x.id}">Получить лицензию</button>` : ""}
    ${x.website ? `<a class="btn ghost" href="${esc(x.website)}" target="_blank" rel="noopener">Сайт</a>` : ""}
    ${admin ? `<button class="link" data-unlink="${x.id}">Убрать из задачи</button>` : ""}</li>`;
  const list = (title, arr) => arr.length ? `<h2>${title}</h2><ul class="rows">${arr.map(row).join("")}</ul>` : "";

  view.innerHTML = `
    <a href="#/">Все задачи</a>
    <h1>${esc(t.name)}</h1><p class="lead">${esc(t.description || "")}</p>
    ${req.length === 0 ? "" : t.ready
      ? `<div class="verdict go"><b>Можно начинать</b><div>Все обязательные инструменты доступны (${req.length}).</div>
         ${me && seats.length ? `<p><button class="btn" id="takeAll">Получить нужные лицензии (${seats.length})</button></p>` : ""}</div>`
      : `<div class="verdict stop"><b>Пока не хватает инструментов</b>
         <div>Доступно ${ok.length} из ${req.length} обязательных. Остальные устарели или у них закончились лицензии.</div></div>`}
    ${me ? `<label for="due">Срок лицензии до</label><input type="date" id="due" value="${inDays(30)}" min="${inDays(1)}">`
         : `<p class="sub"><a href="#/login">Войдите</a>, чтобы получать лицензии.</p>`}
    ${list("Обязательные", req)}${list("Желательные", opt)}
    ${t.tools.length === 0 ? `<p class="empty">Для этой задачи инструменты ещё не подобраны.</p>` : ""}
    ${admin ? `<form id="link" class="panel"><h3>Добавить инструмент в задачу</h3><div class="inline">
      <select id="lt" aria-label="Инструмент" required>${all.map((x) => `<option value="${x.id}">${esc(x.name)}</option>`).join("")}</select>
      <label class="inline"><input type="checkbox" id="lr" checked> Обязателен</label>
      <input id="ln" placeholder="Заметка" maxlength="255" aria-label="Заметка">
      <button class="btn" ${all.length ? "" : "disabled"}>Добавить</button></div>
      <p><button type="button" class="link" id="delTask">Удалить задачу</button></p></form>` : ""}`;

  const take = (toolId) => api("/loans", { method: "POST", body: { toolId, dueDate: $("#due").value } });
  view.onclick = guard(async (e) => {
    const b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.take) { await take(Number(b.dataset.take)); toast("Лицензия получена"); await task(id); }
    if (b.id === "takeAll") {
      for (const x of seats) await take(x.id);
      toast("Лицензии получены"); await task(id);
    }
    if (b.dataset.unlink) { await api(`/tasks/${id}/tools/${b.dataset.unlink}`, { method: "DELETE" }); await task(id); }
    if (b.id === "delTask" && confirm("Удалить задачу?")) { await api("/tasks/" + id, { method: "DELETE" }); location.hash = "#/"; }
  });
  $("#link")?.addEventListener("submit", guard(async (e) => {
    e.preventDefault();
    await api(`/tasks/${id}/tools`, { method: "POST", body: { toolId: Number($("#lt").value), isRequired: $("#lr").checked, note: $("#ln").value || null } });
    await task(id);
  }));
}

// ---------- Каталог ----------
async function tools() {
  const cats = await api("/categories");
  view.innerHTML = `<h1>Каталог инструментов</h1>
    <div class="filters">
      <input id="s" placeholder="Название инструмента" aria-label="Поиск">
      <select id="st" aria-label="Лицензия"><option value="">Любая лицензия</option>
        ${Object.entries(LIC).map(([k, v]) => `<option value="${k}">${v}</option>`).join("")}</select>
      <select id="ct" aria-label="Категория"><option value="">Все категории</option>
        ${cats.map((c) => `<option value="${c.id}">${esc(c.name)}</option>`).join("")}</select>
    </div><ul id="list" class="rows"></ul>`;
  const load = guard(async () => {
    const p = new URLSearchParams();
    if ($("#s").value.trim()) p.set("search", $("#s").value.trim());
    if ($("#st").value) p.set("licenseType", $("#st").value);
    if ($("#ct").value) p.set("categoryId", $("#ct").value);
    const data = await api("/tools?" + p);
    $("#list").innerHTML = data.length ? data.map((x) => `<li class="row s-${x.availability}"><div class="grow">
      <a class="t" href="#/tool/${x.id}">${esc(x.name)}</a>
      <div class="sub">${esc(x.category.name)}, ${esc(x.platform.name)}, ${LIC[x.licenseType]}${x.version ? ", версия " + esc(x.version) : ""}</div></div>${badge(x)}</li>`).join("")
      : `<li class="empty">По этим условиям инструментов нет.</li>`;
  });
  ["s", "st", "ct"].forEach((i) => $("#" + i).addEventListener(i === "s" ? "input" : "change", load));
  load();
}

async function tool(id) {
  const t = await api("/tools/" + id);
  view.innerHTML = `<a href="#/tools">Каталог</a><h1>${esc(t.name)}</h1>
    <p class="lead">${esc(t.description || "Описание не указано.")}</p>
    <p>${badge(t)}${t.loans.length ? `. Лицензии сейчас у: ${t.loans.map((l) => esc(l.user.name) + " (до " + date(l.dueDate) + ")").join(", ")}.` : ""}</p>
    <ul class="rows">
      <li class="row"><span class="grow">Категория: ${esc(t.category.name)}</span></li>
      <li class="row"><span class="grow">Платформа: ${esc(t.platform.name)}</span></li>
      <li class="row"><span class="grow">Лицензия: ${LIC[t.licenseType]}${t.seatsTotal != null ? ", мест всего: " + t.seatsTotal : ""}</span></li>
      ${t.version ? `<li class="row"><span class="grow">Версия: ${esc(t.version)}</span></li>` : ""}
      ${t.website ? `<li class="row"><a class="t grow" href="${esc(t.website)}" target="_blank" rel="noopener">Официальный сайт</a></li>` : ""}</ul>
    <h2>Для каких задач подходит</h2>
    ${t.tasks.length ? `<ul class="rows">${t.tasks.map((x) => `<li class="row"><a class="t grow" href="#/task/${x.task.id}">${esc(x.task.name)}</a>
      <span class="sub">${x.isRequired ? "обязателен" : "желателен"}</span></li>`).join("")}</ul>` : `<p class="empty">Пока не привязан ни к одной задаче.</p>`}`;
}

// ---------- Выдачи ----------
async function loans() {
  if (!me) { location.hash = "#/login"; return; }
  const admin = me.role === "admin";
  view.innerHTML = `<h1>Лицензии</h1>${admin ? `<label class="inline"><input type="checkbox" id="all"> Показать лицензии всех пользователей</label>` : ""}<ul id="list" class="rows"></ul>`;
  const load = guard(async () => {
    const all = admin && $("#all").checked;
    const data = await api(all ? "/loans" : "/loans/my");
    $("#list").innerHTML = data.length ? data.map((x) => `<li class="row ${x.returnedAt ? "" : "s-full"}"><div class="grow">
      <a class="t" href="#/tool/${x.tool.id}">${esc(x.tool.name)}</a>
      <div class="sub">${all ? esc(x.user.name) + ", " : ""}получена ${date(x.issuedAt)}, действует до ${date(x.dueDate)}</div></div>
      ${x.returnedAt ? `<span class="sub">Возвращена ${date(x.returnedAt)}</span>` : `<button class="btn" data-ret="${x.id}">Вернуть лицензию</button>`}</li>`).join("")
      : `<li class="empty">Лицензий пока нет. Подберите инструменты под задачу на <a href="#/">главной</a>.</li>`;
  });
  $("#all")?.addEventListener("change", load);
  view.onclick = guard(async (e) => {
    const b = e.target.closest("[data-ret]");
    if (!b) return;
    await api(`/loans/${b.dataset.ret}/return`, { method: "PATCH" });
    toast("Лицензия возвращена"); load();
  });
  load();
}

// ---------- Вход ----------
function login() {
  let mode = "login";
  const draw = () => {
    view.innerHTML = `<h1>${mode === "login" ? "Вход" : "Регистрация"}</h1>
      <div class="tabs"><button class="${mode === "login" ? "on" : ""}" data-m="login">Вход</button>
      <button class="${mode === "register" ? "on" : ""}" data-m="register">Регистрация</button></div>
      <form class="stack" id="f">
        ${mode === "register" ? `<label for="n">Имя</label><input id="n" required maxlength="100">` : ""}
        <label for="e">Email</label><input id="e" type="email" required autocomplete="email">
        <label for="p">Пароль${mode === "register" ? " (от 8 символов)" : ""}</label>
        <input id="p" type="password" required minlength="${mode === "register" ? 8 : 1}" autocomplete="${mode === "login" ? "current-password" : "new-password"}">
        <p><button class="btn">${mode === "login" ? "Войти" : "Создать аккаунт"}</button></p></form>`;
  };
  draw();
  view.onclick = (e) => { const m = e.target.dataset?.m; if (m) { mode = m; draw(); } };
  view.onsubmit = guard(async (e) => {
    e.preventDefault();
    const email = $("#e").value, password = $("#p").value;
    if (mode === "register") await api("/auth/register", { method: "POST", body: { name: $("#n").value, email, password } });
    setSession(await api("/auth/login", { method: "POST", body: { email, password } }));
    location.hash = "#/";
  });
}

// ---------- Роутер ----------
const routes = [[/^\/$/, home], [/^\/task\/(\d+)$/, task], [/^\/tools$/, tools], [/^\/tool\/(\d+)$/, tool], [/^\/loans$/, loans], [/^\/login$/, login]];
async function render() {
  const path = location.hash.slice(1) || "/";
  view.onclick = view.onsubmit = null;
  nav(path);
  for (const [re, fn] of routes) {
    const m = path.match(re);
    if (m) {
      try { await fn(...m.slice(1)); } catch (e) { view.innerHTML = `<p class="empty">${esc(e.message)}</p>`; }
      return;
    }
  }
  view.innerHTML = `<p class="empty">Страница не найдена. <a href="#/">На главную</a></p>`;
}
addEventListener("hashchange", render);
render();
