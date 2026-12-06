import path from 'node:path';
import express, { Router } from 'express';
import { openApiDocument } from '../docs/openapi';

/**
 * Development-only API documentation.
 *
 * Swagger UI assets are served from the installed package (not a CDN), so the
 * page works offline and satisfies helmet's default `script-src 'self'` CSP.
 */
const router = Router();

router.get('/openapi.json', (_req, res) => {
  res.json(openApiDocument);
});

// Served as a file so helmet's script-src 'self' CSP needs no inline exception.
router.get('/swagger-init.js', (_req, res) => {
  res.type('application/javascript').send(`
window.ui = SwaggerUIBundle({
  url: '/api/docs/openapi.json',
  dom_id: '#swagger-ui',
  deepLinking: true,
});
`);
});

router.get('/', (_req, res) => {
  res.type('html').send(`<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Golden Crust API — docs</title>
    <link rel="stylesheet" href="/api/docs/swagger-ui.css" />
  </head>
  <body>
    <div id="swagger-ui"></div>
    <script src="/api/docs/swagger-ui-bundle.js"></script>
    <script src="/api/docs/swagger-init.js"></script>
  </body>
</html>`);
});

// Static assets last so `/` renders directly instead of redirecting to `/`.
const swaggerDist = path.dirname(require.resolve('swagger-ui-dist/package.json'));
router.use(express.static(swaggerDist));

export default router;
