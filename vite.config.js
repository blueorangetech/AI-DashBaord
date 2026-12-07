import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { DEFAULT_SITE_URL, PAGE_META } from './config/pageMeta.js';

function escapeAttr(str = '') {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function buildMetaBlock(routePath, meta, siteUrl) {
  const baseUrl = siteUrl.replace(/\/+$/, '');
  const fullUrl = routePath === '/' ? `${baseUrl}/` : `${baseUrl}${routePath}`;
  const fullImage = meta.image.startsWith('http')
    ? meta.image
    : `${baseUrl}${meta.image.startsWith('/') ? '' : '/'}${meta.image}`;

  return [
    `<meta name="description" content="${escapeAttr(meta.description)}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:site_name" content="블루오렌지 대시보드" />`,
    `<meta property="og:title" content="${escapeAttr(meta.title)}" />`,
    `<meta property="og:description" content="${escapeAttr(meta.description)}" />`,
    `<meta property="og:image" content="${escapeAttr(fullImage)}" />`,
    `<meta property="og:url" content="${escapeAttr(fullUrl)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${escapeAttr(meta.title)}" />`,
    `<meta name="twitter:description" content="${escapeAttr(meta.description)}" />`,
    `<meta name="twitter:image" content="${escapeAttr(fullImage)}" />`,
  ].join('\n    ');
}

function injectPageMeta(html, routePath, meta, siteUrl) {
  const metaBlock = buildMetaBlock(routePath, meta, siteUrl);
  const withTitle = html.replace(/<title>[\s\S]*?<\/title>/i, `<title>${escapeAttr(meta.title)}</title>`);
  const cleaned = withTitle.replace(/\s*<!-- OG_META_START -->[\s\S]*?<!-- OG_META_END -->/g, '');
  return cleaned.replace(
    /<\/head>/i,
    `    <!-- OG_META_START -->\n    ${metaBlock}\n    <!-- OG_META_END -->\n  </head>`
  );
}

function perRouteOgPlugin(siteUrl) {
  let outDir = 'dist';
  return {
    name: 'boweb-per-route-og',
    configResolved(config) {
      outDir = config.build.outDir || 'dist';
    },
    transformIndexHtml(html) {
      return injectPageMeta(html, '/', PAGE_META['/'], siteUrl);
    },
    closeBundle() {
      const distPath = path.resolve(process.cwd(), outDir);
      const rootHtmlPath = path.join(distPath, 'index.html');
      if (!fs.existsSync(rootHtmlPath)) return;

      const baseHtml = fs.readFileSync(rootHtmlPath, 'utf-8');
      Object.entries(PAGE_META).forEach(([routePath, meta]) => {
        if (routePath === '/') return;
        const cleanSlug = routePath.replace(/^\/+|\/+$/g, '');
        if (!cleanSlug) return;
        const targetFile = path.join(distPath, `${cleanSlug}.html`);
        fs.mkdirSync(path.dirname(targetFile), { recursive: true });
        fs.writeFileSync(targetFile, injectPageMeta(baseHtml, routePath, meta, siteUrl), 'utf-8');
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const siteUrl = env.VITE_SITE_URL || DEFAULT_SITE_URL;

  return {
    plugins: [react(), perRouteOgPlugin(siteUrl)],
    server: {
      proxy: {
        '/api': {
          target: 'http://localhost:8000',
          changeOrigin: true,
        },
      },
    },
  };
});
