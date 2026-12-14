#!/usr/bin/env node
/**
 * HISTORIAL DE LOS TEXTOS LEGALES (ADRIAN 14-dic). Lo lanza .github/workflows/legal-versions.yml cuando llega a main
 * un cambio en un texto legal. Para cada texto que ha cambiado:
 *   1. congela una copia de la versión nueva en legal/v/<doc>-<AAAA-MM-DD>.html (con una franja «versión antigua»);
 *   2. rehace la lista legal/versiones.html con todas las copias;
 *   3. apunta la versión en la base de NYXA (public.registrar_version_legal, migración 20270501100000 de NEXA-APP),
 *      y la app avisa sola según el nivel.
 *
 * El nivel sale del mensaje del cambio (el título del PR al juntar):
 *   [aceptar] → ventana que hay que aceptar (se aplica a los 15 días; hasta entonces, solo aviso)
 *   [aviso]   → aviso una vez («Hemos actualizado…»)
 *   nada      → solo historial, sin avisar a nadie (una coma, una errata)
 * Una línea «Resumen: …» en el mensaje es lo que lee la gente en el aviso (opcional, corta).
 *
 * Uso: node scripts/legal-versions.mjs <commit-anterior> <commit-nuevo>
 * Variables: LEGAL_VERSIONS_URL (https://<proyecto>.supabase.co), LEGAL_VERSIONS_ANON_KEY, LEGAL_VERSIONS_SECRET.
 * Sin ellas (o con DRY_RUN=1) congela las copias y no escribe en la base.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs';
import { createHash } from 'node:crypto';

export const TEXTOS = {
  'privacidad.html': { doc: 'privacidad', nombre: 'Política de privacidad', url: 'https://holanyxa.com/privacidad' },
  'terminos.html': { doc: 'terminos', nombre: 'Términos de uso', url: 'https://holanyxa.com/terminos' },
  'cookies.html': { doc: 'cookies', nombre: 'Política de cookies', url: 'https://holanyxa.com/cookies' },
  'aviso-legal.html': { doc: 'aviso_legal', nombre: 'Aviso legal', url: 'https://holanyxa.com/aviso-legal' },
  'empresas/condiciones/index.html': { doc: 'empresas', nombre: 'Condiciones para empresas', url: 'https://holanyxa.com/empresas/condiciones/' },
};
const DIR = 'legal/v';

export function nivelDe(mensaje = '') {
  if (/\[aceptar\]/i.test(mensaje)) return 'aceptar';
  if (/\[aviso\]/i.test(mensaje)) return 'aviso';
  return 'sin_aviso';
}
export function resumenDe(mensaje = '') {
  const m = mensaje.match(/^\s*Resumen:\s*(.+)$/im);
  return m ? m[1].trim().slice(0, 200) : null;
}
/** La fecha de hoy en Madrid, AAAA-MM-DD: es el nombre de la versión. */
export function hoyMadrid(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
const fechaLarga = (v) => new Date(`${v}T12:00:00Z`).toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

/** La copia congelada: la misma página, sin indexar, con una franja arriba que lleva a la versión de ahora. */
export function congelar(html, { nombre, url }, version) {
  const franja = `<div class="version-antigua" style="background:#0A0C11;color:#fff;padding:12px 16px;text-align:center;font:600 15px/1.4 'Plus Jakarta Sans',system-ui,sans-serif">`
    + `Copia de la ${nombre} publicada el ${fechaLarga(version)}. <a href="${url}" style="color:#fff;text-decoration:underline">Ver la versión de ahora</a> · `
    + `<a href="/legal/versiones" style="color:#fff;text-decoration:underline">Todas las versiones</a></div>`;
  return html
    .replace(/<head>/i, '<head>\n<meta name="robots" content="noindex">')
    .replace(/(<body[^>]*>)/i, `$1\n${franja}`);
}

export function listaVersiones(ficheros) {
  const porDoc = {};
  for (const f of ficheros) {
    const m = f.match(/^([a-z_]+)-(\d{4}-\d{2}-\d{2})\.html$/);
    if (m) (porDoc[m[1]] ||= []).push(m[2]);
  }
  const bloques = Object.values(TEXTOS).filter((t) => porDoc[t.doc]).map((t) => {
    const vs = porDoc[t.doc].sort().reverse();
    const filas = vs.map((v, i) => `<li><a href="/legal/v/${t.doc}-${v}">${fechaLarga(v)}</a>${i === 0 ? ' · la de ahora' : ''}</li>`).join('\n');
    return `<h2>${t.nombre}</h2>\n<p><a href="${t.url}">Leer la versión de ahora</a></p>\n<ul>\n${filas}\n</ul>`;
  }).join('\n');
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Versiones de los textos legales · NYXA</title>
<meta name="description" content="Todas las versiones publicadas de los textos legales de NYXA, con su fecha.">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/legal.css"><link rel="stylesheet" href="/marca.css">
</head><body class="legal"><main class="w" role="main">
<h1>Versiones de los textos legales</h1>
<p class="fecha">Cada vez que cambiamos un texto, guardamos aquí una copia con su fecha.</p>
${bloques}
</main></body></html>
`;
}

async function apuntar(fila) {
  const { LEGAL_VERSIONS_URL: url, LEGAL_VERSIONS_ANON_KEY: key, LEGAL_VERSIONS_SECRET: secreto, DRY_RUN } = process.env;
  if (DRY_RUN || !url || !key || !secreto) { console.log('  (sin escribir en la base)', JSON.stringify(fila)); return; }
  const r = await fetch(`${url.replace(/\/$/, '')}/rest/v1/rpc/registrar_version_legal`, {
    method: 'POST',
    headers: { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_secret: secreto, ...Object.fromEntries(Object.entries(fila).map(([k, v]) => [`p_${k}`, v])) }),
  });
  const texto = await r.text();
  if (!r.ok) throw new Error(`la base dijo ${r.status}: ${texto}`);
  console.log('  apuntada en la base:', texto);
}

async function main() {
  const [antes, ahora = 'HEAD'] = process.argv.slice(2);
  const git = (...a) => execFileSync('git', a, { encoding: 'utf8' }).trim();
  const vacio = !antes || /^0+$/.test(antes);
  const cambiados = vacio ? Object.keys(TEXTOS)
    : git('diff', '--name-only', antes, ahora, '--', ...Object.keys(TEXTOS)).split('\n').filter(Boolean);
  if (!cambiados.length) { console.log('Ningún texto legal ha cambiado.'); return; }
  const mensaje = git('log', '-1', '--format=%B', ahora);
  const level = nivelDe(mensaje), summary = resumenDe(mensaje), version = hoyMadrid(), commit = git('rev-parse', ahora);
  mkdirSync(DIR, { recursive: true });
  for (const f of cambiados) {
    const t = TEXTOS[f];
    const html = readFileSync(f, 'utf8');
    const archivo = `${DIR}/${t.doc}-${version}.html`;
    writeFileSync(archivo, congelar(html, t, version));
    const sha256 = createHash('sha256').update(html).digest('hex');
    console.log(`${t.nombre}: versión ${version}, nivel ${level}`);
    await apuntar({ doc: t.doc, version, level, summary, url: t.url, archive_url: `https://holanyxa.com/${archivo.replace(/\.html$/, '')}`, sha256, commit_sha: commit });
  }
  writeFileSync('legal/versiones.html', listaVersiones(readdirSync(DIR)));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e.message); process.exit(1); });
}
