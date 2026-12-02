FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
# Backend URLs are baked in at build time (the browser calls them directly).
ARG NEST_URL=http://localhost:3000
ARG SPRING_URL=http://localhost:8080
RUN sed -i "s|http://localhost:3000|${NEST_URL}|; s|http://localhost:8080|${SPRING_URL}|" src/environments/environment.prod.ts \
 && sed -i "s|__NEST_URL__|${NEST_URL}|; s|__SPRING_URL__|${SPRING_URL}|" security-headers.conf
RUN npx ng build --configuration production

FROM nginx:1.31-alpine AS runner
# Pull in fixed OS packages (curl, busybox, openssl, ...) that the base image may lag behind on.
RUN apk upgrade --no-cache
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/security-headers.conf /etc/nginx/security-headers.conf
COPY --from=builder /app/dist/frontend-angular/browser /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
