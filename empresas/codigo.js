/* ═══════════════════════════════════════════════════════════════════════════
   ENTRAR CON EL CÓDIGO DEL CORREO · lo que comparten el alta y el panel

   El correo de acceso trae un código de 8 cifras (asunto «Tu código para
   entrar en NYXA»). La gente lo copia como puede: con espacios, con guiones, con
   el texto de alrededor. Aquí se limpia, y los errores de Supabase (en inglés y
   técnicos) se traducen a algo que se entienda.
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
  const LARGO = 8;     // lo que manda Supabase hoy
  const MINIMO = 6;    // por si la plantilla vuelve a 6 cifras: también vale

  const limpiar = v => String(v || '').replace(/\D/g, '').slice(0, LARGO);

  /* momento: 'enviar' (pedir el código) o 'comprobar' (verificarlo). */
  function humano(error, momento) {
    if (!error) return '';
    const m = String(error.message || error || '').toLowerCase();
    const st = Number(error.status) || 0;
    const code = String(error.code || '').toLowerCase();

    if (/failed to fetch|networkerror|load failed|network/.test(m))
      return 'No hay conexión. Revisa tu internet y vuelve a probar.';
    if (st === 429 || /rate limit|security purposes|too many|after \d+ seconds/.test(m) || /rate_limit/.test(code))
      return momento === 'comprobar'
        ? 'Demasiados intentos seguidos. Espera un minuto y vuelve a probar.'
        : 'Ya te hemos mandado un código hace poco. Espera un minuto y vuelve a pedirlo.';

    if (momento === 'comprobar') {
      if (code === 'otp_expired' || /expired|invalid|token/.test(m))
        return 'Ese código no es correcto o ya ha caducado. Revísalo o pide uno nuevo.';
      return 'No hemos podido comprobar el código. Prueba otra vez en un momento.';
    }
    if (/email/.test(m) && /invalid|valid|format/.test(m))
      return 'Ese correo no parece válido. Revísalo.';
    return 'No hemos podido mandarte el código ahora. Prueba otra vez en un minuto.';
  }

  /* UNA CASILLA POR CIFRA (ADRIAN 31-dic). Convierte el campo del código en 8 casillas:
     al escribir salta sola a la siguiente, «borrar» vuelve atrás, y al pegar (o cuando el móvil
     rellena el código del correo) reparte una cifra en cada casilla. El campo de siempre sigue
     ahí, escondido, y es el que lee el resto del código: su valor y su evento «input» no cambian. */
  function casillas(campo) {
    if (!campo || campo.dataset.casillas) return;
    campo.dataset.casillas = '1';
    const fila = document.createElement('div');
    fila.className = 'cod-cas';
    const cajas = Array.from({ length: LARGO }, (_, i) => {
      const c = document.createElement('input');
      c.type = 'text'; c.inputMode = 'numeric'; c.maxLength = LARGO; c.autocomplete = i ? 'off' : 'one-time-code';
      c.setAttribute('aria-label', 'Cifra ' + (i + 1) + ' de ' + LARGO);
      fila.appendChild(c); return c;
    });
    campo.parentNode.insertBefore(fila, campo);
    campo.classList.add('cod-oculto'); campo.tabIndex = -1; campo.setAttribute('aria-hidden', 'true');

    const proto = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
    const pinta = v => { const d = limpiar(v); cajas.forEach((c, i) => { c.value = d[i] || ''; }); };
    // Si el resto del código pone el valor a mano (por ejemplo, '' al pedir otro código), las casillas lo siguen.
    Object.defineProperty(campo, 'value', { get() { return proto.get.call(this); }, set(v) { proto.set.call(this, v); pinta(v); } });
    const sube = () => { proto.set.call(campo, cajas.map(c => c.value).join('')); campo.dispatchEvent(new Event('input', { bubbles: true })); };
    const primeraLibre = () => cajas.find(c => !c.value) || cajas[LARGO - 1];
    const reparte = (desde, texto) => {
      const d = limpiar(texto); if (!d) return;
      for (let i = 0; i < d.length && desde + i < LARGO; i++) cajas[desde + i].value = d[i];
      (cajas[Math.min(desde + d.length, LARGO - 1)]).focus(); sube();
    };
    campo.focus = () => primeraLibre().focus();
    campo.select = () => { cajas[0].focus(); };
    campo.addEventListener('focus', () => primeraLibre().focus());
    new MutationObserver(() => cajas.forEach(c => { c.disabled = campo.disabled; })).observe(campo, { attributes: true, attributeFilter: ['disabled'] });

    cajas.forEach((c, i) => {
      c.addEventListener('focus', () => c.select());
      c.addEventListener('input', () => {
        const d = limpiar(c.value);
        if (d.length > 1) { c.value = ''; return reparte(i, d); }   // el móvil rellena todo el código de golpe
        c.value = d;
        if (d && i < LARGO - 1) cajas[i + 1].focus();
        sube();
      });
      c.addEventListener('paste', e => { e.preventDefault(); reparte(i, (e.clipboardData || window.clipboardData).getData('text')); });
      c.addEventListener('keydown', e => {
        if (e.key === 'Backspace' && !c.value && i > 0) { e.preventDefault(); cajas[i - 1].value = ''; cajas[i - 1].focus(); sube(); }
        else if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); cajas[i - 1].focus(); }
        else if (e.key === 'ArrowRight' && i < LARGO - 1) { e.preventDefault(); cajas[i + 1].focus(); }
        else if (e.key === 'Enter') campo.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      });
    });
    pinta(proto.get.call(campo));
  }

  window.NYXA_CODIGO = { LARGO, MINIMO, limpiar, humano, casillas };
})();
