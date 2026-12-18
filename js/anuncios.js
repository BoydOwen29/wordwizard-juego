/**
 * Word Wizard — anuncios (apagados). El Gran Ceibo ya los llama en su lugar (entre niveles, cuando WWArbol.tocaAnuncio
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
  const Anuncios = {
    disponible() { return !!simular(); },
    entreNiveles() { return simular() ? espera(300).then(() => ({ visto: true })) : Promise.resolve({ visto: false }); },
    conPremio(tipo) {
      const s = simular();
      if (!s) return Promise.resolve({ premio: false, tipo: tipo || null });
      return espera(400).then(() => ({ premio: s !== 'falla', falla: s === 'falla', tipo: tipo || null }));
    },
  };
  window.WWAnuncios = Anuncios;
})();
