// La tela: todas las tapas tejidas en un raso que ondula, se arrastra y cede al tacto.
// Se dibuja en canvas 2D porque Bandcamp no permite usar sus tapas como texturas WebGL.
window.Tela = function (lienzo, { alElegir, alPasar }) {
  const cx = lienzo.getContext('2d');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const RASOS = [['#e3001b', '#fff'], ['#ffc400', '#000'], ['#0038ff', '#fff'], ['#ff8fc0', '#000'], ['#f2f2f2', '#000'], ['#000', '#fff'], ['#ff5a1f', '#000'], ['#b9a5ff', '#000']];
  let An = 0, Al = 0, dpr = 1;
  let lote = [], cols = 1, filas = 1, S = 150, finita = false, x0 = 0, y0 = 0;   // tejido
  let ox = 0, oy = 0, vx = 0, vy = 0, meta = null;                                 // desplazamiento
  let fino = 2, lento = 0;                                                        // subdivisión de cada tapa
  let desde = 0, activa = true, cuadros = [], raf = 0, ultimo = 0, sobre = null;

  // --- relieve: malla de baja resolución con pliegues lentos + ondas del puntero
  const GW = 104; let GH = 60, z, onda, vel, sombra, sc, sx;
  const luz = document.createElement('canvas');
  function medir() {
    const r = lienzo.getBoundingClientRect();
    if (!r.width || !r.height) return;
    An = r.width; Al = r.height; dpr = Math.min(devicePixelRatio || 1, 1.5);
    lienzo.width = An * dpr; lienzo.height = Al * dpr;
    GH = Math.max(12, Math.round(GW * Al / An));
    z = new Float32Array(GW * GH); onda = new Float32Array(GW * GH); vel = new Float32Array(GW * GH);
    luz.width = GW; luz.height = GH; sx = luz.getContext('2d'); sc = sx.createImageData(GW, GH); sombra = sc.data;
    acomodar(); pedir();
  }
  function relieve(t) {
    const e = An / GW, f = 1 / Math.max(420, Math.min(An, 900));
    for (let j = 1; j < GH - 1; j++) for (let i = 1; i < GW - 1; i++) {
      const k = j * GW + i;
      vel[k] = (vel[k] + (onda[k - 1] + onda[k + 1] + onda[k - GW] + onda[k + GW] - 4 * onda[k]) * .22 - onda[k] * .012) * .965;
    }
    for (let k = 0; k < onda.length; k++) onda[k] += vel[k];
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const X = (i * e - ox * .8) * f, Y = (j * e - oy * .8) * f;
      const u = X * 5.2 + Y * 3.1, v = Y * 4.4 - X * 2.3;
      z[j * GW + i] = Math.sin(u + 1.25 * Math.sin(v * .8 + t * .21) + t * .33) * .62
        + Math.sin(u * 1.9 - v * .7 + 1.1 * Math.sin(v * 1.3 - t * .17)) * .26 + onda[j * GW + i];
    }
    for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
      const k = j * GW + i;
      const a = Math.max(1, Math.min(GW - 2, i)) + j * GW, b = i + Math.max(1, Math.min(GH - 2, j)) * GW;
      const dx = z[a + 1] - z[a - 1], dy = z[b + GW] - z[b - GW];
      const l = -(dx * .82 + dy * .57) * 5.4, q = k * 4;
      const br = l > 0 ? Math.min(1, l ** 3 * 1.7) * .74 : 0, os = l < 0 ? Math.min(1, (-l) ** 1.5) * .6 : 0;
      const c = br > os ? 255 : 0;
      sombra[q] = sombra[q + 1] = sombra[q + 2] = c; sombra[q + 3] = Math.max(br, os) * 255;
    }
    sx.putImageData(sc, 0, 0);
  }
  function punto(x, y) {            // cada nudo de la tela se corre según la pendiente
    const gx = Math.max(1, Math.min(GW - 2.01, x / An * GW)), gy = Math.max(1, Math.min(GH - 2.01, y / Al * GH));
    const i = gx | 0, j = gy | 0, a = gx - i, b = gy - j, k = j * GW + i;
    const m = q => z[q] * (1 - a) * (1 - b) + z[q + 1] * a * (1 - b) + z[q + GW] * (1 - a) * b + z[q + GW + 1] * a * b;
    const c = m(k);
    const o = i < GW - 3 ? 1 : -1, n = j < GH - 3 ? 1 : -1;
    return [x + (m(k + o) - c) * o * 150, y + (m(k + n * GW) - c) * n * 150 - c * 14];
  }
  function empujar(x, y, f, r = 5) {
    if (!onda || quieto) return;
    const gx = x / An * GW, gy = y / Al * GH;
    for (let j = Math.max(1, gy - r * 2 | 0); j < Math.min(GH - 1, gy + r * 2); j++)
      for (let i = Math.max(1, gx - r * 2 | 0); i < Math.min(GW - 1, gx + r * 2); i++)
        vel[j * GW + i] -= f * Math.exp(-((i - gx) ** 2 + (j - gy) ** 2) / (r * r));
  }

  // --- tapas
  const fotos = new Map(); let bajando = 0; const cola = [];
  function foto(d) {
    const g = S > 215 ? 2 : 9, id = d.id + g; let f = fotos.get(id);
    if (!f) { f = { img: null, t: 0, g, d, visto: 0 }; fotos.set(id, f); cola.push(f); }
    f.visto = ultimo; return f;
  }
  function bajar() {
    while (bajando < 12 && cola.length) {
      const f = cola.pop();                              // primero lo último que apareció
      if (ultimo - f.visto > 1500) { fotos.delete(f.d.id + f.g); continue; }
      bajando++; const im = new Image();
      const fin = ok => { bajando--; f.img = ok ? im : bordada(f.d); f.t = performance.now(); pedir(); };
      im.onload = () => fin(true); im.onerror = () => fin(false);
      im.src = f.d.tapa(f.g);
    }
  }
  function bordada(d) {                                  // si una tapa no carga: retal con el título
    const c = document.createElement('canvas'); c.width = c.height = 210;
    const k = c.getContext('2d'), [fo, ti] = RASOS[(d.arte % 997) % RASOS.length];
    k.fillStyle = fo; k.fillRect(0, 0, 210, 210); k.fillStyle = ti;
    let tam = 38, ren;
    do {
      k.font = `900 ${tam}px "Nunito Sans",sans-serif`; ren = [''];
      for (const p of d.titulo.split(' ')) { const u = ren.at(-1), s = u ? u + ' ' + p : p; k.measureText(s).width > 182 && u ? ren.push(p) : ren[ren.length - 1] = s; }
      tam -= 3;
    } while (tam > 12 && (ren.length * tam * 1.06 > 140 || ren.some(r => k.measureText(r).width > 184)));
    ren.forEach((r, i) => k.fillText(r, 13, 14 + (i + .85) * (tam + 3)));
    k.font = '600 15px "Nunito Sans",sans-serif'; k.fillText(d.nombre, 13, 196, 184);
    return c;
  }

  // --- tejido
  function acomodar() {
    const n = lote.length; if (!n || !An) return;
    S = An < 760 ? Math.max(104, An / 3.4) : Math.max(140, Math.min(190, An / 8.5));
    finita = n < Math.ceil(An / S) * Math.ceil(Al / S) * 1.25;
    if (finita) {
      let mejor = 0;
      for (let c = 1; c <= n; c++) { const s = Math.min((An - 40) / c, (Al - 110) / Math.ceil(n / c)); if (s > mejor) { mejor = s; cols = c; } }
      filas = Math.ceil(n / cols); S = Math.min(mejor, 340);
      x0 = (An - cols * S) / 2; y0 = (Al - 64 - filas * S) / 2; ox = oy = 0;
    } else { cols = Math.ceil(Math.sqrt(n * 1.5)); filas = Math.ceil(n / cols); x0 = y0 = 0; }
  }
  const mod = (a, b) => ((a % b) + b) % b;
  function indice(i, j) {
    if (finita) { const k = j * cols + i; return i >= 0 && i < cols && j >= 0 && k < lote.length ? k : -1; }
    return (mod(j, filas) * cols + mod(i, cols)) % lote.length;
  }
  function triangulo(im, s, a, b, c, ua, va, ub, vb, uc, vc) {
    const det = (ub - ua) * (vc - va) - (uc - ua) * (vb - va);
    const m11 = ((b[0] - a[0]) * (vc - va) - (c[0] - a[0]) * (vb - va)) / det, m12 = ((b[1] - a[1]) * (vc - va) - (c[1] - a[1]) * (vb - va)) / det;
    const m21 = ((c[0] - a[0]) * (ub - ua) - (b[0] - a[0]) * (uc - ua)) / det, m22 = ((c[1] - a[1]) * (ub - ua) - (b[1] - a[1]) * (uc - ua)) / det;
    const gx = (a[0] + b[0] + c[0]) / 3, gy = (a[1] + b[1] + c[1]) / 3;
    cx.save(); cx.beginPath();
    for (const p of [a, b, c]) { const X = p[0] - gx, Y = p[1] - gy, h = 1 + 1.3 / Math.hypot(X, Y); cx.lineTo(gx + X * h, gy + Y * h); }  // tapa la costura
    cx.clip();
    cx.transform(m11, m12, m21, m22, a[0] - m11 * ua - m21 * va, a[1] - m12 * ua - m22 * va);
    cx.drawImage(im, 0, 0, s, s); cx.restore();
  }
  function pintar(t) {
    raf = 0; if (!activa || !An) return;
    const dt = Math.min(50, t - ultimo || 16); ultimo = t;
    lento = lento * .95 + (dt > 26 ? .05 : 0); if (fino > 1 && lento > .6) fino = 1;   // equipos modestos: menos triángulos
    if (meta) {
      const dx = meta.x - ox, dy = meta.y - oy, p = quieto ? 1 : 1 - Math.exp(-dt / 190);
      ox += dx * p; oy += dy * p; if (Math.hypot(dx, dy) < 2) { ox = meta.x; oy = meta.y; const f = meta.fin; meta = null; f && f(); }
    } else if (!dedo && !finita) { ox += vx * dt; oy += vy * dt; const r = Math.exp(-dt / 420); vx *= r; vy *= r; }
    relieve(quieto ? 3 : t / 1000);
    cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.fillStyle = '#fff'; cx.fillRect(0, 0, An, Al);
    const px = x0 + ox, py = y0 + oy, m = 40;
    const i0 = Math.floor((-m - px) / S), i1 = Math.ceil((An + m - px) / S), j0 = Math.floor((-m - py) / S), j1 = Math.ceil((Al + m - py) / S);
    const nudo = new Map(), N = (i, j) => { const k = i * 8192 + j; let p = nudo.get(k); if (!p) nudo.set(k, p = punto(px + i * S, py + j * S)); return p; };
    cuadros = []; let tejiendo = false;
    for (let j = j0; j < j1; j++) for (let i = i0; i < i1; i++) {
      const k = lote.length ? indice(i, j) : -1; if (k < 0) continue;
      const d = lote[k], A = N(i, j); let B = N(i + 1, j), C = N(i + 1, j + 1), D = N(i, j + 1);
      cuadros.push({ k, d, i, j, p: [A, B, C, D] });
      const f = foto(d); if (!f.img) continue;
      const lejos = Math.hypot(px + (i + .5) * S - An / 2, py + (j + .5) * S - Al / 2);
      let a = quieto ? 1 : (t - Math.max(f.t, desde + lejos * .75)) / 420;
      if (a <= 0) { tejiendo = true; continue; }
      if (a < 1) {                                       // entra como trama o como urdimbre
        tejiendo = true; a = 1 - (1 - a) ** 3; const w = (P, Q) => [P[0] + (Q[0] - P[0]) * a, P[1] + (Q[1] - P[1]) * a];
        if ((i + j) & 1) { B = w(A, B); C = w(D, C); } else { D = w(A, D); C = w(B, C); }
      }
      const s = f.img.naturalWidth || f.img.width;
      if (a < 1 || fino === 1) { triangulo(f.img, s, A, B, C, 0, 0, s, 0, s, s); triangulo(f.img, s, A, C, D, 0, 0, s, s, 0, s); continue; }
      const h = s / 2, M = [N(i + .5, j), N(i + 1, j + .5), N(i + .5, j + 1), N(i, j + .5)], O = N(i + .5, j + .5);
      triangulo(f.img, s, A, M[0], O, 0, 0, h, 0, h, h); triangulo(f.img, s, M[0], B, O, h, 0, s, 0, h, h);
      triangulo(f.img, s, B, M[1], O, s, 0, s, h, h, h); triangulo(f.img, s, M[1], C, O, s, h, s, s, h, h);
      triangulo(f.img, s, C, M[2], O, s, s, h, s, h, h); triangulo(f.img, s, M[2], D, O, h, s, 0, s, h, h);
      triangulo(f.img, s, D, M[3], O, 0, s, 0, h, h, h); triangulo(f.img, s, M[3], A, O, 0, h, 0, 0, h, h);
    }
    cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(luz, 0, 0, An, Al);
    bajar();
    if (raton && !dedo) mirar(raton.x, raton.y);
    if (!quieto || meta || tejiendo || dedo || Math.abs(vx) + Math.abs(vy) > .01) pedir();
  }
  const pedir = () => { if (!raf && activa) raf = requestAnimationFrame(pintar); };

  function hallar(x, y) {
    return cuadros.find(({ p }) => { let s = 0; for (let n = 0; n < 4; n++) { const a = p[n], b = p[(n + 1) % 4]; s += (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0]) >= 0 ? 1 : -1; } return Math.abs(s) === 4; });
  }
  function mirar(x, y) {
    const q = hallar(x, y); lienzo.classList.toggle('sobre', !!q);
    if (q?.d !== sobre || q) alPasar(q ? q.d : null, x, y); sobre = q?.d;
  }

  // --- manos
  let dedo = null, raton = null;
  const pos = e => { const r = lienzo.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  lienzo.addEventListener('pointerdown', e => {
    if (e.button) return; const p = pos(e); lienzo.setPointerCapture(e.pointerId);
    dedo = { ...p, a: p.x, b: p.y, t: e.timeStamp, largo: 0 }; vx = vy = 0; meta = null; empujar(p.x, p.y, .1); pedir();
  });
  lienzo.addEventListener('pointermove', e => {
    const p = pos(e);
    if (dedo) {
      const dx = p.x - dedo.x, dy = p.y - dedo.y, dt = Math.max(8, e.timeStamp - dedo.t);
      dedo.largo = Math.max(dedo.largo, Math.hypot(p.x - dedo.a, p.y - dedo.b));
      if (dedo.largo > 6) { lienzo.classList.add('arrastra'); alPasar(null); if (!finita) { ox += dx; oy += dy; vx = vx * .5 + dx / dt * .5; vy = vy * .5 + dy / dt * .5; } }
      dedo.x = p.x; dedo.y = p.y; dedo.t = e.timeStamp; empujar(p.x, p.y, Math.min(.09, Math.hypot(dx, dy) * .006));
    } else if (e.pointerType === 'mouse') {
      if (raton) empujar(p.x, p.y, Math.min(.05, Math.hypot(p.x - raton.x, p.y - raton.y) * .0026));
      raton = p;
    }
    pedir();
  });
  const soltar = e => {
    if (!dedo) return; const d = dedo; dedo = null; lienzo.classList.remove('arrastra');
    if (e.timeStamp - d.t > 90) vx = vy = 0;
    if (e.type === 'pointerup' && d.largo <= 6) { const q = hallar(d.x, d.y); if (q) { empujar(d.x, d.y, .16, 7); alElegir(q.d); } }
    pedir();
  };
  lienzo.addEventListener('pointerup', soltar); lienzo.addEventListener('pointercancel', soltar);
  lienzo.addEventListener('pointerleave', () => { raton = null; sobre = null; alPasar(null); });
  lienzo.addEventListener('wheel', e => { e.preventDefault(); meta = null; if (!finita) { const u = e.deltaMode ? 30 : 1; ox -= (e.shiftKey ? e.deltaY : e.deltaX) * u; oy -= (e.shiftKey ? 0 : e.deltaY) * u; } pedir(); }, { passive: false });
  lienzo.addEventListener('keydown', e => {
    const f = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (f && !finita) { e.preventDefault(); const b = meta || { x: ox, y: oy }; meta = { x: b.x + f[0] * S, y: b.y + f[1] * S }; pedir(); }
    if (e.key === 'Enter') { const q = hallar(An / 2, Al / 2); q && alElegir(q.d); }
  });
  new ResizeObserver(medir).observe(lienzo);

  return {
    tejer(nuevo, espera = 0) { lote = nuevo; ox = oy = vx = vy = 0; meta = null; desde = performance.now() + espera; acomodar(); if (An) empujar(An / 2, Al / 2, .12, 16); pedir(); },
    irA(d, fin) {
      const k = lote.indexOf(d); if (k < 0 || finita || !An) return fin();
      const w = cols * S, h = filas * S; let x = An / 2 - (k % cols + .5) * S, y = Al / 2 - (Math.floor(k / cols) + .5) * S;
      x += Math.round((ox - x) / w) * w; y += Math.round((oy - y) / h) * h;   // por el camino más corto
      vx = vy = 0; meta = { x, y, fin }; pedir();
    },
    activar(si) { activa = si; if (si) { ultimo = performance.now(); pedir(); } }
  };
};
