/**
 * Word Wizard — El Gran Ceibo (beta, docs/ARBOL-DISENO.md): reglas puras del árbol, sin DOM.
 * Se usa en el navegador (window.WWArbol) y en Node (tests/test-arbol-motor.js).
 *
 *   · estructura: rama = 5 niveles, estación = 6 ramas (30 niveles), jefe al cerrar cada estación; las estaciones
 *     van por avance (invierno → primavera → verano → otoño → invierno…), no por calendario.
 *   · vidas: 3 que se recargan (1 cada 30 min). Perder un nivel gasta una; nunca se baja de nivel. El Pase no las gasta.
 *   · anuncios entre niveles (apagados hasta que AdSense apruebe): nunca en los primeros 20 niveles ni con el Pase;
 *     solo al cerrar una rama (cada 5 niveles nuevos) y si pasaron 4 min desde el último.
 *   · objetivo de cada nivel: un porcentaje que sube suave con el nivel (con un serrucho chico dentro de cada estación)
 *     sobre un total de referencia suavizado (la mediana de los puntos posibles de la estación, de data/arbol-ref.js),
 *     acotado al total de la palabra que tocó. Fórmula y simulación en docs/ARBOL-NIVELES.md (tools/simular-arbol.js).
 *   · progreso: perfil.arbol = { nivel, estrellas: {n: 1..3}, primera: {n: pts}, vidas: {n, desde}, anuncio, migrado, deAntes, torreIdioma,
 *     idiomas: { en: {nivel, estrellas, primera, migrado}, pt: {…} } }. Cada idioma tiene su árbol; las vidas, el nivel a
 *     medias, los niveles de hoy y la novedad son del mago (van en la raíz, que es también el árbol en español).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.WWArbol = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const RAMA = 5, ESTACION = 30;
  const ESTACIONES = ['invierno', 'primavera', 'verano', 'otono'];
  const NOMBRES_ESTACION = { invierno: 'Invierno', primavera: 'Primavera', verano: 'Verano', otono: 'Otoño' };
  // los jefes del árbol son los de los capítulos, en rueda (sus reglas viven en app.js)
  const JEFES = ['pradera', 'laguna', 'pueblito', 'robledal', 'cumbres', 'umbria'];
  // Para que miles de niveles no se sientan iguales (docs/ARBOL-LARGO.md): el árbol se sube por regiones, una cada
  // VUELTAS_REGION vueltas al año (240 niveles), y al pasar la última se empieza otra vez con número (Las Raíces II…).
  const VUELTAS_REGION = 2;
  const REGIONES = [
    { id: 'raices', nombre: 'Las Raíces' }, { id: 'tronco', nombre: 'El Tronco' }, { id: 'nidos', nombre: 'Los Nidos' },
    { id: 'musgo', nombre: 'El Musgo Alto' }, { id: 'ramaje', nombre: 'El Ramaje' }, { id: 'flores', nombre: 'Las Flores del Ceibo' },
    { id: 'nubes', nombre: 'Entre Nubes' }, { id: 'copa', nombre: 'La Copa' }, { id: 'estrellas', nombre: 'Las Estrellas' },
  ];
  // Cuando se terminan las palabras del archivo (nivel > largo de WW_ARBOL), el árbol vuelve a usar las mismas bases con
  // una regla distinta en cada vuelta, así nunca se repite igual. Solo es el dato: la regla la aplica el juego.
  //   cinco: solo valen palabras de 5 letras o más · dorada: una letra dorada vale triple · sinVocal: una vocal tapada ·
  //   reloj: el reloj arranca con menos tiempo
  const VARIANTES = ['cinco', 'dorada', 'sinVocal', 'reloj'];

  const CONFIG = {
    vidas: { max: 3, cadaMs: 30 * 60 * 1000 },
    // siempreMs (un anuncio en cualquier nivel si pasó ese tiempo) quedó apagado el 17/12/2026: se mide con el reloj, así que
    // el primer nivel de cada sesión (horas después del último) siempre traía anuncio, justo al abrir el juego. Con eso eran
    // 2,6 anuncios por jugador y día; solo al cerrar rama, 1,8 (docs/ARBOL-DIFICULTAD.md).
    anuncios: { libres: 20, cierreRamaMs: 4 * 60 * 1000, siempreMs: Infinity },
    // objetivo = ref × pct(n) (+ jefe), con pct(n) = base + sube × (1 − e^(−(n−1)/escala)) + serrucho × (lugar en la estación).
    // El ref se acota a [banda[0], banda[1]] × el total de la palabra; el objetivo, a [minimo, techo × total].
    // 17/12/2026 (docs/ARBOL-DIFICULTAD.md, tools/simular-arbol.js --ritmo): antes base 0,095, sube 0,165, escala 90 y
    // mínimo 12 (techo 28 %, el del último piso de la Torre, para siempre): el jugador medio ganaba el 60 % de los intentos
    // del 121 al 300 y el 96 % se trababa 5+ intentos en algún nivel. Ahora el techo es 22,5 % y sube más despacio.
    objetivo: { base: 0.075, sube: 0.13, escala: 120, serrucho: 0.02, jefe: 8, minimo: 10, techo: 0.5, banda: [0.8, 1.3] },
    // 28/12/2026, bienvenida: en español el 31 % de los nuevos perdía el nivel 1 (mínimo 10 pts en 75 s, y el novato encuentra
    // casi solo palabras de 3 letras, que valen 1). Los primeros niveles piden como mucho estos puntos y, perdidos, no gastan
    // vida (sinVida: hasta qué nivel). Después del 5 sigue el mínimo de siempre.
    bienvenida: { topes: [5, 6, 7, 8, 9], sinVida: 3 },
  };

  const entero = (x, d) => { const n = Math.floor(Number(x)); return Number.isFinite(n) ? n : d; };
  const romano = (k) => { let r = ''; for (const [v, l] of [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (k >= v) { r += l; k -= v; } return r; };

  /**
   * Dónde cae un nivel (1, 2, 3…) en el árbol. `largo` (opcional) es la cantidad de palabras del archivo (WW_ARBOL.length):
   * con él, `variante` dice qué regla toca cuando el nivel ya repite una base (null mientras haya palabras nuevas).
   */
  function ubicar(nivel, largo) {
    const n = Math.max(1, entero(nivel, 1));
    const est = Math.floor((n - 1) / ESTACION);                 // 0, 1, 2…: estaciones pasadas
    const estacion = ESTACIONES[est % ESTACIONES.length];
    const vuelta = Math.floor(est / ESTACIONES.length) + 1;
    const nr = Math.floor((vuelta - 1) / VUELTAS_REGION);       // 0, 1, 2…: regiones pasadas
    const reg = REGIONES[nr % REGIONES.length], ciclo = Math.floor(nr / REGIONES.length) + 1;
    const L = entero(largo, 0);
    const repite = L > 0 && n > L ? Math.floor((n - 1) / L) : 0; // 0 = palabra nueva; 1, 2… = cuántas veces ya se usó
    return {
      region: reg.id, nombreRegion: ciclo > 1 ? `${reg.nombre} ${romano(ciclo)}` : reg.nombre,
      numRegion: nr + 1, cicloRegion: ciclo,
      repite, variante: repite ? VARIANTES[(vuelta - 1) % VARIANTES.length] : null,
      nivel: n,
      rama: Math.floor((n - 1) / RAMA) + 1,                     // número de rama en todo el árbol
      enRama: ((n - 1) % RAMA) + 1,                             // 1 a 5
      ramaEnEstacion: Math.floor(((n - 1) % ESTACION) / RAMA) + 1, // 1 a 6
      estacion, nombreEstacion: NOMBRES_ESTACION[estacion],
      numEstacion: est + 1,
      vuelta,                                                   // cuántas veces dio la vuelta al año
      cierreRama: n % RAMA === 0,
      esJefe: n % ESTACION === 0,
      jefe: n % ESTACION === 0 ? JEFES[(n / ESTACION - 1) % JEFES.length] : null,
      primeroDeEstacion: (n - 1) % ESTACION === 0,
    };
  }

  // ------------------------------------------------------------ variantes (cuando el nivel repite una base)
  const VOCALES = ['a', 'e', 'i', 'o', 'u'];
  // reloj: 80 % del tiempo y 85 % del objetivo (el que busca rápido encuentra las fáciles primero: no baja parejo)
  const VAR = { minimo: 6, cincoLargo: 5, relojTiempo: 0.8, relojObjetivo: 0.85, dorada: 3, sinVocalParte: 0.3, sinVocalPuntos: 0.25 };
  const azar = (semilla) => { let s = Math.abs(Math.floor(semilla)) % 2147483647 || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; };
  /** ¿w se arma con las letras de `letras`? */
  function cabe(w, letras) {
    const h = {};
    for (const c of letras) h[c] = (h[c] || 0) + 1;
    for (const c of w) { if (!h[c]) return false; h[c]--; }
    return true;
  }
  /** Lo máximo que se puede sacar (como Diccionario.totalPosible: por familia, la mejor entera y el resto a la mitad), con un multiplicador por palabra. */
  function totalCon(palabras, familia, puntos, mult) {
    const grupos = new Map();
    for (const w of palabras) { const f = familia ? familia(w) : w; if (!grupos.has(f)) grupos.set(f, []); grupos.get(f).push(puntos(w) * (mult ? mult(w) : 1)); }
    let t = 0;
    for (const ps of grupos.values()) { ps.sort((a, b) => b - a); t += ps[0] + ps.slice(1).reduce((s, p) => s + Math.ceil(p / 2), 0); }
    return t;
  }
  /**
   * La regla que se juega en un nivel que repite base (docs/ARBOL-LARGO.md), ya armada para esa palabra: null si el nivel
   * no repite. h = { familia(w), puntos(w) } (los del diccionario del juego). La regla planeada (ubicar().variante) se
   * cambia por otra si con esa palabra no queda juego (menos de VAR.minimo palabras): primero la dorada, después el reloj.
   * Devuelve { id, letra (dorada), vocal (sinVocal), letras (las fichas), nucleo (Set de lo que cuenta), total, factor
   * (cuánto se ajusta el objetivo), tiempo (cuánto se ajusta el reloj) }. Todo con semilla por nivel: igual para todos.
   */
  function variante(nivel, largo, base, nucleo, h) {
    const u = ubicar(nivel, largo);
    if (!u.variante || !base) return null;
    h = h || {};
    const puntos = h.puntos || ((w) => w.length), lista = [...(nucleo || [])];
    const total0 = Math.max(1, totalCon(lista, h.familia, puntos));
    const rnd = azar(u.nivel * 7919 + u.repite * 31 + 3);
    const armar = (id, o) => {
      const nuc = new Set(o.nucleo || lista), total = totalCon([...nuc], h.familia, puntos, o.mult);
      return Object.assign({ id, letra: null, vocal: null, letras: base, nucleo: nuc, total, factor: total / total0, tiempo: 1 }, o, { nucleo: nuc, total });
    };
    const intentos = {
      cinco: () => {
        const nuc = lista.filter((w) => w.length >= VAR.cincoLargo);
        return nuc.length >= VAR.minimo ? armar('cinco', { nucleo: nuc }) : null;
      },
      sinVocal: () => {
        // las vocales de la base, en orden con semilla; vale la primera que deja al menos un 30 % de las palabras y un 25 % de los puntos
        const vs = VOCALES.filter((v) => base.includes(v));
        for (let i = vs.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [vs[i], vs[j]] = [vs[j], vs[i]]; }   // mezcla con semilla (sort con azar cambia entre navegadores)
        for (const v of vs) {
          // se tapan todas las veces que aparece (con replace salía solo la primera y la vocal seguía en las fichas)
          const letras = base.split(v).join(''), nuc = lista.filter((w) => cabe(w, letras));
          if (nuc.length < Math.max(VAR.minimo, lista.length * VAR.sinVocalParte)) continue;
          const x = armar('sinVocal', { vocal: v, letras, nucleo: nuc });
          if (x.factor >= VAR.sinVocalPuntos) return x;   // y que quede al menos un cuarto de los puntos
        }
        return null;
      },
      dorada: () => {
        // la letra que está en una parte de las palabras (ni casi todas ni casi ninguna): cerca del 40 %
        const ls = [...new Set(base)].filter((c) => /[a-zñ]/.test(c));
        if (!ls.length || lista.length < VAR.minimo) return null;
        const parte = (c) => lista.filter((w) => w.includes(c)).length / lista.length;
        const buenas = ls.filter((c) => parte(c) >= 0.2 && parte(c) <= 0.6);
        const letra = buenas.length ? buenas[Math.floor(rnd() * buenas.length)] : ls.slice().sort((a, b) => Math.abs(parte(a) - 0.4) - Math.abs(parte(b) - 0.4))[0];
        return armar('dorada', { letra, mult: (w) => (w.includes(letra) ? VAR.dorada : 1) });
      },
      reloj: () => Object.assign(armar('reloj', {}), { factor: VAR.relojObjetivo, tiempo: VAR.relojTiempo }),
    };
    // si la planeada no tiene juego con esta palabra: la dorada (casi siempre se puede) y, si no, el reloj
    const orden = [u.variante].concat(['dorada', 'cinco', 'sinVocal', 'reloj'].filter((x) => x !== u.variante));
    for (const id of orden) { const v = intentos[id](); if (v) { delete v.mult; return v; } }
    return null;
  }
  /** ¿La palabra vale con la regla? (las de menos de 5 en `cinco`; las que necesitan la vocal tapada en `sinVocal`) */
  function valeVariante(v, w) {
    if (!v) return true;
    if (v.id === 'cinco') return w.length >= VAR.cincoLargo;
    if (v.id === 'sinVocal') return cabe(w, v.letras);
    return true;
  }
  /** Los puntos de una palabra con la regla (la letra dorada triplica la palabra que la usa). */
  function puntosVariante(v, w, pts) { return v && v.id === 'dorada' && v.letra && w.includes(v.letra) ? pts * VAR.dorada : pts; }
  /** El objetivo con la regla: la misma parte del total que se puede sacar con ella (con el mínimo y el techo de siempre). */
  function objetivoVariante(obj, v, cfg) {
    if (!v) return obj;
    cfg = cfg || CONFIG.objetivo;
    // acá manda el techo (nunca más de la mitad de lo que se puede sacar con la regla), después el mínimo
    return Math.min(Math.round(v.total * cfg.techo), Math.max(cfg.minimo, Math.round(obj * v.factor)));
  }

  // ------------------------------------------------------------ vidas
  /** Las vidas a este momento: { n, desde, proxima (ms hasta la próxima, o 0 si están llenas) }. No cambia v. */
  function vidas(v, ahora, cfg) {
    cfg = cfg || CONFIG.vidas;
    const max = cfg.max, cada = cfg.cadaMs;
    // sin dato (null, {} o n vacío) = vidas llenas: Number(null) da 0 y dejaba sin vidas a un perfil sin el campo
    let n = Math.min(max, Math.max(0, v && v.n != null && v.n !== '' ? entero(v.n, max) : max));
    let desde = v && Number.isFinite(Number(v.desde)) ? Number(v.desde) : null;
    if (n >= max) return { n: max, desde: null, proxima: 0 };
    if (desde == null || desde > ahora) desde = ahora;          // sin marca, o el reloj del teléfono se fue para atrás
    const ganadas = Math.floor((ahora - desde) / cada);
    n = Math.min(max, n + ganadas);
    if (n >= max) return { n: max, desde: null, proxima: 0 };
    desde += ganadas * cada;
    return { n, desde, proxima: desde + cada - ahora };
  }

  /** Gasta una vida (perder un nivel). Devuelve el estado nuevo, o null si no había. */
  function gastar(v, ahora, cfg) {
    cfg = cfg || CONFIG.vidas;
    const a = vidas(v, ahora, cfg);
    if (a.n <= 0) return null;
    return { n: a.n - 1, desde: a.n >= cfg.max ? ahora : a.desde };
  }

  /** Suma vidas (video con premio, regalo). No pasa del máximo. */
  function sumar(v, cuantas, ahora, cfg) {
    cfg = cfg || CONFIG.vidas;
    const a = vidas(v, ahora, cfg);
    const n = Math.min(cfg.max, a.n + Math.max(0, entero(cuantas, 1)));
    return n >= cfg.max ? { n: cfg.max, desde: null } : { n, desde: a.desde };
  }

  // ------------------------------------------------------------ anuncios
  /**
   * ¿Toca un anuncio al pasar al nivel `nivel`? o = { nivel, cierreRama, ultimo (ms del último anuncio o null), ahora, pase }.
   * El primer anuncio de todos espera al primer cierre de rama después de los niveles libres.
   */
  function tocaAnuncio(o, cfg) {
    cfg = cfg || CONFIG.anuncios;
    if (!o || o.pase) return false;
    if (entero(o.nivel, 0) <= cfg.libres) return false;
    const desde = o.ultimo == null ? Infinity : o.ahora - Number(o.ultimo);
    if (desde < 0) return false;                                 // reloj para atrás: mejor no molestar
    if (o.cierreRama && desde >= cfg.cierreRamaMs) return true;
    return Number.isFinite(desde) && desde >= cfg.siempreMs;
  }

  // ------------------------------------------------------------ objetivo
  /** Qué parte del total de referencia pide el nivel: de 7,5 % en el 1 a cerca de 22,5 % muy arriba, sin paredes. */
  function pct(nivel, cfg) {
    cfg = cfg || CONFIG.objetivo;
    const n = Math.max(1, entero(nivel, 1));
    const lugar = ((n - 1) % ESTACION) / (ESTACION - 1);       // 0 al empezar la estación, 1 en el jefe
    return cfg.base + cfg.sube * (1 - Math.exp(-(n - 1) / cfg.escala)) + cfg.serrucho * lugar;
  }

  /**
   * El total de referencia de un nivel: la mediana de puntos de su estación (tabla de data/arbol-ref.js), interpolada
   * entre el medio de una estación y el de la siguiente para que no salte. Sin tabla, null.
   */
  function refDe(nivel, tabla) {
    if (!Array.isArray(tabla) || !tabla.length) return null;
    const n = Math.max(1, entero(nivel, 1));
    const x = (n - 1) / ESTACION - 0.5, i = Math.floor(x), f = x - i;
    const v = (j) => Number(tabla[Math.max(0, Math.min(tabla.length - 1, j))]) || 0;
    return v(i) * (1 - f) + v(i + 1) * f;
  }

  /** Puntos que pide el nivel. o = { total (de la palabra que tocó), ref (refDe), jefe }. */
  function objetivo(nivel, o, cfg) {
    cfg = cfg || CONFIG.objetivo;
    const total = Math.max(0, Number(o && o.total) || 0);
    let ref = Number(o && o.ref) || total;
    ref = Math.min(total * cfg.banda[1], Math.max(total * cfg.banda[0], ref));
    let obj = Math.round(ref * pct(nivel, cfg));
    if (o && o.jefe) obj += cfg.jefe;
    obj = Math.max(cfg.minimo, Math.min(Math.round(total * cfg.techo), obj));
    const tope = cfg === CONFIG.objetivo ? CONFIG.bienvenida.topes[Math.max(1, entero(nivel, 1)) - 1] : null;
    return tope ? Math.min(obj, tope) : obj;
  }
  /** Los primeros niveles no gastan vida si se pierden (CONFIG.bienvenida.sinVida). */
  function gastaVida(nivel) { return entero(nivel, 1) > CONFIG.bienvenida.sinVida; }

  // ------------------------------------------------------------ progreso
  function sano(a) {
    a.nivel = Math.max(0, entero(a.nivel, 0));                   // último nivel pasado (0 = no empezó)
    if (!a.estrellas || typeof a.estrellas !== 'object') a.estrellas = {};
    if (!a.primera || typeof a.primera !== 'object') a.primera = {};
    return a;
  }
  /**
   * El avance de un árbol, sano (lo crea si falta). Sin idioma o en español es perfil.arbol, que además guarda lo que es
   * del mago y no del idioma (vidas, enJuego, hoy, anuncio, deAntes); en inglés y portugués, perfil.arbol.idiomas[id]:
   * cada idioma tiene su árbol, con otras palabras.
   */
  function asegurar(p, idioma) {
    if (!p.arbol || typeof p.arbol !== 'object') p.arbol = {};
    const raiz = sano(p.arbol);
    if (!idioma || idioma === 'es') return raiz;
    if (!raiz.idiomas || typeof raiz.idiomas !== 'object') raiz.idiomas = {};
    if (!raiz.idiomas[idioma] || typeof raiz.idiomas[idioma] !== 'object') raiz.idiomas[idioma] = {};
    return sano(raiz.idiomas[idioma]);
  }
  /** Solo para leer (no crea nada): el avance de un idioma, o null. */
  function de(p, idioma) {
    const r = p && p.arbol && typeof p.arbol === 'object' ? p.arbol : null;
    if (!r || !idioma || idioma === 'es') return r;
    return r.idiomas && r.idiomas[idioma] && typeof r.idiomas[idioma] === 'object' ? r.idiomas[idioma] : null;
  }
  /** El nivel más alto en cualquiera de los árboles (los logros son del mago, no del idioma). */
  function nivelMax(p) {
    const r = de(p);
    if (!r) return 0;
    let m = Number(r.nivel) || 0;
    for (const x of Object.values(r.idiomas || {})) m = Math.max(m, Number(x && x.nivel) || 0);
    return m;
  }

  /** En qué árbol quedó la Torre: el guardado o, en perfiles de la beta que migraron antes de guardarlo, el que ya migró. */
  function idiomaTorre(r) {
    if (!r || typeof r !== 'object') return null;
    if (typeof r.torreIdioma === 'string' && r.torreIdioma) return r.torreIdioma;
    if (r.migrado) return 'es';
    const ri = r.idiomas && typeof r.idiomas === 'object' ? r.idiomas : {};
    return Object.keys(ri).find((k) => ri[k] && ri[k].migrado) || null;
  }
  /**
   * El que jugaba la Torre arranca con lo hecho: piso k → nivel k, con sus estrellas y puntos (son otras palabras: los
   * primeros niveles del árbol se eligieron aparte, docs/ARBOL-DISENO.md; lo que pasa es el avance). Solo una vez por árbol.
   * La Torre era una sola y el perfil no guarda en qué idioma se jugó: pasa solo al árbol del idioma activo en la primera
   * migración (raiz.torreIdioma), nunca a los demás (una Torre de 12 pisos en español hacía arrancar el inglés en el 12).
   * Con o.soloConocido (Estado.fusionar, que no sabe el idioma activo) no decide el idioma: si todavía no hay, no migra.
   */
  function migrarTorre(p, idioma, o) {
    const raiz = asegurar(p), a = asegurar(p, idioma), id = !idioma ? 'es' : idioma;
    if (a.migrado) return false;
    if (!raiz.torreIdioma) {
      const ya = idiomaTorre(raiz);
      if (ya) raiz.torreIdioma = ya;
      else if (o && o.soloConocido) return false;
      else raiz.torreIdioma = id;
    }
    const t = p.torre && typeof p.torre === 'object' && raiz.torreIdioma === id ? p.torre : {};
    // el que ya jugaba (para la novedad del Gran Ceibo): partidas, subidas o pisos de la Torre. Se mira una sola vez, en
    // la primera migración: después, las partidas del árbol mismo no lo vuelven "de antes" (pasaba al volver a migrar
    // tras juntarse con un dispositivo de una versión vieja, y un mago nuevo veía "la Torre se convirtió…")
    const torre = p.torre && typeof p.torre === 'object' ? p.torre : {};
    if (!raiz.deAntesVisto) raiz.deAntes = !!(raiz.deAntes || (p.stats && p.stats.partidas > 0) || (p.arcade && p.arcade.partidas > 0) || Object.keys(torre.primera || {}).length);
    raiz.deAntesVisto = true;
    a.migrado = true;
    const pr = t.primera && typeof t.primera === 'object' ? t.primera : {};
    let alto = 0;
    for (const k of Object.keys(pr)) {
      const n = entero(k, 0);
      if (n < 1) continue;
      if (!(n in a.primera)) a.primera[n] = Number(pr[k]) || 0;
      alto = Math.max(alto, n);
    }
    const te = t.estrellas && typeof t.estrellas === 'object' ? t.estrellas : {};
    for (const [k, e] of Object.entries(te)) { if (entero(k, 0) >= 1) a.estrellas[k] = Math.max(a.estrellas[k] || 0, Math.min(3, Math.max(0, entero(e, 0)))); }
    // la altura es la del tramo seguido desde el 1 (los pisos de la Torre se pasan en orden)
    let seguido = 0;
    while (seguido + 1 <= alto && (seguido + 1) in a.primera) seguido++;
    a.nivel = Math.max(a.nivel, seguido);
    return true;
  }

  /** Junta el avance de un árbol (nivel, estrellas y puntos de la primera vez) de b en x, que se modifica. */
  function juntarAvance(x, b) {
    sano(x);
    const y = sano(b && typeof b === 'object' ? JSON.parse(JSON.stringify(b)) : {});
    x.nivel = Math.max(x.nivel, y.nivel);
    for (const [k, e] of Object.entries(y.estrellas)) x.estrellas[k] = Math.max(x.estrellas[k] || 0, Math.min(3, entero(e, 0)));
    for (const [k, v] of Object.entries(y.primera)) if (!(k in x.primera)) x.primera[k] = Number(v) || 0;
    x.migrado = !!(x.migrado && y.migrado);   // si un lado todavía no migró (versión vieja), se vuelve a migrar lo juntado
    return x;
  }
  /** Junta el árbol de dos copias del mismo mago (Estado.fusionar): lo más alto y lo mejor de cada nivel, en cada idioma. */
  function fusionar(a, b) {
    const x = asegurar({ arbol: a && typeof a === 'object' ? JSON.parse(JSON.stringify(a)) : {} });
    const y = b && typeof b === 'object' ? b : {};
    const ti = idiomaTorre(a) || idiomaTorre(y);   // antes de juntar: juntarAvance puede apagar migrado
    juntarAvance(x, y);
    x.deAntes = !!(x.deAntes || y.deAntes);
    x.deAntesVisto = !!(x.deAntesVisto || y.deAntesVisto);
    if (ti) x.torreIdioma = ti; else delete x.torreIdioma;   // en qué árbol quedó la Torre (así no vuelve a entrar en otro)
    const xi = x.idiomas && typeof x.idiomas === 'object' ? x.idiomas : {}, yi = y.idiomas && typeof y.idiomas === 'object' ? y.idiomas : {};
    for (const k of Object.keys(yi)) {
      if (!yi[k] || typeof yi[k] !== 'object') continue;
      if (k in xi) juntarAvance(xi[k], yi[k]);
      else xi[k] = juntarAvance({ migrado: true }, yi[k]);   // solo lo tenía el otro lado: queda como vino
    }
    if (Object.keys(xi).length) x.idiomas = xi;
    // las vidas, el nivel a medias, los niveles de hoy y el último anuncio son de este dispositivo: quedan los de `a`
    return x;
  }
  /**
   * Después de juntar dos copias: los árboles que quedaron sin migrar se marcan, y la Torre vuelve a pasar solo al de su
   * idioma (raiz.torreIdioma). Si todavía no se sabe cuál es, no toca nada: decide la próxima migración del juego.
   */
  function migrarTodos(p) {
    const r = asegurar(p), o = { soloConocido: true };
    let algo = migrarTorre(p, null, o);
    for (const k of Object.keys(r.idiomas || {})) algo = migrarTorre(p, k, o) || algo;
    return algo;
  }

  /** Estrellas juntadas en todo el árbol. */
  function totalEstrellas(a) { return Object.values((a && a.estrellas) || {}).reduce((s, n) => s + (Number(n) || 0), 0); }

  return { RAMA, ESTACION, ESTACIONES, NOMBRES_ESTACION, JEFES, REGIONES, VUELTAS_REGION, VARIANTES, VAR, CONFIG, ubicar, variante, valeVariante, puntosVariante, objetivoVariante, vidas, gastar, gastaVida, sumar, tocaAnuncio, pct, refDe, objetivo, asegurar, de, nivelMax, migrarTorre, migrarTodos, fusionar, totalEstrellas };
});
