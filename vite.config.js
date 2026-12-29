import { defineConfig } from 'vite';

// The stylesheets are written in pixels for a phone, where 1rem is 16px. On a wide screen the root font
// size drops (base.css) and the whole page has to shrink with it, so the build turns every length into rem.
// Hairlines stay as they are, and small print shrinks less than the rest, or nobody could read it.
const trim = (n) => String(Math.round(n * 1000) / 1000);
const extra = (size) => size * 0.2 * Math.min(1, Math.max(0, 2 - size));
const scale = {
  postcssPlugin: 'scale-with-root',
  Once(root) {
    if (/(print|widget)\.css$/.test(root.source.input.file ?? '')) return;
    root.walkDecls((decl) => {
      let value = decl.value.replace(/url\([^)]*\)|(-?[\d.]+)px\b/g, (all, n) => (n && Math.abs(n) >= 4 ? `${trim(n / 16)}rem` : all));
      if (decl.prop === 'font' || decl.prop === 'font-size') {
        value = value.replace(/(?<![\w.-])([\d.]+)rem/g, (all, n) => (extra(Number(n)) > 0.004 ? `calc(${n}rem + ${trim(extra(Number(n)))} * var(--read))` : all));
      }
      decl.value = value;
    });
  },
};

// The building is one page, and every place in the town is another.
const pages = Object.fromEntries(['index', 'home', 'nursery', 'school', 'pharmacy', 'square', 'door', 'widget'].map((name) => [name, new URL(name === 'index' ? './index.html' : `./${name}/index.html`, import.meta.url).pathname.replace(/^\/(\w:)/, '$1')]));

// Relative base, so the build runs from any folder or static host.
export default defineConfig({ base: './', css: { postcss: { plugins: [scale] } }, build: { target: 'es2022', assetsInlineLimit: 2048, rollupOptions: { input: pages } } });
