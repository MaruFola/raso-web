// Reglas compartidas para limpiar artistas y títulos del catálogo.
export const clave = s => s.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

// Dúos cuyo nombre lleva "&" y no se deben separar.
const GRUPOS = ['Caamaño & Ameixeiras'];
// Erratas del catálogo original.
const ALIAS = { carosnunez: 'Carlos Núñez' };

export function separar(texto, conY = false) {
  let t = texto;
  GRUPOS.forEach((g, i) => { t = t.replaceAll(g, `\u0001${i}`); });
  return t.split(conY ? /\s*&\s*|,\s+|\s+x\s+|\s+y\s+/ : /\s*&\s*|,\s+|\s+x\s+/)
    .map(p => p.replace(/\u0001(\d)/, (_, i) => GRUPOS[i]).trim()).filter(Boolean)
    .map(p => ALIAS[clave(p)] || p);
}

// Devuelve [artistas, título, invitados]
export function limpiar(artista, titulo) {
  let artistas = separar(artista.normalize('NFC')), t = titulo.normalize('NFC').replace(/\s+/g, ' ').trim();
  const corte = t.indexOf(' - ');
  if (corte > 0) {
    const izq = separar(t.slice(0, corte)), ya = new Set(artistas.map(clave));
    if (izq.some(p => ya.has(clave(p)))) {
      izq.forEach(p => { if (!ya.has(clave(p))) artistas.push(p); });
      t = t.slice(corte + 3);
    }
  }
  const m = t.match(/[([]feat\. ([^)\]]+)[)\]]/i);
  return [artistas, t, m ? separar(m[1], true) : []];
}

export const slug = s => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const aArchivo = filas =>
  '// Generado por scripts/actualizar.mjs. Cada fila: [tipo+id, tapa, fecha, artistas, título, invitados, enlace]\n' +
  'window.CATALOGO = [\n' + filas.map(f => JSON.stringify(f)).join(',\n') + '\n];\n';
