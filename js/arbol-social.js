/**
 * Word Wizard — lo social del Árbol (base en supabase/migrations/20261217120000_arbol_social.sql; interfaz en app.js,
 * rama arbol-amigos-ui: etiqueta y grupos en Mi mago → Amigos, docs/AMIGOS.md). Usa la sesión del ranking (WWRanking):
 * sin nube no hace nada.
 *
 * GRUPOS (link para un grupo de WhatsApp: el que entra queda amigo de todos)
 *   WWArbolSocial.grupos.crear(clave, nombre, nombreGrupo) → {estado: ok | nombre | demasiados | espera | invalido | red, grupo}
 *   .ver(clave, nombre, codigo)      → {estado: ok | ya | lleno | vencido | invalido | espera | red, nombre, creador_nombre, miembros}
 *   .entrar(clave, nombre, codigo)   → {estado: ok | ya | lleno | vencido | demasiados | invalido | espera | red, grupo, sumados, lleno, yo_lleno}
 *   .mios(clave, {fresca})           → [{id, nombre, codigo, vence, creador, creador_nombre, miembros, creado}] | null (sin nube)
 *                                      el link (codigo, vence) solo le llega al creador; vence a los 7 días (rotar lo renueva).
 *                                      Sacar a alguien cambia el link: hay que volver a compartirlo.
 *   .miembros(clave, id)             → {estado: ok | no_hay | red, grupo, miembros: [{id, nombre, numero, nivel, estrellas, creador, amigo, yo}]}
 *   .salir(clave, id) · .cerrar(clave, id) · .sacar(clave, id, usuario) → boolean
 *   .rotar(clave, id) · .cerrarLink(clave, id) → {estado: ok | no_hay | red, codigo, vence}
 *   .link(codigo) · .formato(codigo) · .normalizar(txt) · .valido(txt)
 *   .pendiente() / .guardarPendiente(c) / .olvidarPendiente()   el código que llegó por ?grupo= y todavía no se usó
 * NOMBRE#NÚMERO (Owen#4821: el número lo pone la base y no cambia al cambiar el nombre; se busca solo exacto)
 *   WWArbolSocial.etiqueta.mia(clave, nombre)    → {estado: ok | sin_nombre | lleno | red, nombre, numero, etiqueta}
 *                                                  llamarla al arrancar y DESPUÉS de cambiar el nombre: si el nombre nuevo
 *                                                  choca con otro que tiene el mismo número, acá le toca otro.
 *   .buscar(clave, txt)                           → {estado: ok | propio | no_hay | espera | red, nombre, numero, nivel, estrellas, amigo, pedida}
 *   .pedir(clave, nombre, txt)                    → {estado: pedida | ya_pedida | ok | ya | lleno | propio | no_hay | espera | red, nombre}
 *   .formato(nombre, numero) → 'Owen#0042' · .parsear(txt) → {clave, numero} | null (mismas reglas que la base)
 * ÁRBOL
 *   WWArbolSocial.arbol.subir(clave, nombre, {nivel, estrellas, idioma?}) → encola y manda (sin señal queda en cola)
 *   .vaciar()                                     → manda lo que quedó en cola
 *   .amigos(clave, {fresca})                      → [{amigo, nombre, numero, nivel, estrellas}] | null   (para el mapa)
 *   .top(n)                                       → ranking Mundo (vista ranking_arbol) | null
 *   El ranking de Amigos es WWAmigos.ranking(clave, 'arbol').
 * SIMULACIÓN (solo localhost, con localStorage 'ww.retos.simular' = '1', como los retos): grupos y Nombre#número contra
 *   una base de mentira en 'ww.social.sim' (la usan tests/journeys/j-social.js y las capturas). El árbol no se simula.
 *   Etiquetas: Juli#0007 (ya es amiga), Pepa#1234, Tomi#0055 (ya le pediste), Vieja#0003 (te había pedido: quedan amigos),
 *   Lleno#0200 (tiene 200 amigos), Bartolomeo Grand#0016 (nombre largo); la tuya es <tu nombre>#0042. Grupos por link:
 *   ASAD-2345 (Los del asado, 6), TREI-2345 (29), LLEN-2345 (lleno), VENC-2345 (vencido); el resto, invalido.
 */
(function () {
  'use strict';
  const R = () => window.WWRanking;
  const idioma = () => (window.WWI18n && window.WWI18n.idiomaDatos) || 'es';
  const URL_JUEGO = 'https://wordwizard.capralabsgames.com/';
  const LS_GRUPOS = 'ww.grupos', LS_PEND = 'ww.grupos.pendiente', LS_COLA = 'ww.arbol.cola', LS_ARBOL_AM = 'ww.arbol.amigos';
  const VIGENCIA = 2 * 60000;

  function leer(k, def) { try { return JSON.parse(localStorage.getItem(k)) || def; } catch (e) { return def; } }
  function escribir(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* sin almacenamiento */ } }
  const deCuenta = (k, id) => (id ? leer(k, {})[id] : null);
  function guardarDeCuenta(k, id, v) { if (!id) return; const t = leer(k, {}); t[id] = v; escribir(k, t); }
  // WW_BETA: la beta que se prueba como Artifact (tools/build-artifact.js --beta), sin red: todo simulado
  const LOCAL = typeof location !== 'undefined' && (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || (typeof window !== 'undefined' && window.WW_BETA === true));
  const SIM = LOCAL && (() => { try { return localStorage.getItem('ww.retos.simular') === '1'; } catch (e) { return false; } })();
  const activo = () => !!(R() && R().activo());
  // grupos y etiquetas (lo que se simula); el árbol usa siempre la nube de verdad
  const activoSoc = () => SIM || activo();
  const miId = (clave) => (SIM ? 'sim-yo' : R() ? R().miId(clave) : null);

  async function rpc(clave, nombre, fn, cuerpo) {
    if (SIM && fn !== 'arbol_subir' && fn !== 'arbol_amigos') return { r: simular(fn, cuerpo || {}, nombre), id: 'sim-yo' };
    const s = await R().sesion(clave);
    // los demás nos ven por el nombre del ranking: que exista aunque nunca haya mandado un resultado
    if (nombre) await R().asegurarNombre(clave, s, nombre).catch(() => {});
    const res = await R().rest('rpc/' + fn, { method: 'POST', body: JSON.stringify(cuerpo || {}) }, s);
    if (!res.ok) throw new Error('rpc ' + res.status);
    const t = await res.text();
    return { r: t ? JSON.parse(t) : null, id: s && s.id };
  }
  /** Llama y devuelve la respuesta con estado, o {estado: 'red'} si no hay nube o falla. */
  async function conEstado(clave, nombre, fn, cuerpo) {
    if (!activoSoc()) return { estado: 'red' };
    try { const { r } = await rpc(clave, nombre, fn, cuerpo); return r && r.estado ? r : { estado: 'red' }; } catch (e) { return { estado: 'red' }; }
  }
  async function siNo(clave, fn, cuerpo) {
    if (!activoSoc()) return false;
    try { return (await rpc(clave, null, fn, cuerpo)).r === true; } catch (e) { return false; }
  }

  // Después de entrar a un grupo, la lista de amigos fresca. Los que se sumaron por el grupo cuentan como ya avisados
  // (el cartel del grupo ya dice "quedaste amigo de 5"); a los otros miembros sí les llega "X se sumó a tus amigos".
  async function refrescarAmigos(clave) {
    const A = window.WWAmigos;
    if (!A) return;
    const antes = A.listaGuardada(clave) || [];
    const l = await A.lista(clave, { fresca: true });
    const av = A.avisados(clave);
    if (l && av) A.marcarAvisados(clave, av.concat(l.filter((x) => !antes.some((y) => y.amigo === x.amigo)).map((x) => x.amigo)));
  }

  // ------------------------------------------------------------ grupos
  /** 'K7MP-3XQA', 'k7mp 3xqa', un link con ?grupo=… → 'k7mp3xqa' (o '' si no parece un código). Igual que grupos_normalizar. */
  function normalizarGrupo(txt) {
    let s = String(txt || '').trim();
    const m = s.match(/[?&]grupo=([^&#\s]+)/i); if (m) s = m[1];
    s = s.toLowerCase().replace(/[^a-z0-9]/g, '');
    return /^[a-z2-9]{8}$/.test(s) ? s : '';
  }
  const grupos = {
    normalizar: normalizarGrupo,
    valido: (c) => !!normalizarGrupo(c),
    formato: (c) => { const s = normalizarGrupo(c); return s ? (s.slice(0, 4) + '-' + s.slice(4)).toUpperCase() : ''; },
    link: (c) => URL_JUEGO + '?grupo=' + normalizarGrupo(c),
    async crear(clave, nombre, nombreGrupo) {
      const r = await conEstado(clave, nombre, 'grupo_crear', { p_nombre: nombreGrupo || null });
      if (r.estado === 'ok') await grupos.mios(clave, { fresca: true });
      return r;
    },
    ver(clave, nombre, codigo) {
      const c = normalizarGrupo(codigo);
      return c ? conEstado(clave, nombre, 'grupo_ver', { p_codigo: c }) : Promise.resolve({ estado: 'invalido' });
    },
    async entrar(clave, nombre, codigo) {
      const c = normalizarGrupo(codigo);
      if (!c) return { estado: 'invalido' };
      const r = await conEstado(clave, nombre, 'grupo_entrar', { p_codigo: c });
      if (r.estado === 'ok' || r.estado === 'ya') await Promise.all([refrescarAmigos(clave), grupos.mios(clave, { fresca: true })]);
      return r;
    },
    async mios(clave, opc) {
      if (!activoSoc()) return null;
      const id = miId(clave), g = deCuenta(LS_GRUPOS, id);
      if (g && !(opc && opc.fresca) && Date.now() - g.t < VIGENCIA) return g.l;
      if (!id) return [];   // sin cuenta todavía: sin grupos
      try {
        const { r, id: idPedido } = await rpc(clave, null, 'mis_grupos');
        const l = Array.isArray(r) ? r : [];
        guardarDeCuenta(LS_GRUPOS, idPedido, { t: Date.now(), l });
        return l;
      } catch (e) { return g ? g.l : null; }
    },
    miembros: (clave, id) => conEstado(clave, null, 'grupo_miembros', { p_grupo: id, p_idioma: idioma() }),
    async salir(clave, id) { const ok = await siNo(clave, 'grupo_salir', { p_grupo: id }); if (ok) await grupos.mios(clave, { fresca: true }); return ok; },
    async cerrar(clave, id) { const ok = await siNo(clave, 'grupo_cerrar', { p_grupo: id }); if (ok) await grupos.mios(clave, { fresca: true }); return ok; },
    async sacar(clave, id, usuario) { const ok = await siNo(clave, 'grupo_sacar', { p_grupo: id, p_usuario: usuario }); if (ok) await grupos.mios(clave, { fresca: true }); return ok; },
    async rotar(clave, id) { const r = await conEstado(clave, null, 'grupo_rotar', { p_grupo: id }); if (r.estado === 'ok') await grupos.mios(clave, { fresca: true }); return r; },
    async cerrarLink(clave, id) { const r = await conEstado(clave, null, 'grupo_cerrar_link', { p_grupo: id }); if (r.estado === 'ok') await grupos.mios(clave, { fresca: true }); return r; },
    pendiente: () => { try { return localStorage.getItem(LS_PEND); } catch (e) { return null; } },
    guardarPendiente(c) { const s = normalizarGrupo(c); if (s) try { localStorage.setItem(LS_PEND, s); } catch (e) { /* nada */ } },
    olvidarPendiente() { try { localStorage.removeItem(LS_PEND); } catch (e) { /* nada */ } },
  };

  // ------------------------------------------------------------ Nombre#número
  // Las mismas reglas que etiquetas_normalizar y etiquetas_parsear en la base (la base es la que manda): NFKD y sin marcas
  // combinantes (se van TODOS los acentos: ã ä å ý õ…, 17/12), minúsculas, cirílicas/griegas parecidas a latinas, sin ningún
  // espacio ni invisible; se corta en el último #; número de 1 a 4 cifras, de 1 a 9999.
  const ACENTOS = { á: 'a', é: 'e', í: 'i', ó: 'o', ú: 'u', ü: 'u', ñ: 'n', à: 'a', è: 'e', ì: 'i', ò: 'o', ù: 'u', â: 'a', ê: 'e', î: 'i', ô: 'o', û: 'u', ç: 'c' };
  const INVISIBLES = /[\s\u00A0\u1680\u2000-\u200F\u2028-\u202F\u205F-\u206F\u3000\uFEFF\u00AD\x01-\x1F\x7F-\x9F\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE20-\uFE2F]/g;
  // cirílicas y griegas que se ven latinas (mayúsculas incluidas) y las letras que NFKD no separa (ø đ ð ł ħ ı þ), antes de
  // pasar a minúsculas, como translate en la base; ß æ œ van a dos letras, como replace en la base
  const PARECIDAS_DE = 'ØøĐđÐðŁłĦħıÞþаеорсухіјѕԁһӏԛԝѵүАВЕКМНОРСТУХІЈЅӀԚԜοαεικντυρχΑΒΕΖΗΙΚΜΝΟΡΤΥΧ', PARECIDAS_A = 'OoDdDdLlHhiTtaeopcyxijsdhlqwvyabekmhopctyxijslqwoaeikvtupxabezhikmnoptyx';
  const PARECIDAS = new RegExp('[' + PARECIDAS_DE + ']', 'g');
  const DOBLES = { ß: 'ss', ẞ: 'ss', Æ: 'ae', æ: 'ae', Œ: 'oe', œ: 'oe' };
  const nfkd = (t) => (t.normalize ? t.normalize('NFKD') : t);
  const normalizarNombre = (txt) => nfkd(String(txt || '')).replace(INVISIBLES, '').replace(PARECIDAS, (c) => PARECIDAS_A[PARECIDAS_DE.indexOf(c)])
    .replace(/[ÁÉÍÓÚÜÑÀÈÌÒÙÂÊÎÔÛÇ]/g, (c) => ACENTOS[c.toLowerCase()]).replace(/[ßẞÆæŒœ]/g, (c) => DOBLES[c])
    .toLowerCase().replace(/[áéíóúüñàèìòùâêîôûç]/g, (c) => ACENTOS[c]);
  function parsear(txt) {
    const s = String(txt || ''), i = s.lastIndexOf('#');
    if (i < 0) return null;
    const num = s.slice(i + 1).replace(INVISIBLES, '');
    if (!/^[0-9]{1,4}$/.test(num) || +num < 1) return null;
    const clave = normalizarNombre(s.slice(0, i));
    return clave ? { clave, numero: +num } : null;
  }
  const formato = (nombre, numero) => (numero ? `${String(nombre || '').trim()}#${String(numero).padStart(4, '0')}` : String(nombre || '').trim());
  const etiqueta = {
    parsear,
    formato,
    async mia(clave, nombre) {
      if (!activoSoc() || !miId(clave)) return { estado: 'red' };
      try { const { r } = await rpc(clave, nombre, 'mi_etiqueta'); return r && r.estado ? r : { estado: 'red' }; } catch (e) { return { estado: 'red' }; }
    },
    // un texto que no puede ser una etiqueta no gasta una búsqueda
    buscar(clave, txt) {
      return parsear(txt) ? conEstado(clave, null, 'etiqueta_buscar', { p_texto: String(txt).slice(0, 100), p_idioma: idioma() }) : Promise.resolve({ estado: 'no_hay' });
    },
    async pedir(clave, nombre, txt) {
      if (!parsear(txt)) return { estado: 'no_hay' };
      const r = await conEstado(clave, nombre, 'etiqueta_pedir', { p_texto: String(txt).slice(0, 100) });
      if (r.estado === 'ok' && window.WWAmigos) await window.WWAmigos.lista(clave, { fresca: true });
      return r;
    },
  };

  // ------------------------------------------------------------ árbol
  // La cola guarda solo lo último de cada mago e idioma (el nivel nunca baja: lo más alto alcanza).
  let vaciando = null;
  function vaciar() {
    if (!activo() || vaciando) return vaciando;
    vaciando = (async () => {
      for (const item of leer(LS_COLA, [])) {
        let r;
        try { r = (await rpc(item.clave, item.nombre, 'arbol_subir', { p_idioma: item.idioma, p_nivel: item.nivel, p_estrellas: item.estrellas })).r; } catch (e) {
          if (e && e.message === 'sesión vencida') continue;   // ese mago espera a que vuelva a entrar
          break;   // sin señal: después
        }
        // 'limitado': la base aceptó una parte (ritmo humano); lo demás sigue en cola para la próxima
        const listo = !r || r.estado !== 'limitado';
        escribir(LS_COLA, leer(LS_COLA, []).filter((x) => !(x.uid === item.uid && listo)));
      }
    })().finally(() => { vaciando = null; });
    return vaciando;
  }
  const arbol = {
    subir(clave, nombre, d) {
      if (!activo() || !d || !(d.nivel >= 0)) return;
      const idi = d.idioma || idioma();
      const viejo = leer(LS_COLA, []).find((x) => x.clave === clave && x.idioma === idi);
      const cola = leer(LS_COLA, []).filter((x) => !(x.clave === clave && x.idioma === idi));
      cola.push({ uid: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), clave, nombre, idioma: idi,
        nivel: Math.max(d.nivel | 0, viejo ? viejo.nivel : 0), estrellas: Math.max(d.estrellas | 0, viejo ? viejo.estrellas : 0) });
      escribir(LS_COLA, cola.slice(-20));
      return vaciar();
    },
    vaciar,
    async amigos(clave, opc) {
      if (!activo()) return null;
      const id = miId(clave), k = id && id + '|' + idioma(), g = k ? leer(LS_ARBOL_AM, {})[k] : null;
      if (g && !(opc && opc.fresca) && Date.now() - g.t < VIGENCIA) return g.l;
      if (!id) return [];
      try {
        const { r, id: idPedido } = await rpc(clave, null, 'arbol_amigos', { p_idioma: idioma() });
        const l = (r || []).map((x) => ({ amigo: x.amigo, nombre: x.nombre, numero: x.numero, nivel: x.nivel, estrellas: x.estrellas }));
        const t = leer(LS_ARBOL_AM, {}); t[idPedido + '|' + idioma()] = { t: Date.now(), l }; escribir(LS_ARBOL_AM, t);
        return l;
      } catch (e) { return g ? g.l : null; }
    },
    async top(n) {
      if (!activo()) return null;
      try { const res = await R().rest(`ranking_arbol?idioma=eq.${idioma()}&select=usuario,nombre,nivel,estrellas&order=nivel.desc,estrellas.desc&limit=${n || 50}`); return res.ok ? await res.json() : null; } catch (e) { return null; }
    },
  };

  // ------------------------------------------------------------ simulación local (solo localhost, para probar la interfaz)
  const LS_SIM = 'ww.social.sim';
  const SIM_ETQ = [
    { id: 'sim-juli', nombre: 'Juli', numero: 7, nivel: 34, estrellas: 80, amigo: true },
    { id: 'sim-pepa', nombre: 'Pepa', numero: 1234, nivel: 12, estrellas: 30 },
    { id: 'sim-tomi', nombre: 'Tomi', numero: 55, nivel: 3, estrellas: 7, pedida: true },
    { id: 'sim-vieja', nombre: 'Vieja', numero: 3, nivel: 60, estrellas: 170, tePidio: true },
    { id: 'sim-lleno', nombre: 'Lleno', numero: 200, nivel: 90, estrellas: 250, lleno: true },
    { id: 'sim-barto', nombre: 'Bartolomeo Grand', numero: 16, nivel: 140, estrellas: 400 },
  ];
  const SIM_NOMBRES = ['Juli', 'Fede', 'Lore', 'Martu', 'Caro', 'Nico', 'Sofi', 'Pepa', 'Tomi', 'Bartolomeo Grand', 'Agus', 'Rocío', 'Benja', 'Lucho', 'Maite',
    'Valen', 'Uma', 'Joaco', 'Mili', 'Santi', 'Delfi', 'Pancho', 'Abril', 'Ciro', 'Lola', 'Bruno', 'Emma', 'Gael', 'Tina', 'Dante'];
  function simGrupoFijo(cod, nombre, creador, n, codigoT) {
    const miembros = Array.from({ length: n }, (_, i) => ({ id: 'sim-g' + cod + i, nombre: i ? SIM_NOMBRES[i % SIM_NOMBRES.length] : creador, numero: 100 + i,
      nivel: Math.max(0, 80 - i * 7 + (i % 3) * 5), estrellas: Math.max(0, 200 - i * 15), entro: i, amigo: i === 1 }));
    return { id: 'sim-grupo-' + cod, nombre, codigo: cod, codigo_t: codigoT || Date.now(), creador: miembros[0].id, miembros, vetados: [] };
  }
  function simDb() {
    const db = leer(LS_SIM, null);
    if (db && db.grupos) return db;
    const g = {};
    for (const x of [simGrupoFijo('asad2345', 'Los del asado', 'Owen', 6), simGrupoFijo('trei2345', 'Los treinta del club', 'Caro', 29),
      simGrupoFijo('llen2345', 'Club lleno', 'Fede', 30), simGrupoFijo('venc2345', 'Los de antes', 'Lore', 4, Date.now() - 8 * 864e5)]) g[x.id] = x;
    return { grupos: g, intentos: { buscar: [], grupo: [], crear: [] }, pedidas: {}, numero: 42, yo: 'Vos' };
  }
  function simular(fn, a, nombre) {
    const db = simDb(), yo = 'sim-yo', ahora = Date.now();
    const guardar = () => escribir(LS_SIM, db);
    if (nombre) db.yo = nombre;
    const P = window.WWEstado && window.WWEstado.perfil;
    const miNivel = () => { const a = P && window.WWArbol && WWArbol.de(P, idioma()); return a ? a.nivel | 0 : 0; };
    const demasiados = (tipo, max, ventana) => {
      db.intentos[tipo] = (db.intentos[tipo] || []).filter((t) => ahora - t < ventana);
      if (db.intentos[tipo].length >= max) return true;
      db.intentos[tipo].push(ahora); return false;
    };
    const mios = () => Object.values(db.grupos).filter((g) => g.miembros.some((m) => m.id === yo));
    const datos = (g) => {
      const cre = g.creador === yo, c = g.miembros.find((m) => m.id === g.creador);
      return { id: g.id, nombre: g.nombre, creado: new Date(g.miembros[0].entro > 1e6 ? g.miembros[0].entro : ahora).toISOString(),
        codigo: cre ? g.codigo : null, vence: cre && g.codigo ? new Date(g.codigo_t + 7 * 864e5).toISOString() : null,
        creador: cre, creador_nombre: c ? c.nombre : 'Mago', miembros: g.miembros.length };
    };
    const porCodigo = (c) => Object.values(db.grupos).find((g) => g.codigo && g.codigo === normalizarGrupo(c));
    const nuevoCod = () => Array.from({ length: 8 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.floor(Math.random() * 31)]).join('');
    const buscarEtq = (txt) => {
      const t = parsear(txt);
      if (!t) return null;
      if (t.clave === normalizarNombre(db.yo) && t.numero === db.numero) return 'yo';
      return SIM_ETQ.find((x) => normalizarNombre(x.nombre) === t.clave && x.numero === t.numero) || null;
    };
    const feo = /(put[aoi]|verga|mierda|pelotud|forro|culiad|pija|fuck|shit)/i;
    let r;
    switch (fn) {
      case 'mi_etiqueta': r = { estado: 'ok', nombre: db.yo, numero: db.numero, etiqueta: formato(db.yo, db.numero) }; break;
      case 'etiqueta_buscar': {
        if (demasiados('buscar', 20, 3600e3)) { r = { estado: 'espera' }; break; }
        const x = buscarEtq(a.p_texto);
        if (!x) r = { estado: 'no_hay' };
        else if (x === 'yo') r = { estado: 'propio', nombre: db.yo, numero: db.numero, nivel: miNivel(), estrellas: 0, amigo: false, pedida: false };
        else r = { estado: 'ok', nombre: x.nombre, numero: x.numero, nivel: x.nivel, estrellas: x.estrellas, amigo: !!(x.amigo || db.pedidas[x.id] === 'ok'), pedida: !!(x.pedida || db.pedidas[x.id] === 'pedida') };
        break;
      }
      case 'etiqueta_pedir': {
        if (demasiados('buscar', 20, 3600e3)) { r = { estado: 'espera' }; break; }
        const x = buscarEtq(a.p_texto);
        if (!x) r = { estado: 'no_hay' };
        else if (x === 'yo') r = { estado: 'propio' };
        else {
          const e = x.amigo || db.pedidas[x.id] === 'ok' ? 'ya' : x.lleno ? 'lleno' : x.pedida || db.pedidas[x.id] === 'pedida' ? 'ya_pedida' : x.tePidio ? 'ok' : 'pedida';
          if (e === 'ok' || e === 'pedida') db.pedidas[x.id] = e;
          r = { estado: e, nombre: x.nombre };
        }
        break;
      }
      case 'grupo_crear': {
        const n = String(a.p_nombre || '').replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u206F\uFEFF\u00AD]/g, '').replace(/\s+/g, ' ').trim() || null;
        if (n && (n.length > 20 || feo.test(n))) { r = { estado: 'nombre' }; break; }
        if (mios().length >= 10) { r = { estado: 'demasiados' }; break; }
        if (demasiados('crear', 3, 864e5)) { r = { estado: 'espera' }; break; }
        const id = 'sim-grupo-' + nuevoCod();
        db.grupos[id] = { id, nombre: n, codigo: nuevoCod(), codigo_t: ahora, creador: yo, miembros: [{ id: yo, nombre: db.yo, numero: db.numero, nivel: miNivel(), estrellas: 0, entro: ahora }], vetados: [] };
        r = { estado: 'ok', grupo: datos(db.grupos[id]) };
        break;
      }
      case 'grupo_ver': case 'grupo_entrar': {
        if (demasiados('grupo', 30, 3600e3)) { r = { estado: 'espera' }; break; }
        const g = porCodigo(a.p_codigo);
        if (!g || g.vetados.includes(yo)) { r = { estado: 'invalido' }; break; }
        if (ahora - g.codigo_t > 7 * 864e5) { r = { estado: 'vencido', nombre: g.nombre }; break; }
        const ya = g.miembros.some((m) => m.id === yo);
        if (fn === 'grupo_ver') { r = { estado: ya ? 'ya' : g.miembros.length >= 30 ? 'lleno' : 'ok', nombre: g.nombre, creador_nombre: (g.miembros.find((m) => m.id === g.creador) || {}).nombre || 'Mago', miembros: g.miembros.length }; break; }
        if (!ya && g.miembros.length >= 30) { r = { estado: 'lleno' }; break; }
        if (!ya && mios().length >= 10) { r = { estado: 'demasiados' }; break; }
        let sumados = 0;
        if (!ya) { g.miembros.push({ id: yo, nombre: db.yo, numero: db.numero, nivel: miNivel(), estrellas: 0, entro: ahora }); sumados = g.miembros.filter((m) => m.id !== yo && !m.amigo).length; g.miembros.forEach((m) => { m.amigo = true; }); }
        r = { estado: ya ? 'ya' : 'ok', grupo: datos(g), sumados, lleno: 0, yo_lleno: false };
        break;
      }
      case 'mis_grupos': r = mios().map(datos); break;
      case 'grupo_miembros': {
        const g = db.grupos[a.p_grupo];
        if (!g || !g.miembros.some((m) => m.id === yo)) { r = { estado: 'no_hay' }; break; }
        g.miembros.forEach((m) => { if (m.id === yo) { m.nivel = miNivel(); m.nombre = db.yo; } });
        r = { estado: 'ok', grupo: datos(g), miembros: g.miembros.slice().sort((x, y) => y.nivel - x.nivel || y.estrellas - x.estrellas || x.entro - y.entro)
          .map((m) => ({ id: m.id, nombre: m.nombre, numero: m.numero, nivel: m.nivel, estrellas: m.estrellas, creador: m.id === g.creador, amigo: m.id !== yo && !!m.amigo, yo: m.id === yo })) };
        break;
      }
      case 'grupo_salir': {
        const g = db.grupos[a.p_grupo];
        if (!g || !g.miembros.some((m) => m.id === yo)) { r = false; break; }
        g.miembros = g.miembros.filter((m) => m.id !== yo);
        if (!g.miembros.length) delete db.grupos[g.id]; else if (g.creador === yo) g.creador = g.miembros[0].id;
        r = true; break;
      }
      case 'grupo_rotar': case 'grupo_cerrar_link': {
        const g = db.grupos[a.p_grupo];
        if (!g || g.creador !== yo) { r = { estado: 'no_hay' }; break; }
        if (fn === 'grupo_rotar') { g.codigo = nuevoCod(); g.codigo_t = ahora; } else g.codigo = null;
        r = { estado: 'ok', codigo: g.codigo, vence: g.codigo ? new Date(ahora + 7 * 864e5).toISOString() : null };
        break;
      }
      case 'grupo_sacar': {
        const g = db.grupos[a.p_grupo];
        if (!g || g.creador !== yo || a.p_usuario === yo || !g.miembros.some((m) => m.id === a.p_usuario)) { r = false; break; }
        g.miembros = g.miembros.filter((m) => m.id !== a.p_usuario); g.vetados.push(a.p_usuario);
        if (g.codigo) { g.codigo = nuevoCod(); g.codigo_t = ahora; }
        r = true; break;
      }
      case 'grupo_cerrar': {
        const g = db.grupos[a.p_grupo];
        if (!g || g.creador !== yo) { r = false; break; }
        delete db.grupos[g.id]; r = true; break;
      }
      default: r = null;
    }
    guardar();
    return r;
  }
  if (SIM) console.info('[retos] grupos y Nombre#número simulados (ww.retos.simular = 1)');

  if (typeof window !== 'undefined' && window.addEventListener && activo()) {
    window.addEventListener('online', vaciar);
    setTimeout(vaciar, 5000);
  }

  window.WWArbolSocial = { activo, activoSoc, simulando: SIM, grupos, etiqueta, arbol };
})();
