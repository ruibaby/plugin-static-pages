<script lang="ts" setup>
import { staticPageCoreApiClient } from '@/api';
import ProjectCard from '@/components/ProjectCard.vue';
import ProjectCreationModal from '@/components/ProjectCreationModal.vue';
import { IconAddCircle, VLoading, VPageHeader, VPageShell } from '@halo-dev/components';
import { useQuery } from '@tanstack/vue-query';
import { ref } from 'vue';
import CarbonWebServicesContainer from '~icons/carbon/web-services-container';

const { data, isLoading } = useQuery({
  queryKey: ['plugin-static-pages:list'],
  queryFn: async () => {
    const { data } = await staticPageCoreApiClient.project.listProject();
    return data;
  },
  refetchInterval(data) {
    const hasDeletingData = data?.items.some((project) => !!project.metadata.deletionTimestamp);

    return hasDeletingData ? 1000 : false;
  },
});

const creationModalVisible = ref(false);
</script>

<template>
  <ProjectCreationModal v-if="creationModalVisible" @close="creationModalVisible = false" />

  <VPageShell>
    <template #header>
      <VPageHeader title="静态网页服务">
        <template #icon>
          <CarbonWebServicesContainer class=":uno: mr-2 self-center" />
        </template>
      </VPageHeader>
    </template>

    <VLoading v-if="isLoading" />
    <Transition v-else appear name="fade">
      <div
        class=":uno: gap-3 grid grid-cols-1 2xl:grid-cols-5 lg:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <ProjectCard
          v-for="project in data?.items"
          :key="project.metadata.name"
          :project="project"
        />

        <div
          class=":uno: group px-4 py-3 border border-border rounded-base border-dashed bg-surface flex flex-col gap-2 min-h-[10rem] cursor-pointer shadow-xs transition-all items-center justify-center hover:border-primary hover:border-solid"
          @click="creationModalVisible = true"
        >
          <div
            class=":uno: p-2 rounded-full bg-primary-soft inline-flex transition-all group-hover:p-2.5 group-hover:bg-primary/20"
          >
            <IconAddCircle class=":uno: text-xl text-primary-strong" />
          </div>
          <span class=":uno: text-sm text-foreground-secondary group-hover:text-primary-strong">
            新建项目
          </span>
        </div>
      </div>
    </Transition>
  </VPageShell>
</template>
