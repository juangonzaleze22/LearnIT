# syntax=docker/dockerfile:1

FROM node:22-alpine AS build
RUN npm install -g pnpm@11.17.0
WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY apps/client/package.json apps/client/package.json
COPY apps/api/package.json apps/api/package.json
RUN pnpm install --frozen-lockfile --filter @learnit/client

COPY apps/client apps/client

ARG VITE_API_URL=https://api.srv2141358.hstgr.cloud/api
ENV VITE_API_URL=$VITE_API_URL

RUN pnpm --filter @learnit/client build

FROM nginx:1.27-alpine AS runner
COPY apps/client/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/client/dist /usr/share/nginx/html
EXPOSE 80
