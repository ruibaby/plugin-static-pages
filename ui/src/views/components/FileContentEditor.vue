<script lang="ts" setup>
import { staticPageConsoleApiClient } from '@/api';
import type { Project } from '@/api/generated';
import { normalizePath } from '@/utils/path';
import { Toast, VButton, VEmpty, VLoading, VSpace } from '@halo-dev/components';
import { useEventListener, useLocalStorage } from '@vueuse/core';
import { computed, defineAsyncComponent, onMounted, ref, watch } from 'vue';
import RiMenuFoldLine from '~icons/ri/menu-fold-line';
import RiMenuUnfoldLine from '~icons/ri/menu-unfold-line';

const HTMLVisualEditor = defineAsyncComponent({
  loader: () => import('@/components/HTMLVisualEditor.vue'),
  loadingComponent: VLoading,
});
const CodeEditor = defineAsyncComponent({
  loader: () => import('@/components/CodeEditor.vue'),
  loadingComponent: VLoading,
});

const SUPPORTED_EDIT_FILES = [
  '.md',
  '.html',
  '.htm',
  '.css',
  '.js',
  '.json',
  '.svg',
  '.xml',
  '.txt',
];

const IMAGE_FILES = ['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg'];

const props = withDefaults(defineProps<{ project: Project; path?: string }>(), {
  path: undefined,
});

const showSidebar = useLocalStorage('plugin-static-pages:show-sidebar', true);

const isEditableFile = computed(() => {
  if (!props.path) {
    return false;
  }
  return SUPPORTED_EDIT_FILES.some((ext) => props.path?.endsWith(ext));
});

const isImageFile = computed(() => {
  if (!props.path) {
    return false;
  }
  return IMAGE_FILES.some((ext) => props.path?.endsWith(ext));
});

const fullPath = computed(() => {
  if (!props.path) {
    return '';
  }
  return normalizePath('/', props.project.spec.directory, props.path);
});

// File Content
const content = ref('');
const processing = ref(false);

async function handleFetchContent() {
  if (!SUPPORTED_EDIT_FILES.some((ext) => props.path?.endsWith(ext))) {
    return;
  }

  const { data } = await staticPageConsoleApiClient.project.getFileContent({
    name: props.project.metadata.name,
    path: props.path,
  });

  // Fix monaco editor
  if (props.path?.endsWith('.json')) {
    content.value = JSON.stringify(data, null, 2);
  } else {
    content.value = data;
  }
}

async function handleSaveContent() {
  if (!props.path) {
    return;
  }

  try {
    processing.value = true;

    await staticPageConsoleApiClient.project.writeContentToFile({
      name: props.project.metadata.name,
      path: props.path,
      writeContentRequest: {
        content: content.value,
      },
    });

    Toast.success('保存成功');
    handleFetchContent();
  } catch (error) {
    Toast.error('保存失败');
  } finally {
    processing.value = false;
  }
}

onMounted(() => {
  handleFetchContent();
});

watch(
  () => props.path,
  (value) => {
    if (value) {
      handleFetchContent();
    }
  }
);

useEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 's') {
    e.preventDefault();
    handleSaveContent();
  }
});

const enableVisualEditor = useLocalStorage('plugin-static-pages:enable-visual-editor', false);
</script>

<template>
  <div class=":uno: flex h-full flex-col overflow-hidden">
    <div class=":uno: px-2 border-b border-border flex h-12 flex-none items-center justify-between">
      <VSpace>
        <VButton
          :variant="showSidebar ? 'ghost' : 'soft'"
          size="sm"
          shape="circle"
          :label="showSidebar ? '收起文件列表' : '展开文件列表'"
          @click="showSidebar = !showSidebar"
        >
          <template #icon>
            <RiMenuFoldLine v-if="showSidebar" class=":uno: size-full" />
            <RiMenuUnfoldLine v-else class=":uno: size-full" />
          </template>
        </VButton>
        <span v-if="path" class=":uno: text-sm text-foreground font-semibold">
          {{ path }}
        </span>
      </VSpace>
      <VSpace v-if="path && isEditableFile">
        <VButton v-if="path.endsWith('.html')" @click="enableVisualEditor = !enableVisualEditor">
          {{ enableVisualEditor ? '代码编辑' : '可视化编辑（实验性）' }}
        </VButton>
        <VButton :loading="processing" color="primary" @click="handleSaveContent"> 保存 </VButton>
      </VSpace>
    </div>
    <div v-if="!path" class=":uno: flex min-h-0 flex-1 items-center justify-center">
      <VEmpty :show-image="false" size="sm" title="当前未选择文件" />
    </div>
    <div v-else-if="isImageFile" class=":uno: min-h-0 flex-1 overflow-auto p-2">
      <img :src="fullPath" />
    </div>
    <div v-else-if="isEditableFile" class=":uno: min-h-0 flex-1 overflow-auto">
      <HTMLVisualEditor v-if="enableVisualEditor && path.endsWith('.html')" v-model="content" />
      <CodeEditor v-else v-model="content" :path="path" />
    </div>
    <div v-else class=":uno: flex min-h-0 flex-1 items-center justify-center">
      <VEmpty :show-image="false" size="sm" title="当前文件不支持编辑和预览" />
    </div>
  </div>
</template>
