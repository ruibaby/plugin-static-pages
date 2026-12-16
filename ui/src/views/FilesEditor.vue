<script lang="ts" setup>
import { staticPageCoreApiClient } from '@/api';
import type { Project } from '@/api/generated';
import { VAvatar, VButton, VCard, VPageHeader, VPageShell, VSpace } from '@halo-dev/components';
import { useQuery } from '@tanstack/vue-query';
import { useLocalStorage } from '@vueuse/core';
import { useRouteQuery } from '@vueuse/router';
import { useRoute } from 'vue-router';
import FileContentEditor from './components/FileContentEditor.vue';
import FilesTreeSection from './components/FilesTreeSection.vue';

const route = useRoute();

const showSidebar = useLocalStorage('plugin-static-pages:show-sidebar', true);

const { data: project } = useQuery<Project>({
  queryKey: ['plugin-static-pages:detail', route.params.name],
  queryFn: async () => {
    const { data } = await staticPageCoreApiClient.project.getProject({
      name: route.params.name as string,
    });
    return data;
  },
});

const selectedFilePath = useRouteQuery<string | undefined>('path');
</script>

<template>
  <VPageShell fill>
    <template #header>
      <VPageHeader :title="project?.spec.title || '加载中...'">
        <template #icon>
          <VAvatar
            :src="project?.spec.icon"
            class=":uno: mr-2 self-center"
            :alt="project?.spec.title"
            size="xs"
          />
        </template>
        <template #actions>
          <VSpace>
            <VButton size="sm" @click="$router.back()"> 返回</VButton>
          </VSpace>
        </template>
      </VPageHeader>
    </template>

    <VCard class=":uno: h-full" :body-class="['static-pages-card-body']">
      <div
        class=":uno: grid grid-cols-12 h-full"
        :class="{
          ':uno: grid-rows-2 sm:grid-rows-1': showSidebar,
          ':uno: grid-rows-1': !showSidebar,
        }"
      >
        <div
          v-show="showSidebar"
          class=":uno: p-2 border-b border-border col-span-12 min-h-0 relative overflow-auto sm:border-r sm:border-b-0 lg:col-span-5 sm:col-span-6 xl:col-span-3"
        >
          <FilesTreeSection v-if="project" v-model="selectedFilePath" :project="project" />
        </div>

        <div
          class=":uno: col-span-12 min-h-0 overflow-hidden lg:col-span-7 sm:col-span-6 xl:col-span-9"
          :class="{ ':uno: !col-span-12': !showSidebar }"
        >
          <FileContentEditor v-if="project" :project="project" :path="selectedFilePath" />
        </div>
      </div>
    </VCard>
  </VPageShell>
</template>
