/**
 * Word Wizard — el mapa del Gran Ceibo (pantalla p-arbol). Es la opción B de lab/arbol.html, elegida por Owen el
 * 16/12/2026: un tronco gordo con un camino de tablones que lo envuelve (cada vuelta es una rama de 5 niveles, con un
 * personaje en el balcón), una regla a la izquierda con todo el recorrido y, arriba, la niebla donde el árbol sigue.
 *
 * El árbol no tiene techo, así que el dibujo va virtualizado: el mundo se corta en tramos de TRAMO px de altura y solo
 * están en la página los que se ven, más uno arriba y uno abajo. Cada cosa se dibuja con una semilla fija (por rama, por
 * bloque de corteza, por bloque de cielo), así un tramo y el de al lado se pegan sin costura aunque se armen en
 * momentos distintos. Nada de filter en el SVG (Safari); las partículas son transformaciones de CSS.
 *
 * Coordenadas: "altura" a, en px, desde el piso (0) hacia arriba. En los SVG de cada tramo, y = −a (el viewBox de cada
 * tramo mira su franja), y en el HTML de encima, top = H − a (H = la altura del borde de arriba del mundo).
 *
 * Desde el 16/12/2026 (lab/arbol-vida.html, opción D "Todo, dosificado"), el árbol tiene vida: el tronco dobla para un
 * lado y el otro (y algunas vueltas salen por una rama gruesa o pasan por una casita), en las ramas hay búhos, nidos,
 * faroles y columpios, cada estación tiene un momento grande (tormenta y arcoíris, aurora, fugaces, viento, nevada) y
 * alguna nube que el camino atraviesa. Todo con semilla por rama o por estación (`plan`, `prop`, `desvio`): es igual
 * para todos y nada se repite igual cada 30 niveles. Al pasar un nivel pasa algo chiquito una vez (`eventoPaso`).
 * Las opciones (`OPCION`) se pueden cambiar en WWMapaVida.crear(op), que usa el lab para comparar.
 *
 *   WWMapaArbol.montar(contenedor, acciones)   una sola vez (los listeners no se repiten al entrar y salir)
 *   WWMapaArbol.pintar(datos, {centrar})       datos: { hecho, estrellas, vidas, pase, paleta, nivelMago, amigos, especiales }
 *   WWMapaArbol.subir(de)                      Silabo camina del nivel `de` al siguiente (promesa)
 *   WWMapaArbol.activo(bool)                   pausa el reloj de vidas y las animaciones cuando no se ve
 *   WWMapaArbol.irANivel(n, suave) / irASilabo(suave) / info()
 */
(function () {
  'use strict';
  const L = '#16262c', CEIBO = '#c9485b';
  const n1 = (v) => Math.round(v * 10) / 10;
  const E = () => window.WWElenco;
  const QUIETO = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /**
   * Traducción del mapa. La pantalla va con data-no-t (el traductor del DOM no la recorre en cada scroll), así que
   * todo pasa por acá; lo que no tiene traducción se anota en WWI18n.faltan como hace el traductor del DOM.
   */
  function T(es, v) {
    const I = window.WWI18n;
    if (!I) return v ? es.replace(/\{(\w+)\}/g, (x, n) => (n in v ? v[n] : x)) : es;
    // sin traducción (y no porque se escriba igual, como Primavera en portugués): a la lista de lo que falta
    if (I.idioma !== 'es' && I.t(es) === es && !(I.exactas && Object.prototype.hasOwnProperty.call(I.exactas, es)) && /[a-záéíóúñ]{2}/i.test(es)) I.faltan.add(es);
    return I.t(es, v);
  }

  // ------------------------------------------------------------ estaciones (colores de lab/arbol.html)
  const EST = [
    { id: 'invierno', nombre: 'Invierno', cielo: '#1e3844', bruma: '#c9dbe0', lejos: '#36565f', lejos2: '#2a4851',
      hoja: '#2f5b5d', hojaSh: '#234749', hojaLuz: '#3f6f6c', suelo: '#d9e6e6', sueloSh: '#b2c7ca', nieve: true, regla: '#cfe0e3' },
    { id: 'primavera', nombre: 'Primavera', cielo: '#1f4047', bruma: '#d3e4cf', lejos: '#3b675b', lejos2: '#2e544d',
      hoja: '#78a35e', hojaSh: '#5a8547', hojaLuz: '#97bf79', flores: 3 },
    { id: 'verano', nombre: 'Verano', cielo: '#1c3b3e', bruma: '#e6e3bf', lejos: '#2e5c4c', lejos2: '#244b40',
      hoja: '#4e8a4c', hojaSh: '#3a6d3d', hojaLuz: '#6aa75f', flores: 2, luces: true },
    { id: 'otono', nombre: 'Otoño', cielo: '#2b3540', bruma: '#ead3b4', lejos: '#55543f', lejos2: '#44483a',
      hoja: '#d08a3e', hojaSh: '#ab6a30', hojaLuz: '#e7aa5c', hoja2: '#c4614a', hoja2Sh: '#9f4b3a' },
  ];
  const estDe = (e) => EST[((e % 4) + 4) % 4];
  /** Íconos chicos de cada estación (en vez de emojis): copo, flor de ceibo, sol, hoja. */
  function icoEstacion(id) {
    const v = (d) => `<svg class="ar-ico" viewBox="-12 -12 24 24" aria-hidden="true">${d}</svg>`;
    if (id === 'invierno') return v(`<path d="M0 -9 V9 M-7.8 -4.5 L7.8 4.5 M-7.8 4.5 L7.8 -4.5" stroke="${L}" stroke-width="4.4" stroke-linecap="round"/><path d="M0 -9 V9 M-7.8 -4.5 L7.8 4.5 M-7.8 4.5 L7.8 -4.5" stroke="#eef4f3" stroke-width="2" stroke-linecap="round"/>`);
    if (id === 'primavera') return v(`<path d="M0 8 Q-6 -2 -1.5 -10 Q4.5 -2 0 8Z" fill="${CEIBO}" stroke="${L}" stroke-width="1.6"/><path d="M0 8 Q5 2 8 -5 Q9 2 0 8Z" fill="#e2737a" stroke="${L}" stroke-width="1.5"/>`);
    if (id === 'verano') return v(`<circle r="5.4" fill="#f2c66d" stroke="${L}" stroke-width="1.8"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return `<path d="M${n1(Math.cos(a) * 7.6)} ${n1(Math.sin(a) * 7.6)} L${n1(Math.cos(a) * 10.4)} ${n1(Math.sin(a) * 10.4)}" stroke="#f2c66d" stroke-width="2.2" stroke-linecap="round"/>`; }).join('')}`);
    return v(`<path d="M-8 7 Q-8 -8 8 -8 Q8 7 -8 7Z" fill="#d08a3e" stroke="${L}" stroke-width="1.7"/><path d="M-6 5 L5 -6" stroke="#9f4b3a" stroke-width="1.4"/>`);
  }
  // ------------------------------------------------------------ regiones (lab/regiones-ceibo.html, opción B elegida)
  // Cada 2 vueltas (240 niveles, 8 estaciones) se sube a otra parte del ceibo (WWArbol.ubicar().region). Cada región tiñe
  // el cielo de sus estaciones (`cielo`, con fuerza `k`) y tiene sus vecinos: en el cielo (`deco`) y sobre el tronco
  // (`corteza`). Al pasar la última vuelve a empezar con número (Las Raíces II) y con más de lo suyo (`ciclo`).
  // op.region: 'paleta' (solo color y cartel), 'detalle' (además los vecinos) o 'fuerte' (más color y más vecinos).
  const EST_REGION = 8;
  const REG = [
    { id: 'raices', nombre: 'Las Raíces', cielo: '#1e3240', k: 0, color: '#8a6a4c' },
    { id: 'tronco', nombre: 'El Tronco', cielo: '#3b3a33', k: .32, color: '#a5825f' },
    { id: 'nidos', nombre: 'Los Nidos', cielo: '#2c4f5c', k: .32, color: '#e8907a' },
    { id: 'musgo', nombre: 'El Musgo Alto', cielo: '#173f33', k: .38, color: '#78a35e' },
    { id: 'ramaje', nombre: 'El Ramaje', cielo: '#22362b', k: .36, color: '#4e8a4c' },
    { id: 'flores', nombre: 'Las Flores del Ceibo', cielo: '#4a2b3b', k: .3, color: CEIBO },
    { id: 'nubes', nombre: 'Entre Nubes', cielo: '#557680', k: .4, color: '#c9dbe0' },
    { id: 'copa', nombre: 'La Copa', cielo: '#4e5b36', k: .3, color: '#f2c66d' },
    { id: 'estrellas', nombre: 'Las Estrellas', cielo: '#0e1830', k: .6, color: '#8a6fc9' },
  ];
  const romano = (k) => { let r = ''; for (const [v, l] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (k >= v) { r += l; k -= v; } return r; };
  /** La región de la estación e (0, 1, 2…): { ...REG, num (1, 2…), ciclo (1 la primera vez), nombreT (traducido, con número) }. */
  function regDe(e) {
    const nr = Math.floor(Math.max(0, e) / EST_REGION), r = REG[nr % REG.length], ciclo = Math.floor(nr / REG.length) + 1;
    return Object.assign({}, r, { num: nr + 1, ciclo, nombreT: T(r.nombre) + (ciclo > 1 ? ' ' + romano(ciclo) : '') });
  }
  const regNivel = (n) => regDe(Math.floor((Math.max(1, n) - 1) / 30));
  /** La regla de un nivel (null mientras tenga palabra nueva). El largo de la lista sale de los datos o de WW_ARBOL. */
  const varDe = (m, n) => { const L = (m && m.largo) || (window.WW_ARBOL && window.WW_ARBOL.length) || 0; return L && n > L && window.WWArbol ? WWArbol.ubicar(n, L).variante : null; };
  const NOMBRE_VAR = { cinco: 'Solo 5 letras o más', dorada: 'Letra dorada', sinVocal: 'Vocal tapada', reloj: 'Reloj corto' };
  /** El cielo de una estación con el tinte de su región (más fuerte en la opción C). */
  function cieloDe(g, e) {
    const md = g.op.region, r = regDe(e), base = estDe(e).cielo;
    if (!md || !r.k) return base;
    return mezclar(base, r.cielo, Math.min(.85, r.k * (md === 'fuerte' ? 1.6 : 1)));
  }
  /** El emblema chico de cada región (para el cartel, la pastilla y la llegada). */
  function emblema(id, cls) {
    const v = (d) => `<svg class="${cls || 'ar-ico'}" viewBox="-12 -12 24 24" aria-hidden="true">${d}</svg>`;
    const S = `stroke="${L}" stroke-width="1.8" stroke-linejoin="round"`;
    switch (id) {
      case 'raices': return v(`<path d="M-9 1 Q-9 -9 0 -9 Q9 -9 9 1Z" fill="${CEIBO}" ${S}/><rect x="-3.5" y="1" width="7" height="8" rx="2" fill="#efe3cc" ${S}/><circle cx="-4" cy="-4" r="1.6" fill="#f3f6ee"/><circle cx="3" cy="-6" r="1.3" fill="#f3f6ee"/>`);
      case 'tronco': return v(`<ellipse cx="0" cy="3" rx="7" ry="6.5" fill="#c4743f" ${S}/><path d="M-8 -2 Q0 -10 8 -2 Q0 -5 -8 -2Z" fill="#8a6a4c" ${S}/><path d="M0 -6 V-10" stroke="${L}" stroke-width="2" stroke-linecap="round"/>`);
      case 'nidos': return v(`<path d="M-10 0 Q-9 9 0 9 Q9 9 10 0Z" fill="#8a6a4c" ${S}/><ellipse cx="-3" cy="-2" rx="3.6" ry="4.6" fill="#c9dbe0" ${S}/><ellipse cx="4" cy="-2" rx="3.6" ry="4.6" fill="#dfebd6" ${S}/>`);
      case 'musgo': return v(`<path d="M0 -10 Q7 -1 7 3 A7 7 0 0 1 -7 3 Q-7 -1 0 -10Z" fill="#97bf79" ${S}/><circle cx="-2.4" cy="1" r="1.8" fill="#dfebd6"/>`);
      case 'ramaje': return v(`<path d="M-9 8 Q-9 -8 8 -9 Q8 7 -9 8Z" fill="#4e8a4c" ${S}/><path d="M-7 6 L5 -6" stroke="#2f5b3d" stroke-width="1.6"/>`);
      case 'flores': return v(`<path d="M0 8 Q-6 -2 -1.5 -10 Q4.5 -2 0 8Z" fill="${CEIBO}" ${S}/><path d="M0 8 Q5 2 8 -5 Q9 2 0 8Z" fill="#e2737a" ${S}/><path d="M0 8 Q-5 2 -8 -4 Q-9 3 0 8Z" fill="#e2737a" ${S}/>`);
      case 'nubes': return v(`<path d="M-9 5 A4.5 4.5 0 0 1 -6 -3 A6 6 0 0 1 5 -4 A5 5 0 0 1 9 5Z" fill="#eef4f3" ${S}/>`);
      case 'copa': return v(`<circle r="5" fill="#f2c66d" ${S}/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return `<path d="M${n1(Math.cos(a) * 7.4)} ${n1(Math.sin(a) * 7.4)} L${n1(Math.cos(a) * 10.4)} ${n1(Math.sin(a) * 10.4)}" stroke="#f2c66d" stroke-width="2.2" stroke-linecap="round"/>`; }).join('')}`);
      default: return v(`<path d="M2 -9 A8.5 8.5 0 1 0 9 3 A7 7 0 0 1 2 -9Z" fill="#fff1bf" ${S}/><path d="${estrella(-5, -5, 3)}" fill="#fff1bf"/>`);
    }
  }

  const candado = `<svg class="ar-cand\" viewBox="0 0 20 24" aria-hidden="true"><path d="M5 11 V7.5 A5 5 0 0 1 15 7.5 V11" fill="none" stroke="${L}" stroke-width="4.4"/><path d="M5 11 V7.5 A5 5 0 0 1 15 7.5 V11" fill="none" stroke="#c9b48a" stroke-width="2"/><rect x="2" y="10" width="16" height="12" rx="3" fill="#f2c66d" stroke="${L}" stroke-width="2"/><circle cx="10" cy="15.5" r="1.8" fill="${L}"/></svg>`;
  const corona = `<svg class="ar-corona" viewBox="-12 -10 24 14" aria-hidden="true"><path d="M-9 3 L-10 -7 L-4.5 -2 L0 -9 L4.5 -2 L10 -7 L9 3Z" fill="#f2c66d" stroke="${L}" stroke-width="2" stroke-linejoin="round"/></svg>`;
  const estrellaIco = `<svg class="ar-ico" viewBox="-12 -12 24 24" aria-hidden="true"><path d="M0 -10 L2.9 -3.6 L9.5 -3.1 L4.5 1.4 L5.9 8.1 L0 4.6 L-5.9 8.1 L-4.5 1.4 L-9.5 -3.1 L-2.9 -3.6Z" fill="#f2c66d" stroke="${L}" stroke-width="1.8" stroke-linejoin="round"/></svg>`;

  // ------------------------------------------------------------ utilidades de dibujo (las del lab)
  function azar(semilla) { let s = Math.abs(Math.floor(semilla)) % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
  function mezclar(a, b, k) {
    const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
    const c = (sh) => Math.round(((x >> sh) & 255) * (1 - k) + ((y >> sh) & 255) * k);
    return '#' + ((1 << 24) + (c(16) << 16) + (c(8) << 8) + c(0)).toString(16).slice(1);
  }
  function estrella(cx, cy, r) {
    let d = '';
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + n1(cx + Math.cos(a) * rr) + ' ' + n1(cy + Math.sin(a) * rr); }
    return d + 'Z';
  }
  const circ = (x, y, r) => `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}"/>`;
  /** Un círculo como trazo de path: los de un mismo color van juntos en un solo path (se ve igual y son muchos menos
   *  nodos para el navegador; las copas y las nubes eran la mitad del dibujo). */
  const circD = (x, y, r) => `M${n1(x - r)} ${n1(y)}a${n1(r)} ${n1(r)} 0 1 0 ${n1(2 * r)} 0a${n1(r)} ${n1(r)} 0 1 0 ${n1(-2 * r)} 0`;
  const circulos = (fill, cs, f) => `<path fill="${fill}" d="${cs.map((c) => circD(...f(c))).join('')}"/>`;

  /**
   * Lo que se mueve todo el tiempo no va adentro del SVG grande del tramo (17/12/2026, rendimiento): una animación
   * adentro de un SVG de miles de nodos obliga a repintarlo entero en cada cuadro, y en un Android común eso eran 15 fps
   * con el mapa quieto. Va en capas de HTML del mismo tramo: `atras` (entre el cielo y el dibujo: partículas, nubes
   * lejanas, pájaros, clima, los vecinos de la región) y `frente` (lluvia, nevada y ráfagas, encima del camino).
   * Cada cosa viva es un div con un SVG chiquito que mira la misma porción del mundo (viewBox en coordenadas del tramo),
   * así el dibujo no cambia; las partículas simples son un div pintado con CSS. Todo lo vivo lleva `ar-g` y su altura
   * (`data-a`): solo se anima lo que está cerca de la pantalla (Mapa.gatear).
   */
  let VV = null;   // las capas vivas del tramo que se está dibujando: { atras: [], frente: [], a1 }
  /** Un pedazo vivo: (x0, y0) es la esquina de arriba en coordenadas del SVG (y = −altura), `inner` dibujado igual que antes. */
  function viva(capa, x0, y0, w, h, inner, cls, style) {
    if (!VV) return '';
    VV[capa].push(`<div class="ar-v ar-g${cls ? ' ' + cls : ''}" data-a="${Math.round(-(y0 + h / 2))}" style="left:${n1(x0)}px;top:${n1(y0 + VV.a1)}px;width:${n1(w)}px;height:${n1(h)}px${style ? ';' + style : ''}"><svg viewBox="${n1(x0)} ${n1(y0)} ${n1(w)} ${n1(h)}" overflow="visible" aria-hidden="true">${inner}</svg></div>`);
    return '';
  }
  /** Una partícula hecha solo con CSS (círculo, pétalo o luz), centrada en (x, y). */
  function mota(capa, x, y, w, h, cls, estilo) {
    if (!VV) return '';
    VV[capa].push(`<i class="ar-v ar-g ar-mota${cls ? ' ' + cls : ''}" data-a="${Math.round(-y)}" style="left:${n1(x - w / 2)}px;top:${n1(y + VV.a1 - h / 2)}px;width:${n1(w)}px;height:${n1(h)}px;${estilo}"></i>`);
    return '';
  }
  /** Copa de follaje: círculos unidos con un solo contorno, sombra abajo y luz arriba; flores o nieve según la estación. */
  function copa(cs, e, o) {
    o = o || {};
    const rnd = azar(o.semilla || (cs[0][0] * 7 + cs[0][1] * 3));
    const bw = o.bw == null ? 3 : o.bw;
    let base = e.hoja, sh = e.hojaSh, luz = e.hojaLuz;
    if (e.hoja2 && rnd() < .45) { base = e.hoja2; sh = e.hoja2Sh; luz = mezclar(e.hoja2, '#ffffff', .25); }
    if (o.tinte) { base = mezclar(base, o.tinte, o.k); sh = mezclar(sh, o.tinte, o.k); luz = mezclar(luz, o.tinte, o.k); }
    const g = (fill, f) => circulos(fill, cs, f);
    let s = '';
    if (bw) s += g(L, ([x, y, r]) => [x, y, r + bw]);
    s += g(sh, ([x, y, r]) => [x, y, r]);
    s += g(base, ([x, y, r]) => [x, y - r * .16, r * .84]);
    s += g(luz, ([x, y, r]) => [x - r * .3, y - r * .48, r * .24]);
    if (o.deco === false) return s;
    if (e.nieve) s += g('#eef4f3', ([x, y, r]) => [x + r * .05, y - r * .5, r * .54]) + g('#ffffff', ([x, y, r]) => [x - r * .18, y - r * .74, r * .14]);
    if (e.flores && E()) {
      const fl = [];
      for (const [x, y, r] of cs) for (let i = 0; i < e.flores; i++) {
        if (rnd() < .25) continue;
        const a = -Math.PI * (.15 + rnd() * .7), d = r * (.35 + rnd() * .45);
        fl.push([n1(x + Math.cos(a) * d), n1(y + Math.sin(a) * d + 10), Number((.34 + rnd() * .1).toFixed(2)), Math.round(rnd() * 60 - 30)]);
      }
      s += floresJuntas(fl);
    }
    if (e.hoja2) for (const [x, y, r] of cs) if (rnd() < .5) s += `<path d="M${n1(x + r * .3)} ${n1(y - r * .1)} q4 -6 8 0 q-4 6 -8 0Z" fill="${mezclar(e.hojaLuz, '#ffffff', .2)}" opacity=".9"/>`;
    return s;
  }
  /**
   * Las flores de ceibo de una copa, todas juntas: un path por cada trazo de la flor (la de WWElenco.florCeibo, que
   * sigue siendo la fuente), con los puntos ya girados y escalados. Se ve igual y son 7 nodos en vez de 8 por flor.
   * Si la flor cambia y trae algo que no se sabe mover (curvas relativas, círculos), se dibujan una por una como antes.
   */
  let FLOR = null;
  function florPlantilla() {
    if (FLOR !== null || !E()) return FLOR;
    FLOR = false;
    const html = E().florCeibo(0, 0, 1, 0).trim(), cuerpo = html.replace(/^<g[^>]*>/, '').replace(/<\/g>$/, '');
    const ps = [...cuerpo.matchAll(/<path ([^>]*?)\/>/g)].map((m) => ({ d: (m[1].match(/\bd="([^"]*)"/) || [])[1] || '', w: parseFloat((m[1].match(/stroke-width="([^"]*)"/) || [])[1]) || 0, resto: m[1].replace(/\bd="[^"]*"/, '').replace(/stroke-width="[^"]*"/, '').trim() }));
    const sobra = cuerpo.replace(/<path [^>]*?\/>/g, '').trim();
    if (!ps.length || sobra || ps.some((p) => !p.d || /[^MCLQZ\d\s.,-]/.test(p.d))) return FLOR;
    return (FLOR = ps);
  }
  function moverD(d, X, Y, k, rot) {
    const c = Math.cos(rot * Math.PI / 180) * k, sn = Math.sin(rot * Math.PI / 180) * k;
    let x = null;
    return d.replace(/-?\d*\.?\d+/g, (num) => {
      if (x === null) { x = Number(num); return '\u0000'; }
      const y = Number(num), px = X + c * x - sn * y, py = Y + sn * x + c * y; x = null;
      return n1(px) + ' ' + n1(py);
    }).replace(/\u0000\s*/g, '');
  }
  function floresJuntas(fl) {
    if (!fl.length) return '';
    const P = florPlantilla();
    if (!P) return fl.map(([x, y, k, r]) => E().florCeibo(x, y, k.toFixed(2), r)).join('');
    const km = fl.reduce((t, f) => t + f[2], 0) / fl.length;
    return P.map((p) => `<path d="${fl.map(([x, y, k, r]) => moverD(p.d, x, y, k, r)).join('')}"${p.w ? ` stroke-width="${n1(p.w * km * 100) / 100}"` : ''} ${p.resto}/>`).join('');
  }
  function pino(x, yb, h, color) {
    const w = h * .44;
    const p = [[0, -1], [.22, -.66], [.12, -.66], [.36, -.36], [.22, -.36], [.5, -.07], [-.5, -.07], [-.22, -.36], [-.36, -.36], [-.12, -.66], [-.22, -.66]];
    return `<path d="M${p.map(([a, b]) => `${n1(x + a * w)} ${n1(yb + b * h)}`).join('L')}Z" fill="${color}"/><rect x="${n1(x - 2)}" y="${n1(yb - h * .08)}" width="4" height="${n1(h * .08)}" fill="${color}"/>`;
  }
  function nubeLejos(x, y, k, color, op) {
    // va en la capa viva de atrás (se corre despacio de costado)
    return viva('atras', x - 50 * k, y - 32 * k, 100 * k, 46 * k, `<g fill="${color}" opacity="${op}" transform="translate(${n1(x)} ${n1(y)}) scale(${k.toFixed(2)})">
      <ellipse cx="0" cy="0" rx="46" ry="13"/><ellipse cx="-16" cy="-9" rx="20" ry="14"/><ellipse cx="12" cy="-13" rx="22" ry="17"/></g>`, QUIETO ? '' : 'p-nube', QUIETO ? '' : `animation-delay:${-n1((x * 13) % 40)}s`);
  }
  /** Cartel de madera con texto (en el dibujo). */
  function cartel(x, y, w, h, titulo, sub) {
    return `<g transform="translate(${n1(x)} ${n1(y)})">
      <path d="M${-w * .32} ${-h / 2 - 30} L${-w * .32} ${-h / 2} M${w * .32} ${-h / 2 - 30} L${w * .32} ${-h / 2}" stroke="${L}" stroke-width="5"/>
      <path d="M${-w * .32} ${-h / 2 - 30} L${-w * .32} ${-h / 2} M${w * .32} ${-h / 2 - 30} L${w * .32} ${-h / 2}" stroke="#c9b48a" stroke-width="2.4"/>
      <rect x="${-w / 2}" y="${-h / 2 + 4}" width="${w}" height="${h}" rx="10" fill="#3a2c22"/>
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="10" fill="#8a6a4c" stroke="${L}" stroke-width="3"/>
      <path d="M${-w / 2 + 8} ${-h / 2 + 6} H${w / 2 - 8}" stroke="#a5825f" stroke-width="3" stroke-linecap="round"/>
      <circle cx="${-w / 2 + 9}" cy="0" r="2.4" fill="#c49a42"/><circle cx="${w / 2 - 9}" cy="0" r="2.4" fill="#c49a42"/>
      <text x="0" y="${sub ? -2 : 7}" text-anchor="middle" font-size="${h * .4}" fill="${L}" stroke="${L}" stroke-width="4" stroke-linejoin="round" letter-spacing="1.5">${esc(titulo)}</text><text x="0" y="${sub ? -2 : 7}" text-anchor="middle" font-size="${h * .4}" fill="#f2c66d" letter-spacing="1.5">${esc(titulo)}</text>
      ${sub ? `<text x="0" y="${h * .32}" text-anchor="middle" font-size="${h * .22}" fill="#f3f6ee" font-weight="600">${esc(sub)}</text>` : ''}</g>`;
  }
  function puerta(x, y, k) {
    return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${k})">
      <path d="M-30 0 V-46 A30 30 0 0 1 30 -46 V0Z" fill="#2a1f18" stroke="${L}" stroke-width="3"/>
      <path d="M-24 0 V-44 A24 24 0 0 1 24 -44 V0Z" fill="#8a5a3c" stroke="${L}" stroke-width="2.6"/>
      <path d="M-8 -66 V0 M8 -66 V0" stroke="#6b4530" stroke-width="2.4"/>
      <path d="M-24 -30 H24 M-24 -12 H24" stroke="#c49a42" stroke-width="3"/>
      <circle cx="14" cy="-22" r="3.6" fill="#f2c66d" stroke="${L}" stroke-width="2"/>
      <path d="M-38 2 H38 L32 10 H-32Z" fill="#7d8a86" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/>
      <circle cx="0" cy="-58" r="6" fill="#f2c66d" opacity=".25"/><path d="M-5 -58 L0 -64 L5 -58 L0 -52Z" fill="#f2c66d" stroke="${L}" stroke-width="1.8"/></g>`;
  }
  const MAD = { base: '#6e5a4a', sh: '#55453a', luz: '#88705c' };   // el ceibo tiene corteza gris parda

  /** Un nivel: botón redondo con base, número y estrellas. */
  /** La marca de la regla en un nivel que repite base (5+, letra dorada, vocal tapada, reloj corto). */
  function marcaVariante(v, x, y) {
    const S = `stroke="${L}" stroke-width="1.8"`;
    let d;
    if (v === 'cinco') d = `<circle r="9" fill="#8a6fc9" ${S}/><text y="3.6" text-anchor="middle" font-size="10" fill="#f3f6ee">5+</text>`;
    else if (v === 'dorada') d = `<circle r="9" fill="#f2c66d" ${S}/><text y="3.6" text-anchor="middle" font-size="9.5" fill="#2a2412">×3</text>`;
    else if (v === 'sinVocal') d = `<circle r="9" fill="#c9dbe0" ${S}/><text y="3.8" text-anchor="middle" font-size="11" fill="${L}">a</text><path d="M-5 5 L5 -5" stroke="${CEIBO}" stroke-width="2.2" stroke-linecap="round"/>`;
    else d = `<circle r="9" fill="#e8907a" ${S}/><circle r="5.2" fill="#f3f6ee" stroke="${L}" stroke-width="1.4"/><path d="M0 -3 V0 L2.4 1.6" fill="none" stroke="${L}" stroke-width="1.4" stroke-linecap="round"/>`;
    return `<g class="ar-var" data-v="${v}" transform="translate(${n1(x)} ${n1(y)})">${d}</g>`;
  }
  function nodoSvg(n, p, estado, jefe, est, recien, vari) {
    const r = p.r + (jefe ? 4 : 0) + (estado === 'actual' ? 2 : 0), y = -p.a;
    let cara, base, txt;
    if (estado === 'hecho') { cara = '#f2c66d'; base = '#c49a42'; txt = '#2a2412'; }
    else if (estado === 'actual') { cara = '#dfebd6'; base = '#92afa1'; txt = '#1c2f38'; }
    else if (jefe) { cara = '#3a2b5c'; base = '#231a38'; txt = '#d8cbf3'; }
    else { cara = '#2c4d58'; base = '#1a2d34'; txt = '#a9bfb6'; }
    let s = `<g class="nodo ${estado}${jefe ? ' jefe' : ''}${recien ? ' recien' : ''}" data-n="${n}"><g transform="translate(${n1(p.x)} ${n1(y)})">`;
    if (estado === 'actual') s += `<circle class="halo ar-g" data-a="${Math.round(p.a)}" r="${r + 9}" fill="#f2c66d" opacity=".42"/>`;
    s += `<circle r="${r + 8}" fill="transparent"/>`;   // un poco más de lugar para el dedo
    s += `<circle r="${r}" cy="3.5" fill="${base}" stroke="${L}" stroke-width="3"/><circle r="${r}" fill="${cara}" stroke="${L}" stroke-width="3"/>`;
    s += `<path d="M${n1(-r * .62)} ${n1(-r * .2)} A${n1(r * .66)} ${n1(r * .66)} 0 0 1 ${n1(r * .2)} ${n1(-r * .62)}" fill="none" stroke="#ffffff" stroke-opacity="${estado === 'futuro' ? .12 : .5}" stroke-width="2.2" stroke-linecap="round"/>`;
    if (jefe) s += `<path d="M-9 ${-r + 2} L-10 ${-r - 9} L-4.5 ${-r - 4} L0 ${-r - 12} L4.5 ${-r - 4} L10 ${-r - 9} L9 ${-r + 2}Z" fill="${estado === 'hecho' ? '#f2c66d' : '#8a6fc9'}" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>`;
    s += `<text y="${n1(r * .34)}" text-anchor="middle" font-size="${n1(r * (n > 999 ? .62 : n > 99 ? .78 : .95))}" fill="${txt}">${n}</text>`;
    if (vari) s += marcaVariante(vari, r * .78, -r * .78);
    if (estado === 'hecho') {
      const k = est || 0, sz = Math.max(4.6, r * .32), dx = sz * 2.1;
      for (let i = 0; i < 3; i++) s += `<path d="${estrella((i - 1) * dx, r + sz + 2 - (i === 1 ? 2 : 0), sz)}" fill="${i < k ? '#f2c66d' : '#1c2f38'}" stroke="${L}" stroke-width="1.6" stroke-linejoin="round"/>`;
    }
    return s + '</g></g>';
  }

  // ------------------------------------------------------------ geometría (opción B)
  const TRAMO = 1100, PIE = 96, MARGEN = 280;   // alto de cada tramo, suelo debajo de la altura 0 (para la barra de abajo)
  const BLOQUE_CIELO = 520, BLOQUE_CORTEZA = 400;
  function geometria(N, W, op) {
    op = op || {};
    const cx = Math.round(W / 2) + 6, R = Math.ceil(N / 5), P = 212, GAP = 200, BASE = 250, TOPE = 380, RAD = op.dobla ? 114 : 122, EL = 30;
    // el tronco serpentea: corrimiento en x según la altura (0 al pie, entra de a poco); a la derecha dobla menos (ahí están los personajes)
    const AMP = op.dobla ? (op.amp || 30) : 0;
    const dx = (a) => {
      if (!AMP) return 0;
      const k = Math.max(0, Math.min(1, (a - 380) / 420));
      const v = .78 * Math.sin(a / 178 + .9) + .22 * Math.sin(a / 71 + 2.1);
      return AMP * k * (v > 0 ? v * .8 : v);
    };
    const cxA = (a) => cx + dx(a);
    // desvíos: una rama gruesa saca el camino hacia afuera un tramo y lo devuelve (del lado contrario a donde dobla el tronco)
    const desv = {};
    const desvio = (r) => {
      if (!AMP || r < 1) return 0;
      if (r in desv) return desv[r];
      const k = r % 6, rnd = azar(r * 131 + 7); rnd();
      let v = 0;
      const aB = BASE + r * P + Math.floor(r / 6) * GAP + P / 2, aI = BASE + r * P + Math.floor(r / 6) * GAP;
      if (k >= 1 && k <= 4 && dx(aB) < -AMP * .45 && rnd() < .8) v = 1;            // sale a la derecha, en el balcón
      else if (k >= 2 && k <= 4 && dx(aI) > AMP * .35 && rnd() < .8) v = -1;      // sale a la izquierda, al empezar la vuelta
      if (v && desvio(r - 1)) v = 0;   // nunca dos seguidos
      return (desv[r] = v);
    };
    const bump = (r, t) => {
      if (!AMP) return 0;
      const u = r * 2 * Math.PI + t; let b = 0;
      for (let q = r - 1; q <= r + 1; q++) {
        const v = desvio(q); if (!v) continue;
        const uc = q * 2 * Math.PI + (v > 0 ? Math.PI / 2 : -Math.PI / 2), z = (u - uc) / .5;
        if (Math.abs(z) < 3) b += v * (v > 0 ? 40 : 34) * Math.exp(-z * z);
      }
      return b;
    };
    const aS = (r) => BASE + r * P + Math.floor(r / 6) * GAP;
    const alt = (r, t) => (t <= Math.PI / 2 ? aS(r) + (P / 2) * (t + Math.PI / 2) / Math.PI : aS(r) + P / 2 + (aS(r + 1) - aS(r) - P / 2) * (t - Math.PI / 2) / Math.PI);
    const punto = (r, t) => { const a = alt(r, t) - EL * Math.cos(t); return { x: cxA(a) + RAD * Math.sin(t) + bump(r, t), a }; };
    const H = aS(R) + TOPE;
    const nE = Math.ceil(R / 6);
    const memo = {};
    const g = {
      W, N, R, cx, P, GAP, BASE, RAD, EL, H, nE, aS, alt, punto, op, dx, cxA, desvio,
      nodo(n) {
        if (n < 1 || n > N) return null;
        if (memo[n]) return memo[n];
        const r = Math.floor((n - 1) / 5), i = (n - 1) % 5, p = punto(r, Math.asin(-.8 + .4 * i));
        return (memo[n] = { x: p.x, a: p.a + 4, r: 18 });
      },
      tNodo(n) { return Math.asin(-.8 + .4 * ((n - 1) % 5)); },
      balcon(r) { return punto(r, Math.PI / 2); },
      fin(r) { const b = punto(r, Math.PI / 2); return { x: Math.min(W - 30, b.x + 20), a: b.a + 4 }; },
      /** Altura del cambio entre la estación e y la e+1 (existe si hay estación arriba). */
      limite(e) { return e >= 0 && e < nE - 1 ? (alt(6 * e + 5, Math.PI / 2) + aS(6 * e + 6)) / 2 + 30 : null; },
      /** Estación (0, 1, 2…) de una altura. */
      estacionDe(a) {
        let e = Math.max(0, Math.min(nE - 1, Math.floor((a - BASE) / (6 * P + GAP))));
        while (e > 0 && a < g.limite(e - 1)) e--;
        while (e < nE - 1 && a >= g.limite(e)) e++;
        return e;
      },
      /** Ramas que tocan la franja de alturas [a0, a1]. */
      ramasEn(a0, a1) {
        const out = [];
        let r = Math.max(0, Math.floor((a0 - BASE - 300) / (P + GAP / 6)) - 1);
        for (; r < R; r++) {
          if (aS(r) - 80 > a1) break;
          if (aS(r + 1) + 240 >= a0) out.push(r);
        }
        return out;
      },
      /** Ancho del tronco a esa altura. */
      hw(a) { const b = Math.max(0, a); return 108 + 5 * Math.sin(b / 70) + 3 * Math.sin(b / 23) + (b < 140 ? (140 - b) ** 2 / 600 : 0); },
    };
    return g;
  }

  // ------------------------------------------------------------ dibujo de un tramo
  const Y = (a) => n1(-a);

  /** El cielo de la franja: bandas por estación, bruma, nubes, estrellas y partículas, por bloques con semilla fija. */
  function fondoTramo(g, a0, a1) {
    const { W } = g; let s = '';
    // zonas de cielo
    for (let e = 0; e < g.nE; e++) {
      const bajo = e === 0 ? -PIE - 60 : g.limite(e - 1), alto = e === g.nE - 1 ? g.H + 600 : g.limite(e);
      if (alto < a0 - 10 || bajo > a1 + 10) continue;
      const lo = Math.max(bajo, a0 - 10), hi = Math.min(alto, a1 + 10);
      s += `<rect x="0" y="${Y(hi)}" width="${W}" height="${n1(hi - lo)}" fill="${cieloDe(g, e)}"/>`;
    }
    // el cambio de estación: franjas planas que pasan de un color al otro
    for (let e = 0; e < g.nE - 1; e++) {
      const lim = g.limite(e);
      if (lim + 140 < a0 || lim - 160 > a1) continue;
      const a = cieloDe(g, e), b = cieloDe(g, e + 1);
      for (let i = 0; i < 8; i++) s += `<rect x="0" y="${n1(-lim + 120 - i * 30)}" width="${W}" height="31" fill="${mezclar(a, b, (i + .5) / 8)}"/>`;
    }
    // bruma, nubes, estrellas y partículas: por bloques de altura con su propia semilla
    const b0 = Math.floor((a0 - 240) / BLOQUE_CIELO), b1 = Math.floor((a1 + 240) / BLOQUE_CIELO);
    let parts = '';
    for (let b = Math.max(0, b0); b <= b1; b++) {
      const base = b * BLOQUE_CIELO, rnd = azar(b * 7919 + 13);
      if (base > g.H) break;
      const est = estDe(g.estacionDe(base + BLOQUE_CIELO / 2));
      s += `<ellipse cx="${n1(W * (.2 + rnd() * .6))}" cy="${Y(base + rnd() * BLOQUE_CIELO)}" rx="${n1(170 + rnd() * 60)}" ry="${n1(70 + rnd() * 30)}" fill="${est.bruma}" opacity=".07"/>`;
      s += nubeLejos(W * (.05 + rnd() * .8), -(base + rnd() * BLOQUE_CIELO), .7 + rnd() * .5, est.bruma, n1(.14 + rnd() * .1));
      if (est.id === 'invierno' || est.id === 'otono') for (let i = 0; i < 8; i++) s += `<circle cx="${n1(rnd() * W)}" cy="${Y(base + rnd() * BLOQUE_CIELO)}" r="${n1(.8 + rnd() * 1.2)}" fill="#fff1bf" opacity="${n1(.3 + rnd() * .5)}"/>`;
      if (base < 300) continue;   // al pie, el bosque lejano
      for (let i = 0; i < 9; i++) {
        const x = rnd() * W, a = base + rnd() * BLOQUE_CIELO, d = -n1(rnd() * 9), du = n1(7 + rnd() * 5), y = Y(a), k = rnd();
        // partículas: en la capa viva de atrás, hechas con CSS (las hojas, con su SVG chiquito)
        const cl = (c) => (QUIETO ? '' : c), tiempo = (conDur) => (QUIETO ? '' : `animation-delay:${d}s${conDur ? `;animation-duration:${du}s` : ''}`);
        if (est.id === 'invierno') { const r = 1.6 + k * 1.6; mota('atras', x, y, r * 2, r * 2, cl('p-cae'), `background:#eef4f3;${tiempo(true)}`); }
        else if (est.id === 'primavera') mota('atras', x, y, 8, 4.4, cl('p-gira'), `background:${k < .6 ? CEIBO : '#e8907a'};${tiempo(true)}`);
        else if (est.id === 'verano') mota('atras', x, y, 12, 12, cl('p-luz') + ' ar-luz', tiempo(false));
        else viva('atras', x, y - 4, 10, 8, `<path d="M${n1(x)} ${y} q5 -7 10 0 q-5 7 -10 0Z" fill="${k < .5 ? est.hoja : est.hoja2}" stroke="${L}" stroke-width="1"/>`, cl('p-gira'), tiempo(true));
      }
    }
    // bosque lejano al pie: dos capas de pinos teñidos de bruma
    if (a0 < 560) {
      const e0 = estDe(0), rp = azar(3);
      s += `<path d="M0 ${-330} Q${W * .3} ${-420} ${W * .55} ${-360} T${W} ${-390} V${PIE + 20} H0Z" fill="${mezclar(e0.lejos, e0.bruma, .45)}" opacity=".55"/>`;
      for (let x = -10; x < W + 20; x += 26 + rp() * 16) s += pino(x, -120 - rp() * 40, 150 + rp() * 120, mezclar(e0.lejos, e0.bruma, .3));
      for (let x = -20; x < W + 20; x += 34 + rp() * 22) s += pino(x, -60 - rp() * 30, 120 + rp() * 110, e0.lejos2);
    }
    return { fondo: s, parts };
  }

  /** Corteza: surcos y nudos por bloques de altura (cada bloque con su semilla, para que los tramos se peguen). */
  function corteza(g, lo, hi) {
    let s = '';
    const tono = MAD.sh;
    for (let j = Math.max(0, Math.floor(lo / BLOQUE_CORTEZA)); j * BLOQUE_CORTEZA <= hi; j++) {
      const b0 = j * BLOQUE_CORTEZA, b1 = Math.min(g.H, b0 + BLOQUE_CORTEZA), rnd = azar(j * 31 + 11);
      if (b0 > g.H) break;
      for (const k of [-.62, -.25, .1, .48, .75]) {
        let a = b0 + rnd() * 80;
        while (a < b1) {
          const largo = 60 + rnd() * 140; let d = '';
          for (let b = a; b < Math.min(a + largo, b1); b += 12) { const x = g.cxA(b) + k * g.hw(b) + Math.sin(b / 37 + k * 9) * 3; d += (d ? 'L' : 'M') + n1(x) + ' ' + Y(b); }
          if (d) s += `<path d="${d}" fill="none" stroke="${tono}" stroke-width="2.6" stroke-linecap="round"/>`;
          a += largo + 30 + rnd() * 90;
        }
      }
      for (let a = b0 + 160; a < b1; a += 260 + rnd() * 200) { const x = g.cxA(a) + (rnd() - .5) * g.hw(a); s += `<ellipse cx="${n1(x)}" cy="${Y(a)}" rx="7" ry="10" fill="none" stroke="${tono}" stroke-width="2.6"/><ellipse cx="${n1(x)}" cy="${Y(a)}" rx="2.4" ry="4" fill="${tono}"/>`; }
    }
    return s;
  }
  function tronco(g, lo, hi) {
    lo = Math.max(0, lo); hi = Math.min(g.H + 40, hi);
    if (hi <= lo) return '';
    const j0 = Math.floor(lo / 14), j1 = Math.ceil(hi / 14);
    let izq = '', der = '', luz = '';
    for (let j = j0; j <= j1; j++) { const a = j * 14; izq += (izq ? 'L' : 'M') + n1(g.cxA(a) - g.hw(a)) + ' ' + Y(a); luz += (luz ? 'L' : 'M') + n1(g.cxA(a) - g.hw(a) + 7) + ' ' + Y(a); }
    for (let j = j1; j >= j0; j--) { const a = j * 14; der += 'L' + n1(g.cxA(a) + g.hw(a) * (1 + .03 * Math.sin(a / 53))) + ' ' + Y(a); }
    return `<path d="${izq}${der}Z" fill="${MAD.base}" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>
      <path d="${luz}" fill="none" stroke="${MAD.luz}" stroke-width="5" stroke-linecap="round"/>${corteza(g, lo, hi)}`;
  }
  function suelo(g) {
    const { W } = g, e = estDe(0), a = 74;
    let s = `<path d="M-10 ${-a + 14} Q${W * .25} ${-a - 12} ${W * .5} ${-a + 2} T${W + 10} ${-a - 4} V${PIE + 20} H-10Z" fill="${e.sueloSh}" stroke="${L}" stroke-width="3"/>`;
    s += `<path d="M-10 ${-a + 22} Q${W * .3} ${-a + 4} ${W * .55} ${-a + 16} T${W + 10} ${-a + 10} V${PIE + 20} H-10Z" fill="${e.suelo}"/>`;
    return s;
  }
  /** Arriba de todo: la copa se pierde en la niebla y avisa que sigue. */
  function nieblaArriba(g) {
    const { W, H } = g;
    // la niebla se espesa hacia arriba: un degradé (sin filter, anda igual en Safari) sobre una capa entera arriba de todo
    let s = `<defs><linearGradient id="ar-niebla" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9dbe0" stop-opacity=".97"/><stop offset=".35" stop-color="#c9dbe0" stop-opacity=".9"/><stop offset=".7" stop-color="#c9dbe0" stop-opacity=".45"/><stop offset="1" stop-color="#c9dbe0" stop-opacity="0"/></linearGradient></defs>`;
    s += `<rect x="0" y="${Y(H + 700)}" width="${W}" height="700" fill="#c9dbe0" opacity=".97"/>`;
    s += `<rect x="0" y="${n1(-H)}" width="${W}" height="460" fill="url(#ar-niebla)"/>`;
    const rnd = azar(77);
    for (let i = 0; i < 9; i++) s += `<ellipse cx="${n1(rnd() * W)}" cy="${n1(-H + 250 + rnd() * 130)}" rx="${n1(60 + rnd() * 50)}" ry="${n1(16 + rnd() * 10)}" fill="#eef4f3" opacity=".4"/>`;
    // 18/12/2026 (Owen): "parece que en el 60 termina". Lo que se ve llega hasta la estación que viene; el cartel dice
    // qué hay arriba (la estación y la región que siguen) y que el árbol tiene miles de niveles
    const sig = window.WWArbol ? WWArbol.ubicar(g.N + 1) : null;
    s += `<text x="${W / 2}" y="${-H + 172}" text-anchor="middle" font-size="21" fill="#2c4d58">↑ ${esc(T('El Gran Ceibo sigue creciendo'))}</text>`;
    if (sig) s += `<text x="${W / 2}" y="${-H + 196}" text-anchor="middle" font-size="14" fill="#2c4d58" font-family="Nunito" font-weight="800">${esc(T('Arriba: {e} en {r}, desde el nivel {n}', { e: T(sig.nombreEstacion), r: T(sig.nombreRegion), n: g.N + 1 }))}</text>`;
    s += `<text x="${W / 2}" y="${-H + 218}" text-anchor="middle" font-size="12.5" fill="#3f666c" font-family="Nunito" font-weight="800">${esc(T('más de 5.000 niveles · no tiene techo'))}</text>`;
    return s;
  }

  // ------------------------------------------------------------ vida y clima
  const AN = (cl, extra) => (QUIETO ? '' : ` class="${cl}"${extra ? ` style="${extra}"` : ''}`);
  /** Igual que AN, para lo vivo que queda adentro del SVG grande: con su altura, para pausarlo lejos de la pantalla. */
  const ANa = (cl, a, extra) => (QUIETO ? '' : ` class="${cl} ar-g" data-a="${Math.round(a)}"${extra ? ` style="${extra}"` : ''}`);
  /** Qué pasa en cada estación (con semilla por estación: la segunda vuelta del año no repite la primera). */
  function plan(g, e) {
    g._plan = g._plan || {};
    if (g._plan[e]) return g._plan[e];
    const op = g.op, est = estDe(e), rnd = azar(e * 977 + 31), r0 = e * 6, out = { grande: null, arco: -1, nubes: [] };
    if (op.clima) {
      const pool = { invierno: ['aurora', 'nevada', 'fugaces'], primavera: ['lluvia', 'fugaces'], verano: ['tormenta', 'fugaces'], otono: ['viento', 'tormenta'] }[est.id];
      const h = 0;
      const tipo = pool[(h + Math.floor(e / 4)) % pool.length];
      const k = 1 + Math.floor(rnd() * 3);
      out.grande = { tipo, r: r0 + k };
      if (tipo === 'tormenta' || tipo === 'lluvia') out.arco = r0 + k + 1;
      const libres = [1, 2, 3, 4].map((x) => r0 + x).filter((r) => r !== out.grande.r && r !== out.arco);
      const cuantas = op.clima === 'poco' ? (rnd() < .6 ? 1 : 0) : 1 + (rnd() < .4 ? 1 : 0);
      for (let i = 0; i < cuantas && libres.length; i++) out.nubes.push(libres.splice(Math.floor(rnd() * libres.length), 1)[0]);
    }
    return (g._plan[e] = out);
  }
  const enNube = (g, r) => plan(g, Math.floor(r / 6)).nubes.includes(r);
  /** Lo que hay en la rama izquierda de cada vuelta (con semilla por rama; nunca dos iguales seguidas). */
  function prop(g, r) {
    g._prop = g._prop || {};
    if (r in g._prop) return g._prop[r];
    let v = null;
    if (g.op.vida && r % 6 !== 5 && r >= 0 && g.desvio(r) !== -1) {
      const rnd = azar(r * 53 + 17), est = estDe(Math.floor(r / 6));
      if (rnd() < (g.op.vida === 'poco' ? .5 : .75)) {
        const pool = { invierno: ['buho', 'farol', 'nido'], primavera: ['nido', 'columpio', 'farol'], verano: ['columpio', 'farol', 'nido'], otono: ['buho', 'farol', 'columpio'] }[est.id];
        let i = Math.floor(rnd() * pool.length);
        for (let k = 0; k < pool.length && (prop(g, r - 1) === pool[i] || prop(g, r - 2) === pool[i]); k++) i = (i + 1) % pool.length;
        if (pool[i] === 'buho' && /^ulises/.test(pjDe(r))) i = (i + 1) % pool.length;   // Ulises ya es un búho
        v = pool[i];
      }
    }
    return (g._prop[r] = v);
  }
  /** Nube plana de contorno (como las copas): círculos con borde, sombra abajo y luz arriba. */
  function nubePlana(cs, o) {
    o = o || {};
    const base = o.base || '#e6eef0', sh = o.sh || '#bfd0d4', luz = o.luz || '#ffffff';
    return circulos(L, cs, ([x, y, r]) => [x, y, r + 3]) + circulos(sh, cs, ([x, y, r]) => [x, y, r]) + circulos(base, cs, ([x, y, r]) => [x, y - r * .18, r * .82]) + circulos(luz, cs, ([x, y, r]) => [x - r * .32, y - r * .45, r * .2]);
  }
  function racimo(x, y, w, rnd, k) {
    const cs = [], n = Math.max(3, Math.round(w / 22));
    for (let i = 0; i < n; i++) { const f = i / (n - 1) - .5, r = (14 + rnd() * 10) * (k || 1) * (1 - Math.abs(f) * .7); cs.push([x + f * w, y - Math.cos(f * Math.PI) * 10 * (k || 1) + rnd() * 4, r]); }
    return cs;
  }
  const pajaroLejos = (x, y, k, col) => `<g transform="translate(${n1(x)} ${n1(y)}) scale(${k})"><path${AN('v-aleteo')} d="M-8 1 Q-4 -5 0 0 Q4 -5 8 1" fill="none" stroke="${col || L}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>`;
  function rayo(x, y, h, rnd) {
    let d = `M${n1(x)} ${n1(y)}`, cx = x, cy = y;
    for (let i = 0; i < 4; i++) { cx += (i % 2 ? 1 : -1) * (5 + rnd() * 6); cy += h / 4; d += ` L${n1(cx)} ${n1(cy)}`; }
    return d;
  }

  /** Fondo (detrás del tronco): pájaros que cruzan, tormenta lejana, arcoíris, aurora, estrellas fugaces, viento. */
  function vidaFondo(g, a0, a1) {
    const { W } = g; let s = '';
    if (!g.op.vida && !g.op.clima) return s;
    // pájaros que cruzan el cielo, de a uno o (en otoño) en bandada
    if (g.op.vida || g.op.clima) {
      for (let b = Math.max(1, Math.floor((a0 - 300) / 700)); b * 700 < a1 + 300; b++) {
        const rnd = azar(b * 613 + 5), a = b * 700 + rnd() * 500, est = estDe(g.estacionDe(a));
        if (a > g.H - 300 || rnd() > (g.op.vida === 'poco' || !g.op.vida ? .4 : .6)) continue;
        const dur = n1(18 + rnd() * 10), del = -n1(rnd() * 20), col = mezclar(est.cielo, L, .5);
        let aves = '';
        if (est.id === 'otono' || rnd() < .25) for (let i = 0; i < 5; i++) { const k = Math.ceil(i / 2); aves += pajaroLejos(-k * 15, -a + (i % 2 ? -1 : 1) * k * 8, .8, col); }
        else aves = pajaroLejos(0, -a, 1, col);
        // la bandada cruza en la capa viva (el div se mueve; las alas aletean adentro)
        viva('atras', -80, -a - 34, 100, 68, QUIETO ? `<g transform="translate(-30 0)">${aves}</g>` : aves, QUIETO ? '' : 'v-cruza', QUIETO ? '' : `animation-duration:${dur}s;animation-delay:${del}s`);
      }
    }
    if (!g.op.clima) return s;
    const e0 = Math.max(0, g.estacionDe(a0 - 400)), e1 = g.estacionDe(a1 + 400);
    for (let e = e0; e <= e1; e++) {
      const p = plan(g, e), gr = p.grande, est = estDe(e);
      if (gr) {
        const r = gr.r, aB = g.aS(r) - 40, aT = g.aS(r + 1) + 60, rnd = azar(r * 71 + 3);
        if (aT < a0 - 300 || aB > a1 + 300) { /* lejos */ } else if (gr.tipo === 'tormenta' || gr.tipo === 'lluvia') {
          const fuerte = gr.tipo === 'tormenta', velo = fuerte ? .4 : .18;
          for (let i = 0; i < 4; i++) s += `<rect x="0" y="${Y(aT + 120 - i * 30)}" width="${W}" height="${n1(aT - aB - 180 + i * 60)}" fill="#0b161b" opacity="${n1(velo / 4)}"/>`;
          const nc = fuerte ? '#4f6670' : '#7d949b', nl = fuerte ? '#6d858e' : '#a3b9be';
          for (const [fx, fy] of [[.04, .22], [.96, .48], [.05, .74], [.95, .97]]) {
            const x = W * fx, y = -(aB + (aT - aB) * fy);
            if (fuerte && fx < .5) {
              // un rayo dibujado que se ve siempre (la tormenta se lee aunque nada se mueva), debajo de la nube
              const bx = x + 42, by = y + 14;
              s += `<path d="M${n1(bx + 6)} ${n1(by)} L${n1(bx - 4)} ${n1(by + 20)} L${n1(bx + 3)} ${n1(by + 20)} L${n1(bx - 8)} ${n1(by + 52)} L${n1(bx + 14)} ${n1(by + 14)} L${n1(bx + 6)} ${n1(by + 14)} L${n1(bx + 14)} ${n1(by)}Z" fill="#f2c66d" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>`;
            }
            if (fuerte) {
              // el rayo lejos, abajo de la nube: titila casi nunca y solo en esa nube (nada de flash de pantalla)
              const del = -n1(rnd() * 7);
              viva('atras', x - 72, y - 22, 144, 92, `<ellipse cx="${n1(x)}" cy="${n1(y + 14)}" rx="70" ry="34" fill="#fff1bf" opacity=".22"/><path d="${rayo(x + 6, y + 18, 64, rnd)}" fill="none" stroke="#fff1bf" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"/>`, QUIETO ? '' : 'v-rayo', QUIETO ? 'opacity:.5' : `opacity:0;animation-delay:${del}s`);
            }
            s += cosa('nube', r, nubePlana(racimo(x, y, 130 + rnd() * 40, rnd, 1.3), { base: nc, sh: mezclar(nc, '#0b161b', .35), luz: nl }), null, ` data-i="${fx < .5 ? 'i' : 'd'}${fy}" data-t="${gr.tipo}"`);
          }
        } else if (gr.tipo === 'aurora') {
          const y0 = -(aB + (aT - aB) * .55), cols = ['#9fd8a4', '#7ccfc2', '#b59ef0'];
          cols.forEach((c, i) => {
            let d = ''; for (let x = -40; x <= W + 40; x += 24) d += (d ? 'L' : 'M') + n1(x) + ' ' + n1(y0 + i * 34 + Math.sin(x / 60 + i * 1.7) * 26 + Math.sin(x / 23 + i) * 6);
            viva('atras', -56, y0 + i * 34 - 50, W + 112, 100, `<path d="${d}" fill="none" stroke="${c}" stroke-width="${30 - i * 7}" stroke-linecap="round" stroke-linejoin="round" opacity="${.62 - i * .1}"/><path d="${d}" fill="none" stroke="#eef4f3" stroke-width="3" stroke-linecap="round" opacity=".18" transform="translate(0 -${10 - i * 2})"/>`, QUIETO ? '' : 'v-aurora', QUIETO ? '' : `animation-delay:${-i * 3}s`);
          });
          let st = '';
          for (let i = 0; i < 14; i++) st += `<path${AN('v-titila', `animation-delay:${-n1(rnd() * 4)}s`)} d="${estrella(rnd() * W, -(aB + rnd() * (aT - aB)), 2.4 + rnd() * 2)}" fill="#fff1bf"/>`;
          viva('atras', 0, -aT - 6, W, aT - aB + 12, st);
          s += fugaz(g, aB, aT, rnd, 2);
        } else if (gr.tipo === 'fugaces') {
          let st = '';
          for (let i = 0; i < 12; i++) st += `<path${AN('v-titila', `animation-delay:${-n1(rnd() * 4)}s`)} d="${estrella(rnd() * W, -(aB + rnd() * (aT - aB)), 2 + rnd() * 2)}" fill="#fff1bf"/>`;
          viva('atras', 0, -aT - 6, W, aT - aB + 12, st);
          s += fugaz(g, aB, aT, rnd, 4);
        } else if (gr.tipo === 'viento') {
          for (let i = 0; i < 6; i++) {
            const x = rnd() * W * .8, y = -(aB + rnd() * (aT - aB));
            viva('atras', x - 4, y - 30, 120, 44, `<path d="M${n1(x)} ${n1(y)} c18 -10 40 8 62 -2 s30 -16 42 -4 a9 9 0 1 1 -9 -9" fill="none" stroke="${est.bruma}" stroke-width="4" stroke-linecap="round" opacity=".55"/>`, QUIETO ? '' : 'v-viento', QUIETO ? '' : `animation-delay:${-n1(rnd() * 6)}s`);
          }
        } else if (gr.tipo === 'nevada') {
          for (const [fx, fy] of [[.2, .85], [.82, .7]]) s += cosa('nube', r, `<g opacity=".7">${nubePlana(racimo(W * fx, -(aB + (aT - aB) * fy), 130, rnd, 1.1), { base: '#dfe9ec', sh: '#aebfc4' })}</g>`, null, ` data-i="${fx}" data-t="nevada"`);
        }
      }
      // arcoíris después de la tormenta o la lluvia
      if (p.arco >= 0) {
        const r = p.arco, aB = g.aS(r);
        if (!(aB + 400 < a0 - 300 || aB - 200 > a1 + 300)) {
          const R0 = W * .66, cyA = -(aB - 160), cols = ['#c9485b', '#e8907a', '#f2c66d', '#97bf79', '#67948f', '#8a6fc9'];
          let arc = `<path d="M${n1(W / 2 - R0 - 4)} ${n1(cyA)} A${n1(R0 + 4)} ${n1(R0 + 4)} 0 0 1 ${n1(W / 2 + R0 + 4)} ${n1(cyA)}" fill="none" stroke="${L}" stroke-width="2.5" opacity=".5"/>`;
          cols.forEach((c, i) => { const R = R0 - i * 8; arc += `<path d="M${n1(W / 2 - R)} ${n1(cyA)} A${n1(R)} ${n1(R)} 0 0 1 ${n1(W / 2 + R)} ${n1(cyA)}" fill="none" stroke="${mezclar(c, est.cielo, .35)}" stroke-width="8.5"/>`; });
          s += `<g opacity=".62">${arc}</g>`;
        }
      }
      // la nube que el camino atraviesa: el banco de atrás
      for (const r of p.nubes) {
        const a = g.aS(r) + g.P * .45, rnd = azar(r * 37 + 9);
        if (a < a0 - 400 || a > a1 + 400) continue;
        s += `<g opacity=".45">${nubePlana(racimo(W * .5, -a - 40, W * 1.1, rnd, 1.6), { base: est.bruma, sh: mezclar(est.bruma, est.cielo, .4), luz: '#ffffff' })}</g>`;
      }
    }
    return s;
  }
  function fugaz(g, aB, aT, rnd, n) {
    let s = '';
    for (let i = 0; i < n; i++) {
      const x = g.W * (.3 + rnd() * .7), y = -(aB + (aT - aB) * (.5 + rnd() * .5));
      viva('atras', x - 4, y - 24, 54, 30, `<path d="M${n1(x)} ${n1(y)} l46 -20" stroke="#fff1bf" stroke-width="2.4" stroke-linecap="round" opacity=".5"/><circle cx="${n1(x)}" cy="${n1(y)}" r="2.6" fill="#fff1bf"/>`, QUIETO ? '' : 'v-fugaz', QUIETO ? '' : `opacity:0;animation-delay:${-n1(i * 2.3 + rnd() * 2)}s;animation-duration:${n1(6 + rnd() * 4)}s`);
    }
    return s;
  }

  /**
   * Las cosas que se tocan (búho, nido, farol, columpio, casita, copas, nubes, tronco): un grupo con `data-cosa` y la
   * rama, un círculo invisible para el dedo (si el dibujo es finito) y el dibujo adentro, en `.ar-cosa-in`, que es lo que
   * se mueve al tocarlo (Mapa.tocarCosa). Van antes de los niveles en el SVG: un nivel siempre queda encima.
   */
  function cosa(tipo, r, inner, hit, extra) {
    const vivo = hit && !QUIETO && / class="[pv]-/.test(inner) ? ` ar-g" data-a="${Math.round(-hit[1])}` : '';
    return `<g class="ar-cosa${vivo}" data-cosa="${tipo}" data-r="${r}"${extra || ''}>${hit ? `<circle cx="${n1(hit[0])}" cy="${n1(hit[1])}" r="${hit[2]}" fill="transparent"/>` : ''}<g class="ar-cosa-in">${inner}</g></g>`;
  }
  /** Lo que vive en las ramas (búho, nido, farol, columpio) y la casita de los desvíos. */
  function bichoBuho(x, y, k, nieve) {
    return `<g transform="translate(${n1(x)} ${n1(y)}) scale(${k})">
      <path d="M-24 -18 L-20 -40 L-8 -26 H8 L20 -40 L24 -18 C30 10 22 38 0 38 C-22 38 -30 10 -24 -18Z" fill="#8a6a50" stroke="${L}" stroke-width="4" stroke-linejoin="round"/>
      <path d="M-14 4 C-8 30 8 30 14 4 C8 14 -8 14 -14 4Z" fill="#c9b48a"/>
      <circle cx="-10" cy="-14" r="10" fill="#c9b48a" stroke="${L}" stroke-width="3.5"/><circle cx="10" cy="-14" r="10" fill="#c9b48a" stroke="${L}" stroke-width="3.5"/>
      <path class="ar-cerrados" d="M-16 -13 Q-10 -8 -4 -13 M4 -13 Q10 -8 16 -13" fill="none" stroke="${L}" stroke-width="3" stroke-linecap="round"/>
      <g class="ar-ojos"><circle cx="-10" cy="-14" r="5" fill="${L}"/><circle cx="10" cy="-14" r="5" fill="${L}"/><circle cx="-8.4" cy="-15.8" r="1.8" fill="#fff"/><circle cx="11.6" cy="-15.8" r="1.8" fill="#fff"/></g>
      <path d="M-4 -4 L0 3 L4 -4Z" fill="#f2c66d" stroke="${L}" stroke-width="2.5" stroke-linejoin="round"/>
      ${nieve ? `<path d="M-22 -24 Q0 -34 22 -24 Q12 -20 0 -22 Q-12 -20 -22 -24Z" fill="#eef4f3"/>` : ''}
      <g${AN('v-zz')}><text x="22" y="-34" font-size="16" fill="#dfebd6" stroke="${L}" stroke-width="3" paint-order="stroke">z</text><text x="32" y="-48" font-size="12" fill="#dfebd6" stroke="${L}" stroke-width="3" paint-order="stroke">z</text></g></g>`;
  }
  function bichoNido(x, y, est) {
    let s = `<g transform="translate(${n1(x)} ${n1(y)})">`;
    if (est.id === 'primavera' || est.id === 'verano') s += `<g${AN('v-pio')}><circle cx="-5" cy="-9" r="5.5" fill="#e8907a" stroke="${L}" stroke-width="2"/><path d="M-5 -16 L-2 -22 L1 -16Z" fill="#f2c66d" stroke="${L}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="-6.5" cy="-10" r="1.2" fill="${L}"/></g>
      <g${AN('v-pio', 'animation-delay:-.7s')}><circle cx="6" cy="-8" r="5" fill="#e8907a" stroke="${L}" stroke-width="2"/><path d="M6 -14 L9 -20 L12 -14Z" fill="#f2c66d" stroke="${L}" stroke-width="1.6" stroke-linejoin="round"/><circle cx="7.5" cy="-9" r="1.2" fill="${L}"/></g>`;
    else s += `<ellipse cx="-4" cy="-6" rx="4.5" ry="5.5" fill="#c9dbe0" stroke="${L}" stroke-width="1.8"/><ellipse cx="5" cy="-6" rx="4.5" ry="5.5" fill="#dfebd6" stroke="${L}" stroke-width="1.8"/>`;
    s += `<path d="M-16 -6 Q-15 6 0 6 Q15 6 16 -6Z" fill="#8a6a4c" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/><path d="M-13 -3 L12 -1 M-11 1 L10 -4" stroke="#5e4532" stroke-width="1.6" stroke-linecap="round"/>`;
    if (est.nieve) s += `<path d="M-16 -6 Q0 -12 16 -6 Q8 -4 0 -5 Q-8 -4 -16 -6Z" fill="#eef4f3"/>`;
    return s + '</g>';
  }
  function bichoFarol(x, y, largo) {
    return `<g transform="translate(${n1(x)} ${n1(y)})"><path d="M0 0 V${largo}" stroke="${L}" stroke-width="2"/>
      <g transform="translate(0 ${largo})"><circle${AN('v-farol')} cy="11" r="15" fill="#f2c66d" opacity=".22"/>
      <path d="M-6 0 H6 L4 -4 H-4Z" fill="#c49a42" stroke="${L}" stroke-width="1.8" stroke-linejoin="round"/>
      <rect x="-6.5" y="0" width="13" height="17" rx="3" fill="#fff1bf" stroke="${L}" stroke-width="2.2"/><path d="M0 0 V17 M-6.5 8.5 H6.5" stroke="#c49a42" stroke-width="1.4"/>
      <path d="M-7 17 H7 L5 21 H-5Z" fill="#c49a42" stroke="${L}" stroke-width="1.8" stroke-linejoin="round"/></g></g>`;
  }
  function bichoColumpio(x, y, largo) {
    return `<g transform="translate(${n1(x)} ${n1(y)})"><g${AN('v-columpio')}><path d="M-9 0 V${largo} M9 0 V${largo}" stroke="${L}" stroke-width="3.4"/><path d="M-9 0 V${largo} M9 0 V${largo}" stroke="#c9b48a" stroke-width="1.6"/>
      <rect x="-14" y="${largo - 2}" width="28" height="7" rx="2.5" fill="#9a7552" stroke="${L}" stroke-width="2.4"/></g></g>`;
  }
  function casita(x, y, est) {
    const techo = est.nieve ? '#dfe9ec' : '#9f4b3a';
    return `<g transform="translate(${n1(x)} ${n1(y)})">
      <rect x="-14" y="-24" width="28" height="24" rx="2" fill="#b58e5c" stroke="${L}" stroke-width="2.6"/>
      <path d="M-14 -16 H14 M-14 -8 H14" stroke="#8a6a4c" stroke-width="1.6"/>
      <path d="M-20 -22 L0 -40 L20 -22Z" fill="${techo}" stroke="${L}" stroke-width="2.8" stroke-linejoin="round"/>
      <circle cx="0" cy="-30" r="3.6" fill="#f2c66d" stroke="${L}" stroke-width="1.8"/>
      <path d="M-5 0 V-11 A5 5 0 0 1 5 -11 V0" fill="#5e4532" stroke="${L}" stroke-width="2"/>
      <rect x="6" y="-20" width="6" height="6" fill="#f2c66d" stroke="${L}" stroke-width="1.6"/>
      <path d="M8 -38 V-30" stroke="${L}" stroke-width="5" stroke-linecap="round"/><g${AN('v-humo')}><circle cx="9" cy="-46" r="3.5" fill="#dfebd6" opacity=".55"/><circle cx="12" cy="-54" r="4.5" fill="#dfebd6" opacity=".4"/></g></g>`;
  }
  /** Ramas gruesas de los desvíos (van antes del camino de atrás: el camino pasa por encima). */
  function desviosAtras(g, ramas) {
    let s = '';
    for (const r of ramas) {
      const v = g.desvio(r); if (!v) continue;
      const est = estDe(Math.floor(r / 6));
      if (v > 0) continue;   // la de la derecha va encima del tronco (ramaDerecha)
      {
        const iz = g.punto(r, -Math.PI / 2), xe = g.cxA(iz.a) - g.hw(iz.a) * .55, y = -iz.a;
        const d = `M${n1(xe)} ${n1(y + 20)} Q${n1((xe + iz.x) / 2)} ${n1(y + 28)} ${n1(iz.x - 46)} ${n1(y + 10)}`;
        s += `<path d="${d}" fill="none" stroke="${L}" stroke-width="30" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${MAD.base}" stroke-width="23" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${MAD.luz}" stroke-width="4" stroke-linecap="round" transform="translate(0 -6)"/>`;
        s += copa([[iz.x - 34, y - 70, 24], [iz.x - 56, y - 44, 18]], est, { semilla: r * 7 + 1 });
        s += cosa('casita', r, casita(iz.x - 2, y - 8, est), [iz.x - 2, y - 30, 26]);
      }
    }
    return s;
  }
  /** La rama gruesa de la derecha: una viga que sale del tronco por debajo de los tablones hasta pasar la vuelta (los
   *  tablones la tapan arriba; se ve como lo que los sostiene), con su punta y un farol colgando. */
  function ramaDerecha(g, ramas) {
    let s = '';
    for (const r of ramas) {
      if (g.desvio(r) <= 0) continue;
      const b = g.balcon(r), est = estDe(Math.floor(r / 6));
      let d = '';
      for (let t = .8; t <= Math.PI / 2 + 1e-6; t += Math.PI / 40) { const p = g.punto(r, t); d += (d ? 'L' : 'M') + n1(p.x) + ' ' + n1(-p.a + 17); }
      d += ` Q${n1(b.x + 26)} ${n1(-b.a + 22)} ${n1(b.x + 46)} ${n1(-b.a + 8)}`;
      s += `<path d="${d}" fill="none" stroke="${L}" stroke-width="30" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${MAD.base}" stroke-width="23" stroke-linecap="round" stroke-linejoin="round"/>`;
      s += `<path d="${d}" fill="none" stroke="${MAD.sh}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" transform="translate(0 7)"/>`;
      // un ramito con hojas que asoma abajo de la punta y un farol que cuelga de la viga
      const xr = b.x - 14, yr = -b.a + 30;
      s += `<path d="M${n1(xr)} ${n1(yr)} q6 18 -6 30" fill="none" stroke="${L}" stroke-width="8" stroke-linecap="round"/><path d="M${n1(xr)} ${n1(yr)} q6 18 -6 30" fill="none" stroke="${MAD.base}" stroke-width="4" stroke-linecap="round"/>`;
      s += copa([[xr - 8, yr + 34, 12], [xr + 6, yr + 30, 9]], est, { semilla: r * 13 + 7 });
      s += cosa('farol', r, bichoFarol(b.x - 40, -b.a + 30, 14), [b.x - 40, -b.a + 52, 17], ' data-i="d"');
    }
    return s;
  }
  function propsRamas(g, ramas) {
    let s = '';
    for (const r of ramas) {
      const t = prop(g, r); if (!t) continue;
      const est = estDe(Math.floor(r / 6)), iz = g.punto(r, -Math.PI / 2), iy = -iz.a;
      if (t === 'buho') s += cosa(t, r, bichoBuho(iz.x - 16, iy - 70, .42, est.nieve), [iz.x - 16, iy - 70, 22]);
      else if (t === 'nido') s += cosa(t, r, bichoNido(iz.x - 30, iy - 70, est), [iz.x - 30, iy - 76, 21]);
      else if (t === 'farol') s += cosa(t, r, bichoFarol(iz.x - 18, iy - 58, 20), [iz.x - 18, iy - 30, 19]);
      else if (t === 'columpio') s += cosa(t, r, bichoColumpio(iz.x - 18, iy - 58, 32), [iz.x - 18, iy - 28, 21]);
    }
    return s;
  }
  /** Delante del camino: la nube que lo tapa en las vueltas, la lluvia, la nieve fuerte, la ráfaga de hojas. */
  function vidaFrente(g, m, ramas, a0, a1) {
    if (!g.op.clima) return '';
    let s = ''; const { W } = g;
    for (const r of ramas) {
      const e = Math.floor(r / 6), p = plan(g, e), est = estDe(e);
      if (p.nubes.includes(r)) {
        const rnd = azar(r * 41 + 2), iz = g.punto(r, -Math.PI / 2), b = g.balcon(r), sig = g.punto(r + 1, -Math.PI / 2);
        const col = { base: '#e6eef0', sh: mezclar(est.bruma, est.cielo, .35), luz: '#ffffff' };
        // el camino entra a la nube en la vuelta izquierda y sale en la derecha
        s += `<g pointer-events="none"${ANa('v-deriva', iz.a)}>${nubePlana([[iz.x - 18, -iz.a + 4, 26], [iz.x + 8, -iz.a + 16, 20], [iz.x - 40, -iz.a + 18, 18], [iz.x - 4, -iz.a - 14, 18]], col)}</g>`;
        s += `<g pointer-events="none"${ANa('v-deriva', b.a, 'animation-delay:-5s')}>${nubePlana([[b.x + 22, -b.a + 6, 26], [b.x - 2, -b.a + 18, 20], [b.x + 30, -b.a + 26, 18]], col)}</g>`;
        s += `<g pointer-events="none"${ANa('v-deriva', sig.a, 'animation-delay:-9s')}>${nubePlana([[sig.x - 10, -sig.a + 10, 22], [sig.x + 14, -sig.a + 18, 16]], col)}</g>`;
      }
      const gr = p.grande;
      if (gr && gr.r === r && (gr.tipo === 'tormenta' || gr.tipo === 'lluvia')) {
        const rnd = azar(r * 19 + 4), aB = g.aS(r) - 40, aT = g.aS(r + 1) + 40, n = gr.tipo === 'tormenta' ? 34 : 24;
        let l = '';
        for (let i = 0; i < n; i++) { const x = rnd() * (W + 40), y = -(aB + rnd() * (aT - aB)); l += `<path${AN('v-lluvia', `animation-delay:${-n1(rnd() * 1.2)}s`)} d="M${n1(x)} ${n1(y)} l-4 13" stroke="#c9dbe0" stroke-width="2" stroke-linecap="round" opacity=".55"/>`; }
        viva('frente', -10, -aT - 10, W + 50, aT - aB + 50, l);
      }
      if (gr && gr.r === r && gr.tipo === 'nevada') {
        const rnd = azar(r * 29 + 4), aB = g.aS(r) - 40, aT = g.aS(r + 1) + 40;
        let nv = '';
        for (let i = 0; i < 22; i++) nv += `<circle${AN('p-cae', `animation-delay:${-n1(rnd() * 8)}s;animation-duration:${n1(6 + rnd() * 4)}s`)} cx="${n1(rnd() * W)}" cy="${n1(-(aB + rnd() * (aT - aB)))}" r="${n1(2.4 + rnd() * 2)}" fill="#eef4f3" stroke="${L}" stroke-width="1"/>`;
        viva('frente', 0, -aT - 50, W, aT - aB + 240, nv);
      }
      if (gr && gr.r === r && gr.tipo === 'viento') {
        const rnd = azar(r * 23 + 4), aB = g.aS(r), aT = g.aS(r + 1);
        let rf = '';
        for (let i = 0; i < 14; i++) {
          const y = -(aB + rnd() * (aT - aB));
          rf += `<g${AN('v-rafaga', `animation-delay:${-n1(rnd() * 7)}s;animation-duration:${n1(5 + rnd() * 3)}s`)}><path d="M-30 ${n1(y)} q5 -7 10 0 q-5 7 -10 0Z" fill="${rnd() < .5 ? est.hoja : (est.hoja2 || est.hojaLuz)}" stroke="${L}" stroke-width="1.2"/></g>`;
        }
        viva('frente', -40, -aT - 10, W + 80, aT - aB + 20, rf);
      }
    }
    return s;
  }
  /** Encima de los niveles que vienen, dentro de una nube: jirones que se abren cuando llegás. */
  function vidaTapa(g, m, ramas) {
    if (!g.op.clima) return '';
    let s = '';
    for (const r of ramas) {
      if (!enNube(g, r)) continue;
      for (let i = 0; i < 5; i++) {
        const n = r * 5 + i + 1, p = g.nodo(n);
        if (!p || n <= m.actual) continue;
        s += `<g pointer-events="none">${nubePlana([[p.x - 13, -p.a + 8, 12], [p.x + 12, -p.a + 10, 11], [p.x, -p.a + 2, 13]], { base: '#eef4f3', sh: '#c3d3d6' })}</g>`;
      }
    }
    return s;
  }

  // ------------------------------------------------------------ los vecinos de cada región
  /** Cuántos vecinos por bloque: uno (dos en la opción C) y uno más por cada vez que se vuelve a la región (hasta +2). */
  const cuantosReg = (g, r) => (g.op.region === 'fuerte' ? 2 : 1) + Math.min(2, r.ciclo - 1);
  const flor = (x, y, k, rot) => (E() ? E().florCeibo(n1(x), n1(y), k.toFixed(2), Math.round(rot)) : '');
  const hojaCae = (x, y, c, d) => viva('atras', x, y - 4, 10, 8, `<path d="M${n1(x)} ${n1(y)} q5 -7 10 0 q-5 7 -10 0Z" fill="${c}" stroke="${L}" stroke-width="1.1"/>`, QUIETO ? '' : 'p-gira', `animation-delay:${d}s`);
  /** En el cielo, a los costados del tronco (por bloques con semilla, como el resto del cielo). */
  function regionCielo(g, a0, a1) {
    if (!g.op.region || g.op.region === 'paleta') return '';
    const { W } = g; let s = '';
    for (let b = Math.max(1, Math.floor((a0 - 240) / BLOQUE_CIELO)); b <= Math.floor((a1 + 240) / BLOQUE_CIELO); b++) {
      const base = b * BLOQUE_CIELO, rnd = azar(b * 4421 + 71);
      if (base > g.H - 260) break;
      const e = g.estacionDe(base + BLOQUE_CIELO / 2), r = regDe(e), est = estDe(e);
      for (let i = 0, n = cuantosReg(g, r); i < n; i++) {
        const izq = (b + i) % 2 === 0, x = izq ? 12 + rnd() * 40 : W - 12 - rnd() * 40, a = base + 70 + rnd() * (BLOQUE_CIELO - 140), y = -a, d = -n1(rnd() * 6);
        if (a > g.H - 200) continue;
        switch (r.id) {
          case 'raices':   // luciérnagas
            for (let k = 0; k < 3; k++) { const hx = x + (rnd() - .5) * 50, hy = y + (rnd() - .5) * 70, cx = x + (rnd() - .5) * 4, cy = y + k * 22 - 22; viva('atras', Math.min(hx, cx) - 8, Math.min(hy, cy) - 8, Math.abs(hx - cx) + 16, Math.abs(hy - cy) + 16, `<circle cx="${n1(hx)}" cy="${n1(hy)}" r="7" fill="#fff1bf" opacity=".2"/><circle cx="${n1(cx)}" cy="${n1(cy)}" r="2.2" fill="#fff1bf"/>`, QUIETO ? '' : 'p-luz', `animation-delay:${n1(d - k)}s`); }
            break;
          case 'tronco':   // semillas que bajan girando
            for (let k = 0; k < 3; k++) hojaCae(x + (rnd() - .5) * 40, y + k * 26, k % 2 ? '#a5825f' : '#c49a42', n1(d - k * 2));
            break;
          case 'nidos': {   // un nidito en una ramita del borde y pájaros
            const bx = izq ? -4 : W + 4, d2 = `M${n1(bx)} ${n1(y + 14)} Q${n1((bx + x) / 2)} ${n1(y + 20)} ${n1(x)} ${n1(y + 8)}`;
            // la ramita y el nido van juntos en la capa viva (los pichones pían)
            viva('atras', Math.min(bx, x) - 16, y - 22, Math.abs(bx - x) + 32, 48, `<path d="${d2}" fill="none" stroke="${L}" stroke-width="9" stroke-linecap="round"/><path d="${d2}" fill="none" stroke="${MAD.base}" stroke-width="5" stroke-linecap="round"/><g transform="translate(${n1(x)} ${n1(y + 6)}) scale(.75)">${bichoNido(0, 0, est)}</g>`);
            viva('atras', x + (izq ? 30 : -68), y - 82, 38, 30, pajaroLejos(x + (izq ? 40 : -40), y - 60, .9, mezclar(est.cielo, L, .5)) + pajaroLejos(x + (izq ? 58 : -58), y - 72, .7, mezclar(est.cielo, L, .5)));
            break;
          }
          case 'musgo': {   // musgo que cuelga y gotas
            const ex = izq ? 0 : W, top = y - 70;
            let dm = `M${ex} ${n1(top)}`;
            for (let k = 1; k <= 5; k++) dm += ` Q${n1(ex + (izq ? 1 : -1) * (14 + (k % 2) * 10))} ${n1(top + k * 20 - 10)} ${n1(ex + (izq ? 1 : -1) * (6 + k * 3))} ${n1(top + k * 20)}`;
            s += `<path d="${dm}" fill="none" stroke="${L}" stroke-width="7" stroke-linecap="round"/><path d="${dm}" fill="none" stroke="#5f8f52" stroke-width="3.6" stroke-linecap="round"/>`;
            for (let k = 0; k < 3; k++) viva('atras', x + k * 9 - 4, y - 6 + k * 14 - 1, 8, 12, `<path d="M${n1(x + k * 9)} ${n1(y - 6 + k * 14)} q3 4.5 3 6.6 a3 3 0 0 1 -6 0 q0 -2.1 3 -6.6Z" fill="#c9dbe0" stroke="${L}" stroke-width="1"/>`, QUIETO ? '' : 'p-cae', `animation-delay:${n1(d - k * 2.2)}s;animation-duration:${n1(6 + k)}s`);
            break;
          }
          case 'ramaje': {   // una liana que cuelga con hojas
            const lx = izq ? 14 + rnd() * 22 : W - 14 - rnd() * 22, top = y - 120;
            let dl = `M${n1(lx)} ${n1(top)}`;
            for (let k = 1; k <= 4; k++) dl += ` q${(k % 2 ? 1 : -1) * 10} 22 0 44`;
            let li = `<path d="${dl}" fill="none" stroke="${L}" stroke-width="6" stroke-linecap="round"/><path d="${dl}" fill="none" stroke="#6e8f4a" stroke-width="3" stroke-linecap="round"/>`;
            for (let k = 0; k < 4; k++) li += `<path d="M${n1(lx)} ${n1(top + 30 + k * 40)} q${k % 2 ? 12 : -12} -8 ${k % 2 ? 18 : -18} 2 q${k % 2 ? -10 : 10} 6 ${k % 2 ? -18 : 18} -2Z" fill="${est.hojaLuz}" stroke="${L}" stroke-width="1.6" stroke-linejoin="round"/>`;
            viva('atras', lx - 22, top, 44, 180, li, QUIETO ? '' : 'v-columpio', `animation-delay:${d}s`);
            break;
          }
          case 'flores':   // flores grandes y un colibrí
            s += flor(x, y, .55 + rnd() * .15, rnd() * 60 - 30) + flor(x + (izq ? 18 : -18), y + 26, .45, rnd() * 80 - 40);
            if (i === 0) viva('atras', x + (izq ? 46 : -46) - 20, y - 34 - 16, 40, 28, `<g transform="translate(${n1(x + (izq ? 46 : -46))} ${n1(y - 34)}) scale(${izq ? 1 : -1} 1)"><g${AN('v-deriva', `animation-delay:${d}s`)}><path d="M-6 0 L-14 -7 L-11 0 L-14 7Z" fill="#67948f" stroke="${L}" stroke-width="1.6" stroke-linejoin="round"/><ellipse cx="0" cy="0" rx="8" ry="5" fill="#67948f" stroke="${L}" stroke-width="1.8"/><circle cx="5" cy="-1.5" r="4" fill="${CEIBO}" stroke="${L}" stroke-width="1.6"/><path d="M8.5 -1.5 L18 -2.5" stroke="${L}" stroke-width="1.8" stroke-linecap="round"/><path${AN('v-aleteo')} d="M-2 -3 Q2 -14 6 -6" fill="#92afa1" stroke="${L}" stroke-width="1.6"/></g></g>`);
            break;
          case 'nubes':   // nubes que pasan entre las ramas
            { const w = 90 + rnd() * 40; viva('atras', x - w / 2 - 30, y - 50, w + 60, 80, nubePlana(racimo(x, y, w, rnd, 1), { base: '#e6eef0', sh: mezclar('#bfd0d4', est.cielo, .2) }), QUIETO ? '' : 'v-deriva', `animation-delay:${d}s`); }
            break;
          case 'copa':   // la luz del sol entre las hojas y mariposas
            s += `<circle cx="${n1(x)}" cy="${n1(y)}" r="46" fill="#fff1bf" opacity=".08"/><circle cx="${n1(x)}" cy="${n1(y)}" r="26" fill="#fff1bf" opacity=".1"/>`;
            viva('atras', x + (izq ? 30 : -30) - 12, y + 40 - 10, 24, 20, `<g transform="translate(${n1(x + (izq ? 30 : -30))} ${n1(y + 40)}) scale(.55)"><g${AN('v-aleteo', `animation-delay:${d}s`)}><path d="M0 0 C-14 -16 -18 -2 -10 4 C-16 12 -4 14 0 2 C4 14 16 12 10 4 C18 -2 14 -16 0 0Z" fill="#f2c66d" stroke="${L}" stroke-width="2.6" stroke-linejoin="round"/></g></g>`);
            break;
          default: {   // estrellas: luna y constelación
            if (i === 0 && b % 3 === 0) s += `<g transform="translate(${n1(x)} ${n1(y)})"><circle r="30" fill="#fff1bf" opacity=".08"/><path d="M6 -20 A20 20 0 1 0 20 8 A16 16 0 0 1 6 -20Z" fill="#fff1bf" stroke="${L}" stroke-width="2.4"/><circle cx="-6" cy="4" r="3" fill="#e6d9a8"/><circle cx="2" cy="12" r="2" fill="#e6d9a8"/></g>`;
            const ps = [0, 1, 2, 3].map((k) => [x + (rnd() - .5) * 70, y + 40 + k * 26 + (rnd() - .5) * 10]);
            s += `<path d="M${ps.map(([px, py]) => `${n1(px)} ${n1(py)}`).join('L')}" fill="none" stroke="#fff1bf" stroke-width="1.2" opacity=".35"/>`;
            viva('atras', x - 40, y + 26, 80, 120, ps.map(([px, py]) => `<path${AN('v-titila', `animation-delay:${n1(d - px % 3)}s`)} d="${estrella(px, py, 3.4)}" fill="#fff1bf"/>`).join(''));
          }
        }
      }
    }
    return s;
  }
  /** Sobre el tronco, en los bordes (los tablones y los niveles pasan por encima). */
  function regionCorteza(g, lo, hi) {
    if (!g.op.region || g.op.region === 'paleta') return '';
    let s = '';
    for (let j = Math.max(0, Math.floor(lo / BLOQUE_CORTEZA)); j * BLOQUE_CORTEZA <= hi; j++) {
      const b0 = j * BLOQUE_CORTEZA, rnd = azar(j * 577 + 19);
      if (b0 > g.H - 200) break;
      if (b0 < 300) continue;   // al pie está la puerta
      const r = regDe(g.estacionDe(b0 + BLOQUE_CORTEZA / 2)), est = estDe(g.estacionDe(b0 + BLOQUE_CORTEZA / 2));
      for (let i = 0, n = cuantosReg(g, r); i < n; i++) {
        const a = b0 + 60 + rnd() * (BLOQUE_CORTEZA - 120), lado = (j + i) % 2 ? 1 : -1, x = g.cxA(a) + lado * g.hw(a) * .8, y = -a;
        switch (r.id) {
          case 'raices':   // hongos que salen de la corteza
            for (let k = 0; k < 3; k++) {
              const hx = x - lado * k * 9, hy = y + k * 13, w = 9 - k * 1.5;
              s += `<g transform="translate(${n1(hx)} ${n1(hy)}) rotate(${lado * 60})"><rect x="-2.4" y="-2" width="4.8" height="9" rx="2" fill="#efe3cc" stroke="${L}" stroke-width="1.8"/><path d="M${-w} 0 Q${-w} ${-w * 1.1} 0 ${-w * 1.1} Q${w} ${-w * 1.1} ${w} 0Z" fill="${k ? '#c4614a' : CEIBO}" stroke="${L}" stroke-width="2" stroke-linejoin="round"/><circle cx="${n1(-w * .35)}" cy="${n1(-w * .55)}" r="1.5" fill="#f3f6ee"/></g>`;
            }
            break;
          case 'tronco': {   // una enredadera o una ardilla
            if (i % 2 === 0) {
              let d = '';
              for (let k = 0; k <= 8; k++) { const aa = a - 60 + k * 15; d += (d ? 'L' : 'M') + n1(g.cxA(aa) + lado * (g.hw(aa) * .86 + Math.sin(k * 1.4) * 6)) + ' ' + n1(-aa); }
              s += `<path d="${d}" fill="none" stroke="${L}" stroke-width="5" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#5f8f52" stroke-width="2.4" stroke-linejoin="round"/>`;
              for (let k = 1; k < 8; k += 2) { const aa = a - 60 + k * 15, hx = g.cxA(aa) + lado * (g.hw(aa) * .86 + Math.sin(k * 1.4) * 6); s += `<path d="M${n1(hx)} ${n1(-aa)} q${lado * 7} -6 ${lado * 12} 0 q${-lado * 6} 6 ${-lado * 12} 0Z" fill="#78a35e" stroke="${L}" stroke-width="1.4"/>`; }
            } else s += `<g transform="translate(${n1(x - 20)} ${n1(y - 22)}) scale(${lado > 0 ? .8 : -.8} .8)">${ARDILLA.replace('<svg ', '<svg x="-20" y="-6" ')}</g>`;
            break;
          }
          case 'nidos':   // un hueco con un pichón que asoma
            s += `<g transform="translate(${n1(x - lado * 8)} ${n1(y)})"><ellipse rx="12" ry="15" fill="${MAD.sh}" stroke="${L}" stroke-width="2.6"/><ellipse cy="2" rx="8.5" ry="11" fill="#22180f"/><circle cy="2" r="6.5" fill="#e8907a" stroke="${L}" stroke-width="1.8"/><circle cx="-2.2" cy="0.5" r="1.3" fill="${L}"/><circle cx="2.2" cy="0.5" r="1.3" fill="${L}"/><path d="M-2 4 L0 7 L2 4Z" fill="#f2c66d" stroke="${L}" stroke-width="1.2" stroke-linejoin="round"/></g>`;
            break;
          case 'musgo': {   // manchas de musgo y un caracol
            const cs = [[x, y, 13], [x - lado * 12, y + 10, 10], [x + lado * 3, y + 18, 8]];
            s += circulos(L, cs, ([cx, cy, rr]) => [cx, cy, rr + 2]) + circulos('#5f8f52', cs, ([cx, cy, rr]) => [cx, cy, rr]) + circulos('#78a35e', cs, ([cx, cy, rr]) => [cx - 2, cy - 3, rr * .6]);
            if (i % 2 === 0) s += `<g transform="translate(${n1(x - lado * 4)} ${n1(y - 30)}) scale(${lado > 0 ? -1 : 1} 1)"><path d="M-12 6 H10 Q14 6 13 2 L9 -1" fill="#c9b48a" stroke="${L}" stroke-width="2" stroke-linejoin="round"/><circle cx="-2" cy="-2" r="7.5" fill="#c4743f" stroke="${L}" stroke-width="2"/><path d="M-2 -2 m-3.5 0 a3.5 3.5 0 1 1 3.5 3.5" fill="none" stroke="#8a4a2a" stroke-width="1.6"/><path d="M10 -1 L12 -8 M12 -1 L15 -7" stroke="${L}" stroke-width="1.5" stroke-linecap="round"/></g>`;
            break;
          }
          case 'ramaje': {   // un brote con hojas que sale del tronco
            const d = `M${n1(x)} ${n1(y)} q${lado * 18} -6 ${lado * 30} -24`;
            s += `<path d="${d}" fill="none" stroke="${L}" stroke-width="9" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${MAD.base}" stroke-width="5" stroke-linecap="round"/>`;
            s += copa([[x + lado * 32, y - 30, 11], [x + lado * 22, y - 38, 8]], est, { semilla: j * 7 + i, bw: 2.4 });
            break;
          }
          case 'flores':
            s += flor(x - lado * 4, y, .5, lado * 40) + flor(x + lado * 6, y + 18, .42, lado * 70);
            break;
          case 'nubes':   // jirones de niebla pegados al tronco
            s += `<g opacity=".55"${ANa('v-deriva', a, `animation-delay:${-n1(rnd() * 9)}s`)}><ellipse cx="${n1(x)}" cy="${n1(y)}" rx="34" ry="9" fill="#e6eef0"/><ellipse cx="${n1(x - lado * 20)}" cy="${n1(y + 12)}" rx="24" ry="7" fill="#e6eef0"/></g>`;
            break;
          case 'copa':   // un manchón de sol sobre la corteza
            s += `<ellipse cx="${n1(x - lado * 10)}" cy="${n1(y)}" rx="18" ry="26" fill="#f2c66d" opacity=".2"/><ellipse cx="${n1(x - lado * 10)}" cy="${n1(y - 4)}" rx="8" ry="12" fill="#fff1bf" opacity=".22"/>`;
            break;
          default:   // estrellitas que brillan en la corteza
            for (let k = 0; k < 3; k++) s += `<path${ANa('v-titila', a, `animation-delay:${-n1(rnd() * 3)}s`)} d="${estrella(x - lado * k * 10, y + k * 16, 3 + (k % 2))}" fill="#fff1bf" stroke="${L}" stroke-width="1"/>`;
        }
      }
    }
    return s;
  }
  /** El cartel grande al empezar una región: banderines de su color, su emblema a los costados y el nombre. */
  function cartelRegion(g, x, y, r, sub) {
    const w = Math.min(g.W - 40, 262), h = 66, titulo = r.nombreT.toUpperCase(), fs = Math.min(h * .36, (w - 70) / (titulo.length * .62));
    let band = '';
    for (let i = 0; i < 9; i++) { const bx = -w / 2 + 10 + i * (w - 20) / 8, by = -h / 2 - 30 + Math.sin(i / 8 * Math.PI) * 10; band += `<path d="M${n1(bx - 7)} ${n1(by)} L${n1(bx + 7)} ${n1(by)} L${n1(bx)} ${n1(by + 13)}Z" fill="${i % 2 ? r.color : '#f2c66d'}" stroke="${L}" stroke-width="1.8" stroke-linejoin="round"/>`; }
    return `<g class="ar-cartel-region" data-region="${r.id}" transform="translate(${n1(x)} ${n1(y)})">
      <path d="M${-w / 2 + 6} ${-h / 2 - 34} Q0 ${-h / 2 - 16} ${w / 2 - 6} ${-h / 2 - 34}" fill="none" stroke="${L}" stroke-width="2"/>${band}
      <path d="M${-w * .36} ${-h / 2 - 34} V${-h / 2} M${w * .36} ${-h / 2 - 34} V${-h / 2}" stroke="${L}" stroke-width="6"/><path d="M${-w * .36} ${-h / 2 - 34} V${-h / 2} M${w * .36} ${-h / 2 - 34} V${-h / 2}" stroke="#c9b48a" stroke-width="2.6"/>
      <rect x="${-w / 2}" y="${-h / 2 + 5}" width="${w}" height="${h}" rx="12" fill="#3a2c22"/>
      <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="12" fill="#8a6a4c" stroke="${L}" stroke-width="3.2"/>
      <rect x="${-w / 2 + 6}" y="${-h / 2 + 6}" width="${w - 12}" height="${h - 12}" rx="8" fill="none" stroke="${r.color}" stroke-width="2.4" opacity=".9"/>
      <g transform="translate(${-w / 2 + 24} 0)">${emblema(r.id).replace('<svg ', '<svg x="-14" y="-14" width="28" height="28" ')}</g><g transform="translate(${w / 2 - 24} 0)">${emblema(r.id).replace('<svg ', '<svg x="-14" y="-14" width="28" height="28" ')}</g>
      <text x="0" y="${n1(-h * .04)}" text-anchor="middle" font-size="${n1(fs)}" fill="${L}" stroke="${L}" stroke-width="4" stroke-linejoin="round" letter-spacing="1">${esc(titulo)}</text><text x="0" y="${n1(-h * .04)}" text-anchor="middle" font-size="${n1(fs)}" fill="#f2c66d" letter-spacing="1">${esc(titulo)}</text>
      <text x="0" y="${n1(h * .3)}" text-anchor="middle" font-size="${n1(h * .19)}" fill="#f3f6ee" font-weight="600">${esc(sub)}</text></g>`;
  }

  /**
   * Todo el dibujo de la franja [a0, a1] (con su margen), en el orden de capas del lab. Devuelve cuatro capas: el cielo
   * (SVG quieto), lo vivo de atrás (HTML), el dibujo (SVG quieto: tronco, camino, niveles) y lo vivo de adelante (HTML).
   */
  function dibujarTramo(g, m, a0, a1) {
    VV = { atras: [], frente: [], a1 };
    try { return dibujarCapas(g, m, a0, a1); } finally { VV = null; }
  }
  function dibujarCapas(g, m, a0, a1) {
    const lo = a0 - MARGEN, hi = a1 + MARGEN, { W } = g, ramas = g.ramasEn(lo, hi);
    const { fondo, parts } = fondoTramo(g, a0, a1);
    const cielo = fondo;
    let s = '';
    // follaje a los costados, detrás del tronco
    for (const r of ramas) {
      const est = estDe(Math.floor(r / 6)), a = g.aS(r), rnd = azar(r * 5 + 2);
      s += copa([[14, -(a + 70), 34 + rnd() * 8], [W - 8, -(a + 140), 30 + rnd() * 10], [30, -(a + 120), 22]], est, { bw: 0, deco: false, tinte: cieloDe(g, Math.floor(r / 6)), k: .55, semilla: r + 1 });
    }
    // el clima va delante del bosque lejano (el cielo se ve solo a los costados del tronco)
    s += vidaFondo(g, a0, a1) + parts + regionCielo(g, a0, a1);
    s += desviosAtras(g, ramas);
    // camino de tablones: la parte de atrás primero (la tapa el tronco)
    const tramo = (r, t0, t1) => { let d = ''; for (let t = t0; t <= t1 + 1e-6; t += Math.PI / 36) { const p = g.punto(r, t); d += (d ? 'L' : 'M') + n1(p.x) + ' ' + Y(p.a); } return d; };
    let atras = '';
    for (const r of ramas) atras += tramo(r, Math.PI / 2, Math.PI * 1.5);
    if (atras) s += `<path d="${atras}" fill="none" stroke="${L}" stroke-width="30" stroke-linejoin="round"/><path d="${atras}" fill="none" stroke="#6b5038" stroke-width="23" stroke-linejoin="round"/>`;
    s += `<g data-cosa="tronco" data-r="0">${tronco(g, lo, hi)}</g>` + regionCorteza(g, lo, hi);
    // ramas cortas que salen a los costados con hojas y flores de ceibo
    for (const r of ramas) {
      const est = estDe(Math.floor(r / 6)), b = g.balcon(r), by = -b.a, rnd = azar(r * 23 + 1), dv = g.desvio(r);
      const d = `M${n1(b.x - 18)} ${n1(by + 10)} Q${n1(b.x + 20)} ${n1(by + 32)} ${n1(b.x + 52)} ${n1(by + 8)}`;
      if (dv <= 0) s += `<path d="${d}" fill="none" stroke="${L}" stroke-width="13" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${MAD.base}" stroke-width="8" stroke-linecap="round"/>`;
      s += cosa('copa', r, copa([[b.x + 34, by - 52, 22 + rnd() * 6], [b.x + 8, by - 66, 16]], est, { semilla: r * 11 + 3 }), null, ' data-i="d"');
      if (dv === -1) continue;
      const iz = g.punto(r, -Math.PI / 2), iy = -iz.a;
      const d2 = `M${n1(iz.x + 6)} ${n1(iy - 40)} q-30 -10 -50 -38`;
      s += `<path d="${d2}" fill="none" stroke="${L}" stroke-width="11" stroke-linecap="round"/><path d="${d2}" fill="none" stroke="${MAD.base}" stroke-width="6" stroke-linecap="round"/>`;
      s += cosa('copa', r, copa([[iz.x - 40, iy - 92, 22 + rnd() * 5], [iz.x - 16, iy - 104, 16]], est, { semilla: r * 19 + 5 }), null, ' data-i="i"');
    }
    s += ramaDerecha(g, ramas) + propsRamas(g, ramas);
    // la parte de adelante del camino, con tablones; lo recorrido (hasta Silabo) se ve dorado
    let adel = '', hecho = '';
    for (const r of ramas) {
      adel += tramo(r, -Math.PI / 2, Math.PI / 2);
      const primero = r * 5 + 1, ultimo = r * 5 + 5;
      if (m.actual > ultimo) hecho += tramo(r, -Math.PI / 2, Math.PI / 2);
      else if (m.actual > primero) hecho += tramo(r, -Math.PI / 2, g.tNodo(m.actual));
    }
    if (adel) {
      s += `<path d="${adel}" fill="none" stroke="${L}" stroke-width="32" stroke-linejoin="round" stroke-linecap="round"/>`;
      s += `<path d="${adel}" fill="none" stroke="#9a7552" stroke-width="25" stroke-linejoin="round" stroke-linecap="round"/>`;
      if (hecho) s += `<path d="${hecho}" fill="none" stroke="#b58e5c" stroke-width="25" stroke-linejoin="round"/>`;
      s += `<path d="${adel}" fill="none" stroke="#6e5238" stroke-width="25" stroke-dasharray="2.5 13"/>`;
      s += `<path d="${adel}" fill="none" stroke="#c8a57a" stroke-width="3" stroke-linecap="round" transform="translate(0 -9)" opacity=".7"/>`;
    }
    // ramas especiales (los capítulos) y carteles de estación, en cada cambio
    for (let e = 0; e < g.nE - 1; e++) {
      const lim = g.limite(e);
      if (lim + 200 < lo || lim - 200 > hi) continue;
      if (m.especiales[e]) {
        const y = -(lim - 112), x0 = g.cxA(lim - 112) - 50, d = `M${n1(x0)} ${n1(y + 8)} C${n1(x0 - 40)} ${n1(y + 4)} ${n1(x0 - 80)} ${n1(y - 6)} 28 ${n1(y - 22)}`;
        s += `<path d="${d}" fill="none" stroke="${L}" stroke-width="22" stroke-linecap="round"/><path d="${d}" fill="none" stroke="${MAD.base}" stroke-width="15" stroke-linecap="round"/>`;
        s += copa([[40, y - 46, 24], [70, y - 38, 16]], estDe(e + 1), { semilla: 4 + e });
      }
      const est = estDe(e + 1), sub = T('niveles {a} a {b}', { a: (e + 1) * 30 + 1, b: (e + 2) * 30 });
      if (g.op.region && (e + 1) % EST_REGION === 0) s += cartelRegion(g, g.cxA(lim), -lim, regDe(e + 1), `${T(est.nombre)} · ${sub}`);
      else s += cartel(g.cxA(lim), -lim, 200, 54, T(est.nombre).toUpperCase(), sub);
    }
    if (a0 < 260) s += suelo(g) + puerta(g.cx, -62, 1);
    s += vidaFrente(g, m, ramas, a0, a1);
    // senda de puntitos entre los niveles de cada rama
    let sHecho = '', sFalta = '';
    for (const r of ramas) for (let i = 0; i < 4; i++) {
      const n = r * 5 + i + 1, A = g.nodo(n), B = g.nodo(n + 1);
      if (!A || !B) continue;
      const d = `M${n1(A.x)} ${Y(A.a)} L${n1(B.x)} ${Y(B.a)}`;
      if (n + 1 <= m.actual) sHecho += d; else sFalta += d;
    }
    if (sFalta) s += `<path d="${sFalta}" stroke="#dfebd6" stroke-opacity=".38" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="0 10" fill="none"/>`;
    if (sHecho) s += `<path d="${sHecho}" stroke="${L}" stroke-width="8" stroke-linecap="round" stroke-dasharray="0 10" fill="none"/><path d="${sHecho}" stroke="#f2c66d" stroke-width="4.5" stroke-linecap="round" stroke-dasharray="0 10" fill="none"/>`;
    for (const r of ramas) for (let i = 0; i < 5; i++) {
      const n = r * 5 + i + 1, p = g.nodo(n);
      if (!p) continue;
      s += nodoSvg(n, p, n < m.actual ? 'hecho' : n === m.actual ? 'actual' : 'futuro', n % 30 === 0, m.estrellas[n], m.recien === n, varDe(m, n));
    }
    s += vidaTapa(g, m, ramas);
    if (a1 > g.H - 460) {
      // la copa de arriba asoma entre la niebla (lo que todavía no se ve)
      const est = estDe(g.estacionDe(g.H)), a = g.H - 150, cx = g.cxA(a);
      s += copa([[cx - 150, -a + 30, 46], [cx - 92, -a - 20, 52], [cx - 20, -a - 46, 58], [cx + 60, -a - 22, 54], [cx + 132, -a + 20, 48]], est, { semilla: 99 + g.N });
      s += nieblaArriba(g);
    }
    return { cielo, atras: VV.atras.join(''), dibujo: s, frente: VV.frente.join('') };
  }

  // ------------------------------------------------------------ los personajes de cada rama y los jefes
  // Por estación, quién espera en el balcón de cada una de sus 5 ramas (la 6.ª es la del jefe)
  const GENTE = [
    ['ulisesF', 'hilda', 'chispa', 'lentaC', 'tomillo'],
    ['tomillo', 'hornero', 'lenta', 'hildaM', 'chispa'],
    ['chispa', 'hornero', 'tomillo', 'ulises', 'lenta'],
    ['ulisesF', 'hilda', 'lentaC', 'hornero', 'tomillo'],
  ];
  const PJ = {
    tomillo: { n: 'Tomillo', svg: () => E().tomillo({ pelo: '#b99a76', bufanda: E().CEIBO }) },
    hornero: { n: 'Don Hornero', svg: () => E().hornero({}) },
    lenta: { n: 'Doña Lenta', svg: () => E().lenta() },
    lentaC: { n: 'Doña Lenta', svg: () => E().lenta({ casita: true }) },
    ulises: { n: 'Ulises', svg: () => E().ulises({}) },
    ulisesF: { n: 'Ulises', svg: () => E().ulises({ farol: true }) },
    hilda: { n: 'Hilda', svg: () => E().hilda({}) },
    hildaM: { n: 'Hilda', svg: () => E().hilda({ medir: true }) },
    chispa: { n: 'Chispa', svg: () => E().chispa({ cuerpo: '#67948f', panza: '#dfebd6', cuerno: '#f2c66d', cresta: '#e8907a', ala: '#92afa1' }) },
  };
  const memo = {};
  const dibujo = (k, f) => memo[k] || (memo[k] = f());
  const pjDe = (r) => GENTE[Math.floor(r / 6) % 4][r % 6];
  const pjSvg = (id) => dibujo('pj-' + id, () => (E() && PJ[id] ? PJ[id].svg() : ''));
  const jefeDe = (r) => (window.WWArbol ? WWArbol.ubicar((Math.floor(r / 6) + 1) * 30).jefe : 'pradera');
  const jefeSvg = (id) => dibujo('jefe-' + id, () => (window.WWCampanas ? WWCampanas.jefeSvg(id) : ''));
  const nombreJefe = (id) => { const c = window.WWCampanas && WWCampanas.CAPITULOS.find((x) => x.id === id); return c ? T(c.jefe) : ''; };
  /** Un Silabo con la paleta de un mago (y la varita según su nivel). */
  function magoSvg(paleta, nivel) {
    const M = window.WWMago, S = window.Silabo;
    if (!S) return '';
    const et = M ? M.etapaPorNivel(nivel || 1) : 0;
    return dibujo(`m-${paleta}-${et}`, () => {
      const P = (M && M.PALETAS[paleta]) || (M && M.PALETAS.turquesa) || {}, e = S.CRECIMIENTO[et] || S.CRECIMIENTO[0];
      return S.mago(Object.assign({}, S.OFICIAL, { etapa: e.etapa, varita: e.varita, anguloVarita: e.angulo || S.OFICIAL.anguloVarita, colores: P.c, estilo: P.estilo, adorno: P.adorno }));
    });
  }
  /** La paleta de un amigo (la base todavía no la manda): una fija por id, entre los trajes comunes. */
  function paletaDe(id) {
    const M = window.WWMago;
    if (!M) return 'turquesa';
    const lista = Object.keys(M.PALETAS).filter((k) => !M.PALETAS[k].especial && M.PALETAS[k].nivel <= 100);
    let h = 0; for (const c of String(id || '')) h = (h * 31 + c.charCodeAt(0)) >>> 0;
    return lista[h % lista.length] || 'turquesa';
  }

  // ------------------------------------------------------------ el mapa
  const ALTO = { sil: 76, amigo: 48, pj: 56, jefe: 66 };
  const VB = 220 / 300;   // proporción del dibujo de Silabo

  /** La opción D del lab: curva suave, vida en la mitad de las ramas, un momento grande por estación. */
  const OPCION = { dobla: true, amp: 24, vida: 'poco', clima: 'poco', region: 'detalle' };
  const Mapa = {
    op: OPCION, montado: false, g: null, m: null, tramos: new Map(), guardados: new Map(), visto: null, timer: null, raf: 0, activoYa: false,

    montar(cont, acciones) {
      if (this.montado) return;
      this.montado = true;
      this.acc = acciones || {};
      this.cont = cont;
      cont.setAttribute('data-no-t', '');
      cont.innerHTML = `<div class="ar-scroll"><div class="ar-mundo"><div class="ar-tramos"></div><div class="ar-figs"></div><div class="ar-toques"></div><div class="fig ar-sil" data-sil="1"><div class="ar-sil-in"></div></div><button class="fig ar-jugar" data-jugar="1"></button></div></div>
        <div class="ar-hud"><button class="ar-atras" aria-label="${esc(T('Volver'))}">‹</button><button class="ar-vidrio ar-pastilla"><b></b><small></small></button><button class="ar-vidrio ar-vidas"><span class="ar-corazones"></span><small></small></button></div>
        <div class="ar-regla" role="presentation"></div><button class="ar-volver oculto"></button>`;
      this.scroll = cont.querySelector('.ar-scroll');
      this.mundo = cont.querySelector('.ar-mundo');
      this.capaTramos = cont.querySelector('.ar-tramos');
      this.capaFigs = cont.querySelector('.ar-figs');
      this.capaToques = cont.querySelector('.ar-toques');
      this.sil = cont.querySelector('.ar-sil');
      this.burbuja = cont.querySelector('.ar-jugar');
      this.regla = cont.querySelector('.ar-regla');
      this.volver = cont.querySelector('.ar-volver');
      this.scroll.addEventListener('scroll', () => {
        this._tScroll = Date.now();
        const pd = this._pd; if (pd && !pd.up) pd.movio = Math.max(pd.movio, Math.abs(this.scroll.scrollTop - pd.top));
        this.pedirCuadro();
      }, { passive: true });
      this.mundo.addEventListener('click', (e) => this.tocar(e));
      // dónde empezó el toque: si el dedo se arrastró (o el mapa se movió), el click que llegue no despierta a nadie
      // (cuánto se alejó el dedo en todo el apretón y cuándo se levantó: un apretón largo con arrastre no es un toque)
      this.mundo.addEventListener('pointerdown', (e) => { this._pd = { x: e.clientX, y: e.clientY, top: this.scroll.scrollTop, t: Date.now(), ts: e.timeStamp, lejos: 0, movio: 0 }; }, { passive: true });
      this.mundo.addEventListener('pointermove', (e) => { const pd = this._pd; if (pd && !pd.up) pd.lejos = Math.max(pd.lejos, Math.hypot(e.clientX - pd.x, e.clientY - pd.y)); }, { passive: true });
      for (const ev of ['pointerup', 'pointercancel']) this.mundo.addEventListener(ev, (e) => { const pd = this._pd; if (pd && !pd.up) { pd.up = Date.now(); pd.ups = e.timeStamp; pd.cancelo = ev === 'pointercancel'; } }, { passive: true });
      this.escucharSilabo();
      cont.querySelector('.ar-atras').addEventListener('click', () => this.acc.atras && this.acc.atras());
      cont.querySelector('.ar-vidas').addEventListener('click', () => this.acc.vidas && this.acc.vidas());
      cont.querySelector('.ar-pastilla').addEventListener('click', () => this.irASilabo(true));
      this.volver.addEventListener('click', () => this.irASilabo(true));
      this.regla.addEventListener('click', (e) => {
        if (!this.g) return;
        const b = this.regla.getBoundingClientRect(), f = 1 - (e.clientY - b.top) / b.height;
        this.irANivel(Math.max(1, Math.min(this.g.N, Math.round(f * this.g.N))), true);
      });
      addEventListener('resize', () => { if (this.m && this.activoYa) { const n = this.nivelEnCentro(); this.armar(); this.irANivel(n, false); } });
    },

    /** Lo que se ve (un nivel más una estación entera arriba, para ver lo que viene) y lo que cambia con el progreso. */
    pintar(datos, opc) {
      if (!this.montado) return;
      const viejo = this.m;
      const hecho = Math.max(0, datos.hecho | 0), actual = hecho + 1;
      const max = Math.max(30, datos.max || Infinity);
      const N = Math.min(Math.ceil(max / 5) * 5, (Math.floor((actual - 1) / 30) + 2) * 30);
      this.m = Object.assign({}, datos, { actual, N, recien: (opc && opc.recien) || 0, amigos: datos.amigos || [], especiales: datos.especiales || [], estrellas: datos.estrellas || {} });
      const cambioN = !viejo || !this.g || viejo.N !== N || this.g.W !== this.ancho();
      const nivelCentro = !cambioN || !viejo ? 0 : this.nivelEnCentro();
      // primero se ubica la cámara y recién después se dibuja: antes se armaban los tramos de donde estaba el scroll
      // (arriba de todo, la primera vez) y enseguida los de Silabo, el doble de trabajo al abrir
      if (cambioN) this.armar(); else this.repintar();
      if (opc && opc.centrar) this.irASilabo(false, true);
      else if (nivelCentro) this.irANivel(nivelCentro, false, true);
      this.pintarHud(); this.pintarRegla(); this.pintarVidas();
      this.alScrollear();
    },

    ancho() { return Math.min(560, this.scroll.clientWidth || this.cont.clientWidth || 375); },

    /** Rehace la geometría (cambió cuántos niveles se ven o el ancho). Los tramos se arman en el próximo alScrollear. */
    armar() {
      this.g = geometria(this.m.N, this.ancho(), this.op);
      this.mundo.style.height = (this.g.H + PIE) + 'px';
      this.mundo.style.width = this.g.W + 'px';
      this.repintar();
    },
    /** Mismo tamaño, otro progreso: se tiran los tramos montados y los guardados (se rearman al mirar). */
    repintar() {
      this.tramos.forEach((el) => el.remove()); this.tramos.clear(); this.guardados.clear();
      this.figsRango = null;
    },

    /** Altura (en px desde el piso) del centro de la pantalla. */
    alturaCentro() { const v = this.vista(); return this.g.H - (v.st + v.vh * .55); },
    /**
     * Dónde está la cámara: { st (scrollTop), vh (alto), cw (ancho) }. alScrollear la lee una vez al empezar y todo lo
     * demás usa esa lectura: leer scrollTop después de montar un tramo obligaba al navegador a acomodar toda la página
     * en el medio (una vez por lectura).
     */
    vista() { const sc = this.scroll; return this._v || { st: sc.scrollTop, vh: sc.clientHeight || 700, cw: sc.clientWidth }; },
    nivelEnCentro() {
      if (!this.g) return 1;
      const a = this.alturaCentro();
      let mejor = 1, d = Infinity;
      const r0 = Math.max(0, Math.floor((a - this.g.BASE) / (this.g.P + this.g.GAP / 6)));
      for (let n = Math.max(1, r0 * 5 - 15); n <= Math.min(this.g.N, r0 * 5 + 20); n++) { const p = this.g.nodo(n); if (p && Math.abs(p.a - a) < d) { d = Math.abs(p.a - a); mejor = n; } }
      return mejor;
    },

    /** Los tramos (k) que tocan la franja de alturas [aBajo, aAlto]. */
    rangoK(aBajo, aAlto) {
      const kTope = Math.floor((this.g.H + 700 + PIE) / TRAMO);
      return [Math.max(0, Math.floor((aBajo + PIE) / TRAMO)), Math.min(kTope, Math.floor((aAlto + PIE) / TRAMO))];
    },
    /**
     * Monta enseguida solo los tramos que se ven (con un margen chico); los de al lado, un poco más arriba y más abajo, se
     * arman cuando el teléfono está libre (requestIdleCallback), así al scrollear ya están. Los que quedan lejos se
     * sacan de la página y se guardan armados (unos pocos), por si se vuelve.
     */
    actualizarTramos() {
      const g = this.g, v = this.vista(), vh = v.vh, top = g.H - v.st, bot = top - vh;
      const [v0, v1] = this.rangoK(bot - 80, top + 80);
      const [q0, q1] = this.rangoK(bot - 1.8 * vh, top + 1.8 * vh);
      for (const [k, el] of this.tramos) if (k < q0 || k > q1) this.guardar(k, el);
      for (let k = v0; k <= v1; k++) this.montarTramo(k);
      this.figurasDeTramos();
      this.pedirVecinos();
      this.gatear();
    },
    montarTramo(k) {
      if (this.tramos.has(k)) return false;
      let el = this.guardados.get(k);
      if (el) this.guardados.delete(k); else el = this.crearTramo(k);
      // en orden de altura (el de abajo primero): un tramo no tapa al de al lado aunque se armen en otro orden
      let antes = null;
      for (const [kk, e] of this.tramos) if (kk > k && (!antes || kk < Number(antes.dataset.k))) antes = e;
      this.capaTramos.insertBefore(el, antes);
      this.tramos.set(k, el);
      return true;
    },
    guardar(k, el) {
      el.remove(); this.tramos.delete(k);
      this.guardados.delete(k); this.guardados.set(k, el);
      while (this.guardados.size > 6) this.guardados.delete(this.guardados.keys().next().value);
    },
    /** Un tramo armado: el cielo, lo vivo de atrás, el dibujo y lo vivo de adelante, en una caja que recorta. */
    crearTramo(k) {
      const g = this.g, a0 = k * TRAMO - PIE, a1 = a0 + TRAMO, c = dibujarTramo(g, this.m, a0, a1);
      const caja = document.createElement('div');
      caja.className = 'ar-tc'; caja.dataset.k = k;
      caja.style.cssText = `top:${g.H - a1}px;width:${g.W}px;height:${TRAMO}px`;
      const sv = (cls, inner) => `<svg class="${cls}" width="${g.W}" height="${TRAMO}" viewBox="0 ${-a1} ${g.W} ${TRAMO}">${inner}</svg>`;
      caja.innerHTML = sv('ar-tramo ar-cielo', c.cielo) + (c.atras ? `<div class="ar-capa">${c.atras}</div>` : '') + sv('ar-tramo ar-dibujo', c.dibujo) + (c.frente ? `<div class="ar-capa">${c.frente}</div>` : '');
      caja._vivos = [...caja.querySelectorAll('.ar-g')].map((el) => ({ el, a: Number(el.dataset.a) || 0, on: false }));
      return caja;
    },
    /** Los vecinos de lo que se ve, de a uno y cuando no hay nada que hacer (nunca en medio de un scroll). */
    pedirVecinos() {
      if (this._idle || !this.g) return;
      const ric = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 2500 }) : (f) => setTimeout(f, 180);
      this._idle = ric(() => {
        this._idle = 0;
        if (!this.g || !this.activoYa) return;
        if (Date.now() - (this._tScroll || 0) < 150) return this.pedirVecinos();   // está scrolleando: después
        const v = this._v = this.vista(), top = this.g.H - v.st, bot = top - v.vh;
        try {
          const [p0, p1] = this.rangoK(bot - v.vh, top + v.vh);
          // primero el de arriba (se sube más de lo que se baja), después el de abajo
          for (let k = p1; k >= p0; k--) if (this.montarTramo(k)) { this.figurasDeTramos(); this.gatear(); return this.pedirVecinos(); }
        } finally { this._v = null; }
      });
    },
    /** Las figuras de encima: las ramas de la franja montada (con margen). */
    figurasDeTramos(forzar) {
      if (!this.tramos.size) return;
      const ks = [...this.tramos.keys()], k0 = Math.min(...ks), k1 = Math.max(...ks), rango = `${k0}-${k1}`;
      if (forzar || rango !== this.figsRango) { this.figsRango = rango; this.pintarFiguras(k0 * TRAMO - PIE - MARGEN, (k1 + 1) * TRAMO - PIE + MARGEN); }
    },
    /**
     * Solo se anima lo que está cerca de la pantalla: cada cosa viva (`ar-g`, con su altura) se prende o se pausa
     * (clase `vivo`; sin ella, animation-play-state: paused). Son cuentas, sin medir nada en la página.
     */
    gatear() {
      const g = this.g; if (!g) return;
      const v = this.vista(), top = g.H - v.st + 160, bot = top - v.vh - 320;
      const ver = (it) => { const on = it.a > bot && it.a < top; if (on !== it.on) { it.on = on; it.el.classList.toggle('vivo', on); } };
      for (const el of this.tramos.values()) for (const it of el._vivos) ver(it);
      if (this.figsVivas) for (const it of this.figsVivas) ver(it);
      if (this.silVivo) for (const it of this.silVivo) ver(it);
    },

    /** Personajes, jefes, capítulos, amigos, Silabo y su burbuja (HTML encima del dibujo; se tocan). */
    pintarFiguras(a0, a1) {
      const g = this.g, m = this.m, H = g.H, pie = 0.947;
      const chip = (x, txt, cls, top, extra) => {
        const w = txt.replace(/<[^>]+>/g, '').length * 6.6 + 22, sh = Math.min(0, g.W - 4 - (x + w / 2)) + Math.max(0, 4 - (x - w / 2));
        return `<span class="chip-n ${cls}" style="top:${top}px;margin-left:${n1(sh)}px" ${extra || ''}>${txt}</span>`;
      };
      const fig = (cls, x, a, alto, ancho, inner, attrs, fr) => `<div class="fig ar-g ${cls}" data-a="${Math.round(a + alto / 2)}" ${attrs || ''} style="left:${n1(x - ancho / 2)}px;top:${n1(H - a - alto * (fr || pie))}px;width:${n1(ancho)}px;height:${n1(alto)}px">${inner}</div>`;
      let h = '';
      for (const r of g.ramasEn(a0, a1)) {
        if (r * 5 + 5 > g.N) continue;
        const f = g.fin(r), hecha = r * 5 + 5 < m.actual, alcanzada = r * 5 + 1 <= m.actual;
        if (r % 6 === 5) {
          const id = jefeDe(r), alto = ALTO.jefe, ancho = id === 'umbria' ? alto * VB : alto * 120 / 90;
          h += fig(`ar-pj ar-jefe${hecha ? ' vencido' : ''}`, f.x, f.a, alto, ancho, `<div class="ar-pj-in">${jefeSvg(id)}</div>${chip(f.x, `${hecha ? '✓' : corona} ${esc(nombreJefe(id))}`, '', -16)}`, `data-jefe="${r}"`, .92);
        } else {
          const id = pjDe(r), est = hecha ? 'hecha' : alcanzada ? 'abierta' : 'lejos';
          h += fig(`ar-pj ${est}`, f.x, f.a, ALTO.pj, ALTO.pj, `<div class="ar-pj-in">${pjSvg(id)}</div><span class="burb">${est === 'hecha' ? '✓' : est === 'lejos' ? '?' : regaloIco}</span>`, `data-pj="${r}"`, .93);
        }
      }
      // capítulos: en el cambio de estación, del lado libre, con candado y lo que llevás
      for (let e = 0; e < g.nE - 1; e++) {
        const x = m.especiales[e], lim = g.limite(e);
        if (!x || lim < a0 - 200 || lim > a1 + 200) continue;
        const top = H - (lim - 112) - 92;
        h += `<button class="ar-esp${x.abierto ? ' abierto' : ''}${x.terminado ? ' hecho' : ''}" data-esp="${esc(x.id)}" style="left:12px;top:${n1(top)}px">${x.abierto ? `<span class="ar-esp-play">▶</span>` : candado}<span><b>${esc(x.n)}</b><small>${esc(x.ante)} · ${x.hechos}/${x.total}${x.est ? ` · <i class="ar-est">${estrellaIco}${x.est}</i>` : ''}</small><span class="barrita"><i style="width:${Math.round(x.hechos / x.total * 100)}%"></i></span></span></button>`;
      }
      // amigos en su nivel (varios en el mismo nivel, uno al lado del otro; al lado de Silabo si están en el tuyo)
      const porNivel = {};
      m.amigos.forEach((a, i) => { if (a.nivel >= 1 && a.nivel <= g.N) (porNivel[a.nivel] = porNivel[a.nivel] || []).push(i); });
      for (const [nv, idxs] of Object.entries(porNivel)) {
        const p = g.nodo(Number(nv));
        if (!p || p.a < a0 || p.a > a1) continue;
        idxs.forEach((i, j) => {
          const a = m.amigos[i], cerca = m.retar && Math.abs(a.nivel - m.actual) <= 4;
          const x = p.x + (Number(nv) === m.actual ? 34 : 0) + (j - (idxs.length - 1) / 2) * 30;
          h += fig('ar-amigo', x, p.a + p.r - 6, ALTO.amigo, ALTO.amigo * VB, `<div class="ar-am-mago">${magoSvg(paletaDe(a.amigo), a.nivelMago || 10)}</div>${chip(x, cerca ? `⚔ ${esc(a.nombre)}` : `${esc(a.nombre)} · ${a.nivel}`, cerca ? 'retar' : '', cerca ? -20 : -14, cerca ? `data-retar="${i}"` : '')}`, `data-amigo="${i}"`);
        });
      }
      this.capaFigs.innerHTML = h;
      this.figsVivas = [...this.capaFigs.querySelectorAll('.ar-g')].map((el) => ({ el, a: Number(el.dataset.a) || 0, on: false }));
      // amigos que van más arriba de lo que se ve: en la niebla (siempre puestos: son pocos botones y no dependen de
      // qué tramos están armados, que ahora se arman de a poco)
      const arriba = m.amigos.map((a, i) => ({ a, i })).filter((x) => x.a.nivel > g.N).sort((x, y) => y.a.nivel - x.a.nivel).slice(0, 4);
      if (arriba.length) {
        this.capaFigs.insertAdjacentHTML('beforeend', `<div class="ar-arriba" style="top:236px">${arriba.map((x) => `<button class="chip-n" data-amigo="${x.i}">${esc(x.a.nombre)} · ${x.a.nivel} ↑</button>`).join('')}</div>`);
      }
      this.ponerSilabo();
    },

    ponerSilabo() {
      const g = this.g, m = this.m, p = g.nodo(m.actual);
      this.sil.classList.toggle('oculto', !p); this.burbuja.classList.toggle('oculto', !p);
      if (!p) return;
      const alto = ALTO.sil, ancho = alto * VB;
      const clave = `${m.paleta}|${m.nivelMago}`;
      if (this.silClave !== clave) { this.silClave = clave; this.sil.querySelector('.ar-sil-in').innerHTML = magoSvg(m.paleta || 'turquesa', m.nivelMago); }
      // en la parte de atrás de la vuelta mira para el otro lado (el camino va hacia la izquierda)
      this.sil.classList.toggle('izq', g.tNodo(m.actual) > 0.5);
      Object.assign(this.sil.style, { left: n1(p.x - ancho / 2) + 'px', top: n1(g.H - (p.a + p.r - 8) - alto * .947) + 'px', width: n1(ancho) + 'px', height: alto + 'px' });
      const va = varDe(m, m.actual);
      this.burbuja.innerHTML = `▶ ${esc(T('Jugar el {n}', { n: m.actual }))}${va ? `<small>${esc(T(NOMBRE_VAR[va]))}</small>` : ''}`;
      this.burbuja.classList.toggle('con-regla', !!va);
      // debajo del nodo; si ahí está el nivel anterior (el camino sube en diagonal), se corre para no taparlo
      // el ancho del botón, estimado por el texto (medirlo obligaba a acomodar toda la página con los tramos recién puestos)
      const txt = T('Jugar el {n}', { n: m.actual }), w = Math.max(txt.length * 8.6 + 44, va ? T(NOMBRE_VAR[va]).length * 6.4 + 34 : 0);
      const top = g.H - p.a + p.r + 12, ant = g.nodo(m.actual - 1);
      let x = p.x;
      if (ant && Math.abs((g.H - ant.a) - (top + 16)) < ant.r + 22 && Math.abs(ant.x - x) < w / 2 + ant.r) {
        x = ant.x < p.x ? ant.x + ant.r + 6 + w / 2 : ant.x - ant.r - 6 - w / 2;
      }
      x = Math.max(w / 2 + 6, Math.min(g.W - w / 2 - 6, x));
      Object.assign(this.burbuja.style, { left: n1(x) + 'px', top: n1(top) + 'px' });
      // Silabo respira y el botón flota solo mientras se ven
      this.silVivo = [this.sil, this.burbuja].map((el) => (el.classList.add('ar-g'), { el, a: p.a, on: el.classList.contains('vivo') }));
      this.gatear();
    },

    // ------------------------------------------------------------ HUD, regla y vidas
    pintarHud() {
      const g = this.g, m = this.m, e = g.estacionDe(this.alturaCentro()), est = estDe(e);
      const b = this.cont.querySelector('.ar-pastilla b'), s = this.cont.querySelector('.ar-pastilla small');
      // la región arriba (si el mapa las muestra) y la estación abajo, con el nivel y las estrellas
      if (this.op.region) {
        const r = regDe(e);
        b.innerHTML = `${emblema(r.id)} ${esc(r.nombreT)}`;
        s.innerHTML = `${icoEstacion(est.id)} ${esc(T(est.nombre))} · ${esc(T('nivel {n}', { n: m.actual }))} · ${estrellaIco}${m.totalEstrellas || 0}`;
      } else {
        b.innerHTML = `${icoEstacion(est.id)} ${esc(T(est.nombre))}`;
        s.innerHTML = `${esc(T('El Gran Ceibo · nivel {n}', { n: m.actual }))} · ${estrellaIco}${m.totalEstrellas || 0}`;
      }
      this.eVista = e;
    },
    pintarVidas() {
      const m = this.m, v = m.vidas || { n: 3, proxima: 0 }, max = 3;
      const cor = this.cont.querySelector('.ar-corazones'), sm = this.cont.querySelector('.ar-vidas small');
      const I = window.WWIconos;
      // el reloj llama cada segundo: se toca la página solo si algo cambió (los corazones casi nunca)
      const poner = (h, txt) => { if (this._corazones !== h) { this._corazones = h; cor.innerHTML = h; } if (sm.textContent !== txt) sm.textContent = txt; };
      if (m.pase) return poner((I ? I.html('corazon') : '') + '<b class="ar-infinito">∞</b>', T('con el Pase'));
      let h = ''; for (let i = 0; i < max; i++) h += I ? I.html(i < v.n ? 'corazon' : 'corazonVacio') : '';
      if (v.n >= max) return poner(h, T('llenas'));
      const seg = Math.max(0, Math.ceil(v.proxima / 1000)), mm = Math.floor(seg / 60), ss = String(seg % 60).padStart(2, '0');
      poner(h, T('+1 en {t}', { t: `${mm}:${ss}` }));
    },
    pintarRegla() {
      const g = this.g, m = this.m, N = g.N;
      let h = '';
      // una franja por estación mientras entren (hasta 24); más arriba, una por región (o por varias regiones juntas),
      // con el color de la región: antes, en el nivel 2000 eran cientos de rayitas (un código de barras)
      const ESTS = Math.ceil(N / 30);
      if (ESTS <= 24) {
        for (let e = 0; e < ESTS; e++) { const a = e * 30 / N, b = Math.min(1, (e + 1) * 30 / N), est = estDe(e); h += `<span class="tramo" style="bottom:${(a * 100).toFixed(2)}%;height:calc(${((b - a) * 100).toFixed(2)}% - 2px);background:${est.regla || est.hoja}"></span>`; }
      } else {
        const porReg = 30 * EST_REGION, regs = Math.ceil(N / porReg), junta = Math.max(1, Math.ceil(regs / 18)), paso = porReg * junta;
        for (let i = 0; i * paso < N; i++) {
          const a = i * paso / N, b = Math.min(1, (i + 1) * paso / N), r = REG[(i * junta) % REG.length];
          h += `<span class="tramo" style="bottom:${(a * 100).toFixed(2)}%;height:calc(${((b - a) * 100).toFixed(2)}% - 2px);background:${r.color}"></span>`;
        }
      }
      h += '<span class="ventana"></span>';
      for (const a of m.amigos) if (a.nivel >= 1) h += `<span class="marca am" style="bottom:${(Math.min(a.nivel, N) / N * 100).toFixed(2)}%"></span>`;
      h += `<span class="marca yo" style="bottom:${(m.actual / N * 100).toFixed(2)}%"></span>`;
      this.regla.innerHTML = h;
      this.reglaVentana();
    },
    reglaVentana() {
      const v = this.regla.querySelector('.ventana'); if (!v) return;
      const g = this.g, vi = this.vista(), aTop = g.H - vi.st - 60, aBot = g.H - vi.st - vi.vh + 90;
      // los niveles que se ven: por altura (aproximada por rama, que es lo que importa en la regla)
      const nivelDe = (a) => { const r = (a - g.BASE) / (g.P + g.GAP / 6); return Math.max(1, Math.min(g.N, Math.round(r * 5 + 3))); };
      const lo = nivelDe(aBot), hi = nivelDe(aTop);
      if (hi < lo) { v.style.display = 'none'; return; }
      v.style.display = ''; v.style.bottom = ((lo - 1) / g.N * 100) + '%'; v.style.height = (Math.max(2, (hi - lo + 1) / g.N * 100)) + '%';
    },

    // ------------------------------------------------------------ cámara
    pedirCuadro() { if (this.raf) return; this.raf = requestAnimationFrame(() => { this.raf = 0; this.alScrollear(); }); },
    alScrollear() {
      if (!this.g) return;
      this._v = null; this._v = this.vista();
      try { this.alScrollear2(); } finally { this._v = null; }
    },
    alScrollear2() {
      this.actualizarTramos();
      const e = this.g.estacionDe(this.alturaCentro());
      if (e !== this.eVista) this.pintarHud();
      this.reglaVentana();
      const p = this.g.nodo(this.m.actual);
      if (p) {
        const v = this.vista(), y = this.g.H - p.a - v.st, vh = v.vh;
        const fuera = y < 90 || y > vh - 150;
        this.volver.classList.toggle('oculto', !fuera);
        if (fuera) {
          const txt = `${y < 90 ? '↑' : '↓'} ${T('Volver a Silabo')}`;
          if (this.volver.textContent !== txt) this.volver.textContent = txt;
          // si abajo a la derecha hay un nivel o un personaje (el jefe de arriba de todo), el botón se corre a la izquierda
          const w = txt.length * 7.4 + 34, izq = this.tapaAlgo(w, false) && !this.tapaAlgo(w, true);
          if (izq !== this._volverIzq) { this._volverIzq = izq; this.volver.classList.toggle('izq', izq); }
        }
      }
    },
    /** ¿El botón "Volver a Silabo" (`w` de ancho, abajo a la derecha o, con `izq`, a la izquierda) taparía un nivel o una figura? Solo cuentas. */
    tapaAlgo(w, izq) {
      const g = this.g, v = this.vista(), vh = v.vh, cw = v.cw || g.W, dx = Math.max(0, (cw - g.W) / 2), st = v.st;
      const y1 = vh - 88, y0 = y1 - 46, x0 = izq ? 28 : cw - 12 - w, x1 = x0 + w;
      const aDe = (y) => g.H - st - y;   // altura de un punto de la pantalla
      const choca = (x, y, r) => x + dx + r > x0 && x + dx - r < x1 && y + r > y0 && y - r < y1;
      for (const r of g.ramasEn(aDe(y1) - 80, aDe(y0) + 80)) {
        for (let i = 1; i <= 5; i++) { const p = g.nodo(r * 5 + i); if (p && choca(p.x, g.H - st - p.a, p.r + 6)) return true; }
        if (r * 5 + 5 <= g.N) { const f = g.fin(r); if (choca(f.x, g.H - st - f.a - 26, 32)) return true; }
      }
      return false;
    },
    /** Lleva la cámara a la altura a. Con `luego`, no dibuja todavía (lo hace quien llama). */
    irA(a, suave, luego) {
      const top = Math.max(0, this.g.H - a - this.scroll.clientHeight * .55);
      if (suave && !QUIETO) this.scroll.scrollTo({ top, behavior: 'smooth' }); else this.scroll.scrollTop = top;
      if (!suave && !luego) this.alScrollear();
    },
    irANivel(n, suave, luego) { const p = this.g && this.g.nodo(n); if (p) this.irA(p.a, suave, luego); },
    irASilabo(suave, luego) { if (this.m) this.irANivel(this.m.actual, suave, luego); },

    /** Silabo camina del nivel `de` al siguiente (el mapa ya está pintado con el progreso nuevo). */
    subir(de) {
      return new Promise((listo) => {
        const g = this.g, m = this.m, p0 = g && g.nodo(de), p1 = g && g.nodo(m.actual);
        if (!p0 || !p1 || QUIETO) { this.irASilabo(false); return listo(); }
        this.irA((p0.a + p1.a) / 2, false);
        const dx = p0.x - p1.x, dy = (p1.a - p0.a);
        const s = this.sil;
        s.style.transition = 'none'; s.style.transform = `translate(${n1(dx)}px,${n1(dy)}px)`;
        void s.offsetWidth;
        s.style.transition = 'transform .8s cubic-bezier(.4,0,.2,1)'; s.style.transform = '';
        const inn = s.querySelector('.ar-sil-in'); inn.classList.remove('salto'); void inn.offsetWidth; inn.classList.add('salto');
        this.burbuja.classList.add('espera');
        this.eventoPaso(de);
        if (this.op.region && regNivel(de).num !== regNivel(de + 1).num) setTimeout(() => this.llegada(de + 1), 700);
        setTimeout(() => { s.style.transition = ''; this.burbuja.classList.remove('espera'); this.irASilabo(true); listo(); }, 850);
      });
    },

    // ------------------------------------------------------------ toques
    tocar(e) {
      const toque = this.fueToque(e), quieto = this.fueToque(e, true);
      this._pd = null;   // cada pointerdown sirve para un solo click
      if (!toque) return;   // fue un arrastre: ni niveles ni cosas
      const t = e.target.closest('[data-retar],[data-n],[data-pj],[data-jefe],[data-esp],[data-amigo],[data-sil],[data-jugar]');
      if (!t && this.m) return quieto ? this.tocarCosa(e) : undefined;
      if (!t || !this.m) return;
      const A = this.acc, d = t.dataset || {};
      if (d.retar != null) return A.retar && A.retar(this.m.amigos[Number(d.retar)]);
      if (d.amigo != null) return A.amigo && A.amigo(this.m.amigos[Number(d.amigo)]);
      if (d.sil && !this.enNodoActual(e)) return quieto ? this.toqueSilabo() : undefined;
      if (d.sil || d.jugar) return A.jugar && A.jugar(this.m.actual);
      if (d.n) return A.nivel && A.nivel(Number(d.n));
      if (d.pj) return A.personaje && A.personaje(Number(d.pj), pjDe(Number(d.pj)));
      if (d.jefe) return A.jefe && A.jefe(Number(d.jefe), jefeDe(Number(d.jefe)));
      if (d.esp) return A.especial && A.especial(d.esp);
    },

    /** El reloj de las vidas corre solo mientras se ve el mapa; fuera de la pantalla, las animaciones se pausan. */
    activo(si) {
      this.activoYa = !!si;
      if (this.cont) this.cont.classList.toggle('ar-pausa', !si);
      // el mapa tapa todo el bosque del fondo: en el teléfono no se dibuja ni se anima mientras se ve (estilo.css)
      document.body.classList.toggle('en-arbol', !!si);
      if (si && this.g) this.pedirVecinos();
      clearInterval(this.timer); this.timer = null;
      if (si && this.acc.reloj) this.timer = setInterval(() => { const v = this.acc.reloj(); if (v && this.m) { this.m.vidas = v; this.pintarVidas(); } }, 1000);
    },

    /** El cartel de llegada a una región nueva ("¡Llegaste a Los Nidos!"), una vez, encima del mapa (no se toca). */
    llegada(n) {
      if (!this.cont) return;
      const r = regNivel(n), viejo = this.cont.querySelector('.ar-llega');
      if (viejo) viejo.remove();
      const d = document.createElement('div');
      d.className = 'ar-llega'; d.dataset.region = r.id;
      d.innerHTML = `<div class="ar-llega-caja" style="--reg:${r.color}">${emblema(r.id, 'ar-llega-ico')}<small>${esc(T('¡Llegaste a…'))}</small><b>${esc(r.nombreT)}</b><span>${esc(T('Región {k} del Gran Ceibo', { k: r.num }))}</span></div>`;
      this.cont.appendChild(d);
      sonar('rango');
      setTimeout(() => d.remove(), QUIETO ? 2400 : 3200);
      return r;
    },
    /** La región de un nivel (para la app y los journeys). */
    region(n) { const r = regNivel(n); return { id: r.id, nombre: r.nombreT, num: r.num, ciclo: r.ciclo }; },

    /** Al pasar un nivel, algo chiquito y una sola vez: sale un pájaro, vuelan hojas o copos, o se abre la nube. */
    eventoPaso(de) {
      const g = this.g, m = this.m, op = this.op || {};
      if (QUIETO || !g || (!op.vida && !op.clima)) return;
      const p0 = g.nodo(de), p1 = g.nodo(m.actual);
      if (!p0 || !p1) return;
      const r1 = Math.floor((m.actual - 1) / 5), est = estDe(Math.floor((de - 1) / 30)), rnd = azar(de * 97 + 3);
      const poner = (x, a, w, h, cls, html) => this.ponerPaso(x, g.H - a, w, h, cls, html);
      if (op.clima && enNube(g, r1)) {
        // la nube se abre: dos mitades que se corren a los costados
        const media = (lado) => `<svg viewBox="-40 -24 80 48" class="v-media ${lado}">${nubePlana([[-14, 4, 15], [12, 7, 13], [0, 12, 12]], { base: '#eef4f3', sh: '#c3d3d6' })}</svg>`;
        poner(p1.x, p1.a + 2, 80, 48, 'v-abre', media('i') + media('d'));
        return;
      }
      if (!op.vida) return;
      const t = est.id === 'invierno' ? 'copos' : est.id === 'otono' ? 'hojas' : rnd() < .6 ? 'pajaro' : 'mariposa';
      let h = '';
      if (t === 'pajaro') h = PAJARO;
      else if (t === 'mariposa') h = MARIPOSA;
      else {
        const col = t === 'copos' ? '#eef4f3' : est.hoja;
        for (let i = 0; i < 6; i++) {
          const ang = -Math.PI * (.1 + .8 * i / 5), d = 26 + rnd() * 14;
          h += `<span class="v-chispa" style="--x:${n1(Math.cos(ang) * d)}px;--y:${n1(Math.sin(ang) * d)}px;animation-delay:${n1(i * .04)}s">${t === 'copos' ? `<svg viewBox="-6 -6 12 12"><circle r="4" fill="${col}" stroke="${L}" stroke-width="1.4"/></svg>` : `<svg viewBox="-7 -7 14 14"><path d="M-5 0 q5 -7 10 0 q-5 7 -10 0Z" fill="${i % 2 ? col : (est.hoja2 || est.hojaLuz)}" stroke="${L}" stroke-width="1.2"/></svg>`}</span>`;
        }
      }
      poner(p0.x - 8, p0.a + 34, 48, 48, 'v-' + t, h);
    },

    /** Un dibujo de paso en el mundo (x, y en px del mundo, centrado), que se va solo. */
    ponerPaso(x, y, w, h, cls, html, ms) {
      const d = document.createElement('div');
      d.className = 'fig v-paso ' + cls;
      Object.assign(d.style, { left: n1(x - w / 2) + 'px', top: n1(y - h / 2) + 'px', width: w + 'px', height: h + 'px' });
      d.innerHTML = html; this.mundo.appendChild(d);
      setTimeout(() => d.remove(), ms || 2600);
      return d;
    },

    // ------------------------------------------------------------ cosas que se tocan (como el bosque del inicio, vida.js)
    /** Silabo: tocarlo lo hace saltar, saludar o dar una vuelta con un globito; dejarlo apretado, el conjuro de mariposas. */
    escucharSilabo() {
      const s = this.sil;
      s.addEventListener('contextmenu', (e) => e.preventDefault());   // iOS/Android: sin menú al dejarlo apretado
      let t = null;
      const soltar = () => { clearTimeout(t); t = null; };
      s.addEventListener('pointerdown', (e) => {
        soltar();
        const x0 = e.clientX, y0 = e.clientY, top0 = this.scroll.scrollTop;
        t = setTimeout(() => {
          t = null;
          const pd = this._pd;
          if (!pd || pd.up || pd.lejos > 10 || pd.movio > 6 || Math.abs(this.scroll.scrollTop - top0) > 6 || Math.hypot(pd.x - x0, pd.y - y0) > 10 || this.enNodoActual({ clientX: x0, clientY: y0 })) return;
          this._conjuro = Date.now();
          const som = s.querySelector('.sombrero'), r = (som || s).getBoundingClientRect(), [x, y] = this.aMundo(r.left + r.width / 2, r.top);
          sonar('conjuro');
          if (window.WWVida) WWVida.mariposas(x, y, this.capaToques);
          this.anotar('conjuro');
        }, 450);
      }, { passive: true });
      s.addEventListener('pointermove', (e) => { const pd = this._pd; if (t && pd && Math.hypot(e.clientX - pd.x, e.clientY - pd.y) > 10) soltar(); }, { passive: true });
      for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) s.addEventListener(ev, soltar, { passive: true });
    },
    /** De la pantalla al mundo (px desde la esquina de arriba del mapa). */
    aMundo(cx, cy) { const r = this.mundo.getBoundingClientRect(); return [cx - r.left, cy - r.top]; },
    rectMundo(el) { const r = el.getBoundingClientRect(), [x, y] = this.aMundo(r.left, r.top); return { x, y, w: r.width, h: r.height, cx: x + r.width / 2, cy: y + r.height / 2 }; },
    /** ¿El toque cae en el nivel actual? (Silabo está parado encima: tocar el nivel tiene que seguir abriéndolo.) */
    enNodoActual(e) {
      const p = this.g && this.m && this.g.nodo(this.m.actual);
      if (!p) return false;
      const [x, y] = this.aMundo(e.clientX, e.clientY);
      return Math.hypot(x - p.x, y - (this.g.H - p.a)) <= p.r + 8;
    },
    /**
     * ¿Fue un toque o un arrastre? Si el dedo se movió, fue un arrastre. Con `quieto`, además, el mapa no tiene que haber
     * scrolleado desde que bajó el dedo (para las cosas y Silabo; los niveles y botones no esperan a que termine el
     * scroll suave de "Volver a Silabo").
     */
    fueToque(e, quieto) {
      const pd = this._pd;
      // teclado, click de programa o un click sin su pointerdown (pasa en algunos navegadores): siempre vale. El pointerdown
      // es viejo si pasaron 2 s desde que se levantó el dedo (no desde que bajó: apretar largo y arrastrar no es un toque)
      if (!pd || e.detail === 0) return true;
      const t0 = pd.up || pd.t, ts0 = pd.up ? pd.ups : pd.ts;
      if (e.timeStamp && ts0 && e.timeStamp - ts0 > 2000 || Date.now() - t0 > 2000) return true;
      if (pd.cancelo || Math.max(pd.lejos || 0, Math.hypot(e.clientX - pd.x, e.clientY - pd.y)) > 12) return false;
      return !quieto || (Math.max(pd.movio || 0, Math.abs(this.scroll.scrollTop - pd.top)) <= 6 && !(this._tScroll > pd.t + 30));
    },
    /** Lo que pasó con el último toque (para los journeys y el lab). */
    anotar(que) { this.ultimoToque = { que, t: Date.now(), movidos: this._movidos || 0 }; this._movidos = 0; (this.toques = this.toques || []).push(que); if (this.toques.length > 40) this.toques.shift(); return que; },
    /** Mueve el dibujo de una cosa (y su copia, si cae entre dos tramos). */
    mover(c, frames, op) {
      const sel = `[data-cosa="${c.dataset.cosa}"][data-r="${c.dataset.r}"]${c.dataset.i ? `[data-i="${c.dataset.i}"]` : ':not([data-i])'}`;
      const out = [];
      for (const el of this.capaTramos.querySelectorAll(sel)) { const inn = el.querySelector('.ar-cosa-in'); if (inn && inn.animate) out.push(inn.animate(frames, op)); }
      this._movidos = (this._movidos || 0) + out.length;
      return out;
    },
    /** Un globito corto (el de vida.js), que no se sale del mapa. */
    globo(x, y, texto) {
      const txt = T(texto), w = txt.length * 7.5 + 22;
      x = Math.max(4, Math.min(this.g.W - w - 4, x));
      if (window.WWVida) return WWVida.burbuja(x, y, esc(txt), '', this.capaToques);
    },
    /** Partículas que caen de (x, y): pétalos, hojas, copos o gotas. */
    caer(x, y, forma, n, op) {
      op = op || {};
      for (let i = 0; i < n; i++) {
        const d = document.createElement('div');
        d.className = 'v ar-cae';
        d.innerHTML = typeof forma === 'function' ? forma(i) : forma;
        const x0 = x + (Math.random() - .5) * (op.ancho || 40), y0 = y + (Math.random() - .5) * 14;
        Object.assign(d.style, { left: n1(x0 - 6) + 'px', top: n1(y0 - 6) + 'px' });
        this.capaToques.appendChild(d);
        const baja = (op.baja || 90) * (.7 + Math.random() * .6), lado = (Math.random() - .5) * (op.lado || 50), giro = op.gira === false ? 0 : (Math.random() - .5) * 400;
        d.animate([
          { transform: 'translate(0,0) rotate(0)', opacity: 0 },
          { transform: `translate(${n1(lado * .3)}px,${n1(baja * .15)}px) rotate(${n1(giro * .2)}deg)`, opacity: 1, offset: .12 },
          { transform: `translate(${n1(-lado * .4)}px,${n1(baja * .55)}px) rotate(${n1(giro * .6)}deg)`, opacity: 1, offset: .6 },
          { transform: `translate(${n1(lado)}px,${n1(baja)}px) rotate(${n1(giro)}deg)`, opacity: 0 },
        ], { duration: (op.ms || 1500) * (.8 + Math.random() * .4), delay: i * (op.cada == null ? 60 : op.cada), easing: 'ease-in', fill: 'both' }).finished.then(() => d.remove(), () => d.remove());
      }
    },
    /** Luciérnagas o humo que suben de (x, y) dando vueltitas. */
    subir2(x, y, forma, n, op) {
      op = op || {};
      for (let i = 0; i < n; i++) {
        const d = document.createElement('div');
        d.className = 'v ar-cae';
        d.innerHTML = forma;
        Object.assign(d.style, { left: n1(x - 6) + 'px', top: n1(y - 6) + 'px' });
        this.capaToques.appendChild(d);
        const sube = (op.sube || 70) * (.7 + Math.random() * .6), lado = (Math.random() - .5) * (op.lado || 70);
        d.animate([
          { transform: 'translate(0,0) scale(.4)', opacity: 0 },
          { transform: `translate(${n1(lado * .5)}px,${n1(-sube * .3)}px) scale(1)`, opacity: 1, offset: .2 },
          { transform: `translate(${n1(-lado * .3)}px,${n1(-sube * .7)}px) scale(${op.crece || 1})`, opacity: 1, offset: .65 },
          { transform: `translate(${n1(lado)}px,${n1(-sube)}px) scale(${op.crece || 1})`, opacity: 0 },
        ], { duration: (op.ms || 2200) * (.8 + Math.random() * .4), delay: i * (op.cada || 140), easing: 'ease-out', fill: 'both' }).finished.then(() => d.remove(), () => d.remove());
      }
    },

    /** Toque en algo del dibujo que no es un nivel ni un botón. Devuelve qué tocó (o null si fue un arrastre). */
    tocarCosa(e) {
      if (!this.g || !this.capaToques) return null;
      const [x, y] = this.aMundo(e.clientX, e.clientY), a = this.g.H - y;
      const c = e.target && e.target.closest && e.target.closest('[data-cosa]');
      const que = (c && this.reaccion(c, x, y, a)) || this.tocarAire(x, y, a);
      return this.anotar(que);
    },
    /** Cada cosa con su reacción: corta, tierna y una a la vez (un segundo toque mientras pasa no la repite). */
    reaccion(c, x, y, a) {
      const tipo = c.dataset.cosa, r = Number(c.dataset.r) || 0, est = estDe(Math.floor(r / 6)), clave = `${tipo}${r}${c.dataset.i || ''}`;
      this._ocupado = this._ocupado || {};
      const ahora = Date.now();
      if (tipo !== 'tronco' && this._ocupado[clave] > ahora) return tipo;   // ya está reaccionando: el toque igual fue a eso
      const libre = (ms) => { this._ocupado[clave] = ahora + ms; };
      const R = this.rectMundo(c.querySelector('.ar-cosa-in') || c);
      if (tipo === 'buho') {
        libre(2600); sonar('ulula');
        const grupos = this.capaTramos.querySelectorAll(`[data-cosa="buho"][data-r="${r}"]`);
        grupos.forEach((el) => el.classList.add('despierto'));
        this.mover(c, [{ transform: 'none' }, { transform: 'translateY(-5px) scale(1.06)' }, { transform: 'none' }], { duration: 420, easing: 'ease-out' });
        this.globo(R.x + R.w - 4, R.y - 16, '¡Uh-uuh!');
        setTimeout(() => grupos.forEach((el) => el.classList.remove('despierto')), 2600);
      } else if (tipo === 'nido') {
        libre(1400);
        if (est.id === 'primavera' || est.id === 'verano') {
          sonar('pio');
          this.mover(c, [{ transform: 'none' }, { transform: 'translateY(-4px) scale(1.04,.96)' }, { transform: 'none' }, { transform: 'translateY(-3px)' }, { transform: 'none' }], { duration: 600 });
          this.subir2(R.cx, R.y + 4, NOTA, 3, { sube: 46, lado: 50, ms: 1400 });
          this.globo(R.x + R.w - 4, R.y - 16, '¡Pío, pío!');
        } else {
          sonar('salto');
          this.mover(c, [{ transform: 'rotate(0)' }, { transform: 'rotate(-6deg)' }, { transform: 'rotate(5deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(0)' }], { duration: 650 });
          this.ponerPaso(R.cx - 6, R.y - 4, 48, 48, 'v-pajaro', PAJARO);   // la mamá sale volando
        }
      } else if (tipo === 'farol') {
        libre(1800); sonar('chispa');
        this.mover(c, [{ transform: 'rotate(0)' }, { transform: 'rotate(16deg)' }, { transform: 'rotate(-11deg)' }, { transform: 'rotate(6deg)' }, { transform: 'rotate(-2deg)' }, { transform: 'rotate(0)' }], { duration: 1500, easing: 'ease-out' });
        this.subir2(R.cx, R.y + R.h - 10, LUCIERNAGA, 4, { sube: 80, lado: 80, ms: 2400 });
      } else if (tipo === 'columpio') {
        libre(1800); sonar('wiii');
        this.mover(c, [{ transform: 'rotate(0)' }, { transform: 'rotate(-26deg)' }, { transform: 'rotate(20deg)' }, { transform: 'rotate(-13deg)' }, { transform: 'rotate(7deg)' }, { transform: 'rotate(0)' }], { duration: 1700, easing: 'ease-in-out' });
      } else if (tipo === 'casita') {
        libre(1800); sonar('plop');
        this.mover(c, [{ transform: 'none' }, { transform: 'scale(1.06,.92)' }, { transform: 'scale(.97,1.05)' }, { transform: 'none' }], { duration: 450, easing: 'ease-out' });
        this.subir2(R.x + R.w * .7, R.y + 6, HUMO, 3, { sube: 50, lado: 26, ms: 1900, crece: 1.8, cada: 220 });
        this.globo(R.x + R.w - 6, R.y - 4, '¡Toc, toc!');
      } else if (tipo === 'copa') {
        libre(600); sonar('hojas');
        this.mover(c, [{ transform: 'rotate(0)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(3deg)' }, { transform: 'rotate(-1.5deg)' }, { transform: 'rotate(0)' }], { duration: 520 });
        const forma = est.nieve ? COPO : est.id === 'primavera' ? (i) => petalo(i % 3 ? CEIBO : '#e8907a') : est.id === 'verano' ? (i) => (i % 3 ? hojita(est.hojaLuz) : petalo(CEIBO)) : (i) => hojita(i % 2 ? est.hoja : est.hoja2);
        this.caer(x, y, forma, 6, { ancho: 46, baja: 100 });
      } else if (tipo === 'nube') {
        libre(2200); sonar('gotas');
        const lado = R.cx < this.g.W / 2 ? -1 : 1;
        this.mover(c, [{ transform: 'translateX(0)' }, { transform: `translateX(${lado * 26}px)`, offset: .35 }, { transform: `translateX(${lado * 26}px)`, offset: .7 }, { transform: 'translateX(0)' }], { duration: 2000, easing: 'ease-in-out' });
        const nieve = c.dataset.t === 'nevada';
        this.caer(Math.max(10, Math.min(this.g.W - 10, x)), Math.min(y + 14, R.y + R.h - 6), nieve ? COPO : GOTA, nieve ? 7 : 9, { ancho: 70, baja: 80, lado: nieve ? 40 : 8, gira: nieve, ms: nieve ? 1700 : 800, cada: 45 });
      } else if (tipo === 'tronco') {
        if (this._ardilla > ahora) return null;   // ya hay una asomada: el toque hace chispitas
        this._ardilla = ahora + 2400;
        this.ardilla(x, a);
      } else return null;
      return tipo;
    },
    /** Una ardilla que se asoma por el borde del tronco, del lado que tocaste, y se vuelve a esconder. */
    ardilla(x, a) {
      const g = this.g, cx = g.cxA(a), lado = x < cx ? -1 : 1, borde = cx + lado * g.hw(a) * (lado > 0 ? 1.02 : 1);
      const caja = document.createElement('div');
      caja.className = 'ar-ardilla' + (lado < 0 ? ' izq' : '');
      // la caja arranca en el borde del tronco y recorta: la ardilla sale de atrás
      Object.assign(caja.style, { left: n1(lado > 0 ? borde - 3 : borde - 47) + 'px', top: n1(g.H - a - 30) + 'px' });
      caja.innerHTML = `<div class="ar-ardilla-in">${ARDILLA}</div>`;
      this.capaToques.appendChild(caja);
      const inn = caja.firstChild, fuera = lado > 0 ? -40 : 40;
      sonar('salto');
      inn.animate([
        { transform: `translateX(${fuera}px)` }, { transform: 'translateX(0)', offset: .18 }, { transform: 'translateX(0) rotate(-6deg)', offset: .4 },
        { transform: 'translateX(0) rotate(3deg)', offset: .6 }, { transform: 'translateX(0)', offset: .8 }, { transform: `translateX(${fuera}px)` },
      ], { duration: 2200, easing: 'ease-in-out', fill: 'both' }).finished.then(() => caja.remove(), () => caja.remove());
    },
    /** Toque en el aire: chispitas de la estación (copitos, pétalos, luciérnagas, hojas) y, de noche, una estrella fugaz. */
    tocarAire(x, y, a) {
      if (!window.WWVida || Date.now() - (this._tAire || 0) < 120) return 'aire';
      this._tAire = Date.now();
      const e = Math.max(0, this.g.estacionDe(a)), est = estDe(e);
      const forma = est.id === 'invierno' ? COPO : est.id === 'primavera' ? (i) => (i % 2 ? petalo(CEIBO) : CHISPA) : est.id === 'verano' ? LUCIERNAGA : (i) => (i % 2 ? hojita(est.hoja) : CHISPA);
      WWVida.chispas(x, y, this.capaToques, forma, 6);
      const gr = plan(this.g, e).grande;
      if (gr && (gr.tipo === 'aurora' || gr.tipo === 'fugaces') && a > this.g.aS(gr.r) - 40 && a < this.g.aS(gr.r + 1) + 60) {
        const d = this.ponerPaso(x, y, 60, 30, 'ar-fugaz', `<svg viewBox="-30 -15 60 30"><path d="M-2 2 l30 -13" stroke="#fff1bf" stroke-width="2.4" stroke-linecap="round" opacity=".55"/><path d="${estrella(-4, 3, 5)}" fill="#fff1bf" stroke="${L}" stroke-width="1.2"/></svg>`, 1300);
        d.animate([{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(-90px,40px)', opacity: 0 }], { duration: 1100, easing: 'ease-in', fill: 'both' });
        sonar('chispa');
        return 'fugaz';
      }
      return 'aire';
    },
    /** Silabo en su nivel: salta, saluda o da una vuelta, con un globito amable (como las cosquillas del inicio). */
    toqueSilabo() {
      if (Date.now() - (this._conjuro || 0) < 1200) return null;   // el click que llega al soltar el conjuro
      if (this._silOcupado > Date.now()) return 'silabo';
      this._silOcupado = Date.now() + 900;
      const inn = this.sil.querySelector('.ar-sil-in'), tipos = ['salto', 'saludo', 'giro'];
      let t = tipos[Math.floor(Math.random() * 3)];
      if (t === this._silUltimo) t = tipos[(tipos.indexOf(t) + 1) % 3];
      this._silUltimo = t;
      if (t === 'salto') { inn.animate([{ transform: 'none' }, { transform: 'translateY(2px) scale(1.08,.9)', offset: .25 }, { transform: 'translateY(-22px) scale(.95,1.08)', offset: .55 }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.3,1.3,.5,1)' }); sonar('boing'); }
      else if (t === 'saludo') {
        const brazo = inn.querySelector('.brazo');
        if (brazo && brazo.animate) brazo.animate([{ transform: 'rotate(0)' }, { transform: 'rotate(-38deg)' }, { transform: 'rotate(-18deg)' }, { transform: 'rotate(-38deg)' }, { transform: 'rotate(0)' }], { duration: 900, easing: 'ease-in-out' });
        sonar('risita');
      } else { inn.animate([{ transform: 'scaleX(1)' }, { transform: 'scaleX(-1)' }, { transform: 'scaleX(1)' }], { duration: 640, easing: 'ease-in-out' }); sonar('wiii'); }
      const R = this.rectMundo(this.sil);
      this.globo(R.x + R.w * .7, R.y - 8, FRASES_SIL[Math.floor(Math.random() * FRASES_SIL.length)]);
      if (this.acc.cosquillas) this.acc.cosquillas();
      return this.anotar('silabo');
    },

    /** Dónde pasan las cosas (para el lab y los journeys). */
    lugares() {
      const g = this.g, out = [];
      if (!g) return out;
      const nombres = { tormenta: 'Tormenta', lluvia: 'Lluvia', aurora: 'Aurora', fugaces: 'Estrellas fugaces', viento: 'Viento', nevada: 'Nevada' };
      for (let e = 0; e < g.nE; e++) {
        const p = plan(g, e);
        if (p.grande && p.grande.r * 5 + 5 <= g.N) out.push({ t: nombres[p.grande.tipo], a: g.aS(p.grande.r) + 120, n: p.grande.r * 5 + 3 });
        if (p.arco >= 0 && p.arco * 5 + 5 <= g.N) out.push({ t: 'Arcoíris', a: g.aS(p.arco) + 40, n: p.arco * 5 + 1 });
        for (const r of p.nubes) if (r * 5 + 5 <= g.N) out.push({ t: 'Nube', a: g.aS(r) + 120, n: r * 5 + 3 });
      }
      for (let r = 0; r < g.R; r++) {
        const v = g.desvio(r);
        if (v) out.push({ t: v > 0 ? 'Rama gruesa' : 'Casita', a: g.aS(r) + (v > 0 ? 130 : 30), n: r * 5 + 3 });
        const pr = prop(g, r);
        if (pr) out.push({ t: { buho: 'Búho', nido: 'Nido', farol: 'Farol', columpio: 'Columpio' }[pr], a: g.aS(r) + 60, n: r * 5 + 1 });
      }
      if (this.op.region) for (let e = EST_REGION - 1; e < g.nE - 1; e += EST_REGION) out.push({ t: 'Región: ' + regDe(e + 1).nombreT, a: g.limite(e), n: (e + 1) * 30 + 1 });
      return out.sort((x, y) => x.a - y.a);
    },

    /** Para los journeys y la consola: dónde está todo. */
    info() {
      if (!this.g) return null;
      return { actual: this.m.actual, N: this.g.N, H: this.g.H, W: this.g.W, tramos: [...this.tramos.keys()], figuras: this.capaFigs.children.length,
        amigos: this.capaFigs.querySelectorAll('.ar-amigo').length, retar: this.capaFigs.querySelectorAll('[data-retar]').length,
        especiales: [...this.capaFigs.querySelectorAll('.ar-esp')].map((b) => b.dataset.esp), scrollTop: this.scroll.scrollTop, nivelCentro: this.nivelEnCentro(),
        region: this.op.region ? regDe(this.g.estacionDe(this.alturaCentro())).id : null, variantes: this.capaTramos.querySelectorAll('.ar-var').length };
    },
    PJ, pjDe, pjSvg, jefeDe, jefeSvg, nombreJefe, magoSvg, paletaDe, icoEstacion, EST, estDe, REG, regDe, emblema,
  };
  const regaloIco = `<svg viewBox="-10 -10 20 20" aria-hidden="true" class="ar-regalo"><rect x="-7" y="-3" width="14" height="10" rx="1.5" fill="#e8907a" stroke="${L}" stroke-width="1.6"/><rect x="-8" y="-6" width="16" height="4" rx="1.2" fill="#f2c66d" stroke="${L}" stroke-width="1.6"/><path d="M0 -6 V7" stroke="${L}" stroke-width="1.6"/><path d="M0 -6 C-4 -11 -8 -7 -3 -6 M0 -6 C4 -11 8 -7 3 -6" fill="none" stroke="${L}" stroke-width="1.5"/></svg>`;

  // dibujos chiquitos de las reacciones (mismo trazo: tono plano y contorno)
  const PAJARO = `<svg viewBox="-20 -20 40 40" class="v-vuela"><g class="v-ala-g"><path d="M-2 -2 Q-14 -18 -18 -4 Z" fill="#92afa1" stroke="${L}" stroke-width="2" stroke-linejoin="round"/></g><ellipse cx="0" cy="2" rx="10" ry="8" fill="#e8907a" stroke="${L}" stroke-width="2.4"/><circle cx="5" cy="-1" r="1.6" fill="${L}"/><path d="M9 1 L15 2 L9 4Z" fill="#f2c66d" stroke="${L}" stroke-width="1.6" stroke-linejoin="round"/></svg>`;
  const MARIPOSA = `<svg viewBox="-20 -20 40 40" class="v-vuela"><g class="v-ala-g"><path d="M0 0 C-14 -16 -18 -2 -10 4 C-16 12 -4 14 0 2 C4 14 16 12 10 4 C18 -2 14 -16 0 0Z" fill="#f2c66d" stroke="${L}" stroke-width="2" stroke-linejoin="round"/></g><path d="M0 -6 V8" stroke="${L}" stroke-width="2.4" stroke-linecap="round"/></svg>`;
  const CHISPA = '<svg viewBox="-5 -5 10 10" width="10" height="10"><path d="M0 -5 Q1 -1 5 0 Q1 1 0 5 Q-1 1 -5 0 Q-1 -1 0 -5Z" fill="#fff1bf"/></svg>';
  const COPO = `<svg viewBox="-6 -6 12 12" width="11" height="11"><circle r="3.8" fill="#eef4f3" stroke="${L}" stroke-width="1.3"/></svg>`;
  const LUCIERNAGA = '<svg viewBox="-7 -7 14 14" width="13" height="13"><circle r="6" fill="#fff1bf" opacity=".28"/><circle r="2.4" fill="#fff1bf"/></svg>';
  const GOTA = `<svg viewBox="-4 -6 8 12" width="7" height="11"><path d="M0 -5 Q3.4 0 3.4 2 A3.4 3.4 0 0 1 -3.4 2 Q-3.4 0 0 -5Z" fill="#c9dbe0" stroke="${L}" stroke-width="1.2"/></svg>`;
  const HUMO = '<svg viewBox="-7 -7 14 14" width="14" height="14"><circle r="5.5" fill="#dfebd6" opacity=".7"/></svg>';
  const NOTA = `<svg viewBox="-6 -8 12 16" width="12" height="16"><path d="M2 -6 V3" stroke="${L}" stroke-width="2.4" stroke-linecap="round"/><path d="M2 -6 Q5 -5 5.5 -2" fill="none" stroke="${L}" stroke-width="2" stroke-linecap="round"/><ellipse cx="-.6" cy="3.6" rx="3.2" ry="2.5" fill="#f2c66d" stroke="${L}" stroke-width="1.6"/></svg>`;
  const petalo = (c) => `<svg viewBox="-6 -6 12 12" width="12" height="12"><ellipse rx="5" ry="2.8" fill="${c}" stroke="${L}" stroke-width="1.1"/></svg>`;
  const hojita = (c) => `<svg viewBox="-7 -7 14 14" width="13" height="13"><path d="M-5 0 q5 -7 10 0 q-5 7 -10 0Z" fill="${c}" stroke="${L}" stroke-width="1.2"/></svg>`;
  const ARDILLA = `<svg viewBox="-4 -26 48 44" width="48" height="44" overflow="visible">
    <path d="M6 14 Q-6 10 -2 -6 Q2 -20 14 -18 Q8 -10 12 -2 Q16 8 6 14Z" fill="#c4743f" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M4 8 Q-1 2 2 -8" fill="none" stroke="#e7aa5c" stroke-width="2.4" stroke-linecap="round"/>
    <ellipse cx="22" cy="6" rx="10" ry="10" fill="#d08a4e" stroke="${L}" stroke-width="2.4"/>
    <ellipse cx="25" cy="9" rx="5" ry="6" fill="#f3dfc0"/>
    <path d="M24 -12 L27 -20 L31 -11Z" fill="#d08a4e" stroke="${L}" stroke-width="2" stroke-linejoin="round"/>
    <circle cx="30" cy="-4" r="9" fill="#d08a4e" stroke="${L}" stroke-width="2.4"/>
    <circle cx="33" cy="-6" r="1.9" fill="${L}"/><circle cx="33.6" cy="-6.6" r=".6" fill="#fff"/>
    <circle cx="38.6" cy="-2.6" r="1.5" fill="${L}"/><circle cx="31" cy="-.4" r="1.7" fill="#e8907a" opacity=".7"/>
    <path d="M27 11 q3 2 6 0" fill="none" stroke="${L}" stroke-width="2" stroke-linecap="round"/>
  </svg>`;
  /** Lo que dice Silabo si lo tocás en el mapa: corto y amable, nunca reta. */
  const FRASES_SIL = ['¡Hola!', '¡Qué alto estamos!', '¡Jiji, cosquillas!', '¡Mirá qué vista!', '¡Vamos subiendo!', '¡Qué lindo día en el árbol!'];
  const sonar = (n) => { if (window.WWAudio && window.WWAudio[n]) window.WWAudio[n](); };

  window.WWMapaArbol = Mapa;
  // el lab (lab/arbol-vida.html) arma varios mapas en la misma página, cada uno con sus opciones
  window.WWMapaVida = {
    OPCION,
    crear(op) { const o = Object.create(Mapa); Object.assign(o, { op: op || {}, montado: false, g: null, m: null, tramos: new Map(), guardados: new Map(), figsVivas: null, silVivo: null, timer: null, raf: 0, activoYa: false, silClave: null }); return o; },
  };
})();
