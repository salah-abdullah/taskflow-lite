FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:22-alpine AS runner
# Pull in fixed OS packages (busybox, openssl) that the base image may lag behind on.
RUN apk upgrade --no-cache
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
# The runtime only needs `node`; drop the package managers (and their bundled deps, which scanners flag).
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/lib/node_modules/corepack \
    /usr/local/bin/npm /usr/local/bin/npx /usr/local/bin/corepack /usr/local/bin/yarn /usr/local/bin/yarnpkg
COPY --from=builder /app/dist ./dist
# Run unprivileged (the official image ships a `node` user).
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
