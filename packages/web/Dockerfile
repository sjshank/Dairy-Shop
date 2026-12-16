# Dockerfile for building the web package of NBC-LPS-Replica-Project

# Use Node.js 24 Alpine as the base image for building the web package
FROM node:24-alpine AS builder

# what is WORKDIR ?
# WORKDIR sets the working directory inside the container. All subsequent commands will be run from this directory. 
WORKDIR /workspace

RUN corepack enable

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/web ./packages/web

RUN pnpm install --frozen-lockfile --filter @dairy/web

ARG NEXT_PUBLIC_API_BASE_URL=http://localhost:4000
ENV NEXT_PUBLIC_API_BASE_URL=$NEXT_PUBLIC_API_BASE_URL

RUN pnpm --filter @dairy/web build


# Use Nginx as the base image for serving the built web package

FROM nginx:alpine

COPY --from=builder /workspace/packages/web/out /usr/share/nginx/html/

EXPOSE 80