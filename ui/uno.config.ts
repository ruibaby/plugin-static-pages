import presetHaloDesignTokens from '@halo-dev/design-tokens/unocss';
import { defineConfig, presetWind4, transformerCompileClass } from 'unocss';

export default defineConfig({
  presets: [
    presetWind4({
      dark: {
        dark: '[data-theme="dark"]',
      },
      variablePrefix: 'static-pages-',
      preflights: {
        reset: false,
      },
    }),
    presetHaloDesignTokens({ preset: 'wind4' }),
  ],
  transformers: [transformerCompileClass()],
  outputToCssLayers: {
    cssLayerName: (layer) => `halo-plugins.static-pages.${layer}`,
  },
});
