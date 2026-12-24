# The site at mobileui.eduardoregis.tech. Build it from the root of the repo, since it needs the package's source:
# docker build -f example/Dockerfile .
FROM --platform=$BUILDPLATFORM node:24-slim AS build
WORKDIR /repo/example
COPY example/package.json example/package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY src ../src
COPY example .
RUN npm run build:web

FROM nginx:1-alpine-slim
COPY example/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /repo/example/dist /usr/share/nginx/html
HEALTHCHECK --interval=30s --timeout=3s --start-interval=1s --start-period=10s \
  CMD wget -q -O /dev/null http://127.0.0.1/ || exit 1
