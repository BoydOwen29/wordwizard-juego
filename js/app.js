/**
 * Word Wizard — pantallas, partidas y progresión.
 */
(function () {
  'use strict';
  // algún archivo no llegó (index.html lo reintenta una vez y si no avisa): sin esto, la pantalla quedaba en blanco
  if (!window.WWI18n || !window.WW || !window.WWEstado) { if (window.WWFalla) window.WWFalla(); return; }
  try { sessionStorage.removeItem('ww.reintento'); } catch (e) { /* nada */ }
  if (window.WWDiag) WWDiag.etapa('app');
  const T = (es, v) => window.WWI18n.t(es, v), EN = window.WWI18n.idioma === 'en';
  const IDIOMA_DATOS = window.WWI18n.idiomaDatos;
  /**
   * Tamaño de letra (Ajustes): se guarda por dispositivo. Si nunca se eligió y el celular tiene la letra agrandada
   * (Dynamic Type en iPhone, letra base del navegador en Android), arranca en Grande o Muy grande.
   */
  const Letra = {
    LS: 'ww.letra', PASOS: [1, 1.18, 1.36],
    sistema() {
      try {
        const p = document.createElement('span');
        p.style.cssText = 'position:absolute;visibility:hidden;font:-apple-system-body';
        document.documentElement.appendChild(p);
        const ios = p.style.font ? parseFloat(getComputedStyle(p).fontSize) / 17 : 1;   // en iPhone, 17 px es el tamaño normal
        p.remove();
        const raiz = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16 || 1;
        return Math.max(ios || 1, raiz);
      } catch (e) { return 1; }
    },
    factor() {
      let g = null;
      try { g = localStorage.getItem(this.LS); } catch (e) { /* nada */ }
      if (g && this.PASOS.includes(Number(g))) return Number(g);
      const s = this.sistema();
      return s >= 1.3 ? 1.36 : s >= 1.1 ? 1.18 : 1;
    },
    aplicar(k) { document.documentElement.style.setProperty('--letra', String(k || this.factor())); },
    guardar(k) { try { localStorage.setItem(this.LS, String(k)); } catch (e) { /* nada */ } this.aplicar(k); },
  };
  Letra.aplicar();
  window.WWLetra = Letra;

  /**
   * Lo que cambia con el idioma y no es una traducción: ejemplos del tutorial, letras del fondo, texto para compartir.
   * guia / guiaPrimera: la palabra de la partida guiada de la primera vez y la que Silabo marca letra por letra
   * (5 letras y pocas palabras, todas conocidas; elegidas a mano contra cada diccionario el 15/10).
   */
  const LOCAL = {
    es: { base: 'CAMINAR', arma: 'CAMA', ejemplos: ['cama', 'mina', 'rima'], y: 'y', letras: 'ABCDEFGHIJLMNÑOPRSTUV',
      torre: 'Torre Arcana', piso: 'Piso', palabras: 'palabras', jefe: (n) => `${n} jefe${n > 1 ? 's' : ''}`, reto: '¿Me superás?', racha: 'racha',
      guia: 'plato', guiaPrimera: 'palo', mago: 'Mago', nombres: ['Musgo', 'Helecho', 'Ceibo', 'Zorzal', 'Lechuza', 'Bruma', 'Hornero', 'Junco', 'Tomillo', 'Cardo', 'Nogal', 'Benteveo', 'Tero', 'Piñón', 'Aromo', 'Tala'] },
    en: { base: 'PLANETS', arma: 'PLAN', ejemplos: ['plan', 'lane', 'slant'], y: 'and', letras: 'ABCDEFGHIKLMNOPRSTUWY',
      torre: 'Arcane Tower', piso: 'Floor', palabras: 'words', jefe: (n) => `${n} boss${n > 1 ? 'es' : ''}`, reto: 'Can you beat me?', racha: 'streak',
      guia: 'tiger', guiaPrimera: 'tire', mago: 'Wizard', nombres: ['Moss', 'Fern', 'Owl', 'Mist', 'Pine', 'Robin', 'Thyme', 'Wren', 'Oak', 'Reed', 'Cedar', 'Finch', 'Willow', 'Acorn', 'Ivy', 'Lark'] },
    pt: { base: 'PLANETA', arma: 'PENA', ejemplos: ['pena', 'tela', 'planta'], y: 'e', letras: 'ABCDEFGHIJLMNOPRSTUVÇ',
      torre: 'Torre Arcana', piso: 'Andar', palabras: 'palavras', jefe: (n) => `${n} chef${n > 1 ? 'ões' : 'ão'}`, reto: 'Consegue me superar?', racha: 'sequência',
      guia: 'pedra', guiaPrimera: 'pera', mago: 'Mago', nombres: ['Musgo', 'Coruja', 'Névoa', 'Pinho', 'Junco', 'Tomilho', 'Sabiá', 'Cedro', 'Ipê', 'Bruma', 'Hera', 'Lírio', 'Carvalho', 'Orvalho', 'Jasmim', 'Trevo'] },
  }[window.WWI18n.idioma] || {};
  /** Clave del desafío diario en el perfil: cada idioma tiene el suyo (en español, solo la fecha, como siempre). */
  const K = (fecha) => (IDIOMA_DATOS === 'es' ? fecha : `${IDIOMA_DATOS}:${fecha}`);
  /** El desafío empezado, si es de este idioma (uno empezado en otro idioma espera a que se vuelva a ese). */
  // fondo propio de algunas pantallas (el resto, el bosque)
  const FONDOS = { 'p-practica': 'biblioteca', 'p-biblioteca': 'biblioteca', 'p-desafio': 'biblioteca', 'p-rankings': 'cumbre' };
  const FONDOS_BOSQUE = ['p-menu', 'p-mago', 'p-titulo', 'p-stats', 'p-logros', 'p-ayuda', 'p-ajustes', 'p-campanas'];
  const enCursoAca = (p) => (p.enCurso && (p.enCurso.idioma || 'es') === IDIOMA_DATOS ? p.enCurso : null);
  const WW = window.WW, Estado = window.WWEstado, Audio = window.WWAudio, Logros = window.WWLogros, Magos = window.WWMago, Ranking = window.WWRanking;
  const $ = (id) => document.getElementById(id);

  const CONFIG = {
    version: '2.73.1',
    diario: { tiempo: 180 },
    arcade: { tiempo: 75, tiempoJefe: 110, vidas: 3 },
    monedasEstrella: 3,   // v2.55: cada estrella nueva de un piso (Torre y capítulos), dentro del tope diario de la Torre
    practica: { tiempo: 180 },
    precios: { pista: 10, tiempo: 15, ojo: 25, escudo: 12, vela: 60 },
    // poderes en la práctica (lab/practica-archivo.html, opción 2): una pista gratis por práctica; después, primero lo
    // del inventario y si no, la mitad del precio de la tienda redondeada para arriba (pista 5, reloj 8, ojo 13).
    // Con el Pase, todos libres. Lo que revela el ojo en la práctica no da monedas.
    practicaPistasGratis: 1,
    // llaves del archivo (lab/practica-archivo.html, B): 1 por desafío del día (la primera vez que se termina), 1 por
    // video con premio (hasta 2 por día) o 120 monedas; se guardan hasta 5. Con el Pase, todo el archivo abierto.
    // 18/12/2026 (Owen): el archivo es Pase o un video, sin llaves que se ganen. Apagadas hasta que haya anuncios reales
    // (entonces: un video abre un desafío para siempre, con el mismo libro de Estado.abrirConLlave)
    llaves: { activas: false, precio: 120, max: 5, videosDia: 2 },
    fichaPlay: 'https://play.google.com/store/apps/details?id=com.capralabsgames.wordwizard',   // pedir reseña (pedirResena)
    // cuántas veces se puede usar cada poder en un mismo piso de la Torre: ayudan a destrabar, no reemplazan jugar
    limites: { pista: 2, tiempo: 1, ojo: 1, escudo: 1 },
    // archivo de desafíos: los últimos días gratis; el resto, con el Pase de Mago (docs/HOJA-DE-RUTA.md)
    archivoGratis: 0, archivoDias: Infinity,   // v2.58: con el Pase, todo el archivo desde el #1 (antes, 30 días)
    // 27/10/2026: sin días gratis (Owen): gratis es el desafío del día y las prácticas
    // el traje de la temporada que viene con el Pase (Silabo lo luce en la pantalla del Pase): sale de TEMPORADAS[].traje
    get trajeTemporada() { return (WW.temporadaVigente() || {}).traje || 'ceibo'; },
    preciosMP: { mes: 3000, anio: 19900, traje: 1500, apoyo: 2500 },   // pesos; los mismos que en supabase/functions/mp-pagar (Fase 8)
    practicasTester: 10,  // los testers de la prueba cerrada (entran una vez con el link ?tester=bosque)
    // v2.71 (Owen, 18/12/2026, lab/biblioteca.html): la Biblioteca reemplaza a la Práctica y al archivo. Cada desafío viejo
    // se abre con el Pase o con un video (abierto para siempre); la partida libre (elegís el largo) es sin límite con el
    // Pase y, sin él, libreGratisDia por día mientras no haya videos; con videos, libreConVideos gratis y un video = una
    // partida. Repetir un desafío ya jugado no cuenta (ni ranking "Después" ni premios).
    biblioteca: { libreGratisDia: 1, libreConVideos: 0 },
    // monedas que la Torre puede dar por día; las fuertes vienen de volver cada día (diario y misiones)
    topeTorre: 40,
    precioNombre: 300,   // cambiar el nombre (Owen, 16/12): salir del automático y el primer cambio son gratis; después, esto
    velasMax: 2,
    diasVuelta: 4,   // bosque feliz (29): días sin pasar por el inicio para que Silabo diga "gracias por volver"
    comboVentana: 6000,
  };
  window.WW_VERSION = CONFIG.version;   // para los reportes de errores (js/reportes.js)
  /** Precio en monedas para adelantar un traje (las monedas sobraban: ver docs/PROGRESO.md). */
  const PRECIO_TRAJE = (nivel) => nivel * 80;

  const MENSAJES = {
    corta: ['Desde 3 letras ya vale', 'Sumale una letra más', 'Con 3 letras arrancamos'],
    letras: ['Se coló una letra que no está', 'Usá solo las letras de la base', 'Letra de más por ahí'],
    repetida: ['¡Esa ya la tenés!', 'Esa ya está', 'Repetida, pero buen ojo'],
    desconocida: ['No la conozco', 'Mi grimorio no la tiene', 'Esa no la tengo anotada'],
    ok: ['¡Bien!', '¡Esa es!', '¡Muy bien!', '¡Hechizo logrado!', '¡Seguí así!', '¡Zas!'],
    largo: ['¡Qué palabra!', '¡Brillante!', '¡Palabrón!', '¡Poder arcano!'],
    jefeGolpe: ['¡Ay!', '¡Eso dolió!', 'Grr...', '¡Basta!', '¡Mi barba!'],
    toque: { risa: ['¡Jiji, cosquillas!', '¡Ja! Eso hace cosquillas'], giro: ['¡Wiii!', '¡Qué mareo!'], estornudo: ['¡Achís! ✨', 'Perdón, polvo de hada'], sombrerazo: ['¡Mi sombrero!', '¡Epa!'], despierta: ['¡Eh! No dormía, pensaba', '¿Qué? ¿Quién?'] },
    consejo: ['Probá mezclar las letras 🔀', 'Buscá palabras cortas primero', 'Los plurales también valen', 'Probá con verbos: -ar, -er, -ir', 'La grilla de abajo te dice cuántas faltan', 'Tocame si te aburrís'],
    jefeBurla: ['Mi sombra aguanta', 'Ja, ja, ja', '¿Y ahora qué letra?', 'Hmm... casi', '¡Esa no me tocó!'],
  };
  const QUIETO = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const ICONO_MISION = { palabra: 'libro', larga: 'objetivo', completa: 'trofeo', diario: 'calendario', piso: 'arbol', combo: 'llama', practica: 'vela', puntos: 'estrella', seis: 'rayo' };
  // ícono de logro: medallón dibujado (logros-iconos.js); si falta, el emoji de siempre
  const iconoLogro = (l, bloq) => (window.WWLogrosIconos && WWLogrosIconos.SIMBOLOS && WWLogrosIconos.SIMBOLOS[l.id]) ? WWLogrosIconos.html(l.id, bloq) : (bloq ? '🔒' : l.icono);
  // la pieza que se junta en cada temporada (las mismas de escena.js, en chico); TEMPORADAS[].icono elige cuál
  const PIEZAS = {
    ceibo: '<svg class="ic flor-ceibo" viewBox="-12 -16 24 20"><path d="M0 0 Q-4 -7 -1 -13 Q3 -8 0 0Z" fill="#c9485b" stroke="#16262c" stroke-width="1.3"/><path d="M0 0 Q3 -4 5 -9 Q6 -4 0 0Z" fill="#e2737a" stroke="#16262c" stroke-width="1.2"/></svg>',
    jacaranda: '<svg class="ic flor-ceibo" viewBox="-10 -20 20 22"><path d="M0 0 C-6 -4 -7 -12 -5.5 -17 C-2 -20 2 -20 5.5 -17 C7 -12 6 -4 0 0Z" fill="#9d86d8" stroke="#16262c" stroke-width="1.6"/><ellipse cx="0" cy="-16.6" rx="4" ry="1.8" fill="#d6c8f4"/><path d="M0 0 C4 -1 8 -5 9 -9" stroke="#5f8a4f" stroke-width="2" fill="none" stroke-linecap="round"/></svg>',
    luciernaga: '<svg class="ic flor-ceibo" viewBox="-14 -14 28 28"><circle cx="0" cy="4" r="11" fill="#f6e27a" opacity=".3"/><path d="M-2 -8 C-10 -12 -13 -4 -6 -2Z" fill="#dfebd6" stroke="#16262c" stroke-width="1.4"/><path d="M2 -8 C10 -12 13 -4 6 -2Z" fill="#dfebd6" stroke="#16262c" stroke-width="1.4"/><ellipse cx="0" cy="-5" rx="4" ry="5" fill="#3a3138" stroke="#16262c" stroke-width="1.6"/><ellipse cx="0" cy="4" rx="4.6" ry="5.4" fill="#f6e27a" stroke="#16262c" stroke-width="1.6"/><circle cx="-1.4" cy="2.6" r="1.4" fill="#fffbe0"/><path d="M-1.5 -10 L-3.5 -13 M1.5 -10 L3.5 -13" stroke="#16262c" stroke-width="1.3" stroke-linecap="round"/></svg>',
    estrella: '<svg class="ic flor-ceibo" viewBox="-12 -12 24 24"><path d="M0 -10 L2.9 -3.6 L9.5 -3.1 L4.5 1.4 L5.9 8.1 L0 4.6 L-5.9 8.1 L-4.5 1.4 L-9.5 -3.1 L-2.9 -3.6Z" fill="#f2c66d" stroke="#16262c" stroke-width="1.8" stroke-linejoin="round"/><path d="M-1 -5 L-3 -1.5" stroke="#fff1bf" stroke-width="1.6" stroke-linecap="round"/></svg>',
  };
  const temporadaPorId = (id) => WW.TEMPORADAS.find((t) => t.id === id) || null;
  const iconoTemporada = (t) => PIEZAS[(t && t.icono) || 'ceibo'] || PIEZAS.ceibo;
  const iconoMision = (x) => x.temporada ? iconoTemporada(temporadaPorId(x.temporada)) : ICONO_MISION[x.evento] ? WWIconos.html(ICONO_MISION[x.evento]) : x.icono;
  const azar = (arr) => arr[Math.floor(Math.random() * arr.length)];
  const WW_LUGARES = {
    lista: [
      { id: 'cueva', nombre: 'Cueva de cristales', corto: 'Cueva', icono: '💎', desde: 1, rango: '1 a 5' },
      { id: 'biblioteca', nombre: 'Biblioteca encantada', corto: 'Biblioteca', icono: '📚', desde: 6, rango: '6 a 10' },
      { id: 'cumbre', nombre: 'Cumbre nevada', corto: 'Cumbre', icono: '🏔️', desde: 11, rango: '11 a 15' },
      { id: 'cielo', nombre: 'Cielo sobre las nubes', corto: 'Cielo', icono: '☁️', desde: 16, rango: '16 en adelante' },
    ],
    dePiso(p) { let l = this.lista[0]; for (const x of this.lista) if (p >= x.desde) l = x; return l; },
  };

  const App = {
    dic: null, pool: [], hoy: WW.claveDia(), partida: null, pantalla: 'p-titulo', magos: {}, resultadoActual: null,
    instalarEvento: null,

    // ============================================================ arranque
    /** Chip de idioma en el título: muestra la bandera del idioma actual y al tocarlo abre los disponibles. */
    chipIdioma() {
      const I = window.WWI18n, caja = $('idioma-chip-caja');
      if (!caja || !I || I.disponibles.length < 2) return;
      const AR = '<svg viewBox="0 0 30 21"><rect width="30" height="21" fill="#75aadb"/><rect y="7" width="30" height="7" fill="#fff"/><circle cx="15" cy="10.5" r="2.4" fill="#f2c66d" stroke="#c49a42" stroke-width=".6"/></svg>';
      const US = '<svg viewBox="0 0 30 21"><rect width="30" height="21" fill="#fff"/>' + Array.from({ length: 7 }, (_, i) => `<rect y="${i * 3}" width="30" height="1.6" fill="#c9485b"/>`).join('') + '<rect width="13" height="11" fill="#34507a"/><g fill="#fff">' + Array.from({ length: 6 }, (_, i) => `<circle cx="${2.5 + (i % 3) * 4}" cy="${3 + Math.floor(i / 3) * 4.5}" r=".9"/>`).join('') + '</g></svg>';
      const BR = '<svg viewBox="0 0 30 21"><rect width="30" height="21" fill="#3f8f4f"/><path d="M15 3 L27 10.5 L15 18 L3 10.5Z" fill="#f2c66d"/><circle cx="15" cy="10.5" r="4.2" fill="#34507a"/><path d="M11 10 Q15 8.6 19 10.6" stroke="#fff" stroke-width=".9" fill="none"/></svg>';
      const IDI = { es: [AR, 'Español'], en: [US, 'English'], pt: [BR, 'Português'] };
      const band = (k) => `<span class="bandera">${IDI[k][0]}</span>`;
      const chip = $('idioma-chip'), menu = $('idioma-menu');
      // v2.46: también en Mi mago, con el texto en los dos idiomas (un jugador se pasó a inglés y no encontraba cómo volver)
      const med = $('btn-idioma');
      if (med) {
        $('btn-idioma-bandera').innerHTML = band(I.idioma);
        med.lastElementChild.textContent = I.idioma === 'en' ? 'Language · Idioma' : 'Idioma';
        med.classList.remove('oculto');
        med.addEventListener('click', () => {
          Audio.click();
          this.modal('<h3 data-no-t>IDIOMA · LANGUAGE</h3>', I.disponibles.filter((k) => IDI[k]).map((k) => ({
            texto: IDI[k][1], clase: k === I.idioma ? 'btn-primario' : 'btn-secundario',
            accion: () => { if (k !== I.idioma) { if (Estado.perfil) Estado.guardar(); I.cambiar(k); } },
          })), { cerrar: true });
          const f = document.querySelector('#modal-caja .fila:last-child');
          if (f) { f.classList.add('fila-idiomas'); f.setAttribute('data-no-t', ''); }
        });
      }
      chip.innerHTML = `${band(I.idioma)} ${I.idioma.toUpperCase()} ▾`;
      menu.innerHTML = I.disponibles.filter((k) => IDI[k]).map((k) => `<button data-k="${k}" class="${k === I.idioma ? 'on' : ''}">${band(k)} ${IDI[k][1]}</button>`).join('');
      caja.classList.remove('oculto');
      chip.addEventListener('click', (e) => { e.stopPropagation(); Audio.click(); menu.classList.toggle('oculto'); });
      menu.addEventListener('click', (e) => {
        const b = e.target.closest('button'); if (!b) return;
        Audio.click(); menu.classList.add('oculto');
        if (b.dataset.k !== I.idioma) { if (Estado.perfil) Estado.guardar(); I.cambiar(b.dataset.k); }
      });
      document.addEventListener('click', () => menu.classList.add('oculto'));
    },

    init() {
      // testers de la prueba cerrada: el link ?tester=bosque deja marcado este dispositivo (más prácticas por día)
      try {
        if (new URLSearchParams(location.search).get('tester') === 'bosque') {
          localStorage.setItem('ww.tester', '1'); history.replaceState(null, '', location.pathname);
          setTimeout(() => this.toast(T('🧪 Modo tester: {n} partidas libres por día. ¡Gracias por probar!', { n: CONFIG.practicasTester })), 2500);
        }
      } catch (e) { /* sin almacenamiento */ }
      WWIconos.pintar();
      this.magos.titulo = new Magos.Mago($('mago-titulo'));
      this.magos.resultado = new Magos.Mago($('mago-resultado'));
      this.magos.mapa = new Magos.Mago(document.createElement('div'));
      this.magos.mapa.cont.classList.add('mago-mapa');
      this.magos.mapaJefe = new Magos.Mago(document.createElement('div'), { paleta: 'sombra' });
      this.magos.menu = new Magos.Mago($('mago-menu'));
      this.magos.juego = new Magos.Mago($('mago-juego'));
      this.magos.jefe = new Magos.Mago($('mago-jefe'), { paleta: 'sombra' });
      this.magos.menu.visible = this.magos.juego.visible = this.magos.jefe.visible = false;
      this.temporada = WW.temporadaDe(new Date());
      if (window.WWEscena && this.temporada) WWEscena.temporada = this.temporada.escena;
      if (this.temporada && this.temporada.color) { const r = document.documentElement.style; r.setProperty('--temp', this.temporada.color); r.setProperty('--temp-osc', this.temporada.oscuro || this.temporada.color); }
      // lo de la temporada en Silabo (la bufanda de las Fiestas) y en la interfaz (body.temporada-fiestas: el acebo del botón)
      if (this.temporada && this.temporada.mago) for (const k of ['titulo', 'menu', 'juego', 'resultado']) this.magos[k].setTemporada(this.temporada.mago);
      if (this.temporada) document.body.classList.add('temporada-' + this.temporada.id);
      if (window.WWEscena) { WWEscena.montar($('esc-atras'), $('esc-frente'), 'bosque'); WWEscena.intro(() => setTimeout(() => this.magos.titulo.animar('happy', 900), 2300)); }
      if (window.WWVida) { WWVida.montar($('vida'), $('fondo')); this.pintarVida(); }   // la primera pantalla no pasa por mostrar(): sin esto la araña y la luna arrancaban dormidas
      this.vidaTitulo();
      setTimeout(() => $('p-titulo').classList.remove('con-intro'), 5000);
      this.silaboVivo();
      $('version').textContent = 'v' + CONFIG.version;
      this.destellos();
      this.eventos();
      this.pwa();
      this.avisoEnApp();
      this.instalarPorLink();
      setTimeout(() => this.revisarPagoMP(), 2000);
      document.addEventListener('visibilitychange', () => { if (!document.hidden) this.pagoPendienteMP(); });
      this.avisoModoComputadora();
      this.medirBarraApp(); this.medirModoOscuro();
      document.addEventListener('visibilitychange', () => { if (!document.hidden && this.pantalla === 'p-juego') this.pantallaPrendida(true); });
      // que el navegador no borre el progreso cuando le falta lugar (Chrome lo da solo; Firefox preguntaría, ahí no se pide)
      try { if (navigator.storage && navigator.storage.persist && !/firefox/i.test(navigator.userAgent)) navigator.storage.persisted().then((p) => { if (!p) navigator.storage.persist().catch(() => {}); }).catch(() => {}); } catch (e) { /* nada */ }
      this.juice();
      this.compras();
      this.cuenta();
      this.atras();
      this.otraPestana();
      this.chipIdioma();
      // uso anónimo (game/js/metricas.js): una apertura por día, también si vuelve del segundo plano otro día
      const abrir = () => { const d = WW.claveDia(); if (d !== this._abierto && window.WWMetricas) { this._abierto = d; WWMetricas.marcar(d, CONFIG.version, null); } };
      abrir(); document.addEventListener('visibilitychange', () => { if (!document.hidden) abrir(); });
      // eventos con hora (v2.62): cada vez que se abre (o vuelve después de 30 min afuera); si entró tocando el recordatorio;
      // y la partida que queda en segundo plano sin terminar (una vez por partida)
      let afuera = 0;
      // v2.63: llegó con el link de un amigo (?amigo=código): se guarda y se usa apenas se pueda (usarAmigoPendiente)
      try {
        const q = new URLSearchParams(location.search), am = q.get('amigo');
        if (am != null) {
          if (window.WWAmigos) WWAmigos.guardarPendiente(am);
          q.delete('amigo'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
          // v2.63.2: en el iPhone el link abre Safari y no el juego del inicio (Apple no deja otra cosa). Si Safari no tiene mago,
          // se pregunta si ya lo tiene instalado y se le copia el código para pegarlo allá (lab/amigo-iphone.html, A)
          const cod = window.WWAmigos && WWAmigos.normalizar(am);
          if (cod && this.esIOS && !this.instalada && !Object.keys(Estado.todos()).length) setTimeout(() => this.amigoEnSafari(cod), 1500);
        }
        // llegó con el link de un grupo (?grupo=código): como el de amigo, se guarda y se usa apenas haya mago (usarGrupoPendiente)
        const gr = q.get('grupo'), SG = window.WWArbolSocial && WWArbolSocial.grupos;
        if (gr != null) {
          if (SG) SG.guardarPendiente(gr);
          q.delete('grupo'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
          const cg = SG && SG.normalizar(gr);
          if (cg && this.esIOS && !this.instalada && !Object.keys(Estado.todos()).length) setTimeout(() => this.grupoEnSafari(cg), 1500);
        }
        // rama retos: llegó con el link de un reto (?reto=código): se guarda y se abre apenas haya mago (usarRetoPendiente)
        const rt = q.get('reto');
        if (rt != null) {
          if (window.WWRetos) WWRetos.guardarPendiente(rt);
          q.delete('reto'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash);
        }
      } catch (e) { /* nada */ }
      setTimeout(() => { this.arrancarAmigos(); }, 3500);
      const aviso = /[?&]aviso=1/.test(location.search);
      this.evento('abrio', aviso ? { dato: 'aviso' } : null);
      if (aviso) { this.evento('aviso_toco'); try { history.replaceState(null, '', location.pathname); } catch (e) { /* nada */ } }
      document.addEventListener('visibilitychange', () => {
        const pa = this.partida;
        if (document.hidden) {
          afuera = Date.now();
          if (pa && !pa.terminada && !pa.ocultoAvisado && this.pantalla === 'p-juego') { pa.ocultoAvisado = true; this.evento('oculto', this.datosPartida(pa)); }
        } else if (afuera && Date.now() - afuera > 30 * 60 * 1000) this.evento('abrio');
      });
      if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (e) => { if (e.data && e.data.tipo === 'aviso') this.evento('aviso_toco'); });
      // cargar diccionario sin congelar la pantalla de título
      setTimeout(() => {
        try {
          this.dic = new WW.Diccionario(window.WW_DICT || '', { idioma: window.WWI18n.idiomaDatos, comunes: window.WW_COMUNES, sinPlural: window.WW_SINPLURAL, lemas: window.WW_LEMAS });
          // nombres y apodos (Lola, Fede, Raúl): se muestran con mayúscula y tilde en la lista de palabras
          this.nombresVer = new Map(IDIOMA_DATOS === 'es' ? (window.WW_NOMBRES || '').split('\n').filter(Boolean).map((n) => [WW.normalizar(n), n]) : []);
          this.pool = window.WW_DESAFIOS || [];
        } catch (e) { this.dic = new WW.Diccionario(''); this.pool = []; }
        if (!this.dic.tamano || !this.pool.length) {
          $('titulo-cargando').textContent = 'No se pudo cargar el diccionario. Recargá la página.';
          $('titulo-cargando').classList.remove('parpadea');
          return;
        }
        $('titulo-cargando').classList.add('oculto');
        this.renderPerfiles();
        $('titulo-perfiles').classList.remove('oculto');
        // con un reto por link se saltea el título: el que no tiene mago lo tiene al toque (con nombre del bosque)
        if (this.entrarPorReto()) return;
        this.cuentaAlAbrir();
        if (window.WWDiag) WWDiag.etapa('titulo');
      }, 60);
    },

    pwa() {
      // Cada sistema se instala distinto: Chrome/Android/Edge avisan (beforeinstallprompt); iPhone no avisa (se explican
      // los pasos); dentro de Instagram, Facebook, TikTok… no se puede (hay que abrirlo en el navegador).
      const ua = navigator.userAgent;
      this.esIOS = /iphone|ipad|ipod/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      this.esAndroid = /android/i.test(ua);
      const app = ua.match(/Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|LinkedInApp|Snapchat|Line\/|Twitter|MicroMessenger/i);
      this.enApp = app ? ({ fban: 'Facebook', fbav: 'Facebook', fb_iab: 'Facebook', musical_ly: 'TikTok', linkedinapp: 'LinkedIn', 'line/': 'LINE', micromessenger: 'WeChat' }[app[0].toLowerCase()] || app[0]) : null;
      this.instalada = !!(navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches));
      window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); this.instalarEvento = e; this.pintarInstalar(); });
      window.addEventListener('appinstalled', () => {
        this.instalarEvento = null; this.instalada = true; this.pintarInstalar();
        this.toast('📲 ¡Word Wizard instalado!');
      });
      this.pintarInstalar();
      if ('serviceWorker' in navigator && /^https?:/.test(location.protocol)) {
        navigator.serviceWorker.register('sw.js?datos=' + encodeURIComponent(WWI18n.datos)).then((reg) => {
          reg.addEventListener('updatefound', () => {
            const nuevo = reg.installing;
            if (!nuevo) return;
            nuevo.addEventListener('statechange', () => {
              if (nuevo.state === 'installed' && navigator.serviceWorker.controller) this.versionNueva();
            });
          });
          // el iPhone casi nunca relanza la app instalada (la "despierta"): se busca versión nueva al volver y cada 30 minutos
          const buscar = () => { reg.update().catch(() => {}); };
          document.addEventListener('visibilitychange', () => { if (!document.hidden) buscar(); });
          setInterval(buscar, 30 * 60 * 1000);
        }).catch(() => {});
      }
    },

    /**
     * Comentarios: una carita, el texto y "Enviar" (llega a la base: node tools/reportes.js).
     * WhatsApp queda como segunda opción, para quien prefiera hablar directo.
     */
    comentario() {
      const caras = [['😍', 'Me encanta'], ['🙂', 'Me gusta'], ['😐', 'Más o menos'], ['🙁', 'No me gusta']];
      this.modal(`<h3>¿QUÉ TE PARECIÓ?</h3><p>Contame lo que quieras: qué te gustó, qué no se entendió, si algo se rompió. Lo leo todo.</p>
        <div class="fb-caras" id="fb-caras">${caras.map(([c, t]) => `<button class="fb-cara" data-c="${c}" title="${t}" aria-label="${t}">${c}</button>`).join('')}</div>
        <textarea class="modal-input" id="fb-texto" rows="5" style="border-radius:14px;resize:vertical;min-height:110px" placeholder="Escribí acá..."></textarea>
        <div class="fila" style="margin-top:12px"><button class="btn btn-primario" id="fb-enviar">Enviar</button></div>
        <p class="fb-otra"><a id="fb-wa" href="https://wa.me/" target="_blank" rel="noopener">o mandalo por WhatsApp</a></p>`, [
        { texto: 'Cerrar', clase: 'btn-secundario' },
      ]);
      let cara = '';
      $('fb-caras').addEventListener('click', (e) => {
        const b = e.target.closest('.fb-cara'); if (!b) return;
        cara = cara === b.dataset.c ? '' : b.dataset.c; Audio.click();
        $('fb-caras').querySelectorAll('.fb-cara').forEach((x) => x.classList.toggle('on', x.dataset.c === cara));
      });
      const ta = $('fb-texto'), wa = $('fb-wa');
      const actualizar = () => { const m = this.mensajeComentario(); wa.href = 'https://wa.me/?text=' + encodeURIComponent(m || ''); };
      ta.addEventListener('input', actualizar); actualizar();
      wa.addEventListener('click', (e) => { if (!this.mensajeComentario()) { e.preventDefault(); this.toast('Escribí algo primero'); } else this.toast('¡Gracias! 🙌'); });
      $('fb-enviar').addEventListener('click', async () => {
        const t = (ta.value || '').trim();
        if (!t && !cara) { this.toast('Escribí algo o elegí una carita'); return; }
        const b = $('fb-enviar'); b.disabled = true; b.textContent = 'Enviando…';
        const p = Estado.perfil, reg = (p && p.registro) || {}, dias = Object.keys(reg);
        const ok = window.WWReportes ? await WWReportes.comentario((cara ? cara + ' ' : '') + (t || '(sin texto)'), {
          cara, nivel: p && p.nivel, partidas: p && p.stats.partidas, mejorPiso: p && p.arcade.mejorPiso, racha: p && Estado.rachaVigente(this.hoy),
          diasJugados: dias.length, minPorDia: dias.length ? Math.round(dias.reduce((s, k) => s + reg[k].seg, 0) / dias.length / 60) : 0,
          desde: p && p.creado.slice(0, 10), pantalla: this.pantalla,
        }) : false;
        Audio.mision();
        $('modal').classList.add('oculto');
        this.toast(ok ? '¡Gracias! Ya me llegó 🙌' : 'Quedó guardado: se manda cuando haya conexión 🙌', 'logro');
      });
      setTimeout(() => ta.focus(), 150);
    },
    mensajeComentario() {
      const ta = $('fb-texto'); const t = (ta && ta.value || '').trim();
      if (!t) return '';
      const p = Estado.perfil;
      const ctx = [
        'Word Wizard v' + CONFIG.version,
        p ? `${p.nombre}, nivel ${p.nivel}, ${p.stats.partidas} partidas` : '',
        window.innerWidth + 'x' + window.innerHeight,
        /Android/i.test(navigator.userAgent) ? 'Android' : /iPhone|iPad/i.test(navigator.userAgent) ? 'iPhone' : 'compu',
      ].filter(Boolean).join(' · ');
      return `💬 Comentario sobre Word Wizard\n\n${t}\n\n(${ctx})`;
    },

    alternarMusica() {
      const p = Estado.perfil; if (!p) return;
      p.ajustes.musica = !p.ajustes.musica;
      Audio.setMusica(p.ajustes.musica); Estado.guardar();
      this.pintarMusica();
      this.toast(p.ajustes.musica ? '♪ Música encendida' : 'Música apagada');
    },
    pintarMusica() {
      const on = !!(Estado.perfil && Estado.perfil.ajustes.musica);
      document.querySelectorAll('.btn-musica').forEach((b) => { b.classList.toggle('apagada', !on); b.title = on ? 'Apagar música' : 'Prender música'; });
      if ($('aj-musica')) $('aj-musica').checked = on;
    },

    /**
     * Guía visual para instalar en iPhone/iPad (v2.50, 26/10/2026): tres pantallas dibujadas como las de Safari y una flecha
     * que señala el botón real. Safari 26 tiene la barra nueva (el botón ••• abajo a la derecha, Compartir adentro); Chrome
     * en iPhone tiene Compartir arriba, en la barra de la dirección.
     */
    instalarIOS() {
      const ua = navigator.userAgent, L = '#16262c';
      const chrome = /CriOS/i.test(ua), firefox = /FxiOS/i.test(ua);
      const v = (ua.match(/Version\/(\d+)/) || [])[1], safari26 = !chrome && !firefox && Number(v) >= 26;
      const ipad = /ipad/i.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const azul = '#3d8bfd';
      const icCompartir = `<path d="M8 9 H6 V21 H18 V9 H16" fill="none" stroke="${azul}" stroke-width="2" stroke-linejoin="round"/><path d="M12 3 V14 M8 7 L12 3 L16 7" fill="none" stroke="${azul}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
      const resalte = (x, y) => `<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#f2c66d" stroke-width="3" class="guia-pulso"/>`;
      // 1 · la barra del navegador con el botón a tocar
      const barra = chrome
        ? `<svg viewBox="0 0 240 70" class="guia-ios-dib"><rect x="4" y="10" width="232" height="50" rx="12" fill="#f2f2f5" stroke="${L}" stroke-width="2"/><rect x="16" y="22" width="160" height="26" rx="13" fill="#e2e2e8"/><text x="96" y="40" font-size="11" text-anchor="middle" fill="#555" font-family="sans-serif">wordwizard.capr…</text><g transform="translate(192 23) scale(1)">${icCompartir}</g>${resalte(204, 35)}</svg>`
        : safari26
          ? `<svg viewBox="0 0 240 70" class="guia-ios-dib"><rect x="4" y="10" width="232" height="50" rx="25" fill="#f2f2f5" stroke="${L}" stroke-width="2"/><path d="M26 35 l8 -8 M26 35 l8 8" stroke="${azul}" stroke-width="2.6" stroke-linecap="round"/><rect x="50" y="22" width="130" height="26" rx="13" fill="#e2e2e8"/><text x="115" y="40" font-size="11" text-anchor="middle" fill="#555" font-family="sans-serif">wordwizard.capr…</text><circle cx="200" cy="35" r="2.6" fill="${azul}"/><circle cx="208" cy="35" r="2.6" fill="${azul}"/><circle cx="216" cy="35" r="2.6" fill="${azul}"/>${resalte(208, 35)}</svg>`
          : `<svg viewBox="0 0 240 70" class="guia-ios-dib"><rect x="4" y="10" width="232" height="50" rx="12" fill="#f2f2f5" stroke="${L}" stroke-width="2"/><path d="M30 35 l8 -8 M30 35 l8 8" stroke="${azul}" stroke-width="2.6" stroke-linecap="round"/><path d="M72 35 l-8 -8 M72 35 l-8 8" stroke="#b9c0cc" stroke-width="2.6" stroke-linecap="round"/><g transform="translate(108 23)">${icCompartir}</g>${resalte(120, 35)}<path d="M160 27 h14 v16 h-14z M164 31 h6" fill="none" stroke="${azul}" stroke-width="2"/><rect x="194" y="26" width="18" height="18" rx="4" fill="none" stroke="${azul}" stroke-width="2"/></svg>`;
      // 2 · el menú de compartir con "Agregar a inicio" marcado
      const menu = `<svg viewBox="0 0 240 104" class="guia-ios-dib"><rect x="4" y="4" width="232" height="96" rx="14" fill="#f2f2f5" stroke="${L}" stroke-width="2"/>
        <text x="20" y="30" font-size="12" fill="#333" font-family="sans-serif">${esc(T('Copiar'))}</text><rect x="204" y="18" width="14" height="16" rx="3" fill="none" stroke="#333" stroke-width="1.6"/>
        <path d="M14 42 H226" stroke="#d7d7de"/>
        <rect x="10" y="48" width="220" height="30" rx="8" fill="#fff4d6" stroke="#f2c66d" stroke-width="2.4" class="guia-pulso"/>
        <text x="20" y="68" font-size="12" font-weight="bold" fill="#222" font-family="sans-serif">${esc(T('Agregar a inicio'))}</text><rect x="203" y="54" width="18" height="18" rx="4" fill="none" stroke="#222" stroke-width="1.8"/><path d="M212 58 v10 M207 63 h10" stroke="#222" stroke-width="1.8" stroke-linecap="round"/>
        <path d="M14 84 H226" stroke="#d7d7de"/><text x="20" y="96" font-size="11" fill="#999" font-family="sans-serif">…</text></svg>`;
      // 3 · la pantalla final, con "Agregar" arriba a la derecha
      const final = `<svg viewBox="0 0 240 92" class="guia-ios-dib"><rect x="4" y="4" width="232" height="84" rx="14" fill="#f2f2f5" stroke="${L}" stroke-width="2"/>
        <text x="20" y="26" font-size="12" fill="${azul}" font-family="sans-serif">${esc(T('Cancelar'))}</text><text x="112" y="26" font-size="10.5" font-weight="bold" text-anchor="middle" fill="#222" font-family="sans-serif">${esc(T('Agregar a inicio'))}</text>
        <rect x="186" y="12" width="44" height="20" rx="10" fill="#fff4d6" stroke="#f2c66d" stroke-width="2.4" class="guia-pulso"/><text x="208" y="26" font-size="12" font-weight="bold" text-anchor="middle" fill="${azul}" font-family="sans-serif">${esc(T('Agregar'))}</text>
        <image href="assets/img/icon-192x192.png" x="18" y="42" width="36" height="36"/><text x="64" y="58" font-size="12" font-weight="bold" fill="#222" font-family="sans-serif">Word Wizard</text><text x="64" y="74" font-size="10" fill="#888" font-family="sans-serif">wordwizard.capralabsgames.com</text></svg>`;
      const paso1 = chrome ? T('Tocá <b>Compartir</b>, arriba a la derecha, en la barra de la dirección')
        : firefox ? T('Tocá el menú <b>☰</b> y después <b>Compartir</b>')
          : safari26 ? T('Tocá los tres puntitos <b>•••</b>, abajo a la derecha, y después <b>Compartir</b>')
            : ipad ? T('Tocá <b>Compartir</b>, arriba a la derecha') : T('Tocá <b>Compartir</b>, abajo en el medio');
      this.modal(`<h3>${T('INSTALALO EN TU IPHONE')}</h3><p class="guia-ios-sub">${T('Queda como una app: con su ícono, en pantalla completa, sin internet y sin que se borre tu progreso.')}</p>
        <ol class="guia-ios"><li><span>${paso1}</span>${barra}</li><li><span>${T('Bajá un poco y elegí <b>Agregar a inicio</b>')}</span>${menu}</li><li><span>${T('Tocá <b>Agregar</b>, arriba a la derecha. ¡Listo!')}</span>${final}</li></ol>`, [{ texto: T('Entendido'), clase: 'btn-primario' }], { cerrar: true });
      // la flecha que señala el botón de verdad (abajo en Safari; arriba en Chrome y en el iPad)
      const donde = chrome || ipad ? 'arriba-der' : safari26 ? 'abajo-der' : firefox ? 'abajo-der' : 'abajo';
      const f = document.createElement('div');
      f.className = 'flecha-ios ' + donde; f.setAttribute('aria-hidden', 'true');
      f.innerHTML = `<span>${donde.startsWith('arriba') ? '↑' : '↓'}</span>`;
      $('modal').appendChild(f);
      try { localStorage.setItem('ww.guiaIOS', String(Date.now())); } catch (e) { /* nada */ }
    },
    /** Pasos para instalar en iPhone/iPad (versión anterior, en texto). */
    instalarIOSTexto() {
      const L = '#16262c';
      const compartir = `<svg class="ios-ic" viewBox="0 0 24 24"><path d="M8 9 H6 V21 H18 V9 H16" fill="none" stroke="#5aa2ff" stroke-width="2" stroke-linejoin="round"/><path d="M12 3 V14 M8 7 L12 3 L16 7" fill="none" stroke="#5aa2ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      const agregar = `<svg class="ios-ic" viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="4" fill="none" stroke="${L}" stroke-width="2"/><path d="M12 8 V16 M8 12 H16" stroke="${L}" stroke-width="2" stroke-linecap="round"/></svg>`;
      this.modal(`<h3>INSTALAR WORD WIZARD</h3><div class="modal-silabo" data-pose="happy"></div><p>Queda como una app, con su ícono, en pantalla completa y anda sin internet.</p>
        <ol class="ios-pasos"><li><span>Tocá <b>Compartir</b></span>${compartir}</li><li><span>Elegí <b>Agregar a inicio</b></span>${agregar}</li><li><span>Tocá <b>Agregar</b>, arriba a la derecha</span></li></ol>
        <p class="modal-nota">Compartir está abajo en el iPhone y arriba en el iPad. Si no lo ves, tocá los tres puntitos (•••).</p>`, [{ texto: '¡Listo!', clase: 'btn-primario' }]);
    },

    /** ¿Cómo se instala acá? 'aviso' (Chrome/Android/Edge), 'ios', 'app' (dentro de Instagram…), 'menu' (otro navegador del celular) o null. */
    modoInstalar() {
      if (this.instalada || window.WW_ARTIFACT) return null;
      if (this.enApp) return 'app';
      if (this.instalarEvento) return 'aviso';
      if (this.esIOS) return 'ios';
      if (this.esAndroid) return 'menu';
      return null;   // compu sin aviso: no se ofrece
    },
    pintarInstalar() {
      const si = !!this.modoInstalar();
      $('btn-instalar').classList.toggle('oculto', !si);
      $('aj-instalar').classList.toggle('oculto', !si);
    },

    /** Dentro de Instagram, Facebook, TikTok…: Google no deja entrar desde ese navegador (lo bloquea Google). */
    googleEnApp() {
      const url = location.origin + location.pathname, nav = this.esIOS ? 'Safari' : 'Chrome';
      this.modal(`<h3>${T('GOOGLE NO DEJA ENTRAR ACÁ')}</h3><div class="modal-silabo" data-pose="sad"></div><p>${T('Estás dentro de {app} y Google no permite entrar desde ese navegador.', { app: esc(this.enApp) })}</p><p>${T('Abrí el juego en {nav} (tres puntitos → Abrir en {nav}) o usá el código por mail, que anda en cualquier lado.', { nav })}</p>`, [
        { texto: T('Copiar el link'), clase: 'btn-secundario', accion: () => this.copiar(url) },
        { texto: T('Entendido'), clase: 'btn-primario' },
      ]);
    },
    /**
     * wordwizard.capralabsgames.com/?instalar (el link para pasarle a los de iPhone): abre la guía de instalación.
     * Y la primera vez que se abre ya instalado en iPhone, un festejo corto.
     */
    instalarPorLink() {
      let pide = false;
      try { pide = new URLSearchParams(location.search).has('instalar'); if (pide) history.replaceState(null, '', location.pathname); } catch (e) { /* nada */ }
      if (pide && this.modoInstalar()) setTimeout(() => { if (document.querySelector('#modal:not(.oculto)')) return; this.instalar(); }, 2500);
      if (this.esIOS && this.instalada) {
        try { if (localStorage.getItem('ww.instaladaIOS')) return; localStorage.setItem('ww.instaladaIOS', '1'); } catch (e) { return; }
        setTimeout(() => this.toast(`<div><b>${esc(T('¡Instalado!'))}</b><br><small>${esc(T('Ahora Word Wizard vive en tu pantalla de inicio y tu progreso queda guardado.'))}</small></div>`, 'logro'), 3000);
      }
    },

    /** La primera vez dentro de Instagram, Facebook…: el progreso queda en ese navegador, no en Chrome o Safari. */
    avisoEnApp() {
      if (!this.enApp) return;
      try { if (localStorage.getItem('ww.avisoEnApp')) return; localStorage.setItem('ww.avisoEnApp', '1'); } catch (e) { return; }
      const nav = this.esIOS ? 'Safari' : 'Chrome';
      setTimeout(() => this.toast(`<div><b>${esc(T('Estás jugando dentro de {app}', { app: this.enApp }))}</b><br><small>${esc(T('Para no perder tu progreso, abrilo en {nav}: tres puntitos → Abrir en {nav}.', { nav }))}</small></div>`), 3500);
    },
    /** Chrome del celular en "Versión para computadora": la pantalla mide 980 px de ancho y todo se ve chiquito. */
    avisoModoComputadora() {
      const tactil = navigator.maxTouchPoints > 0, chica = Math.min(screen.width, screen.height) < 520;
      if (!tactil || !chica || innerWidth < 900 || /android|iphone|ipad/i.test(navigator.userAgent)) return;
      setTimeout(() => this.toast(`<div><b>${esc(T('Estás en "versión para computadora"'))}</b><br><small>${esc(T('Por eso se ve chiquito: sacala desde el menú de Chrome (tres puntitos).'))}</small></div>`), 3000);
    },
    /**
     * La app de Play (TWA) a veces abre con la barra de dirección de Chrome arriba: pasa cuando Chrome no llega a confirmar
     * que la app y el sitio son del mismo dueño. Se mide (una vez por día) para saber cuántas veces pasa (vigilar.js lo avisa).
     */
    medirBarraApp() {
      if (!/^android-app:\/\/com\.capralabsgames\.wordwizard/.test(document.referrer || '')) return;
      setTimeout(() => {
        const sobra = screen.height - innerHeight;   // con la barra de Chrome, la ventana es unos 56 px más baja
        if (sobra < 130) return;
        try { const k = 'ww.barraApp'; if (localStorage.getItem(k) === this.hoy) return; localStorage.setItem(k, this.hoy); } catch (e) { return; }
        if (window.WWReportes && WWReportes.error) WWReportes.error('Diagnóstico: la app abrió con la barra de Chrome', { alto: innerHeight, pantalla: screen.height, sobra });
      }, 4000);
    },

    /**
     * Celular con el modo oscuro prendido (29/10/2026, Samsung S20 FE que oscurecía el juego): se avisa una sola vez qué
     * navegador muestra el juego y qué dice de los colores, para saber quién lo oscurece (Chrome o Samsung Internet).
     */
    medirModoOscuro() {
      // Apagado en la v2.62.1: con los anuncios, cada instalación nueva lo mandaba una vez (134 hasta el 09/12) y tapaba
      // los errores de verdad en los avisos. Ya hay datos de sobra; para volver a medir, sacar este return.
      return;
      // eslint-disable-next-line no-unreachable
      const oscuro = !!window.matchMedia && matchMedia('(prefers-color-scheme: dark)').matches;
      if (!oscuro) return;
      const k = 'ww.diagNavegador';
      try { if (localStorage.getItem(k)) return; } catch (e) { return; }
      setTimeout(() => {
        try { localStorage.setItem(k, this.hoy); } catch (e) { /* nada */ }
        if (window.WWReportes && WWReportes.error) WWReportes.error('Diagnóstico: navegador y modo oscuro', { oscuro,
          ua: navigator.userAgent.slice(0, 220), app: /^android-app:/.test(document.referrer || '') ? document.referrer.slice(0, 60) : '',
          esquema: getComputedStyle(document.documentElement).colorScheme, standalone: matchMedia('(display-mode: standalone)').matches,
        });
      }, 5000);
    },

    /** Que el celular no apague la pantalla en medio de una partida (si el navegador lo permite). */
    pantallaPrendida(on) {
      try {
        if (on) {
          if (this._wake || !navigator.wakeLock || document.hidden) return;
          navigator.wakeLock.request('screen').then((w) => { this._wake = w; w.addEventListener('release', () => { this._wake = null; }); }).catch(() => {});
        } else if (this._wake) { this._wake.release().catch(() => {}); this._wake = null; }
      } catch (e) { /* sin wake lock */ }
    },

    /** Dentro de Instagram, Facebook, TikTok…: no se puede instalar; hay que abrirlo en el navegador. */
    instalarEnApp() {
      const url = location.origin + location.pathname;
      const nav = this.esIOS ? 'Safari' : 'Chrome';
      this.modal(`<h3>ABRILO EN ${nav.toUpperCase()}</h3><div class="modal-silabo" data-pose="happy"></div><p>Estás dentro de ${esc(this.enApp)}: desde acá no se puede instalar.</p>
        <ol class="ios-pasos"><li><span>Tocá los tres puntitos (••• o ⋮), arriba</span></li><li><span>Elegí <b>Abrir en ${nav}</b></span></li><li><span>Ahí tocá <b>Instalar</b></span></li></ol>
        <p class="modal-nota">${esc(url.replace(/^https?:\/\//, ''))}</p>`, [
        { texto: 'Copiar el link', clase: 'btn-secundario', accion: () => this.copiar(url) },
        { texto: '¡Listo!', clase: 'btn-primario' },
      ]);
    },
    /** Otro navegador del celular (Firefox, Samsung sin aviso…): desde su menú. */
    instalarMenu() {
      this.modal(`<h3>INSTALAR WORD WIZARD</h3><div class="modal-silabo" data-pose="happy"></div><p>Queda como una app, con su ícono, en pantalla completa y anda sin internet.</p>
        <ol class="ios-pasos"><li><span>Abrí el menú del navegador (⋮ o ☰)</span></li><li><span>Tocá <b>Instalar app</b> o <b>Agregar a pantalla principal</b></span></li></ol>`, [{ texto: '¡Listo!', clase: 'btn-primario' }]);
    },

    /** Después de una partida, ofrece instalar: desde la primera, como mucho 3 veces y con 2 días entre una y otra. */
    ofrecerInstalar() {
      if (!this.modoInstalar()) return;
      // el primer día el paso que sigue es el Gran Ceibo (de a un cartel): instalar se ofrece desde la próxima partida
      const pf = Estado.perfil;
      if (pf && Object.keys(pf.diarios || {}).length <= 1 && !(pf.vistos && pf.vistos.invitaArbol) && !(pf.vistos && pf.vistos.arbolIntro) && this.arbol().nivel === 0) return;
      let o = { veces: 0, ultima: 0 };
      try { o = JSON.parse(localStorage.getItem('ww.instalar') || localStorage.getItem('ww.ios.instalar') || 'null') || o; } catch (e) { /* sin almacenamiento */ }
      if (o.veces >= 3 || Date.now() - o.ultima < 2 * 864e5) return;
      setTimeout(() => {
        const modo = this.modoInstalar();
        if (!modo || this.pantalla !== 'p-resultado' || document.querySelector('#modal:not(.oculto)')) return;
        o.veces += 1; o.ultima = Date.now();
        try { localStorage.setItem('ww.instalar', JSON.stringify(o)); } catch (e) { /* sin almacenamiento */ }
        if (modo === 'ios') return this.instalarIOS();
        const donde = this.esIOS ? 'en el iPhone' : this.esAndroid ? 'en el celular' : 'en la compu';
        this.modal(`<h3>¿LO INSTALÁS?</h3><div class="modal-silabo" data-pose="happy"></div><p>Word Wizard se puede tener como app ${donde}: con su ícono, en pantalla completa y sin internet. Así no te perdés el desafío de mañana.</p>`, [
          { texto: 'Ahora no', clase: 'btn-secundario' },
          { texto: modo === 'aviso' ? 'Instalar' : 'Cómo se hace', clase: 'btn-primario', accion: () => this.instalar() },
        ]);
      }, 2600);
    },

    instalar() {
      const modo = this.modoInstalar();
      if (!modo) return;
      Audio.click();
      if (modo === 'app') return this.instalarEnApp();
      if (modo === 'ios') return this.instalarIOS();
      if (modo === 'menu') return this.instalarMenu();
      this.instalarEvento.prompt();
      this.instalarEvento.userChoice.finally(() => { this.instalarEvento = null; this.pintarInstalar(); });
    },

    /** Para recomendarlo en persona: QR grande y el link para compartir. */
    invitar() {
      // v2.63: con código de amigo, el que escanea te manda una solicitud (el QR se muestra a cualquiera: no suma de una)
      const cod = window.WWAmigos && WWAmigos.activo() && WWAmigos.codigosGuardados(this.claveNube());
      const url = cod ? WWAmigos.link(cod.solicitud) : 'https://wordwizard.capralabsgames.com/';
      const pintarQR = () => {
        const q = window.qrcode(0, 'M'); q.addData(url); q.make();
        const n = q.getModuleCount(); let d = '';
        for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x} ${y}h1v1h-1z`;
        const caja = document.querySelector('.qr-caja');
        if (caja) caja.innerHTML = `<svg viewBox="-2 -2 ${n + 4} ${n + 4}" shape-rendering="crispEdges"><rect x="-2" y="-2" width="${n + 4}" height="${n + 4}" fill="#f3f6ee"/><path d="${d}" fill="#16262c"/></svg>`;
      };
      this.modal('<h3>INVITAR A JUGAR</h3><p>Que lo escaneen con la cámara del celular.</p><div class="qr-caja"></div><p class="qr-link">wordwizard.capralabsgames.com</p>', [
        { texto: 'Compartir', clase: 'btn-secundario', accion: () => { if (navigator.share) navigator.share({ title: 'Word Wizard', text: WWI18n.t('Probá Word Wizard, un juego de palabras:'), url }).catch(() => {}); else this.copiar(url); } },
        { texto: 'Listo', clase: 'btn-primario' },
      ]);
      if (window.qrcode) return pintarQR();
      const sc = document.createElement('script'); sc.src = 'js/qr.js?v=' + CONFIG.version; sc.onload = pintarQR; document.head.appendChild(sc);
    },

    /**
     * El inicio (v2.40, lab/mago-unico.html, opción A elegida por Owen el 15/10): un solo mago por dispositivo, en una
     * tarjeta con su cuenta a la vista, y "Jugar". Antes había una lista de magos y "Ya tengo cuenta" siempre a la
     * vista, y parecía que la sesión se perdía (docs/AUDITORIA-CUENTAS.md). Sin mago: el nombre o "Entrar con mi
     * cuenta". Con varios (dispositivos de antes de la v2.40): se elige uno.
     */
    renderPerfiles() {
      const nombres = Object.keys(Estado.todos());
      const p = nombres.length === 1 ? (Estado.perfil && Estado.perfil.nombre === nombres[0] ? Estado.perfil : Estado.cargar(nombres[0])) : null;
      const jugar = $('btn-jugar');
      $('titulo-mago').classList.toggle('oculto', !p);
      jugar.classList.toggle('oculto', !p && nombres.length > 0);
      if (p) {
        this.pintarTarjetaTitulo(p);
        jugar.onclick = () => { Audio.despertar(); Audio.click(); this.entrar(p.nombre); };
      } else if (!nombres.length) jugar.onclick = () => { Audio.despertar(); Audio.click(); this.primeraVez(); };
      this.pintarCuentaTitulo();
      // después de la entrada del logo y de Silabo (si no, el cartel tapa la intro a medio dibujar)
      if (nombres.length > 1) setTimeout(() => this.elegirMago(), $('p-titulo').classList.contains('con-intro') ? 3300 : 300);
    },
    /** La tarjeta del mago en el inicio: nivel, nombre y dónde está guardado (o el botón para guardarlo). */
    pintarTarjetaTitulo(p) {
      const clave = p.creado || p.nombre, cuentas = !!(window.WWCuenta && WWCuenta.activo());
      const c = cuentas ? WWCuenta.de(clave) : null;
      const nube = '<svg class="tm-nube" viewBox="0 0 18 12" aria-hidden="true"><path d="M5 11h9a3.4 3.4 0 0 0 .6-6.7A4.6 4.6 0 0 0 5.8 3.2 3.9 3.9 0 0 0 5 11z"/></svg>';
      let linea, boton = '';
      if (c && c.perdida) { linea = `<small class="vencida">${nube}<span>Volvé a entrar para guardar</span></small>`; boton = '☁ Entrar'; }
      else if (c && c.email) linea = `<small class="con">${nube}<span>Guardado en </span><span data-no-t>${esc(c.email)}</span></small>`;
      else if (c) linea = `<small class="con">${nube}<span>Guardado en tu cuenta</span></small>`;
      else if (cuentas) { linea = '<small><span>Tu progreso no está guardado</span></small>'; boton = '☁ Guardar'; }
      else linea = `<small><span>${WW.tituloNivel(p.nivel)}</span></small>`;
      const t = $('titulo-mago');
      t.innerHTML = `<span class="tm-nivel">${p.nivel || 1}</span><span class="tm-datos"><b data-no-t>${esc(p.nombre)}</b>${linea}</span>${boton ? `<button class="tm-boton">${boton}</button>` : ''}`;
      const b = t.querySelector('.tm-boton');
      if (b) b.addEventListener('click', () => { Audio.despertar(); this.entrarCuenta(clave); });
    },

    /**
     * Dispositivos de antes de la v2.40 con varios magos: se elige uno, una sola vez (lab/mago-unico.html, opción Y).
     * Los que no se eligen salen del dispositivo: los que tienen cuenta siguen en su cuenta (se guarda lo último y se
     * cierra su sesión acá); los que no, se pierden (el cartel lo avisa). Todos dejan una copia escondida por 30 días
     * (Estado.apartar), solo para soporte.
     */
    elegirMago() {
      const todos = Estado.todos(), nombres = Object.keys(todos);
      if (nombres.length < 2 || this._vuelta || this.pantalla !== 'p-titulo' || !$('modal').classList.contains('oculto')) return;
      const cuentaDe = (n) => (window.WWCuenta ? WWCuenta.de(todos[n].creado || n) : null);
      // primero el último que se usó; si no, el de más nivel
      const ultimo = Estado.cargar();
      nombres.sort((a, b) => (todos[b].nivel || 1) - (todos[a].nivel || 1) || a.localeCompare(b));
      let sel = ultimo && todos[ultimo.nombre] ? ultimo.nombre : nombres[0];
      this.modal(`<h3>ELEGÍ TU MAGO</h3><p>Ahora cada dispositivo tiene un solo mago. ¿Con cuál seguís?</p>
        <div class="elegir-mago">${nombres.map((n) => {
          const c = cuentaDe(n);
          return `<button data-i="${nombres.indexOf(n)}"><span class="tm-nivel">${todos[n].nivel || 1}</span><span class="tm-datos"><b data-no-t>${esc(n)}</b>${c ? `<small class="con"><span data-no-t>☁ ${esc(c.email || '')}</span></small>` : '<small>Sin cuenta</small>'}</span></button>`;
        }).join('')}</div><p class="elegir-nota" data-no-t></p>`, [
        { texto: 'Seguir', clase: 'btn-primario', accion: () => this.quedarseCon(sel) },
      ]);
      const caja = $('modal-caja');
      // "Kensi y Prueba" / "Kensi and Prueba"
      const lista = (l) => { try { return new Intl.ListFormat(WWI18n.idioma, { type: 'conjunction' }).format(l); } catch (e) { return l.join(', '); } };
      const pintar = () => {
        caja.querySelectorAll('.elegir-mago button').forEach((b) => b.classList.toggle('on', nombres[b.dataset.i] === sel));
        const sin = nombres.filter((n) => n !== sel && !cuentaDe(n));
        const nota = caja.querySelector('.elegir-nota');
        nota.classList.toggle('aviso', sin.length > 0);
        nota.textContent = sin.length ? WWI18n.t(sin.length > 1 ? 'Se borran {n}: no tienen cuenta.' : 'Se borra {n}: no tiene cuenta.', { n: lista(sin) }) : WWI18n.t('Los otros siguen en su cuenta.');
        const b = caja.querySelector('.fila .btn');
        b.dataset.noT = '1'; b.textContent = WWI18n.t('Seguir con {n}', { n: sel });   // ya traducidos con WWI18n.t
      };
      caja.querySelectorAll('.elegir-mago button').forEach((b) => b.addEventListener('click', () => { Audio.click(); sel = nombres[b.dataset.i]; pintar(); }));
      pintar();
    },
    quedarseCon(elegido) {
      const todos = Estado.todos();
      for (const n of Object.keys(todos)) {
        if (n === elegido) continue;
        const p = todos[n], clave = p.creado || n;
        if (window.WWCuenta && WWCuenta.de(clave)) {
          // con cuenta: se sube lo último y se cierra su sesión acá (el mago queda en su cuenta)
          const copia = JSON.parse(JSON.stringify(p));
          WWCuenta.sincronizar(clave, copia).catch(() => null).then(() => WWCuenta.salir(clave));
        }
        Estado.apartar(n);
      }
      const p = Estado.cargar(elegido);
      // las compras de la cuenta de otro mago no quedan prendidas para este (las suyas vuelven al sincronizar)
      if (window.WWCompras && !(window.WWCuenta && WWCuenta.de(p.creado || p.nombre))) WWCompras.olvidarCuenta();
      this.renderPerfiles();
    },

    /**
     * Sin mago en el dispositivo (v2.59, 08/12/2026): un toque en "Jugar" y se juega. Antes había que escribir un nombre
     * antes de ver el juego, y la mitad de los que llegaban por el anuncio se iba sin jugar. El mago nace con un nombre
     * del bosque ("Mago Zorzal 27") y el nombre propio se pide al terminar el primer desafío, cuando entra al ranking.
     */
    primeraVez() {
      if (Object.keys(Estado.todos()).length) return this.renderPerfiles();   // un solo mago por dispositivo
      const nombre = this.nombreAuto();
      this.entrar(nombre);
      if (!Estado.perfil) return;
      Estado.perfil.nombreAuto = true; Estado.guardar();
      this.jugarDiario();   // sin mago no hay tutorial hecho: arranca la partida guiada y sigue con el desafío
    },
    nombreAuto() {
      const n = `${LOCAL.mago || 'Mago'} ${azar(LOCAL.nombres || ['Musgo'])} ${10 + Math.floor(Math.random() * 90)}`;
      return n.slice(0, 16);
    },
    /** Al terminar el primer desafío con el nombre automático: cómo quiere aparecer en el ranking (una sola vez). */
    pedirNombre(envio, intentos) {
      const p = Estado.perfil;
      if (!p || !p.nombreAuto || this.pantalla !== 'p-resultado') return;
      if (!$('modal').classList.contains('oculto')) {   // otro aviso abierto (nivel, logro): se espera a que se cierre
        if ((intentos || 0) < 20) setTimeout(() => this.pedirNombre(envio, (intentos || 0) + 1), 900);
        return;
      }
      p.nombreAuto = false; Estado.guardar();
      this.modal(`<h3>${esc(T('¡ESTÁS EN EL RANKING!'))}</h3><div class="modal-silabo" data-pose="happy"></div>
        <p>${T('Hoy aparecés como {n}. ¿Querés otro nombre?', { n: `<b data-no-t>${esc(p.nombre)}</b>` })}</p>
        <input class="modal-input" id="modal-nombre" type="text" maxlength="16" placeholder="${esc(T('Tu nombre'))}" autocomplete="off" autocapitalize="words" spellcheck="false">`, [
        { texto: 'Así está bien', clase: 'btn-secundario', accion: () => this.metrica('nombre_auto') },
        { texto: 'Guardar', clase: 'btn-primario', accion: () => {
          const v = ($('modal-nombre') ? $('modal-nombre').value : '').trim();
          if (!v || v === p.nombre) return this.metrica('nombre_auto');
          if (!Estado.renombrar(v)) { p.nombreAuto = true; this.toast('Ese nombre no sirve'); return setTimeout(() => this.pedirNombre(envio), 400); }
          this.metrica('nombre_propio');
          Estado.guardar(); this.pintarPerfil();
          // se vuelve a mandar la partida: la base ya la tiene (no cambia) y de paso actualiza el nombre del ranking
          if (envio && Ranking.activo()) Ranking.enviarDiario(Object.assign({}, envio, { nombre: p.nombre }));
          this.toast(T('✏️ Ahora sos {n}', { n: esc(p.nombre) }));
        } },
      ]);
    },
    /** Un paso para el tablero (game/js/metricas.js): guía, partidas empezadas, nombre. */
    metrica(paso) { if (window.WWMetricas) WWMetricas.marcar(WW.claveDia(), CONFIG.version, paso); },
    /** Un evento con hora para el tablero (game/js/metricas.js, tabla eventos). */
    evento(tipo, extra) { if (window.WWMetricas && WWMetricas.evento) WWMetricas.evento(tipo, extra, CONFIG.version); },
    /** Modo, segundos jugados y palabras encontradas de una partida, para los eventos. */
    datosPartida(pa) {
      const modo = pa.opts && pa.opts.guia ? 'guia' : pa.arcade && pa.arcade.cap ? 'capitulo' : pa.arcade && pa.arcade.arbol ? 'arbol' : pa.modo === 'arcade' ? 'torre' : pa.modo;
      return { modo, seg: pa.inicio ? (Date.now() - pa.inicio) / 1000 : null, palabras: pa.encontradas ? pa.encontradas.length : 0 };
    },

    entrar(nombre) {
      const p = Estado.cargar(nombre) || Estado.crear(nombre);
      if (!p) return;
      if (!Estado.almacenamientoOk()) this.toast('Este navegador no deja guardar: tu progreso se pierde al cerrar.');
      Audio.setSonido(p.ajustes.sonido);
      if (p.ajustes.musica) Audio.musica = true; else Audio.setMusica(false);
      for (const k of ['titulo', 'menu', 'juego', 'resultado', 'mapa']) { this.magos[k].setPaleta(p.sombrero); this.magos[k].setNivel(p.nivel); }
      this.hoy = WW.claveDia();
      // el Gran Ceibo (v2.70): el avance de la Torre pasa al árbol, una sola vez por mago
      if (window.WWArbol && WWArbol.migrarTorre(p, IDIOMA_DATOS)) Estado.guardar();
      this.pintarMusica();
      this.irMenu();
      this.revisarEnCurso();
      this.sincronizarCuenta();
      this.subirArbol();
      // la Torre Arcana (v2.43): una vez por mago se manda lo que ya tiene (la base no deja bajar un récord)
      const t = this.torre(), m = this.marcaTorre(p);
      if (Ranking.activo() && !t.enviada && m.puntaje > 0) { this.enviarTorre(); t.enviada = true; Estado.guardar(); }
    },

    // ============================================================ navegación
    /**
     * Hay una versión nueva instalada. Nunca se recarga delante del jugador: la próxima vez que abre el juego ya arranca
     * con la nueva, y si la app quedó viva en segundo plano, se aplica al volver después de un rato (10 minutos o más),
     * que es cuando igual se espera que arranque de cero. En plena partida, nunca.
     */
    versionNueva() {
      this._versionNueva = true;
      if (this._vigilaVersion) return;
      this._vigilaVersion = true;
      let oculta = 0;
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) { oculta = Date.now(); return; }
        if (this._versionNueva && oculta && Date.now() - oculta > 10 * 60000 && this.pantalla !== 'p-juego') location.reload();
      });
    },

    mostrar(id) {
      if (id !== 'p-campanas' && this._cerrarCampana) this._cerrarCampana();
      if (window.WWMapaArbol) WWMapaArbol.activo(id === 'p-arbol');
      if (id !== 'p-menu') document.querySelectorAll('.saludo-vuelta').forEach((g) => g.remove());   // el globo de gracias por volver
      document.querySelectorAll('.pantalla').forEach((s) => s.classList.toggle('activa', s.id === id));
      this.pantalla = id;
      this.pantallaPrendida(id === 'p-juego');
      if (id === 'p-practica') this.pintarPracticas();
      if (id === 'p-biblioteca') this.pintarBiblioteca();
      this.magos.titulo.visible = id === 'p-titulo';
      this.magos.menu.visible = id === 'p-menu';
      this.magos.juego.visible = id === 'p-juego';
      this.magos.resultado.visible = id === 'p-resultado';
      this.magos.mapa.visible = this.magos.mapaJefe.visible = id === 'p-mapa';
      this.magos.jefe.visible = id === 'p-juego' && !!(this.partida && this.partida.jefe);
      Audio.musicaSuave(id === 'p-juego');
      document.body.classList.toggle('jugando', id === 'p-juego');
      if (id === 'p-juego' && window.WWEscena) WWEscena.calmar();
      Audio.tema(id === 'p-juego' ? (this.partida && this.partida.jefe ? 'jefe' : 'juego') : id === 'p-mapa' ? 'juego' : 'menu');
      const s = $(id); if (s) s.scrollTop = 0;
      this.pintarTabs(id);
      if (id === 'p-menu') requestAnimationFrame(() => this.ubicarSilaboInicio());
      const fondo = FONDOS[id];
      if (fondo && this.lugar !== fondo) this.ponerLugar({ id: fondo });
      else if (!fondo && FONDOS_BOSQUE.includes(id) && this.lugar && Object.values(FONDOS).includes(this.lugar)) this.ponerLugar(null);
      this.pintarVida();
    },

    /**
     * Botón "atrás" de Android (en la app de Play es el del sistema; en el navegador, el de atrás). Sin esto salía
     * de la app desde cualquier pantalla. Se deja una entrada "trampa" en el historial y cada atrás hace lo mismo que
     * la flecha de la pantalla; en el inicio, sale de verdad.
     */
    atras() {
      // Chrome saltea las entradas que se agregan sin que la persona toque nada (y el atrás salía de la app):
      // la trampa se pone (o se repone) recién con un toque o una tecla, que sí cuentan como gesto.
      const poner = () => {
        if (history.state && history.state.ww) return;
        try { history.pushState({ ww: 1 }, ''); } catch (e) { /* nada */ }
      };
      ['click', 'touchend', 'keydown'].forEach((ev) => addEventListener(ev, poner, true));
      addEventListener('popstate', () => {
        if (!this.volver()) history.back();
      });
    },
    /**
     * El juego abierto en dos lados del mismo dispositivo (la app de Play y una pestaña de Chrome comparten los datos):
     * cuando el otro guarda, este se recarga para no pisarlo con lo viejo que tiene en memoria. En plena partida, al terminar.
     */
    otraPestana() {
      addEventListener('storage', (e) => {
        if (e.key !== 'ww.perfiles.v1' || !Estado.perfil) return;
        let otro = null;
        try { otro = (JSON.parse(e.newValue || '{}') || {})[Estado.perfil.nombre]; } catch (er) { return; }
        if (!otro || JSON.stringify(otro) === JSON.stringify(Estado.perfil)) return;   // a este mago no le cambió nada
        // como mucho una recarga por minuto (que dos lados abiertos no se recarguen uno al otro sin parar)
        let ultima = 0; try { ultima = Number(sessionStorage.getItem('ww.recarga')) || 0; } catch (er) { /* nada */ }
        const ya = Date.now() - ultima > 60000 && (document.hidden || !(this.partida && !this.partida.terminada));
        if (!ya) { this._recargar = true; return; }
        try { sessionStorage.setItem('ww.recarga', String(Date.now())); } catch (er) { /* nada */ }
        location.reload();
      });
    },
    /** Hace lo que haría "volver" en la pantalla actual. false = ya estamos en el inicio (salir). */
    volver() {
      // la página abierta de un capítulo (Campañas) se cierra primero
      const ca = $('campana-abierta');
      if (ca && ca.classList.contains('ve') && this._cerrarCampana) { this._cerrarCampana(); return true; }
      const m = $('modal');
      if (m && !m.classList.contains('oculto') && this.cerrarTraje()) return true;
      if (m && !m.classList.contains('oculto')) {
        // un aviso con un solo botón se cierra; si hay que elegir (reintentar o rendirse), atrás no decide por vos
        const caja = $('modal-caja'), bs = caja.querySelectorAll('.fila:last-child .btn');
        const salida = caja.querySelector('.modal-x') || caja.querySelector('.fila:last-child .btn[data-atras]');
        if (bs.length === 1) bs[0].click(); else if (salida) salida.click();
        return true;
      }
      const id = this.pantalla;
      if (id === 'p-juego') { this.pedirSalir(); return true; }
      if (id === 'p-titulo' || id === 'p-menu' || !id) return false;
      const v = document.querySelector('#' + id + ' .btn-volver');
      if (v) v.click(); else this.irMenu();
      return true;
    },

    pintarVida() { if (window.WWVida) WWVida.activar((this.pantalla === 'p-titulo' || this.pantalla === 'p-menu') && !this.lugar); },

    /** La barra de pestañas va en las pantallas principales; en la Torre, solo si no hay una subida en curso. */
    pintarTabs(id) {
      const subida = id === 'p-mapa' && this._torre && this._torre.pa && !this._torre.pa.arcade.cerrada;
      const con = ['p-menu', 'p-biblioteca', 'p-practica', 'p-desafio', 'p-rankings', 'p-mago', 'p-mapa', 'p-campanas', 'p-arbol'].includes(id) && !subida;
      $('tabbar').classList.toggle('oculto', !con);
      document.body.classList.toggle('con-tabbar', con);
      // el libro de capítulos (p-campanas) y la Torre vieja (p-mapa) son parte del Gran Ceibo: se marca esa pestaña
      document.querySelectorAll('#tabbar [data-tab]').forEach((b) => b.classList.toggle('activa', b.dataset.tab === id || ((id === 'p-mapa' || id === 'p-campanas') && b.dataset.tab === 'p-arbol') || ((id === 'p-practica' || id === 'p-desafio') && b.dataset.tab === 'p-biblioteca')));
    },

    verMisiones() {
      this.renderMisiones();
      const copia = $('misiones').cloneNode(true);
      copia.removeAttribute('id'); copia.querySelectorAll('[id]').forEach((e) => e.removeAttribute('id'));
      this.modal('<div class="modal-misiones"></div>', [{ texto: 'Listo', clase: 'btn-primario' }]);
      $('modal-caja').querySelector('.modal-misiones').appendChild(copia);
    },

    irMenu() {
      if (this._recargar) { this._recargar = false; try { sessionStorage.setItem('ww.recarga', String(Date.now())); } catch (e) { /* nada */ } location.reload(); return; }
      this.ponerLugar(null);
      const p = Estado.perfil;
      this.hoy = WW.claveDia();
      // el día de las misiones guardadas es el último día que pasó por acá (antes de que se armen las de hoy): para "gracias por volver"
      const misionesAntes = p && p.misiones && p.misiones.fecha;
      if (enCursoAca(p) && p.enCurso.fecha !== this.hoy && !p.diarios[K(p.enCurso.fecha)]) this.cerrarDiarioGuardado(p.enCurso);
      if (this.nivelPendiente) { const n = this.nivelPendiente; this.nivelPendiente = 0; setTimeout(() => this.anunciarNivel(n), 600); }
      this.repararMisionDiario();
      this.pintarPerfil();
      this.mostrar('p-menu');
      // un reto que llegó por link va primero (sin novedades ni Pase encima)
      if (window.WWRetos && WWRetos.pendiente()) { this.usarRetoPendiente(); return; }
      // bosque feliz (29): el que vuelve después de unos días recibe el saludo de Silabo y nada más encima ese rato
      // (los avisos de amigos y retos esperan a que se vaya el globo; novedades, Pase y cuenta, a la próxima vuelta al inicio)
      const vuelve = this.graciasPorVolver(misionesAntes);
      this.arrancarAmigos();
      if (vuelve) return;
      // las novedades van solas: ese día no se ofrece el Pase ni la cuenta encima
      if (!this.novedades() && !this.avisoCapitulo()) { this.momentosPase(); this.momentoCuenta(); }
    },

    // ------------------------------------------------ bosque feliz (idea 29): gracias por volver
    /**
     * Si el mago vuelve después de CONFIG.diasVuelta días o más sin pasar por el inicio, Silabo lo recibe con un globo
     * (lab/gracias-por-volver.html, opción A): sin reproches ni días contados, una vez por vuelta. El día queda en
     * vistos.visita (viaja con la cuenta); para los que jugaban antes de esto cuentan las misiones, el último desafío y la
     * última subida. Devuelve true si va a saludar. Ese día no se ofrece el Pase ni la cuenta (como con las novedades).
     */
    graciasPorVolver(misionesAntes) {
      const p = Estado.perfil; if (!p) return false;
      if (this._saludo && this._saludo.estado === 'esperando') return true;   // ya está esperando que se cierre una ventana
      const h = p.arcade && p.arcade.historial && p.arcade.historial[0];
      const antes = [p.vistos && p.vistos.visita, misionesAntes, p.ultimoDiario, h && h.fecha].filter((x) => typeof x === 'string').sort().pop();
      const dias = antes ? Math.round((new Date(this.hoy + 'T12:00:00') - new Date(antes.slice(0, 10) + 'T12:00:00')) / 864e5) : 0;
      if (!(dias >= CONFIG.diasVuelta)) { this.marcarVisita(); return false; }
      this._saludo = { estado: 'esperando', intentos: 0 };
      setTimeout(() => this.saludarVuelta(), 700);
      return true;
    },
    marcarVisita() {
      const p = Estado.perfil;
      if (p && (!p.vistos || p.vistos.visita !== this.hoy)) { p.vistos = Object.assign({}, p.vistos, { visita: this.hoy }); Estado.guardar(); }
    },
    /** ¿Está Silabo saludando (o por saludar)? Los avisos de amigos, retos y el del Pase esperan. */
    saludando() { const s = this._saludo; return !!(s && (s.estado === 'esperando' || (s.estado === 'globo' && Date.now() < s.hasta))); },
    /** El globo: espera a que no haya ventanas abiertas; si el jugador ya se fue del inicio, saluda la próxima vez. */
    saludarVuelta() {
      const s = this._saludo; if (!s || s.estado !== 'esperando') return;
      if (this.pantalla !== 'p-menu' || !Estado.perfil) { this._saludo = null; return; }
      if (!$('modal').classList.contains('oculto')) { if (++s.intentos < 40) setTimeout(() => this.saludarVuelta(), 500); else this._saludo = null; return; }
      this.marcarVisita();
      this.vendio('vuelta');   // ese día no se ofrece el Pase ni guardar la cuenta: hoy es para saludar
      const FRASES = ['¡Qué lindo verte de nuevo!', '¡Hola de nuevo! Te guardé el lugar.', '¡Volviste! Hay palabras nuevas esperándote.'];
      const n = Math.round(new Date(this.hoy + 'T12:00:00') / 864e5);
      const g = document.createElement('button');
      g.type = 'button'; g.className = 'saludo-vuelta'; g.textContent = T(FRASES[((n % 3) + 3) % 3]);
      const lugar = document.querySelector('#p-menu .inicio-mago');
      if (!lugar) { this._saludo = null; return; }
      lugar.querySelectorAll('.saludo-vuelta').forEach((x) => x.remove());
      lugar.appendChild(g);
      s.estado = 'globo'; s.hasta = Date.now() + 6500;
      const m = this.magos.menu;
      if (m.estado === 'dormido') m.despertar();
      m.animar('saludo', 1100); setTimeout(() => { if (this.pantalla === 'p-menu') m.animar('happy', 1200); }, 1150); Audio.risita();
      if (window.WWVida && !QUIETO) { const r = (m.cont.querySelector('.sombrero') || m.cont).getBoundingClientRect(); if (r.width) WWVida.conjuro(r.left + r.width / 2, r.top); }
      const fuera = () => {
        if (!g.isConnected || g.classList.contains('sale')) return;
        g.classList.add('sale'); s.hasta = 0; setTimeout(() => g.remove(), 400);
      };
      g.addEventListener('click', () => { Audio.click(); fuera(); });
      setTimeout(fuera, 6000);
    },

    /**
     * Novedades de la v2.44 (pedido de Owen, 18/10): para los que ya jugaban antes del cambio de la Torre, unas pantallas
     * que se pasan con "Siguiente" (sin cruz ni salteo), una sola vez. Los magos nuevos no la ven.
     */
    /** Si el desafío de hoy ya está jugado (quizás en otro dispositivo) y la misión no lo marcó, se marca ahora. */
    repararMisionDiario() {
      const p = Estado.perfil;
      if (!p || !p.diarios || !p.diarios[K(this.hoy)]) return;
      const m = Estado.misionesHoy(this.hoy), x = m.lista.find((y) => y.evento === 'diario' && !y.temporada);
      if (x && !x.hecha) this.mision('diario', 1);
    },

    /** El libro prometía "te aviso": a los que tienen el Pase, una vez, que llegó el capítulo 1 (v2.47). */
    avisoCapitulo() {
      const p = Estado.perfil, C = window.WWCampanas;
      if (!p || !C || !this.tienePase()) return false;
      const v = p.vistos || {};
      // el primer capítulo jugable que ya está abierto para este mago y que todavía no vio ni le avisamos
      const cap = C.CAPITULOS.find((c) => c.jugable && (!c.requiere || this.capitulo(c.requiere).terminado) && !this.capitulo(c.id).visto
        && !v['cap_' + c.id] && !(c.id === 'pradera' && v.cap1pradera));
      if (!cap) return false;
      p.vistos = Object.assign({}, p.vistos, { ['cap_' + cap.id]: true }); Estado.guardar();
      this.modal(`<h3>${esc(T('¡LLEGÓ EL {a}!', { a: T(cap.ante).toUpperCase() }))}</h3><div class="novedad-ilu">${C.escena(cap.id)}</div><p data-no-t>${T('<b>{c}</b> ya se juega en su rama especial del Gran Ceibo. Viene incluido en tu Pase.', { c: esc(T(cap.n)) })}</p>`, [
        { texto: T('Después'), clase: 'btn-secundario' },
        { texto: T('Ir al capítulo'), clase: 'btn-primario', accion: () => { this.verArbol(); this.entrarCapitulo(cap.id); } },
      ]);
      return true;
    },

    // la del Gran Ceibo (v3) va primero y marca como vistas las viejas de la Torre (244 y 255), que ya no aplican
    // la de la Biblioteca (v2.71) va después y marca las de amigos (263) y retos (264): una sola vuelta de carteles
    novedades() { return this.novedadesCeibo() || this.novedades271() || this.novedades244() || this.novedades255() || this.novedades263() || this.novedades264(); },
    /**
     * v2.71 (lab/biblioteca.html): para el que ya jugaba, una vez, tres pasos: la Biblioteca (Práctica + archivo), el inicio
     * en tres y Retá desde cualquier partida. Marca también las de amigos y retos (263 y 264), así no le salen después.
     */
    novedades271() {
      const p = Estado.perfil;
      if (!p || (p.vistos && p.vistos.nov271)) return false;
      const jugo = (p.stats && p.stats.partidas > 0) || (p.arcade && p.arcade.partidas > 0);
      // el mago nuevo de la 2.71 no la ve: novedadesCeibo (que corre antes) le marca nov271 junto con nov3 = 'nuevo'

      if (!jugo) return false;
      const marcar = () => { p.vistos = Object.assign({}, p.vistos, { nov271: true, nov263: true, nov264: true }); Estado.guardar(); };
      const pase = this.tienePase();
      const pasos = [
        { t: T('¡NUEVO: LA BIBLIOTECA!'), h: `<div class="llaves-modal nov-iconos">${WWIconos.html('libro')}</div>
          <p data-no-t>${T('La Práctica y el archivo ahora son la <b>Biblioteca</b>: todos los desafíos de antes, cada uno con <b>su ranking</b>, y la <b>partida libre</b>.')}</p>
          <p data-no-t>${pase ? T('Con tu Pase, están <b>todos abiertos</b>.') : T('Los que jugaste en su día siguen abiertos. El ranking de cualquiera se mira gratis.')}</p>` },
        { t: T('EL INICIO, EN TRES'), h: `<div class="modal-silabo" data-pose="cast"></div>
          <p data-no-t>${T('Arriba el <b>desafío del día</b>, en el medio <b>el Gran Ceibo</b> (tocalo para subir) y abajo la <b>Biblioteca</b>.')}</p>
          <p data-no-t>${T('En la barra de abajo, la Biblioteca está donde estaba la Práctica.')}</p>` },
        { t: T('RETÁ DESDE CUALQUIER PARTIDA'), h: `<div class="llaves-modal nov-iconos">${WWIconos.html('amigos')}</div>
          <p data-no-t>${T('Al terminar el desafío o un nivel del árbol, <b>retá a un amigo</b> con una palabra nueva.')}</p>
          <p data-no-t>${T('Y en la Biblioteca, con ese mismo desafío: «Hiciste 312. ¿Lo superan?»')}</p>` },
      ];
      const paso = (i) => {
        const s = pasos[i], ultimo = i === pasos.length - 1;
        this.modal(`<h3>${s.t}</h3>${s.h}<p class="modal-nota">${i + 1} / ${pasos.length}</p>`, ultimo ? [
          { texto: T('¡A jugar!'), clase: 'btn-secundario', accion: marcar },
          { texto: T('Ver la Biblioteca'), clase: 'btn-primario', id: 'nov271-ir', accion: () => { marcar(); setTimeout(() => this.verBiblioteca(), 120); } },
        ] : [{ texto: T('Siguiente'), clase: 'btn-primario', accion: () => setTimeout(() => paso(i + 1), 120) }]);
      };
      setTimeout(() => { if (this.pantalla === 'p-menu' && $('modal').classList.contains('oculto')) paso(0); }, 450);
      return true;
    },
    /**
     * v2.63 (10/12/2026): para el que ya jugaba antes de esta versión, una vez: amigos (link, código y ranking propio),
     * nombres y apodos como palabras extra y la Práctica que arranca con ¡A JUGAR!. El último paso lleva a sumar amigos.
     */
    novedades263() {
      const p = Estado.perfil;
      if (!p || (p.vistos && p.vistos.nov263)) return false;
      const jugo = (p.stats && p.stats.partidas > 0) || (p.arcade && p.arcade.partidas > 0);
      if (!jugo || String(p.creado) > '2026-12-11T00:00:00') return false;
      const marcar = () => { p.vistos = Object.assign({}, p.vistos, { nov263: true }); Estado.guardar(); };
      const pasos = [
        { t: T('¡NUEVO: AMIGOS!'), h: `<div class="modal-silabo" data-pose="happy"></div><p>${T('Sumá a tus amigos con <b>tu link</b> o <b>tu código</b> y mirá cómo les va en el <b>ranking de Amigos</b>.')}</p><p>${T('Está en <b>Mi mago → Amigos</b>. Solo te suma alguien que tenga tu link o tu código.')}</p>` },
        { t: T('Y ADEMÁS'), h: `<div class="modal-silabo" data-pose="cast"></div><p>${T('Valen <b>nombres y apodos</b> como palabras extra: <b>Lola, Fede, Juancito</b>.')}</p><p>${T('En la Práctica elegís el largo y arrancás con <b>¡A JUGAR!</b>.')}</p>` },
      ];
      const paso = (i) => {
        const s = pasos[i], ultimo = i === pasos.length - 1;
        this.modal(`<h3>${s.t}</h3>${s.h}<p class="modal-nota">${i + 1} / ${pasos.length}</p>`, ultimo ? [
          { texto: T('¡A jugar!'), clase: 'btn-secundario', accion: marcar },
          { texto: T('Sumar amigos'), clase: 'btn-primario', accion: () => { marcar(); setTimeout(() => this.panelAmigos('novedad'), 120); } },
        ] : [{ texto: T('Siguiente'), clase: 'btn-primario', accion: () => setTimeout(() => paso(i + 1), 120) }]);
      };
      setTimeout(() => { if (this.pantalla === 'p-menu' && $('modal').classList.contains('oculto')) paso(0); }, 450);
      return true;
    },
    /** v2.64 (13/12/2026): para el que ya jugaba, una vez: Retá a un amigo (lo pidió un jugador el 12/12). */
    novedades264() {
      const p = Estado.perfil;
      if (!p || (p.vistos && p.vistos.nov264)) return false;
      const jugo = (p.stats && p.stats.partidas > 0) || (p.arcade && p.arcade.partidas > 0);
      if (!jugo || String(p.creado) > '2026-12-13T12:00:00') return false;
      const marcar = () => { p.vistos = Object.assign({}, p.vistos, { nov264: true }); Estado.guardar(); };
      const botones = [{ texto: T('¡A jugar!'), clase: this.retoDisponible() ? 'btn-secundario' : 'btn-primario', accion: marcar }];
      if (this.retoDisponible()) botones.push({ texto: T('Retar a alguien'), clase: 'btn-primario', accion: () => { marcar(); setTimeout(() => this.abrirRetar({ entrada: 'novedad' }), 120); } });
      setTimeout(() => {
        if (this.pantalla !== 'p-menu' || !$('modal').classList.contains('oculto')) return;
        this.modal(`<h3>${T('¡NUEVO: RETÁ A UN AMIGO!')}</h3><div class="modal-silabo" data-pose="happy"></div><p>${T('Jugás 3 minutos y le mandás <b>tus mismas letras</b> a quien quieras, por link o adentro del juego.')}</p><p>${T('Juega con tu marca y se ven <b>frente a frente</b>. Sin poderes y sin tocar tu ranking.')}</p>`, botones);
      }, 450);
      return true;
    },
    /** v2.55 (11/11/2026): para el que ya subió la Torre o jugó un capítulo, una vez: estrellas y vidas que pesan. */
    novedades255() {
      const p = Estado.perfil;
      if (!p || (p.vistos && p.vistos.nov255)) return false;
      const jugo = (p.arcade && p.arcade.partidas > 0) || Object.keys(p.torre && p.torre.primera || {}).length > 0;
      if (!jugo || String(p.creado) > '2026-11-12T00:00:00') return false;
      const est = [1, 2, 3].map((i) => `<span class="${i === 1 ? 'on' : 'nueva'}">${WWIconos.html('estrella')}</span>`).join('');
      return this.pasosNovedad('nov255', [
        { t: T('¡ESTRELLAS EN LA TORRE!'), h: `<div class="estrellas-piso">${est}</div><p>${T('Cada piso tiene <b>3 estrellas</b>: una por el objetivo, otra por encontrar <b>un tercio de las palabras</b> y la tercera por llegar a <b>la mitad</b>.')}</p><p>${T('Cada estrella nueva da monedas, aunque repitas el piso. También en los capítulos de Aventura.')}</p>` },
        { t: T('LAS VIDAS PESAN'), h: `<div class="modal-silabo" data-pose="cast"></div><p>${T('Tenés 3 vidas por subida. <b>Si las perdés todas, volvés al piso 1</b>: ya no se arranca desde el último jefe.')}</p><p>${T('En los capítulos, lo mismo: sin vidas, el capítulo vuelve a empezar. Lo que ya ganaste (ranking, estrellas, monedas) queda.')}</p>` },
      ]);
    },
    /** Muestra novedades de a un paso; al terminar, las marca como vistas con su clave. */
    pasosNovedad(clave, pasos) {
      const p = Estado.perfil;
      const paso = (i) => {
        const s = pasos[i], ultimo = i === pasos.length - 1;
        this.modal(`<h3>${s.t}</h3>${s.h}<p class="modal-nota">${i + 1} / ${pasos.length}</p>`, [
          { texto: ultimo ? T('¡A jugar!') : T('Siguiente'), clase: 'btn-primario', accion: () => {
            if (ultimo) { p.vistos = Object.assign({}, p.vistos, { [clave]: true }); Estado.guardar(); }
            else setTimeout(() => paso(i + 1), 120);
          } },
        ]);
        document.querySelectorAll('#modal-caja .estrellas-piso .nueva').forEach((x, j) => { x.style.animationDelay = (400 + j * 420) + 'ms'; });
      };
      setTimeout(() => { if (this.pantalla === 'p-menu' && $('modal').classList.contains('oculto')) paso(0); }, 450);
      return true;
    },
    novedades244() {
      const p = Estado.perfil;
      if (!p || (p.vistos && p.vistos.nov244)) return false;
      const jugo = (p.stats && p.stats.partidas > 0) || (p.arcade && p.arcade.partidas > 0);
      if (!jugo || String(p.creado) > '2026-10-18T20:00:00') return false;
      const C = window.WWCampanas;
      const ilu = (id) => (C ? `<div class="novedad-ilu">${C.escena(id)}</div>` : '');
      const pasos = [
        { t: '¡LA TORRE CAMBIÓ!', h: `${ilu('torre')}<p>${T('Ahora tiene <b>20 pisos</b>, con <b>las mismas palabras para todos</b>, de la más fácil a la más difícil. Arriba de todo está la cima: ahí termina.')}</p>` },
        { t: 'CUENTA LA PRIMERA VEZ', h: `<div class="modal-silabo" data-pose="happy"></div><p>${T('El ranking de la Torre arranca de cero y cuenta lo que hacés <b>la primera vez</b> en cada piso. Podés volver a jugarla, pero ya no da monedas.')}</p><p>${T('Tu nivel, tus trajes y tus monedas quedan como estaban.')}</p>` },
        { t: 'NUEVO: AVENTURA', h: `${ilu('pradera')}<p>${T('La Torre ahora está en <b>Aventura</b>, en la barra de abajo. Es el capítulo gratis; después vienen nuevas regiones con Tomillo, Doña Lenta, Don Hornero y más.')}</p>` },
        { t: 'Y ADEMÁS', h: `<div class="modal-silabo" data-pose="happy"></div><p>${T('Valen los verbos con pronombre: <b>cuidala, decime, sentate</b>.')}</p><p>${T('Para borrar todas las letras, tocá la ✕ de la palabra o mantené apretado Borrar.')}</p>` },
      ];
      const paso = (i) => {
        const s = pasos[i], ultimo = i === pasos.length - 1;
        this.modal(`<h3>${T(s.t)}</h3>${s.h}<p class="modal-nota">${i + 1} / ${pasos.length}</p>`, [
          { texto: ultimo ? T('¡A jugar!') : T('Siguiente'), clase: 'btn-primario', accion: () => {
            if (ultimo) { p.vistos = Object.assign({}, p.vistos, { nov244: true }); Estado.guardar(); }
            else setTimeout(() => paso(i + 1), 120);
          } },
        ]);
      };
      setTimeout(() => { if (this.pantalla === 'p-menu' && $('modal').classList.contains('oculto')) paso(0); }, 450);
      return true;
    },

    verMago() {
      this.ponerLugar(null);
      this.hoy = WW.claveDia();
      this.pintarPerfil();
      this.pintarMagoPanel();
      this.mostrar('p-mago');
    },

    // ------------------------------------------------ Mi mago: Mis cosas · Logros · Números (lab/baul.html, opción A)
    /** Silabo con el traje puesto, en la tarjeta de arriba. */
    pintarMagoTarjeta() {
      const c = $('mago-tarjeta'), p = Estado.perfil; if (!c || !p) return;
      const v = Magos.PALETAS[p.sombrero] || Magos.PALETAS.turquesa;
      c.innerHTML = window.Silabo.mago(Object.assign({}, window.Silabo.OFICIAL, { colores: v.c, adorno: v.adorno, estilo: v.estilo, etapa: Magos.etapaPorNivel(p.nivel) }));
      this.pintarMagoPase();
    },
    /** La fila del Pase en Mi mago (v2.57): con el Pase, hasta cuándo va y se toca para gestionarlo; sin él, para sacarlo. */
    pintarMagoPase() {
      const b = $('mago-pase'); if (!b || !Estado.perfil) return;
      const pase = this.tienePase(), vende = this.playBilling || this.pagoWebDisponible();
      b.classList.toggle('oculto', !pase && !vende);
      b.classList.toggle('activo', pase);
      const e = pase && window.WWCompras && WWCompras.estadoPase(), d = e && e.expira ? new Date(e.expira) : null;
      const sub = pase ? (d && !isNaN(d) ? T('Activo hasta el {f}', { f: d.toLocaleDateString('es-AR') }) : T('Activo')) : T('Vidas sin límite, la Biblioteca entera y poderes libres');
      b.innerHTML = `<i class="sello-pase"></i><span class="mago-pase-txt"><b>${esc(T('Pase de Mago'))}</b><small>${esc(sub)}</small></span><em>${esc(pase ? T('Ver') : T('Sacarlo'))}</em>`;
    },
    /**
     * Mi mago A (lab/biblioteca.html, v2.71): la tienda como vidriera dorada, con tres trajes (el nuevo de la temporada
     * primero, marcado) y los poderes. Tocarla abre la tienda; lo que antes era "Mis cosas" está adentro, en "Lo tuyo".
     */
    pintarMagoPanel() {
      const vid = $('tg-vidriera'), p = Estado.perfil; if (!vid || !p) return;
      this.pintarMagoTarjeta();
      $('tg-monedas').textContent = p.monedas;
      const mini = (v) => window.Silabo.mago(Object.assign({}, window.Silabo.OFICIAL, { colores: v.c, adorno: v.adorno, estilo: v.estilo }));
      const nuevo = this.trajeNuevo() ? CONFIG.trajeTemporada : null;
      const ks = Object.entries(Magos.PALETAS).filter(([k, v]) => !this.tieneTraje(k) && (v.especial ? !(v.especial.desde && this.hoy < v.especial.desde) && !v.especial.apoyo : v.nivel > 1 && v.nivel <= 100))
        .sort(([ka, va], [kb, vb]) => (kb === nuevo) - (ka === nuevo) || (va.nivel || 0) - (vb.nivel || 0)).slice(0, 3);
      // si ya tiene todos, se muestran los suyos (la vidriera nunca queda vacía)
      const lista = ks.length ? ks : Object.entries(Magos.PALETAS).filter(([k]) => this.tieneTraje(k)).slice(0, 3);
      vid.innerHTML = lista.map(([k, v]) => `<div>${k === nuevo ? `<span class="tg-nuevo">${esc(T('nuevo'))}</span>` : ''}${mini(v)}<span>${esc(v.nombre)}</span></div>`).join('')
        + `<div class="tg-pod">${WWIconos.html('ojo')}<span>${esc(T('Poderes'))}</span></div>`;
    },
    /** La tienda, pestaña "Lo tuyo": los trajes (tocás y te lo ponés; lo que falta dice cómo se consigue) y las pociones. */
    renderLoTuyo(cont) {
      const p = Estado.perfil;
      const trajes = Object.entries(Magos.PALETAS).filter(([, v]) => v.nivel < 100 || v.especial);
      const mini = (v) => window.Silabo.mago(Object.assign({}, window.Silabo.OFICIAL, { colores: v.c, adorno: v.adorno, estilo: v.estilo }));
      const POC = [['pista', 'pista', 'Pistas'], ['tiempo', 'arena', 'Relojes'], ['ojo', 'ojo', 'Ojos'], ['escudo', 'escudo', 'Escudos'], ['vela', 'vela', 'Velas']];
      cont.innerHTML = `<h4 class="mis-cosas-cab">${esc(T('Pociones'))}</h4>
        <div class="mis-pociones">${POC.map(([k, ic, n]) => `<span title="${n}">${WWIconos.html(ic)}<b>x${p.inventario[k] || 0}</b></span>`).join('')}</div>
        <h4 class="mis-cosas-cab">${esc(T('Trajes'))}</h4>
        <p class="mis-cosas-nota" id="mis-cosas-nota">${esc(T('Tocá un traje para ponértelo.'))}</p>
        <div class="mis-trajes">${trajes.map(([k, v]) => {
          const tiene = this.tieneTraje(k);
          return `<button class="mi-traje ${tiene ? '' : 'bloq'} ${p.sombrero === k ? 'puesto' : ''}" data-k="${k}"><span class="mini-mago">${mini(v)}</span><b>${esc(v.nombre)}</b>${tiene ? '' : `<small>${v.especial ? v.especial.precio : 'NV ' + v.nivel}</small>`}</button>`;
        }).join('')}</div>`;
      WWIconos.pintar(cont);
      cont.querySelectorAll('.mi-traje').forEach((b) => b.addEventListener('click', () => {
        const k = b.dataset.k, v = Magos.PALETAS[k];
        if (this.tieneTraje(k)) {
          if (p.sombrero === k) { Audio.click(); $('mis-cosas-nota').textContent = `Ya tenés puesto ${v.nombre}.`; return; }
          this.ponerTraje(k);
          this.renderLoTuyo(cont);
          $('mis-cosas-nota').textContent = `¡Te pusiste ${v.nombre}!`;
          return;
        }
        Audio.click();
        $('mis-cosas-nota').innerHTML = `<b>${esc(v.nombre)}</b>: <span>${esc(v.especial ? T('se consigue en la tienda.') : T('llega solo en el nivel {n}, o lo adelantás con monedas.', { n: v.nivel }))}</span> <a href="#" id="mis-cosas-ver">Ver en la tienda ›</a>`;
        $('mis-cosas-ver').addEventListener('click', (e) => { e.preventDefault(); this.verEnTienda(k); });
      }));
    },
    /** Abre la tienda directo en ese traje (en grande, con su botón de comprar). */
    verEnTienda(k) {
      if (this._tiendaTab === 'tuyo' && $('tienda')) { this._tiendaTab = 'comprar'; this.renderTienda(); } else this.abrirTienda();
      setTimeout(() => {
        const fila = document.querySelector(`#tienda .tienda-item[data-k="${k}"]`);
        if (fila) { fila.scrollIntoView({ block: 'center' }); this.verTraje(k, fila); }
      }, 60);
    },

    /** Datos del mago en el inicio (barra de arriba, botón del desafío) y en Mi mago. */
    pintarPerfil() {
      const p = Estado.perfil;
      $('hud-nombre').textContent = p.nombre;
      const pase = this.tienePase();
      $('hud-titulo').textContent = WW.tituloNivel(p.nivel);
      $('hud-nivel').textContent = p.nivel;
      $('hud-yo').classList.toggle('con-pase', pase);
      document.body.classList.toggle('con-pase', pase);
      this.pintarNube();
      $('hud-monedas').textContent = p.monedas;
      const vende = this.playBilling || this.pagoWebDisponible();
      $('btn-pase-inicio').classList.toggle('oculto', pase || !vende);
      const nuevo = this.trajeNuevo();
      for (const id of ['hud-tienda-punto', 'tienda-punto']) $(id).classList.toggle('oculto', !nuevo);
      this.pintarAmigosPunto();   // v2.63: solicitudes de amistad esperando
      $('menu-nombre').textContent = p.nombre;
      $('menu-titulo').textContent = WW.tituloNivel(p.nivel);
      this.pintarXp('menu-xp-fill', 'menu-xp-txt', p.xp);
      $('menu-monedas').textContent = p.monedas;
      $('menu-racha').textContent = Estado.rachaVigente(this.hoy);
      const nv = p.inventario.vela || 0;
      $('menu-velas').innerHTML = nv ? WWIconos.html('vela') + (nv > 1 ? nv : '') : '';
      $('menu-logros').textContent = `${Object.keys(p.logros).length}/${Logros.LOGROS.length}`;
      const n = WW.numeroDia();
      const jugado = p.diarios[K(this.hoy)];
      const enCurso = enCursoAca(p) && p.enCurso.fecha === this.hoy && !jugado;
      $('btn-diario-titulo').textContent = jugado ? 'Desafío de hoy ✓' : enCurso ? 'Seguir el desafío' : 'Jugar el desafío';
      $('btn-diario').classList.toggle('hecho', !!jugado);
      $('btn-diario-sub').textContent = jugado ? `#${n} · ${jugado.rango} · ${jugado.puntos} pts` : enCurso ? `#${n} · en curso: tocá para seguir` : `Desafío #${n} · 3 minutos`;
      $('btn-diario-sub').dataset.amigos = '';
      if (!jugado && !enCurso) this.amigosJugaronHoy(n);
      $('btn-diario-estado').textContent = enCurso ? 'EN CURSO' : '';
      // v2.71 (inicio A): con el desafío hecho, el botón se achica a una fila (y el árbol gana lugar)
      $('btn-diario').classList.toggle('oculto', !!jugado);
      $('inicio-hecho').classList.toggle('oculto', !jugado);
      // v2.73 (lab/inicio-desafio.html, A): sin jugar, el desafío es el cartel del centro del árbol (con la racha) y el
      // nivel del árbol baja a un chip; jugado, el árbol vuelve a mandar
      $('inicio-arbol').classList.toggle('con-desafio', !jugado);
      $('ia-chip').classList.toggle('oculto', !!jugado);
      const rv = Estado.rachaVigente(this.hoy);
      $('btn-diario-racha').innerHTML = WWIconos.html('llama') + `<span>${esc(rv >= 2 ? T('Racha de {n} días', { n: rv }) : rv === 1 ? T('Racha de 1 día') : T('Empezá tu racha hoy'))}</span>`;
      if (jugado) {
        const man = new Date(); man.setHours(24, 0, 0, 0);
        $('inicio-hecho-txt').textContent = T('Desafío #{n} hecho · vuelve en {h} h', { n, h: Math.max(1, Math.ceil((man - Date.now()) / 3600000)) });
        $('inicio-hecho-pts').textContent = jugado.puntos;
      }
      this.renderMisiones();
      this.pintarInicioArbol();
      this.pintarBiblioInicio();
    },

    /**
     * El Gran Ceibo de cerca en el inicio (lab/biblioteca.html, inicio A): el camino alrededor de tu nivel, la región, las
     * vidas y el cartel que juega el que sigue. Silabo (el mago vivo del inicio) se para sobre el nivel que te toca.
     */
    pintarInicioArbol() {
      const zona = $('inicio-arbol'), p = Estado.perfil;
      if (!zona || !p || !window.WWArbol || !window.WWInicioArbol) return;
      let a; try { a = this.arbol(); } catch (e) { return; }
      const sig = a.nivel + 1;
      const amigos = this._amigosArbolInicio || [];
      const amigo = amigos.filter((x) => x.nivel > sig && x.nivel <= sig + 4).sort((x, y) => x.nivel - y.nivel)[0] || null;
      const d = WWInicioArbol.dibujar({ actual: sig, estrellas: a.estrellas || {}, amigo });
      $('ia-dibujo').innerHTML = d.svg;
      this._iaSil = d;
      let reg = null; try { reg = window.WWMapaArbol && WWMapaArbol.region(sig); } catch (e) { reg = null; }
      $('ia-region').innerHTML = `<span>${esc(reg && reg.nombre ? reg.nombre : T('Gran Ceibo'))}</span><b>· ${sig}</b>`;
      const pase = this.tienePase(), v = this.vidasArbol(), max = WWArbol.CONFIG.vidas.max;
      $('ia-vidas').innerHTML = pase ? `${WWIconos.html('corazon')}<b>∞</b>` : WWIconos.html('corazon').repeat(Math.max(0, Math.min(max, v.n))) + WWIconos.html('corazonVacio').repeat(Math.max(0, max - v.n));
      $('ia-nivel').textContent = T('Nivel {n}', { n: sig });
      $('ia-chip-txt').textContent = T('Nivel {n}', { n: sig });
      // abajo del nivel: un amigo cerca (el empujoncito social) o cuánto falta para el próximo guardián
      let sub = '';
      if (amigo) sub = T('{a} va {n} arriba', { a: String(amigo.nombre || 'Mago').split('#')[0], n: amigo.nivel - sig });
      else {
        for (let k = sig; k < sig + 40; k++) { let u = null; try { u = WWArbol.ubicar(k); } catch (e) { break; } if (u && u.esJefe) { sub = k === sig ? T('¡Te espera el guardián!') : T('Guardián en {n} niveles', { n: k - sig }); break; } }
      }
      $('ia-sub').textContent = sub;
      $('ia-sub').classList.toggle('oculto', !sub);
      this.ubicarSilaboInicio();
      if (!this._amigosArbolInicioPedido && window.WWArbolSocial && this.retoDisponible && this.retoDisponible()) this.amigosArbolInicio();
    },
    /** Silabo sobre el nivel actual: las cuentas del preserveAspectRatio "xMidYMax meet" del dibujo. */
    ubicarSilaboInicio() {
      const zona = $('inicio-arbol'), d = this._iaSil, m = $('mago-menu');
      if (!zona || !d || !m) return;
      const w = zona.clientWidth, h = zona.clientHeight; if (!w || !h) return;
      const [vx, vy, vw, vh] = d.vb, s = Math.min(w / vw, h / vh);
      const offX = (w - vw * s) / 2, offY = h - vh * s;
      const x = offX + (d.sil.x - vx) * s, y = offY + (d.sil.y - vy) * s;
      const ancho = Math.max(44, Math.min(76, 62 * s));
      m.style.width = ancho + 'px';
      m.style.left = (x - ancho / 2) + 'px';
      // los pies, un poco arriba del centro del nivel (el mago es ~1,2 veces más alto que ancho)
      m.style.top = (y - ancho * 1.12 - 6 * s) + 'px';
    },
    /** Los amigos con su nivel en el árbol (una vez por sesión; si no hay red o tabla, sin amigos y listo). */
    amigosArbolInicio() {
      this._amigosArbolInicioPedido = true;
      try {
        const r = WWArbolSocial.arbol && WWArbolSocial.arbol.amigos ? WWArbolSocial.arbol.amigos(this.claveNube()) : null;
        if (r && r.then) r.then((l) => { if (Array.isArray(l) && l.length) { this._amigosArbolInicio = l.filter((x) => x && Number(x.nivel) > 0).map((x) => ({ nombre: x.nombre, nivel: Number(x.nivel) })); if (this.pantalla === 'p-menu') this.pintarInicioArbol(); } }).catch(() => {});
      } catch (e) { /* sin amigos */ }
    },
    /** El botón de la Biblioteca en el inicio: lo que hay para hacer ahí hoy. */
    pintarBiblioInicio() {
      const em = $('biblio-inicio-em'), sub = $('biblio-inicio-sub'); if (!em || !Estado.perfil) return;
      const pase = this.tienePase(), q = this.libresQuedan();
      const ayer = WW.numeroDia() - 1;
      const pendientes = ayer >= 1 && !this.biblioJugado(ayer);
      sub.textContent = pase ? T('Todos los desafíos de antes, abiertos con tu Pase') : T('Los desafíos de antes y la partida libre');
      if (!pase && q > 0) { em.innerHTML = `${WWIconos.html('vela')}<span>${esc(T(q === 1 ? '1 libre hoy' : '{n} libres hoy', { n: q }))}</span>`; em.classList.remove('oculto'); }
      else if (pase && pendientes) { em.innerHTML = `<span>#${ayer}</span>`; em.classList.remove('oculto'); }
      else em.classList.add('oculto');
    },

    pintarXp(idFill, idTxt, xp, nivelForzado) {
      const n = nivelForzado || WW.nivelPorXp(xp);
      const a = WW.xpParaNivel(n), b = WW.xpParaNivel(n + 1);
      const pct = Math.max(0, Math.min(100, ((xp - a) / (b - a)) * 100));
      $(idFill).style.width = pct + '%';
      $(idTxt).textContent = `NV ${n} · ${xp - a}/${b - a} XP`;
    },

    // ============================================================ eventos
    eventos() {
      // iOS solo deja arrancar el audio en touchend/click (no en pointerdown) y lo vuelve a frenar tras una llamada o
      // el bloqueo: se escucha en cada toque hasta que el contexto corre, y otra vez si se interrumpe
      const destrabar = () => { if (Audio.necesitaToque()) Audio.despertar(); };
      for (const ev of ['touchend', 'click', 'keydown']) document.addEventListener(ev, destrabar, { passive: true, capture: true });

      $('btn-diario').addEventListener('click', () => { Audio.click(); this.jugarDiario(); });
      $('btn-arcade').addEventListener('click', () => { Audio.click(); this.verArbol(); });
      // inicio A (v2.71): el árbol abre el mapa; el cartel juega el nivel que sigue; la Biblioteca, abajo
      $('inicio-arbol').addEventListener('click', (e) => {
        if (e.target.closest('#btn-pase-inicio') || e.target.closest('#mago-menu') || e.target.closest('#btn-diario')) return;
        if (e.target.closest('#ia-cartel') || e.target.closest('#ia-chip')) return this.jugarNivel();
        Audio.click(); this.verArbol();
      });
      $('btn-biblio-inicio').addEventListener('click', () => { Audio.click(); this.verBiblioteca(); });
      window.addEventListener('resize', () => { if (this.pantalla === 'p-menu') this.ubicarSilaboInicio(); });
      $('mapa-jugar').addEventListener('click', () => {
        const t = this._torre; if (!t || $('mapa-jugar').disabled) return;
        Audio.click();
        if (t.pa) this.nuevaPartida('arcade', { piso: t.sig, continuar: true, usadas: t.pa.arcade.usadas });
        else this.nuevaPartida('arcade');
      });
      $('mapa-tienda').addEventListener('click', () => { Audio.click(); this.abrirTienda(); });
      // la tienda: Comprar | Lo tuyo (v2.71: lo que antes era "Mis cosas" en Mi mago)
      this.abrirTienda = (tab) => {
        if (this.trajeNuevo()) { Estado.perfil.tiendaVista = CONFIG.trajeTemporada; Estado.guardar(); }
        this._tiendaTab = tab === 'tuyo' ? 'tuyo' : 'comprar';
        this.modal(`<h3>TIENDA</h3><p class="tienda-saldo">TENÉS ${Estado.perfil.monedas} ${WWIconos.html('moneda')}</p><div class="tienda-tabs"><button data-tt="comprar">${esc(T('Comprar'))}</button><button data-tt="tuyo">${esc(T('Lo tuyo'))}</button></div><div class="tienda" id="tienda"></div>`, [{ texto: 'Listo', clase: 'btn-primario', accion: () => { this.pintarPerfil(); if (this.pantalla === 'p-mago') this.pintarMagoPanel(); } }]);
        $('modal-caja').querySelectorAll('[data-tt]').forEach((b) => b.addEventListener('click', () => { Audio.click(); this._tiendaTab = b.dataset.tt; this.renderTienda(); }));
        this.renderTienda();
      };
      $('mapa-salir').addEventListener('click', () => {
        Audio.click();
        const t = this._torre;
        if (!t || !t.pa || t.pa.arcade.cerrada) return this.verArbol();
        this.modal(`<h3>¿BAJAR DE LA TORRE?</h3><p>Tu subida queda guardada en el piso ${t.pa.arcade.piso}: la seguís cuando quieras.</p><p class="modal-nota">${esc(T('Si la terminás, la próxima arranca en el piso 1.'))}</p>`, [
          { texto: 'Guardar y salir', clase: 'btn-primario', accion: () => { this.guardarSubida(t.pa.arcade); this.irMenu(); } },
          { texto: 'Seguir subiendo', clase: 'btn-secundario' },
          { texto: 'Terminar la subida', clase: 'btn-peligro', accion: () => this.cerrarArcade(t.pa) },
        ]);
      });
      $('btn-biblioteca').addEventListener('click', () => { Audio.click(); this.verBiblioteca(); });
      // el reloj de Práctica se recuerda (de entrada, 3 minutos)
      // v2.63: el largo se marca y recién "¡A jugar!" arranca (antes tocar el largo arrancaba sin dejar cambiar el reloj)
      const resumenPractica = () => this.pintarRecordsPractica();
      const ponerLargo = (n) => {
        this.largoPractica = [7, 8, 9].includes(n) ? n : 7;
        document.querySelectorAll('#p-practica [data-largo]').forEach((b) => { const sel = Number(b.dataset.largo) === this.largoPractica; b.classList.toggle('sel', sel); b.setAttribute('aria-pressed', sel); });
        resumenPractica();
      };
      const ponerReloj = (on) => {
        $('practica-reloj').checked = on;
        document.querySelectorAll('.modo-op').forEach((b) => { const sel = (b.dataset.reloj === '1') === on; b.classList.toggle('sel', sel); b.setAttribute('aria-checked', sel); });
        if (this.largoPractica) resumenPractica();
      };
      try { ponerLargo(Number(localStorage.getItem('ww.practica.largo')) || 7); } catch (e) { ponerLargo(7); }
      try { ponerReloj(localStorage.getItem('ww.practica.reloj') !== '0'); } catch (e) { /* sin almacenamiento */ }
      document.querySelectorAll('.modo-op').forEach((b) => b.addEventListener('click', () => {
        Audio.click(); const on = b.dataset.reloj === '1'; ponerReloj(on);
        try { localStorage.setItem('ww.practica.reloj', on ? '1' : '0'); } catch (e) { /* sin almacenamiento */ }
      }));
      $('btn-rankings').addEventListener('click', () => { Audio.click(); this.verRankings(this.rankTab); });
      $('btn-stats').addEventListener('click', () => { Audio.click(); this.verEstadisticas(); });
      $('btn-logros').addEventListener('click', () => { Audio.click(); this.verLogros(); });
      // Mi mago A (v2.71): Ayuda lleva a las reglas (con el tutorial y "¿Qué te parece?" arriba)
      $('btn-ayuda').addEventListener('click', () => { Audio.click(); this.mostrar('p-ayuda'); });
      $('ayuda-tutorial').addEventListener('click', () => { Audio.click(); this.tutorial(); });
      // Mi mago → Amigos: con amigos, el ranking entre ustedes; sin amigos, invitar
      $('btn-amigos').addEventListener('click', () => { Audio.click(); this.panelAmigos('mago'); });
      $('btn-ajustes').addEventListener('click', () => { Audio.click(); this.verAjustes(); });
      $('btn-instalar').addEventListener('click', () => this.instalar());
      for (const id of ['btn-musica-menu', 'btn-musica-juego']) $(id).addEventListener('click', () => this.alternarMusica());
      $('btn-comentario').addEventListener('click', () => { Audio.click(); this.comentario(); });
      $('chip-racha').addEventListener('click', () => { Audio.click(); this.verVela(); });
      if (typeof Audio.vigilarVisibilidad === "function") Audio.vigilarVisibilidad();
      $('aj-instalar').addEventListener('click', () => this.instalar());
      $('aj-invitar').addEventListener('click', () => { Audio.click(); this.invitar(); });
      document.querySelectorAll('.btn-volver').forEach((b) => b.addEventListener('click', () => { Audio.click(); const v = b.dataset.volver; if (v === 'p-mago') this.verMago(); else if (v === 'p-logros') this.verLogros(); else if (v === 'p-biblioteca') this.verBiblioteca(); else this.irMenu(); }));
      $('tab-inicio').addEventListener('click', () => { Audio.click(); this.irMenu(); });
      $('tab-mago').addEventListener('click', () => { Audio.click(); this.verMago(); });
      $('hud-yo').addEventListener('click', () => { Audio.click(); this.verMago(); });
      $('btn-misiones').addEventListener('click', () => { Audio.click(); this.verMisiones(); });
      $('mago-tienda').addEventListener('click', () => { Audio.click(); this.abrirTienda(); });
      $('mago-pase').addEventListener('click', () => { Audio.click(); this.avisoPase(); });
      // Ayuda → botón de arrepentimiento (Res. 424/2020): con el Pase de Mercado Pago lleva a su gestión; si no, al mail
      $('btn-arrepentimiento').addEventListener('click', () => { Audio.click(); if (this.tienePase()) this.gestionPase(); else this.ayudaPago(true); });
      $('btn-ayuda-pago').addEventListener('click', () => { Audio.click(); this.ayudaPago(); });
      $('hud-monedas-btn').addEventListener('click', () => { Audio.click(); this.abrirTienda(); });
      $('btn-pase-inicio').addEventListener('click', () => { Audio.click(); this.avisoPase(); });

      document.querySelectorAll('#p-practica [data-largo]').forEach((b) => b.addEventListener('click', () => {
        Audio.click(); ponerLargo(Number(b.dataset.largo));
        try { localStorage.setItem('ww.practica.largo', String(this.largoPractica)); } catch (e) { /* sin almacenamiento */ }
      }));
      $('practica-jugar').addEventListener('click', () => {
        Audio.click();
        this.nuevaPartida('practica', { largo: this.largoPractica || 7, reloj: $('practica-reloj').checked });
      });
      // rama retos: las entradas a la hoja "Retar" (v2.71: el resultado de cada partida, el árbol, Amigos y la Biblioteca)
      $('inicio-hecho').addEventListener('click', () => { Audio.click(); this.jugarDiario(); });
      $('btn-retar').addEventListener('click', () => { Audio.click(); this.retarDesdeResultado(); });
      // v2.72 (lab/retencion-arbol.html, A): el primer día, el resultado del desafío sigue directo al nivel 1 del Gran Ceibo
      $('btn-res-ceibo').addEventListener('click', () => {
        const p = Estado.perfil;
        if (!p) return;
        this.evento('arbol_invita', { dato: 'boton' });
        p.vistos = Object.assign({}, p.vistos, { invitaArbol: this.hoy, arbolIntro: true }); Estado.guardar();
        $('btn-res-ceibo').classList.add('oculto');
        if ($('toast-racha')) $('toast-racha').remove();   // el aviso de la racha es del resultado: en el nivel taparía "Terminar"
        this.jugarNivel(1);
      });

      // juego
      $('fichas').addEventListener('click', (e) => {
        const f = e.target.closest('.ficha');
        if (f && !f.classList.contains('usada')) this.elegirFicha(Number(f.dataset.idx));
      });
      $('palabra-actual').addEventListener('click', (e) => {
        if (e.target.closest('.borrar-todo')) { this.borrarTodo(); return; }
        const l = e.target.closest('.letra-actual');
        if (l) this.quitarLetra(Number(l.dataset.pos));
      });
      // Borrar: un toque saca la última letra; mantenerlo apretado las saca todas (también la ✕ de la palabra)
      let tBorrar = null, largo = false;
      const soltar = () => { clearTimeout(tBorrar); tBorrar = null; };
      $('btn-borrar').addEventListener('pointerdown', () => { largo = false; soltar(); tBorrar = setTimeout(() => { largo = true; this.borrarTodo(); }, 450); });
      ['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => $('btn-borrar').addEventListener(ev, soltar));
      $('btn-borrar').addEventListener('click', () => { if (largo) { largo = false; return; } this.quitarLetra(); });
      $('btn-mezclar').addEventListener('click', () => this.mezclar());
      $('btn-enviar').addEventListener('click', () => this.enviar());
      $('btn-salir').addEventListener('click', () => this.pedirSalir());
      $('btn-saltar-guia').addEventListener('click', () => { Audio.click(); if (this.partida) this.evento('abandono', this.datosPartida(this.partida)); this.terminarGuia(true); });
      $('btn-terminar').addEventListener('click', () => this.pedirTerminar());
      document.querySelectorAll('.poder').forEach((b) => b.addEventListener('click', () => this.usarPoder(b.dataset.poder)));
      document.addEventListener('keydown', (e) => this.tecla(e));

      // resultado
      $('btn-compartir').addEventListener('click', () => this.compartir());
      $('btn-ver-palabras').addEventListener('click', () => { Audio.click(); $('res-palabras').classList.toggle('oculto'); });
      $('btn-otra').addEventListener('click', () => {
        Audio.click();
        const r = this.resultadoActual;
        if (!r) return this.irMenu();
        if (r.modo === 'arcade') this.nuevaPartida('arcade');
        else if (r.modo === 'practica') this.nuevaPartida('practica', r.opts);
        else if (r.modo === 'archivo') this.verDesafio(r.numero);
        else this.irMenu();
      });
      $('btn-res-menu').addEventListener('click', () => { Audio.click(); this.irMenu(); });

      // rankings
      document.querySelectorAll('#tabs-ranking .tab').forEach((t) => t.addEventListener('click', () => { Audio.click(); this.verRankings(t.dataset.tab); }));
      document.querySelectorAll('#rk-alcance button').forEach((b) => b.addEventListener('click', () => { Audio.click(); this.verRankings(this.rankTab === 'local' ? 'hoy' : this.rankTab, b.dataset.a); }));

      // ajustes
      // el selector aparece cuando hay más de un idioma listo
      $('aj-idioma').closest('.idioma-fila').classList.toggle('oculto', window.WWI18n.disponibles.length < 2);
      $('aj-idioma').querySelectorAll('option').forEach((o) => { o.hidden = !window.WWI18n.disponibles.includes(o.value); });
      $('aj-idioma').value = window.WWI18n.idioma;
      // privacidad y términos en el idioma del juego
      const PAGINAS = { en: ['privacy.html', 'terms.html'], pt: ['privacidade.html', 'termos.html'] }[window.WWI18n.idioma];
      if (PAGINAS) document.querySelectorAll('#p-ajustes a[href="privacidad.html"], #p-ajustes a[href="terminos.html"]').forEach((a) => { a.href = a.getAttribute('href') === 'privacidad.html' ? PAGINAS[0] : PAGINAS[1]; });
      $('aj-idioma').addEventListener('change', (e) => { Audio.click(); Estado.guardar(); window.WWI18n.cambiar(e.target.value); });
      $('aj-recordatorio').addEventListener('change', (e) => { Audio.click(); this.cambiarRecordatorio(e.target.value === '' ? null : Number(e.target.value)); });
      $('aj-sonido').addEventListener('change', (e) => { Estado.perfil.ajustes.sonido = e.target.checked; Audio.setSonido(e.target.checked); Estado.guardar(); Audio.click(); });
      $('aj-musica').addEventListener('change', (e) => { Estado.perfil.ajustes.musica = e.target.checked; Audio.setMusica(e.target.checked); Estado.guardar(); this.pintarMusica(); });
      $('aj-letra').addEventListener('change', (e) => { Audio.click(); Letra.guardar(Number(e.target.value)); });
      $('aj-vibracion').addEventListener('change', (e) => { Estado.perfil.ajustes.vibracion = e.target.checked; Estado.guardar(); });
      $('aj-grilla').addEventListener('change', (e) => { Estado.perfil.ajustes.grilla = e.target.checked; Estado.guardar(); });
      $('aj-nombre').addEventListener('click', () => this.cambiarNombre());
      $('menu-nombre-btn').addEventListener('click', () => this.cambiarNombre());
      // el tutorial vive solo en Mi mago → Ayuda (v2.71: estaba repetido en Ajustes)
      $('aj-exportar').addEventListener('click', () => this.exportar());
      $('aj-borrar').addEventListener('click', () => {
        if (this.tieneCuenta()) return this.borrarCuenta();
        this.modal(`<h3>¿BORRAR A ${esc(Estado.perfil.nombre).toUpperCase()}?</h3><p>Se pierde todo el progreso de este mago en este dispositivo${Ranking.activo() ? ' y sus resultados en el ranking mundial' : ''}.</p>`, [
          { texto: 'Cancelar', clase: 'btn-secundario' },
          { texto: 'Borrar', clase: 'btn-peligro', accion: () => { if (Ranking.activo()) Ranking.borrar(this.claveNube()); Estado.borrar(Estado.perfil.nombre); this.renderPerfiles(); this.mostrar('p-titulo'); } },
        ]);
      });
      $('btn-cuenta-entrar').addEventListener('click', () => { Audio.despertar(); this.entrarCuenta(null); });

      window.addEventListener('beforeunload', (e) => {
        if (this.partida && !this.partida.terminada && (this.partida.modo === 'diario' || (this.partida.modo === 'reto' && this.partida.opts.reto))) { e.preventDefault(); e.returnValue = ''; }
      });
      document.addEventListener('visibilitychange', () => {
        const pa = this.partida; if (!pa || pa.terminada) return;
        if (pa.modo !== 'diario' && pa.modo !== 'reto' && pa.deadline && !pa.congelado) {   // el reto, como el desafío: el reloj no se frena
          if (document.hidden) pa.pausaDesde = Date.now();
          else if (pa.pausaDesde) { pa.deadline += Date.now() - pa.pausaDesde; pa.pausaDesde = 0; }
        }
        if (!document.hidden) this.tic();
      });
    },

    tecla(e) {
      if (this.pantalla !== 'p-juego' || !this.partida || this.partida.terminada) return;
      if (!$('modal').classList.contains('oculto')) return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = e.key;
      if (k === 'Enter') { e.preventDefault(); this.enviar(); }
      else if (k === 'Backspace') { e.preventDefault(); this.quitarLetra(); }
      else if (k === ' ') { e.preventDefault(); this.mezclar(); }
      else if (k === 'Escape') { e.preventDefault(); this.limpiarSeleccion(); }
      else if (k.length === 1) {
        const l = WW.normalizar(k);
        if (!/^[a-zñ]$/.test(l)) return;
        e.preventDefault();
        const pa = this.partida;
        const idx = pa.orden.find((i) => !pa.fichas[i].usada && pa.fichas[i].l === l && !this.tapada(pa, i));
        if (idx != null) this.elegirFicha(idx);
        else { Audio.borrar(); this.globo('Esa letra no está', 'mal'); }
      }
    },

    // ============================================================ misiones diarias
    renderMisiones() {
      const m = Estado.misionesHoy(this.hoy);
      const cont = $('misiones-lista');
      cont.innerHTML = '';
      for (const x of m.lista) {
        const d = document.createElement('div');
        d.className = 'mision' + (x.hecha ? ' hecha' : '') + (x.temporada ? ' de-temporada' : '');
        const pct = Math.min(100, (x.progreso / x.meta) * 100);
        d.innerHTML = `<span class="mision-icono">${iconoMision(x)}</span><div class="mision-info">${x.temporada ? `<small class="mision-tag">De temporada · +1 ${esc((temporadaPorId(x.temporada) || {}).unidad || 'flor')}</small>` : ''}<span class="mision-texto">${esc(x.texto)}</span><div class="mision-barra"><div style="width:${pct}%"></div></div></div><span class="mision-n">${x.hecha ? '✓' : `${Math.min(x.progreso, x.meta)}/${x.meta}`}</span>`;
        cont.appendChild(d);
      }
      const comunes = m.lista.filter((x) => !x.temporada), hechas = comunes.filter((x) => x.hecha).length;
      $('misiones-puntos').innerHTML = m.lista.map((x) => `<i class="${x.hecha ? 'ok' : ''}${x.temporada ? ' flor' : ''}"></i>`).join('');
      $('misiones-estado').innerHTML = hechas === comunes.length ? '¡TODAS!' : `${hechas}/${comunes.length} · ${WWIconos.html('moneda')}${WW.RECOMPENSA_MISION.monedas} c/u`;
      const t = WW.temporadaDe(new Date()), pie = $('misiones-temporada');
      if (pie) {
        pie.classList.toggle('oculto', !t);
        if (t) {
          const f = this.floresTemporada(), dias = Math.max(0, Math.round((new Date(t.hasta + 'T12:00:00') - new Date(this.hoy + 'T12:00:00')) / 864e5));
          pie.innerHTML = `<b>${esc(t.nombre)}</b><div class="mision-barra"><div style="width:${Math.min(100, f / t.flores * 100)}%"></div></div><small>${f >= t.flores ? esc(t.fin) : `${f}/${t.flores} ${esc(t.piezas)} · ${dias === 0 ? 'último día' : dias === 1 ? 'queda 1 día' : `quedan ${dias} días`}`}</small>`;
        }
      }
      Estado.guardar();
    },

    floresTemporada() {
      const t = WW.temporadaDe(new Date()), p = Estado.perfil;
      return t && p.temporadas && p.temporadas[t.id] ? p.temporadas[t.id].flores || 0 : 0;
    },
    /** Misión de temporada cumplida: una flor; con todas, el premio (una sola vez). */
    sumarFlor() {
      const t = WW.temporadaDe(new Date()), p = Estado.perfil;
      if (!t) return;
      const reg = (p.temporadas = p.temporadas || {})[t.id] = p.temporadas[t.id] || { flores: 0, premio: false };
      reg.flores += 1;
      setTimeout(() => { Audio.mision(); this.toast(`<span>${iconoTemporada(t)}</span><div><b>${esc(t.pieza)}</b><br><small>${reg.flores}/${t.flores} ${esc(t.de)} ${esc(t.nombre)}</small></div>`, 'logro'); }, 400);
      if (reg.flores >= t.flores && !reg.premio) {
        reg.premio = true;
        Estado.sumarMonedas(t.premio);
        setTimeout(() => this.toast(`<span>${iconoTemporada(t)}</span><div><b>${esc(t.fin)}</b><br><small>+${t.premio} ${WWIconos.html('moneda')}</small></div>`, 'logro'), 1800);
      }
    },

    /** Registra progreso de misiones. `valor` suma, o es el máximo alcanzado si la misión es de tipo máximo. */
    mision(evento, valor) {
      const p = Estado.perfil;
      const m = Estado.misionesHoy(this.hoy);
      let cambio = false;
      for (const x of m.lista) {
        if (x.hecha || x.evento !== evento) continue;
        x.progreso = x.maximo ? Math.max(x.progreso, valor) : x.progreso + (valor || 1);
        if (x.progreso >= x.meta && x.temporada) {
          x.hecha = true; cambio = true;
          this.sumarFlor();
        } else if (x.progreso >= x.meta) {
          x.hecha = true; cambio = true;
          p.stats.misiones = (p.stats.misiones || 0) + 1;
          Estado.sumarMonedas(WW.RECOMPENSA_MISION.monedas);
          Estado.sumarXp(WW.RECOMPENSA_MISION.xp);
          setTimeout(() => { Audio.mision(); this.toast(`<span>${iconoMision(x)}</span><div><b>Misión cumplida</b><br><small><span>${esc(x.texto)}</span> · +${WW.RECOMPENSA_MISION.monedas} ${WWIconos.html('moneda')} +${WW.RECOMPENSA_MISION.xp} XP</small></div>`, 'logro'); }, 400);
        }
      }
      if (cambio && !m.bonus && m.lista.filter((x) => !x.temporada).every((x) => x.hecha)) {
        m.bonus = true;
        Estado.sumarMonedas(WW.BONUS_TODAS_MISIONES);
        setTimeout(() => this.toast(`<span>🎉</span><div><b>¡Las tres misiones!</b><br><small>Bonus +${WW.BONUS_TODAS_MISIONES} ${WWIconos.html('moneda')}</small></div>`, 'logro'), 1500);
      }
      if (cambio) { this.anunciarLogros(Logros.evaluar(p, { tipo: 'mision' })); Estado.guardar(); }
    },

    // ============================================================ diario en curso (reanudar o cerrar)
    revisarEnCurso() {
      const p = Estado.perfil;
      const c = enCursoAca(p);
      if (!c) return;
      if (p.diarios[K(c.fecha)]) { p.enCurso = null; Estado.guardar(); return; }
      if (c.fecha === this.hoy && Date.now() < c.deadline) {
        const seg = Math.ceil((c.deadline - Date.now()) / 1000);
        this.modal(`<h3>DESAFÍO EN CURSO</h3><div class="modal-silabo" data-pose="cast"></div><p>Dejaste el desafío #${c.numero} empezado: ${c.encontradas.length} palabras y ${c.puntos} pts. Quedan ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}.</p>`, [
          { texto: '¡Seguir!', clase: 'btn-primario', accion: () => this.nuevaPartida('diario', { reanudar: c }) },
        ]);
      } else {
        this.cerrarDiarioGuardado(c);
      }
    },

    cerrarDiarioGuardado(c) {
      const p = Estado.perfil;
      const nucleo = this.dic.nucleo(this.dic.derivables(c.base), c.base);
      const totalPuntos = this.dic.totalPosible(nucleo, c.base);
      const fams = new Set();
      const base = c.encontradas.reduce((t, w) => t + this.dic.puntos(w, c.base, fams), 0);
      const pct = totalPuntos ? (base / totalPuntos) * 100 : 0;
      const rango = WW.rangoPorPct(pct);
      p.diarios[K(c.fecha)] = { numero: c.numero, palabra: c.base, puntos: c.puntos, pct: Math.round(pct * 10) / 10, rango: rango.nombre, encontradas: c.encontradas.slice(), total: nucleo.size, totalPuntos, combo: c.combo || 0, fecha: c.fecha };
      Estado.registrarRacha(c.fecha);
      const ri = WW.RANGOS.indexOf(rango);
      const nv = Estado.sumarXp(Math.round(c.puntos * 1.5 + ri * 10));
      if (nv.subio) this.nivelPendiente = nv.despues;
      Estado.sumarMonedas(c.encontradas.length + ri * 4);
      p.stats.partidas += 1;
      if (c.fecha === WW.claveDia()) this.mision('diario', 1);
      p.enCurso = null;
      Estado.guardar();
      this.toast(`${WWIconos.html('calendario')} El desafío #${c.numero} se cerró con ${c.puntos} pts (${rango.nombre}).`);
      if (c.fecha === this.hoy) this.irMenu();
    },

    guardarEnCurso() {
      const pa = this.partida, p = Estado.perfil;
      if (!pa || pa.modo !== 'diario') return;
      p.enCurso = { fecha: this.hoy, idioma: IDIOMA_DATOS, base: pa.base, numero: pa.numero, encontradas: pa.encontradas.slice(), deadline: pa.deadline, puntos: pa.puntos, combo: pa.mejorCombo };
      Estado.guardar();
    },

    // ============================================================ partidas
    jugarDiario() {
      // sin mago cargado (13/12/2026, un caso desde el título): se vuelve a cargar o se queda en el inicio
      if (!Estado.perfil && !Estado.cargar()) {
        if (window.WWReportes && WWReportes.error) WWReportes.error('Diagnóstico: desafío sin mago', { pantalla: this.pantalla, magos: Object.keys(Estado.todos()).length, nulo: Estado.ultimoNulo || null });
        this.renderPerfiles(); return this.mostrar('p-titulo');
      }
      const p = Estado.perfil;
      this.hoy = WW.claveDia();
      const hecho = p.diarios[K(this.hoy)];
      if (hecho) { this.mostrarResultadoGuardado(hecho); return; }
      if (enCursoAca(p) && p.enCurso.fecha !== this.hoy && !p.diarios[K(p.enCurso.fecha)]) this.cerrarDiarioGuardado(p.enCurso);
      if (enCursoAca(p) && p.enCurso.fecha === this.hoy) {
        if (Date.now() < p.enCurso.deadline) return this.nuevaPartida('diario', { reanudar: p.enCurso });
        return this.cerrarDiarioGuardado(p.enCurso);
      }
      this.nuevaPartida('diario');
    },

    elegirBase(modo, opts) {
      if (modo === 'diario') {
        const { numero, desafio } = WW.palabraDelDia(this.pool);
        return { base: desafio.p, numero };
      }
      if (modo === 'archivo') {
        const { numero, desafio } = WW.palabraDelDia(this.pool, opts.fecha);
        return { base: desafio.p, numero };
      }
      if (opts.guia) return { base: LOCAL.guia };
      // rama retos: el que recibe juega la palabra del reto; tu marca, una nueva del largo elegido (nunca la de hoy)
      if (modo === 'reto') return opts.base ? { base: opts.base } : this.elegirBase('practica', { largo: opts.largo || 7 });
      const deHoy = WW.palabraDelDia(this.pool).desafio.p;
      if (modo === 'practica') {
        const cands = this.pool.filter((c) => c.l === (opts.largo || 7) && c.p !== deHoy);
        // v2.46: no repetir las que salieron hace poco (un jugador con muchas horas veía las mismas seguido)
        const clave = 'ww.recientes.' + ((window.WWI18n && WWI18n.idioma) || 'es');
        let rec = [];
        try { rec = JSON.parse(localStorage.getItem(clave) || '[]'); } catch (e) { rec = []; }
        const tope = Math.floor(cands.length * .7), vistas = new Set(rec.slice(-tope));
        const libres = cands.filter((c) => !vistas.has(c.p));
        const base = azar(libres.length ? libres : cands.length ? cands : this.pool).p;
        try { rec.push(base); localStorage.setItem(clave, JSON.stringify(rec.slice(-300))); } catch (e) { /* sin almacenamiento */ }
        return { base };
      }
      // arcade: las 20 palabras fijas de la Torre Arcana (tools/build-torre.js), las mismas para todos
      const piso = opts.piso || 1;
      // el Gran Ceibo: una palabra fija por nivel (data/arbol.js); pasado el final de la lista, vuelve a empezar.
      // ref: el total de referencia suavizado de su tramo (data/arbol-ref.js), para que el objetivo suba parejo
      if (opts.arbol && window.WW_ARBOL && WW_ARBOL.length) return { base: WW_ARBOL[(piso - 1) % WW_ARBOL.length], ref: WWArbol.refDe(piso, window.WW_ARBOL_REF) };
      // capítulo de Aventura: sus 6 palabras fijas (tools/build-capitulos.js)
      if (opts.cap && window.WW_CAPITULOS && WW_CAPITULOS[opts.cap]) { const L = WW_CAPITULOS[opts.cap]; return { base: L[Math.min(piso, L.length) - 1] }; }
      const FIJAS = window.WW_TORRE;
      if (FIJAS && FIJAS.length) return { base: FIJAS[Math.min(piso, FIJAS.length) - 1] };
      let cands;
      if (opts.jefe) cands = this.pool.filter((c) => c.l >= 8 && c.n >= 60);
      else if (piso <= 3) cands = this.pool.filter((c) => c.l === 7 && c.n >= 50);
      else if (piso <= 7) cands = this.pool.filter((c) => c.l <= 8 && c.n >= 40);
      else if (piso <= 12) cands = this.pool.filter((c) => c.l >= 8);
      else cands = this.pool.filter((c) => c.l >= 8 && c.n <= 90);
      if (!cands.length) cands = this.pool;
      // Torre pareja: solo palabras con un total cerca de la mediana del tramo (±15 %),
      // así el mismo piso pide lo mismo sin importar qué palabra toque (docs/AUDITORIA.md)
      const TOT = window.WW_TOTALES;
      let ref = null;
      if (TOT) {
        const vs = cands.map((c) => TOT[c.p]).filter(Boolean).sort((a, b) => a - b);
        const med = vs[vs.length >> 1];
        const banda = cands.filter((c) => TOT[c.p] >= med * .85 && TOT[c.p] <= med * 1.15);
        if (banda.length >= 20) { cands = banda; ref = med; }
      }
      const usadas = opts.usadas || [];
      const libres = cands.filter((c) => !usadas.includes(c.p) && c.p !== deHoy);
      return { base: azar(libres.length ? libres : cands).p, ref };
    },

    nuevaPartida(modo, opts) {
      if (this.sinMago()) return;
      opts = opts || {};
      const p = Estado.perfil;
      if (!opts.continuar) this.nivelSesion = p.nivel;
      if (!p.tutorial && !opts.guia && !opts.reto) {
        // la primera vez se aprende jugando (v2.41, lab/primera-partida.html, opción A); el carrusel queda en "Cómo jugar"
        if (LOCAL.guia) return this.empezarGuia(modo, opts);
        return this.tutorial(() => { p.tutorial = true; Estado.guardar(); this.nuevaPartida(modo, opts); });
      }
      if (!opts.guia && !opts.reanudar && !opts.continuar) this.metrica('inicio');
      // la partida libre (v2.71): sin el Pase, CONFIG.biblioteca.libreGratisDia por día (o un video = una partida).
      // La marca de un reto ("Jugar para retar", desde cualquier resultado) no la gasta: es para mandar
      if (modo === 'practica' && !opts.tutorial) {
        if (this.libresQuedan() <= 0) { if (this.pantalla !== 'p-practica') this.mostrar('p-biblioteca'); return this.avisoPracticas(); }
        this.practicasHoy().n += 1; Estado.guardar();
      }
      // un desafío de la Biblioteca cerrado (por ejemplo, se venció el Pase con la pantalla abierta) no arranca
      if (modo === 'archivo' && opts.fecha && !this.biblioLibre(WW.numeroDia(opts.fecha))) { this.verDesafio(WW.numeroDia(opts.fecha)); return; }
      if (this.partida && this.partida.timer) clearInterval(this.partida.timer);
      // el Gran Ceibo (v2.70) usa este mismo motor con arcade.arbol: cada nivel es una partida suelta (sin subida ni tanda)
      const arbol = modo === 'arcade' && !!opts.arbol && !!window.WWArbol;
      const piso = modo === 'arcade' ? (arbol ? Math.max(1, opts.nivel | 0) : opts.piso || 1) : 0;
      const cap = modo === 'arcade' && opts.cap && !arbol ? this.datosCap(opts.cap) : null;
      const jefe = modo === 'arcade' && (cap ? piso === cap.pisos : arbol ? WWArbol.ubicar(piso).esJefe : WW.esPisoJefe(piso));
      // las reglas del jefe salen de un capítulo: el del capítulo que se juega o, en el árbol, el que toca en esa estación
      const jefeCap = !jefe ? null : cap ? cap.id : arbol ? WWArbol.ubicar(piso).jefe : null;
      const capJefe = jefeCap ? this.datosCap(jefeCap) : null;
      let base, numero, ref;
      if (opts.reanudar) { base = opts.reanudar.base; numero = opts.reanudar.numero; }
      else ({ base, numero, ref } = this.elegirBase(modo, Object.assign({}, opts, { piso, jefe })));
      const derivables = this.dic.derivables(base);
      let nucleo = this.dic.nucleo(derivables, base);   // las extra valen, pero no se exigen
      let totalPuntos = this.dic.totalPosible(nucleo, base);
      // Gran Ceibo, pasado el final de las palabras: la misma base con otra regla (cinco, dorada, sinVocal, reloj)
      const vari = arbol ? this.varianteArbol(piso, base, nucleo) : null;
      if (vari) { nucleo = vari.nucleo; totalPuntos = vari.total; }
      const fichas = (vari ? vari.letras : base).split('').map((l) => ({ l, usada: false }));
      let tiempo = null;
      if (modo === 'diario' || modo === 'archivo') tiempo = CONFIG.diario.tiempo;
      else if (modo === 'reto') tiempo = opts.restante || CONFIG.diario.tiempo;
      else if (modo === 'arcade') tiempo = Math.round((jefe ? CONFIG.arcade.tiempoJefe : CONFIG.arcade.tiempo) * (vari ? vari.tiempo : 1));
      else if (opts.reloj) tiempo = CONFIG.practica.tiempo;

      const anterior = !arbol && this.partida && this.partida.modo === 'arcade' && modo === 'arcade' && opts.continuar && !this.partida.arcade.arbol && (this.partida.arcade.cap || null) === (opts.cap || null) ? this.partida.arcade : null;
      let objetivo = 0;
      if (arbol) {
        // Gran Ceibo: un porcentaje que sube suave con el nivel, sobre el total de referencia de su tramo (game/js/arbol.js)
        objetivo = WWArbol.objetivo(piso, { total: vari ? this.dic.totalPosible(this.dic.nucleo(derivables, base), base) : totalPuntos, ref, jefe });
        if (vari) objetivo = WWArbol.objetivoVariante(objetivo, vari);
      } else if (modo === 'arcade') {
        // el objetivo sale del total típico del tramo, no del de la palabra que tocó
        // crece más despacio y con techo: más arriba la dificultad la ponen las palabras (docs/ECONOMIA.md)
        // un capítulo de Aventura arranca como el medio de la Torre (piso 6 del capítulo ≈ piso 13)
        const pisoEq = cap ? 4 + piso * 1.5 : piso;
        objetivo = Math.round((ref || totalPuntos) * Math.min(0.27, 0.085 + 0.0095 * pisoEq));
        if (jefe) objetivo += 8;
        objetivo = Math.max(12, Math.min(Math.round(totalPuntos * 0.5), objetivo));
      }

      this.partida = {
        modo, opts, base, numero, derivables, nucleo, total: nucleo.size, nEnc: 0, extras: 0, totalPuntos,
        fichas, orden: WW.mezclar(fichas.map((_, i) => i)), seleccion: [],
        encontradas: [], encontradasSet: new Set(), familias: new Set(), puntos: 0, puntosBase: 0, puntosPiso: 0,
        combo: 0, mejorCombo: 0, ultimoAcierto: 0,
        tiempoTotal: tiempo, deadline: tiempo ? Date.now() + tiempo * 1000 : null, restante: tiempo, timer: null,
        inicio: Date.now(), terminada: false, pistas: [], ojos: new Set(), escudo: false,
        rangoIdx: 0, monedasGanadas: 0, mejorPalabra: '',
        arcade: modo === 'arcade' ? (anterior || { piso: 1, vidas: opts.vidas || CONFIG.arcade.vidas, puntajeTotal: 0, palabrasTotal: 0, usadas: [], monedas: 0, jefes: 0, cap: (!arbol && opts.cap) || null, arbol }) : null,
        objetivo, jefe, jefeCap, nombreJefe: jefe ? (capJefe ? T(capJefe.jefe) : WW.nombreJefe(piso)) : '',
        // el Viento Ladrón (jefe de la Pradera): cada 20 s tapa una letra de las fichas durante 6 s
        rafaga: jefeCap === 'pradera' ? { prox: Date.now() + 14000, idx: null, fin: 0, aviso: false }
          : jefeCap === 'umbria' ? { prox: Date.now() + 8000, idx: null, fin: 0, aviso: false, cada: 24000 } : null,
        // la Niebla Muda (jefa de la Laguna): cada 12 s empaña una letra (hasta 3) y cada palabra que encontrás despeja una
        niebla: jefeCap === 'laguna' ? { prox: Date.now() + 10000, tapadas: [], aviso: false }
          : jefeCap === 'umbria' ? { prox: Date.now() + 16000, tapadas: [], aviso: false, cada: 24000 } : null,
        // la Gran Polilla (Robledal): cada 15 s apaga la luz 4 s (las letras no se ven, pero se pueden tocar)
        apagon: jefeCap === 'robledal' || jefeCap === 'umbria' ? { prox: Date.now() + (jefeCap === 'umbria' ? 24000 : 12000), fin: 0, cada: jefeCap === 'umbria' ? 24000 : 15000, dura: 4000 } : null,
        // la Ventisca (Cumbres): si pasan 8 s sin encontrar nada, te roba 3 s de reloj
        ventisca: jefeCap === 'cumbres' ? { ultimo: Date.now() + 4000 } : null,
        // el Horno Frío (Pueblito): las palabras de 3 letras no le hacen daño
        hornoFrio: jefeCap === 'pueblito',
      };
      const pa = this.partida;
      pa.variante = vari;
      // el primer desafío de un mago nuevo (lab/primer-desafio.html, A + B, Owen 13/12/2026): si se traba 20 s, Silabo
      // da una pista (hasta 3) y arriba hay tres metas chicas. Antes, 1 de cada 5 nuevos cerraba el primer desafío a la mitad.
      if (modo === 'diario' && !Object.keys(p.diarios || {}).length) pa.primera = { pistas: 0, desde: Date.now(), metas: [3, 6, 9], alento: false };
      if (pa.arcade) { pa.arcade.piso = piso; pa.arcade.usadas.push(base); if (!cap && !arbol) this.guardarSubida(pa.arcade, piso); }
      if (arbol) this.arbolEmpieza(pa);
      const lugar = cap ? { id: cap.lugar || cap.id } : arbol ? this.lugarArbol(piso, capJefe) : modo === 'arcade' ? WW_LUGARES.dePiso(piso) : modo === 'practica' || modo === 'archivo' || modo === 'reto' ? { id: FONDOS['p-practica'] } : null;
      const lugarNuevo = !arbol && lugar && (piso === 1 || WW_LUGARES.dePiso(piso - 1).id !== lugar.id) && !opts.reintento;
      this.ponerLugar(lugar);
      if (lugarNuevo && !jefe && modo === 'arcade') setTimeout(() => this.banner(lugar.icono, lugar.nombre, 'Pisos ' + lugar.rango), 250);
      if (cap && !jefe && !opts.reintento) setTimeout(() => this.banner(cap.icono || '🌾', T(cap.n).toUpperCase(), T('Piso {n} de {t}', { n: piso, t: cap.pisos })), 250);
      this.magos.jefe.setEtapa(2);
      if (opts.reanudar) {
        const r = opts.reanudar;
        pa.deadline = r.deadline; pa.restante = Math.ceil((r.deadline - Date.now()) / 1000);
        for (const w of r.encontradas) { pa.encontradas.push(w); pa.encontradasSet.add(w); pa.puntosBase += this.dic.puntos(w, base, pa.familias); if (nucleo.has(w)) pa.nEnc++; else pa.extras++; }
        pa.puntos = r.puntos != null ? r.puntos : pa.puntosBase;
        pa.mejorCombo = r.combo || 0;
        pa.rangoIdx = WW.RANGOS.indexOf(WW.rangoPorPct(totalPuntos ? (pa.puntosBase / totalPuntos) * 100 : 0));
      }
      this.renderJuego();
      this.mostrar('p-juego');
      if (jefe) {
        this.globo(`${pa.nombreJefe}: "${azar(MENSAJES.jefeBurla)}"`, 'mal');
        Audio.jefe(); Audio.tema('jefe');
        this.sacudir(true); this.vineta('flash-rojo'); this.banner(capJefe ? capJefe.icono : '💀', pa.nombreJefe.toUpperCase(), capJefe ? T(capJefe.reglaJefe) : 'Jefe del piso ' + piso, 'rojo');
        this.magos.jefe.animar('cast', 1200);
      } else {
        Audio.setTempo(false);
        this.globo(arbol ? T('Nivel {n}: llegá a {o} pts', { n: piso, o: objetivo }) : modo === 'arcade' ? `Piso ${piso}: llegá a ${objetivo} pts` : modo === 'diario' ? (opts.reanudar ? '¡Seguimos! Dale que queda poco' : `Desafío #${numero}. ¡Suerte!`) : modo === 'archivo' ? `Desafío #${numero} del archivo. ¡Suerte!`
          : modo === 'reto' ? (opts.reto ? T('A superar: {p}. ¡Suerte!', { p: opts.reto.puntos }) : T('Esta es tu marca: 3 minutos, sin poderes')) : 'Sin apuro. ¡A buscar!');
        this.magos.juego.animar('happy', 600);
        if (opts.guia) this.pasoGuia('inicio'); else if (modo !== 'reto') this.consejoAlEmpezar(pa);
      }
      // el reto arranca con 3, 2, 1 (el reloj queda quieto hasta el ¡YA!)
      if (modo === 'reto' && opts.cuenta && tiempo) this.cuentaReto(pa);
      if (modo === 'arcade' && piso === 1 && !cap && !arbol) this.mision('piso', 1);
      if (modo === 'diario') this.guardarEnCurso();
      if (vari && !opts.reanudar) setTimeout(() => { if (this.partida === pa && !pa.terminada) this.banner(vari.icono, vari.titulo.toUpperCase(), vari.texto, 'oro'); }, jefe ? 2200 : 300);
      if (tiempo) pa.timer = setInterval(() => this.tic(), 250);
      this.tic();
    },

    renderJuego() {
      const pa = this.partida, p = Estado.perfil;
      $('p-juego').classList.toggle('en-guia', !!pa.opts.guia);
      $('hud-modo').textContent = pa.opts.guia ? 'PRIMERA PARTIDA' : pa.modo === 'reto' ? (pa.opts.reto ? T('RETO DE {n}', { n: String(pa.opts.reto.nombre || 'Mago').toUpperCase() }) : T('TU MARCA')) : pa.modo === 'diario' ? `DESAFÍO #${pa.numero}` : pa.modo === 'archivo' ? T('DESAFÍO #{n}', { n: pa.numero }) : pa.modo === 'arcade' && pa.arcade.cap ? `${T(this.datosCap(pa.arcade.cap).corto || this.datosCap(pa.arcade.cap).n).toUpperCase()} · ${pa.arcade.piso}/${this.datosCap(pa.arcade.cap).pisos}` : pa.modo === 'arcade' && pa.arcade.arbol ? T(pa.jefe ? 'JEFE · NIVEL {n}' : 'NIVEL {n}', { n: pa.arcade.piso }) : pa.modo === 'arcade' ? (pa.jefe ? `JEFE · PISO ${pa.arcade.piso}` : `TORRE · PISO ${pa.arcade.piso}`) : T('PARTIDA LIBRE');
      $('hud-modo').classList.toggle('jefe', !!pa.jefe);
      $('hud-vidas').innerHTML = pa.arcade && pa.arcade.arbol && pa.arcade.pase ? WWIconos.html('corazon') + '<b class="hud-infinito">∞</b>'
        : pa.arcade ? WWIconos.html('corazon').repeat(pa.arcade.vidas) + WWIconos.html('corazonVacio').repeat(Math.max(0, CONFIG.arcade.vidas - pa.arcade.vidas)) : '';
      $('hud-tiempo').classList.toggle('infinito', !pa.tiempoTotal);
      $('escenario').classList.toggle('con-jefe', !!pa.jefe);
      const viento = !!(pa.jefe && pa.jefeCap);
      $('mago-jefe').classList.toggle('oculto', !pa.jefe || viento);
      $('jefe-viento').classList.toggle('oculto', !viento); $('jefe-viento').classList.remove('vencido');
      const jv = $('jefe-viento');
      if (viento && window.WWCampanas && jv.dataset.cap !== pa.jefeCap) { jv.innerHTML = WWCampanas.jefeSvg(pa.jefeCap); jv.dataset.cap = pa.jefeCap; }
      // las ayudas de los aliados: en su capítulo y, una vez terminado, en los que siguen (un solo botón; con varias, un menú)
      const ali = document.querySelector('.poder-aliados'), lista = this.aliados(pa);
      if (ali) {
        ali.classList.toggle('oculto', !lista.length);
        $('aliados-cara').innerHTML = lista.length ? lista[0].cara() : '';
        ali.classList.toggle('varios', lista.length > 1);
      }
      $('aliados').classList.add('oculto');
      $('hud-tiempo').classList.remove('congelado'); $('fichas').classList.remove('apagon');
      $('barra-rango').classList.toggle('hp', !!pa.jefe);
      this.renderMetasPrimera();
      this.pintarRamaChip(pa);
      this.pintarVariante(pa);
      this.renderFichas();
      this.renderSeleccion();
      this.renderEncontradas();
      this.renderProgreso();
      this.renderPoderes();
      $('hud-puntos').textContent = pa.arcade ? pa.arcade.puntajeTotal + pa.puntos : pa.puntos;
      $('combo').textContent = ''; $('combo').classList.remove('fuego');
      const bt = $('btn-terminar'); bt.textContent = 'Terminar'; bt.classList.remove('btn-subir'); bt.classList.toggle('oculto', pa.modo === 'arcade');
      $('mago-jefe').classList.remove('vencido');
      const marcas = $('barra-marcas');
      marcas.innerHTML = '';
      if (pa.modo !== 'arcade') for (const r of WW.RANGOS) { if (r.pct > 0 && r.pct < 100) { const i = document.createElement('i'); i.style.left = r.pct + '%'; marcas.appendChild(i); } }
      this.magos.juego.setPaleta(p.sombrero);
    },

    /** Las tres metas chicas del primer desafío (3, 6 y 9 palabras). */
    renderMetasPrimera(recien) {
      const pa = this.partida, el = $('metas-primera');
      if (!el) return;
      el.classList.toggle('oculto', !pa.primera);
      if (!pa.primera) { el.innerHTML = ''; return; }
      el.innerHTML = `<b>${esc(T('Palabras'))}</b>` + pa.primera.metas.map((m) => `<span class="${pa.encontradas.length >= m ? 'ok' : ''}${m === recien ? ' pum' : ''}">${m}</span>`).join('');
    },
    /** En el reloj del primer desafío: aliento al minuto si va flojo, y una pista cada 20 s sin acertar (hasta 3). */
    primeraAvanza(pa) {
      const g = pa.primera, ahora = Date.now();
      if (pa.bloqueo || pa.seleccion.length > 2) return;   // está armando una palabra: no se lo interrumpe
      if (!g.alento && ahora - pa.inicio >= 60000 && pa.encontradas.length <= 2) {
        g.alento = true; g.desde = Math.max(g.desde, ahora - 10000);
        this.globo(T('Arrancá por las cortas: las de 3 o 4 letras ya valen'), 'ok');
        return;
      }
      if (g.pistas < 3 && ahora - Math.max(g.desde, pa.ultimoAcierto) >= 20000) {
        g.pistas++; g.desde = ahora; this._consejoDado = true;
        this.ayudaNovato(pa); this.magos.juego.animar('saludo', 900);
      }
    },

    renderFichas() {
      const pa = this.partida, cont = $('fichas');
      cont.innerHTML = '';
      // dos filas de fichas grandes (7 → 4 + 3, 8 → 4 + 4, 9 → 5 + 4): para dedos de verdad (lab/controles.html)
      const n = pa.orden.length;
      cont.style.setProperty('--cols', n > 5 ? Math.ceil(n / 2) : n);
      for (const i of pa.orden) {
        const f = pa.fichas[i];
        const d = document.createElement('button');
        const tapada = this.tapada(pa, i);
        d.className = 'ficha' + (f.usada ? ' usada' : '') + (tapada ? (pa.niebla ? ' tapada empanada' : ' tapada') : '') + ((pa.atajo && pa.atajo.idx === i && !pa.encontradasSet.has(pa.atajo.w)) || (pa.memoria && pa.memoria.idx === i && !pa.encontradasSet.has(pa.memoria.w)) ? ' atajo' : '');
        if (pa.variante && pa.variante.letra === f.l) d.classList.add('dorada');
        d.dataset.idx = i;
        d.setAttribute('aria-label', 'letra ' + f.l);
        d.textContent = f.l.toUpperCase();
        cont.appendChild(d);
      }
      this.pintarGuia();
    },

    renderSeleccion() {
      const pa = this.partida, cont = $('palabra-actual');
      cont.className = 'palabra-actual';
      cont.innerHTML = '';
      if (!pa.seleccion.length) { cont.innerHTML = `<span class="placeholder">${T('Tocá las letras o escribí')}</span>`; return; }
      pa.seleccion.forEach((idx, pos) => {
        const s = document.createElement('span');
        s.className = 'letra-actual'; s.dataset.pos = pos; s.textContent = pa.fichas[idx].l.toUpperCase();
        cont.appendChild(s);
      });
      if (pa.seleccion.length >= 2) cont.insertAdjacentHTML('beforeend', `<button class="borrar-todo" type="button" aria-label="${T('Borrar todo')}" title="${T('Borrar todo')}">✕</button>`);
    },

    renderEncontradas() {
      const pa = this.partida, cont = $('lista-encontradas');
      cont.innerHTML = '';
      for (const h of pa.pistas) {
        if (pa.encontradasSet.has(h.palabra)) continue;
        const c = document.createElement('span'); c.className = 'chip-palabra pista'; c.textContent = h.texto; cont.appendChild(c);
      }
      for (let i = pa.encontradas.length - 1; i >= 0; i--) {
        const w = pa.encontradas[i];
        const c = document.createElement('span');
        c.className = 'chip-palabra' + (w === pa.base ? ' completa' : !pa.nucleo.has(w) ? ' extra' : w.length >= 6 ? ' larga' : '') + (pa.ojos.has(w) ? ' ojo' : '') + (w === this._ultimaNueva ? ' nueva' : '');
        c.textContent = this.ver(w);
        cont.appendChild(c);
      }
      $('enc-n').textContent = pa.encontradas.length;
      this.renderGrilla();
    },

    renderGrilla() {
      const pa = this.partida, p = Estado.perfil, cont = $('grilla');
      if (p.ajustes.grilla === false) { cont.innerHTML = ''; cont.classList.add('oculto'); return; }
      cont.classList.remove('oculto');
      const tot = {}, enc = {};
      for (const w of pa.nucleo) tot[w.length] = (tot[w.length] || 0) + 1;
      for (const w of pa.encontradas) if (pa.nucleo.has(w)) enc[w.length] = (enc[w.length] || 0) + 1;
      cont.innerHTML = Object.keys(tot).map(Number).sort((a, b) => a - b).map((L) => {
        const e = enc[L] || 0, t = tot[L];
        return `<span class="${e >= t ? 'lista' : ''}">${L}: <b>${e}</b>/${t}</span>`;
      }).join('') + (pa.extras ? `<span class="grilla-extra">+${pa.extras} extra</span>` : '');
    },

    renderProgreso() {
      const pa = this.partida;
      if (pa.modo === 'arcade') {
        $('barra-rango').classList.toggle('extra', !!pa.superado);
        if (pa.superado) {
          $('barra-rango').classList.remove('hp');
          $('barra-rango-fill').style.width = '100%';
          $('rango-icono').textContent = '⭐';
          $('rango-nombre').textContent = 'PUNTOS EXTRA';
          $('progreso-txt').textContent = '+' + (pa.puntosPiso - pa.objetivo);
          return;
        }
        if (pa.jefe) {
          const hp = Math.max(0, pa.objetivo - pa.puntosPiso);
          $('barra-rango-fill').style.width = (hp / pa.objetivo * 100) + '%';
          $('rango-icono').textContent = '💀';
          $('rango-nombre').textContent = pa.nombreJefe.toUpperCase();
          $('progreso-txt').textContent = `${hp} HP`;
          return;
        }
        const pct = Math.min(100, (pa.puntosPiso / pa.objetivo) * 100);
        $('barra-rango-fill').style.width = pct + '%';
        $('rango-icono').textContent = '🎯';
        $('rango-nombre').textContent = 'OBJETIVO';
        $('progreso-txt').textContent = `${pa.puntosPiso}/${pa.objetivo}`;
        return;
      }
      const pct = pa.totalPuntos ? (pa.puntosBase / pa.totalPuntos) * 100 : 0;
      const r = WW.rangoPorPct(pct);
      $('barra-rango-fill').style.width = Math.min(100, pct) + '%';
      $('rango-icono').textContent = r.icono;
      $('rango-nombre').textContent = r.nombre.toUpperCase();
      $('progreso-txt').textContent = `${pa.nEnc}/${pa.total}`;
    },

    renderPoderes() {
      const pa = this.partida, p = Estado.perfil;
      for (const b of $('poderes').querySelectorAll('.poder')) {
        const k = b.dataset.poder;
        const n = $(`poder-${k}-n`);
        let hab = true, txt = '';
        if (k === 'aliados') { const q = this.aliados(pa).filter((x) => !x.usado(pa)).length; b.disabled = !q || pa.terminada; n.innerHTML = q ? String(q) : 'USADO'; continue; }
        if (pa.modo === 'diario' || pa.modo === 'archivo' || pa.modo === 'reto') { hab = false; txt = '—'; }
        else if (pa.modo === 'practica') {
          if (k === 'escudo' || (k === 'tiempo' && !pa.tiempoTotal)) { hab = false; txt = '—'; }
          else { const c = this.costoPractica(pa, k); hab = c.hab; txt = c.txt; }
        } else {
          const inv = p.inventario[k] || 0;
          txt = inv > 0 ? `x${inv}` : `${WWIconos.html('moneda')}${CONFIG.precios[k]}`;
          hab = inv > 0 || p.monedas >= CONFIG.precios[k];
          if (k === 'escudo' && pa.escudo) { txt = 'ON'; hab = false; }
          else if (((pa.usados && pa.usados[k]) || 0) >= CONFIG.limites[k]) { txt = 'USADO'; hab = false; }
        }
        b.disabled = !hab || pa.terminada;
        n.innerHTML = txt;
      }
    },

    tic() {
      if (this.sinMago()) return;
      const pa = this.partida;
      if (!pa || pa.terminada || pa.congelado || pa.pausaDesde) return;
      if (pa.rafaga) this.rafaga(pa);
      if (pa.niebla) this.nieblaAvanza(pa);
      if (pa.apagon) this.apagonAvanza(pa);
      if (pa.ventisca) this.ventiscaAvanza(pa);
      if (pa.primera) this.primeraAvanza(pa);
      // la Paciencia de Doña Lenta: el reloj se queda quieto mientras dura
      if (pa.pacienciaHasta) {
        if (Date.now() < pa.pacienciaHasta) pa.deadline = Date.now() + pa.pacienciaResto;
        else { pa.pacienciaHasta = 0; $('hud-tiempo').classList.remove('congelado'); }
      }
      if (!pa.deadline) { $('hud-tiempo').textContent = '∞'; $('barra-tiempo-fill').style.width = '100%'; return; }
      const rest = Math.max(0, (pa.deadline - Date.now()) / 1000);
      const seg = Math.ceil(rest);
      if (seg !== pa.restante) {
        pa.restante = seg;
        if (seg <= 10 && seg > 0) Audio.tick();
      }
      $('hud-tiempo').textContent = `${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, '0')}`;
      // con el objetivo de la Torre cumplido, los últimos segundos son de festejo, no de apuro
      const apuro = seg <= 10 && seg > 0 && !pa.superado;
      $('hud-tiempo').classList.toggle('urgente', apuro);
      Audio.setTempo(apuro); this.magos.juego.nervioso(apuro);
      const roja = apuro;
      if (roja !== !!pa.vinetaRoja) { pa.vinetaRoja = roja; this.vineta(roja ? 'roja' : ''); }
      const fill = $('barra-tiempo-fill');
      fill.style.width = (rest / pa.tiempoTotal * 100) + '%';
      fill.classList.toggle('urgente', apuro);
      if (rest <= 0) { if (pa.superado) this.pisoSuperado('tiempo'); else this.terminar('tiempo'); }
    },

    // ------------------------------------------------------------ interacción
    elegirFicha(idx) {
      const pa = this.partida;
      if (!pa || pa.terminada || pa.bloqueo || pa.congelado || pa.fichas[idx].usada) return;
      if (this.tapada(pa, idx)) { Audio.borrar(); this.globo(pa.niebla ? T('Esa la empañó la niebla: encontrá una palabra para despejarla') : T('Esa se la llevó el viento: esperá un toque'), 'mal'); return; }
      pa.fichas[idx].usada = true;
      pa.seleccion.push(idx);
      Audio.tecla();
      const el = $('fichas').querySelector(`[data-idx="${idx}"]`);
      if (el) { el.classList.add('usada', 'toque'); const r = el.getBoundingClientRect(); this.magos.juego.mirar(r.left + r.width / 2, r.top + r.height / 2); }
      this.magos.juego.flick();
      this.renderSeleccion();
      this.volarFicha(idx);
      this.pintarGuia();
    },

    quitarLetra(pos) {
      const pa = this.partida;
      if (!pa || pa.terminada || pa.bloqueo || pa.congelado || !pa.seleccion.length) return;
      if (pos == null) pos = pa.seleccion.length - 1;
      const [idx] = pa.seleccion.splice(pos, 1);
      pa.fichas[idx].usada = false;
      Audio.borrar();
      const el = $('fichas').querySelector(`[data-idx="${idx}"]`);
      if (el) el.classList.remove('usada');
      this.renderSeleccion();
      this.pintarGuia();
    },

    /** Saca todas las letras de la palabra que se está armando (pedido de los testers, 14/10). */
    borrarTodo() {
      const pa = this.partida;
      if (!pa || pa.terminada || pa.bloqueo || !pa.seleccion.length) return;
      Audio.click();
      this.limpiarSeleccion();
    },

    limpiarSeleccion() {
      const pa = this.partida;
      if (!pa) return;
      for (const idx of pa.seleccion) pa.fichas[idx].usada = false;
      pa.seleccion = [];
      this.renderFichas(); this.renderSeleccion();
    },

    mezclar() {
      const pa = this.partida;
      if (!pa || pa.terminada || pa.bloqueo || pa.congelado) return;
      const antes = {};
      $('fichas').querySelectorAll('.ficha').forEach((f) => { antes[f.dataset.idx] = f.getBoundingClientRect(); });
      pa.orden = WW.mezclar(pa.orden);
      Audio.mezclar(); this.magos.juego.animar('gira', 700);
      this.renderFichas();
      $('fichas').querySelectorAll('.ficha').forEach((f) => {
        const a = antes[f.dataset.idx], b = f.getBoundingClientRect();
        if (!a || !f.animate) return;
        f.animate([{ transform: `translate(${a.left - b.left}px, ${a.top - b.top}px) rotate(${(Math.random() - .5) * 30}deg)` }, { transform: 'translate(0,0) rotate(0)' }], { duration: 420, easing: 'cubic-bezier(.34,1.56,.64,1)' });
      });
    },

    enviar() {
      if (this.sinMago()) return;
      const pa = this.partida;
      if (!pa || pa.terminada || pa.bloqueo || pa.congelado) return;
      const w = pa.seleccion.map((i) => pa.fichas[i].l).join('');
      if (!w) return;
      const r = this.dic.validar(w, pa.base, pa.encontradasSet);
      if (r.ok && pa.variante && !WWArbol.valeVariante(pa.variante, r.palabra)) { this.fallo('variante', r.palabra); this.globo(pa.variante.id === 'cinco' ? T('En este nivel solo valen las de 5 letras o más') : T('Esa necesita la {v}, y en este nivel está tapada', { v: pa.variante.vocal.toUpperCase() }), 'mal'); return; }
      if (r.ok) this.acierto(r.palabra, false);
      else this.fallo(r.codigo, r.palabra);
    },

    /** La primera vez que un plural o una conjugación vale la mitad, Silabo lo explica (una sola vez por mago). */
    avisoFamilia(w) {
      const p = Estado.perfil;
      if (!p || (p.vistos && p.vistos.familia)) return;
      p.vistos = Object.assign({}, p.vistos, { familia: true }); Estado.guardar();
      setTimeout(() => this.globo('Plurales y conjugaciones de una palabra que ya tenés valen la mitad', 'wow'), 700);
    },

    acierto(w, revelada) {
      const pa = this.partida, p = Estado.perfil;
      const ahora = Date.now();
      const entera = WW.puntosPalabra(w, pa.base);
      const base = this.dic.puntos(w, pa.base, pa.familias);
      if (base < entera) this.avisoFamilia(w);
      let pts = revelada ? Math.max(1, Math.round(base / 2)) : base;
      if (pa.variante) pts = WWArbol.puntosVariante(pa.variante, w, pts);   // la letra dorada triplica
      let mult = 1;
      if (!revelada) {
        pa.combo = (ahora - pa.ultimoAcierto <= CONFIG.comboVentana) ? pa.combo + 1 : 1;
        pa.ultimoAcierto = ahora;
        pa.mejorCombo = Math.max(pa.mejorCombo, pa.combo);
        this.magos.juego.setCombo(pa.combo);
        // el combo multiplica en todos los modos: desde el tercer acierto seguido, +25 % por paso, hasta ×2
        if (pa.combo >= 3) mult = 1 + Math.min(pa.combo - 2, 4) * 0.25;
      }
      // el rango y el % se calculan sin combo (puntosBase); el puntaje lleva el combo
      pa.puntosBase += pts;
      pts = Math.round(pts * mult);
      // la Llamita de Chispa: esta palabra vale el doble
      let llamita = false;
      if (pa.llamita && !revelada) { pts *= 2; pa.llamita = false; llamita = true; }
      if (pa.ventisca) pa.ventisca.ultimo = ahora;
      // al Horno Frío no le hacen nada las de 3 letras (suman puntos, pero no daño)
      const sinDanio = pa.hornoFrio && !pa.superado && w.length <= 3;
      pa.puntos += pts; if (!sinDanio) pa.puntosPiso += pts;
      pa.encontradas.push(w); pa.encontradasSet.add(w);
      const extra = !pa.nucleo.has(w);
      if (extra) pa.extras++; else pa.nEnc++;
      if (revelada) { pa.ojos.add(w); pa.puntosOjo = (pa.puntosOjo || 0) + pts; }   // el récord de práctica no los cuenta
      if (!pa.mejorPalabra || base > WW.puntosPalabra(pa.mejorPalabra, pa.base)) pa.mejorPalabra = w;

      this._ayudaNovato = false;
      if (pa.primera) {
        const m = pa.primera.metas.find((x) => x === pa.encontradas.length);
        this.renderMetasPrimera(m);
        if (m) setTimeout(() => { if (this.partida === pa && !pa.terminada) this.globo(T('¡Meta de {n} palabras!', { n: m }) + ' ' + '⭐'.repeat(pa.primera.metas.indexOf(m) + 1), 'wow'); }, 650);
      }
      // stats de perfil (lo revelado con el ojo no cuenta)
      if (!revelada) {
        p.stats.palabras += 1;
        p.stats.puntos = (p.stats.puntos || 0) + pts;
        p.stats.porLargo[w.length] = (p.stats.porLargo[w.length] || 0) + 1;
        p.stats.mejorLargo = Math.max(p.stats.mejorLargo, w.length);
        p.stats.mejorCombo = Math.max(p.stats.mejorCombo, pa.mejorCombo);
        if (w === pa.base) p.stats.completas += 1;
        if (!p.stats.mejorPalabra || w.length > p.stats.mejorPalabra.length) p.stats.mejorPalabra = w;
        Estado.registrarMejorPalabra(w, base);
      }

      // feedback
      this.particulas($('palabra-actual'), w === pa.base ? '#ffd166' : w.length >= 6 ? '#9d7bff' : '#5ee7ff', w.length >= 6 ? 18 : 10);
      $('palabra-actual').classList.add('ok');
      pa.bloqueo = true; setTimeout(() => { pa.bloqueo = false; if (this.partida === pa && !pa.terminada) this.limpiarSeleccion(); }, 320);
      if (!revelada) this._ultimaNueva = w;
      const colorRayo = w === pa.base ? '#f2c66d' : w.length >= 6 ? '#c9b6ff' : '#dfebd6';
      if (pa.jefe && !pa.superado) {
        this.magos.juego.animar('cast', 700);
        this.rayo(this.magos.juego.puntaVarita(), this.centro(this.elJefe()), colorRayo, () => {
          Audio.golpe(); this.sacudir(w.length >= 6); this.vineta('flash-rojo'); this.magos.jefe.animar('sad', 700);
          this.particulas(this.elJefe(), colorRayo, 12);
        });
        this.globo(sinDanio ? T('Al Horno Frío ni le hace cosquillas: probá con 4 letras o más') : llamita ? T('¡Llamita de Chispa! −{n} HP', { n: pts }) : `${azar(MENSAJES.jefeGolpe)} −${pts} HP`, sinDanio ? 'mal' : w.length >= 6 || llamita ? 'wow' : 'ok');
      } else if (w === pa.base) { Audio.completa(); this.vineta('flash-oro'); this.banner('💎', 'PALABRA COMPLETA', '+' + pts + ' puntos', 'oro'); this.globo('¡PALABRA COMPLETA! +' + pts, 'wow'); this.magos.juego.animar('happy', 1200); }
      else if (extra && !revelada) { Audio.acierto(w.length); this.globo(`${T('¡Palabra extra!')} +${pts}`, 'wow'); this.magos.juego.animar('cast', 900); }
      else if (w.length >= 6) { Audio.acierto(w.length); this.globo(`${azar(MENSAJES.largo)} +${pts}`, 'wow'); this.magos.juego.animar('cast', 900); }
      else { Audio.acierto(w.length); this.globo(`${azar(MENSAJES.ok)} +${pts}`, 'ok'); this.magos.juego.animar('cast', 600); }
      if (pa.combo >= 3 && !revelada) {
        const c = $('combo'); c.textContent = `COMBO x${pa.combo}` + (mult > 1 ? ` · ×${(IDIOMA_DATOS === 'en' ? String(mult) : String(mult).replace('.', ','))}` : ''); c.classList.toggle('fuego', pa.combo >= 5);
        c.classList.remove('pum'); void c.offsetWidth; c.classList.add('pum'); Audio.combo(pa.combo);
      }
      this.flotante(`+${pts}`);
      if (llamita && !pa.jefe) this.globo(T('¡Llamita de Chispa! Esta valió el doble: +{n}', { n: pts }), 'wow');
      // cada palabra despeja una letra empañada por la Niebla Muda
      if (pa.niebla && pa.niebla.tapadas.length && !revelada && !pa.superado) { pa.niebla.tapadas.shift(); setTimeout(() => { if (this.partida === pa) this.renderFichas(); }, 300); }
      if (!pa.jefe || pa.superado) setTimeout(() => this.rayo(this.magos.juego.puntaVarita(), this.centro($('hud-puntos')), colorRayo, () => this.particulas($('hud-puntos'), colorRayo, 6)), 90);

      const rangoAntes = pa.rangoIdx;
      this.renderEncontradas(); this.renderProgreso(); this.renderPoderes();
      const hp = $('hud-puntos'); this.tween(hp, pa.arcade ? pa.arcade.puntajeTotal + pa.puntos : pa.puntos, 450);
      hp.classList.remove('pum'); void hp.offsetWidth; hp.classList.add('pum');
      if (w === pa.base) this.confeti(70);
      if (pa.modo !== 'arcade') {
        const pct = (pa.puntosBase / pa.totalPuntos) * 100;
        const idx = WW.RANGOS.indexOf(WW.rangoPorPct(pct));
        if (idx > rangoAntes) {
          pa.rangoIdx = idx;
          setTimeout(() => { Audio.rango(); this.vineta('flash'); this.banner(WW.RANGOS[idx].icono, WW.RANGOS[idx].nombre, 'Nuevo rango'); const ra = document.querySelector('.rango-actual'); ra.classList.remove('pum'); void ra.offsetWidth; ra.classList.add('pum'); if (idx >= 4) this.confeti(30); }, 350);
        }
      }

      // misiones (lo revelado no cuenta; un reto es una partida aparte: no suma a las misiones)
      if (!revelada && pa.modo !== 'reto') {
        this.mision('palabra', 1);
        this.mision('puntos', pts);
        if (w.length >= 5) this.mision('larga', 1);
        if (w.length >= 6) this.mision('seis', 1);
        if (w === pa.base) this.mision('completa', 1);
        this.mision('combo', pa.combo);
        this.anunciarLogros(Logros.evaluar(p, { tipo: 'palabra', palabra: w, segundos: (ahora - pa.inicio) / 1000, restante: pa.deadline ? (pa.deadline - ahora) / 1000 : null }));
      }

      if (pa.opts.guia) return this.pasoGuia('acierto', w);
      if (pa.modo === 'diario') this.guardarEnCurso();

      // Torre: al llegar al objetivo no se corta; el reloj sigue y lo que venga suma como extra
      if (pa.modo === 'arcade' && !pa.superado && pa.puntosPiso >= pa.objetivo) this.objetivoLogrado();
      else if (pa.modo === 'arcade' && pa.superado) this.avisoEstrella(pa);
      if (pa.nEnc >= pa.total) { this.congelarReloj(pa); setTimeout(() => (pa.modo === 'arcade' ? this.pisoSuperado('completa') : this.terminar('completo')), 900); }
    },

    fallo(codigo, palabra) {
      const pa = this.partida, p = Estado.perfil;
      if (codigo === 'desconocida' && palabra) this.ofrecerAvisoPalabra(palabra);
      $('palabra-actual').classList.add('mal');
      if (codigo === 'repetida') Audio.repetida(); else Audio.error();
      if (p.ajustes.vibracion && navigator.vibrate) { try { navigator.vibrate(60); } catch (e) { /* sin gesto previo */ } }
      this.globo(azar(MENSAJES[codigo] || MENSAJES.desconocida), 'mal');
      this.magos.juego.animar('sad', 600);
      const pv = this.magos.juego.puntaVarita(); this.humo(pv.x, pv.y);
      if (pa.jefe) { this.magos.jefe.animar('cast', 600); this.rayo(pa.jefeCap ? this.centro($('jefe-viento')) : this.magos.jefe.puntaVarita(), this.centro($('mago-juego')), '#ff5c7a', () => this.particulas($('mago-juego'), '#ff5c7a', 8)); }
      if (!pa.escudo) { pa.combo = 0; $('combo').textContent = ''; $('combo').classList.remove('fuego'); this.magos.juego.setCombo(0); }
      pa.bloqueo = true; setTimeout(() => { pa.bloqueo = false; if (this.partida === pa && !pa.terminada) this.limpiarSeleccion(); }, 260);
    },

    /**
     * Una palabra que el juego no conoce: un aviso chiquito para mandarla a revisar (llega a la base como comentario).
     * Solo de 4 letras o más, una vez por palabra y como mucho 3 avisos por partida, para no molestar.
     */
    ofrecerAvisoPalabra(w) {
      const pa = this.partida;
      if (!pa || w.length < 4 || !window.WWReportes) return;
      pa.avisadas = pa.avisadas || new Set();
      if (pa.avisadas.has(w) || pa.avisadas.size >= 3) return;
      pa.avisadas.add(w);
      this.toast(`¿${esc(w.toUpperCase())} existe? Tocá y la revisamos`, 'accion', () => {
        WWReportes.comentario('Palabra que falta: ' + w, { palabra: w, base: pa.base, modo: pa.modo, idioma: (window.WWI18n && WWI18n.idioma) || 'es' });
        this.toast('¡Gracias! La vamos a revisar 🙌');
      });
    },

    globo(texto, clase) {
      const g = $('globo');
      g.textContent = texto;
      g.className = 'globo' + (clase ? ' ' + clase : '');
      void g.offsetWidth;
    },

    flotante(texto, offset) {
      const f = document.createElement('span');
      f.className = 'flotante'; if (texto.startsWith('<i')) f.innerHTML = texto; else f.textContent = texto;
      f.style.left = (90 + (offset || 0) * 40 + Math.random() * 30) + 'px';
      f.style.top = '30px';
      $('flotantes').appendChild(f);
      setTimeout(() => f.remove(), 1000);
    },

    toast(html, clase, accion) {
      // un logro no tapa un cartel abierto (jefe, estación, rama): espera a que se cierre. Los demás avisos se muestran
      // ya, pero arriba (CSS: #toasts con el modal abierto), así no tapan el botón del cartel (QA 17/12/2026).
      if (clase === 'logro' && !accion && !$('modal').classList.contains('oculto')) {
        (this._toastsEspera = this._toastsEspera || []).push(html);
        if (!this._toastsReloj) this._toastsReloj = setInterval(() => {
          if (!$('modal').classList.contains('oculto')) return;
          clearInterval(this._toastsReloj); this._toastsReloj = null;
          this._toastsEspera.splice(0).forEach((h, i) => setTimeout(() => this.toast(h, 'logro'), 300 + i * 700));
        }, 300);
        return;
      }
      const t = document.createElement('div');
      t.className = 'toast' + (clase ? ' ' + clase : '') + (accion ? ' accion' : ''); t.innerHTML = html;
      // con acción se puede tocar (sin la clase 'accion' el toque pasaba al botón de abajo: 13/12/2026)
      if (accion) { t.addEventListener('click', () => { t.remove(); accion(); }); t.style.animationDuration = '12s'; }
      const cont = $('toasts');
      while (cont.children.length >= 3) cont.firstChild.remove();
      cont.appendChild(t);
      setTimeout(() => t.remove(), accion ? 12100 : 3100);
      return t;
    },

    anunciarLogros(nuevos) {
      if (!nuevos || !nuevos.length) return;
      nuevos.forEach((l, i) => setTimeout(() => { Audio.logro(); this.toast(`<span class="toast-logro">${iconoLogro(l)}</span><div><b>Logro: ${l.nombre}</b><br><small>${l.desc}</small></div>`, 'logro'); }, 600 + i * 900));
      Estado.sumarMonedas(5 * nuevos.length); Estado.guardar();
    },

    // ------------------------------------------------------------ poderes
    usarPoder(k) {
      const pa = this.partida, p = Estado.perfil;
      if (!pa || pa.terminada || pa.modo === 'diario' || pa.modo === 'archivo' || pa.modo === 'reto') return;
      if (k === 'aliados') return this.abrirAliados();
      pa.conPoderes = true;   // una práctica con poderes no se manda como reto con la misma palabra (no sería pareja)
      if (pa.modo === 'arcade') {
        if (k === 'escudo' && pa.escudo) return;
        pa.usados = pa.usados || {};
        if ((pa.usados[k] || 0) >= CONFIG.limites[k]) { this.globo(k === 'pista' ? 'Ya usaste las 2 pistas de este piso' : 'Ese poder ya lo usaste en este piso', 'mal'); return; }
        if ((p.inventario[k] || 0) > 0) p.inventario[k] -= 1;
        else if (p.monedas >= CONFIG.precios[k]) { Estado.sumarMonedas(-CONFIG.precios[k]); Audio.moneda(); }
        else { this.globo('Faltan unas monedas: se juntan jugando', 'mal'); return; }
      }
      if (pa.modo === 'practica') {
        if (k === 'escudo' || (k === 'tiempo' && !pa.deadline)) return;
        const c = this.costoPractica(pa, k);
        if (c.tipo === 'gratis') pa.pistasGratis = (pa.pistasGratis || 0) + 1;
        else if (c.tipo === 'inv') p.inventario[k] -= 1;
        else if (c.tipo === 'monedas') {
          if (!c.hab) { this.globo(T('Faltan unas monedas: se juntan jugando'), 'mal'); return; }
          Estado.sumarMonedas(-c.precio); Audio.moneda();
        }
      }
      if (pa.modo === 'arcade') pa.usados[k] = (pa.usados[k] || 0) + 1;
      Audio.poder();
      this.evento('poder', Object.assign(this.datosPartida(pa), { dato: k }));
      if (k === 'pista') this.darPista();
      else if (k === 'tiempo') { if (pa.deadline) { pa.deadline += 20000; this.tic(); this.globo('+20 segundos', 'ok'); } }
      else if (k === 'ojo') this.ojoArcano();
      else if (k === 'escudo') { pa.escudo = true; this.globo('Escudo activo: el combo no se corta', 'ok'); }
      this.renderPoderes();
      Estado.guardar();
    },

    /** Mitad del precio de la tienda, redondeada para arriba: lo que cuesta un poder en la práctica. */
    precioPractica(k) { return Math.ceil((CONFIG.precios[k] || 0) / 2); },
    /**
     * Cómo se paga un poder en la práctica, en este orden: con el Pase, libre; la pista gratis de cada práctica; lo del
     * inventario; monedas a mitad de precio. Devuelve { tipo: pase | gratis | inv | monedas, precio, hab, txt }.
     */
    costoPractica(pa, k) {
      const p = Estado.perfil;
      if (this.tienePase()) return { tipo: 'pase', precio: 0, hab: true, txt: T('LIBRE') };
      if (k === 'pista' && (pa.pistasGratis || 0) < CONFIG.practicaPistasGratis) return { tipo: 'gratis', precio: 0, hab: true, txt: T('GRATIS') };
      const inv = p.inventario[k] || 0;
      if (inv > 0) return { tipo: 'inv', precio: 0, hab: true, txt: `x${inv}` };
      const precio = this.precioPractica(k);
      return { tipo: 'monedas', precio, hab: p.monedas >= precio, txt: `${WWIconos.html('moneda')}${precio}` };
    },

    faltantes() {
      const pa = this.partida;
      return Array.from(pa.nucleo).filter((w) => !pa.encontradasSet.has(w));
    },

    darPista() {
      const pa = this.partida;
      const yaPista = new Set(pa.pistas.map((h) => h.palabra));
      let cands = this.faltantes().filter((w) => !yaPista.has(w) && w.length >= 4);
      if (!cands.length) cands = this.faltantes().filter((w) => !yaPista.has(w));
      if (!cands.length) { this.globo('¡No falta ninguna!', 'wow'); return; }
      cands.sort((a, b) => b.length - a.length);
      const w = cands[Math.floor(Math.random() * Math.min(5, cands.length))];
      pa.pistas.push({ palabra: w, texto: (w.slice(0, 2) + '_'.repeat(w.length - 2)).toUpperCase() });
      this.renderEncontradas();
      this.globo(`Pista: ${pa.pistas[pa.pistas.length - 1].texto}`, 'ok');
    },

    ojoArcano() {
      const pa = this.partida;
      let cands = this.faltantes().filter((w) => w.length >= 5 && w !== pa.base);
      if (!cands.length) cands = this.faltantes();
      if (!cands.length) { this.globo('¡No falta ninguna!', 'wow'); return; }
      const w = azar(cands);
      this.acierto(w, true);
      this.globo(`El ojo revela: ${w.toUpperCase()}`, 'wow');
    },

    // ------------------------------------------------------------ fin de partida
    pedirSalir() {
      if (this.sinMago()) return;
      const pa = this.partida;
      if (!pa || pa.terminada) {
        // Gran Ceibo: ganado y con el resumen por salir, se va al mapa (con los carteles); si no, al mapa directo
        if (pa && pa.arcade && pa.arcade.arbol) return pa.arbolInfo && !pa.arbolInfo.listo ? this.despuesNivel(pa.arbolInfo, false) : this.verArbol();
        if (pa && pa.modo === 'arcade' && pa.arcade && !pa.arcade.cerrada && !document.querySelector('#modal:not(.oculto)')) return this.cerrarArcade(pa);
        return this.irMenu();
      }
      if (pa.congelado) return;
      if (pa.opts.guia) { this.evento('abandono', this.datosPartida(pa)); return this.terminarGuia(true); }
      if (pa.superado) return this.pisoSuperado('subir');
      const aviso = pa.modo === 'reto' ? (pa.opts.reto ? T('Si salís, el reto termina con lo que llevás: se juega una sola vez.') : T('Si salís, no se manda el reto.'))
        : pa.modo === 'diario' ? 'El reloj sigue corriendo aunque salgas. Podés volver desde el menú si queda tiempo.' : pa.modo === 'archivo' ? T('Si salís, esta partida no se guarda.') : pa.arcade && pa.arcade.arbol ? T(pa.arcade.pase ? 'Si salís, este nivel cuenta como intento. Con el Pase no gastás vidas y nunca bajás de nivel.' : 'Si salís, este nivel cuenta como intento: gastás una vida. Nunca bajás de nivel.')
        : pa.arcade && pa.arcade.cap ? T('Los pisos que pasaste quedan, pero este cuenta como intento: perdés una vida (si es la última, te la guardo).') : pa.modo === 'arcade' ? 'Tu subida queda guardada, pero este piso cuenta como intento: perdés una vida (si es la última, te la guardo).' : T('Si salís, esta partida no se guarda.');
      this.modal(`<h3>¿SALIR?</h3><p>${aviso}</p>`, [
        { texto: 'Seguir jugando', clase: 'btn-secundario' },
        { texto: 'Salir', clase: 'btn-peligro', accion: () => { this.evento('abandono', this.datosPartida(pa)); if (pa.modo === 'reto' && pa.opts.reto) this.terminar('manual'); else if (pa.modo === 'practica' || pa.modo === 'archivo' || pa.modo === 'reto') this.abandonarPractica(); else if (pa.modo === 'diario') this.salirDiario(); else this.dejarPiso(pa); } },
      ]);
    },

    salirDiario() {
      const pa = this.partida;
      if (!pa || pa.terminada) return;   // el reloj llegó a cero con el "¿Salir?" abierto: ya se terminó
      this.guardarEnCurso();
      pa.terminada = true; clearInterval(pa.timer);
      if (window.WWMetricas) WWMetricas.marcar(WW.claveDia(), CONFIG.version, { arcade: 'torre' }[pa.modo] || pa.modo);
      this.limpiarEfectos();
      this.irMenu();
    },

    pedirTerminar() {
      const pa = this.partida;
      if (!pa || pa.terminada) return;
      if (pa.superado) return this.pisoSuperado('subir');
      // v2.63: la práctica también pregunta (antes terminaba de una y un toque sin querer cortaba la partida)
      this.modal(`<h3>¿TERMINAR AHORA?</h3><p>Se cierra con ${pa.puntos} puntos y ${pa.encontradas.length} palabras.</p>`, [
        { texto: 'Seguir', clase: 'btn-secundario' },
        { texto: 'Terminar', clase: 'btn-primario', accion: () => this.terminar('manual') },
      ]);
    },

    abandonarPractica() {
      const pa = this.partida;
      if (!pa || pa.terminada) return;
      pa.terminada = true; clearInterval(pa.timer);
      this.limpiarEfectos();
      Estado.guardar();
      this.irMenu();
    },

    /**
     * Medición del ritmo de progreso: por día, minutos jugados, partidas, nivel, monedas y piso máximo.
     * Queda en el perfil (últimos 120 días) y se ve en Estadísticas → "Tu ritmo"; los testers lo pueden mandar en una captura.
     */
    anotarTiempo(pa) {
      const p = Estado.perfil, seg = Math.round((Date.now() - pa.inicio) / 1000);
      p.stats.segundos = (p.stats.segundos || 0) + seg;
      const reg = p.registro || (p.registro = {});
      const d = reg[this.hoy] || (reg[this.hoy] = { seg: 0, partidas: 0, piso: 0 });
      d.seg += seg; d.partidas += 1; d.nivel = p.nivel; d.monedas = p.monedas;
      if (pa.arcade) d.piso = Math.max(d.piso, pa.arcade.piso);
      const ks = Object.keys(reg).sort();
      while (ks.length > 120) delete reg[ks.shift()];
    },

    // ============================================================ Biblioteca (v2.71, lab/biblioteca.html, A)
    // Reemplaza a la Práctica y al archivo: todos los desafíos de antes, cada uno con su ranking ("En su día" y "Después"),
    // y la partida libre. Un desafío se abre con el Pase o con un video (para siempre); los que jugaste en su día siguen
    // abiertos. Mirar el ranking de cualquiera es gratis. Repetir uno ya jugado no cuenta (ni ranking ni premios).

    /** Clave de un desafío en p.archivo y en el libro de abiertos: el número en español; 'en:52' en otro idioma. */
    biblioClave(n) { return IDIOMA_DATOS === 'es' ? String(n) : `${IDIOMA_DATOS}:${n}`; },
    /** La fecha (Date, al mediodía) del desafío número n. */
    fechaDesafio(n) { const d = new Date(this.hoy + 'T12:00:00'); d.setDate(d.getDate() - (WW.numeroDia() - n)); return d; },
    /** Lo que jugaste de ese desafío: {donde: 'dia' | 'biblio', puntos, rango, palabra, encontradas, mejor} o null. */
    biblioJugado(n) {
      const p = Estado.perfil; if (!p) return null;
      const d = p.diarios[K(WW.claveDia(this.fechaDesafio(n)))];
      if (d) return { donde: 'dia', puntos: d.puntos, rango: d.rango, palabra: d.palabra, encontradas: d.encontradas || [], mejor: '' };
      const a = p.archivo && p.archivo[this.biblioClave(n)];
      return a ? { donde: 'biblio', puntos: a.puntos, rango: a.rango, palabra: a.palabra, encontradas: a.encontradas || [], mejor: a.mejor || '' } : null;
    },
    /** ¿Se puede jugar? Con el Pase, todos; sin él, los jugados (en su día o en la Biblioteca) y los abiertos con video. */
    biblioLibre(n) { return this.tienePase() || !!this.biblioJugado(n) || Estado.archivoAbierto(this.biblioClave(n)); },
    videosHay() { return !!(window.WWAnuncios && WWAnuncios.disponible()); },
    idiomaFecha() { return { en: 'en-US', pt: 'pt-BR' }[IDIOMA_DATOS] || 'es-AR'; },

    verBiblioteca() {
      this.ponerLugar({ id: FONDOS['p-biblioteca'] });
      this.hoy = WW.claveDia();
      this.mostrar('p-biblioteca');
    },
    pintarBiblioteca() {
      const cont = $('biblio-lista'); if (!cont || !Estado.perfil) return;
      const pase = this.tienePase(), vende = this.playBilling || this.pagoWebDisponible(), video = this.videosHay();
      const hoyN = WW.numeroDia(), filtro = this._biblioFiltro || 'todos', loc = this.idiomaFecha();
      // la partida libre
      const q = this.libresQuedan();
      $('biblio-libre-sub').textContent = pase ? T('Elegís el largo. Sin límite con tu Pase')
        : q > 0 ? T(q === 1 ? 'Elegís el largo · te queda 1 hoy' : 'Elegís el largo · te quedan {n} hoy', { n: q })
          : video ? T('Ver un video: una partida') : T('Mañana hay otra. Sin límite con el Pase');
      $('biblio-libre-acc').innerHTML = pase ? '<i class="sello-pase"></i>' : q > 0 ? `<span class="pill oro">${esc(T('Jugar ▸'))}</span>`
        : video ? `<span class="pill">${WWIconos.html('video')}</span>` : '<i class="sello-pase"></i>';
      $('biblio-oferta').classList.toggle('oculto', pase || !vende);
      $('biblio-oferta-sub').textContent = T('Con el Pase, todos los desafíos y la partida libre sin límite');
      const nota = $('biblio-nota');
      nota.classList.toggle('oculto', pase);
      nota.innerHTML = esc(T(video ? 'Cada desafío se abre con el Pase o con un video, para siempre. Los que jugaste en su día siguen abiertos.' : 'Los que jugaste en su día siguen abiertos. Mirar el ranking de cualquiera es gratis.'));
      // los filtros
      const fs = $('biblio-filtros');
      fs.querySelectorAll('[data-f]').forEach((b) => b.classList.toggle('on', b.dataset.f === filtro));
      if (!fs.dataset.listo) {
        fs.dataset.listo = '1';
        fs.addEventListener('click', (e) => { const b = e.target.closest('button[data-f]'); if (!b) return; Audio.click(); this._biblioFiltro = b.dataset.f; this.pintarBiblioteca(); });
      }
      // las filas, agrupadas por mes, del más nuevo al más viejo
      const amigos = this.biblioAmigos();
      let html = '', mes = '', cuantas = 0;
      for (let n = hoyN - 1; n >= 1; n--) {
        const jugado = this.biblioJugado(n), libre = pase || !!jugado || Estado.archivoAbierto(this.biblioClave(n));
        const fecha = this.fechaDesafio(n), ams = (amigos && amigos[WW.claveDia(fecha)]) || [];
        if (filtro === 'pendientes' && jugado) continue;
        if (filtro === 'jugados' && !jugado) continue;
        if (filtro === 'amigos' && !ams.length) continue;
        const m = fecha.toLocaleDateString(loc, { month: 'long', year: 'numeric' });
        if (m !== mes) { mes = m; html += `<h4 class="biblio-mes">${esc(m)}</h4>`; }
        const dia = fecha.toLocaleDateString(loc, { weekday: 'short', day: 'numeric', month: 'numeric' });
        const mejor = ams[0];
        const sub = jugado ? T(jugado.donde === 'dia' ? 'lo jugaste ese día' : 'lo jugaste en la Biblioteca')
          : mejor ? T('{a} hizo {p}', { a: mejor.nombre, p: mejor.puntos }) : n === hoyN - 1 ? T('ayer') : '';
        const caritas = ams.length ? `<span class="caritas">${ams.slice(0, 3).map((a, i) => `<i style="background:${['#e8907a', '#9fc6e0', '#c9b3e8'][i]}">${esc(String(a.nombre || '?').charAt(0).toUpperCase())}</i>`).join('')}</span>` : '';
        const acc = jugado ? `${WWIconos.html(jugado.donde === 'dia' ? 'calendario' : 'libro')}<span>${jugado.puntos}</span>`
          : libre ? `<span>${esc(T('Jugar ▸'))}</span>` : video ? `${WWIconos.html('video')}<span>${esc(T('Abrir'))}</span>` : '<i class="sello-pase"></i>';
        html += `<button class="fila-b${libre ? '' : ' bloq'}" data-n="${n}"><b>#${n}</b><span class="d">${esc(dia)}${sub ? `<small>${esc(sub)}</small>` : ''}</span>${caritas}<em>${acc}</em></button>`;
        cuantas++;
      }
      cont.innerHTML = html || `<p class="biblio-vacio">${esc(hoyN <= 1 ? T('Todavía no hay desafíos de antes: la Biblioteca empieza mañana.') : filtro === 'pendientes' ? T('¡Los jugaste todos!') : filtro === 'amigos' ? T('Tus amigos todavía no jugaron ninguno de estos.') : T('Todavía no jugaste ninguno.'))}</p>`;
      cont.dataset.cuantas = String(cuantas);
      if (!cont.dataset.listo) {
        cont.dataset.listo = '1';
        cont.addEventListener('click', (e) => { const b = e.target.closest('.fila-b'); if (!b) return; Audio.click(); this.verDesafio(Number(b.dataset.n)); });
        $('biblio-libre').addEventListener('click', () => { Audio.click(); this.abrirLibre(); });
        $('biblio-oferta').addEventListener('click', () => { Audio.click(); this.evento('archivo_toco', { modo: 'archivo', dato: 'oferta' }); this.avisoPase(); });
      }
    },
    /**
     * Lo que jugaron mis amigos estos días, por fecha ({'2026-12-17': [{nombre, puntos}]}, el mejor primero), para las
     * caritas. Se pide una vez cada 2 minutos; mientras llega (o sin red, o sin amigos) no hay caritas.
     */
    biblioAmigos() {
      const c = this._biblioAm;
      if (c && Date.now() - c.t < 120000) return c.datos;
      if (!(window.WWAmigos && Ranking.activo() && WWAmigos.ranking)) return null;
      this._biblioAm = { t: Date.now(), datos: c ? c.datos : null };
      const desde = WW.claveDia(this.fechaDesafio(Math.max(1, WW.numeroDia() - 120)));
      const yo = Ranking.miId(this.claveNube());
      Promise.resolve().then(() => WWAmigos.ranking(this.claveNube(), 'dias', { desde })).then((filas) => {
        if (!Array.isArray(filas)) return;
        const datos = {};
        for (const f of filas) { if (!f || f.usuario === yo || !f.fecha) continue; (datos[f.fecha] = datos[f.fecha] || []).push({ nombre: String(f.nombre || '').split('#')[0], puntos: f.puntos, usuario: f.usuario }); }
        for (const k of Object.keys(datos)) datos[k].sort((a, b) => b.puntos - a.puntos);
        this._biblioAm = { t: Date.now(), datos };
        if (this.pantalla === 'p-biblioteca') this.pintarBiblioteca();
      }).catch(() => {});
      return this._biblioAm.datos;
    },

    /** Un desafío de la Biblioteca: tu marca, su ranking (En su día | Después, Todos | Amigos) y lo que se puede hacer. */
    verDesafio(n) {
      this._bd = { n, tab: this._bd && this._bd.n === n ? this._bd.tab : 'dia', filtro: this._bd && this._bd.n === n ? this._bd.filtro : 'todos', datos: {} };
      const pase = this.tienePase(), jugado = this.biblioJugado(n), libre = this.biblioLibre(n);
      this.evento('archivo_toco', { modo: 'archivo', dato: pase ? 'pase' : jugado ? 'jugado' : libre ? 'abierto' : this.videosHay() ? 'video' : 'sin_pase', palabras: n });
      const fecha = this.fechaDesafio(n), loc = this.idiomaFecha();
      const letras = WW.palabraDelDia(this.pool, fecha).desafio.p.length;
      $('bd-titulo').textContent = T('Desafío #{n}', { n });
      $('bd-sub').textContent = `${fecha.toLocaleDateString(loc, { weekday: 'long', day: 'numeric', month: 'long' })} · ${T('{n} letras', { n: letras })}`;
      const r = jugado && WW.RANGOS.find((x) => x.nombre === jugado.rango);
      $('bd-placa').innerHTML = jugado
        ? `<span class="pts">${jugado.puntos}</span><span><b>${esc(T(jugado.donde === 'dia' ? 'Lo jugaste en su día' : 'Lo jugaste en la Biblioteca'))}</b><br>${r ? `${r.icono} ${esc(T(r.nombre))}` : ''}${jugado.encontradas.length ? ` · ${esc(T('{n} palabras', { n: jugado.encontradas.length }))}` : ''}</span>`
        : `<span class="pts">—</span><span><b>${esc(T('Todavía no lo jugaste'))}</b><br>${esc(T(libre ? 'Está abierto: cuando quieras.' : 'Su ranking se mira gratis.'))}</span>`;
      this.pintarAccionesDesafio(n);
      this.pintarTablaDesafio();
      this.mostrar('p-desafio');
      // los dos rankings: el del día (partidas_diario) y el de después (sin la migración de la Biblioteca, null: no se muestra)
      const bd = this._bd, clave = WW.claveDia(fecha);
      const pedir = (k, f) => Promise.resolve().then(f).catch(() => null).then((l) => { if (this._bd !== bd) return; bd.datos[k] = l; this.pintarTablaDesafio(); });
      if (Ranking.activo()) {
        pedir('dia', () => Ranking.topDiario(clave, 200));
        pedir('despues', () => Ranking.topBiblioteca(n, 200));
      } else { bd.datos.dia = null; bd.datos.despues = null; this.pintarTablaDesafio(); }
      if (window.WWAmigos && Ranking.activo()) Promise.resolve().then(() => WWAmigos.lista(this.claveNube())).then((l) => { if (this._bd === bd && Array.isArray(l)) { bd.amigos = new Set(l.map((a) => a.amigo)); this.pintarTablaDesafio(); } }).catch(() => {});
    },
    pintarTablaDesafio() {
      const bd = this._bd, t = $('bd-tabla'); if (!bd || !t) return;
      const yo = Ranking.activo() ? Ranking.miId(this.claveNube()) : null;
      const dia = bd.datos.dia, desp = bd.datos.despues;
      // sin la tabla "Después" en la base (o sin red), queda solo "En su día"
      const conDespues = Array.isArray(desp);
      if (!conDespues && bd.tab === 'despues') bd.tab = 'dia';
      const num = (l) => (Array.isArray(l) ? ` <small>${l.length >= 200 ? '200+' : l.length}</small>` : '');
      let filas = bd.tab === 'despues' ? desp : dia;
      const cargando = filas === undefined;
      if (Array.isArray(filas) && bd.filtro === 'amigos') filas = filas.filter((f) => f.usuario === yo || (bd.amigos && bd.amigos.has(f.usuario)));
      let cuerpo = '';
      if (cargando) cuerpo = `<div class="bd-vacio">${esc(T('Cargando…'))}</div>`;
      else if (!Array.isArray(filas)) cuerpo = `<div class="bd-vacio">${esc(T(Ranking.activo() ? 'Sin conexión. El ranking necesita internet.' : 'El ranking necesita internet.'))}</div>`;
      else if (!filas.length) cuerpo = `<div class="bd-vacio">${esc(T(bd.filtro === 'amigos' ? 'Ninguno de tus amigos todavía.' : 'Todavía nadie.'))}</div>`;
      else {
        const fila = (f, i) => `<div class="bd-r${f.usuario === yo ? ' yo' : ''}"><b>${i + 1}</b><span>${esc(String(f.nombre || 'Mago'))}${f.usuario === yo ? ` <small>${esc(T('vos'))}</small>` : ''}</span><em>${f.puntos}</em></div>`;
        const mio = filas.findIndex((f) => f.usuario === yo);
        cuerpo = filas.slice(0, 10).map(fila).join('');
        if (mio >= 10) cuerpo += `<div class="bd-sep">···</div>${fila(filas[mio], mio)}`;
      }
      t.innerHTML = `<div class="bd-tabs">${['dia', 'despues'].filter((k) => k === 'dia' || conDespues).map((k) => `<button data-t="${k}" class="${bd.tab === k ? 'on' : ''}">${esc(T(k === 'dia' ? 'En su día' : 'Después'))}${num(k === 'dia' ? dia : desp)}</button>`).join('')}</div>
        ${cuerpo}
        <div class="bd-filtro">${['todos', 'amigos'].map((k) => `<button data-f="${k}" class="${bd.filtro === k ? 'on' : ''}">${esc(T(k === 'todos' ? 'Todos' : 'Amigos'))}</button>`).join('')}</div>`;
      t.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('click', () => { Audio.click(); bd.tab = b.dataset.t; this.pintarTablaDesafio(); }));
      t.querySelectorAll('[data-f]').forEach((b) => b.addEventListener('click', () => { Audio.click(); bd.filtro = b.dataset.f; this.pintarTablaDesafio(); }));
    },
    pintarAccionesDesafio(n) {
      const c = $('bd-acciones'); if (!c) return;
      const pase = this.tienePase(), jugado = this.biblioJugado(n), libre = this.biblioLibre(n), video = this.videosHay();
      const vende = this.playBilling || this.pagoWebDisponible();
      const carta = (id, ic, b, s) => `<button class="bd-jugar" id="${id}">${ic}<span><b>${esc(b)}</b><small>${esc(s)}</small></span></button>`;
      let html = '';
      if (jugado) {
        if (this.retoDisponible()) html += `<button class="bd-retar" id="bd-retar">${WWIconos.html('amigos')}<span><b>${esc(T('Retá a un amigo con el #{n}', { n }))}</b><small>${esc(T('Hiciste {p}. ¿Lo superan?', { p: jugado.puntos }))}</small></span></button>`;
        html += `<div class="bd-dos"><button class="btn btn-secundario" id="bd-palabras">${esc(T('Mis palabras'))}</button><button class="btn btn-secundario" id="bd-otra">${esc(T('Jugar otra vez'))}</button></div>`;
        html += `<p class="bd-nota">${esc(T('Repetirlo no cuenta: vale la primera vez.'))}</p>`;
      } else if (libre) {
        html += carta('bd-jugar', WWIconos.html('calendario'), T('Jugar el #{n}', { n }), T('3 minutos · la primera vez cuenta para el ranking de Después'));
      } else {
        if (video) html += carta('bd-video', WWIconos.html('video'), T('Ver un video y jugarlo'), T('Queda abierto para siempre'));
        if (vende) html += `<button class="bd-jugar" id="bd-pase"><i class="sello-pase"></i><span><b>${esc(T('Abrilo con el Pase de Mago'))}</b><small>${esc(T('Y todos los demás, mientras tengas el Pase'))}</small></span></button>`;
        if (!video && !vende) html += `<p class="bd-nota">${esc(T('Se abre con el Pase de Mago. Por ahora, en tu país se consigue desde la app de Android.'))}</p>`;
        else html += `<p class="bd-nota">${esc(T('Mirar el ranking es gratis.'))}</p>`;
      }
      c.innerHTML = html;
      WWIconos.pintar(c);
      const on = (id, f) => { const b = $(id); if (b) b.addEventListener('click', () => { Audio.click(); f(); }); };
      on('bd-jugar', () => this.jugarDesafio(n));
      on('bd-otra', () => this.jugarDesafio(n));
      on('bd-pase', () => this.avisoPase());
      on('bd-video', () => this.videoDesafio(n));
      on('bd-palabras', () => this.verMisPalabras(n));
      on('bd-retar', () => {
        const j = this.biblioJugado(n); if (!j) return;
        const base = j.palabra || WW.palabraDelDia(this.pool, this.fechaDesafio(n)).desafio.p;
        this.abrirRetar({ entrada: 'biblioteca', pest: 'amigos', marca: { base, puntos: j.puntos, palabras: j.encontradas.length, mejor: j.mejor || '', encontradas: j.encontradas.slice(0, 300), origen: 'archivo' } });
      });
    },
    jugarDesafio(n) {
      if (!this.biblioLibre(n)) return this.pintarAccionesDesafio(n);
      this.nuevaPartida('archivo', { fecha: this.fechaDesafio(n) });
    },
    /** Un video abre ESE desafío para siempre (si el video no carga, se abre igual: no es culpa del mago). */
    videoDesafio(n) {
      const A = window.WWAnuncios; if (!A || !A.disponible()) return this.avisoPase();
      Promise.resolve().then(() => A.conPremio('desafio')).catch(() => ({ falla: true })).then((r) => {
        if (!r || !(r.premio || r.falla)) { this.toast(`${WWIconos.html('video')}<div>${esc(T('El video se cortó antes del final. Cuando quieras, probamos de nuevo.'))}</div>`); return; }
        Estado.abrirConVideo(this.biblioClave(n), this.hoy); Estado.guardar();
        this.toast(`${WWIconos.html('libro')}<div><b>${esc(T('El #{n} es tuyo para siempre', { n }))}</b>${r.premio ? '' : `<br><small>${esc(T('El video no cargó, pero te lo abrí igual.'))}</small>`}</div>`, 'logro');
        this.jugarDesafio(n);
      });
    },
    verMisPalabras(n) {
      const j = this.biblioJugado(n); if (!j) return;
      const l = j.encontradas.slice().sort((a, b) => b.length - a.length || a.localeCompare(b));
      this.modal(`<h3>${esc(T('TUS PALABRAS DEL #{n}', { n }))}</h3>${l.length ? `<div class="hist-palabras" data-no-t>${l.map((w) => `<span class="chip-palabra">${esc(w.toUpperCase())}</span>`).join(' ')}</div>` : `<p>${esc(T('De ese día no quedaron guardadas tus palabras.'))}</p>`}`, [{ texto: T('Listo'), clase: 'btn-primario' }]);
    },


    /**
     * Compras de Play (game/js/compras.js): son del celular (de la cuenta de Google), no de un mago.
     * Al abrir y al volver a la app se le pregunta a Play qué tiene; si cambió, se repinta lo que depende del Pase.
     */
    compras() {
      if (!window.WWCompras) return;
      const mirar = () => WWCompras.restaurar(this.idNube()).then((cambio) => { if (cambio) this.repintarPase(); this.revisarPase(); });
      WWCompras.disponible().then((si) => {
        this.playBilling = si;
        if (!si) return;
        mirar();
        document.addEventListener('visibilitychange', () => { if (!document.hidden) mirar(); });
      });
    },
    idNube() { try { return Estado.perfil ? Ranking.miId(this.claveNube()) : null; } catch (e) { return null; } },
    repintarPase() {
      if (!Estado.perfil) return;
      const pant = document.querySelector('.pantalla:not(.oculto)');
      if (pant && pant.id === 'p-tienda') this.renderTienda();
      if (this.pantalla === 'p-biblioteca') this.pintarBiblioteca();
      if (this.pantalla === 'p-desafio' && this._bd) this.pintarAccionesDesafio(this._bd.n);
      this.pintarPracticas();
      this.pintarPerfil();
      this.pintarMagoPase();
    },

    // ------------------------------------------------ recorrido del Pase (lab/premium.html, elegido por Owen el 12/10/2026)
    /** Lo que el perfil recuerda del Pase: si lo vio activo, qué trajes de temporada ya le avisamos y los avisos de venta. */
    pase() { const p = Estado.perfil; p.pase = p.pase || { visto: false, trajes: {}, cancelAviso: null }; p.ventas = p.ventas || { dia: null, no: {} }; return p.pase; },

    /**
     * Avisos de venta: como mucho uno por día; nunca a quien tiene el Pase, ni en las primeras partidas, ni donde no
     * se puede comprar; dos "Ahora no" a un mismo aviso lo callan una semana.
     */
    puedeVender(id) {
      const p = Estado.perfil; if (!p || this.tienePase() || !(this.playBilling || this.pagoWebDisponible())) return false;
      this.pase();
      if ((p.stats.partidas || 0) < 3 || p.ventas.dia === this.hoy) return false;
      const n = p.ventas.no[id];
      return !(n && n.hasta && n.hasta > this.hoy);
    },
    vendio(id) { this.pase(); Estado.perfil.ventas.dia = this.hoy; Estado.guardar(); },
    ahoraNo(id) {
      this.pase();
      const no = Estado.perfil.ventas.no, n = no[id] || { veces: 0 };
      n.veces++;
      if (n.veces >= 2) { const d = new Date(this.hoy + 'T12:00:00'); d.setDate(d.getDate() + 7); n.hasta = d.toISOString().slice(0, 10); n.veces = 0; }
      no[id] = n; Estado.guardar();
    },

    /** Al volver al inicio: la tarjeta "¿te está gustando?" (D) o el traje nuevo de temporada para quien tiene el Pase (G). */
    momentosPase() {
      const p = Estado.perfil; if (!p) return;
      const ps = this.pase();
      setTimeout(() => {
        if (this.pantalla !== 'p-menu' || !$('modal').classList.contains('oculto')) return;
        if (this.tienePase()) {
          const k = CONFIG.trajeTemporada, v = k && Magos.PALETAS[k];
          if (v && !ps.trajes[k]) {
            ps.trajes[k] = true; Estado.guardar();
            this.modal(`<h3>TE GUARDÉ EL TRAJE ${esc(v.nombre.toUpperCase())}</h3><div class="modal-silabo" data-pose="happy" data-paleta="${k}"></div><p>Viene con tu Pase, por la temporada.</p>`, [
              { texto: 'Después', clase: 'btn-secundario' },
              { texto: 'Ponérmelo', clase: 'btn-primario', accion: () => this.ponerTraje(k) },
            ]);
          }
          return;
        }
        if (!ps.gusta && Estado.rachaVigente(this.hoy) >= 3 && this.puedeVender('gusta')) {
          ps.gusta = true; this.vendio('gusta');
          this.modal(`<h3>¡${Estado.rachaVigente(this.hoy)} DÍAS SEGUIDOS!</h3><div class="modal-silabo" data-pose="happy" data-paleta="${CONFIG.trajeTemporada || 'turquesa'}"></div><p>Word Wizard lo hace una sola persona. Si te gusta, con el <b>Pase de Mago</b> la ayudás a seguir y te llevás la Biblioteca entera.</p>`, [
            { texto: 'Ahora no', clase: 'btn-secundario', accion: () => this.ahoraNo('gusta') },
            { texto: 'Ver el Pase', clase: 'btn-primario', accion: () => this.avisoPase() },
          ]);
        }
      }, 900);
    },

    /** Después de preguntarle a Play: si canceló, hasta cuándo sigue (una vez); si se terminó, qué conserva (H). */
    revisarPase() {
      const p = Estado.perfil; if (!p || !window.WWCompras) return;
      if (this.saludando()) { setTimeout(() => this.revisarPase(), 1500); return; }   // después del saludo de Silabo (bosque feliz, 29)
      const ps = this.pase(), e = WWCompras.estadoPase();
      if (e || this.tienePase()) {
        if (!ps.visto) { ps.visto = true; Estado.guardar(); }
        if (e && e.cancelada && e.expira && ps.cancelAviso !== e.expira) {
          ps.cancelAviso = e.expira; Estado.guardar();
          const f = new Date(e.expira), dia = `${String(f.getDate()).padStart(2, '0')}/${String(f.getMonth() + 1).padStart(2, '0')}`;
          this.toast(this.playBilling ? `Tu Pase sigue hasta el ${dia}. Si querés retomarlo, está en Google Play.` : T('Tu Pase sigue hasta el {f}. Si querés retomarlo, lo sacás de nuevo desde acá.', { f: dia }));
        }
        this.avisoVencePase(e, ps);
        return;
      }
      // el que terminó: en la app de Play y también en la web (Mercado Pago, v2.6x: antes se iba sin aviso)
      if (ps.visto && (this.playBilling || this.pagoWebDisponible())) {
        ps.visto = false; ps.cancelAviso = null; Estado.guardar();
        this.repintarPase();
        this.modal(`<h3>TU PASE TERMINÓ</h3><div class="modal-silabo"></div><p>Gracias por estos meses: <b>tus trajes y tu progreso siguen siendo tuyos.</b></p><p>${esc(T('Siguen gratis el desafío del día, el Gran Ceibo y una partida libre por día.'))}</p>`, [
          { texto: 'Entendido', clase: 'btn-secundario' },
          { texto: 'Volver al Pase', clase: 'btn-primario', accion: () => this.avisoPase() },
        ]);
      }
    },

    /**
     * Pase de Mercado Pago que NO se renueva solo (pago único de 30 días o el anual): un aviso, una sola vez, cuando le
     * quedan 2 días o menos. El mensual automático y el de Play se renuevan solos y no lo ven (10/12/2026).
     */
    avisoVencePase(e, ps) {
      if (this.playBilling || !e || !e.expira || e.cancelada || ps.venceAviso === e.expira) return;
      const hasta = new Date(e.expira), faltan = (hasta - Date.now()) / 864e5;
      if (isNaN(hasta) || faltan > 2 || faltan <= 0) return;
      if (!this.tieneCuenta() || !window.WWCuenta || !WWCuenta.accionMP) return;
      WWCuenta.accionMP(this.claveNube(), 'estado').then((r) => {
        if (!r || r.error || r.auto || ps.venceAviso === e.expira) return;
        ps.venceAviso = e.expira; Estado.guardar();
        const dia = `${String(hasta.getDate()).padStart(2, '0')}/${String(hasta.getMonth() + 1).padStart(2, '0')}`;
        const mostrar = () => {
          if (this.saludando()) return setTimeout(mostrar, 1500);   // después del saludo de Silabo al que vuelve (bosque feliz, 29)
          this.modal(`<h3>${esc(T('TU PASE VENCE PRONTO'))}</h3><div class="modal-silabo" data-pose="happy" data-paleta="${CONFIG.trajeTemporada}"></div><p>${esc(T('Tu Pase va hasta el {f} y no se renueva solo.', { f: dia }))}</p><p>${esc(T('Cuando venza, lo sacás de nuevo desde Mi mago. Tus trajes y tu progreso siguen siendo tuyos.'))}</p>`, [
            { texto: T('Entendido'), clase: 'btn-primario' },
          ]);
        };
        mostrar();
      }).catch(() => {});
    },

    /** F · Bienvenida: fiesta, Silabo con el traje de temporada y lo que se destrabó, cada cosa con su botón. */
    bienvenidaPase() {
      const ps = this.pase(), k = CONFIG.trajeTemporada, v = k && Magos.PALETAS[k];
      ps.visto = true; if (k) ps.trajes[k] = true; Estado.guardar();
      Audio.logro(); this.confeti(80);
      const item = (t, b, acc) => `<button class="pase-bienv" data-acc="${acc}">${t}<em>${b}</em></button>`;
      this.modal(`<h3>¡YA TENÉS EL PASE DE MAGO!</h3><div class="modal-silabo" data-pose="happy" data-paleta="${k || 'turquesa'}"></div><p>Gracias por darme una mano. Mirá lo que se abrió:</p>
        <div class="pase-bienv-grilla">${item(T('La Biblioteca entera'), T('Ver desafíos ▸'), 'biblioteca')}${item(T('Partida libre sin límite'), T('Jugar ▸'), 'practica')}${v ? item(`Traje ${esc(v.nombre)}`, 'Ponérmelo ✓', 'traje') : ''}${item('Tu sello del Pase', 'En tu mago ★', 'sello')}</div>`, [{ texto: '¡Vamos!', clase: 'btn-primario' }]);
      $('modal-caja').querySelectorAll('.pase-bienv').forEach((b) => b.addEventListener('click', () => {
        const a = b.dataset.acc;
        if (a === 'traje') { this.ponerTraje(k); b.querySelector('em').textContent = 'Puesto ✓'; return; }
        if (a === 'sello') { Audio.click(); return; }
        $('modal').classList.add('oculto'); Audio.click();
        if (a === 'practica') this.mostrar('p-practica'); else this.verBiblioteca();
      }));
    },
    ponerTraje(k) {
      const p = Estado.perfil; if (!p || !Magos.PALETAS[k]) return;
      Audio.click(); p.sombrero = k; Estado.guardar();
      for (const m of ['titulo', 'menu', 'juego', 'mapa']) this.magos[m].setPaleta(k);
      this.pintarMagoTarjeta();
    },

    /** Pase de Mago activo (mensual o anual): lo dice Play (WWCompras); perfil.derechos queda por compatibilidad. */
    tienePase() {
      if (window.WWCompras && WWCompras.tienePase()) return true;
      const d = Estado.perfil && Estado.perfil.derechos;
      return !!(d && (d.pase_mensual || d.pase_anual));
    },

    /** Cobro de Play; al volver, agradece y repinta. */
    async comprar(sku, nombre) {
      if (/^pase/.test(sku)) this.evento('pase_toque', { dato: sku });
      const r = await WWCompras.comprar(sku, this.idNube());
      if (r === 'ok') {
        this.repintarPase();
        if (WWCompras.PASE.includes(sku)) return this.bienvenidaPase();
        this.modal(`<h3>¡GRACIAS!</h3><div class="modal-silabo" data-pose="happy"></div><p>${esc(nombre)} ya es tuyo. ¡Me encanta cómo te queda! 💚</p>`, [{ texto: '¡Vamos!', clase: 'btn-primario' }]);
      } else if (r === 'error') {
        this.toast('No se pudo completar la compra. No se te cobró nada.');
      }
    },

    avisoCompra(v) {
      const k = Object.keys(Magos.PALETAS).find((x) => Magos.PALETAS[x] === v);
      const texto = v.especial.apoyo ? 'Gracias por querer darme una mano. 💚' : 'Un traje para lucirte: no da ninguna ventaja.';
      if (!this.playBilling && this.pagoWebDisponible()) {
        // en la web: Mercado Pago, en pesos, una sola vez y para siempre. Queda en la cuenta del mago.
        const cab = `<h3>${esc(v.nombre.toUpperCase())}</h3><div class="modal-silabo" data-paleta="${k}"></div><p>${texto}</p>`;
        if (!this.tieneCuenta()) {
          return this.modal(`${cab}<p>${T('Para que el traje quede guardado y lo tengas en todos tus dispositivos, primero guardá tu progreso (con Google o con tu mail).')}</p>`, [
            { texto: 'Ahora no', clase: 'btn-secundario' },
            { texto: T('Guardar mi progreso'), clase: 'btn-primario', accion: () => this.entrarCuenta(this.claveNube()) },
          ]);
        }
        return this.modal(`${cab}<p class="pase-nota">${T('Pagás una sola vez con Mercado Pago (tarjeta, débito o dinero en cuenta). Es tuyo para siempre.')}</p>`, [
          { texto: 'Ahora no', clase: 'btn-secundario' },
          { texto: T('Pagar {p}', { p: this.pesos(this.precioTrajeMP(v)) }), clase: 'btn-primario', accion: () => this.pagarMP(v.especial.sku) },
        ]);
      }
      if (!this.playBilling) {
        return this.modal(`<h3>${esc(v.nombre.toUpperCase())}</h3><div class="modal-silabo" data-paleta="${k}"></div><p>${texto}</p><p>${esc(T('En tu país, por ahora los trajes especiales se consiguen desde la app de Android (Google Play).'))}</p>`, [{ texto: 'Dale', clase: 'btn-primario' }]);
      }
      WWCompras.precios([v.especial.sku]).then((pr) => {
        const precio = (pr[v.especial.sku] || {}).precio;
        this.modal(`<h3>${esc(v.nombre.toUpperCase())}</h3><div class="modal-silabo" data-paleta="${k}"></div><p>${texto}</p>`, [
          { texto: 'Ahora no', clase: 'btn-secundario' },
          { texto: precio ? 'Comprar · ' + precio : 'Comprar', clase: 'btn-primario', accion: () => this.comprar(v.especial.sku, v.nombre) },
        ]);
      });
    },

    /**
     * La pantalla del Pase (variante B de lab/pase.html, elegida por Owen el 12/10/2026): lo que incluye en cuatro
     * fichas, Silabo con el traje de la temporada y dos tarjetas de precio (la anual marcada).
     */
    /**
     * Todo lo que incluye el Pase, en un solo lugar (v3, 17/12/2026): lo usan la pantalla del Pase (web y Play) y Mi Pase.
     * Cada lugar del juego que ofrece el Pase (sin vidas, archivo sin llaves, Práctica, tienda, Mi mago, capítulos) abre
     * avisoPase(). Si el Pase suma algo, va acá y en la línea corta de RESUMEN_PASE. "Sin anuncios" sale solo el día
     * que haya anuncios (WWAnuncios.disponible()): prometerlo antes no dice nada (QA 17/12/2026).
     */
    incluyePase() {
      const ficha = (ic, t) => `<div><i class="ic" data-ic="${ic}"></i><span>${esc(T(t))}</span></div>`;
      return `<div class="pase-inc pase-inc-todo">${ficha('corazon', 'Vidas sin límite en el Gran Ceibo')}${ficha('calendario', 'La Biblioteca entera: todos los desafíos')}${ficha('vela', 'Partida libre sin límite')}${ficha('pista', 'Poderes libres en la partida libre')}${ficha('libro', 'Los capítulos de Aventura')}${ficha('estrella', 'El traje especial de cada temporada')}${window.WWAnuncios && WWAnuncios.disponible() ? ficha('escudo', 'Sin anuncios') : ''}${ficha('medalla', 'Tu sello en el mago')}</div>`;
    },
    avisoPase() {
      const incluye = this.incluyePase();
      const gratis = `<p class="pase-nota">${esc(T('Gratis para siempre: el desafío del día, el Gran Ceibo y una partida libre por día.'))}</p>`;
      const cabeza = `<h3>PASE DE MAGO</h3><div class="modal-silabo" data-pose="happy" data-paleta="${CONFIG.trajeTemporada}"></div>`;
      if (this.tienePase()) return this.gestionPase();
      const frase = `<p data-no-t>${T('Con el <b>Pase de Mago</b> jugás todo lo que quieras. Y me ayudás a seguir creciendo.')}</p>`;
      if (!this.playBilling) {
        const intro = `${cabeza}${frase}${incluye}`;
        // fuera de Argentina (o sin conexión con las cuentas) en la web no se cobra: se dice dónde se consigue (QA 17/12/2026)
        if (!this.pagoWebDisponible()) { this.evento('pase_visto', { dato: 'pronto' }); return this.modal(`${intro}<p>${esc(T('En tu país, por ahora el Pase se consigue desde la app de Android (Google Play).'))}</p>${gratis}`, [{ texto: T('Entendido'), clase: 'btn-primario' }]); }
        // en la web (iPhone, compu): Mercado Pago, en pesos. El mensual se renueva solo (suscripción, desde el 17/11/2026,
        // con baja desde el juego); el anual es un pago único. Queda en la cuenta del mago.
        const P = CONFIG.preciosMP, fmt = (n) => '$ ' + n.toLocaleString('es-AR');
        const regalo = Math.round(12 - P.anio / P.mes);
        const planes = `<div class="pase-planes">
          <button class="pase-plan" data-plan="auto"><small>${T('Por mes')}</small><b>${fmt(P.mes)}</b><span>${T('se renueva solo')}</span></button>
          <button class="pase-plan sel" data-plan="anio">${regalo >= 2 ? `<em class="pase-cinta">${T('{n} meses de regalo', { n: regalo })}</em>` : ''}<small>${T('1 año')}</small><b>${fmt(P.anio)}</b><span>${fmt(Math.round(P.anio / 12))} ${T('por mes')}</span></button>
        </div>`;
        if (!this.tieneCuenta()) {
          this.evento('pase_visto', { dato: 'sin_cuenta' });
          return this.modal(`${intro}${planes}<p>${T('Para que el Pase quede guardado y lo tengas en todos tus dispositivos, primero guardá tu progreso (con Google o con tu mail).')}</p>${gratis}`, [
            { texto: 'Ahora no', clase: 'btn-secundario' },
            { texto: T('Guardar mi progreso'), clase: 'btn-primario', accion: () => this.entrarCuenta(this.claveNube()) },
          ]);
        }
        let plan = 'anio';
        this.evento('pase_visto', { dato: 'mp' });
        const notas = {
          anio: T('Pagás una sola vez con Mercado Pago (tarjeta, débito o dinero en cuenta). No se renueva solo.'),
          auto: T('Se cobra solo cada mes con Mercado Pago. Lo das de baja cuando quieras desde acá, y el Pase sigue hasta fin de ese mes.'),
        };
        this.modal(`${intro}${planes}${gratis}<p class="pase-nota" id="pase-nota-plan">${notas.anio}</p>`, [
          { texto: 'Ahora no', clase: 'btn-secundario' },
          { texto: T('Pagar con Mercado Pago'), clase: 'btn-primario', accion: () => this.pagarMP(plan) },
        ]);
        $('modal-caja').querySelectorAll('.pase-plan').forEach((b) => b.addEventListener('click', () => {
          Audio.click(); plan = b.dataset.plan;
          $('modal-caja').querySelectorAll('.pase-plan').forEach((x) => x.classList.toggle('sel', x === b));
          const n = $('pase-nota-plan'); if (n) n.textContent = notas[plan] || notas.anio;
        }));
        return;
      }
      this.evento('pase_visto', { dato: 'play' });
      WWCompras.precios(WWCompras.PASE).then((pr) => {
        const m = pr.pase_mensual, a = pr.pase_anual;
        // "meses de regalo": lo que se ahorra con el anual contra 12 mensuales, con los precios de Play de ese país
        const regalo = m && a && m.moneda === a.moneda ? Math.round(12 - a.valor / m.valor) : 0;
        const porMes = a ? WWCompras.formato(Number.isInteger(a.valor) ? Math.round(a.valor / 12) : Math.round(a.valor / 12 * 100) / 100, a.moneda) : '';
        const planes = `<div class="pase-planes">
          <button class="pase-plan" data-sku="pase_mensual"><small>Por mes</small><b>${m ? m.precio : '—'}</b><span>cancelás cuando quieras</span></button>
          <button class="pase-plan sel" data-sku="pase_anual">${regalo >= 2 ? `<em class="pase-cinta">${regalo} meses de regalo</em>` : ''}<small>Por año</small><b>${a ? a.precio : '—'}</b><span>${porMes ? `${porMes} por mes` : ''}</span></button>
        </div>`;
        let sku = 'pase_anual';
        this.modal(`${cabeza}${frase}${incluye}${planes}${gratis}<p class="pase-nota">Se renueva solo; lo cancelás cuando quieras desde Google Play.</p>`, [
          { texto: 'Ahora no', clase: 'btn-secundario' },
          { texto: 'Sacar el Pase anual', clase: 'btn-primario', accion: () => this.comprar(sku, 'El Pase de Mago') },
        ]);
        const caja = $('modal-caja'), boton = caja.querySelector('.fila:last-child .btn-primario');
        caja.querySelectorAll('.pase-plan').forEach((b) => b.addEventListener('click', () => {
          Audio.click(); sku = b.dataset.sku;
          caja.querySelectorAll('.pase-plan').forEach((x) => x.classList.toggle('sel', x === b));
          boton.textContent = window.WWI18n.t(sku === 'pase_anual' ? 'Sacar el Pase anual' : 'Sacar el Pase mensual');
        }));
      });
    },

    /** Debajo del Pase activo: en la app de Play se maneja desde Play; el pagado con Mercado Pago dice hasta cuándo va. */
    notaPaseActivo() {
      if (this.playBilling) return '<p class="pase-nota">Lo manejás (o lo cancelás) desde Google Play → Pagos y suscripciones.</p>';
      const e = window.WWCompras && WWCompras.estadoPase(), hasta = e && e.expira ? new Date(e.expira) : null;
      return hasta && !isNaN(hasta) ? `<p class="pase-nota">${T('Tu Pase va hasta el {f}. Para seguir, lo renovás desde acá cuando venza.', { f: hasta.toLocaleDateString('es-AR') })}</p>` : '';
    },
    /**
     * Mi Pase (v2.57, 18/11/2026): todo junto y a mano desde Mi mago. Hasta cuándo va, si se renueva solo y, más abajo y
     * chiquito (que esté si lo buscan, sin gritarlo), la baja de la renovación y el botón de arrepentimiento.
     */
    gestionPase() {
      const cabeza = `<h3>${esc(T('MI PASE DE MAGO'))}</h3><div class="modal-silabo" data-pose="happy" data-paleta="${CONFIG.trajeTemporada}"></div>`;
      const incluye = this.incluyePase();
      const fecha = (iso) => { const d = iso ? new Date(iso) : null; return d && !isNaN(d) ? d.toLocaleDateString('es-AR') : ''; };
      if (this.playBilling) {
        this.modal(`${cabeza}<p>${esc(T('Tu Pase está activo. ¡Gracias por darme una mano! 💚'))}</p>${incluye}<p class="pase-nota">${esc(T('Lo manejás desde Google Play → Pagos y suscripciones: ahí ves cuándo se renueva, lo das de baja o pedís un reembolso.'))}</p><button class="btn-link-cuenta pase-baja" id="pase-play">${esc(T('Abrir mis suscripciones de Google Play'))}</button>`, [{ texto: 'Listo', clase: 'btn-primario' }]);
        $('pase-play').addEventListener('click', () => { location.href = 'https://play.google.com/store/account/subscriptions?package=com.capralabsgames.wordwizard'; });
        return;
      }
      const e = window.WWCompras && WWCompras.estadoPase(), hasta = fecha(e && e.expira);
      this.modal(`${cabeza}<div class="pase-estado"><b>${esc(T('Activo'))}</b>${hasta ? `<span>${esc(T('hasta el {f}', { f: hasta }))}</span>` : ''}</div><p class="pase-nota" id="pase-renueva">${esc(T('Mirando tu Pase…'))}</p>${incluye}<div class="pase-gestion" id="pase-gestion"></div>`, [{ texto: '¡Genial!', clase: 'btn-primario' }]);
      if (!this.tieneCuenta() || !window.WWCuenta || !WWCuenta.accionMP) { const n = $('pase-renueva'); if (n) n.textContent = T('Cuando venza, lo renovás desde acá.'); return; }
      WWCuenta.accionMP(this.claveNube(), 'estado').then((r) => {
        const n = $('pase-renueva'), caja = $('pase-gestion'); if (!n || !caja) return;
        if (!r || r.error) { n.textContent = T('Cuando venza, lo renovás desde acá.'); return; }
        const renueva = fecha(r.renueva || (r.expira && new Date(Date.parse(r.expira) - 3 * 864e5).toISOString()));
        n.textContent = r.auto ? T('Se renueva solo el {f} con Mercado Pago.', { f: renueva }) : T('No se renueva solo: cuando venza, lo sacás de nuevo desde acá.');
        const links = [];
        if (r.auto) links.push(`<button class="pase-link" data-a="baja">${esc(T('Dar de baja la renovación'))}</button>`);
        if (r.devolucion) links.push(`<button class="pase-link" data-a="arrepentimiento">${esc(T('Botón de arrepentimiento (hasta el {f})', { f: fecha(r.devolucion.hasta) }))}</button>`);
        links.push(`<button class="pase-link" data-a="ayuda">${esc(T('¿Algún problema con un pago?'))}</button>`);
        caja.innerHTML = links.join('');
        caja.querySelectorAll('.pase-link').forEach((b) => b.addEventListener('click', () => {
          Audio.click();
          if (b.dataset.a === 'baja') this.bajaPaseMP(renueva);
          else if (b.dataset.a === 'arrepentimiento') this.arrepentimientoPase(r.devolucion);
          else this.ayudaPago();
        }));
      });
    },
    /** Botón de arrepentimiento: dentro de los 10 días del cobro devuelve todo, automático una vez por cuenta. */
    arrepentimientoPase(dev) {
      if (dev && !dev.automatica) return this.ayudaPago(true);
      this.modal(`<h3>${esc(T('¿TE ARREPENTISTE?'))}</h3><div class="modal-silabo"></div><p>${esc(T('Te devuelvo todo lo que pagaste por el Pase. Vuelve al mismo medio de pago con Mercado Pago, en unos días.'))}</p><p class="pase-nota">${esc(T('El Pase se cierra ahora y no se cobra más. Tu progreso y tus trajes siguen siendo tuyos.'))}</p>`, [
        { texto: T('Mejor no'), clase: 'btn-secundario' },
        { texto: T('Pedir la devolución'), clase: 'btn-primario', accion: async () => {
          this.toast(`<div><b>${esc(T('Pidiendo la devolución…'))}</b></div>`);
          const r = await WWCuenta.accionMP(this.claveNube(), 'devolver');
          if (r && r.ok) {
            try { this.pase().cancelAviso = null; Estado.guardar(); } catch (e) { /* nada */ }
            await this.sincronizarCuenta(); this.repintarPase();
            const monto = r.monto ? this.pesos(r.monto) : '';
            this.modal(`<h3>${esc(T('LISTO'))}</h3><div class="modal-silabo"></div><p>${esc(monto ? T('Te devolví {m}. Mercado Pago lo acredita en unos días, según tu medio de pago.', { m: monto }) : T('Ya pedí la devolución. Mercado Pago lo acredita en unos días, según tu medio de pago.'))}</p><p class="pase-nota">${esc(T('Gracias por probarlo. Si algo no te gustó, contame desde Ayuda: me sirve un montón.'))}</p>`, [{ texto: 'Dale', clase: 'btn-primario' }]);
          } else if (r && r.error === 'manual') {
            this.ayudaPago(true);
          } else {
            this.toast(`<div><b>${esc(T('No se pudo hacer la devolución'))}</b><br><small>${esc(T('Probá de nuevo en un rato. Si sigue, escribime y lo resuelvo yo.'))}</small></div>`);
            if (window.WWReportes && WWReportes.error) WWReportes.error('Mercado Pago: no se pudo devolver', { error: r && r.error, detalle: r && r.detalle });
          }
        } },
      ]);
    },
    /** Pagos que no se resuelven solos: un mail a soporte con lo necesario ya escrito. */
    ayudaPago(arrepentimiento) {
      const mail = 'soporte@capralabsgames.com';
      const asunto = arrepentimiento ? 'Arrepentimiento de compra - Word Wizard' : 'Ayuda con un pago - Word Wizard';
      const cuerpo = `${arrepentimiento ? 'Quiero arrepentirme de mi compra y que me devuelvan el dinero.' : 'Tengo un problema con un pago:'}\n\nMago: ${(Estado.perfil && Estado.perfil.nombre) || ''}\nCuenta: ${this.idNube() || ''}\n`;
      const href = `mailto:${mail}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
      this.modal(`<h3>${esc(arrepentimiento ? T('ARREPENTIMIENTO') : T('AYUDA CON UN PAGO'))}</h3><div class="modal-silabo"></div><p>${esc(arrepentimiento ? T('Escribime y te devuelvo el dinero. Ya dejé el mail armado con los datos de tu cuenta.') : T('Escribime y lo resuelvo. Ya dejé el mail armado con los datos de tu cuenta.'))}</p><p class="pase-nota">${mail}</p>`, [
        { texto: 'Cerrar', clase: 'btn-secundario' },
        { texto: T('Escribir el mail'), clase: 'btn-primario', accion: () => { location.href = href; } },
      ]);
    },
    /** ¿Se puede pagar en la web? Con Mercado Pago, en pesos: para quien juega desde Argentina. */
    pagoWebDisponible() {
      if (this.playBilling || !window.WWCuenta || !WWCuenta.activo()) return false;
      let zona = '';
      try { zona = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* nada */ }
      return /^America\/(Argentina|Buenos_Aires|Cordoba|Catamarca|Jujuy|Mendoza)/.test(zona);
    },
    /** Lleva a Mercado Pago a pagar el Pase. Vuelve a ?pago=ok|pendiente|error (ver revisarPagoMP). */
    precioTrajeMP(v) { return v.especial.apoyo ? CONFIG.preciosMP.apoyo : CONFIG.preciosMP.traje; },
    pesos(n) { return '$ ' + n.toLocaleString('es-AR'); },
    async pagarMP(plan) {
      if (/^(auto|anio|mes)/.test(plan)) this.evento('pase_toque', { dato: 'mp_' + plan });
      this.toast(`<div><b>${esc(T('Abriendo Mercado Pago…'))}</b></div>`);
      const r = await WWCuenta.pagarMP(this.claveNube(), plan);
      if (r.url) { try { localStorage.setItem('ww.pagoMP', JSON.stringify({ plan, t: Date.now() })); } catch (e) { /* nada */ } location.href = r.url; return; }
      this.toast(`<div><b>${esc(T('No se pudo abrir el pago'))}</b><br><small>${esc(T('Probá de nuevo en un rato. Si sigue, escribime desde Ayuda.'))}</small></div>`);
      if (window.WWReportes && WWReportes.error) WWReportes.error('Mercado Pago: no se pudo armar el pago', { error: r.error, plan });
    },
    /** Al volver de Mercado Pago (?pago=…&payment_id=…): confirma el pago y trae el Pase de la cuenta. */
    async revisarPagoMP() {
      let q;
      try { q = new URLSearchParams(location.search); } catch (e) { return; }
      const pago = q.get('pago');
      if (!pago) return;
      const id = q.get('payment_id') || q.get('collection_id');
      try { history.replaceState(null, '', location.pathname); } catch (e) { /* nada */ }
      let guardado = null;
      try { guardado = JSON.parse(localStorage.getItem('ww.pagoMP') || 'null'); } catch (e) { /* nada */ }
      const sku = guardado && /^traje_/.test(guardado.plan) ? guardado.plan : null;
      const k = sku && Object.keys(Magos.PALETAS).find((x) => Magos.PALETAS[x].especial && Magos.PALETAS[x].especial.sku === sku);
      if (k) return this.revisarTrajeMP(pago, id, k);
      if (pago === 'error') return setTimeout(() => this.toast(`<div><b>${esc(T('El pago no se hizo'))}</b><br><small>${esc(T('No se te cobró nada. Podés probar de nuevo cuando quieras.'))}</small></div>`), 1500);
      if (pago === 'pendiente') return setTimeout(() => this.toast(`<div><b>${esc(T('Tu pago está pendiente'))}</b><br><small>${esc(T('Cuando Mercado Pago lo acredite, el Pase se activa solo.'))}</small></div>`), 1500);
      if (id && window.WWCuenta) await WWCuenta.confirmarMP(id);
      // el mensual automático vuelve con ?preapproval_id=…: se confirma la suscripción (puede tardar unos segundos en quedar autorizada)
      const sus = pago === 'suscripcion' ? q.get('preapproval_id') : null;
      const vueltas = pago === 'suscripcion' ? 7 : 4;
      // en el iPhone, Mercado Pago vuelve a Safari y no a la app del inicio: si acá no está la cuenta, se avisa que vuelva a la app
      // (la app se fija sola al abrirse: pagoPendienteMP)
      if (!this.tieneCuenta()) { if (sus && window.WWCuenta && WWCuenta.confirmarSusMP) await WWCuenta.confirmarSusMP(sus); return this.volverALaApp(); }
      // el Pase llega con las compras de la cuenta
      for (let i = 0; i < vueltas && !this.tienePase(); i++) {
        if (sus && window.WWCuenta && WWCuenta.confirmarSusMP) await WWCuenta.confirmarSusMP(sus);
        await this.sincronizarCuenta(); if (!this.tienePase()) await new Promise((r) => setTimeout(r, 2500));
      }
      if (this.tienePase()) {
        try { localStorage.removeItem('ww.pagoMP'); } catch (e) { /* nada */ }
        this.repintarPase(); this.bienvenidaPase();
        if (this.fueraDeLaApp()) setTimeout(() => this.toast(`<div><b>${esc(T('¿Jugás desde el ícono de inicio?'))}</b><br><small>${esc(T('Abrilo: el Pase ya está ahí también.'))}</small></div>`), 4000);
      } else this.toast(`<div><b>${esc(T('Recibimos tu pago'))}</b><br><small>${esc(T('El Pase se activa en unos minutos. Si no, escribime desde Ayuda.'))}</small></div>`);
    },

    /** En el iPhone con el juego en el inicio, ¿esta pestaña es Safari y no la app? */
    fueraDeLaApp() { return /iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.standalone === false; },
    volverALaApp() {
      const app = this.fueraDeLaApp();
      this.modal(`<h3>${esc(T('¡PAGO RECIBIDO!'))}</h3><div class="modal-silabo" data-pose="happy"></div><p>${esc(app ? T('Volvé a Word Wizard desde el ícono de tu pantalla de inicio: lo que compraste ya te está esperando ahí.') : T('Volvé a Word Wizard donde lo estabas jugando: lo que compraste ya te está esperando ahí.'))}</p>`, [{ texto: 'Dale', clase: 'btn-primario' }]);
    },
    /**
     * La app al volver al frente (v2.57): si salió a pagar hace poco y Mercado Pago no la trajo de vuelta (iPhone),
     * trae las compras de la cuenta y, si llegó el Pase o el traje, festeja como si hubiera vuelto.
     */
    async pagoPendienteMP() {
      if (this.playBilling || this.revisandoPagoMP || !this.tieneCuenta()) return;
      let g = null;
      try { g = JSON.parse(localStorage.getItem('ww.pagoMP') || 'null'); } catch (e) { return; }
      if (!g || !g.plan || Date.now() - g.t > 2 * 3600e3) return;
      const k = /^traje_/.test(g.plan) && Object.keys(Magos.PALETAS).find((x) => Magos.PALETAS[x].especial && Magos.PALETAS[x].especial.sku === g.plan);
      const listo = () => (k ? this.tieneTraje(k) : this.tienePase());
      if (listo()) { try { localStorage.removeItem('ww.pagoMP'); } catch (e) { /* nada */ } return; }
      this.revisandoPagoMP = true;
      try { await this.sincronizarCuenta(); } finally { this.revisandoPagoMP = false; }
      if (!listo()) return;
      try { localStorage.removeItem('ww.pagoMP'); } catch (e) { /* nada */ }
      this.repintarPase();
      if (k) { this.ponerTraje(k); this.modal(`<h3>¡GRACIAS!</h3><div class="modal-silabo" data-pose="happy" data-paleta="${k}"></div><p>${esc(T('{n} ya es tuyo. ¡Me encanta cómo te queda! 💚', { n: Magos.PALETAS[k].nombre }))}</p>`, [{ texto: '¡Vamos!', clase: 'btn-primario' }]); }
      else this.bienvenidaPase();
    },

    /** El botón de baja del Pase mensual automático (17/11/2026): deja de cobrarse y el Pase sigue hasta fin de mes. */
    bajaPaseMP(fecha) {
      this.modal(`<h3>${esc(T('¿DAR DE BAJA?'))}</h3><div class="modal-silabo"></div><p>${esc(T('No se te va a cobrar más. Tu Pase sigue hasta el {f} y tus trajes y tu progreso son tuyos para siempre.', { f: fecha }))}</p>`, [
        { texto: T('Mejor no'), clase: 'btn-secundario' },
        { texto: T('Dar de baja'), clase: 'btn-primario', accion: async () => {
          const r = await WWCuenta.accionMP(this.claveNube(), 'cancelar');
          if (r && r.ok) {
            try { this.pase().cancelAviso = null; Estado.guardar(); } catch (e) { /* nada */ }
            await this.sincronizarCuenta();
            this.toast(`<div><b>${esc(T('Listo, no se renueva más'))}</b><br><small>${esc(T('Tu Pase sigue hasta el {f}. Gracias por darme una mano. 💚', { f: fecha }))}</small></div>`);
          } else {
            this.toast(`<div><b>${esc(T('No se pudo dar de baja'))}</b><br><small>${esc(T('Probá de nuevo en un rato, o desde Mercado Pago → Suscripciones.'))}</small></div>`);
            if (window.WWReportes && WWReportes.error) WWReportes.error('Mercado Pago: no se pudo dar de baja', { error: r && r.error });
          }
        } },
      ]);
    },

    /** La vuelta de Mercado Pago cuando se compró un traje especial: lo confirma, lo trae de la cuenta y se lo pone. */
    async revisarTrajeMP(pago, id, k) {
      const v = Magos.PALETAS[k];
      if (pago === 'error') return setTimeout(() => this.toast(`<div><b>${esc(T('El pago no se hizo'))}</b><br><small>${esc(T('No se te cobró nada. Podés probar de nuevo cuando quieras.'))}</small></div>`), 1500);
      if (pago === 'pendiente') return setTimeout(() => this.toast(`<div><b>${esc(T('Tu pago está pendiente'))}</b><br><small>${esc(T('Cuando Mercado Pago lo acredite, el traje llega solo.'))}</small></div>`), 1500);
      if (id && window.WWCuenta) await WWCuenta.confirmarMP(id);
      for (let i = 0; i < 4 && !this.tieneTraje(k); i++) { await this.sincronizarCuenta(); if (!this.tieneTraje(k)) await new Promise((r) => setTimeout(r, 2500)); }
      try { localStorage.removeItem('ww.pagoMP'); } catch (e) { /* nada */ }
      if (!this.tieneTraje(k)) return this.toast(`<div><b>${esc(T('Recibimos tu pago'))}</b><br><small>${esc(T('El traje llega en unos minutos. Si no, escribime desde Ayuda.'))}</small></div>`);
      const p = Estado.perfil;
      p.sombrero = k; Estado.guardar();
      for (const mg of ['titulo', 'menu', 'juego', 'mapa']) if (this.magos[mg]) this.magos[mg].setPaleta(k);
      Audio.victoria(); this.confeti(80);
      this.modal(`<h3>¡GRACIAS!</h3><div class="modal-silabo" data-pose="happy" data-paleta="${k}"></div><p>${esc(T('{n} ya es tuyo. ¡Me encanta cómo te queda! 💚', { n: v.nombre }))}</p>`, [{ texto: '¡Vamos!', clase: 'btn-primario' }]);
    },

    /** Recordatorio diario (game/js/recordatorio.js). hora null = apagar. */
    async cambiarRecordatorio(hora) {
      const R = window.WWRecordatorio; if (!R) return;
      const sel = $('aj-recordatorio');
      if (hora === null) { await R.apagar(); this.toast('Recordatorio apagado.'); return; }
      const r = await R.prender(hora);
      if (r === 'ok') this.toast(`Listo: si un día no jugaste el desafío, te aviso a las ${hora} h.`);
      if (r === 'ok' || r === 'denegado') this.metrica(r === 'ok' ? 'rec_si' : 'rec_denegado');
      else {
        if (sel) sel.value = R.estado().on ? String(R.estado().hora) : '';
        if (r === 'instalar') this.toast('En iPhone, los avisos llegan con el juego instalado en la pantalla de inicio.');
        else if (r === 'denegado') this.toast('El celular no dejó mandar avisos. Activalos para Word Wizard en los ajustes del celular.');
        else this.toast('No se pudo prender el recordatorio. Probá de nuevo más tarde.');
      }
    },
    /**
     * ¿Te aviso mañana? Al terminar una partida de cualquier modo (v2.61, 09/12/2026: antes solo después del desafío, y si
     * había otro cartel abierto se perdía para siempre; casi nadie lo prendía). Hasta 2 veces, en días distintos; nunca al
     * que lo apagó en Ajustes ni al que el celular ya le negó el permiso. Espera a que se cierre otro aviso (nombre,
     * nivel); mientras tanto la invitación a la Práctica espera a este. El tablero cuenta rec_visto, rec_si, rec_no.
     */
    ofrecerRecordatorio(intentos) {
      const R = window.WWRecordatorio, p = Estado.perfil;
      const fin = () => { this._recPendiente = false; };
      if (!p || !R || !R.disponible() || R.pideInstalar() || R.estado().on) return fin();
      if (window.Notification && Notification.permission === 'denied') return fin();
      const o = R.ofertas();
      if (o.apagado || o.n >= 2 || o.dia === this.hoy || this.pantalla !== 'p-resultado') return fin();
      if (!$('modal').classList.contains('oculto')) {
        this._recPendiente = true;
        if ((intentos || 0) < 30) setTimeout(() => this.ofrecerRecordatorio((intentos || 0) + 1), 900); else fin();
        return;
      }
      fin();
      R.marcarOferta(this.hoy);
      this.metrica('rec_visto');
      const racha = p.racha > 0 ? ` ${T('Tu racha va en')} <b>${p.racha} ${p.racha === 1 ? T('día') : T('días')}</b>.` : '';
      this.modal(`<h3>${T('¿TE AVISO MAÑANA?')}</h3><div class="modal-silabo" data-pose="happy"></div>
        <p>${T('Mañana hay un desafío nuevo, la misma palabra para todos.')}${racha}</p>
        <p>${T('Si a la tarde todavía no lo jugaste, te mando un solo aviso. Lo apagás cuando quieras en Ajustes.')}</p>`, [
        { texto: 'Ahora no', clase: 'btn-secundario', accion: () => this.metrica('rec_no') },
        { texto: 'Sí, a las 19 h', clase: 'btn-primario', accion: () => this.cambiarRecordatorio(R.HORA_DEF) },
      ]);
    },

    // ------------------------------------------------ la partida libre (antes, la Práctica)
    /** Las partidas libres de hoy: {fecha, n (jugadas), videos (las que se ganaron con un video)}. */
    practicasHoy() {
      const p = Estado.perfil;
      if (!p.practicasHoy || p.practicasHoy.fecha !== this.hoy) p.practicasHoy = { fecha: this.hoy, n: 0 };
      return p.practicasHoy;
    },
    /** Las gratis por día: mientras no haya videos, CONFIG.biblioteca.libreGratisDia; con videos, libreConVideos. */
    limitePracticas() { return this.esTester() ? CONFIG.practicasTester : this.videosHay() ? CONFIG.biblioteca.libreConVideos : CONFIG.biblioteca.libreGratisDia; },
    libresQuedan() { if (!Estado.perfil) return 0; if (this.tienePase()) return Infinity; const h = this.practicasHoy(); return Math.max(0, this.limitePracticas() + (h.videos || 0) - h.n); },
    practicasQuedan() { return this.libresQuedan(); },
    /** Desde la Biblioteca: con partidas, a elegir el largo; sin ellas, un video (si hay) o el Pase. */
    abrirLibre() {
      if (this.libresQuedan() > 0) return this.mostrar('p-practica');
      if (this.videosHay()) return this.videoLibre(() => this.mostrar('p-practica'));
      this.avisoPracticas();
    },
    /** Un video = una partida libre (si el video no carga, se da igual). */
    videoLibre(despues) {
      const A = window.WWAnuncios; if (!A || !A.disponible()) return;
      Promise.resolve().then(() => A.conPremio('libre')).catch(() => ({ falla: true })).then((r) => {
        if (!r || !(r.premio || r.falla)) { this.toast(`${WWIconos.html('video')}<div>${esc(T('El video se cortó antes del final. Cuando quieras, probamos de nuevo.'))}</div>`); return; }
        const h = this.practicasHoy(); h.videos = (h.videos || 0) + 1; Estado.guardar();
        if (despues) despues();
      });
    },
    esTester() { try { return localStorage.getItem('ww.tester') === '1'; } catch (e) { return false; } },
    /**
     * Práctica A (lab/practica-archivo.html): el récord de cada largo con el reloj elegido, y el ¡A JUGAR! lo recuerda.
     * Cada texto va en su propio span (el traductor trabaja por nodo de texto).
     */
    pintarRecordsPractica() {
      if (!Estado.perfil || !$('practica-resumen')) return;
      const reloj = $('practica-reloj').checked, largo = this.largoPractica || 7;
      document.querySelectorAll('#p-practica [data-rec]').forEach((el) => {
        const r = Estado.record(Number(el.dataset.rec), reloj);
        el.innerHTML = r ? `<span>${esc(T('récord'))}</span> ${r}` : '';
      });
      const r = Estado.record(largo, reloj);
      $('practica-resumen').innerHTML = `<span>${esc(T('{n} letras', { n: largo }))}</span> · <span>${esc(T(reloj ? '3 minutos' : 'sin fin'))}</span>`
        + (r ? ` · <span>${esc(T('récord'))}</span> ${r}` : '');
    },
    /** Lo que cuesta cada poder en la práctica (la misma regla que costoPractica, con una práctica nueva). */
    pintarPoderesPractica() {
      const el = $('practica-poderes'); if (!el || !Estado.perfil) return;
      if (this.tienePase()) { el.innerHTML = `<span class="nota"><i class="sello-pase"></i> <span>${esc(T('Con tu Pase, en la partida libre los poderes no cuestan nada.'))}</span></span>`; return; }
      const p = Estado.perfil, pp = (k, ic, nombre, extra) => {
        const inv = p.inventario[k] || 0;
        const val = extra ? `<em class="gratis">${esc(extra)}</em>` : inv > 0 ? `<em>x${inv}</em>` : `<em>${WWIconos.html('moneda')}${this.precioPractica(k)}</em>`;
        return `<span class="pp">${WWIconos.html(ic)}<span>${esc(T(nombre))}</span> ${val}</span>`;
      };
      const vende = this.playBilling || this.pagoWebDisponible();
      el.innerHTML = pp('pista', 'pista', 'Pista', T('1 gratis')) + pp('tiempo', 'arena', 'Reloj') + pp('ojo', 'ojo', 'Ojo')
        + `<span class="nota">${esc(T('Después de la gratis, primero lo que tenés y si no, a mitad de precio.'))}</span>`
        + (vende ? `<button class="chip-pase" type="button" id="practica-poderes-pase"><i class="sello-pase"></i><span>${esc(T('Poderes libres con el Pase'))}</span></button>` : `<span class="nota">${esc(T('Con el Pase, todos libres.'))}</span>`);
      const bp = $('practica-poderes-pase');
      if (bp) bp.onclick = () => { Audio.click(); this.avisoPase(); };
    },
    pintarPracticas() {
      this.pintarRecordsPractica(); this.pintarPoderesPractica();
      const q = this.libresQuedan(), el = $('practica-quedan');
      if (!el) return;
      el.classList.toggle('agotadas', q === 0);
      const txt = q === Infinity ? T('Partida libre sin límite con tu Pase de Mago') : q === 0 ? T(this.videosHay() ? 'Ya jugaste la de hoy. Con un video, otra.' : 'Ya jugaste la de hoy. Mañana hay otra.')
        : T(q === 1 ? 'Te queda 1 partida libre hoy' : 'Te quedan {n} partidas libres hoy', { n: q });
      el.innerHTML = (q === Infinity ? '<i class="sello-pase"></i> ' : '') + `<span>${esc(txt)}</span>`
        + (q === Infinity || !(this.playBilling || this.pagoWebDisponible()) ? '' : `<button class="chip-pase" type="button"><i class="sello-pase"></i><span>${esc(T('∞ con el Pase de Mago'))}</span></button>`);
      const ch = el.querySelector('.chip-pase');
      if (ch) ch.onclick = () => { Audio.click(); this.avisoPase(); };
    },
    /** Sin partidas libres: lo que sigue gratis y el Pase (o, con videos, un video = una partida). */
    avisoPracticas() {
      const vende = this.playBilling || this.pagoWebDisponible(), video = this.videosHay();
      const lim = this.limitePracticas();
      this.modal(`<h3>${esc(T('¡QUÉ RACHA!'))}</h3><div class="modal-silabo" data-pose="happy"></div><p>${esc(T(lim === 1 ? 'Ya jugaste tu partida libre de hoy. Mañana hay otra.' : 'Ya jugaste tus partidas libres de hoy. Mañana hay más.'))}</p><p data-no-t>${esc(T('Mientras tanto siguen el desafío del día y el Gran Ceibo.'))}${vende ? ' ' + esc(T('Con el Pase de Mago, sin límite.')) : ''}</p>`, [
        { texto: T('Mañana sigo'), clase: 'btn-secundario' },
        video ? { texto: T('Ver un video: una partida'), clase: vende ? 'btn-secundario' : 'btn-primario', accion: () => this.videoLibre(() => this.mostrar('p-practica')) } : null,
        vende ? { texto: T('Ver el Pase'), clase: 'btn-primario', accion: () => this.avisoPase() } : null,
      ].filter(Boolean));
    },

    /** Lo que la Torre ya dio hoy en monedas (el tope es CONFIG.topeTorre). */
    torreHoy() {
      const p = Estado.perfil;
      if (!p.torreHoy || p.torreHoy.fecha !== this.hoy) p.torreHoy = { fecha: this.hoy, monedas: 0 };
      return p.torreHoy;
    },

    /** Torre: se llegó al objetivo del piso. El piso ya está ganado, pero el reloj sigue: cada palabra más suma. */
    objetivoLogrado() {
      const pa = this.partida;
      pa.superado = true;
      this.limpiarEfectos();
      if (pa.jefe) {
        Audio.victoria(); this.sacudir(true); this.vineta('flash-oro');
        this.banner('⚔️', pa.nombreJefe.toUpperCase(), 'Jefe vencido', 'oro');
        this.magos.jefe.animar('sad', 2500);
        setTimeout(() => this.elJefe().classList.add('vencido'), 1200);
        if (pa.rafaga) { pa.rafaga.idx = null; pa.rafaga.prox = Infinity; $('fichas').classList.remove('viento-aviso'); this.renderFichas(); }
        if (pa.niebla) { pa.niebla.tapadas = []; pa.niebla.prox = Infinity; this.renderFichas(); }
        if (pa.apagon) { pa.apagon.prox = Infinity; pa.apagon.fin = 0; $('fichas').classList.remove('apagon'); }
        pa.ventisca = null; pa.hornoFrio = false;
        this.confeti(80);
      } else {
        Audio.nivel(); this.vineta('flash-oro');
        this.banner('🎯', '¡OBJETIVO!', pa.arcade.arbol ? T('El nivel es tuyo') : 'El piso es tuyo', 'oro');
        this.confeti(35);
      }
      this.magos.juego.animar('happy', 1400);
      if (pa.arcade.arbol) this.arbolMarca(pa);
      // después del festejo, la próxima meta: la segunda estrella (o la tercera, si ya llegó a la mitad)
      setTimeout(() => {
        if (this.partida !== pa || pa.terminada) return;
        const ar = pa.arcade.arbol;
        if (this.estrellasPiso(pa) >= 3) { pa.avisoEst = 3; this.globo(T(ar ? '¡Nivel ganado con tres estrellas!' : '¡Piso ganado con tres estrellas!'), 'wow'); }
        else if (this.estrellasPiso(pa) >= 2) { pa.avisoEst = 2; this.globo(ar ? T('¡Nivel ganado con dos estrellas! Con {n} palabras, la tercera', { n: this.cortesEstrellas(pa)[1] }) : T('¡Piso ganado con dos estrellas! Llegá a la mitad para la tercera'), 'wow'); }
        else this.globo(ar ? T('¡Nivel ganado! Con {n} palabras, segunda estrella', { n: this.cortesEstrellas(pa)[0] }) : T('¡Piso ganado! Con un tercio de las palabras, segunda estrella'), 'wow');
      }, 1300);
      const b = $('btn-terminar');
      b.textContent = 'Subir ▲';
      b.classList.remove('oculto'); b.classList.add('btn-subir');
      this.renderProgreso(); this.renderPoderes();
    },

    /** Con el piso ya ganado: festejo cuando llega a un tercio de las palabras (segunda estrella) y a la mitad (tercera). */
    avisoEstrella(pa) {
      if (pa.arcade && pa.arcade.arbol) this.arbolMarca(pa);
      const est = this.estrellasPiso(pa);
      if (est <= (pa.avisoEst || 1)) return;
      pa.avisoEst = est;
      Audio.moneda(); this.confeti(est >= 3 ? 50 : 20);
      if (est >= 3) this.banner(WWIconos.html('estrella'), T('¡TERCERA ESTRELLA!'), T('Lo que sigue suma puntos'), 'oro');
      else this.banner(WWIconos.html('estrella'), T('¡SEGUNDA ESTRELLA!'), T('Ahora, la mitad de las palabras'), 'oro');
    },

    /** Cierre del piso: por tiempo (con el objetivo cumplido), porque tocó "Subir" o porque encontró todas. */
    pisoSuperado(motivo) {
      const pa = this.partida, p = Estado.perfil;
      if (pa.terminada) return;
      if (pa.arcade.arbol) return this.nivelGanado(motivo);
      pa.terminada = true; clearInterval(pa.timer);
      this.limpiarSeleccion();
      const rest = motivo === 'tiempo' || !pa.deadline ? 0 : Math.max(0, Math.round((pa.deadline - Date.now()) / 1000));
      const extra = Math.max(0, pa.puntosPiso - pa.objetivo);
      let bonusMonedas = 2 + Math.floor(rest / 15) + Math.floor(extra / 12);
      // v2.43: bonus fijo por piso (antes era piso × 10 y arriba del 20 valía más que el piso mismo)
      const bonusPiso = 20, bonusTiempo = Math.floor(rest / 3);
      let bonusPts = bonusPiso + bonusTiempo;
      const cap = pa.arcade.cap, t = cap ? this.capitulo(cap) : this.torre(), nuevo = !(pa.arcade.piso in t.primera);
      if (pa.jefe) { bonusMonedas += 10; bonusPts += 40; pa.arcade.jefes += 1; if (!cap) { p.arcade.jefes = (p.arcade.jefes || 0) + 1; t.checkpoint = Math.max(t.checkpoint || 0, pa.arcade.piso); } }
      if (cap) {
        const yaTerminado = !!t.terminado;
        t.mejorPiso = Math.max(t.mejorPiso || 0, pa.arcade.piso);
        if (pa.arcade.piso >= this.datosCap(cap).pisos) t.terminado = true;
        // la tanda del capítulo queda guardada con sus vidas: salir y volver no las rellena
        if (t.terminado) t.subida = null;
        else if (!yaTerminado) t.subida = { avance: pa.arcade.piso, vidas: pa.arcade.vidas };
      }
      // repetir un piso ya pasado no da monedas ni cambia el ranking: cuenta lo que hiciste la primera vez
      if (!nuevo) bonusMonedas = 0;
      else { t.primera[pa.arcade.piso] = pa.puntos + bonusPts; pa.arcade.puntosNuevos = (pa.arcade.puntosNuevos || 0) + pa.puntos + bonusPts; pa.arcade.pisosNuevos = (pa.arcade.pisosNuevos || 0) + 1; }
      // estrellas (v2.55): ★ el objetivo, ★★ un tercio de las palabras, ★★★ la mitad. Cada estrella nueva da monedas,
      // también al repetir el piso: es lo que hace volver, sin que repetir sea una fábrica de monedas (hay 3 por piso)
      const est = this.estrellasPiso(pa), estAntes = (t.estrellas && t.estrellas[pa.arcade.piso]) || 0;
      if (est > estAntes) { t.estrellas = Object.assign({}, t.estrellas, { [pa.arcade.piso]: est }); bonusMonedas += (est - estAntes) * CONFIG.monedasEstrella; }
      // tope diario de monedas de la Torre
      const hoyTorre = this.torreHoy();
      const ganadas = bonusMonedas;
      bonusMonedas = Math.max(0, Math.min(bonusMonedas, CONFIG.topeTorre - hoyTorre.monedas));
      hoyTorre.monedas += bonusMonedas;
      const topeAlcanzado = bonusMonedas < ganadas;
      Estado.sumarMonedas(bonusMonedas); pa.arcade.monedas += bonusMonedas; pa.monedasGanadas += bonusMonedas;
      pa.arcade.puntajeTotal += pa.puntos + bonusPts;
      pa.arcade.palabrasTotal += pa.encontradas.length;
      if (!cap) p.arcade.mejorPiso = Math.max(p.arcade.mejorPiso, pa.arcade.piso);
      // al ranking en cada piso nuevo (quien deja la subida a la mitad también figura); los capítulos no tienen ranking
      if (nuevo && !cap) this.enviarTorre();
      this.anotarTiempo(pa);
      if (cap) Estado.guardar(); else this.guardarSubida(pa.arcade);
      this.limpiarEfectos();
      if (motivo === 'tiempo') { Audio.campana(); this.globo('¡Tiempo! Piso cerrado', 'wow'); }
      else if (motivo === 'completa') { Audio.victoria(); this.confeti(60); }
      this.magos.juego.animar('happy', 1500);
      const sig = pa.arcade.piso + 1;
      if (!cap) this.mision('piso', sig);
      this.anunciarLogros(Logros.evaluar(p, { tipo: 'piso' }));
      const info = { pa, bonusPts, bonusMonedas, rest, extra, bonusPiso, bonusTiempo, topeAlcanzado, repetido: !nuevo, est, estAntes };
      this._tModalPiso = setTimeout(() => this.resumenPiso(info), motivo === 'subir' ? 350 : 1100);
    },

    /** Resumen del piso ganado: las cuentas aparecen de a una y el jugador decide cuándo seguir. */
    resumenPiso(info) {
      const { pa } = info;
      if (this.partida !== pa || pa.arcade.cerrada) return;
      const fila = (txt, val, clase) => `<li class="${clase || ''}"><span>${txt}</span><b>${val}</b></li>`;
      const filas = [
        fila(pa.jefe ? 'Daño al jefe' : 'Objetivo', `${pa.objetivo} pts ✓`),
        info.extra ? fila('Puntos extra', '+' + info.extra, 'extra') : '',
        fila('Palabras', pa.encontradas.length),
        fila('Bonus del piso', '+' + (info.bonusPiso + (pa.jefe ? 40 : 0))),
        info.bonusTiempo ? fila('Tiempo sobrante', `+${info.bonusTiempo} (${info.rest} s)`) : '',
        info.repetido ? fila(T('Ya lo habías pasado'), T(pa.arcade.cap ? 'solo suman las estrellas nuevas' : 'solo suman las estrellas nuevas, no el ranking'), 'extra') : '',
        !info.repetido || info.bonusMonedas || info.topeAlcanzado ? fila(info.topeAlcanzado ? 'Monedas (tope del día)' : 'Monedas', `+${info.bonusMonedas} ${WWIconos.html('moneda')}`) : '',
        fila(pa.arcade.cap ? 'Total del capítulo' : 'Total de la subida', pa.arcade.puntajeTotal + ' pts', 'total'),
      ].filter(Boolean).join('');
      const titulo = info.est >= 3 ? esc(T('¡TRES ESTRELLAS!')) : pa.jefe ? `¡${esc(pa.nombreJefe.toUpperCase())} VENCIDO!` : `¡PISO ${pa.arcade.piso} SUPERADO!`;
      // las estrellas del piso: las nuevas se encienden de a una (v2.55)
      const estHtml = `<div class="estrellas-piso" role="img" aria-label="${esc(T('{n} de 3 estrellas', { n: info.est }))}">${[1, 2, 3].map((i) => `<span class="${i <= info.est ? (i > info.estAntes ? 'nueva' : 'on') : ''}">${WWIconos.html('estrella')}</span>`).join('')}</div>
        <p class="estrellas-meta">${esc(T(info.est >= 3 ? 'Encontraste la mitad de las palabras del piso o más' : info.est === 2 ? 'Llegá a la mitad de las palabras para la tercera estrella' : 'Encontrá un tercio de las palabras para la segunda estrella'))}</p>`;
      // las palabras del piso: las que hiciste y las que te faltaron (pedido de los testers, 14/10)
      this.modal(`<h3>${titulo}</h3><div class="modal-silabo" data-pose="happy"></div>${estHtml}<ul class="resumen-piso">${filas}</ul>
        <button class="btn-link-cuenta" id="piso-ver">Ver las palabras del piso</button>
        <div id="piso-palabras" class="res-palabras piso-palabras oculto">${this.htmlPalabras({ base: pa.base, encontradas: pa.encontradas, nucleo: pa.nucleo })}</div>`, [
        pa.arcade.cap
          ? { texto: pa.arcade.piso >= this.datosCap(pa.arcade.cap).pisos ? T('Ver cómo quedó') : T('Seguir al piso {n}', { n: pa.arcade.piso + 1 }), clase: 'btn-primario', accion: () => this.siguienteCap(pa) }
          : { texto: pa.arcade.piso >= WWMapa.PISOS_CAPITULO ? 'Llegar a la cima' : `Seguir al piso ${pa.arcade.piso + 1}`, clase: 'btn-primario', accion: () => this.verTorre(info) },
      ]);
      $('piso-ver').addEventListener('click', () => {
        Audio.click(); const l = $('piso-palabras'); l.classList.toggle('oculto');
        $('piso-ver').textContent = l.classList.contains('oculto') ? 'Ver las palabras del piso' : 'Ocultar las palabras';
      });
      // primero las estrellas nuevas, con sonido y chispas; después las cuentas de a una
      const nuevas = [...document.querySelectorAll('.estrellas-piso .nueva')];
      nuevas.forEach((s, i) => {
        s.style.animationDelay = (300 + i * 420) + 'ms';
        setTimeout(() => { if (this.partida === pa && !pa.arcade.cerrada) { Audio.moneda(); this.confeti(info.est >= 3 && i === nuevas.length - 1 ? 70 : 18); } }, 300 + i * 420);
      });
      if (info.est >= 3 && nuevas.length) setTimeout(() => { if (this.partida === pa) Audio.victoria(); }, 300 + nuevas.length * 420);
      else if (pa.jefe) setTimeout(() => { if (this.partida === pa) Audio.logro(); }, 300);
      const desde = 300 + nuevas.length * 420;
      const lis = document.querySelectorAll('.resumen-piso li');
      lis.forEach((li, i) => { li.style.animationDelay = (desde + i * 260) + 'ms'; });
      lis.forEach((li, i) => setTimeout(() => Audio.tecla(), desde + i * 260));
    },

    /**
     * Estrellas de un piso recién ganado: ★ el objetivo, ★★ un tercio de las palabras exigidas, ★★★ la mitad (sin contar las del
     * ojo arcano). Umbrales del 11/11/2026 con los datos de los testers: en 200 desafíos de 3 minutos nadie encontró todas
     * (máximo 89 %, mediana 40 %, la mitad o más en el 31 %); un piso dura 75 s, así que "todas" era imposible.
     */
    estrellasPiso(pa) {
      const propias = pa.nEnc - [...pa.ojos].filter((w) => pa.nucleo.has(w)).length;
      const [c2, c3] = this.cortesEstrellas(pa);
      if (pa.total && propias >= c3) return 3;
      if (pa.total && propias >= c2) return 2;
      return 1;
    },
    /** Palabras para la 2.ª y 3.ª estrella. En el Gran Ceibo, 25 % y 40 % (con un tercio y la mitad, la 3.ª salía en el 2-4 % de los
     *  niveles según docs/ARBOL-DIFICULTAD.md); en la Torre y los capítulos, un tercio y la mitad. */
    cortesEstrellas(pa) {
      const t = pa.total || 0;
      return pa.arcade && pa.arcade.arbol ? [Math.ceil(t * 0.25), Math.ceil(t * 0.4)] : [Math.ceil(t / 3), Math.ceil(t / 2)];
    },
    /** Estrellas juntadas en la Torre o en un capítulo (la mejor de cada piso). */
    estrellasDe(t) { return Object.values((t && t.estrellas) || {}).reduce((s, n) => s + (Number(n) || 0), 0); },

    renderTienda() {
      const p = Estado.perfil, cont = $('tienda');
      if (!cont) return;
      document.querySelectorAll('#modal-caja [data-tt]').forEach((b) => b.classList.toggle('on', b.dataset.tt === (this._tiendaTab || 'comprar')));
      if (this._tiendaTab === 'tuyo') return this.renderLoTuyo(cont);
      const items = [
        { k: 'pista', icono: WWIconos.html('pista'), nombre: 'Pista', desc: 'Muestra el principio de una palabra' },
        { k: 'tiempo', icono: WWIconos.html('arena'), nombre: 'Reloj de arena', desc: '+20 segundos' },
        { k: 'ojo', icono: WWIconos.html('ojo'), nombre: 'Ojo arcano', desc: 'Revela una palabra (vale la mitad)' },
        { k: 'vela', icono: WWIconos.html('vela'), nombre: 'Vela de racha', desc: 'Si un día no podés jugar, tu racha sigue', max: CONFIG.velasMax },
        { k: 'escudo', icono: WWIconos.html('escudo'), nombre: 'Escudo', desc: 'Los errores no cortan el combo' },
      ];
      cont.innerHTML = '';
      for (const it of items) {
        const d = document.createElement('div');
        d.className = 'tienda-item';
        d.innerHTML = `<span>${it.icono}</span><div><b>${it.nombre}</b> <small>${it.desc} · tenés x${p.inventario[it.k] || 0}</small></div><button class="btn btn-primario">${WWIconos.html('moneda')}${CONFIG.precios[it.k]}</button>`;
        const b = d.querySelector('button');
        b.disabled = p.monedas < CONFIG.precios[it.k] || (it.max && (p.inventario[it.k] || 0) >= it.max);
        if (it.max && (p.inventario[it.k] || 0) >= it.max) b.innerHTML = 'Máx.';
        b.addEventListener('click', () => {
          if (p.monedas < CONFIG.precios[it.k] || (it.max && (p.inventario[it.k] || 0) >= it.max)) return;
          Estado.sumarMonedas(-CONFIG.precios[it.k]); p.inventario[it.k] = (p.inventario[it.k] || 0) + 1;
          Audio.moneda(); Estado.guardar();
          const saldo = document.querySelector('.tienda-saldo'); if (saldo) saldo.innerHTML = `TENÉS ${p.monedas} ${WWIconos.html('moneda')}`;
          this.renderTienda();
        });
        cont.appendChild(d);
      }
      // trajes de Silabo: llegan solos con el nivel, o se adelantan con monedas (solo se ven distinto, no dan ventaja)
      const cab = document.createElement('h4'); cab.className = 'tienda-cab'; cab.textContent = 'Trajes de Silabo'; cont.appendChild(cab);
      for (const [k, v] of Object.entries(Magos.PALETAS)) {
        if (v.especial || v.nivel <= 1 || v.nivel > 100) continue;
        const tiene = this.tieneTraje(k), precio = PRECIO_TRAJE(v.nivel);
        const d = document.createElement('div');
        d.className = 'tienda-item traje' + (tiene ? ' tiene' : ''); d.dataset.k = k;
        d.innerHTML = `<span class="mini-mago">${window.Silabo.mago(Object.assign({}, window.Silabo.OFICIAL, { colores: v.c, adorno: v.adorno, estilo: v.estilo }))}</span><div><b>${esc(v.nombre)}</b> <small>${tiene ? (p.sombrero === k ? 'Lo tenés puesto' : 'Ya es tuyo') : `Gratis en el nivel ${v.nivel}`}</small></div><button class="btn ${tiene ? 'btn-secundario' : 'btn-primario'}">${tiene ? (p.sombrero === k ? '✓' : 'Usar') : `${WWIconos.html('moneda')}${precio}`}</button>`;
        const b = d.querySelector('button');
        d.addEventListener('click', (e) => { if (!e.target.closest('button')) this.verTraje(k, d); });
        if (!tiene) b.disabled = p.monedas < precio;
        if (tiene && p.sombrero === k) b.disabled = true;
        b.addEventListener('click', () => {
          if (!tiene) {
            if (p.monedas < precio) return;
            Estado.sumarMonedas(-precio);
            p.trajes = Object.assign({}, p.trajes, { [k]: true });
            Audio.logro(); this.confeti(30);
          } else Audio.click();
          p.sombrero = k; Estado.guardar();
          for (const m of ['titulo', 'menu', 'juego', 'mapa']) this.magos[m].setPaleta(k);
          const saldo = document.querySelector('.tienda-saldo'); if (saldo) saldo.innerHTML = `TENÉS ${p.monedas} ${WWIconos.html('moneda')}`;
          this.renderTienda();
        });
        cont.appendChild(d);
      }
      // especiales y apoyo: pagos desde la app de Play (todavía no: "pronto"). Nunca dan ventaja.
      const cabE = document.createElement('h4'); cabE.className = 'tienda-cab'; cabE.textContent = 'Especiales'; cont.appendChild(cabE);
      for (const [k, v] of Object.entries(Magos.PALETAS)) {
        if (!v.especial) continue;
        const tiene = this.tieneTraje(k);
        if (v.especial.desde && this.hoy < v.especial.desde && !tiene) continue;   // traje de una temporada que todavía no empezó
        const d = document.createElement('div');
        d.className = 'tienda-item traje especial' + (tiene ? ' tiene' : '') + (v.especial.apoyo ? ' apoyo' : ''); d.dataset.k = k;
        const sub = (v.especial.apoyo ? 'Invitale un mate a Silabo: para quien quiera bancar el juego' : `Temporada: ${v.especial.temporada}`)
          + (k === CONFIG.trajeTemporada && !tiene ? '<span class="chip-pase chico"><i class="sello-pase"></i>Incluido en el Pase</span>' : '');
        d.innerHTML = `<span class="mini-mago">${window.Silabo.mago(Object.assign({}, window.Silabo.OFICIAL, { colores: v.c, adorno: v.adorno, estilo: v.estilo }))}</span><div><b>${esc(v.nombre)}</b> <small>${tiene ? (p.sombrero === k ? 'Lo tenés puesto' : 'Ya es tuyo') : sub}</small></div><button class="btn ${tiene ? 'btn-secundario' : 'btn-primario'}">${tiene ? (p.sombrero === k ? '✓' : 'Usar') : this.pagoWebDisponible() ? this.pesos(this.precioTrajeMP(v)) : v.especial.precio}</button>`;
        const b = d.querySelector('button');
        d.addEventListener('click', (e) => { if (!e.target.closest('button')) this.verTraje(k, d); });
        if (tiene && p.sombrero === k) b.disabled = true;
        b.addEventListener('click', () => {
          Audio.click();
          if (!tiene) return this.avisoCompra(v);
          p.sombrero = k; Estado.guardar();
          for (const mg of ['titulo', 'menu', 'juego', 'mapa']) this.magos[mg].setPaleta(k);
          this.renderTienda();
        });
        cont.appendChild(d);
      }
      const pase = document.createElement('button'); pase.className = 'tienda-pase';
      pase.innerHTML = `<b>Pase de Mago</b><small>${esc(T(window.WWAnuncios && WWAnuncios.disponible() ? 'Vidas sin límite, la Biblioteca entera, partida libre y poderes libres, sin anuncios y el traje de cada temporada' : 'Vidas sin límite, la Biblioteca entera, partida libre y poderes libres y el traje de cada temporada'))}</small><em>${this.tienePase() ? 'activo ✓' : 'ver'}</em>`;
      pase.addEventListener('click', () => { Audio.click(); this.avisoPase(); });
      cont.insertBefore(pase, cont.firstChild);
    },

    /**
     * El traje en grande, encima de la tienda: Silabo vivo con ese traje, qué trae y el mismo botón de la fila
     * (comprar, usar). "Volver" o el atrás de Android lo cierran y queda la tienda como estaba.
     */
    verTraje(k, fila) {
      const v = Magos.PALETAS[k], caja = $('modal-caja'), p = Estado.perfil;
      if (!v || !caja) return;
      Audio.click();
      this.cerrarTraje();
      const bFila = fila.querySelector('button');
      const etiqueta = fila.querySelector('small') ? fila.querySelector('small').textContent : '';
      const capa = document.createElement('div');
      capa.className = 'vista-traje';
      capa.innerHTML = `<div class="vista-traje-escena"><div class="vista-traje-mago"></div></div>
        <h3>${esc(v.nombre.toUpperCase())}</h3><p class="vista-traje-sub">${esc(etiqueta)}</p>${v.desc ? `<p>${esc(v.desc)}</p>` : ''}
        <div class="fila"><button class="btn btn-secundario" data-volver>Volver</button><button class="btn btn-primario" data-accion></button></div>`;
      const acc = capa.querySelector('[data-accion]');
      acc.innerHTML = bFila.innerHTML === '✓' ? '✓' : bFila.innerHTML;
      acc.disabled = bFila.disabled;
      if (bFila.classList.contains('btn-secundario')) acc.classList.replace('btn-primario', 'btn-secundario');
      acc.addEventListener('click', () => { this.cerrarTraje(); bFila.click(); });
      capa.querySelector('[data-volver]').addEventListener('click', () => { Audio.click(); this.cerrarTraje(); });
      caja.appendChild(capa);
      caja.scrollTop = 0;
      const mg = new Magos.Mago(capa.querySelector('.vista-traje-mago'), { paleta: k, etapa: Magos.etapaPorNivel(Math.max(p.nivel, 10)) });
      mg.chispas(14, .5, .3);
      WWIconos.pintar(capa);
    },
    cerrarTraje() { const c = document.querySelector('#modal-caja .vista-traje'); if (c) { c.remove(); return true; } return false; },

    /** ¿Hay un traje de temporada que se puede comprar y todavía no se vio en la tienda? (el puntito) */
    trajeNuevo() {
      const p = Estado.perfil, k = CONFIG.trajeTemporada;
      return !!(p && k && Magos.PALETAS[k] && p.tiendaVista !== k && !this.tieneTraje(k) && (this.playBilling || this.pagoWebDisponible()));
    },
    /** Un traje es del jugador si llegó al nivel o si lo compró con monedas. */
    tieneTraje(k) {
      const p = Estado.perfil, v = Magos.PALETAS[k];
      if (!v) return false;
      // v2.58: el traje de la temporada viene con el Pase y queda para siempre (p.pase.trajes: los que se le dieron)
      if (v.especial) return !!((p.trajes && p.trajes[k]) || (p.derechos && p.derechos[v.especial.sku]) || (window.WWCompras && WWCompras.tiene(v.especial.sku))
        || (p.pase && p.pase.trajes && p.pase.trajes[k]) || (k === CONFIG.trajeTemporada && this.tienePase()));
      return v.nivel < 100 && (p.nivel >= v.nivel || !!(p.trajes && p.trajes[k]));
    },

    terminar(motivo) {
      const pa = this.partida, p = Estado.perfil;
      if (!pa || pa.terminada) return;
      pa.terminada = true; clearInterval(pa.timer);
      this.limpiarSeleccion();
      this.limpiarEfectos();
      if (motivo === 'tiempo') { Audio.tiempoAgotado(); this.sacudir(true); }
      this.anotarTiempo(pa);

      // --- Gran Ceibo: perder un nivel gasta una vida y nunca baja de nivel
      if (pa.modo === 'arcade' && pa.arcade.arbol) return this.nivelPerdido(pa, motivo);
      // --- arcade: ¿queda vida?
      if (pa.modo === 'arcade' && motivo !== 'abandono') {
        pa.arcade.vidas -= 1;
        pa.arcade.puntajeTotal += pa.puntos;
        pa.arcade.palabrasTotal += pa.encontradas.length;
        // lo guardado apunta al último piso pasado: si se cierra la app acá, el que perdió se vuelve a jugar
        if (pa.arcade.cap) this.guardarVidasCap(pa.arcade); else this.guardarSubida(Object.assign({}, pa.arcade, { piso: pa.arcade.piso - 1 }));
        Audio.vida(); this.vineta('flash-rojo');
        this.magos.juego.animar('sad', 1500);
        if (pa.jefe) this.magos.jefe.animar('happy', 1500);
        const falta = pa.jefe ? `Le quedaban ${pa.objetivo - pa.puntosPiso} HP.` : `Quedaste a ${pa.objetivo - pa.puntosPiso} pts del objetivo.`;
        const cab = pa.jefe ? `${esc(pa.nombreJefe.toUpperCase())} RESISTIÓ` : 'SE NOS FUE EL TIEMPO';
        if (pa.arcade.vidas > 0) {
          // v2.55: perder todas las vidas manda al piso 1, así que la última se avisa
          const ultima = pa.arcade.vidas === 1 ? `<p class="aviso-ultima">${esc(T(pa.arcade.cap ? 'Te queda una vida. Tranqui: si se va, el capítulo vuelve a empezar.' : 'Te queda una vida. Tranqui: si se va, volvemos a subir desde el piso 1.'))}</p>` : '';
          this.modal(`<h3>${cab}</h3><div class="modal-silabo" data-pose="sad"></div><p>${falta} Te quedan ${WWIconos.html('corazon').repeat(pa.arcade.vidas)}.</p>${ultima}<p>Probamos con otra palabra, mismo piso.</p>`, [
            { texto: 'Reintentar piso ' + pa.arcade.piso, clase: 'btn-primario', accion: () => this.nuevaPartida('arcade', { piso: pa.arcade.piso, continuar: true, usadas: pa.arcade.usadas, reintento: true, cap: pa.arcade.cap || undefined }) },
            { texto: T('Seguir después'), clase: 'btn-secundario', accion: () => { if (pa.arcade.cap) return this.cerrarCap(pa); pa.arcade.cerrada = true; this.irMenu(); } },
          ]);
          return;
        }
        // sin vidas: la subida (o la tanda del capítulo) termina y la próxima arranca de cero
        this.sacudir(true);
        const repetido = pa.arcade.cap && this.capitulo(pa.arcade.cap).terminado;
        this.modal(`<h3>${esc(T('BUENA VUELTA'))}</h3><div class="modal-silabo" data-pose="happy"></div><p>${falta}</p><p>${esc(T(repetido ? 'Se terminó esta vuelta. El capítulo ya es tuyo.' : pa.arcade.cap ? 'El capítulo vuelve a empezar desde el piso 1. Ahora ya conocés el camino.' : 'Lo que ganaste queda con vos. La próxima subida arranca en el piso 1 y te acompaño de nuevo.'))}</p>`, [
          { texto: T('Ver cómo me fue'), clase: 'btn-primario', accion: () => this.cerrarArcade(pa) },
        ]);
        return;
      } else if (pa.modo === 'arcade') {
        pa.arcade.puntajeTotal += pa.puntos;
        pa.arcade.palabrasTotal += pa.encontradas.length;
      }
      if (pa.modo === 'arcade') return this.cerrarArcade(pa);
      if (window.WWMetricas) WWMetricas.marcar(WW.claveDia(), CONFIG.version, pa.modo);   // para el tablero ("qué juegan")
      if (pa.modo === 'reto') return this.terminarReto(pa, motivo);

      // --- diario / práctica
      const pct = pa.totalPuntos ? (pa.puntosBase / pa.totalPuntos) * 100 : 0;
      const rango = WW.rangoPorPct(pct);
      const rangoIdx = WW.RANGOS.indexOf(rango);
      let xp = 0, monedas = 0, record = null, llave = false;
      if (pa.modo === 'diario') {
        xp = Math.round(pa.puntos * 1.5 + rangoIdx * 10);
        monedas = pa.encontradas.length + rangoIdx * 4;
        p.diarios[K(this.hoy)] = { numero: pa.numero, palabra: pa.base, puntos: pa.puntos, pct: Math.round(pct * 10) / 10, rango: rango.nombre, encontradas: pa.encontradas.slice(), total: pa.total, totalPuntos: pa.totalPuntos, combo: pa.mejorCombo, fecha: this.hoy };
        p.enCurso = null;
        const rachaAntes = p.racha || 0;
        const velasUsadas = Estado.registrarRacha(this.hoy);
        // bosque feliz (idea 17): la vela que se apagó y la racha que vuelve a empezar se dicen con cariño, sin contar días perdidos
        if (velasUsadas) setTimeout(() => this.toast(`${WWIconos.html('vela')}<div><b>${esc(T('Una vela te cuidó la racha'))}</b><br><small>${esc(T(velasUsadas > 1 ? 'Se apagaron unas velas mientras no estabas. Tu racha sigue: {n} días' : 'Se apagó una vela mientras no estabas. Tu racha sigue: {n} días', { n: p.racha }))}</small></div>`, 'logro'), 1200);
        else if (rachaAntes >= 2 && p.racha === 1) setTimeout(() => this.toast(`${WWIconos.html('llama')}<div><b>${esc(T('Empieza una racha nueva'))}</b><br><small>${esc(T('Lo que jugaste sigue siendo tuyo. Hoy prendemos otra llama.'))}</small></div>`), 1200);
        this.mision('diario', 1);
        // la llave del archivo: la primera vez que se termina el desafío de hoy (con el Pase también se guarda, por si vence)
        llave = CONFIG.llaves.activas && Estado.ganarLlave('diario', this.hoy, { max: CONFIG.llaves.max });
        if (llave && !this.tienePase() && Object.keys(p.diarios).length > 1) setTimeout(() => this.toast(`${WWIconos.html('llave')}<div><b>${esc(T('+1 llave del archivo'))}</b><br><small>${esc(T('Con ella abrís un desafío de días anteriores, en Práctica.'))}</small></div>`, 'logro'), 2200);
        if (window.WWRecordatorio) WWRecordatorio.jugo(this.hoy, p.racha);
        if (Ranking.activo()) {
          const envio = { clave: this.claveNube(), fecha: this.hoy, numero: pa.numero, nombre: p.nombre, puntos: pa.puntos, palabras: pa.encontradas.length, rango: rango.nombre };
          Ranking.enviarDiario(envio);
          if (p.nombreAuto) setTimeout(() => this.pedirNombre(envio), 1400);
        }
      } else if (pa.modo === 'archivo') {
        // Biblioteca (v2.71): solo la primera vez cuenta (XP, monedas, misión y el ranking "Después"); repetir es por gusto
        // sin ninguna palabra (abrir y terminar enseguida) no gasta la primera vez: queda para jugarlo de verdad
        const yaJugado = this.biblioJugado(pa.numero);
        pa.primera = !yaJugado;
        if (pa.primera && pa.encontradas.length > 0) {
          xp = Math.round(pa.puntos * 0.75);
          monedas = Math.floor(pa.encontradas.length / 3);
          p.archivo = p.archivo || {};
          p.archivo[this.biblioClave(pa.numero)] = { puntos: pa.puntos, pct: Math.round(pct * 10) / 10, rango: rango.nombre, fecha: this.hoy, palabra: pa.base, encontradas: pa.encontradas.slice(0, 300), mejor: pa.mejorPalabra || '' };
          this.mision('practica', 1);
          if (Ranking.activo()) Ranking.enviarBiblioteca({ clave: this.claveNube(), nombre: p.nombre, numero: pa.numero, puntos: pa.puntos, palabras: pa.encontradas.length });
        }
      } else {
        xp = Math.round(pa.puntos * 0.5);
        // lo que reveló el ojo no da monedas en la práctica (lab/practica-archivo.html: el ojo gratis regalaba monedas)
        monedas = Math.floor(Math.max(0, pa.encontradas.length - pa.ojos.size) / 3);
        p.practica.partidas += 1;
        this.mision('practica', 1);
        // récord por largo y reloj (práctica A): solo las prácticas normales; "Jugar para retar" es modo reto. Cuenta solo
        // lo encontrado sin el ojo: con el Pase el ojo es libre y sin límite, y revelar todo inflaba el récord
        if (!pa.opts.guia) {
          const largo = pa.opts.largo || pa.base.length, reloj = !!pa.opts.reloj, propios = Math.max(0, pa.puntos - (pa.puntosOjo || 0));
          const antes = Estado.anotarRecord(largo, reloj, propios);
          if (antes !== null) record = { largo, reloj, antes, puntos: propios };
        }
      }
      p.stats.partidas += 1;
      Estado.sumarXp(xp);
      const nivel = { antes: this.nivelSesion || p.nivel, despues: p.nivel, subio: p.nivel > (this.nivelSesion || p.nivel) };
      Estado.sumarMonedas(monedas);
      const nuevos = Logros.evaluar(p, { tipo: 'fin', encontradas: pa.nEnc - [...pa.ojos].filter((w) => pa.nucleo.has(w)).length, total: pa.total, modo: pa.modo });
      if (nuevos.length) Estado.sumarMonedas(5 * nuevos.length);
      Estado.guardar();

      this.resultadoActual = { modo: pa.modo, opts: pa.opts, base: pa.base, numero: pa.numero, puntos: pa.puntos, encontradas: pa.encontradas, nucleo: pa.nucleo, nEnc: pa.nEnc, extras: pa.extras, total: pa.total, totalPuntos: pa.totalPuntos, pct, rango, xp, monedas, nivel, nuevos, mejorPalabra: pa.mejorPalabra, combo: pa.mejorCombo, derivables: pa.derivables, motivo, conPoderes: !!pa.conPoderes, record, llave, primera: pa.modo === 'archivo' ? !!pa.primera : undefined };
      this.mostrarResultado(this.resultadoActual);
    },

    /** Práctica A: la cinta del récord ("¡Récord nuevo en 8 letras!"); la primera marca de un largo, más tranqui. */
    pintarRecordResultado(r) {
      const el = $('res-record'); if (!el) return;
      // Biblioteca: un desafío repetido no cuenta (se dice una vez, sin retar)
      if (r.modo === 'archivo' && r.primera === false) {
        el.classList.remove('oculto'); el.classList.add('primera');
        el.innerHTML = `<b>${esc(T('Ya lo habías jugado'))}</b><small><span>${esc(T('Repetirlo no cuenta: vale la primera vez.'))}</span></small>`;
        return;
      }
      const rec = r.modo === 'practica' && r.record;
      el.classList.toggle('oculto', !rec);
      el.classList.toggle('primera', !!(rec && !rec.antes));
      if (!rec) { el.innerHTML = ''; return; }
      const modo = T(rec.reloj ? '3 minutos' : 'sin fin');
      el.innerHTML = rec.antes
        ? `<b>${esc(T('¡Récord nuevo en {n} letras!', { n: rec.largo }))}</b><small><span>${esc(modo)}</span> · <span>${esc(T('antes: {p}', { p: rec.antes }))}</span></small>`
        : `<b>${esc(T('Tu primera marca en {n} letras', { n: rec.largo }))}</b><small><span>${esc(modo)}</span></small>`;
      if (rec.antes) setTimeout(() => { if (this.pantalla === 'p-resultado') { Audio.logro(); this.particulas(el, '#f2c66d', 16); } }, 900);
    },

    cerrarArcade(pa) {
      const p = Estado.perfil;
      const a = pa.arcade;
      if (a.cerrada) return;
      if (a.cap) return this.cerrarCap(pa);
      a.cerrada = true; clearTimeout(this._tModalPiso);
      if (window.WWMetricas) WWMetricas.marcar(WW.claveDia(), CONFIG.version, 'torre');
      p.subida = null;
      // v2.43: la XP sale de los pisos nuevos (0,45 de sus puntos + 8 por piso); repetir pisos ya pasados da muy poco
      const nuevos0 = a.puntosNuevos || 0;
      const xp = Math.round(nuevos0 * 0.45 + (a.pisosNuevos || 0) * 8 + Math.max(0, a.puntajeTotal - nuevos0) * 0.05);
      const esRecord = nuevos0 > 0;
      p.arcade.mejorPuntaje = Math.max(p.arcade.mejorPuntaje, a.puntajeTotal);
      p.arcade.partidas += 1;
      p.arcade.historial.unshift({ fecha: this.hoy, puntos: a.puntajeTotal, piso: a.piso, jefes: a.jefes });
      p.arcade.historial = p.arcade.historial.slice(0, 20);
      p.stats.partidas += 1;
      Estado.sumarXp(xp);
      const nivel = { antes: this.nivelSesion || p.nivel, despues: p.nivel, subio: p.nivel > (this.nivelSesion || p.nivel) };
      // "Terminar la subida" desde la Torre llega con la subida guardada, que no es una partida entera (sin ojos ni núcleo)
      const ojosN = pa.ojos instanceof Set && pa.nucleo ? [...pa.ojos].filter((w) => pa.nucleo.has(w)).length : 0;
      const nuevos = Logros.evaluar(p, { tipo: 'fin', encontradas: (pa.nEnc || 0) - ojosN, total: pa.total || 0, modo: 'arcade' });
      if (nuevos.length) Estado.sumarMonedas(5 * nuevos.length);
      Estado.guardar();
      this.resultadoActual = { modo: 'arcade', base: pa.base, puntos: a.puntajeTotal, encontradas: pa.encontradas, nucleo: pa.nucleo, nEnc: pa.nEnc, extras: pa.extras, total: pa.total, totalPuntos: pa.totalPuntos, piso: a.piso, jefes: a.jefes, palabrasTotal: a.palabrasTotal, xp, monedas: a.monedas, nivel, nuevos, mejorPalabra: pa.mejorPalabra, combo: pa.mejorCombo, derivables: pa.derivables, esRecord };
      this.mostrarResultado(this.resultadoActual);
    },

    mostrarResultado(r) {
      const p = Estado.perfil;
      this.prepararTarjeta(r);
      const esArcade = r.modo === 'arcade';
      $('res-titulo').textContent = esArcade ? (r.esRecord ? '¡NUEVO RÉCORD!' : 'FIN DE LA SUBIDA') : r.modo === 'reto' ? T('TU MARCA') : r.motivo === 'completo' ? '¡TODAS!' : r.modo === 'diario' ? `DESAFÍO #${r.numero}` : r.modo === 'archivo' ? T('DESAFÍO #{n}', { n: r.numero }) : T('PARTIDA LIBRE');
      if (esArcade) $('res-rango-icono').innerHTML = WWIconos.html('torre'); else $('res-rango-icono').textContent = r.rango.icono;
      { const mr = this.magos.resultado, bien = r.motivo === 'completo' || r.esRecord || (esArcade ? r.piso >= 3 : (r.pct || 0) >= 35);
        mr.setPaleta(p.sombrero); mr.setNivel(p.nivel);
        setTimeout(() => { mr.animar(bien ? 'happy' : 'sad', bien ? 2200 : 1600); if (bien) Audio.risita(); }, 500); }
      $('res-rango-sub').textContent = esArcade ? (r.jefes ? `${r.jefes} jefe${r.jefes > 1 ? 's' : ''} vencido${r.jefes > 1 ? 's' : ''}` : 'Llegaste al') : 'Rango';
      $('res-rango-nombre').textContent = esArcade ? `PISO ${r.piso}` : r.rango.nombre;
      $('res-puntos').textContent = '0'; setTimeout(() => this.tween($('res-puntos'), r.puntos, 900), 200);
      $('res-palabras-n').textContent = esArcade ? r.palabrasTotal : `${r.nEnc}/${r.total}` + (r.extras ? ` +${r.extras}` : '');
      $('res-mejor').textContent = r.mejorPalabra ? r.mejorPalabra.toUpperCase() : '—';
      // palabras largas: letra más chica para que no se corten en dos renglones dentro de la placa
      $('res-mejor').dataset.largo = r.mejorPalabra && r.mejorPalabra.length > 10 ? '2' : r.mejorPalabra && r.mejorPalabra.length > 8 ? '1' : '';
      $('res-combo').textContent = `x${r.combo || 0}`;
      $('res-xp-mas').textContent = `+${r.xp} XP`;
      $('res-monedas').innerHTML = `${WWIconos.html('moneda')} +${r.monedas}` + (r.nuevos && r.nuevos.length ? ` (+${5 * r.nuevos.length} por logros)` : '');
      this.pintarXp('res-xp-fill', 'res-xp-txt', Math.max(0, p.xp - r.xp), r.nivel ? r.nivel.antes : undefined);
      setTimeout(() => this.pintarXp('res-xp-fill', 'res-xp-txt', p.xp), 400);
      const lg = $('res-logros'); lg.innerHTML = '';
      for (const l of (r.nuevos || [])) {
        const d = document.createElement('div'); d.className = 'res-logro';
        d.innerHTML = `<span>${iconoLogro(l)}</span><div><b>${l.nombre}</b><small>${l.desc}</small></div>`; lg.appendChild(d);
      }
      this.pintarRecordResultado(r);
      $('btn-compartir').classList.toggle('oculto', r.modo === 'practica' || r.modo === 'archivo' || r.modo === 'reto');
      this.pintarBotonRetar(r);
      $('btn-otra').classList.toggle('oculto', r.modo === 'reto');
      $('btn-otra').innerHTML = esArcade ? WWIconos.html('repetir') + ' Otra subida' : r.modo === 'practica' ? WWIconos.html('repetir') + ' Otra palabra' : r.modo === 'archivo' ? WWIconos.html('trofeo') + ' ' + esc(T('Ver su ranking')) : WWIconos.html('calendario') + ' Mañana hay más';
      $('btn-otra').disabled = r.modo === 'diario';
      const ceibo = r.modo === 'diario' && !r.guardado && this.ceiboPrimerDia();
      $('btn-res-ceibo').classList.toggle('oculto', !ceibo);
      if (ceibo) { $('btn-retar').classList.add('oculto'); $('btn-otra').classList.add('oculto'); this.evento('arbol_invita', { dato: 'visto' }); }
      this.renderResPalabras(r);
      $('res-palabras').classList.add('oculto');
      this.resultadoAmigos(r);
      // los códigos de amigo, listos antes de tocar Compartir (el link del resultado lleva el de solicitud)
      if ((r.modo === 'diario' || esArcade) && window.WWAmigos && WWAmigos.activo()) WWAmigos.codigos(this.claveNube(), p.nombre);
      this.mostrar('p-resultado');
      this.ofrecerInstalar();
      if (r.modo === 'diario' || r.motivo === 'completo') Audio.rango();
      if (r.esRecord || r.motivo === 'completo' || (r.rango && WW.RANGOS.indexOf(r.rango) >= 4)) setTimeout(() => this.confeti(80), 300);
      if (r.nivel && r.nivel.subio) setTimeout(() => { if (this.pantalla === 'p-resultado') this.anunciarNivel(r.nivel.despues); else this.nivelPendiente = r.nivel.despues; }, 900);
      // el primer desafío: qué es la racha (antes lo explicaba el carrusel; v2.41). Un aviso largo: se cierra tocándolo
      if (r.modo === 'diario' && !(p.vistos && p.vistos.consejoRacha) && Object.keys(p.diarios).length <= 1) {
        p.vistos = Object.assign({}, p.vistos, { consejoRacha: true }); Estado.guardar();
        setTimeout(() => {
          if (this.pantalla !== 'p-resultado') return;
          const t = this.toast(`${WWIconos.html('llama')} ${T('Mañana hay una palabra nueva para todos. Cada día que venís, tu racha crece.')}`, null, () => {});
          if (t) { t.id = 'toast-racha'; t.dataset.t = Date.now(); }   // invitarArbol espera a que se lea (no salen a la vez)
        }, 2600);
      }
      if (!r.guardado) { this._recPendiente = true; setTimeout(() => this.ofrecerRecordatorio(), 3200); }
      // después del desafío, de a un cartel: nombre (el primer día) → recordatorio → reseña (desde el 2.º día), o el Gran
      // Ceibo (el primer día, para el que nunca subió) o la Práctica (los días que siguen, al que nunca practicó)
      if (r.modo === 'diario' && !r.guardado) setTimeout(() => this.pedirResena() || this.invitarArbol() || this.invitarPractica(), 4000);
    },

    /** El mago nuevo que todavía no subió al Gran Ceibo (el primer día): el resultado del desafío lo lleva al nivel 1. */
    ceiboPrimerDia() {
      const p = Estado.perfil;
      if (!p || !window.WWArbol) return false;
      const v = p.vistos || {};
      return !v.arbolIntro && !v.invitaArbol && this.arbol().nivel === 0 && Object.keys(p.diarios || {}).length <= 1;
    },
    /** v2.72 (lab/retencion-arbol.html, C): la primera rama con su regalo a la vista, del nivel 1 al 5, hasta cerrarla. */
    ramaUno(n) {
      const M = window.WWMapaArbol, a = this.arbol(), R = window.WWArbol && WWArbol.RAMA;
      if (!M || !R || !(n >= 1 && n <= R) || a.nivel >= R) return null;
      const P = M.PJ[M.pjDe(0)];
      return { pj: P ? T(P.n) : '' };
    },
    ramaPuntos(hechos, ahora) {
      return `<span class="rama-puntos">${[1, 2, 3, 4, 5].map((k) => `<i class="${k <= hechos ? 'ok' : k === ahora ? 'ahora' : ''}"></i>`).join('')}</span>`;
    },
    pintarRamaChip(pa) {
      const el = $('rama-chip');
      if (!el) return;
      const u = pa && pa.arcade && pa.arcade.arbol && !pa.arcade.cap ? this.ramaUno(pa.arcade.piso) : null;
      el.classList.toggle('oculto', !u);
      el.innerHTML = u ? `<b>${esc(T('Rama 1'))}</b>${this.ramaPuntos(pa.arcade.piso - 1, pa.arcade.piso)}${WWIconos.html('pista')}<span>${esc(u.pj)}</span>` : '';
    },

    /**
     * El primer día (v3): al terminar el primer desafío, el paso que sigue es el Gran Ceibo. El cartel explica vidas y ramas
     * en dos frases y hace de bienvenida al árbol (marca arbolIntro si sube, así no le sale otro encima). Una sola vez, solo
     * al que nunca subió un nivel; espera al nombre y al recordatorio. Devuelve true si se va a mostrar (ese día no se invita
     * a la Práctica).
     */
    invitarArbol(intentos) {
      const p = Estado.perfil;
      if (!p || !window.WWArbol || this.pantalla !== 'p-resultado') return false;
      if (!$('btn-res-ceibo').classList.contains('oculto')) return true;   // v2.72: el botón del resultado ya invita
      const v = p.vistos || {};
      if (v.arbolIntro || v.invitaArbol || this.arbol().nivel > 0 || Object.keys(p.diarios || {}).length > 1) return false;
      // primero el nombre y el recordatorio; y el aviso de la racha, que se lea unos segundos antes (QA 17/12/2026: salían a la vez)
      const racha = $('toast-racha'), leyendo = racha && Date.now() - Number(racha.dataset.t) < 6000;
      if (!$('modal').classList.contains('oculto') || this._recPendiente || leyendo) {
        if ((intentos || 0) < 30) setTimeout(() => this.invitarArbol((intentos || 0) + 1), 900);
        return true;
      }
      if (racha) racha.remove();
      p.vistos = Object.assign({}, p.vistos, { invitaArbol: this.hoy }); Estado.guardar();
      this.evento('arbol_invita', { dato: 'visto' });
      this.modal(`<h3>${esc(T('¿SEGUIMOS EN EL GRAN CEIBO?'))}</h3><div class="modal-silabo" data-pose="happy"></div>
        <p data-no-t>${T('El desafío es uno por día. En el <b>Gran Ceibo</b> seguís subiendo: cada nivel es una partida corta y pide un puntaje.')}</p>
        <p data-no-t>${T('Tenés <b>3 vidas</b> que vuelven solas y <b>nunca bajás</b>. Cada <b>rama</b> tiene 5 niveles y al final alguien te espera con un regalo.')}</p>`, [
        { texto: T('Ahora no'), clase: 'btn-secundario', accion: () => this.evento('arbol_invita', { dato: 'no' }) },
        { texto: T('Subir al Gran Ceibo'), clase: 'btn-primario', id: 'invita-arbol', accion: () => {
          this.evento('arbol_invita', { dato: 'si' });
          p.vistos = Object.assign({}, p.vistos, { arbolIntro: true }); Estado.guardar();
          setTimeout(() => this.verArbol(), 120);
        } },
      ]);
      return true;
    },

    /**
     * Pedir la reseña en Play (lab/pedir-resena.html, opción A): solo en la app de Play, al terminar el desafío desde el
     * segundo día de juego (Estado.resenaToca). Pregunta neutra y sin premio (regla de Google Play). La app no puede
     * saber si puntuó: el tablero cuenta resena_visto y resena_toco (dato = puntuar | tarde). Devuelve true si se va a
     * mostrar (ese día no se invita a la Práctica). Espera a que se cierre otro aviso (nombre, nivel, recordatorio).
     */
    pedirResena(intentos) {
      const p = Estado.perfil;
      const enPlay = window.WWMetricas && WWMetricas.plataforma() === 'android-app';
      if (!p || !enPlay || this.pantalla !== 'p-resultado' || !Estado.resenaToca(this.hoy)) return false;
      if (!$('modal').classList.contains('oculto') || this._recPendiente) {
        if ((intentos || 0) < 30) setTimeout(() => this.pedirResena((intentos || 0) + 1), 900);
        return true;
      }
      Estado.resenaMarcar(this.hoy, false);
      this.evento('resena_visto');
      this.modal(`<h3>${T('¿QUÉ TE PARECE?')}</h3><div class="modal-silabo" data-pose="happy"></div>
        <p>${T('Si tenés un minuto, contá en Play qué te parece Word Wizard. Cada reseña ayuda a que otros encuentren el bosque.')}</p>`, [
        { texto: T('Puntuar en Play'), clase: 'btn-primario', accion: () => {
          Estado.resenaMarcar(this.hoy, true);
          this.evento('resena_toco', { dato: 'puntuar' });
          location.href = CONFIG.fichaPlay;
        } },
        { texto: T('Más tarde'), clase: 'btn-resena-tarde', atras: true, accion: () => this.evento('resena_toco', { dato: 'tarde' }) },
      ]);
      $('modal-caja').classList.add('modal-resena');
      return true;
    },

    /**
     * Al terminar el desafío, Silabo invita a la Práctica al que nunca la jugó (08/12/2026: casi nadie la encontraba).
     * Una vez por día y hasta 3 veces por mago; espera a que se cierre otro aviso (nombre, nivel). Un toque y se juega.
     */
    invitarPractica(intentos) {
      const p = Estado.perfil;
      if (!p || this.pantalla !== 'p-resultado' || (p.practica && p.practica.partidas > 0) || (p.archivo && Object.keys(p.archivo).length)) return;
      const inv = (p.vistos && p.vistos.invitaPractica) || { n: 0, dia: '' };
      if (inv.n >= 3 || inv.dia === this.hoy) return;
      if (!$('modal').classList.contains('oculto') || this._recPendiente) {   // primero el recordatorio, si está esperando
        if ((intentos || 0) < 30) setTimeout(() => this.invitarPractica((intentos || 0) + 1), 900);
        return;
      }
      p.vistos = Object.assign({}, p.vistos, { invitaPractica: { n: inv.n + 1, dia: this.hoy } }); Estado.guardar();
      this.modal(`<h3>${T('¿SEGUIMOS UN RATO?')}</h3><div class="modal-silabo" data-pose="happy"></div>
        <p>${T('El desafío es uno por día, pero en la Biblioteca están todos los de antes, cada uno con su ranking, y la partida libre: elegís el largo y jugás a tu ritmo.')}</p>`, [
        { texto: 'Ahora no', clase: 'btn-secundario' },
        { texto: T('Ver la Biblioteca'), clase: 'btn-primario', accion: () => this.verBiblioteca() },
      ]);
    },

    /** Cómo se muestra una palabra en las listas: los nombres y apodos con mayúscula (lola → Lola, raul → Raúl). */
    ver(w) { return (this.nombresVer && this.nombresVer.get(w)) || w; },
    renderResPalabras(r) { $('res-palabras').innerHTML = this.htmlPalabras(r); },
    /** Todas las palabras de una base por largo: las encontradas, las que faltaron (apagadas) y las extra. */
    htmlPalabras(r) {
      const enc = new Set(r.encontradas);
      const nucleo = r.nucleo || this.dic.nucleo(this.dic.derivables(r.base), r.base);
      const todas = Array.from(nucleo);
      const extras = r.encontradas.filter((w) => !nucleo.has(w)).sort();
      const porLargo = {};
      for (const w of todas) (porLargo[w.length] || (porLargo[w.length] = [])).push(w);
      let html = `<h4>BASE: ${r.base.toUpperCase()}</h4>`;
      for (const L of Object.keys(porLargo).map(Number).sort((a, b) => b - a)) {
        const ws = porLargo[L].sort();
        html += `<h4>${L} LETRAS · ${ws.filter((w) => enc.has(w)).length}/${ws.length}</h4><div class="lista-chips">` +
          ws.map((w) => `<span class="chip-palabra ${enc.has(w) ? (w === r.base ? 'completa' : '') : 'falta'}">${esc(this.ver(w))}</span>`).join('') + '</div>';
      }
      if (extras.length) html += `<h4>${T('PALABRAS EXTRA')} · ${extras.length}</h4><div class="lista-chips">` + extras.map((w) => `<span class="chip-palabra extra">${esc(this.ver(w))}</span>`).join('') + '</div>';
      return html;
    },

    mostrarResultadoGuardado(d) {
      const rango = WW.rangoPorPct(d.pct);
      const nucleo = this.dic.nucleo(this.dic.derivables(d.palabra), d.palabra);
      const nEnc = d.encontradas.filter((w) => nucleo.has(w)).length;
      this.resultadoActual = { modo: 'diario', base: d.palabra, numero: d.numero, puntos: d.puntos, encontradas: d.encontradas, nucleo, nEnc, extras: d.encontradas.length - nEnc, total: nucleo.size, totalPuntos: d.totalPuntos, pct: d.pct, rango, xp: 0, monedas: 0, nuevos: [], mejorPalabra: d.encontradas.slice().sort((a, b) => b.length - a.length)[0] || '', combo: d.combo, guardado: true };
      this.mostrarResultado(this.resultadoActual);
      $('res-xp-mas').textContent = 'ya jugado';
      $('res-monedas').textContent = 'Volvé mañana por otro desafío';
    },

    anunciarNivel(n) {
      const etapaAntes = Magos.etapaPorNivel(n - 1), etapaAhora = Magos.etapaPorNivel(n);
      for (const k of ['titulo', 'menu', 'juego', 'resultado', 'mapa']) this.magos[k].setNivel(n);
      const crecio = etapaAhora > etapaAntes ? window.Silabo.CRECIMIENTO[etapaAhora] : null;
      Audio.nivel();
      this.magos.menu.animar('happy', 2000);
      this.confeti(60); this.vineta('flash-oro'); this.banner('⭐', 'NIVEL ' + n, WW.tituloNivel(n), 'oro');
      const nuevoSombrero = Object.entries(Magos.PALETAS).find(([, v]) => v.nivel === n);
      this.modal(`<h3>¡NIVEL ${n}!</h3><div class="modal-silabo" data-pose="happy"></div><p>Ahora sos <b>${WW.tituloNivel(n)}</b>. +10 ${WWIconos.html('moneda')}</p>${crecio ? `<p>✨ <b>¡La varita de Silabo creció!</b> Ahora es una ${crecio.nombre.toLowerCase()}.</p>` : ''}${nuevoSombrero ? `<p>Desbloqueaste el traje <b>${nuevoSombrero[1].nombre}</b>. Ya está en Mi mago → Mis cosas.</p>` : ''}`,
        nuevoSombrero ? [
          { texto: 'Ver mis cosas', clase: 'btn-secundario', accion: () => { this.magoTab = 'cosas'; this.verMago(); } },
          { texto: 'Ponérmelo ahora', clase: 'btn-primario', accion: () => { this.ponerTraje(nuevoSombrero[0]); this.toast(`¡Te pusiste ${nuevoSombrero[1].nombre}!`); } },
        ] : [{ texto: '¡Genial!', clase: 'btn-primario' }]);
      Estado.sumarMonedas(10); Estado.guardar();
    },

    compartir() {
      const r = this.resultadoActual;
      if (!r) return;
      // v2.63: el link del resultado lleva el código de SOLICITUD: el resultado se postea en grupos y en redes, así que
      // el que lo abre te pide ser amigo y vos aceptás (el que suma de una es el de Amigos, que pasás a propósito)
      const cod = window.WWAmigos && WWAmigos.activo() && WWAmigos.codigosGuardados(this.claveNube());
      const url = cod ? '\n' + WWAmigos.link(cod.solicitud) : /^https?:/.test(location.protocol) ? '\n' + location.origin + location.pathname : '';
      const contar = () => { if (cod) this.evento('amigo_invito', { dato: 'resultado' }); };
      let texto;
      if (r.modo === 'arcade') {
        const Lc = LOCAL || {};
        texto = `🗼 Word Wizard · ${Lc.torre}\n🏁 ${Lc.piso} ${r.piso} · ${r.puntos} pts · ${r.palabrasTotal} ${Lc.palabras}${r.jefes ? ` · ${Lc.jefe(r.jefes)} ⚔️` : ''}\n${Lc.reto}${url}`;
      } else {
        const idx = WW.RANGOS.indexOf(r.rango);
        const barra = WW.RANGOS.slice(1).map((_, i) => (i < idx ? '🟩' : '⬛')).join('');
        const racha = Estado.rachaVigente(this.hoy);
        texto = `🧙 Word Wizard #${r.numero} · ${r.rango.icono} ${T(r.rango.nombre)}\n⭐ ${r.puntos} pts · ${r.nEnc}/${r.total} ${T('palabras')}\n${barra}${racha > 1 ? ` ${LOCAL.racha} ${racha}🔥` : ''}${url}`;
      }
      Audio.click();
      const img = this._tarjeta && this._tarjeta.r === r ? this._tarjeta.blob : null;
      if (img) {
        const archivo = new File([img], 'word-wizard.png', { type: 'image/png' });
        if (navigator.canShare && navigator.canShare({ files: [archivo] }) && !window.WW_ARTIFACT) {
          navigator.share({ files: [archivo], text: texto }).then(contar).catch((e) => { if (e && e.name !== 'AbortError') this.verTarjeta(img, texto); });
          return;
        }
        return this.verTarjeta(img, texto);
      }
      if (navigator.share && !window.WW_ARTIFACT) navigator.share({ text: texto }).then(contar).catch(() => this.copiar(texto));
      else { this.copiar(texto); contar(); }
    },

    /** Datos de la tarjeta para compartir (sin las palabras: no hay spoilers del desafío). */
    datosTarjeta(r) {
      const Lc = LOCAL || {};
      return {
        modo: r.modo, numero: r.numero, puntos: r.puntos, piso: r.piso, jefes: r.jefes, palabrasTotal: r.palabrasTotal,
        rango: r.rango ? { icono: r.rango.icono, nombre: T(r.rango.nombre) } : null, rangoIdx: r.rango ? WW.RANGOS.indexOf(r.rango) : 0,
        nEnc: r.nEnc, total: r.total, combo: r.combo, racha: Estado.rachaVigente(this.hoy),
        textos: { torre: Lc.torre, piso: Lc.piso, palabras: Lc.palabras, reto: Lc.reto, racha: Lc.racha,
          desafio: T('Desafío'), puntos: T('puntos'), pts: 'pts', combo: T('mejor combo'), jefes: T('jefes'), llegue: T('Llegué hasta el') },
      };
    },

    /** Se arma apenas aparece el resultado: al tocar Compartir la imagen ya está (iOS exige compartir enseguida del toque). */
    prepararTarjeta(r) {
      this._tarjeta = null;
      if (!window.WWTarjeta || r.modo === 'practica' || r.modo === 'reto') return;
      const pedido = { r, blob: null };
      this._tarjeta = pedido;
      WWTarjeta.crear(this.datosTarjeta(r)).then((b) => { pedido.blob = b; }).catch(() => {});
    },

    /** Sin compartir nativo (compu): la imagen para guardar y el texto para copiar. */
    verTarjeta(blob, texto) {
      const url = URL.createObjectURL(blob);
      this.modal(`<h3>TU RESULTADO</h3><img class="tarjeta-vista" src="${url}" alt=""><p class="tarjeta-ayuda">Guardá la imagen y mandala por donde quieras.</p>`, [
        { texto: 'Copiar texto', clase: 'btn-secundario', accion: () => this.copiar(texto) },
        { texto: 'Guardar imagen', clase: 'btn-primario', accion: () => { const a = document.createElement('a'); a.href = url; a.download = 'word-wizard.png'; document.body.appendChild(a); a.click(); a.remove(); } },
      ]);
    },

    copiar(texto) {
      const ok = () => this.toast('📋 Copiado. ¡Pegalo donde quieras!');
      const mostrar = () => this.modal(`<h3>TU RESULTADO</h3><pre style="text-align:left;white-space:pre-wrap">${esc(texto)}</pre>`, [{ texto: 'Cerrar', clase: 'btn-secundario' }]);
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(texto).then(ok, mostrar);
      else mostrar();
    },

    // ============================================================ retos (rama retos, sin publicar; docs/RETOS.md)
    // Diseño elegido en lab/reta-amigo.html. Un reto es tu marca (una palabra nueva, 3 minutos, sin poderes) que otro
    // juega una sola vez. No suma al ranking, a la racha ni a las misiones; da XP y monedas como una práctica.

    retoDisponible() { return !!(window.WWRetos && WWRetos.activo() && Estado.perfil); },

    /** Lo que se guarda de la marca para crear el reto. */
    marcaDe(r, origen) {
      return { base: r.base, puntos: r.puntos, palabras: r.encontradas.length, mejor: r.mejorPalabra || '', encontradas: r.encontradas.slice(0, 300), origen };
    },

    /** El botón del resultado: partidas de 3 minutos (práctica con reloj, archivo), el desafío ("otra palabra") y la marca. */
    pintarBotonRetar(r) {
      const b = $('btn-retar');
      let txt = null, sub = null;
      if (this.retoDisponible() && !(r.opts && (r.opts.tutorial || r.opts.guia))) {
        if (r.modo === 'reto') txt = r.opts.reto ? null : 'Retar con esta marca';
        else if (r.modo === 'diario' || (r.modo === 'practica' && (!r.opts.reloj || r.conPoderes))) { txt = 'Retá a un amigo'; sub = 'con otra palabra'; }
        else if ((r.modo === 'practica' && r.opts.reloj) || r.modo === 'archivo') txt = 'Retá a un amigo';
      }
      b.classList.toggle('oculto', !txt);
      if (txt) $('btn-retar-txt').textContent = T(txt);
      // "con otra palabra" va abajo, chico (Owen, 17/12: "Retá con otra palabra" no decía a quién)
      let sb = b.querySelector('.btn-retar-sub');
      if (sub && !sb) { sb = document.createElement('small'); sb.className = 'btn-retar-sub'; b.appendChild(sb); }
      if (sb) { sb.textContent = sub ? T(sub) : ''; sb.classList.toggle('oculto', !sub); }
    },
    retarDesdeResultado() {
      const r = this.resultadoActual;
      if (!r) return;
      if (r.modo === 'reto' && this._marca && this._marca.base === r.base) return this.abrirRetar({ entrada: 'resultado', pest: 'link', marca: this._marca });
      if (r.modo === 'diario' || r.conPoderes || (r.modo === 'practica' && !r.opts.reloj)) return this.abrirRetar({ entrada: r.modo === 'diario' ? 'diario' : 'resultado', pest: 'amigos', aviso: r.modo === 'diario', largo: Math.min(9, Math.max(7, r.base.length)) });
      this._marca = this.marcaDe(r, r.modo === 'archivo' ? 'archivo' : 'practica');
      this.abrirRetar({ entrada: 'resultado', pest: 'link', marca: this._marca });
    },

    /**
     * La hoja única "Retá a un amigo" (lab/reta-amigo.html, parte 2): Compartir link | Mis amigos.
     * o: {entrada, pest: 'link' | 'amigos', marca (la partida ya jugada) | largo (para jugarla), para: [{amigo, nombre}], aviso}
     */
    abrirRetar(o) {
      if (!this.retoDisponible()) return this.toast(esc(T('Los retos necesitan internet.')));
      o = Object.assign({ pest: 'amigos', largo: 7 }, o);
      const clave = this.claveNube(), m = o.marca;
      const sel = new Map((o.para || []).map((a) => [a.amigo, a.nombre]));
      let pest = o.pest, largo = o.largo;
      const cab = m ? `<div class="hr-marca">${esc(T('Tu marca: {p} · {n} letras · 3 minutos', { p: m.puntos, n: m.base.length }))}</div>`
        : `<p class="hr-ayuda">${esc(T('Elegís a quién; después jugás vos 3 minutos y esa es la marca.'))}</p>`
          + `<div class="hr-largos">${[7, 8, 9].map((n) => `<button class="hr-largo" data-l="${n}" aria-pressed="${n === largo}"><b>${n}</b> <small>${esc(T('letras'))}</small></button>`).join('')}</div>`;
      this.modal(`<h3>${esc(T('RETÁ A UN AMIGO'))}</h3>
        ${o.aviso ? `<p class="hr-aviso">${esc(T('La de hoy no se puede mandar: le arruinarías el desafío. Jugá una nueva y esa es la marca.'))}</p>` : ''}
        ${cab}
        <div class="hr-tabs" role="tablist"><button class="hr-tab" data-p="link" role="tab">${WWIconos.html('compartir')} <span>${esc(T('Compartir link'))}</span></button><button class="hr-tab" data-p="amigos" role="tab">${WWIconos.html('amigos')} <span>${esc(T('Mis amigos'))}</span></button></div>
        <div class="hr-cuerpo" id="hr-cuerpo"></div>`,
      [{ texto: 'Ahora no', clase: 'btn-secundario', atras: true, accion: () => this.cerrarHoja(m) }], { cerrar: () => this.cerrarHoja(m) });
      const caja = $('modal-caja');
      caja.classList.add('hoja-retar');
      caja.querySelectorAll('.hr-largo').forEach((b) => b.addEventListener('click', () => {
        Audio.click(); largo = Number(b.dataset.l);
        caja.querySelectorAll('.hr-largo').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      }));
      const pintar = () => {
        caja.querySelectorAll('.hr-tab').forEach((t) => { t.classList.toggle('activa', t.dataset.p === pest); t.setAttribute('aria-selected', String(t.dataset.p === pest)); });
        if (pest === 'link') this.hojaLink(o, m, () => largo); else this.hojaAmigos(o, m, sel, () => largo, clave);
      };
      caja.querySelectorAll('.hr-tab').forEach((t) => t.addEventListener('click', () => { if (t.dataset.p === pest) return; Audio.click(); pest = t.dataset.p; pintar(); }));
      pintar();
    },
    /** Al cerrar la hoja: un reto que se creó para el link y no se compartió ni se mandó, se borra. */
    cerrarHoja(m) {
      if (m && m.codigo && !m.compartido && !m.mandado) { WWRetos.cancelar(this.claveNube(), m.codigo); m.codigo = null; }
    },
    /** El reto de esta marca, creado una sola vez (mismo código para el link y para los amigos). */
    async codigoMarca(m, destinos) {
      if (m.codigo) return { estado: 'ok', codigo: m.codigo };
      if (m.creando) return m.creando;
      const p = Estado.perfil;
      m.creando = WWRetos.crear(this.claveNube(), p.nombre, { idioma: IDIOMA_DATOS, palabra: m.base, puntos: m.puntos, palabras: m.palabras, mejor: m.mejor, encontradas: m.encontradas,
        origen: m.origen, traje: p.sombrero, nivel: p.nivel, destinos });
      const r = await m.creando; m.creando = null;
      if (r.estado === 'ok') { m.codigo = r.codigo; if (destinos && destinos.length) m.mandado = true; }
      return r;
    },
    textoReto(m) {
      return T('🧙 Te reto en Word Wizard: hice {p} con {n} letras en 3 minutos. ¿Me ganás?', { p: m.puntos, n: m.base.length });
    },
    hojaLink(o, m, largo) {
      const c = $('hr-cuerpo');
      if (!m) {
        c.innerHTML = `<p class="hr-nota">${esc(T('Sirve para cualquiera, tenga o no el juego. Si no lo tiene, lo juega en la web.'))}</p>
          <button class="btn btn-primario hr-accion" id="hr-jugar-link">${esc(T('Jugar y después compartir'))}</button>`;
        $('hr-jugar-link').addEventListener('click', () => { Audio.click(); $('modal').classList.add('oculto'); this.jugarMarca({ largo: largo(), entrada: o.entrada, despues: 'link' }); });
        return;
      }
      c.innerHTML = `<div class="hr-wa" data-no-t><p>${esc(this.textoReto(m))}</p><small id="hr-link">${esc(T('Armando el link…'))}</small></div>
        <button class="btn btn-primario hr-accion hr-wa-btn" id="hr-wa" disabled>${esc(T('Mandar por WhatsApp'))}</button>
        <div class="hr-dos"><button class="btn btn-secundario" id="hr-otra" disabled>${esc(T('Otra app'))}</button><button class="btn btn-secundario" id="hr-copiar" disabled>${esc(T('Copiar link'))}</button></div>
        <p class="hr-nota">${esc(T('Sirve para cualquiera, tenga o no el juego. Si no lo tiene, lo juega en la web.'))}</p>`;
      // el reto se crea apenas se ve el link: así compartir queda dentro del toque (Safari no deja abrir nada después de esperar)
      this.codigoMarca(m).then((r) => {
        if (!$('hr-link')) return;
        if (r.estado !== 'ok') { $('hr-link').textContent = T(r.estado === 'espera' ? 'Ya mandaste 10 retos hoy. Mañana hay más.' : 'Sin conexión. Probá de nuevo en un rato.'); return; }
        $('hr-link').textContent = WWRetos.link(r.codigo);
        ['hr-wa', 'hr-otra', 'hr-copiar'].forEach((id) => { $(id).disabled = false; });
      });
      const texto = () => this.textoReto(m) + '\n' + WWRetos.link(m.codigo);
      const listo = () => { if (!m.compartido) this.evento('reto_creo', { dato: 'link', modo: m.origen }); m.compartido = true; };
      $('hr-wa').addEventListener('click', () => { Audio.click(); listo(); window.open('https://wa.me/?text=' + encodeURIComponent(texto()), '_blank'); });
      $('hr-otra').addEventListener('click', () => {
        Audio.click();
        if (navigator.share && !window.WW_ARTIFACT) navigator.share({ title: 'Word Wizard', text: this.textoReto(m), url: WWRetos.link(m.codigo) }).then(listo).catch(() => {});
        else { this.copiar(texto()); listo(); }
      });
      $('hr-copiar').addEventListener('click', () => { Audio.click(); this.copiar(texto()); listo(); });
    },
    hojaAmigos(o, m, sel, largo, clave) {
      const c = $('hr-cuerpo');
      c.innerHTML = `<input class="modal-input hr-buscar oculto" id="hr-buscar" type="search" placeholder="${esc(T('Buscar'))}" autocomplete="off" spellcheck="false">
        <div class="hr-lista" id="hr-lista" data-no-t><div class="rank-vacio">${esc(T('Cargando…'))}</div></div>
        <button class="btn btn-primario hr-accion" id="hr-retar" disabled>${esc(T('Elegí a quién'))}</button>
        <p class="hr-nota">${esc(T('Les llega adentro del juego, con un cartelito. Hasta 5 a la vez.'))}</p>`;
      const boton = () => {
        const b = $('hr-retar'); if (!b) return;
        const n = sel.size, nom = [...sel.values()];
        b.disabled = !n;
        const t = !n ? T('Elegí a quién') : n === 1 ? T('Retar a {n}', { n: nom[0] }) : T('Retar a {n} amigos', { n });
        b.textContent = !m && n ? t + T(' y jugar') : t;
      };
      const pintarLista = (lista) => {
        const cont = $('hr-lista'); if (!cont) return;
        if (lista === null) { cont.innerHTML = `<div class="rank-vacio">${esc(T('Sin conexión. Los amigos necesitan internet.'))}</div>`; return; }
        if (!lista.length) { cont.innerHTML = `<div class="rank-vacio">${esc(T('Todavía no tenés amigos acá. Mandales el link: sirve para cualquiera.'))}</div>`; return; }
        const q = WW.normalizar(($('hr-buscar') || {}).value || '');
        $('hr-buscar').classList.toggle('oculto', lista.length <= 6);
        cont.innerHTML = lista.filter((a) => !q || WW.normalizar(a.nombre).includes(q)).map((a) => `<button class="hr-amigo" data-id="${esc(a.amigo)}" aria-pressed="${sel.has(a.amigo)}"><span>${esc(a.nombre)}</span><i class="hr-check"></i></button>`).join('')
          || `<div class="rank-vacio">${esc(T('Nadie con ese nombre.'))}</div>`;
        cont.querySelectorAll('.hr-amigo').forEach((b) => b.addEventListener('click', () => {
          Audio.click();
          const id = b.dataset.id, a = lista.find((x) => x.amigo === id);
          if (sel.has(id)) sel.delete(id);
          else if (sel.size >= 5) return this.toast(esc(T('Hasta 5 a la vez.')));
          else sel.set(id, a.nombre);
          b.setAttribute('aria-pressed', String(sel.has(id)));
          boton();
        }));
      };
      boton();
      WWAmigos.lista(clave).then((lista) => {
        pintarLista(lista);
        const bu = $('hr-buscar');
        if (lista && bu) bu.addEventListener('input', () => pintarLista(lista));
      });
      $('hr-retar').addEventListener('click', async () => {
        Audio.click();
        const ids = [...sel.keys()], nombres = [...sel.values()];
        if (!ids.length) return;
        if (!m) { $('modal').classList.add('oculto'); return this.jugarMarca({ largo: largo(), entrada: o.entrada, destinos: ids, nombres }); }
        $('hr-retar').disabled = true;
        const r = m.codigo ? await WWRetos.mandar(clave, m.codigo, ids) : await this.codigoMarca(m, ids);
        if (r.estado === 'ok') { m.mandado = true; this.evento('reto_creo', { dato: 'amigos', modo: m.origen, palabras: ids.length }); return this.retoMandado(m); }
        boton();
        this.toast(esc(T(r.estado === 'espera' ? 'Ya mandaste 10 retos hoy. Mañana hay más.' : r.estado === 'vencido' ? 'Ese reto ya venció.' : 'Sin conexión. Probá de nuevo en un rato.')));
      });
    },
    retoMandado(m) {
      this.modal(`<h3>${esc(T('¡RETO MANDADO!'))}</h3><div class="modal-silabo" data-pose="happy"></div>
        <p>${esc(T('Tu marca: {p}. Les llega adentro del juego a los que elegiste. Te avisamos cuando jueguen (vence en 7 días).', { p: m.puntos }))}</p>`, [
        { texto: T('Retar a alguien más con esta'), clase: 'btn-secundario', accion: () => this.abrirRetar({ entrada: 'mandado', pest: 'amigos', marca: m }) },
        { texto: 'Listo', clase: 'btn-primario' },
      ]);
    },

    /** Tu marca: una palabra nueva de 3 minutos, sin poderes. Si ya elegiste a quién, al terminar les llega. */
    jugarMarca(o) {
      this._marca = null;
      this.nuevaPartida('reto', { marca: true, largo: o.largo || 7, entrada: o.entrada, destinos: o.destinos || null, nombres: o.nombres || null, despues: o.despues || null, cuenta: true });
    },
    /** 3, 2, 1, ¡YA!: el reloj y las letras quedan quietos hasta el final de la cuenta. */
    cuentaReto(pa) {
      const resto = pa.deadline - Date.now();
      pa.congelado = true;
      const d = document.createElement('div'); d.className = 'reto-cuenta'; $('p-juego').appendChild(d);
      [3, 2, 1, 0].forEach((n, i) => setTimeout(() => {
        if (this.partida !== pa || pa.terminada) return d.remove();
        d.textContent = n ? String(n) : T('¡YA!');
        d.classList.remove('pum'); void d.offsetWidth; d.classList.add('pum');
        if (n) Audio.tick(); else Audio.click();
        if (!n) {
          pa.congelado = false; pa.deadline = Date.now() + resto; pa.inicio = Date.now();
          setTimeout(() => d.remove(), 600);
        }
      }, i * 800));
    },

    /** Fin de una partida de reto: la marca (crear y mandar) o la jugada de alguien (el versus). */
    terminarReto(pa, motivo) {
      const p = Estado.perfil;
      const xp = Math.round(pa.puntos * 0.5), monedas = Math.floor(pa.encontradas.length / 3);
      p.stats.partidas += 1;
      Estado.sumarXp(xp);
      const nivel = { antes: this.nivelSesion || p.nivel, despues: p.nivel, subio: p.nivel > (this.nivelSesion || p.nivel) };
      Estado.sumarMonedas(monedas);
      Estado.guardar();
      const pct = pa.totalPuntos ? (pa.puntosBase / pa.totalPuntos) * 100 : 0;
      const r = this.resultadoActual = { modo: 'reto', opts: pa.opts, base: pa.base, puntos: pa.puntos, encontradas: pa.encontradas, nucleo: pa.nucleo, nEnc: pa.nEnc, extras: pa.extras, total: pa.total, totalPuntos: pa.totalPuntos,
        pct, rango: WW.rangoPorPct(pct), xp, monedas, nivel, nuevos: [], mejorPalabra: pa.mejorPalabra, combo: pa.mejorCombo, derivables: pa.derivables, motivo };
      const clave = this.claveNube();
      if (pa.opts.reto) {
        const rt = pa.opts.reto, mio = { puntos: pa.puntos, palabras: pa.encontradas.length, mejor: pa.mejorPalabra || '', encontradas: pa.encontradas.slice(0, 300) };
        this.mostrarVersus(Object.assign({}, rt, { cargando: true, palabra: pa.base, mio }));
        WWRetos.terminar(clave, rt.codigo, mio).then((v) => {
          if (this.pantalla !== 'p-reto' || this.resultadoActual !== r) return;
          if (v.estado === 'jugado') this.mostrarVersus(Object.assign({}, rt, v));
          else this.mostrarVersus(Object.assign({}, rt, { palabra: pa.base, mio, sinDatos: v.estado }));
          const g = v.estado === 'jugado' ? Math.sign(v.mio.puntos - v.suyo.puntos) : Math.sign(mio.puntos - rt.puntos);
          this.evento('reto_jugo', { dato: g > 0 ? 'gano' : g < 0 ? 'perdio' : 'empate', modo: rt.nuevo ? 'nuevo' : 'juega', palabras: pa.encontradas.length });
        });
        return;
      }
      // la marca
      const m = this._marca = this.marcaDe(r, 'nueva');
      this.mostrarResultado(r);
      if (pa.opts.destinos && pa.opts.destinos.length) {
        this.codigoMarca(m, pa.opts.destinos).then((x) => {
          if (x.estado === 'ok') { this.evento('reto_creo', { dato: 'amigos', modo: 'nueva', palabras: pa.opts.destinos.length }); return this.retoMandado(m); }
          this.toast(esc(T(x.estado === 'espera' ? 'Ya mandaste 10 retos hoy. Mañana hay más.' : 'Sin conexión. Probá de nuevo en un rato.')));
        });
      } else setTimeout(() => { if (this.resultadoActual === r) this.abrirRetar({ entrada: pa.opts.entrada, pest: 'link', marca: m }); }, 700);
    },

    /**
     * El versus (lab/reta-amigo.html, resultado A): los dos Silabos, los puntos, quién ganó, la mejor palabra de cada uno
     * y cuántas encontró el otro que vos no. v: lo de reto_ver / reto_terminar (nombre, traje, nivel, largo, palabra, mio, suyo).
     * opc.creador: lo ve el que retó (cuando otro jugó su reto).
     */
    mostrarVersus(v, opc) {
      opc = opc || {};
      const p = Estado.perfil, nombre = v.nombre || T('Alguien');
      const mio = opc.creador ? v.suyo : v.mio, suyo = opc.creador ? v.mio : (v.suyo || { puntos: v.puntos });
      const dif = (mio.puntos || 0) - (suyo.puntos || 0);
      $('rv-titulo').textContent = opc.creador ? T('{n} JUGÓ TU RETO', { n: nombre.toUpperCase() }) : T('RETO DE {n} · {l} LETRAS', { n: nombre.toUpperCase(), l: v.largo || (v.palabra || '').length });
      const lado = (cl, quien, pts, gana) => `<div class="rv-lado ${cl}${gana ? ' gana' : ''}"><span class="rv-corona">${gana ? WWIconos.html('trofeo') : ''}</span><div class="rv-mago"></div><b class="rv-pts">${pts}</b><span class="rv-nombre" data-no-t>${esc(quien)}</span></div>`;
      $('rv-vs').innerHTML = lado('rv-otro', nombre, suyo.puntos, dif < 0 && !v.cargando) + '<span class="rv-y">VS</span>' + lado('rv-yo', p.nombre, mio.puntos, dif > 0 && !v.cargando);
      const magos = $('rv-vs').querySelectorAll('.rv-mago');
      new Magos.Mago(magos[0], { paleta: (opc.creador ? null : v.traje) || 'turquesa', etapa: Magos.etapaPorNivel(v.nivel || 1) });
      new Magos.Mago(magos[1], { paleta: p.sombrero, etapa: Magos.etapaPorNivel(p.nivel) });
      const ve = $('rv-veredicto');
      if (v.cargando) ve.innerHTML = `<small>${esc(T('Mirando el resultado…'))}</small>`;
      else if (dif > 0) ve.innerHTML = `<b>${esc(T('¡LE GANASTE A {n}!', { n: nombre.toUpperCase() }))}</b><small>${esc(T('por {d} puntos', { d: dif }))}</small>`;
      else if (dif < 0) ve.innerHTML = `<b>${esc(T('{n} TE GANÓ', { n: nombre.toUpperCase() }))}</b><small>${esc(T(-dif <= Math.max(10, (suyo.puntos || 0) * 0.15) ? 'por {d} puntos. ¡Casi!' : 'por {d} puntos. ¡Pedile la revancha!', { d: -dif }))}</small>`;
      else ve.innerHTML = `<b>${esc(T('¡EMPATE!'))}</b><small>${esc(T('Mismos puntos. Hace falta una revancha.'))}</small>`;
      ve.classList.toggle('bien', dif > 0 && !v.cargando);
      let det = '';
      if (v.sinDatos) det = esc(T(v.sinDatos === 'tarde' ? 'Se cortó la conexión y llegó tarde: este reto no cuenta.' : 'Sin conexión: tu resultado se manda solo cuando vuelva la señal.'));
      else if (!v.cargando && suyo.encontradas) {
        const mias = new Set(mio.encontradas || []), faltan = suyo.encontradas.filter((w) => !mias.has(w)).length;
        det = esc(T('Su mejor palabra: {a} · La tuya: {b}.', { a: this.ver(suyo.mejor || '—').toUpperCase(), b: this.ver(mio.mejor || '—').toUpperCase() }))
          + (faltan ? ' ' + esc(T(faltan === 1 ? 'Encontró 1 que vos no.' : 'Encontró {n} que vos no.', { n: faltan })) : '');
      }
      $('rv-detalle').innerHTML = det;
      const ab = $('rv-abajo'), nuevo = !opc.creador && v.nuevo;
      const bot = [];
      if (!v.cargando) {
        if (nuevo) {
          if (p.nombreAuto) bot.push(`<div class="rv-nombre-caja"><small>${esc(T(dif > 0 ? 'Así {n} sabe quién le ganó' : 'Así {n} sabe quién jugó su reto', { n: nombre }))}</small><div class="rv-fila"><input class="modal-input" id="rv-nombre" maxlength="16" placeholder="${esc(T('Tu nombre de mago'))}" autocomplete="off" autocapitalize="words" spellcheck="false"><button class="btn btn-primario" id="rv-nombre-ok">${esc(T('Listo'))}</button></div></div>`);
          bot.push(`<button class="btn btn-primario" id="rv-diario">${WWIconos.html('calendario')} ${esc(T('Jugar el desafío de hoy'))}</button>`);
          if (!v.amigo && v.codigo) bot.push(`<button class="btn btn-secundario" id="rv-sumar">${WWIconos.html('amigos')} ${esc(T('Sumar a {n}', { n: nombre }))}</button>`);
          if (this.modoInstalar()) bot.push(`<button class="btn btn-secundario" id="rv-instalar">${WWIconos.html('instalar')} ${esc(T('Instalar'))}</button>`);
        } else {
          bot.push(`<button class="btn btn-primario" id="rv-revancha">${WWIconos.html('repetir')} ${esc(T(!opc.creador && dif > 0 ? 'Retalo vos ahora' : 'Pedir revancha'))}</button>`);
          if (!opc.creador && !v.amigo && v.codigo) bot.push(`<button class="btn btn-secundario" id="rv-sumar">${WWIconos.html('amigos')} ${esc(T('Sumar a {n}', { n: nombre }))}</button>`);
          if (!opc.creador) bot.push(`<button class="btn btn-secundario" id="rv-compartir">${WWIconos.html('compartir')} ${esc(T('Compartir'))}</button>`);
        }
        if (v.palabra && !opc.creador) bot.push(`<button class="btn btn-secundario" id="rv-ver">${esc(T('Ver palabras'))}</button>`);
        bot.push(`<button class="btn btn-secundario" id="rv-inicio">${WWIconos.html('casa')} ${esc(T('Inicio'))}</button>`);
      }
      ab.innerHTML = bot.join('');
      $('rv-palabras').classList.add('oculto');
      const on = (id, f) => { const e = $(id); if (e) e.addEventListener('click', () => { Audio.click(); f(e); }); };
      on('rv-inicio', () => this.irMenu());
      on('rv-diario', () => this.jugarDiario());
      on('rv-instalar', () => this.instalar());
      on('rv-ver', (e) => {
        const w = $('rv-palabras');
        w.innerHTML = this.htmlPalabras({ base: v.palabra, encontradas: mio.encontradas || [] });
        w.classList.remove('oculto'); e.classList.add('oculto');
      });
      on('rv-compartir', () => {
        const t = T('Jugué el reto de {n} en Word Wizard: {a} a {b}.', { n: nombre, a: mio.puntos, b: suyo.puntos });
        if (navigator.share && !window.WW_ARTIFACT) navigator.share({ title: 'Word Wizard', text: t, url: 'https://wordwizard.capralabsgames.com/' }).catch(() => {});
        else this.copiar(t + '\nhttps://wordwizard.capralabsgames.com/');
      });
      on('rv-revancha', () => {
        this.evento('reto_revancha', { dato: opc.creador ? 'creador' : dif > 0 ? 'gano' : 'perdio' });
        // con otra palabra; si es amigo, ya queda elegido (si no, por link)
        const otro = opc.creador ? v.jugador : v.de;
        const amigos = (window.WWAmigos && WWAmigos.listaGuardada(this.claveNube())) || [];
        const a = otro && amigos.find((x) => x.amigo === otro);
        this.abrirRetar({ entrada: 'revancha', pest: a ? 'amigos' : 'link', para: a ? [a] : [], largo: Math.min(9, Math.max(7, v.largo || 7)) });
      });
      on('rv-sumar', async (e) => {
        e.disabled = true;
        const r = await WWRetos.sumarAmigo(this.claveNube(), p.nombre, v.codigo);
        if (r.estado === 'pedida' || r.estado === 'ok') this.evento('reto_sumo_amigo', { dato: r.estado });
        e.textContent = ({ pedida: T('Le mandaste una solicitud a {n}', { n: nombre }), ya_pedida: T('Ya le mandaste una solicitud a {n}', { n: nombre }), ok: T('Ahora sos amigo de {n}', { n: nombre }), ya: T('Ya sos amigo de {n}', { n: nombre }),
          lleno: T('Uno de los dos ya tiene 200 amigos.'), red: T('Sin conexión'), espera: T('Muchos intentos seguidos') })[r.estado] || T('No se pudo. Probá de nuevo en un rato.');
        if (r.estado === 'red' || r.estado === 'espera') e.disabled = false;
      });
      on('rv-nombre-ok', () => {
        const val = ($('rv-nombre').value || '').trim();
        if (!val) return;
        if (!Estado.renombrar(val)) return this.toast(esc(T('Ese nombre no sirve')));
        p.nombreAuto = false; Estado.guardar();
        const clave = this.claveNube();
        if (Ranking.activo()) Ranking.sesion(clave).then((s) => s && Ranking.asegurarNombre(clave, s, p.nombre)).catch(() => {});
        $('rv-nombre').closest('.rv-nombre-caja').innerHTML = `<small>${esc(T('Listo, sos {a}. {n} ya lo ve.', { a: p.nombre, n: nombre }))}</small>`;
        $('rv-vs').querySelector('.rv-yo .rv-nombre').textContent = p.nombre;
        this.metrica('nombre_propio');
      });
      if (this.pantalla !== 'p-reto') this.mostrar('p-reto');
      if (!v.cargando && dif > 0 && !opc.creador) { Audio.rango(); setTimeout(() => this.confeti(60), 300); }
    },

    // ------------------------------------------------------------ recibir un reto
    /** Con ?reto= y un mago ya hecho (o ninguno), se entra directo: sin pasar por el título. */
    entrarPorReto() {
      if (!window.WWRetos || !WWRetos.pendiente()) return false;
      const nombres = Object.keys(Estado.todos());
      if (nombres.length > 1) return false;   // dispositivo viejo con varios magos: primero elige (y el reto se abre al entrar)
      if (nombres.length === 1) { this.entrar(nombres[0]); return true; }
      // nuevo: un mago con nombre del bosque; el nombre lo elige al final, en el versus. En lugar de la partida guiada, "cómo se juega".
      this._retoNuevo = true;
      const n = this.nombreAuto();
      const p = Estado.crear(n);
      if (!p) return false;
      p.nombreAuto = true; p.tutorial = true; Estado.guardar();
      this.entrar(n);
      return true;
    },
    async usarRetoPendiente() {
      const cod = WWRetos.pendiente(), nuevo = !!this._retoNuevo;
      if (!cod || !Estado.perfil) return;
      if (!WWRetos.activo()) { WWRetos.olvidarPendiente(); return this.toast(esc(T('Los retos necesitan internet.'))); }
      const v = await WWRetos.ver(this.claveNube(), Estado.perfil.nombre, cod);
      if (v.estado === 'red' || v.estado === 'espera') return this.toast(`<div>${WWIconos.html('amigos')} <b>${esc(T(v.estado === 'red' ? 'Sin conexión' : 'Muchos intentos seguidos'))}</b><br><small>${esc(T('El reto se abre cuando vuelvas.'))}</small></div>`);
      // en otro idioma: se cambia (y el reto se abre al volver a cargar)
      if (v.idioma && v.idioma !== IDIOMA_DATOS && (v.estado === 'ok' || v.estado === 'en_curso')) {
        const nom = { es: 'español', en: 'English', pt: 'português' }[v.idioma];
        return this.modal(`<h3>${esc(T('{n} TE RETA', { n: (v.nombre || 'Mago').toUpperCase() }))}</h3><p>${esc(T('Este reto es en {i}. ¿Cambiamos el idioma para jugarlo?', { i: nom }))}</p>`, [
          { texto: 'Ahora no', clase: 'btn-secundario', accion: () => WWRetos.olvidarPendiente() },
          { texto: T('Cambiar a {i}', { i: nom }), clase: 'btn-primario', accion: () => WWI18n.cambiar(v.idioma) },
        ]);
      }
      WWRetos.olvidarPendiente();
      const malo = { invalido: ['ESE RETO NO EXISTE', 'Puede que lo hayan borrado o que el link esté incompleto.'], vencido: ['ESTE RETO VENCIÓ', 'Los retos duran 7 días.'],
        lleno: ['RETO COMPLETO', 'Ya lo jugaron 30 magos: es el máximo.'], propio: ['ES TU RETO', 'Mandáselo a tus amigos: te avisamos cuando lo jueguen.'] }[v.estado];
      if (malo) {
        return this.modal(`<h3>${esc(T(malo[0]))}</h3><div class="modal-silabo" data-pose="${v.estado === 'propio' ? 'happy' : 'sad'}"></div><p>${esc(T(malo[1]))}</p>`,
          (nuevo ? [] : [{ texto: 'Cerrar', clase: 'btn-secundario' }]).concat([{ texto: T('Jugar el desafío de hoy'), clase: 'btn-primario', accion: () => this.jugarDiario() }]));
      }
      if (v.estado === 'jugado') return this.mostrarVersus(Object.assign({ codigo: cod }, v));
      this.evento('reto_abrio', { dato: nuevo ? 'nuevo' : 'juega' });
      this.cartaReto(Object.assign({ codigo: cod, nuevo }, v), { nuevo, enCurso: v.estado === 'en_curso' });
    },
    /** El cartel "OWEN TE RETA" (lab/reta-amigo.html, A): su Silabo con su traje, su marca, las fichas tapadas y ¡Acepto! */
    cartaReto(v, opc) {
      opc = opc || {};
      const nombre = v.nombre || 'Mago', largo = v.largo || 7;
      const dias = Math.max(1, Math.ceil((new Date(v.vence) - Date.now()) / 864e5));
      const chips = [T('Sin poderes'), T('Una sola vez'), T('No cuenta para el ranking')].concat(opc.entrega ? [T(dias === 1 ? 'Vence mañana' : 'Vence en {n} días', { n: dias })] : []);
      this.modal(`<h3 class="rc-titulo">${esc(T('{n} TE RETA', { n: nombre.toUpperCase() }))}</h3>
        <div class="modal-silabo" data-pose="happy" data-paleta="${esc(v.traje || 'turquesa')}" data-nivel="${Number(v.nivel) || 1}"></div>
        <div class="rc-marca"><b>${Number(v.puntos) || 0}</b> <small>${esc(T('puntos'))}</small></div>
        <p>${esc(T('Con estas {n} letras y en 3 minutos. ¿Le ganás?', { n: largo }))}</p>
        <div class="rc-fichas" aria-hidden="true">${'<i></i>'.repeat(largo)}</div>
        ${opc.nuevo ? `<p class="rc-nuevo">${esc(T('Word Wizard es un juego de palabras: con estas letras armás todas las que puedas. Se juega acá, sin instalar nada.'))}</p>` : `<div class="rc-chips">${chips.map((c) => `<span>${esc(c)}</span>`).join('')}</div>`}`,
      [
        { texto: T(opc.entrega ? 'Más tarde (queda en Amigos)' : 'Ahora no'), clase: 'btn-secundario', atras: true, accion: () => { if (opc.nuevo) this.jugarDiario(); } },
        { texto: T(opc.enCurso ? 'Seguir el reto' : '¡Acepto!'), clase: 'btn-primario', accion: () => { Audio.despertar(); if (opc.nuevo && !opc.enCurso) this.comoSeJuega(v); else this.aceptarReto(v); } },
      ]);
      $('modal-caja').classList.add('reto-carta');
    },
    /** Para el que llega nuevo: en lugar de la partida guiada, tres renglones y a jugar. */
    comoSeJuega(v) {
      this.modal(`<h3>${esc(T('CÓMO SE JUEGA'))}</h3><div class="modal-silabo" data-pose="happy"></div>
        <ul class="rc-como"><li>${esc(T('Tocá letras para armar una palabra y mandala.'))}</li><li>${esc(T('Más larga, más puntos. Seguidas, hacen combo.'))}</li><li>${esc(T('Tenés 3 minutos. {n} hizo {p}.', { n: v.nombre || 'Mago', p: v.puntos }))}</li></ul>`,
      [{ texto: T('¡Entendido, a jugar!'), clase: 'btn-primario', accion: () => this.aceptarReto(v) }]);
    },
    async aceptarReto(v) {
      const r = await WWRetos.jugar(this.claveNube(), Estado.perfil.nombre, v.codigo, !!v.nuevo);
      if (r.estado === 'ok' && r.palabra && /^[a-zñ]{6,12}$/.test(r.palabra)) {
        return this.nuevaPartida('reto', { reto: v, base: r.palabra, restante: Math.max(5, Math.min(180, r.restante || 180)), cuenta: !r.retomada });
      }
      if (r.estado === 'jugado') { const x = await WWRetos.ver(this.claveNube(), null, v.codigo); if (x.estado === 'jugado') return this.mostrarVersus(Object.assign({ codigo: v.codigo }, x)); }
      const t = { vencido: 'Este reto venció.', lleno: 'Ya lo jugaron 30 magos: es el máximo.', red: 'Sin conexión. Probá de nuevo en un rato.', espera: 'Muchos intentos seguidos. Probá de nuevo en un rato.' }[r.estado] || 'No se pudo abrir el reto.';
      this.toast(esc(T(t)));
      if (v.nuevo) this.jugarDiario();
    },

    // ------------------------------------------------------------ avisos (cartelito) y lista de retos en Amigos
    /** Las claves ya anunciadas con un cartelito (por mago), para no repetir el mismo aviso. */
    retosAnunciados(nuevas) {
      const k = 'ww.retos.anunciados.' + this.claveNube();
      let l = []; try { l = JSON.parse(localStorage.getItem(k)) || []; } catch (e) { /* nada */ }
      if (nuevas && nuevas.length) { l = l.concat(nuevas).slice(-150); try { localStorage.setItem(k, JSON.stringify(l)); } catch (e) { /* nada */ } }
      return l;
    },
    /** Pendientes de ver: resultados de mis retos sin mirar y retos para mí sin abrir (el punto rojo). */
    retosSinVer() {
      if (!this.retoDisponible()) return 0;
      const clave = this.claveNube(), mios = WWRetos.misGuardados(clave) || [], para = WWRetos.paraMiGuardados(clave) || [];
      return mios.reduce((n, x) => n + x.jugadas.filter((j) => !j.avisado).length, 0) + para.filter((x) => !x.visto).length;
    },
    /** Después de los amigos: "Juli jugó tu reto" y "Owen te retó", agrupados y sin repetir (lab: como mucho cada 2 minutos). */
    async revisarRetos() {
      if (!this.retoDisponible() || (this.partida && !this.partida.terminada)) return;
      const clave = this.claveNube();
      WWRetos.reintentar(clave);
      const [mios, para] = await Promise.all([WWRetos.mios(clave, { fresca: true }), WWRetos.paraMi(clave, { fresca: true })]);
      if (!Estado.perfil || this.claveNube() !== clave) return;
      this.pintarAmigosPunto();
      if (this.pantalla !== 'p-menu' || (this.partida && !this.partida.terminada)) return;
      const ya = this.retosAnunciados();
      const jugadas = [];
      for (const x of mios || []) for (const j of x.jugadas) if (!j.avisado && !ya.includes(x.codigo + ':' + j.id)) jugadas.push({ reto: x, j });
      const nuevos = (para || []).filter((x) => !x.visto && !ya.includes('p:' + x.codigo));
      this.retosAnunciados(jugadas.map((y) => y.reto.codigo + ':' + y.j.id).concat(nuevos.map((x) => 'p:' + x.codigo)));
      if (jugadas.length) {
        const nombres = [...new Set(jugadas.map((y) => y.j.nombre || T('Alguien')))];
        if (jugadas.length === 1) {
          const y = jugadas[0], d = y.j.puntos - y.reto.puntos;
          this.toast(`<div>${WWIconos.html('amigos')} <b>${esc(T('{n} jugó tu reto', { n: y.j.nombre || T('Alguien') }))}</b><br><small>${esc(d > 0 ? T('Te ganó por {d}. Tocá para ver.', { d }) : d < 0 ? T('Le ganaste por {d}. Tocá para ver.', { d: -d }) : T('Empataron. Tocá para ver.'))}</small></div>`, null, () => this.versusCreador(y.reto, y.j));
        } else {
          this.toast(`<div>${WWIconos.html('amigos')} <b>${esc(T('{n} jugaron tu reto', { n: this.unirNombres(nombres) }))}</b><br><small>${esc(T('Tocá para ver.'))}</small></div>`, null, () => this.panelAmigos('reto'));
        }
      }
      if (nuevos.length) {
        const x = nuevos[0];
        const html = nuevos.length === 1 ? `<div>${WWIconos.html('amigos')} <b>${esc(T('{n} te retó', { n: x.nombre }))}</b><br><small>${esc(T('{p} puntos con {l} letras. Tocá para jugar.', { p: x.puntos, l: x.largo }))}</small></div>`
          : `<div>${WWIconos.html('amigos')} <b>${esc(T('Tenés {n} retos', { n: nuevos.length }))}</b><br><small>${esc(T('Tocá para verlos.'))}</small></div>`;
        setTimeout(() => this.toast(html, null, () => (nuevos.length === 1 ? this.abrirRetoDeLista(x) : this.panelAmigos('reto'))), jugadas.length ? 900 : 0);
      }
    },
    /** Uno de "Retos para vos": su cartel (si es en otro idioma, se ofrece cambiar). */
    abrirRetoDeLista(x) {
      WWRetos.visto(this.claveNube(), [x.codigo]).then(() => this.pintarAmigosPunto());
      if (x.idioma && x.idioma !== IDIOMA_DATOS) { WWRetos.guardarPendiente(x.codigo); return this.usarRetoPendiente(); }
      this.evento('reto_abrio', { dato: 'lista' });
      this.cartaReto(Object.assign({}, x), { entrega: true });
    },
    /** El que retó mira cómo le fue a uno que jugó su reto. */
    versusCreador(reto, j) {
      WWRetos.visto(this.claveNube(), [reto.codigo]).then(() => this.pintarAmigosPunto());
      this.mostrarVersus({ nombre: j.nombre, largo: reto.palabra.length, palabra: reto.palabra, jugador: j.id, mio: { puntos: j.puntos, mejor: j.mejor }, suyo: { puntos: reto.puntos } }, { creador: true });
    },
    /** En el panel de Amigos: "Retos para vos" y "Tus retos (esta semana)". */
    pintarRetosPanel() {
      const caja = $('am-retos');
      if (!caja || !this.retoDisponible()) return;
      const clave = this.claveNube();
      Promise.all([WWRetos.paraMi(clave, { fresca: true }), WWRetos.mios(clave, { fresca: true })]).then(([para, mios]) => {
        if (!$('am-retos') || para === null) return;
        const dias = (f) => { const n = Math.max(1, Math.ceil((new Date(f) - Date.now()) / 864e5)); return n === 1 ? T('vence mañana') : T('vence en {n} días', { n }); };
        let html = '';
        if (para.length) html += `<h4 class="am-titulo">${esc(T('Retos para vos'))}</h4><div class="mis-amigos">${para.map((x) => `<div class="mis-amigos-fila rt-fila${x.visto ? '' : ' nuevo'}"><span><b>${esc(x.nombre)} · ${x.puntos}</b><small>${esc(T('{l} letras', { l: x.largo }))} · ${esc(dias(x.vence))}</small></span><button class="btn-aceptar rt-jugar" data-c="${esc(x.codigo)}">${esc(T('Jugar'))}</button></div>`).join('')}</div>`;
        html += `<h4 class="am-titulo">${esc(T('Tus retos (esta semana)'))}</h4>`;
        if (!mios || !mios.length) html += `<p class="am-nota">${esc(T('Todavía no retaste a nadie.'))}</p>`;
        else {
          html += `<div class="mis-amigos">${mios.slice(0, 8).map((x) => {
            const js = x.jugadas.slice().sort((a, b) => b.puntos - a.puntos);
            const sub = js.length ? js.slice(0, 3).map((j) => `${esc(j.nombre || T('Alguien'))} ${j.puntos} · ${esc(T(j.puntos > x.puntos ? 'te ganó' : j.puntos < x.puntos ? 'le ganaste' : 'empate'))}`).join('<br>') + (js.length > 3 ? ` (+${js.length - 3})` : '')
              : esc(T('Esperando · {v}', { v: dias(x.vence) }));
            const gana = js.find((j) => j.puntos > x.puntos);
            return `<div class="mis-amigos-fila rt-fila${js.some((j) => !j.avisado) ? ' nuevo' : ''}"><span><b>${esc(this.ver(x.palabra).toUpperCase())} · ${x.puntos}</b><small>${sub}</small></span>${gana ? `<button class="btn-aceptar rt-revancha" data-c="${esc(x.codigo)}" data-j="${esc(gana.id)}">${esc(T('Revancha'))}</button>` : ''}</div>`;
          }).join('')}</div>`;
        }
        caja.innerHTML = html;
        caja.querySelectorAll('.rt-jugar').forEach((b) => b.addEventListener('click', () => { Audio.click(); this.abrirRetoDeLista(para.find((x) => x.codigo === b.dataset.c)); }));
        caja.querySelectorAll('.rt-revancha').forEach((b) => b.addEventListener('click', () => {
          Audio.click();
          const x = mios.find((y) => y.codigo === b.dataset.c);
          this.versusCreador(x, x.jugadas.find((y) => y.id === b.dataset.j));
        }));
        // los resultados vistos acá ya no hace falta avisarlos (los retos para vos se marcan al abrirlos)
        const vistos = (mios || []).filter((x) => x.jugadas.some((j) => !j.avisado)).map((x) => x.codigo);
        if (vistos.length) WWRetos.visto(clave, vistos).then(() => this.pintarAmigosPunto());
      });
    },
    /** Rankings → Amigos: tocar a un amigo muestra su tarjeta con "Retar a Juli". */
    tarjetaAmigo(a) {
      this.modal(`<h3 data-no-t>${esc(a.nombre.toUpperCase())}</h3><p>${esc(T('¿Le ganás con una palabra nueva?'))}</p>`, [
        { texto: 'Cerrar', clase: 'btn-secundario' },
        { texto: T('Retar a {n}', { n: a.nombre }), clase: 'btn-primario', accion: () => this.abrirRetar({ entrada: 'rankings', pest: 'amigos', para: [a] }) },
      ]);
    },

    // ============================================================ amigos (v2.63, docs/AMIGOS.md)
    // Modelo mixto (Owen, 09/12): el link o el código que pasás desde Amigos suma de una; lo que va en el resultado
    // compartido y en el QR de Recomendalo manda una solicitud. Quitar o rechazar bloquea en silencio.

    /**
     * Al abrir y al volver al menú, todo en cadena para que los avisos no se pisen: 1) el código que llegó por link,
     * 2) la lista y las solicitudes frescas si hay cuenta (también en un celular nuevo o después de vincular la cuenta),
     * 3) los avisos de amigos y solicitudes nuevas. Como mucho cada 2 minutos por cuenta, salvo con un código pendiente.
     */
    async arrancarAmigos() {
      if (!window.WWAmigos || !WWAmigos.activo() || !Estado.perfil || this._arrancandoAmigos) return;
      if (this.partida && !this.partida.terminada) return;   // se prueba de nuevo al volver al menú
      // mientras Silabo saluda al que vuelve (29), los avisos de amigos y retos esperan a que se vaya el globo
      if (this.saludando()) { clearTimeout(this._tAmigos); this._tAmigos = setTimeout(() => this.arrancarAmigos(), 1500); return; }
      const SG = window.WWArbolSocial && WWArbolSocial.grupos;
      const clave = this.claveNube(), pend = WWAmigos.pendiente(), pendG = SG && SG.pendiente(), ult = this._amigosRevisado;
      if (!pend && !pendG && ult && ult.clave === clave && ult.id === Ranking.miId(clave) && Date.now() - ult.t < 2 * 60000) return;
      this._arrancandoAmigos = true;
      try {
        if (pend) await this.usarAmigoPendiente(pend);
        if (pendG) await this.usarGrupoPendiente(pendG);
        if (!Ranking.miId(clave)) return;   // sin cuenta todavía: tampoco tiene amigos
        this.refrescarEtiqueta();   // Nombre#número: el número lo pone la base (y cambia solo si el nombre nuevo choca)
        // "antes" son los ya anunciados (aparte de la lista guardada, que también refrescan Rankings y el resultado)
        const antes = WWAmigos.avisados(clave), solAntes = WWAmigos.solicitudesGuardadas(clave);
        WWAmigos.codigos(clave, Estado.perfil.nombre);   // de paso, por si cambió el link en otro dispositivo
        const [ahora, sol] = await Promise.all([WWAmigos.lista(clave, { fresca: true }), WWAmigos.solicitudes(clave, { fresca: true })]);
        if (!Estado.perfil || this.claveNube() !== clave) return;   // cambió de mago en el medio
        if (ahora) WWAmigos.marcarAvisados(clave, ahora.map((x) => x.amigo));
        if (ahora !== null && sol !== null) this._amigosRevisado = { clave, id: Ranking.miId(clave), t: Date.now() };
        this._amigosHoy = null;
        this.pintarAmigosPunto();
        if (this.pantalla === 'p-menu') this.pintarPerfil();
        // amigos nuevos: solo si ya se había anunciado algo (en un celular nuevo, los de siempre no son "nuevos")
        const nuevos = ahora && antes ? ahora.filter((x) => !antes.includes(x.amigo)) : [];
        // solicitudes: las nuevas; en un celular nuevo, las que estén esperando
        const nuevas = sol ? sol.filter((x) => !(solAntes || []).some((y) => y.de === x.de)) : [];
        if (nuevos.length) {
          this.toast(`<div>${WWIconos.html('amigos')} <b>${esc(T(nuevos.length === 1 ? '{n} se sumó a tus amigos' : '{n} se sumaron a tus amigos', { n: this.unirNombres(nuevos.map((x) => x.nombre)) }))}</b><br><small>${esc(T('Se comparan en Rankings → Amigos.'))}</small></div>`);
        }
        if (nuevas.length) {
          const quien = this.unirNombres(nuevas.map((x) => x.nombre));
          setTimeout(() => this.toast(`<div>${WWIconos.html('amigos')} <b>${esc(T(nuevas.length === 1 ? '{n} quiere ser tu amigo' : '{n} quieren ser tus amigos', { n: quien }))}</b><br><small>${esc(T('Tocá para ver la solicitud.'))}</small></div>`, null, () => this.panelAmigos('aviso')), nuevos.length ? 900 : 0);
        }
        // rama retos: después, los resultados de mis retos y los que me mandaron (mismo ritmo: cada 2 minutos)
        setTimeout(() => this.revisarRetos(), nuevos.length || nuevas.length ? 2000 : 0);
      } finally { this._arrancandoAmigos = false; }
    },

    /** "Juli", "Juli y Sofi", "Juli, Sofi (+3)" */
    unirNombres(n) {
      if (n.length <= 1) return n[0] || '';
      if (n.length === 2) return T('{a} y {b}', { a: n[0], b: n[1] });
      return `${n[0]}, ${n[1]} (+${n.length - 2})`;
    },

    /** iPhone, Safari sin mago y llegó con un link de amigo: ¿lo tiene en el inicio? Copiar el código y pegarlo allá. */
    amigoEnSafari(cod) {
      if (Estado.perfil || !$('modal').classList.contains('oculto')) return;
      const ver = WWAmigos.formato(cod);
      this.modal(`<div class="modal-silabo" data-pose="happy"></div><h3>${esc(T('¿YA TENÉS WORD WIZARD EN TU INICIO?'))}</h3>
        <p>${esc(T('Te invitaron a ser amigos. Si jugás desde el ícono de tu pantalla de inicio, copiá el código y pegalo ahí.'))}</p>`, [
        { texto: T('Copiar código'), clase: 'btn-primario', accion: () => {
          const listo = () => this.modal(`<h3>${esc(T('¡CÓDIGO COPIADO!'))}</h3><div class="am-codigo"><b data-no-t>${esc(ver)}</b></div>
            <p>${esc(T('Abrí Word Wizard desde el ícono de tu pantalla de inicio y pegalo en Mi mago → Amigos → Agregar amigo.'))}</p>`, [{ texto: T('Entendido'), clase: 'btn-primario' }]);
          const fallo = () => this.modal(`<h3>${esc(T('TU CÓDIGO DE AMIGO'))}</h3><div class="am-codigo"><b data-no-t>${esc(ver)}</b></div>
            <p>${esc(T('Anotalo y escribilo en el juego del inicio: Mi mago → Amigos → Agregar amigo.'))}</p>`, [{ texto: T('Entendido'), clase: 'btn-primario' }]);
          try { navigator.clipboard.writeText(ver).then(listo, fallo); } catch (e) { fallo(); }
        } },
        { texto: T('Es la primera vez, jugar acá'), clase: 'btn-secundario' },
      ]);
    },

    /** El código que llegó con ?amigo=: se usa cuando hay mago, señal y no hay una partida en curso. */
    async usarAmigoPendiente(cod) {
      const r = await WWAmigos.sumar(this.claveNube(), Estado.perfil.nombre, cod);
      if (r.estado === 'red' || r.estado === 'espera') return;   // se reintenta la próxima vez
      WWAmigos.olvidarPendiente();
      // volver a abrir el link de alguien que ya es amigo (o el propio) no avisa nada
      if (r.estado === 'ya' || r.estado === 'ya_pedida' || r.estado === 'propio') return;
      this.avisarSuma(r, 'link');
    },

    /** Lo que pasó al usar un código (link o tipeado), dicho en una línea. Devuelve el texto (para mostrarlo en el panel). */
    avisarSuma(r, origen) {
      const n = r.nombre || 'Mago';
      if (r.estado === 'ok') {
        this.evento('amigo_sumo', { dato: origen });
        this._amigosHoy = null;
        if (this.pantalla === 'p-menu') this.pintarPerfil();   // "1 amigo ya jugó" en el desafío
      }
      if (r.estado === 'pedida') this.evento('amigo_pidio', { dato: origen });
      const textos = {
        ok: [T('Ahora sos amigo de {n}', { n }), T('Se comparan en Rankings → Amigos.')],
        pedida: [T('Le mandaste una solicitud a {n}', { n }), T('Cuando la acepte, se comparan en Rankings → Amigos.')],
        ya: [T('Ya sos amigo de {n}', { n }), ''],
        ya_pedida: [T('Ya le mandaste una solicitud a {n}', { n }), T('Falta que la acepte.')],
        lleno: [T('No se pudo sumar a {n}', { n }), T('Uno de los dos ya tiene 200 amigos.')],
        propio: [T('Ese es tu propio código'), T('Pasáselo a tus amigos para que te sumen.')],
        invalido: [T(origen === 'link' ? 'Ese link de amigo ya no anda' : 'No encontramos ese código'), T(origen === 'link' ? 'Pedile a tu amigo su código nuevo.' : 'Fijate que esté bien escrito.')],
        espera: [T('Muchos intentos seguidos'), T('Probá de nuevo en un rato.')],
        red: [T('Sin conexión'), T('Los amigos necesitan internet.')],
      }[r.estado] || [T('No se pudo. Probá de nuevo en un rato.'), ''];
      if (origen === 'link') this.toast(`<div>${WWIconos.html('amigos')} <b>${esc(textos[0])}</b>${textos[1] ? `<br><small>${esc(textos[1])}</small>` : ''}</div>`);
      return textos;
    },

    /** El puntito rojo en Mi mago y en Amigos cuando hay solicitudes esperando. */
    pintarAmigosPunto() {
      const n = (window.WWAmigos && WWAmigos.activo() && Estado.perfil ? (WWAmigos.solicitudesGuardadas(this.claveNube()) || []).length : 0) + this.retosSinVer();
      for (const id of ['hud-amigos-punto', 'amigos-punto']) { const e = $(id); if (e) e.classList.toggle('oculto', !n); }
      return n;
    },

    /** Compartir un link de amigo; el evento se cuenta solo si de verdad se compartió (o se copió). */
    compartirLinkAmigo(url, texto, dato) {
      const contar = () => this.evento('amigo_invito', { dato });
      if (navigator.share && !window.WW_ARTIFACT) navigator.share({ title: 'Word Wizard', text: texto, url }).then(contar).catch(() => {});
      else { this.copiar(texto + '\n' + url); contar(); }
    },

    /** Para los que ya llamaban a "Invitar amigos" (ranking, resultado): ahora es el panel de Amigos. */
    invitarAmigos(origen) { this.panelAmigos(origen); },

    /**
     * Amigos (Mi mago → Amigos, Rankings, el resultado y los avisos): tu código y tu link, agregar con código,
     * las solicitudes que te mandaron, tus amigos (con Quitar) y "Cambiar mi link". Opción A de lab/amigos.html.
     */
    panelAmigos(origen) {
      if (!window.WWAmigos || !WWAmigos.activo()) return this.toast(T('Los amigos necesitan internet.'));
      const clave = this.claveNube(), nombre = Estado.perfil.nombre;
      const cod = WWAmigos.codigosGuardados(clave);
      const S = window.WWArbolSocial, social = !!(S && S.activoSoc());
      // Nombre#número arriba (Owen, 16/12): lo guardado en el perfil se ve sin red; abajo se pide fresco
      const etq = social ? `<div class="am-etq"><div class="am-etq-txt"><small>${esc(T('Tu etiqueta'))}</small><b id="am-etq" data-no-t>${this.htmlEtiqueta() || '····'}</b></div><button class="btn-aceptar" id="am-etq-copiar" ${this.miEtiqueta() ? '' : 'disabled'}>${esc(T('Copiar'))}</button></div>` : '';
      const buscar = social ? `<div class="am-tipear am-etq-tipear"><input id="am-etq-input" class="modal-input" maxlength="40" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="${esc(T('Nombre#0042'))}" aria-label="${esc(T('Nombre#número de tu amigo'))}"><button class="btn btn-primario" id="am-etq-buscar">${esc(T('Buscar'))}</button><p class="am-msj" id="am-etq-msj" aria-live="polite" data-no-t></p></div>
          <div id="am-etq-res" data-no-t></div><p class="am-o">${esc(T('o con su código'))}</p>` : '';
      this.modal(`<h3>${esc(T('AMIGOS'))}</h3>${etq}
        <div class="am-codigo"><small>${esc(T('Tu código'))}</small><b id="am-cod" data-no-t>${cod ? esc(WWAmigos.formato(cod.directo)) : '····-····'}</b></div>
        <p class="am-ayuda">${esc(T('Pasale tu código o tu link a quien quieras: con eso se suman de una y se comparan en el ranking.'))}</p>
        <div class="am-botones"><button class="btn btn-primario" id="am-compartir" ${cod ? '' : 'disabled'}>${WWIconos.html('compartir')} ${esc(T('Compartir link'))}</button><button class="btn btn-secundario" id="am-agregar">${esc(T('Agregar amigo'))}</button></div>
        <div id="am-agregar-caja" class="am-agregar oculto">${buscar}
        <div id="am-tipear" class="am-tipear${navigator.clipboard && navigator.clipboard.readText ? ' con-pegar' : ''}"><input id="am-input" class="modal-input" maxlength="200" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="K7MP-3XQA" aria-label="${esc(T('Código de tu amigo'))}">${navigator.clipboard && navigator.clipboard.readText ? `<button class="btn btn-secundario" id="am-pegar">${esc(T('Pegar'))}</button>` : ''}<button class="btn btn-primario" id="am-sumar">${esc(T('Sumar'))}</button><p class="am-msj" id="am-msj" aria-live="polite" data-no-t></p></div></div>
        <div id="am-retos" data-no-t></div>
        <div id="am-solicitudes" data-no-t></div>
        <div id="am-grupos" data-no-t></div>
        <div id="am-lista" data-no-t><div class="rank-vacio">${esc(T('Cargando…'))}</div></div>
        <button class="pase-link am-rotar" id="am-rotar">${esc(T('Cambiar mi link'))}</button>`,
      [{ texto: 'Listo', clase: 'btn-primario' }], { cerrar: true });
      $('modal-caja').classList.add('am-panel');
      const pintarCodigo = (c) => { const e = $('am-cod'); if (!e || !c) return; e.textContent = WWAmigos.formato(c.directo); $('am-compartir').disabled = false; };
      // siempre se pide (si lo guardado tiene más de 10 minutos): un "Cambiar mi link" hecho en otro dispositivo llega acá
      WWAmigos.codigos(clave, nombre).then((c) => {
        if (c) pintarCodigo(c); else if (!cod) { const e = $('am-cod'); if (e) e.textContent = T('Sin conexión'); }
        // con la sesión ya creada (codigos la crea la primera vez), la etiqueta
        if (social && $('am-etq')) this.refrescarEtiqueta();
      });
      if (social) this.eventosEtiqueta(clave);
      $('am-compartir').addEventListener('click', () => {
        Audio.click();
        const c = WWAmigos.codigosGuardados(clave); if (!c) return;
        this.compartirLinkAmigo(WWAmigos.link(c.directo), T('Sumate a mis amigos en Word Wizard y comparemos el desafío de cada día. Mi código: {c}', { c: WWAmigos.formato(c.directo) }), origen || 'mago');
      });
      $('am-agregar').addEventListener('click', () => {
        Audio.click();
        const caja = $('am-agregar-caja');
        caja.classList.toggle('oculto');
        if (!caja.classList.contains('oculto')) ($('am-etq-input') || $('am-input')).focus();
      });
      // se escribe como se lee: K7MP-3XQA (el guion se pone solo; un link pegado también sirve, de amigo o de grupo)
      $('am-input').addEventListener('input', (e) => {
        const v = e.target.value;
        if (/amigo=|grupo=/i.test(v)) return;
        const s = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
        e.target.value = s.length > 4 ? s.slice(0, 4) + '-' + s.slice(4) : s;
      });
      const sumarTipeado = async () => {
        const b = $('am-sumar'), msj = $('am-msj'), v = $('am-input').value;
        // un link de grupo pegado acá (el que se copió en Safari): se ofrece entrar al grupo
        if (/[?&]grupo=/i.test(v) && S && S.grupos.valido(v)) {
          b.disabled = true; msj.classList.remove('bien'); msj.textContent = T('Buscando…');
          const r = await S.grupos.ver(clave, nombre, v);
          if (!$('am-msj')) return;
          b.disabled = false; msj.textContent = '';
          if (r.estado === 'red' || r.estado === 'espera') { msj.textContent = r.estado === 'red' ? T('Sin conexión. Los grupos necesitan internet.') : T('Muchos intentos seguidos. Probá de nuevo en un rato.'); return; }
          this.ofrecerGrupo(S.grupos.normalizar(v), r);
          return;
        }
        if (!WWAmigos.normalizar(v)) { msj.textContent = T('El código tiene 8 letras y números, como K7MP-3XQA.'); return; }
        b.disabled = true; msj.textContent = T('Buscando…');
        const r = await WWAmigos.sumar(clave, nombre, v);
        if (!$('am-msj')) return;
        b.disabled = false;
        const [t1, t2] = this.avisarSuma(r, 'codigo');
        msj.textContent = t1 + (t2 ? '. ' + t2 : '');
        msj.classList.toggle('bien', r.estado === 'ok' || r.estado === 'pedida');
        if (r.estado === 'ok' || r.estado === 'pedida') { $('am-input').value = ''; this.pintarListaAmigos(); }
      };
      $('am-sumar').addEventListener('click', () => { Audio.click(); sumarTipeado(); });
      // v2.63.2: pegar lo copiado (el código que copió en Safari, o uno que le mandaron); en el iPhone sale la burbujita "Pegar" de Apple
      if ($('am-pegar')) $('am-pegar').addEventListener('click', async () => {
        Audio.click();
        let txt = '';
        try { txt = await navigator.clipboard.readText(); } catch (e) { /* no dio permiso o no hay nada */ }
        if (!$('am-input')) return;
        if (/[?&]grupo=/i.test(txt) && S && S.grupos.valido(txt)) { $('am-input').value = S.grupos.link(txt); $('am-msj').textContent = ''; return; }
        const c = WWAmigos.normalizar(txt);
        if (!c) { $('am-msj').classList.remove('bien'); $('am-msj').textContent = T('No hay un código copiado. Escribilo, como K7MP-3XQA.'); return; }
        $('am-input').value = WWAmigos.formato(c); $('am-msj').textContent = '';
      });
      $('am-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') sumarTipeado(); });
      // cambiar mi link: dos toques (el primero explica qué pasa)
      $('am-rotar').addEventListener('click', async () => {
        const b = $('am-rotar');
        Audio.click();
        if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = T('¿Seguro? Los links y el código que ya pasaste dejan de andar. Tocá de nuevo para cambiarlo.'); return; }
        b.disabled = true;
        const c = await WWAmigos.rotar(clave);
        if (!$('am-rotar')) return;
        b.disabled = false; b.classList.remove('seguro');
        if (!c) { b.textContent = T('No se pudo. Probá de nuevo en un rato.'); return; }
        this.evento('amigo_rotar');
        pintarCodigo(c);
        b.textContent = T('Listo: tu link y tu código son nuevos');
      });
      this.pintarListaAmigos({ fresca: true });
      this.pintarRetosPanel();
      if (social) this.pintarGruposPanel({ fresca: true });
    },

    /** Dentro del panel: las solicitudes (Aceptar / Rechazar) y la lista de amigos (Quitar, en dos toques). */
    pintarListaAmigos(opc) {
      const clave = this.claveNube();
      const pedido = this._amigosPanel = (this._amigosPanel || 0) + 1;
      const vigente = () => pedido === this._amigosPanel && $('am-lista');
      const fresca = !!(opc && opc.fresca);
      Promise.all([WWAmigos.lista(clave, { fresca }), WWAmigos.solicitudes(clave, { fresca })]).then(([lista, sol]) => {
        if (!vigente()) return;
        this.pintarAmigosPunto();
        const cajaS = $('am-solicitudes'), cajaL = $('am-lista');
        if (lista === null) { cajaL.innerHTML = `<div class="rank-vacio">${esc(T('Sin conexión. Los amigos necesitan internet.'))}</div>`; cajaS.innerHTML = ''; return; }
        cajaS.innerHTML = sol && sol.length ? `<h4 class="am-titulo">${esc(T('Quieren ser tus amigos'))}</h4><div class="mis-amigos">${sol.map((s) => `<div class="mis-amigos-fila am-sol"><span>${esc(s.nombre)}</span><button class="btn-quitar am-no" data-id="${esc(s.de)}">${esc(T('Rechazar'))}</button><button class="btn-aceptar am-si" data-id="${esc(s.de)}">${esc(T('Aceptar'))}</button></div>`).join('')}</div>` : '';
        cajaL.innerHTML = `<h4 class="am-titulo">${esc(lista.length ? T('Tus amigos ({n})', { n: lista.length }) : T('Tus amigos'))}</h4>`
          + (lista.length ? `<div class="mis-amigos">${lista.map((a) => `<div class="mis-amigos-fila"><span>${esc(a.nombre)}</span><button class="btn-quitar am-quitar" data-id="${esc(a.amigo)}">${esc(T('Quitar'))}</button>${this.retoDisponible() ? `<button class="btn-aceptar am-retar" data-id="${esc(a.amigo)}">${esc(T('Retar'))}</button>` : ''}</div>`).join('')}</div><p class="am-nota">${esc(T('Si quitás a alguien, ya no puede volver a sumarte. Solo vos podés sumarlo de nuevo, con su código.'))}</p>`
            : `<p class="am-nota">${esc(T('Todavía no tenés amigos acá. Cuando alguien use tu código, aparece en esta lista.'))}</p>`);
        cajaS.querySelectorAll('.am-si, .am-no').forEach((b) => b.addEventListener('click', async () => {
          Audio.click();
          const si = b.classList.contains('am-si');
          b.closest('.mis-amigos-fila').querySelectorAll('button').forEach((x) => { x.disabled = true; });
          const r = await WWAmigos.responder(clave, b.dataset.id, si);
          if (r.estado === 'red') { this.toast(T('No se pudo. Probá de nuevo en un rato.')); }
          else if (r.estado === 'lleno') this.toast(T('Uno de los dos ya tiene 200 amigos.'));
          else if (r.estado === 'ok' || r.estado === 'rechazada') { this.evento(si ? 'amigo_acepto' : 'amigo_rechazo'); this._amigosHoy = null; }
          this.pintarListaAmigos();
        }));
        cajaL.querySelectorAll('.am-retar').forEach((b) => b.addEventListener('click', () => {
          Audio.click();
          const a = lista.find((x) => x.amigo === b.dataset.id);
          if (a) this.abrirRetar({ entrada: 'amigos', pest: 'amigos', para: [a] });
        }));
        cajaL.querySelectorAll('.am-quitar').forEach((b) => b.addEventListener('click', async () => {
          Audio.click();
          if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = T('¿Seguro?'); return; }
          b.disabled = true;
          const ok = await WWAmigos.quitar(clave, b.dataset.id);
          if (!ok) { b.disabled = false; this.toast(T('No se pudo. Probá de nuevo en un rato.')); return; }
          this.evento('amigo_quito');
          this._amigosHoy = null;
          this.pintarListaAmigos();
          if (this.rkAlcance === 'amigos' && $('p-rankings').classList.contains('activa')) this.verAmigosRank(this.rankTab);
        }));
      });
    },

    // ============================================================ Nombre#número y grupos (rama arbol-amigos-ui, docs/AMIGOS.md)
    // Base: supabase/migrations/20261217120000_arbol_social.sql · cliente: game/js/arbol-social.js (WWArbolSocial).

    /** Mi etiqueta guardada en el perfil (se ve sin red): 'Owen#0042', o '' si todavía no tiene número. */
    miEtiqueta() {
      const p = Estado.perfil, e = p && p.etiqueta, S = window.WWArbolSocial;
      return e && e.numero && S ? S.etiqueta.formato(p.nombre, e.numero) : '';
    },
    htmlEtiqueta() {
      const p = Estado.perfil, e = p && p.etiqueta;
      return e && e.numero ? `${esc(p.nombre)}<span class="am-etq-num">#${String(e.numero).padStart(4, '0')}</span>` : '';
    },
    /** Pide la etiqueta a la base (al arrancar, al abrir Amigos y después de cambiar el nombre) y la guarda en el perfil. */
    async refrescarEtiqueta() {
      const S = window.WWArbolSocial, p = Estado.perfil;
      if (!S || !S.activoSoc() || !p) return null;
      let r;
      try { r = await S.etiqueta.mia(this.claveNube(), p.nombre); } catch (e) { return null; }
      if (Estado.perfil !== p || !r || r.estado !== 'ok' || !r.numero) return null;
      if (!p.etiqueta || p.etiqueta.numero !== r.numero) { p.etiqueta = { numero: r.numero }; Estado.guardar(); }
      const el = $('am-etq');
      if (el) { el.innerHTML = this.htmlEtiqueta(); const b = $('am-etq-copiar'); if (b) b.disabled = false; }
      return r;
    },
    /** Lo tipeado → 'Nombre#número' (acepta 'Juli 42', 'Juli42', 'juli # 0042'), o '' si no puede ser una etiqueta. */
    etiquetaTipeada(v) {
      const S = window.WWArbolSocial;
      let s = String(v || '').trim().slice(0, 60);
      if (!s.includes('#')) { const m = s.match(/^(.*?\D)\s*(\d{1,4})$/); if (!m || !m[1].trim()) return ''; s = m[1].trim() + '#' + m[2]; }
      return S && S.etiqueta.parsear(s) ? s : '';
    },
    /** Panel de Amigos: copiar mi etiqueta y buscar la de otro (solo exacta, a propósito: sin búsqueda por nombre). */
    eventosEtiqueta(clave) {
      const S = window.WWArbolSocial;
      $('am-etq-copiar').addEventListener('click', () => {
        Audio.click();
        const t = this.miEtiqueta(), b = $('am-etq-copiar');
        if (!t) return;
        const listo = () => { if (!$('am-etq-copiar')) return; b.textContent = T('¡Copiada!'); setTimeout(() => { if ($('am-etq-copiar')) b.textContent = T('Copiar'); }, 1800); };
        try { navigator.clipboard.writeText(t).then(listo, () => this.toast(esc(t))); } catch (e) { this.toast(esc(t)); }
      });
      const msj = () => $('am-etq-msj');
      const decir = (t, bien) => { const m = msj(); if (!m) return; m.textContent = t; m.classList.toggle('bien', !!bien); };
      const textoPedido = (r) => {
        const n = r.nombre || 'Mago';
        return ({ pedida: T('Le mandaste una solicitud a {n}', { n }) + '. ' + T('Cuando la acepte, se comparan en Rankings → Amigos.'),
          ok: T('Ahora sos amigo de {n}', { n }) + '. ' + T('Se comparan en Rankings → Amigos.'),
          ya: T('Ya sos amigo de {n}', { n }), ya_pedida: T('Ya le mandaste una solicitud a {n}', { n }) + '. ' + T('Falta que la acepte.'),
          lleno: T('Uno de los dos ya tiene 200 amigos.'), propio: T('Esa es tu etiqueta. Pasásela a tus amigos para que te encuentren.'),
          no_hay: T('No hay ningún mago con esa etiqueta. Fijate el número.'), espera: T('Muchas búsquedas seguidas. Probá de nuevo en un rato.'),
          red: T('Sin conexión. Los amigos necesitan internet.') })[r.estado] || T('No se pudo. Probá de nuevo en un rato.');
      };
      const buscar = async () => {
        const b = $('am-etq-buscar'), res = $('am-etq-res'), txt = this.etiquetaTipeada($('am-etq-input').value);
        res.innerHTML = '';
        if (!txt) { decir(T('Escribí el nombre y el número, como Juli#0042.')); return; }
        b.disabled = true; decir(T('Buscando…'));
        const r = await S.etiqueta.buscar(clave, txt);
        if (!$('am-etq-res')) return;
        b.disabled = false;
        if (r.estado === 'ok' || r.estado === 'no_hay') this.evento('etiqueta_busco', { dato: r.estado });
        if (r.estado !== 'ok') { decir(textoPedido(r)); return; }
        decir('');
        const estado = r.amigo ? T('Ya son amigos') : r.pedida ? T('Solicitud mandada') : '';
        res.innerHTML = `<div class="am-encontrado"><span class="am-enc-ic">${WWIconos.html('amigos')}</span><div class="am-enc-txt"><b><span class="am-enc-nombre">${esc(r.nombre)}</span><span class="am-etq-num">#${String(r.numero).padStart(4, '0')}</span></b>`
          + `<small><span>${esc(T('Nivel {n} del Gran Ceibo', { n: r.nivel || 0 }))}</span> · ${WWIconos.html('estrella')}<span>${r.estrellas || 0}</span></small></div>`
          + (estado ? `<span class="am-enc-estado">${esc(estado)}</span>` : `<button class="btn btn-primario" id="am-etq-pedir">${esc(T('Mandar solicitud'))}</button>`) + '</div>';
        WWIconos.pintar(res);
        const pb = $('am-etq-pedir');
        if (pb) pb.addEventListener('click', async () => {
          Audio.click();
          pb.disabled = true;
          const q = await S.etiqueta.pedir(clave, Estado.perfil.nombre, txt);
          if (!$('am-etq-res')) return;
          decir(textoPedido(q), q.estado === 'pedida' || q.estado === 'ok');
          if (q.estado === 'pedida' || q.estado === 'ok') this.evento('etiqueta_pidio', { dato: q.estado });
          if (q.estado === 'red' || q.estado === 'espera') { pb.disabled = false; return; }
          const fin = { pedida: T('Solicitud mandada'), ya_pedida: T('Solicitud mandada'), ok: T('Ya son amigos'), ya: T('Ya son amigos') }[q.estado];
          if (fin) pb.outerHTML = `<span class="am-enc-estado">${esc(fin)}</span>`;
          if (q.estado === 'ok') { this._amigosHoy = null; this.pintarListaAmigos(); }
        });
      };
      $('am-etq-buscar').addEventListener('click', () => { Audio.click(); buscar(); });
      $('am-etq-input').addEventListener('keydown', (e) => { if (e.key === 'Enter') buscar(); });
    },

    /** El nombre que se muestra de un grupo (es opcional al armarlo). */
    nombreGrupo(g) { return (g && g.nombre) || T('Grupo de {n}', { n: (g && g.creador_nombre) || 'Mago' }); },

    /** En el panel de Amigos: "Tus grupos" y "Armar grupo". */
    pintarGruposPanel(opc) {
      const S = window.WWArbolSocial;
      if (!S || !$('am-grupos')) return;
      S.grupos.mios(this.claveNube(), opc).then((l) => {
        const caja = $('am-grupos');
        if (!caja) return;
        if (l === null) { caja.innerHTML = ''; return; }
        caja.innerHTML = `<h4 class="am-titulo">${esc(l.length ? T('Tus grupos ({n})', { n: l.length }) : T('Tus grupos'))}</h4>`
          + (l.length ? `<div class="am-grupos-lista">${l.map((g) => `<button class="am-grupo" data-id="${esc(g.id)}"><span class="am-grupo-nombre">${esc(this.nombreGrupo(g))}</span><small>${esc(T(g.miembros === 1 ? '{n} mago' : '{n} magos', { n: g.miembros }))}</small><span class="am-grupo-ir" aria-hidden="true">›</span></button>`).join('')}</div>`
            : `<p class="am-nota">${esc(T('Armá un grupo y pegá el link en tu grupo de WhatsApp: el que entra queda amigo de todos.'))}</p>`)
          + `<button class="btn btn-secundario am-armar" id="am-armar">${esc(T('Armar grupo'))}</button>`;
        caja.querySelectorAll('.am-grupo').forEach((b) => b.addEventListener('click', () => {
          Audio.click();
          const g = l.find((x) => x.id === b.dataset.id);
          if (g) this.verGrupo(g.id, { nombre: this.nombreGrupo(g) });
        }));
        $('am-armar').addEventListener('click', () => { Audio.click(); this.armarGrupo(); });
      });
    },

    /** Armar un grupo: nombre opcional (lo filtra la base) y después, la pantalla del grupo con su link. */
    armarGrupo() {
      const S = window.WWArbolSocial;
      if (!S || !S.activoSoc()) return this.toast(T('Los grupos necesitan internet.'));
      this.modal(`<h3>${esc(T('ARMAR GRUPO'))}</h3><p>${esc(T('Pegá el link en tu grupo de WhatsApp: el que entra queda amigo de todos y se comparan en el Gran Ceibo. Hasta 30 magos.'))}</p>
        <input class="modal-input" id="gr-nombre" type="text" maxlength="20" placeholder="${esc(T('Nombre del grupo (opcional)'))}" autocomplete="off" autocapitalize="sentences" spellcheck="false">
        <p class="am-msj gr-msj" id="gr-msj" aria-live="polite" data-no-t></p>`, [
        { texto: T('Volver'), clase: 'btn-secundario', atras: true, accion: () => this.panelAmigos('grupo') },
        { texto: T('Armar'), clase: 'btn-primario', id: 'gr-armar', cerrar: false, accion: async () => {
          const b = $('gr-armar'), msj = $('gr-msj');
          if (!b || b.disabled) return;
          b.disabled = true; msj.textContent = T('Armando…');
          const r = await S.grupos.crear(this.claveNube(), Estado.perfil.nombre, ($('gr-nombre').value || '').trim());
          if (!$('gr-armar')) return;
          b.disabled = false;
          if (r.estado === 'ok' && r.grupo) {
            this.evento('grupo_creo');
            this.verGrupo(r.grupo.id, { nombre: this.nombreGrupo(r.grupo), nuevo: true });
            return;
          }
          msj.textContent = ({ nombre: T('Ese nombre no va. Probá con otro (o dejalo vacío).'), demasiados: T('Ya estás en 10 grupos. Salí de alguno para armar otro.'),
            espera: T('Ya armaste 3 grupos hoy. Mañana podés armar otro.'), red: T('Sin conexión. Los grupos necesitan internet.') })[r.estado] || T('No se pudo. Probá de nuevo en un rato.');
        } },
      ], { cerrar: true });
      setTimeout(() => { const i = $('gr-nombre'); if (i) i.focus(); }, 100);
      $('gr-nombre').addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = $('gr-armar'); if (b) b.click(); } });
    },

    /** Compartir el link de un grupo (Web Share o copiar, como el de amigo). */
    compartirLinkGrupo(g) {
      const S = window.WWArbolSocial;
      if (!g || !g.codigo) return;
      const url = S.grupos.link(g.codigo), texto = T('Sumate a {g} en Word Wizard: quedamos todos amigos y nos comparamos en el Gran Ceibo.', { g: this.nombreGrupo(g) });
      const contar = () => this.evento('grupo_invito');
      if (navigator.share && !window.WW_ARTIFACT) navigator.share({ title: 'Word Wizard', text: texto, url }).then(contar).catch(() => {});
      else { this.copiar(texto + '\n' + url); contar(); }
    },

    /**
     * La pantalla de un grupo: el ranking del grupo (nivel del Gran Ceibo de cada miembro) y, para el que lo armó, el link
     * (compartir y renovar), sacar a alguien y cerrar el grupo. Los demás pueden salir.
     */
    async verGrupo(id, opc) {
      const S = window.WWArbolSocial;
      opc = opc || {};
      const clave = this.claveNube();
      const pedido = this._grupoPedido = (this._grupoPedido || 0) + 1;
      this.modal(`<h3 id="gr-titulo" data-no-t>${esc(String(opc.nombre || '').toUpperCase())}</h3><div id="gr-cuerpo" data-no-t><div class="rank-vacio">${esc(T('Cargando…'))}</div></div>`,
        [{ texto: T('Volver'), clase: 'btn-secundario', atras: true, accion: () => this.panelAmigos('grupo') }], { cerrar: true });
      $('modal-caja').classList.add('am-panel', 'gr-panel');
      const r = await S.grupos.miembros(clave, id);
      const cuerpo = $('gr-cuerpo');
      if (!cuerpo || pedido !== this._grupoPedido) return;
      if (r.estado !== 'ok' || !r.grupo) {
        cuerpo.innerHTML = `<div class="rank-vacio">${esc(r.estado === 'red' ? T('Sin conexión. Los grupos necesitan internet.') : T('Ya no estás en este grupo.'))}</div>`;
        return;
      }
      const g = r.grupo, miembros = r.miembros || [], creador = !!g.creador;
      const nombre = this.nombreGrupo(g), dueno = miembros.find((m) => m.creador);
      $('gr-titulo').textContent = nombre.toUpperCase();
      const vence = g.vence ? new Date(g.vence).getTime() : 0, dias = Math.ceil((vence - Date.now()) / 864e5);
      const vigente = !!(g.codigo && vence > Date.now());
      let link = '';
      if (creador) {
        link = vigente
          ? `<div class="am-codigo gr-codigo"><small>${esc(T('Link del grupo'))}</small><b data-no-t>${esc(S.grupos.formato(g.codigo))}</b></div>
            <p class="am-nota gr-vence">${esc(dias <= 1 ? T('El link vence mañana. Si lo renovás, el viejo deja de andar.') : T('El link vence en {n} días. Si lo renovás, el viejo deja de andar.', { n: dias }))}</p>
            <div class="am-botones"><button class="btn btn-primario" id="gr-compartir">${WWIconos.html('compartir')} ${esc(T('Compartir link'))}</button><button class="btn btn-secundario" id="gr-renovar">${esc(T('Renovar link'))}</button></div>`
          : `<p class="am-nota gr-vence">${esc(g.codigo ? T('El link venció: renovalo para que entre más gente.') : T('El link está cerrado: renovalo para que entre más gente.'))}</p>
            <div class="am-botones gr-uno"><button class="btn btn-primario" id="gr-renovar">${esc(T('Renovar link'))}</button></div>`;
      }
      const filas = miembros.map((m, i) => `<div class="gr-fila${m.yo ? ' yo' : ''}"><b class="gr-pos">${i + 1}</b><span class="gr-nombre"><span class="gr-nom">${esc(m.yo ? T('{n} (vos)', { n: m.nombre }) : m.nombre)}</span>${m.numero ? `<small>#${String(m.numero).padStart(4, '0')}${m.creador ? ' · ' + esc(T('lo armó')) : ''}</small>` : m.creador ? `<small>${esc(T('lo armó'))}</small>` : ''}</span>`
        + `<span class="gr-nivel"><b>${m.nivel || 0}</b><small>${esc(T('NIVEL'))}</small></span>${creador && !m.yo ? `<button class="btn-quitar gr-sacar" data-id="${esc(m.id)}" data-nombre="${esc(m.nombre)}">${esc(T('Sacar'))}</button>` : ''}</div>`).join('');
      cuerpo.innerHTML = `<p class="gr-sub">${esc(T(miembros.length === 1 ? '{n} mago' : '{n} magos', { n: miembros.length }))}${dueno && !creador ? ' · ' + esc(T('lo armó {n}', { n: dueno.nombre })) : ''}</p>${link}
        <h4 class="am-titulo">${esc(T('Ranking del grupo'))}</h4><p class="am-nota gr-que">${esc(T('Hasta qué nivel del Gran Ceibo llegó cada uno.'))}</p>
        <div class="gr-lista">${filas}</div>
        <p class="am-msj gr-msj" id="gr-msj" aria-live="polite"></p>
        <button class="pase-link gr-fin" id="gr-fin">${esc(creador ? T('Cerrar el grupo') : T('Salir del grupo'))}</button>`;
      WWIconos.pintar(cuerpo);
      // tu puesto a la vista (la lista scrollea adentro con muchos miembros)
      const lista = cuerpo.querySelector('.gr-lista'), yo = cuerpo.querySelector('.gr-fila.yo');
      if (lista && yo && lista.scrollHeight > lista.clientHeight) lista.scrollTop = Math.max(0, yo.offsetTop - (lista.clientHeight - yo.offsetHeight) / 2);
      if (opc.nuevo) this.toast(esc(T('¡Grupo armado! Compartí el link en tu grupo.')));
      const otra = (ms) => setTimeout(() => { if ($('gr-cuerpo') && pedido === this._grupoPedido) this.verGrupo(id, { nombre }); }, ms || 0);
      const decir = (t) => { const e = $('gr-msj'); if (e) e.textContent = t; };
      if ($('gr-compartir')) $('gr-compartir').addEventListener('click', () => { Audio.click(); this.compartirLinkGrupo(g); });
      if ($('gr-renovar')) $('gr-renovar').addEventListener('click', async () => {
        const b = $('gr-renovar');
        Audio.click();
        if (vigente && !b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = T('¿Seguro? Tocá de nuevo'); return; }
        b.disabled = true;
        const q = await S.grupos.rotar(clave, id);
        if (!$('gr-cuerpo')) return;
        if (q.estado !== 'ok') { b.disabled = false; decir(q.estado === 'red' ? T('Sin conexión. Los grupos necesitan internet.') : T('No se pudo. Probá de nuevo en un rato.')); return; }
        this.toast(esc(T('Link nuevo: compartilo de nuevo en tu grupo.')));
        otra();
      });
      cuerpo.querySelectorAll('.gr-sacar').forEach((b) => b.addEventListener('click', async () => {
        Audio.click();
        if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = T('¿Seguro?'); return; }
        b.disabled = true;
        const ok = await S.grupos.sacar(clave, id, b.dataset.id);
        if (!$('gr-cuerpo')) return;
        if (!ok) { b.disabled = false; decir(T('No se pudo. Probá de nuevo en un rato.')); return; }
        this.toast(esc(T('Sacaste a {n} del grupo. El link cambió: compartí el nuevo.', { n: b.dataset.nombre })));
        otra();
      }));
      $('gr-fin').addEventListener('click', async () => {
        const b = $('gr-fin');
        Audio.click();
        if (!b.classList.contains('seguro')) {
          b.classList.add('seguro');
          b.textContent = creador ? T('¿Seguro? El grupo se borra para todos (las amistades quedan). Tocá de nuevo para cerrarlo.') : T('¿Seguro? Tus amistades quedan. Tocá de nuevo para salir.');
          return;
        }
        b.disabled = true;
        const ok = creador ? await S.grupos.cerrar(clave, id) : await S.grupos.salir(clave, id);
        if (!$('gr-cuerpo')) return;
        if (!ok) { b.disabled = false; decir(T('No se pudo. Probá de nuevo en un rato.')); return; }
        if (!creador) this.evento('grupo_salio');
        this.toast(esc(creador ? T('Cerraste {g}.', { g: nombre }) : T('Saliste de {g}.', { g: nombre })));
        this.panelAmigos('grupo');
      });
    },

    /** El código que llegó con ?grupo=: con mago, señal y sin partida, se muestra el grupo y se pregunta si entra. */
    async usarGrupoPendiente(cod, intentos) {
      const S = window.WWArbolSocial;
      if (!S || !Estado.perfil) return;
      // otro cartel abierto (novedades, nivel, Pase): espera a que se cierre
      if (!$('modal').classList.contains('oculto')) {
        if ((intentos || 0) < 30) { clearTimeout(this._tGrupo); this._tGrupo = setTimeout(() => this.usarGrupoPendiente(cod, (intentos || 0) + 1), 1500); }
        return;
      }
      const jugando = () => this.partida && !this.partida.terminada;
      if (jugando()) return;   // se usa al volver al inicio (arrancarAmigos)
      const v = await S.grupos.ver(this.claveNube(), Estado.perfil.nombre, cod);
      if (v.estado === 'red' || v.estado === 'espera') return;   // se prueba de nuevo la próxima vez
      // mientras se pedía, arrancó una partida (el mago nuevo juega primero) o se abrió otro cartel: queda para después
      if (!Estado.perfil || jugando()) return;
      if (!$('modal').classList.contains('oculto')) return this.usarGrupoPendiente(cod, (intentos || 0) + 1);
      S.grupos.olvidarPendiente();
      this.ofrecerGrupo(cod, v);
    },

    /** Lo que se ve de un grupo antes de entrar: "¿Te sumás?" o por qué no se puede. */
    ofrecerGrupo(cod, v) {
      const S = window.WWArbolSocial;
      const nombre = (v && v.nombre) || T('Grupo de {n}', { n: (v && v.creador_nombre) || 'Mago' });
      // texto ya armado con T() y escapado: el nombre del grupo va en negrita
      const no = (titulo, html) => this.modal(`<h3>${esc(titulo)}</h3><p data-no-t>${html}</p>`, [{ texto: T('Entendido'), clase: 'btn-primario' }]);
      const g = `<b>${esc(nombre)}</b>`;
      if (v.estado === 'ya') { this.toast(`<div>${WWIconos.html('amigos')} <b>${esc(T('Ya estás en {g}', { g: nombre }))}</b></div>`); return; }
      if (v.estado === 'vencido') return no(T('EL LINK VENCIÓ'), T('Los links de grupo duran 7 días. Pedile uno nuevo a quien armó {g}.', { g }));
      if (v.estado === 'lleno') return no(T('GRUPO LLENO'), T('{g} ya tiene 30 magos. No entra nadie más.', { g }));
      if (v.estado === 'espera') return no(T('MUCHOS INTENTOS SEGUIDOS'), esc(T('Probá de nuevo en un rato.')));
      if (v.estado === 'red') return no(T('SIN CONEXIÓN'), esc(T('Los grupos necesitan internet.')));
      if (v.estado !== 'ok') return no(T('ESE LINK YA NO ANDA'), esc(T('Pedile el link nuevo a quien armó el grupo.')));
      this.modal(`<h3>${esc(T('¿TE SUMÁS AL GRUPO?'))}</h3><div class="modal-silabo" data-pose="happy"></div><p class="gr-invita" data-no-t>${esc(nombre)}</p>
        <p data-no-t>${esc(T(v.miembros === 1 ? '{c} te invitó. Si entrás, quedás amigo de {n} mago y se comparan en el Gran Ceibo.' : '{c} te invitó. Si entrás, quedás amigo de los {n} magos y se comparan en el Gran Ceibo.', { c: v.creador_nombre || 'Mago', n: v.miembros }))}</p>`, [
        { texto: T('Ahora no'), clase: 'btn-secundario' },
        { texto: T('Sumarme'), clase: 'btn-primario', cerrar: false, id: 'gr-entrar', accion: async () => {
          const b = $('gr-entrar'); if (!b || b.disabled) return;
          b.disabled = true;
          const r = await S.grupos.entrar(this.claveNube(), Estado.perfil.nombre, cod);
          if (r.estado === 'ok' || r.estado === 'ya') {
            this.evento('grupo_entro', { dato: r.estado, palabras: r.sumados || 0 });
            this._amigosHoy = null;
            this.entroAlGrupo(r, nombre);
            return;
          }
          if (r.estado === 'demasiados') return no(T('YA ESTÁS EN 10 GRUPOS'), esc(T('Salí de alguno (Mi mago → Amigos) para entrar a este.')));
          this.ofrecerGrupo(cod, r.estado === 'red' || r.estado === 'espera' ? r : Object.assign({}, r, { nombre: v.nombre, creador_nombre: v.creador_nombre }));
        } },
      ]);
    },
    /** El cartel de "Te sumaste a <grupo>: ahora sos amigo de N magos". */
    entroAlGrupo(r, nombre) {
      const n = r.sumados || 0;
      const linea = n === 0 ? T('Te sumaste a {g}. Ya eras amigo de todos.', { g: `<b>${esc(nombre)}</b>` })
        : T(n === 1 ? 'Te sumaste a {g}: ahora sos amigo de {n} mago.' : 'Te sumaste a {g}: ahora sos amigo de {n} magos.', { g: `<b>${esc(nombre)}</b>`, n });
      this.modal(`<h3>${esc(T('¡ADENTRO!'))}</h3><div class="modal-silabo" data-pose="happy"></div><p data-no-t>${linea}</p>
        ${r.lleno ? `<p class="am-nota" data-no-t>${esc(T(r.yo_lleno ? 'Llegaste a 200 amigos: con {n} no se pudo.' : 'Con {n} no se pudo: ya tienen 200 amigos.', { n: r.lleno }))}</p>` : ''}`, [
        { texto: T('Ver el grupo'), clase: 'btn-secundario', accion: () => this.verGrupo(r.grupo.id, { nombre }) },
        { texto: T('¡Genial!'), clase: 'btn-primario' },
      ]);
      Audio.logro(); this.confeti(40);
      if (this.pantalla === 'p-menu') this.pintarPerfil();
    },

    /** iPhone, Safari sin mago y llegó con un link de grupo: como amigoEnSafari, copiar el link y pegarlo en el juego del inicio. */
    grupoEnSafari(cod) {
      if (Estado.perfil || !$('modal').classList.contains('oculto')) return;
      const url = WWArbolSocial.grupos.link(cod);
      this.modal(`<div class="modal-silabo" data-pose="happy"></div><h3>${esc(T('¿YA TENÉS WORD WIZARD EN TU INICIO?'))}</h3>
        <p>${esc(T('Te invitaron a un grupo. Si jugás desde el ícono de tu pantalla de inicio, copiá el link y pegalo ahí.'))}</p>`, [
        { texto: T('Copiar link'), clase: 'btn-primario', accion: () => {
          const listo = () => this.modal(`<h3>${esc(T('¡LINK COPIADO!'))}</h3>
            <p>${esc(T('Abrí Word Wizard desde el ícono de tu pantalla de inicio y pegalo en Mi mago → Amigos → Agregar amigo.'))}</p>`, [{ texto: T('Entendido'), clase: 'btn-primario' }]);
          const fallo = () => this.modal(`<h3>${esc(T('EL LINK DEL GRUPO'))}</h3><p class="gr-link" data-no-t>${esc(url)}</p>
            <p>${esc(T('Copialo y pegalo en el juego del inicio: Mi mago → Amigos → Agregar amigo.'))}</p>`, [{ texto: T('Entendido'), clase: 'btn-primario' }]);
          try { navigator.clipboard.writeText(url).then(listo, fallo); } catch (e) { fallo(); }
        } },
        { texto: T('Es la primera vez, jugar acá'), clase: 'btn-secundario' },
      ]);
    },

    /** Rankings → Amigos: hoy, semana y Torre, solo con tus amigos y vos. */
    verAmigosRank(sub) {
      sub = sub || 'hoy';
      // cada pedido lleva su número: uno viejo que llega tarde (por ejemplo, antes de Quitar) no pinta encima
      const pedido = this._rkPedido = (this._rkPedido || 0) + 1;
      const vigente = () => pedido === this._rkPedido && this.rkAlcance === 'amigos' && this.rankTab === sub;
      const cont = $('ranking-contenido');
      $('ranking-nota').textContent = '';
      if (!$('p-rankings').classList.contains('activa')) this.mostrar('p-rankings');
      if (!window.WWAmigos || !WWAmigos.activo()) { cont.innerHTML = `<div class="rank-vacio">${esc(T('Los amigos necesitan internet.'))}</div>`; return; }
      const clave = this.claveNube();
      cont.innerHTML = `<div id="rk-amigos-lista"><div class="rank-vacio">${esc(T('Cargando…'))}</div></div>`
        + `<div class="rk-amigos-pie"><button class="btn btn-primario" id="rk-invitar">${WWIconos.html('amigos')} <span>${esc(T('Invitar amigos'))}</span><span class="punto-nuevo oculto" id="rk-amigos-punto"></span></button></div>`;
      $('rk-invitar').addEventListener('click', () => { Audio.click(); this.panelAmigos('ranking'); });
      const lunes = this.lunesDe(this.hoy);
      WWAmigos.lista(clave).then((lista) => {
        if (!vigente()) return;
        const caja = $('rk-amigos-lista');
        if (lista === null) { caja.innerHTML = `<div class="rank-vacio">${esc(T('Sin conexión. El ranking necesita internet.'))}</div>`; return; }
        const nSol = (WWAmigos.solicitudesGuardadas(clave) || []).length;
        $('rk-amigos-punto').classList.toggle('oculto', !nSol);
        if (!lista.length) {
          caja.innerHTML = `<div class="rk-amigos-vacio"><div class="amigos-ilus">${WWIconos.html('amigos')}</div><b>${esc(T('Todavía no tenés amigos acá'))}</b><p>${esc(T('Pasales tu código: los que se suman se ven acá, en el desafío de cada día y en el Gran Ceibo.'))}</p></div>`;
          return;
        }
        $('rk-invitar').querySelector('span').textContent = T('Amigos ({n})', { n: lista.length });
        WWAmigos.ranking(clave, sub, { fecha: this.hoy, lunes }).then((rows) => {
          if (!vigente()) return;
          if (rows === null) { caja.innerHTML = `<div class="rank-vacio">${esc(T('Sin conexión. El ranking necesita internet.'))}</div>`; return; }
          const mio = Ranking.miId(clave);
          // solo los que siguen siendo amigos (la lista es la última palabra) y yo
          const filas = rows.filter((r) => r.usuario === mio || lista.some((a) => a.amigo === r.usuario)).map((r) => sub === 'arbol'
            ? { id: r.usuario, nombre: r.nombre, valor: r.nivel, sub: T('{n} estrellas', { n: r.estrellas || 0 }), unidad: T('NIVEL'), yo: r.usuario === mio }
            : sub === 'torre'
            ? { id: r.usuario, nombre: r.nombre, valor: r.mejor_puntaje, sub: `piso ${r.mejor_piso} · ${r.jefes} ${r.jefes === 1 ? 'jefe' : 'jefes'}`, yo: r.usuario === mio }
            : sub === 'semana' ? { id: r.usuario, nombre: r.nombre, valor: r.puntos, sub: `${r.dias} ${r.dias === 1 ? 'día' : 'días'}`, yo: r.usuario === mio }
              : { id: r.usuario, nombre: r.nombre, valor: r.puntos, sub: `${r.rango} · ${r.palabras} palabras`, yo: r.usuario === mio });
          // hoy: mi partida puede no haber llegado todavía a la base (cola): va la del celular
          const hoyMio = sub === 'hoy' && Estado.perfil.diarios[K(this.hoy)];
          if (hoyMio && !filas.some((f) => f.yo)) filas.push({ id: mio, nombre: Estado.perfil.nombre, valor: hoyMio.puntos, sub: `${hoyMio.rango} · ${hoyMio.encontradas.length} palabras`, yo: true });
          if (sub === 'arbol') this.miArbolEnRanking(filas, mio, true);
          filas.sort((a, b) => b.valor - a.valor || (a.yo ? -1 : b.yo ? 1 : 0));
          const faltan = lista.filter((a) => !filas.some((f) => f.id === a.amigo));
          const sello = this.tienePase() ? '<i class="sello-pase"></i>' : '';
          // rama retos: tocar a un amigo abre su tarjeta con "Retar a Juli"
          const retar = this.retoDisponible();
          let html = filas.map((f, i) => `<div class="rank-fila${f.yo ? ' yo' : ''}${retar && !f.yo ? ' rk-retable' : ''}" data-id="${esc(f.id || '')}"><span class="rank-pos">${['🥇', '🥈', '🥉'][i] || (i + 1)}</span><div class="rank-nombre">${esc(f.nombre)}${f.yo ? sello : ''}<small>${esc(f.sub)}</small></div><div class="rank-valor">${f.valor}<small>${esc(f.unidad || 'PTS')}</small></div></div>`).join('');
          if (faltan.length) html += `<div class="rk-faltan"><small>${esc(T(sub === 'arbol' ? 'Todavía no subieron al Gran Ceibo' : sub === 'torre' ? 'Todavía no subieron la Torre' : sub === 'semana' ? 'Todavía no jugaron esta semana' : 'Todavía no jugaron hoy'))}</small>${faltan.map((a) => `<span data-no-t>${esc(a.nombre)}</span>`).join('')}</div>`;
          if (!filas.length && !faltan.length) html = `<div class="rank-vacio">${esc(T('Nadie jugó todavía.'))}</div>`;
          caja.innerHTML = html;
          caja.querySelectorAll('.rk-retable').forEach((e) => e.addEventListener('click', () => {
            const a = lista.find((x) => x.amigo === e.dataset.id);
            if (a) { Audio.click(); this.tarjetaAmigo(a); }
          }));
        });
      });
    },

    /** El lunes de la semana de esa fecha, con la fecha local (toISOString daba el día anterior en UTC+13). */
    lunesDe(fecha) { const d = new Date(fecha + 'T12:00:00'); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return WW.claveDia(d); },

    /** Resultado del desafío: cómo quedaste entre tus amigos, o la invitación si todavía no tenés. */
    resultadoAmigos(r) {
      const caja = $('res-amigos');
      caja.classList.add('oculto'); caja.innerHTML = '';
      if (r.modo !== 'diario' || !window.WWAmigos || !WWAmigos.activo()) return;
      const clave = this.claveNube();
      WWAmigos.lista(clave).then((lista) => {
        if (this.resultadoActual !== r || lista === null) return;
        if (!lista.length) {
          caja.innerHTML = `${WWIconos.html('amigos')}<div><b>${esc(T('Compará tu puntaje con amigos'))}</b><small>${esc(T('Pasales tu código y se ven en el ranking de cada día'))}</small></div><button class="btn btn-secundario" id="res-invitar">${esc(T('Invitar'))}</button>`;
          caja.classList.remove('oculto');
          $('res-invitar').addEventListener('click', () => { Audio.click(); this.panelAmigos('resultado_caja'); });
          return;
        }
        WWAmigos.ranking(clave, 'hoy', { fecha: this.hoy }).then((rows) => {
          if (this.resultadoActual !== r || !rows) return;
          const mio = Ranking.miId(clave);
          const otros = rows.filter((x) => x.usuario !== mio && lista.some((a) => a.amigo === x.usuario)).map((x) => ({ nombre: x.nombre, puntos: x.puntos }));
          // en un empate vas primero (ganás el lugar, no la diferencia)
          const todos = otros.concat([{ yo: true, puntos: r.puntos }]).sort((a, b) => b.puntos - a.puntos || (a.yo ? -1 : b.yo ? 1 : 0));
          const pos = todos.findIndex((x) => x.yo);
          let titulo, detalle;
          if (!otros.length) { titulo = T('Sos el primero de tus amigos en jugar hoy'); detalle = (lista.length === 1 ? T('Tu amigo todavía no jugó') : T('Tus {n} amigos todavía no jugaron', { n: lista.length })); }
          else {
            titulo = T('Entre tus amigos: {p}.º de {t}', { p: pos + 1, t: todos.length });
            const otro = pos === 0 ? todos[1] : todos[pos - 1];
            detalle = otro.puntos === r.puntos ? T('Empataste con {n}', { n: otro.nombre })
              : pos === 0 ? T('Le ganaste a {n} por {d}', { n: otro.nombre, d: r.puntos - otro.puntos })
                : T('A {d} de pasar a {n}', { n: otro.nombre, d: otro.puntos - r.puntos + 1 });
          }
          caja.innerHTML = `${WWIconos.html('amigos')}<div><b>${esc(titulo)}</b><small>${esc(detalle)}</small></div><button class="btn btn-secundario" id="res-ver-amigos">${esc(T('Ver'))}</button>`;
          caja.classList.remove('oculto');
          $('res-ver-amigos').addEventListener('click', () => { Audio.click(); this.verRankings('hoy', 'amigos'); });
        });
      });
    },

    /** Inicio: "3 amigos ya jugaron hoy", si todavía no jugaste (se pide como mucho cada 3 minutos por cuenta). */
    amigosJugaronHoy(n) {
      if (!window.WWAmigos || !WWAmigos.activo()) return;
      const clave = this.claveNube(), lista = WWAmigos.listaGuardada(clave), id = Ranking.miId(clave);
      if (!lista || !lista.length) return;
      const poner = (k) => { if (k > 0 && $('btn-diario-sub').dataset.amigos === '1') $('btn-diario-sub').textContent = T(k === 1 ? 'Desafío #{n} · 1 amigo ya jugó' : 'Desafío #{n} · {k} amigos ya jugaron', { n, k }); };
      $('btn-diario-sub').dataset.amigos = '1';
      const c = this._amigosHoy;
      if (c && c.id === id && c.fecha === this.hoy && Date.now() - c.t < 3 * 60000) return poner(c.k);
      WWAmigos.ranking(clave, 'hoy', { fecha: this.hoy }).then((rows) => {
        if (!rows || this.claveNube() !== clave) return;
        const k = rows.filter((x) => x.usuario !== id && lista.some((a) => a.amigo === x.usuario)).length;
        this._amigosHoy = { id, fecha: this.hoy, t: Date.now(), k };
        poner(k);
      });
    },

    // ============================================================ rankings / estadísticas / logros / ajustes
    /**
     * Rankings (variante B de lab/rankings.html, elegida por Owen el 12/10/2026): un solo ranking, mundial, con
     * Hoy · Semana · Torre. Arriba el podio y abajo "cerca tuyo" (los 2 de adelante y los 2 de atrás), así nadie
     * queda solo ni perdido en el puesto 300. "Este celular" aparece solo si en el celular juegan 2 magos o más.
     * Sin la nube (compu de desarrollo), se ve lo del celular.
     */
    verRankings(tab, alcance) {
      // v2.63: arriba, Amigos o Mundo (con amigos, abre en Amigos); abajo, Hoy · Semana · Torre
      // el alcance que eligió (tocando Amigos o Mundo) se respeta en la sesión; si no eligió, se calcula cada vez con la
      // lista de amigos de la cuenta de ahora (después de vincular o en un celular nuevo, la lista llega al arrancar)
      const clave = this.claveNube(), hayNube = window.WWAmigos && WWAmigos.activo();
      const guardada = hayNube ? WWAmigos.listaGuardada(clave) : null;
      if (alcance) this.rkElegido = { clave, a: alcance };
      tab = { mundo: 'hoy', diario: 'hoy', magos: 'hoy', torre: 'arbol' }[tab] || tab || 'hoy';
      const elegido = this.rkElegido && this.rkElegido.clave === clave ? this.rkElegido.a : null;
      this.rkAlcance = elegido || ((guardada || []).length ? 'amigos' : 'mundo');
      if (tab === 'local') this.rkAlcance = 'mundo';
      // nunca se pidió la lista con esta cuenta: se pide y, si tiene amigos, se pasa a Amigos
      if (hayNube && !elegido && guardada === null && Ranking.miId(clave)) {
        WWAmigos.lista(clave).then((l) => { if (l && l.length && !(this.rkElegido && this.rkElegido.clave === clave) && this.rkAlcance === 'mundo' && this.claveNube() === clave && $('p-rankings').classList.contains('activa') && this.rankTab !== 'local') this.verRankings(this.rankTab); });
      }
      document.querySelectorAll('#rk-alcance button').forEach((b) => { const on = b.dataset.a === this.rkAlcance; b.classList.toggle('on', on); b.setAttribute('aria-checked', on); });
      const todos = Estado.todos();
      $('tab-local').classList.toggle('oculto', Object.keys(todos).length < 2 || this.rkAlcance === 'amigos');
      document.querySelectorAll('#tabs-ranking .tab').forEach((t) => t.classList.toggle('activa', t.dataset.tab === tab));
      this.rankTab = tab;
      if (this.rkAlcance === 'amigos') return this.verAmigosRank(tab);
      if (tab !== 'local' && Ranking.activo()) return this.verMundo(tab);
      const yo = Estado.perfil.nombre, cont = $('ranking-contenido');
      let filas;
      if (tab === 'arbol') {
        filas = Object.values(todos).map((p) => ({ p, a: WWArbol.de(p, IDIOMA_DATOS) })).filter((x) => x.a && x.a.nivel > 0).map(({ p, a }) => ({ nombre: p.nombre, valor: a.nivel, sub: T('{n} estrellas', { n: WWArbol.totalEstrellas(a) }), unidad: T('NIVEL'), yo: p.nombre === yo }));
      } else if (tab === 'torre') {
        filas = Object.values(todos).map((p) => ({ p, m: this.marcaTorre(p) })).filter((x) => x.m.puntaje > 0).map(({ p, m }) => ({ nombre: p.nombre, valor: m.puntaje, sub: `piso ${m.piso} · ${m.jefes} ${m.jefes === 1 ? 'jefe' : 'jefes'}`, unidad: 'PTS', yo: p.nombre === yo }));
      } else {
        filas = Object.values(todos).filter((p) => p.diarios && p.diarios[K(this.hoy)]).map((p) => ({ nombre: p.nombre, valor: p.diarios[K(this.hoy)].puntos, sub: `${p.diarios[K(this.hoy)].rango} · ${p.diarios[K(this.hoy)].encontradas.length} palabras`, unidad: 'PTS', yo: p.nombre === yo }));
      }
      $('ranking-nota').textContent = tab === 'local' ? 'Los magos de este celular, hoy.' : 'Rankings de este dispositivo.';
      this.pintarRanking(cont, filas, tab === 'torre' || tab === 'arbol' ? 'Todavía no hay registros.' : 'Nadie jugó el desafío de hoy todavía.');
      if (!$('p-rankings').classList.contains('activa')) this.mostrar('p-rankings');
    },

    /** Clave del mago para la nube: no cambia si se renombra. */
    claveNube() { const p = Estado.perfil; return p.creado || p.nombre; },
    /**
     * Mi fila del Gran Ceibo con lo que tiene el celular: la base sube a ritmo humano (y sin señal queda en cola), así que
     * recién migrado de la Torre o jugando sin red el ranking te mostraba más abajo de donde estás. agregar: si no estoy
     * en la lista, me suma (Amigos; en Mundo no, porque no se sabe el puesto).
     */
    miArbolEnRanking(filas, mio, agregar) {
      const a = window.WWArbol && WWArbol.de(Estado.perfil, IDIOMA_DATOS);
      if (!a || !(a.nivel > 0)) return;
      const yo = filas.find((f) => f.yo), sub = T('{n} estrellas', { n: WWArbol.totalEstrellas(a) });
      if (yo) { if (a.nivel > yo.valor) Object.assign(yo, { valor: a.nivel, sub }); }
      else if (agregar) filas.push({ id: mio, nombre: Estado.perfil.nombre, valor: a.nivel, sub, unidad: T('NIVEL'), yo: true });
    },

    verMundo(sub) {
      this.mundoSub = sub;
      const cont = $('ranking-contenido');
      cont.innerHTML = '<div class="rank-vacio">Cargando ranking mundial…</div>';
      $('ranking-nota').textContent = { hoy: 'Desafío de hoy, en todo el mundo.', semana: 'Puntos del desafío sumados desde el lunes.', torre: 'La mejor subida a la Torre Arcana de cada mago.', arbol: T('Hasta qué nivel del Gran Ceibo llegó cada mago.') }[sub];
      if (!$('p-rankings').classList.contains('activa')) this.mostrar('p-rankings');
      const mio = Ranking.miId(this.claveNube());
      const lunes = this.lunesDe(this.hoy);
      // la lista entera (hasta 500): con eso se sabe tu puesto sin tocar la base
      const S = window.WWArbolSocial;
      const pedido = sub === 'hoy' ? Ranking.topDiario(this.hoy, 500) : sub === 'semana' ? Ranking.topSemanal(lunes, 500)
        : sub === 'arbol' ? (S && S.arbol ? Promise.resolve(S.arbol.top(500)).catch(() => null) : Promise.resolve(null)) : Ranking.topTorre(500);
      pedido.then((rows) => {
        if (this.mundoSub !== sub || this.rankTab !== sub || this.rkAlcance !== 'mundo') return;
        if (rows === null) { cont.innerHTML = '<div class="rank-vacio">Sin conexión. El ranking mundial necesita internet.</div>'; return; }
        const filas = rows.map((r) => sub === 'arbol'
          ? { nombre: r.nombre, valor: r.nivel, sub: T('{n} estrellas', { n: r.estrellas || 0 }), unidad: T('NIVEL'), yo: r.usuario === mio }
          : sub === 'torre'
          ? { nombre: r.nombre, valor: r.mejor_puntaje, sub: `piso ${r.mejor_piso} · ${r.jefes} ${r.jefes === 1 ? 'jefe' : 'jefes'}`, unidad: 'PTS', yo: r.usuario === mio }
          : sub === 'semana'
            ? { nombre: r.nombre, valor: r.puntos, sub: `${r.dias} ${r.dias === 1 ? 'día' : 'días'}`, unidad: 'PTS', yo: r.usuario === mio }
            : { nombre: r.nombre, valor: r.puntos, sub: `${r.rango} · ${r.palabras} palabras`, unidad: 'PTS', yo: r.usuario === mio });
        if (sub === 'arbol') this.miArbolEnRanking(filas, mio, false);
        this.pintarPodio(cont, filas, sub);
      });
    },

    /** Podio arriba y "cerca tuyo" abajo. Si no estás en la lista, la sigue desde el 4.º y te dice cómo entrar. */
    pintarPodio(cont, filas, sub) {
      filas.sort((a, b) => b.valor - a.valor);
      if (!filas.length) { cont.innerHTML = `<div class="rank-vacio">${sub === 'arbol' ? esc(T('Nadie subió al Gran Ceibo todavía. ¡Estrenalo!')) : sub === 'torre' ? 'Nadie subió la Torre todavía. ¡Estrenala!' : 'Nadie jugó todavía. ¡Sé el primero!'}</div>`; return; }
      const total = filas.length, yo = filas.findIndex((f) => f.yo);
      const sello = this.tienePase() ? '<i class="sello-pase"></i>' : '';
      const fila = (f, i) => `<div class="rank-fila${f.yo ? ' yo' : ''}"><span class="rank-pos">${i + 1}</span><div class="rank-nombre">${esc(f.nombre)}${f.yo ? sello : ''}<small>${esc(f.sub)}</small></div><div class="rank-valor">${f.valor}<small>${f.unidad}</small></div></div>`;
      let html = '';
      if (total >= 3) {
        const pod = (i, c) => `<div class="rk-pod ${c}${filas[i].yo ? ' yo' : ''}"><i class="rk-medalla">${['🥇', '🥈', '🥉'][i]}</i><b>${esc(filas[i].nombre)}${filas[i].yo ? sello : ''}</b><span>${filas[i].valor}</span><small>${esc(filas[i].sub)}</small></div>`;
        html += `<div class="rk-podio">${pod(1, 'p2')}${pod(0, 'p1')}${pod(2, 'p3')}</div>`;
      }
      const desde = total >= 3 ? 3 : 0;
      let idx = [];
      if (yo < 0 || yo <= 7) for (let i = desde; i < Math.min(total, Math.max(8, yo + 3)); i++) idx.push(i);
      else idx = [yo - 2, yo - 1, yo, yo + 1, yo + 2].filter((i) => i >= desde && i < total);
      if (idx.length && idx[0] > desde) html += '<div class="rk-corte">• • •</div>';
      html += idx.map((i) => fila(filas[i], i)).join('');
      if (yo >= 0) {
        const pct = total > 1 ? Math.round((total - 1 - yo) / (total - 1) * 100) : 100;
        const frase = yo === 0 ? (sub === 'hoy' ? '¡Vas primero hoy!' : sub === 'semana' ? '¡Vas primero esta semana!' : sub === 'arbol' ? T('¡Sos el que más alto llegó!') : '¡Sos el mejor de la Torre!')
          : sub === 'hoy' ? `Le ganaste al ${pct} % de los magos de hoy` : `Puesto ${yo + 1} de ${total} magos`;
        html += `<div class="rk-frase">${frase}</div>`;
      } else {
        html += `<div class="rk-frase">${sub === 'arbol' ? esc(T('Pasá un nivel del Gran Ceibo para entrar al ranking.')) : sub === 'torre' ? 'Subí la Torre para entrar al ranking.' : sub === 'semana' ? 'Jugá el desafío para entrar al ranking de la semana.' : 'Jugá el desafío de hoy para entrar al ranking.'}</div>`;
      }
      cont.innerHTML = html;
    },

    pintarRanking(cont, filas, vacio) {
      filas.sort((a, b) => b.valor - a.valor);
      cont.innerHTML = filas.length ? '' : `<div class="rank-vacio">${vacio}</div>`;
      filas.forEach((f, i) => {
        const d = document.createElement('div');
        d.className = 'rank-fila' + (f.yo ? ' yo' : '');
        d.innerHTML = `<span class="rank-pos">${['🥇', '🥈', '🥉'][i] || (i + 1)}</span><div class="rank-nombre">${esc(f.nombre)}<small>${esc(f.sub)}</small></div><div class="rank-valor">${f.valor}<small>${f.unidad}</small></div>`;
        cont.appendChild(d);
      });
    },

    verEstadisticas() {
      $('stats-contenido').innerHTML = this.htmlEstadisticas();
      this.mostrar('p-stats');
    },
    htmlEstadisticas() {
      const p = Estado.perfil, s = p.stats;
      const diarios = Object.values(p.diarios).sort((a, b) => (a.fecha || '').localeCompare(b.fecha || ''));
      const dist = {};
      for (const r of WW.RANGOS) dist[r.nombre] = 0;
      for (const d of diarios) dist[d.rango] = (dist[d.rango] || 0) + 1;
      const maxDist = Math.max(1, ...Object.values(dist));
      const prom = diarios.length ? Math.round(diarios.reduce((a, d) => a + d.puntos, 0) / diarios.length) : 0;
      const mejor = diarios.slice().sort((a, b) => b.puntos - a.puntos)[0];
      const porLargo = s.porLargo || {};
      const maxLargo = Math.max(1, ...Object.values(porLargo));
      const horas = Math.floor((s.segundos || 0) / 3600), min = Math.floor(((s.segundos || 0) % 3600) / 60);
      const num = (v, t) => `<div class="stats-num"><b>${v}</b><small>${t}</small></div>`;
      let html = `
        <div class="stats-panel"><h3>📅 Desafío diario</h3>
          <div class="stats-grilla">${num(diarios.length, 'jugados')}${num(Estado.rachaVigente(this.hoy), 'racha actual')}${num(p.mejorRacha, 'mejor racha')}${num(prom, 'promedio pts')}${num(mejor ? mejor.puntos : 0, 'mejor puntaje')}${num(mejor ? mejor.rango : '—', 'mejor rango')}</div>
          <h3 style="margin-top:10px">Rangos alcanzados</h3>
          <div class="dist">${WW.RANGOS.map((r) => `<div class="dist-fila"><span class="dist-nombre">${r.icono} ${r.nombre}</span><div class="dist-barra"><div style="width:${(dist[r.nombre] / maxDist) * 100}%"></div></div><span class="dist-n">${dist[r.nombre]}</span></div>`).join('')}</div>
        </div>
        <div class="stats-panel"><h3>🧙 En total</h3>
          <div class="stats-grilla">${num(s.palabras, 'palabras')}${num(s.puntos || 0, 'puntos')}${num(s.partidas, 'partidas')}${num(s.completas, 'bases completas')}${num('x' + s.mejorCombo, 'mejor combo')}${num(horas ? `${horas}h ${min}m` : `${min}m`, 'jugado')}${num(s.misiones || 0, 'misiones')}${num(Object.keys(p.logros).length, 'logros')}${num(s.monedasTotales, 'monedas ganadas')}</div>
          <h3 style="margin-top:10px">Palabras por largo</h3>
          <div class="dist">${Object.keys(porLargo).map(Number).sort((a, b) => a - b).map((L) => `<div class="dist-fila"><span class="dist-nombre">${L} letras</span><div class="dist-barra"><div style="width:${(porLargo[L] / maxLargo) * 100}%"></div></div><span class="dist-n">${porLargo[L]}</span></div>`).join('') || '<small>Todavía nada. ¡A jugar!</small>'}</div>
          ${(s.mejoresPalabras || []).length ? `<h3 style="margin-top:10px">Mejores palabras</h3><div class="stats-palabras">${s.mejoresPalabras.map((x) => `<span class="chip-palabra ${x.p.length >= 6 ? 'larga' : ''}">${esc(this.ver(x.p))} · ${x.n}</span>`).join('')}</div>` : ''}
        </div>
        <div class="stats-panel"><h3>${WWIconos.html('arbol')} ${esc(T('El Gran Ceibo'))}</h3>
          <div class="stats-grilla">${num(this.arbol().nivel, T('niveles pasados'))}${num(WWArbol.totalEstrellas(this.arbol()), T('estrellas'))}${num(Math.floor(this.arbol().nivel / 30), T('jefes vencidos'))}${num(WWArbol.ubicar(this.arbol().nivel + 1).numEstacion, T('estación'))}</div>
        </div>${this.panelRitmo(num)}`;
      if (diarios.length) {
        html += `<div class="stats-panel"><h3>📜 Últimos desafíos</h3><div class="hist">${diarios.slice(-14).reverse().map((d) => `<div class="hist-fila"><span class="hist-fecha">${(d.fecha || '').slice(5).replace('-', '/')}</span><span class="hist-palabra">${d.palabra.toUpperCase()}</span><span class="hist-rango">${(WW.RANGOS.find((r) => r.nombre === d.rango) || {}).icono || ''} ${d.rango}</span><span class="hist-pts">${d.puntos} pts</span></div>`).join('')}</div></div>`;
      }
      return html;
    },

    verLogros() {
      $('logros-grilla').innerHTML = this.htmlLogros();
      $('logros-resumen').textContent = this.resumenLogros();
      this.mostrar('p-logros');
    },
    resumenLogros() { return `${Object.keys(Estado.perfil.logros).length} de ${Logros.LOGROS.length} logros. Cada uno da 5 monedas.`; },
    htmlLogros() {
      const p = Estado.perfil;
      return Logros.LOGROS.map((l) => { const ok = !!p.logros[l.id]; return `<div class="logro${ok ? '' : ' bloqueado'}"><span>${iconoLogro(l, !ok)}</span><b>${l.nombre}</b><small>${l.desc}</small></div>`; }).join('');
    },

    // ============================================================ cuenta (game/js/cuenta.js, docs/LOGIN.md)
    // Opcional: sin cuenta se juega igual. Con cuenta (Google o código por mail) el progreso queda guardado y se
    // sincroniza entre dispositivos; el ranking y las compras pasan a ser de la cuenta.
    cuenta() {
      if (!window.WWCuenta) return;
      const ocupado = () => !!(this.partida && !this.partida.terminada);
      Estado.alGuardar = () => {
        if (!Estado.perfil) return;
        const clave = this.claveNube();
        WWCuenta.programar(clave, () => Estado.perfil, ocupado, (nuevo) => this.aplicarNube(clave, nuevo));
      };
      document.addEventListener('visibilitychange', () => {
        if (!Estado.perfil) return;
        if (document.hidden) WWCuenta.vaciar(this.claveNube(), Estado.perfil);
        else if (!ocupado()) this.sincronizarCuenta();
      });
      this._vuelta = WWCuenta.alVolver();   // vuelve de la pantalla de Google: se termina cuando el título esté listo
      WWCuenta.alEstado((clave, estado, subio) => { if (Estado.perfil && clave === this.claveNube()) this.pintarNube(estado, subio); });
    },

    /**
     * Marca de cuenta (lab/cuenta.html, opción C elegida por Owen el 14/10): una nube al final del chip de arriba.
     * Menta guardado, gris sin señal, coral si hay que volver a entrar. Cuando sube algo, el subtítulo dice
     * "☁ Guardado" un ratito y vuelve al título de nivel; sin señal o con la sesión vencida, el subtítulo lo avisa.
     */
    pintarNube(estado, subio) {
      const hud = $('hud-yo'); if (!hud || !Estado.perfil) return;
      const c = this.tieneCuenta() && WWCuenta.de(this.claveNube());
      if (estado) this._nube = estado;
      if (c && c.perdida) this._nube = 'vencida';
      let n = hud.querySelector('.hud-nube');
      if (!c) { if (n) n.remove(); hud.classList.remove('nube-guardando', 'nube-pendiente', 'nube-vencida'); return; }
      if (!n) { n = document.createElement('span'); n.className = 'hud-nube'; n.innerHTML = '<svg viewBox="0 0 18 12" aria-hidden="true"><path d="M5 11h9a3.4 3.4 0 0 0 .6-6.7A4.6 4.6 0 0 0 5.8 3.2 3.9 3.9 0 0 0 5 11z"/></svg>'; hud.appendChild(n); }
      const e = this._nube || 'guardado';
      for (const k of ['guardando', 'pendiente', 'vencida']) hud.classList.toggle('nube-' + k, e === k);
      const t = $('hud-titulo'), titulo = WW.tituloNivel(Estado.perfil.nivel);
      clearTimeout(this._tNube);
      if (e === 'pendiente') t.innerHTML = '<span class="hud-estado pendiente">☁ Sin señal</span>';
      else if (e === 'vencida') t.innerHTML = '<span class="hud-estado vencida">! Volvé a entrar</span>';
      else if (e === 'guardado' && subio) {
        t.innerHTML = '<span class="hud-estado">☁ Guardado</span>';
        this._tNube = setTimeout(() => { $('hud-titulo').textContent = WW.tituloNivel(Estado.perfil.nivel); }, 2200);
      } else if (e !== 'guardando') t.textContent = titulo;
    },
    tieneCuenta() { return !!(window.WWCuenta && Estado.perfil && WWCuenta.de(this.claveNube())); },

    /**
     * "Entrar con mi cuenta" en el título: solo en un dispositivo sin mago (la compu nueva, otro celu, después de salir
     * de la cuenta) y si las cuentas andan. Con mago, guardarlo o volver a entrar se hace desde su tarjeta.
     */
    pintarCuentaTitulo() {
      const b = $('btn-cuenta-entrar'); if (!b) return;
      b.classList.toggle('oculto', !(window.WWCuenta && WWCuenta.activo() && !Object.keys(Estado.todos()).length));
    },
    /** Al abrir el título: si volvió de Google, termina de entrar. */
    cuentaAlAbrir() {
      const v = this._vuelta; this._vuelta = null;
      if (!v) return;
      if (v.canje) { v.canje.then((r) => { this._vuelta = r; this.cuentaAlAbrir(); }); return; }   // PKCE: primero se canjea el ?code=
      const p = v.clave && Object.values(Estado.todos()).find((x) => x.creado === v.clave);
      if (v.error && p && v.modo === 'vincular') {
        // Google a veces vuelve dos veces: la primera vincula y la segunda trae el error. Se pregunta antes de avisar.
        Estado.cargar(p.nombre);
        WWCuenta.revisarVinculo(v.clave).then((ok) => {
          if (ok) return this.cuentaLista(ok.sesion, v.clave, null, true);
          this._vuelta = Object.assign({}, v, { modo: 'revisado' }); this.cuentaAlAbrir();
        });
        return;
      }
      if (v.error) {
        // ese Google ya tiene su propia cuenta (la armó en otro dispositivo): se puede entrar a esa
        if (v.yaExiste && p) {
          Estado.cargar(p.nombre);
          this.modal(`<h3>ESE GOOGLE YA TIENE CUENTA</h3><div class="modal-silabo"></div><p>Esa cuenta de Google ya tiene un mago guardado.</p><p>Podés entrar a esa cuenta: te muestro los dos magos y elegís. No se borra ninguno.</p>`, [
            { texto: 'Ahora no', clase: 'btn-secundario' },
            { texto: 'Entrar a esa cuenta', clase: 'btn-primario', accion: () => (this.enApp ? this.googleEnApp() : WWCuenta.google(v.clave, true)) },
          ]);
        } else this.toast('No se pudo entrar con Google. Probá de nuevo.');
        // para entender qué pasó (llega a la base: node tools/reportes.js)
        if (window.WWReportes) WWReportes.error('Cuenta: ' + String(v.error).slice(0, 200), { codigo: v.codigo, modo: v.modo, yaExiste: v.yaExiste });
        return;
      }
      if (p) Estado.cargar(p.nombre); else Estado.salir();
      this.cuentaLista(v.sesion, p ? v.clave : null, v.secreto, v.vinculo);
    },

    /** Trae lo de la nube y lo junta con lo de acá (al entrar, al volver a la app). También las compras de la cuenta. */
    async sincronizarCuenta() {
      if (!this.tieneCuenta()) return;
      const clave = this.claveNube();
      await WWCuenta.sincronizar(clave, Estado.perfil, { aplicar: (nuevo) => this.aplicarNube(clave, nuevo) });
      if (!Estado.perfil || this.claveNube() !== clave) return;
      // juntar con la nube puede abrir la novedad del Gran Ceibo (un jugador viejo en otro celular): si está en el menú, ya
      if (this.pantalla === 'p-menu' && $('modal').classList.contains('oculto') && !(this.partida && !this.partida.terminada)) this.novedadesCeibo();
      const lista = await WWCuenta.compras(clave);
      if (window.WWCompras && WWCompras.desdeCuenta(lista)) this.repintarPase();
      // en la web nadie le pregunta a Play: el aviso de que vence o terminó sale de lo que dice la cuenta (no en plena partida)
      if (Array.isArray(lista) && window.WWCompras) WWCompras.disponible().then((play) => {
        if (!play && !(this.partida && !this.partida.terminada)) this.revisarPase();
      }).catch(() => {});
    },
    /** Lo junto con la nube se aplica solo si sigue el mismo mago y no hay partida en curso (si no, se junta la próxima vez). */
    aplicarNube(clave, nuevo) {
      if (!Estado.perfil || this.claveNube() !== clave || (this.partida && !this.partida.terminada)) return false;
      this.aplicarPerfil(nuevo);
      return true;
    },
    /** El perfil que vino de la nube pasa a ser el de acá, sin cambiar de pantalla. */
    aplicarPerfil(nuevo) {
      const p = Estado.perfil, nombre = p.nombre;
      for (const k of Object.keys(p)) delete p[k];
      // el nombre es la clave del mago en este dispositivo: si cambió en otro, se renombra acá (v2.41.2; antes no viajaba)
      Object.assign(p, nuevo, { nombre });
      const otro = String(nuevo.nombre || '').trim().slice(0, 16);
      if (otro && otro !== nombre) Estado.renombrar(otro);
      Estado.guardar();
      if (this.pantalla === 'p-titulo') this.renderPerfiles();
      for (const k of ['titulo', 'menu', 'juego', 'resultado', 'mapa']) { this.magos[k].setPaleta(Estado.perfil.sombrero); this.magos[k].setNivel(Estado.perfil.nivel); }
      if (this.pantalla === 'p-menu') this.pintarPerfil();
      if (this.pantalla === 'p-ajustes') this.verAjustes();
    },

    /** Silabo ofrece guardar el progreso: con el Pase, o después de unas partidas; como mucho 3 veces, una por semana. */
    momentoCuenta() {
      const p = Estado.perfil;
      if (!p || !window.WWCuenta || !WWCuenta.activo() || this.tieneCuenta()) return;
      const v = p.vistos && p.vistos.cuenta || { veces: 0, dia: null };
      const dias = v.dia ? (new Date(this.hoy) - new Date(v.dia)) / 864e5 : 99;
      const pase = this.tienePase();
      const safari = this.esIOS && !this.instalada && !this.enApp;   // Safari borra lo guardado si no abrís el sitio en 7 días
      if (safari ? (v.veces >= 6 || dias < 3 || p.stats.partidas < 2) : (v.veces >= 3 || dias < 7 || (!pase && p.stats.partidas < 6)) || (p.ventas && p.ventas.dia === this.hoy)) return;
      setTimeout(() => {
        if (this.pantalla !== 'p-menu' || !$('modal').classList.contains('oculto') || this.tieneCuenta()) return;
        p.vistos = Object.assign({}, p.vistos, { cuenta: { veces: v.veces + 1, dia: this.hoy } }); Estado.guardar();
        const racha = Estado.rachaVigente(this.hoy);
        this.modal(`<h3>¿TE GUARDO EL PROGRESO?</h3><div class="modal-silabo" data-pose="happy"></div>
          <p>${pase ? 'Tenés el Pase de Mago.' : `Ya vas por el nivel ${p.nivel}${racha >= 2 ? ` con ${racha} días de racha` : ''}.`}</p>
          <p>${safari ? T('En iPhone, Safari borra lo guardado si no abrís el juego en 7 días. Con una cuenta (o instalándolo en el inicio) no se pierde.') : 'Con una cuenta no lo perdés si cambiás de celular, y seguís jugando en la compu.'}</p>`, [
          safari && !this.instalada ? { texto: T('Instalarlo'), clase: 'btn-secundario', accion: () => this.instalar() } : { texto: 'Ahora no', clase: 'btn-secundario' },
          { texto: 'Guardar mi progreso', clase: 'btn-primario', accion: () => this.entrarCuenta(this.claveNube()) },
        ], safari ? { cerrar: true } : undefined);
      }, 1500);
    },

    /** Pantalla para entrar: Google o código por mail. clave = el mago de acá que se guarda (null: traer uno de la cuenta). */
    entrarCuenta(clave) {
      Audio.click();
      if (!window.WWCuenta || !WWCuenta.activo()) { this.toast('Las cuentas necesitan conexión a internet.'); return; }
      const guardar = !!clave;
      this.modal(`<h3>${guardar ? 'GUARDÁ TU PROGRESO' : 'ENTRÁ CON TU CUENTA'}</h3><div class="modal-silabo"></div>
        <p>${guardar ? 'Así no lo perdés y seguís en la compu o en otro celular.' : 'Traigo tu mago con todo lo que hiciste.'}</p>
        <div class="cuenta-entrar">
          ${WWCuenta.metodo('google') ? '' : '<!--'}<button class="btn btn-google" id="cu-google"><svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg><span>Seguir con Google</span></button>${WWCuenta.metodo('google') ? '' : '-->'}
          ${WWCuenta.metodo('google') && WWCuenta.metodo('mail') ? '<div class="cuenta-o"><span>o con tu mail</span></div>' : ''}
          ${WWCuenta.metodo('mail') ? '' : '<!--'}<input class="modal-input" id="cu-mail" type="email" inputmode="email" autocomplete="email" placeholder="tu@mail.com" maxlength="120">
          <button class="btn btn-primario" id="cu-mandar">Mandame un código</button>${WWCuenta.metodo('mail') ? '' : '-->'}
          <p class="cuenta-nota">Tu mail solo sirve para reconocer tu cuenta. Nada de publicidad.</p>
        </div>`, [], { cerrar: true });
      if ($('cu-google')) $('cu-google').addEventListener('click', () => { Audio.click(); if (this.enApp) return this.googleEnApp(); $('cu-google').disabled = true; WWCuenta.google(clave); });
      const mandar = async () => {
        const mail = $('cu-mail').value, b = $('cu-mandar');
        b.disabled = true; b.textContent = 'Mandando…';
        const r = await WWCuenta.pedirCodigo(mail, clave);
        if (r === 'ok') return this.pedirCodigoCuenta(clave, mail.trim().toLowerCase());
        b.disabled = false; b.textContent = 'Mandame un código';
        this.toast(r === 'mail' ? 'Revisá el mail: parece que está mal escrito.' : r === 'espera' ? 'Para pedir otro código esperá un minuto.' : 'No se pudo mandar el código. Probá de nuevo.');
      };
      if (!$('cu-mandar')) return;
      $('cu-mandar').addEventListener('click', () => { Audio.click(); mandar(); });
      $('cu-mail').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); mandar(); } });
    },
    pedirCodigoCuenta(clave, mail) {
      this.modal(`<h3>REVISÁ TU MAIL</h3><div class="modal-silabo" data-pose="happy"></div>
        <p>Te mandé un código (o un link para tocar) a</p><p class="cuenta-mail">${esc(mail)}</p>
        <input class="modal-input cuenta-codigo" id="cu-codigo" type="text" inputmode="numeric" autocomplete="one-time-code" maxlength="10" placeholder="······">
        <button class="btn btn-primario" id="cu-verificar">Entrar</button>
        <p class="cuenta-nota">¿No llegó? Mirá en spam o <a href="#" id="cu-otra">pedí otro</a>.</p>`, [], { cerrar: true });
      setTimeout(() => { const i = $('cu-codigo'); if (i) i.focus(); }, 150);
      // un código se usa una sola vez: si ya se está mandando (el envío solo al pegar + el botón), no se manda de nuevo
      let verificando = false, tCod = null;
      const verificar = async () => {
        clearTimeout(tCod);
        if (verificando) return;
        const b = $('cu-verificar'), cod = $('cu-codigo').value;
        if (cod.replace(/\D/g, '').length < 6) return this.toast('El código tiene 6 números.');
        verificando = true; b.disabled = true; b.textContent = 'Entrando…';
        const r = await WWCuenta.verificar(mail, cod);
        if (r.sesion) { $('modal').classList.add('oculto'); return this.cuentaLista(r.sesion, clave, r.secreto, r.vinculo); }
        verificando = false; b.disabled = false; b.textContent = 'Entrar';
        this.toast(r.error === 'codigo' ? 'Ese código no anda o ya venció. Fijate o pedí otro.' : 'No se pudo entrar. Probá de nuevo.');
      };
      $('cu-verificar').addEventListener('click', () => { Audio.click(); verificar(); });
      // entra solo cuando dejó de escribir (por si el código viniera más largo que 6)
      $('cu-codigo').addEventListener('input', (e) => { clearTimeout(tCod); if (e.target.value.replace(/\D/g, '').length >= 6) tCod = setTimeout(verificar, 700); });
      $('cu-otra').addEventListener('click', (e) => { e.preventDefault(); this.entrarCuenta(clave); setTimeout(() => { const i = $('cu-mail'); if (i) i.value = mail; }, 50); });
    },

    /**
     * Ya entró (con Google o con el código): se reclama lo del mago anónimo y se decide qué mago queda.
     *  · el mago de acá y la cuenta vacía → la cuenta guarda este mago
     *  · la cuenta ya tiene un mago → si es el mismo, se juntan; si es otro, elige con cuál seguir
     *  · sin mago de acá (entró desde el título) → se trae el de la cuenta, o se crea uno nuevo si está vacía
     */
    async cuentaLista(sesion, clave, secreto, vinculo) {
      this.toast('☁️ Entrando…');
      let r;
      try { r = await WWCuenta.completar(sesion, secreto); } catch (e) { this.toast('No se pudo entrar. Probá de nuevo.'); return; }
      const { cuenta, nube } = r;
      const local = clave && Estado.perfil && this.claveNube() === clave ? Estado.perfil : null;
      const listo = (nombre, msj) => {
        this.toast(msj);
        if (this.pantalla === 'p-titulo' || !Estado.perfil || Estado.perfil.nombre !== nombre) { this.renderPerfiles(); this.entrar(nombre); }
        else if (this.pantalla === 'p-ajustes') this.verAjustes();
        this.sincronizarCuenta();
      };
      // un solo mago por dispositivo (v2.40): si se trae el de la cuenta, el de acá sale (con su copia de 30 días)
      const canjear = () => WWCuenta.canjear(sesion, secreto);
      const traer = (soltarLocal) => {
        canjear();
        if (soltarLocal && local) { Ranking.olvidar(clave); if (local.creado !== nube.datos.creado) Estado.apartar(local.nombre); }
        // si ese mismo mago ya está en este dispositivo (volvió a entrar desde el título), se junta: lo jugado acá no se pierde
        const todos = Estado.todos(), mismo = Object.values(todos).find((m) => m && m.creado && m.creado === nube.datos.creado);
        const datos = mismo ? Object.assign(Estado.fusionar(WWCuenta.baseDe(mismo.creado), mismo, nube.datos), { creado: mismo.creado }) : nube.datos;
        const p = Estado.instalar(datos);
        WWCuenta.vincular(p.creado, sesion, cuenta);
        WWCuenta.adoptar(p.creado, nube);
        listo(p.nombre, `☁️ ¡Hola de nuevo, ${esc(p.nombre)}!`);
      };
      const guardarLocal = async (rev) => {
        await canjear();
        WWCuenta.vincular(clave, sesion, cuenta);
        try { await WWCuenta.empezar(clave, local, rev); } catch (e) { /* se reintenta en la próxima sincronización */ }
        listo(local.nombre, '☁️ Listo: tu progreso queda guardado en tu cuenta.');
      };
      if (local) {
        // vinculado: es la MISMA cuenta que el mago ya usaba (mismo id), así que la nube está vacía o es suya
        if (vinculo || !nube) return guardarLocal(nube ? nube.rev : 0);
        if (nube.datos.creado === local.creado) { canjear(); WWCuenta.vincular(clave, sesion, cuenta); return listo(local.nombre, '☁️ Volviste a entrar.'); }
        const n = nube.datos;
        this.modal(`<h3>TU CUENTA YA TIENE UN MAGO</h3><div class="modal-silabo"></div>
          <p>En la cuenta está <b>${esc(n.nombre)}</b> (nivel ${Number(n.nivel) || 1}). Acá tenés a <b>${esc(local.nombre)}</b> (nivel ${local.nivel}).</p>
          <p>¿Con cuál seguís? Si traés el de la cuenta, el de acá sale de este dispositivo. Si guardás el de acá, la cuenta guarda una copia del otro.</p>`, [
          { texto: `Traer a ${n.nombre}`, clase: 'btn-primario', accion: () => traer(true) },
          { texto: `Guardar a ${local.nombre}`, clase: 'btn-secundario', accion: () => guardarLocal(nube.rev) },
          { texto: 'Cancelar', clase: 'btn-secundario', atras: true, accion: () => this.cerrarSesionSuelta(sesion) },
        ]);
        return;
      }
      if (nube) return traer(false);
      // la cuenta está vacía y acá no hay mago: lo más probable es que el mago esté en otro dispositivo sin guardar
      this.modal(`<h3>TU CUENTA ESTÁ VACÍA</h3><div class="modal-silabo"></div><p>Todavía no guardaste ningún mago en esta cuenta.</p>
        <p>Si ya jugás en otro dispositivo (el celu, por ejemplo), entrá ahí primero: <b>Ajustes → Guardar mi progreso</b>. Después volvé acá y tocá "Entrar con mi cuenta".</p>`, [
        { texto: 'Entendido', clase: 'btn-primario', accion: () => this.cerrarSesionSuelta(sesion) },
        { texto: 'Empezar uno nuevo', clase: 'btn-secundario', accion: () => { canjear(); this.crearEnCuenta(sesion, cuenta, listo); } },
      ]);
    },
    /** Se entró a una cuenta pero no se usa: se cierra esa sesión (no queda guardada en ningún mago). */
    cerrarSesionSuelta(sesion) { try { fetch(`${Ranking.CONFIG.url}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: Ranking.CONFIG.key, Authorization: 'Bearer ' + sesion.token } }); } catch (e) { /* nada */ } },
    crearEnCuenta(sesion, cuenta, listo) {
      this.modal(`<h3>¿CÓMO SE LLAMA TU MAGO?</h3><div class="modal-silabo"></div><p>Armemos tu mago nuevo.</p>
        <input class="modal-input" id="cu-nombre" type="text" maxlength="16" placeholder="Tu nombre">`, [
        { texto: 'Crear', clase: 'btn-primario', accion: async () => {
          const nom = ($('cu-nombre') && $('cu-nombre').value.trim()) || 'Mago';
          const p = Estado.crear(Estado.todos()[nom] ? nom.slice(0, 13) + ' 2' : nom);
          if (!p) return;
          WWCuenta.vincular(p.creado, sesion, cuenta);
          try { await WWCuenta.empezar(p.creado, p, 0); } catch (e) { /* se reintenta */ }
          listo(p.nombre, '☁️ ¡Listo! Tu mago queda guardado en tu cuenta.');
        } },
      ]);
    },

    /** Ajustes → Tu cuenta. */
    pintarCuenta() {
      const caja = $('aj-cuenta'); if (!caja) return;
      const ok = window.WWCuenta && WWCuenta.activo();
      caja.classList.toggle('oculto', !ok);
      $('aj-borrar').textContent = 'Borrar este mago';
      if (!ok) return;
      const c = WWCuenta.de(this.claveNube());
      if (!c) {
        caja.innerHTML = `<div class="cuenta-caja"><b>☁️ Guardá tu progreso</b><small>Entrá con Google o con tu mail para no perderlo y jugar en otros dispositivos.</small>
          <button class="btn btn-primario" id="aj-cuenta-entrar">Guardar mi progreso</button></div>`;
        $('aj-cuenta-entrar').addEventListener('click', () => this.entrarCuenta(this.claveNube()));
        return;
      }
      $('aj-borrar').textContent = 'Borrar mi cuenta';
      caja.innerHTML = `<div class="cuenta-caja con-cuenta"><b>☁️ Tu cuenta</b>
        <small class="cuenta-quien">${c.proveedor === 'google' ? 'Google' : 'Mail'} · <span data-no-t>${esc(c.email)}</span></small>
        ${c.perdida ? '<small class="cuenta-aviso">Tu sesión venció: volvé a entrar para seguir guardando.</small><button class="btn btn-primario" id="aj-cuenta-volver">Volver a entrar</button>' : '<small>Tu progreso se guarda solo.</small>'}
        <button class="btn btn-secundario" id="aj-cuenta-salir">Salir de la cuenta</button></div>`;
      if ($('aj-cuenta-volver')) $('aj-cuenta-volver').addEventListener('click', () => this.entrarCuenta(this.claveNube()));
      $('aj-cuenta-salir').addEventListener('click', () => this.salirCuenta());
    },

    salirCuenta() {
      Audio.click();
      const p = Estado.perfil, clave = this.claveNube();
      this.modal(`<h3>¿SALIR DE LA CUENTA?</h3><p><b>${esc(p.nombre)}</b> se va de este dispositivo. Queda guardado en tu cuenta: lo recuperás entrando de nuevo.</p>`, [
        { texto: 'Cancelar', clase: 'btn-secundario' },
        { texto: 'Sí, salir', clase: 'btn-peligro', accion: async () => {
          this.toast('☁️ Guardando…');
          const r = await WWCuenta.sincronizar(clave, Estado.perfil);
          if (!r) { this.toast('Sin conexión: si salís ahora se pierde lo último. Probá en un rato.'); return; }
          await WWCuenta.salir(clave);
          if (window.WWCompras) WWCompras.olvidarCuenta();
          Estado.borrar(p.nombre); this.renderPerfiles(); this.mostrar('p-titulo');
          this.toast('Saliste de la cuenta. Tu mago te espera ahí.');
        } },
      ]);
    },

    borrarCuenta() {
      const p = Estado.perfil, clave = this.claveNube();
      this.modal(`<h3>¿BORRAR TU CUENTA?</h3><p>Se borra <b>${esc(p.nombre)}</b> con todo su progreso, en este y en todos tus dispositivos, y sus resultados en el ranking. No se puede deshacer.</p>
        <p class="cuenta-nota">Si tenés el Pase de Mago, la suscripción se cancela aparte, desde Google Play.</p>`, [
        { texto: 'Cancelar', clase: 'btn-secundario' },
        { texto: 'Borrar todo', clase: 'btn-peligro', accion: async () => {
          if (!(await WWCuenta.borrar(clave))) { this.toast('Sin conexión: no se pudo borrar. Probá de nuevo.'); return; }
          if (window.WWCompras) WWCompras.olvidarCuenta();
          Estado.borrar(p.nombre); this.renderPerfiles(); this.mostrar('p-titulo');
          this.toast('Tu cuenta se borró.');
        } },
      ]);
    },

    verAjustes() {
      const p = Estado.perfil;
      this.pintarCuenta();
      if (window.WWRecordatorio) {
        $('aj-recordatorio-fila').classList.toggle('oculto', !WWRecordatorio.disponible());
        const e = WWRecordatorio.estado(); $('aj-recordatorio').value = e.on ? String(e.hora) : '';
      }
      $('aj-sonido').checked = p.ajustes.sonido;
      $('aj-musica').checked = p.ajustes.musica;
      $('aj-vibracion').checked = p.ajustes.vibracion;
      $('aj-letra').value = String(Letra.factor());
      $('aj-grilla').checked = p.ajustes.grilla !== false;
      $('aj-info').textContent = `${p.nombre} · ${p.stats.palabras} palabras encontradas · ${p.stats.partidas} partidas · desde ${p.creado.slice(0, 10)} · v${CONFIG.version}`;
      this.mostrar('p-ajustes');
    },

    /**
     * Cuánto cuesta cambiar el nombre (decisión de Owen, 16/12): salir del nombre automático ("Mago Tero 32") es gratis y no
     * cuenta; después hay un solo cambio gratis en toda la vida y cada uno de los siguientes cuesta CONFIG.precioNombre
     * monedas. El contador (perfil.nombreCambios) viaja con la cuenta y Estado.fusionar se queda con el mayor.
     */
    costoNombre() {
      const p = Estado.perfil;
      if (p.nombreAuto || /^(Mago|Wizard) [^\s\d]+ \d{2}$/.test(p.nombre)) return { auto: true, precio: 0 };
      return { auto: false, precio: (p.nombreCambios || 0) >= 1 ? CONFIG.precioNombre : 0 };
    },
    cambiarNombre() {
      Audio.click();
      const p = Estado.perfil, c = this.costoNombre(), alcanza = p.monedas >= c.precio;
      const moneda = WWIconos.html('moneda');
      const costo = c.auto ? `<p class="nombre-costo gratis">${esc(T('Elegir tu nombre es gratis.'))}</p>`
        : !c.precio ? `<p class="nombre-costo gratis" data-no-t>${esc(T('Este cambio es gratis.'))} <small>${esc(T('Después, cada cambio cuesta {n} monedas.', { n: CONFIG.precioNombre }))}</small></p>`
          : `<p class="nombre-costo" data-no-t><span>${esc(T('Cuesta {n} monedas', { n: c.precio }))}</span> ${moneda} · <span>${esc(T('tenés {n}', { n: p.monedas }))}</span></p>`
            + (alcanza ? '' : `<p class="nombre-falta" data-no-t>${esc(T('Te faltan {n} monedas: se juntan jugando.', { n: c.precio - p.monedas }))}</p>`);
      this.modal(`<h3>${esc(T('CAMBIAR NOMBRE'))}</h3><p>${esc(T('Así te ven en el ranking y tus amigos.'))}</p><input class="modal-input" id="modal-nombre" type="text" maxlength="16" value="${esc(p.nombre)}" autocomplete="off" autocapitalize="words" spellcheck="false">${costo}`, [
        { texto: 'Cancelar', clase: 'btn-secundario' },
        { texto: c.precio ? T('Cambiar por {n}', { n: c.precio }) : 'Guardar', clase: 'btn-primario', id: 'modal-nombre-ok', cerrar: false, accion: () => {
          const v = ($('modal-nombre') ? $('modal-nombre').value : '').trim().slice(0, 16).trim();
          const cerrar = () => $('modal').classList.add('oculto');
          if (!v || v === p.nombre) return cerrar();
          // lo que la base no acepta (nombre_ok) no se cobra ni gasta el cambio gratis; el cartel queda para corregirlo
          if (Ranking.nombreOk && !Ranking.nombreOk(v)) return this.toast(esc(T('Ese nombre no sirve')));
          if (!c.precio) { cerrar(); return this.guardarNombre(v, c); }
          if (Estado.perfil.monedas < c.precio) return;
          this.modal(`<h3>${esc(T('¿CAMBIAR TU NOMBRE?'))}</h3><p data-no-t>${T('Vas a ser {n}.', { n: `<b>${esc(v)}</b>` })}</p>
            <p class="nombre-costo" data-no-t><span>${esc(T('Cuesta {n} monedas', { n: c.precio }))}</span> ${moneda} · <span>${esc(T('tenés {n}', { n: Estado.perfil.monedas }))}</span></p>`, [
            { texto: 'Cancelar', clase: 'btn-secundario' },
            { texto: T('Cambiar por {n}', { n: c.precio }), clase: 'btn-primario', accion: () => this.guardarNombre(v, c) },
          ]);
        } },
      ]);
      if (!alcanza) $('modal-nombre-ok').disabled = true;
      setTimeout(() => { const i = $('modal-nombre'); if (i) { i.focus(); i.select(); } }, 100);
    },
    /** Renombra, cobra si toca y avisa a la nube (ranking, amigos y la etiqueta Nombre#número). */
    guardarNombre(v, c) {
      const p = Estado.perfil;
      if (c.precio && p.monedas < c.precio) return;
      if (!Estado.renombrar(v)) return this.toast(esc(T('Ese nombre no sirve')));
      if (p.nombreAuto) this.metrica('nombre_propio');
      if (!c.auto) p.nombreCambios = (p.nombreCambios || 0) + 1;
      if (c.precio) { Estado.sumarMonedas(-c.precio); Audio.moneda(); }
      p.nombreAuto = false; Estado.guardar();
      // el nombre del ranking y el que ven los amigos se cambia ya, no recién en la próxima partida (13/12/2026)
      const clave = this.claveNube();
      // la base deja 1 cambio por semana (fuera del nombre automático): si no entra, queda pendiente y sube solo más adelante
      if (Ranking.activo()) Ranking.sesion(clave).then((s) => s && Ranking.asegurarNombre(clave, s, p.nombre)).then((e) => {
        if (e === 'espera') setTimeout(() => this.toast(esc(T('El ranking y tus amigos te van a ver con el nombre nuevo en unos días: se cambia una vez por semana.'))), 1800);
        this.refrescarEtiqueta();
      }).catch(() => {});
      else this.refrescarEtiqueta();
      this.toast(T('✏️ Ahora sos {n}', { n: esc(p.nombre) }));
      this.pintarPerfil();
      if (this.pantalla === 'p-ajustes') this.verAjustes();
    },

    exportar() {
      Audio.click();
      const json = Estado.exportar();
      if (window.WW_ARTIFACT) { this.copiar(json); return; }
      try {
        const blob = new Blob([json], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `wordwizard-progreso-${this.hoy}.json`;
        document.body.appendChild(a); a.click(); a.remove();
        this.toast('💾 Progreso exportado');
      } catch (e) { this.copiar(json); }
    },

    /** "Tu ritmo": días desde que empezó, días jugados, minutos por día y la curva de nivel (para medir el progreso). */
    panelRitmo(num) {
      const p = Estado.perfil, reg = p.registro || {}, dias = Object.keys(reg).sort();
      if (!dias.length) return '';
      const desde = Math.max(1, Math.round((new Date(this.hoy) - new Date(p.creado.slice(0, 10))) / 86400000) + 1);
      const min = Math.round(dias.reduce((a, k) => a + reg[k].seg, 0) / dias.length / 60);
      const ult = dias.slice(-10);
      const maxSeg = Math.max(...ult.map((k) => reg[k].seg), 60);
      const barras = ult.map((k) => `<div class="ritmo-dia" title="${k}"><i style="height:${Math.max(6, reg[k].seg / maxSeg * 100)}%"></i><b>${reg[k].nivel || ''}</b><small>${k.slice(8)}</small></div>`).join('');
      return `<div class="stats-panel"><h3>⏱️ Tu ritmo</h3>
          <div class="stats-grilla">${num(desde, 'días desde que empezaste')}${num(dias.length, 'días jugados')}${num(min + ' min', 'por día jugado')}</div>
          <div class="ritmo">${barras}</div><small class="ritmo-nota">Minutos de cada día y el nivel con que lo terminaste.</small>
        </div>`;
    },

    // ============================================================ tutorial
    /** Cómo jugar: carrusel que se desliza con el dedo (o con las flechas). alTerminar: al tocar "¡A jugar!". */
    tutorial(alTerminar) {
      const I = (n) => WWIconos.html(n);
      const fichas = (txt, clase) => `<div class="ej">${txt.split('').map((l) => `<span class="${clase || ''}">${l}</span>`).join('')}</div>`;
      const fila = (ic, b, t) => `<div class="tut-fila">${I(ic)}<div><b>${b}</b><small>${t}</small></div></div>`;
      const pasos = [
        { t: '¡HOLA! SOY SILABO', h: `<div class="tut-mago tut-saluda">${window.Silabo.mago(window.Silabo.OFICIAL)}</div><p>Soy el mago de las palabras. Te doy las letras de una palabra y vos armás todas las que puedas.</p>` },
        { t: 'ARMÁ PALABRAS', h: `${fichas(LOCAL.base)}<div class="tut-flecha">↓</div><div class="tut-arma">${LOCAL.arma.split('').map((l, i) => `<span style="--i:${i}">${l}</span>`).join('')}<em style="--i:4">✓</em></div><p>Tocá las letras y mandá con <b>Enviar</b>. Mínimo 3 letras, cada una las veces que aparece. ${LOCAL.ejemplos.map((w) => `<b data-no-t>${w}</b>`).join(', ')}… <span data-no-t>${LOCAL.y}</span> <b data-no-t>${LOCAL.base.toLowerCase()}</b>.</p>` },
        { t: 'MÁS LARGAS, MÁS PUNTOS', h: `<div class="tut-puntos"><span><b>3</b> letras <i>1</i></span><span><b>5</b> letras <i>4</i></span><span><b>7</b> letras <i>10</i></span><span class="oro">la palabra entera <i>+15</i></span></div><p>Si acertás seguido armás <b>combo</b>: desde la tercera, cada palabra vale más, hasta ×2.</p>` },
        { t: 'TRES FORMAS DE JUGAR', h: `<div class="tut-filas">${fila('calendario', 'Desafío diario', 'La misma palabra para todos, 3 minutos, una vez por día.')}${fila('arbol', T('El Gran Ceibo'), T('Subí nivel por nivel un árbol sin techo, vencé jefes y juntá monedas.'))}${fila('libro', T('Biblioteca'), T('Los desafíos de antes, con su ranking, y la partida libre.'))}</div>` },
        { t: 'PODERES Y PISTAS', h: `<div class="tut-filas">${fila('pista', 'Pista', 'Te muestra cómo empieza una palabra que falta.')}${fila('arena', 'Reloj de arena', 'Suma 20 segundos.')}${fila('ojo', 'Ojo arcano', 'Revela una palabra entera (vale la mitad).')}${fila('escudo', 'Escudo', 'Un error no te corta el combo.')}</div><p>${T('Están abajo de las letras. En el Gran Ceibo se pagan con monedas; en la partida libre, la primera pista es gratis. En los desafíos no hay: son parejos para todos.')}</p>` },
        { t: 'UN RATITO CADA DÍA', h: `<div class="tut-filas">${fila('llama', 'Racha', 'Cada día que jugás el desafío, crece.')}${fila('vela', 'Vela de racha', 'Si un día no podés, te cuida la racha.')}${fila('estrella', 'Misiones', 'Tres por día, con monedas de premio.')}</div><button class="link-reglas" id="tut-reglas">Ver las reglas completas</button>` },
      ];
      const n = pasos.length;
      this.modal(`<div class="carrusel" id="carrusel"><div class="carrusel-pista" id="carrusel-pista">${pasos.map((s) => `<section class="carrusel-paso"><h3>${s.t}</h3><div class="tutorial-paso">${s.h}</div></section>`).join('')}</div></div>
        <div class="puntitos" id="tut-puntos">${pasos.map((_, j) => `<i class="${j ? '' : 'on'}"></i>`).join('')}</div>
        <div class="fila tut-botones"><button class="btn btn-secundario" id="tut-saltar">Saltar</button><button class="btn btn-primario" id="tut-sig">Siguiente</button></div>`, []);
      const caja = $('modal-caja'), car = $('carrusel'), pista = $('carrusel-pista');
      caja.classList.add('con-carrusel');
      let i = 0;
      const ancho = () => car.clientWidth || 1;
      const poner = (px) => { pista.style.transform = `translate3d(${px}px,0,0)`; };
      const ir = (k, animar, ms) => {
        i = Math.max(0, Math.min(n - 1, k));
        pista.style.transition = animar === false ? 'none' : ms ? `transform ${ms}ms cubic-bezier(.22,.9,.3,1)` : '';
        poner(-i * ancho());
        $('tut-puntos').querySelectorAll('i').forEach((d, j) => d.classList.toggle('on', j === i));
        $('tut-sig').textContent = i === n - 1 ? '¡A jugar!' : 'Siguiente';
        $('tut-saltar').style.visibility = i === n - 1 ? 'hidden' : '';
        pista.querySelectorAll('.carrusel-paso').forEach((p, j) => p.classList.toggle('activo', j === i));
      };
      const cerrar = (jugar) => {
        $('modal').classList.add('oculto'); caja.classList.remove('con-carrusel');
        document.removeEventListener('keydown', teclas);
        removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar); removeEventListener('resize', reubicar);
        if (jugar && alTerminar) alTerminar();
      };
      const teclas = (e) => { if (e.key === 'ArrowRight') ir(i + 1); else if (e.key === 'ArrowLeft') ir(i - 1); };
      document.addEventListener('keydown', teclas);
      $('tut-sig').addEventListener('click', () => { Audio.click(); if (i === n - 1) cerrar(true); else ir(i + 1); });
      $('tut-saltar').addEventListener('click', () => { Audio.click(); cerrar(true); });
      $('tut-reglas').addEventListener('click', () => { Audio.click(); cerrar(false); if (!alTerminar) this.mostrar('p-ayuda'); else alTerminar(); });
      // arrastre con el dedo: la pista sigue al dedo (un cuadro por refresco de pantalla) y al soltar sigue la inercia
      let x0 = 0, y0 = 0, dx = 0, arrastrando = false, horizontal = null, cuadro = 0, muestras = [];
      const pintar = () => {
        cuadro = 0;
        // en los extremos ofrece resistencia, como una goma
        const fuera = (i === 0 && dx > 0) || (i === n - 1 && dx < 0);
        const d = fuera ? Math.sign(dx) * ancho() * .3 * (1 - Math.exp(-Math.abs(dx) / (ancho() * .5))) : dx;
        poner(-i * ancho() + d);
      };
      car.addEventListener('pointerdown', (e) => {
        if (e.target.closest('button')) return;
        x0 = e.clientX; y0 = e.clientY; dx = 0; arrastrando = true; horizontal = null;
        muestras = [{ x: e.clientX, t: e.timeStamp }];
      });
      car.addEventListener('pointermove', (e) => {
        if (!arrastrando) return;
        dx = e.clientX - x0;
        // generoso con el pulgar: alcanza con que vaya más o menos de costado
        if (horizontal === null && (Math.abs(dx) > 6 || Math.abs(e.clientY - y0) > 10)) {
          horizontal = Math.abs(dx) >= Math.abs(e.clientY - y0) * .6;
          if (horizontal) { x0 = e.clientX - Math.sign(dx) * 2; dx = e.clientX - x0; pista.style.transition = 'none'; try { car.setPointerCapture(e.pointerId); } catch (err) { /* ya soltó */ } }
        }
        if (!horizontal) return;
        muestras.push({ x: e.clientX, t: e.timeStamp });
        if (muestras.length > 12) muestras.shift();
        if (!cuadro) cuadro = requestAnimationFrame(pintar);
      });
      const soltar = () => {
        if (!arrastrando) return; arrastrando = false;
        if (cuadro) { cancelAnimationFrame(cuadro); cuadro = 0; }
        if (!horizontal) return;
        // velocidad de los últimos 100 ms (px/ms): un golpe corto y rápido también pasa de página
        const b = muestras[muestras.length - 1];
        const recientes = muestras.filter((m) => b.t - m.t <= 100);
        const a = recientes.length >= 2 ? recientes[0] : muestras[Math.max(0, muestras.length - 2)];
        const v = b.t > a.t ? (b.x - a.x) / (b.t - a.t) : 0;
        let k = i;
        if (dx < -ancho() * .2 || v < -.35) k = i + 1;
        else if (dx > ancho() * .2 || v > .35) k = i - 1;
        k = Math.max(0, Math.min(n - 1, k));
        // lo que falta recorrer define la duración: con un golpe rápido, llega rápido
        const resta = Math.abs(-k * ancho() - (-i * ancho() + dx));
        const ms = Math.round(Math.max(160, Math.min(380, resta / Math.max(.8, Math.abs(v)) * 1.6)));
        if (k !== i || Math.abs(dx) > 20) Audio.click();
        ir(k, true, ms);
      };
      // se escucha en la ventana: el dedo puede soltarse fuera del carrusel
      addEventListener('pointerup', soltar);
      addEventListener('pointercancel', soltar);
      car.addEventListener('lostpointercapture', soltar);
      // si gira el celular, el paso queda en su lugar
      const reubicar = () => ir(i, false);
      addEventListener('resize', reubicar);
      ir(0, false);
    },


    // ============================================================ efectos
    juice() {
      // viñeta y banner (capas globales)
      const v = document.createElement('div'); v.id = 'vineta'; document.body.appendChild(v);
      const b = document.createElement('div'); b.id = 'banner'; document.body.appendChild(b);
      // ripple + punto de brillo en botones
      document.addEventListener('pointerdown', (e) => {
        const btn = e.target.closest('.btn, .btn-menu');
        if (!btn) return;
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--rx', ((e.clientX - r.left) / r.width * 100) + '%');
        btn.style.setProperty('--ry', ((e.clientY - r.top) / r.height * 100) + '%');
        btn.classList.remove('pulso'); void btn.offsetWidth; btn.classList.add('pulso');
      });
      document.addEventListener('pointermove', (e) => {
        const btn = e.target.closest('.btn-menu');
        if (!btn) return;
        const r = btn.getBoundingClientRect();
        btn.style.setProperty('--rx', ((e.clientX - r.left) / r.width * 100) + '%');
        btn.style.setProperty('--ry', ((e.clientY - r.top) / r.height * 100) + '%');
      });
      // parallax suave del fondo con el puntero / el giroscopio
      const mover = (x, y) => { if (window.WWEscena) WWEscena.mover(x, y); this.punteroMundo = { x, y }; };
      this.luciernagas();
      document.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; mover(e.clientX / innerWidth - .5, e.clientY / innerHeight - .5); });
      window.addEventListener('deviceorientation', (e) => { if (e.gamma == null) return; mover(Math.max(-.5, Math.min(.5, e.gamma / 60)), Math.max(-.5, Math.min(.5, (e.beta - 40) / 80))); });
    },

    /** Tiñe el bosque y cambia las partículas según el lugar de la Torre (null = el bosque de siempre). */
    ponerLugar(lugar) {
      document.body.classList.remove('lugar-cueva', 'lugar-biblioteca', 'lugar-cumbre', 'lugar-cielo', 'lugar-pradera', 'lugar-laguna', 'lugar-pueblito');
      if (lugar) document.body.classList.add('lugar-' + lugar.id);
      this.lugar = lugar ? lugar.id : null;
      if (window.WWEscena) WWEscena.ponerLugar(lugar ? lugar.id : 'bosque');
      Audio.lugar(lugar ? lugar.id : null);
      this.pintarVida();
    },

    /** Luciérnagas del bosque (o cristales, letras, nieve, motas según el lugar). Siguen al puntero. */
    luciernagas() {
      const cv = $('luces'); if (!cv || !cv.getContext) return;
      const ctx = cv.getContext('2d');
      let W = 0, H = 0; const dpr = Math.min(2, window.devicePixelRatio || 1);
      const medir = () => { W = innerWidth; H = innerHeight; cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
      medir(); addEventListener('resize', medir);
      const LETRAS = LOCAL.letras;
      const nueva = () => ({ x: Math.random() * W, y: H * (.3 + Math.random() * .7), vx: 0, vy: 0, r: 1 + Math.random() * 2, f: Math.random() * 6.28, l: LETRAS[Math.floor(Math.random() * LETRAS.length)] });
      const ps = Array.from({ length: 34 }, nueva);
      const ptr = { x: -999, y: -999, t: 0 };
      addEventListener('pointermove', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); }, { passive: true });
      addEventListener('pointerdown', (e) => { ptr.x = e.clientX; ptr.y = e.clientY; ptr.t = performance.now(); }, { passive: true });
      // un sprite por color en vez de un degradado por luciérnaga y por cuadro
      const sprites = {};
      const sprite = (tinte) => {
        if (sprites[tinte]) return sprites[tinte];
        const c = document.createElement('canvas'); c.width = c.height = 64;
        const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
        gr.addColorStop(0, `rgba(${tinte},1)`); gr.addColorStop(1, `rgba(${tinte},0)`);
        g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
        return (sprites[tinte] = c);
      };
      let ultimo = 0, limpio = false;
      const paso = (t) => {
        const jugando = document.body.classList.contains('jugando') || document.body.classList.contains('en-arbol');   // el Gran Ceibo las tapa
        if (jugando && !limpio) { ctx.clearRect(0, 0, W, H); limpio = true; }
        if (!document.hidden && !jugando && t - ultimo > 32) {
          ultimo = t; limpio = false;
          ctx.clearRect(0, 0, W, H);
          const lugar = this.lugar, activo = performance.now() - ptr.t < 2500;
          for (const p of ps) {
            p.f += .02;
            if (lugar === 'cumbre') { p.vy = .6 + p.r * .25; p.vx = Math.sin(p.f) * .4; }
            else if (lugar === 'cielo') { p.vy = -.25 - p.r * .05; p.vx = Math.sin(p.f * .5) * .2; }
            else { p.vx += Math.cos(p.f * .7) * .02; p.vy += Math.sin(p.f) * .02; }
            if (activo && lugar !== 'cumbre') { const dx = ptr.x - p.x, dy = ptr.y - p.y, d = Math.hypot(dx, dy); if (d < 150 && d > 1) { p.vx += dx / d * .05; p.vy += dy / d * .05; } }
            if (lugar !== 'cumbre' && lugar !== 'cielo') { p.vx *= .96; p.vy *= .96; }
            p.x += p.vx; p.y += p.vy;
            if (p.x < -10) p.x = W + 10; if (p.x > W + 10) p.x = -10;
            if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
            if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
            if (!lugar && p.y < H * .25) p.vy += .04;
            const b = .45 + .4 * Math.sin(p.f * 2);
            if (lugar === 'biblioteca') {
              ctx.fillStyle = `rgba(242,198,109,${b * .55})`; ctx.font = `600 ${10 + p.r * 4}px Fredoka, sans-serif`; ctx.fillText(p.l, p.x, p.y);
            } else if (lugar === 'cumbre') {
              ctx.fillStyle = `rgba(255,255,255,${.5 + p.r * .15})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 1.2, 0, 6.29); ctx.fill();
            } else {
              const tinte = lugar === 'cueva' ? (p.r > 2 ? '196,170,255' : '223,235,214') : lugar === 'cielo' ? '255,226,168' : (p.r > 2.4 ? '242,198,109' : '223,235,214');
              ctx.globalAlpha = Math.max(0, Math.min(1, b)); ctx.drawImage(sprite(tinte), p.x - p.r * 6, p.y - p.r * 6, p.r * 12, p.r * 12); ctx.globalAlpha = 1;
            }
          }
        }
        requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    },

    sacudir(fuerte) {
      if (QUIETO) return;
      const app = $('app');
      app.classList.remove('sacudir', 'sacudir-fuerte'); void app.offsetWidth;
      app.classList.add(fuerte ? 'sacudir-fuerte' : 'sacudir');
      setTimeout(() => app.classList.remove('sacudir', 'sacudir-fuerte'), 520);
    },

    vineta(clase) {
      const v = $('vineta'); if (!v) return;
      if (clase === 'roja' || clase === '') { v.className = clase; return; }
      v.className = ''; void v.offsetWidth; v.className = clase;
      setTimeout(() => { if (v.className === clase) v.className = this.partida && !this.partida.terminada && this.partida.vinetaRoja ? 'roja' : ''; }, 700);
    },

    /** Cartel grande que cruza la pantalla (rango nuevo, jefe vencido, nivel). */
    banner(icono, titulo, sub, clase) {
      const cont = $('banner'); if (!cont) return;
      cont.innerHTML = `<div class="banner-caja ${clase || ''}"><span>${icono}</span><div><small>${esc(sub || '')}</small><b>${esc(titulo)}</b></div></div>`;
      setTimeout(() => { cont.innerHTML = ''; }, 2000);
    },

    /** Partículas que salen de un elemento (al aceptar una palabra). */
    particulas(el, color, n) {
      if (!el) return;
      const r = el.getBoundingClientRect();
      for (let i = 0; i < (n || 10); i++) {
        const p = document.createElement('span');
        p.className = 'particula';
        p.style.left = (r.left + Math.random() * r.width) + 'px';
        p.style.top = (r.top + r.height / 2) + 'px';
        p.style.background = color; p.style.color = color;
        document.body.appendChild(p);
        const a = -Math.PI / 2 + (Math.random() - .5) * 1.6, d = 40 + Math.random() * 70;
        p.animate([
          { transform: 'translate(0,0) scale(1)', opacity: 1 },
          { transform: `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d}px) scale(0)`, opacity: 0 },
        ], { duration: 500 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => p.remove();
      }
    },

    destellos() {
      const cont = $('destellos');
      if (!cont) return;
      const uno = () => {
        if (document.hidden) return;
        const d = document.createElement('span');
        d.className = 'destello';
        d.style.left = Math.random() * 100 + '%';
        d.style.animationDuration = (9 + Math.random() * 8) + 's';
        cont.appendChild(d);
        setTimeout(() => d.remove(), 18000);
      };
      for (let i = 0; i < 6; i++) setTimeout(uno, i * 1200);
      setInterval(uno, 2200);
    },

    confeti(n) {
      if (QUIETO) return;
      let cont = $('confeti');
      if (!cont) { cont = document.createElement('div'); cont.id = 'confeti'; document.body.appendChild(cont); }
      const colores = ['#f2c66d', '#dfebd6', '#bbd0b9', '#e8907a', '#ffffff', '#92afa1'];
      const W = window.innerWidth;
      // en celulares, menos papelitos: cada uno es una animación aparte
      const tope = matchMedia('(pointer: coarse)').matches ? 40 : 120;
      for (let i = 0; i < Math.min(n || 60, tope); i++) {
        const p = document.createElement('span');
        p.className = 'papelito';
        p.style.left = Math.random() * W + 'px';
        p.style.background = colores[i % colores.length];
        cont.appendChild(p);
        const dur = 1800 + Math.random() * 1600, dx = (Math.random() - .5) * 160, rot = (Math.random() - .5) * 900;
        p.animate([
          { transform: 'translate(0,0) rotate(0deg)', opacity: 1 },
          { transform: `translate(${dx}px, ${window.innerHeight + 40}px) rotate(${rot}deg)`, opacity: .9 },
        ], { duration: dur, easing: 'cubic-bezier(.2,.6,.4,1)', delay: Math.random() * 500 }).onfinish = () => p.remove();
      }
    },

    /** Anima un número en un elemento (de su valor actual al nuevo). */
    tween(el, hasta, ms) {
      const desde = Number(String(el.textContent).replace(/[^0-9-]/g, '')) || 0;
      if (desde === hasta) { el.textContent = hasta; return; }
      const t0 = performance.now();
      const paso = () => {
        const k = Math.max(0, Math.min(1, (performance.now() - t0) / (ms || 500)));
        const e = 1 - Math.pow(1 - k, 3);
        el.textContent = Math.round(desde + (hasta - desde) * e);
        if (k < 1) requestAnimationFrame(paso);
      };
      requestAnimationFrame(paso);
    },

    /** Mueve una ficha volando desde la bandeja hasta el hueco de la palabra. */
    volarFicha(idx) {
      const origen = $('fichas').querySelector(`[data-idx="${idx}"]`);
      const destino = $('palabra-actual').querySelector('.letra-actual:last-child');
      if (!origen || !destino || !destino.animate) return;
      const a = origen.getBoundingClientRect(), b = destino.getBoundingClientRect();
      destino.classList.add('volando');
      const v = document.createElement('div');
      v.className = 'ficha-volando';
      v.textContent = destino.textContent;
      v.style.left = a.left + (a.width - 38) / 2 + 'px';
      v.style.top = a.top + (a.height - 42) / 2 + 'px';
      document.body.appendChild(v);
      const dx = b.left - (a.left + (a.width - 38) / 2), dy = b.top - (a.top + (a.height - 42) / 2);
      v.animate([
        { transform: 'translate(0,0) scale(1.1)' },
        { transform: `translate(${dx * .5}px, ${dy * .5 - 24}px) scale(1.2)`, offset: .5 },
        { transform: `translate(${dx}px, ${dy}px) scale(1)` },
      ], { duration: 240, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => { v.remove(); destino.classList.remove('volando'); destino.style.animation = 'pop .25s cubic-bezier(.34,1.56,.64,1)'; };
    },

    centro(el) { const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; },

    /** Un hechizo que vuela en arco de un punto a otro, con estela. */
    rayo(desde, hasta, color, alLlegar) {
      if (!document.body.animate || !hasta) { if (alLlegar) alLlegar(); return; }
      const dx = hasta.x - desde.x, dy = hasta.y - desde.y;
      const cx = desde.x + dx / 2 + dy * .15, cy = desde.y + dy / 2 - Math.min(110, Math.hypot(dx, dy) * .35);
      const pts = [0, .2, .4, .6, .8, 1].map((t) => {
        const u = 1 - t;
        return { transform: `translate(${u * u * desde.x + 2 * u * t * cx + t * t * hasta.x}px, ${u * u * desde.y + 2 * u * t * cy + t * t * hasta.y}px) scale(${.7 + Math.sin(t * Math.PI) * .5})` };
      });
      for (let i = 0; i < 6; i++) {
        const o = document.createElement('span');
        o.className = 'rayo' + (i ? ' estela' : ''); o.style.setProperty('--c', color);
        if (i) { const t = 13 - i * 1.7; o.style.width = o.style.height = t + 'px'; o.style.margin = (-t / 2) + 'px 0 0 ' + (-t / 2) + 'px'; o.style.opacity = String(.85 - i * .12); }
        document.body.appendChild(o);
        o.animate(pts, { duration: 420, delay: i * 24, easing: 'cubic-bezier(.45,0,.55,1)', fill: 'both' }).onfinish = () => { o.remove(); if (!i && alLlegar) alLlegar(); };
      }
    },

    /** Humito de hechizo fallido. */
    humo(x, y) {
      for (let i = 0; i < 6; i++) {
        const h = document.createElement('span'); h.className = 'humo';
        h.style.left = x + 'px'; h.style.top = y + 'px';
        document.body.appendChild(h);
        const dx = (Math.random() - .5) * 40, dy = -20 - Math.random() * 30;
        h.animate([{ transform: 'translate(-50%,-50%) scale(.4)', opacity: .9 }, { transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1.6)`, opacity: 0 }],
          { duration: 700 + Math.random() * 300, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => h.remove();
      }
    },

    /** En el título y el menú Silabo hace cositas solo y de vez en cuando pasa una tormenta. */
    vidaTitulo() {
      const enTitulo = () => this.pantalla === 'p-titulo' || this.pantalla === 'p-menu';
      setInterval(() => {
        const m = this.pantalla === 'p-titulo' ? this.magos.titulo : null;
        if (!m || document.hidden || m.estado !== 'idle') return;
        const r = Math.random();
        if (r < .3) m.toque();
        else if (r < .5) { m.animar('cast', 800); }
        else if (r < .7) m.mirar(innerWidth * .8, innerHeight * .1);
        else if (r < .85) m.animar('saludo', 1100);
        else m.animar('happy', 900);
      }, 5500);
      const tormenta = () => {
        setTimeout(tormenta, 40000 + Math.random() * 35000);
        if (QUIETO || document.hidden || !enTitulo() || this.lugar || !window.WWEscena || document.querySelector('.esc-trineo')) return;
        WWEscena.tormenta((x, y) => {
          if (!enTitulo()) return;
          Audio.trueno();
          const m = this.pantalla === 'p-titulo' ? this.magos.titulo : this.magos.menu;
          if (m.estado === 'dormido') m.despertar(); else if (m.estado === 'idle') m.animar('sombrerazo', 900);
          m.mirar(x, y);
        });
      };
      setTimeout(tormenta, 11000);
      // Navidad (v2.64.8, lab/navidad.html): el trineo cruza el cielo cada 40 a 90 s mientras la temporada lo diga
      // (WW.trineoDe: hasta el 25/12; la noche del 24, cada 20 a 40 s). Solo en el título y el inicio; Silabo lo mira y saluda.
      const trineo = () => {
        const n = WW.trineoDe ? WW.trineoDe(new Date()) : 0;
        setTimeout(trineo, n === 2 ? 20000 + Math.random() * 20000 : 40000 + Math.random() * 50000);
        if (!n || QUIETO || document.hidden || !enTitulo() || this.lugar || !window.WWEscena || !WWEscena.trineo || WWEscena._tormenta) return;
        const titulo = this.pantalla === 'p-titulo';
        WWEscena.trineo({
          // en el título, alto por delante de la luna; en el inicio, entre las nubes (arriba está la rama de la araña)
          alto: titulo ? .11 + Math.random() * .03 : .26 + Math.random() * .05,
          alPasar: (x, y) => {
            if (!enTitulo()) return;
            const m = this.pantalla === 'p-titulo' ? this.magos.titulo : this.magos.menu;
            if (m && m.estado === 'idle') { m.mirar(x, y); m.animar('saludo', 1100); }
          },
        });
      };
      setTimeout(trineo, 7000);
    },

    /** Silabo atento: mira el puntero, reacciona al tocarlo, se duerme y da consejos si no jugás. */
    silaboVivo() {
      this.ultimaAccion = Date.now();
      const activo = () => this.pantalla === 'p-titulo' ? this.magos.titulo : this.pantalla === 'p-menu' ? this.magos.menu : this.pantalla === 'p-juego' ? this.magos.juego : null;
      let tMirar = 0;
      const alMover = (e) => {
        const now = performance.now(); if (now - tMirar < 90) return; tMirar = now;
        const m = activo(); if (m) m.mirar(e.clientX, e.clientY);
      };
      document.addEventListener('pointermove', alMover, { passive: true });
      document.addEventListener('pointerdown', (e) => {
        this.ultimaAccion = Date.now(); this._consejoDado = false;
        const m = activo();
        if (m && m.estado === 'dormido' && !e.target.closest('.mago')) m.despertar();
        if (m) m.mirar(e.clientX, e.clientY);
        // tocar el fondo sacude los árboles
        if (window.WWEscena && !e.target.closest('button, input, textarea, a, label, select, .ficha, .mago, .modal-caja, .tarjeta-jugador, .misiones, .encontradas, .palabra-actual, .hud, .hud-inicio, .tabbar, .ranking, .stats, .logros-grilla, .ajustes, .ayuda')) {
          if (window.WWVida) WWVida.tocar(e.clientX, e.clientY);
          WWEscena.tocar(e.clientX);   // sin sonido: repetido en cada toque molestaba
        }
      }, { passive: true });
      document.addEventListener('keydown', () => { this.ultimaAccion = Date.now(); this._consejoDado = false; const m = activo(); if (m && m.estado === 'dormido') m.despertar(); });
      for (const k of ['titulo', 'menu', 'juego']) {
        this.magos[k].cont.addEventListener('contextmenu', (e) => e.preventDefault());   // iOS/Android: sin menú al dejarlo apretado
        this.magos[k].cont.addEventListener('pointerdown', (e) => {
          e.stopPropagation();
          Audio.despertar();
          const m = this.magos[k];
          const cosquillas = () => {
            const r = m.toque();
            ({ risa: () => Audio.risita(), giro: () => Audio.wiii(), estornudo: () => Audio.achis(), sombrerazo: () => Audio.boing(), despierta: () => Audio.boing() })[r]();
            if (k === 'juego') this.globo(azar(MENSAJES.toque[r]), 'ok');
            if (Estado.perfil) { Estado.perfil.stats.cosquillas = (Estado.perfil.stats.cosquillas || 0) + 1; }
          };
          if (k === 'juego' || !window.WWVida) return cosquillas();
          // en el título y el inicio, si lo dejás apretado hace un conjuro: mariposas que salen del sombrero
          let conjuro = false;
          const t = setTimeout(() => {
            conjuro = true;
            const sombrero = m.cont.querySelector('.sombrero'), r = (sombrero || m.cont).getBoundingClientRect();
            if (m.estado === 'dormido') m.despertar();
            m.animar('cast', 1200);
            WWVida.conjuro(r.left + r.width / 2, r.top);
          }, 450);
          const soltar = () => {
            clearTimeout(t); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar);
            if (!conjuro) cosquillas();
          };
          addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
        });
      }
      setInterval(() => {
        if (document.hidden) return;
        const quieto = Date.now() - this.ultimaAccion, m = activo();
        if (!m) return;
        if ((this.pantalla === 'p-titulo' || this.pantalla === 'p-menu') && quieto > 30000 && m.estado === 'idle') { m.dormir(); Audio.ronquido(); }
        const pa = this.partida;
        if (this.pantalla === 'p-juego' && pa && !pa.terminada && pa.opts.guia) { this.ayudaGuia(pa, quieto, m); return; }
        // primer minuto: a quien todavía no encontró 3 palabras, Silabo le sugiere una corta si se traba (gratis)
        // y en los niveles 1 a 3 del Gran Ceibo, mientras no llegó al objetivo (28/12/2026: ahí se iba el que recién empieza)
        const bienvenida = pa && pa.arcade && pa.arcade.arbol && pa.arcade.piso <= 3 && pa.puntosPiso < pa.objetivo;
        const novato = Estado.perfil && (Estado.perfil.stats.palabras < 3 || bienvenida);
        if (this.pantalla === 'p-juego' && pa && !pa.terminada && !pa.jefe && novato && quieto > (bienvenida ? 12000 : 10000) && !this._ayudaNovato) {
          this._ayudaNovato = true; this._consejoDado = true;
          this.ayudaNovato(pa); m.animar('saludo', 900);
          return;
        }
        if (this.pantalla === 'p-juego' && pa && !pa.terminada && !pa.jefe && quieto > 15000 && !this._consejoDado) {
          this._consejoDado = true;
          this.globo(azar(MENSAJES.consejo)); m.animar('saludo', 900);
          const fs = $('fichas').querySelectorAll('.ficha:not(.usada)');
          if (fs.length) { const r = fs[Math.floor(Math.random() * fs.length)].getBoundingClientRect(); m.mirar(r.left + r.width / 2, r.top); }
        }
      }, 2000);
    },

    /** Sugerencia para el que recién empieza: una palabra corta que falta, las dos primeras letras y sus fichas brillando. */
    ayudaNovato(pa) {
      const faltan = [...pa.nucleo].filter((w) => !pa.encontradasSet.has(w) && w !== pa.base).sort((x, y) => x.length - y.length);
      const w = faltan.find((x) => x.length === 4) || faltan[0];
      if (!w) return;
      this.globo(T('Una ayudita: probá con {w}', { w: (w.slice(0, 2) + '_'.repeat(w.length - 2)).toUpperCase() }), 'ok');
      // las fichas de esa palabra, en orden, brillan un rato
      const usadas = new Set();
      for (const l of w) {
        const i = pa.fichas.findIndex((f, k) => f.l === l && !usadas.has(k));
        if (i < 0) continue;
        usadas.add(i);
        const el = $('fichas').querySelector(`[data-idx="${i}"]`);
        if (el) { el.classList.remove('sugerida'); void el.offsetWidth; el.classList.add('sugerida'); setTimeout(() => el.classList.remove('sugerida'), 2600); }
      }
    },

    // ============================================================ la primera partida (v2.41)
    /**
     * La primera vez, en lugar del carrusel, Silabo guía una partida corta y sin reloj (lab/primera-partida.html,
     * opción A elegida por Owen el 15/10): marca letra por letra una palabra de 4 (LOCAL.guiaPrimera), después pide
     * 2 más sin ayuda y al final la entera. Termina en "¡Ya sabés jugar!" y sigue con lo que el jugador había tocado.
     * Lo que explicaba el resto del carrusel aparece cuando importa (consejoAlEmpezar, y la racha en el resultado).
     */
    empezarGuia(modo, opts) {
      this._despuesGuia = { modo, opts };
      this.metrica('guia_ini');
      this.nuevaPartida('practica', { guia: true, tutorial: true });
    },
    letrasGuia() { return LOCAL.guiaPrimera.toUpperCase().split('').join(' · '); },   // sin cortar el renglón
    pasoGuia(evento, w) {
      const pa = this.partida;
      if (!pa || !pa.opts.guia) return;
      if (evento === 'inicio') {
        pa.guia = { fase: 'guiada', libres: 0, dicho: '' };
        this.globo(T('¡Hola! Te enseño jugando. Tocá {w}', { w: this.letrasGuia() }));
        return this.pintarGuia();
      }
      const g = pa.guia;
      g.marca = Date.now(); g.ayudado = false;   // encontró una: la cuenta para ayudar arranca de nuevo
      if (w === pa.base) { g.fase = 'fin'; this.pintarGuia(); setTimeout(() => { if (this.partida === pa) this.terminarGuia(false); }, 1800); return; }
      if (g.fase === 'guiada') { g.fase = 'libre'; this.globo(T('¡{w}! Tu primera palabra. Ahora buscá 2 más, vos solo', { w: w.toUpperCase() }), 'wow'); }
      else if (g.fase === 'libre' && ++g.libres >= 2) {
        g.fase = 'entera';
        setTimeout(() => { if (this.partida === pa && g.fase === 'entera') this.globo(T('¿Y si usás todas las letras? La palabra entera vale mucho más')); }, 1100);
      } else if (g.fase === 'libre') this.globo(T('¡{w}! Te falta una', { w: w.toUpperCase() }), 'wow');
      this.pintarGuia();
    },
    /** Lo que brilla: en la parte guiada, la próxima letra (o Enviar, o Borrar si se desvió); al pedir la entera, todas. */
    pintarGuia() {
      const pa = this.partida, fichas = $('fichas').querySelectorAll('.ficha');
      fichas.forEach((f) => f.classList.remove('guia'));
      $('btn-enviar').classList.remove('guia'); $('btn-borrar').classList.remove('guia');
      if (!pa || !pa.opts.guia || !pa.guia || pa.terminada) return;
      const g = pa.guia, sel = pa.seleccion.map((i) => pa.fichas[i].l).join('');
      if (g.fase === 'entera' && !sel) fichas.forEach((f) => f.classList.add('guia'));
      if (g.fase !== 'guiada' && g.fase !== 'enteraGuiada') return;
      const obj = g.fase === 'guiada' ? LOCAL.guiaPrimera : pa.base;
      if (sel === obj) {
        $('btn-enviar').classList.add('guia');
        if (g.dicho !== 'enviar') { g.dicho = 'enviar'; this.globo(T('¡Eso! Ahora tocá Enviar')); }
      } else if (!obj.startsWith(sel)) {
        $('btn-borrar').classList.add('guia');
        if (g.dicho !== 'desvio') { g.dicho = 'desvio'; this.globo(T('Casi: tocá Borrar y seguí las que brillan'), 'mal'); }
      } else {
        if (g.dicho) { g.dicho = ''; this.globo(g.fase === 'guiada' ? T('Tocá las letras {w}', { w: this.letrasGuia() }) : T('Seguí las letras que brillan')); }
        const i = pa.fichas.findIndex((f) => f.l === obj[sel.length] && !f.usada);
        const el = i >= 0 && $('fichas').querySelector(`[data-idx="${i}"]`);
        if (el) el.classList.add('guia');
      }
    },
    /**
     * Si se traba. En la parte guiada repite qué tocar (9 s quieto). Después la ayuda llega también al que sigue probando
     * sin acertar (09/12/2026: una jugadora se frustró con PLATO porque, tocando letras, nunca estaba 9 s quieta): cada
     * 15 s sin encontrar una palabra, o 9 s quieto. Buscando 2 sueltas, la ayudita de siempre; con la entera, primero
     * cómo empieza, y a la tercera Silabo hace brillar sus letras una por una, como al principio.
     */
    ayudaGuia(pa, quieto, m) {
      const g = pa.guia;
      if (!g || g.fase === 'fin' || g.fase === 'enteraGuiada') return;
      if (quieto < 9000) g.ayudado = false;
      const trabado = Date.now() - (g.marca || pa.inicio || Date.now());
      if (g.fase === 'guiada' ? (quieto < 9000 || g.ayudado) : !((quieto >= 9000 && !g.ayudado) || trabado >= 15000)) return;
      g.ayudado = true; g.marca = Date.now(); m.animar('saludo', 900);
      if (g.fase === 'guiada') { this.evento('guia_ayuda', { modo: 'guia', dato: 'guiada', seg: (Date.now() - pa.inicio) / 1000 }); return this.globo(T('Tocá las letras que brillan: {w}', { w: this.letrasGuia() })); }
      if (g.fase === 'libre') { this.evento('guia_ayuda', { modo: 'guia', dato: 'libre', seg: (Date.now() - pa.inicio) / 1000 }); return this.ayudaNovato(pa); }
      g.pistas = (g.pistas || 0) + 1;
      if (g.pistas <= 2) {
        this.evento('guia_ayuda', { modo: 'guia', dato: 'letra', seg: (Date.now() - pa.inicio) / 1000 });
        return this.globo(T('La entera empieza con {w}', { w: pa.base.slice(0, Math.min(pa.base.length - 1, g.pistas)).toUpperCase() + '…' }), 'ok');
      }
      // a la tercera, la entera guiada: brillan sus letras en orden (pintarGuia)
      this.evento('guia_ayuda', { modo: 'guia', dato: 'entera', seg: (Date.now() - pa.inicio) / 1000 });
      g.fase = 'enteraGuiada'; g.dicho = '';
      this.limpiarSeleccion();
      this.globo(T('Te la muestro: tocá las letras que brillan'), 'ok');
      this.pintarGuia();
    },
    /**
     * El mago desapareció en plena partida (11/12/2026: un jugador nuevo de la 2.63.2 quedó trabado en la guía, sin
     * causa encontrada). Se vuelve a cargar el último mago; si no está, la partida se corta y se va al inicio. Avisa una
     * vez con datos para encontrar la causa (Estado.ultimoNulo dice quién lo sacó). true = no hay mago, no seguir.
     */
    sinMago() {
      if (Estado.perfil) return false;
      if (!this.partida && this.pantalla !== 'p-juego') return true;   // sin partida no hay nada que rescatar
      const nombres = Object.keys(Estado.todos());
      const p = Estado.cargar() || (nombres.length === 1 ? Estado.cargar(nombres[0]) : null);
      if (!this._avisoSinMago && window.WWReportes && WWReportes.error) {
        this._avisoSinMago = true;
        const pa = this.partida;
        WWReportes.error('Diagnóstico: partida sin mago', { recuperado: !!p, magos: nombres.length, pantalla: this.pantalla, modo: pa && pa.modo, guia: !!(pa && pa.opts && pa.opts.guia), nulo: Estado.ultimoNulo || null });
      }
      if (p) return false;
      const pa = this.partida;
      if (pa && !pa.terminada) { pa.terminada = true; clearInterval(pa.timer); this.limpiarEfectos(); }
      this._despuesGuia = null;
      this.renderPerfiles(); this.mostrar('p-titulo');
      return true;
    },
    /** Fin de la partida guiada (saltada: tocó "Saltar" o la ✕): queda hecha y sigue con lo que había tocado el jugador. */
    terminarGuia(saltada) {
      if (this.sinMago()) return;
      const pa = this.partida, p = Estado.perfil, sig = this._despuesGuia || { modo: 'diario', opts: {} };
      this._despuesGuia = null;
      p.tutorial = true; Estado.guardar();
      this.metrica(saltada ? 'guia_salto' : 'guia_fin');
      if (pa && !pa.terminada) { pa.terminada = true; clearInterval(pa.timer); this.limpiarEfectos(); }
      this.pintarGuia();
      const seguir = () => this.nuevaPartida(sig.modo, sig.opts || {});
      if (saltada) return seguir();
      const que = {
        diario: ['Ahora va el desafío de hoy: la misma palabra para todos, 3 minutos, una vez por día.', 'Jugar el desafío'],
        arcade: sig.opts && sig.opts.arbol ? [T('Ahora, el Gran Ceibo: cada nivel pide un puntaje y tenés 3 vidas.'), T('Subir al Gran Ceibo')] : ['Ahora, la Torre: cada piso pide un puntaje y tenés 3 vidas.', 'Subir a la Torre'],
        practica: [T('Ahora, la partida libre: elegís el largo y jugás a tu ritmo.'), T('Jugar')],
      }[sig.modo] || ['¡A jugar!', 'Seguir'];
      this.modal(`<h3>¡YA SABÉS JUGAR!</h3><div class="modal-silabo" data-pose="happy"></div>
        <p>${T('Encontraste {n} palabras, con la entera. Eso es todo el juego.', { n: pa ? pa.encontradas.length : 0 })}</p><p>${que[0]}</p>`, [
        { texto: que[1], clase: 'btn-primario', accion: seguir },
      ]);
    },

    /** Lo que antes explicaba el carrusel, la primera vez que importa: un globo, una sola vez por mago. */
    consejoAlEmpezar(pa) {
      const p = Estado.perfil, v = p.vistos || {};
      const marcar = (k) => { p.vistos = Object.assign({}, p.vistos, { [k]: true }); Estado.guardar(); };
      if (pa.modo === 'practica' && !v.consejoPractica && !(p.practica.partidas > 0)) {
        marcar('consejoPractica');
        this.globo(T('A tu ritmo: la primera pista es gratis'));
      } else if (pa.modo === 'arcade' && !pa.jefe && !v.consejoTorre && !(p.arcade.partidas > 0) && !(window.WWArbol && WWArbol.nivelMax(p) > 0)) {
        marcar('consejoTorre');
        this.globo(T(pa.arcade.arbol ? 'Cada nivel pide un puntaje: llegá a {n}. Si no llegás, gastás una vida' : 'Cada piso pide un puntaje: llegá a {n}. Si no llegás, perdés una vida', { n: pa.objetivo }));
        setTimeout(() => {
          if (this.partida !== pa || pa.terminada) return;
          this.globo('Abajo tenés poderes: se pagan con monedas');
          const po = $('poderes'); po.classList.remove('senalar'); void po.offsetWidth; po.classList.add('senalar');
          setTimeout(() => po.classList.remove('senalar'), 2600);
        }, 4500);
      }
    },

    /** Ventana de la vela de racha (desde la racha del menú). */
    verVela() {
      const p = Estado.perfil, nv = p.inventario.vela || 0, precio = CONFIG.precios.vela, racha = Estado.rachaVigente(this.hoy);
      const lleno = nv >= CONFIG.velasMax;
      this.modal(`<h3>${esc(T('VELA DE RACHA'))}</h3><div class="vela-grande">${WWIconos.html('vela')}</div>
        <p data-no-t>${T('Tu racha: {n}.', { n: `<b>${esc(T(racha === 1 ? '{n} día' : '{n} días', { n: racha }))}</b>` })} ${esc(T('Si un día no podés jugar el desafío, una vela se apaga por vos y la racha sigue.'))}</p>
        <p data-no-t>${T('Tenés {a} de {b} velas · Cuesta {p} (tenés {m}).', { a: `<b>${nv}</b>`, b: `<b>${CONFIG.velasMax}</b>`, p: WWIconos.html('moneda') + precio, m: p.monedas })}</p>`, [
        { texto: 'Cerrar', clase: 'btn-secundario' },
        { texto: lleno ? 'Tenés el máximo' : `Comprar por ${precio}`, clase: 'btn-primario', accion: () => {
          if (lleno || p.monedas < precio) { this.toast(lleno ? 'Ya tenés el máximo de velas' : 'Faltan unas monedas: se juntan jugando'); return; }
          Estado.sumarMonedas(-precio); p.inventario.vela = nv + 1; Estado.guardar(); Audio.moneda();
          this.toast(`${WWIconos.html('vela')}<div><b>Vela encendida</b><br><small>Tu racha está protegida un día más</small></div>`, 'logro');
          this.irMenu();
        } },
      ]);
      const b = document.querySelector('#modal-caja .fila:last-child .btn-primario');
      if (b && (lleno || p.monedas < precio)) b.disabled = true;
    },

    /**
     * Capítulo 1: La Torre Arcana. Sin datos: el arranque (presentación del capítulo y Silabo camina al piso 1).
     * Con { pa, bonusPts, bonusMonedas, rest }: después de ganar un piso, camina al siguiente,
     * con cartel si entra a una zona nueva, aparición si lo espera un jefe y cierre al terminar el capítulo.
     */
    /**
     * Campañas (v2.44, lab/libro-capitulos.html): el libro de capítulos. La Torre Arcana es el capítulo gratis;
     * los de la Campaña del Archimago se ven, con su escena animada, pero se abren con el Pase (y todavía están en camino).
     */
    verCampanas() {
      const p = Estado.perfil, C = window.WWCampanas;
      if (!C) return this.verArbol();
      const pase = this.tienePase(), m = this.marcaTorre(p);
      const sub = p.subida && p.subida.v === 2 && p.subida.vidas > 0 ? p.subida : null;
      const estado = (c) => {
        if (c.libre) {
          if (m.piso >= WWMapa.PISOS_CAPITULO) return { tipo: 'hecho', txt: T('Terminada · {n} pts', { n: m.puntaje }), pct: 100 };
          if (sub) return { tipo: 'jugando', txt: T('Vas por el piso {n}', { n: sub.piso + 1 }), pct: m.piso / WWMapa.PISOS_CAPITULO * 100 };
          return m.piso ? { tipo: 'jugando', txt: T('Piso {n} de 20', { n: m.piso }), pct: m.piso / WWMapa.PISOS_CAPITULO * 100 } : { tipo: 'nuevo', txt: T('Para empezar'), pct: 0 };
        }
        if (c.jugable && pase) {
          const k = this.capitulo(c.id);
          if (c.requiere && !this.capitulo(c.requiere).terminado) return { tipo: 'bloqueado', txt: T('Primero terminá {c}', { c: T(this.datosCap(c.requiere).n) }), pct: 0 };
          if (k.terminado) return { tipo: 'hecho', txt: T('Terminado'), pct: 100 };
          const av = this.tandaCap(c.id).avance;
          if (av) return { tipo: 'jugando', txt: T('Piso {n} de {t}', { n: av, t: c.pisos }), pct: av / c.pisos * 100 };
          if (k.mejorPiso) return { tipo: 'jugando', txt: T('Vuelve a empezar'), pct: 0 };
          return { tipo: 'nuevo', txt: T('Incluido en tu Pase'), pct: 0 };
        }
        return pase ? { tipo: 'pronto', txt: T('Muy pronto · incluido en tu Pase') } : { tipo: 'pase', txt: T('Con el Pase de Mago') };
      };
      const sello = `<svg class="sello" viewBox="-24 -24 48 48" aria-hidden="true"><circle r="20" fill="#b8473a" stroke="#16262c" stroke-width="2.5"/><circle r="13" fill="none" stroke="#e7a08f" stroke-width="2"/><path d="M0 -8 L2.4 -2.4 L8 -2 L3.6 1.8 L5 8 L0 4.6 L-5 8 L-3.6 1.8 L-8 -2 L-2.4 -2.4Z" fill="#fbe3d9"/></svg>`;
      const libro = $('campanas-libro');
      // v2.70: la Torre (el capítulo gratis) pasó a ser el Gran Ceibo y los capítulos se entran desde sus ramas especiales;
      // el libro queda con los capítulos, sin la Torre
      libro.innerHTML = C.CAPITULOS.map((c, i) => {
        if (c.libre) return '';
        const s = estado(c), tapado = !c.libre;
        return `<button class="campana-pag" data-i="${i}"><span class="ilu">${C.escena(c.id, s.tipo === 'hecho')}${tapado && !pase ? '<span class="campana-velo"></span>' : ''}</span>
          <span class="datos"><b>${c.libre ? '' : esc(T(c.ante)) + ' · '}${esc(T(c.n))}</b><small>${esc(T(c.sub))} · ${esc(s.txt)}</small>${c.libre || (c.jugable && pase) ? `<span class="barra"><i style="width:${Math.round(s.pct)}%"></i></span>` : ''}</span>
          ${tapado && !pase ? sello : ''}</button>`;
      }).join('');
      libro.querySelectorAll('.campana-pag').forEach((b) => b.addEventListener('click', () => { Audio.click(); abrir(Number(b.dataset.i)); }));
      if (C.vigilar) C.vigilar(libro);
      const abrir = (i) => {
        const c = C.CAPITULOS[i], s = estado(c), a = $('campana-abierta');
        const chip = s.tipo === 'hecho' ? `<span class="campana-chip hecho">✓ ${T('Terminada')}</span>` : s.tipo === 'pase' ? `<span class="campana-chip pase">🔒 ${T('Con el Pase de Mago')}</span>` : s.tipo === 'pronto' ? `<span class="campana-chip pronto">${T('Muy pronto')}</span>` : s.tipo === 'bloqueado' ? `<span class="campana-chip pronto">🔒 ${esc(s.txt)}</span>` : c.libre ? `<span class="campana-chip gratis">${T('Gratis')}</span>` : `<span class="campana-chip pase">✓ ${T('Incluido en tu Pase')}</span>`;
        const boton = c.libre ? (s.tipo === 'hecho' ? T('Jugar de nuevo (no suma al ranking)') : sub ? T('Seguir subiendo') : m.piso ? T('Seguir la Torre') : T('Subir a la Torre'))
          : s.tipo === 'bloqueado' ? s.txt
          : c.jugable && pase ? (s.tipo === 'hecho' ? T('Jugar de nuevo') : s.tipo === 'jugando' ? T('Seguir el capítulo') : T('Empezar el capítulo'))
          : s.tipo === 'pase' ? T('Conocé el Pase de Mago') : T('Llega muy pronto');
        a.innerHTML = `<div class="escena">${C.escena(c.id, s.tipo === 'hecho')}${c.libre || pase ? '' : '<span class="campana-velo"></span>'}<button class="volver" aria-label="${T('Volver')}">‹</button></div>
          <div class="txt"><span class="ante">${esc(T(c.ante))}</span><h3>${esc(T(c.n))}</h3>${chip}<p>${esc(T(c.p))}</p><div class="ayuda">${esc(T(c.ayuda))}</div>
          ${s.tipo === 'pronto' ? `<p>${T('Este capítulo se está escribiendo. Con tu Pase lo vas a tener apenas salga: te aviso.')}</p>` : ''}
          <button class="btn ${s.tipo === 'pronto' || s.tipo === 'bloqueado' ? 'btn-secundario' : 'btn-primario'}" id="campana-ir" ${s.tipo === 'pronto' || s.tipo === 'bloqueado' ? 'disabled' : ''}>${boton}</button></div>`;
        a.classList.add('ve'); a.setAttribute('aria-hidden', 'false'); a.classList.remove('c-quieta');
        // cerrada, su escena queda quieta (sigue en el DOM, fuera de la pantalla)
        const cerrar = () => { a.classList.remove('ve'); a.setAttribute('aria-hidden', 'true'); a.classList.add('c-quieta'); };
        this._cerrarCampana = cerrar;
        a.querySelector('.volver').addEventListener('click', () => { Audio.click(); cerrar(); });
        $('campana-ir').addEventListener('click', () => {
          Audio.click(); cerrar();
          if (c.libre) this.verArbol();
          else if (c.jugable && pase && s.tipo !== 'bloqueado') this.entrarCapitulo(c.id);
          else if (s.tipo === 'pase') this.avisoPase();
        });
      };
      if (this._cerrarCampana) this._cerrarCampana();
      this.mostrar('p-campanas');
    },

    // ============================================================ capítulos de Aventura (v2.47, lab/capitulo-pradera.html)
    // Se juegan con el motor de la Torre (modo arcade con arcade.cap): 6 pisos con palabras fijas, el último es el jefe.
    // Sin ranking; monedas y XP enteras solo la primera vez que pasás cada piso (perfil.capitulos[id].primera).
    datosCap(id) { const c = window.WWCampanas && WWCampanas.CAPITULOS.find((x) => x.id === id); return c && c.jugable ? c : null; },
    capitulo(id, p) {
      p = p || Estado.perfil;
      if (!p.capitulos || typeof p.capitulos !== 'object') p.capitulos = {};
      const c = p.capitulos[id] || (p.capitulos[id] = {});
      if (!c.primera || typeof c.primera !== 'object') c.primera = {};
      return c;
    },
    /** El jefe que se ve: el Viento Ladrón en la Pradera, el mago oscuro en la Torre. */
    elJefe() { return this.partida && this.partida.jefe && this.partida.jefeCap ? $('jefe-viento') : $('mago-jefe'); },
    /** ¿La letra i está tapada (por el Viento Ladrón o por la Niebla Muda)? */
    tapada(pa, i) { return !!((pa.rafaga && pa.rafaga.idx === i) || (pa.niebla && pa.niebla.tapadas.includes(i))); },
    /** La ayuda de un aliado se usa en su capítulo y, cuando ya lo terminaste, en los demás capítulos (nunca en la Torre). */
    ayudaDisponible(k, pa) {
      if (!pa || !pa.arcade || !pa.arcade.cap || !window.WWCampanas) return false;
      const C = WWCampanas.CAPITULOS.find((x) => x.jugable && x.poder === k);
      return !!C && (pa.arcade.cap === C.id || !!this.capitulo(C.id).terminado);
    },

    /** Las ayudas de los aliados de Aventura que valen en esta partida (en su capítulo o, terminado, en los demás). */
    aliados(pa) {
      if (!window.WWElenco) return [];
      const E = WWElenco;
      const AYUDAS = [
        { k: 'atajo', quien: 'Tomillo', nombre: 'Atajo', cara: () => E.tomillo({ pelo: '#b99a76', bufanda: E.CEIBO }), usar: () => this.atajoTomillo(), usado: (x) => !!x.atajo },
        { k: 'paciencia', quien: 'Doña Lenta', nombre: 'Paciencia', cara: () => E.lenta(), usar: () => this.pacienciaLenta(), usado: (x) => !!x.paciencia || !x.deadline },
        { k: 'barro', quien: 'Don Hornero', nombre: 'Barro', cara: () => E.hornero({}), usar: () => this.barroHornero(), usado: (x) => !!x.barro },
        { k: 'memoria', quien: 'Ulises', nombre: 'Memoria', cara: () => E.ulises({}), usar: () => this.memoriaUlises(), usado: (x) => !!x.memoria },
        { k: 'llamita', quien: 'Chispa', nombre: 'Llamita', cara: () => E.chispa({ cuerpo: '#67948f', panza: '#dfebd6', cuerno: '#f2c66d', cresta: '#e8907a', ala: '#92afa1' }), usar: () => this.llamitaChispa(), usado: (x) => !!x.llamitaUsada },
      ];
      return AYUDAS.filter((a) => this.ayudaDisponible(a.k, pa));
    },
    /** El botón de aliados: con una sola ayuda la usa; con varias abre el menú para elegir. */
    abrirAliados() {
      const pa = this.partida, lista = this.aliados(pa).filter((x) => !x.usado(pa));
      if (!lista.length) return;
      if (lista.length === 1) { lista[0].usar(); return; }
      const panel = $('aliados');
      if (!panel.classList.contains('oculto')) { panel.classList.add('oculto'); return; }
      panel.innerHTML = lista.map((a, i) => `<button class="aliado" data-i="${i}"><span class="atajo-cara">${a.cara()}</span><b>${esc(T(a.nombre))}</b><small>${esc(T(a.quien))}</small></button>`).join('');
      panel.classList.remove('oculto');
      panel.querySelectorAll('.aliado').forEach((b) => b.addEventListener('click', (e) => { e.stopPropagation(); panel.classList.add('oculto'); Audio.click(); lista[Number(b.dataset.i)].usar(); }));
      clearTimeout(this._tAliados); this._tAliados = setTimeout(() => panel.classList.add('oculto'), 6000);
    },
    /** Puntos que suma una ayuda (como si fueran de una palabra): al puntaje y al objetivo del piso. */
    sumarExtra(pa, pts) {
      pa.puntos += pts; pa.puntosPiso += pts;
      this.flotante(`+${pts}`);
      this.renderProgreso(); this.tween($('hud-puntos'), pa.arcade ? pa.arcade.puntajeTotal + pa.puntos : pa.puntos, 450);
      if (pa.modo === 'arcade' && !pa.superado && pa.puntosPiso >= pa.objetivo) this.objetivoLogrado();
    },
    /** El Barro de Don Hornero: pega las dos últimas palabras cortas (4 letras o menos) y valen como una larga. */
    barroHornero() {
      const pa = this.partida;
      if (!pa || pa.terminada || pa.barro || !this.ayudaDisponible('barro', pa)) return;
      const cortas = pa.encontradas.filter((w) => w.length <= 4 && !pa.ojos.has(w)).slice(-2);
      if (cortas.length < 2) { this.globo(T('Don Hornero: primero encontrá dos palabras cortas y las pego'), 'mal'); return; }
      pa.barro = true;
      const largo = Math.min(10, cortas[0].length + cortas[1].length), pts = WW.PUNTOS_POR_LARGO[largo] || 0;
      Audio.poder(); this.renderPoderes();
      this.globo(T('Don Hornero pegó {a} + {b}: valen como una de {n} (+{p})', { a: cortas[0].toUpperCase(), b: cortas[1].toUpperCase(), n: largo, p: pts }), 'wow');
      this.sumarExtra(pa, pts);
    },
    /** La Memoria de Ulises: una vez por piso, cómo termina una palabra larga que te falta. */
    memoriaUlises() {
      const pa = this.partida;
      if (!pa || pa.terminada || pa.memoria || !this.ayudaDisponible('memoria', pa)) return;
      let cands = this.faltantes().filter((w) => w.length >= 6 && w !== pa.base);
      if (!cands.length) cands = this.faltantes().filter((w) => w.length >= 5 && w !== pa.base);
      if (!cands.length) { this.globo(T('Ulises: ¡no te falta ninguna larga!'), 'wow'); return; }
      const w = azar(cands), l = w[w.length - 1];
      let idx = pa.orden.find((i) => pa.fichas[i].l === l && !this.tapada(pa, i));
      if (idx == null) idx = pa.orden.find((i) => pa.fichas[i].l === l);
      pa.memoria = { w, idx };
      Audio.poder(); this.renderFichas(); this.renderPoderes();
      this.globo(T('Ulises: hay una de {n} letras que termina con {l}', { n: w.length, l: l.toUpperCase() }), 'ok');
    },
    /** La Llamita de Chispa: la próxima palabra vale el doble. */
    llamitaChispa() {
      const pa = this.partida;
      if (!pa || pa.terminada || pa.llamitaUsada || !this.ayudaDisponible('llamita', pa)) return;
      pa.llamitaUsada = true; pa.llamita = true;
      Audio.poder(); this.renderPoderes();
      this.globo(T('Chispa: ¡tu próxima palabra vale el doble!'), 'ok');
    },
    /** La Gran Polilla tapa la lámpara: cada tanto, unos segundos sin ver las letras (se pueden tocar igual). */
    apagonAvanza(pa) {
      const ap = pa.apagon, ahora = Date.now();
      if (pa.superado) return;
      if (ap.fin && ahora >= ap.fin) { ap.fin = 0; $('fichas').classList.remove('apagon'); }
      if (!ap.fin && !ap.aviso && ahora >= ap.prox - 1200) { ap.aviso = true; $('fichas').classList.add('viento-aviso'); }
      if (!ap.fin && ahora >= ap.prox) {
        ap.aviso = false; $('fichas').classList.remove('viento-aviso');
        ap.fin = ahora + ap.dura; ap.prox = ahora + ap.cada;
        $('fichas').classList.add('apagon'); Audio.borrar();
        this.globo(pa.jefeCap === 'umbria' ? T('¡Umbrío apagó la luz!') : T('¡La Polilla tapó la lámpara! Acordate de las letras'), 'mal');
      }
    },
    /** La Ventisca: si pasan 8 segundos sin encontrar nada, se lleva 3 segundos del reloj. */
    ventiscaAvanza(pa) {
      const v = pa.ventisca, ahora = Date.now();
      if (pa.superado || !pa.deadline || pa.pacienciaHasta) return;
      if (ahora - v.ultimo >= 8000) {
        v.ultimo = ahora; pa.deadline -= 3000;
        $('hud-tiempo').classList.remove('robado'); void $('hud-tiempo').offsetWidth; $('hud-tiempo').classList.add('robado');
        Audio.borrar(); this.globo(T('La Ventisca sopló y se llevó 3 segundos'), 'mal');
      }
    },

    /** La Niebla Muda: cada 12 segundos empaña una letra libre (hasta 3 a la vez); se despejan encontrando palabras. */
    nieblaAvanza(pa) {
      const nb = pa.niebla, ahora = Date.now();
      if (pa.superado) return;
      if (!nb.aviso && ahora >= nb.prox - 1200 && nb.tapadas.length < 3) { nb.aviso = true; $('jefe-viento').classList.add('sopla'); }
      // red de seguridad: si con las letras que se ven ya no sale ninguna palabra nueva, la niebla suelta una (si no, el piso queda trabado)
      if (nb.tapadas.length && !this.quedaPalabra(pa, nb.tapadas)) {
        const i = nb.tapadas.findIndex((_, k) => this.quedaPalabra(pa, nb.tapadas.filter((__, j) => j !== k)));
        nb.tapadas.splice(i >= 0 ? i : 0, 1); this.renderFichas();
        this.globo(T('La niebla se corrió: ahí tenés letras para seguir'), 'ok');
      }
      if (ahora >= nb.prox) {
        nb.aviso = false; $('jefe-viento').classList.remove('sopla');
        // solo empaña una letra si con las que quedan a la vista todavía se puede armar alguna palabra no encontrada
        const libres = pa.orden.filter((i) => !pa.fichas[i].usada && !nb.tapadas.includes(i) && this.quedaPalabra(pa, nb.tapadas.concat(i)));
        if (nb.tapadas.length < 3 && libres.length) { nb.tapadas.push(azar(libres)); Audio.borrar(); this.renderFichas(); this.globo(T('La niebla empañó una letra: encontrá una palabra para despejarla'), 'mal'); }
        nb.prox = ahora + (nb.cada || 12000);
      }
    },
    /** ¿Con las letras sin tapar se puede armar alguna palabra que todavía no encontró? (para que la niebla nunca trabe el piso) */
    quedaPalabra(pa, tapadas) {
      // solo palabras conocidas (núcleo): una extra rara como "lui" no cuenta como salida (caso de Kensi, 13/11/2026)
      for (const w of pa.nucleo) if (!pa.encontradasSet.has(w) && this.seArma(pa, w, tapadas)) return true;
      return false;
    },
    /** ¿La palabra w sale con las fichas que no están en tapadas? */
    seArma(pa, w, tapadas) {
      const hay = {};
      pa.fichas.forEach((f, i) => { if (!tapadas.includes(i)) hay[f.l] = (hay[f.l] || 0) + 1; });
      for (const l of w) { if (!hay[l]) return false; hay[l]--; }
      return true;
    },

    /** La Paciencia de Doña Lenta: una vez por piso, el reloj se queda quieto 10 segundos. */
    pacienciaLenta() {
      const pa = this.partida;
      if (!pa || pa.terminada || !pa.deadline || pa.paciencia || !this.ayudaDisponible('paciencia', pa)) return;
      pa.paciencia = true; pa.pacienciaHasta = Date.now() + 10000; pa.pacienciaResto = Math.max(0, pa.deadline - Date.now());
      $('hud-tiempo').classList.add('congelado');
      Audio.poder(); this.renderPoderes();
      this.globo(T('Doña Lenta: tranqui, el reloj espera 10 segundos'), 'ok');
    },

    /** El Viento Ladrón sopla cada 20 segundos: avisa un segundo antes y tapa una letra libre durante 6 segundos. */
    rafaga(pa) {
      const r = pa.rafaga, ahora = Date.now();
      if (pa.superado) return;
      if (r.idx != null && ahora >= r.fin) { r.idx = null; this.renderFichas(); }
      if (r.idx == null && !r.aviso && ahora >= r.prox - 1200) { r.aviso = true; $('fichas').classList.add('viento-aviso'); $('jefe-viento').classList.add('sopla'); }
      if (r.idx == null && ahora >= r.prox) {
        r.aviso = false; $('fichas').classList.remove('viento-aviso'); $('jefe-viento').classList.remove('sopla');
        const libres = pa.orden.filter((i) => !pa.fichas[i].usada);
        if (libres.length) { r.idx = azar(libres); r.fin = ahora + 6000; Audio.borrar(); this.renderFichas(); this.globo(T('¡Ráfaga! El viento te tapó una letra'), 'mal'); }
        r.prox = ahora + (r.cada || 20000);
      }
    },

    /** El Atajo de Tomillo: una vez por piso, marca la primera letra de una palabra larga que te falta. */
    atajoTomillo() {
      const pa = this.partida;
      if (!pa || pa.terminada || !this.ayudaDisponible('atajo', pa) || pa.atajo) return;
      // la palabra base no: sería regalar la más larga
      let cands = this.faltantes().filter((w) => w.length >= 6 && w !== pa.base);
      if (!cands.length) cands = this.faltantes().filter((w) => w.length >= 5 && w !== pa.base);
      if (!cands.length) { this.globo(T('Tomillo: ¡no te falta ninguna larga!'), 'wow'); return; }
      // con niebla, mejor una que se pueda armar con las letras que se ven
      if (pa.niebla && pa.niebla.tapadas.length) { const vis = cands.filter((x) => this.seArma(pa, x, pa.niebla.tapadas)); if (vis.length) cands = vis; }
      const w = azar(cands);
      let idx = pa.orden.find((i) => pa.fichas[i].l === w[0] && !this.tapada(pa, i));
      if (idx == null) idx = pa.orden.find((i) => pa.fichas[i].l === w[0]);
      pa.atajo = { w, idx };
      Audio.poder();
      this.renderFichas(); this.renderPoderes();
      this.globo(T('Tomillo: hay una de {n} letras que empieza con {l}', { n: w.length, l: w[0].toUpperCase() }), 'ok');
    },

    /** El cartel del capítulo con las letras que ya volvieron (la última que volvió, con brillo). */
    cartelCap(id, hechos, nueva) {
      const C = this.datosCap(id);
      if (C.hilo === 'iconos') {
        return `<div class="cartel-cap flores hilo-${C.id}" data-no-t>${Array.from({ length: C.pisos }, (_, i) => `<span class="${i < hechos ? (nueva && i === hechos - 1 ? 'nueva' : '') : 'falta'}">${WWCampanas.hiloIcono(C.id, i < hechos)}</span>`).join('')}</div>`;
      }
      const pal = window.WWCampanas && WWCampanas.palabra ? WWCampanas.palabra(C.palabraHilo || 'camino') : 'CAMINO';
      const n = pal.length, ve = Math.round(hechos * n / C.pisos), antes = nueva ? Math.round((hechos - 1) * n / C.pisos) : ve;
      return `<div class="cartel-cap" data-no-t aria-label="${esc(pal)}">${pal.split('').map((l, i) => `<span class="${i < ve ? (i >= antes ? 'nueva' : '') : 'falta'}">${i < ve ? l : ''}</span>`).join('')}</div>`;
    },

    /** Entrar al capítulo desde el libro: la historia la primera vez, después dónde quedaste. */
    entrarCapitulo(id) {
      const C = this.datosCap(id); if (!C) return;
      const c = this.capitulo(id), primera = !c.visto;
      if (primera) { c.visto = true; Estado.guardar(); }
      const tanda = this.tandaCap(id), sig = c.terminado ? 1 : tanda.avance + 1;
      const texto = c.terminado ? T('Ya lo terminaste. Podés jugarlo de nuevo: no suma monedas.')
        : primera ? `${T(C.historia)} ${T(C.ayudaTexto)}`
          : sig === C.pisos ? T('Te falta el último: {j}.', { j: T(C.jefe) }) : sig === 1 && (c.mejorPiso || 0) > 0 ? T('El capítulo vuelve a empezar: ya conocés el camino.') : T('Vas por el piso {n} de {t}.', { n: sig, t: C.pisos });
      this.modal(`<h3>${esc(T(C.n).toUpperCase())}</h3><div class="novedad-ilu">${WWCampanas.escena(id, !!c.terminado)}</div>${this.cartelCap(id, c.terminado ? C.pisos : sig - 1)}<p>${esc(texto)}</p><p class="cap-tanda">${c.terminado ? '' : WWIconos.html('corazon').repeat(tanda.vidas) + WWIconos.html('corazonVacio').repeat(CONFIG.arcade.vidas - tanda.vidas)}${this.estrellasDe(c) ? ` <span class="cap-estrellas">${WWIconos.html('estrella')} ${esc(T('{n} de {t} estrellas', { n: this.estrellasDe(c), t: C.pisos * 3 }))}</span>` : ''}</p>`, [
        { texto: c.terminado ? T('Jugar de nuevo') : sig === C.pisos ? T('Enfrentar {x}', { x: T(C.contra) }) : T('Jugar el piso {n}', { n: sig }), clase: 'btn-primario', accion: () => this.nuevaPartida('arcade', { cap: id, piso: sig, vidas: c.terminado ? CONFIG.arcade.vidas : tanda.vidas }) },
      ], { cerrar: true });
    },

    /** Después de cada piso: vuelven letras al cartel y sigue el próximo (o el final). */
    siguienteCap(pa) {
      const a = pa.arcade, C = this.datosCap(a.cap);
      if (a.piso >= C.pisos) return this.finCap(pa);
      const sig = a.piso + 1;
      this.modal(`<h3>${esc(T(C.vuelve))}</h3><div class="novedad-ilu">${WWCampanas.escena(a.cap, false)}</div>${this.cartelCap(a.cap, a.piso, true)}<p>${esc(sig === C.pisos ? T('Ahora sí: {j} te espera en el piso {n}.', { j: T(C.jefe), n: sig }) : T('Piso {n} de {t}.', { n: sig, t: C.pisos }))} ${WWIconos.html('corazon').repeat(a.vidas)}</p>`, [
        { texto: sig === C.pisos ? T('Enfrentar {x}', { x: T(C.contra) }) : T('Jugar el piso {n}', { n: sig }), clase: 'btn-primario', accion: () => this.nuevaPartida('arcade', { cap: a.cap, piso: sig, continuar: true }) },
        { texto: T('Seguir después'), clase: 'btn-secundario', accion: () => this.cerrarCap(pa) },
      ]);
    },

    /** El final del capítulo: el cartel completo, el lugar liberado y Tomillo que se suma. */
    finCap(pa) {
      const a = pa.arcade, C = this.datosCap(a.cap), c = this.capitulo(a.cap);
      const primeraVez = !c.festejado; c.festejado = true;
      // el que sigue queda abierto (y no hace falta avisarlo aparte)
      const sigCap = primeraVez ? WWCampanas.CAPITULOS.find((x) => x.jugable && x.requiere === a.cap) : null;
      if (sigCap) Estado.perfil.vistos = Object.assign({}, Estado.perfil.vistos, { ['cap_' + sigCap.id]: true });
      Estado.guardar();
      const pal = window.WWCampanas && WWCampanas.palabra ? WWCampanas.palabra(C.palabraHilo || 'camino') : 'CAMINO';
      this.confeti(120); Audio.victoria();
      this.modal(`<h3>${esc(T('¡{a} COMPLETO!', { a: T(C.ante).toUpperCase() }))}</h3><div class="novedad-ilu">${WWCampanas.escena(a.cap, true)}</div>${this.cartelCap(a.cap, C.pisos)}<p>${esc(T(C.final, { w: pal }))}</p>${primeraVez ? `<p><b>${esc(T(C.suma))}</b> ${esc(T(C.sumaTexto))}</p>` : ''}${sigCap ? `<p>${esc(T('Ya se abrió el capítulo que sigue: {c}.', { c: T(sigCap.n) }))}</p>` : ''}`, [
        { texto: T('Volver al Gran Ceibo'), clase: 'btn-primario', accion: () => this.cerrarCap(pa) },
      ]);
    },

    /** Se cierra la tanda del capítulo (terminó, se quedó sin vidas o salió): XP de lo nuevo y vuelta al libro. */
    cerrarCap(pa) {
      const p = Estado.perfil, a = pa.arcade;
      if (a.cerrada) return;
      a.cerrada = true; clearTimeout(this._tModalPiso);
      if (!pa.terminada) { pa.terminada = true; clearInterval(pa.timer); }
      if (window.WWMetricas) WWMetricas.marcar(WW.claveDia(), CONFIG.version, 'torre');
      const nuevos0 = a.puntosNuevos || 0;
      const xp = Math.round(nuevos0 * 0.45 + (a.pisosNuevos || 0) * 8 + Math.max(0, a.puntajeTotal - nuevos0) * 0.05);
      p.stats.partidas += 1;
      Estado.sumarXp(xp);
      const nuevos = Logros.evaluar(p, { tipo: 'capitulo', cap: a.cap });
      if (nuevos.length) Estado.sumarMonedas(5 * nuevos.length);
      Estado.guardar();
      $('modal').classList.add('oculto');
      this.ponerLugar(null);   // de vuelta al bosque (el fondo del capítulo no se queda en el árbol)
      this.verArbol();
      const sinVidas = a.vidas <= 0 && !this.capitulo(a.cap).terminado;
      if (xp || sinVidas) this.toast(`<div><b>${xp ? `+${xp} XP` : esc(T(this.datosCap(a.cap).n))}</b>${sinVidas ? `<br><small>${esc(T('El capítulo vuelve a empezar: ya conocés el camino.'))}</small>` : ''}</div>`);
      this.anunciarLogros(nuevos);
    },

    // ============================================================ El Gran Ceibo (v2.70, beta; docs/ARBOL-DISENO.md)
    // Reemplaza a la Torre: un árbol sin techo que Silabo sube nivel por nivel. Cada nivel es una partida suelta del motor
    // arcade (arcade.arbol), sin subida ni tanda: se gana o se pierde ese nivel. El mapa vive en game/js/mapa-arbol.js
    // (WWMapaArbol); las reglas puras (vidas, objetivo, anuncios, migración, fusión) en game/js/arbol.js (WWArbol).
    arbol() { return WWArbol.asegurar(Estado.perfil, IDIOMA_DATOS); },
    /** Lo del árbol que es del mago y no del idioma: vidas, nivel a medias, niveles de hoy, anuncio y novedad (perfil.arbol). */
    raizArbol() { return WWArbol.asegurar(Estado.perfil); },
    vidasArbol() { return WWArbol.vidas(this.raizArbol().vidas, Date.now()); },
    /** mm:ss hasta la próxima vida. */
    relojVida(ms) { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
    /**
     * La regla de un nivel que repite base (WWArbol.variante, docs/ARBOL-LARGO.md), con sus textos: null si el nivel tiene
     * palabra nueva. El núcleo y el total salen de las palabras que valen con la regla, así el objetivo sigue siendo justo.
     */
    varianteArbol(n, base, nucleo) {
      const v = window.WW_ARBOL && WWArbol.variante(n, WW_ARBOL.length, base, nucleo, { familia: (w) => this.dic.familia(w), puntos: (w) => WW.puntosPalabra(w, base) });
      if (!v) return null;
      const L = (v.letra || v.vocal || '').toUpperCase();
      return Object.assign(v, {
        cinco: { icono: '🖐️', titulo: T('Solo 5 letras o más'), texto: T('Las palabras cortas no valen en este nivel') },
        dorada: { icono: '✨', titulo: T('Letra dorada: {l}', { l: L }), texto: T('Las palabras con la {l} valen triple', { l: L }) },
        sinVocal: { icono: '🌫️', titulo: T('Sin la {l}', { l: L }), texto: T('La {l} quedó tapada: armá palabras sin ella', { l: L }) },
        reloj: { icono: '⏳', titulo: T('Reloj corto'), texto: T('Menos tiempo y un objetivo un poco más bajo') },
      }[v.id]);
    },
    /** El cartelito de la regla arriba del escenario (solo en los niveles con variante). */
    pintarVariante(pa) {
      const el = $('variante-chip');
      if (!el) return;
      const v = pa && pa.variante;
      el.classList.toggle('oculto', !v);
      el.innerHTML = v ? `<b>${esc(v.titulo)}</b><small>${esc(v.texto)}</small>` : '';
      if (v) el.dataset.v = v.id; else delete el.dataset.v;
    },
    /** El fondo mientras se juega un nivel: el lugar de su estación (o el del jefe que toca). */
    lugarArbol(n, capJefe) {
      if (capJefe) return { id: capJefe.lugar || capJefe.id };
      return { id: { invierno: 'cumbre', primavera: 'pradera', verano: 'laguna', otono: 'pueblito' }[WWArbol.ubicar(n).estacion] || 'pradera' };
    },

    /** La pantalla del Gran Ceibo. opc.de: el nivel recién ganado (Silabo camina al siguiente); opc.carteles: después. */
    verArbol(opc) {
      if (this.sinMago()) return;
      opc = opc || {};
      const p = Estado.perfil, M = window.WWMapaArbol;
      if (!M || !window.WWArbol) return this.irMenu();
      if (WWArbol.migrarTorre(p, IDIOMA_DATOS)) Estado.guardar();
      this.revisarNivelDejado();
      if (!M.montado) M.montar($('p-arbol'), this.accionesMapa());
      this.ponerLugar(null);
      this.mostrar('p-arbol');
      const de = opc.de || 0;
      M.pintar(this.datosMapa(), { centrar: true, recien: de ? de + 1 : 0 });
      this._arbolVez = (this._arbolVez || 0) + 1;
      const vez = this._arbolVez, sigue = () => this.pantalla === 'p-arbol' && this._arbolVez === vez;
      const despues = () => {
        if (!sigue()) return;
        this.verCarteles(opc.carteles || [], () => {
          if (!sigue()) return;
          if (this.nivelPendiente) { const n = this.nivelPendiente; this.nivelPendiente = 0; this.anunciarNivel(n); return; }
          this.introArbol();
        });
      };
      if (de) { Audio.poder(); M.subir(de).then(despues); } else despues();
      this.cargarAmigosArbol();
    },
    /** Lo que dibuja el mapa. */
    datosMapa() {
      const p = Estado.perfil, a = this.arbol(), pase = this.tienePase();
      return { hecho: a.nivel, estrellas: a.estrellas, totalEstrellas: WWArbol.totalEstrellas(a), vidas: this.vidasArbol(), pase,
        paleta: p.sombrero, nivelMago: p.nivel, amigos: this._amigosArbol || [], retar: this.retoDisponible(), especiales: this.especialesArbol() };
    },
    accionesMapa() {
      return {
        atras: () => { Audio.click(); this.irMenu(); },
        vidas: () => { Audio.click(); this.infoVidas(); },
        jugar: () => this.jugarNivel(),
        nivel: (n) => {
          const a = this.arbol();
          if (n === a.nivel + 1) return this.jugarNivel(n);
          Audio.click();
          if (n > a.nivel + 1) return this.toast(`<div>${esc(T('Primero pasá el nivel {n}', { n: a.nivel + 1 }))}</div>`);
          // un nivel ya pasado se puede repetir: suma solo las estrellas nuevas
          const est = a.estrellas[n] || 0;
          this.modal(`<h3>${esc(T('NIVEL {n}', { n }))}</h3><div class="estrellas-piso">${[1, 2, 3].map((i) => `<span class="${i <= est ? 'on' : ''}">${WWIconos.html('estrella')}</span>`).join('')}</div><p>${esc(T('Ya lo pasaste. Si lo repetís, solo suman las estrellas nuevas.'))}</p>`, [
            { texto: T('Ahora no'), clase: 'btn-secundario' },
            { texto: T('Jugarlo de nuevo'), clase: 'btn-primario', accion: () => this.jugarNivel(n) },
          ]);
        },
        personaje: (r, id) => {
          Audio.click();
          const M = WWMapaArbol, P = M.PJ[id], a = this.arbol(), hecha = (r + 1) * 5 <= a.nivel, alcanzada = r * 5 + 1 <= a.nivel + 1;
          const txt = hecha ? T('Gracias por pasar. ¡Nos vemos más arriba!') : alcanzada ? T('Terminá esta rama y te doy un regalo para el camino.') : T('Más arriba te espera alguien. Seguí subiendo.');
          this.modal(`<div class="ar-modal-fig${alcanzada ? '' : ' sombra'}">${M.pjSvg(id)}</div><h3>${esc(alcanzada && P ? T(P.n).toUpperCase() : '?')}</h3><p>${esc(txt)}</p>`, [{ texto: T('¡Dale!'), clase: 'btn-primario' }]);
        },
        jefe: (r, id) => {
          Audio.click();
          const C = this.datosCap(id), M = WWMapaArbol, n = (Math.floor(r / 6) + 1) * 30, vencido = this.arbol().nivel >= n;
          this.modal(`<div class="ar-modal-fig">${M.jefeSvg(id)}</div><h3>${esc(C ? T(C.jefe).toUpperCase() : '')}</h3><p>${esc(vencido ? T('Ya le ganaste en el nivel {n}.', { n }) : T('Te espera en el nivel {n}.', { n }))}</p>${C ? `<p class="modal-nota">${esc(T(C.reglaJefe))}</p>` : ''}`, [{ texto: T('Entendido'), clase: 'btn-primario' }]);
        },
        especial: (id) => { Audio.click(); this.abrirEspecial(id); },
        amigo: (a) => { if (!a) return; Audio.click(); this.toast(`${WWIconos.html('amigos')}<div><b data-no-t>${esc(a.nombre)}</b><br><small>${esc(T('Va por el nivel {n} del Gran Ceibo', { n: a.nivel }))}</small></div>`); },
        retar: (a) => { if (!a) return; Audio.click(); this.abrirRetar({ pest: 'amigos', para: [{ amigo: a.amigo, nombre: a.nombre }], entrada: 'arbol' }); },
        reloj: () => (this.pantalla === 'p-arbol' ? this.vidasArbol() : null),
        cosquillas: () => { this.ultimaAccion = Date.now(); if (Estado.perfil) Estado.perfil.stats.cosquillas = (Estado.perfil.stats.cosquillas || 0) + 1; },   // como tocar a Silabo en el inicio
      };
    },
    /** Los capítulos de Aventura, en las ramas especiales de cada cambio de estación (con el Pase; sin él, se ve lo que llevás). */
    especialesArbol() {
      const C = window.WWCampanas;
      if (!C) return [];
      const pase = this.tienePase();
      return C.CAPITULOS.filter((c) => c.jugable).map((c) => {
        const k = this.capitulo(c.id), abiertoCap = !c.requiere || !!this.capitulo(c.requiere).terminado;
        return { id: c.id, n: T(c.n), ante: T(c.ante), hechos: k.terminado ? c.pisos : this.tandaCap(c.id).avance, total: c.pisos,
          est: this.estrellasDe(k), abierto: pase && abiertoCap, terminado: !!k.terminado };
      });
    },
    /** Una rama especial: con el Pase entra al capítulo; sin él, lo que llevás hecho y de qué se trata. */
    abrirEspecial(id) {
      const C = this.datosCap(id);
      if (!C) return;
      const k = this.capitulo(id), hechos = k.terminado ? C.pisos : this.tandaCap(id).avance, est = this.estrellasDe(k);
      if (this.tienePase()) {
        if (C.requiere && !this.capitulo(C.requiere).terminado) return this.toast(`<div>${esc(T('Primero terminá {c}', { c: T(this.datosCap(C.requiere).n) }))}</div>`);
        return this.entrarCapitulo(id);
      }
      // sin el Pase se ve lo que llevás (antes el libro decía solo "con el Pase" aunque ya lo hubieras jugado)
      const vende = this.playBilling || this.pagoWebDisponible();
      this.modal(`<h3>${esc(T(C.n).toUpperCase())}</h3><div class="novedad-ilu">${WWCampanas.escena(id, !!k.terminado)}</div><p>${esc(T(C.p))}</p>
        ${hechos || est ? `<p class="cap-tanda"><span>${esc(T('Llevás {h} de {t} pisos', { h: hechos, t: C.pisos }))}</span>${est ? ` <span class="cap-estrellas">${WWIconos.html('estrella')} ${est}</span>` : ''}</p>` : ''}
        <p>${esc(T('Los capítulos se juegan con el Pase de Mago. Lo que ya hiciste queda guardado.'))}</p>`, [
        { texto: T('Después'), clase: 'btn-secundario' },
        vende ? { texto: T('Conocé el Pase de Mago'), clase: 'btn-primario', accion: () => this.avisoPase() } : null,
      ].filter(Boolean), { cerrar: true });
    },
    /** Los amigos en el árbol (de la base; sin señal o sin cuenta, el mapa se ve igual sin ellos). */
    cargarAmigosArbol() {
      const S = window.WWArbolSocial;
      if (!S || !S.arbol || !S.arbol.amigos) return;
      let pr;
      try { pr = S.arbol.amigos(this.claveNube()); } catch (e) { return; }
      Promise.resolve(pr).then((l) => {
        if (!Array.isArray(l) || this.pantalla !== 'p-arbol') return;
        // cada amigo, parado en el nivel que le toca jugar (como Silabo)
        const lista = l.filter((x) => x && x.amigo && Number.isFinite(Number(x.nivel))).slice(0, 60)
          .map((x) => ({ amigo: x.amigo, nombre: String(x.nombre || 'Mago').slice(0, 24), nivel: Math.max(1, (Number(x.nivel) | 0) + 1) }));
        if (JSON.stringify(lista) === JSON.stringify(this._amigosArbol || [])) return;
        this._amigosArbol = lista;
        WWMapaArbol.pintar(this.datosMapa());
      }).catch(() => { /* sin señal: sin amigos en el mapa */ });
    },
    /** El nivel sube a la base (ranking y amigos). Sin señal queda en la cola de arbol-social.js; nunca molesta. */
    subirArbol() {
      const S = window.WWArbolSocial, p = Estado.perfil, a = p && window.WWArbol && WWArbol.de(p, IDIOMA_DATOS);
      if (!S || !S.arbol || !a || !(a.nivel > 0)) return;
      try { const r = S.arbol.subir(this.claveNube(), p.nombre, { nivel: a.nivel, estrellas: WWArbol.totalEstrellas(a) }); if (r && r.catch) r.catch(() => {}); } catch (e) { /* queda para después */ }
    },
    /** La primera vez en el árbol (mago nuevo): qué es, en un cartel. Los que venían de la Torre lo vieron en la novedad. */
    introArbol() {
      const p = Estado.perfil;
      if ((p.vistos && p.vistos.arbolIntro) || !$('modal').classList.contains('oculto')) return;
      p.vistos = Object.assign({}, p.vistos, { arbolIntro: true }); Estado.guardar();
      this.modal(`<h3>${esc(T('EL GRAN CEIBO'))}</h3><div class="modal-silabo" data-pose="happy"></div><p data-no-t>${T('Un árbol que <b>no tiene techo</b>. Cada nivel pide un puntaje; si llegás, subís uno.')}</p><p data-no-t>${T('Tenés <b>3 vidas</b> que se recargan solas. Perder gasta una, pero <b>nunca bajás de nivel</b>.')}</p>`, [
        { texto: T('¡A subir!'), clase: 'btn-primario' },
      ]);
    },

    /** Vidas: cuántas hay, cuándo vuelve la próxima y, con el Pase, que no se gastan. */
    infoVidas() {
      if (this.tienePase()) {
        this.modal(`<h3>${esc(T('VIDAS SIN LÍMITE'))}</h3><div class="ar-vidas-modal">${WWIconos.html('corazon')}<b class="ar-infinito">∞</b></div><p>${esc(T('Con el Pase de Mago, perder un nivel no gasta vidas.'))}</p>`, [{ texto: T('¡Genial!'), clase: 'btn-primario' }]);
        return;
      }
      const v = this.vidasArbol(), max = WWArbol.CONFIG.vidas.max;
      if (v.n <= 0) return this.sinVidasArbol();
      this.modal(`<h3>${esc(T('TUS VIDAS'))}</h3><div class="ar-vidas-modal">${WWIconos.html('corazon').repeat(v.n)}${WWIconos.html('corazonVacio').repeat(max - v.n)}</div>
        <p>${esc(T('Perder un nivel gasta una vida. Se recargan solas, una cada 30 minutos, y nunca bajás de nivel.'))}</p>
        ${v.n < max ? `<p>${esc(T('La próxima vida llega en {t}', { t: this.relojVida(v.proxima) }))}</p>` : ''}`, [{ texto: T('Entendido'), clase: 'btn-primario' }]);
    },
    /** Sin vidas: cuándo vuelve la próxima (con reloj) y, el día que existan los anuncios, un video por una vida. */
    sinVidasArbol(antes) {
      const n = this.arbol().nivel + 1, vende = this.playBilling || this.pagoWebDisponible();
      const A = window.WWAnuncios, video = !!(A && A.disponible()), p = Estado.perfil;
      // mientras vuelve la vida, algo para jugar: el desafío de hoy si falta, si no una práctica (sin culpa, sin apuro)
      const mientras = !(p.diarios && p.diarios[K(this.hoy)]) ? [T('Mientras tanto: el desafío de hoy'), () => this.jugarDiario()]
        : this.libresQuedan() > 0 ? [T('Mientras tanto: una partida libre'), () => this.mostrar('p-practica')] : null;
      // v2.72 (lab/retencion-arbol.html, E): avisar cuando vuelvan todas (mismo push que el recordatorio, sin prender el diario)
      const R = window.WWRecordatorio, va = this.vidasArbol(), cadaMs = WWArbol.CONFIG.vidas.cadaMs;
      const llenas = Date.now() + va.proxima + Math.max(0, WWArbol.CONFIG.vidas.max - 1 - va.n) * cadaMs;
      const avisar = !this.tienePase() && R && R.disponible() && !R.pideInstalar() && Notification.permission !== 'denied' && !R.vidasPedido();
      const hora = (ms) => new Date(ms).toLocaleTimeString(IDIOMA_DATOS === 'en' ? 'en-US' : IDIOMA_DATOS === 'pt' ? 'pt-BR' : 'es-AR', { hour: '2-digit', minute: '2-digit' });
      if (avisar) this.evento('vidas_aviso', { dato: 'ofrecido' });
      this.modal(`<h3>${esc(T('SIN VIDAS POR AHORA'))}</h3><div class="modal-silabo" data-pose="sad"></div>${antes || ''}
        <div class="ar-vidas-modal">${WWIconos.html('corazonVacio').repeat(WWArbol.CONFIG.vidas.max)}</div>
        <p>${esc(T('Las vidas vuelven solas, una cada 30 minutos. El nivel {n} te espera.', { n }))}</p>
        <p class="modal-nota">${esc(T('La próxima vida llega en'))}</p><div class="ar-reloj-vida" id="ar-reloj-vida" data-no-t>${this.relojVida(this.vidasArbol().proxima)}</div>
        ${avisar ? `<button class="btn btn-secundario ar-avisar" id="ar-avisar">${esc(T('Avisame cuando vuelvan'))}</button>` : ''}
        ${mientras ? `<button class="btn-link-cuenta" id="ar-mientras">${esc(mientras[0])}</button>` : ''}
        ${video && vende && !this.tienePase() ? `<button class="btn-link-cuenta" id="ar-pase">${esc(T('Vidas sin límite con el Pase'))}</button>` : ''}`, [
        { texto: T('Volver al mapa'), clase: video || vende ? 'btn-secundario' : 'btn-primario', accion: () => { if (this.pantalla !== 'p-arbol') this.verArbol(); } },
        video ? { texto: T('Ver un video: +1 vida'), clase: 'btn-primario', accion: () => A.conPremio('vida').then((r) => {
          if (!r || !r.premio) return;
          const a = this.raizArbol(); a.vidas = WWArbol.sumar(a.vidas, 1, Date.now()); Estado.guardar();
          this.toast(`${WWIconos.html('corazon')}<div><b>${esc(T('¡Una vida más!'))}</b></div>`, 'logro');
          if (this.pantalla === 'p-arbol') WWMapaArbol.pintar(this.datosMapa());
        }) } : null,
        !video && vende && !this.tienePase() ? { texto: T('Vidas sin límite con el Pase'), clase: 'btn-primario', accion: () => this.avisoPase() } : null,
      ].filter(Boolean));
      if (mientras) $('ar-mientras').addEventListener('click', () => { Audio.click(); $('modal').classList.add('oculto'); mientras[1](); });
      if (avisar) $('ar-avisar').addEventListener('click', async () => {
        Audio.click();
        const b = $('ar-avisar'); b.disabled = true;
        this.evento('vidas_aviso', { dato: 'si' });
        const r = await R.avisarVidas(llenas, n);
        if (r === 'ok') {
          this.evento('vidas_aviso', { dato: 'ok' });
          b.outerHTML = `<p class="modal-nota ar-avisado">${esc(T('Listo: te aviso cuando vuelvan, a las {h}.', { h: hora(llenas) }))}</p>`;
        } else {
          if (r === 'denegado') this.evento('vidas_aviso', { dato: 'no' });
          b.disabled = false;
          this.toast(`<div>${esc(T(r === 'denegado' ? 'Sin permiso para avisarte. Se puede activar en los ajustes del celular.' : 'No se pudo ahora. Probá en un rato.'))}</div>`);
        }
      });
      if ($('ar-pase')) $('ar-pase').addEventListener('click', () => { Audio.click(); this.avisoPase(); });
      clearInterval(this._relojVida);
      this._relojVida = setInterval(() => {
        const el = $('ar-reloj-vida');
        if (!el || $('modal').classList.contains('oculto')) { clearInterval(this._relojVida); return; }
        const v = this.vidasArbol();
        el.textContent = v.n > 0 ? T('¡Ya volvió una vida!') : this.relojVida(v.proxima);
        if (v.n > 0) {
          clearInterval(this._relojVida);
          // volvió una vida con el cartel abierto: el botón para jugar aparece ahí mismo
          const fila = $('modal-caja').querySelector('.fila:last-child');
          if (fila && !$('ar-jugar-ya')) {
            fila.querySelectorAll('.btn-primario').forEach((x) => x.classList.replace('btn-primario', 'btn-secundario'));
            const bt = document.createElement('button');
            bt.className = 'btn btn-primario'; bt.id = 'ar-jugar-ya'; bt.textContent = T('Jugar el nivel {n}', { n });
            bt.addEventListener('click', () => { $('modal').classList.add('oculto'); this.jugarNivel(n); });
            fila.appendChild(bt);
            Audio.moneda();
          }
        }
      }, 1000);
    },

    /** Jugar un nivel desde el mapa (o "seguir al siguiente"). Sin vidas (y sin el Pase), el cartel de vidas. */
    jugarNivel(n) {
      if (this.sinMago()) return;
      const a = this.arbol(), sig = a.nivel + 1;
      n = Math.max(1, Math.min(sig, n || sig));
      // doble toque: mientras arranca un nivel, el segundo toque no abre otro (al terminar el nivel se libera)
      const pa0 = this.partida;
      if (this._entrandoNivel && Date.now() - this._entrandoNivel < 1200 && pa0 && !pa0.terminada) return;
      if (!this.tienePase() && this.vidasArbol().n <= 0) return this.sinVidasArbol();
      this._entrandoNivel = Date.now();
      Audio.click();
      this.nuevaPartida('arcade', { arbol: true, nivel: n });
    },
    /**
     * Al arrancar un nivel: las vidas de ahora en el HUD y la marca de "jugando" (si se cierra la app, cuenta como intento;
     * si ya había llegado al objetivo, arbolMarca lo anota y al volver el nivel queda ganado).
     */
    arbolEmpieza(pa) {
      const a = this.raizArbol(), pase = this.tienePase();
      pa.arcade.pase = pase;
      pa.arcade.vidas = pase ? CONFIG.arcade.vidas : Math.max(1, this.vidasArbol().n);
      a.enJuego = { nivel: pa.arcade.piso, t: Date.now(), idioma: IDIOMA_DATOS };
      Estado.guardar();
      if (window.WWRecordatorio) WWRecordatorio.cancelarVidas();   // volvió a jugar: el aviso de vidas ya no hace falta
    },
    /** Con el objetivo cumplido (y después de cada palabra): lo que lleva queda en enJuego, por si se cierra la app. */
    arbolMarca(pa) {
      const a = this.raizArbol(), e = a.enJuego;
      if (!e || pa.terminada || !pa.superado || Number(e.nivel) !== pa.arcade.piso) return;
      const propias = pa.nEnc - [...pa.ojos].filter((w) => pa.nucleo.has(w)).length;
      Object.assign(e, { superado: true, puntos: pa.puntos, puntosPiso: pa.puntosPiso, objetivo: pa.objetivo, jefe: !!pa.jefe, est: this.estrellasPiso(pa), propias, total: pa.total });
      Estado.guardar();
    },
    /**
     * Un nivel que quedó a medias (se cerró la app): cuenta como intento, una sola vez. Si ya había llegado al objetivo,
     * no: el nivel queda ganado con lo que llevaba (estrellas, XP y monedas como si lo hubiera terminado).
     */
    revisarNivelDejado() {
      const p = Estado.perfil, a = p && p.arbol;
      if (!a || !a.enJuego) return;
      const pa = this.partida;
      if (pa && !pa.terminada && pa.arcade && pa.arcade.arbol) return;   // se está jugando ahora
      const e = a.enJuego, n = Number(e.nivel) || this.arbol().nivel + 1;
      a.enJuego = null;
      if (e.superado) {
        const idioma = typeof e.idioma === 'string' && e.idioma ? e.idioma : 'es';
        const r = this.acreditarNivel({ n, idioma, puntos: Number(e.puntos) || 0, puntosPiso: Number(e.puntosPiso) || 0, objetivo: Number(e.objetivo) || 0, jefe: !!e.jefe, est: Math.min(3, Math.max(1, Number(e.est) || 1)), rest: 0 });
        const logros = this.logrosNivel({ propias: Number(e.propias) || 0, total: Number(e.total) || 0 });
        Estado.guardar();
        this.evento('arbol_nivel', { modo: 'arbol', dato: n, palabras: Number(e.propias) || 0 });
        if (r.subio && idioma === IDIOMA_DATOS) this.subirArbol();
        setTimeout(() => { this.toast(`<div>${esc(T('El nivel {n} que dejaste con el objetivo cumplido quedó ganado.', { n }))}</div>`); this.anunciarLogros(logros); }, 700);
        return;
      }
      if (!this.tienePase() && WWArbol.gastaVida(n)) { const g = WWArbol.gastar(a.vidas, Date.now()); if (g) a.vidas = g; }
      Estado.guardar();
      this.evento('arbol_corte', { modo: 'arbol', dato: n });
      setTimeout(() => this.toast(`<div>${esc(T('El nivel {n} que dejaste a medias contó como intento.', { n }))}</div>`), 700);
    },

    /** Se ganó un nivel: estrellas, monedas y XP (solo la primera vez), regalo de rama, y el resumen. */
    nivelGanado(motivo) {
      const pa = this.partida, p = Estado.perfil;
      if (!pa || pa.terminada) return;
      pa.terminada = true; clearInterval(pa.timer);
      this.limpiarSeleccion();
      const n = pa.arcade.piso, ahora = Date.now();
      const rest = motivo === 'tiempo' || !pa.deadline ? 0 : Math.max(0, Math.round((pa.deadline - ahora) / 1000));
      const r = this.acreditarNivel({ n, idioma: IDIOMA_DATOS, puntos: pa.puntos, puntosPiso: pa.puntosPiso, objetivo: pa.objetivo, jefe: !!pa.jefe, est: this.estrellasPiso(pa), rest });
      pa.monedasGanadas += r.bonusMonedas;
      this.anotarTiempo(pa);
      if (window.WWMetricas) WWMetricas.marcar(WW.claveDia(), CONFIG.version, 'torre');
      this.evento('arbol_nivel', Object.assign(this.datosPartida(pa), { dato: n }));
      Estado.guardar();
      if (r.subio) this.subirArbol();
      this.limpiarEfectos();
      if (motivo === 'tiempo') { Audio.campana(); this.globo(T('¡Tiempo! Nivel cerrado'), 'wow'); }
      else if (motivo === 'completa') { Audio.victoria(); this.confeti(60); }
      this.magos.juego.animar('happy', 1500);
      // los logros se anuncian después del resumen y los carteles: si salían ahora tapaban los botones del resumen
      const logros = this.logrosNivel({ propias: pa.nEnc - [...pa.ojos].filter((w) => pa.nucleo.has(w)).length, total: pa.total });
      if (logros.length) Estado.guardar();
      const info = Object.assign(r, { logros, pa });
      pa.arbolInfo = info;
      this._tModalPiso = setTimeout(() => this.resumenNivel(info), motivo === 'subir' ? 350 : 1100);
    },
    /**
     * Los logros de un nivel ganado: los de altura (tipo piso) y los de fin de partida (todas las palabras, 20, 30), que la
     * Torre evaluaba al cerrar la subida y el árbol, que no tiene subida, había dejado de dar. Como en la Torre, 5 monedas
     * por cada logro de partida. Logros.evaluar los marca al darlos: nunca salen dos veces. c = { propias (sin el ojo), total }.
     */
    logrosNivel(c) {
      const p = Estado.perfil, piso = Logros.evaluar(p, { tipo: 'piso' });
      const fin = Logros.evaluar(p, { tipo: 'fin', encontradas: c.propias, total: c.total, modo: 'arcade' });
      if (fin.length) Estado.sumarMonedas(5 * fin.length);
      return piso.concat(fin);
    },
    /**
     * Lo que da ganar un nivel, sin pantalla: estrellas, monedas y XP (solo la primera vez), regalo de rama, misión y jefes.
     * Lo usan nivelGanado y revisarNivelDejado (un nivel ganado que quedó sin cerrar). Libera enJuego, así se da una sola vez.
     * d = { n, idioma, puntos, puntosPiso, objetivo, jefe, est, rest (segundos que sobraron) }.
     */
    acreditarNivel(d) {
      const p = Estado.perfil, a = WWArbol.asegurar(p, d.idioma), n = d.n, u = WWArbol.ubicar(n);
      const rest = d.rest || 0, extra = Math.max(0, d.puntosPiso - d.objetivo);
      const bonusNivel = 20 + (d.jefe ? 40 : 0), bonusTiempo = Math.floor(rest / 3), bonusPts = bonusNivel + bonusTiempo;
      let bonusMonedas = 2 + Math.floor(rest / 15) + Math.floor(extra / 12) + (d.jefe ? 10 : 0);
      const nuevo = !(n in a.primera), subio = n > a.nivel;
      // repetir un nivel ya pasado no da monedas ni sube: cuentan solo las estrellas nuevas
      if (!nuevo) bonusMonedas = 0; else a.primera[n] = d.puntos + bonusPts;
      if (subio) a.nivel = n;
      const est = d.est, estAntes = a.estrellas[n] || 0;
      if (est > estAntes) { a.estrellas[n] = est; bonusMonedas += (est - estAntes) * CONFIG.monedasEstrella; }
      // el tope diario de monedas es el de la Torre (CONFIG.topeTorre)
      const hoyT = this.torreHoy(), ganadas = bonusMonedas;
      bonusMonedas = Math.max(0, Math.min(bonusMonedas, CONFIG.topeTorre - hoyT.monedas));
      hoyT.monedas += bonusMonedas;
      Estado.sumarMonedas(bonusMonedas);
      // XP: 0,1 de los puntos y 3 por nivel nuevo; repetir da el 2 %. La Torre daba 0,45 y 8, pero tenía 20 pisos y el
      // árbol no termina: con esos números el rango del mago subía el doble de rápido (docs/PROGRESO.md, 17/12/2026)
      const xp = Math.round(nuevo ? (d.puntos + bonusPts) * 0.1 + 3 : (d.puntos + bonusPts) * 0.02);
      const nv = Estado.sumarXp(xp);
      if (nv.subio) this.nivelPendiente = nv.despues;
      // regalo de la rama (la primera vez que se cierra): pista, reloj o monedas, en rueda
      let regalo = null;
      if (nuevo && u.cierreRama && !u.esJefe) {
        const k = ['pista', 'tiempo', 'monedas'][(u.rama - 1) % 3];
        if (k === 'monedas') Estado.sumarMonedas(10); else p.inventario[k] = (p.inventario[k] || 0) + 1;
        regalo = k;
        this.evento('arbol_rama', { modo: 'arbol', dato: u.rama });
      }
      const raiz = this.raizArbol();
      raiz.enJuego = null;
      if (nuevo) { if (!raiz.hoy || raiz.hoy.fecha !== this.hoy) raiz.hoy = { fecha: this.hoy, n: 0 }; raiz.hoy.n += 1; this.mision('piso', raiz.hoy.n); }
      if (d.jefe && nuevo) { if (!p.arcade) p.arcade = {}; p.arcade.jefes = (p.arcade.jefes || 0) + 1; }
      p.stats.partidas += 1;
      return { n, u, sig: subio ? n + 1 : a.nivel + 1, bonusPts, bonusMonedas, rest, extra, bonusNivel, bonusTiempo, xp,
        topeAlcanzado: bonusMonedas < ganadas, repetido: !nuevo, nuevo, subio, est, estAntes, regalo };
    },
    /** El resumen del nivel ganado: estrellas, cuentas y los dos caminos (seguir de una o volver al mapa). */
    resumenNivel(info) {
      const { pa, n } = info;
      if (this.partida !== pa || info.listo) return;
      const fila = (txt, val, clase) => `<li class="${clase || ''}"><span>${txt}</span><b>${val}</b></li>`;
      const filas = [
        fila(esc(T(pa.jefe ? 'Daño al jefe' : 'Objetivo')), `${pa.objetivo} pts ✓`),
        info.extra ? fila(esc(T('Puntos extra')), '+' + info.extra, 'extra') : '',
        fila(esc(T('Palabras')), pa.encontradas.length),
        fila(esc(T('Bonus del nivel')), '+' + info.bonusNivel),
        info.bonusTiempo ? fila(esc(T('Tiempo sobrante')), `+${info.bonusTiempo} (${info.rest} s)`) : '',
        info.repetido ? fila(esc(T('Ya lo habías pasado')), esc(T('solo suman las estrellas nuevas')), 'extra') : '',
        !info.repetido || info.bonusMonedas || info.topeAlcanzado ? fila(esc(T(info.topeAlcanzado ? 'Monedas (tope del día)' : 'Monedas')), `+${info.bonusMonedas} ${WWIconos.html('moneda')}`) : '',
        fila('XP', `+${info.xp}`, 'total'),
      ].filter(Boolean).join('');
      const titulo = info.est >= 3 ? T('¡TRES ESTRELLAS!') : pa.jefe ? T('¡JEFE VENCIDO!') : T('¡NIVEL {n} SUPERADO!', { n });
      const estHtml = `<div class="estrellas-piso" role="img" aria-label="${esc(T('{n} de 3 estrellas', { n: info.est }))}">${[1, 2, 3].map((i) => `<span class="${i <= info.est ? (i > info.estAntes ? 'nueva' : 'on') : ''}">${WWIconos.html('estrella')}</span>`).join('')}</div>
        <p class="estrellas-meta">${esc(info.est >= 3 ? T('Tres estrellas: encontraste {n} palabras o más', { n: this.cortesEstrellas(pa)[1] }) : T(info.est === 2 ? 'La próxima vez, con {n} palabras llegás a la tercera estrella' : 'La próxima vez, con {n} palabras llegás a la segunda estrella', { n: this.cortesEstrellas(pa)[info.est === 2 ? 1 : 0] }))}</p>`;
      const ru = info.nuevo && n < WWArbol.RAMA ? this.ramaUno(n) : null;
      const ramaHtml = ru ? `<div class="rama-camino">${this.ramaPuntos(n, 0)}${WWIconos.html('pista')}<span>${esc(T(n === WWArbol.RAMA - 1 ? '¡Uno más y llegás al regalo de {pj}!' : 'Faltan {n} para el regalo de {pj}', { n: WWArbol.RAMA - n, pj: ru.pj }))}</span></div>` : '';
      this.modal(`<h3 class="ar-resumen">${esc(titulo)}</h3><div class="modal-silabo" data-pose="happy"></div>${estHtml}${ramaHtml}<ul class="resumen-piso">${filas}</ul>
        <button class="btn-link-cuenta" id="piso-ver">${esc(T('Ver las palabras del nivel'))}</button>
        <div id="piso-palabras" class="res-palabras piso-palabras oculto">${this.htmlPalabras({ base: pa.base, encontradas: pa.encontradas, nucleo: pa.nucleo })}</div>
        ${this.retoDisponible() ? `<button class="btn-link-cuenta ar-retar" id="ar-retar">${WWIconos.html('amigos')} <span>${esc(T('Retá a un amigo con otra palabra'))}</span></button>` : ''}`, [
        { texto: T('Volver al mapa'), clase: 'btn-secundario', id: 'ar-mapa', accion: () => this.despuesNivel(info, false) },
        { texto: T('Seguir al nivel {n}', { n: info.sig }), clase: 'btn-primario', id: 'ar-seguir', accion: () => this.despuesNivel(info, true) },
      ]);
      // v2.71: retar desde el árbol, con una palabra nueva (las del nivel son del camino de todos): primero el mapa con sus carteles
      const br = $('ar-retar');
      if (br) br.addEventListener('click', () => { Audio.click(); info.retar = true; this.despuesNivel(info, false); });
      $('piso-ver').addEventListener('click', () => {
        Audio.click(); const l = $('piso-palabras'); l.classList.toggle('oculto');
        $('piso-ver').textContent = l.classList.contains('oculto') ? T('Ver las palabras del nivel') : T('Ocultar las palabras');
      });
      const nuevas = [...document.querySelectorAll('.estrellas-piso .nueva')];
      nuevas.forEach((s, i) => {
        s.style.animationDelay = (300 + i * 420) + 'ms';
        setTimeout(() => { if (this.partida === pa && !info.listo) { Audio.moneda(); this.confeti(info.est >= 3 && i === nuevas.length - 1 ? 70 : 18); } }, 300 + i * 420);
      });
      if (pa.jefe) setTimeout(() => { if (this.partida === pa && !info.listo) Audio.logro(); }, 300);
      const desde = 300 + nuevas.length * 420;
      document.querySelectorAll('.resumen-piso li').forEach((li, i) => { li.style.animationDelay = (desde + i * 260) + 'ms'; });
    },
    /** Los carteles que deja un nivel ganado por primera vez: jefe vencido y estación nueva, o rama cerrada con su regalo. */
    cartelesNivel(info) {
      const out = [], u = info.u, M = window.WWMapaArbol;
      if (!info.nuevo || !M) return out;
      if (u.esJefe) {
        const C = this.datosCap(u.jefe);
        out.push({ html: `<div class="ar-modal-fig">${M.jefeSvg(u.jefe)}</div><h3>${esc(T('¡JEFE VENCIDO!'))}</h3><p><b>${esc(C ? T(C.jefe) : '')}</b></p><p>${esc(T('Terminaste la estación. Arriba el árbol cambia de color y sigue creciendo.'))}</p>`, antes: () => { Audio.victoria(); this.confeti(90); } });
        const sigU = WWArbol.ubicar(info.n + 1), e = M.estDe(sigU.numEstacion - 1), esp = this.especialesArbol()[sigU.numEstacion - 2];
        out.push({ html: `<span class="ar-cambio-est">${esc(T('ESTACIÓN {n}', { n: sigU.numEstacion }))}</span><h3>${M.icoEstacion(e.id)} ${esc(T(e.nombre).toUpperCase())}</h3><p>${esc(T('Niveles {a} a {b}. Arriba espera otro jefe.', { a: info.n + 1, b: info.n + 30 }))}</p>${esp ? `<p>${esc(T('En la rama del costado se abre un capítulo: {c}.', { c: esp.n }))}${esp.abierto ? '' : ' ' + esc(T('Se juega con el Pase de Mago.'))}</p>` : ''}`, antes: () => Audio.rango() });
      } else if (u.cierreRama) {
        const id = M.pjDe(u.rama - 1), P = M.PJ[id];
        const premio = { pista: [WWIconos.html('pista'), T('+1 pista')], tiempo: [WWIconos.html('arena'), T('+1 reloj de arena')], monedas: [WWIconos.html('moneda'), T('+10 monedas')] }[info.regalo];
        out.push({ html: `<div class="ar-modal-fig">${M.pjSvg(id)}</div><h3>${esc(T('¡RAMA {n} COMPLETA!', { n: u.rama }))}</h3><p><b>${esc(P ? T(P.n) : '')}</b>: ${esc(T('¡Llegaste! Tomá, para el camino.'))}</p>${premio ? `<div class="ar-premio">${premio[0]}<span>${esc(premio[1])}</span></div>` : ''}`, antes: () => Audio.logro(), boton: T('¡Gracias!') });
      }
      return out;
    },
    /** Muestra carteles de a uno; al terminar, fin(). */
    verCarteles(lista, fin) {
      const paso = (i) => {
        if (i >= lista.length) { if (fin) fin(); return; }
        const c = lista[i];
        if (c.logros) { c.logros(); return paso(i + 1); }   // no es un cartel: los logros del nivel, después de los carteles
        if (c.antes) c.antes();
        this.modal(`<div class="ar-cartel">${c.html}</div>`, [{ texto: c.boton || T('¡Seguimos!'), clase: 'btn-primario', accion: () => setTimeout(() => paso(i + 1), 120) }]);
      };
      paso(0);
    },
    /** Después del resumen: el anuncio (apagado hasta que existan), los carteles y, o el nivel que sigue, o el mapa. */
    despuesNivel(info, seguir) {
      if (info.listo) return;   // doble toque, o salir con el resumen por aparecer
      info.listo = true;
      clearTimeout(this._tModalPiso);
      const a = this.raizArbol(), ahora = Date.now();
      $('modal').classList.add('oculto');
      const carteles = this.cartelesNivel(info);
      const A = window.WWAnuncios;
      // nunca en los primeros 20 niveles ni con el Pase; solo al cerrar una rama y si pasaron 4 min desde el último (WWArbol.tocaAnuncio)
      const toca = !!(info.nuevo && A && WWArbol.tocaAnuncio({ nivel: info.n, cierreRama: info.u.cierreRama, ultimo: a.anuncio, ahora, pase: this.tienePase() }));
      if (toca) { a.anuncio = ahora; Estado.guardar(); }
      const anuncio = toca ? Promise.resolve().then(() => A.entreNiveles()).catch(() => null) : Promise.resolve();
      const logros = () => { const l = info.logros; info.logros = null; this.anunciarLogros(l); };
      anuncio.then(() => {
        if (seguir) return this.verCarteles(carteles, () => { logros(); this.jugarNivel(info.sig); });
        const retar = info.retar ? [{ logros: () => setTimeout(() => { if (this.pantalla === 'p-arbol') this.abrirRetar({ entrada: 'arbol', pest: 'amigos', largo: 7 }); }, 400) }] : [];
        this.verArbol({ de: info.subio ? info.n : 0, carteles: carteles.concat([{ logros }], retar) });
      });
    },
    /** Se perdió un nivel (no llegó al objetivo): gasta una vida (con el Pase, no) y nunca baja de nivel. */
    nivelPerdido(pa) {
      const p = Estado.perfil, a = this.raizArbol(), n = pa.arcade.piso, pase = this.tienePase();
      const libre = !WWArbol.gastaVida(n);
      if (!pase && !libre) { const g = WWArbol.gastar(a.vidas, Date.now()); if (g) a.vidas = g; }
      a.enJuego = null;
      p.stats.partidas += 1;
      const xp = Math.round(pa.puntos * 0.02);
      if (xp) { const nv = Estado.sumarXp(xp); if (nv.subio) this.nivelPendiente = nv.despues; }
      if (window.WWMetricas) WWMetricas.marcar(WW.claveDia(), CONFIG.version, 'torre');
      this.evento('arbol_corte', Object.assign(this.datosPartida(pa), { dato: n }));
      Estado.guardar();
      Audio.vida(); this.vineta('flash-rojo');
      this.magos.juego.animar('sad', 1500);
      if (pa.jefe) this.magos.jefe.animar('happy', 1500);
      const v = this.vidasArbol();
      const falta = esc(pa.jefe ? T('Le quedaban {n} HP.', { n: pa.objetivo - pa.puntosPiso }) : T('Quedaste a {n} pts del objetivo.', { n: pa.objetivo - pa.puntosPiso }));
      const nunca = esc(T('Nunca bajás de nivel: el {n} te espera.', { n }));
      if (!pase && v.n <= 0) return this.sinVidasArbol(`<p data-no-t>${falta} ${nunca}</p>`);
      const cab = esc(pa.jefe ? T('¡{j} RESISTIÓ!', { j: pa.nombreJefe.toUpperCase() }) : T('SE NOS FUE EL TIEMPO'));
      const vidasHtml = pase ? `${WWIconos.html('corazon')}<b class="ar-infinito">∞</b>` : WWIconos.html('corazon').repeat(v.n) + WWIconos.html('corazonVacio').repeat(WWArbol.CONFIG.vidas.max - v.n);
      const nota = pase ? T('Con el Pase no gastás vidas.') : libre ? T('Los primeros niveles no gastan vidas.') : T(v.n === 1 ? 'Te queda 1 vida.' : 'Te quedan {n} vidas.', { n: v.n });
      this.modal(`<h3>${cab}</h3><div class="modal-silabo" data-pose="sad"></div><p>${falta}</p><div class="ar-vidas-modal">${vidasHtml}</div><p data-no-t>${esc(nota)} ${nunca}</p>`, [
        { texto: T('Volver al mapa'), clase: 'btn-secundario', accion: () => this.verArbol() },
        { texto: T('Reintentar el nivel {n}', { n }), clase: 'btn-primario', id: 'ar-reintentar', accion: () => this.jugarNivel(n) },
      ]);
    },
    /** Salir a mitad de un nivel: cuenta como perderlo (gasta una vida, salvo con el Pase). */
    dejarNivel(pa) {
      const p = Estado.perfil, a = this.raizArbol(), n = pa.arcade.piso;
      pa.terminada = true; clearInterval(pa.timer);
      this.limpiarSeleccion(); this.limpiarEfectos();
      this.anotarTiempo(pa);
      if (!this.tienePase() && WWArbol.gastaVida(n)) { const g = WWArbol.gastar(a.vidas, Date.now()); if (g) a.vidas = g; }
      a.enJuego = null;
      p.stats.partidas += 1;
      if (window.WWMetricas) WWMetricas.marcar(WW.claveDia(), CONFIG.version, 'torre');
      this.evento('arbol_corte', Object.assign(this.datosPartida(pa), { dato: n }));
      Estado.guardar();
      this.verArbol();
    },
    /**
     * v3 (antes v2.70): para el que ya jugaba, una vez, un solo cartel de tres pasos: la Torre ahora es el Gran Ceibo (con
     * su nivel real), las cosas para tocar en el árbol y lo nuevo del archivo (llaves) y de la Práctica (la primera pista
     * gratis, el resto a mitad de precio; con el Pase, libres). Los magos nuevos no la ven (perfil.arbol.deAntes, que se
     * calcula al migrar). Marca también las novedades viejas de la Torre (ya no aplican) y la del árbol de la beta (nov270).
     */
    novedadesCeibo() {
      const p = Estado.perfil;
      if (!p || !window.WWArbol || (p.vistos && p.vistos.nov3)) return false;
      WWArbol.migrarTorre(p, IDIOMA_DATOS);
      const a = this.arbol();
      // un mago nuevo no la ve: se marca 'nuevo' (no true), así no aparece si después se junta con otro dispositivo, salvo
      // que ese otro muestre que jugaba de antes (un jugador viejo que entra en otro celular: Estado.fusionar la vuelve a abrir)
      if (!this.raizArbol().deAntes) { p.vistos = Object.assign({}, p.vistos, { nov3: 'nuevo', nov270: true, nov271: true }); Estado.guardar(); return false; }
      // v2.71: el tercer paso cuenta la Biblioteca y los retos, así que también marca esa novedad (y las de amigos y retos)
      const marcar = () => { p.vistos = Object.assign({}, p.vistos, { nov3: true, nov270: true, nov244: true, nov255: true, nov263: true, nov264: true, nov271: true, arbolIntro: true }); Estado.guardar(); };
      const pase = this.tienePase();
      const pasos = [
        { t: T('¡LA TORRE AHORA ES EL GRAN CEIBO!'), h: `<div class="ar-modal-fig">${WWIconos.svg('arbol')}</div>
          <p>${esc(a.nivel ? T('Tus pisos de la Torre están acá: seguís en el nivel {n}.', { n: a.nivel + 1 }) : T('Arrancás en el nivel 1.'))}</p>
          <p data-no-t>${T('Un árbol que <b>no tiene techo</b>, con estaciones, personajes y un jefe cada 30 niveles. Tenés <b>3 vidas</b> que vuelven solas y <b>nunca bajás</b> de nivel.')}</p>` },
        { t: T('TOCÁ TODO'), h: `<div class="modal-silabo" data-pose="cast"></div>
          <p data-no-t>${T('En el árbol <b>todo se toca</b>: el búho, los nidos, el farol, la casita, las nubes… y Silabo.')}</p>
          <p data-no-t>${T('Los capítulos de Aventura ahora están en las <b>ramas especiales</b> del árbol.')}</p>` },
        { t: T('¡NUEVO: LA BIBLIOTECA!'), h: `<div class="llaves-modal nov-iconos">${WWIconos.html('libro')}${WWIconos.html('amigos')}</div>
          <p data-no-t>${T('La Práctica y el archivo ahora son la <b>Biblioteca</b>: todos los desafíos de antes, cada uno con <b>su ranking</b>, y la <b>partida libre</b>.')}</p>
          <p data-no-t>${T('Al terminar el desafío o un nivel del árbol, <b>retá a un amigo</b> con una palabra nueva.')}</p>` },
      ];
      const paso = (i) => {
        const s = pasos[i], ultimo = i === pasos.length - 1;
        this.modal(`<h3>${s.t}</h3>${s.h}<p class="modal-nota">${i + 1} / ${pasos.length}</p>`, ultimo ? [
          { texto: T('Después'), clase: 'btn-secundario', accion: marcar },
          { texto: T('Ir al Gran Ceibo'), clase: 'btn-primario', id: 'nov3-ir', accion: () => { marcar(); setTimeout(() => this.verArbol(), 120); } },
        ] : [{ texto: T('Siguiente'), clase: 'btn-primario', accion: () => setTimeout(() => paso(i + 1), 120) }]);
      };
      setTimeout(() => { if (this.pantalla === 'p-menu' && $('modal').classList.contains('oculto')) paso(0); }, 450);
      return true;
    },

    /** La Torre Arcana de 20 pisos (v2.43) en el perfil: lo hecho la primera vez en cada piso y el último jefe vencido. */
    torre(p) {
      p = p || Estado.perfil;
      if (!p.torre || typeof p.torre !== 'object') p.torre = {};
      if (!p.torre.primera || typeof p.torre.primera !== 'object') p.torre.primera = {};
      return p.torre;
    },
    /** La marca de la Torre para el ranking: puntos de la primera vez en cada piso, piso más alto y jefes. */
    marcaTorre(p) {
      const pr = (p && p.torre && p.torre.primera) || {}, pisos = Object.keys(pr).map(Number);
      return { puntaje: pisos.reduce((s, k) => s + (Number(pr[k]) || 0), 0), piso: pisos.length ? Math.max(...pisos) : 0, jefes: pisos.filter((k) => WW.esPisoJefe(k)).length };
    },
    enviarTorre() {
      const p = Estado.perfil, m = this.marcaTorre(p);
      if (Ranking.activo() && m.puntaje > 0) Ranking.enviarTorre({ clave: this.claveNube(), nombre: p.nombre, puntaje: m.puntaje, piso: m.piso, jefes: m.jefes });
    },
    /** Foto de la subida en el perfil, para seguirla otro día. enPiso: el piso que se está jugando ahora. */
    guardarSubida(a, enPiso) {
      const p = Estado.perfil;
      p.subida = { v: 2, piso: a.piso, vidas: a.vidas, puntajeTotal: a.puntajeTotal, palabrasTotal: a.palabrasTotal, usadas: a.usadas.slice(-60), monedas: a.monedas, jefes: a.jefes, desde: a.desde || 1, enPiso: enPiso || null, fecha: this.hoy, puntosNuevos: a.puntosNuevos || 0, pisosNuevos: a.pisosNuevos || 0 };
      Estado.guardar();
    },
    /** Capítulo: después de perder una vida, la tanda guarda las que quedan (sin vidas, vuelve a empezar). Terminado, no guarda nada. */
    guardarVidasCap(a) {
      const c = this.capitulo(a.cap);
      if (c.terminado) return;
      c.subida = a.vidas > 0 ? { avance: Math.max(0, a.piso - 1), vidas: a.vidas } : { avance: 0, vidas: CONFIG.arcade.vidas };
      Estado.guardar();
    },
    /** Dónde sigue un capítulo y con cuántas vidas. Los que venían de antes de la v2.55 siguen desde su mejor piso, con vidas llenas. */
    tandaCap(id) {
      const c = this.capitulo(id), C = this.datosCap(id);
      if (c.terminado) return { avance: 0, vidas: CONFIG.arcade.vidas };
      const s = c.subida && typeof c.subida === 'object' ? c.subida : { avance: c.mejorPiso || 0, vidas: CONFIG.arcade.vidas };
      return { avance: Math.min(C.pisos - 1, Math.max(0, s.avance || 0)), vidas: Math.min(CONFIG.arcade.vidas, Math.max(1, s.vidas || CONFIG.arcade.vidas)) };
    },

    /** Partida "de mentira" para volver al mapa con una subida guardada (o desde un checkpoint). */
    partidaTorre(arcade, retomada) {
      const base = arcade.usadas[arcade.usadas.length - 1] || '';
      const nucleo = base ? this.dic.nucleo(this.dic.derivables(base), base) : new Set();
      this.nivelSesion = Estado.perfil.nivel;
      this.partida = { modo: 'arcade', opts: {}, base, nucleo, total: nucleo.size, totalPuntos: base ? this.dic.totalPosible(nucleo, base) : 0, familias: new Set(), encontradas: [], encontradasSet: new Set(), ojos: new Set(), nEnc: 0, extras: 0, puntos: 0, terminada: true, jefe: false, nombreJefe: '', arcade, retomada };
      return this.partida;
    },

    /** Botón de la Torre: retoma la subida guardada, ofrece el último checkpoint o arranca de cero. */
    entrarTorre() {
      const p = Estado.perfil;
      // las subidas guardadas de la Torre infinita (antes de la v2.43) no sirven: palabras al azar y pisos de más
      if (p.subida && p.subida.v !== 2) { p.subida = null; Estado.guardar(); }
      const s = p.subida;
      if (s && s.vidas > 0) {
        const arcade = { piso: s.piso, vidas: s.vidas, puntajeTotal: s.puntajeTotal, palabrasTotal: s.palabrasTotal, usadas: s.usadas || [], monedas: s.monedas || 0, jefes: s.jefes || 0, desde: s.desde || 1, puntosNuevos: s.puntosNuevos || 0, pisosNuevos: s.pisosNuevos || 0 };
        let aviso = '';
        // se cerró la app a mitad de un piso: ese intento cuenta, pero nunca se lleva la última vida
        if (s.enPiso) {
          if (arcade.vidas > 1) { arcade.vidas -= 1; aviso = `El piso ${s.enPiso} que dejaste a medias contó como intento.`; }
          arcade.piso = s.enPiso - 1;
        }
        const pa = this.partidaTorre(arcade, 'guardada');
        pa.avisoVida = aviso;
        this.guardarSubida(arcade);
        return this.verTorre({ pa });
      }
      // v2.55 (11/11/2026): sin checkpoint. Si se acabaron las vidas, la subida nueva arranca en el piso 1
      // (pedido de un jugador del Pase: "la Torre se pasa fácil, le falta adrenalina"; docs/TORRE-VIDAS.md, opción A)
      return this.verTorre();
    },

    /** Salir a mitad de un piso: cuenta como intento (sin sacar la última vida) y la subida queda guardada. */
    dejarPiso(pa) {
      if (pa.terminada) return;
      if (pa.arcade && pa.arcade.arbol) return this.dejarNivel(pa);
      pa.terminada = true; clearInterval(pa.timer);
      this.limpiarSeleccion(); this.limpiarEfectos();
      this.anotarTiempo(pa);
      const a = pa.arcade;
      // el capítulo sigue desde el último piso pasado; dejar un piso a medias cuenta como intento (nunca se lleva la última vida)
      if (a.cap) { if (a.vidas > 1) a.vidas -= 1; this.guardarVidasCap(a); a.puntajeTotal += pa.puntos; return this.cerrarCap(pa); }
      if (a.vidas > 1) a.vidas -= 1;
      a.puntajeTotal += pa.puntos;
      a.palabrasTotal += pa.encontradas.length;
      a.piso -= 1;   // el piso que se dejó se vuelve a jugar
      this.guardarSubida(a);
      this.irMenu();
    },

    verTorre(info) {
      const p = Estado.perfil, pa = info && info.pa;
      const hecho = pa ? pa.arcade.piso : 0, sig = hecho + 1;
      const CAP = WWMapa.PISOS_CAPITULO;
      this._torre = { pa, sig };
      this.ponerLugar(WW_LUGARES.dePiso(Math.max(1, hecho)));
      this.mostrar('p-mapa');
      const vidas = pa ? pa.arcade.vidas : CONFIG.arcade.vidas;
      $('mapa-vidas').innerHTML = WWIconos.html('corazon').repeat(vidas) + WWIconos.html('corazonVacio').repeat(CONFIG.arcade.vidas - vidas);
      const jefeSig = WW.esPisoJefe(sig) ? `<p class="mapa-aviso">${WWIconos.html('calavera')} En el piso ${sig} te espera <b>${esc(WW.nombreJefe(sig))}</b></p>` : '';
      $('mapa-info').innerHTML = pa && pa.retomada
        ? `<b>${pa.retomada === 'checkpoint' ? `Arrancás después de ${esc(WW.nombreJefe(hecho))}` : 'Seguís tu subida'}</b><small>${pa.retomada === 'checkpoint' ? 'Vidas llenas y puntaje desde cero.' : `Llevás ${pa.arcade.puntajeTotal} pts en esta subida`}</small>${pa.avisoVida ? `<small>${pa.avisoVida}</small>` : ''}${jefeSig}`
        : pa
        ? `<b>${pa.jefe ? `¡${esc(pa.nombreJefe)} vencido!` : `¡Piso ${hecho} superado!`}</b><small>Llevás ${pa.arcade.puntajeTotal} pts en esta subida</small>${jefeSig}`
        : `<b>La Torre Arcana: 20 pisos</b><small>Las mismas palabras para todos, de la más fácil a la más difícil. Cada 5 pisos hay un jefe. Tenés 3 vidas: si las perdés todas, volvés al piso 1.${this.marcaTorre(p).piso ? ` Llegaste al piso ${this.marcaTorre(p).piso}.` : ''}</small>`;
      const est = this.estrellasDe(this.torre());
      if (est) $('mapa-info').insertAdjacentHTML('beforeend', `<small class="mapa-estrellas">${WWIconos.html('estrella')} ${esc(T('{n} de {t} estrellas', { n: est, t: WWMapa.PISOS_CAPITULO * 3 }))}</small>`);
      const hoyT = this.torreHoy();
      $('mapa-info').insertAdjacentHTML('beforeend', `<small class="mapa-tope">${WWIconos.html('moneda')} La Torre te dio ${hoyT.monedas} de ${CONFIG.topeTorre} monedas hoy${hoyT.monedas >= CONFIG.topeTorre ? ' · mañana hay más' : ''}</small>`);
      const btn = $('mapa-jugar');
      btn.textContent = pa ? `Subir al piso ${sig}` : 'Empezar la subida';
      btn.disabled = true; btn.classList.remove('pulso-listo');
      this.magos.mapaJefe.setEtapa(2);
      WWMapa.pintar($('mapa'), { actual: hecho, hecho, esJefe: WW.esPisoJefe, nombreJefe: (n) => esc(WW.nombreJefe(n)), mago: this.magos.mapa, jefe: this.magos.mapaJefe });
      const caminar = () => WWMapa.avanzar(sig, () => Audio.tecla()).then(() => {
        if (this.pantalla !== 'p-mapa') return;
        Audio.poder(); this.magos.mapa.animar('happy', 800);
        const lugar = WW_LUGARES.dePiso(sig), zona = WWMapa.zonaDe(sig);
        let espera = 0;
        if (zona.desde === sig) {
          this.ponerLugar(lugar);
          this.cartelCapitulo(`ZONA ${WWMapa.ZONAS.indexOf(zona)}`, zona.nombre, '', 'zona');
          Audio.rango(); espera = 1900;
        }
        if (WW.esPisoJefe(sig)) setTimeout(() => {
          if (this.pantalla !== 'p-mapa') return;
          WWMapa.mostrarJefe(sig); Audio.jefe(); this.vineta('flash-rojo'); this.sacudir(false);
          this.magos.mapaJefe.animar('cast', 1200); this.magos.mapa.animar('sad', 700);
        }, espera);
        setTimeout(() => { btn.disabled = false; btn.classList.add('pulso-listo'); }, espera + (WW.esPisoJefe(sig) ? 900 : 0));
      });
      // presentación del capítulo: carteles y cámara que baja desde la cima
      if (!pa) {
        const primera = !(p.vistos && p.vistos.cap1);
        p.vistos = Object.assign({}, p.vistos, { cap1: true }); Estado.guardar();
        const cartel = this.cartelCapitulo('CAPÍTULO 1', 'La Torre Arcana', 'Nocturnia encerró las palabras del bosque en lo alto de la torre. Silabo va a subir piso por piso para liberarlas.', 'capitulo', primera ? 5200 : 2600);
        setTimeout(() => WWMapa.recorrido(primera ? 4200 : 1800).then(() => { cartel.cerrar(); setTimeout(caminar, 350); }), 600);
        cartel.alTocar = () => WWMapa.cortarRecorrido();
        return;
      }
      // fin del capítulo (v2.43): la Torre termina en la cima del piso 20
      if (hecho >= CAP) {
        this.confeti(120); Audio.victoria();
        const cartel = this.cartelCapitulo('¡CAPÍTULO 1 COMPLETO!', 'Liberaste las palabras', 'Pero Nocturnia no estaba sola: el Archimago espera en otras tierras. Muy pronto, nuevas aventuras.', 'capitulo', 5200);
        cartel.alCerrar = () => { if (pa && !pa.arcade.cerrada) this.cerrarArcade(pa); };
        return;
      }
      setTimeout(caminar, 450);
    },

    /**
     * Cartel de cine sobre el camino (franjas negras arriba y abajo). Devuelve { cerrar, alTocar, alCerrar }.
     * tipo 'capitulo' es grande y se queda hasta ms; 'zona' es más chico y se va solo.
     */
    cartelCapitulo(antetitulo, titulo, texto, tipo, ms) {
      const pant = $('p-mapa');
      pant.querySelectorAll('.cine').forEach((c) => c.remove());
      const c = document.createElement('div');
      c.className = 'cine ' + tipo;
      c.innerHTML = `<i class="cine-franja arriba"></i><i class="cine-franja abajo"></i><div class="cine-caja"><small>${esc(antetitulo)}</small><b>${esc(titulo)}</b>${texto ? `<p>${esc(texto)}</p>` : ''}${tipo === 'capitulo' ? '<em>Tocá para seguir</em>' : ''}</div>`;
      pant.appendChild(c);
      void c.offsetWidth; c.classList.add('ve');
      const ctl = { cerrado: false, alTocar: null, alCerrar: null };
      ctl.cerrar = () => {
        if (ctl.cerrado) return; ctl.cerrado = true;
        c.classList.remove('ve'); setTimeout(() => c.remove(), 600);
        if (ctl.alCerrar) ctl.alCerrar();
      };
      c.addEventListener('pointerdown', () => { if (ctl.alTocar) ctl.alTocar(); ctl.cerrar(); });
      setTimeout(ctl.cerrar, ms || 1800);
      return ctl;
    },

    limpiarEfectos() {
      Audio.setTempo(false); this.magos.juego.nervioso(false);
      if (this.partida) this.partida.vinetaRoja = false;
      this.vineta('');
    },
    congelarReloj(pa) { pa.congelado = true; clearInterval(pa.timer); this.magos.juego.nervioso(false); },

    // ============================================================ modal
    /** opc.cerrar: suma una X arriba (para avisos donde hay que elegir pero también se puede no elegir nada). */
    modal(html, botones, opc) {
      const m = $('modal'), caja = $('modal-caja');
      m.querySelectorAll('.flecha-ios').forEach((f) => f.remove());
      caja.classList.remove('modal-resena', 'am-panel', 'gr-panel', 'hoja-retar', 'reto-carta');
      caja.innerHTML = html + '<div class="fila"></div>';
      const fila = caja.querySelector('.fila:last-child');
      if (opc && opc.cerrar) {
        const x = document.createElement('button');
        x.className = 'modal-x'; x.setAttribute('aria-label', 'Cerrar'); x.innerHTML = '&times;';
        x.addEventListener('click', () => { Audio.click(); m.classList.add('oculto'); if (typeof opc.cerrar === 'function') opc.cerrar(); });
        caja.appendChild(x);
      }
      for (const b of botones || []) {
        const el = document.createElement('button');
        el.className = 'btn ' + (b.clase || 'btn-secundario'); el.textContent = b.texto;
        // "Ahora no", "Cancelar"...: lo que hace el atrás de Android
        if (b.atras || (!b.accion && (botones || []).length > 1)) el.dataset.atras = '1';
        if (b.id) el.id = b.id;
        // cerrar: false deja el cartel abierto (p. ej. "Compartir link", que se puede tocar de nuevo)
        el.addEventListener('click', () => { Audio.click(); if (b.cerrar !== false) m.classList.add('oculto'); if (b.accion) b.accion(); });
        fila.appendChild(el);
      }
      m.classList.remove('oculto');
      const hs = caja.querySelector('.modal-silabo');
      if (hs) {
        // data-paleta y data-nivel: el Silabo de otro mago (el que te reta, con su traje)
        const p = Estado.perfil, nv = Number(hs.dataset.nivel) || (p ? p.nivel : 1);
        const mg = new Magos.Mago(hs, { paleta: hs.dataset.paleta || (p ? p.sombrero : 'turquesa'), etapa: Magos.etapaPorNivel(nv) });
        if (hs.dataset.pose === 'happy') mg.chispas(16, .5, .3);
        hs.classList.add(hs.dataset.pose);
      }
      WWIconos.pintar(caja);
    },
  };

  function esc(s) { return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

  window.App = App;
  document.addEventListener('DOMContentLoaded', () => App.init());
})();
