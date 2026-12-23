import { defineConfig } from 'vite';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = import.meta.dirname;
const read = (file) => readFileSync(resolve(root, file), 'utf8');
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// Small includes, so shared parts and the resume are written once.
const includes = {
  name: 'includes',
  transformIndexHtml: {
    order: 'pre',
    handler(html, { path }) {
      const page = path.split('/').pop() || 'index.html';
      const done = html
        .replace(/<!-- header:(.*?)\|(.*?)\|(.*?) -->/, (_, brand, label, href) => read('src/partials/header.html')
          .replace('{brand}', brand).replace('{label}', label).replace('{href}', href).replace(`<a href="./${page}">`, `<a href="./${page}" aria-current="page">`))
        .replace('<!-- footer -->', () => read('src/partials/footer.html'))
        .replace('<!-- resume -->', () => read('docs/resume.html').match(/<body>([\s\S]*)<\/body>/)[1])
        .replace(/<!-- code:([\w-]+) -->/g, (_, name) => escape(read(`src/snippets/${name}.txt`)));
      // 404.html is served at any address, so its links can't be relative.
      return page === '404.html' ? done.replaceAll('href="./', 'href="/Website/') : done;
    },
  },
};

const pages = ['index', 'gradian', 'kiln', 'argus', 'vortex', 'voiceguard', 'shooter', 'dashboard', 'resume', '404'];

export default defineConfig({
  base: '/Website/', // GitHub Pages serves the site from this path
  plugins: [includes],
  build: {
    rollupOptions: { input: Object.fromEntries(pages.map((name) => [name, resolve(root, `${name}.html`)])) },
  },
});
