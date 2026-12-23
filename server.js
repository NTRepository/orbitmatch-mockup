// Production server for Cloud Run.
//
// One container does two jobs:
//   1. Serves the built React app (./build).
//   2. Proxies /gemini/* to the Gemini API, injecting the key server-side from
//      the GEMINI_API_KEY env var — the browser calls the same-origin /gemini
//      path, so no key is ever in the bundle and there is no CORS.
//
// This is the production twin of src/setupProxy.js (used in local dev). The
// client code is identical in both environments.
const path = require('path');
const express = require('express');
const { createProxyMiddleware } = require('http-proxy-middleware');

const app = express();
const PORT = process.env.PORT || 8080; // Cloud Run provides PORT.

const getKey = () => process.env.GEMINI_API_KEY || process.env.REACT_APP_GEMINI_API_KEY;

// Fail fast with a clear message if the key is missing.
app.use('/gemini', (req, res, next) => {
  if (!getKey()) {
    res.status(500).json({
      error: 'GEMINI_API_KEY is not set on the server.',
      details: 'Set it as a Cloud Run environment variable (or secret) and redeploy.',
    });
    return;
  }
  next();
});

// Proxy to Google, adding the key as a header (never a URL param).
app.use(
  '/gemini',
  createProxyMiddleware({
    target: 'https://generativelanguage.googleapis.com',
    changeOrigin: true,
    pathRewrite: { '^/gemini': '' },
    onProxyReq: (proxyReq) => {
      proxyReq.setHeader('x-goog-api-key', getKey());
    },
    onError: (err, req, res) => {
      res.writeHead(502, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Gemini proxy error', details: err.message }));
    },
  })
);

// Serve the built static app.
const buildDir = path.join(__dirname, 'build');
app.use(express.static(buildDir));

// SPA fallback: send index.html for any other route.
app.get('*', (req, res) => {
  res.sendFile(path.join(buildDir, 'index.html'));
});

app.listen(PORT, () => {
  // eslint-disable-next-line no-console
  console.log(`doc-validator listening on port ${PORT}`);
});
