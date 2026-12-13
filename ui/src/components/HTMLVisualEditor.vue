<script lang="ts" setup>
// grapesjs
import grapesjs, { type Editor } from 'grapesjs';

// grapesjs plugins
import grapesjsBlocksBasic from 'grapesjs-blocks-basic';
import grapesjsPresetWebpage, { type PluginOptions } from 'grapesjs-preset-webpage';
// @ts-ignore
import grapesjsPluginForms from 'grapesjs-plugin-forms';
// @ts-ignore
import grapesjsTabs from 'grapesjs-tabs';

import { onMounted, onUnmounted, shallowRef, watch } from 'vue';

const props = withDefaults(defineProps<{ modelValue: string }>(), {
  modelValue: '',
});

const emit = defineEmits<{
  (event: 'update:modelValue', value: string): void;
}>();

const presetWebpagePlugin =
  (grapesjsPresetWebpage as unknown as { default?: typeof grapesjsPresetWebpage }).default ??
  grapesjsPresetWebpage;

const haloPresetWebpage = (editor: Editor, options: PluginOptions) =>
  presetWebpagePlugin(editor, { ...options, useCustomTheme: false });

const editor = shallowRef<Editor | undefined>();

watch(
  () => props.modelValue,
  (value) => {
    const editorContent = editor.value?.getHtml();

    if (value === editorContent) {
      return;
    }

    editor.value?.setComponents(value);
  },
  {
    immediate: true,
  }
);

onMounted(() => {
  editor.value = grapesjs.init({
    // Indicate where to init the editor. You can also pass an HTMLElement
    container: '#gjs',
    // Get the content for the canvas directly from the element
    // As an alternative we could use: `components: '<h1>Hello World Component!</h1>'`,
    fromElement: false,
    // Size of the editor
    height: '100%',
    width: '100%',
    // Disable the storage manager for the moment
    storageManager: false,
    // Avoid any default panel
    // panels: { defaults: [] },
    plugins: [grapesjsBlocksBasic, haloPresetWebpage, grapesjsTabs, grapesjsPluginForms],
    pluginsOpts: {
      'grapesjs-tabs': {
        tabsBlock: { category: 'Extra' },
      },
    },
  });

  editor.value.onReady(() => {
    editor.value?.setComponents(props.modelValue);
    editor.value?.on('update', () => {
      const newContent = editor.value?.getHtml() || '';

      if (newContent !== props.modelValue) {
        emit('update:modelValue', newContent);
      }
    });
  });
});

onUnmounted(() => {
  editor.value?.destroy();
});
</script>

<template>
  <div id="gjs" class=":uno: size-full"></div>
</template>

<style>
@import 'grapesjs/dist/css/grapes.min.css' layer(halo-plugins.static-pages.vendor);

@layer halo-plugins.static-pages.vendor {
  #gjs {
    --gjs-primary-color: var(--ui-color-surface-muted);
    --gjs-secondary-color: var(--ui-color-foreground);
    --gjs-tertiary-color: var(--ui-color-primary);
    --gjs-quaternary-color: var(--ui-color-primary);
    --gjs-font-color: var(--ui-color-foreground);
    --gjs-font-color-active: var(--ui-color-foreground);
    --gjs-main-color: var(--ui-color-surface-muted);
    --gjs-main-dark-color: var(--ui-color-border);
    --gjs-main-light-color: var(--ui-color-surface-hover);
    --gjs-secondary-dark-color: var(--ui-color-border);
    --gjs-secondary-light-color: var(--ui-color-foreground-secondary);
    --gjs-soft-light-color: var(--ui-color-surface-subtle);
    --gjs-light-border: var(--ui-color-border);
    --gjs-arrow-color: var(--ui-color-foreground-muted);
    --gjs-color-blue: var(--ui-color-info);
    --gjs-color-green: var(--ui-color-success);
    --gjs-color-red: var(--ui-color-danger);
    --gjs-color-warn: var(--ui-color-warning);
    --gjs-color-yellow: var(--ui-color-warning);
    --gjs-color-highlight: var(--ui-color-primary);
  }

  #gjs .gjs-pn-panel,
  #gjs .gjs-block,
  #gjs .gjs-sm-sector,
  #gjs .gjs-clm-tags {
    color: var(--ui-color-foreground);
  }

  #gjs .gjs-field {
    background-color: var(--ui-color-surface);
    border-color: var(--ui-color-border);
    color: var(--ui-color-foreground);
  }

  #gjs .gjs-btn-prim {
    background-color: var(--ui-color-primary);
    color: var(--ui-color-primary-foreground);
  }
}
</style>
