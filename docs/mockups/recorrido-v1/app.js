"use strict";

const pages = [
  ["home", "Home", "049-home-maqueta"],
  ["explorar", "Explorar", "050-explorar-maqueta"],
  ["zonas", "Zonas", "051-zonas-maqueta"],
  ["mapas", "Mapas", "052-mapas-maqueta"],
  ["imperdibles", "Imperdibles", "053-imperdibles-maqueta"],
  ["dormir", "Dormir", "054-dormir-maqueta"],
  ["travesia", "Travesía", "055-travesia-maqueta"],
];
const regions = [
  { slug: "quebrada", name: "Quebrada de Humahuaca", short: "Quebrada", image: "purmamarca", title: "Pueblos que dan ganas de quedarse.", copy: "Arrancá por Purmamarca, seguí por Tilcara y dejá tiempo para caminar. Entre un pueblo y otro, los cerros también son parte del viaje.", practical: "La RN9 conecta varios pueblos. Para llegar a miradores y senderos, revisá también el último tramo." },
  { slug: "valles", name: "Valles Centrales", short: "Valles", image: "v02", title: "Un poco de verde, cerca de la ciudad.", copy: "Desde San Salvador podés acercarte a Yala o al valle de Reyes. Si te gusta caminar junto al agua, por acá tenés por dónde empezar.", practical: "Consultá cómo llegar al acceso y las condiciones del camino antes de salir hacia las lagunas o las termas." },
  { slug: "yungas", name: "Yungas", short: "Yungas", image: "y01", title: "Acá Jujuy se vuelve selva.", copy: "Cambiá los cerros secos por senderos entre árboles. Calilegua y los pueblos de montaña tienen otro ritmo: vale la pena hacerles lugar en el viaje.", practical: "Las lluvias cambian caminos y senderos. Coordiná los traslados locales y consultá las condiciones de visita." },
  { slug: "puna", name: "Puna", short: "Puna", image: "p04", title: "Más cielo. Más silencio.", copy: "Salinas, lagunas y pueblos separados por grandes distancias. Vení con tiempo: en la Puna, la altura también marca el paso.", practical: "Dale tiempo al cuerpo para aclimatarse. Organizá ida y regreso antes de salir a lugares alejados." },
];
const editorial = ["cerro-siete-colores", "pucara-de-tilcara", "serrania-del-hornocal", "salinas-grandes", "lagunas-de-yala", "parque-nacional-calilegua"];
const icons = {
  arrow: '<path d="M4 12h15m-6-6 6 6-6 6"/>',
  search: '<circle cx="10" cy="10" r="6"/><path d="m15 15 5 5"/>',
  pin: '<path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/>',
  bus: '<rect x="5" y="3" width="14" height="16" rx="3"/><path d="M5 11h14M8 19v2m8-2v2M8 6h8"/><circle cx="8" cy="15" r="1"/><circle cx="16" cy="15" r="1"/>',
  bed: '<path d="M3 5v16m18-10v10M3 17h18M3 10h15a3 3 0 0 1 3 3v4M6 10V7h5v3"/>',
  star: '<path d="m12 3 2.7 5.7 6.3.9-4.5 4.5 1 6.3-5.5-3-5.5 3 1-6.3L3 9.6l6.3-.9Z"/>',
};
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.arrow}</svg>`;
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const normalized = (text) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const $ = (selector) => document.querySelector(selector);
let data, page = "home", query = new URLSearchParams(), viewState = "normal", map, markers = [], day = 0, undo = null;
let plan = { days: [["cerro-siete-colores", "pucara-de-tilcara"], ["serrania-del-hornocal"]], start: "2026-12-05", end: "2026-12-06", arrival: "terminal", interest: "paisaje" };
const place = (slug) => data.places.find(p => p.slug === slug);
const region = (slug) => regions.find(r => r.slug === slug);
const link = (route, text, cls = "btn", extra = "") => `<a class="${cls}" href="#${route}" ${extra}>${text}${icon("arrow")}</a>`;

function credit(key) {
  const p = data.photos[key];
  return p ? `<figcaption class="photo-credit"><a href="${esc(p.source)}" target="_blank" rel="noopener noreferrer">${esc(p.author)} · ${esc(p.license)}</a></figcaption>` : "";
}
function photo(key, alt, cls = "", eager = false) {
  const p = data.photos[key];
  return p ? `<figure class="photo ${cls}"><a href="${esc(p.source)}" target="_blank" rel="noopener noreferrer" aria-label="Ver fotografía original: ${esc(alt)}"><img src="${p.src}" alt="${esc(alt)}" width="800" height="530" loading="${eager ? "eager" : "lazy"}"></a>${credit(key)}</figure>` :
    `<div class="photo-missing">${icon("pin")}<span>Conocé el lugar y cómo llegar.<br>Fotografía por incorporar.</span></div>`;
}
function header() {
  return `<header class="site-header wrap"><a class="brand" href="#home" aria-label="JujuyGo, inicio"><img src="assets/logo.png" alt="JujuyGo" width="148" height="64"></a>
    <button class="menu-toggle" aria-expanded="false" aria-controls="site-nav" type="button">Menú</button>
    <nav class="site-nav" id="site-nav" aria-label="Principal">${pages.map(([id, label]) => `<a href="#${id}"${page === id ? ' aria-current="page"' : ""}>${label}</a>`).join("")}</nav>
    ${link("travesia", "Planificá tu viaje", "btn rust")}</header>`;
}
function footer() {
  return `<footer class="site-footer"><div class="wrap footer-content"><a href="#home" class="brand" aria-label="JujuyGo, inicio"><img src="assets/logo-claro.png" alt="JujuyGo" width="140" height="64"></a><p>Turismo de Jujuy, con identidad.</p><div class="footer-links"><a href="#explorar">Explorá Jujuy</a><a href="#mapas">Cómo moverte</a><a href="#travesia">Tu travesía</a><button class="text-link" data-doc="contenido-pendiente.md">Sobre esta propuesta</button></div></div></footer>`;
}
function band() {
  return `<section class="trip-band dark section"><div class="wrap"><div><h2>Armá tu travesía</h2><p>Elegí los lugares que te dieron ganas de conocer. Después, organizalos a tu ritmo.</p>${link("travesia", "Planificá tu viaje", "btn rust")}</div></div></section>`;
}
function regionsMarkup(buttons = false) {
  return regions.map(r => `<div>${buttons ? `<button class="region-cover" data-region="${r.slug}" aria-pressed="${(query.get("zona") || "quebrada") === r.slug}">` : `<a class="region-cover" href="#zonas?zona=${r.slug}">`}<img src="${data.photos[r.image].src}" alt="" width="320" height="340" loading="lazy"><h3>${r.name}</h3>${icon("arrow")}${buttons ? "</button>" : "</a>"}${credit(r.image)}</div>`).join("");
}
function mapElement(large = false) {
  return `<div class="map-box${large ? " large" : ""}" id="map" role="region" aria-label="Mapa de lugares de Jujuy"></div><div class="map-legend"><span><i class="legend-dot"></i>Lugares para conocer</span><span>Imágenes satelitales Esri</span></div>`;
}
function statePanel() {
  if (viewState === "normal") return "";
  if (viewState === "loading") return `<section class="state-panel" role="status" aria-busy="true"><h2>Estamos buscando los lugares…</h2><div class="skeleton"></div><div class="skeleton short"></div><p>Enseguida vas a poder seguir organizando tu viaje.</p></section>`;
  if (viewState === "empty") return `<section class="state-panel"><h2>Todavía no hay opciones para mostrar.</h2><p>Podés volver al catálogo completo y elegir otro lugar para empezar.</p><button class="btn" data-retry>Ver todas las opciones ${icon("arrow")}</button></section>`;
  return `<section class="state-panel" role="alert"><h2>No pudimos cargar esta información.</h2><p>Revisá tu conexión e intentá de nuevo. Tu borrador de viaje sigue guardado en este navegador.</p><button class="btn" data-retry>Volver a intentar ${icon("arrow")}</button></section>`;
}
function home() {
  const options = data.places.map(p => `<option value="${p.slug}">${esc(p.localidad)} · ${esc(p.name)}</option>`).join("");
  return `${header()}<section class="hero home-hero"><img class="hero-bg" src="assets/ruta.webp" alt="La RN52 entre los cerros de la Cuesta de Lipán" width="1920" height="1280" fetchpriority="high">
    <div class="wrap"><div class="hero-copy"><div class="eyebrow">Viajá por Jujuy</div><h1>Jujuy se descubre.<br><em>También se puede<br>recorrer sin auto.</em></h1><p>Encontrá cómo llegar a los lugares que querés conocer.</p>
    <form class="route-search" id="route-search"><label>Desde<select name="origin"><option value="terminal-ssj">San Salvador de Jujuy</option><option value="tilcara">Tilcara</option><option value="humahuaca">Humahuaca</option></select></label><label>Hasta<select name="destination" required ${viewState !== "normal" ? "disabled" : ""}><option value="">Elegí un lugar</option>${options}</select></label><button class="btn rust" aria-label="Buscar cómo llegar" ${viewState !== "normal" ? "disabled" : ""}>${icon("search")}</button></form>
    <div class="transport-note">${icon("bus")}<span>Consultá las opciones de transporte disponibles.<br>Horarios sujetos a verificación de la fuente.</span></div></div></div>
    <svg class="torn" viewBox="0 0 1200 24" preserveAspectRatio="none" aria-hidden="true"><path fill="currentColor" d="M0 8 40 6 75 11 110 8 155 14 210 10 250 16 310 12 370 17 420 12 480 19 530 16 590 22 650 15 710 19 770 13 830 17 890 11 950 16 1010 8 1070 12 1140 6 1200 10V24H0Z"/></svg>
    </section><div class="wrap hero-credit">${credit("ruta")}</div>
    <main id="contenido"><section class="wrap section">${viewState !== "normal" ? statePanel() : `<div class="map-intro"><div><div class="eyebrow">Explorá Jujuy</div><h2>Un mapa,<br>mil caminos</h2><p>Descubrí rutas, paradas y localidades para planificar tu viaje de forma simple.</p>${link("mapas", "Abrir mapa")}</div><div>${mapElement()}</div><aside class="yapa"><div class="eyebrow">${icon("star")} Yapa para tu viaje</div>${photo("tilcara", "Pucará de Tilcara")}<div><h3>Pucará de Tilcara</h3><p>Una caminata entre historia y cerros, cerca del pueblo.</p><button class="text-link" data-detail="pucara-de-tilcara">Conocer el lugar ${icon("arrow")}</button></div></aside></div>`}</section>
    <section class="wrap region-strip"><div class="intro"><div class="eyebrow">Descubrí Jujuy</div><h2>Sus regiones,<br>una experiencia</h2><p>Paisajes únicos, cultura viva y tradiciones que inspiran.</p><div class="actions">${link("zonas", "Conocer las zonas", "btn outline")}</div></div><div class="region-grid">${regionsMarkup()}</div></section>
    <div class="duo"><section class="sleep-band"><img class="band-photo" src="${data.photos.purmamarca.src}" alt="Purmamarca al pie de los cerros" loading="lazy"><div><h2>¿Dónde dormir?</h2><p>Elegí en qué pueblo hacer base para lo que querés conocer.</p>${link("dormir", "Ver opciones")}</div></section><section class="trip-band dark"><div><h2>Armá tu travesía</h2><p>Elegí tus destinos, organizá tu recorrido y guardá tu itinerario.</p>${link("travesia", "Planificá tu viaje", "btn rust")}</div></section></div><div class="wrap">${credit("purmamarca")}</div></main>${footer()}`;
}
function regionOptions(selected = "") {
  return `<option value="">Todo Jujuy</option>${regions.map(r => `<option value="${r.slug}" ${selected === r.slug ? "selected" : ""}>${r.short}</option>`).join("")}`;
}
function card(p, i = 0) {
  return `<article class="place-card"><span class="place-num">${String(i + 1).padStart(2, "0")}</span><div class="place-info"><p class="town">${esc(p.localidad)} · ${region(p.zone).short}</p><h3>${esc(p.name)}</h3><p class="place-desc">${esc(p.description)}</p><div class="actions"><button class="text-link" data-detail="${p.slug}">Conocer el lugar ${icon("arrow")}</button><button class="text-link" data-add="${p.slug}">Sumar a mi travesía</button></div></div>${photo(p.image, p.name, "place-photo")}</article>`;
}
function ridge() {
  return `<svg class="ridge" viewBox="0 0 1200 44" preserveAspectRatio="none" aria-hidden="true"><path d="M0 44V26l55-12 50 15 75-22 60 19 85-10 55 17 95-24 70 21 75-9 80 23 75-17 95 19 85-13 100 21 80-15 90 17V44Z" fill="currentColor"/></svg>`;
}
function zoneBands() {
  return `<div class="zone-bands">${regions.map((r, i) => `<a class="zone-band" href="#zonas?zona=${r.slug}" style="--band:url('${data.photos[r.image].src}')"><div class="zone-band-copy"><span class="zone-num">0${i + 1}</span><h2>${r.name}</h2><p>${r.title}</p><span class="zone-enter">Conocer ${r.short} ${icon("arrow")}</span></div></a>`).join("")}</div>${ridge()}`;
}
function emptyResults() {
  return `<section class="state-panel"><h2>No encontramos lugares con esos filtros.</h2><p>Probá con otra localidad o volvé a mirar todo Jujuy.</p><button class="btn outline" data-clear>Limpiar filtros</button></section>`;
}
function filteredPlaces() {
  const q = normalized(query.get("q") || "");
  return data.places.filter(p => (!query.get("zona") || p.zone === query.get("zona")) && normalized(`${p.name} ${p.localidad}`).includes(q));
}
function exploreResults() {
  const list = filteredPlaces();
  return `<p class="result-count" role="status">${list.length} ${list.length === 1 ? "lugar para conocer" : "lugares para conocer"}</p>${list.length ? `<div class="place-list">${list.map((p, i) => card(p, i)).join("")}</div>` : emptyResults()}`;
}
function explore() {
  return `${header()}<main id="contenido"><section class="wrap page-heading"><div class="intro"><div class="eyebrow">Explorar</div><h1>¿Qué te gustaría conocer?</h1><p>Un pueblo para caminar, un cerro para mirar un rato o un sendero entre árboles. Buscá el lugar que te dé ganas de salir.</p></div></section>${ridge()}<section class="wrap section"><div class="filters"><label>Nombre o localidad<input id="search-places" type="search" placeholder="Probá con Tilcara, Yala, Salinas…" value="${esc(query.get("q") || "")}"></label><label>Región<select id="filter-zone">${regionOptions(query.get("zona"))}</select></label><button class="btn outline" data-clear>Limpiar filtros</button></div><div id="explore-results">${viewState === "normal" ? exploreResults() : statePanel()}</div></section>${band()}</main>${footer()}`;
}
function zones() {
  const r = region(query.get("zona")) || regions[0];
  const places = data.places.filter(p => p.zone === r.slug);
  return `${header()}<main id="contenido"><section class="wrap page-heading"><div class="intro"><div class="eyebrow">Las regiones</div><h1>Cuatro paisajes.<br>Muchas formas de vivirlos.</h1><p>En pocos kilómetros, todo cambia. Elegí por dónde empezar y descubrí qué te espera en cada región.</p></div></section>${viewState !== "normal" ? statePanel() : zoneBands()}<section class="wrap section" id="region-detail"><div class="zone-story"><div><div class="eyebrow">${r.name}</div><h2>${r.title}</h2><p>${r.copy}</p><p class="muted">${r.practical}</p><div class="actions">${link(`mapas?zona=${r.slug}`, "Ver región en mapa", "btn outline")}</div></div>${photo(r.image, r.name)}</div><h2>Para conocer en ${r.short}</h2><p class="result-count">${places.length} lugares del catálogo</p><div class="place-list">${places.map((p, i) => card(p, i)).join("")}</div></section>${band()}</main>${footer()}`;
}
function mapDetail(p) {
  return p ? `<div class="map-detail">${photo(p.image, p.name)}<div><div class="eyebrow">${esc(p.localidad)}</div><h3>${esc(p.name)}</h3><p>${esc(p.access)}</p><div class="actions"><button class="text-link" data-detail="${p.slug}">Ver lugar ${icon("arrow")}</button><button class="btn outline" data-add="${p.slug}">Sumar a mi travesía</button></div></div></div>` : `<p class="plan-message">Elegí un lugar en el mapa o en la lista para conocer su acceso.</p>`;
}
function maps() {
  const list = data.places.filter(p => !query.get("zona") || p.zone === query.get("zona"));
  const selected = place(query.get("lugar")) || list[0];
  return `${header()}<main id="contenido"><section class="wrap page-heading"><div class="intro"><div class="eyebrow">Mapas</div><h1>Ubicá tu próximo destino.</h1><p>Mirá dónde queda, qué hay cerca y cómo se llega al último tramo.</p></div></section>${ridge()}<div class="wrap">${viewState !== "normal" ? statePanel() : `<div class="map-layout"><aside class="map-sidebar"><label>Región<select id="map-zone">${regionOptions(query.get("zona"))}</select></label><div class="layer-note"><label><input type="checkbox" checked id="show-places"> Lugares para conocer</label><label><input type="checkbox" disabled> Paradas de transporte</label><p>La capa de paradas queda pendiente de verificar sus coordenadas.</p></div><div class="map-list">${list.map((p,i) => `<button class="map-row" data-map-place="${p.slug}" aria-pressed="${selected?.slug === p.slug}"><strong>${i + 1}. ${esc(p.name)}</strong><span>${esc(p.localidad)}</span></button>`).join("")}</div></aside><div class="map-main">${mapElement(true)}<div id="map-selection">${mapDetail(selected)}</div></div></div>`}</div></main>${footer()}`;
}
function mustSee() {
  const list = editorial.map(place).filter(p => p && (!query.get("zona") || p.zone === query.get("zona")));
  return `${header()}<main id="contenido"><section class="hero editorial-hero"><img class="hero-bg" src="${data.photos.q09.src}" alt="Los pliegues de colores de la Serranía del Hornocal" width="1280" height="850"><div class="wrap"><div class="eyebrow">Imperdibles</div><h1>Hay lugares que se quedan con vos.</h1><p>Si es tu primera vez en Jujuy, podés empezar por acá. Después, hacé lugar para lo que aparezca en el camino.</p></div></section><div class="wrap">${credit("q09")}</div>${ridge()}<section class="wrap section"><div class="filters"><label>Elegí una región<select id="editorial-zone">${regionOptions(query.get("zona"))}</select></label><p>Una selección para empezar tu viaje.</p></div>${viewState !== "normal" ? statePanel() : list.map(p => `<article class="editorial-row">${photo(p.image,p.name)}<div><div class="eyebrow">${esc(p.localidad)} · ${region(p.zone).short}</div><h2>${esc(p.name)}</h2><p>${esc(p.description)}</p><p class="practical">${esc(p.access)}</p><div class="actions"><button class="btn outline" data-add="${p.slug}">Sumar a mi travesía ${icon("arrow")}</button><button class="text-link" data-detail="${p.slug}">Conocer el lugar</button></div></div></article>`).join("")}</section>${band()}</main>${footer()}`;
}
function sleepResults() {
  const zone = query.get("zona"), town = query.get("localidad"), type = query.get("tipo");
  const list = data.hotels.filter(h => (!zone || h.zone === zone) && (!town || h.town === town) && (!type || h.type === type));
  return `<p class="result-count" role="status">${list.length} alojamientos en el catálogo de consulta</p>${list.length ? list.map(h => `<article class="hotel-row"><div><h3>${esc(h.name)}</h3><p>${esc(h.town)} · ${h.type === "posada" ? "Posada" : "Hotel"}</p><p class="verification">Datos por verificar</p><p>Fuente y contacto pendientes de confirmar.</p><a class="text-link" href="#explorar?q=${encodeURIComponent(h.town)}">Qué conocer en ${esc(h.town)} ${icon("arrow")}</a></div><button disabled>Contacto no disponible</button></article>`).join("") : `<section class="state-panel"><h2>No hay alojamientos cargados para esta selección.</h2><p>Probá otra localidad o mirá todas las opciones del catálogo.</p><button class="btn outline" data-clear>Limpiar filtros</button></section>`}`;
}
function sleep() {
  return `${header()}<main id="contenido"><section class="hero editorial-hero"><img class="hero-bg" src="${data.photos.purmamarca.src}" alt="Purmamarca, localidad para hacer base en la Quebrada" width="1280" height="850"><div class="wrap"><div class="eyebrow">Dormir · Purmamarca, Quebrada</div><h1>Elegí dónde termina tu día.</h1><p>Quedarte en un pueblo también es una forma de conocerlo. Mirá dónde hacer base para tu próximo recorrido.</p></div></section><div class="wrap">${credit("purmamarca")}</div>${ridge()}<section class="wrap"><div class="filters"><label>Región<select id="sleep-zone">${regionOptions(query.get("zona"))}</select></label><label>Localidad<select id="sleep-town"><option value="">Todas las localidades</option>${(query.get("zona") && query.get("zona") !== "quebrada" ? [] : ["Purmamarca","Tilcara","Huacalera"]).map(t => `<option ${query.get("localidad") === t ? "selected" : ""}>${t}</option>`).join("")}</select></label><label>Tipo<select id="sleep-type"><option value="">Todos</option><option value="hotel" ${query.get("tipo") === "hotel" ? "selected" : ""}>Hotel</option><option value="posada" ${query.get("tipo") === "posada" ? "selected" : ""}>Posada</option></select></label><button class="btn outline" data-clear>Limpiar filtros</button></div><div class="sleep-layout"><div id="sleep-results">${viewState === "normal" ? sleepResults() : statePanel()}</div><aside class="advice"><h3>Primero el recorrido.<br>Después, la base.</h3><p>Si querés conocer el Pucará y caminar por Tilcara, podés buscar dónde quedarte en el mismo pueblo.</p><p>Antes de elegir alojamiento, consultá el acceso, el contacto y las condiciones directamente.</p><div class="actions">${link("travesia","Mirar mi travesía","btn outline")}</div></aside></div></section></main>${footer()}`;
}
function tripEvents() {
  return plan.days[day].length ? plan.days[day].map((slug,i) => {
    const p = place(slug);
    return `<article class="trip-event"><span class="step-number">${i+1}</span>${p.image ? `<img src="${data.photos[p.image].src}" alt="${esc(p.name)}" width="96" height="96">` : `<span></span>`}<div><h3>${esc(p.name)}</h3><p>${esc(p.localidad)} · Acceso por confirmar</p>${p.image ? credit(p.image) : ""}<div class="event-controls"><button data-move="${i}" data-direction="-1" ${i === 0 ? "disabled" : ""} aria-label="Subir ${esc(p.name)}">Subir</button><button data-move="${i}" data-direction="1" ${i === plan.days[day].length-1 ? "disabled" : ""} aria-label="Bajar ${esc(p.name)}">Bajar</button><button data-remove="${i}" aria-label="Quitar ${esc(p.name)}">Quitar</button><button data-detail="${p.slug}">Ver lugar</button></div></div></article>`;
  }).join("") : `<section class="state-panel"><h2>Este día está por armar.</h2><p>Sumá un lugar desde el selector o andá a Explorar para buscar ideas.</p>${link("explorar","Explorar lugares","btn outline")}</section>`;
}
function trip() {
  return `${header()}<main id="contenido"><section class="trip-title"><div class="wrap"><h1>Armá tu travesía.</h1><p>Elegí por dónde empezar. El resto, paso a paso.</p></div></section>${ridge()}<div class="wrap">${viewState !== "normal" ? statePanel() : `<form id="trip-form" class="trip-config"><label>Desde<input type="date" name="start" value="${esc(plan.start)}" required></label><label>Hasta<input type="date" name="end" value="${esc(plan.end)}" min="${esc(plan.start)}" required></label><label>¿Cómo llegás?<select name="arrival">${[["terminal","En colectivo"],["avion","En avión"],["auto","En auto"]].map(([id,n]) => `<option value="${id}" ${plan.arrival === id ? "selected" : ""}>${n}</option>`).join("")}</select></label><label>¿Qué te gusta más?<select name="interest">${[["paisaje","Paisajes y naturaleza"],["cultura","Pueblos e historia"],["aventura","Caminar y explorar"]].map(([id,n]) => `<option value="${id}" ${plan.interest === id ? "selected" : ""}>${n}</option>`).join("")}</select></label></form>
    <p class="muted">Borrador de demostración · Dos días para probar la organización. No confirma horarios ni conexiones.</p>
    <div class="trip-layout"><section><div class="day-tabs" aria-label="Elegir día">${plan.days.map((_,i) => `<button data-day="${i}" aria-pressed="${i === day}">Día ${i+1}</button>`).join("")}</div><h2>Tu recorrido del día ${day+1}</h2><div id="trip-events">${tripEvents()}</div><form class="add-stop" id="add-stop"><label>Sumar otro lugar<select name="place" required><option value="">Elegí un destino</option>${data.places.map(p => `<option value="${p.slug}">${esc(p.name)}</option>`).join("")}</select></label><button class="btn outline">Agregar ${icon("arrow")}</button></form></section><aside>${mapElement()}<section class="trip-summary"><h3>Antes de salir</h3><p>El recorrido tiene <strong>${plan.days[day].length} lugares</strong> en este día.</p><p>Falta consultar traslados, accesos y regreso. Un lugar en el mapa no garantiza una conexión.</p><button class="btn rust" data-check-plan>Revisar conexiones ${icon("arrow")}</button><button class="btn outline" data-save-plan>Guardar borrador</button><div id="plan-feedback" role="status"></div></section></aside></div>`}</div></main>${footer()}`;
}

function notify(message, canUndo = false) {
  const node = $("#notice");
  node.innerHTML = `${esc(message)}${canUndo ? '<button data-undo>Deshacer</button>' : ""}`;
  node.hidden = false;
}
function updateQuery(key, value, rerender = true) {
  if (value) query.set(key, value); else query.delete(key);
  history.replaceState(null, "", `#${page}${query.size ? "?" + query : ""}`);
  if (rerender) render();
}
function render() {
  const focusedId = document.activeElement?.id;
  if (map) { map.remove(); map = null; markers = []; }
  document.title = `${pages.find(p => p[0] === page)?.[1] || "Home"} · JujuyGo · Maqueta`;
  $("#app").innerHTML = ({ home, explorar: explore, zonas: zones, mapas: maps, imperdibles: mustSee, dormir: sleep, travesia: trip }[page] || home)();
  if ($("#map")) buildMap();
  if (focusedId) document.getElementById(focusedId)?.focus({ preventScroll: true });
}
function navigate() {
  const [route, params = ""] = location.hash.slice(1).split("?");
  page = pages.some(p => p[0] === route) ? route : "home";
  query = new URLSearchParams(params);
  viewState = "normal"; $("#review-state").value = "normal";
  if (query.has("zona") && !region(query.get("zona"))) query.delete("zona");
  if ($("#detail").open) $("#detail").close();
  $("#notice").hidden = true;
  render();
  if (page === "zonas" && query.has("zona")) $("#region-detail")?.scrollIntoView();
  else window.scrollTo(0, 0);
}
function buildMap() {
  if (!window.L) { $("#map").innerHTML = '<p class="plan-message">No se pudo abrir el mapa. Podés consultar los lugares desde Explorar.</p>'; return; }
  let points = page === "travesia" ? plan.days[day].map(place) :
    data.places.filter(p => (!query.get("zona") || p.zone === query.get("zona")) && (page !== "home" || p.zone === "quebrada"));
  points = points.filter(p => p && Number.isFinite(p.lat) && Number.isFinite(p.lng));
  map = L.map("map", { scrollWheelZoom: false }).setView([-23.6,-65.4],8);
  const tiles = L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: 18, attribution: 'Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, GIS User Community' }).addTo(map);
  tiles.on("tileerror", () => {
    if (!$("#map .map-warning")) $("#map").insertAdjacentHTML("beforeend", '<div class="map-warning" role="status">No se pudo cargar parte del mapa. Los lugares siguen disponibles en la lista.</div>');
  });
  points.forEach((p,i) => {
    const marker = L.marker([p.lat,p.lng], { title: p.name, alt: p.name, icon: L.divIcon({ className: "map-pin", html: `${i+1}`, iconSize: [44,44], iconAnchor: [22,22] }) }).addTo(map);
    marker.on("click", () => page === "mapas" ? selectMapPlace(p.slug) : showDetail(p.slug));
    marker.bindTooltip(p.name, { direction: "top", offset: [0,-20] });
    markers.push(marker);
  });
  if (points.length) map.fitBounds(points.map(p => [p.lat,p.lng]), { padding: [40,40], maxZoom: 11, animate: false });
  if (page === "mapas" && query.get("lugar")) selectMapPlace(query.get("lugar"), false);
}
function selectMapPlace(slug, pan = true) {
  const p = place(slug);
  if (!p) return;
  updateQuery("lugar", slug, false);
  $("#map-selection").innerHTML = mapDetail(p);
  document.querySelectorAll("[data-map-place]").forEach(el => el.setAttribute("aria-pressed", String(el.dataset.mapPlace === slug)));
  if (pan && map) map.setView([p.lat,p.lng], Math.max(map.getZoom(), 10), { animate: false });
}
let dialogTrigger;
function openDialog(html) {
  if (!$("#detail").open) dialogTrigger = document.activeElement;
  $("#dialog-content").innerHTML = html;
  $("#detail").showModal();
  $("#detail").scrollTop = 0;
  $(".dialog-close").focus();
}
function showDetail(slug) {
  const p = place(slug);
  if (!p) return;
  openDialog(`${photo(p.image,p.name,"dialog-photo",true)}<div class="eyebrow">${esc(p.localidad)} · ${region(p.zone).short}</div><h2 id="dialog-title">${esc(p.name)}</h2><p>${esc(p.description)}</p><div class="facts"><span>${p.altitude.toLocaleString("es-AR")} m de altitud aproximada</span></div><h3>Cómo llegar</h3><p>${esc(p.access)}</p><h3>Cuándo ir</h3><p>${esc(p.season)}</p><div class="actions"><button class="btn rust" data-add="${p.slug}">Sumar a mi travesía ${icon("arrow")}</button>${link(`mapas?lugar=${p.slug}&zona=${p.zone}`,"Ver en mapa","btn outline")}</div>`);
}
async function showDocument(path, title) {
  try {
    const response = await fetch(path);
    if (!response.ok) throw new Error("Documento no disponible");
    const text = await response.text();
    openDialog(`<h2 id="dialog-title">${esc(title)}</h2><div class="doc-text">${esc(text)}</div>`);
  } catch { notify("No se pudo abrir el documento. Está disponible en docs/maquetas-2026-11."); }
}
function addPlace(slug) {
  if (!place(slug)) return;
  if (plan.days[day].includes(slug)) { notify("Este lugar ya está en el día elegido."); return; }
  plan.days[day].push(slug);
  if ($("#detail").open) $("#detail").close();
  if (page === "travesia") render();
  notify(`Agregaste ${place(slug).name} al día ${day+1}. Podés verlo en Travesía.`);
}
function savePlan() {
  const form = $("#trip-form");
  const start = form?.elements.start, end = form?.elements.end;
  if (start && end) {
    end.setCustomValidity(end.value < start.value ? "La fecha final debe ser igual o posterior al inicio." : "");
    if (!form.reportValidity()) return;
  }
  try {
    localStorage.setItem("jujuygo-maqueta-v1", JSON.stringify(plan));
    $("#plan-feedback").innerHTML = '<p class="plan-message">Borrador guardado en este navegador. No confirma conexiones.</p>';
  } catch { $("#plan-feedback").innerHTML = '<p class="plan-message">No se pudo guardar. Tu edición sigue disponible; probá habilitar el almacenamiento del navegador.</p>'; }
}
document.addEventListener("click", (event) => {
  const el = event.target.closest("button");
  if (!el) return;
  if (el.matches(".menu-toggle")) {
    const open = el.getAttribute("aria-expanded") !== "true";
    el.setAttribute("aria-expanded", String(open)); $("#site-nav").classList.toggle("is-open",open);
  }
  if (el.matches(".dialog-close")) $("#detail").close();
  if (el.dataset.detail) showDetail(el.dataset.detail);
  if (el.dataset.add) addPlace(el.dataset.add);
  if (el.dataset.region) updateQuery("zona",el.dataset.region);
  if (el.dataset.mapPlace) selectMapPlace(el.dataset.mapPlace);
  if (el.hasAttribute("data-clear")) { query = new URLSearchParams(); history.replaceState(null,"",`#${page}`); render(); }
  if (el.hasAttribute("data-retry")) { viewState = "normal"; $("#review-state").value = "normal"; render(); }
  if (el.dataset.doc) showDocument(`/documentos/${el.dataset.doc}`, "Sobre esta propuesta");
  if (el.hasAttribute("data-day")) { day = Number(el.dataset.day); render(); }
  if (el.hasAttribute("data-remove")) {
    const index = Number(el.dataset.remove), slug = plan.days[day].splice(index,1)[0];
    undo = { day, index, slug }; render(); notify("Quitaste el lugar del día.",true);
  }
  if (el.hasAttribute("data-undo") && undo) {
    plan.days[undo.day].splice(undo.index,0,undo.slug); undo = null;
    render(); $("#notice").hidden = true;
  }
  if (el.hasAttribute("data-move")) {
    const from = Number(el.dataset.move), to = from + Number(el.dataset.direction);
    if (to >= 0 && to < plan.days[day].length) {
      [plan.days[day][from],plan.days[day][to]] = [plan.days[day][to],plan.days[day][from]];
      render();
      document.querySelector(`[data-move="${to}"]:not(:disabled)`)?.focus();
    }
  }
  if (el.hasAttribute("data-save-plan")) savePlan();
  if (el.hasAttribute("data-check-plan")) $("#plan-feedback").innerHTML = '<p class="plan-message">Conexiones pendientes. Esta maqueta no consulta horarios: la versión final revisará ida, accesos y regreso con la fuente disponible. Podés guardar el borrador.</p>';
});
document.addEventListener("submit", event => {
  if (event.target.id === "route-search") {
    event.preventDefault();
    const values = new FormData(event.target), p = place(values.get("destination"));
    if (p) location.hash = `mapas?lugar=${p.slug}&zona=${p.zone}&origen=${encodeURIComponent(values.get("origin"))}`;
  }
  if (event.target.id === "add-stop") { event.preventDefault(); addPlace(new FormData(event.target).get("place")); }
  if (event.target.id === "trip-form") event.preventDefault();
});
document.addEventListener("input", event => {
  if (event.target.id === "search-places") {
    updateQuery("q",event.target.value,false);
    $("#explore-results").innerHTML = exploreResults();
  }
});
document.addEventListener("change", event => {
  const el = event.target;
  if (el.id === "review-state") { viewState = el.value; render(); }
  if (["filter-zone","map-zone","editorial-zone","sleep-zone"].includes(el.id)) {
    if (el.id === "sleep-zone") query.delete("localidad");
    if (el.id === "map-zone") query.delete("lugar");
    updateQuery("zona",el.value);
  }
  if (el.id === "sleep-town") updateQuery("localidad",el.value);
  if (el.id === "sleep-type") updateQuery("tipo",el.value);
  if (el.id === "show-places" && map) markers.forEach(m => el.checked ? m.addTo(map) : map.removeLayer(m));
  if (el.closest("#trip-form")) {
    plan[el.name] = el.value;
    if (el.name === "start") $("#trip-form").elements.end.min = el.value;
    $("#trip-form").elements.end.setCustomValidity("");
    $("#plan-feedback").innerHTML = "";
  }
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $(".menu-toggle")?.getAttribute("aria-expanded") === "true") {
    $(".menu-toggle").setAttribute("aria-expanded","false"); $("#site-nav").classList.remove("is-open"); $(".menu-toggle").focus();
  }
});
$("#detail").addEventListener("close", () => { if (dialogTrigger?.isConnected) dialogTrigger.focus(); });
$("#show-spec").addEventListener("click", () => showDocument(`/specs/${pages.find(p => p[0] === page)[2]}.spec.md`,"SPEC de esta pantalla"));
$("#show-plan").addEventListener("click", () => {
  openDialog('<h2 id="dialog-title">Plan y pruebas</h2><p>Las maquetas tienen contenido, contratos y una secuencia de implementación.</p><div class="actions"><button class="btn" data-doc="plan.md">Plan de implementación</button><button class="btn outline" data-doc="pruebas.md">Plan de pruebas</button><button class="btn outline" data-doc="inventario.md">Qué existe hoy</button></div>');
});
window.addEventListener("hashchange",navigate);
fetch("data.json").then(response => {
  if (!response.ok) throw new Error("Catálogo no disponible");
  return response.json();
}).then(payload => {
  data = payload;
  try {
    const saved = JSON.parse(localStorage.getItem("jujuygo-maqueta-v1"));
    if (saved && Array.isArray(saved.days) && saved.days.length === 2 && saved.days.every(d => Array.isArray(d))) {
      plan.days = saved.days.map(d => [...new Set(d.filter(slug => place(slug)))]);
      for (const key of ["start","end"]) if (/^\d{4}-\d{2}-\d{2}$/.test(saved[key])) plan[key] = saved[key];
      if (["terminal","avion","auto"].includes(saved.arrival)) plan.arrival = saved.arrival;
      if (["paisaje","cultura","aventura"].includes(saved.interest)) plan.interest = saved.interest;
    }
  } catch { /* Invalid or unavailable demo storage leaves the initial draft intact. */ }
  navigate();
}).catch(() => { $("#app").innerHTML = '<main class="wrap section"><h1>No pudimos abrir las maquetas.</h1><p>El catálogo local no se cargó. Revisá que el servidor esté iniciado y recargá la página.</p></main>'; });
