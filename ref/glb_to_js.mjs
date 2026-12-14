// Converte um modelo .glb num módulo JS com os dados em base64, para o jogo
// carregar sob demanda sem baixar arquivo binário à parte.
// Uso: node ref/glb_to_js.mjs ref/models/jet.glb src/assets/models/jet.js
import { readFileSync, writeFileSync } from 'node:fs';
const [src, out] = process.argv.slice(2);
const b64 = readFileSync(src).toString('base64');
writeFileSync(out, `// Gerado por ref/glb_to_js.mjs a partir de ${src}. Não editar à mão.\nexport default '${b64}';\n`);
console.log(out, Math.round(b64.length / 1024), 'KB');
