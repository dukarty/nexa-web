/* ═══════════════════════════════════════════════════════════════════════════
   PANEL DE EMPRESAS · conexión con NYXA

   Hasta ahora el panel era una maqueta: todo vivía en localStorage. Esto le
   añade lo primero de verdad:

     1. Entrar con la cuenta de empresa (enlace por correo, sin contraseñas).
     2. Traer del servidor el negocio, su plan y las cifras del mes, llamando
        a panel_datos(), que ya existe en producción desde el 30-sep.

   Lo que el plan NO ha pagado no viaja: panel_datos() es SECURITY DEFINER y
   omite del JSON las secciones que no tocan. El bloqueo vive en el servidor.

   Si no hay sesión, o si algo falla, el panel sigue funcionando en modo
   ejemplo exactamente como antes. Nada de esto rompe la demo.
   ═══════════════════════════════════════════════════════════════════════════ */
(() => {
  const CFG = window.NEXA || {};
  const LISTO = !!(CFG.SUPABASE_URL && CFG.SUPABASE_ANON_KEY && window.supabase);
  const API = {
    sesion: null, negocio: null, error: null,
    get conectado() { return !!this.negocio; }
  };
  window.NYXA_API = API;

  if (!LISTO) { API.error = 'sin-config'; avisar(); return; }

  const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
  });
  API.sb = sb;

  /* Alta de empresas nuevas cerrada (config.js). Si falta el dato, también cerrada. */
  const ALTA_ABIERTA = CFG.ALTA_EMPRESAS_ABIERTA === true;
  const ALTA_CERRADA = 'Próximamente abriremos la incorporación de nuevas empresas.';

  /* ── Traer los datos reales ──────────────────────────────────────────── */
  async function traer() {
    const { data, error } = await sb.rpc('panel_datos');
    if (error) { API.error = error.message; return null; }
    if (!data || data.sin_negocio) { API.error = 'sin-negocio'; return null; }
    API.error = null;
    return data;
  }

  /* ── Volcar lo real sobre el estado del panel ────────────────────────── */
  /* El panel declara S, save y show con const/let en su propio script, asi que
     no viven en window: se leen por nombre, que si es alcanzable desde aqui. */
  const elEstado = () => { try { return S; } catch (e) { return null; } };
  const guardar  = () => { try { save(); } catch (e) {} };
  /* Esto se tragaba los errores en silencio: `show()` reventaba por una
     categoría desconocida y el panel se quedaba con la demo sin que nadie
     se enterara. Ahora al menos queda dicho en la consola. */
  const pintar   = () => { try { show(); } catch (e) { console.error('[NYXA] no se pudo repintar el panel:', e); } };

  /* El servidor guarda la categoría como texto libre ("Discoteca / Ocio
     nocturno"), y el panel la usa como clave de su tabla de comisiones. Si no
     se traduce, no encuentra nada. Mismo criterio que en la base: lo que no se
     reconoce se queda sin tocar y la comisión cae al 15 %. */
  const SLUGS = ['viajes','turismo','catas','talleres','clases','cenas','ocio','deporte','otra'];
  const PISTAS = [
    [/viaj|escapad|finde/, 'viajes'], [/turismo|aventura|ruta|senderis/, 'turismo'],
    [/cata|bodega|vino|cervez/, 'catas'], [/taller|curso|manualidad/, 'talleres'],
    [/clase|escuela|baile|academ/, 'clases'], [/cena|restaurant|gastro|comida/, 'cenas'],
    [/discotec|ocio|noct|fiesta|concierto|event/, 'ocio'], [/deporte|padel|pádel|running|gimnas|yoga/, 'deporte']
  ];
  function aCodigo(txt) {
    const v = String(txt || '').trim();
    if (!v) return '';
    if (SLUGS.includes(v)) return v;
    const n = v.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    for (const [re, slug] of PISTAS) if (re.test(n)) return slug;
    return '';
  }

  function volcar(d) {
    const S = elEstado();
    if (!S || !S.biz || !d) return;
    const n = d.negocio || {}, p = d.plan || {}, m = d.mes || {};
    if (n.nombre)   S.biz.n = n.nombre;
    if (n.ciudad)   S.biz.c = n.ciudad;
    if (n.logo_url) S.biz.logo = n.logo_url;
    if (n.categoria) { const cod = aCodigo(n.categoria); if (cod) S.biz.s = cod; }
    if (p.tier && p.tier !== 'alta') S.biz.tier = p.tier;
    // 'dentro' | 'premium' | 'ultra' son los mismos slugs que usa el panel.
    if (['dentro','premium','ultra'].includes(p.tier)) S.plan = p.tier;
    S.real = { nivel: p.nivel ?? null, incluido: p.incluido ?? null,
               precio: p.precio ?? null, mes: m, cuando: Date.now() };
    API.negocio = n;
    /* El correo de contacto no viene en panel_datos: se lee aparte (mi_negocio), sin frenar nada. */
    if (API.cargarCorreoContacto) API.cargarCorreoContacto().then((v) => { if (v !== null && S.biz) { S.biz.ce = v; guardar(); } });

    /* Un negocio de verdad no puede estar viendo los planes y las reservas
       de la demo. Si venía del panel de ejemplo, eso se va: lo suyo todavía
       no existe, y un panel vacío es la verdad. */
    if (S.demo) {
      S.demo = false;
      S.plans = []; S.book = []; S.reviews = []; S.promos = []; S.qs = [];
      S.notif = []; S.feat = {}; S.last = {};
      S.stage = 'db';
    }
    guardar();

    /* Y ahora la verdad: los planes que existen de verdad en NYXA mandan
       sobre la copia local. Los borradores que todavía no ha publicado SÍ se
       respetan — sólo viven aquí y perderlos sería tirarle el trabajo. */
    /* El estado de la verificación lo sabe el servidor, no el navegador:
       `verified` en el propio negocio, y si no, el estado de su solicitud. */
    S.verif = n.verified ? 'verificado' : '';
    API.estadoVerificacion().then(e => {
      const S3 = elEstado(); if (!S3) return;
      if (!n.verified && e) S3.verif = e;
      guardar(); pintar();
    });

    if (n.id) {
      API.misPlanes(n.id).then(async reales => {
        const cifras = await API.plazas();
        if (cifras) reales.forEach(p => {
          const c = cifras[p.remoto];
          p.apuntadas = c ? c.apuntadas : 0;
          p.dentro    = c ? c.dentro : 0;
          p.dijeronNo = c ? c.dijeron_no : 0;
        });
        const delServidor = await API.borradores();
        const S2 = elEstado(); if (!S2) return;
        const locales = (S2.plans || []).filter(x => x.status === 'borrador' && !x.remoto);
        S2.plans = reales.concat(API.juntarBorradores(locales, delServidor));
        guardar(); pintar();
        /* Una entrada abierta con la cámara del móvil (QR de la app) se valida ahora, con los planes ya cargados. */
        try { if (window.ciDesdeEnlace) await window.ciDesdeEnlace(); } catch (e) {}
        if (await API.puedeElegir()) { await API.solicitudes(); pintar(); }

        /* Borradores que solo existen en este navegador (de antes de hoy, o
           guardados sin conexión): si el negocio aún no está verificado, se
           suben, para que pasen a revisión al verificarlo. */
        if (delServidor && !n.verified) {
          for (const x of S2.plans.filter(p => p.status === 'borrador' && !p.bs && !p.remoto)) {
            const r = await API.guardarBorrador(x, S2.biz && S2.biz.c);
            if (r.ok && r.id) { x.bs = r.id; x.bEst = 'pendiente'; x.bMotivo = ''; guardar(); pintar(); }
          }
        }
      });
    }
  }

  /* ── La banda de arriba dice la verdad ───────────────────────────────── */
  function avisar() {
    const banda = document.querySelector('.demo');
    if (!banda) return;
    /* Hay una sesión de OTRA cuenta (el alta se hizo con otro correo en este
       navegador): que lo sepa antes de tocar nada. */
    if (API.sesion && API.altaAjena) {
      const correo = (API.sesion.user && API.sesion.user.email) || 'otra cuenta';
      banda.innerHTML = '<b>Has entrado como ' + esc(correo) + '.</b> ¿Es tu negocio? '
        + 'Te diste de alta con ' + esc(API.altaAjena) + '.'
        + '<button id="otraEmp" class="cta">Salir y usar otro correo</button>'
        + '<button id="sigoEmp">Sí, es el mío</button>';
      banda.style.background = '#861830';
      const o = document.getElementById('otraEmp');
      if (o) o.onclick = async () => { try { await sb.auth.signOut({ scope: 'local' }); } catch (e) {} location.href = location.pathname + '?entrar=1'; };
      const g = document.getElementById('sigoEmp');
      if (g) g.onclick = () => { try { localStorage.removeItem('nyxa_alta_v1'); } catch (e) {} API.altaAjena = ''; avisar(); };
      return;
    }
    if (API.conectado) {
      banda.innerHTML = '<b>' + esc(API.negocio.nombre || 'Tu negocio') + '</b>'
        + ' · datos reales de NYXA.'
        + ' <button id="salirEmp">Salir</button>';
      banda.style.background = '#6E1428';
      const b = document.getElementById('salirEmp');
      if (b) b.onclick = salirYLimpiar;
      return;
    }
    /* Has entrado, pero esta cuenta todavía no tiene negocio. Antes se
       calculaba este mensaje y NO se usaba: la banda decía «datos de
       ejemplo» y el panel enseñaba un negocio inventado. Para quien acaba
       de pedir su panel, eso no se entiende. */
    if (API.sesion && API.error === 'sin-negocio') {
      const correo = (API.sesion.user && API.sesion.user.email) || 'tu cuenta';
      banda.innerHTML = '<b>Has entrado como ' + esc(correo) + '.</b>'
        + (ALTA_ABIERTA ? ' Todavía no tienes tu negocio en NYXA.<button id="altaEmp" class="cta">Crear mi ficha</button>'
                        : ' Esta cuenta no tiene negocio en NYXA. ' + ALTA_CERRADA)
        + '<button id="salirEmp">Salir</button>';
      banda.style.background = '#861830';
      const a = document.getElementById('altaEmp');
      if (a) a.onclick = () => { try { abrirGuia(0); } catch (e) {} };
      const s = document.getElementById('salirEmp');
      if (s) s.onclick = salirYLimpiar;
      return;
    }

    banda.innerHTML = '<b>Vista previa</b> · datos de ejemplo'
      + '<a class="cta" href="/empresas/alta/">' + (ALTA_ABIERTA ? 'Quiero mi panel' : 'Próximamente') + '</a>'
      + (API.error === 'sin-config' ? '' : '<button id="entrarEmp">Ya tengo cuenta</button>')
      + '<button id="reset">Reiniciar</button>';
    const e = document.getElementById('entrarEmp');
    if (e) e.onclick = entrar;
    const r = document.getElementById('reset');
    if (r) r.onclick = () => { try { localStorage.removeItem('nyxa_panel_v2'); } catch (x) {} location.reload(); };
  }

  API.repintarBanda = () => avisar();
  const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

  /* ── Entrar: enlace por correo, sin contraseñas ──────────────────────── */
  /* ── Entrar · una ventana de verdad, con el mismo molde que el panel ───
     Antes esto era un prompt() del navegador y, después, un recuadro metido
     a presión en la banda de arriba. Ni una cosa ni la otra se parecen al
     resto del panel.

     El correo de Supabase puede traer un ENLACE, un CÓDIGO de 6 cifras o los
     dos, según la plantilla que haya puesta en Supabase — y eso se cambia sin
     tocar este repo. Así que la ventana acepta las dos vías y lo dice. */
  const abrirDrw  = h => { try { openDrw(h); return true; } catch (e) { return false; } };
  const cerrarDrw = () => { try { closeDrw(); } catch (e) {} };

  /* Ayudas compartidas con el alta (/empresas/codigo.js). Si no cargara, se
     sigue funcionando con lo mínimo. */
  const COD = window.NYXA_CODIGO || {
    LARGO: 8, MINIMO: 6,
    limpiar: v => String(v || '').replace(/\D/g, '').slice(0, 8),
    humano: (e) => (e && e.message) || 'No ha funcionado. Prueba otra vez.'
  };

  function pasoCorreo(valor, aviso) {
    const ok = abrirDrw(
      '<h2>Entrar en tu panel</h2>'
      + '<p class="sub">Te mandamos un código a tu correo. Sin contraseñas.</p>'
      + '<div class="form"><div class="f full">'
      +   '<label for="emEnt">Tu correo de empresa</label>'
      +   '<input id="emEnt" type="email" autocomplete="email" placeholder="hola@tunegocio.com" value="' + esc(valor || '') + '">'
      + '</div></div>'
      + (aviso ? '<p class="err" role="alert">' + esc(aviso) + '</p>' : '')
      + '<div class="act"><button class="btn" id="pedirAcc">Mandarme el código</button></div>'
    );
    if (!ok) return;
    const campo = document.getElementById('emEnt');
    const boton = document.getElementById('pedirAcc');
    const pedir = async () => {
      const email = (campo.value || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) { campo.focus(); return pasoCorreo(email, 'Ese correo no parece válido. Revísalo.'); }
      boton.disabled = true; boton.textContent = 'Enviando…';
      let error = null;
      try {
        ({ error } = await sb.auth.signInWithOtp({
          email, options: { shouldCreateUser: ALTA_ABIERTA, emailRedirectTo: location.origin + '/empresas/panel/' }
        }));
      } catch (e) { error = e; }
      if (error && !ALTA_ABIERTA && /signups? not allowed|otp_disabled/i.test(String(error.message || '') + ' ' + String(error.code || '')))
        return pasoCorreo(email, 'Ese correo no tiene cuenta en NYXA. ' + ALTA_CERRADA);
      if (error) return pasoCorreo(email, COD.humano(error, 'enviar'));
      pasoCodigo(email);
    };
    boton.onclick = pedir;
    campo.onkeydown = ev => { if (ev.key === 'Enter') pedir(); };
  }

  function pasoCodigo(email, aviso) {
    const ok = abrirDrw(
      '<h2>Mira tu correo</h2>'
      + '<p class="sub">Te hemos mandado un código a <b>' + esc(email) + '</b>.</p>'
      + '<div class="form"><div class="f full">'
      +   '<label for="codEnt">Pega aquí el código</label>'
      +   '<input id="codEnt" inputmode="numeric" autocomplete="one-time-code" maxlength="24" placeholder="12345678">'
      +   '<small>8 cifras. El asunto es «Tu código para entrar en NYXA». Si no lo ves, mira en spam.</small>'
      + '</div></div>'
      + (aviso ? '<p class="err" role="alert">' + esc(aviso) + '</p>' : '')
      + '<div class="act">'
      +   '<button class="btn" id="okCod">Entrar</button>'
      +   '<button class="btn g" id="otroCorreo">¿Correo equivocado? Cámbialo</button>'
      + '</div>'
    );
    if (!ok) return;
    const campo = document.getElementById('codEnt');
    const boton = document.getElementById('okCod');
    const otro  = document.getElementById('otroCorreo');
    let yendo = false;
    const ir = async () => {
      if (yendo) return;
      const token = COD.limpiar(campo.value);
      if (token.length < COD.MINIMO) { campo.focus(); return; }
      yendo = true; boton.disabled = true; boton.textContent = 'Comprobando…';
      let error = null;
      try { ({ error } = await sb.auth.verifyOtp({ email, token, type: 'email' })); }
      catch (e) { error = e; }
      if (error) return pasoCodigo(email, COD.humano(error, 'comprobar'));
      cerrarDrw();
      location.reload();   // con la sesión puesta, el panel arranca de cero
    };
    campo.oninput = () => {
      const d = COD.limpiar(campo.value);
      if (/\D/.test(campo.value)) campo.value = d;   // pegado con espacios o con texto
      if (d.length === COD.LARGO) ir();
    };
    boton.onclick = ir;
    otro.onclick  = () => pasoCorreo(email);
    campo.onkeydown = ev => { if (ev.key === 'Enter') ir(); };
  }

  function entrar(correo) { pasoCorreo(typeof correo === 'string' ? correo : ''); }
  API.entrar = entrar;

  /* ── Dar de alta el negocio de verdad ────────────────────────────────
     Una cuenta autenticada puede crear SU negocio: la política de alta exige
     owner_user_id = la cuenta de la sesión (antes era por correo; la columna
     owner_email ya NO existe en producción y el alta fallaba con «column does
     not exist»). El tramo nace en 'alta' (gratis) por defecto, y el plan, el
     "verificado" y el tramo los congela el servidor.
     Devuelve {ok:true} o {ok:false, motivo:'...'} — nunca lanza. */

  /* La ciudad se guarda como clave en minúsculas y sin tildes ('valencia'), igual que el resto de NYXA:
     con «Valencia» tal cual, el negocio no salía al filtrar por ciudad. Sin ciudad, la base pone 'valencia'. */
  const ciudadId = (c) => {
    const t = String(c || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    return t || 'valencia';
  };

  API.altaNegocio = async function () {
    const S = elEstado();
    if (!S || !S.biz) return { ok:false, motivo:'El panel no está listo.' };
    const { data:{ session } } = await sb.auth.getSession();
    if (!session) return { ok:false, motivo:'Entra con tu cuenta de empresa antes de darte de alta.' };

    const email = (session.user && session.user.email || '').toLowerCase();
    if (!email) return { ok:false, motivo:'Esa sesión no tiene correo.' };

    const nombre = (S.biz.n || '').trim();
    if (!nombre) return { ok:false, motivo:'Falta el nombre del negocio.' };
    /* «Qué hacéis» (alta y guía) va a businesses.about, como «Perfil en NYXA». Limpio con limpiarPerfil. */
    const sobreNosotros = () => { try { const l = API.limpiarPerfil ? API.limpiarPerfil(S.biz) : null; const ab = l && l.ok ? l.about : String(S.biz.d || '').trim().slice(0, 300); return ab ? { about: ab } : {}; } catch (e) { return {}; } };

    // Si ya existe, no se duplica: se actualiza la ficha.
    const d = await traer();
    if (d && d.negocio && d.negocio.id) {
      const { error } = await sb.from('businesses')
        .update(Object.assign({ name: nombre, city_id: ciudadId(S.biz.c), category: S.biz.s || null }, sobreNosotros()))
        .eq('id', d.negocio.id);
      if (error) return { ok:false, motivo: error.message };
      volcar(await traer()); avisar();
      return { ok:true, actualizado:true };
    }

    if (API.error !== 'sin-negocio') return { ok:false, motivo:'No hemos podido comprobar tu cuenta. Prueba otra vez.' };
    if (!ALTA_ABIERTA) return { ok:false, cerrada:true, motivo: ALTA_CERRADA };

    const { error } = await sb.from('businesses').insert({
      owner_user_id: session.user.id,   // lo exige la política de alta (= auth.uid())
      name: nombre,
      city_id: ciudadId(S.biz.c),
      category: S.biz.s || null,
      plan: 'verificada',   // lo exige la política de alta
      verified: false       // lo exige la política de alta
    });
    if (error) return { ok:false, motivo: error.message };
    /* «Qué hacéis», aparte: si fallase, la ficha queda creada igual y se completa en «Perfil en NYXA». */
    const ab = sobreNosotros();
    if (ab.about) {
      try { await sb.from('businesses').update(ab).eq('owner_user_id', session.user.id); } catch (e) {}
    }

    /* Las condiciones que aceptó en el alta (versión y fecha), en la ficha. Aparte del alta
       para que, si esto fallase, la ficha quede creada igual: se avisa en consola y ya. */
    const alta = leerAlta();
    if (alta && alta.cond && alta.cond.v) {
      try {
        const n0 = await traer();
        const id = n0 && n0.negocio && n0.negocio.id;
        if (id) {
          const { error: e2 } = await sb.rpc('aceptar_condiciones_v3');
          if (e2) console.warn('[NYXA] no se guardó la aceptación de condiciones:', e2.message);
        }
      } catch (e) { console.warn('[NYXA] no se guardó la aceptación de condiciones'); }
    }

    const nuevo = await traer();
    if (nuevo) { volcar(nuevo); avisar(); }
    return { ok:true, creado:true };
  };


  /* ── «Perfil en NYXA»: lo que se ve en la página del negocio en la app ───
     Antes el botón «Guardar perfil» sólo guardaba en este navegador y decía
     «Perfil guardado»: la página del negocio en la app salía vacía. Ahora se
     guarda en `businesses` (about, instagram, website + nombre, sector y
     ciudad). Las reglas son las de la base: «sobre nosotros» hasta 600,
     Instagram sólo el usuario, web con https://. Aquí se limpian antes para
     dar un motivo claro en vez del error de la base. */
  API.limpiarPerfil = function (b) {
    const about = String(b.d || '').trim();
    let ig = String(b.ig || '').trim().replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
    let web = String(b.web || '').trim();
    if (web && !/^https?:\/\//i.test(web)) web = 'https://' + web;
    web = web.replace(/^http:\/\//i, 'https://');
    if (about.length > 600) return { ok: false, motivo: '«Sobre vosotros» puede tener como mucho 600 caracteres.' };
    if (ig && !/^[A-Za-z0-9._]{1,30}$/.test(ig)) return { ok: false, motivo: 'Revisa el Instagram: sólo el usuario, sin espacios (por ejemplo, tunegocio).' };
    if (web && !/^https:\/\/[^\s]{3,200}$/i.test(web)) return { ok: false, motivo: 'Revisa la web: por ejemplo, https://tunegocio.com' };
    return { ok: true, about: about || null, instagram: ig || null, website: web || null };
  };

  API.guardarPerfil = async function () {
    const S = elEstado();
    if (!S || !S.biz) return { ok: false, motivo: 'El panel no está listo.' };
    if (!API.conectado || !API.negocio || !API.negocio.id) return { ok: false, motivo: 'Entra con tu cuenta de empresa para guardar el perfil.' };
    const l = API.limpiarPerfil(S.biz);
    if (!l.ok) return l;
    const nombre = String(S.biz.n || '').trim();
    if (!nombre) return { ok: false, motivo: 'Falta el nombre del negocio.' };
    const cambios = { name: nombre, category: S.biz.s || null, city_id: ciudadId(S.biz.c),
                      about: l.about, instagram: l.instagram, website: l.website };
    try {
      const { data, error } = await sb.from('businesses').update(cambios).eq('id', API.negocio.id).select('id');
      if (error) return { ok: false, motivo: 'No se ha podido guardar: ' + (error.message || 'inténtalo otra vez.') };
      if (!data || !data.length) return { ok: false, motivo: 'No se ha podido guardar. Sal del panel, vuelve a entrar y prueba otra vez.' };
      S.biz.ig = l.instagram || ''; S.biz.web = l.website || ''; S.biz.d = l.about || '';
      guardar();
      return { ok: true };
    } catch (e) { return { ok: false, motivo: 'No se ha podido guardar. Revisa tu conexión.' }; }
  };

  /* Lo que ya hay guardado, para que el formulario no salga vacío. Se lee de la
     cara pública (businesses_publicos), que es justo lo que ve la gente. */
  API.cargarPerfil = async function () {
    const S = elEstado();
    if (!S || !S.biz || !API.conectado || !API.negocio || !API.negocio.id) return { ok: false };
    try {
      const { data, error } = await sb.from('businesses_publicos').select('about, instagram, website, logo_url').eq('id', API.negocio.id).maybeSingle();
      if (error || !data) return { ok: false };
      if (data.about) S.biz.d = data.about;
      if (data.instagram) S.biz.ig = data.instagram;
      if (data.website) S.biz.web = data.website;
      if (data.logo_url && !S.biz.logo) S.biz.logo = data.logo_url;
      guardar();
      return { ok: true };
    } catch (e) { return { ok: false }; }
  };


  /* ── La foto de la ficha ────────────────────────────────────────────────
     `businesses.logo_url` existe desde el 23-jul y la política de UPDATE deja
     al dueño tocar su fila (el trigger sólo congela plan/verified/tramo). Si
     falla, la foto se queda en el panel y no se rompe nada. */
  API.guardarLogo = async function (url) {
    if (!API.conectado || !API.negocio || !API.negocio.id) return { ok: false };
    const limpia = API.portadaValida(url);
    if (!limpia) return { ok: false };
    try {
      const { error } = await sb.from('businesses').update({ logo_url: limpia }).eq('id', API.negocio.id);
      if (error) { console.warn('[NYXA] no se pudo guardar la foto de la ficha:', error.message); return { ok: false }; }
      return { ok: true };
    } catch (e) { return { ok: false }; }
  };

  /* ── Las categorías de verdad ────────────────────────────────────────────
     El servidor exige que el plan traiga una categoría que exista en
     `public.categories`; no vale el sector del negocio. Se piden una vez y se
     guardan en memoria. */
  let _cats = null;
  API.categorias = async function () {
    if (_cats) return _cats;
    const { data, error } = await sb.from('categories')
      .select('id,label').eq('activa', true).order('label', { ascending: true });
    _cats = error ? [] : (data || []);
    return _cats;
  };


  /* ── Subir la foto del plan ──────────────────────────────────────────────
     `plans.cover_url` sólo acepta URLs de NUESTRO Storage (constraint
     `plans_cover_url_solo_storage`), así que una foto del negocio no es un
     extra: es la única manera de que la portada llegue a la app. Las imágenes
     del propio sitio (/i/…) nunca pasarán esa comprobación.

     El bucket `nexa` deja subir a cualquiera con sesión, con cuota de 120 por
     hora y 600 por día. Aquí se limita a 8 MB y a imágenes, para fallar en el
     navegador con un mensaje claro en vez de que lo rechace el servidor.

     Devuelve {ok:true, url} o {ok:false, motivo} — nunca lanza. */
  const TOPE_FOTO = 8 * 1024 * 1024;
  API.subirFoto = async function (file) {
    if (!file) return { ok: false, motivo: 'No hay ninguna foto.' };
    if (!/^image\//.test(file.type)) return { ok: false, motivo: 'Eso no es una imagen.' };
    if (file.size > TOPE_FOTO) return { ok: false, motivo: 'La foto pesa más de 8 MB. Haz una más ligera.' };

    const { data: { session } } = await sb.auth.getSession();
    if (!session) return { ok: false, motivo: 'Entra con tu cuenta para subir fotos.' };

    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) || 'jpg';
    const ruta = 'negocios/' + session.user.id + '/' + Date.now() + '-' +
                 Math.random().toString(36).slice(2, 8) + '.' + ext;

    const { error } = await sb.storage.from('nexa')
      .upload(ruta, file, { cacheControl: '3600', upsert: false, contentType: file.type });
    if (error) {
      const m = String(error.message || '');
      if (/mime|type|format/i.test(m)) return { ok: false, motivo: 'Ese formato de foto no vale. Usa JPG o PNG.' };
      if (/size|large|exceed/i.test(m)) return { ok: false, motivo: 'La foto pesa demasiado. Haz una más ligera.' };
      if (/fetch|network/i.test(m)) return { ok: false, motivo: 'No hay conexión. Prueba otra vez en un momento.' };
      return { ok: false, motivo: 'No se ha podido subir la foto. Prueba con otra o escríbenos a hola@holanyxa.com.' };
    }

    const { data } = sb.storage.from('nexa').getPublicUrl(ruta);
    if (!data || !data.publicUrl) return { ok: false, motivo: 'Se subió, pero no se pudo obtener la dirección.' };
    return { ok: true, url: data.publicUrl };
  };

  /* Una portada sólo vale si vive en nuestro Storage. Lo demás va a null, que
     es mejor que hacer fallar la creación entera del plan. */
  API.portadaValida = function (url) {
    return typeof url === 'string' && url.indexOf('/storage/v1/object/public/nexa/') > -1 ? url : null;
  };

  /* La portada que de verdad llega a la app. Si la empresa eligió una foto de
     la galería de NYXA (/i/…), antes se mandaba null y el plan salía en la app
     con OTRA foto (la automática de su categoría) sin que ella lo supiera. Ahora
     esa foto se sube a nuestro Storage como si la hubiese subido ella, y se
     apunta en `plan.img` para no volver a subirla en la siguiente edición.
     Si la subida falla, null: el plan se publica igual con la automática. */
  API.portadaParaPlan = async function (plan) {
    const img = plan && plan.img;
    const ya = API.portadaValida(img);
    if (ya) return ya;
    if (typeof img !== 'string' || !/^\/i\/[a-z0-9_-]+\.(webp|jpe?g|png)$/i.test(img)) return null;
    try {
      const res = await fetch(img, { cache: 'force-cache' });
      if (!res.ok) return null;
      const blob = await res.blob();
      const nombre = img.split('/').pop();
      const file = new File([blob], nombre, { type: blob.type || 'image/webp' });
      const r = await API.subirFoto(file);
      if (!r.ok) return null;
      plan.img = r.url;
      return r.url;
    } catch (e) { return null; }
  };



  /* ── Verificación del negocio ────────────────────────────────────────────
     Sin `verified` NADIE publica: `crear_plan_negocio()` lo comprueba antes
     que nada. Y hasta hoy el panel no tenía ningún sitio donde pedirla, así
     que un negocio se daba de alta y se quedaba parado para siempre sin
     saber por qué. NEXA STUDIOS estuvo cinco semanas así.

     Las dos funciones ya existen en producción desde el 2-oct y están
     concedidas a `authenticated`: sólo había que llamarlas.

     APROBAR no se hace desde aquí, y es a propósito: está concedido sólo a
     `service_role`. Es la única puerta que impide que cualquiera publique
     como negocio falso ante toda la app. Eso lo mira una persona. */
  API.estadoVerificacion = async function () {
    const { data, error } = await sb.rpc('estado_verificacion_negocio');
    if (error) return null;
    return data;   // 'sin_solicitud' | 'pendiente' | 'aprobada' | 'rechazada' | 'verificado'
  };

  API.pedirVerificacion = async function (nombreFiscal, cif, enlace) {
    const { data, error } = await sb.rpc('solicitar_verificacion_negocio', {
      p_nombre_fiscal: nombreFiscal,
      p_cif:           cif,
      p_enlace:        enlace
    });
    if (error) return { ok: false, motivo: error.message };
    return { ok: true, resultado: data };
  };

  /* La razón social y el CIF que la empresa ya dio al pedir la verificación,
     para no pedírselos otra vez en Facturación (lista de empresas 3-dic).
     Se lee SU solicitud (la regla de la tabla solo deja ver la propia). Si no
     hay o no se puede leer, null: Facturación se queda como siempre. */
  API.datosVerificacion = async function () {
    if (!API.conectado || !API.negocio || !API.negocio.id) return null;
    try {
      const { data, error } = await sb.from('business_verification_requests')
        .select('nombre_fiscal,cif').eq('business_id', API.negocio.id).limit(1).maybeSingle();
      if (error || !data) return null;
      return { nombre_fiscal: data.nombre_fiscal || '', cif: data.cif || '' };
    } catch (e) { return null; }
  };

  /* ── Traer los planes que de verdad existen ──────────────────────────────
     Hasta ahora la lista de planes del panel vivía sólo en el navegador. Un
     negocio que publicaba desde el portátil y luego entraba desde el móvil no
     veía nada: su plan estaba en NYXA, pero el panel no lo sabía.

     El estado del plan se DERIVA de lo que hay en la base, que es poco:
     `plans` no tiene columna `status`, sólo `cancelled_at`. Así que un plan
     que viene del servidor sólo puede ser «activo» o «pasado» — borrador y
     pausado son conceptos que ahora mismo existen únicamente en esta maqueta.
     Mientras eso no se decida en el modelo de datos, aquí no se inventa. */
  API.misPlanes = async function (businessId) {
    if (!businessId) return [];
    /* tamano_grupo (grupos de N, 20270402100000): si el servidor aún no tiene la
       columna, se vuelve a pedir sin ella y el panel sigue como antes. */
    const COLS = 'id,title,starts_at,capacity,price_cents,place,cover_url,description,category_id,cancelled_at,tipo_comision,access';
    /* Lo de la entrada (NEXA-APP 20270501100000): correo, cancelación y «Siguiente paso». Sin esas columnas, como antes. */
    const ENTRADA = ',contact_email_mode,contact_email,cancel_policy,cancel_hours_before,package_trip,next_step_text,next_step_kind,next_step_value';
    const pedir = (cols) => sb.from('plans').select(cols).eq('business_id', businessId).order('starts_at', { ascending: false });
    let { data, error } = await pedir(COLS + ',tamano_grupo' + ENTRADA);
    if (error) ({ data, error } = await pedir(COLS + ',tamano_grupo'));
    if (error) ({ data, error } = await pedir(COLS));
    if (error || !data) return [];
    const revs = await API.planReviews();

    const ahora = Date.now();
    return data.map(r => {
      const cuando = r.starts_at ? new Date(r.starts_at) : null;
      const pasado = !!r.cancelled_at || (cuando && cuando.getTime() < ahora);
      return {
        id:      r.id,
        remoto:  r.id,
        t:       r.title || '',
        d:       cuando ? cuando.getFullYear() + '-' + String(cuando.getMonth() + 1).padStart(2, '0') + '-' + String(cuando.getDate()).padStart(2, '0') : '',
        h:       cuando ? cuando.toTimeString().slice(0, 5) : '10:00',
        l:       r.place || '',
        p:       r.capacity || 1,
        pr:      r.price_cents ? r.price_cents / 100 : 0,
        img:     r.cover_url || '',
        desc:    r.description || '',
        cat:     r.category_id || '',
        tc:      r.tipo_comision || '',
        ac:      r.access || 'Abierto a todos',
        tg:      r.tamano_grupo ? String(r.tamano_grupo) : '',
        ...entradaDesdeFila(r),
        rv:      revs[r.id] || null,
        c:       'f',
        status:  pasado ? 'pasado' : 'activo',
        cancelado: !!r.cancelled_at,
        views:   0,
        created: (r.starts_at || '').slice(0, 10)
      };
    });
  };

  /* ── Cambios que esperan a NYXA (NEXA-APP 20270509100000, ADRIAN 27-dic) ──
     Lo que se cambia de un plan publicado (título, texto, foto, sitio, precio,
     actividad y «Siguiente paso») lo revisa una persona; mientras, sale como
     estaba. Por plan: { est: 'en_revision' | 'rechazado' | 'retirado', motivo,
     cambios } con los nombres de campo del panel. {} si no hay o el servidor
     aún no lo tiene. */
  const CAMPO = { title: 't', description: 'desc', cover_url: 'img', place: 'l', category_id: 'cat',
    next_step_text: 'nst', next_step_kind: 'nsk', next_step_value: 'nsv' };
  API.planReviews = async function (planId) {
    const m = {};
    try {
      let q = sb.from('business_plan_reviews').select('plan_id,estado,motivo,changes');
      if (planId) q = q.eq('plan_id', planId);
      const { data, error } = await q;
      if (error || !data) return m;
      data.forEach(r => {
        const cambios = {};
        Object.entries(r.changes || {}).forEach(([k, v]) => {
          if (k === 'price_cents') cambios.pr = v ? v / 100 : 0;
          else if (CAMPO[k]) cambios[CAMPO[k]] = v || '';
        });
        m[r.plan_id] = { est: r.estado, motivo: r.motivo || '', cambios };
      });
    } catch (e) { /* sin conexión: como si no hubiera */ }
    return m;
  };

  /* ── Cuánta gente va a cada plan ─────────────────────────────────────────
     `panel_plazas_negocio()` (migración 20270311100000) da por plan de mis
     negocios: apuntadas, dentro (check-in) y dijeron_no. Solo cifras, nunca
     personas. Cuenta con las mismas funciones que la factura. Si el servidor
     aún no la tiene, devuelve null y las tarjetas se quedan como estaban. */
  API.plazas = async function () {
    if (!API.conectado) return null;
    try {
      const { data, error } = await sb.rpc('panel_plazas_negocio');
      if (error || !Array.isArray(data)) return null;
      const m = {};
      data.forEach(r => { m[r.plan_id] = { apuntadas: r.apuntadas | 0, dentro: r.dentro | 0, dijeron_no: r.dijeron_no | 0 }; });
      return m;
    } catch (e) { return null; }
  };

  /* ── Quién va a un plan (NEXA-APP 20270503100000, ADRIAN 30-nov y 21-dic) ──
     De cada persona SOLO nombre, 1.ª foto, cuándo se apuntó y si ya entró.
     Nunca correo ni edad. null = el servidor aún no lo tiene. */
  API.genteDePlan = async function (planId) {
    if (!API.conectado || !planId) return null;
    try {
      const { data, error } = await sb.rpc('gente_de_mi_plan', { p_plan: planId });
      if (error || !Array.isArray(data)) return null;
      return data.map(r => ({ nombre: r.nombre || 'Sin nombre', foto: r.foto || '', dentro: !!r.dentro, at: r.apuntada_at, ref: r.ref || '' }));
    } catch (e) { return null; }
  };

  /* ── Por qué cancelan (NEXA-APP 20270508100000, ADRIAN 26-dic) ──
     Por plan: [{ reason, total }]. Solo cuántas personas, nunca quién.
     reason null = no lo dijo. null = el servidor aún no lo tiene. */
  API.cancellations = async function () {
    if (!API.conectado) return null;
    try {
      const { data, error } = await sb.rpc('my_plan_cancellations');
      if (error || !Array.isArray(data)) return null;
      const m = {};
      data.forEach(r => { (m[r.plan_id] = m[r.plan_id] || []).push({ reason: r.reason || null, total: r.total | 0 }); });
      return m;
    } catch (e) { return null; }
  };

  /* Los errores de editar o cancelar ya vienen en castellano de los guardianes
     del servidor (plans_guardar_edicion, t_plans_cobro, t_plans_precio_empresa).
     Lo técnico se traduce. */
  const motivoEdicion = (error) => {
    const m = String((error && error.message) || '');
    if (/row-level security|permission denied|42501.*policy/i.test(m)) return 'Este plan no es de tu negocio, o tu sesión ha caducado. Sal y vuelve a entrar.';
    if (/failed to fetch|network/i.test(m)) return 'No hay conexión. Prueba otra vez en un momento.';
    return m || 'No se han podido guardar los cambios. Prueba otra vez.';
  };

  /* ── Lo de la entrada (NEXA-APP 20270501100000, ADRIAN 16-dic) ──────────
     Por plan: qué correo de contacto ve quien tiene entrada (el de la empresa,
     ninguno u otro), la cancelación (devolución hasta 24 h, 48 h o 7 días antes) y «Siguiente paso» (texto y un
     botón a un enlace https, un correo o un WhatsApp). El servidor lo vuelve a
     comprobar y congela la cancelación en cuanto hay alguien apuntado. */
  const CORREO_OK = (v) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) && v.length <= 254;
  function entradaDesdeFila(r) {
    const h = r.cancel_hours_before | 0;
    return {
      cem: r.contact_email_mode || 'business', cev: r.contact_email || '',
      cp: [24, 48, 168].includes(h) ? String(h) : '',   // las horas; un plazo de antes sale sin elegir
      pk: !!r.package_trip,
      nst: r.next_step_text || '', nsk: r.next_step_kind || '', nsv: r.next_step_value || ''
    };
  }
  API.entradaDelPlan = function (plan) {
    const p = plan || {};
    const c = {};
    const cem = ['business', 'none', 'other'].includes(p.cem) ? p.cem : 'business';
    const cev = String(p.cev || '').trim().toLowerCase();
    if (cem === 'other' && !CORREO_OK(cev)) return { ok: false, motivo: 'Revisa el correo de contacto de este plan.' };
    c.contact_email_mode = cem; c.contact_email = cem === 'other' ? cev : null;
    const horas = [24, 48, 168].find((h) => String(h) === String(p.cp || ''));
    if (horas) { c.cancel_policy = 'free_until'; c.cancel_hours_before = horas; }
    else if (Number(p.pr) > 0) return { ok: false, motivo: 'Elige hasta cuándo se puede cancelar con devolución.' };
    c.package_trip = !!p.pk;
    const texto = String(p.nst || '').trim().slice(0, 200);
    let tipo = ['link', 'email', 'whatsapp'].includes(p.nsk) ? p.nsk : '';
    let valor = String(p.nsv || '').trim();
    if (tipo && !valor) tipo = '';
    if (tipo === 'link') { if (!/^https?:\/\//i.test(valor)) valor = 'https://' + valor; valor = valor.replace(/^http:\/\//i, 'https://');
      if (!/^https:\/\/\S{3,300}$/i.test(valor)) return { ok: false, motivo: 'Revisa el enlace del botón: por ejemplo, https://tuweb.com/formulario' }; }
    if (tipo === 'email' && !CORREO_OK(valor.toLowerCase())) return { ok: false, motivo: 'Revisa el correo del botón.' };
    if (tipo === 'whatsapp') { valor = valor.replace(/[\s().-]/g, ''); if (!/^\+?\d{8,15}$/.test(valor)) return { ok: false, motivo: 'Revisa el WhatsApp: el número con prefijo, por ejemplo +34 600 111 222.' }; }
    c.next_step_text = texto || null; c.next_step_kind = tipo || null; c.next_step_value = tipo ? (tipo === 'email' ? valor.toLowerCase() : valor) : null;
    return { ok: true, cambios: c };
  };
  /* Se guarda aparte del resto del plan: si el servidor aún no tiene estas columnas, el plan se guarda igual y se dice. */
  async function guardarEntrada(id, plan) {
    const e = API.entradaDelPlan(plan);
    if (!e.ok) return e;
    try {
      const { error } = await sb.from('plans').update(e.cambios).eq('id', id).select('id');
      if (!error) return { ok: true };
      if (/column|schema cache|42703|PGRST204/i.test(String(error.message || '') + (error.code || ''))) return { ok: false, motivo: 'esto aún no está disponible.' };
      return { ok: false, motivo: motivoEdicion(error) };
    } catch (err) { return { ok: false, motivo: motivoEdicion(err) }; }
  }

  /* ── Correo de contacto de la empresa (NEXA-APP 20270501100000) ──────────
     Se pone en el alta y en «Perfil en NYXA». Solo lo ve quien tiene entrada
     (y cada plan elige si se enseña u otro). No es el correo de la cuenta. */
  API.guardarCorreoContacto = async function (correo) {
    if (!API.conectado || !API.negocio || !API.negocio.id) return { ok: false, motivo: 'Entra con tu cuenta de empresa.' };
    const v = String(correo || '').trim().toLowerCase();
    if (v && !CORREO_OK(v)) return { ok: false, motivo: 'Revisa el correo de contacto.' };
    try {
      const { error } = await sb.from('businesses').update({ contact_email: v || null }).eq('id', API.negocio.id);
      if (error) return { ok: false, motivo: /column|schema cache/i.test(String(error.message)) ? 'esto aún no está disponible.' : error.message };
      return { ok: true };
    } catch (e) { return { ok: false, motivo: 'No hay conexión.' }; }
  };
  API.cargarCorreoContacto = async function () {
    try {
      const { data, error } = await sb.rpc('mi_negocio');
      if (error || !Array.isArray(data) || !data[0]) return null;
      return data[0].contact_email || '';
    } catch (e) { return null; }
  };

  /* ── Editar un plan publicado ────────────────────────────────────────────
     El dueño puede actualizar su plan (policy p_plans_write). El servidor
     protege el resto: columnas internas, aforo por debajo de los apuntados,
     días ya pasados, tipo de plan y bajar el precio con gente dentro. Avisa
     solo a los apuntados si cambia cuándo, dónde o el coste. */
  API.editarPlan = async function (id, plan) {
    if (!API.conectado) return { ok: false, motivo: 'Entra con tu correo para guardar los cambios.' };
    if (!id) return { ok: false, motivo: 'Falta el plan.' };
    if (!plan || !plan.t) return { ok: false, motivo: 'Escribe qué organizas.' };
    if (!plan.d) return { ok: false, motivo: 'Elige una fecha.' };
    const cuando = new Date(plan.d + 'T' + (plan.h || '10:00'));
    if (isNaN(cuando)) return { ok: false, motivo: 'Revisa la fecha y la hora.' };
    const ent = API.entradaDelPlan(plan);
    if (!ent.ok) return ent;
    const cambios = {
      title:       String(plan.t).slice(0, 80),
      starts_at:   cuando.toISOString(),
      capacity:    Math.max(1, Math.min(200, parseInt(plan.p) || 1)),
      place:       plan.l || null,
      description: plan.desc || null,
      price_cents: Number(plan.pr) > 0 ? Math.round(Number(plan.pr) * 100) : null
    };
    if (plan.cat) cambios.category_id = plan.cat;
    /* Visibilidad (ADRIAN 10-dic): Público, Con aprobación u Oculto. «Con aprobación» si el servidor dice que este negocio puede aceptar a quien pide entrar (API.elige: toda empresa verificada, NEXA-APP#1290); el servidor lo vuelve a mirar. */
    if (ACCESOS.includes(plan.ac) && (plan.ac !== 'Con aprobación' || API.elige)) cambios.access = plan.ac;
    const portada = await API.portadaParaPlan(plan);
    if (portada) cambios.cover_url = portada;
    try {
      const { data, error } = await sb.from('plans').update(cambios).eq('id', id).select('id');
      if (error) return { ok: false, motivo: motivoEdicion(error) };
      if (!data || !data.length) return { ok: false, motivo: 'No hemos podido guardar los cambios. Sal del panel, vuelve a entrar y prueba otra vez.' };
      if ('tg' in plan && String(plan.tg || '') !== String(plan.tg0 || '')) {
        const g = await API.ponerGrupos(id, plan.tg);
        if (!g.ok) return { ok: true, rv: (await API.planReviews(id))[id] || null, aviso: 'Cambios guardados, pero los grupos no: ' + g.motivo };
      }
      const en = await guardarEntrada(id, plan);
      const rv = (await API.planReviews(id))[id] || null;
      if (!en.ok) return { ok: true, rv, aviso: 'Cambios guardados, pero lo de la entrada no: ' + en.motivo };
      return { ok: true, rv };
    } catch (e) { return { ok: false, motivo: motivoEdicion(e) }; }
  };

  /* ── Cancelar un plan ────────────────────────────────────────────────────
     Marca cancelled_at; el servidor avisa a los apuntados (notif_plan_cambios)
     y deja sus pagos «por devolver», que se devuelven aquí mismo (22-dic).
     Un plan cancelado después de empezar se factura igual (el cobro mira
     cancelled_at >= starts_at): cancelar no sirve para no pagar. */
  API.cancelarPlan = async function (id) {
    if (!API.conectado) return { ok: false, motivo: 'Entra con tu correo para cancelar el plan.' };
    if (!id) return { ok: false, motivo: 'Falta el plan.' };
    try {
      const { data, error } = await sb.from('plans').update({ cancelled_at: new Date().toISOString() })
        .eq('id', id).is('cancelled_at', null).select('id');
      if (error) return { ok: false, motivo: motivoEdicion(error) };
      if (!data || !data.length) return { ok: false, motivo: 'Este plan ya estaba cancelado.' };
      /* Quien había pagado recupera su dinero (el servidor ya lo ha marcado al cancelar). */
      await API.devolverPagos(id);
      return { ok: true };
    } catch (e) { return { ok: false, motivo: motivoEdicion(e) }; }
  };

  /* ── Devolver el dinero (NEXA-APP 20270504100000, ADRIAN 22-dic) ─────────
     Al cancelar un plan o quitar a alguien, sus pagos quedan «por devolver» en
     NYXA. Esto pide a la función `devolverPagosPlan` que lo devuelva ya en
     Stripe. Si falla, el dinero sigue marcado y se devuelve en el siguiente
     intento: nunca se pierde. Nunca lanza. */
  API.devolverPagos = async function (planId) {
    if (!API.conectado) return { ok: false };
    try {
      const { data: { session } } = await sb.auth.getSession();
      if (!session) return { ok: false };
      const r = await fetch(CFG.SUPABASE_URL + '/functions/v1/devolverPagosPlan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token, 'apikey': CFG.SUPABASE_ANON_KEY },
        body: JSON.stringify(planId ? { plan_id: planId } : {})
      });
      const j = await r.json().catch(() => null);
      return { ok: r.ok, devueltos: (j && j.devueltos) | 0, pendientes: (j && j.pendientes) | 0 };
    } catch (e) { return { ok: false }; }
  };

  /* ── Quitar a una persona de un plan (quitar_de_mi_plan) ──────────────────
     `ref` es la referencia que da genteDePlan (nunca quién es). Sale del plan,
     no puede volver a entrar, se le avisa y, si pagó, se le devuelve. */
  API.quitarPersona = async function (planId, ref) {
    if (!API.conectado) return { ok: false, motivo: 'Entra con tu cuenta de empresa.' };
    try {
      const { data, error } = await sb.rpc('quitar_de_mi_plan', { p_plan: planId, p_ref: ref });
      if (error) return { ok: false, motivo: motivoEdicion(error) };
      if (data && data.devolver) await API.devolverPagos(planId);
      return { ok: true, devolver: !!(data && data.devolver) };
    } catch (e) { return { ok: false, motivo: motivoEdicion(e) }; }
  };

  /* ── Borrar un plan SIN gente (borrar_mi_plan) ───────────────────────────
     Si ya tiene gente, el servidor dice que se cancele (y se devuelve). */
  API.borrarPlan = async function (id) {
    if (!API.conectado) return { ok: false, motivo: 'Entra con tu cuenta de empresa.' };
    try {
      const { error } = await sb.rpc('borrar_mi_plan', { p_plan: id });
      if (error) return { ok: false, motivo: motivoEdicion(error) };
      return { ok: true };
    } catch (e) { return { ok: false, motivo: motivoEdicion(e) }; }
  };

  /* ── Publicar un plan DE VERDAD ──────────────────────────────────────────
     Hasta ahora el panel guardaba los planes en el navegador y decía «Plan
     publicado». No llegaban a NYXA, no salían en la app y desaparecían al
     cambiar de dispositivo. Esto llama a `crear_plan_negocio()`, que existe
     en producción desde el 15-oct.

     El servidor tiene la última palabra y puede decir que no por motivos
     legítimos (negocio sin verificar, tope del tramo, fecha pasada). Cuando
     dice que no, aquí NO se finge que se publicó: se devuelve el motivo tal
     cual para enseñarlo.

     La portada se manda sólo si vive en nuestro Storage (ver `subirFoto`).
     Una imagen del propio sitio (/i/…) no pasaría la comprobación del
     servidor y haría fallar la creación entera, así que en ese caso va null.

     Desde el 27-dic NYXA revisa cada plan (NEXA-APP 20270509100000): se guarda
     como borrador y se manda a revisión. Devuelve {ok:true, revision:true, id}
     con el id del BORRADOR; el plan sale cuando alguien lo aprueba. Si el
     servidor aún no lo tiene, se publica como antes: {ok:true, id}. Si no, {ok:false, motivo}
     (con `bs` si llegó a guardarse el borrador) — nunca lanza. */
  const motivoPublicar = (error) => {
    const m = String(error.message || '');
    if (/failed to fetch|network/i.test(m)) return { ok: false, motivo: 'No hay conexión. Prueba otra vez en un momento.' };
    const cobro = /forma de pago/i.test(m) ? 'falta' : /factura sin pagar/i.test(m) ? 'bloqueado' : '';
    return cobro ? { ok: false, motivo: m, cobro } : { ok: false, motivo: m };
  };
  API.publicarPlan = async function (plan, ciudad) {
    if (!API.conectado) return { ok: false, motivo: 'no-conectado' };
    if (!plan || !plan.t) return { ok: false, motivo: 'Falta el título del plan.' };
    if (!plan.cat)        return { ok: false, motivo: 'Elige la actividad del plan.' };
    if (!plan.d)          return { ok: false, motivo: 'Elige una fecha.' };

    const cuando = new Date(plan.d + 'T' + (plan.h || '10:00'));
    if (isNaN(cuando) || cuando <= new Date())
      return { ok: false, motivo: 'La fecha y la hora tienen que estar en el futuro.' };

    const ent = API.entradaDelPlan(plan);
    if (!ent.ok) return ent;

    const g = await API.guardarBorrador(plan, ciudad, plan.bs);
    if (g.ok && g.id) {
      const { data: rev, error: eRev } = await sb.rpc('send_plan_for_review', { p_id: g.id });
      if (!eRev) return { ok: true, revision: true, id: g.id, estado: (rev && rev.estado) || 'en_revision' };
      if (!ausente(eRev)) return { bs: g.id, ...motivoPublicar(eRev) };
    } else if (!g.ausente && !/ya está verificado/i.test(g.motivo || '')) return g;

    const precio = Number(plan.pr) > 0 ? Math.round(Number(plan.pr) * 100) : null;

    const args = {
      p_title:       String(plan.t).slice(0, 80),
      p_starts_at:   cuando.toISOString(),
      p_capacity:    Math.max(1, Math.min(200, parseInt(plan.p) || 1)),
      p_category_id: plan.cat,
      p_place:       plan.l || null,
      p_city:        ciudad || null,
      p_cover_url:   await API.portadaParaPlan(plan),
      p_description: plan.desc || null,
      p_price_cents: precio,
      p_currency:    'EUR'
    };
    /* Oculto: no sale en la app ni avisa a nadie; se entra con el enlace (NEXA-APP 20270328100000). */
    if (plan.ac === 'Oculto' || (API.elige && plan.ac === 'Con aprobación')) args.p_access = plan.ac;
    /* Tipo de plan = comisión (cobro 1-dic-2026). Si el servidor aún no
       conoce el parámetro (PGRST202), se reintenta sin él: publicar sigue
       funcionando como hasta ahora. */
    const TIPOS_OK = ['clubs', 'experiencias', 'viajes', 'premium'];
    const conTipo = TIPOS_OK.includes(plan.tc);
    let { data, error } = await sb.rpc('crear_plan_negocio', conTipo ? { ...args, p_tipo_comision: plan.tc } : args);
    if (error && conTipo && ausente(error)) ({ data, error } = await sb.rpc('crear_plan_negocio', args));
    if (error) return motivoPublicar(error);
    const nuevo = (data && (data.id || data.plan_id)) || (typeof data === 'string' ? data : null);
    /* Lo de la entrada: el plan ya está publicado; si falla, se dice pero no se deshace. */
    if (nuevo) {
      const en = await guardarEntrada(nuevo, plan);
      if (!en.ok) return { ok: true, id: nuevo, aviso: 'Plan publicado, pero lo de la entrada no: ' + en.motivo };
    }
    /* Grupos de N: el plan ya está publicado; si poner los grupos falla, se dice
       pero no se deshace la publicación. */
    if (nuevo && tamanoGrupo(plan.tg)) {
      const g = await API.ponerGrupos(nuevo, plan.tg);
      if (!g.ok) return { ok: true, id: nuevo, aviso: 'Plan publicado, pero sin grupos: ' + g.motivo };
    }
    return { ok: true, id: nuevo };
  };

  /* ── Elegir a quién entra (migración 20270323100000, 8-dic-2026) ─────────
     Solo para un negocio que NYXA autoriza a mano (hoy, solo NYXA para su plan
     semanal). Para el resto sigue la promesa: «ves cuántos vienen, nunca quién».
     El servidor lo decide todo: mi_negocio_puede_elegir() dice si se enseña el
     selector, y solicitudes_de_mi_negocio() trae de quien pide entrar SOLO su
     nombre y su 1.ª foto (ADRIAN 10-dic, NEXA-APP 20270412110000). Nunca el correo ni la edad.
     Las solicitudes viven solo en memoria (API.sol): no se guardan en el
     navegador. Si el servidor aún no lo tiene, todo se queda como estaba. */
  const ACCESOS = ['Abierto a todos', 'Con aprobación', 'Oculto'];
  API.elige = false;
  API.sol = [];
  API.solAt = 0;
  API.puedeElegir = async function () {
    if (!API.conectado) { API.elige = false; return false; }
    try {
      const { data, error } = await sb.rpc('mi_negocio_puede_elegir');
      API.elige = !error && data === true;
    } catch (e) { API.elige = false; }
    return API.elige;
  };
  API.solicitudes = async function () {
    API.solAt = Date.now();
    if (!API.conectado || !API.elige) { API.sol = []; return API.sol; }
    try {
      const { data, error } = await sb.rpc('solicitudes_de_mi_negocio');
      API.sol = !error && Array.isArray(data) ? data : [];
    } catch (e) { API.sol = []; }
    return API.sol;
  };
  async function resolverSolicitud(fn, plan, user) {
    if (!API.conectado || !API.elige) return { ok: false, motivo: 'Este negocio no elige a quién entra.' };
    if (!plan || !user) return { ok: false, motivo: 'Falta la solicitud.' };
    try {
      const { error } = await sb.rpc(fn, { p_plan: plan, p_user: user });
      if (error) return { ok: false, motivo: /failed to fetch|network/i.test(error.message || '') ? 'No hay conexión. Prueba otra vez.' : (error.message || 'No se ha podido.') };
      API.sol = API.sol.filter(x => !(x.plan_id === plan && x.user_id === user));
      return { ok: true };
    } catch (e) { return { ok: false, motivo: 'No hay conexión. Prueba otra vez.' }; }
  }
  /* Aceptar: entra y le avisamos en la app. Si el plan se llenó o hay un
     bloqueo, el servidor la cierra sin meterla (por eso luego se recuentan las plazas). */
  /* ── Grupos de N (migración 20270402100000, 9-dic-2026) ──────────────────
     La empresa dice «en grupos de 4» y NYXA reparte a quien se apunta en grupos
     de desconocidos. El tamaño solo se cambia mientras no hay nadie apuntado
     (lo vuelve a mirar el servidor). gruposDePlan: cuántos hay en cada grupo;
     nombres, solo si el negocio está autorizado a elegir (hoy, NYXA). */
  function tamanoGrupo(v) { const n = parseInt(v, 10); return n >= 2 && n <= 12 ? n : null; }
  API.tamanoGrupo = tamanoGrupo;
  API.ponerGrupos = async function (planId, tg) {
    if (!API.conectado || !planId) return { ok: false, motivo: 'Entra con tu cuenta de empresa.' };
    try {
      const { error } = await sb.rpc('poner_grupos_plan', { p_plan: planId, p_tamano: tamanoGrupo(tg) });
      if (!error) return { ok: true };
      if (ausente(error)) return { ok: false, ausente: true, motivo: 'los grupos llegan muy pronto al panel.' };
      return { ok: false, motivo: /failed to fetch|network/i.test(error.message || '') ? 'no hay conexión.' : (error.message || 'no se ha podido.') };
    } catch (e) { return { ok: false, motivo: 'no hay conexión.' }; }
  };
  API.gruposDePlan = async function (planId) {
    if (!API.conectado || !planId) return null;
    try {
      const { data, error } = await sb.rpc('grupos_de_mi_plan', { p_plan: planId });
      return !error && data && typeof data === 'object' ? data : null;
    } catch (e) { return null; }
  };

  API.aprobarSolicitud  = (plan, user) => resolverSolicitud('aprobar_solicitud_plan_uid', plan, user);
  API.rechazarSolicitud = (plan, user) => resolverSolicitud('rechazar_solicitud_plan_uid', plan, user);

  /* ── Borradores EN NYXA (7-dic-2026) ─────────────────────────────────────
     Antes de que verifiquemos el negocio, crear_plan_negocio dice que no.
     Hasta hoy ese primer plan se quedaba en ESTE navegador y al aprobar no
     pasaba nada. Ahora se guarda en el servidor (guardar_borrador_plan) y,
     en cuanto se verifica el negocio, pasa a revisión (20270509100000; antes se
     publicaba solo). Un negocio verificado también guarda aquí lo que manda a revisar.
     Si el servidor aún no lo tiene, {ok:false, ausente:true}: el panel sigue
     como antes (borrador local). Nunca lanza. */
  API.guardarBorrador = async function (plan, ciudad, id) {
    if (!API.conectado) return { ok: false, motivo: 'no-conectado' };
    if (!plan || !String(plan.t || '').trim()) return { ok: false, motivo: 'Ponle un título a tu plan.' };
    if (!plan.d) return { ok: false, motivo: 'Elige una fecha.' };
    const cuando = new Date(plan.d + 'T' + (plan.h || '10:00'));
    if (isNaN(cuando) || cuando <= new Date())
      return { ok: false, motivo: 'La fecha y la hora tienen que estar en el futuro.' };
    const TIPOS_OK = ['clubs', 'experiencias', 'viajes', 'premium'];
    try {
      const { data, error } = await sb.rpc('guardar_borrador_plan', {
        p_title:         String(plan.t).trim().slice(0, 80),
        p_starts_at:     cuando.toISOString(),
        p_capacity:      Math.max(1, Math.min(200, parseInt(plan.p) || 1)),
        p_category_id:   plan.cat || null,
        p_place:         plan.l || null,
        p_city:          ciudad || null,
        p_cover_url:     await API.portadaParaPlan(plan),
        p_description:   plan.desc || null,
        p_price_cents:   Number(plan.pr) > 0 ? Math.round(Number(plan.pr) * 100) : null,
        p_tipo_comision: TIPOS_OK.includes(plan.tc) ? plan.tc : null,
        p_id:            id || null
      });
      if (error) return ausente(error) ? { ok: false, ausente: true } : { ok: false, motivo: error.message };
      const borrador = (data && data.id) || id || null;
      /* Lo de la entrada y los grupos (NEXA-APP 20270503100000, ADRIAN 21-dic): sin esto se perdían al publicarse. */
      const en = API.entradaDelPlan(plan);
      if (borrador && en.ok) {
        const access = plan.ac === 'Oculto' || (API.elige && plan.ac === 'Con aprobación') ? { access: plan.ac } : {};
        const r = await sb.rpc('guardar_entrada_borrador', { p_id: borrador, p_entrada: { ...en.cambios, ...access }, p_tamano_grupo: tamanoGrupo(plan.tg) });
        if (r.error && !ausente(r.error)) return { ok: false, motivo: r.error.message };
      }
      return { ok: true, id: borrador };
    } catch (e) { return { ok: false, motivo: 'No hay conexión.' }; }
  };

  /* Los borradores que esperan (pendiente), los que está mirando NYXA
     (en_revision) y los que no salieron (rechazado o fallido, con su motivo). null = el servidor aún no
     los tiene. Los publicados ya vienen como planes normales (misPlanes). */
  API.borradores = async function () {
    if (!API.conectado) return null;
    try {
      const pedir = (cols) => sb.from('business_plan_drafts').select(cols)
        .in('estado', ['pendiente', 'fallido', 'en_revision', 'rechazado']).order('created_at', { ascending: true });
      const COLS = 'id,title,starts_at,capacity,category_id,place,cover_url,description,price_cents,tipo_comision,estado,motivo';
      let { data, error } = await pedir(COLS + ',entrada,tamano_grupo');
      if (error) ({ data, error } = await pedir(COLS));
      if (error) return null;
      return data || [];
    } catch (e) { return null; }
  };

  API.descartarBorrador = async function (id) {
    if (!API.conectado || !id) return { ok: false };
    try {
      const { data, error } = await sb.rpc('descartar_borrador_plan', { p_id: id });
      if (error) return { ok: false, motivo: error.message };
      return { ok: !!(data && data.ok) };
    } catch (e) { return { ok: false }; }
  };

  function borradorDelServidor(b) {
    const cuando = b.starts_at ? new Date(b.starts_at) : null;
    return {
      id: 'bs-' + b.id, bs: b.id, bEst: b.estado, bMotivo: b.motivo || '',
      t: b.title || '',
      d: cuando ? cuando.getFullYear() + '-' + String(cuando.getMonth() + 1).padStart(2, '0') + '-' + String(cuando.getDate()).padStart(2, '0') : '',
      h: cuando ? cuando.toTimeString().slice(0, 5) : '10:00',
      l: b.place || '', p: b.capacity || 1, pr: b.price_cents ? b.price_cents / 100 : 0,
      img: b.cover_url || '', desc: b.description || '', cat: b.category_id || '', tc: b.tipo_comision || '',
      tg: b.tamano_grupo ? String(b.tamano_grupo) : '', ...entradaDesdeFila(b.entrada || {}),
      ac: (b.entrada && b.entrada.access) || 'Abierto a todos',
      c: 'f', status: 'borrador', views: 0, created: (b.starts_at || '').slice(0, 10)
    };
  }

  /* Junta los borradores de este navegador con los del servidor:
     · el del servidor manda (estado y motivo);
     · uno local que apuntaba a un borrador que ya no está esperando se ha
       PUBLICADO (o descartado): ya llega como plan normal, aquí sobra;
     · uno local sin pareja en el servidor se queda (y se sube si toca). */
  API.juntarBorradores = function (locales, delServidor) {
    if (!delServidor) return locales;
    const porId = new Map(delServidor.map(b => [b.id, b]));
    const vistos = new Set(), salida = [];
    locales.forEach(x => {
      if (!x.bs) { salida.push(x); return; }
      const b = porId.get(x.bs);
      if (!b) return;
      vistos.add(b.id);
      x.bEst = b.estado; x.bMotivo = b.motivo || '';
      salida.push(x);
    });
    delServidor.forEach(b => { if (!vistos.has(b.id)) salida.push(borradorDelServidor(b)); });
    return salida;
  };

  /* ── Facturación: cobro de la comisión (1-dic-2026) ──────────────────────
     Contrato: SPEC-COBRO-COMISION-EMPRESAS.md §3. Todo devuelve
     {ok:true, ...} o {ok:false, ausente:true} (el servidor aún no lo tiene)
     o {ok:false, motivo}. Nunca lanza. Nada de datos personales en URLs. */
  const ausente = e => !!e && (e.code === 'PGRST202' || e.status === 404 || e.code === '42883'
    || /could not find the function|schema cache/i.test(String(e.message || '')));

  API.facturacion = async function () {
    if (!API.conectado) return { ok: false, motivo: 'no-conectado' };
    try {
      const { data, error } = await sb.rpc('facturacion_estado');
      if (error) return ausente(error) ? { ok: false, ausente: true } : { ok: false, motivo: error.message };
      return { ok: true, data: data || {} };
    } catch (e) { return { ok: false, motivo: 'No hay conexión.' }; }
  };

  API.guardarDatosFiscales = async function (d) {
    if (!API.conectado) return { ok: false, motivo: 'no-conectado' };
    const { error } = await sb.rpc('guardar_datos_fiscales', {
      p_razon_social: d.razon_social, p_cif: d.cif, p_direccion: d.direccion,
      p_cp: d.cp, p_ciudad: d.ciudad, p_email: d.email
    });
    if (error) return ausente(error) ? { ok: false, ausente: true } : { ok: false, motivo: error.message };
    return { ok: true };
  };

  /* Check-in de entrada: la RPC devuelve {ok, ya_estaba, plazas_dentro}. */
  API.checkInEntrada = async function (planId, codigo) {
    if (!API.conectado) return { ok: false, motivo: 'no-conectado' };
    const { data, error } = await sb.rpc('check_in_entrada', { p_plan_id: planId, p_codigo: codigo });
    if (error) {
      if (ausente(error)) return { ok: false, ausente: true };
      return { ok: false, motivo: error.message, invalido: /c[oó]digo|invalid/i.test(String(error.message || '')) };
    }
    return { ok: true, data: data || {} };
  };

  /* Domiciliación: la Edge Function devuelve la URL de Stripe Checkout (modo
     setup). La clave secreta vive solo en el servidor. */
  API.pagoEmpresa = async function () {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return { ok: false, motivo: 'Entra con tu cuenta de empresa.' };
    let r;
    try {
      r = await fetch(CFG.SUPABASE_URL + '/functions/v1/crearPagoEmpresa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token, 'apikey': CFG.SUPABASE_ANON_KEY },
        body: '{}'
      });
    } catch (e) { return { ok: false, motivo: 'No se ha podido contactar con el servidor de pagos.' }; }
    if (r.status === 404) return { ok: false, ausente: true };
    let j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok || !j || !j.url) return { ok: false, motivo: (j && (j.error || j.message)) || ('El servidor de pagos respondió ' + r.status) };
    if (!/^https:\/\//.test(j.url)) return { ok: false, motivo: 'La dirección de pago no es válida.' };
    location.href = j.url;
    return { ok: true, url: j.url };
  };

  /* Cobrar con Stripe (NEXA-APP 20270506100000): cómo está la cuenta de la
     empresa ({conectado, listo, devoluciones_pendientes}). Con `preguntar`, el
     servidor lo mira antes en Stripe (al volver del formulario). */
  async function llamarStripe(accion, datos) {
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return { ok: false, motivo: 'Entra con tu cuenta de empresa.' };
    try {
      const r = await fetch(CFG.SUPABASE_URL + '/functions/v1/conectarStripe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + session.access_token, 'apikey': CFG.SUPABASE_ANON_KEY },
        body: JSON.stringify({ accion, ...datos })
      });
      const j = await r.json().catch(() => null);
      return r.ok && j ? { ok: true, data: j } : { ok: false, motivo: (j && j.error) || 'El servidor de pagos no responde.' };
    } catch (e) { return { ok: false, motivo: 'No hay conexión.' }; }
  }
  API.cobroStripe = async function (preguntar) {
    if (!API.conectado) return { ok: false, motivo: 'no-conectado' };
    let enviado;   // solo lo sabe Stripe: formulario mandado y lo está revisando
    if (preguntar) { const r = await llamarStripe('estado'); if (!r.ok) return r; enviado = !!r.data.enviado; }
    const { data, error } = await sb.rpc('mi_cobro_stripe');
    if (error) return { ok: false, motivo: ausente(error) ? 'esto aún no está disponible.' : error.message };
    return { ok: true, data: { ...data, enviado } };
  };
  /* Lo que tiene en su Stripe, en céntimos: {pendiente, disponible, ventas:[{plan, at, paid, refunded, nyxa, stripe, net}]}. */
  API.dineroStripe = async function () {
    if (!API.conectado) return { ok: false, motivo: 'no-conectado' };
    return llamarStripe('dinero');
  };
  /* El teléfono del alta va con la petición, para que no lo escriba otra vez en Stripe (NYXA no lo guarda en su ficha). */
  const conTelefono = () => { const S = elEstado(), telefono = S && S.biz && S.biz.t; return telefono ? { telefono } : {}; };

  /* EL FORMULARIO DE STRIPE DENTRO DEL PANEL (ADRIAN 26-dic). Lo pinta Stripe en `sitio`; NYXA no ve lo que se escribe.
     `alPintar` = ya se ve algo · `alSalir` = ha terminado o lo ha dejado · `alFallar` = no se puede abrir aquí (sin red, un bloqueador…).
     Devuelve {ok:true} | {ok:true, fuera:true} (toca la página de Stripe) | {ok:false, motivo}. */
  const STRIPE_JS = 'https://connect-js.stripe.com/v1.0/connect.js';
  let cargaStripe = null, stripeDentro = null;
  const cargarStripeJs = () => cargaStripe || (cargaStripe = new Promise((bien, mal) => {
    const falla = () => { clearTimeout(reloj); cargaStripe = null; mal(new Error('no carga')); };
    const reloj = setTimeout(falla, 15000);
    window.StripeConnect = window.StripeConnect || {};
    window.StripeConnect.onLoad = () => { clearTimeout(reloj); bien(window.StripeConnect); };
    const js = document.createElement('script');
    js.src = STRIPE_JS; js.async = true; js.onerror = falla;
    document.head.appendChild(js);
  }));
  const pedirSesion = () => llamarStripe('formulario', conTelefono());

  API.formularioStripe = async function (sitio, { alPintar, alSalir, alFallar }) {
    if (!stripeDentro) {
      const r = await pedirSesion();
      if (!r.ok) return r;
      if (!r.data.sesion || !r.data.clavePublica) return { ok: true, fuera: true };
      let primera = r.data.sesion;   // cada sesión vale una vez: Stripe pide otra él solo cuando caduca
      try {
        const stripe = await cargarStripeJs();
        const v = (n) => getComputedStyle(document.documentElement).getPropertyValue(n).trim();
        stripeDentro = stripe.init({
          publishableKey: r.data.clavePublica,
          fetchClientSecret: async () => {
            if (primera) { const s = primera; primera = null; return s; }
            const otra = await pedirSesion();
            return otra.ok ? otra.data.sesion : undefined;
          },
          locale: 'es-ES',
          fonts: [{ cssSrc: 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap' }],
          appearance: { overlays: 'dialog', variables: {
            fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif', fontSizeBase: '15px', borderRadius: '14px', buttonBorderRadius: '24px', formBorderRadius: '14px',
            colorPrimary: v('--blue'), colorBackground: '#ffffff', formBackgroundColor: '#ffffff', buttonPaddingX: '20px', buttonPaddingY: '10px', buttonLabelFontWeight: '700', colorText: v('--ink'), colorSecondaryText: v('--muted'), colorBorder: v('--line'), colorDanger: v('--bad'),
            buttonPrimaryColorBackground: v('--blue'), buttonPrimaryColorBorder: v('--blue'), buttonPrimaryColorText: '#ffffff',
            formAccentColor: v('--blue'), formHighlightColorBorder: v('--blue'), actionPrimaryColorText: v('--blue')
          } }
        });
      } catch (e) { return { ok: true, fuera: true }; }
    }
    const f = stripeDentro.create('account-onboarding');
    f.setCollectionOptions({ fields: 'eventually_due' });   // todo de una vez: que Stripe no le vuelva a pedir datos dentro de un mes
    f.setOnLoaderStart(alPintar);
    f.setOnExit(alSalir);
    f.setOnLoadError((e) => { console.warn('[NYXA] formulario de Stripe:', e && e.error && e.error.type); stripeDentro = null; alFallar(); });
    sitio.appendChild(f);
    return { ok: true };
  };

  /* 'alta' = el formulario en la página de Stripe, si no se puede en el panel · 'entrar' = su panel de Stripe (un enlace de un solo uso: no tiene usuario propio en Stripe). */
  API.abrirStripe = async function (accion) {
    const r = await llamarStripe(accion, accion === 'alta' ? conTelefono() : {});
    if (!r.ok) return r;
    if (!/^https:\/\/[a-z.]+\.stripe\.com\//.test(r.data.url || '')) return { ok: false, motivo: 'La dirección de Stripe no es válida.' };
    location.href = r.data.url;
    return { ok: true };
  };
  /* Vuelta del formulario: ?stripe=vuelta (hecho o a medias) | otra (el enlace ha caducado: sigue en el panel). */
  function volverDeAltaStripe() {
    const v = new URLSearchParams(location.search).get('stripe');
    if (v !== 'vuelta' && v !== 'otra') return;
    history.replaceState({}, '', location.pathname);
    try { irFacturacion(); cargarStripe(true); } catch (e) { console.warn('[NYXA] vuelta de Stripe:', e); }
  }

  /* Vuelta de Stripe: ?cobro=ok | cancelado. Se apunta, se limpia la URL y el
     panel enseña el aviso dentro de «Facturación». */
  function volverDeCobro() {
    const p = new URLSearchParams(location.search).get('cobro');
    if (!p) return;
    history.replaceState({}, '', location.pathname);
    if (p !== 'ok' && p !== 'cancelado') return;
    API.cobroAviso = p;
    try { irFacturacion(); } catch (e) { console.warn('[NYXA] no se pudo abrir Facturación:', e); }
  }

  /* ── Condiciones v3 (2-dic-2026) ───────────────────────────────────────
     Quien aceptó una versión anterior ve un aviso para ver y aceptar la nueva.
     La versión aceptada vive en businesses.meta.condiciones (la escribe el
     alta y la RPC aceptar_condiciones_v3); vale '2026-12-02-v3' o superior.
     meta NO se puede leer por la tabla (permisos por columna): se lee de
     facturacion_estado().condiciones, la misma RPC de Facturación. Si la RPC
     falla o no existe, no se molesta con el aviso. */
  API.condicionesAlDia = async function () {
    if (!API.conectado || !API.negocio || !API.negocio.id) return true;
    try {
      const { data, error } = await sb.rpc('facturacion_estado');
      if (error || !data || !data.condiciones) return true;   // sin dato fiable, no molestamos
      const c = data.condiciones;
      return c.v3_aceptada === true || String(c.version || '') >= '2026-12-02-v3';
    } catch (e) { return true; }
  };
  API.aceptarCondiciones = async function () {
    if (!API.conectado) return { ok: false, motivo: 'no-conectado' };
    const { error } = await sb.rpc('aceptar_condiciones_v3');
    if (error) return ausente(error) ? { ok: false, ausente: true } : { ok: false, motivo: error.message };
    return { ok: true };
  };

  /* ── Pagar la cuota ───────────────────────────────────────────────────
     Llama a la Edge Function crear-checkout, que devuelve la URL de Stripe
     Checkout, y lleva allí. La clave secreta de Stripe vive solo en esa
     función: aquí no hay ninguna.
     Devuelve {ok:false, motivo} si algo falla; nunca lanza. */
  API.suscribir = async function (plan) {
    const PLANES = ['dentro', 'premium', 'ultra'];
    if (!PLANES.includes(plan)) return { ok:false, motivo:'Plan desconocido: ' + plan };

    const { data:{ session } } = await sb.auth.getSession();
    if (!session) return { ok:false, motivo:'Entra con tu cuenta de empresa antes de contratar.' };

    const d = await traer();
    if (!d || !d.negocio || !d.negocio.id)
      return { ok:false, motivo:'Primero da de alta tu negocio.' };

    let r;
    try {
      r = await fetch(CFG.SUPABASE_URL + '/functions/v1/crear-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer ' + session.access_token,
          'apikey': CFG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          producto: plan,
          business_id: d.negocio.id,
          email: (session.user && session.user.email) || undefined
        })
      });
    } catch (e) {
      return { ok:false, motivo:'No se ha podido contactar con el servidor de pagos.' };
    }

    let j = null;
    try { j = await r.json(); } catch (e) {}
    if (!r.ok || !j || !j.url)
      return { ok:false, motivo: (j && j.error) || ('El servidor de pagos respondió ' + r.status) };

    location.href = j.url;      // a Stripe
    return { ok:true, url:j.url };
  };

  /* Si se vuelve de Stripe, decirlo y refrescar el plan desde el servidor. */
  async function volverDeStripe() {
    const p = new URLSearchParams(location.search).get('pago');
    if (!p) return;
    const banda = document.querySelector('.demo');
    if (p === 'ok') {
      const d = await traer();
      if (d) { volcar(d); avisar(); }
      if (banda) banda.innerHTML = '<b>Pago hecho.</b> Tu plan se activa en cuanto Stripe nos lo confirme.';
    } else if (p === 'cancelado' && banda) {
      banda.innerHTML = '<b>Pago cancelado.</b> No se ha cobrado nada.';
    }
    history.replaceState({}, '', location.pathname);
  }

  /* ── Lo que escribió en el alta, para no pedírselo dos veces ─────────── */
  function leerAlta() {
    try { return JSON.parse(localStorage.getItem('nyxa_alta_v1') || 'null'); } catch (e) { return null; }
  }
  /* Si venía de mirar el panel de ejemplo, eso se va: lo suyo manda. */
  function limpiarDemo(S) {
    if (!S || !S.demo) return;
    S.demo = false;
    S.plans = []; S.book = []; S.reviews = []; S.promos = []; S.qs = [];
    S.feat = {}; S.last = {}; S.prof = { hl: [0, 1, 2, 3], gal: [] }; S.biz.logo = '';
  }
  /* forzar: lo del alta pisa lo que hubiera (sesión nueva sin negocio, o datos
     de ejemplo). Si no, sólo rellena huecos. Sector y ciudad traen un valor
     por defecto del panel que nadie ha elegido: ésos se pisan siempre. */
  function traerDelAlta(a, forzar) {
    const S = elEstado();
    if (!S || !S.biz || !a) return false;
    if (S.demo) { forzar = true; limpiarDemo(S); }
    ['n','e','t','d'].forEach(k => { if (a[k] && (forzar || !S.biz[k])) S.biz[k] = a[k]; });
    ['s','c'].forEach(k => { if (a[k]) S.biz[k] = a[k]; });
    guardar();
    return true;
  }

  /* Salir borra del navegador lo de esta cuenta (ficha, borradores, datos fiscales): en un ordenador
     compartido, la siguiente empresa no puede ver ni guardar nada de la anterior (4-dic). */
  async function salirYLimpiar() {
    try { if (stripeDentro) await stripeDentro.logout(); } catch (e) {}
    try { await sb.auth.signOut(); } catch (e) {}
    try { localStorage.removeItem('nyxa_panel_v2'); localStorage.removeItem('nyxa_alta_v1'); } catch (e) {}
    location.reload();
  }

  /* ── Arranque ────────────────────────────────────────────────────────── */
  let enMarcha = null, autoIntentado = false;
  function arrancar() {
    if (!enMarcha) enMarcha = arrancarYa().finally(() => { enMarcha = null; });
    return enMarcha;
  }
  async function arrancarYa() {
    const { data: { session } } = await sb.auth.getSession();
    API.sesion = session;
    /* El estado del panel es de UNA cuenta. Si lo dejó otra (sin pulsar «Salir»), se empieza de cero. */
    if (session) {
      const S0 = elEstado();
      if (S0 && S0.owner && S0.owner !== session.user.id) {
        try { localStorage.removeItem('nyxa_panel_v2'); } catch (e) {}
        location.reload();
        return;
      }
      if (S0 && S0.owner !== session.user.id) { S0.owner = session.user.id; guardar(); }
    }
    const alta = leerAlta();
    const correo = ((session && session.user && session.user.email) || '').toLowerCase();
    /* El alta sólo vale para ESTA cuenta (mismo correo): en un ordenador
       compartido no se le monta a nadie la ficha de otro. */
    const altaMia = !!(alta && (!session || !alta.e || String(alta.e).toLowerCase() === correo));
    API.altaAjena = (alta && session && !altaMia) ? String(alta.e) : '';

    if (altaMia) traerDelAlta(alta, false);
    if (session) {
      const d = await traer();
      if (d) {
        volcar(d);
        /* La bio y la foto viven en la ficha pública: así salen igual en cualquier ordenador. */
        try { const S1 = elEstado(); if (S1 && !S1.perfilCargado && API.cargarPerfil) { S1.perfilCargado = true; await API.cargarPerfil(); } } catch (e) {}
      }
      else if (API.error === 'sin-negocio') {
        limpiarDemo(elEstado());
        if (altaMia) traerDelAlta(alta, true);
        /* Entra directamente con lo que escribió: la ficha se crea sola. */
        const S = elEstado();
        if (ALTA_ABIERTA && altaMia && S && S.biz && S.biz.n && !autoIntentado) {
          autoIntentado = true;
          API.autoFicha = await API.altaNegocio();
          if (API.autoFicha && !API.autoFicha.ok)
            console.warn('[NYXA] no se pudo crear la ficha sola:', API.autoFicha.motivo);
        }
      }
    }
    avisar();
    try {
      const m = sessionStorage.getItem('nyxa_aviso_panel');
      if (m && session) { sessionStorage.removeItem('nyxa_aviso_panel'); setTimeout(() => { try { toast(m); } catch (e) {} }, 400); }
    } catch (e) {}

    /* La guía de la primera vez: se abre sola hasta que la ve (o la salta). */
    const S = elEstado();
    const vista = (() => { try { return guiaVista(); } catch (e) { return true; } })();
    if (S && !vista && (API.conectado || (ALTA_ABIERTA && (session || altaMia)))) {
      try { abrirGuia(session && API.conectado && !(API.autoFicha && API.autoFicha.creado) ? undefined : 0); } catch (e) {}
    } else if (S && S.stage === 'ob') pintar();

    /* «Iniciar sesión» de las páginas de empresas llega aquí con ?entrar=1:
       la ventana se abre sola, sin que haya que buscar un botón pequeño
       dentro de la banda. */
    /* Entrada abierta con la cámara del móvil sin haber entrado: primero entrar con la cuenta del negocio. */
    if (!session && window.ciPendiente && window.ciPendiente()) {
      setTimeout(() => { try { toast('Entra con la cuenta de tu negocio para validar esta entrada.'); } catch (e) {} entrar(''); }, 120);
    } else if (!session && /[?&]entrar=1/.test(location.search)) {
      history.replaceState({}, '', location.pathname);
      setTimeout(() => entrar(altaMia && alta.e ? alta.e : ''), 120);
    }
    await volverDeStripe();
    volverDeCobro();
    volverDeAltaStripe();
    if (API.conectado) { pintar(); try { cargarFac(); } catch (e) {} try { cargarCnd(); } catch (e) {} }
  }

  if (document.readyState === 'loading')
    addEventListener('DOMContentLoaded', () => setTimeout(arrancar, 0));
  else setTimeout(arrancar, 0);

  sb.auth.onAuthStateChange((_e, s) => { if (s && !API.conectado) arrancar(); });
})();
