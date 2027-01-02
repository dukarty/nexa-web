/* ═══════════════════════════════════════════════════
   NEXA — configuración

   Este es el ÚNICO archivo que tienes que tocar.
   Pega aquí los dos valores de Supabase y guarda.
   No hace falta abrir ningún otro archivo.
   ═══════════════════════════════════════════════════ */

window.NEXA = {

  // Proyecto: nexa-produccion (organización NEXA)
  SUPABASE_URL: "https://vjpgyxwhobshwaotmwzf.supabase.co",

  // Publishable key. Está pensada para vivir en el navegador:
  // con la RLS de la tabla waitlist solo puede AÑADIR un email.
  // No puede leer la lista, ni borrarla, ni tocar el resto de tablas.
  SUPABASE_ANON_KEY: "sb_publishable_rmJ7LK0fhSZTJsOUUzOZ3A_bnY-bQ9-",

  // 3. La tabla. Déjalo así salvo que la llames de otra forma.
  TABLA: "waitlist",

  // 4. ¿Se pueden dar de alta empresas NUEVAS? Reabierto el 30-dic-2026.
  // Una empresa nueva crea su cuenta y su ficha, pero NO publica nada hasta que NYXA la verifica
  // (lo frena el servidor en crear_plan_negocio). En false, el panel no crea cuentas ni fichas.
  ALTA_EMPRESAS_ABIERTA: true,

  // 5. ¿Está abierto el panel por dentro? (2-ene-2027)
  // En false no entra NINGUNA empresa, tampoco las verificadas: ven «Tu empresa ya está en NYXA».
  // En true entran las verificadas, y las demás ven «Estamos verificando tu empresa».
  PANEL_EMPRESAS_ABIERTO: false,

};

/* Mientras estos campos estén vacíos, el formulario sigue funcionando:
   muestra "Estás dentro" y escribe el email en la consola del navegador.
   Así puedes enseñar la web hoy, aunque no tengas backend todavía. */
