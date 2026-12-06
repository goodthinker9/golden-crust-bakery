/**
 * Lighthouse CI: builds are served by `vite preview` so SPA routes resolve.
 * Scores are asserted on mobile emulation (Lighthouse's default), which is the
 * stricter case for a content site.
 */
module.exports = {
  ci: {
    collect: {
      startServerCommand:
        'npm run preview --workspace=client -- --host 127.0.0.1 --port 4173 --strictPort',
      startServerReadyPattern: 'Local:',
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
