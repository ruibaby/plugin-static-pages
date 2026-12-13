import { viteConfig } from '@halo-dev/ui-plugin-bundler-kit/vite';
import { Buffer } from 'node:buffer';
import path from 'node:path';
import UnoCSS from 'unocss/vite';
import Icons from 'unplugin-icons/vite';
import Markdown from 'unplugin-vue-markdown/vite';

import Shiki from '@shikijs/markdown-it';

function haloPluginLayerOrder() {
  const layerOrder = '@layer properties, theme, base, halo-plugins, components, utilities;';

  return {
    name: 'halo-plugin-layer-order',
    enforce: 'post',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const chunks = Object.values(bundle).filter((file) => file.type === 'chunk');
        const entry = chunks.find((chunk) => chunk.isEntry);
        const entryStyles = entry?.viteMetadata?.importedCss;

        if (!entryStyles) {
          return;
        }

        for (const oldName of [...entryStyles]) {
          const asset = bundle[oldName];

          if (!asset || asset.type !== 'asset') {
            continue;
          }

          const source = Buffer.from(asset.source).toString();

          if (!source.includes('@layer halo-plugins.') || source.startsWith(layerOrder)) {
            continue;
          }

          const referenceId = this.emitFile({
            type: 'asset',
            name: path.posix.basename(oldName).replace(/\.[a-zA-Z0-9_-]{8}\.css$/, '.css'),
            source: `${layerOrder}\n${source}`,
          });
          const newName = this.getFileName(referenceId);
          const oldBase = path.posix.basename(oldName);
          const newBase = path.posix.basename(newName);

          delete bundle[oldName];

          for (const chunk of chunks) {
            const importedCss = chunk.viteMetadata?.importedCss;

            if (importedCss?.delete(oldName)) {
              importedCss.add(newName);
            }

            if (chunk.code.includes(oldBase)) {
              chunk.code = chunk.code.replaceAll(oldBase, newBase);
            }
          }

          for (const file of Object.values(bundle)) {
            if (file.type === 'asset' && file.fileName.endsWith('ui-plugin.json')) {
              file.source = Buffer.from(file.source).toString().replace(oldBase, newBase);
            }
          }
        }
      },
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
      haloPluginLayerOrder(),
      Markdown({
        async markdownItSetup(md) {
          md.use(await Shiki({ theme: 'github-dark' }));
        },
      }),
    ],
  },
});
