// Proxy do `npm start`. Usa a variável API_URL, como o Docker/Render.
// Sem API_URL, aponta para a API de produção.
// Para usar a API local: API_URL=http://localhost:8083 npm start
const alvo = (process.env.API_URL || 'https://im-gestao.martircontabil.com.br').replace(/\/+$/, '');

module.exports = {
  '/api': {
    target: alvo,
    secure: true,
    changeOrigin: true,
    // Remove o Origin: a API trata como chamada de servidor para servidor (sem CORS)
    headers: { Origin: '' },
    on: {
      proxyReq: (proxyReq) => {
        proxyReq.removeHeader('origin');
        proxyReq.removeHeader('referer');
      },
    },
  },
};
