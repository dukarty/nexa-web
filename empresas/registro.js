/* REGISTRO DE EMPRESA (2-ene): una sola pieza para las dos páginas.
   La usan /empresas/alta/ (página suelta, para quien llega con el enlace directo) y la entrada del panel
   (/empresas/panel/#registro), donde es una tarjeta más encima del mismo fondo: no hay cambio de página.
   NYXA_REGISTRO.montar(donde, { aviso, alEntrar, alTerminar }) pinta las tarjetas dentro de `donde` y las pone a andar.
   Sin alEntrar / alTerminar se comporta como la página suelta: «Entra» es un enlace y al terminar va al panel. */
/* Alta de empresa, sin esperas (1-dic).

   1. Guarda el contacto en leads_organizadores (INSERT público, no deja leer).
   2. Pide el código de acceso a ese correo (crea la cuenta si no existe).
   3. La misma tarjeta pasa a «pega aquí el código»; al comprobarlo, el negocio
      entra en /empresas/panel/ ya con sesión, y el panel monta su ficha con lo
      que escribió aquí (localStorage nyxa_alta_v1, mismo origen).

   Antes se le decía «te escribimos para montarlo contigo» y se quedaba
   esperando, aunque el correo ya le traía un código para entrar solo.

   Lo que puede salir mal está cubierto aquí y probado sin tocar producción:
   correo con erratas o temporal, teléfono raro, robots, doble clic, sin red,
   contacto repetido, código mal pegado / caducado / demasiados intentos,
   correo que ya tenía cuenta (con o sin negocio) y sesión de otra persona. */
(() => {
const CSS = ".alta{position:relative;min-height:calc(100vh - 76px);background:#fff}\n.alta .ent-mos{position:fixed;z-index:0}\n.alta{overflow-x:clip}\n.alta-c{position:relative;z-index:1;display:flex;justify-content:center;padding:48px 20px 64px}\n.alta .card{width:100%;max-width:520px}\n.alta h1{font:900 clamp(36px,4.6vw,58px)/1.05 var(--s);letter-spacing:-.03em;color:var(--ink);max-width:16ch}\n.alta h1 em{font-style:normal;color:var(--blue)}\n.alta .lead{margin-top:18px;color:var(--body);font-size:clamp(15.5px,1.2vw,17.5px);line-height:1.55;max-width:48ch}\n.alta .gan{margin-top:clamp(28px,3.4vw,42px);display:grid;gap:16px}\n.alta .gan li{display:flex;gap:13px;align-items:flex-start;list-style:none}\n.alta .gan svg{flex:0 0 22px;width:22px;height:22px;margin-top:2px;color:var(--blue)}\n.alta .gan b{display:block;font:800 15.5px var(--t);color:var(--ink)}\n.alta .gan span{color:var(--body);font-size:14.5px;line-height:1.5}\n.alta .card{background:#fff;border-radius:28px;padding:44px 40px 32px}\n.alta .card h2{font:800 26px/1.2 var(--t);letter-spacing:-.01em;color:var(--ink);margin-bottom:24px;text-align:center}\n.alta .card .sb{color:var(--muted);font-size:13.5px;margin-bottom:22px}\n.alta .row{display:grid;gap:16px;grid-template-columns:1fr 1fr}\n@media(max-width:560px){.alta .row{grid-template-columns:1fr}}\n.alta .fld{display:flex;flex-direction:column;gap:7px;margin-bottom:16px}\n.alta .fld label{font:700 13px var(--t);color:var(--ink)}\n.alta .fld input,.alta .fld select,.alta .fld textarea{font:500 15px var(--t);color:var(--ink);background:#fff; padding:14px 15px;border:0;border-radius:12px;box-shadow:inset 0 0 0 1px var(--line);width:100%; transition:box-shadow .2s var(--e)}\n.alta .fld input:hover,.alta .fld select:hover,.alta .fld textarea:hover{box-shadow:inset 0 0 0 1px #cfd6e4}\n.alta .fld input:focus-visible,.alta .fld select:focus-visible,.alta .fld textarea:focus-visible{outline:3px solid var(--blue);outline-offset:2px;box-shadow:inset 0 0 0 1px var(--blue)}\n.alta .fld textarea{resize:none;min-height:86px;line-height:1.5}\n.alta .fld select{appearance:none;-webkit-appearance:none;background-image:url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1.5l5 5 5-5' fill='none' stroke='%23191417' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E\");background-repeat:no-repeat;background-position:right 16px center;padding-right:42px}\n.alta .fld .pie{display:flex;justify-content:space-between;gap:10px;min-height:16px}\n.alta .fld .pie small{color:var(--muted);font-size:12.5px}\n.alta .fld .pie .mal{order:-1;text-align:left}\n.alta .fld .pie small{margin-left:auto;text-align:right}\n.alta .fld .mal{color:#C0392B;font-size:12.5px}\n.alta .fld.ko input,.alta .fld.ko select,.alta .fld.ko textarea{box-shadow:inset 0 0 0 1.5px #C0392B}\n.alta .enviar{width:100%;justify-content:center;margin-top:8px}\n.alta .enviar[disabled]{opacity:.5;pointer-events:none}\n.alta .nota{margin-top:15px;color:var(--muted);font-size:12.5px;text-align:center;line-height:1.55}\n.alta .nota a{color:var(--body);text-decoration:underline}\n.alta h1{text-transform:uppercase}\n.alta .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:0;cursor:pointer; font:700 16px/1 var(--t);padding:18px 26px;border-radius:12px;background:var(--blue);color:#fff; transition:background .2s,transform .2s var(--e)}\n.alta .btn:hover{background:var(--blue2)}\n.alta .btn:active{transform:scale(.98)}\n.alta .btn:focus-visible{outline:3px solid var(--blue);outline-offset:3px}\n.alta .cod{text-align:center}\n.alta .cod h2{margin-bottom:8px}\n.alta .cod .cod-txt{color:var(--body);line-height:1.55;margin-bottom:22px;overflow-wrap:anywhere}\n.alta .cod form{text-align:left}\n.alta .cod #cod{font:700 24px/1 var(--t);letter-spacing:.22em;text-align:center;padding:16px 12px}\n.alta .cod #cod::placeholder{color:#D8CDD0}\n.alta .cod-mas{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 22px;margin-top:18px}\n.alta .lnk{all:unset;cursor:pointer;color:var(--blue);font:700 14px var(--t);text-decoration:underline;text-underline-offset:3px}\n.alta .lnk:focus-visible{outline:3px solid var(--blue);outline-offset:2px;border-radius:6px}\n.alta .lnk[disabled]{color:var(--muted);cursor:default;text-decoration:none}\n.alta .trampa{position:absolute!important;left:-9999px!important;width:1px;height:1px;overflow:hidden}\n.alta .sug{all:unset;cursor:pointer;margin-top:2px;color:var(--blue);font:700 13px var(--t);text-decoration:underline;text-underline-offset:3px;overflow-wrap:anywhere}\n.alta .mal-env{margin-top:12px;text-align:center;min-height:0}\n.alta .aviso-ses{margin-bottom:20px;padding:14px 16px;border-radius:14px;background:var(--grey);color:var(--body);font-size:14px;line-height:1.5}\n.alta .aviso-ses p{overflow-wrap:anywhere}\n.alta .aviso-ses>div{display:flex;flex-wrap:wrap;gap:10px 18px;align-items:center;margin-top:10px}\n.alta .btn.sm{padding:11px 18px;font-size:14px}\n.alta .cod-ok{margin-top:14px;padding:12px 14px;border-radius:12px;background:var(--grey);color:var(--ink);font:600 14px/1.5 var(--t)}\n.alta .aviso-ko{margin-top:14px;padding:12px 14px;border-radius:12px;background:var(--grey);color:var(--body);font-size:13.5px;line-height:1.5;text-align:left}\n.alta .acepto{margin:6px 0 14px}\n.alta .chk{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.45;cursor:pointer;color:var(--body,#4A3E44)}\n.alta .chk input{width:20px;height:20px;margin:1px 0 0;flex:none;accent-color:#A61E3C}\n.alta .chk a{color:#A61E3C;font-weight:700}\n.alta .acepto.ko .chk{color:#c8401c}\n.alta .ya{margin-top:18px;text-align:center;font-size:14px;color:var(--muted)}\n.alta .ya a{color:var(--ink);font-weight:700}\n@media(max-width:700px){.alta .fld input,.alta .fld select,.alta .fld textarea{font-size:16px}}\n@media(min-width:701px){.alta-c{min-height:calc(100vh - 76px);align-items:center;padding:16px 20px}\n.alta .card{max-width:var(--tj);box-sizing:border-box;padding:26px 36px 20px}\n.alta .card .ent-ic{margin-bottom:10px}\n.alta .card h2{font-size:24px;margin-bottom:14px}\n.alta .fld{gap:5px;margin-bottom:5px}\n.alta .fld .pie{min-height:13px}\n.alta .fld input,.alta .fld select{padding:11px 14px}\n.alta .fld textarea{padding:10px 14px;min-height:62px;line-height:1.4}\n.alta .acepto{margin:0 0 10px}\n.alta .enviar{margin-top:0}\n.alta .nota{margin-top:9px}\n.alta .ya{margin-top:8px}}\n@media(min-width:701px){.alta .card.cod:not([hidden]){justify-content:flex-start;padding:74px 36px 66px}.alta .cod .cod-txt{margin-bottom:22px}.alta .cod .ent-ic{width:160px;height:42px;margin-bottom:28px;flex:none}.alta .cod form{flex:1;display:flex;flex-direction:column}.alta .cod form .fld{margin:auto 0}}\n@media(min-width:701px) and (max-height:730px){.alta .card{padding:16px 36px 14px}\n.alta .card .ent-ic{width:112px;height:29px;margin-bottom:6px}\n.alta .card h2{font-size:21px;margin-bottom:8px}\n.alta .fld{margin-bottom:1px}\n.alta .fld input,.alta .fld select{padding:9px 14px}\n.alta .fld textarea{min-height:52px;padding:8px 14px}\n.alta .btn.enviar{padding:12px 24px}\n.alta .nota{margin-top:6px;font-size:12px}\n.alta .ya{margin-top:4px;font-size:13px}}\n@media(min-width:701px) and (max-height:690px){.alta-c{padding:6px 20px}\n.alta .card{padding:10px 36px 8px}\n.alta .card h2{margin-bottom:4px}\n.alta .fld textarea{min-height:40px}\n.alta .acepto{margin-bottom:6px}\n.alta .fld .pie{min-height:7px}}\n@media(min-width:701px) and (min-height:900px){.alta .card{padding:36px 40px 28px}\n.alta .card .ent-ic{margin-bottom:16px}\n.alta .card h2{margin-bottom:20px}\n.alta .fld{margin-bottom:9px}\n.alta .fld input,.alta .fld select{padding:13px 15px}\n.alta .fld textarea{min-height:72px}\n.alta .nota{margin-top:12px}\n.alta .ya{margin-top:12px}}\n@media(max-width:700px){.alta-c{padding:0 0 32px}\n.alta .card{max-width:none;border-radius:0;padding:48px 24px 48px}\n.alta .row{gap:0}\n.alta .fld .pie{min-height:0}\n.alta .cod #cod{letter-spacing:.08em;font-size:20px}}";
const HTML = "   <div class=\"card\" id=\"form-lado\">\n    <svg class=\"ent-ic\" width=\"92\" height=\"24\" aria-hidden=\"true\" focusable=\"false\"><use href=\"/logo.svg#nyxa\"/></svg>\n    <h2>Registra tu empresa</h2>\n\n    <div class=\"aviso-ses\" id=\"aviso-ses\" hidden>\n     <p>Has entrado como <b id=\"ses-correo\"></b>. ¿Es tu negocio?</p>\n     <div><a class=\"btn sm\" href=\"/empresas/panel/\" target=\"_top\">Ir a mi panel</a><button type=\"button\" class=\"lnk\" id=\"ses-salir\">Salir y usar otro correo</button></div>\n    </div>\n    <form id=\"f\" novalidate>\n     <!-- Trampa para robots: una persona no lo ve ni lo rellena. -->\n     <div class=\"trampa\" aria-hidden=\"true\"><label for=\"web_empresa\">No rellenes esto</label><input id=\"web_empresa\" name=\"web_empresa\" tabindex=\"-1\" autocomplete=\"off\"></div>\n     <div class=\"fld\" id=\"w-negocio\">\n      <label for=\"negocio\">Nombre del negocio</label>\n      <input id=\"negocio\" name=\"negocio\" autocomplete=\"organization\" maxlength=\"80\" required>\n      <div class=\"pie\"><small></small><div class=\"mal\" id=\"e-negocio\"></div></div>\n     </div>\n\n     <div class=\"row\">\n      <div class=\"fld\" id=\"w-sector\">\n       <label for=\"sector\">Qué ofrecéis</label>\n       <select id=\"sector\" name=\"sector\" required>\n        <option value=\"\">Elige…</option>\n        <option value=\"viajes\">Viajes y escapadas</option>\n        <option value=\"turismo\">Turismo activo</option>\n        <option value=\"catas\">Catas y bodegas</option>\n        <option value=\"talleres\">Talleres</option>\n        <option value=\"clases\">Clases y escuelas</option>\n        <option value=\"cenas\">Restaurantes y cenas</option>\n        <option value=\"ocio\">Ocio nocturno</option>\n        <option value=\"deporte\">Deporte social</option>\n        <option value=\"otra\">Otra cosa</option>\n       </select>\n       <div class=\"pie\"><small></small><div class=\"mal\" id=\"e-sector\"></div></div>\n      </div>\n      <div class=\"fld\" id=\"w-ciudad\">\n       <label for=\"ciudad\">Ciudad</label>\n       <input id=\"ciudad\" name=\"ciudad\" value=\"Valencia\" autocomplete=\"address-level2\" maxlength=\"60\" required>\n       <div class=\"pie\"><small></small><div class=\"mal\" id=\"e-ciudad\"></div></div>\n      </div>\n     </div>\n\n     <div class=\"row\">\n      <div class=\"fld\" id=\"w-email\">\n       <label for=\"email\">Email de contacto</label>\n       <input id=\"email\" name=\"email\" type=\"email\" inputmode=\"email\" autocomplete=\"email\" maxlength=\"120\" required>\n       <div class=\"pie\"><small></small><div class=\"mal\" id=\"e-email\"></div></div>\n       <button type=\"button\" class=\"sug\" id=\"sug-email\" hidden></button>\n      </div>\n      <div class=\"fld\" id=\"w-tel\">\n       <label for=\"tel\">Teléfono</label>\n       <input id=\"tel\" name=\"tel\" type=\"tel\" inputmode=\"tel\" autocomplete=\"tel\" maxlength=\"24\" required>\n       <div class=\"pie\"><small></small><div class=\"mal\" id=\"e-tel\"></div></div>\n      </div>\n     </div>\n\n     <div class=\"fld\" id=\"w-que\">\n      <label for=\"que\">Qué organizáis, en una línea</label>\n      <textarea id=\"que\" name=\"que\" maxlength=\"200\" minlength=\"10\" required\n       placeholder=\"Rutas en kayak por la Albufera, grupos de 8 personas, fines de semana.\"></textarea>\n      <div class=\"pie\"><small><span id=\"cnt\">0</span>/200</small><div class=\"mal\" id=\"e-que\"></div></div>\n     </div>\n\n     <div class=\"fld acepto\" id=\"w-acepto\">\n      <label class=\"chk\"><input type=\"checkbox\" id=\"acepto\" name=\"acepto\" required> <span>Acepto las <a href=\"/empresas/condiciones/\" target=\"_blank\" rel=\"noopener\">condiciones</a>: sin cuota, y del 10 al 18&nbsp;% por plaza vendida con NYXA.</span></label>\n      <div class=\"mal\" id=\"e-acepto\"></div>\n     </div>\n\n     <button class=\"btn enviar\" id=\"enviar\" type=\"submit\">Continuar</button>\n     <p class=\"mal mal-env\" id=\"e-enviar\" role=\"alert\"></p>\n     <p class=\"nota\">Te mandamos un código a ese correo. Cómo tratamos tus datos, en <a href=\"/privacidad\">privacidad</a>.</p>\n    </form>\n    <p class=\"ya\">¿Ya tienes cuenta? <a href=\"/empresas/panel/\" id=\"ya-entra\" target=\"_top\">Entra</a></p>\n   </div>\n\n   <div class=\"card cod\" id=\"codigo-lado\" hidden>\n    <svg class=\"ent-ic\" width=\"92\" height=\"24\" aria-hidden=\"true\" focusable=\"false\"><use href=\"/logo.svg#nyxa\"/></svg>\n    <h2>Mira tu correo</h2>\n    <p class=\"cod-txt\">Te hemos mandado un código a <b id=\"cod-email\"></b>.</p>\n    <form id=\"fcod\" novalidate>\n     <div class=\"fld\" id=\"w-cod\">\n      <label for=\"cod\">El código del correo</label>\n      <input id=\"cod\" name=\"cod\" inputmode=\"numeric\" autocomplete=\"one-time-code\" placeholder=\"El código del correo\" maxlength=\"24\" aria-describedby=\"cod-pista e-cod\">\n      <div class=\"pie\"><small id=\"cod-pista\">El asunto es «Tu código para entrar en NYXA». Si no lo ves, mira en spam.</small></div>\n      <div class=\"mal\" id=\"e-cod\" role=\"alert\"></div>\n     </div>\n     <button class=\"btn enviar\" id=\"entrar\" type=\"submit\" disabled>Entrar</button>\n    </form>\n    <div class=\"cod-mas\">\n     <button type=\"button\" class=\"lnk\" id=\"reenviar\">Reenviar código</button>\n     <button type=\"button\" class=\"lnk\" id=\"cambiar\">¿Correo equivocado? Cámbialo</button>\n    </div>\n    <p class=\"cod-ok\" id=\"cod-ok\" role=\"status\" hidden></p>\n   </div>";
window.NYXA_REGISTRO = { montar(donde, op) {
  op = op || {};
  if (!document.getElementById('reg-css')) { const st = document.createElement('style'); st.id = 'reg-css'; st.textContent = CSS; document.head.append(st); }
  donde.innerHTML = HTML;
  const $ = s => document.querySelector(s);
  const f = $('#f'), btn = $('#enviar'), C = window.NEXA || {};
  const COD = window.NYXA_CODIGO, V = window.NYXA_VALIDAR;
  const aviso = t => op.aviso ? op.aviso(t) : (window.NX && NX.toast) ? NX.toast(t) : alert(t);
  const ESPERA = 60;          // segundos entre un código y el siguiente
  const MAX_REENVIOS = 3;     // después, que mire en spam o nos escriba
  const MAX_FALLOS = 5;       // códigos mal puestos antes de pedir uno nuevo
  const MIN_MS = 3000;        // nadie rellena esto en menos de 3 s; un robot, sí
  const BORRADOR = 'nyxa_alta_borrador';
  const CONDICIONES = '2026-12-02-v3';   // versión de /empresas/condiciones/ que acepta
  const t0 = Date.now();
  const leer = k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } };
  const escribir = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  $('#que').addEventListener('input', e => $('#cnt').textContent = e.target.value.length);

  /* ── Lo escrito no se pierde: borrador en el navegador ─────────────── */
  const CAMPOS = ['negocio', 'sector', 'ciudad', 'email', 'tel', 'que'];
  const b0 = leer(BORRADOR);
  if (b0) CAMPOS.forEach(k => { if (b0[k] && $('#' + k)) $('#' + k).value = b0[k]; });
  /* El enlace de nuestros correos trae el nombre, el tipo y qué hacen, para que solo
     tenga que repasarlo y poner su correo y su teléfono (estos nunca van en el enlace). */
  try {
    const q = new URLSearchParams(location.search);
    [['negocio', 'negocio'], ['sector', 'sector'], ['que', 'que'], ['ciudad', 'ciudad']].forEach(([p, k]) => {
      const v = (q.get(p) || '').slice(0, k === 'que' ? 200 : 80);
      const el = $('#' + k);
      if (v && el && !(b0 && b0[k])) el.value = v;
    });
  } catch (e) {}
  $('#cnt').textContent = $('#que').value.length;
  f.addEventListener('input', () => {
    const b = {}; CAMPOS.forEach(k => b[k] = $('#' + k).value); escribir(BORRADOR, b);
    $('#e-enviar').textContent = '';
  });

  /* Un aviso rojo se quita en cuanto el dato queda bien, sin esperar a «Continuar» (2-ene). */
  const MAL1 = { negocio: v => V.nombre(v.trim()), sector: v => v ? '' : 'x', ciudad: v => (v.trim().length < 2 || !/\p{L}/u.test(v)) ? 'x' : '',
                 email: v => V.correo(v.trim()), tel: v => V.telefono(v.trim()), que: v => v.trim().length < 10 ? 'x' : '' };
  const alCorregir = e => {
    const k = e.target.id, w = $('#w-' + k);
    if (!w || !w.classList.contains('ko')) return;
    const bien = k === 'acepto' ? e.target.checked : (MAL1[k] && !MAL1[k](e.target.value));
    if (bien) { w.classList.remove('ko'); const m = $('#e-' + k); if (m) m.textContent = ''; }
  };
  f.addEventListener('input', alCorregir); f.addEventListener('change', alCorregir);

  const limpiar = () => {
    document.querySelectorAll('#f .mal').forEach(e => e.textContent = '');
    document.querySelectorAll('#f .fld').forEach(e => e.classList.remove('ko'));
  };
  const fallo = (c, t) => { $('#e-' + c).textContent = t; $('#w-' + c).classList.add('ko'); return false; };

  /* ── «¿Querías decir …?» ───────────────────────────────────────────── */
  let sugIgnorada = '';
  const sug = $('#sug-email');
  function mirarErrata() {
    const e = V.limpio($('#email').value).toLowerCase(), bueno = V.sugerencia(e);
    if (bueno && e !== sugIgnorada) { sug.textContent = '¿Querías decir ' + bueno + '?'; sug.dataset.bueno = bueno; sug.hidden = false; return true; }
    sug.hidden = true; return false;
  }
  $('#email').addEventListener('blur', mirarErrata);
  $('#email').addEventListener('input', () => { sug.hidden = true; });
  sug.addEventListener('click', () => {
    $('#email').value = sug.dataset.bueno; sug.hidden = true;
    $('#e-email').textContent = ''; $('#w-email').classList.remove('ko');
    f.dispatchEvent(new Event('input'));
  });

  function valida(d) {
    limpiar();
    let ok = true, m;
    if ((m = V.nombre(d.negocio)))  ok = fallo('negocio', m);
    if (!d.sectorCod)               ok = fallo('sector', 'Elige qué ofrecéis (o «Otra cosa»).');
    if (d.ciudad.length < 2 || !/\p{L}/u.test(d.ciudad)) ok = fallo('ciudad', 'Dinos la ciudad.');
    if ((m = V.correo(d.email)))    ok = fallo('email', m);
    else if (mirarErrata()) {       // errata probable: se avisa una vez; si vuelve a pulsar, sigue
      sugIgnorada = d.email;
      ok = fallo('email', 'Revisa el correo: ahí te llega el código para entrar.');
    }
    if ((m = V.telefono(d.tel)))    ok = fallo('tel', m);
    if (d.que.length < 10)          ok = fallo('que', 'Cuéntanos un poco más (mínimo 10 letras).');
    if (!d.acepto)                  ok = fallo('acepto', 'Marca la casilla para aceptar las condiciones.');
    return ok;
  }

  /* ── Guardar el contacto ───────────────────────────────────────────── */
  const enviarLead = cuerpo => fetch(C.SUPABASE_URL + '/rest/v1/leads_organizadores', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'apikey': C.SUPABASE_ANON_KEY,
      'Authorization': 'Bearer ' + C.SUPABASE_ANON_KEY,
      'Prefer': 'return=minimal'
    },
    body: JSON.stringify(cuerpo)
  });
  /* Repetido (409 / 23505) cuenta como guardado: ya lo teníamos. */
  async function yaEsta(r) {
    if (!r) return false;
    if (r.ok || r.status === 409) return true;
    try { const j = await r.clone().json(); return j && j.code === '23505'; } catch (e) { return false; }
  }
  const espera = ms => new Promise(r => setTimeout(r, ms));
  async function guardarLead(d) {
    const con = { que_organiza: d.sector + ' · ' + d.que, nombre_negocio: d.negocio, telefono: d.tel,
                  ciudad: d.ciudad, origen: 'web_empresas', email: d.email };
    for (let i = 0; i < 2; i++) {               // un reintento si falla la red
      let r = null;
      try { r = await enviarLead(con); } catch (e) {}
      if (await yaEsta(r)) return 'ok';
      if (r && r.status >= 400 && r.status < 500) {
        /* Si la columna email aún no estuviera en producción, se reenvía con
           el correo dentro del texto, antes que perder el contacto. */
        const sin = { ...con, que_organiza: con.que_organiza + ' · Email: ' + d.email }; delete sin.email;
        let r2 = null;
        try { r2 = await enviarLead(sin); } catch (e) {}
        return (await yaEsta(r2)) ? 'ok' : 'ko';
      }
      if (i === 0) await espera(1200);
    }
    return 'sin-red';
  }

  /* ── Supabase ──────────────────────────────────────────────────────── */
  /* El cliente se crea al usarlo, con `fetch` resuelto en cada llamada: guarda
     la sesión en el localStorage de este origen, que es el que lee el panel. */
  let _sb = null;
  const sb = () => {
    if (_sb) return _sb;
    if (!window.supabase || !C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) return null;
    _sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
      global: { fetch: (...a) => window.fetch(...a) }
    });
    return _sb;
  };
  const esRed = e => /failed to fetch|networkerror|load failed|network/i.test(String((e && e.message) || e || ''));
  const esLimite = e => e && (Number(e.status) === 429 || /rate.?limit|security purposes|after \d+ seconds/i.test(String(e.message || '') + ' ' + String(e.code || '')));

  async function pedirCodigo(email) {
    const cli = sb();
    if (!cli) return { ok: false, motivo: 'No podemos mandarte el código ahora. Escríbenos a hola@holanyxa.com.' };
    try {
      const { error } = await cli.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true, emailRedirectTo: location.origin + '/empresas/panel/' }
      });
      if (error) return { ok: false, red: esRed(error), limite: esLimite(error), motivo: COD.humano(error, 'enviar') };
      return { ok: true };
    } catch (e) {
      return { ok: false, red: true, motivo: COD.humano(e, 'enviar') };
    }
  }

  /* ── Ya hay una sesión en este navegador ───────────────────────────── */
  (async () => {
    const cli = sb(); if (!cli) return;
    let ses = null;
    try { ({ data: { session: ses } } = await cli.auth.getSession()); } catch (e) {}   // local, no llama a nadie
    const correoSes = ses && ses.user && ses.user.email;
    if (!correoSes) return;
    $('#ses-correo').textContent = correoSes;
    $('#aviso-ses').hidden = false;
  })();
  $('#ses-salir').addEventListener('click', async () => {
    const cli = sb();
    try { await cli.auth.signOut({ scope: 'local' }); } catch (e) {}
    $('#aviso-ses').hidden = true;
    const e = $('#email'); e.focus();
    aviso('Has salido. Escribe el correo de tu negocio.');
  });

  /* ── La tarjeta del código ─────────────────────────────────────────── */
  let correo = '', reloj = null, reenvios = 0, fallos = 0, tInicio = 0;
  const campo = $('#cod'), entrar = $('#entrar'), reenviar = $('#reenviar');
  COD.casillas(campo);
  const errCod = t => { $('#e-cod').textContent = t || ''; $('#w-cod').classList.toggle('ko', !!t); };

  function cuentaAtras(seg) {
    clearInterval(reloj);
    if (reenvios >= MAX_REENVIOS) {
      reenviar.disabled = true; reenviar.textContent = 'Ya te hemos mandado varios códigos';
      return;
    }
    let n = seg;
    const pinta = () => {
      if (n <= 0) { clearInterval(reloj); reenviar.disabled = false; reenviar.textContent = 'Reenviar código'; return; }
      reenviar.disabled = true; reenviar.textContent = 'Reenviar código (' + n + ' s)'; n--;
    };
    pinta(); reloj = setInterval(pinta, 1000);
  }

  function aCodigo(email, motivo, seg) {
    correo = email; fallos = 0; tInicio = Date.now();
    $('#cod-email').textContent = email;
    $('#cod-ok').hidden = true;
    campo.value = ''; campo.disabled = false; entrar.disabled = true; entrar.textContent = 'Entrar'; errCod(motivo || '');
    $('#form-lado').hidden = true;
    $('#codigo-lado').hidden = false;
    cuentaAtras(seg || ESPERA);
    if (op.alCodigo) op.alCodigo();
    setTimeout(() => campo.focus({ preventScroll: true }), 50);
  }

  campo.addEventListener('input', () => {
    const d = COD.limpiar(campo.value);
    // Si lo pegan con espacios, guiones o texto, se queda solo con las cifras.
    if (/\D/.test(campo.value)) campo.value = d;
    if (fallos >= MAX_FALLOS) { entrar.disabled = true; return; }   // el aviso se queda hasta pedir otro
    errCod('');
    entrar.disabled = d.length < COD.MINIMO;
    if (d.length === COD.LARGO) $('#fcod').requestSubmit();
  });

  /* Después de entrar: ¿esta cuenta ya existía? ¿ya tenía negocio? */
  async function queHay(cli, user) {
    const out = { negocio: false, cuentaVieja: false };
    try {
      const { data } = await cli.rpc('panel_datos');
      out.negocio = !!(data && !data.sin_negocio && data.negocio);
    } catch (e) {}
    const creada = user && user.created_at ? Date.parse(user.created_at) : NaN;
    out.cuentaVieja = !isNaN(creada) && creada < t0 - 5 * 60 * 1000;   // existía antes de abrir esta página
    return out;
  }

  let comprobando = false;
  $('#fcod').addEventListener('submit', async ev => {
    ev.preventDefault();
    if (comprobando) return;
    if (fallos >= MAX_FALLOS) { errCod('Demasiados intentos con este código. Pide uno nuevo con «Reenviar código».'); return; }
    const token = COD.limpiar(campo.value);
    if (token.length < COD.MINIMO) { errCod('Escribe el código entero, tal como llega en el correo.'); campo.focus(); return; }
    const cli = sb();
    if (!cli) { errCod('No podemos comprobarlo ahora. Escríbenos a hola@holanyxa.com.'); return; }
    comprobando = true; entrar.disabled = true; entrar.textContent = 'Comprobando…';
    let error = null, data = null;
    try { ({ data, error } = await cli.auth.verifyOtp({ email: correo, token, type: 'email' })); }
    catch (e) { error = e; }
    if (error) {
      comprobando = false;
      if (!esRed(error) && !esLimite(error)) fallos++;
      entrar.textContent = 'Entrar';
      if (fallos >= MAX_FALLOS) {
        entrar.disabled = true;
        errCod('Demasiados intentos con este código. Pide uno nuevo con «Reenviar código».');
        if (!reenviar.disabled || reenvios < MAX_REENVIOS) { clearInterval(reloj); reenviar.disabled = false; reenviar.textContent = 'Reenviar código'; }
      } else { entrar.disabled = false; if (!esRed(error) && !esLimite(error)) { campo.value = ''; entrar.disabled = true; }   // casillas vacías para escribir el bueno
        errCod(COD.humano(error, 'comprobar')); campo.focus(); }
      return;
    }
    try { localStorage.removeItem(BORRADOR); } catch (e) {}
    entrar.textContent = 'Dentro.';
    const q = await queHay(cli, data && data.user);
    let msj = '';
    if (q.negocio) msj = 'Ya tienes cuenta. Te llevamos a tu panel.';
    else if (q.cuentaVieja) msj = 'Este correo ya tiene cuenta en la app de NYXA. Usarás la misma cuenta para tu negocio.';
    try { if (msj) sessionStorage.setItem('nyxa_aviso_panel', msj); } catch (e) {}
    if (msj) { $('#cod-ok').textContent = msj; $('#cod-ok').hidden = false; await espera(1800); }
    if (op.alTerminar) op.alTerminar();
    else location.href = '/empresas/panel/';
  });
  if (op.alEntrar) $('#ya-entra').addEventListener('click', e => { e.preventDefault(); op.alEntrar(); });

  reenviar.addEventListener('click', async () => {
    if (reenviar.disabled || !correo) return;
    if (reenvios >= MAX_REENVIOS) return;
    reenviar.disabled = true; reenviar.textContent = 'Enviando…';
    if (leadPendiente) { const st = await guardarLead(leadPendiente); if (st === 'ok') leadPendiente = null; }
    const r = await pedirCodigo(correo);
    if (r.ok) {
      reenvios++; fallos = 0; campo.disabled = false; errCod('');
      aviso('Código nuevo enviado a ' + correo);
      if (reenvios >= MAX_REENVIOS) errCod('Si no te llega, mira en spam o escríbenos a hola@holanyxa.com.');
      cuentaAtras(ESPERA);
    } else { errCod(r.motivo); cuentaAtras(r.limite ? ESPERA : 15); }
  });

  const alFormulario = () => {
    $('#codigo-lado').hidden = true;
    $('#form-lado').hidden = false;
    btn.disabled = false; btn.textContent = 'Continuar';
  };
  $('#cambiar').addEventListener('click', () => {
    clearInterval(reloj); reenvios = 0;
    if (op.alCambiar) op.alCambiar(); else alFormulario();
    const e = $('#email'); e.focus(); e.select();
  });
  /* Para «atrás» y «adelante» del navegador: del código al formulario y al revés, sin perder nada de lo escrito. */
  const pieza = { ver(cual) {
    if (cual === 'codigo' && correo) { $('#form-lado').hidden = true; $('#codigo-lado').hidden = false; }
    else alFormulario();
  } };

  /* ── Enviar el formulario ──────────────────────────────────────────── */
  let enviando = false, leadPendiente = null;
  f.addEventListener('submit', async ev => {
    ev.preventDefault();
    if (enviando) return;                           // sin dobles envíos
    $('#e-enviar').textContent = '';
    const sel = $('#sector');
    const d = {
      negocio: V.limpio($('#negocio').value).slice(0, 80),
      sector: sel.selectedOptions[0] ? sel.selectedOptions[0].text : '',
      sectorCod: sel.value,
      ciudad: V.limpio($('#ciudad').value).slice(0, 60),
      email: V.limpio($('#email').value).toLowerCase(),
      tel: $('#tel').value, que: V.limpio($('#que').value).slice(0, 200),
      acepto: $('#acepto').checked
    };
    if (!valida(d)) { document.querySelector('.fld.ko')?.scrollIntoView({block:'center',behavior:'smooth'}); return; }
    d.tel = V.telefonoNormal(d.tel);
    $('#tel').value = d.tel;

    /* Robots: la casilla trampa, o rellenarlo todo en menos de 3 segundos. A
       la trampa no se le dice nada (no se envía nada); a la prisa, sí. */
    if ($('#web_empresa').value) { aCodigo(d.email, ''); return; }
    /* Fallo 56: con el formulario relleno solo (enlace de nuestro correo o el navegador) se pulsaba antes de 3 s y salía
       «Vas muy rápido». Ahora no se dice nada: se espera lo que falte y se envía. La casilla trampa sigue parando a los robots. */
    const falta = MIN_MS - (Date.now() - t0);
    if (falta > 0) { enviando = true; btn.disabled = true; await new Promise(r => setTimeout(r, falta)); enviando = false; btn.disabled = false; }

    if (!C.SUPABASE_URL || !C.SUPABASE_ANON_KEY) {
      $('#e-enviar').textContent = 'No podemos enviarlo ahora. Escríbenos a hola@holanyxa.com.'; return;
    }

    /* Antes de enviar nada, lo escrito queda guardado: para el panel (que no
       se lo vuelva a pedir) y por si se corta la red. `e` sirve para no
       usarlo con otra cuenta en el mismo equipo. */
    escribir('nyxa_alta_v1', { n: d.negocio, s: d.sectorCod, c: d.ciudad, e: d.email, t: d.tel, d: d.que, at: Date.now(),
                               cond: { v: CONDICIONES, at: new Date().toISOString() } });

    enviando = true; btn.disabled = true;
    const antes = btn.textContent;
    btn.textContent = 'Enviando…';
    const listo = () => { enviando = false; btn.disabled = false; btn.textContent = antes; };

    const st = await guardarLead(d);
    leadPendiente = st === 'ok' ? null : d;
    if (st !== 'ok') console.warn('[NYXA] el contacto no se guardó (' + st + '); se reintenta al reenviar el código.');

    const env = await pedirCodigo(d.email);
    if (env.ok) { listo(); aCodigo(d.email, ''); return; }
    if (env.limite) { listo(); aCodigo(d.email, env.motivo); return; }   // probablemente ya tiene uno en el correo
    listo();
    $('#e-enviar').textContent = (env.red
      ? 'No hay conexión. Lo que has escrito está guardado: vuelve a pulsar cuando tengas red.'
      : env.motivo + ' Lo que has escrito está guardado.');
  });
  return pieza;
} };
})();
