/**
 * Word Wizard — recordatorio diario (notificación push), opcional y apagado de entrada.
 * Se prende en Ajustes o cuando el juego lo ofrece (hasta dos veces, en días distintos, al terminar una partida; v2.61). Un aviso por día a la hora
 * elegida, solo si ese día todavía no jugaste el desafío. El servidor (supabase/functions/recordatorio) solo "toca"
 * el celular; el texto lo arma sw.js con lo que este módulo deja en la caché 'ww-recordatorio'.
 * Anda en Android (Chrome y la app de Play) y en iPhone solo con el juego instalado en la pantalla de inicio.
 */
(function () {
  'use strict';

  // clave pública VAPID (la privada está solo en los secretos de Supabase y en .env.vapid, fuera de git)
  const VAPID = 'BOXo27wAr6HhU3HitwrgKJCY_m0J9Tyr2DfWFlFF8sXSBt4voQYK7ObCSdGdEI5LdA1IQsYkd4P0LJUteOjAAHY';
  const LS = 'ww.recordatorio';
  const HORA_DEF = 19;

  const leer = () => { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } };
  const escribir = (d) => { try { localStorage.setItem(LS, JSON.stringify(d)); } catch (e) { /* nada */ } };
  const idioma = () => (window.WWI18n && window.WWI18n.idioma) || 'es';

  function disponible() {
    if (!('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return false;
    if (!/^https:|^http:\/\/localhost/.test(location.href)) return false;
    return true;
  }
  /** En iPhone hay que tener el juego instalado (pantalla de inicio) para recibir avisos. */
  function pideInstalar() {
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    return ios && !navigator.standalone && !(window.matchMedia && matchMedia('(display-mode: standalone)').matches);
  }

  async function rpc(fn, args) {
    const R = window.WWRanking;
    if (!R || !R.CONFIG.url) return false;
    try {
      const res = await fetch(`${R.CONFIG.url}/rest/v1/rpc/${fn}`, { method: 'POST', headers: { apikey: R.CONFIG.key, 'Content-Type': 'application/json' }, body: JSON.stringify(args) });
      return res.ok;
    } catch (e) { return false; }
  }

  const b64aBytes = (s) => { const p = '='.repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, '+').replace(/_/g, '/')); return Uint8Array.from(b, (c) => c.charCodeAt(0)); };

  async function suscripcion(crear) {
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (!sub && crear) sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64aBytes(VAPID) });
    return sub;
  }

  /** Datos para el texto del aviso (los lee sw.js): idioma, racha y último día jugado. */
  async function guardarDatos(extra) {
    const d = Object.assign(leer().datos || {}, extra || {}, { idioma: idioma() });
    if (d.vidasEn && Date.now() - d.vidasEn > 2 * 3600e3) { delete d.vidasEn; delete d.vidasNivel; }   // el aviso de vidas ya pasó
    const r = leer(); r.datos = d; escribir(r);
    try { const c = await caches.open('ww-recordatorio'); await c.put('./recordatorio.json', new Response(JSON.stringify(d), { headers: { 'Content-Type': 'application/json' } })); } catch (e) { /* sin caché */ }
  }

  /** Prende (o cambia la hora). Devuelve 'ok', 'denegado', 'instalar' o 'error'. Llamar desde un toque. */
  async function prender(hora) {
    if (!disponible()) return 'error';
    if (pideInstalar()) return 'instalar';
    const permiso = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permiso !== 'granted') return 'denegado';
    try {
      const sub = await suscripcion(true);
      const h = Number.isInteger(hora) ? hora : HORA_DEF;
      const zona = (Intl.DateTimeFormat().resolvedOptions().timeZone) || '';
      const ok = await rpc('push_guardar', { p_endpoint: sub.endpoint, p_zona: zona, p_hora: h, p_idioma: idioma() });
      if (!ok) return 'error';
      const r = leer(); r.on = true; r.hora = h; r.preguntado = true; escribir(r);
      await guardarDatos();
      // Si ya jugó el desafío de hoy (lo normal: se ofrece al terminarlo), avisarle al servidor; si no, esa misma noche
      // le llegaba "¿Jugás el desafío de hoy?" habiéndolo jugado (v2.64.6). El servidor ignora fechas viejas.
      const ult = (leer().datos || {}).ultimoDiario;
      if (ult) await rpc('push_jugo', { p_endpoint: sub.endpoint, p_fecha: ult });
      return 'ok';
    } catch (e) { return 'error'; }
  }

  async function apagar() {
    const r = leer(); r.on = false; r.preguntado = true; r.apagado = true; escribir(r);   // lo apagó él: no se vuelve a ofrecer
    try { const sub = await suscripcion(false); if (sub) { await rpc('push_borrar', { p_endpoint: sub.endpoint }); await sub.unsubscribe(); } } catch (e) { /* nada */ }
  }

  /** Jugó el desafío de hoy: ese día no se avisa, y el próximo aviso usa la racha nueva. */
  async function jugo(fecha, racha) {
    await guardarDatos({ ultimoDiario: fecha, racha: racha || 0 });
    if (!leer().on || !disponible()) return;
    try { const sub = await suscripcion(false); if (sub) await rpc('push_jugo', { p_endpoint: sub.endpoint, p_fecha: fecha }); } catch (e) { /* nada */ }
  }

  /**
   * v2.72 (lab/retencion-arbol.html, E): "Avisame cuando vuelvan las vidas". Usa el mismo push que el recordatorio, pero
   * no prende el diario (push_vidas entra con diario = false si no lo tenía). `cuando` en ms; `nivel` va en el texto.
   * Devuelve 'ok', 'denegado', 'instalar' o 'error'. Llamar desde un toque.
   */
  async function avisarVidas(cuando, nivel) {
    if (!disponible()) return 'error';
    if (pideInstalar()) return 'instalar';
    const permiso = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    if (permiso !== 'granted') return 'denegado';
    try {
      const sub = await suscripcion(true);
      const zona = (Intl.DateTimeFormat().resolvedOptions().timeZone) || '';
      const ok = await rpc('push_vidas', { p_endpoint: sub.endpoint, p_zona: zona, p_idioma: idioma(), p_cuando: new Date(cuando).toISOString() });
      if (!ok) return 'error';
      await guardarDatos({ vidasEn: cuando, vidasNivel: nivel });
      return 'ok';
    } catch (e) { return 'error'; }
  }
  /** El aviso de vidas que todavía no llegó (para no pedirlo dos veces). */
  const vidasPedido = () => { const d = leer().datos || {}; return d.vidasEn && d.vidasEn > Date.now() ? d.vidasEn : 0; };
  /** Volvió a jugar el árbol: el aviso pendiente ya no hace falta (en el servidor y acá). */
  async function cancelarVidas() {
    const d = leer().datos || {};
    if (!d.vidasEn) return;
    const pendiente = d.vidasEn > Date.now();
    await guardarDatos({ vidasEn: 0, vidasNivel: 0 });
    if (!pendiente || !disponible()) return;
    try { const sub = await suscripcion(false); if (sub) await rpc('push_vidas', { p_endpoint: sub.endpoint, p_zona: '', p_idioma: idioma(), p_cuando: null }); } catch (e) { /* nada */ }
  }

  const estado = () => { const r = leer(); return { on: !!r.on && disponible() && (!('Notification' in window) || Notification.permission === 'granted'), hora: Number.isInteger(r.hora) ? r.hora : HORA_DEF, preguntado: !!r.preguntado }; };
  function marcarPreguntado() { const r = leer(); r.preguntado = true; escribir(r); }
  /** Cuántas veces se ofreció y el último día (v2.61). Antes se ofrecía una sola vez: "preguntado" cuenta como una. */
  function ofertas() { const r = leer(); return { n: (r.ofertas && r.ofertas.n) || (r.preguntado ? 1 : 0), dia: (r.ofertas && r.ofertas.dia) || '', apagado: !!r.apagado }; }
  function marcarOferta(dia) { const r = leer(); const o = ofertas(); r.ofertas = { n: o.n + 1, dia }; r.preguntado = true; escribir(r); }

  window.WWRecordatorio = { disponible, pideInstalar, prender, apagar, jugo, estado, marcarPreguntado, ofertas, marcarOferta, avisarVidas, vidasPedido, cancelarVidas, HORA_DEF };
})();
