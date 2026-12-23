# OrbitMATCH — Interactive Document Validation

A demo that validates a batch of trade documents against a selected customer's
policy. The user uploads documents (or loads a sample set), picks a customer,
and the app reads the documents with **Google Gemini** and returns an
Approved / Rejected decision with per-rule findings and extracted fields.

## Flow

1. **Upload documents** — drag-and-drop or browse (PDF / images). Multiple files.
2. **Select customer** — each customer has its own required-document list and
   policy rules (`src/data/customers.ts`).
3. **Run validation** — the documents + the customer's policy are sent to Gemini,
   which reads each document and evaluates every rule.
4. **Results** — overall verdict, per-rule pass/fail with evidence, the fields
   the model extracted, and an inline document viewer.

## How Gemini is called

The browser **never** holds the API key. It always calls a same-origin `/gemini`
path, and a server injects the key before forwarding to Google. The client code
(`src/services/gemini.ts`) is identical in dev and prod — only the server that
handles `/gemini` differs:

- **Local dev** → `src/setupProxy.js` (runs inside the CRA dev server).
- **Production** → `server.js` (the Express server in the container).

Optional: `REACT_APP_GEMINI_MODEL` (default `gemini-2.5-flash`).

### Local development

```bash
cp .env.example .env.local      # set GEMINI_API_KEY=... (no REACT_APP_ prefix)
npm start
```

The dev proxy reads the key server-side, so it stays out of the browser bundle.
`setupProxy.js` is only loaded at startup, so restart `npm start` after adding it.

## Deploying to Cloud Run

The `Dockerfile` builds the app and runs `server.js`, which serves the static
build **and** proxies `/gemini` to Google with the key from the `GEMINI_API_KEY`
env var. The key is supplied at runtime, never baked into the image.

From the project root (with the gcloud CLI installed and a project selected):

```bash
gcloud run deploy doc-validator \
  --source . \
  --region us-central1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY=YOUR_KEY
```

`gcloud run deploy --source .` uses the `Dockerfile`. Cloud Run sets `$PORT`
(8080), which `server.js` honours. For a real key, prefer a secret:

```bash
# Store the key once
echo -n "YOUR_KEY" | gcloud secrets create gemini-api-key --data-file=-
# Reference it at deploy time instead of --set-env-vars
gcloud run deploy doc-validator --source . --region us-central1 \
  --allow-unauthenticated \
  --set-secrets GEMINI_API_KEY=gemini-api-key:latest
```

To build/run the container locally:

```bash
docker build -t doc-validator .
docker run -p 8080:8080 -e GEMINI_API_KEY=YOUR_KEY doc-validator
# open http://localhost:8080
```

## Sample documents

Pre-built, fully fictional document sets live in `public/sample-docs/`. Each set
is designed to pass or fail its customer's policy and can be loaded from the UI
with one click (see `src/data/sampleSets.ts`). They contain no real customer data.

## Available scripts

- `npm start` — run the dev server at http://localhost:3000
- `npm run build` — production build
- `npm run deploy` — build and publish to the `gh-pages` branch
