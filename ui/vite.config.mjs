import { viteConfig } from '@halo-dev/ui-plugin-bundler-kit/vite';
import path from 'node:path';
import UnoCSS from 'unocss/vite';
import Icons from 'unplugin-icons/vite';
import Markdown from 'unplugin-vue-markdown/vite';

import Shiki from '@shikijs/markdown-it';

function haloPluginCssLayer() {
  const globalAtRules = new Set([
    'charset',
    'font-face',
    'import',
    'keyframes',
    '-webkit-keyframes',
    'layer',
    'namespace',
    'property',
  ]);

  return {
    postcssPlugin: 'halo-plugin-css-layer',
    Once(root, { AtRule }) {
      const unlayered = root.nodes.filter(
        (node) =>
          node.type === 'rule' ||
          (node.type === 'atrule' &&
            node.nodes &&
            !globalAtRules.has(node.name.toLowerCase()))
      );

      if (unlayered.length === 0) {
        return;
      }

      const layer = new AtRule({
        name: 'layer',
        params: 'halo-plugins.static-pages.vendor',
      });

      layer.append(unlayered);
      root.append(layer);
    },
  };
}

export default viteConfig({
  format: 'esm',
  targetHaloVersion: '2.28.0',
  vue: {
    include: [/\.vue$/, /\.md$/],
  },
  vite: {
    css: {
      postcss: {
        plugins: [haloPluginCssLayer()],
      },
    },
    resolve: {
      alias: {
        '@': path.resolve(import.meta.dirname, 'src'),
      },
    },
    plugins: [
      Icons({
        compiler: 'vue3',
      }),
      UnoCSS({
        mode: 'vue-scoped',
      }),
      Markdown({
        async markdownItSetup(md) {
          md.use(await Shiki({ theme: 'github-dark' }));
        },
      }),
    ],
  },
});
