/**
 * Word Wizard — el mundo de fondo, dibujado en SVG con el mismo trazo que Silabo
 * (tonos planos, contorno de color, sin degradados). Se genera para el tamaño de la
 * pantalla, en capas con parallax: cielo, lejos, medio (atrás de las luciérnagas) y cerca.
 * Cada lugar de la Torre tiene su paleta y sus "árboles": pinos, cristales, pilas de libros,
 * pinos nevados o nubes. Los árboles se mecen y se sacuden si tocás cerca.
 */
(function () {
  'use strict';
  const L = '#16262c';
  const QUIETO = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  const LUGARES = {
    bosque: {
      cielo: ['#203b45', '#26444e', '#2d4e57', '#355a61', '#40666b'], astro: 'luna', estrellas: 60, nubeCol: '#4b7270', nubeSh: '#3f6362',
      montes: '#4a6f6d', montesSh: '#426463', lejos: '#56807b', niebla: '#a7c2b4',
      medio: '#3a6266', medioSh: '#30555a', cerca: '#20404a', cercaSh: '#19343c',
      suelo: '#1b363e', sueloLuz: '#24454c', tronco: '#3a2f2b', arbol: 'pino', torre: true, buho: true,
    },
    cueva: {
      cielo: ['#1d1830', '#231c3a', '#2a2245', '#322850', '#3b2f5c'], astro: null, estrellas: 0,
      montes: '#3f3366', montesSh: '#372c5a', lejos: '#5b4a92', niebla: '#9d8fd0',
      medio: '#7a66c9', medioSh: '#6352ad', cerca: '#2d2449', cercaSh: '#241d3c',
      suelo: '#221b38', sueloLuz: '#2d2449', tronco: '#2d2449', arbol: 'cristal', estalactitas: true,
    },
    biblioteca: {
      cielo: ['#3a2a2a', '#45302b', '#55392e', '#6a4631', '#7f5636'], astro: 'luna', estrellas: 30,
      montes: '#5a3f2f', montesSh: '#4e3628', lejos: '#6e4d36', niebla: '#d9b98a',
      medio: '#8a5a3a', medioSh: '#744a30', cerca: '#3a2620', cercaSh: '#2e1e19',
      suelo: '#2e1f1a', sueloLuz: '#3d2a22', tronco: '#3a2620', arbol: 'libros', librosVolando: true,
    },
    cumbre: {
      cielo: ['#5d7f99', '#6c8da6', '#7d9bb2', '#90abbf', '#a6bccb'], astro: 'luna', estrellas: 25,
      montes: '#9fb8c6', montesSh: '#8eaab9', lejos: '#7d99a8', niebla: '#eef4f7',
      medio: '#4f6f7d', medioSh: '#43606d', cerca: '#2c4652', cercaSh: '#233a45',
      suelo: '#e4edf2', sueloLuz: '#f4f8fa', tronco: '#3a3533', arbol: 'pinoNieve', nieve: true,
    },
    // la Pradera (capítulo 1 de Aventura, v2.47.1): de día, lomas, árboles de copa redonda y flores en el pasto
    pradera: {
      cielo: ['#6f9aa0', '#7fa6a8', '#90b3b0', '#a3c0b8', '#b6cdc2'], astro: 'sol', estrellas: 0, nubeCol: '#f3f6ee', nubeSh: '#dbe6e0',
      montes: '#a3c0b0', montesSh: '#97b6a5', lejos: '#8fb39b', niebla: '#eef4ef',
      medio: '#6f9a6a', medioSh: '#5f8a5c', cerca: '#4f7f4a', cercaSh: '#416d3e',
      suelo: '#5f8a54', sueloLuz: '#86b072', tronco: '#7a5a3c', arbol: 'copa', torre: true, flores: true,
    },
    // el Pueblito (capítulo 3, v2.49): la pradera con casitas de techo rojo y humo de las chimeneas
    pueblito: {
      cielo: ['#6f9aa0', '#7fa6a8', '#90b3b0', '#a3c0b8', '#b6cdc2'], astro: 'sol', estrellas: 0, nubeCol: '#f3f6ee', nubeSh: '#dbe6e0',
      montes: '#a3c0b0', montesSh: '#97b6a5', lejos: '#8fb39b', niebla: '#eef4ef',
      medio: '#6f9a6a', medioSh: '#5f8a5c', cerca: '#4f7f4a', cercaSh: '#416d3e',
      suelo: '#7b8f6a', sueloLuz: '#9cb486', tronco: '#7a5a3c', arbol: 'copa', flores: true, casitas: true,
    },
    // la Laguna del Ceibo (capítulo 2, v2.48): bruma baja, agua quieta con reflejos, juncos y ceibos en flor
    laguna: {
      cielo: ['#6d8f93', '#7a9b9d', '#88a7a7', '#97b3b0', '#a8c1bb'], astro: 'sol', estrellas: 0, nubeCol: '#e6eeea', nubeSh: '#cfdcd6',
      montes: '#94aea6', montesSh: '#89a39b', lejos: '#82a096', niebla: '#f1f5f2',
      medio: '#6a8e70', medioSh: '#5b7f61', cerca: '#4a7351', cercaSh: '#3d6244',
      suelo: '#567a55', sueloLuz: '#7d9e70', tronco: '#7a5a3c', arbol: 'copa', floresCopa: '#c9485b', agua: '#7fa3a3', juncos: true, brumaFuerte: true,
    },
    cielo: {
      cielo: ['#7d6aa6', '#9b7fb2', '#c493b0', '#e8a99a', '#f5c79a'], astro: 'sol', estrellas: 12,
      montes: '#f2d7c2', montesSh: '#e4c1aa', lejos: '#f6e2d2', niebla: '#fff1e2',
      medio: '#fbefe4', medioSh: '#ecd6c8', cerca: '#fff7ef', cercaSh: '#f0ddd0',
      suelo: '#fff7ef', sueloLuz: '#ffffff', tronco: '#c79a7a', arbol: 'nube', islas: true,
    },
  };
  const LIBROS = ['#c4553f', '#2f7f7a', '#d9a441', '#5b3f6e', '#34507a', '#8f2f4a', '#4f7a3a', '#e8907a'];

  // ---------------------------------------------------------------- utilidades
  function azarCon(semilla) {
    let a = semilla >>> 0;
    return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  const n1 = (v) => Math.round(v * 10) / 10;
  const P = (d, fill, sw, extra) => `<path d="${d}" fill="${fill}"${sw ? ` stroke="${L}" stroke-width="${sw}" stroke-linejoin="round" stroke-linecap="round"` : ''}${extra ? ' ' + extra : ''}/>`;
  function estrella(cx, cy, r) {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + n1(cx + Math.cos(a) * rr) + ' ' + n1(cy + Math.sin(a) * rr); }
    return d + 'Z';
  }

  // ---------------------------------------------------------------- formas
  function pino(x, y, h, w, c, sh, sw, nieve, rnd) {
    const tr = h * .1, ch = h - tr, n = h > 120 ? 4 : 3, paso = ch / (n + .7);
    let cuerpo = '', sombra = '', blanco = '';
    for (let i = 0; i < n; i++) {
      const tb = y - tr - i * paso, tw = w * (1 - i * .2) / 2 * (.92 + rnd() * .16);
      const apex = i === n - 1 ? y - h : tb - paso * 1.7, th = tb - apex;
      const d = `M${n1(x - tw)} ${n1(tb)} Q${n1(x - tw * .3)} ${n1(tb - th * .5)} ${n1(x)} ${n1(apex)} Q${n1(x + tw * .3)} ${n1(tb - th * .5)} ${n1(x + tw)} ${n1(tb)} Q${n1(x + tw * .3)} ${n1(tb - th * .2)} ${n1(x)} ${n1(tb - th * .12)} Q${n1(x - tw * .3)} ${n1(tb - th * .2)} ${n1(x - tw)} ${n1(tb)}Z`;
      cuerpo += d;
      sombra += `M${n1(x)} ${n1(apex)} Q${n1(x + tw * .3)} ${n1(tb - th * .5)} ${n1(x + tw)} ${n1(tb)} Q${n1(x + tw * .3)} ${n1(tb - th * .2)} ${n1(x)} ${n1(tb - th * .12)}Z`;
      if (nieve) { const k = th * .32; blanco += `M${n1(x - tw * .42)} ${n1(apex + k * 1.25)} Q${n1(x - tw * .15)} ${n1(apex + k * .3)} ${n1(x)} ${n1(apex + 1)} Q${n1(x + tw * .15)} ${n1(apex + k * .3)} ${n1(x + tw * .42)} ${n1(apex + k * 1.25)} Q${n1(x + tw * .2)} ${n1(apex + k * .9)} ${n1(x + tw * .05)} ${n1(apex + k * 1.3)} Q${n1(x - tw * .15)} ${n1(apex + k * .85)} ${n1(x - tw * .42)} ${n1(apex + k * 1.25)}Z`; }
    }
    const tronco = `M${n1(x - w * .06)} ${n1(y - tr - 4)} L${n1(x + w * .06)} ${n1(y - tr - 4)} L${n1(x + w * .07)} ${n1(y)} L${n1(x - w * .07)} ${n1(y)}Z`;
    return (sw ? P(tronco, LUG.tronco, sw) + P(cuerpo, c, sw) : P(tronco, LUG.tronco) + P(cuerpo, c)) + P(sombra, sh) + (blanco ? P(blanco, '#f4f8fa') : '');
  }

  /** Árbol de copa redonda (la Pradera): tronco y tres masas; el contorno abraza a las tres juntas (como nube()). */
  function copa(x, y, h, w, c, sh, sw, rnd) {
    const r0 = w * (.4 + rnd() * .06), cy = y - h * .62;
    const cs = [[x, cy, r0], [x - w * .3, cy + h * .1, r0 * .74], [x + w * .32, cy + h * .08, r0 * .78]];
    const circ = (st, k) => cs.map(([cx, yy, r]) => `<circle cx="${n1(cx)}" cy="${n1(yy)}" r="${n1(r * (k || 1))}"${st}/>`).join('');
    const tronco = `M${n1(x - w * .07)} ${n1(cy + r0 * .4)} L${n1(x + w * .07)} ${n1(cy + r0 * .4)} L${n1(x + w * .09)} ${n1(y)} L${n1(x - w * .09)} ${n1(y)}Z`;
    const somb = `<circle cx="${n1(x + w * .14)}" cy="${n1(cy + r0 * .18)}" r="${n1(r0 * .62)}" fill="${sh}"/><circle cx="${n1(x + w * .36)}" cy="${n1(cy + h * .12)}" r="${n1(r0 * .5)}" fill="${sh}"/>`;
    let luz = sw ? `<circle cx="${n1(x - w * .12)}" cy="${n1(cy - r0 * .3)}" r="${n1(r0 * .22)}" fill="#ffffff" opacity=".12"/>` : '';
    if (sw && LUG.floresCopa) for (let i = 0; i < 6; i++) { const a = rnd() * Math.PI * 2, rr = r0 * (.3 + rnd() * .55); luz += `<ellipse cx="${n1(x + Math.cos(a) * rr)}" cy="${n1(cy + Math.sin(a) * rr * .8)}" rx="${n1(r0 * .09)}" ry="${n1(r0 * .14)}" transform="rotate(${n1(a * 57)} ${n1(x + Math.cos(a) * rr)} ${n1(cy + Math.sin(a) * rr * .8)})" fill="${LUG.floresCopa}" stroke="${L}" stroke-width="1"/>`; }
    return (sw ? P(tronco, LUG.tronco, sw) + circ(` fill="${c}" stroke="${L}" stroke-width="${sw * 2}"`) : P(tronco, LUG.tronco)) + circ(` fill="${c}"`) + somb + luz;
  }

  function cristal(x, y, h, w, c, sh, sw, rnd) {
    const uno = (cx, hh, ww, rot) => {
      const d = `M${n1(cx - ww / 2)} ${n1(y)} L${n1(cx - ww / 2)} ${n1(y - hh * .72)} L${n1(cx)} ${n1(y - hh)} L${n1(cx + ww / 2)} ${n1(y - hh * .72)} L${n1(cx + ww / 2)} ${n1(y)}Z`;
      const s = `M${n1(cx)} ${n1(y - hh)} L${n1(cx + ww / 2)} ${n1(y - hh * .72)} L${n1(cx + ww / 2)} ${n1(y)} L${n1(cx)} ${n1(y)}Z`;
      const brillo = `M${n1(cx - ww * .3)} ${n1(y - hh * .2)} L${n1(cx - ww * .3)} ${n1(y - hh * .66)}`;
      return `<g transform="rotate(${rot} ${n1(cx)} ${n1(y)})">${P(d, c, sw)}${P(s, sh)}<path d="${brillo}" stroke="#ffffff" stroke-opacity=".45" stroke-width="${Math.max(1.5, ww * .08)}" stroke-linecap="round"/></g>`;
    };
    return `<circle cx="${n1(x)}" cy="${n1(y - h * .5)}" r="${n1(h * .55)}" fill="${c}" opacity=".12"/>` +
      uno(x - w * .32, h * .55, w * .34, -18 - rnd() * 8) + uno(x + w * .3, h * .6, w * .32, 16 + rnd() * 8) + uno(x, h, w * .42, (rnd() - .5) * 6);
  }

  function libros(x, y, h, w, c, sh, sw, rnd) {
    let out = '', yy = y, i = 0;
    while (y - yy < h) {
      const bh = 7 + rnd() * 9, bw = w * (.75 + rnd() * .3), dx = (rnd() - .5) * w * .18, col = LIBROS[Math.floor(rnd() * LIBROS.length)];
      const x0 = x - bw / 2 + dx;
      out += `<rect x="${n1(x0)}" y="${n1(yy - bh)}" width="${n1(bw)}" height="${n1(bh)}" rx="2" fill="${col}"${sw ? ` stroke="${L}" stroke-width="${sw}"` : ''}/>`;
      out += `<rect x="${n1(x0 + bw * .7)}" y="${n1(yy - bh)}" width="${n1(bw * .3)}" height="${n1(bh)}" fill="${L}" opacity=".18"/>`;
      if (bh > 10) out += `<path d="M${n1(x0 + 4)} ${n1(yy - bh / 2)} H${n1(x0 + bw * .55)}" stroke="#f3e2b8" stroke-width="1.6" opacity=".7"/>`;
      yy -= bh; i++;
    }
    // vela arriba (solo en los cercanos)
    if (sw) out += `<rect x="${n1(x - 3)}" y="${n1(yy - 12)}" width="6" height="12" fill="#f3e2b8"${sw ? ` stroke="${L}" stroke-width="${Math.min(sw, 2)}"` : ''}/><ellipse class="esc-llama" cx="${n1(x)}" cy="${n1(yy - 16)}" rx="3" ry="5" fill="#f2c66d"/>`;
    void c; void sh;
    return out;
  }

  function nube(x, y, w, c, sh, sw, rnd) {
    const n = 4, cs = [];
    for (let i = 0; i < n; i++) { const t = i / (n - 1); cs.push([x - w / 2 + t * w, y - (Math.sin(t * Math.PI) * w * .22) - rnd() * w * .06, w * (.16 + Math.sin(t * Math.PI) * .14)]); }
    const circ = (st) => cs.map(([cx, cy, r]) => `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(r)}"${st}/>`).join('');
    const base = `<rect x="${n1(x - w / 2)}" y="${n1(y - w * .12)}" width="${n1(w)}" height="${n1(w * .16)}" rx="${n1(w * .08)}"`;
    const somb = `<rect x="${n1(x - w / 2 + 4)}" y="${n1(y - w * .02)}" width="${n1(w - 8)}" height="${n1(w * .06)}" rx="${n1(w * .03)}" fill="${sh}"/>`;
    return (sw ? circ(` fill="${c}" stroke="${L}" stroke-width="${sw * 2}"`) + base + ` fill="${c}" stroke="${L}" stroke-width="${sw * 2}"/>` : '') + circ(` fill="${c}"`) + base + ` fill="${c}"/>` + somb;
  }

  // Flor de ceibo: un racimo de pétalos rojos en forma de quilla (la flor nacional de Argentina y Uruguay)
  function florCeibo(x, y, s, rot, sw) {
    const pet = `M0 0 Q${n1(-4 * s)} ${n1(-7 * s)} ${n1(-1 * s)} ${n1(-13 * s)} Q${n1(3 * s)} ${n1(-8 * s)} 0 0Z`;
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)})">` +
      `<path d="${pet}" fill="#c9485b"${sw ? ` stroke="${L}" stroke-width="${n1(sw * .55)}" stroke-linejoin="round"` : ''}/>` +
      `<path d="M0 0 Q${n1(3 * s)} ${n1(-4 * s)} ${n1(5 * s)} ${n1(-9 * s)} Q${n1(6 * s)} ${n1(-4 * s)} 0 0Z" fill="#e2737a"${sw ? ` stroke="${L}" stroke-width="${n1(sw * .5)}" stroke-linejoin="round"` : ''}/></g>`;
  }

  // Flor de jacarandá: una campanita lila con la boca más clara (verano en las calles de Buenos Aires)
  function florJacaranda(x, y, s, rot, sw) {
    const st = sw ? ` stroke="${L}" stroke-width="${n1(sw * .55)}" stroke-linejoin="round"` : '';
    return `<g transform="translate(${n1(x)} ${n1(y)}) rotate(${n1(rot)})">` +
      `<path d="M0 0 Q${n1(-4.4 * s)} ${n1(-4 * s)} ${n1(-3.8 * s)} ${n1(-10 * s)} Q0 ${n1(-12 * s)} ${n1(3.8 * s)} ${n1(-10 * s)} Q${n1(4.4 * s)} ${n1(-4 * s)} 0 0Z" fill="#9d86d8"${st}/>` +
      `<ellipse cx="0" cy="${n1(-9.8 * s)}" rx="${n1(2.6 * s)}" ry="${n1(1.2 * s)}" fill="#d6c8f4"/></g>`;
  }
  const FLORES = { ceibo: florCeibo, jacaranda: florJacaranda };

  // Luciérnaga del verano: un puntito que titila con su halo (las del canvas siguen aparte)
  function brillo(x, y, r, rnd) {
    return `<g class="esc-titila" style="animation-delay:-${n1(rnd() * 4)}s;animation-duration:${n1(2 + rnd() * 2.5)}s"><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * 3.4)}" fill="#f6e27a" opacity=".16"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r * 1.7)}" fill="#f6e27a" opacity=".35"/><circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="#fff6c2"/></g>`;
  }

  // Guirnalda de lucecitas de colores colgada entre dos puntos (Fiestas)
  function guirnalda(x0, y0, x1, y1, panza, n, rnd) {
    const cx = (x0 + x1) / 2, cy = Math.max(y0, y1) + panza, cols = ['#e0584f', '#f2c66d', '#5fb38a', '#7fb2e0', '#f3f6ee'];
    let out = `<path d="M${n1(x0)} ${n1(y0)} Q${n1(cx)} ${n1(cy)} ${n1(x1)} ${n1(y1)}" stroke="${L}" stroke-width="2.4" fill="none"/>`;
    for (let i = 1; i < n; i++) {
      const t = i / n, u = 1 - t, bx = u * u * x0 + 2 * u * t * cx + t * t * x1, by = u * u * y0 + 2 * u * t * cy + t * t * y1, col = cols[i % cols.length];
      out += `<g class="esc-ventana" style="animation-delay:-${n1(rnd() * 2.6)}s"><circle cx="${n1(bx)}" cy="${n1(by + 6)}" r="9" fill="${col}" opacity=".22"/><rect x="${n1(bx - 1.8)}" y="${n1(by - 1)}" width="3.6" height="3.4" fill="${L}"/><ellipse cx="${n1(bx)}" cy="${n1(by + 6)}" rx="3.4" ry="4.6" fill="${col}" stroke="${L}" stroke-width="1.6"/></g>`;
    }
    return out;
  }

  // NAVIDAD: regalito (caja, tapa, cinta y moño), con el contorno de todo el bosque
  function regalo(x, y, w, h, col, cinta, sw) {
    const s = sw || 1.6, tapa = Math.max(3, h * .26);
    return `<g>${P(`M${n1(x - w / 2)} ${n1(y)} V${n1(y - h + tapa)} H${n1(x + w / 2)} V${n1(y)}Z`, col, s)}` +
      `<rect x="${n1(x + w * .18)}" y="${n1(y - h + tapa)}" width="${n1(w * .32)}" height="${n1(h - tapa)}" fill="${L}" opacity=".16"/>` +
      `<rect x="${n1(x - w * .09)}" y="${n1(y - h + tapa)}" width="${n1(w * .18)}" height="${n1(h - tapa)}" fill="${cinta}"/>` +
      P(`M${n1(x - w * .58)} ${n1(y - h + tapa)} V${n1(y - h)} H${n1(x + w * .58)} V${n1(y - h + tapa)}Z`, col, s) +
      `<rect x="${n1(x - w * .09)}" y="${n1(y - h)}" width="${n1(w * .18)}" height="${n1(tapa)}" fill="${cinta}"/>` +
      P(`M${n1(x)} ${n1(y - h)} C${n1(x - w * .5)} ${n1(y - h - h * .45)} ${n1(x - w * .55)} ${n1(y - h + 1)} ${n1(x)} ${n1(y - h)} C${n1(x + w * .55)} ${n1(y - h + 1)} ${n1(x + w * .5)} ${n1(y - h - h * .45)} ${n1(x)} ${n1(y - h)}Z`, cinta, s * .8) + '</g>';
  }
  const REGALOS = [['#d9534a', '#f2c66d'], ['#2f7f7a', '#f3f6ee'], ['#f2c66d', '#d9534a'], ['#7a66c9', '#f2c66d'], ['#f3f6ee', '#d9534a']];

  // NAVIDAD: el trineo con dos renos, mirando a la derecha (viewBox 0 0 230 80). Genérico, nuestro trazo: el que
  // maneja es un bulto rojo con gorro y barba (no un personaje de ninguna marca) y los renos no tienen nariz roja.
  function trineo(conChispas) {
    const s = (d, fill, w) => `<path d="${d}" fill="${fill}" stroke="${L}" stroke-width="${w || 4}" stroke-linejoin="round" stroke-linecap="round"/>`;
    const linea = (d, col, w) => `<path d="${d}" stroke="${L}" stroke-width="${w + 3}" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
    const reno = (x, y, fase) => {
      // patas en dos poses que se alternan (galope en el aire): .pata-a y .pata-b
      const patasA = `M${x - 9} ${y + 4} L${x - 20} ${y + 12} M${x - 6} ${y + 5} L${x - 15} ${y + 15} M${x + 8} ${y + 4} L${x + 19} ${y + 9} M${x + 11} ${y + 3} L${x + 21} ${y + 3}`;
      const patasB = `M${x - 9} ${y + 4} L${x - 13} ${y + 16} M${x - 6} ${y + 5} L${x - 4} ${y + 17} M${x + 8} ${y + 4} L${x + 10} ${y + 16} M${x + 11} ${y + 3} L${x + 15} ${y + 14}`;
      return `<g class="trineo-reno" style="--f:${fase}s">
        <g class="pata-a">${linea(patasA, '#6e4630', 3.2)}</g><g class="pata-b">${linea(patasB, '#6e4630', 3.2)}</g>
        ${s(`M${x - 17} ${y - 1} C${x - 22} ${y - 6} ${x - 22} ${y - 9} ${x - 18} ${y - 8}`, '#f3f6ee', 3)}
        ${s(`M${x - 16} ${y} C${x - 16} ${y - 8} ${x + 10} ${y - 10} ${x + 14} ${y - 3} C${x + 16} ${y + 4} ${x - 12} ${y + 8} ${x - 16} ${y}Z`, '#8a5a3c')}
        <path d="M${x - 10} ${y + 3} C${x - 2} ${y + 5} ${x + 8} ${y + 3} ${x + 12} ${y}" stroke="#c9a06a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
        ${s(`M${x + 9} ${y - 5} L${x + 15} ${y - 15} L${x + 20} ${y - 12} L${x + 15} ${y - 2}Z`, '#8a5a3c')}
        ${linea(`M${x + 16} ${y - 19} L${x + 13} ${y - 27} M${x + 14} ${y - 24} L${x + 9} ${y - 27} M${x + 19} ${y - 19} L${x + 22} ${y - 27} M${x + 21} ${y - 24} L${x + 26} ${y - 26}`, '#e8d3a8', 2.4)}
        ${s(`M${x + 13} ${y - 18} C${x + 14} ${y - 23} ${x + 22} ${y - 23} ${x + 24} ${y - 18} L${x + 29} ${y - 15} C${x + 30} ${y - 12} ${x + 26} ${y - 11} ${x + 22} ${y - 12} C${x + 18} ${y - 11} ${x + 13} ${y - 13} ${x + 13} ${y - 18}Z`, '#8a5a3c')}
        <circle cx="${x + 29}" cy="${y - 14.6}" r="2.2" fill="${L}"/><circle cx="${x + 19}" cy="${y - 18.5}" r="1.4" fill="${L}"/>
        <circle cx="${x + 15}" cy="${y - 5}" r="2.4" fill="#f2c66d" stroke="${L}" stroke-width="1.6"/></g>`;
    };
    // riendas doradas que unen todo
    const riendas = linea('M95 31 Q112 42 132 40 Q154 36 182 34', '#f2c66d', 2) + linea('M100 44 L126 42', '#f2c66d', 2);
    const bolsa = s('M30 30 C22 18 30 6 40 6 C50 4 58 14 54 30Z', '#6e4630') + s('M33 10 L40 3 L46 10', 'none', 3.4) + s('M36 4 h10 v6 h-10z', '#d9534a', 2.6) + `<rect x="40" y="4" width="2.4" height="6" fill="#f2c66d"/>`;
    // el que maneja: abrigo rojo, cara, barba hacia adelante y el gorro que flamea para atrás
    const conductor = s('M58 34 C56 20 62 14 72 14 C82 14 86 22 84 34Z', '#d9534a') +
      `<path d="M59 26 C65 28 78 28 84 26" stroke="#f3f6ee" stroke-width="4" fill="none"/>` +
      `<circle cx="74" cy="7" r="7.5" fill="#efb39d" stroke="${L}" stroke-width="3.4"/>` +
      s('M72 9 C74 13 80 13 84 9 C87 14 86 22 78 24 C72 25 68 21 69 15 C70 12 71 10 72 9Z', '#f3f6ee', 3.2) +
      `<circle cx="82" cy="7.5" r="2.8" fill="#e8907a" stroke="${L}" stroke-width="1.8"/><circle cx="76" cy="4" r="1.3" fill="${L}"/>` +
      s('M66 3 C66 -5 76 -8 82 -2 C76 -4 68 -4 60 -2 C58 -1 56 2 55 5 C58 3 62 3 66 3Z', '#d9534a', 3.2) +
      s('M64 4 C70 0 78 0 84 3', 'none', 6.5) + `<path d="M64 4 C70 0 78 0 84 3" stroke="#f3f6ee" stroke-width="3.4" fill="none" stroke-linecap="round"/>` +
      `<circle cx="54" cy="6" r="3.6" fill="#f3f6ee" stroke="${L}" stroke-width="2.4"/>` +
      linea('M80 26 L94 31', '#d9534a', 4.4) + `<circle cx="95" cy="31" r="3" fill="#3a2f2b" stroke="${L}" stroke-width="1.8"/>`;
    const caja = s('M16 30 C14 22 20 18 26 20 L92 24 C98 24 100 30 96 36 L90 48 L24 48 C18 44 16 38 16 30Z', '#c4453f') +
      `<path d="M26 40 L90 42" stroke="#f2c66d" stroke-width="3" stroke-linecap="round"/><path d="M80 25 L92 25 C97 26 98 31 95 35 L89 47 L76 47Z" fill="#a33a35"/>` +
      `<path d="M20 26 C22 22 28 22 30 26" stroke="#f2c66d" stroke-width="2.4" fill="none" stroke-linecap="round"/>`;
    const patin = linea('M14 56 L92 56 C100 56 104 50 102 45 C100 41 95 42 96 46 M30 48 L30 56 M76 48 L76 56', '#f2c66d', 2.8);
    const chispas = conChispas ? `<g class="trineo-chispas"><circle cx="6" cy="56" r="2.4" fill="#fff1bf"/><circle cx="-4" cy="50" r="1.6" fill="#fff1bf"/><circle cx="-10" cy="60" r="1.4" fill="#f2c66d"/></g>` : '';
    return `<svg viewBox="-14 -12 244 84" xmlns="http://www.w3.org/2000/svg">${chispas}${riendas}${bolsa}${conductor}${caja}${patin}${reno(140, 40, 0)}${reno(190, 36, -.18)}</svg>`;
  }

  // Ceibo: tronco retorcido que se abre en ramas y copa ancha y despareja, verde oliva (para que no se confunda con
  // los pinos) y salpicada de racimos rojos. Mismo trazo que el resto: tonos planos y contorno.
  function ceibo(x, y, h, w, cerca, sw, rnd, flores, tipo) {
    const jac = tipo === 'jacaranda', flor = jac ? florJacaranda : florCeibo;
    const hoja = jac ? (cerca ? '#6c5a9e' : '#8a77bf') : cerca ? '#2e4d3b' : '#4b6f56', hojaSh = jac ? (cerca ? '#57478a' : '#7362a8') : cerca ? '#243f30' : '#3e5e48', corteza = cerca ? '#5a4638' : '#6b5646';
    const tr = h * .5, tw = w * .07;
    const tronco = `M${n1(x - tw)} ${n1(y)} Q${n1(x - tw * 2)} ${n1(y - tr * .4)} ${n1(x - tw * .4)} ${n1(y - tr * .62)}` +
      ` Q${n1(x - w * .22)} ${n1(y - tr * .8)} ${n1(x - w * .3)} ${n1(y - tr * 1.05)} L${n1(x - w * .22)} ${n1(y - tr * 1.08)} Q${n1(x - w * .12)} ${n1(y - tr * .86)} ${n1(x - tw * .2)} ${n1(y - tr * .78)}` +
      ` L${n1(x - tw * .3)} ${n1(y - tr * 1.1)} L${n1(x + tw * .5)} ${n1(y - tr * 1.1)} L${n1(x + tw * .4)} ${n1(y - tr * .8)}` +
      ` Q${n1(x + w * .16)} ${n1(y - tr * .9)} ${n1(x + w * .27)} ${n1(y - tr * 1.1)} L${n1(x + w * .34)} ${n1(y - tr * 1.04)} Q${n1(x + w * .2)} ${n1(y - tr * .72)} ${n1(x + tw * 1.2)} ${n1(y - tr * .52)}` +
      ` Q${n1(x + tw * 1.9)} ${n1(y - tr * .2)} ${n1(x + tw * 1.3)} ${n1(y)}Z`;
    const grieta = `M${n1(x)} ${n1(y - 3)} Q${n1(x + tw * .6)} ${n1(y - tr * .3)} ${n1(x - tw * .1)} ${n1(y - tr * .58)}`;
    // copa: lóbulos en abanico sobre las ramas, más anchos que altos
    const copa = [], base = y - tr * 1.05;
    const lobulos = [[-.36, .02, .17], [-.2, -.1, .2], [0, -.15, .22], [.2, -.1, .2], [.36, .02, .17], [-.1, .06, .18], [.12, .05, .18]];
    for (const [dx, dy, r] of lobulos) copa.push([x + dx * w + (rnd() - .5) * w * .04, base + dy * w, r * w * (.92 + rnd() * .16)]);
    const circ = (fill, st) => copa.map(([cx, cy, r]) => `<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(r)}" fill="${fill}"${st || ''}/>`).join('');
    let out = P(tronco, corteza, sw) + `<path d="${grieta}" stroke="${L}" stroke-opacity=".35" stroke-width="${n1(Math.max(1.2, tw * .35))}" fill="none" stroke-linecap="round"/>`;
    if (sw) out += circ(hoja, ` stroke="${L}" stroke-width="${sw * 2}"`);
    out += circ(hoja);
    out += copa.map(([cx, cy, r]) => `<circle cx="${n1(cx + r * .22)}" cy="${n1(cy + r * .32)}" r="${n1(r * .66)}" fill="${hojaSh}"/>`).join('');
    if (flores) {
      const n = Math.round((jac ? 14 : 8) + w / (jac ? 6 : 9)), s = Math.min(1.7, Math.max(.75, w / 85)) * (jac ? .8 : 1);
      for (let i = 0; i < n; i++) {
        const [cx, cy, r] = copa[Math.floor(rnd() * copa.length)], a = -Math.PI * (.05 + rnd() * .9), d = r * (.35 + rnd() * .6);
        out += flor(cx + Math.cos(a) * d, cy + Math.sin(a) * d + 9 * s, s, -35 + rnd() * 70, sw);
      }
    }
    return out;
  }

  function cerros(W, yBase, amp, n, rnd) {
    let d = `M-10 ${n1(yBase + amp)}`;
    const pts = [];
    for (let i = 0; i <= n; i++) pts.push([(W + 20) * i / n - 10, yBase - rnd() * amp]);
    d += ` L${n1(pts[0][0])} ${n1(pts[0][1])}`;
    for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i]; d += ` Q${n1((x0 + x1) / 2)} ${n1(Math.min(y0, y1) - amp * .5)} ${n1(x1)} ${n1(y1)}`; }
    return d;
  }

  let LUG = LUGARES.bosque;

  /**
   * Genera el HTML de las capas para un tamaño y un lugar.
   * temp (temporada, solo en el bosque): { medio: cada cuántos árboles del medio va un ceibo, cerca: índice del árbol
   * grande que pasa a ser ceibo, suelo: flores rojas en el pasto, petalos: cuántas flores caen, arbol: 'ceibo' o 'jacaranda'
   * (y su flor), luces: luciérnagas quietas que titilan, guirnalda: lucecitas de colores entre los árboles grandes,
   * estrellas: cada cuántos pinos del medio llevan estrella y bolitas; Navidad (v2.64.8, lab/navidad.html): nieve: pinos
   * nevados, copos: cuántos copos caen, estrellaGrande: estrella grande en el pino más alto de un costado, bolas: bolas en
   * ese pino, regalos: en cuántos pinos con estrella hay regalitos al pie }. Sin temp, el bosque de siempre.
   */
  function generar(W0, H0, lugar, temp) {
    LUG = LUGARES[lugar] || LUGARES.bosque;
    const T = (lugar || 'bosque') === 'bosque' ? (temp === undefined ? Escena.temporada : temp) || {} : {};
    const C = LUG, M = 28, W = W0 + M * 2, H = H0 + M * 2;
    const rnd = azarCon(({ bosque: 7, cueva: 11, biblioteca: 23, cumbre: 31, cielo: 43, pradera: 53, laguna: 61, pueblito: 67 }[lugar] || 7) * 1000 + Math.round(W0 / 50));
    const svg = (cls, inner, prof) => `<svg class="esc-capa ${cls}" data-prof="${prof}" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" style="left:${-M}px;top:${-M}px" xmlns="http://www.w3.org/2000/svg">${inner}</svg>`;
    const arbol = (x, y, h, w, c, sh, sw) => C.arbol === 'cristal' ? cristal(x, y, h, w, c, sh, sw, rnd)
      : C.arbol === 'libros' ? libros(x, y, h, w * .55, c, sh, sw, rnd)
        : C.arbol === 'nube' ? nube(x, y - h * .3, w * 1.6, c, sh, sw / 2, rnd)
          : C.arbol === 'copa' ? copa(x, y, h * .9, w * 1.5, c, sh, sw, rnd)
          : pino(x, y, h, w, c, sh, sw, C.arbol === 'pinoNieve' || (T.nieve && C.arbol === 'pino'), rnd);   // NAVIDAD: nieve en los pinos
    const esc = Math.max(.75, Math.min(1.25, Math.min(W0, H0 * .7) / 420));

    // ---- cielo
    let cielo = '';
    const bandas = C.cielo, hb = H * .62 / bandas.length;
    cielo += `<rect width="${W}" height="${H}" fill="${bandas[bandas.length - 1]}"/>`;
    bandas.forEach((col, i) => { cielo += `<rect y="${n1(i * hb - 1)}" width="${W}" height="${n1(hb + 2)}" fill="${col}"/>`; });
    for (let i = 0; i < C.estrellas; i++) {
      const x = rnd() * W, y = rnd() * H * .45, r = .7 + rnd() * 1.4;
      cielo += rnd() < .12 ? `<path class="esc-titila" style="animation-delay:${n1(rnd() * 4)}s" d="${estrella(x, y, r * 2.6)}" fill="#fff6d8"/>`
        : `<circle class="esc-titila" style="animation-delay:${n1(rnd() * 4)}s" cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="#fff6d8"/>`;
    }
    if (C.astro) {
      const ax = W * .76, ay = H * .15, ar = Math.min(W0, H0) * .075 + 14;
      const col = C.astro === 'sol' ? '#fff1c9' : '#f3efd6';
      cielo += `<g class="esc-astro"><circle cx="${n1(ax)}" cy="${n1(ay)}" r="${n1(ar * 2.3)}" fill="${col}" opacity=".06"/><circle cx="${n1(ax)}" cy="${n1(ay)}" r="${n1(ar * 1.6)}" fill="${col}" opacity=".1"/>
        <circle cx="${n1(ax)}" cy="${n1(ay)}" r="${n1(ar)}" fill="${col}" stroke="${L}" stroke-width="3"/>` +
        (C.astro === 'luna' ? `<circle cx="${n1(ax + ar * .3)}" cy="${n1(ay - ar * .2)}" r="${n1(ar * .2)}" fill="#e0dabb"/><circle cx="${n1(ax - ar * .32)}" cy="${n1(ay + ar * .3)}" r="${n1(ar * .14)}" fill="#e0dabb"/><circle cx="${n1(ax - ar * .1)}" cy="${n1(ay - ar * .45)}" r="${n1(ar * .09)}" fill="#e0dabb"/><path d="M${n1(ax + ar * .55)} ${n1(ay + ar * .45)} A${n1(ar)} ${n1(ar)} 0 0 1 ${n1(ax - ar * .2)} ${n1(ay + ar * .95)}" stroke="#d6cfae" stroke-width="${n1(ar * .16)}" fill="none" stroke-linecap="round"/>` : '') + '</g>';
    }
    // nubes que cruzan
    const nNubes = C.arbol === 'nube' ? 5 : C.astro ? 5 : 0;
    for (let i = 0; i < nNubes; i++) {
      const y = H * (.07 + rnd() * .3), w = (80 + rnd() * 90) * esc, dur = 45 + rnd() * 60;
      cielo += `<g class="esc-nube" style="animation-duration:${n1(dur)}s;animation-delay:-${n1(rnd() * dur)}s;--ancho:${W + w * 2}px"><g transform="translate(${-w} 0)" opacity="${C.arbol === 'nube' ? .9 : .95}">${C.arbol === 'nube' ? nube(0, y, w, '#ffffff', '#f5e3d6', 0, rnd) : nube(0, y, w, C.nubeCol || C.lejos, C.nubeSh || C.medioSh, 1.5, rnd)}</g></g>`;
    }
    if (C.estalactitas) {
      let d = `M-10 -10 L${W + 10} -10 L${W + 10} ${n1(H * .05)}`;
      for (let x = W + 10; x > -10;) { const w = 18 + rnd() * 40, h = 20 + rnd() * (H * .12); d += ` L${n1(x - w / 2)} ${n1(H * .04 + h)} L${n1(x - w)} ${n1(H * .05)}`; x -= w; }
      cielo += P(d + ' Z', C.cerca, 3);
    }

    // ---- lejos: montes, árboles chicos, torre, niebla
    let lejos = '';
    const yMonte = H * .5;
    if (C.nieve) {
      for (let i = 0; i < 4; i++) {
        const x = W * (.08 + i * .28 + rnd() * .05), y = yMonte - H * .1, w = W * (.17 + rnd() * .05), base = y + H * .22;
        lejos += P(`M${n1(x - w)} ${n1(base)} L${n1(x)} ${n1(y - H * .06)} L${n1(x + w)} ${n1(base)}`, '#c9d8e1', 2.5)
          + P(`M${n1(x)} ${n1(y - H * .06)} L${n1(x + w)} ${n1(base)} L${n1(x + w * .15)} ${n1(base)}Z`, '#a9bfcc')
          + P(`M${n1(x - w * .3)} ${n1(y + H * .015)} L${n1(x)} ${n1(y - H * .06)} L${n1(x + w * .3)} ${n1(y + H * .015)} L${n1(x + w * .12)} ${n1(y + H * .005)} L${n1(x)} ${n1(y + H * .025)} L${n1(x - w * .14)} ${n1(y + H * .004)}Z`, '#ffffff', 2);
      }
    }
    lejos += P(cerros(W, yMonte, H * .12, 5, rnd) + ` L${W + 10} ${H} L-10 ${H}Z`, C.montes);
    const yLejos = H * .58;
    lejos += P(cerros(W, yLejos, H * .04, 8, rnd) + ` L${W + 10} ${H} L-10 ${H}Z`, C.lejos);
    if (C.torre) {
      const tx = W * .82, ty = yLejos + H * .005, th = H * .07 * esc + 26, tw = th * .5;
      lejos += `<g class="esc-torre">${P(`M${n1(tx - tw / 2)} ${n1(ty)} L${n1(tx - tw * .4)} ${n1(ty - th)} L${n1(tx + tw * .4)} ${n1(ty - th)} L${n1(tx + tw / 2)} ${n1(ty)}Z`, '#4a6c6b', 2.5)}
        ${P(`M${n1(tx - tw * .55)} ${n1(ty - th + 6)} L${n1(tx - tw * .55)} ${n1(ty - th - 4)} L${n1(tx + tw * .55)} ${n1(ty - th - 4)} L${n1(tx + tw * .55)} ${n1(ty - th + 6)}Z`, '#56787a', 2.5)}${P(`M${n1(tx - tw * .65)} ${n1(ty - th - 3)} L${n1(tx)} ${n1(ty - th - tw * 1.5)} L${n1(tx + tw * .65)} ${n1(ty - th - 3)}Z`, '#2f7f7a', 2.5)}
        <path d="${estrella(tx, ty - th - tw * 1.6, tw * .28)}" fill="#fff1bf" stroke="${L}" stroke-width="1.5"/>
        <rect class="esc-ventana" x="${n1(tx - tw * .14)}" y="${n1(ty - th * .78)}" width="${n1(tw * .28)}" height="${n1(tw * .42)}" rx="${n1(tw * .14)}" fill="#f2c66d"/>
        <rect class="esc-ventana" style="animation-delay:-1.3s" x="${n1(tx - tw * .12)}" y="${n1(ty - th * .42)}" width="${n1(tw * .24)}" height="${n1(tw * .34)}" rx="${n1(tw * .12)}" fill="#f2c66d"/></g>`;
    }
    const nLejos = Math.round(W / 26);
    for (let i = 0; i < nLejos; i++) {
      const x = (i + rnd() * .8) * W / nLejos, h = (34 + rnd() * 26) * esc, y = yLejos + rnd() * H * .03;
      if (C.torre && Math.abs(x - W * .82) < 30) continue;
      lejos += arbol(x, y, h, h * .5, C.lejos, C.lejos, 0);
    }
    lejos += `<g class="esc-niebla-a"><ellipse cx="${n1(W * .3)}" cy="${n1(yLejos + 4)}" rx="${n1(W * .45)}" ry="${n1(H * .03)}" fill="${C.niebla}" opacity=".2"/><ellipse cx="${n1(W * .85)}" cy="${n1(yLejos + 10)}" rx="${n1(W * .35)}" ry="${n1(H * .03)}" fill="${C.niebla}" opacity=".16"/></g>`;
    if (C.librosVolando) {
      for (let i = 0; i < 5; i++) {
        const x = W * (.1 + rnd() * .8), y = H * (.12 + rnd() * .3), s = (.7 + rnd() * .6) * esc, col = LIBROS[i % LIBROS.length];
        lejos += `<g class="esc-flota" style="animation-delay:-${n1(rnd() * 5)}s"><g transform="translate(${n1(x)} ${n1(y)}) scale(${n1(s)})">${P('M0 0 Q-12 -8 -24 -4 L-24 10 Q-12 6 0 14 Q12 6 24 10 L24 -4 Q12 -8 0 0Z', '#f3e2b8', 2.5)}${P('M0 0 L0 14', 'none', 2)}${P('M-24 10 Q-12 6 0 14 Q12 6 24 10 L24 13 Q12 9 0 17 Q-12 9 -24 13Z', col, 2)}</g></g>`;
      }
    }
    if (C.islas) {
      for (let i = 0; i < 2; i++) {
        const x = W * (.2 + i * .55 + rnd() * .1), y = H * (.3 + rnd() * .1), w = (50 + rnd() * 30) * esc;
        lejos += `<g class="esc-flota" style="animation-delay:-${i * 2.5}s">${P(`M${n1(x - w / 2)} ${n1(y)} Q${n1(x)} ${n1(y - 8)} ${n1(x + w / 2)} ${n1(y)} L${n1(x + w * .1)} ${n1(y + w * .5)} Z`, '#c79a7a', 2.5)}${P(`M${n1(x - w / 2)} ${n1(y)} Q${n1(x)} ${n1(y - 8)} ${n1(x + w / 2)} ${n1(y)} Q${n1(x)} ${n1(y + 6)} ${n1(x - w / 2)} ${n1(y)}Z`, '#8fbf7a', 2.5)}${pino(x + w * .15, y - 2, w * .5, w * .3, '#5f9a6a', '#4f855a', 2, false, rnd)}</g>`;
      }
    }

    // ---- medio: cerro y árboles que se mecen
    let medio = '';
    const yMedio = H * .68;
    medio += P(cerros(W, yMedio, H * .05, 6, rnd) + ` L${W + 10} ${H} L-10 ${H}Z`, C.medioSh, 0);
    const nMedio = Math.max(5, Math.round(W / 58)), pinosFiesta = [];
    for (let i = 0; i < nMedio; i++) {
      const x = (i + .2 + rnd() * .6) * W / nMedio, h = (70 + rnd() * 50) * esc, y = yMedio + rnd() * H * .04;
      const esCeibo = T.medio && i % T.medio === 1, conEstrella = !esCeibo && T.estrellas && C.arbol === 'pino' && i % T.estrellas === 0;
      let adorno = '';
      if (conEstrella) {
        const cols = ['#e0584f', '#f2c66d', '#7fb2e0'];
        for (let k = 0; k < 4; k++) { const f = .3 + k * .17, dx = (rnd() - .5) * h * .52 * (1 - f) * .8; adorno += `<circle cx="${n1(x + dx)}" cy="${n1(y - h * f)}" r="${n1(2.6 * esc)}" fill="${cols[k % 3]}" stroke="${L}" stroke-width="1.3"/>`; }
        adorno += `<path class="esc-ventana" d="${estrella(x, y - h - 3, 7 * esc)}" fill="#f2c66d" stroke="${L}" stroke-width="1.8"/>`;
      }
      // NAVIDAD: se arma la lista y se escribe después, para poder elegir el pino de la estrella grande (mismo azar)
      const abre = `<g class="esc-arbol" data-x="${n1(x - M)}" style="--d:${n1(5 + rnd() * 3)}s;animation-delay:-${n1(rnd() * 6)}s">`;
      pinosFiesta.push({ x, y, h, abre, cuerpo: esCeibo ? ceibo(x, y, h * .95, h * .95, false, 2.5, rnd, true, T.arbol) : arbol(x, y, h, h * .52, C.medio, C.medioSh, 2.5), adorno, conEstrella, esCeibo });
    }
    // NAVIDAD: estrella grande (y bolas, con T.bolas) en el pino más alto de los costados (al medio está Silabo)
    if (T.estrellaGrande && C.arbol === 'pino') {
      const lado = pinosFiesta.filter((a) => !a.esCeibo && ((a.x - M > W0 * .06 && a.x - M < W0 * .27) || (a.x - M > W0 * .73 && a.x - M < W0 * .94)));
      const big = lado.sort((a, b) => b.h - a.h)[0];
      if (big) {
        const { x, y, h } = big, r = 12 * esc, ty = y - h - r * .45;
        let s = '';
        if (T.bolas) {
          const cols = ['#d9534a', '#f2c66d', '#7fb2e0', '#f3f6ee', '#d9534a', '#f2c66d', '#7fb2e0'];
          [[.18, -.55], [.24, .5], [.36, -.15], [.42, .55], [.52, -.45], [.6, .2], [.72, -.1]].forEach(([f, dx], k) => {
            const bx = x + dx * h * .24 * (1 - f) * 1.4, by = y - h * f;
            s += `<circle cx="${n1(bx)}" cy="${n1(by)}" r="${n1(3.3 * esc)}" fill="${cols[k]}" stroke="${L}" stroke-width="1.5"/><circle cx="${n1(bx - 1)}" cy="${n1(by - 1)}" r="${n1(1 * esc)}" fill="#fff" opacity=".7"/>`;
          });
        }
        // sin halo: un disco atrás se lee como una moneda. Destellitos alrededor que titilan
        s += `<g class="esc-titila"><path d="M${n1(x - r * 1.7)} ${n1(ty - r * .2)} h${n1(r * .5)} M${n1(x + r * 1.2)} ${n1(ty - r * .2)} h${n1(r * .5)} M${n1(x)} ${n1(ty - r * 1.75)} v${n1(r * .45)}" stroke="#fff1bf" stroke-width="2" stroke-linecap="round"/></g>` +
          `<path d="${estrella(x, ty, r)}" fill="#f2c66d" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/><path d="${estrella(x - r * .12, ty - r * .14, r * .42)}" fill="#fff1bf"/>`;
        big.adorno = (T.bolas ? '' : big.adorno.replace(/<path class="esc-ventana"[^>]*\/>/, '')) + s;   // la chica se va
      }
    }
    for (const a of pinosFiesta) medio += `${a.abre}${a.cuerpo}${a.adorno}</g>`;
    // NAVIDAD: regalitos al pie de los pinos con estrella (quietos, no se mecen con el árbol)
    if (T.regalos) {
      pinosFiesta.filter((a) => a.conEstrella).slice(0, T.regalos).forEach(({ x, y, h }, i) => {
        const k = esc * (h > 95 ? 1.35 : 1.15), c = (j) => REGALOS[(i * 2 + j) % REGALOS.length];
        medio += regalo(x - 11 * k, y + 1, 11 * k, 9 * k, c(0)[0], c(0)[1]) + regalo(x + 10 * k, y + 2, 9 * k, 12 * k, c(1)[0], c(1)[1]) + regalo(x + 1 * k, y + 3, 8 * k, 6 * k, c(2)[0], c(2)[1]);
      });
    }
    medio += `<g class="esc-niebla-b"><ellipse cx="${n1(W * .6)}" cy="${n1(yMedio + 14)}" rx="${n1(W * .5)}" ry="${n1(H * .03)}" fill="${C.niebla}" opacity=".2"/></g>`;
    if (C.agua) {
      const yA = yMedio + H * .045;
      medio += P(`M-10 ${n1(yA)} Q${n1(W * .3)} ${n1(yA - H * .012)} ${n1(W * .6)} ${n1(yA)} T${W + 10} ${n1(yA)} V${H + 10} H-10Z`, C.agua, 2.5);
      for (let i = 0; i < 9; i++) {
        const x = rnd() * W, y = yA + H * (.025 + rnd() * .12), w = (18 + rnd() * 40) * esc;
        medio += `<path class="c-brilla" style="animation-delay:-${n1(rnd() * 3)}s" d="M${n1(x - w / 2)} ${n1(y)} H${n1(x + w / 2)}" stroke="#c9e2e0" stroke-width="2.4" stroke-linecap="round" opacity=".8"/>`;
      }
      for (let i = 0; i < 4; i++) {
        const x = W * (.1 + rnd() * .8), y = yA + H * (.05 + rnd() * .1), r = (10 + rnd() * 8) * esc;
        medio += `<ellipse cx="${n1(x)}" cy="${n1(y)}" rx="${n1(r)}" ry="${n1(r * .36)}" fill="#6f9a66" stroke="${L}" stroke-width="2"/>` + (rnd() < .6 ? `<circle cx="${n1(x + r * .2)}" cy="${n1(y - r * .2)}" r="${n1(r * .22)}" fill="#e8a6c0" stroke="${L}" stroke-width="1.4"/>` : '');
      }
    }
    if (C.casitas) {
      // casitas entre los árboles: pared clara, techo rojo, ventana encendida y humo
      for (let i = 0; i < 4; i++) {
        const x = W * (.12 + i * .25 + rnd() * .06), y = yMedio + H * .03 + rnd() * H * .01, w = (34 + rnd() * 12) * esc, h = w * .72;
        medio += P(`M${n1(x - w / 2)} ${n1(y)} V${n1(y - h)} H${n1(x + w / 2)} V${n1(y)}Z`, '#efd9b6', 2.5) + P(`M${n1(x + w * .2)} ${n1(y)} V${n1(y - h)} H${n1(x + w / 2)} V${n1(y)}Z`, '#dcc39b')
          + P(`M${n1(x - w * .62)} ${n1(y - h)} L${n1(x)} ${n1(y - h - w * .5)} L${n1(x + w * .62)} ${n1(y - h)}Z`, '#c46a4a', 2.5)
          + P(`M${n1(x + w * .22)} ${n1(y - h - w * .1)} V${n1(y - h - w * .42)} H${n1(x + w * .36)} V${n1(y - h - w * .2)}`, '#8a5a3c', 2)
          + `<rect class="esc-ventana" x="${n1(x - w * .28)}" y="${n1(y - h * .66)}" width="${n1(w * .22)}" height="${n1(h * .26)}" rx="2" fill="#f2c66d" stroke="${L}" stroke-width="1.6"/>`
          + P(`M${n1(x + w * .02)} ${n1(y)} V${n1(y - h * .5)} H${n1(x + w * .18)} V${n1(y)}Z`, '#7a5638', 1.8)
          + `<circle class="esc-flota" cx="${n1(x + w * .29)}" cy="${n1(y - h - w * .56)}" r="${n1(w * .09)}" fill="#f3efe6" opacity=".8"/>`;
      }
    }
    if (C.brumaFuerte) medio += `<g class="esc-niebla-a"><ellipse cx="${n1(W * .35)}" cy="${n1(yMedio - H * .02)}" rx="${n1(W * .6)}" ry="${n1(H * .05)}" fill="${C.niebla}" opacity=".32"/><ellipse cx="${n1(W * .9)}" cy="${n1(yMedio + H * .02)}" rx="${n1(W * .4)}" ry="${n1(H * .04)}" fill="${C.niebla}" opacity=".26"/></g>`;

    // ---- cerca: árboles grandes en los costados, suelo, detalles
    let cerca = '';
    const ySuelo = H * .9;
    const lados = W0 > H0 ? [.04, .14, .86, .96] : [-.02, .1, .92, 1.03];
    lados.forEach((fx, i) => {
      const x = W * fx, h = (i % 2 ? 160 : 210) * esc * (W0 > H0 ? 1.4 : 1), y = ySuelo + 10 + rnd() * 10;
      const esCeibo = T.cerca !== undefined && i === T.cerca;
      cerca += `<g class="esc-arbol grande" data-x="${n1(x - M)}" style="--d:${n1(6 + rnd() * 3)}s;animation-delay:-${n1(rnd() * 6)}s">${esCeibo ? ceibo(x, y, h * 1.25, h * 1.15, true, 3, rnd, true, T.arbol) : arbol(x, y, h, h * .5, C.cerca, C.cercaSh, 3)}</g>`;
    });
    if (C.buho) {
      const bx = W * lados[1] + 4, by = ySuelo - 70 * esc;
      cerca += `<g class="esc-buho" data-x="${n1(bx - M)}"><g class="esc-ojos" style="transform-origin:${n1(bx)}px ${n1(by)}px"><circle cx="${n1(bx - 5)}" cy="${n1(by)}" r="3.4" fill="#f2c66d"/><circle cx="${n1(bx + 5)}" cy="${n1(by)}" r="3.4" fill="#f2c66d"/><circle cx="${n1(bx - 4.4)}" cy="${n1(by)}" r="1.4" fill="${L}"/><circle cx="${n1(bx + 5.6)}" cy="${n1(by)}" r="1.4" fill="${L}"/></g></g>`;
    }
    cerca += P(cerros(W, ySuelo, H * .025, 5, rnd) + ` L${W + 10} ${H + 10} L-10 ${H + 10}Z`, C.suelo, 3);
    for (let i = 0; i < Math.round(W / 40); i++) {
      const x = rnd() * W, y = ySuelo + 6 + rnd() * H * .06;
      // en la Laguna, juncos y totoras
      if (C.juncos && rnd() < .45) {
        const h = (22 + rnd() * 26) * esc;
        cerca += `<path d="M${n1(x)} ${n1(y)} Q${n1(x - 3)} ${n1(y - h * .6)} ${n1(x + 2)} ${n1(y - h)}" stroke="${L}" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M${n1(x)} ${n1(y)} Q${n1(x - 3)} ${n1(y - h * .6)} ${n1(x + 2)} ${n1(y - h)}" stroke="${C.sueloLuz}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` + (rnd() < .5 ? `<rect x="${n1(x - 2.6)}" y="${n1(y - h * .8)}" width="5.2" height="${n1(h * .26)}" rx="2.6" fill="#8a5a3c" stroke="${L}" stroke-width="1.4"/>` : '');
        continue;
      }
      // en la Pradera, flores silvestres entre el pasto
      if (C.flores && rnd() < .4) {
        const col = ['#f6efe2', '#f2c66d', '#e8907a', '#c9485b', '#b8acec'][Math.floor(rnd() * 5)], r = 3 + rnd() * 1.6;
        cerca += `<path d="M${n1(x)} ${n1(y)} V${n1(y - r * 3)}" stroke="${C.sueloLuz}" stroke-width="2" stroke-linecap="round"/>` + [0, 72, 144, 216, 288].map((a) => `<circle cx="${n1(x + Math.cos(a * Math.PI / 180) * r * .8)}" cy="${n1(y - r * 3.4 + Math.sin(a * Math.PI / 180) * r * .8)}" r="${n1(r * .6)}" fill="${col}" stroke="${L}" stroke-width="1"/>`).join('') + `<circle cx="${n1(x)}" cy="${n1(y - r * 3.4)}" r="${n1(r * .42)}" fill="#f2c66d" stroke="${L}" stroke-width=".8"/>`;
        continue;
      }
      cerca += rnd() < .25 && C.arbol === 'pino'
        ? `${P(`M${n1(x - 1.5)} ${n1(y)} L${n1(x - 1.5)} ${n1(y - 7)} L${n1(x + 1.5)} ${n1(y - 7)} L${n1(x + 1.5)} ${n1(y)}Z`, '#e8e0cc', 1.5)}${P(`M${n1(x - 7)} ${n1(y - 6)} Q${n1(x)} ${n1(y - 16)} ${n1(x + 7)} ${n1(y - 6)}Z`, '#e8907a', 1.8)}<circle cx="${n1(x - 2)}" cy="${n1(y - 10)}" r="1.3" fill="#fff"/>`
        : `<path d="M${n1(x - 5)} ${n1(y)} Q${n1(x - 4)} ${n1(y - 7)} ${n1(x - 6)} ${n1(y - 10)} M${n1(x)} ${n1(y)} Q${n1(x + 1)} ${n1(y - 9)} ${n1(x)} ${n1(y - 13)} M${n1(x + 5)} ${n1(y)} Q${n1(x + 5)} ${n1(y - 6)} ${n1(x + 7)} ${n1(y - 9)}" stroke="${C.sueloLuz}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
    }

    const florT = FLORES[T.arbol] || florCeibo;
    if (T.suelo) {
      for (let i = 0; i < T.suelo; i++) cerca += florT(rnd() * W, ySuelo + 10 + rnd() * H * .05, .8 + rnd() * .3, -50 + rnd() * 100, 2);
    }
    if (T.petalos) {
      for (let i = 0; i < T.petalos; i++) {
        const x = rnd() * W, dur = 9 + rnd() * 8;
        cerca += `<g class="esc-petalo" style="--px:${n1(x)}px;--deriva:${n1((rnd() - .5) * 120)}px;--h:${H}px;animation-duration:${n1(dur)}s;animation-delay:-${n1(rnd() * dur)}s">${florT(0, 0, .75 + rnd() * .4, rnd() * 360, 1.6)}</g>`;
      }
    }
    if (T.luces) {
      for (let i = 0; i < T.luces; i++) {
        const lejosL = i % 3 === 0, x = rnd() * W, y = lejosL ? yMedio - H * (.02 + rnd() * .12) : ySuelo - H * (.02 + rnd() * .2);
        if (lejosL) medio += brillo(x, y, 2 * esc, rnd); else cerca += brillo(x, y, 3 * esc, rnd);
      }
    }
    if (T.guirnalda) {
      // cuelga de afuera del cuadro, como una tira de lucecitas sobre el claro (dos tramos en horizontal)
      const yG = H * (W0 > H0 ? .1 : .16), p = H * (W0 > H0 ? .1 : .07);
      cerca = (W0 > H0 ? guirnalda(-10, yG, W / 2, yG - 8, p, 11, rnd) + guirnalda(W / 2, yG - 8, W + 10, yG, p, 11, rnd)
        : guirnalda(-10, yG, W + 10, yG - 6, p, 13, rnd)) + cerca;
    }
    // NAVIDAD: nieve que cae, despacito. Reusa la caída de los pétalos (.esc-petalo, que ya se apaga con menos
    // movimiento). Un tercio más chicos y atrás (en el medio), el resto adelante. Al final: no cambia el azar de lo demás.
    if (T.copos) {
      const rc = azarCon(991 + Math.round(W0 / 50));
      for (let i = 0; i < T.copos; i++) {
        const atras = i % 3 === 0, x = rc() * W, dur = (atras ? 16 : 11) + rc() * 7, r = atras ? 1.3 + rc() * .8 : 2 + rc() * 1.6;
        const copo = `<g class="esc-petalo" style="--px:${n1(x)}px;--deriva:${n1((rc() - .5) * 70)}px;--h:${H}px;animation-duration:${n1(dur)}s;animation-delay:-${n1(rc() * dur)}s"><circle r="${n1(r)}" fill="#f3f6ee" opacity="${atras ? .55 : .85}"${atras ? '' : ` stroke="${L}" stroke-opacity=".35" stroke-width="1"`}/></g>`;
        if (atras) medio += copo; else cerca += copo;
      }
    }

    return {
      atras: svg('esc-cielo', cielo, .08) + svg('esc-lejos', lejos, .22) + svg('esc-medio', medio, .5),
      frente: svg('esc-cerca', cerca, 1),
    };
  }

  // ---------------------------------------------------------------- montaje
  const Escena = {
    temporada: null,
    lugar: 'bosque', atras: null, frente: null, W: 0, H: 0, px: 0, py: 0,

    /** atras/frente: contenedores (las luciérnagas van entre los dos). */
    montar(atras, frente, lugar) {
      this.atras = atras; this.frente = frente; this.lugar = lugar || 'bosque';
      this.dibujar(false);
      let t = null;
      addEventListener('resize', () => { clearTimeout(t); t = setTimeout(() => { if (Math.abs(innerWidth - this.W) > 30 || Math.abs(innerHeight - this.H) > 60) this.dibujar(false); }, 250); });
      this.fugaces();
    },

    dibujar(fundido) {
      this.W = this.atras.clientWidth || innerWidth; this.H = this.atras.clientHeight || innerHeight;
      const g = generar(this.W, this.H, this.lugar);
      const poner = (cont, html) => {
        const capa = document.createElement('div'); capa.className = 'esc-grupo'; capa.innerHTML = html;
        if (fundido) { capa.style.opacity = '0'; cont.appendChild(capa); void capa.offsetWidth; capa.style.opacity = '1';
          const viejas = [...cont.children].filter((c) => c !== capa); setTimeout(() => viejas.forEach((v) => v.remove()), 900);
        } else { cont.innerHTML = ''; cont.appendChild(capa); }
      };
      poner(this.atras, g.atras); poner(this.frente, g.frente);
      this._capas = null;
      const x = this.px, y = this.py; this.px = this.py = 9; this.mover(x, y);
    },

    ponerLugar(id) {
      const l = LUGARES[id] ? id : 'bosque';
      if (l === this.lugar) return;
      this.lugar = l; this.dibujar(true);
    },

    /** Parallax: x, y entre -0.5 y 0.5. */
    mover(x, y) {
      if (QUIETO) return;
      if (Math.abs(x - this.px) < .004 && Math.abs(y - this.py) < .004) return;
      this.px = x; this.py = y;
      if (this._rafMover) return;
      this._rafMover = requestAnimationFrame(() => {
        this._rafMover = 0;
        if (!this._capas || !this._capas[0] || !this._capas[0].isConnected) this._capas = [...document.querySelectorAll('#fondo .esc-capa')];
        for (const s of this._capas) {
          const k = Number(s.dataset.prof) || 0;
          s.style.transform = `translate(${n1(this.px * -26 * k)}px, ${n1(this.py * -14 * k)}px)`;
        }
      });
    },

    /** Toque en el fondo: se sacuden los árboles cercanos; si es el búho, parpadea. */
    tocar(x) {
      let n = 0;
      for (const a of document.querySelectorAll('#fondo .esc-arbol, #fondo .esc-buho')) {
        if (Math.abs(Number(a.dataset.x) - x) > 70) continue;
        a.classList.remove('sacude'); a.getBoundingClientRect(); a.classList.add('sacude'); n++;
        setTimeout(() => a.classList.remove('sacude'), 800);
      }
      return n;
    },

    /** Estrella fugaz de vez en cuando (solo en lugares con cielo). */
    /** Banco de nubes que tapa media pantalla (lado: -1 izquierda, 1 derecha). */
    _banco(W, H, lado, colores, semilla, extra, margen) {
      const rnd = azarCon(semilla), w = W / 2 + extra, borde = lado < 0 ? w - margen : margen;
      const puff = [];
      for (let y = -60; y < H + 80; y += 58 + rnd() * 26) puff.push([borde + (rnd() - .3) * 50 * -lado, y, 58 + rnd() * 40]);
      for (let i = 0; i < 5; i++) puff.push([borde + lado * (90 + rnd() * (w - 160)), rnd() * H, 50 + rnd() * 60]);
      const cuerpo = lado < 0 ? `<rect x="-20" y="-40" width="${n1(borde - 10)}" height="${H + 80}" fill="${colores[0]}"/>` : `<rect x="${n1(borde + 30)}" y="-40" width="${n1(w)}" height="${H + 80}" fill="${colores[0]}"/>`;
      const circ = (st) => puff.map(([x, y, r]) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}"${st}/>`).join('');
      return `<svg viewBox="0 0 ${n1(w)} ${H}" width="${n1(w)}" height="${H}" xmlns="http://www.w3.org/2000/svg">${circ(` fill="${colores[0]}" stroke="${L}" stroke-width="6"`)}${cuerpo}${circ(` fill="${colores[0]}"`)}</svg>`;
    },

    /** Llegada: las nubes tapan todo y se abren hacia los costados. alAbrir se llama cuando empiezan a correrse. */
    intro(alAbrir) {
      const W = innerWidth, H = innerHeight;
      if (QUIETO || W < 100 || H < 100) { if (alAbrir) alAbrir(); return; }
      const capa = document.createElement('div'); capa.className = 'intro-nubes';
      capa.innerHTML = `<div class="intro-banco atras izq">${this._banco(W, H, -1, ['#92afa1'], 3, 130, 120)}</div>
        <div class="intro-banco atras der">${this._banco(W, H, 1, ['#92afa1'], 5, 130, 130)}</div>
        <div class="intro-banco izq">${this._banco(W, H, -1, ['#dfebd6'], 7, 60, 100)}</div>
        <div class="intro-banco der">${this._banco(W, H, 1, ['#dfebd6'], 9, 60, 100)}</div>`;
      document.getElementById('fondo').after(capa);
      let abierta = false;
      const abrir = () => {
        if (abierta) return; abierta = true;
        capa.classList.add('abre');
        if (alAbrir) alAbrir();
        setTimeout(() => capa.remove(), 2200);
      };
      document.addEventListener('pointerdown', abrir, { once: true });
      setTimeout(abrir, 1500);
    },

    /** Tormenta de paso: nubarrones, lluvia y uno o dos rayos. alRayo(x, y) avisa cada rayo. */
    tormenta(alRayo) {
      if (this._tormenta || this.lugar !== 'bosque' || !this.atras) return;
      this._tormenta = true;
      const W = this.W, H = this.H, rnd = Math.random;
      const nubes = document.createElement('div'); nubes.className = 'nubarrones';
      let svg = '';
      for (let i = 0; i < 6; i++) svg += nube(W * (i / 5) + (rnd() - .5) * 40, H * (.1 + rnd() * .08), 150 + rnd() * 90, '#2b3d46', '#22333b', 1.5, rnd);
      nubes.innerHTML = `<svg viewBox="0 0 ${W} ${n1(H * .35)}" width="${W}" height="${n1(H * .35)}" xmlns="http://www.w3.org/2000/svg">${svg}</svg>`;
      const sombra = document.createElement('div'); sombra.className = 'tormenta-sombra';
      const lluvia = document.createElement('div'); lluvia.className = 'lluvia';
      this.atras.appendChild(sombra); this.atras.appendChild(nubes); this.frente.appendChild(lluvia);
      requestAnimationFrame(() => { void nubes.offsetWidth; nubes.classList.add('ve'); sombra.classList.add('ve'); lluvia.classList.add('ve'); });
      const rayo = () => {
        const x = W * (.15 + rnd() * .7), y1 = H * .14, y2 = H * (.62 + rnd() * .12);
        let d = `M${n1(x)} ${n1(y1)}`, xx = x, rama = '';
        for (let y = y1; y < y2;) { y += H * (.04 + rnd() * .04); xx += (rnd() - .5) * 46; d += ` L${n1(xx)} ${n1(Math.min(y, y2))}`; if (!rama && y > y1 + H * .15 && rnd() < .5) rama = `M${n1(xx)} ${n1(y)} L${n1(xx + 30)} ${n1(y + 40)} L${n1(xx + 22)} ${n1(y + 70)}`; }
        const r = document.createElement('div'); r.className = 'rayo-tormenta';
        r.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg"><g fill="none" stroke-linejoin="round" stroke-linecap="round">
          <path d="${d} ${rama}" stroke="#fff6d8" stroke-width="16" opacity=".25"/><path d="${d} ${rama}" stroke="${L}" stroke-width="8"/><path d="${d} ${rama}" stroke="#fff6d8" stroke-width="3.6"/></g>
          <ellipse cx="${n1(xx)}" cy="${n1(y2)}" rx="34" ry="8" fill="#fff6d8" opacity=".5"/></svg>`;
        this.atras.appendChild(r);
        const flash = document.createElement('div'); flash.className = 'relampago'; document.body.appendChild(flash);
        setTimeout(() => { r.remove(); flash.remove(); }, 700);
        this.tocar(xx - 28);
        if (alRayo) alRayo(xx, y2);
      };
      const n = 1 + Math.round(rnd() * 1.4);
      this._tTorm = [];
      for (let i = 0; i < n; i++) this._tTorm.push(setTimeout(rayo, 1800 + i * (2200 + rnd() * 1500)));
      this._tTorm.push(setTimeout(() => { nubes.classList.remove('ve'); sombra.classList.remove('ve'); lluvia.classList.remove('ve'); }, 8500));
      this._tTorm.push(setTimeout(() => this.calmar(), 10500));
      this._piezasTorm = [nubes, sombra, lluvia];
    },

    /** Corta la tormenta en el acto (por ejemplo, al empezar una partida). */
    calmar() {
      document.querySelectorAll('.esc-trineo, .esc-chispa').forEach((el) => el.remove());   // el trineo tampoco sigue en la partida
      if (!this._tormenta) return;
      (this._tTorm || []).forEach(clearTimeout);
      (this._piezasTorm || []).forEach((el) => el.remove());
      document.querySelectorAll('.rayo-tormenta, .relampago').forEach((el) => el.remove());
      this._tormenta = false;
    },

    /**
     * NAVIDAD: el trineo cruza el cielo una vez, lejos (atrás de los montes) y despacio, con una estela de chispitas.
     * o: { cont (por defecto el fondo de atrás), W, H, dir (1 = hacia la derecha), dur (ms, 8000), alto (fracción de H),
     *      ancho (px), alPasar(x, y) (a mitad de camino: para que Silabo mire y salude), alTerminar }.
     * Con menos movimiento no pasa. Devuelve false si no salió.
     */
    trineo(o) {
      o = o || {};
      const cont = o.cont || this.atras;
      if (QUIETO || !cont || cont.querySelector('.esc-trineo')) return false;
      const W = o.W || this.W, H = o.H || this.H, rnd = Math.random;
      const dir = o.dir || (rnd() < .5 ? 1 : -1), dur = o.dur || 8000, ancho = o.ancho || Math.round(Math.min(W, 520) * .25);
      const y0 = H * (o.alto || .2 + rnd() * .08), sube = H * .045, alto = ancho * 84 / 244;
      const el = document.createElement('div'); el.className = 'esc-trineo'; el.style.width = ancho + 'px';
      el.innerHTML = `<div class="trineo-cuerpo"${dir < 0 ? ' style="transform:scaleX(-1)"' : ''}>${trineo()}</div>`;
      const cielo = cont.querySelector('.esc-cielo');
      if (cielo) cielo.after(el); else cont.appendChild(el);
      const x0 = dir > 0 ? -ancho - 30 : W + 30, x1 = dir > 0 ? W + 30 : -ancho - 30, t0 = performance.now();
      let ultima = 0, n = 0;
      const paso = (t) => {
        if (!el.isConnected) return;
        const k = Math.min(1, (t - t0) / dur);
        const x = x0 + (x1 - x0) * k, y = y0 - sube * k + Math.sin(k * Math.PI * 4) * alto * .12;
        el.style.transform = `translate(${n1(x)}px, ${n1(y)}px)`;
        if (t - ultima > 90 && k < .98) {
          ultima = t; n++;
          // la chispa sale del patín de atrás y se queda en el lugar, cae un poquito y se apaga
          const c = document.createElement('i'); c.className = 'esc-chispa' + (n % 4 === 0 ? ' estrellita' : '');
          const cx = x + (dir > 0 ? ancho * .04 : ancho * .96) + (rnd() - .5) * 6, cy = y + alto * .78 + (rnd() - .5) * 6;
          c.style.cssText = `--x:${n1(cx)}px;--y:${n1(cy)}px;--t:${n1(1 + rnd() * .7)}s`;
          el.before(c); setTimeout(() => c.remove(), 1800);
        }
        if (k < 1) requestAnimationFrame(paso); else { el.remove(); if (o.alTerminar) o.alTerminar(); }
      };
      requestAnimationFrame(paso);
      if (o.alPasar) setTimeout(() => { if (el.isConnected) o.alPasar(W / 2, y0); }, dur / 2);
      return true;
    },

    fugaces() {
      const una = () => {
        setTimeout(una, 9000 + Math.random() * 14000);
        if (document.hidden || !LUGARES[this.lugar].estrellas || this.lugar === 'cielo') return;
        const s = document.createElement('div'); s.className = 'esc-fugaz';
        s.style.left = (20 + Math.random() * 60) + '%'; s.style.top = (4 + Math.random() * 18) + '%';
        this.atras.appendChild(s); setTimeout(() => s.remove(), 1400);
      };
      setTimeout(una, 4000);
    },
  };

  // las formas sueltas, para que el camino de la Torre dibuje con el mismo trazo
  const formas = { pino, copa, cristal, libros, nube, estrella, azarCon, trineo, regalo, usarLugar: (id) => { LUG = LUGARES[id] || LUGARES.bosque; } };
  window.WWEscena = Object.assign(Escena, { generar, LUGARES, formas });
})();
