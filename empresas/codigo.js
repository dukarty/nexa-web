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

  window.NYXA_CODIGO = { LARGO, MINIMO, limpiar, humano };
})();
