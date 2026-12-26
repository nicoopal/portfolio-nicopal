/* Récords del arcade. Siempre se guardan en este navegador; con NUBE en true, además se comparten
   entre todos los visitantes por Firestore (REST, sin SDK). Las reglas están en firestore.rules. */
const NUBE = true;
const API = 'https://firestore.googleapis.com/v1/projects/portfolio-nicopal/databases/(default)/documents', CLAVE = 'AIzaSyCcle3sGhXwCAm0mwHt2ZN5zkAhwBgbX74';
export const BASE = [['SUM', 100000], ['IVA', 60000], ['PDF', 30000], ['CSV', 15000], ['TMP', 6000]];

/* Iniciales que no van, en español y en inglés. Antes de comparar se deshacen los disfraces (S3X, 5EX, FVK). */
const NO = new Set(('SEX SXO SEC ASS AZZ CUM TIT DIK DIC COK COC CUN CNT KNT FUK FUC FCK FKU FUQ FAG FGT NIG NGR NGA KKK NAZ NZI SSS HTL KYS KIL DIE WTF STF PIS PUS PEE POO SHT SHI BCH BTC HOE HOR SLT WHR RAP PED PDO PDF_ JAP JEW GOK SPC XXX THC LSD MDM MET HIV SID ' +
  'PUT PTA PTO PUA PIJ PJA PIT PTE PNE PEN VAG VRG VER_ CUL CLO ANO ORT OGT OJT TET TTA MRD MRA MIE CAC CKA CGR CAG COG GAR CNC CON_ CCH CHO_ HDP HPT HJP LPM LCT LRC FOR_ FRR TRO TRL PAJ PJR MMG MAM SOB ZRR PRR PND PDJ MGL MOG NEG SUD BOL_ GIL VIO MTA MAT_').split(/\s+/).filter((s) => s && !s.endsWith('_')));
const NUM = /^(420|666|88.|.88|69.|.69|14[48]|911)$/;
const A = { 0: 'O', 1: 'I', 2: 'Z', 3: 'E', 4: 'A', 5: 'S', 6: 'G', 7: 'T', 8: 'B', 9: 'G' };
export function vale(s) {
  s = String(s).toUpperCase(); if (!/^[A-ZÑ0-9]{3}$/.test(s) || NUM.test(s)) return false;
  const a = s.replace(/\d/g, (d) => A[d]).replace(/Ñ/g, 'N'), formas = [a, a.replace(/V/g, 'U'), a.replace(/K/g, 'C'), a.replace(/C/g, 'K'), a.replace(/Z/g, 'S'), s.replace(/1/g, 'L').replace(/\d/g, (d) => A[d]), a.replace(/V/g, 'U').replace(/K/g, 'C')]; return !formas.some((f) => NO.has(f));
}
const limpia = (t) => (Array.isArray(t) ? t : []).filter((r) => Array.isArray(r) && vale(r[0]) && Number.isInteger(r[1]) && r[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
const completa = (t) => limpia([...t, ...BASE.filter((b) => !t.some((r) => r[0] === b[0] && r[1] === b[1]))]);
export const local = () => { try { return completa(limpia(JSON.parse(localStorage.getItem('casa-arcade')))); } catch (e) { return BASE.slice(); } };
export async function traer() {
  if (!NUBE) return null;
  try {
    const r = await fetch(`${API}:runQuery?key=${CLAVE}`, { method: 'POST', body: JSON.stringify({ structuredQuery: { from: [{ collectionId: 'records' }], orderBy: [{ field: { fieldPath: 'p' }, direction: 'DESCENDING' }], limit: 12 } }) }); if (!r.ok) return null;
    return completa((await r.json()).filter((d) => d.document).map(({ document: { fields: f } }) => [f.n.stringValue, +f.p.integerValue]));
  } catch (e) { return null; }
}
export async function guardar(n, p) {
  if (!vale(n)) return; const t = completa([...local(), [n, p]]); try { localStorage.setItem('casa-arcade', JSON.stringify(t)); } catch (e) { /* sin storage */ }
  if (!NUBE) return; const id = Array.from(crypto.getRandomValues(new Uint8Array(15)), (b) => (b % 36).toString(36)).join('');
  try { await fetch(`${API}:commit?key=${CLAVE}`, { method: 'POST', body: JSON.stringify({ writes: [{ update: { name: `projects/portfolio-nicopal/databases/(default)/documents/records/${id}`, fields: { n: { stringValue: n }, p: { integerValue: String(p) } } }, updateTransforms: [{ fieldPath: 't', setToServerValue: 'REQUEST_TIME' }] }] }) }); } catch (e) { /* queda el local */ }
}
export const _NO = NO;
