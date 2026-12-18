/**
 * Word Wizard — amigos (v2.63). Modelo mixto (decisión de Owen, 09/12/2026; base: supabase/migrations/20261211120000_amigos_solicitudes.sql):
 *   - código DIRECTO: el que pasás a propósito desde Amigos (link o "K7MP-3XQA" para tipear). Suma de una, de los dos lados.
 *   - código de SOLICITUD: va en lo que se comparte para todos (el resultado, el QR de Recomendalo). Manda una solicitud.
 *   - quitar o rechazar bloquea en silencio; "Cambiar mi link" deja sin efecto los links viejos.
 * Los amigos se ven entre ellos en el ranking: el mismo ranking mundial, filtrado por la lista.
 * Usa la sesión del ranking (WWRanking): sin nube (compu de desarrollo, sin señal) no hace nada.
 *
 *   WWAmigos.codigos(clave, nombre)    → Promise<{directo, solicitud}|null>   mis códigos (los crea la primera vez; lo guardado
 *                                        sirve 10 minutos, así un "Cambiar mi link" hecho en otro dispositivo llega)
 *   WWAmigos.codigosGuardados(clave)   → {directo, solicitud}|null            sin red (para compartir en el mismo toque)
 *   WWAmigos.rotar(clave)              → Promise<{directo, solicitud}|null>   "Cambiar mi link"
 *   WWAmigos.link(codigo) · formato(codigo) → 'https://…/?amigo=k7mp3xqa' · 'K7MP-3XQA'
 *   WWAmigos.sumar(clave, nombre, cod) → Promise<{estado, nombre?}>  estado: ok | ya | pedida | ya_pedida | lleno | propio | invalido | espera | red
 *   WWAmigos.lista(clave, {fresca})    → Promise<[{amigo, nombre}]|null>   (null: sin nube)
 *   WWAmigos.solicitudes(clave, {fresca}) → Promise<[{de, nombre}]|null>   las que me mandaron
 *   WWAmigos.responder(clave, de, acepta) → Promise<{estado}>   ok | ya | lleno | rechazada | no_hay | red
 *   WWAmigos.quitar(clave, id)         → Promise<boolean>
 *   WWAmigos.ranking(clave, tipo, {fecha, lunes, numero, desde}) → Promise<[filas del ranking mundial de mis amigos y mías]|null>
 *                                        tipo: hoy | semana | torre | arbol (altura en el árbol: ranking_arbol)
 *   WWAmigos.pendiente / guardarPendiente / olvidarPendiente   el código que llegó por link y todavía no se usó
 *   WWAmigos.avisados(clave) / marcarAvisados(clave, ids)      los amigos que ya se anunciaron con "se sumó a tus amigos"
 * Lo guardado va por id de cuenta, el de la sesión con la que se hizo cada pedido. Un pedido que vuelve después de un
 * cambio (quitar, aceptar, sumar) no pisa lo nuevo: cada clave lleva un número de pedido y solo guarda el último.
 */
(function () {
  'use strict';
  const R = () => window.WWRanking;
  const idioma = () => (window.WWI18n && window.WWI18n.idiomaDatos) || 'es';
  const LS_LISTA = 'ww.amigos', LS_COD = 'ww.amigos.codigos', LS_SOL = 'ww.amigos.solicitudes', LS_PEND = 'ww.amigos.pendiente', LS_AVIS = 'ww.amigos.avisados';
  const URL_JUEGO = 'https://wordwizard.capralabsgames.com/';
  const VIGENCIA = 10 * 60000;   // la lista guardada sirve 10 minutos; después se pide de nuevo

  function leer(k, def) { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } }
  function escribir(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  // lo guardado va por cuenta (el id de la sesión): si cambia la cuenta (vincular, fusionar), se pide de nuevo
  const deCuenta = (k, id) => (id ? leer(k, {})[id] : null);
  function guardarDeCuenta(k, id, v) { if (!id) return; const t = leer(k, {}); t[id] = v; escribir(k, t); }
  const activo = () => !!(R() && R().activo());
  const miId = (clave) => (R() ? R().miId(clave) : null);
  // número de pedido por tipo de dato y mago: lo que vuelve de un pedido viejo no se guarda
  const turnos = {};
  const turno = (k, clave) => (turnos[k + '|' + clave] = (turnos[k + '|' + clave] || 0) + 1);
  const vigente = (k, clave, n) => turnos[k + '|' + clave] === n;
  /** 'K7MP-3XQA', 'k7mp 3xqa', un link entero… → 'k7mp3xqa' (o '' si no parece un código) */
  function normalizar(txt) {
    let s = String(txt || '').trim();
    const m = s.match(/[?&]amigo=([^&#\s]+)/i); if (m) s = m[1];
    s = s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return /^[a-z2-9]{8}$/.test(s) ? s : '';
  }
  const valido = (c) => !!normalizar(c);
  const formato = (c) => { const s = normalizar(c); return s ? (s.slice(0, 4) + '-' + s.slice(4)).toUpperCase() : ''; };
  const link = (c) => URL_JUEGO + '?amigo=' + normalizar(c);

  /** Devuelve {r, id}: la respuesta y el id de la sesión con la que se pidió (para guardarla bajo esa cuenta). */
  async function rpc(clave, nombre, fn, cuerpo) {
    const s = await R().sesion(clave);
    // el amigo nos ve por el nombre del ranking: que exista aunque todavía no haya mandado ningún resultado
    if (nombre) await R().asegurarNombre(clave, s, nombre).catch(() => {});
    const res = await R().rest('rpc/' + fn, { method: 'POST', body: JSON.stringify(cuerpo || {}) }, s);
    if (!res.ok) throw new Error('rpc ' + res.status);
    const t = await res.text();
    return { r: t ? JSON.parse(t) : null, id: s && s.id };
  }
  const codigosOk = (c) => c && valido(c.directo) && valido(c.solicitud);

  const soloCodigos = (c) => ({ directo: c.directo, solicitud: c.solicitud });
  async function codigos(clave, nombre) {
    if (!activo()) return null;
    const g = deCuenta(LS_COD, miId(clave));
    if (codigosOk(g) && Date.now() - (g.t || 0) < VIGENCIA) return soloCodigos(g);
    const n = turno(LS_COD, clave);
    try {
      const { r: c, id } = await rpc(clave, nombre, 'amigo_codigos');
      if (!codigosOk(c)) return codigosOk(g) ? soloCodigos(g) : null;
      if (vigente(LS_COD, clave, n)) guardarDeCuenta(LS_COD, id, { directo: c.directo, solicitud: c.solicitud, t: Date.now() });
      return soloCodigos(c);
    } catch (e) { return codigosOk(g) ? soloCodigos(g) : null; }
  }
  function codigosGuardados(clave) { const g = deCuenta(LS_COD, miId(clave)); return codigosOk(g) ? soloCodigos(g) : null; }
  async function rotar(clave) {
    if (!activo()) return null;
    const n = turno(LS_COD, clave);
    try {
      const { r: c, id } = await rpc(clave, null, 'amigo_rotar');
      if (!codigosOk(c)) return null;
      if (vigente(LS_COD, clave, n)) guardarDeCuenta(LS_COD, id, { directo: c.directo, solicitud: c.solicitud, t: Date.now() });
      return soloCodigos(c);
    } catch (e) { return null; }
  }

  async function sumar(clave, nombre, cod) {
    const c = normalizar(cod);
    if (!c) return { estado: 'invalido' };
    const mios = codigosGuardados(clave);
    if (mios && (c === mios.directo || c === mios.solicitud)) return { estado: 'propio' };
    if (!activo()) return { estado: 'red' };
    let r;
    turno(LS_LISTA, clave); turno(LS_SOL, clave);   // lo que esté en camino ya no vale
    try { r = (await rpc(clave, nombre, 'amigo_sumar', { p_codigo: c })).r; } catch (e) { return { estado: 'red' }; }
    if (!r || !r.estado) return { estado: 'red' };
    // ok: si el otro ya te había pedido, esa solicitud se borró en la base
    if (r.estado === 'ok' || r.estado === 'ya') await Promise.all([propia(clave), solicitudes(clave, { fresca: true })]);
    return r;
  }

  /** La lista de amigos. Guardada en el celular para mostrar algo al toque; {fresca} la pide a la base. */
  async function lista(clave, opc) {
    if (!activo()) return null;
    const id = miId(clave), mia = deCuenta(LS_LISTA, id);
    if (mia && !(opc && opc.fresca) && Date.now() - mia.t < VIGENCIA) return mia.l;
    if (!id) return [];   // nunca mandó nada ni invitó: no tiene cuenta, así que tampoco amigos
    const n = turno(LS_LISTA, clave);
    try {
      const { r, id: idPedido } = await rpc(clave, null, 'mis_amigos');
      const l = (r || []).map((x) => ({ amigo: x.amigo, nombre: x.nombre }));
      if (vigente(LS_LISTA, clave, n)) guardarDeCuenta(LS_LISTA, idPedido, { t: Date.now(), l });
      return l;
    } catch (e) { return mia ? mia.l : null; }
  }
  /** Después de un cambio mío (sumar, aceptar): la lista fresca, y los nuevos que trajo cuentan como ya avisados
   *  (los sumé yo: no hace falta decirme "se sumó a tus amigos"). */
  async function propia(clave) {
    const antes = listaGuardada(clave) || [];
    const l = await lista(clave, { fresca: true });
    const av = avisados(clave);
    if (l && av) marcarAvisados(clave, av.concat(l.filter((x) => !antes.some((y) => y.amigo === x.amigo)).map((x) => x.amigo)));
    return l;
  }
  // los amigos ya anunciados, aparte de la lista (que también refrescan Rankings, el resultado y el panel)
  function avisados(clave) { const m = deCuenta(LS_AVIS, miId(clave)); return Array.isArray(m) ? m : null; }
  function marcarAvisados(clave, ids) { guardarDeCuenta(LS_AVIS, miId(clave), Array.from(new Set(ids))); }
  /** Lo que había guardado la última vez (sin red), para saber quién es nuevo. null: nunca se pidió con esta cuenta. */
  function listaGuardada(clave) { const m = deCuenta(LS_LISTA, miId(clave)); return m ? m.l : null; }

  async function solicitudes(clave, opc) {
    if (!activo()) return null;
    const id = miId(clave), mia = deCuenta(LS_SOL, id);
    if (mia && !(opc && opc.fresca) && Date.now() - mia.t < VIGENCIA) return mia.l;
    if (!id) return [];
    const n = turno(LS_SOL, clave);
    try {
      const { r, id: idPedido } = await rpc(clave, null, 'mis_solicitudes');
      const l = (r || []).map((x) => ({ de: x.de, nombre: x.nombre }));
      if (vigente(LS_SOL, clave, n)) guardarDeCuenta(LS_SOL, idPedido, { t: Date.now(), l });
      return l;
    } catch (e) { return mia ? mia.l : null; }
  }
  function solicitudesGuardadas(clave) { const m = deCuenta(LS_SOL, miId(clave)); return m ? m.l : null; }

  async function responder(clave, de, acepta) {
    if (!activo()) return { estado: 'red' };
    let r;
    turno(LS_LISTA, clave); turno(LS_SOL, clave);
    try { r = (await rpc(clave, null, 'amigo_responder', { p_de: de, p_acepta: !!acepta })).r; } catch (e) { return { estado: 'red' }; }
    await Promise.all([propia(clave), solicitudes(clave, { fresca: true })]);
    return r || { estado: 'red' };
  }

  async function quitar(clave, idAmigo) {
    if (!activo()) return false;
    turno(LS_LISTA, clave);   // una lista que estaba en camino (todavía con él) ya no se guarda
    try { await rpc(clave, null, 'amigo_quitar', { p_amigo: idAmigo }); } catch (e) { return false; }
    // se saca de lo guardado ya, aunque la lista fresca no llegue
    const id = miId(clave), m = deCuenta(LS_LISTA, id);
    if (m) guardarDeCuenta(LS_LISTA, id, { t: m.t, l: m.l.filter((x) => x.amigo !== idAmigo) });
    await lista(clave, { fresca: true });
    return true;
  }

  /** Las filas del ranking mundial (las mismas vistas) solo de mis amigos y mías. tipo: hoy | semana | torre | arbol */
  async function ranking(clave, tipo, opc) {
    const l = await lista(clave);
    if (l === null) return null;
    const yo = miId(clave);
    const ids = l.map((x) => x.amigo).concat(yo ? [yo] : []);
    if (!ids.length) return [];
    const en = `usuario=in.(${ids.join(',')})&idioma=eq.${idioma()}`;
    const ruta = tipo === 'biblioteca' ? `ranking_biblioteca?${en}&numero=eq.${opc.numero}&select=usuario,nombre,puntos,palabras`
      // la Biblioteca: lo que jugaron mis amigos (y yo) desde una fecha, para las caritas de cada desafío
      : tipo === 'dias' ? `ranking_diario?${en}&fecha=gte.${opc.desde}&select=usuario,nombre,puntos,fecha`
      : tipo === 'arbol' ? `ranking_arbol?${en}&select=usuario,nombre,nivel,estrellas&order=nivel.desc,estrellas.desc`
      : tipo === 'torre' ? `ranking_torre_arcana?${en}&select=usuario,nombre,mejor_puntaje:puntaje,mejor_piso:piso,jefes`
      : tipo === 'semana' ? `ranking_semanal?${en}&semana=eq.${opc.lunes}&select=usuario,nombre,puntos,dias`
        : `ranking_diario?${en}&fecha=eq.${opc.fecha}&select=usuario,nombre,puntos,palabras,rango`;
    try { const res = await R().rest(ruta); return res.ok ? await res.json() : null; } catch (e) { return null; }
  }

  // el código que llegó por link: se guarda hasta poder usarlo (sin señal, en la partida guiada, etc.)
  const pendiente = () => { try { return localStorage.getItem(LS_PEND); } catch (e) { return null; } };
  function guardarPendiente(c) { const s = normalizar(c); if (s) try { localStorage.setItem(LS_PEND, s); } catch (e) { /* nada */ } }
  function olvidarPendiente() { try { localStorage.removeItem(LS_PEND); } catch (e) { /* nada */ } }

  window.WWAmigos = { activo, codigos, codigosGuardados, rotar, link, formato, normalizar, valido, sumar, lista, listaGuardada,
    solicitudes, solicitudesGuardadas, responder, quitar, ranking, pendiente, guardarPendiente, olvidarPendiente, avisados, marcarAvisados };
})();
