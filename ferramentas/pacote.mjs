// Monta dist/arquivo-seguro-<versão>.zip com a pasta extensao/ (manifest.json na raiz do zip).
// Sem dependências: escreve o formato ZIP direto, com deflate do zlib e datas fixas,
// para o mesmo código gerar sempre o mesmo arquivo.
// Uso: node ferramentas/pacote.mjs
import { readFileSync, readdirSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const pasta = join(raiz, 'extensao');
const manifesto = JSON.parse(readFileSync(join(pasta, 'manifest.json'), 'utf8'));
const pacote = JSON.parse(readFileSync(join(raiz, 'package.json'), 'utf8'));
if (manifesto.version !== pacote.version) {
  console.error('Versões diferentes: manifest.json ' + manifesto.version + ', package.json ' + pacote.version);
  process.exit(1);
}

const TABELA = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(dados) {
  let c = 0xffffffff;
  for (const byte of dados) c = TABELA[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function listar(dir) {
  return readdirSync(dir).sort().flatMap((nome) => {
    const caminho = join(dir, nome);
    return statSync(caminho).isDirectory() ? listar(caminho) : [caminho];
  });
}

// 01/01/2026 00:00 no formato de data do DOS.
const HORA_DOS = 0;
const DATA_DOS = ((2026 - 1980) << 9) | (1 << 5) | 1;

const locais = [];
const centrais = [];
let deslocamento = 0;
for (const caminho of listar(pasta)) {
  const nome = Buffer.from(relative(pasta, caminho).split(sep).join('/'), 'utf8');
  const dados = readFileSync(caminho);
  const comprimido = deflateRawSync(dados, { level: 9 });
  const usarDeflate = comprimido.length < dados.length;
  const corpo = usarDeflate ? comprimido : dados;
  const crc = crc32(dados);

  const local = Buffer.alloc(30);
  local.writeUInt32LE(0x04034b50, 0);
  local.writeUInt16LE(20, 4);
  local.writeUInt16LE(0x0800, 6); // nomes em UTF-8
  local.writeUInt16LE(usarDeflate ? 8 : 0, 8);
  local.writeUInt16LE(HORA_DOS, 10);
  local.writeUInt16LE(DATA_DOS, 12);
  local.writeUInt32LE(crc, 14);
  local.writeUInt32LE(corpo.length, 18);
  local.writeUInt32LE(dados.length, 22);
  local.writeUInt16LE(nome.length, 26);
  local.writeUInt16LE(0, 28);
  locais.push(local, nome, corpo);

  const central = Buffer.alloc(46);
  central.writeUInt32LE(0x02014b50, 0);
  central.writeUInt16LE(20, 4);
  central.writeUInt16LE(20, 6);
  central.writeUInt16LE(0x0800, 8);
  central.writeUInt16LE(usarDeflate ? 8 : 0, 10);
  central.writeUInt16LE(HORA_DOS, 12);
  central.writeUInt16LE(DATA_DOS, 14);
  central.writeUInt32LE(crc, 16);
  central.writeUInt32LE(corpo.length, 20);
  central.writeUInt32LE(dados.length, 24);
  central.writeUInt16LE(nome.length, 28);
  central.writeUInt32LE(deslocamento, 42);
  centrais.push(central, nome);
  deslocamento += local.length + nome.length + corpo.length;
}

const tamanhoCentral = centrais.reduce((soma, b) => soma + b.length, 0);
const fim = Buffer.alloc(22);
fim.writeUInt32LE(0x06054b50, 0);
fim.writeUInt16LE(centrais.length / 2, 8);
fim.writeUInt16LE(centrais.length / 2, 10);
fim.writeUInt32LE(tamanhoCentral, 12);
fim.writeUInt32LE(deslocamento, 16);

const zip = Buffer.concat([...locais, ...centrais, fim]);
mkdirSync(join(raiz, 'dist'), { recursive: true });
const destino = join(raiz, 'dist', 'arquivo-seguro-' + manifesto.version + '.zip');
writeFileSync(destino, zip);
const sha = createHash('sha256').update(zip).digest('hex');
writeFileSync(destino + '.sha256', sha + '  ' + 'arquivo-seguro-' + manifesto.version + '.zip\n');
console.log(relative(raiz, destino) + ' · ' + centrais.length / 2 + ' arquivos · ' + zip.length + ' bytes');
console.log('SHA-256 ' + sha);
