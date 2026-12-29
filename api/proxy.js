/**
 * Proxy para a API (Vercel Function, formato clássico Node).
 *
 * As telas chamam /api/v1/... no próprio domínio. O vercel.json reescreve essas chamadas
 * para esta função, que repassa para API_URL de servidor para servidor, SEM o cabeçalho
 * Origin. Assim a API não aplica a lista de sites autorizados (CORS) e nada muda nela.
 *
 * Variável de ambiente (Vercel > Settings > Environment Variables):
 *   API_URL = https://im-gestao.martircontabil.com.br   (sem barra no final)
 */

const ALVO = (process.env.API_URL || 'https://im-gestao.martircontabil.com.br').replace(/\/+$/, '');

// Cabeçalhos que não devem ser repassados à API.
const NAO_REPASSAR_REQUISICAO = new Set([
  'host', 'origin', 'referer', 'connection', 'content-length', 'accept-encoding',
  'x-forwarded-host', 'x-forwarded-proto', 'x-forwarded-port', 'x-forwarded-for', 'x-real-ip',
]);

// Cabeçalhos da resposta que o runtime recalcula.
const NAO_REPASSAR_RESPOSTA = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection']);

async function lerCorpo(req) {
  const partes = [];
  for await (const parte of req) partes.push(typeof parte === 'string' ? Buffer.from(parte) : parte);
  return Buffer.concat(partes);
}

module.exports = async function handler(req, res) {
  try {
    const url = new URL(req.url, 'http://localhost');
    const caminho = url.searchParams.get('path') || '';
    url.searchParams.delete('path');
    const consulta = url.searchParams.toString();
    const destino = `${ALVO}/api/v1/${caminho}${consulta ? `?${consulta}` : ''}`;

    const cabecalhos = {};
    for (const [nome, valor] of Object.entries(req.headers)) {
      const chave = nome.toLowerCase();
      if (NAO_REPASSAR_REQUISICAO.has(chave) || chave.startsWith('x-vercel-')) continue;
      cabecalhos[nome] = Array.isArray(valor) ? valor.join(', ') : valor;
    }

    const comCorpo = req.method !== 'GET' && req.method !== 'HEAD';
    const resposta = await fetch(destino, {
      method: req.method,
      headers: cabecalhos,
      body: comCorpo ? await lerCorpo(req) : undefined,
      redirect: 'manual',
    });

    res.statusCode = resposta.status;
    resposta.headers.forEach((valor, nome) => {
      if (!NAO_REPASSAR_RESPOSTA.has(nome.toLowerCase())) res.setHeader(nome, valor);
    });
    res.end(Buffer.from(await resposta.arrayBuffer()));
  } catch (erro) {
    console.error('Falha no proxy da API:', erro);
    res.statusCode = 502;
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify({ title: 'API indisponível', detail: 'Não foi possível falar com a API.', status: 502 }));
  }
};
