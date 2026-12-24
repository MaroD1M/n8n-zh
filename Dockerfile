# syntax=docker/dockerfile:1.7
ARG BASE_IMAGE=ghcr.io/n8n-io/n8n:2.50.20

FROM ${BASE_IMAGE} AS base-ui
RUN mkdir -p /tmp/export && cp -RL /usr/local/lib/node_modules/n8n/node_modules/n8n-editor-ui/dist /tmp/export/editor-ui-dist

FROM node:24-bookworm-slim AS prepare
ARG NPM_REGISTRY=https://registry.npmjs.org
ENV NPM_REGISTRY=${NPM_REGISTRY}
WORKDIR /src
COPY package.json upstream.json config.json ./
COPY scripts ./scripts
COPY catalog ./catalog
COPY locales ./locales
COPY --from=base-ui /tmp/export/editor-ui-dist /src/base-editor-ui-dist
RUN node scripts/build.mjs --from-dist /src/base-editor-ui-dist --out-dir /out

FROM ${BASE_IMAGE}
ARG SOURCE_URL=https://github.com/MaroD1M/n8n-zh
LABEL org.opencontainers.image.title="n8n 简体中文版"
LABEL org.opencontainers.image.description="基于官方 n8n 镜像的第三方简体中文构建，非官方项目"
LABEL org.opencontainers.image.source="${SOURCE_URL}"
LABEL org.opencontainers.image.licenses="Sustainable Use License (n8n), MIT (n8n-zh scripts and translations)"
ENV N8N_DEFAULT_LOCALE=zh-CN

COPY --from=prepare /out /tmp/out
COPY NOTICE.md /usr/local/lib/node_modules/n8n/NOTICE-n8n-zh.md

USER root
RUN set -eu; \
    UI=/usr/local/lib/node_modules/n8n/node_modules/n8n-editor-ui/dist; \
    rm -rf "$UI"; \
    mkdir -p "$(dirname "$UI")"; \
    mv /tmp/out/editor-ui/dist "$UI"; \
    if [ -f /tmp/out/node-params/nodes-base.json ] && [ -f /tmp/out/node-params/langchain.json ]; then \
      cp /tmp/out/node-params/nodes-base.json /usr/local/lib/node_modules/n8n/node_modules/n8n-nodes-base/dist/types/nodes.json; \
      cp /tmp/out/node-params/langchain.json /usr/local/lib/node_modules/n8n/node_modules/@n8n/n8n-nodes-langchain/dist/types/nodes.json; \
      chmod -R a+rX /usr/local/lib/node_modules/n8n/node_modules/n8n-nodes-base/dist/types/nodes.json /usr/local/lib/node_modules/n8n/node_modules/@n8n/n8n-nodes-langchain/dist/types/nodes.json; \
    fi; \
    rm -rf /tmp/out; \
    chmod -R a+rX "$UI"

USER node
