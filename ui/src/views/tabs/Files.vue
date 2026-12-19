<script lang="ts" setup>
import { staticPageConsoleApiClient } from '@/api';
import type { Project, ProjectFile } from '@/api/generated';
import FileIcon from '@/components/FileIcon.vue';
import FileUploadModal from '@/components/FileUploadModal.vue';
import { normalizePath } from '@/utils/path';
import {
  Dialog,
  VButton,
  VEmpty,
  VSpace,
  VTable,
  createTableColumnHelper,
} from '@halo-dev/components';
import { utils } from '@halo-dev/ui-shared';
import { useQuery, useQueryClient } from '@tanstack/vue-query';
import { useRouteQuery } from '@vueuse/router';
import prettyBytes from 'pretty-bytes';
import { computed, ref, toRefs } from 'vue';
import TablerArrowBackUp from '~icons/tabler/arrow-back-up';
import TablerExternalLink from '~icons/tabler/external-link';
import TablerHome from '~icons/tabler/home';

const queryClient = useQueryClient();

const props = withDefaults(defineProps<{ project: Project }>(), {});

const { project } = toRefs(props);

const selectedDir = useRouteQuery<string>('dir', '/', { mode: 'push' });

const { data, isLoading } = useQuery({
  queryKey: ['plugin-static-pages:files', project.value.metadata.name, selectedDir],
  queryFn: async () => {
    const { data } = await staticPageConsoleApiClient.project.listFilesInProject({
      name: props.project.metadata.name,
      path: selectedDir.value,
    });

    return data.sort((a, b) => {
      if (a.directory && !b.directory) return -1;
      if (!a.directory && b.directory) return 1;
      return a.name!.localeCompare(b.name!);
    });
  },
});

interface FileRow extends ProjectFile {
  parent?: boolean;
}

const parentRow: FileRow = {
  name: '..',
  path: '__parent__',
  directory: true,
  parent: true,
};

const fileRows = computed<FileRow[]>(() => {
  const files = data.value ?? [];
  return selectedDir.value === '/' ? files : [parentRow, ...files];
});

const column = createTableColumnHelper<FileRow>();

function getFileTypeLabel(file: FileRow) {
  if (file.parent) {
    return '--';
  }

  if (file.directory) {
    return '文件夹';
  }

  return file.type ? file.type.toUpperCase() : '--';
}

const columns = column.columns([
  column.accessor('name', { header: '文件名' }),
  column.accessor('type', {
    header: '类型',
    cell: ({ row }) => getFileTypeLabel(row.original),
  }),
  column.accessor('size', {
    header: '大小',
    cell: ({ row }) => (row.original.parent ? '--' : prettyBytes(row.original.size || 0)),
  }),
  column.accessor('lastModifiedTime', { header: '修改时间' }),
  column.display({ id: 'actions', header: '' }),
]);

function handleClickRow(file: ProjectFile) {
  if (file.directory) {
    if (selectedDir.value === '/') {
      selectedDir.value = `/${file.name}`;
    } else {
      selectedDir.value = `${selectedDir.value}/${file.name}`;
    }
    return;
  }
}

function handleRowClick(file: FileRow) {
  if (file.parent) {
    handleBack();
    return;
  }

  handleClickRow(file);
}

function getFileRowKey(file: FileRow) {
  return file.parent ? '__parent__' : file.path || file.name || '';
}

function handleBack() {
  const items = selectedDir.value.split('/').filter(Boolean);
  if (items.length === 1) {
    selectedDir.value = '/';
  } else {
    selectedDir.value = `/${items.slice(0, items.length - 1).join('/')}`;
  }
}

const breadcrumbItems = computed(() => {
  const items = selectedDir.value.split('/').filter(Boolean);
  return items.map((item, index) => {
    const path = items.slice(0, index + 1).join('/');
    return {
      name: item,
      path: `/${path}` || '/',
    };
  });
});

function handleOpenFile(file: ProjectFile) {
  window.open(
    normalizePath('/', project.value.spec.directory, selectedDir.value, file.name || ''),
    '_blank'
  );
}

function handleDeleteFile(file: ProjectFile) {
  Dialog.warning({
    title: `删除文件${file.directory ? '夹' : ''}：${file.name}`,
    description: `确定要删除文件${file.directory ? '夹' : ''}：${file.name}吗？此操作无法恢复。`,
    confirmType: 'danger',
    async onConfirm() {
      const path = normalizePath(selectedDir.value, file.name || '');

      await staticPageConsoleApiClient.project.deleteFileInProject({
        name: props.project.metadata.name,
        path,
      });

      queryClient.invalidateQueries([
        'plugin-static-pages:files',
        project.value.metadata.name,
        selectedDir.value,
      ]);
    },
  });
}

function handleCleanup() {
  Dialog.warning({
    title: '清空项目文件',
    description: '确定要清空所有的项目文件吗？此操作无法恢复。',
    confirmType: 'danger',
    async onConfirm() {
      await staticPageConsoleApiClient.project.deleteFileInProject({
        name: props.project.metadata.name,
        path: '/',
      });

      queryClient.invalidateQueries([
        'plugin-static-pages:files',
        project.value.metadata.name,
        selectedDir.value,
      ]);
    },
  });
}

// Upload
const uploadModalVisible = ref(false);

function onUploadModalClose() {
  uploadModalVisible.value = false;
  queryClient.invalidateQueries([
    'plugin-static-pages:files',
    project.value.metadata.name,
    selectedDir.value,
  ]);
}
</script>

<template>
  <FileUploadModal
    v-if="uploadModalVisible"
    :project="project"
    :path="selectedDir"
    @close="onUploadModalClose"
  />

  <div class=":uno: px-4 py-4 flex items-center justify-between">
    <nav aria-label="Breadcrumb">
      <ol role="list" class=":uno: flex gap-2 items-center">
        <li>
          <VButton
            variant="ghost"
            size="xs"
            shape="circle"
            label="根目录"
            @click="selectedDir = '/'"
          >
            <template #icon>
              <TablerHome class=":uno: size-full" />
            </template>
          </VButton>
        </li>
        <li v-for="(item, index) in breadcrumbItems" :key="index">
          <div class=":uno: flex items-center">
            <svg
              class=":uno: text-foreground-subtle flex-shrink-0 h-5 w-5"
              fill="currentColor"
              viewBox="0 0 20 20"
              aria-hidden="true"
            >
              <path d="M5.555 17.776l8-16 .894.448-8 16-.894-.448z" />
            </svg>
            <VButton
              variant="ghost"
              size="xs"
              class=":uno: font-medium ml-2"
              @click="selectedDir = item.path"
            >
              {{ item.name }}
            </VButton>
          </div>
        </li>
      </ol>
    </nav>

    <VSpace>
      <VButton color="primary" @click="uploadModalVisible = true"> 上传 </VButton>
      <VButton
        @click="
          $router.push({
            name: 'StaticPageFilesEditor',
            params: { name: project.metadata.name },
          })
        "
      >
        编辑
      </VButton>
      <VButton color="danger" @click="handleCleanup">清空</VButton>
    </VSpace>
  </div>

  <div class=":uno: mt-3 rounded-b-base overflow-hidden">
    <VTable
      :columns="columns"
      :data="fileRows"
      :row-key="getFileRowKey"
      :loading="isLoading"
      @row-click="handleRowClick"
    >
      <template #cell-name="{ original }">
        <div v-if="original.parent" class=":uno: text-foreground inline-flex gap-2 items-center">
          <TablerArrowBackUp class=":uno: text-foreground-secondary" />
          <span>..</span>
        </div>
        <div v-else class=":uno: inline-flex gap-2 items-center">
          <FileIcon :type="original.type!" />
          <span class=":uno: text-foreground font-medium">{{ original.name }}</span>
          <VButton
            v-if="!original.directory"
            variant="ghost"
            size="xs"
            shape="circle"
            label="在新窗口打开"
            class=":uno: opacity-0 focus-visible:opacity-100 group-hover:opacity-100"
            @click.stop="handleOpenFile(original)"
          >
            <template #icon>
              <TablerExternalLink class=":uno: size-full" />
            </template>
          </VButton>
        </div>
      </template>
      <template #cell-lastModifiedTime="{ original }">
        <span v-if="original.parent">--</span>
        <span v-else v-tooltip="utils.date.format(original.lastModifiedTime)">
          {{ utils.date.timeAgo(original.lastModifiedTime) }}
        </span>
      </template>
      <template #cell-actions="{ original }">
        <VButton
          v-if="!original.parent"
          variant="ghost"
          size="xs"
          color="danger"
          label="删除"
          @click.stop="handleDeleteFile(original)"
        >
          删除
        </VButton>
      </template>
      <template #empty>
        <VEmpty :show-image="false" size="sm" title="当前目录暂无文件" />
      </template>
    </VTable>
  </div>
</template>
