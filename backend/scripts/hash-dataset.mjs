// Reproduce el hash canónico del dataset horario-quebrada.
// Uso: node backend/scripts/hash-dataset.mjs backend/src/data/horario-quebrada.js
// El hash es sobre el default export ya importado (claves ordenadas en forma
// recursiva, arrays en su orden): no depende del fin de línea ni del formato
// del archivo. Se recalcula sobre copias LF y CRLF para demostrarlo.
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { hashCanonico } from '../src/transporte/fuente.js';

const archivo = process.argv[2];
if (!archivo) {
  console.error('uso: node scripts/hash-dataset.mjs <ruta-al-dataset.js>');
  process.exit(1);
}

const url = pathToFileURL(archivo).href;
const { default: dataset } = await import(url);
const hash = hashCanonico(dataset);
console.log(`${hash}  ${archivo}`);

const dir = mkdtempSync(join(tmpdir(), 'hq-dataset-'));
try {
  const bytes = readFileSync(archivo, 'utf8').replace(/\r\n/g, '\n');
  const copiaLf = join(dir, 'dataset-lf.js');
  const copiaCrlf = join(dir, 'dataset-crlf.js');
  writeFileSync(copiaLf, bytes, 'utf8');
  writeFileSync(copiaCrlf, bytes.replace(/\n/g, '\r\n'), 'utf8');
  for (const [etiqueta, copia] of [['LF', copiaLf], ['CRLF', copiaCrlf]]) {
    const { default: copiaDataset } = await import(`${pathToFileURL(copia).href}?v=${etiqueta}`);
    const hashCopia = hashCanonico(copiaDataset);
    console.log(`${hashCopia}  copia ${etiqueta}${hashCopia === hash ? '' : '  (DISTINTO)'}`);
    if (hashCopia !== hash) process.exitCode = 1;
  }
} finally {
  rmSync(dir, { recursive: true, force: true });
}
