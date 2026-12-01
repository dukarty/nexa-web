/* ═══════════════════════════════════════════════════════════════════════════
   VALIDAR LO QUE ESCRIBE UNA EMPRESA · alta y panel (1-dic)

   Todo devuelve '' si está bien, o el mensaje que ve la empresa si no.
   Nada de esto sustituye al servidor: es para que el fallo se vea en el
   momento y con palabras normales. Lo que se pinta en pantalla va SIEMPRE
   como texto (textContent o esc()), nunca como HTML.
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
  const limpio = v => String(v == null ? '' : v)
    .replace(/[\u0000-\u001F\u007F​-‏‪-‮⁠-⁤﻿]/g, ' ')   // control e invisibles
    .replace(/\s+/g, ' ').trim();

  /* ── Correo ─────────────────────────────────────────────────────────── */
  const FORMATO = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i;
  const ERRATAS = {
    'gmail.con':'gmail.com','gmail.co':'gmail.com','gmail.cm':'gmail.com','gmail.om':'gmail.com','gmail.es':'gmail.com',
    'gmial.com':'gmail.com','gmai.com':'gmail.com','gamil.com':'gmail.com','gmaill.com':'gmail.com','gnail.com':'gmail.com','gmal.com':'gmail.com','gmail.comm':'gmail.com',
    'hotmial.com':'hotmail.com','hotmal.com':'hotmail.com','hotmai.com':'hotmail.com','hotmail.con':'hotmail.com','hotmail.co':'hotmail.com','hotmil.com':'hotmail.com','homail.com':'hotmail.com','hotmail.comm':'hotmail.com',
    'hotmial.es':'hotmail.es','hotmal.es':'hotmail.es','hotmai.es':'hotmail.es','hotmil.es':'hotmail.es',
    'outlok.com':'outlook.com','outlook.con':'outlook.com','otulook.com':'outlook.com','outloo.com':'outlook.com','outllok.com':'outlook.com','oulook.com':'outlook.com',
    'outlok.es':'outlook.es','outlook.con.es':'outlook.es',
    'yahoo.con':'yahoo.com','yaho.com':'yahoo.com','yahooo.com':'yahoo.com','yahoo.es.com':'yahoo.es',
    'icloud.con':'icloud.com','iclod.com':'icloud.com','icoud.com':'icloud.com','icluod.com':'icloud.com',
    'telefonica.ent':'telefonica.net','movistar.e':'movistar.es'
  };
  const DESECHABLES = new Set(['mailinator.com','mailinator.net','10minutemail.com','10minutemail.net','10minemail.com','yopmail.com','yopmail.fr','yopmail.net',
    'guerrillamail.com','guerrillamail.net','guerrillamail.org','guerrillamail.biz','guerrillamail.de','sharklasers.com','grr.la','guerrillamailblock.com',
    'temp-mail.org','temp-mail.io','tempmail.com','tempmail.net','tempmail.dev','tempmailo.com','tempr.email','tmpmail.org','tmpmail.net','emailtemporal.org',
    'trashmail.com','trashmail.de','trashmail.net','maildrop.cc','getnada.com','nada.email','dispostable.com','throwawaymail.com','mohmal.com',
    'fakeinbox.com','mintemail.com','emailondeck.com','mailnesia.com','discard.email','spamgourmet.com','burnermail.io','33mail.com','mailcatch.com',
    'mytemp.email','moakt.com','tempail.com','fakemail.net','spambox.us','mail.tm','inboxkitten.com','emailfake.com','crazymailing.com','luxusmail.org']);
  const dominio = e => (String(e).split('@')[1] || '').toLowerCase();

  function correo(v) {
    const e = limpio(v).toLowerCase();
    if (!e) return 'Pon el correo de tu negocio.';
    if (!FORMATO.test(e) || /\.\./.test(e)) return 'Ese correo no parece válido. Revísalo.';
    if (DESECHABLES.has(dominio(e)) || /(^|\.)(mailinator|yopmail|guerrillamail|10minutemail|temp-?mail|trashmail)\./.test(dominio(e)))
      return 'Usa el correo de tu negocio: con un correo temporal no podríamos avisarte.';
    return '';
  }
  /* «¿Querías decir …?» — devuelve el correo corregido o ''. */
  function sugerencia(v) {
    const e = limpio(v).toLowerCase(), d = dominio(e);
    if (!d) return '';
    let bueno = ERRATAS[d];
    if (!bueno) {
      const m = d.match(/^(.*)\.(con|cmo|ocm|comm|cpm|vom|xom)$/);
      if (m && m[1]) bueno = m[1] + '.com';
    }
    return bueno ? e.split('@')[0] + '@' + bueno : '';
  }

  /* ── Nombre ─────────────────────────────────────────────────────────── */
  function nombre(v, que) {
    const n = limpio(v), q = que || 'tu negocio';
    if (n.length < 2) return 'Dinos cómo se llama ' + q + '.';
    if (!/\p{L}/u.test(n)) return 'El nombre tiene que llevar letras, no solo números o símbolos.';
    if (/[<>]|https?:|www\./i.test(n)) return 'Pon solo el nombre, sin enlaces ni símbolos como < o >.';
    return '';
  }

  /* ── Teléfono español ──────────────────────────────────────────────────
     9 cifras empezando por 6, 7, 8 o 9; admite +34 / 0034 y espacios. */
  function telefonoNormal(v) {
    let d = String(v || '').replace(/[\s().\-\/]/g, '');
    if (/^\+34/.test(d)) d = d.slice(3); else if (/^0034/.test(d)) d = d.slice(4); else if (/^34\d{9}$/.test(d)) d = d.slice(2);
    return /^[6789]\d{8}$/.test(d) ? '+34 ' + d.slice(0, 3) + ' ' + d.slice(3, 6) + ' ' + d.slice(6) : '';
  }
  function telefono(v) {
    if (!limpio(v)) return 'Pon un teléfono con el que podamos llamarte.';
    return telefonoNormal(v) ? '' : 'Revisa el teléfono: 9 cifras que empiezan por 6, 7, 8 o 9 (puedes poner +34).';
  }

  /* ── CIF / NIF / NIE con dígito de control ─────────────────────────── */
  const LETRAS_DNI = 'TRWAGMYFPDXBNJZSQVHLCKE';
  function documento(v) {
    const c = String(v || '').toUpperCase().replace(/[\s.\-\/]/g, '');
    let m;
    if ((m = c.match(/^(\d{8})([A-Z])$/)))                         // NIF de persona (DNI)
      return LETRAS_DNI[+m[1] % 23] === m[2] ? { ok: true, tipo: 'NIF', valor: c } : { ok: false, tipo: 'NIF' };
    if ((m = c.match(/^([XYZ])(\d{7})([A-Z])$/)))                   // NIE
      return LETRAS_DNI[+('XYZ'.indexOf(m[1]) + m[2]) % 23] === m[3] ? { ok: true, tipo: 'NIE', valor: c } : { ok: false, tipo: 'NIE' };
    if ((m = c.match(/^([KLM])(\d{7})([A-Z])$/)))                   // NIF especiales
      return LETRAS_DNI[+m[2] % 23] === m[3] ? { ok: true, tipo: 'NIF', valor: c } : { ok: false, tipo: 'NIF' };
    if ((m = c.match(/^([ABCDEFGHJNPQRSUVW])(\d{7})([0-9A-J])$/))) { // CIF de sociedad
      const n = m[2];
      let par = 0, impar = 0;
      for (let i = 0; i < 7; i++) {
        const x = +n[i];
        if (i % 2 === 0) { const y = x * 2; impar += Math.floor(y / 10) + (y % 10); } else par += x;
      }
      const dig = (10 - ((par + impar) % 10)) % 10, letra = 'JABCDEFGHI'[dig];
      const ctl = m[3], soloLetra = 'NPQRSW'.includes(m[1]), soloNum = 'ABEH'.includes(m[1]);
      const ok = soloLetra ? ctl === letra : soloNum ? ctl === String(dig) : (ctl === letra || ctl === String(dig));
      return ok ? { ok: true, tipo: 'CIF', valor: c } : { ok: false, tipo: 'CIF' };
    }
    return { ok: false, tipo: '' };
  }
  function cif(v) {
    if (!limpio(v)) return 'Pon el CIF, NIF o NIE del negocio.';
    const r = documento(v);
    if (r.ok) return '';
    if (r.tipo) return 'Ese ' + r.tipo + ' no cuadra: la letra o la última cifra no coinciden. Revísalo.';
    return 'Revisa el CIF, NIF o NIE: por ejemplo B12345674, 12345678Z o X1234567L.';
  }

  /* ── Enlace público ────────────────────────────────────────────────────
     https, un sitio de verdad (no acortadores) y, en redes, con el perfil. */
  const ACORTADORES = /^(bit\.ly|tinyurl\.com|t\.co|ow\.ly|is\.gd|buff\.ly|cutt\.ly|rebrand\.ly|shorturl\.at|tiny\.cc|rb\.gy|s\.id|t\.ly|v\.gd|shorte\.st|adf\.ly|bl\.ink|lnkd\.in)$/;
  const REDES = /(^|\.)(instagram\.com|facebook\.com|fb\.com|tiktok\.com)$/;
  function enlaceNormal(v) {
    let u = limpio(v).replace(/\s/g, '');
    if (!u) return '';
    if (/^http:\/\//i.test(u)) u = 'https://' + u.slice(7);
    if (!/^https:\/\//i.test(u)) u = 'https://' + u.replace(/^\/+/, '');
    return u;
  }
  function enlace(v) {
    const u = enlaceNormal(v);
    if (!u) return 'Pon un enlace donde se vea tu negocio: tu ficha de Google Maps, tu Instagram, Facebook, TikTok o tu web.';
    let x;
    try { x = new URL(u); } catch (e) { return 'Ese enlace no se abre. Cópialo entero desde el navegador.'; }
    const h = x.hostname.toLowerCase().replace(/^www\./, '');
    if (!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h) || x.username || x.password) return 'Ese enlace no se abre. Cópialo entero desde el navegador.';
    const esMaps = /(^|\.)google\.[a-z.]+$/.test(h) && /^\/maps|^\/search/.test(x.pathname) || h === 'maps.app.goo.gl' || (h === 'goo.gl' && /^\/maps/.test(x.pathname)) || h === 'g.page' || /^business\.google\./.test(h);
    if (!esMaps && (ACORTADORES.test(h) || h === 'goo.gl')) return 'Pon el enlace completo, no uno acortado (bit.ly y similares no nos dejan comprobarlo).';
    if (REDES.test(h) && x.pathname.replace(/\/+$/, '').length < 2) return 'Pon el enlace a TU perfil, no a la portada de la red social.';
    return '';
  }

  window.NYXA_VALIDAR = { limpio, correo, sugerencia, nombre, telefono, telefonoNormal, documento, cif, enlace, enlaceNormal };
})();
