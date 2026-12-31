# Shocotte web（本番）
# テーマ取込・反映のためソースを残す
FROM node:26.15.1-alpine AS deps
WORKDIR /app
COPY web/package.json web/package-lock.json ./
RUN npm ci

FROM node:26.15.1-alpine AS builder
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
# next.config の rewrites 用。実行時の CORE_ORIGIN で上書きされる
ARG CORE_ORIGIN=http://127.0.0.1:8000
ENV CORE_ORIGIN=${CORE_ORIGIN}
COPY --from=deps /app/node_modules ./node_modules
COPY web/ ./
# public 配下は未追跡だと checkout に無い。後段の COPY 用に空でも作る
RUN mkdir -p public && npm run build

FROM node:26.15.1-alpine AS runner
WORKDIR /app
RUN apk add --no-cache rsync tzdata
ENV TZ=Asia/Tokyo
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000

COPY --from=builder /app/package.json /app/package-lock.json ./
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/src ./src
COPY --from=builder /app/scripts ./scripts
COPY --from=builder /app/next.config.ts ./
COPY --from=builder /app/postcss.config.mjs ./
COPY --from=builder /app/tsconfig.json ./
COPY --chmod=755 docker/run-next-with-theme-reload.sh /usr/local/bin/run-next-with-theme-reload

EXPOSE 3000
CMD ["/usr/local/bin/run-next-with-theme-reload"]
