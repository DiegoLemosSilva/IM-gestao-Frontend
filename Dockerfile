# Etapa 1: gera as telas (Angular)
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

# Etapa 2: entrega as telas com nginx e repassa /api para a API (API_URL)
FROM nginx:1.27-alpine

# O nginx substitui ${API_URL}, ${API_HOST} e ${PORT} neste modelo ao iniciar.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
# Script que calcula API_HOST a partir de API_URL (.envsh é lido com "source" pelo entrypoint)
COPY docker-entrypoint.d/15-api-host.envsh /docker-entrypoint.d/15-api-host.envsh
RUN chmod +x /docker-entrypoint.d/15-api-host.envsh
COPY --from=build /app/dist/mensageria/browser /usr/share/nginx/html

# Só estas variáveis são substituídas no modelo (preserva $uri, $remote_addr etc.)
ENV NGINX_ENVSUBST_FILTER="^(API_URL|API_HOST|PORT)$"
ENV PORT=8080
# API de produção (sem barra no final). Sobrescreva com -e API_URL=... ou no painel do Render.
ENV API_URL=https://im-gestao.martircontabil.com.br

EXPOSE 8080
