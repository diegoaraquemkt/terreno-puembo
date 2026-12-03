(() => {
const C = window.SITE;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const waUrl = (msg) => `https://wa.me/${C.whatsapp}?text=${encodeURIComponent(msg || C.whatsappMsg)}`;

/* ---------- Contacto / datos ---------- */
$$("[data-wa]").forEach(a => { a.href = waUrl(); a.target = "_blank"; a.rel = "noopener"; });
$$("[data-ig]").forEach(a => a.href = `https://instagram.com/${C.instagram}`);
$$("[data-price]").forEach(b => b.textContent = C.price || "Consultar");
$("#gmapsLink").href = C.mapsLink;
const topbar = $(".topbar");
addEventListener("scroll", () => topbar.classList.toggle("scrolled", scrollY > 40), { passive: true });

/* ---------- Registro / filtro ---------- */
const KEY = "puembo_lead_v1";
const modal = $("#leadModal"), form = $("#leadForm");
let afterUnlock = null;
const unlocked = () => !!localStorage.getItem(KEY);
const setUnlocked = () => { document.body.classList.add("unlocked"); initGated(); };
if (unlocked()) document.body.classList.add("unlocked");
// Toda la página queda bloqueada hasta que la persona se registre
modal.hidden = unlocked();
if (!unlocked()) setTimeout(() => form.nombre.focus(), 300);

function openForm(cb) { afterUnlock = cb || null; modal.hidden = false; setTimeout(() => form.nombre.focus(), 50); }
function closeForm() { if (!unlocked()) return; modal.hidden = true; if (afterUnlock && unlocked()) { const f = afterUnlock; afterUnlock = null; f(); } }
$$("[data-open-form]").forEach(b => b.addEventListener("click", () => openForm()));
modal.addEventListener("click", e => { if (e.target === modal || e.target.closest("[data-close]")) closeForm(); });
addEventListener("keydown", e => { if (e.key === "Escape") { if (!modal.hidden) closeForm(); if (!lb.hidden) closeLb(); } });

// Si alguien hace clic en un enlace a contenido bloqueado, mostrar el formulario
$$('a[href="#tour"],a[href="#mapa3d"],a[href="#videos"]').forEach(a => a.addEventListener("click", e => {
  if (unlocked()) return;
  e.preventDefault(); const id = a.getAttribute("href");
  openForm(() => $(id).scrollIntoView({ behavior: "smooth" }));
}));

function score(d) {
  let s = 0;
  if (d.pago === "Contado" || d.pago === "Crédito hipotecario aprobado") s += 2;
  if (d.plazo === "Inmediato") s += 2; else if (d.plazo === "En 1 a 3 meses") s += 1;
  if (d.uso && d.uso !== "Otro") s += 1;
  let r = s >= 4 ? "Caliente" : s >= 2 ? "Tibio" : "Frío";
  // El presupuesto pone un tope: si está muy por debajo del precio, no puede ser "Caliente"
  if (d.presupuesto === "Menos de USD 200.000" || d.presupuesto === "USD 200.000 – 350.000") r = "Frío";
  else if (d.presupuesto === "USD 350.000 – 500.000" && r === "Caliente") r = "Tibio";
  return r;
}

let sending = false;

form.addEventListener("submit", async e => {
  e.preventDefault();
  let ok = true;
  $$("[required]", form).forEach(el => {
    const bad = el.type === "checkbox" ? !el.checked : !el.value.trim() || (el.name === "telefono" && el.value.replace(/\D/g, "").length < 9);
    el.classList.toggle("invalid", bad); if (bad) ok = false;
  });
  $("#formErr").hidden = ok;
  if (!ok || sending) return;
  sending = true;
  const btn = $('button[type="submit"]', form); btn.disabled = true; btn.textContent = "Enviando…";
  const d = Object.fromEntries(new FormData(form));
  d.calificacion = score(d); d.fecha = new Date().toISOString(); d.origen = location.href;
  localStorage.setItem(KEY, JSON.stringify(d));
  if (C.leadEndpoint) {
    try { await fetch(C.leadEndpoint, { method: "POST", mode: "no-cors", headers: { "Content-Type": "text/plain" }, body: JSON.stringify(d) }); } catch (_) {}
  }
  const msg = `Hola Rotsy, me registré en la página del terreno en Puembo.\n• Nombre: ${d.nombre}\n• WhatsApp: ${d.telefono}\n• Uso: ${d.uso}\n• Pago: ${d.pago}\n• Plazo: ${d.plazo}${d.presupuesto ? `\n• Presupuesto: ${d.presupuesto}` : ""}\nQuiero agendar una visita.`;
  $("#waLead").href = waUrl(msg);
  if (window.fbq) fbq("track", "Lead");
  form.hidden = true; $("#thanks").hidden = false;
  setUnlocked();
});

/* ---------- Recorrido 3D (Pannellum) ---------- */
const W = { haov: 112, vaov: 63 };   // fotos 16:9 gran angular
const scenes = [
  ["aereo-frente", "03", "Vista aérea · frente"],
  ["aereo-lado", "01", "Vista aérea · lateral"],
  ["aereo-casa", "02", "Vista aérea · casa"],
  ["cenital", "05", "Vista cenital"],
  ["terreno-alto", "09", "Terreno · vista a la cordillera"],
  ["terreno-bajada", "10", "Terreno · hacia la calle"],
  ["jardin-vista", "06", "Jardín con vista"],
  ["casa-frente", "08", "Casa · fachada"],
  ["casa-jardin", "07", "Casa · jardín lateral"],
  ["patio", "11", "Patio de ingreso"],
  ["patio-2", "12", "Patio · muro de piedra"],
  ["arbol", "14", "Jardín · árbol principal"],
  ["arbol-2", "15", "Jardín · sombra"],
  ["porche", "17", "Casa · porche"],
  ["porche-2", "19", "Corredor de madera"],
  ["horno", "20", "Horno de leña"]
];
let viewer = null, gatedInit = false;
// campo de visión máximo para que la foto llene el visor sin bordes
function fitHfov() { const r = $("#pano").getBoundingClientRect(); const v = 2 * Math.atan(Math.tan(W.vaov / 2 * Math.PI / 180) * r.width / Math.max(r.height, 1)) * 180 / Math.PI; return Math.max(30, Math.min(W.haov - 16, v - 10)); }
function buildTour() {
  const cfg = { default: { firstScene: scenes[0][0], sceneFadeDuration: 900, autoLoad: true, showControls: true, compass: false, hfov: fitHfov(), minHfov: 30, maxHfov: fitHfov() }, scenes: {} };
  scenes.forEach(([id, img, title], i) => {
    const next = scenes[(i + 1) % scenes.length], prev = scenes[(i - 1 + scenes.length) % scenes.length];
    const hs = (sc, yaw, cls) => ({ pitch: -12, yaw, type: "scene", sceneId: sc[0], cssClass: `hs-nav ${cls}`,
      createTooltipFunc: (div, t) => { const s = document.createElement("span"); s.textContent = t; div.appendChild(s); }, createTooltipArgs: `Ir a: ${sc[2]}` });
    cfg.scenes[id] = { title, type: "equirectangular", panorama: `img/${img}.jpg`, haov: W.haov, vaov: W.vaov, vOffset: 0, avoidShowingBackground: false, minYaw: -W.haov / 2, maxYaw: W.haov / 2, minPitch: -W.vaov / 2, maxPitch: W.vaov / 2, yaw: 0, pitch: 0,
      hotSpots: [hs(next, 12, "next"), hs(prev, -12, "back")] };
  });
  viewer = pannellum.viewer("pano", cfg);
  addEventListener("resize", () => { const m = fitHfov(); viewer.setHfovBounds([30, m]); if (viewer.getHfov() > m || !viewer.getHfov()) viewer.setHfov(m, false); });
  viewer.on("scenechange", id => { const s = scenes.find(x => x[0] === id); $("#sceneTitle").textContent = s[2]; $$("#tourThumbs button").forEach(b => b.classList.toggle("on", b.dataset.id === id)); });
  const thumbs = $("#tourThumbs");
  scenes.forEach(([id, img, title], i) => {
    const b = document.createElement("button"); b.dataset.id = id; if (!i) b.className = "on";
    b.innerHTML = `<img src="img/t${img}.jpg" alt="" loading="lazy"><span>${title}</span>`;
    b.onclick = () => viewer.loadScene(id); thumbs.appendChild(b);
  });
  $("#sceneTitle").textContent = scenes[0][2];
  $("#tourFs").onclick = () => viewer.toggleFullscreen();
}

/* ---------- Mapa 3D (MapLibre + relieve) ---------- */
const POIS = [
  { name: "La Gruta (Mangahuantag)", icon: "church", lat: -0.1743066, lng: -78.3681031 },
  { name: "Plaza Marquesina", icon: "shopping-bag", lat: -0.18733, lng: -78.3648621 },
  { name: "La Palma Polo Club", icon: "horse-head", lat: -0.1566802, lng: -78.3670696 },
  { name: "Arrayanes Country Club", icon: "golf-ball", lat: -0.1563804, lng: -78.3856113 },
  { name: "The Highlands School", icon: "graduation-cap", lat: -0.2107261, lng: -78.3540812 },
  { name: "Aeropuerto Mariscal Sucre", icon: "plane-departure", lat: -0.1244019, lng: -78.3598308 }
];
const km = (a, b) => { const R = 6371, r = Math.PI / 180, dLa = (b.lat - a.lat) * r, dLo = (b.lng - a.lng) * r;
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLo / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
let map;
function buildMap() {
  const LOT = { lat: C.lat, lng: C.lng };
  map = new maplibregl.Map({
    container: "map3d", center: [LOT.lng, LOT.lat], zoom: 15.6, pitch: 62, bearing: -20, maxPitch: 80, attributionControl: { compact: true },
    style: { version: 8, glyphs: "https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf",
      sources: {
        sat: { type: "raster", tiles: ["https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"], tileSize: 256, maxzoom: 19, attribution: "Imágenes © Esri" },
        dem: { type: "raster-dem", tiles: ["https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], encoding: "terrarium", tileSize: 256, maxzoom: 14, attribution: "Relieve © Mapzen" },
        omt: { type: "vector", url: "https://tiles.openfreemap.org/planet", attribution: "© OpenStreetMap" }
      },
      layers: [
        { id: "sat", type: "raster", source: "sat" },
        { id: "hill", type: "hillshade", source: "dem", paint: { "hillshade-exaggeration": .25, "hillshade-shadow-color": "#383838" } },
        { id: "bld", type: "fill-extrusion", source: "omt", "source-layer": "building", minzoom: 14, paint: { "fill-extrusion-color": "#ffffff", "fill-extrusion-opacity": .55, "fill-extrusion-height": ["coalesce", ["get", "render_height"], 6], "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0] } }
      ],
      terrain: { source: "dem", exaggeration: 1.6 }
    }
  });
  map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), "bottom-left");
  map.on("load", () => {
    try { map.setSky({ "sky-color": "#9fc6ef", "horizon-color": "#e9f2fb", "fog-color": "#ffffff", "sky-horizon-blend": .6, "horizon-fog-blend": .6, "fog-ground-blend": .4 }); } catch (_) {}
    map.addSource("route", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
    map.addLayer({ id: "route", type: "line", source: "route", paint: { "line-color": "#ffff00", "line-width": 4, "line-dasharray": [2, 1.5] } });
  });
  const el = document.createElement("div"); el.className = "lot-marker";
  new maplibregl.Marker({ element: el }).setLngLat([LOT.lng, LOT.lat])
    .setPopup(new maplibregl.Popup({ offset: 18 }).setHTML(`<b>Terreno · ${C.area}</b><br>Abdón Moya, Puembo`)).addTo(map);
  const list = $("#poiList");
  POIS.forEach(p => {
    p.d = km(LOT, p);
    const m = document.createElement("div"); m.className = "poi-marker"; m.innerHTML = `<i class="fi fi-rr-${p.icon}"></i>${p.name}`;
    new maplibregl.Marker({ element: m, anchor: "bottom" }).setLngLat([p.lng, p.lat]).addTo(map);
    const li = document.createElement("li");
    li.innerHTML = `<button><i class="fi fi-rr-${p.icon}"></i><span><b>${p.name}</b><small>≈ ${p.d.toFixed(1).replace(".", ",")} km en línea recta</small></span></button>`;
    const go = () => { stopOrbit(); $$("#poiList button").forEach(b => b.classList.remove("on")); li.firstChild.classList.add("on");
      map.getSource("route")?.setData({ type: "Feature", geometry: { type: "LineString", coordinates: [[LOT.lng, LOT.lat], [p.lng, p.lat]] } });
      const b = new maplibregl.LngLatBounds([LOT.lng, LOT.lat], [LOT.lng, LOT.lat]).extend([p.lng, p.lat]);
      map.fitBounds(b, { padding: { top: 90, bottom: 90, left: 60, right: innerWidth > 1000 ? 340 : 60 }, pitch: 55, duration: 2200, maxZoom: 16 }); };
    li.firstChild.onclick = go; m.onclick = go; list.appendChild(li);
  });
  let orbiting = false, raf;
  const orbit = () => { if (!orbiting) return; map.setBearing(map.getBearing() + .12); raf = requestAnimationFrame(orbit); };
  function stopOrbit() { orbiting = false; cancelAnimationFrame(raf); }
  $("#btnOrbit").onclick = () => { if (orbiting) return stopOrbit(); orbiting = true; map.easeTo({ center: [LOT.lng, LOT.lat], zoom: 16.4, pitch: 65, duration: 1200 }); setTimeout(orbit, 1250); };
  $("#btnHome").onclick = () => { stopOrbit(); map.getSource("route")?.setData({ type: "FeatureCollection", features: [] }); map.flyTo({ center: [LOT.lng, LOT.lat], zoom: 17.2, pitch: 60, bearing: -20, duration: 2000 }); };
  $("#btnTilt").onclick = () => map.easeTo({ pitch: map.getPitch() > 10 ? 0 : 62, duration: 900 });
  map.on("mousedown", stopOrbit); map.on("touchstart", stopOrbit);
  if (C.mapogEmbed) { $("#mapogBox").hidden = false; $("#mapogFrame").src = C.mapogEmbed; }
}

/* ---------- Videos: carrusel uno por uno ---------- */
function buildVideos() {
  const V = C.videos, stage = $("#vStage"), dots = $("#vDots"); let i = 0;
  V.forEach((_, k) => { const d = document.createElement("button"); d.setAttribute("aria-label", `Video ${k + 1}`); d.onclick = () => show(k); dots.appendChild(d); });
  function show(k) {
    $$("video", stage).forEach(v => v.pause());
    i = (k + V.length) % V.length; const v = V[i];
    stage.className = "vstage" + (v.wide ? " wide" : "") + (!v.src ? " soon" : "");
    if (!v.src) stage.innerHTML = `<div><i class="fi fi-rr-video-camera-alt"></i><h3>${v.title}</h3><p class="lead">Muy pronto: todo lo que necesitas saber del terreno.</p></div>`;
    else if (/youtube\.com\/embed/.test(v.src)) stage.innerHTML = `<iframe src="${v.src}" allowfullscreen title="${v.title}"></iframe>`;
    else stage.innerHTML = `<video src="${v.src}" poster="${v.poster}" controls playsinline preload="metadata" ${v.muted ? "muted loop" : ""}></video>`;
    $("#vTag").textContent = v.tag; $("#vTitle").textContent = v.title; $("#vCount").textContent = `${i + 1} / ${V.length}`;
    $$("button", dots).forEach((d, n) => d.classList.toggle("on", n === i));
  }
  $("#vPrev").onclick = () => show(i - 1); $("#vNext").onclick = () => show(i + 1);
  let x0 = null; stage.addEventListener("touchstart", e => x0 = e.touches[0].clientX, { passive: true });
  stage.addEventListener("touchend", e => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(i + (dx < 0 ? 1 : -1)); x0 = null; });
  show(0);
}

/* ---------- Galería por categorías ---------- */
const GALLERY = [
  { name: "Tomas aéreas", icon: "drone", items: [["03","Vista aérea del terreno"],["27","El lote desde el dron"],["01","Vista lateral"],["22","Panorámica del valle"],["02","El terreno y la casa"],["24","Vista cenital hacia la calle"],["25","Hacia la cordillera"],["23","Entorno residencial"],["26","El lote y sus vecinos"],["05","Vista cenital"],["04","Vista cenital del lote"]] },
  { name: "El terreno", icon: "mountains", items: [["09","Área libre con vista a la cordillera"],["10","Pendiente hacia la calle"],["06","Jardín con vista al valle"]] },
  { name: "La casa", icon: "house-chimney", items: [["19","Fachada y corredor"],["08","Casa existente"],["18","Ingreso principal"],["20","Corredor de madera"],["17","Fachada lateral"],["16","Portal y jardín"]] },
  { name: "Jardín y patios", icon: "tree", items: [["13","Jardín con árbol de molle"],["14","Sombra natural"],["15","Patio amplio"],["12","Patio de ingreso"],["11","Jardín y muro"],["07","Jardín lateral"]] }
];
let gCat = 0, gIdx = 0;
const gTabs = $("#gTabs"), gThumbs = $("#gThumbs");
GALLERY.forEach((c, k) => { const b = document.createElement("button"); b.setAttribute("role", "tab");
  b.innerHTML = `<i class="fi fi-rr-${c.icon}"></i>${c.name}<small>${c.items.length}</small>`; b.onclick = () => setCat(k); gTabs.appendChild(b); });
function setCat(k) {
  gCat = k; $$("button", gTabs).forEach((b, n) => b.classList.toggle("on", n === k));
  gThumbs.innerHTML = ""; GALLERY[k].items.forEach(([p, t], n) => { const b = document.createElement("button");
    b.innerHTML = `<img src="img/t${p}.jpg" alt="${t}" loading="lazy">`; b.onclick = () => setImg(n); gThumbs.appendChild(b); });
  setImg(0);
}
function setImg(n) {
  const it = GALLERY[gCat].items; gIdx = (n + it.length) % it.length; const [p, t] = it[gIdx];
  const img = $("#gImg"); img.style.opacity = 0; img.onload = () => img.style.opacity = 1; img.src = `img/${p}.jpg`; img.alt = t;
  $("#gCap").textContent = t; $("#gCount").textContent = `${gIdx + 1} / ${it.length}`;
  const th = $$("button", gThumbs); th.forEach((b, k) => b.classList.toggle("on", k === gIdx));
  if (th[gIdx]) gThumbs.scrollTo({ left: th[gIdx].offsetLeft - gThumbs.clientWidth / 2 + 60, behavior: "smooth" });
}
$("#gPrev").onclick = () => setImg(gIdx - 1); $("#gNext").onclick = () => setImg(gIdx + 1);
$("#gMain").onclick = () => openLb(gIdx);
const lb = $("#lightbox"), lbImg = $("img", lb); let cur = 0;
function openLb(i) { const it = GALLERY[gCat].items; cur = (i + it.length) % it.length; lbImg.src = `img/${it[cur][0]}.jpg`; lb.hidden = false; }
function closeLb() { lb.hidden = true; }
lb.addEventListener("click", e => { const n = e.target.closest("[data-lb]"); if (n) return openLb(cur + +n.dataset.lb); if (e.target === lb || e.target.closest("[data-lb-close]")) closeLb(); });
addEventListener("keydown", e => { if (lb.hidden) return; if (e.key === "ArrowRight") openLb(cur + 1); if (e.key === "ArrowLeft") openLb(cur - 1); });
setCat(0);

/* ---------- Contenido exclusivo: se carga al desbloquear y al llegar a la sección ---------- */
function initGated() {
  if (gatedInit) return; gatedInit = true;
  buildVideos();
  // carga diferida: se construye cuando la sección se acerca a la pantalla
  const lazy = (sel, fn) => { const el = $(sel); let done = false;
    const check = () => { if (done) return; const r = el.getBoundingClientRect(); if (r.top < innerHeight + 300 && r.bottom > -300) { done = true; removeEventListener("scroll", check); fn(); } };
    addEventListener("scroll", check, { passive: true }); check(); };
  lazy("#tour", buildTour);
  lazy("#mapa3d", buildMap);
}
if (unlocked()) initGated();
})();
