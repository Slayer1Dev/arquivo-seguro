// Servidor estático mínimo para as páginas de teste. Uso: node teste/servidor.mjs [porta]
// Tudo em teste/iscas/ sai como anexo, para disparar um download de verdade.
// Com "?lento=1", a isca é entregue pela metade e o resto só depois de 20 s: assim o
// download ainda está em andamento quando a extensão tenta pausá-lo.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = fileURLToPath(new URL('..', import.meta.url));
const tipos = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.png': 'image/png', '.json': 'application/json' };

export function iniciarServidor(porta = 4173) {
  const pendentes = new Set();
  const servidor = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    const caminho = normalize(decodeURIComponent(url.pathname));
    const arquivo = join(raiz, caminho === '\\' || caminho === '/' ? 'teste/simulacao.html' : caminho);
    if (!arquivo.startsWith(raiz)) { res.writeHead(403).end(); return; }
    try {
      const dados = await readFile(arquivo);
      const cabecalhos = { 'content-type': tipos[extname(arquivo)] || 'application/octet-stream' };
      if (!caminho.replace(/\\/g, '/').includes('/iscas/')) { res.writeHead(200, cabecalhos).end(dados); return; }
      cabecalhos['content-type'] = 'application/octet-stream';
      cabecalhos['content-disposition'] = 'attachment; filename="' + arquivo.split(/[\\/]/).pop() + '"';
      cabecalhos['content-length'] = dados.length;
      // Sem isso o Chrome espera mais bytes para adivinhar o tipo e só cria o download no fim.
      cabecalhos['x-content-type-options'] = 'nosniff';
      res.writeHead(200, cabecalhos);
      if (!url.searchParams.has('lento') || dados.length < 2) { res.end(dados); return; }
      const metade = Math.floor(dados.length / 2);
      res.write(dados.subarray(0, metade));
      const timer = setTimeout(() => { pendentes.delete(timer); res.end(dados.subarray(metade)); }, 20_000);
      pendentes.add(timer);
      res.on('close', () => { clearTimeout(timer); pendentes.delete(timer); });
    } catch (e) {
      res.writeHead(404).end('não encontrado');
    }
  });
  return new Promise((resolver) => servidor.listen(porta, '127.0.0.1', () => resolver({
    url: 'http://127.0.0.1:' + servidor.address().port,
    fechar: () => new Promise((fim) => {
      for (const timer of pendentes) clearTimeout(timer);
      servidor.closeAllConnections();
      servidor.close(() => fim());
    })
  })));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const { url } = await iniciarServidor(Number(process.argv[2]) || 4173);
  console.log(url + '/teste/simulacao.html');
  console.log(url + '/teste/baixar.html');
}
