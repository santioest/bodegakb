/**
 * Catálogo digital Bodega KB · sincronización con Google Sheets
 * Pega este código en Extensiones → Apps Script de tu hoja de cálculo.
 * 1) Cambia la CLAVE de abajo: es la contraseña de administrador del catálogo.
 * 2) Implementar → Nueva implementación → Aplicación web
 *    Ejecutar como: Yo · Quién tiene acceso: Cualquier usuario
 * 3) Copia la URL que termina en /exec y pégala en el catálogo (Respaldo → Sincronización).
 */
const CLAVE = 'cambia-esta-clave';
const HOJA = 'registros';
const TIPOS = {move:'Préstamo/devolución', adj:'Ajuste de piezas', note:'Comentario', cond:'Condición', removed:'Baja/restauración', added:'Material agregado'};

function hoja_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(HOJA);
  if (!sh) {
    sh = ss.insertSheet(HOJA);
    sh.appendRow(['clave', 'tipo', 'datos (no editar)', 'actualizado', 'dispositivo', 'resumen']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function salida_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Cualquiera puede leer (ver qué está prestado). Solo quien tiene la CLAVE (administrador) puede escribir.
function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.clave && p.clave !== CLAVE) return salida_({ok:false, error:'clave'});
  const admin = p.clave === CLAVE;
  const sh = hoja_();
  const n = sh.getLastRow();
  const filas = n > 1 ? sh.getRange(2, 1, n - 1, 3).getValues() : [];
  const recs = [];
  filas.forEach(function (f) {
    try { recs.push({k: f[0], kind: f[1], rec: JSON.parse(f[2])}); } catch (err) {}
  });
  return salida_({ok:true, admin: admin, recs: recs, ahora: new Date().toISOString()});
}

function doPost(e) {
  let body;
  try { body = JSON.parse(e.postData.contents); } catch (err) { return salida_({ok:false, error:'json'}); }
  if (body.clave !== CLAVE) return salida_({ok:false, error:'clave'});
  const lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    const sh = hoja_();
    const n = sh.getLastRow();
    const llaves = n > 1 ? sh.getRange(2, 1, n - 1, 3).getValues() : [];
    const idx = {};
    llaves.forEach(function (f, i) { idx[f[0]] = {fila: i + 2, datos: f[2]}; });
    const nuevas = [];
    (body.recs || []).forEach(function (r) {
      if (!r || !r.k || !r.kind || !TIPOS[r.kind]) return;
      let rec = r.rec;
      const prev = idx[r.k];
      if (prev) {
        try {
          const old = JSON.parse(prev.datos);
          if (old.void && !rec.void) rec.void = true;            // una anulación no se deshace
          if ((r.kind === 'cond' || r.kind === 'removed') && (old.ts || '') > (rec.ts || '')) return; // gana lo más reciente
        } catch (err) {}
        sh.getRange(prev.fila, 1, 1, 6).setValues([[r.k, r.kind, JSON.stringify(rec), new Date(), body.dispositivo || '', resumen_(r.kind, rec)]]);
      } else {
        nuevas.push([r.k, r.kind, JSON.stringify(rec), new Date(), body.dispositivo || '', resumen_(r.kind, rec)]);
        idx[r.k] = {fila: -1, datos: JSON.stringify(rec)};
      }
    });
    if (nuevas.length) sh.getRange(sh.getLastRow() + 1, 1, nuevas.length, 6).setValues(nuevas);
    return salida_({ok:true, guardados: (body.recs || []).length});
  } finally {
    lock.releaseLock();
  }
}

function resumen_(kind, r) {
  const t = TIPOS[kind] || kind;
  if (kind === 'move') return t + ': ' + (r.type === 'salida' ? 'salida a ' + (r.persona || '') : 'devolución') + ' · ' + (r.fecha || '') + (r.void ? ' (anulado)' : '');
  if (kind === 'note') return t + ': ' + (r.texto || '') + (r.void ? ' (borrado)' : '');
  if (kind === 'adj') return t + ': ' + r.delta + (r.void ? ' (anulado)' : '');
  if (kind === 'cond') return t + ': ' + (r.v || '');
  if (kind === 'removed') return t + ': ' + (r.on ? 'baja' : 'restaurado');
  if (kind === 'added') return t + ': ' + (r.d || '');
  return t;
}
