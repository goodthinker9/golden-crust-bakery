/**
 * Lighthouse CI: the production build is served by scripts/preview-server.mjs
 * (static files, SPA fallback, /api proxied) so the audited HTML is exactly
 * what a static host sends. Scores are asserted on mobile emulation
 * (Lighthouse's default), which is the stricter case for a content site.
 */
module.exports = {
  ci: {
    collect: {
      startServerCommand: 'node scripts/preview-server.mjs',
      startServerReadyPattern: 'Local',
      url: ['http://127.0.0.1:4173/', 'http://127.0.0.1:4173/menu'],
      numberOfRuns: 1,
      settings: {
        chromeFlags: '--no-sandbox --headless=new',
      },
    },
    assert: {
      assertions: {
        'categories:performance': ['error', { minScore: 0.85 }],
        'categories:accessibility': ['error', { minScore: 0.95 }],
        'categories:seo': ['error', { minScore: 0.9 }],
        'categories:best-practices': ['warn', { minScore: 0.9 }],
      },
    },
    upload: {
      target: 'filesystem',
      outputDir: '.lighthouseci',
    },
  },
};
