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
          (node.type === 'atrule' && node.nodes && !globalAtRules.has(node.name.toLowerCase()))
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

const animationKeywords = new Set([
  'none',
  'infinite',
  'normal',
  'reverse',
  'alternate',
  'alternate-reverse',
  'forwards',
  'backwards',
  'both',
  'running',
  'paused',
  'linear',
  'ease',
  'ease-in',
  'ease-out',
  'ease-in-out',
  'step-start',
  'step-end',
  'initial',
  'inherit',
  'unset',
  'revert',
  'revert-layer',
]);

function prefixAnimationNames(value) {
  let result = '';
  let token = '';
  let depth = 0;

  const flushToken = (separator = '') => {
    if (token) {
      const isAnimatedValue =
        !animationKeywords.has(token) &&
        !/^[+-]?(?:\d*\.)?\d+(?:ms|s)?$/i.test(token) &&
        !token.startsWith('static-pages-');
      result += isAnimatedValue ? `static-pages-${token}` : token;
      token = '';
    }
    result += separator;
  };

  for (const char of value) {
    if (char === '(') {
      if (depth === 0) {
        result += token;
        token = '';
      } else {
        token += char;
      }
      depth += 1;
      result += char;
    } else if (char === ')') {
      depth = Math.max(0, depth - 1);
      result += char;
    } else if (depth > 0) {
      result += char;
    } else if (char === ',' || /\s/.test(char)) {
      flushToken(char);
    } else {
      token += char;
    }
  }

  flushToken();
  return result;
}

function haloPluginKeyframeNames() {
  return {
    postcssPlugin: 'halo-plugin-keyframe-names',
    AtRule(atRule) {
      if (!/^(?:-(?:webkit|moz|ms|o)-)?keyframes$/i.test(atRule.name)) {
        return;
      }

      const name = atRule.params.trim();
      if (name && !name.startsWith('static-pages-')) {
        atRule.params = `static-pages-${name}`;
      }
    },
    Declaration(decl) {
      if (/^(?:-(?:webkit|moz|ms|o)-)?animation(?:-name)?$/i.test(decl.prop)) {
        decl.value = prefixAnimationNames(decl.value);
      }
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
        plugins: [haloPluginCssLayer(), haloPluginKeyframeNames()],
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
