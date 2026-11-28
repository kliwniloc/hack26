import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { charityCatalogPath, charityCatalogSource, validateCharityCatalog } from './src/charity-catalog.js';

const here = dirname(fileURLToPath(import.meta.url));
const catalogFile = resolve(here, charityCatalogSource);
const readCatalog = async () => validateCharityCatalog(JSON.parse(await readFile(catalogFile, 'utf8')));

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
    const { charities } = await readCatalog();
    const routes = ['docs', 'install', 'donate', ...charities.map(({ id }) => `donate/${id}`)];
    await Promise.all(routes.map(async (route) => {
      const page = join(dir, route);
      await mkdir(page, { recursive: true });
      await copyFile(shell, join(page, 'index.html'));
    }));
  },
};

export default defineConfig({
  plugins: [svelte(), charityCatalog, staticPages],
  // The website imports a few of the plugin's own modules (the status line card).
  server: { fs: { allow: [here, resolve(here, '../plugins/attention')] } },
});
