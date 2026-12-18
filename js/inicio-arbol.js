/**
 * Word Wizard — el Gran Ceibo de cerca, en el inicio (v2.71, lab/biblioteca.html, inicio A). No es el mapa: es un dibujo
 * fijo del tronco y la copa (el mismo del lab) con el camino de niveles alrededor del tuyo: los tres de abajo hechos (con
 * sus estrellas), el que te toca, los cuatro de arriba y el jefe si cae ahí. La copa toma los colores de la estación en
 * la que estás (WWMapaArbol.estDe) y, si un amigo va un poco más arriba, se lo ve parado en su nivel. Silabo no se dibuja
 * acá: es el mago vivo del inicio (App.magos.menu), que App pone encima del nivel actual con `sil` (coordenadas del dibujo).
 *
 *   WWInicioArbol.dibujar({ actual, estrellas, amigo: {nombre, nivel} | null }) → { svg, vb: [x, y, w, h], sil: {x, y} }
 */
(function () {
  'use strict';
  const L = '#16262c';
  const n1 = (x) => Math.round(x * 10) / 10;
  const VB = [10, -36, 320, 500];
  // el camino: ocho lugares que suben en zigzag por delante del tronco; el cuarto es el nivel que te toca
  const LUGARES = [[118, 418], [214, 392], [128, 352], [212, 312], [134, 272], [210, 228], [130, 186], [214, 150]];
  const ACTUAL = 3;
  const PRIMAVERA = { hoja: '#78a35e', hojaSh: '#5a8547', hojaLuz: '#97bf79', flores: 3 };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function nodo(n, x, y, est, k, jefe) {
    const r = jefe ? 17 : est === 'actual' ? 16 : 14;
    const col = { hecho: ['#f2c66d', '#c49a42', '#2a2412'], actual: ['#dfebd6', '#92afa1', '#1c2f38'], futuro: ['#2c4d58', '#1a2d34', '#a9bfb6'], jefe: ['#3a2b5c', '#231a38', '#d8cbf3'] }[jefe && est === 'futuro' ? 'jefe' : est];
    let s = `<g transform="translate(${x} ${y})">`;
    if (est === 'actual') s += `<circle r="${r + 9}" fill="#f2c66d" opacity=".4"/>`;
    s += `<circle r="${r}" cy="3.5" fill="${col[1]}" stroke="${L}" stroke-width="3"/><circle r="${r}" fill="${col[0]}" stroke="${L}" stroke-width="3"/>`;
    s += `<path d="M${n1(-r * .62)} ${n1(-r * .2)} A${n1(r * .66)} ${n1(r * .66)} 0 0 1 ${n1(r * .2)} ${n1(-r * .62)}" fill="none" stroke="#fff" stroke-opacity="${est === 'futuro' ? .12 : .5}" stroke-width="2.2" stroke-linecap="round"/>`;
    if (jefe) s += `<path d="M-9 ${-r + 2} L-10 ${-r - 9} L-4.5 ${-r - 4} L0 ${-r - 12} L4.5 ${-r - 4} L10 ${-r - 9} L9 ${-r + 2}Z" fill="#8a6fc9" stroke="${L}" stroke-width="2.4" stroke-linejoin="round"/>`;
    const fs = n1(r * (n >= 1000 ? .58 : .74));
    s += `<text y="${n1(r * .34)}" text-anchor="middle" font-size="${fs}" fill="${col[2]}" font-family="Fredoka, sans-serif" font-weight="700">${n}</text>`;
    if (est === 'hecho') for (let i = 0; i < 3; i++) s += `<path transform="translate(${(i - 1) * 10} ${r + 7 - (i === 1 ? 2 : 0)}) scale(.5)" d="M0 -10 L2.9 -3.6 L9.5 -3.1 L4.5 1.3 L6 8.1 L0 4.6 L-6 8.1 L-4.5 1.3 L-9.5 -3.1 L-2.9 -3.6Z" fill="${i < k ? '#f2c66d' : '#1c2f38'}" stroke="${L}" stroke-width="3" stroke-linejoin="round"/>`;
    return s + '</g>';
  }
  function copa(cs, e) {
    const g = (f, fill) => cs.map((c) => { const [x, y, r] = f(c); return `<circle cx="${n1(x)}" cy="${n1(y)}" r="${n1(r)}" fill="${fill}"/>`; }).join('');
    return g(([x, y, r]) => [x, y, r + 3], L) + g(([x, y, r]) => [x, y, r], e.hojaSh) + g(([x, y, r]) => [x, y - r * .16, r * .84], e.hoja) + g(([x, y, r]) => [x - r * .3, y - r * .48, r * .24], e.hojaLuz);
  }

  function dibujar(o) {
    o = o || {};
    const actual = Math.max(1, o.actual | 0), est = o.estrellas || {};
    const A = window.WWArbol, M = window.WWMapaArbol, E = window.WWElenco;
    let e = PRIMAVERA;
    try { if (A && M && M.estDe) e = M.estDe(A.ubicar(actual).numEstacion - 1) || PRIMAVERA; } catch (er) { e = PRIMAVERA; }
    let s = `<svg viewBox="${VB.join(' ')}" preserveAspectRatio="xMidYMax meet" xmlns="http://www.w3.org/2000/svg">`;
    // ramas de atrás con copitas
    const rama = (d) => `<path d="${d}" stroke="${L}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#6e5a4a" stroke-width="9" fill="none" stroke-linecap="round"/>`;
    s += rama('M156 250 C120 236 92 214 52 206') + rama('M190 196 C226 178 256 160 296 156');
    s += copa([[44, 196, 30], [70, 180, 24], [300, 146, 30], [276, 132, 22]], e);
    // tronco
    s += `<path d="M138 472 C142 420 132 380 146 330 C156 290 146 240 152 196 C156 160 150 120 158 80 L196 80 C204 120 196 160 200 196 C206 240 196 290 206 330 C220 380 210 420 214 472 Z" fill="#6e5a4a" stroke="${L}" stroke-width="3.2" stroke-linejoin="round"/>`;
    s += `<path d="M145 470 C149 420 139 380 153 330 C163 290 153 240 159 196 C163 160 157 120 165 84" fill="none" stroke="#88705c" stroke-width="5" stroke-linecap="round"/>`;
    for (const [x, y, h] of [[176, 440, 40], [190, 360, 50], [168, 300, 34], [184, 240, 44], [174, 170, 40], [186, 110, 30]]) s += `<path d="M${x} ${y} q${(x % 7) - 3} ${-h / 2} 0 ${-h}" fill="none" stroke="#55453a" stroke-width="2.6" stroke-linecap="round"/>`;
    s += `<ellipse cx="190" cy="275" rx="6" ry="9" fill="none" stroke="#55453a" stroke-width="2.6"/><ellipse cx="190" cy="275" rx="2.2" ry="3.6" fill="#55453a"/>`;
    // copa grande arriba (con flores de ceibo en primavera y verano)
    s += copa([[176, 70, 66], [110, 92, 46], [244, 86, 50], [136, 36, 40], [214, 30, 44], [176, 4, 36]], e);
    if (E && E.florCeibo && e.flores) for (const [x, y, k, r] of [[128, 70, .36, -20], [176, 46, .4, 8], [230, 64, .36, 22], [206, 104, .32, -8], [102, 110, .3, -30], [252, 112, .32, 18], [156, 112, .3, 4], [60, 196, .28, -16], [300, 150, .28, 14], [150, 18, .3, -6], [214, 12, .3, 16]]) s += E.florCeibo(x, y, k, r);
    // el camino: desde el primer nivel que existe (en el nivel 1, arranca en el tuyo)
    const lugares = LUGARES.map(([x, y], i) => ({ n: actual - ACTUAL + i, x, y })).filter((l) => l.n >= 1);
    const pts = lugares.map((l) => [l.x, l.y]);
    let d = `M${pts[0][0]} ${pts[0][1] + 40}`;
    for (let i = 0; i < pts.length; i++) { const [x, y] = pts[i], [px, py] = i ? pts[i - 1] : [pts[0][0], pts[0][1] + 40]; d += ` C${px} ${n1(py - (py - y) * .6)} ${x} ${n1(y + (py - y) * .4)} ${x} ${y}`; }
    s += `<path d="${d}" stroke="${L}" stroke-width="15" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#a5835f" stroke-width="9" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#c49a6c" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-dasharray="3 9"/>`;
    for (const l of lugares) {
      const estado = l.n < actual ? 'hecho' : l.n === actual ? 'actual' : 'futuro';
      let jefe = false;
      try { jefe = !!(A && A.ubicar(l.n).esJefe) && estado !== 'hecho'; } catch (er) { jefe = false; }
      s += nodo(l.n, l.x, l.y, estado, Number(est[l.n]) || 0, jefe);
    }
    // un amigo que va un poco más arriba, parado en su nivel (al costado, para no tapar el número)
    const am = o.amigo, lu = am && lugares.find((l) => l.n === am.nivel && l.n > actual);
    if (lu) {
      const x = lu.x + (lu.x < 170 ? -34 : 32), y = lu.y - 14, ini = esc(String(am.nombre || '?').trim().charAt(0).toUpperCase() || '?');
      const nom = esc(String(am.nombre || '').slice(0, 8)), w = Math.max(40, nom.length * 6.4 + 10);
      s += `<g transform="translate(${x} ${y})"><circle r="13" fill="#e8907a" stroke="${L}" stroke-width="2.6"/><text y="5" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="14" fill="#2b120c">${ini}</text>
        <rect x="${n1(-w / 2)}" y="15" width="${n1(w)}" height="15" rx="7.5" fill="#dfebd6" stroke="${L}" stroke-width="2"/><text y="26.5" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="10" fill="#1c2f38">${nom}</text></g>`;
    }
    const [sx, sy] = LUGARES[ACTUAL];
    return { svg: s + '</svg>', vb: VB.slice(), sil: { x: sx, y: sy } };
  }

  window.WWInicioArbol = { dibujar };
})();
