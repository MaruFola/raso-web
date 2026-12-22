// Trae el catálogo completo de raso.bandcamp.com y reescribe datos/catalogo.js.
// Uso: node scripts/actualizar.mjs   (Node 20 o superior, sin dependencias)
import { readFileSync, writeFileSync } from 'node:fs';
import { limpiar, slug, aArchivo } from './normalizar.mjs';

const BASE = 'https://raso.bandcamp.com', SELLO = 4211433729;
const DESTINO = new URL('../datos/catalogo.js', import.meta.url);
const cab = { 'User-Agent': 'Mozilla/5.0 (catalogo raso)' };

const pedir = async (ruta, op = {}) => {
  const r = await fetch(BASE + ruta, { ...op, headers: { ...cab, ...op.headers } });
  if (!r.ok) throw new Error(`Bandcamp respondió ${r.status} en ${ruta}`);
  return r;
};

const { discography = [] } = await (await pedir('/api/mobile/24/band_details', {
  method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ band_id: SELLO })
})).json();

// Enlaces reales, tal como figuran en la página de música.
const html = (await (await pedir('/music')).text()).replaceAll('&quot;', '"').replaceAll('&amp;', '&');
const enlaces = new Map();
for (const m of html.matchAll(/data-item-id="(?:album|track)-(\d+)"[\s\S]*?href="([^"?]+)/g)) enlaces.set(+m[1], m[2]);
for (const m of html.matchAll(/"id":(\d+)[^{}]*?"page_url":"([^"?]+)/g)) enlaces.set(+m[1], m[2]);

const viejo = readFileSync(DESTINO, 'utf8');
const cuantos = (viejo.match(/^\[/gm) || []).length;
if (discography.length < cuantos * 0.9) throw new Error(`Llegaron ${discography.length} lanzamientos y había ${cuantos}. No toco nada.`);

const filas = discography.map(d => {
  const tipo = d.item_type === 'track' ? 't' : 'a';
  const f = new Date(d.release_date);
  const ruta = enlaces.get(d.item_id)?.replace(/^https?:\/\/[^/]+/, '') || `/${tipo === 't' ? 'track' : 'album'}/${slug(d.title)}`;
  const [artistas, titulo, inv] = limpiar(d.artist_name || d.band_name, d.title);
  return [tipo + d.item_id, d.art_id, isNaN(f) ? '' : f.toISOString().slice(0, 10), artistas, titulo, inv, ruta];
});
writeFileSync(DESTINO, aArchivo(filas));
console.log(`${filas.length} lanzamientos (antes ${cuantos}).`);
