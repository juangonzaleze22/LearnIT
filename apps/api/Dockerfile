# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
RUN npm install -g pnpm@11.17.0
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/api/package.json apps/api/package.json
COPY apps/client/package.json apps/client/package.json
RUN pnpm install --frozen-lockfile --filter @learnit/api

COPY apps/api apps/api
RUN pnpm --filter @learnit/api prisma:generate \
    && pnpm --filter @learnit/api build

FROM node:22-alpine AS runner
RUN apk add --no-cache openssl libc6-compat \
    && npm install -g pnpm@11.17.0
WORKDIR /app
ENV NODE_ENV=production

COPY --from=build /app /app

WORKDIR /app/apps/api
EXPOSE 3000

CMD ["sh", "-c", "pnpm prisma:deploy && node dist/main.js"]
