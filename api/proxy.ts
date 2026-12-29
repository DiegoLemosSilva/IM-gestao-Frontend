/**
 * Proxy para a API (Vercel Function).
 *
 * As telas chamam /api/v1/... no próprio domínio. O vercel.json reescreve essas chamadas
 * para esta função, que repassa para API_URL de servidor para servidor, SEM o cabeçalho
 * Origin. Assim a API não aplica a lista de sites autorizados (CORS) e nada muda nela.
 *
 * Variável de ambiente (Vercel > Settings > Environment Variables):
 *   API_URL = https://im-gestao.martircontabil.com.br   (sem barra no final)
 */

const ambiente = (globalThis as { process?: { env: Record<string, string | undefined> } }).process?.env ?? {};
const ALVO = (ambiente['API_URL'] || 'https://im-gestao.martircontabil.com.br').replace(/\/+$/, '');

// Cabeçalhos que não devem ser repassados à API.
const NAO_REPASSAR_REQUISICAO = new Set([
  'host', 'origin', 'referer', 'connection', 'content-length', 'accept-encoding',
  'x-forwarded-host', 'x-forwarded-proto', 'x-forwarded-port', 'x-real-ip',
]);

// Cabeçalhos da resposta que o runtime recalcula.
const NAO_REPASSAR_RESPOSTA = new Set(['content-encoding', 'content-length', 'transfer-encoding', 'connection']);

async function encaminhar(requisicao: Request): Promise<Response> {
  const url = new URL(requisicao.url);
  const caminho = url.searchParams.get('path') ?? '';
  url.searchParams.delete('path');
  const consulta = url.searchParams.toString();
  const destino = `${ALVO}/api/v1/${caminho}${consulta ? `?${consulta}` : ''}`;

  const cabecalhos = new Headers();
  requisicao.headers.forEach((valor, nome) => {
    const chave = nome.toLowerCase();
    if (NAO_REPASSAR_REQUISICAO.has(chave) || chave.startsWith('x-vercel-')) return;
    cabecalhos.set(nome, valor);
  });

  const comCorpo = requisicao.method !== 'GET' && requisicao.method !== 'HEAD';
  let resposta: Response;
  try {
    resposta = await fetch(destino, {
      method: requisicao.method,
      headers: cabecalhos,
      body: comCorpo ? await requisicao.arrayBuffer() : undefined,
      redirect: 'manual',
    });
  } catch {
    return Response.json(
      { title: 'API indisponível', detail: 'Não foi possível falar com a API.', status: 502 },
      { status: 502 },
    );
  }

  const saida = new Headers();
  resposta.headers.forEach((valor, nome) => {
    if (!NAO_REPASSAR_RESPOSTA.has(nome.toLowerCase())) saida.set(nome, valor);
  });
  return new Response(resposta.body, { status: resposta.status, headers: saida });
}

export const GET = encaminhar;
export const POST = encaminhar;
export const PUT = encaminhar;
export const PATCH = encaminhar;
export const DELETE = encaminhar;
export const OPTIONS = encaminhar;
