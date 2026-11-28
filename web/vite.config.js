import { copyFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { defineConfig } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { charities } from './src/charities.js';

// Serve donation deep links on plain static hosting, without rewrite rules.
const donationPages = {
  name: 'static-donation-pages',
  apply: 'build',
  async writeBundle({ dir }) {
    const shell = join(dir, 'index.html');
    await Promise.all(['', ...charities.map(({ id }) => id)].map(async (id) => {
      const page = join(dir, 'donate', id);
      await mkdir(page, { recursive: true });
      await copyFile(shell, join(page, 'index.html'));
    }));
  },
};

export default defineConfig({ plugins: [svelte(), donationPages] });
