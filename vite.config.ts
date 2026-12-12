import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';

// Select the book package with `BOOK=<slug>` (folder under books/).
// Defaults to the first real book found, else the committed _template.
const booksDir = path.resolve(__dirname, 'books');
const available = readdirSync(booksDir, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
  .map((d) => d.name)
  .sort();
const slug = process.env.BOOK ?? available[0] ?? '_template';
const bookDir = path.join(booksDir, slug);
if (!existsSync(path.join(bookDir, 'index.ts'))) {
  throw new Error(`Book "${slug}" not found (books/${slug}/index.ts). Available: ${available.join(', ') || '(none)'}`);
}

const meta = JSON.parse(readFileSync(path.join(bookDir, 'meta.json'), 'utf-8')) as {
  title: string;
  description: string;
};

// Fill <title>/<meta description> in index.html from books/<slug>/meta.json.
const bookHtml = {
  name: 'book-html-meta',
  transformIndexHtml: (html: string) =>
    html
      .replaceAll('%BOOK_TITLE%', meta.title)
      .replaceAll('%BOOK_DESCRIPTION%', meta.description)
      .replaceAll('%E4%B9%A1', encodeURIComponent(meta.title.charAt(0))),
};

export default defineConfig({
  plugins: [react(), tailwindcss(), bookHtml],
  publicDir: path.join(bookDir, 'public'),
  resolve: {
    alias: {
      '@engine': path.resolve(__dirname, 'src'),
      '@book': path.join(bookDir, 'index.ts'),
    },
  },
  build: { outDir: `dist/${slug}` },
  server: { host: true, port: 5173 },
});
