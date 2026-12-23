/* eslint-disable */
// Local development proxy, auto-loaded by Create React App's dev server.
//
// The browser calls the SAME-ORIGIN path `/gemini/...` (no key). This Node
// process forwards it to the Gemini API and injects the key from the
// server-side GEMINI_API_KEY env var — so the secret never enters the browser
// bundle, never appears in a URL, and is never seen by any client-side proxy.
//
// This mirrors the production GCP proxy: in prod you deploy the same idea as a
// Cloud Run / Cloud Function service and point REACT_APP_GEMINI_PROXY_URL at it.
const { createProxyMiddleware } = require('http-proxy-middleware');

// Accept either name so an existing .env with REACT_APP_GEMINI_API_KEY just works.
const getKey = () => process.env.GEMINI_API_KEY || process.env.REACT_APP_GEMINI_API_KEY;

module.exports = function (app) {
  // Fail fast with a clear message if the key is missing.
  app.use('/gemini', (req, res, next) => {
    if (!getKey()) {
      res.status(500).json({
        error: 'No Gemini API key on the dev server.',
        details: 'Set GEMINI_API_KEY (or REACT_APP_GEMINI_API_KEY) in .env and restart `npm start`.',
      });
      return;
    }
    next();
  });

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
};
