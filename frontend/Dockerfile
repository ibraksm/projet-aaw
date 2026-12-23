FROM node:26-bookworm-slim AS base

WORKDIR /home/node
USER node

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
EXPOSE 5173

FROM base AS development
ENV NODE_ENV=development
HEALTHCHECK --interval=10s --timeout=3s --start-period=10s CMD ["node", "-e", "fetch('http://127.0.0.1:5173/').then(r => { if (!r.ok) process.exit(1) }).catch(() => process.exit(1))"]
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--strictPort"]

FROM base AS build
RUN npm run build

FROM caddy:2-alpine AS production
COPY Caddyfile /etc/caddy/Caddyfile
COPY --from=build /home/node/dist /srv
EXPOSE 5173
HEALTHCHECK --interval=10s --timeout=3s --start-period=5s CMD ["wget", "-q", "--spider", "http://127.0.0.1:5173/"]
