/* ═══════════════════════════════════════════════════════════════════════════
   VISITA GUIADA DEL PANEL (1-dic)

   Lo que pidió David: «dentro del panel, una intro de cada cosa importante que
   tiene que rellenar el negocio». Se oscurece el resto (tinta translúcida, no
   negro), se ilumina un elemento y una tarjeta dice qué es, cómo rellenarlo
   bien y un ejemplo. Siguiente / Atrás / Saltar y «3 de 12».

   - Se lanza sola la primera vez que se termina (o se salta) la guía de 4
     pasos, y se recuerda en localStorage (nyxa_visita_vista_v1).
   - Se repite desde «¿Cómo funciona?».
   - Si lo que toca iluminar está en otra sección, va a esa sección antes. Si
     aun así no está en pantalla, se salta ese paso sin romper nada.
   - Accesible: el foco va a la tarjeta, Esc cierra, ← → avanzan, Tab no se
     escapa de la tarjeta, respeta prefers-reduced-motion. En móvil la tarjeta
     va abajo y el elemento se coloca arriba, sin taparlo.

   Usa lo que declara el panel (S, go, show, renderDash, save, $): son
   globales de su <script>, alcanzables por nombre desde aquí.
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
  const KEY = 'nyxa_visita_vista_v1';
  const q = s => document.querySelector(s);
  const campo = id => () => { const el = q(id); return el ? (el.closest('.f') || el) : null; };
  const primero = (...fs) => () => { for (const f of fs) { const el = typeof f === 'function' ? f() : q(f); if (visible(el)) return el; } return null; };
  const varios = (...fs) => () => fs.map(f => f()).filter(visible);

  /* Cada paso: dónde está (guia: paso de la guía / vista: sección del panel),
     qué se ilumina y qué se cuenta. Textos en «tú», cortos. */
  const PASOS = [
    { guia: 0, el: campo('#fn'), t: 'El nombre de tu negocio',
      d: 'Tal y como te busca la gente. Sin «S.L.» ni eslóganes.', ej: 'Kayak Albufera' },
    { guia: 0, el: primero(() => q('.fot') && q('.fot').closest('.f')), t: 'Tu logo o una foto',
      d: 'Es lo primero que se ve de ti. Mejor una foto real de lo que hacéis, con luz natural.', ej: 'tu logo cuadrado, o un grupo en plena ruta' },
    { guia: 0, el: campo('#fd'), t: 'Qué hacéis',
      d: 'Una frase sobre lo que vive la gente contigo, no sobre lo que vendes.', ej: 'Rutas en kayak al atardecer por la Albufera, en grupos de 8.' },
    { guia: 0, el: varios(campo('#fs'), campo('#fc')), t: 'Sector y ciudad',
      d: 'Con ellos te enseñamos a la gente a la que le encaja lo que haces, en tu ciudad.', ej: 'Turismo activo · Valencia' },
    { guia: 1, el: primero('#pagoBox', '#main .mh'), t: 'Tu forma de pago',
      d: 'Sin cuota. Solo comisión por plaza vendida. Se cobra por domiciliación. Sin ella no se publica.', ej: 'SEPA o tarjeta, a nombre de tu negocio' },
    { guia: 2, el: primero(() => (!q('#vForm') || q('#vForm').hidden) ? null : q('#vForm'), '#vEstado .estado'), t: 'Verifica tu negocio',
      d: 'Razón social, CIF o NIF y un enlace donde se te vea. Lo revisa una persona, normalmente el mismo día. Sin verificar no se publica nada.',
      ej: 'Kayak Albufera S.L. · B12345674 · instagram.com/kayakalbufera' },
    { guia: 3, el: campo('#ofile'), t: 'La foto del plan',
      d: 'Sube la tuya: funciona mejor que las nuestras. Al elegirla, la ves al momento en la vista previa.', ej: 'la gente en el kayak, no el kayak solo' },
    { guia: 3, el: varios(campo('#ot'), campo('#od'), campo('#oh')), t: 'Título, fecha y hora',
      d: 'Un título corto que diga qué vais a hacer, y cuándo quedáis.', ej: 'Kayak al atardecer · sábado 14 · 18:30' },
    { guia: 3, el: varios(campo('#op'), campo('#ocat'), campo('#opr')), t: 'Aforo, actividad y precio',
      d: 'Cuántas personas caben, qué actividad es (así se lo enseñamos a quien le encaja) y lo que cuesta ir. Pon 0 si es gratis.',
      ej: '12 plazas · Kayak · 25 € por persona' },
    { guia: 3, el: campo('#otc'), t: 'Tipo de plan',
      d: 'Fija tu comisión por plaza vendida. Te proponemos uno según el precio.',
      ej: 'Hasta 15 €: clubs, 10 %. Desde 60 €: ocio premium, 18 %.' },
    { guia: 3, el: primero('#ob2'), t: 'Guardar o publicar',
      d: 'Para publicar necesitas estar verificado y tener tu forma de pago. Antes, se guarda como borrador. Hasta 10 planes a la vez.' },
    { vista: 'planes', el: primero('#main .mh'), t: 'Tus planes',
      d: 'Aquí están todos: publicados, borradores y terminados. Desde aquí creas uno nuevo, lo editas, lo pausas o abres otra fecha.' },
    { vista: 'reservas', el: primero('#rbox', '#main .mh'), t: 'Quién se apunta',
      d: 'Cada reserva con sus plazas y su estado. Siempre en datos agregados: nunca verás nombres ni contactos.' },
    { vista: 'facturacion', el: primero('#main .mh'), t: 'Facturación',
      d: 'Cada mes confirmas cuántas plazas cobraste por NYXA. De ahí sale tu factura, el día 10.' },
    { vista: 'resumen', el: primero('#main .grid.g4', '#main .mh'), t: 'Tus cifras',
      d: 'Plazas reservadas, planes publicados, ocupación y conversión, de un vistazo. Cambia entre 7, 30 y 90 días.' },
    { vista: 'resumen', el: primero('#comoBtn', '#msel'), t: '¿Dudas?',
      d: 'Desde «¿Cómo funciona?» repites esta visita o la guía cuando quieras. Y si algo no sale, escríbenos a hola@holanyxa.com.' }
  ];

  function visible(el) {
    if (!el || (Array.isArray(el) && !el.length)) return false;
    const els = Array.isArray(el) ? el : [el];
    return els.some(e => { if (!e.isConnected) return false; const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; });
  }
  const quieto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const movil = () => innerWidth <= 560;
  const vista = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return false; } };
  const marcar = () => { try { localStorage.setItem(KEY, '1'); } catch (e) {} };

  let capa = null, luz = null, tarjeta = null, i = 0, antes = null, dir = 1, rafId = 0, vuelta = null;

  function montar() {
    capa = document.createElement('div');
    capa.className = 'tour';
    capa.innerHTML = '<div class="tour-luz" aria-hidden="true"></div>'
      + '<div class="tour-card" role="dialog" aria-modal="true" aria-labelledby="tourT" aria-describedby="tourD" tabindex="-1">'
      +   '<div class="tour-top"><span class="tour-n" id="tourN"></span><button type="button" class="tour-saltar" id="tourX">Saltar</button></div>'
      +   '<h3 id="tourT"></h3><p id="tourD"></p><p class="tour-ej" id="tourE"></p>'
      +   '<div class="tour-bar" aria-hidden="true"><i id="tourB"></i></div>'
      +   '<div class="tour-act"><button type="button" class="btn g sm" id="tourA">Atrás</button><button type="button" class="btn sm" id="tourS">Siguiente</button></div>'
      + '</div>';
    document.body.appendChild(capa);
    luz = capa.querySelector('.tour-luz'); tarjeta = capa.querySelector('.tour-card');
    q('#tourS').onclick = () => mover(1);
    q('#tourA').onclick = () => mover(-1);
    q('#tourX').onclick = () => cerrar();
    capa.addEventListener('click', e => { if (e.target === capa) e.preventDefault(); });   // el fondo no hace nada
    document.addEventListener('keydown', teclas, true);
    addEventListener('resize', recolocar); addEventListener('scroll', recolocar, true);
  }

  function teclas(e) {
    if (!capa) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cerrar(); return; }
    if (e.key === 'ArrowRight') { e.preventDefault(); mover(1); return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); mover(-1); return; }
    if (e.key === 'Tab') {                      // el foco no sale de la tarjeta
      const bs = [...tarjeta.querySelectorAll('button:not([disabled])')];
      if (!bs.length) return;
      const k = bs.indexOf(document.activeElement);
      e.preventDefault();
      bs[(k + (e.shiftKey ? -1 : 1) + bs.length) % bs.length].focus();
    }
  }

  /* Llevar el panel al sitio del paso, sin tocar lo que haya escrito. */
  function ir(p) {
    if (p.guia != null) {
      if (S.stage !== 'ob') { S.stage = 'ob'; S.step = p.guia; show(); }
      else if (S.step !== p.guia) go(p.guia);
    } else if (p.vista) {
      if (S.stage !== 'db') { S.stage = 'db'; S.view = p.vista; save(); show(); }
      else if (S.view !== p.vista) { S.view = p.vista; save(); renderDash(); }
    }
  }

  function rectDe(el) {
    const els = Array.isArray(el) ? el : [el];
    let t = Infinity, l = Infinity, b = -Infinity, r = -Infinity;
    els.forEach(e => { const x = e.getBoundingClientRect(); if (!x.width && !x.height) return; t = Math.min(t, x.top); l = Math.min(l, x.left); b = Math.max(b, x.bottom); r = Math.max(r, x.right); });
    return { top: t, left: l, bottom: b, right: r, width: r - l, height: b - t };
  }

  function mostrar(n) {
    n = Math.max(0, Math.min(PASOS.length - 1, n));
    i = n;
    const p = PASOS[i];
    try { ir(p); } catch (e) { console.warn('[NYXA] visita: no se pudo ir al paso', i, e); }
    const el = (() => { try { return p.el(); } catch (e) { return null; } })();
    if (!visible(el)) {                         // no está: se salta sin romper
      const sig = i + dir;
      if (sig >= 0 && sig < PASOS.length) return setTimeout(() => mostrar(sig), 0);
      return cerrar();
    }
    vuelta = el;
    q('#tourN').textContent = (i + 1) + ' de ' + PASOS.length;
    q('#tourT').textContent = p.t;
    q('#tourD').textContent = p.d;
    const ej = q('#tourE'); ej.hidden = !p.ej; ej.textContent = p.ej ? 'Ejemplo: ' + p.ej : '';
    q('#tourB').style.width = ((i + 1) / PASOS.length * 100) + '%';
    q('#tourA').disabled = i === 0;
    q('#tourS').textContent = i === PASOS.length - 1 ? 'Terminar' : 'Siguiente';
    encuadrar(el);
    recolocar();
    setTimeout(recolocar, quieto() ? 0 : 320);   // tras el scroll suave
    /* Segunda pasada: si algo repintó el panel mientras tanto (y lo subió
       arriba del todo), se vuelve a encuadrar. Sólo se mueve si hace falta. */
    setTimeout(() => { if (capa && vuelta === el) { encuadrar(el); recolocar(); } }, quieto() ? 60 : 700);
    tarjeta.focus({ preventScroll: true });
  }

  /* El elemento a la vista: en móvil, arriba (la tarjeta va abajo). */
  /* Siempre al mismo sitio, calculado sobre la posición absoluta: así no
     importa si el desplazamiento del paso anterior aún no ha terminado. Deja
     sitio para la tarjeta debajo (en móvil, la tarjeta va fija abajo). */
  function encuadrar(el) {
    const r = rectDe(el), ch = tarjeta.offsetHeight, comp = quieto() ? 'auto' : 'smooth';
    const abs = scrollY + r.top;
    let off;
    if (movil()) off = Math.max(12, (innerHeight - ch - 36 - r.height) / 2);
    else {
      const total = r.height + ch + 30;
      off = total <= innerHeight - 32 ? Math.max(16, (innerHeight - total) / 2) : 16;
    }
    const y = Math.max(0, Math.round(abs - off));
    if (Math.abs(y - scrollY) > 4) scrollTo({ top: y, behavior: comp });
  }

  function recolocar() {
    if (!capa || !vuelta) return;
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(() => {
      const r = rectDe(vuelta), pad = 8;
      Object.assign(luz.style, { top: (r.top - pad) + 'px', left: (r.left - pad) + 'px', width: (r.width + pad * 2) + 'px', height: (r.height + pad * 2) + 'px' });
      const c = tarjeta, cw = c.offsetWidth, ch = c.offsetHeight, m = 12;
      if (movil()) { Object.assign(c.style, { left: m + 'px', right: m + 'px', top: 'auto', bottom: m + 'px' }); return; }
      const cabe = t => t >= m && t + ch <= innerHeight - m;
      const lado = Math.max(m, Math.min(innerHeight - ch - m, r.top));
      let top, left = r.left;
      if (cabe(r.bottom + pad + 14)) top = r.bottom + pad + 14;                 // debajo
      else if (cabe(r.top - pad - 14 - ch)) top = r.top - pad - 14 - ch;        // encima
      else if (r.right + 24 + cw <= innerWidth - m) { top = lado; left = r.right + 24; }        // a la derecha
      else if (r.left - 24 - cw >= m) { top = lado; left = r.left - 24 - cw; }                  // a la izquierda
      else top = innerHeight - ch - m;                                          // abajo del todo
      left = Math.max(m, Math.min(innerWidth - cw - m, left));
      Object.assign(c.style, { left: left + 'px', top: top + 'px', right: 'auto', bottom: 'auto' });
    });
  }

  function mover(d) {
    dir = d;
    if (d > 0 && i === PASOS.length - 1) return cerrar(true);
    mostrar(i + d);
  }

  function cerrar(acabada) {
    if (!capa) return;
    marcar();
    document.removeEventListener('keydown', teclas, true);
    removeEventListener('resize', recolocar); removeEventListener('scroll', recolocar, true);
    capa.parentNode.removeChild(capa);
    capa = luz = tarjeta = vuelta = null;
    document.body.classList.remove('en-visita');
    // Se vuelve al panel (o a donde estaba, si era el panel).
    try {
      const v = antes && antes.stage === 'db' ? antes.view : 'resumen';
      S.stage = 'db'; S.view = v || 'resumen'; save(); show();
    } catch (e) {}
    try { toast(acabada ? 'Listo. La visita está en «¿Cómo funciona?» cuando quieras.' : 'Puedes repetir la visita desde «¿Cómo funciona?».'); } catch (e) {}
    const b = q('#comoBtn'); if (b && visible(b)) b.focus({ preventScroll: true });
  }

  function empezar() {
    if (capa) return;
    try { if (typeof closeDrw === 'function') closeDrw(); } catch (e) {}
    antes = { stage: S.stage, view: S.view };
    dir = 1;
    document.body.classList.add('en-visita');
    montar();
    mostrar(0);
  }

  window.NYXA_VISITA = { empezar, vista, PASOS, abierta: () => !!capa };
})();
