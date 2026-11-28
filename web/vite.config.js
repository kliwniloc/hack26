import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { charityCatalogPath, validateCharityCatalog } from './src/charity-catalog.js';

// Serve direct links on plain static hosting, without rewrite rules.
const staticPages = {
  name: 'static-pages',
  apply: 'build',
  async writeBundle({ dir }) {
    const shell = join(dir, 'index.html');
    const catalog = JSON.parse(await readFile(join(dir, charityCatalogPath), 'utf8'));
    const { charities } = validateCharityCatalog(catalog);
    const routes = ['docs', 'install', 'donate', ...charities.map(({ id }) => `donate/${id}`)];
    await Promise.all(routes.map(async (route) => {
      const page = join(dir, route);
      await mkdir(page, { recursive: true });
      await copyFile(shell, join(page, 'index.html'));
    }));
  },
};

export default defineConfig({ plugins: [svelte(), staticPages] });
