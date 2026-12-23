# syntax=docker/dockerfile:1

# ---- Build stage: compile the React app ----
FROM node:20-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- Runtime stage: a slim server that serves the build + proxies Gemini ----
FROM node:20-slim AS runtime
WORKDIR /app
ENV NODE_ENV=production
# Only the two runtime deps (no react-scripts) — keeps the image small.
RUN npm install --omit=dev --no-fund --no-audit express@4.22.3 http-proxy-middleware@2.0.12
COPY --from=build /app/build ./build
COPY server.js ./
# Cloud Run sends traffic to $PORT (defaults to 8080); server.js honours it.
EXPOSE 8080
CMD ["node", "server.js"]
