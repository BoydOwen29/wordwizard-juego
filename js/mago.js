/**
 * Word Wizard — Silabo en el juego. Usa el dibujo oficial de silabo.js y le suma vida:
 * respira, olfatea, gestos en reposo, poses (cast / happy / sad), chispas, la varita
 * que crece con el nivel y se estira con el combo, y paletas (skins) desbloqueables.
 * v2.3: mira hacia lo que tocás, reacciona cuando lo tocás, se duerme si no jugás,
 * se pone nervioso con el reloj y levita con combo alto.
 */
(function () {
  'use strict';
  const D = window.Silabo;

  // Paletas desbloqueables por nivel (las claves se mantienen por compatibilidad con perfiles guardados)
  const PALETAS = {
    turquesa:  { nombre: 'Clásico', nivel: 1, c: {} },
    esmeralda: { desc: 'Un mago del bosque: ramita con bayas, hojas en la túnica, barba con rulos y una hoja en la varita.', estilo: { sombrero: 'hojas', motivo: 'hojas', punta: 'hoja', barba: 'rulos', barbaExtra: 'rulos', pecas: true }, nombre: 'Bosque', nivel: 3, c: { hat: '#4f7a3a', hatSh: '#3b5d2b', robe: '#6b4a2f', robeSh: '#543a24', shoe: '#2f4a3a', band: '#e0b25a', hem: '#e0b25a', starRobe: '#9fc27a' } },
    purpura:   { desc: 'El atardecer: franjas de cielo, bufanda a rayas, cuentas en la barba y un solcito en la varita.', estilo: { sombrero: 'franjas', motivo: 'franjas', tonos: ['#ffd28a', '#8a4f8f'], bufanda: ['#ffd28a', '#8a4f8f'], punta: 'sol', barbaExtra: 'cuentas', metal: '#ffd28a' }, nombre: 'Ocaso', nivel: 5, c: { hat: '#8a4f8f', hatSh: '#6b3a70', robe: '#c46a4a', robeSh: '#a2553a', shoe: '#3f2a4a', band: '#ffd28a', hem: '#ffd28a', starRobe: '#ffe2a8' } },
    rubi:      { desc: 'De la realeza: corona con piedras, capa, ruedo de armiño, bigote enrulado y un orbe en la varita.', estilo: { sombrero: 'corona', motivo: 'armino', capa: '#2b2f70', punta: 'orbe', barba: 'bifida', bigote: 'manubrio' }, nombre: 'Real', nivel: 8, c: { hat: '#3a3f8f', hatSh: '#2b2f70', robe: '#8f2f4a', robeSh: '#70233a', shoe: '#1f2347', band: '#f5d06b', hem: '#f3f6ee', starRobe: '#f5d06b' } },
    dorado:    { desc: 'El alquimista: anteojitos, libro de hechizos, runas doradas, trenza con anillo y un cristal en la varita.', estilo: { sombrero: 'gema', motivo: 'runas', anteojos: '#f2c66d', mano: 'libro', punta: 'cristal', barbaExtra: 'trenza', nariz: 17 }, nombre: 'Dorado', nivel: 12, c: { hat: '#d9a441', hatSh: '#b4842c', robe: '#2c4d58', robeSh: '#223d46', shoe: '#1c2f38', band: '#fff1bf', hem: '#fff1bf', starRobe: '#f2c66d', star: '#bff0ff' } },
    arcoiris:  { desc: 'Hecho de niebla: sombrero blando con nubecitas, bufanda coral y barba de nube.', estilo: { forma: 'blando', sombrero: 'nube', motivo: 'nubes', bufanda: ['#e8907a', '#f3f6ee'], barba: 'rulos' }, nombre: 'Bruma', nivel: 16, c: { hat: '#dfebd6', hatSh: '#bbd0b9', robe: '#67948f', robeSh: '#557d79', shoe: '#2c4d58', band: '#e8907a', hem: '#e8907a', starRobe: '#f3f6ee', nose: '#f0b4a2', noseHi: '#fbd9cd' } },
    // de nivel alto: gratis al llegar, o se adelantan con monedas (nivel × 80)
    aurora:     { desc: 'Las luces del cielo: ondas de aurora, cuentas lila en la barba y un cristal en la varita.', estilo: { sombrero: 'aurora', motivo: 'ondas', tonos: ['#7fd6c2', '#c9b6ff'], punta: 'cristal', barbaExtra: 'cuentas', metal: '#c9b6ff' }, nombre: 'Aurora', nivel: 20, c: { hat: '#4fa38f', hatSh: '#3b8474', robe: '#2b3f7a', robeSh: '#22325f', band: '#c9b6ff', hem: '#c9b6ff', starRobe: '#e2d6ff', shoe: '#1f2a52', star: '#e2d6ff' } },
    hongo:      { desc: 'El sombrero ES un hongo: lunares, nariz con pecas y un honguito en la mano.', estilo: { forma: 'hongo', sombrero: 'lunares', motivo: 'lunares', mano: 'hongo', nariz: 22, pecas: true }, nombre: 'Hongo del claro', nivel: 25, c: { hat: '#d9574a', hatSh: '#b4443a', robe: '#efe3c8', robeSh: '#d6c7a5', band: '#f3f6ee', hem: '#d9574a', starRobe: '#d9574a', shoe: '#7a5a3c', nose: '#e07a68' } },
    brasa:      { desc: 'En honor a Chispa: el sombrero arde, llamas desde el ruedo, nariz colorada y fuego en la varita.', estilo: { sombrero: 'llama', motivo: 'llamas', punta: 'llama', barba: 'bifida' }, nombre: 'Brasa', nivel: 30, c: { hat: '#c46a4a', hatSh: '#a2553a', robe: '#3a3138', robeSh: '#2b242a', band: '#f2c66d', hem: '#3a3138', starRobe: '#f2a14a', shoe: '#1f1a1e', nose: '#d9574a', noseHi: '#f2a08f' } },
    medianoche: { desc: 'El que juega de noche: luna, constelaciones, capa, farol y trenza de plata.', estilo: { sombrero: 'luna', motivo: 'constelacion', capa: '#4a3f8f', mano: 'farol', punta: 'luna', barbaExtra: 'trenza', metal: '#dfe4ef' }, nombre: 'Medianoche', nivel: 35, c: { hat: '#1f2a52', hatSh: '#151d3b', robe: '#2c3566', robeSh: '#212850', band: '#dfe4ef', hem: '#dfe4ef', starRobe: '#f3f6ff', shoe: '#11162c', star: '#f3f6ff' } },
    archimago:  { desc: 'El de más prestigio: sombrero con runas, barba larguísima con trenza de oro, capa dorada y orbe.', estilo: { forma: 'dormilon', sombrero: 'runas', motivo: 'runas', capa: '#d9a441', barbaFin: 214, punta: 'orbe', barbaExtra: 'trenza', bigote: 'manubrio' }, nombre: 'Archimago Blanco', nivel: 40, c: { hat: '#efe9dc', hatSh: '#d8cfba', robe: '#e2e4e6', robeSh: '#c4c8cc', band: '#d9a441', hem: '#f2c66d', starRobe: '#b4842c', shoe: '#8a7a5a' } },
    // especiales: solo se ven distinto, no dan ventaja. Se compran (Play) o vienen con el Pase en su temporada
    ceibo:       { desc: 'La flor nacional en el sombrero, para la Primavera del Ceibo.', adorno: 'flor', nombre: 'Ceibo', especial: { sku: 'traje_ceibo', precio: 'USD 1,99', temporada: 'Primavera' }, c: { hat: '#c9485b', hatSh: '#a33849', robe: '#4f7a3a', robeSh: '#3b5d2b', band: '#f2c66d', hem: '#f2c66d', starRobe: '#f2c66d', shoe: '#5c4330' } },
    albiceleste: { desc: 'Celeste y blanco con el sol de mayo, para las fechas patrias.', adorno: 'sol', nombre: 'Albiceleste', especial: { sku: 'traje_albiceleste', precio: 'USD 1,99', temporada: 'Fechas patrias' }, c: { hat: '#75aadb', hatSh: '#5b8fc0', robe: '#f3f6ee', robeSh: '#d7dfd6', band: '#f2c66d', hem: '#75aadb', starRobe: '#f2c66d', shoe: '#3f5f80' } },
    jacaranda:   { desc: 'Sombrero lila con un ramito de jacarandá, para el verano.', adorno: 'jacaranda', nombre: 'Jacarandá', especial: { sku: 'traje_jacaranda', precio: 'USD 1,99', temporada: 'Verano', desde: '2027-01-07' }, c: { hat: '#9d86d8', hatSh: '#7d68bb', robe: '#4f7a3a', robeSh: '#3b5d2b', band: '#f3f6ee', hem: '#d6c8f4', starRobe: '#d6c8f4', shoe: '#5c4330' } },
    navidad:     { desc: 'Rojo y verde con pompón de algodón.', adorno: 'pompon', nombre: 'Navidad', especial: { sku: 'traje_navidad', precio: 'USD 1,99', temporada: 'Fiestas' }, c: { hat: '#b23a3a', hatSh: '#8e2d2d', robe: '#2f6b4a', robeSh: '#24543a', band: '#f3f6ee', hem: '#f3f6ee', starRobe: '#f2c66d', shoe: '#3a2a1e' } },
    calabaza:    { desc: 'Naranja calabaza y violeta, con una calabacita en la banda.', adorno: 'calabaza', nombre: 'Calabaza', especial: { sku: 'traje_calabaza', precio: 'USD 1,99', temporada: 'Fin de octubre' }, c: { hat: '#d9822b', hatSh: '#b46a1f', robe: '#4b2d5c', robeSh: '#3a2248', band: '#2a2a2a', hem: '#d9822b', starRobe: '#f2c66d', shoe: '#2a1a30' } },
    matecito:    { desc: 'Con su mate en la mano. Para quien quiera bancar el juego.', adorno: 'mate', nombre: 'Matecito', especial: { sku: 'traje_matecito', precio: 'USD 2,99', apoyo: true }, c: { hat: '#6b7f3a', hatSh: '#55662e', robe: '#7a5a3c', robeSh: '#61472f', band: '#f2c66d', hem: '#c9a77a', starRobe: '#f2c66d', shoe: '#3a2a1e' } },
    // reservada para los jefes de la Torre
    sombra:    { nombre: 'Sombra', nivel: 999, c: { hat: '#2a2f45', hatSh: '#1b1f30', robe: '#3a2346', robeSh: '#2a1834', shoe: '#14111f', band: '#ff5c7a', hem: '#ff5c7a', starRobe: '#ff8fa3', nose: '#b8a4c9', noseHi: '#d8cbe3', beard: '#cfd2e0', beardSh: '#a3a8bd', star: '#ff8fa3' } },
  };

  /** Etapa de la varita según el nivel del jugador (0..3). */
  function etapaPorNivel(n) { return n >= 20 ? 3 : n >= 10 ? 2 : n >= 5 ? 1 : 0; }

  class Mago {
    constructor(cont, opts) {
      opts = opts || {};
      this.cont = cont;
      cont.classList.add('mago');
      this.paleta = 'turquesa';
      this.etapa = 0;
      this.combo = 0;
      this.estado = 'idle';
      this.visible = true;
      this._timer = null;
      this._comboTimer = null;
      cont.innerHTML = '<div class="mago-dibujo"></div><div class="mago-chispas"></div>';
      this.dibujo = cont.querySelector('.mago-dibujo');
      this.chispasCont = cont.querySelector('.mago-chispas');
      if (opts.paleta) this.paleta = opts.paleta;
      if (opts.etapa != null) this.etapa = opts.etapa;
      this.render();
      this._programarNariz();
      this._programarFidget();
    }

    render() {
      const e = D.CRECIMIENTO[this.etapa] || D.CRECIMIENTO[0];
      const estirar = 1 + Math.min(this.combo, 8) * 0.07;
      const o = Object.assign({}, D.OFICIAL, {
        etapa: e.etapa, varita: e.varita * estirar, anguloVarita: e.angulo || D.OFICIAL.anguloVarita,
        colores: (PALETAS[this.paleta] || PALETAS.turquesa).c,
        adorno: (PALETAS[this.paleta] || {}).adorno,
        estilo: (PALETAS[this.paleta] || {}).estilo,
      });
      // de temporada (Fiestas, v2.64.8): bufanda sobre cualquier traje que no traiga una propia (setTemporada)
      if (this.bufanda && !(o.estilo && o.estilo.bufanda)) o.estilo = Object.assign({}, o.estilo, { bufanda: this.bufanda });
      this.dibujo.innerHTML = D.mago(o);
      this.nariz = this.dibujo.querySelector('.nariz');
      this.cabeza = this.dibujo.querySelector('.cabeza');
      this.punta = this.dibujo.querySelector('.glow');
      this.cont.classList.toggle('en-combo', this.combo >= 3);
      this.cont.classList.toggle('levita', this.combo >= 5);
    }

    setPaleta(nombre) { if (nombre === this.paleta) return; this.paleta = PALETAS[nombre] ? nombre : 'turquesa'; this.render(); }
    setNivel(n) { const e = etapaPorNivel(n); if (e !== this.etapa) { this.etapa = e; this.render(); } }
    setEtapa(e) { this.etapa = Math.max(0, Math.min(3, e)); this.render(); }
    /** Lo que la temporada le agrega (hoy, solo la bufanda de las Fiestas: [color, raya]). Sin datos, nada. */
    setTemporada(t) { const b = (t && t.bufanda) || null; if (String(b) === String(this.bufanda || null)) return; this.bufanda = b; this.render(); }

    /** El combo estira la varita un rato; se encoge sola si no hay aciertos. */
    setCombo(n) {
      const antes = this.combo;
      this.combo = Math.max(0, n);
      if (this.combo !== antes) this.render();
      clearTimeout(this._comboTimer);
      if (this.combo > 0) this._comboTimer = setTimeout(() => { this.combo = 0; this.render(); }, 6500);
    }

    /** Gira la cabeza hacia un punto de la pantalla y vuelve sola al rato. */
    mirar(x, y) {
      if (!this.visible || !this.cabeza || this.estado === 'dormido') return;
      const r = this.cont.getBoundingClientRect();
      if (!r.width) return;
      const dx = Math.max(-1, Math.min(1, (x - (r.left + r.width / 2)) / 200));
      const dy = Math.max(-1, Math.min(1, (y - (r.top + r.height * .4)) / 260));
      this.cabeza.style.transform = `translate(${(dx * 6).toFixed(1)}px, ${(dy * 4).toFixed(1)}px) rotate(${(dx * 8).toFixed(1)}deg)`;
      clearTimeout(this._mirarT);
      this._mirarT = setTimeout(() => { if (this.cabeza) this.cabeza.style.transform = ''; }, 2400);
    }

    /** Punto de la pantalla donde está la estrella de la varita (de ahí salen los hechizos). */
    puntaVarita() {
      const el = this.punta || this.cont, r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }

    /** Golpecito de varita (al elegir una letra). */
    flick() {
      if (this.estado !== 'idle') return;
      this.cont.classList.remove('flick'); void this.cont.offsetWidth; this.cont.classList.add('flick');
      clearTimeout(this._flickT); this._flickT = setTimeout(() => this.cont.classList.remove('flick'), 260);
    }

    /** Reacción cuando lo tocan. Devuelve cuál hizo para que el juego le ponga texto y sonido. */
    toque() {
      if (this.estado === 'dormido') { this.despertar(); return 'despierta'; }
      const opciones = ['risa', 'giro', 'estornudo', 'sombrerazo'].filter((o) => o !== this._ultimoToque);
      const r = opciones[Math.floor(Math.random() * opciones.length)];
      this._ultimoToque = r;
      this.animar(r, r === 'estornudo' ? 1100 : 900);
      if (r === 'estornudo') setTimeout(() => this.chispas(22, .46, .5), 380);
      else if (r === 'giro') this.chispas(14, .5, .55);
      else if (r === 'risa') this.chispas(6, .5, .3);
      return r;
    }

    dormir() {
      if (this.estado !== 'idle' || !this.visible) return;
      this.estado = 'dormido'; this.cont.classList.add('dormido');
      if (this.cabeza) this.cabeza.style.transform = '';
      const z = () => {
        if (this.estado !== 'dormido') return;
        const e = document.createElement('span'); e.className = 'zzz'; e.textContent = 'z';
        e.style.left = (58 + Math.random() * 10) + '%'; this.chispasCont.appendChild(e);
        setTimeout(() => e.remove(), 2600);
        this._zzzT = setTimeout(z, 1300);
      };
      z();
    }
    despertar() {
      if (this.estado !== 'dormido') return;
      clearTimeout(this._zzzT);
      this.cont.classList.remove('dormido'); this.estado = 'idle';
      this.animar('sombrerazo', 800);
    }

    nervioso(on) { this.cont.classList.toggle('nervioso', !!on); }

    _programarNariz() {
      setTimeout(() => {
        if (this.visible && this.estado === 'idle' && this.nariz && this.nariz.animate) {
          this.nariz.animate([
            { transform: 'translate(0,0) scale(1)' }, { transform: 'translate(-2px,1px) scale(1.07,.93)' },
            { transform: 'translate(2px,1px) scale(1.07,.93)' }, { transform: 'translate(0,0) scale(1)' },
          ], { duration: 420, easing: 'ease-in-out' });
        }
        this._programarNariz();
      }, 2500 + Math.random() * 3500);
    }

    _programarFidget() {
      setTimeout(() => {
        if (this.visible && this.estado === 'idle') {
          const g = Math.random() < 0.5 ? 'fidget' : 'saludo';
          this.cont.classList.add(g);
          if (g === 'fidget') this.chispas(5, 0.82, 0.42);
          setTimeout(() => this.cont.classList.remove(g), 1100);
        }
        this._programarFidget();
      }, 6000 + Math.random() * 7000);
    }

    animar(estado, ms) {
      clearTimeout(this._timer);
      if (this.estado === 'dormido') { clearTimeout(this._zzzT); this.cont.classList.remove('dormido'); }
      this.cont.classList.remove('cast', 'happy', 'sad', 'risa', 'giro', 'estornudo', 'sombrerazo', 'gira', 'saludo', 'fidget', 'flick');
      void this.cont.offsetWidth;
      this.estado = estado;
      this.cont.classList.add(estado);
      if (estado === 'cast') setTimeout(() => this.chispas(12, 0.82, 0.38), 140);
      if (estado === 'happy') { this.chispas(20, 0.5, 0.3); setTimeout(() => this.chispas(14, 0.5, 0.25), 300); }
      this._timer = setTimeout(() => { this.cont.classList.remove(estado); this.estado = 'idle'; }, ms || 700);
    }

    chispas(n, px, py) {
      const W = this.cont.clientWidth, H = this.cont.clientHeight;
      const colores = ['#fff1bf', '#dfebd6', '#f2c66d', '#ffffff', '#bbd0b9'];
      for (let i = 0; i < n; i++) {
        const s = document.createElement('span');
        s.className = 'chispa';
        const tam = 3 + Math.random() * 5;
        s.style.cssText = `left:${px * W}px;top:${py * H}px;width:${tam}px;height:${tam}px;background:${colores[i % colores.length]}`;
        this.chispasCont.appendChild(s);
        const a = Math.random() * Math.PI * 2, d = 22 + Math.random() * 50;
        s.animate([
          { transform: 'translate(-50%,-50%) scale(0)', opacity: 1 },
          { transform: `translate(calc(-50% + ${Math.cos(a) * d * .4}px), calc(-50% + ${Math.sin(a) * d * .4}px)) scale(1.3)`, opacity: 1, offset: .3 },
          { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d + 16}px)) scale(0)`, opacity: 0 },
        ], { duration: 550 + Math.random() * 400, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = () => s.remove();
      }
    }
  }

  window.WWMago = { Mago, PALETAS, etapaPorNivel };
})();
