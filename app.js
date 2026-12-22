{
const $ = s => document.querySelector(s);
const clave = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
const suelta = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const el = (tag, props = {}, ...hijos) => { const n = Object.assign(document.createElement(tag), props); n.append(...hijos.filter(h => h != null)); return n; };
const plural = n => `${n.toLocaleString('es')} ${n === 1 ? 'lanzamiento' : 'lanzamientos'}`;

// --- datos
const discos = window.CATALOGO.map(([id, arte, fecha, artistas, titulo, invitados, ruta]) => ({
  id, arte, fecha, artistas, titulo, invitados, anio: fecha.slice(0, 4), nombre: artistas.join(' & '),
  enlace: 'https://raso.bandcamp.com' + ruta,
  tapa: t => `https://f4.bcbits.com/img/a${String(arte).padStart(10, '0')}_${t}.jpg`,
  busca: suelta([...artistas, titulo, fecha.slice(0, 4)].join(' ')),
}));
const porId = new Map(discos.map(d => [d.id, d]));
const gente = new Map();
for (const d of discos) for (const n of new Set([...d.artistas, ...d.invitados])) {
  const k = clave(n); let g = gente.get(k);
  if (!g) gente.set(k, g = { k, formas: {}, discos: [], propios: 0, lazos: new Map() });
  g.formas[n] = (g.formas[n] || 0) + 1; g.discos.push(d); if (d.artistas.includes(n)) g.propios++;
}
for (const g of gente.values()) g.nombre = Object.entries(g.formas).sort((a, b) => b[1] - a[1])[0][0];
for (const d of discos) { const ks = [...new Set([...d.artistas, ...d.invitados].map(clave))]; for (const a of ks) for (const b of ks) if (a !== b) { const l = gente.get(a).lazos; l.set(b, (l.get(b) || 0) + 1); } }
const enlazar = n => el('a', { href: '#artista-' + clave(n), textContent: gente.get(clave(n)).nombre });
const fechaLarga = f => f ? new Date(f + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'long', year: 'numeric' }) : '';

// --- estado
let vista = '', persona = null, anio = null, texto = '', actuales = discos, base = '#', volver = null;
const rotulo = $('#rotulo'), estado = $('#estado'), ficha = $('#ficha'), pista = $('#pista');
const tela = Tela($('#tela'), {
  alElegir: d => { pista.classList.add('fuera'); location.hash = 'd-' + d.id; },
  alPasar: (d, x, y) => {
    rotulo.hidden = !d; if (!d) return;
    rotulo.children[0].textContent = d.nombre; rotulo.children[1].textContent = d.titulo;
    const w = innerWidth, dcha = x > w - 330; rotulo.style.transform = `translate(${dcha ? x - 16 : x + 18}px,${y + 20 > $('main').clientHeight - 80 ? y - 80 : y + 20}px) translateX(${dcha ? '-100%' : '0'})`;
  },
});
$('#tela').addEventListener('pointerdown', () => setTimeout(() => pista.classList.add('fuera'), 900));

function filtrar(espera) {
  const ps = suelta(texto).split(/\s+/).filter(Boolean);
  actuales = (persona ? gente.get(persona).discos : discos).filter(d => (!anio || d.anio === anio) && ps.every(p => d.busca.includes(p)));
  const hay = persona || anio || ps.length;
  estado.children[0].textContent = !hay ? '' : actuales.length
    ? plural(actuales.length) + (persona ? ' con ' + gente.get(persona).nombre : '') + (anio ? ' en ' + anio : '') + (ps.length ? ` para «${texto.trim()}»` : '')
    : `Nada para «${texto.trim() || anio}»${persona ? ' con ' + gente.get(persona).nombre : ''}. Prueba con menos letras u otro año.`;
  estado.children[1].hidden = !hay; pista.hidden = !!hay;
  for (const b of $('#anios').children) b.setAttribute('aria-pressed', b.dataset.a === anio);
  tela.tejer(actuales, espera); if (vista === 'lista') listar();
}
function limpiarTodo() { persona = anio = null; texto = ''; $('#buscar').value = ''; if (base.startsWith('#artista-')) { base = '#'; history.pushState(null, '', '#'); } filtrar(); }
estado.children[1].onclick = limpiarTodo;

// --- lista
const asoma = el('img', { id: 'asoma', alt: '', hidden: true });
function listar() {
  const L = $('#lista'); L.replaceChildren(asoma); asoma.hidden = true; let a = '';
  if (!actuales.length) L.append(el('p', { textContent: 'No hay lanzamientos con esa búsqueda.' }));
  for (const d of actuales) {
    if (d.anio !== a) L.append(el('h2', { textContent: a = d.anio }));
    const b = el('button', { type: 'button' }, el('time', { dateTime: d.fecha, textContent: d.fecha ? new Date(d.fecha + 'T12:00').toLocaleDateString('es', { day: 'numeric', month: 'short' }) : '' }), el('b', { textContent: d.nombre }), el('span', { textContent: d.titulo }));
    b.dataset.id = d.id; L.append(b);
  }
  L.scrollTop = 0;
}
$('#lista').addEventListener('click', e => { const b = e.target.closest('button'); if (b) location.hash = 'd-' + b.dataset.id; });
$('#lista').addEventListener('pointermove', e => {
  const b = e.pointerType === 'mouse' && e.target.closest('button'); asoma.hidden = !b; if (!b) return;
  const u = porId.get(b.dataset.id).tapa(2); if (asoma.src !== u) asoma.src = u;
  asoma.style.top = Math.max(90, Math.min(innerHeight - 340, e.clientY - 120)) + 'px';
});
asoma.onerror = () => { asoma.hidden = true; };

// --- artistas e hilos
const nombres = $('#nombres'), hilos = $('#hilos');
for (const g of [...gente.values()].filter(g => g.propios).sort((a, b) => clave(a.nombre).localeCompare(clave(b.nombre)))) {
  const n = g.discos.length, a = el('a', { href: '#artista-' + g.k, textContent: g.nombre, title: plural(n) });
  a.dataset.k = g.k; a.style.fontSize = `clamp(17px, ${(1.1 + Math.sqrt(n) * .82).toFixed(2)}vw, ${Math.round(17 + Math.sqrt(n) * 13)}px)`; a.style.fontWeight = Math.min(950, 420 + n * 45);
  nombres.append(a, ' ');
}
function tirar(a) {
  hilos.replaceChildren(); nombres.classList.toggle('tira', !!a);
  for (const x of nombres.children) x.classList.remove('punta', 'atado');
  if (!a) return; a.classList.add('punta');
  const o = hilos.getBoundingClientRect(), centro = x => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2 - o.left, r.top + r.height / 2 - o.top, r.height / 2]; };
  const [x1, y1, h1] = centro(a);
  for (const k of gente.get(a.dataset.k).lazos.keys()) {
    const b = nombres.querySelector(`[data-k="${CSS.escape(k)}"]`); if (!b) continue; b.classList.add('atado');
    const [x2, y2, h2] = centro(b), s = y2 > y1 + 5 ? 1 : -1, ya = y1 + s * h1 * .8, yb = y2 - s * h2 * .7, c = 40 + Math.abs(yb - ya) * .5;
    const p = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    p.setAttribute('d', `M${x1} ${ya}C${x1} ${ya + s * c} ${x2} ${yb - s * c} ${x2} ${yb}`); hilos.append(p);
  }
}
nombres.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') tirar(e.target.closest('a')); });
nombres.addEventListener('pointerleave', () => tirar(null));
nombres.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) tirar(e.target); }); nombres.addEventListener('focusout', () => tirar(null));

// --- ficha
function abrir(d) {
  const g = gente.get(clave(d.artistas[0]));
  const tapa = el('img', { className: 'tapa', alt: `Tapa de ${d.titulo}`, src: d.tapa(16) }); tapa.onerror = () => { tapa.style.display = 'none'; ficha.querySelector('.cuerpo').style.paddingTop = '72px'; };
  const quien = el('p', { className: 'quien' });
  d.artistas.forEach((n, i) => quien.append(i ? ' y ' : '', enlazar(n)));
  if (d.invitados.length) { quien.append(' con '); d.invitados.forEach((n, i) => quien.append(i ? ', ' : '', enlazar(n))); }
  const cuerpo = el('div', { className: 'cuerpo' }, el('h2', { textContent: d.titulo, tabIndex: -1 }), quien, el('time', { dateTime: d.fecha, textContent: fechaLarga(d.fecha) }),
    el('div', { className: 'acc' }, el('button', { type: 'button', textContent: 'Escuchar', onclick: () => sonar(d) }), el('a', { href: d.enlace, target: '_blank', rel: 'noopener', textContent: 'Comprar en Bandcamp' })));
  const mas = g.discos.filter(x => x !== d).slice(0, 8);
  if (mas.length) cuerpo.append(el('h3', { textContent: 'Más de ' + g.nombre }), el('div', { className: 'mas' }, ...mas.map(x => { const im = el('img', { alt: '', loading: 'lazy', src: x.tapa(7) }); im.onerror = () => im.remove(); return el('a', { href: '#d-' + x.id, title: x.titulo, ariaLabel: x.titulo }, x.titulo, im); })));
  const cruces = [...g.lazos].sort((a, b) => b[1] - a[1]).slice(0, 14);
  if (cruces.length) cuerpo.append(el('h3', { textContent: 'Tira del hilo' }), el('p', { className: 'cruces' }, ...cruces.map(([k]) => enlazar(gente.get(k).nombre))));
  ficha.replaceChildren(el('button', { type: 'button', className: 'cerrar', textContent: 'Cerrar', onclick: cerrar }), tapa, cuerpo);
  if (ficha.hidden) volver = document.activeElement;
  ficha.hidden = false; ficha.scrollTop = 0; rotulo.hidden = true; cuerpo.querySelector('h2').focus({ preventScroll: true });
}
function cerrar() { if (ficha.hidden) return; history.pushState(null, '', base); ficha.hidden = true; volver?.focus?.({ preventScroll: true }); }
addEventListener('keydown', e => { if (e.key === 'Escape') cerrar(); });

function sonar(d) {
  const tipo = d.id[0] === 't' ? 'track' : 'album';
  $('#repro div').replaceChildren(el('iframe', { title: `Reproductor: ${d.nombre}, ${d.titulo}`, src: `https://bandcamp.com/EmbeddedPlayer/${tipo}=${d.id.slice(1)}/size=small/bgcol=000000/linkcol=ffffff/artwork=none/transparent=true/` }));
  $('#repro').hidden = false; ajustar();
}
$('#repro button').onclick = () => { $('#repro div').replaceChildren(); $('#repro').hidden = true; ajustar(); };
const ajustar = () => { ficha.style.bottom = $('#repro').hidden ? '' : $('footer').offsetHeight + 'px'; };

// --- mandos
const cuenta = {}; for (const d of discos) if (d.anio) cuenta[d.anio] = (cuenta[d.anio] || 0) + 1;
const tope = Math.max(...Object.values(cuenta));
for (const a of Object.keys(cuenta).sort()) {
  const b = el('button', { type: 'button', title: `${plural(cuenta[a])} en ${a}`, onclick: () => { anio = anio === a ? null : a; filtrar(); } }, el('i'), a);
  b.dataset.a = a; b.firstChild.style.height = cuenta[a] / tope * 34 + 'px'; $('#anios').append(b);
}
$('#anios').scrollLeft = 9999;
let espera; $('#buscar').addEventListener('input', e => { clearTimeout(espera); espera = setTimeout(() => { texto = e.target.value; if (vista !== 'lista' && vista !== 'tela') location.hash = ''; filtrar(); }, 200); });
$('#mandos').addEventListener('submit', e => { e.preventDefault(); $('#buscar').blur(); });
$('#azar').onclick = () => {
  const de = actuales.length ? actuales : discos, d = de[Math.random() * de.length | 0]; pista.classList.add('fuera');
  if (vista !== 'tela' || !ficha.hidden) { location.hash = 'd-' + d.id; return; }
  tela.irA(d, () => { location.hash = 'd-' + d.id; });
};

// --- rutas
function mostrar(v) {
  if (v === vista) return; vista = v;
  for (const s of ['lista', 'artistas', 'sello']) $('#' + s).hidden = s !== v;
  for (const a of document.querySelectorAll('nav [data-v]')) a.dataset.v === v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current');
  estado.style.zIndex = v === 'lista' ? 5 : ''; tela.activar(v === 'tela'); if (v === 'lista') listar(); if (v === 'artistas') tirar(null);
}
function ruta() {
  const h = decodeURIComponent(location.hash.slice(1));
  if (h.startsWith('d-') && porId.has(h.slice(2))) { if (!vista) { mostrar('tela'); filtrar(); } return abrir(porId.get(h.slice(2))); }
  ficha.hidden = true; base = '#' + h;
  if (h.startsWith('artista-') && gente.has(h.slice(8))) { mostrar('tela'); persona = h.slice(8); anio = null; texto = ''; $('#buscar').value = ''; return filtrar(); }
  if (['lista', 'artistas', 'sello'].includes(h)) { const antes = vista; mostrar(h); if (!antes) filtrar(); return; }
  base = '#'; const primera = !vista; mostrar('tela'); if (persona || primera) { persona = null; filtrar(primera ? 1100 : 0); }
}
addEventListener('hashchange', ruta);
addEventListener('popstate', ruta);

const primero = discos.at(-1);
const propios = [...gente.values()].filter(g => g.propios).length;
$('#cifras').textContent = `raso. es un sello discográfico: ${discos.length} lanzamientos y ${propios} artistas desde ${primero.anio}, cuando salió «${primero.titulo}», de ${primero.nombre}. Lo último es «${discos[0].titulo}», de ${discos[0].nombre}.`;

// --- entrada: el nombre ocupa la tela y se recoge en su sitio
const marca = $('#marca');
if (!location.hash && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const r = marca.getBoundingClientRect(), k = Math.min(innerWidth * .72 / r.width, innerHeight * .5 / r.height);
  const x = (innerWidth - r.width * k) / 2 - r.left, y = innerHeight * .47 - (r.top + r.height / 2);
  marca.animate([{ transform: `translate(${x}px,${y}px) scale(${k})` }, { transform: `translate(${x}px,${y}px) scale(${k})`, offset: .5, easing: 'cubic-bezier(.7,0,.15,1)' }, { transform: 'none' }], { duration: 1900 });
}
ruta();
}
