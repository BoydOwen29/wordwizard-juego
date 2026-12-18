/**
 * Word Wizard — "Retá a un amigo" (rama retos, sin publicar; diseño elegido en lab/reta-amigo.html; base en
 * supabase/migrations/20261212120000_retos.sql; detalle en docs/RETOS.md).
 * Un reto es tu marca (puntos con una palabra, 3 minutos, sin poderes). Se manda por link (?reto=<código>) o a amigos de
 * la lista. El link lleva solo el código: la palabra llega recién al aceptar (jugar). Usa la sesión del ranking
 * (WWRanking): sin nube no hace nada.
 *
 *   WWRetos.activo()                                   → hay nube (o la simulación local)
 *   WWRetos.crear(clave, nombre, datos)                → {estado: ok | espera | invalido | red, codigo}
 *       datos: {idioma, palabra, puntos, palabras, mejor, encontradas, origen, traje, nivel, destinos}
 *   WWRetos.mandar(clave, codigo, ids)                 → {estado: ok | no_hay | vencido | red}
 *   WWRetos.cancelar(clave, codigo)                    → el reto que no se mandó a nadie se borra
 *   WWRetos.ver(clave, nombre, codigo)                 → {estado: ok | jugado | en_curso | propio | vencido | lleno | invalido | espera | red, ...}
 *   WWRetos.jugar(clave, nombre, codigo, nuevo)        → {estado, palabra, restante}
 *   WWRetos.terminar(clave, codigo, datos)             → el versus; sin señal queda en cola y se reintenta (reintentar)
 *   WWRetos.mios(clave, {fresca}) · paraMi(clave, {fresca}) → listas (null: sin nube); también *Guardados (sin red)
 *   WWRetos.visto(clave, codigos)                      → ya se avisó (resultados míos y retos para mí)
 *   WWRetos.sumarAmigo(clave, nombre, codigo)          → solicitud al que retó: {estado, nombre}
 *   WWRetos.link(codigo) · formato(codigo) · normalizar(txt)
 *   WWRetos.pendiente / guardarPendiente / olvidarPendiente   el código que llegó por link
 *
 * Para probar la interfaz sin la base (solo en localhost): localStorage 'ww.retos.simular' = '1'. Simula la base, una
 * lista de amigos y un reto de "Owen" (WWRetos.simularReto()) que se abre con ?reto=<código>. Nunca toca producción.
 */
(function () {
  'use strict';
  const R = () => window.WWRanking;
  const URL_JUEGO = 'https://wordwizard.capralabsgames.com/';
  const LS_MIOS = 'ww.retos.mios', LS_PARA = 'ww.retos.para', LS_PEND = 'ww.retos.pendiente', LS_COLA = 'ww.retos.cola', LS_SIM = 'ww.retos.sim';
  const VIGENCIA = 2 * 60000;

  function leer(k, def) { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } }
  function escribir(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  const deCuenta = (k, id) => (id ? leer(k, {})[id] : null);
  function guardarDeCuenta(k, id, v) { if (!id) return; const t = leer(k, {}); t[id] = v; escribir(k, t); }

  // WW_BETA: la beta que se prueba como Artifact (tools/build-artifact.js --beta), sin red: todo simulado
  const LOCAL = typeof location !== 'undefined' && (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || (typeof window !== 'undefined' && window.WW_BETA === true));
  const SIM = LOCAL && (() => { try { return localStorage.getItem('ww.retos.simular') === '1'; } catch (e) { return false; } })();
  const activo = () => SIM || !!(R() && R().activo());
  const miId = (clave) => (SIM ? 'sim-yo' : R() ? R().miId(clave) : null);

  /** 'R7KQ2M', 'r7kq-2m', un link entero… → 'r7kq2m' (o '' si no parece un código) */
  function normalizar(txt) {
    let s = String(txt || '').trim();
    const m = s.match(/[?&]reto=([^&#\s]+)/i); if (m) s = m[1];
    s = s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return /^[a-z2-9]{6}$/.test(s) ? s : '';
  }
  const formato = (c) => normalizar(c).toUpperCase();
  const link = (c) => URL_JUEGO + '?reto=' + normalizar(c).toUpperCase();

  async function rpc(clave, nombre, fn, cuerpo) {
    if (SIM) return { r: simular(fn, cuerpo || {}), id: 'sim-yo' };
    const s = await R().sesion(clave);
    // el otro nos ve por el nombre del ranking: que exista aunque nunca haya mandado un resultado
    if (nombre) await R().asegurarNombre(clave, s, nombre).catch(() => {});
    const res = await R().rest('rpc/' + fn, { method: 'POST', body: JSON.stringify(cuerpo || {}) }, s);
    if (!res.ok) throw new Error('rpc ' + res.status);
    const t = await res.text();
    return { r: t ? JSON.parse(t) : null, id: s && s.id };
  }
  const llamar = async (clave, nombre, fn, cuerpo) => { if (!activo()) return { estado: 'red' }; try { return (await rpc(clave, nombre, fn, cuerpo)).r || { estado: 'red' }; } catch (e) { return { estado: 'red' }; } };

  function crear(clave, nombre, d) {
    return llamar(clave, nombre, 'reto_crear', { p_idioma: d.idioma, p_palabra: d.palabra, p_puntos: d.puntos, p_palabras: d.palabras, p_mejor: d.mejor || '',
      p_encontradas: d.encontradas || [], p_origen: d.origen || 'nueva', p_traje: d.traje || null, p_nivel: d.nivel || null, p_destinos: d.destinos && d.destinos.length ? d.destinos : null });
  }
  const mandar = (clave, codigo, ids) => llamar(clave, null, 'reto_mandar', { p_codigo: codigo, p_destinos: ids });
  const cancelar = (clave, codigo) => llamar(clave, null, 'reto_cancelar', { p_codigo: codigo });
  const ver = (clave, nombre, codigo) => llamar(clave, nombre, 'reto_ver', { p_codigo: codigo });
  const jugar = (clave, nombre, codigo, nuevo) => llamar(clave, nombre, 'reto_jugar', { p_codigo: codigo, p_nuevo: !!nuevo });
  const sumarAmigo = (clave, nombre, codigo) => llamar(clave, nombre, 'reto_sumar_amigo', { p_codigo: codigo });

  /** Terminar: si no hay señal, queda en cola (por cuenta) y se manda con reintentar(). */
  async function terminar(clave, codigo, d) {
    const cuerpo = { p_codigo: codigo, p_puntos: d.puntos, p_palabras: d.palabras, p_mejor: d.mejor || '', p_encontradas: d.encontradas || [] };
    const r = await llamar(clave, null, 'reto_terminar', cuerpo);
    if (r.estado === 'red') { const c = leer(LS_COLA, []).filter((x) => x.p_codigo !== codigo); c.push(Object.assign({ clave }, cuerpo)); escribir(LS_COLA, c.slice(-10)); }
    return r;
  }
  async function reintentar(clave) {
    const cola = leer(LS_COLA, []), mias = cola.filter((x) => x.clave === clave);
    if (!mias.length || !activo()) return;
    for (const x of mias) {
      const cuerpo = Object.assign({}, x); delete cuerpo.clave;
      const r = await llamar(clave, null, 'reto_terminar', cuerpo);
      if (r.estado !== 'red') escribir(LS_COLA, leer(LS_COLA, []).filter((y) => !(y.clave === clave && y.p_codigo === x.p_codigo)));
    }
  }

  async function lista(clave, opc, k, fn) {
    if (!activo()) return null;
    const id = miId(clave), g = deCuenta(k, id);
    if (g && !(opc && opc.fresca) && Date.now() - g.t < VIGENCIA) return g.l;
    if (!id) return [];
    try {
      const { r, id: idPedido } = await rpc(clave, null, fn);
      const l = Array.isArray(r) ? r : [];
      guardarDeCuenta(k, idPedido, { t: Date.now(), l });
      return l;
    } catch (e) { return g ? g.l : null; }
  }
  const mios = (clave, opc) => lista(clave, opc, LS_MIOS, 'mis_retos');
  const paraMi = (clave, opc) => lista(clave, opc, LS_PARA, 'retos_para_mi');
  const misGuardados = (clave) => { const g = deCuenta(LS_MIOS, miId(clave)); return g ? g.l : null; };
  const paraMiGuardados = (clave) => { const g = deCuenta(LS_PARA, miId(clave)); return g ? g.l : null; };
  async function visto(clave, codigos) {
    if (!codigos.length) return;
    // se marca ya en lo guardado (el punto rojo se apaga aunque no haya señal)
    const id = miId(clave), m = deCuenta(LS_MIOS, id), p = deCuenta(LS_PARA, id);
    if (m) { m.l.forEach((x) => { if (codigos.includes(x.codigo)) x.jugadas.forEach((j) => { j.avisado = true; }); }); guardarDeCuenta(LS_MIOS, id, m); }
    if (p) { p.l.forEach((x) => { if (codigos.includes(x.codigo)) x.visto = true; }); guardarDeCuenta(LS_PARA, id, p); }
    await llamar(clave, null, 'retos_visto', { p_codigos: codigos });
  }

  const pendiente = () => { try { return localStorage.getItem(LS_PEND); } catch (e) { return null; } };
  function guardarPendiente(c) { const s = normalizar(c); if (s) try { localStorage.setItem(LS_PEND, s); } catch (e) { /* nada */ } }
  function olvidarPendiente() { try { localStorage.removeItem(LS_PEND); } catch (e) { /* nada */ } }

  // ------------------------------------------------------------ simulación local (solo localhost, para probar la interfaz)
  function simular(fn, a) {
    const db = leer(LS_SIM, { retos: {} }), yo = 'sim-yo', ahora = Date.now();
    const guardar = () => escribir(LS_SIM, db);
    const nuevoCod = () => Array.from({ length: 6 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
    const c = normalizar(a.p_codigo), r = c && db.retos[c];
    const datos = (x) => {
      const j = x.jugadas[yo], o = { codigo: x.codigo, de: x.de, nombre: x.nombre, traje: x.traje, nivel: x.nivel, idioma: x.idioma, largo: x.palabra.length, reloj: 180, puntos: x.puntos, vence: new Date(x.vence).toISOString(), destino: !!x.destinos[yo], amigo: x.de === 'sim-juli' };
      if (j && j.terminada) Object.assign(o, { palabra: x.palabra, mio: { puntos: j.puntos, palabras: j.palabras, mejor: j.mejor, encontradas: j.encontradas }, suyo: { puntos: x.puntos, palabras: x.palabras, mejor: x.mejor, encontradas: x.encontradas } });
      return o;
    };
    switch (fn) {
      case 'reto_crear': {
        const cod = nuevoCod(), dest = {};
        (a.p_destinos || []).slice(0, 5).forEach((d) => { dest[d] = { visto: false }; });
        db.retos[cod] = { codigo: cod, de: yo, nombre: 'Vos', palabra: a.p_palabra, idioma: a.p_idioma, puntos: a.p_puntos, palabras: a.p_palabras, mejor: a.p_mejor, encontradas: a.p_encontradas, traje: a.p_traje, nivel: a.p_nivel, creado: ahora, vence: ahora + 7 * 864e5, destinos: dest, jugadas: {} };
        // el primer amigo elegido "juega" enseguida, para probar el cartelito del que retó
        const d0 = Object.keys(dest)[0];
        if (d0) db.retos[cod].jugadas[d0] = { nombre: (SIM_AMIGOS.find((x) => x.amigo === d0) || {}).nombre || 'Juli', puntos: a.p_puntos + 12, terminada: ahora, avisado: false };
        guardar(); return { estado: 'ok', codigo: cod, vence: new Date(ahora + 7 * 864e5).toISOString() };
      }
      case 'reto_mandar': if (!r) return { estado: 'no_hay' }; (a.p_destinos || []).forEach((d) => { r.destinos[d] = { visto: false }; }); guardar(); return { estado: 'ok' };
      case 'reto_cancelar': if (r && r.de === yo && !Object.keys(r.jugadas).length && !Object.keys(r.destinos).length) { delete db.retos[c]; guardar(); return true; } return false;
      case 'reto_ver': {
        if (!r) return { estado: 'invalido' };
        if (r.de === yo) return Object.assign(datos(r), { estado: 'propio' });
        const j = r.jugadas[yo];
        if (j) return Object.assign(datos(r), { estado: j.terminada ? 'jugado' : 'en_curso' });
        return Object.assign(datos(r), { estado: r.vence < ahora ? 'vencido' : 'ok' });
      }
      case 'reto_jugar': {
        if (!r) return { estado: 'invalido' };
        const j = r.jugadas[yo];
        if (j && j.terminada) return { estado: 'jugado' };
        if (j) { const resto = 180 - Math.floor((ahora - j.empezada) / 1000); return resto > 3 ? { estado: 'ok', palabra: r.palabra, reloj: 180, restante: resto, retomada: true } : { estado: 'jugado' }; }
        r.jugadas[yo] = { empezada: ahora, nombre: 'Vos', puntos: 0 }; if (r.destinos[yo]) r.destinos[yo].visto = true; guardar();
        return { estado: 'ok', palabra: r.palabra, reloj: 180, restante: 180 };
      }
      case 'reto_terminar': {
        const j = r && r.jugadas[yo];
        if (!j) return { estado: 'no_hay' };
        if (!j.terminada) Object.assign(j, { terminada: ahora, puntos: a.p_puntos, palabras: a.p_palabras, mejor: a.p_mejor, encontradas: a.p_encontradas });
        guardar(); return Object.assign(datos(r), { estado: 'jugado' });
      }
      case 'mis_retos': return Object.values(db.retos).filter((x) => x.de === yo).sort((x, y) => y.creado - x.creado).map((x) => ({ codigo: x.codigo, palabra: x.palabra, idioma: x.idioma, puntos: x.puntos, creado: new Date(x.creado).toISOString(), vence: new Date(x.vence).toISOString(),
        jugadas: Object.entries(x.jugadas).filter(([, j]) => j.terminada).map(([id, j]) => ({ id, nombre: j.nombre, puntos: j.puntos, avisado: !!j.avisado })) }));
      case 'retos_para_mi': return Object.values(db.retos).filter((x) => x.destinos[yo] && !x.jugadas[yo] && x.vence > ahora).map((x) => ({ codigo: x.codigo, de: x.de, nombre: x.nombre, puntos: x.puntos, largo: x.palabra.length, idioma: x.idioma, traje: x.traje, nivel: x.nivel, vence: new Date(x.vence).toISOString(), visto: x.destinos[yo].visto }));
      case 'retos_visto': for (const k of a.p_codigos || []) { const x = db.retos[k]; if (!x) continue; Object.values(x.jugadas).forEach((j) => { j.avisado = true; }); if (x.destinos[yo]) x.destinos[yo].visto = true; } guardar(); return null;
      case 'reto_sumar_amigo': return r ? { estado: 'pedida', nombre: r.nombre } : { estado: 'invalido' };
      default: return null;
    }
  }
  const SIM_AMIGOS = [{ amigo: 'sim-juli', nombre: 'Juli' }, { amigo: 'sim-fede', nombre: 'Fede' }, { amigo: 'sim-lore', nombre: 'Lore' }, { amigo: 'sim-martu', nombre: 'Martu' }, { amigo: 'sim-caro', nombre: 'Caro' }, { amigo: 'sim-nico', nombre: 'Nico' }, { amigo: 'sim-sofi', nombre: 'Sofi' }];
  /** Simulación: un reto de otro mago (para abrirlo con ?reto=). o: {nombre, puntos, palabra, idioma, traje, nivel, paraMi} */
  function simularReto(o) {
    if (!SIM) return null;
    o = o || {};
    const db = leer(LS_SIM, { retos: {} }), cod = Array.from({ length: 6 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
    db.retos[cod] = { codigo: cod, de: 'sim-owen', nombre: o.nombre || 'Owen', palabra: o.palabra || 'cantero', idioma: o.idioma || 'es', puntos: o.puntos != null ? o.puntos : 112, palabras: 14, mejor: o.mejor || 'centro',
      encontradas: o.encontradas || ['centro', 'canto', 'tren', 'cera', 'carne', 'nota', 'roca', 'tercano'], traje: o.traje || 'ocaso', nivel: o.nivel || 7, creado: Date.now(), vence: Date.now() + 7 * 864e5,
      destinos: o.paraMi ? { 'sim-yo': { visto: false } } : {}, jugadas: {} };
    escribir(LS_SIM, db);
    return cod.toUpperCase();
  }
  if (SIM) {
    // los amigos también se simulan (lista fija, sin solicitudes): así se prueban la hoja "Retar" y el panel de Amigos
    const A = window.WWAmigos;
    if (A) Object.assign(A, {
      activo: () => true, lista: async () => SIM_AMIGOS.slice(), listaGuardada: () => SIM_AMIGOS.slice(), solicitudes: async () => [], solicitudesGuardadas: () => [],
      codigos: async () => ({ directo: 'k7mp3xqa', solicitud: 'q2wr8zta' }), codigosGuardados: () => ({ directo: 'k7mp3xqa', solicitud: 'q2wr8zta' }),
      avisados: () => SIM_AMIGOS.map((x) => x.amigo), marcarAvisados: () => {},
      ranking: async (clave, tipo) => (tipo === 'hoy' ? SIM_AMIGOS.slice(0, 3).map((x, i) => ({ usuario: x.amigo, nombre: x.nombre, puntos: 324 - i * 40, palabras: 20 - i, rango: 'Mago' })) : []),
    });
    if (R()) { R().miId = () => 'sim-yo'; }
    console.info('[retos] simulación local prendida (ww.retos.simular = 1)');
  }

  window.WWRetos = { activo, simulando: SIM, crear, mandar, cancelar, ver, jugar, terminar, reintentar, mios, paraMi, misGuardados, paraMiGuardados, visto,
    sumarAmigo, link, formato, normalizar, pendiente, guardarPendiente, olvidarPendiente, simularReto };
})();
