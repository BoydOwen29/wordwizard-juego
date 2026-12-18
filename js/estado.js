/**
 * Word Wizard — estado persistente (perfiles en localStorage).
 * Desde la v2.40 el juego usa un solo mago por dispositivo (app.js); el almacenamiento sigue aceptando varios,
 * que es como quedaron los dispositivos de antes hasta que el jugador elige con cuál sigue.
 */
(function () {
  'use strict';
  const CLAVE = 'ww.perfiles.v1';
  const CLAVE_ACTUAL = 'ww.actual.v1';
  // los magos que salen del dispositivo sin estar en una cuenta quedan acá 30 días, sin pantalla: solo por si alguien
  // escribe a soporte porque eligió mal (docs/AUDITORIA-CUENTAS.md)
  const CLAVE_RESPALDO = 'ww.perfiles.respaldo';
  const DIAS_RESPALDO = 30;

  function perfilNuevo(nombre) {
    return {
      nombre, creado: new Date().toISOString(), version: 2,
      xp: 0, nivel: 1, monedas: 20,
      racha: 0, mejorRacha: 0, ultimoDiario: null,
      diarios: {},          // fecha -> {numero, palabra, puntos, pct, rango, encontradas, total, totalPuntos, combo}
      enCurso: null,        // desafío diario empezado y no terminado (para reanudar o cerrar)
      misiones: null,       // {fecha, lista:[...], bonus}
      arcade: { mejorPuntaje: 0, mejorPiso: 0, partidas: 0, jefes: 0, historial: [], checkpoint: 0 },
      subida: null,         // subida a la Torre guardada para seguirla otro día (piso, vidas, puntaje…)
      torre: { primera: {}, checkpoint: 0 },   // Torre Arcana de 20 pisos (v2.43): puntos de la primera vez en cada piso
      practica: { partidas: 0, records: {} },   // records: '8r' (8 letras, 3 minutos) / '8s' (sin fin) → mejores puntos
      // llaves del archivo (lab/practica-archivo.html, B): un libro de lo ganado y lo abierto; el saldo sale de ahí
      llaves: { ganadas: {}, abiertos: {} },
      logros: {},
      stats: { palabras: 0, partidas: 0, completas: 0, mejorLargo: 0, mejorCombo: 0, monedasTotales: 20, porLargo: {}, mejorPalabra: '', puntos: 0, misiones: 0, segundos: 0, mejoresPalabras: [] },
      inventario: { tiempo: 1, pista: 2, ojo: 0, escudo: 0, vela: 0 },
      ajustes: { sonido: true, musica: true, vibracion: true, grilla: true },
      sombrero: 'turquesa',
      tutorial: false,
    };
  }

  // Todo vive en memoria y se escribe agrupado (300 ms) y al salir de la app.
  // Si el navegador no deja guardar (modo privado, WebView bloqueada), el juego sigue andando igual.
  let cache = null, tGuardar = null, actualMem = null;
  function leerTodos() {
    if (cache) return cache;
    try { cache = JSON.parse(localStorage.getItem(CLAVE) || '{}'); } catch (e) { cache = {}; }
    return cache;
  }
  function escribir() {
    tGuardar = null;
    try { localStorage.setItem(CLAVE, JSON.stringify(cache)); } catch (e) { /* sin espacio o modo privado */ }
  }
  function guardarTodos(obj) { cache = obj; if (!tGuardar) tGuardar = setTimeout(escribir, 300); }
  const vaciar = () => { if (tGuardar) { clearTimeout(tGuardar); escribir(); } };
  addEventListener('pagehide', vaciar);
  document.addEventListener('visibilitychange', () => { if (document.hidden) vaciar(); });

  // ------------------------------------------------------------ juntar dos versiones del mismo mago
  // Pasa cuando se jugó en dos dispositivos con la misma cuenta sin que se sincronizaran en el medio. `base` es lo que
  // ambos tenían la última vez que coincidieron; se suma lo que cada uno ganó desde ahí:
  //   · números (xp, monedas, inventario, contadores): nube + (local − base); los récords ("mejor…"), el máximo
  //   · objetos (diarios, logros, trajes, registro…): campo por campo; lo que solo uno tiene, se queda (ENTERO: de a uno)
  //   · listas (historial, mejores palabras): se juntan sin repetir
  //   · lo demás (sombrero, ajustes, nombre): gana este dispositivo si lo cambió
  //   · la racha va con el que jugó el diario más reciente
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  const copia = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
  const esObj = (x) => x && typeof x === 'object' && !Array.isArray(x);
  const MAXIMO = /^(mejor|nivel$|checkpoint$|totalPuntos$|total$|pct$|nombreCambios$)/;
  // cosas que valen enteras (una partida a medias, las misiones del día, un día del diario): si las dos cambiaron, la de acá
  // (las claves de otro idioma, 'en:2026-12-17' o 'pt:52', valen enteras como las de español)
  const ENTERO = /^(enCurso|subida|misiones|ajustes|torreHoy|practicasHoy|ventas|etiqueta$|\d|[a-z]{2}:\d)/;
  /**
   * Las cosas "del día" (misiones, prácticas y monedas de la Torre de hoy): si los dos lados son del mismo día se suman
   * lo hecho en cada uno; si no, queda el día más nuevo. Antes valía entera la de acá y un dispositivo que abría el
   * juego con las misiones de hoy en cero borraba lo que el otro ya había cumplido (19/10/2026, le pasó a Owen).
   */
  function delDia(l, n, k) {
    if (!esObj(l) || !esObj(n) || !l.fecha || !n.fecha) return null;
    if (l.fecha !== n.fecha) return copia(String(l.fecha) > String(n.fecha) ? l : n);
    if (k === 'misiones') {
      const out = copia(l), deNube = new Map((n.lista || []).map((x) => [x.id + '|' + (x.temporada || ''), x]));
      for (const x of out.lista || []) {
        const y = deNube.get(x.id + '|' + (x.temporada || ''));
        if (y) { x.progreso = Math.max(x.progreso || 0, y.progreso || 0); x.hecha = !!(x.hecha || y.hecha); }
      }
      out.bonus = !!(l.bonus || n.bonus);
      return out;
    }
    const out = copia(l);
    for (const c of Object.keys(n)) if (typeof n[c] === 'number' && typeof l[c] === 'number') out[c] = Math.max(l[c], n[c]); else if (!(c in out)) out[c] = copia(n[c]);
    return out;
  }
  const DEL_DIA = /^(misiones|torreHoy|practicasHoy)$/;
  /**
   * Llaves del archivo. No se guarda un saldo (sumar o tomar el mayor duplicaría o perdería llaves), sino un libro:
   *   ganadas   { 'd2026-12-17': 1 (el desafío del día), 'v2026-12-17': 1..2 (videos de ese día), 'm<id>': 1 (compradas) }
   *   abiertos  { '52': '2026-12-17' }: cada desafío abierto con una llave (el día en que se abrió)
   * y el saldo es lo ganado menos lo abierto. Al juntar dos dispositivos: de cada ganancia, la mayor (el mismo desafío
   * del día jugado en los dos lados da UNA llave, no dos; dos videos acá y uno allá ese día son dos); las compras
   * tienen id propio, así que se suman las de los dos lados (las monedas ya se descontaron en cada uno); los abiertos
   * se unen. Si los dos abrieron el mismo desafío sin sincronizar, queda abierto una vez y se gastó una sola llave:
   * el error, si lo hay, es a favor del jugador.
   */
  function juntarLlaves(l, n) {
    const a = esObj(l) ? l : {}, z = esObj(n) ? n : {};
    const out = { ganadas: {}, abiertos: {} };
    for (const lado of [a, z]) {
      for (const [c, v] of Object.entries(esObj(lado.ganadas) ? lado.ganadas : {})) out.ganadas[c] = Math.max(Number(out.ganadas[c]) || 0, Number(v) || 0);
      for (const [c, v] of Object.entries(esObj(lado.abiertos) ? lado.abiertos : {})) if (!out.abiertos[c] || String(v) < String(out.abiertos[c])) out.abiertos[c] = v;
    }
    return out;
  }
  function juntar(b, l, n, k) {
    if (k === 'llaves' && (esObj(l) || esObj(n))) return juntarLlaves(l, n);
    // récords de la práctica (por largo y reloj): el mejor de cada lado, nunca se suman
    if (k === 'records' && (esObj(l) || esObj(n))) {
      const out = copia(esObj(n) ? n : {});
      for (const [c, v] of Object.entries(esObj(l) ? l : {})) out[c] = Math.max(Number(out[c]) || 0, Number(v) || 0);
      return out;
    }
    if (DEL_DIA.test(k) && !igual(l, n)) { const d = delDia(l, n, k); if (d) return d; }
    // estrellas de cada piso (v2.55): queda la mejor de cada lado, nunca se suman
    if (k === 'estrellas' && (esObj(l) || esObj(n))) {
      const out = copia(esObj(n) ? n : {});
      for (const [c, v] of Object.entries(esObj(l) ? l : {})) out[c] = Math.max(Number(out[c]) || 0, Number(v) || 0);
      return out;
    }
    // el pedido de reseña (vistos.resena): las veces y el día, el mayor; si puntuó en un lado, puntuó
    if (k === 'resena' && esObj(l) && esObj(n)) {
      const out = { veces: Math.max(l.veces || 0, n.veces || 0) };
      const dia = [l.dia, n.dia].filter(Boolean).sort().pop(); if (dia) out.dia = dia;
      if (l.puntuo || n.puntuo) out.puntuo = true;
      return out;
    }
    if (l === undefined) return b === undefined ? copia(n) : undefined;   // lo borró este dispositivo (o nunca lo tuvo)
    if (n === undefined) return b === undefined ? copia(l) : undefined;
    if (igual(l, b)) return copia(n);
    if (igual(n, b)) return copia(l);
    if (typeof l === 'number' && typeof n === 'number') {
      if (MAXIMO.test(k) || typeof b !== 'number') return Math.max(l, n);
      return Math.max(0, n + (l - b));
    }
    if (Array.isArray(l) && Array.isArray(n)) {
      const vistos = new Set(), out = [];
      for (const x of [...l, ...n]) { const j = JSON.stringify(x); if (!vistos.has(j)) { vistos.add(j); out.push(copia(x)); } }
      if (k === 'mejoresPalabras') return out.filter((x, i) => out.findIndex((y) => y.p === x.p) === i).sort((x, y) => y.n - x.n || String(x.p).localeCompare(y.p)).slice(0, 10);
      if (k === 'historial') return out.sort((x, y) => String(y.fecha).localeCompare(String(x.fecha)) || y.puntos - x.puntos).slice(0, 20);
      return out;
    }
    // una entrada que apareció en los dos lados a la vez (el mismo día jugado en dos lados): queda la de acá entera
    if (esObj(l) && esObj(n) && esObj(b) && !ENTERO.test(k)) {
      const out = {};
      for (const c of new Set([...Object.keys(n), ...Object.keys(l)])) { const v = juntar(b[c], l[c], n[c], c); if (v !== undefined) out[c] = v; }
      return out;
    }
    return copia(l);
  }
  function fusionar(base, local, nube) {
    if (!base) return copia(local);
    const p = juntar(base, local, nube, '');
    const deNube = String(nube.ultimoDiario || '') > String(local.ultimoDiario || '');
    p.racha = deNube ? nube.racha : local.racha;
    p.ultimoDiario = deNube ? nube.ultimoDiario : local.ultimoDiario;
    p.mejorRacha = Math.max(p.racha || 0, local.mejorRacha || 0, nube.mejorRacha || 0);
    if (window.WW && window.WW.nivelPorXp) p.nivel = window.WW.nivelPorXp(p.xp);
    // el Gran Ceibo tiene sus propias reglas (game/js/arbol.js): el nivel más alto, la mejor estrella de cada nivel y
    // los puntos de la primera vez; las vidas y el último anuncio son de este dispositivo. Si un lado venía de una
    // versión sin árbol, se migra la Torre ya juntada.
    const A = window.WWArbol;
    if (A && (local.arbol || nube.arbol)) {
      p.arbol = A.fusionar(local.arbol, nube.arbol);
      // la novedad del Gran Ceibo (v3) es para el que ya jugaba. deAntes se decide al migrar, y en un dispositivo nuevo eso
      // pasa antes de sincronizar (con un perfil vacío): si el otro lado viene de una versión sin árbol y ahí jugaba,
      // jugaba de antes. Un lado sin árbol nunca vio el árbol: sus partidas son de antes. Si acá se había salteado la
      // novedad por mago nuevo (vistos.nov3 = 'nuevo') y ningún lado la vio de verdad, sale una vez.
      const jugo = (o) => !!(o && !o.arbol && ((o.stats && o.stats.partidas > 0) || (o.arcade && o.arcade.partidas > 0) || Object.keys((o.torre && o.torre.primera) || {}).length));
      if (!p.arbol.deAntes && (jugo(local) || jugo(nube))) p.arbol.deAntes = true;
      const vio = (o) => !!(o && o.vistos && o.vistos.nov3 === true);
      if (vio(local) || vio(nube)) p.vistos = Object.assign({}, p.vistos, { nov3: true });   // vista de verdad en un lado: vista
      else if (p.arbol.deAntes && p.vistos && p.vistos.nov3) { p.vistos = Object.assign({}, p.vistos); delete p.vistos.nov3; }
      A.migrarTodos(p);
    }
    return p;
  }

  const Estado = {
    perfil: null,
    fusionar,

    /** ¿Se puede guardar en este navegador? */
    almacenamientoOk() { try { localStorage.setItem('ww.prueba', '1'); localStorage.removeItem('ww.prueba'); return true; } catch (e) { return false; } },

    nombres() { return Object.keys(leerTodos()).sort(); },

    cargar(nombre) {
      const todos = leerTodos();
      let n = nombre;
      if (!n) { try { n = localStorage.getItem(CLAVE_ACTUAL); } catch (e) { n = null; } }
      if (!n) n = actualMem;
      if (!n || !todos[n]) return null;
      const base = perfilNuevo(n);
      this.perfil = Object.assign(base, todos[n]);
      // completar campos nuevos de versiones viejas
      for (const k of ['arcade', 'torre', 'practica', 'stats', 'inventario', 'ajustes', 'llaves']) {
        this.perfil[k] = Object.assign(perfilNuevo(n)[k], this.perfil[k] || {});
      }
      actualMem = n;
      try { localStorage.setItem(CLAVE_ACTUAL, n); } catch (e) { /* nada */ }
      return this.perfil;
    },

    crear(nombre) {
      const n = String(nombre || '').trim().slice(0, 16);
      if (!n) return null;
      const todos = leerTodos();
      if (!todos[n]) { todos[n] = perfilNuevo(n); guardarTodos(todos); }
      return this.cargar(n);
    },

    guardar() {
      if (!this.perfil) return;
      const todos = leerTodos();
      todos[this.perfil.nombre] = this.perfil;
      guardarTodos(todos);
      if (this.alGuardar) try { this.alGuardar(this.perfil); } catch (e) { /* la nube nunca frena el juego */ }
    },

    renombrar(nuevo) {
      const n = String(nuevo || '').trim().slice(0, 16);
      if (!n || !this.perfil) return false;
      const todos = leerTodos();
      if (todos[n] && n !== this.perfil.nombre) return false;
      delete todos[this.perfil.nombre];
      this.perfil.nombre = n;
      todos[n] = this.perfil;
      guardarTodos(todos);
      try { localStorage.setItem(CLAVE_ACTUAL, n); } catch (e) { /* nada */ }
      return true;
    },

    borrar(nombre) {
      const todos = leerTodos();
      delete todos[nombre];
      guardarTodos(todos);
      if (this.perfil && this.perfil.nombre === nombre) { this.marcarNulo('borrar'); this.perfil = null; try { localStorage.removeItem(CLAVE_ACTUAL); } catch (e) { /* nada */ } }
    },

    /** Saca ese mago del dispositivo y deja una copia escondida por 30 días (respaldo()). */
    apartar(nombre) {
      const p = leerTodos()[nombre];
      if (!p) return;
      const r = this.respaldo();
      r[p.creado || nombre] = { t: Date.now(), perfil: p };
      try { localStorage.setItem(CLAVE_RESPALDO, JSON.stringify(r)); } catch (e) { /* sin espacio: se borra igual */ }
      this.borrar(nombre);
    },
    /** Los magos apartados en los últimos 30 días: {clave: {t, perfil}}. Para soporte (se trae con importar). */
    respaldo() {
      let r = {};
      try { r = JSON.parse(localStorage.getItem(CLAVE_RESPALDO) || '{}') || {}; } catch (e) { r = {}; }
      for (const k of Object.keys(r)) if (!(r[k] && Date.now() - r[k].t < DIAS_RESPALDO * 864e5)) delete r[k];
      return r;
    },

    /** Quién dejó el juego sin mago (para el diagnóstico de App.sinMago, 11/12/2026). */
    marcarNulo(como) { this.ultimoNulo = { como, t: Date.now(), pila: String(new Error().stack || '').slice(0, 700) }; },
    salir() { this.marcarNulo('salir'); this.perfil = null; try { localStorage.removeItem(CLAVE_ACTUAL); } catch (e) { /* nada */ } },

    /** Todos los perfiles del dispositivo (solo lectura, para rankings). */
    todos() { return leerTodos(); },

    /** Suma XP y devuelve {antes, despues, subio}. */
    sumarXp(xp) {
      const p = this.perfil;
      const antes = p.nivel;
      p.xp += Math.max(0, Math.round(xp));
      p.nivel = window.WW.nivelPorXp(p.xp);
      return { antes, despues: p.nivel, subio: p.nivel > antes };
    },

    sumarMonedas(n) {
      const p = this.perfil;
      p.monedas = Math.max(0, p.monedas + n);
      if (n > 0) p.stats.monedasTotales += n;
    },

    // ------------------------------------------------ llaves del archivo (ver juntarLlaves)
    /** Llaves para usar: lo ganado menos los desafíos abiertos con llave. */
    llaves(p) {
      const L = (p || this.perfil || {}).llaves || {};
      const g = Object.values(L.ganadas || {}).reduce((a, v) => a + (Number(v) || 0), 0);
      return Math.max(0, g - Object.keys(L.abiertos || {}).length);
    },
    /** Llaves que ya dieron los videos el día `hoy`. */
    llavesVideo(hoy) { const L = this.perfil.llaves || {}; return Number((L.ganadas || {})['v' + hoy]) || 0; },
    /**
     * Suma una llave: 'diario' (una por día, la primera vez que se termina el desafío), 'video' (hasta `topeVideo` por
     * día) o 'compra'. Con `max` llaves guardadas no suma. Devuelve true si la sumó.
     */
    ganarLlave(tipo, hoy, o) {
      const p = this.perfil, opc = o || {};
      p.llaves = p.llaves || { ganadas: {}, abiertos: {} };
      const g = p.llaves.ganadas = p.llaves.ganadas || {};
      if (opc.max && this.llaves(p) >= opc.max) return false;
      if (tipo === 'diario') { if (g['d' + hoy]) return false; g['d' + hoy] = 1; return true; }
      if (tipo === 'video') { const v = Number(g['v' + hoy]) || 0; if (v >= (opc.topeVideo || 2)) return false; g['v' + hoy] = v + 1; return true; }
      if (tipo === 'compra') { g['m' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)] = 1; return true; }
      return false;
    },
    /** ¿Ese desafío del archivo ya se abrió con una llave? */
    archivoAbierto(n) { const L = this.perfil.llaves || {}; return !!(L.abiertos && L.abiertos[n]); },
    /** Abre el desafío `n` del archivo con una llave (queda abierto para siempre). Devuelve true si se pudo. */
    abrirConLlave(n, hoy) {
      const p = this.perfil;
      if (this.archivoAbierto(n)) return true;
      if (this.llaves(p) <= 0) return false;
      p.llaves.abiertos = p.llaves.abiertos || {};
      p.llaves.abiertos[n] = hoy;
      return true;
    },

    /**
     * La Biblioteca (v2.71): un video abre ESE desafío para siempre. Va al mismo libro que las llaves, con una ganada
     * propia ('a' + desafío) por cada abierto, así el saldo de llaves no cambia y juntar dos dispositivos no duplica nada.
     */
    abrirConVideo(n, hoy) {
      const p = this.perfil;
      p.llaves = p.llaves || { ganadas: {}, abiertos: {} };
      p.llaves.ganadas = p.llaves.ganadas || {}; p.llaves.abiertos = p.llaves.abiertos || {};
      if (this.archivoAbierto(n)) return true;
      p.llaves.ganadas['a' + n] = 1;
      p.llaves.abiertos[n] = hoy;
      return true;
    },

    // ------------------------------------------------ récords de la práctica
    /** Clave del récord: largo + 'r' (3 minutos) o 's' (sin fin). */
    claveRecord(largo, reloj) { return String(largo) + (reloj ? 'r' : 's'); },
    record(largo, reloj) { const r = (this.perfil.practica || {}).records || {}; return Number(r[this.claveRecord(largo, reloj)]) || 0; },
    /** Anota los puntos de una práctica; devuelve el récord anterior si lo superó (0 si era el primero), o null. */
    anotarRecord(largo, reloj, puntos) {
      const pr = this.perfil.practica = this.perfil.practica || { partidas: 0 };
      pr.records = pr.records || {};
      const k = this.claveRecord(largo, reloj), antes = Number(pr.records[k]) || 0;
      if (!(puntos > antes)) return null;
      pr.records[k] = puntos;
      return antes;
    },

    /** Actualiza la racha con un diario jugado en `fecha`. */
    /** Días sin jugar entre el último diario y `fecha` (sin contar ninguno de los dos). */
    diasPerdidos(fecha) {
      const p = this.perfil;
      if (!p.ultimoDiario) return 0;
      const d = Math.round((new Date(fecha + 'T12:00:00') - new Date(p.ultimoDiario + 'T12:00:00')) / 86400000);
      return Math.max(0, d - 1);
    },
    /**
     * Actualiza la racha con un diario jugado en `fecha`. Si faltaste días y tenés velas de racha,
     * se consume una vela por día perdido y la racha sigue. Devuelve cuántas velas se usaron.
     */
    registrarRacha(fecha) {
      const p = this.perfil;
      if (p.ultimoDiario === fecha) return 0;
      if (p.ultimoDiario && fecha < p.ultimoDiario) return 0;   // un diario viejo que se cierra tarde no mueve la racha para atrás
      const perdidos = this.diasPerdidos(fecha), velas = p.inventario.vela || 0;
      let usadas = 0;
      if (p.ultimoDiario && perdidos === 0) p.racha += 1;
      else if (p.ultimoDiario && perdidos <= velas) { usadas = perdidos; p.inventario.vela = velas - perdidos; p.racha += 1; p.stats.velasUsadas = (p.stats.velasUsadas || 0) + perdidos; }
      else p.racha = 1;
      p.mejorRacha = Math.max(p.mejorRacha, p.racha);
      p.ultimoDiario = fecha;
      return usadas;
    },
    /** Racha que se muestra hoy: sigue viva si jugaste ayer o si las velas alcanzan para los días perdidos. */
    rachaVigente(fechaHoy) {
      const p = this.perfil;
      if (!p.ultimoDiario) return 0;
      if (p.ultimoDiario === fechaHoy) return p.racha;
      return this.diasPerdidos(fechaHoy) <= (p.inventario.vela || 0) ? p.racha : 0;
    },

    /**
     * Pedir la reseña en Play (lab/pedir-resena.html, opción A): ¿toca hoy, al terminar el desafío de `hoy`?
     * Desde el segundo día distinto de juego (el día en que se creó el mago o el de otro diario), como mucho 2 veces,
     * 7 días entre una y otra y nunca más si tocó "Puntuar". Queda en vistos.resena, que viaja con la cuenta.
     */
    resenaToca(hoy) {
      const p = this.perfil;
      if (!p || !hoy) return false;
      const r = (p.vistos && p.vistos.resena) || {};
      if (r.puntuo || (r.veces || 0) >= 2) return false;
      if (r.dia && Math.round((new Date(hoy + 'T12:00:00') - new Date(r.dia + 'T12:00:00')) / 864e5) < 7) return false;
      const dias = new Set(Object.keys(p.diarios || {}));
      const creado = p.creado ? new Date(p.creado) : null;
      if (creado && !isNaN(creado) && window.WW && window.WW.claveDia) dias.add(window.WW.claveDia(creado));
      return [...dias].some((d) => d < hoy);
    },
    /** Se mostró el cartel (`puntuo` false) o tocó "Puntuar en Play" (true). */
    resenaMarcar(hoy, puntuo) {
      const p = this.perfil;
      const r = Object.assign({ veces: 0 }, p.vistos && p.vistos.resena);
      if (puntuo) r.puntuo = true; else { r.veces = (r.veces || 0) + 1; r.dia = hoy; }
      p.vistos = Object.assign({}, p.vistos, { resena: r });
      this.guardar();
    },

    /** Misiones del día: las regenera si cambió la fecha. */
    misionesHoy(fechaHoy) {
      const p = this.perfil;
      if (!p.misiones || p.misiones.fecha !== fechaHoy) {
        p.misiones = { fecha: fechaHoy, lista: window.WW.misionesDelDia(new Date(fechaHoy + 'T12:00:00')), bonus: false };
      } else if (!p.misiones.lista.some((x) => x.temporada)) {
        // misiones generadas con una versión sin temporadas: se suma la de temporada sin tocar las otras
        const extra = window.WW.misionesDelDia(new Date(fechaHoy + 'T12:00:00')).find((x) => x.temporada);
        if (extra) p.misiones.lista.push(extra);
      }
      // v2.70: la misión de la Torre ("llegá al piso N") pasó a ser del Gran Ceibo ("pasá N niveles"); la de hoy se reescribe
      const pl = (window.WW.PLANTILLAS_MISIONES || []).find((x) => x.id === 'piso');
      for (const x of p.misiones.lista) {
        if (!pl || x.id !== 'piso' || x.texto === pl.texto(x.meta)) continue;
        x.texto = pl.texto(x.meta); x.icono = pl.icono;
        if (!x.hecha) x.progreso = 0;
      }
      return p.misiones;
    },

    /** Registra las mejores palabras (hasta 10) por puntos. */
    registrarMejorPalabra(palabra, puntos) {
      const s = this.perfil.stats;
      if (!Array.isArray(s.mejoresPalabras)) s.mejoresPalabras = [];
      if (s.mejoresPalabras.some((x) => x.p === palabra)) return;
      s.mejoresPalabras.push({ p: palabra, n: puntos });
      s.mejoresPalabras.sort((a, b) => b.n - a.n || a.p.localeCompare(b.p));
      s.mejoresPalabras = s.mejoresPalabras.slice(0, 10);
    },

    /** Avisos cuando el perfil se guarda (cuenta.js sube el progreso a la nube un rato después). */
    alGuardar: null,

    /**
     * Trae un perfil de la nube a este dispositivo: reemplaza al mago con ese `creado` (o al del mismo nombre)
     * y lo deja activo. Si el nombre está ocupado por otro mago de acá, le agrega un número.
     */
    instalar(datos) {
      const todos = leerTodos();
      let viejo = Object.keys(todos).find((k) => todos[k].creado && todos[k].creado === datos.creado);
      let n = String(datos.nombre || 'Mago').trim().slice(0, 16) || 'Mago';
      if (viejo && viejo !== n) delete todos[viejo];
      for (let i = 2; todos[n] && todos[n].creado !== datos.creado && i < 99; i++) n = String(datos.nombre).slice(0, 13) + ' ' + i;
      todos[n] = Object.assign({}, datos, { nombre: n });
      guardarTodos(todos);
      vaciar();
      return this.cargar(n);
    },

    exportar() { return JSON.stringify(leerTodos()); },
    importar(json) {
      const obj = JSON.parse(json);
      if (!obj || typeof obj !== 'object') throw new Error('formato');
      const todos = leerTodos();
      Object.assign(todos, obj);
      guardarTodos(todos);
    },
  };

  window.WWEstado = Estado;
})();
