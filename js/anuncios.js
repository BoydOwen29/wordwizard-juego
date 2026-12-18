/**
 * Word Wizard — anuncios (apagados; Google H5 listo para prender abajo, H5.activo). El Gran Ceibo ya los llama en su lugar (entre niveles, cuando WWArbol.tocaAnuncio
 * dice que sí, y el video que regala una vida), pero todavía no hay red de anuncios: todo devuelve "no se vio" sin
 * mostrar nada. El día que se prendan, se cambia solo este archivo.
 *
 * Reglas que no cambian: nunca en el desafío diario ni en los retos, nunca en los primeros niveles, nunca con el Pase.
 *
 *   WWAnuncios.disponible()        ¿hay anuncios para mostrar? (hoy: false)
 *   WWAnuncios.entreNiveles()      promesa → { visto: bool }
 *   WWAnuncios.conPremio('vida')   promesa → { premio: bool } (el premio solo si el video se vio entero)
 *
 * Para probar la interfaz sin red de anuncios: localStorage['ww.anuncios.simular'] = '1' (o 'falla' para el video que
 * no carga). Lo usan los journeys (j-practica.js); nunca se prende solo. Como los retos simulados, solo en localhost o en
 * la beta (tools/build-artifact.js --beta, window.WW_BETA): en producción se podía prender desde la consola y el video
 * "visto" regalaba vidas y llaves.
 */
(function () {
  'use strict';
  const local = () => typeof location !== 'undefined' && (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) || (typeof window !== 'undefined' && window.WW_BETA === true));
  const simular = () => { if (!local()) return ''; try { return localStorage.getItem('ww.anuncios.simular') || ''; } catch (e) { return ''; } };
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  // ------------------------------------------------------------ Google H5 Games Ads (Ad Placement API)
  // Preparado el 18/12/2026, APAGADO: se prende con H5.activo = true el día que Google apruebe la beta (solicitud del
  // 11/12) y el sitio en AdSense. Antes de prenderlo: en Play Console, "La app contiene anuncios" = sí. Para probar con
  // anuncios de prueba de Google: H5.prueba = true (data-adbreak-test). Si el script no carga (bloqueador, sin red) o no
  // hay anuncio, todo sigue como hoy: disponible() = false y el video "no se vio".
  const H5 = { activo: false, prueba: false, cliente: 'ca-pub-7649853816888065', frecuencia: '240s' };
  const h5 = { cargado: false, listo: false };
  function cargarH5() {
    if (h5.cargado || !H5.activo || typeof document === 'undefined') return;
    h5.cargado = true;
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = function (o) { window.adsbygoogle.push(o); };
    const sc = document.createElement('script');
    sc.async = true; sc.crossOrigin = 'anonymous';
    sc.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + H5.cliente;
    sc.setAttribute('data-ad-client', H5.cliente);
    sc.setAttribute('data-ad-frequency-hint', H5.frecuencia);
    if (H5.prueba) sc.setAttribute('data-adbreak-test', 'on');
    sc.onerror = () => { h5.listo = false; };
    document.head.appendChild(sc);
    window.adConfig({ preloadAdBreaks: 'on', sound: 'on', onReady: () => { h5.listo = true; } });
  }
  // la música del juego se calla mientras dura el anuncio
  const silencio = (on) => { try { const c = window.WWAudio && window.WWAudio.ctx; if (c) on ? c.suspend() : c.resume(); } catch (e) { /* nada */ } };
  const h5Listo = () => H5.activo && h5.listo && typeof window.adBreak === 'function';

  function h5Premio(nombre) {
    return new Promise((res) => {
      let fin = false, ofrecido = false;
      const listo = (r) => { if (!fin) { fin = true; clearTimeout(t); silencio(false); res(r); } };
      // si Google no ofrece un video en 8 s, no hay anuncio: "no cargó"
      const t = setTimeout(() => { if (!ofrecido) listo({ premio: false, falla: true }); }, 8000);
      window.adBreak({
        type: 'reward', name: nombre,
        beforeAd: () => silencio(true), afterAd: () => silencio(false),
        beforeReward: (mostrar) => { ofrecido = true; mostrar(); },
        adViewed: () => listo({ premio: true }),
        adDismissed: () => listo({ premio: false }),
        adBreakDone: (info) => listo({ premio: false, falla: !ofrecido || !!(info && info.breakStatus && !/viewed|dismissed/.test(info.breakStatus)) }),
      });
    });
  }
  function h5Intersticial() {
    return new Promise((res) => {
      let fin = false;
      const listo = (v) => { if (!fin) { fin = true; clearTimeout(t); silencio(false); res({ visto: v }); } };
      const t = setTimeout(() => listo(false), 30000);   // nunca dejar al jugador esperando un anuncio que no llega
      window.adBreak({
        type: 'next', name: 'entre-niveles',
        beforeAd: () => silencio(true), afterAd: () => silencio(false),
        adBreakDone: (info) => listo(!!(info && info.breakStatus === 'viewed')),
      });
    });
  }
  cargarH5();

  const Anuncios = {
    disponible() { return !!simular() || h5Listo(); },
    entreNiveles() {
      if (simular()) return espera(300).then(() => ({ visto: true }));
      return h5Listo() ? h5Intersticial() : Promise.resolve({ visto: false });
    },
    conPremio(tipo) {
      const s = simular();
      if (s) return espera(400).then(() => ({ premio: s !== 'falla', falla: s === 'falla', tipo: tipo || null }));
      if (!h5Listo()) return Promise.resolve({ premio: false, tipo: tipo || null });
      return h5Premio('premio-' + (tipo || 'video')).then((r) => Object.assign(r, { tipo: tipo || null }));
    },
    H5,
  };
  window.WWAnuncios = Anuncios;
})();
