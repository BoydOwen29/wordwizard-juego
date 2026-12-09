/**
 * Word Wizard — uso anónimo, para el tablero de métricas (tools/tablero.js).
 * Manda, sin esperar respuesta: que se abrió el juego y cada partida terminada (con su modo), junto con un
 * identificador al azar de este dispositivo, la plataforma, la versión, el idioma y la zona horaria. Nada personal.
 * Tabla y función: supabase/migrations/20261012220000_actividad.sql y 20261014180000_actividad_zona.sql. Si falla (sin internet), no pasa nada.
 */
(function () {
  'use strict';
  const LS = 'ww.disp';

  function dispositivo() {
    try {
      let id = localStorage.getItem(LS);
      if (!id) { id = crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => (Math.random() * 16 | 0).toString(16)); localStorage.setItem(LS, id); }
      return id;
    } catch (e) { return null; }
  }

  /** android-app (la de Play), pwa-ios / pwa-android / pwa-pc (instalada) o web-ios / web-android / web-pc. */
  function plataforma() {
    const ua = navigator.userAgent || '';
    const so = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1) ? 'ios' : /Android/.test(ua) ? 'android' : 'pc';
    let twa = false;
    try {
      if (document.referrer.startsWith('android-app://')) sessionStorage.setItem('ww.twa', '1');
      twa = sessionStorage.getItem('ww.twa') === '1';
      // el referrer no siempre llega: la app de Play es la única que trae el cobro de Google (Digital Goods)
      if (!twa && typeof window.getDigitalGoodsService === 'function') twa = true;
    } catch (e) { /* nada */ }
    if (twa) return 'android-app';
    const instalada = navigator.standalone || (window.matchMedia && matchMedia('(display-mode: standalone)').matches);
    return (instalada ? 'pwa-' : 'web-') + so;
  }

  function marcar(fecha, version, modo) {
    const R = window.WWRanking;
    if (!R || !R.activo() || !fecha) return;
    const id = dispositivo(); if (!id) return;
    if (esRobot()) return;
    const idioma = (window.WWI18n && window.WWI18n.idiomaDatos) || 'es';
    const datos = { p_dispositivo: id, p_fecha: fecha, p_plataforma: plataforma(), p_version: version || null, p_idioma: idioma, p_modo: modo || null };
    const mandar = (d) => fetch(`${R.CONFIG.url}/rest/v1/rpc/actividad_marcar`, {
      method: 'POST', keepalive: true,
      headers: { apikey: R.CONFIG.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(d),
    });
    // con la zona horaria (de qué país se juega) y el origen; si la base todavía no los conoce, sin ellos
    const conZona = Object.assign({ p_zona: zona() }, datos);
    mandar(Object.assign({ p_origen: origen() }, conZona))
      .then((r) => { if (!r.ok) return mandar(conZona).then((r2) => { if (!r2.ok) return mandar(datos); }); })
      .catch(() => { /* sin internet: no importa */ });
  }

  /**
   * De dónde llegó este dispositivo (07/12/2026, para medir los anuncios): la app de Android 1.0.4 abre el juego con
   * ?origen=anuncio | play | otro-<fuente> (sale del "install referrer" de Play); en la web, ?origen= o ?de= en el link.
   * Se guarda el primero y no cambia más.
   */
  const LS_ORIGEN = 'ww.origen';
  function origen() {
    try {
      let o = localStorage.getItem(LS_ORIGEN);
      if (!o) {
        const q = new URLSearchParams(location.search);
        const v = (q.get('origen') || q.get('de') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 30);
        if (v) { o = v; localStorage.setItem(LS_ORIGEN, o); }
      }
      return o || null;
    } catch (e) { return null; }
  }
  origen();   // al cargar, antes de que algo cambie la dirección

  /** La zona horaria del dispositivo (America/Argentina/Buenos_Aires…): el país, sin ubicación exacta. */
  function zona() { try { return (Intl.DateTimeFormat().resolvedOptions().timeZone || '').slice(0, 40) || null; } catch (e) { return null; } }

  /** Buscadores, vistas previas de links y pruebas automáticas (la revisión de Play): no son jugadores. */
  function esRobot() {
    try {
      return !!navigator.webdriver || /bot|crawl|spider|slurp|headless|lighthouse|inspectiontool/i.test(navigator.userAgent || '');
    } catch (e) { return false; }
  }

  /**
   * Un evento suelto con su hora (v2.62; tabla eventos, supabase/migrations/20261209180000_eventos.sql): abrio, abandono,
   * oculto, poder, guia_ayuda, aviso_toco, pase_visto, pase_toque. extra: { modo, seg, palabras, dato }. Sin esperar respuesta.
   */
  function evento(tipo, extra, version) {
    const R = window.WWRanking;
    if (!R || !R.activo() || esRobot()) return;
    const id = dispositivo(); if (!id) return;
    const x = extra || {};
    const num = (v) => (Number.isFinite(v) ? Math.round(v) : null);
    fetch(`${R.CONFIG.url}/rest/v1/rpc/evento_marcar`, {
      method: 'POST', keepalive: true,
      headers: { apikey: R.CONFIG.key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_dispositivo: id, p_tipo: tipo, p_modo: x.modo || null, p_seg: num(x.seg), p_palabras: num(x.palabras), p_dato: x.dato == null ? null : String(x.dato), p_version: version || null }),
    }).catch(() => { /* sin internet: no importa */ });
  }

  window.WWMetricas = { marcar, evento, plataforma, esRobot };
})();
