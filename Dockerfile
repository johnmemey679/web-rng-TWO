# Production image: TanStack Start SSR + nitro node-server output.
FROM node:26-alpine AS build
WORKDIR /app
RUN echo "os-refresh 2026-12-08" && apk upgrade --no-cache
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:26-alpine AS runtime
WORKDIR /app
RUN echo "os-refresh 2026-12-08" && apk upgrade --no-cache
ENV NODE_ENV=production \
    HOST=0.0.0.0 \
    PORT=3000
COPY --from=build --chown=node:node /app/.output ./.output
USER node
EXPOSE 3000
CMD ["node", ".output/server/index.mjs"]
