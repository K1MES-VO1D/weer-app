const $ = (id) => document.getElementById(id);
const DEFAULT = { name: "Schiedam", lat: 51.92, lon: 4.39 };

// WMO weather code -> [Dutch text, day icon, night icon, is rainy]
const WMO = {
  0: ["Helder", "☀️", "🌙"], 1: ["Overwegend helder", "🌤️", "🌙"], 2: ["Weinig wolken", "⛅", "☁️"],
  3: ["Zwaar bewolkt", "☁️", "☁️"], 45: ["Mist", "🌫️", "🌫️"], 48: ["Rijpmist", "🌫️", "🌫️"],
  51: ["Lichte motregen", "🌦️", "🌧️", 1], 53: ["Motregen", "🌦️", "🌧️", 1], 55: ["Zware motregen", "🌧️", "🌧️", 1],
  61: ["Lichte regen", "🌦️", "🌧️", 1], 63: ["Regen", "🌧️", "🌧️", 1], 65: ["Zware regen", "🌧️", "🌧️", 1],
  71: ["Lichte sneeuw", "🌨️", "🌨️"], 73: ["Sneeuw", "🌨️", "🌨️"], 75: ["Zware sneeuw", "❄️", "❄️"],
  80: ["Lichte buien", "🌦️", "🌧️", 1], 81: ["Buien", "🌧️", "🌧️", 1], 82: ["Zware buien", "⛈️", "⛈️", 1],
  95: ["Onweer", "⛈️", "⛈️", 1], 96: ["Onweer met hagel", "⛈️", "⛈️", 1], 99: ["Zwaar onweer", "⛈️", "⛈️", 1],
};
const info = (code) => WMO[code] || ["Onbekend", "❓", "❓"];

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

// Foto van de plek via Wikipedia: eerst op naam, anders het dichtstbijzijnde artikel met foto.
async function coverFor(place) {
  if (place.name !== "Mijn locatie") {
    try {
      const u = await unsplashFor(place.name);
      if (u) return u;
    } catch { /* val terug op Wikipedia */ }
    try {
      const r = await (await fetch("https://nl.wikipedia.org/api/rest_v1/page/summary/" +
        encodeURIComponent(place.name))).json();
      const src = r.originalimage && r.originalimage.width < 4000 ? r.originalimage.source : r.thumbnail && r.thumbnail.source;
      if (src && r.type === "standard") return { src, credit: r.title };
    } catch { /* val terug op geosearch */ }
  }
  const r = await (await fetch("https://nl.wikipedia.org/w/api.php?action=query&format=json&origin=*" +
    "&generator=geosearch&ggsradius=10000&ggslimit=20&ggscoord=" + place.lat + "%7C" + place.lon +
    "&prop=pageimages&piprop=thumbnail&pithumbsize=1200")).json();
  const pages = Object.values((r.query && r.query.pages) || {})
    .filter((p) => p.thumbnail && p.thumbnail.width >= p.thumbnail.height)
    .sort((a, b) => a.index - b.index);
  if (pages[0]) return { src: pages[0].thumbnail.source, credit: pages[0].title };
  return commonsFor(place.name);
}

// Unsplash (stockfoto's): vereist een gratis Access Key in www/config.js.
async function unsplashFor(name) {
  const key = window.CONFIG && window.CONFIG.UNSPLASH_KEY;
  if (!key) return null;
  const r = await (await fetch("https://api.unsplash.com/search/photos?per_page=1&orientation=portrait&query=" +
    encodeURIComponent(name + " city"), { headers: { Authorization: "Client-ID " + key } })).json();
  const p = r.results && r.results[0];
  if (!p) return null;
  // Unsplash-richtlijnen: download melden en fotograaf vermelden
  fetch(p.links.download_location, { headers: { Authorization: "Client-ID " + key } }).catch(() => {});
  return { src: p.urls.regular, credit: p.user.name, source: "Unsplash",
    url: p.user.links.html + "?utm_source=weer_app&utm_medium=referral" };
}

// Laatste redmiddel: vrij te gebruiken foto's van Wikimedia Commons (liggend, JPEG).
async function commonsFor(name) {
  const r = await (await fetch("https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*" +
    "&generator=search&gsrnamespace=6&gsrlimit=15&gsrsearch=" + encodeURIComponent(name + " filetype:bitmap") +
    "&prop=imageinfo&iiprop=url&iiurlwidth=1200")).json();
  const hit = Object.values((r.query && r.query.pages) || {})
    .filter((p) => p.imageinfo && /\.jpe?g$/i.test(p.title) && p.imageinfo[0].thumbwidth >= p.imageinfo[0].thumbheight)
    .sort((a, b) => a.index - b.index)[0];
  return hit ? { src: hit.imageinfo[0].thumburl, credit: name } : null;
}

// Bokeh-lichtcirkels over de cover
function makeBokeh() {
  const box = $("bokeh");
  for (let i = 0; i < 14; i++) {
    const el = document.createElement("i"), size = 30 + Math.random() * 90;
    el.style.cssText = "width:" + size + "px;height:" + size + "px;left:" + Math.random() * 100 + "%;top:" +
      Math.random() * 85 + "%;--o:" + (0.25 + Math.random() * 0.4) + ";--d:" + (6 + Math.random() * 8) +
      "s;--x:" + (Math.random() * 40 - 20) + "px;--y:" + (Math.random() * 40 - 20) + "px;animation-delay:-" +
      Math.random() * 8 + "s";
    box.appendChild(el);
  }
}
makeBokeh();

let coverToken = 0;
async function loadCover(place) {
  const token = ++coverToken, hero = $("hero");
  try {
    const cover = await coverFor(place);
    if (token !== coverToken) return;
    if (!cover) throw new Error("geen foto");
    await new Promise((ok, err) => { const i = new Image(); i.onload = ok; i.onerror = err; i.src = cover.src; });
    if (token !== coverToken) return;
    hero.style.setProperty("--cover", "url('" + cover.src + "')");
    hero.classList.add("photo");
    const credit = $("credit");
    credit.textContent = "";
    if (cover.url) {
      const a = document.createElement("a");
      a.href = cover.url; a.target = "_blank"; a.rel = "noopener"; a.style.color = "inherit";
      a.textContent = cover.credit;
      credit.append("Foto: ", a, " / " + cover.source);
    } else {
      credit.textContent = "© Wikipedia · " + cover.credit;
    }
  } catch {
    if (token !== coverToken) return;
    hero.style.removeProperty("--cover");
    hero.classList.remove("photo");
    $("credit").textContent = "";
  }
}

function render(d) {
  const c = d.current, [text, dayIcon, nightIcon, rainy] = info(c.weather_code);
  $("temp").textContent = Math.round(c.temperature_2m);
  $("condText").textContent = text;
  $("condIcon").textContent = c.is_day ? dayIcon : nightIcon;
  const photo = $("hero").classList.contains("photo");
  $("hero").className = "hero" + (photo ? " photo" : "") + (!c.is_day ? " night" : rainy ? " rain" : "");

  const t = d.daily;
  $("max").textContent = Math.round(t.temperature_2m_max[0]) + "°";
  $("min").textContent = Math.round(t.temperature_2m_min[0]) + "°";
  const now = new Date(c.time);
  $("date").textContent = DAYS[now.getDay()] + " " + now.getDate() + " " + MONTHS[now.getMonth()] + " " +
    c.time.slice(11, 16);
  const today = info(t.weather_code[0]);
  $("todayIcon").textContent = today[1];
  $("todayText").textContent = "Vandaag: " + today[0];

  const h = d.hourly, start = Math.max(0, h.time.indexOf(c.time.slice(0, 13) + ":00"));
  $("hourly").innerHTML = h.time.slice(start, start + 24).map((time, i) => {
    const k = start + i, w = info(h.weather_code[k]), pop = h.precipitation_probability[k];
    return "<div><small>" + (i ? time.slice(11, 16) : "Nu") + "</small><span>" + (h.is_day[k] ? w[1] : w[2]) +
      "</span><em>" + (pop > 0 ? "💧" + pop + "%" : "") + "</em><b>" + Math.round(h.temperature_2m[k]) + "°</b></div>";
  }).join("");

  const dirs = ["N", "NO", "O", "ZO", "Z", "ZW", "W", "NW"];
  const tiles = [
    ["Voelt als", Math.round(c.apparent_temperature) + "°"],
    ["Wind", Math.round(c.wind_speed_10m) + " km/u " + dirs[Math.round(c.wind_direction_10m / 45) % 8]],
    ["Luchtvochtigheid", c.relative_humidity_2m + "%"],
    ["Neerslagkans", t.precipitation_probability_max[0] + "%"],
    ["UV-index", Math.round(t.uv_index_max[0])],
    ["Zon op / onder", t.sunrise[0].slice(11, 16) + " / " + t.sunset[0].slice(11, 16)],
  ];
  $("details").innerHTML = tiles.map(([k, v]) => "<div><small>" + k + "</small><b>" + v + "</b></div>").join("");

  const lo = Math.min(...t.temperature_2m_min), hi = Math.max(...t.temperature_2m_max), span = hi - lo || 1;
  $("daily").innerHTML = t.time.map((day, i) => {
    const dt = new Date(day + "T12:00"), w = info(t.weather_code[i]);
    const left = (t.temperature_2m_min[i] - lo) / span * 100, width = (t.temperature_2m_max[i] - t.temperature_2m_min[i]) / span * 100;
    return "<li><span>" + (i ? DAYS[dt.getDay()] + " " + dt.getDate() : "Vandaag") + "</span><span title='" + w[0] + "'>" + w[1] +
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
let press;
const cancelPress = () => clearTimeout(press);
$("hero").addEventListener("pointerdown", (e) => {
  if (e.target.closest("button, .search")) return;
  const x = e.clientX, y = e.clientY;
  press = setTimeout(() => { if (navigator.vibrate) navigator.vibrate(30); openSearch(); }, 600);
  $("hero").onpointermove = (m) => { if (Math.hypot(m.clientX - x, m.clientY - y) > 10) cancelPress(); };
});
["pointerup", "pointercancel", "pointerleave"].forEach((ev) => $("hero").addEventListener(ev, cancelPress));
$("hero").addEventListener("contextmenu", (e) => e.preventDefault());

$("searchBtn").onclick = () => { $("search").hidden = !$("search").hidden; $("searchInput").focus(); };
$("locBtn").onclick = locate;
$("menuBtn").onclick = () => window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
$("dots").innerHTML = "<i class='on'></i><i></i><i></i><i></i><i></i>";

load(saved());
