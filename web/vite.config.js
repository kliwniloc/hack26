import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { charityCatalogPath, charityCatalogSource, validateCharityCatalog } from './src/charity-catalog.js';

const here = dirname(fileURLToPath(import.meta.url));
const catalogFile = resolve(here, charityCatalogSource);
const readCatalog = async () => validateCharityCatalog(JSON.parse(await readFile(catalogFile, 'utf8')));
const pluginManifest = resolve(here, '../plugins/attention/.claude-plugin/plugin.json');
const thumbnailSource = resolve(here, '../docs/devpost-thumbnail.png');
const shareImagePath = 'share-preview.png';

// The charity catalog is the plugin's file: serve it in dev, copy it into builds.
const charityCatalog = {
  name: 'charity-catalog',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      if (!req.url?.split('?')[0].endsWith(`/${charityCatalogPath}`)) return next();
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(await readCatalog()));
    });
  },
  async writeBundle({ dir }) {
    await readCatalog();
    await mkdir(join(dir, dirname(charityCatalogPath)), { recursive: true });
    await copyFile(catalogFile, join(dir, charityCatalogPath));
  },
};

// Serve direct links on plain static hosting, without rewrite rules.
const staticPages = {
  name: 'static-pages',
  apply: 'build',
  async writeBundle({ dir }) {
    const shell = join(dir, 'index.html');
    const [html, { charities }, manifest, thumbnail] = await Promise.all([
      readFile(shell, 'utf8'),
      readCatalog(),
      readFile(pluginManifest, 'utf8'),
      readFile(thumbnailSource),
    ]);
    const routes = ['docs', 'install', 'donate', ...charities.map(({ id }) => `donate/${id}`)];
    // Only the homepage gets the share card. Crawlers can read it without running Svelte.
    const homepage = new URL(JSON.parse(manifest).homepage);
    const image = new URL(shareImagePath, homepage);
    // The PNG's IHDR stores its width and height at offsets 16 and 20.
    const shareTags = `    <meta property="og:type" content="website" />
    <meta property="og:title" content="Attention is all They need." />
    <meta property="og:description" content="Give back as you build. Turn your Claude Code usage into reminders to donate." />
    <meta property="og:url" content="${homepage.href}" />
    <meta property="og:image" content="${image.href}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="${thumbnail.readUInt32BE(16)}" />
    <meta property="og:image:height" content="${thumbnail.readUInt32BE(20)}" />
    <meta property="og:image:alt" content="Attention is all They need. Give back as you build. The title sits above a pixel-art lake and cabin." />
`;
    await Promise.all([
      writeFile(shell, html.replace('  </head>', `${shareTags}  </head>`)),
      writeFile(join(dir, shareImagePath), thumbnail),
      ...routes.map(async (route) => {
        const page = join(dir, route);
        await mkdir(page, { recursive: true });
        await writeFile(join(page, 'index.html'), html);
      }),
    ]);
  },
};

export default defineConfig({
  plugins: [svelte(), charityCatalog, staticPages],
  // The website imports a few of the plugin's own modules (the status line card).
  server: { fs: { allow: [here, resolve(here, '../plugins/attention')] } },
});
