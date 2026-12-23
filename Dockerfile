# syntax=docker/dockerfile:1

# ---- Build stage: compile the React app ----
FROM node:20-slim AS build
WORKDIR /app
# Keep the Cloud Build worker from OOMing / failing on lint warnings:
#  - no source maps (pdfjs-dist is large; sourcemaps are a big memory hog)
#  - CI=false so CRA never treats warnings as errors
#  - give Node a larger heap for the webpack/terser pass
ENV CI=false \
    GENERATE_SOURCEMAP=false \
    NODE_OPTIONS=--max-old-space-size=4096
COPY package.json package-lock.json ./
# Use `npm install`, not `npm ci`: the lock can disagree across npm versions
# (local npm vs the image's npm), and `npm ci` hard-fails on any drift. `npm
# install` reconciles and proceeds — reliable for this deploy.
RUN npm install --no-audit --no-fund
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
