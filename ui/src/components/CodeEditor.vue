<script lang="ts" setup>
import * as monaco from 'monaco-editor';
import { computed, onMounted, onUnmounted, ref, shallowRef, watch, watchEffect } from 'vue';

const SUPPORTED_LANGUAGES: Record<string, string> = {
  md: 'markdown',
  html: 'html',
  htm: 'html',
  css: 'css',
  js: 'javascript',
  json: 'json',
  xml: 'xml',
};

const props = withDefaults(defineProps<{ path: string }>(), {});
const modelValue = defineModel({ type: String, default: '' });

const editorRef = ref<HTMLElement | null>(null);
const editor = shallowRef<monaco.editor.IStandaloneCodeEditor | null>(null);

const monacoThemes = {
  light: 'halo-light',
  dark: 'halo-dark',
} as const;

function getMonacoTheme() {
  return document.documentElement.dataset.theme === 'dark' ? monacoThemes.dark : monacoThemes.light;
}

function resolveColor(variable: string) {
  const probe = document.createElement('div');
  probe.style.color = `var(${variable})`;
  probe.style.display = 'none';
  document.body.appendChild(probe);

  const color = getComputedStyle(probe).color;
  probe.remove();

  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;

  const context = canvas.getContext('2d');

  if (!context) {
    return;
  }

  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);

  const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;

  return `#${[red!, green!, blue!].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
}

function defineMonacoTheme() {
  const theme = getMonacoTheme();
  const background = resolveColor('--ui-color-surface');

  if (!background) {
    return;
  }

  monaco.editor.defineTheme(theme, {
    base: theme === monacoThemes.dark ? 'vs-dark' : 'vs',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': background,
      'minimap.background': background,
      'editorOverviewRuler.background': background,
    },
  });
}

const monacoColorTokens = {
  '--vscode-editor-background': 'var(--ui-color-surface)',
  '--vscode-editor-foreground': 'var(--ui-color-foreground)',
  '--vscode-editorGutter-background': 'var(--ui-color-surface)',
  '--vscode-editorLineNumber-foreground': 'var(--ui-color-foreground-muted)',
  '--vscode-editorLineNumber-activeForeground': 'var(--ui-color-foreground)',
  '--vscode-editorCursor-foreground': 'var(--ui-color-foreground)',
  '--vscode-editor-selectionBackground': 'var(--ui-color-selection-background)',
  '--vscode-editor-inactiveSelectionBackground': 'var(--ui-color-surface-selected)',
  '--vscode-editor-lineHighlightBackground': 'var(--ui-color-surface-muted)',
  '--vscode-editorWidget-background': 'var(--ui-color-surface-elevated)',
  '--vscode-editorWidget-foreground': 'var(--ui-color-foreground)',
  '--vscode-editorWidget-border': 'var(--ui-color-border)',
  '--vscode-editorHoverWidget-background': 'var(--ui-color-surface-elevated)',
  '--vscode-editorHoverWidget-foreground': 'var(--ui-color-foreground)',
  '--vscode-editorHoverWidget-border': 'var(--ui-color-border)',
  '--vscode-editorSuggestWidget-background': 'var(--ui-color-surface-elevated)',
  '--vscode-editorSuggestWidget-foreground': 'var(--ui-color-foreground)',
  '--vscode-editorSuggestWidget-border': 'var(--ui-color-border)',
  '--vscode-focusBorder': 'var(--ui-color-ring)',
  '--vscode-menu-background': 'var(--ui-color-surface-elevated)',
  '--vscode-menu-foreground': 'var(--ui-color-foreground)',
  '--vscode-menu-border': 'var(--ui-color-border)',
  '--vscode-dropdown-background': 'var(--ui-color-surface)',
  '--vscode-dropdown-foreground': 'var(--ui-color-foreground)',
  '--vscode-dropdown-border': 'var(--ui-color-border)',
  '--vscode-input-background': 'var(--ui-color-surface)',
  '--vscode-input-foreground': 'var(--ui-color-foreground)',
  '--vscode-input-border': 'var(--ui-color-border)',
  '--vscode-list-hoverBackground': 'var(--ui-color-surface-hover)',
  '--vscode-list-activeSelectionBackground': 'var(--ui-color-surface-selected)',
  '--vscode-list-activeSelectionForeground': 'var(--ui-color-foreground)',
  '--vscode-button-background': 'var(--ui-color-primary)',
  '--vscode-button-foreground': 'var(--ui-color-primary-foreground)',
  '--vscode-button-hoverBackground': 'var(--ui-color-primary-hover)',
  '--vscode-textLink-foreground': 'var(--ui-color-primary-strong)',
  '--vscode-textLink-activeForeground': 'var(--ui-color-primary-strong)',
  '--vscode-scrollbarSlider-background': 'var(--ui-color-border-strong)',
  '--vscode-scrollbarSlider-hoverBackground': 'var(--ui-color-foreground-subtle)',
  '--vscode-scrollbarSlider-activeBackground': 'var(--ui-color-foreground-muted)',
};

function applyMonacoColorTokens(editor: monaco.editor.IStandaloneCodeEditor) {
  const domNode = editor.getDomNode();

  if (!domNode) {
    return;
  }

  for (const [name, value] of Object.entries(monacoColorTokens)) {
    domNode.style.setProperty(name, value);
  }
}

const monacoTheme = ref(getMonacoTheme());

const themeObserver = new MutationObserver(() => {
  const theme = getMonacoTheme();

  if (theme === monacoTheme.value) {
    return;
  }

  defineMonacoTheme();
  monacoTheme.value = theme;
  monaco.editor.setTheme(theme);
});

const currentLanguage = computed(() => {
  const ext = props.path.split('.').pop();
  if (!ext) {
    return 'plaintext';
  }
  return SUPPORTED_LANGUAGES[ext] ?? 'plaintext';
});

watchEffect(() => {
  if (editorRef.value && !editor.value) {
    defineMonacoTheme();

    editor.value = monaco.editor.create(editorRef.value, {
      value: modelValue.value,
      automaticLayout: true,
      language: currentLanguage.value,
      mouseWheelZoom: true,
      theme: monacoTheme.value,
    });
    applyMonacoColorTokens(editor.value);
    editor.value.setValue(modelValue.value);
    editor.value.onDidChangeModelContent(() => {
      const value = editor.value?.getValue() || '';
      if (value !== modelValue.value) {
        modelValue.value = value;
      }
    });
  }
});

watch(
  () => currentLanguage.value,
  (newLang) => {
    if (editor.value) {
      monaco.editor.setModelLanguage(editor.value.getModel()!, newLang);
    }
  },
  { immediate: true }
);

watch(
  () => modelValue.value,
  (newVal) => {
    if (editor.value && editor.value.getValue() !== newVal) {
      editor.value.setValue(newVal);
    }
  },
  {
    immediate: true,
  }
);

onUnmounted(() => {
  themeObserver.disconnect();
  editor.value?.dispose();
  editor.value = null;
});

onMounted(() => {
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });
});
</script>

<template>
  <div ref="editorRef" style="height: 100%"></div>
</template>
