/* EL MÓVIL DE VISTA PREVIA = LA APP DE VERDAD (9-dic).
   Lo usan el panel (/empresas/panel/) y el alta (/empresas/alta/) para que cada negocio vea, mientras escribe, cómo
   le verá la gente en NYXA. Pinta lo mismo que la app:
     NYXA_MOVIL.pagina({ nombre, ciudad, sobre, logo, verificado, planes:[{ t, d, h, l, img }] })
       → la página del negocio: portada con botones de cristal, logo, nombre, ciudad, cuántas experiencias,
         «Sobre nosotros», sus experiencias y «Seguir».
     NYXA_MOVIL.ficha({ t, d, h, l, img, pr, p, ac, negocio, ciudad, otros:[{ t, d, h, img }] })
       → la ficha de un plan: foto con ✕, compartir y guardar; cuándo («Empieza en N días»), dónde, precio y plazas
         en una caja; «Más de [negocio]»; abajo el precio con «Se paga allí» junto a «Apuntarme».
   Estilos: /empresas/movil-app.css. Fechas «AAAA-MM-DD», horas «HH:MM», precio en euros (número). */
(function () {
  'use strict';
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var ICO = {
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    share: '<path d="M12 15V3M8 7l4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/>',
    heart: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8l1 1.1L12 21l7.8-7.5 1-1.1a5.5 5.5 0 0 0 0-7.8z"/>',
    more: '<circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/>',
    cal: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M16 3v4M8 3v4M4 11h16M8 15h2v2H8z"/>',
    pin: '<path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
    tk: '<path d="M15 5v2M15 11v2M15 17v2M5 5h14a2 2 0 0 1 2 2v3a2 2 0 0 0 0 4v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-3a2 2 0 0 0 0-4V7a2 2 0 0 1 2-2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><circle cx="12" cy="16" r="1"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
    eyeoff: '<path d="M10.6 10.6a2 2 0 0 0 2.8 2.8M9.4 5.4A9 9 0 0 1 12 5c4 0 7.3 2.3 9 7a12 12 0 0 1-2.2 3.4M6.6 6.6C4.7 7.8 3.2 9.6 3 12c1.7 4.7 5 7 9 7 1.6 0 3.1-.4 4.4-1.1M3 3l18 18"/>',
    us: '<circle cx="9" cy="7" r="4"/><path d="M3 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M21 21v-2a4 4 0 0 0-3-3.9"/>'
  };
  var ic = function (k) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICO[k] + '</svg>'; };
  var VF = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#A61E3C" stroke="none"/><path d="m7.5 12.3 3 3 6-6.3" fill="none" stroke="#fff" stroke-width="2.4"/></svg>';
  var BAR = '<div class="ap-sb"><span>9:41</span><span>●●● 100%</span></div>';
  var glass = function (izq, der) { return '<div class="ap-gl"><b class="ap-g">' + ic(izq) + '</b><span>' + der.map(function (k) { return '<b class="ap-g">' + ic(k) + '</b>'; }).join('') + '</span></div>'; };
  var fondo = function (u) { return u ? ' style="background-image:url(\'' + esc(u) + '\')"' : ''; };
  var eur = function (n) { return (Math.round(n * 100) / 100).toLocaleString('es-ES', { minimumFractionDigits: (Math.round(n * 100) % 100) ? 2 : 0, maximumFractionDigits: 2 }) + ' €'; };
  /* «Sáb 12 dic · 20:30», como en la app. */
  var fecha = function (d, h) {
    if (!d) return 'Fecha por definir';
    var f = new Date(d + 'T12:00').toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '').replace(',', '');
    return f.charAt(0).toUpperCase() + f.slice(1) + (h ? ' · ' + h : '');
  };
  /* «Empieza en 4 días» / «Empieza en 5 h». */
  var falta = function (d, h) {
    if (!d) return '';
    var ms = new Date(d + 'T' + (h || '12:00')) - Date.now();
    if (!(ms > 0)) return '';
    return ms < 864e5 ? 'Empieza en ' + Math.max(1, Math.round(ms / 36e5)) + ' h' : 'Empieza en ' + Math.round(ms / 864e5) + ' días';
  };
  var iniciales = function (n) { return (n || 'N').trim().split(/\s+/).map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); };

  function pagina(o) {
    o = o || {};
    var pl = o.planes || [], nm = esc(o.nombre || 'Tu negocio');
    var logo = o.logo ? ' style="background-image:url(\'' + esc(o.logo) + '\');color:transparent"' : '';
    var lista = pl.slice(0, 3).map(function (p) {
      return '<div class="ap-li"><i' + fondo(p.img) + '></i><div><b>' + esc(p.t) + '</b><small>' + esc(fecha(p.d, p.h)) + '</small><small>' + esc(p.l || o.ciudad || 'Valencia') + '</small></div>' + ic('heart') + '</div>';
    }).join('');
    return '<div class="mvl"><div class="sc ap">' + BAR +
      '<div class="ap-cov sm"' + fondo((pl[0] || {}).img) + '>' + glass('x', ['share', 'more']) + '</div>' +
      '<div class="ap-bd ap-org"><span class="ap-logo"' + logo + '>' + esc(iniciales(o.nombre)) + '</span>' +
      '<p class="ap-nm">' + nm + ' ' + (o.verificado ? VF : '') + '</p><p class="ap-pl">' + ic('pin') + esc(o.ciudad || 'Valencia') + '</p>' +
      '<div class="ap-st">' + ic('cal') + '<div><b>' + pl.length + '</b><small>' + (pl.length == 1 ? 'experiencia' : 'experiencias') + '</small></div></div>' +
      '<p class="ap-h">Sobre nosotros</p><p class="ap-ab">' + esc(o.sobre || 'Aquí va lo que hacéis, en una frase.') + '</p>' +
      '<p class="ap-h">Experiencias ' + (pl.length ? '<a>Ver todo</a>' : '') + '</p>' + (pl.length ? lista : '<p class="ap-vac">Aquí saldrán tus experiencias.</p>') +
      '</div><div class="ap-ft"><span class="ap-bt m w">Seguir</span></div></div></div>';
  }

  function ficha(p) {
    p = p || {};
    var otros = p.otros || [], precio = p.pr ? eur(p.pr) : '', nm = esc(p.negocio || 'tu negocio'), f = falta(p.d, p.h);
    var apr = p.ac === 'Con aprobación', ocu = p.ac === 'Oculto', bt = apr ? 'Pedir entrar' : 'Apuntarme';
    return '<div class="mvl"><div class="sc ap">' + BAR +
      '<div class="ap-cov"' + fondo(p.img) + '>' + glass('x', ['share', 'heart']) + '</div>' +
      '<div class="ap-bd"><p class="ap-ttl">' + esc(p.t || 'Tu plan aquí') + '</p><div class="ap-box">' +
      '<div class="ap-row">' + ic('cal') + '<div>' + esc(fecha(p.d, p.h)) + (f ? '<small>' + f + '</small>' : '') + '</div></div>' +
      '<div class="ap-row">' + ic('pin') + '<div>' + esc(p.l || p.ciudad || 'Valencia') + '</div></div>' +
      (precio ? '<div class="ap-row">' + ic('tk') + '<div>' + precio + ' por persona</div></div>' : '') +
      '<div class="ap-row">' + ic('us') + '<div>' + (p.p ? p.p + ' plazas' : 'Sé de los primeros') + '</div></div>' +
      /* Visibilidad (ADRIAN 9-dic): como en la app, solo se dice si no es pública. */
      (apr ? '<div class="ap-row">' + ic('lock') + '<div>Con aprobación<small>Piden entrar y tú decides.</small></div></div>' : '') +
      (ocu ? '<div class="ap-row">' + ic('eyeoff') + '<div>Oculto<small>No sale en la app. Solo con el enlace.</small></div></div>' : '') + '</div>' +
      (otros.length ? '<p class="ap-h">Más de ' + nm + ' <a>Ver todo</a></p><div class="ap-cards">' + otros.map(function (x) {
        return '<div class="ap-card"><i' + fondo(x.img) + '></i><b>' + esc(x.t) + '</b><small>' + esc(fecha(x.d, x.h)) + '</small></div>';
      }).join('') + '</div>' : '') +
      '</div><div class="ap-ft">' + (precio ? '<div><b>' + precio + '</b><small>Se paga allí</small></div><span class="ap-bt">' + bt + '</span>' : '<span class="ap-bt w">' + bt + '</span>') +
      '</div></div></div>';
  }

  window.NYXA_MOVIL = { pagina: pagina, ficha: ficha };
})();
