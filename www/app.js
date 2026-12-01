const $ = (id) => document.getElementById(id);
const DEFAULT = { name: "Schiedam", lat: 51.92, lon: 4.39 };

// WMO weather code -> [Dutch text, day icon, night icon, is rainy]
const WMO = {
  0: ["Helder", "sun", "moon"], 1: ["Overwegend helder", "partly", "partlyNight"], 2: ["Weinig wolken", "partly", "partlyNight"],
  3: ["Zwaar bewolkt", "cloud", "cloud"], 45: ["Mist", "fog", "fog"], 48: ["Rijpmist", "fog", "fog"],
  51: ["Lichte motregen", "drizzle", "drizzle", 1], 53: ["Motregen", "drizzle", "drizzle", 1], 55: ["Zware motregen", "rain", "rain", 1],
  61: ["Lichte regen", "rain", "rain", 1], 63: ["Regen", "rain", "rain", 1], 65: ["Zware regen", "heavyRain", "heavyRain", 1],
  71: ["Lichte sneeuw", "snow", "snow"], 73: ["Sneeuw", "snow", "snow"], 75: ["Zware sneeuw", "snow", "snow"],
  80: ["Lichte buien", "rainSun", "rain", 1], 81: ["Buien", "rain", "rain", 1], 82: ["Zware buien", "heavyRain", "heavyRain", 1],
  95: ["Onweer", "storm", "storm", 1], 96: ["Onweer met hagel", "storm", "storm", 1], 99: ["Zwaar onweer", "storm", "storm", 1],
};
const info = (code) => WMO[code] || ["Onbekend", "cloud", "cloud"];
const wi = ICONS.weather, ui = ICONS.ui;

const DAYS = ["zo", "ma", "di", "wo", "do", "vr", "za"];
const MONTHS = ["jan", "feb", "mrt", "apr", "mei", "jun", "jul", "aug", "sep", "okt", "nov", "dec"];

function saved() {
  try { return JSON.parse(localStorage.getItem("place")) || DEFAULT; } catch { return DEFAULT; }
}

async function load(place) {
  localStorage.setItem("place", JSON.stringify(place));
  $("city").textContent = place.name;
  loadCover(place);
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + place.lat + "&longitude=" + place.lon +
    "&current=temperature_2m,weather_code,is_day,apparent_temperature,relative_humidity_2m,wind_speed_10m,wind_direction_10m" +
    "&hourly=temperature_2m,weather_code,is_day,precipitation_probability" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,uv_index_max,sunrise,sunset" +
    "&timezone=auto&forecast_days=7";
  try {
    render(await (await fetch(url)).json());
  } catch {
    $("condText").textContent = "Geen verbinding";
  }
}

// Foto's van de plek: Unsplash (stockfoto's) met key, anders Wikipedia/Wikimedia Commons.
async function coversFor(place) {
  const list = [];
  if (place.name !== "Mijn locatie") {
    try { list.push(...await unsplashFor(place.name)); } catch { /* val terug op Wikipedia */ }
    if (list.length) return list;
    try {
      const r = await (await fetch("https://nl.wikipedia.org/api/rest_v1/page/summary/" +
        encodeURIComponent(place.name))).json();
      const src = r.originalimage && r.originalimage.width < 4000 ? r.originalimage.source : r.thumbnail && r.thumbnail.source;
      if (src && r.type === "standard") list.push({ src, credit: r.title });
    } catch { /* ga door */ }
  }
  try { list.push(...await geoFor(place)); } catch { /* ga door */ }
  if (!list.length) try { list.push(...await commonsFor(place.name)); } catch { /* geen foto's */ }
  return list.filter((c, i) => list.findIndex((o) => o.src === c.src) === i).slice(0, 5);
}

async function geoFor(place) {
  const r = await (await fetch("https://nl.wikipedia.org/w/api.php?action=query&format=json&origin=*" +
    "&generator=geosearch&ggsradius=10000&ggslimit=20&ggscoord=" + place.lat + "%7C" + place.lon +
    "&prop=pageimages&piprop=thumbnail&pithumbsize=1200")).json();
  return Object.values((r.query && r.query.pages) || {})
    .filter((p) => p.thumbnail && p.thumbnail.width >= p.thumbnail.height)
    .sort((a, b) => a.index - b.index)
    .slice(0, 5)
    .map((p) => ({ src: p.thumbnail.source, credit: p.title }));
}

// Unsplash: vereist een gratis Access Key in www/config.js.
async function unsplashFor(name) {
  const key = window.CONFIG && window.CONFIG.UNSPLASH_KEY;
  if (!key) return [];
  const r = await (await fetch("https://api.unsplash.com/search/photos?per_page=5&orientation=portrait&query=" +
    encodeURIComponent(name + " city"), { headers: { Authorization: "Client-ID " + key } })).json();
  return (r.results || []).map((p) => ({
    src: p.urls.regular, credit: p.user.name, source: "Unsplash", download: p.links.download_location,
    url: p.user.links.html + "?utm_source=weer_app&utm_medium=referral",
  }));
}

// Laatste redmiddel: vrij te gebruiken foto's van Wikimedia Commons (liggend, JPEG).
async function commonsFor(name) {
  const r = await (await fetch("https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*" +
    "&generator=search&gsrnamespace=6&gsrlimit=15&gsrsearch=" + encodeURIComponent(name + " filetype:bitmap") +
    "&prop=imageinfo&iiprop=url&iiurlwidth=1200")).json();
  return Object.values((r.query && r.query.pages) || {})
    .filter((p) => p.imageinfo && /\.jpe?g$/i.test(p.title) && p.imageinfo[0].thumbwidth >= p.imageinfo[0].thumbheight)
    .sort((a, b) => a.index - b.index)
    .slice(0, 5)
    .map((p) => ({ src: p.imageinfo[0].thumburl, credit: name }));
}

let covers = [], coverIdx = 0, coverToken = 0, front = 0, busy = false;
const layers = [$("layer0"), $("layer1")];
// dubbele quotes: URLs van Wikipedia kunnen een ' bevatten
const cssUrl = (src) => 'url("' + src.replace(/"/g, "%22") + '")';
const heroW = () => $("hero").offsetWidth;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const loadImg = (src) => new Promise((ok, err) => { const i = new Image(); i.onload = ok; i.onerror = err; i.src = src; });

// Verplaats een laag; met animate=true glijdt hij soepel naar de nieuwe positie
function put(el, x, animate) {
  el.style.transition = animate ? "transform .38s cubic-bezier(.22,.8,.3,1)" : "none";
  el.style.transform = "translate3d(" + x + "px,0,0)";
}

function renderDots() {
  const box = $("dots");
  box.innerHTML = "";
  for (let i = 0; i < Math.max(covers.length, 1); i++) {
    const b = document.createElement("button");
    b.setAttribute("aria-label", "Foto " + (i + 1));
    b.className = i === coverIdx ? "on" : "";
    b.onclick = () => goTo(i);
    box.appendChild(b);
  }
}

function clearCover() {
  covers = []; coverIdx = 0; busy = false;
  layers.forEach((l) => { l.style.backgroundImage = ""; });
  $("hero").classList.remove("photo");
  $("credit").textContent = "";
  renderDots();
}

async function loadCover(place) {
  const token = ++coverToken;
  let list = [];
  try { list = await coversFor(place); } catch { /* geen foto's */ }
  if (token !== coverToken) return;
  if (!list.length) return clearCover();
  covers = list; coverIdx = 0; busy = false;
  renderDots();
  fadeTo(0, token);
}

// Eerste foto (of nieuwe plaats): zacht infaden over de vorige
async function fadeTo(i, token) {
  try {
    await loadImg(covers[i].src);
  } catch {
    if (token !== coverToken) return;
    covers.splice(i, 1);
    if (!covers.length) return clearCover();
    renderDots();
    return fadeTo(Math.min(i, covers.length - 1), token);
  }
  if (token !== coverToken) return;
  const f = layers[front], b = layers[1 - front];
  b.style.backgroundImage = cssUrl(covers[i].src);
  put(b, 0, false);
  b.style.zIndex = 2; f.style.zIndex = 1;
  b.style.transition = "none"; b.style.opacity = 0;
  void b.offsetWidth;
  b.style.transition = "opacity .5s ease"; b.style.opacity = 1;
  front = 1 - front;
  applyMeta(i);
  covers.forEach((c) => loadImg(c.src).catch(() => {}));
}

function applyMeta(i) {
  coverIdx = i;
  const cover = covers[i];
  $("hero").classList.add("photo");
  [...$("dots").children].forEach((b, k) => b.classList.toggle("on", k === i));
  const credit = $("credit");
  credit.textContent = "";
  if (cover.url) {
    const a = document.createElement("a");
    a.href = cover.url; a.target = "_blank"; a.rel = "noopener"; a.style.color = "inherit";
    a.textContent = cover.credit;
    credit.append("Foto: ", a, " / " + cover.source);
    // Unsplash-richtlijnen: gebruik van de foto melden
    fetch(cover.download, { headers: { Authorization: "Client-ID " + window.CONFIG.UNSPLASH_KEY } }).catch(() => {});
  } else {
    credit.textContent = "© Wikipedia · " + cover.credit;
  }
}

// Zet foto i klaar naast het scherm (dir 1 = rechts, -1 = links)
function prepareBack(i, dir) {
  const f = layers[front], b = layers[1 - front];
  b.style.backgroundImage = cssUrl(covers[i].src);
  b.style.opacity = 1; b.style.zIndex = 2; f.style.zIndex = 1;
  put(b, dir * heroW(), false);
}

// Schuif de voorbereide foto soepel in beeld
async function commit(i, dir) {
  busy = true;
  const f = layers[front], b = layers[1 - front];
  put(f, -dir * heroW(), true);
  put(b, 0, true);
  await wait(400);
  front = 1 - front;
  applyMeta(i);
  busy = false;
}

async function goTo(i) {
  if (busy || i === coverIdx || !covers[i]) return;
  const dir = i > coverIdx ? 1 : -1;
  try { await loadImg(covers[i].src); } catch { return; }
  prepareBack(i, dir);
  void layers[1 - front].offsetWidth;
  commit(i, dir);
}

function render(d) {
  const c = d.current, [text, dayIcon, nightIcon, rainy] = info(c.weather_code);
  $("temp").textContent = Math.round(c.temperature_2m);
  $("condText").textContent = text;
  $("condIcon").innerHTML = wi(c.is_day ? dayIcon : nightIcon);
  const photo = $("hero").classList.contains("photo");
  $("hero").className = "hero" + (photo ? " photo" : "") + (!c.is_day ? " night" : rainy ? " rain" : "");

  const t = d.daily;
  $("max").textContent = Math.round(t.temperature_2m_max[0]) + "°";
  $("min").textContent = Math.round(t.temperature_2m_min[0]) + "°";
  const now = new Date(c.time);
  $("date").textContent = DAYS[now.getDay()] + " " + now.getDate() + " " + MONTHS[now.getMonth()] + " " +
    c.time.slice(11, 16);
  const today = info(t.weather_code[0]);
  $("todayIcon").innerHTML = wi(today[1]);
  $("todayText").textContent = "Vandaag: " + today[0];

  const h = d.hourly, start = Math.max(0, h.time.indexOf(c.time.slice(0, 13) + ":00"));
  $("hourly").innerHTML = h.time.slice(start, start + 24).map((time, i) => {
    const k = start + i, w = info(h.weather_code[k]), pop = h.precipitation_probability[k];
    return "<div><small>" + (i ? time.slice(11, 16) : "Nu") + "</small><span>" + wi(h.is_day[k] ? w[1] : w[2]) +
      "</span><em>" + (pop > 0 ? ui("drop") + pop + "%" : "") + "</em><b>" + Math.round(h.temperature_2m[k]) + "°</b></div>";
  }).join("");

  const dirs = ["N", "NO", "O", "ZO", "Z", "ZW", "W", "NW"];
  const tiles = [
    ["thermo", "Voelt als", Math.round(c.apparent_temperature) + "°"],
    ["wind", "Wind", Math.round(c.wind_speed_10m) + " km/u " + dirs[Math.round(c.wind_direction_10m / 45) % 8]],
    ["humidity", "Luchtvochtigheid", c.relative_humidity_2m + "%"],
    ["rainChance", "Neerslagkans", t.precipitation_probability_max[0] + "%"],
    ["uv", "UV-index", Math.round(t.uv_index_max[0])],
    ["sunrise", "Zon op / onder", t.sunrise[0].slice(11, 16) + " / " + t.sunset[0].slice(11, 16)],
  ];
  $("details").innerHTML = tiles.map(([i, k, v]) => "<div><small>" + ui(i) + k + "</small><b>" + v + "</b></div>").join("");

  const lo = Math.min(...t.temperature_2m_min), hi = Math.max(...t.temperature_2m_max), span = hi - lo || 1;
  $("daily").innerHTML = t.time.map((day, i) => {
    const dt = new Date(day + "T12:00"), w = info(t.weather_code[i]);
    const left = (t.temperature_2m_min[i] - lo) / span * 100, width = (t.temperature_2m_max[i] - t.temperature_2m_min[i]) / span * 100;
    return "<li><span>" + (i ? DAYS[dt.getDay()] + " " + dt.getDate() : "Vandaag") + "</span><span title='" + w[0] + "'>" + wi(w[1]) +
      "</span><span class='lo'>" + Math.round(t.temperature_2m_min[i]) + "°</span><div class='bar'><i style='left:" +
      left + "%;width:" + Math.max(width, 6) + "%'></i></div><span class='hi'>" + Math.round(t.temperature_2m_max[i]) + "°</span></li>";
  }).join("");
}

function locate() {
  if (!navigator.geolocation) return;
  navigator.geolocation.getCurrentPosition((p) =>
    load({ name: "Mijn locatie", lat: p.coords.latitude, lon: p.coords.longitude }));
}

let timer;
$("searchInput").addEventListener("input", (e) => {
  clearTimeout(timer);
  const q = e.target.value.trim();
  if (q.length < 2) { $("results").innerHTML = ""; return; }
  timer = setTimeout(async () => {
    const r = await (await fetch("https://geocoding-api.open-meteo.com/v1/search?count=6&language=nl&name=" +
      encodeURIComponent(q))).json();
    $("results").innerHTML = "";
    (r.results || []).forEach((p) => {
      const li = document.createElement("li");
      li.textContent = p.name + " ";
      const small = document.createElement("small");
      small.textContent = [p.admin1, p.country].filter(Boolean).join(", ");
      li.appendChild(small);
      li.onclick = () => {
        $("search").hidden = true;
        load({ name: p.name, lat: p.latitude, lon: p.longitude });
      };
      $("results").appendChild(li);
    });
  }, 300);
});

function openSearch() {
  $("search").hidden = false;
  $("searchInput").value = "";
  $("results").innerHTML = "";
  $("searchInput").focus();
}

// Lang indrukken op de coverfoto opent het invulveld voor de locatie.
let press, start, drag;
const cancelPress = () => clearTimeout(press);
const hero = $("hero");

hero.addEventListener("pointerdown", (e) => {
  if (busy || e.target.closest("button, .search")) return;
  start = { x: e.clientX, y: e.clientY, t: Date.now() };
  drag = null;
  press = setTimeout(() => { start = null; if (navigator.vibrate) navigator.vibrate(30); openSearch(); }, 600);
});

// De foto volgt je vinger tijdens het slepen
hero.addEventListener("pointermove", (e) => {
  if (!start) return;
  const dx = e.clientX - start.x, dy = e.clientY - start.y;
  if (!drag) {
    if (Math.hypot(dx, dy) <= 10) return;
    cancelPress();
    if (covers.length < 2 || Math.abs(dx) < Math.abs(dy)) { start = null; return; }
    drag = { dir: 0 };
    try { hero.setPointerCapture(e.pointerId); } catch { /* synthetische events */ }
  }
  const dir = dx < 0 ? 1 : -1;
  if (drag.dir !== dir) {
    drag.dir = dir;
    drag.i = (coverIdx + dir + covers.length) % covers.length;
    prepareBack(drag.i, dir);
  }
  put(layers[front], dx, false);
  put(layers[1 - front], dir * heroW() + dx, false);
});

function release(e, cancelled) {
  cancelPress();
  const s = start, d = drag;
  start = null; drag = null;
  if (!s || !d) return;
  const dx = e.clientX - s.x, W = heroW();
  const flick = Date.now() - s.t < 300 && Math.abs(dx) > 40;
  if (!cancelled && (Math.abs(dx) > Math.min(W * 0.25, 90) || flick)) return commit(d.i, d.dir);
  put(layers[front], 0, true);
  put(layers[1 - front], d.dir * W, true);
}
hero.addEventListener("pointerup", (e) => release(e, false));
hero.addEventListener("pointercancel", (e) => release(e, true));
hero.addEventListener("pointerleave", () => { if (!drag) { cancelPress(); start = null; } });
$("hero").addEventListener("contextmenu", (e) => e.preventDefault());

$("searchBtn").onclick = () => { $("search").hidden = !$("search").hidden; $("searchInput").focus(); };
$("locBtn").onclick = locate;
$("menuBtn").onclick = () => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
renderDots();
document.querySelectorAll("[data-ui]").forEach((el) => { el.innerHTML = ui(el.dataset.ui); });

load(saved());
