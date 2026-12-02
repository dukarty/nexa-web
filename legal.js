/* LAS PÁGINAS LEGALES, por dentro como las de Tinder (David 1-dic-2026): a la izquierda, fijo, el índice de la página
   («En esta página») y debajo los demás textos legales; a la derecha, el texto. El índice marca la sección en la que estás.
   En el móvil, el índice va arriba y se abre y se cierra. Se monta solo a partir de los <h2> de cada página. */
(function () {
  var TEXTOS = [
    ['/privacidad', 'Política de privacidad'],
    ['/terminos', 'Términos de uso'],
    ['/aviso-legal', 'Aviso legal'],
    ['/cookies', 'Política de cookies'],
    ['/seguridad/', 'Normas de la comunidad'],
    ['/empresas/condiciones/', 'Condiciones para empresas'],
  ];
  function slug(t) {
    return t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/^\d+\s*·\s*/, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
  }
  function montar() {
    var main = document.querySelector('.w[role="main"]');
    if (!main || document.querySelector('.legal-indice')) return;
    var h2s = Array.prototype.slice.call(main.querySelectorAll('h2'));
    if (!h2s.length) return;
    var usados = {};
    h2s.forEach(function (h) {
      if (!h.id) { var s = slug(h.textContent) || 'seccion'; while (usados[s]) s += '-2'; h.id = s; }
      usados[h.id] = true;
    });

    var aqui = location.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
    var lista = h2s.map(function (h) {
      var texto = h.textContent.replace(/^\d+\s*·\s*/, '');
      return '<li><a href="#' + h.id + '">' + texto + '</a></li>';
    }).join('');
    var otros = TEXTOS.map(function (t) {
      var actual = t[0].replace(/\/$/, '') === aqui;
      return '<li><a href="' + t[0] + '"' + (actual ? ' aria-current="page"' : '') + '>' + t[1] + '</a></li>';
    }).join('');

    var aside = document.createElement('aside');
    aside.className = 'legal-indice';
    aside.setAttribute('aria-label', 'Índice');
    aside.innerHTML =
      '<details open><summary>En esta página</summary><ol class="legal-indice__lista">' + lista + '</ol></details>' +
      '<div class="legal-indice__otros"><p>Textos legales</p><ul>' + otros + '</ul></div>';

    var grid = document.createElement('div');
    grid.className = 'legal-grid';
    main.parentNode.insertBefore(grid, main);
    grid.appendChild(aside);
    grid.appendChild(main);

    // En el móvil el índice va justo debajo del título, como en Tinder, y empieza cerrado.
    if (window.matchMedia('(max-width: 900px)').matches) {
      aside.querySelector('details').removeAttribute('open');
      var cab = main.querySelector('header.doc');
      if (cab) { cab.parentNode.insertBefore(aside, cab.nextSibling); aside.classList.add('legal-indice--dentro'); }
    }
    aside.addEventListener('click', function (e) {
      if (e.target.closest('a[href^="#"]') && window.matchMedia('(max-width: 900px)').matches) {
        aside.querySelector('details').removeAttribute('open');
      }
    });

    // Marca la sección en la que estás.
    var enlaces = {};
    Array.prototype.forEach.call(aside.querySelectorAll('.legal-indice__lista a'), function (a) {
      enlaces[a.getAttribute('href').slice(1)] = a;
    });
    if (!('IntersectionObserver' in window)) return;
    var activo = null;
    var obs = new IntersectionObserver(function (entradas) {
      entradas.forEach(function (en) {
        if (en.isIntersecting) {
          if (activo) activo.removeAttribute('aria-current');
          activo = enlaces[en.target.id];
          if (activo) activo.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-90px 0px -70% 0px' });
    h2s.forEach(function (h) { obs.observe(h); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar); else montar();
})();
