<script lang="ts" setup>
import { staticPageCoreApiClient } from '@/api';
import ProjectCard from '@/components/ProjectCard.vue';
import ProjectCreationModal from '@/components/ProjectCreationModal.vue';
import { IconAddCircle, VLoading, VPageHeader } from '@halo-dev/components';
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

  <VPageHeader title="静态网页服务">
    <template #icon>
      <CarbonWebServicesContainer class=":uno: mr-2 self-center" />
    </template>
  </VPageHeader>

  <div class=":uno: m-2 md:m-4">
    <VLoading v-if="isLoading" />
    <Transition v-else appear name="fade">
      <div
        class=":uno: grid grid-cols-1 gap-3 2xl:grid-cols-5 lg:grid-cols-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        <ProjectCard
          v-for="project in data?.items"
          :key="project.metadata.name"
          :project="project"
        />

        <div
          class=":uno: group min-h-[10rem] flex flex-col cursor-pointer items-center justify-center border rounded-base border-border border-dashed bg-surface px-4 py-3 shadow-xs transition-all space-y-2 hover:border-primary hover:border-solid"
          @click="creationModalVisible = true"
        >
          <div
            class=":uno: inline-flex rounded-full bg-primary-soft p-2 transition-all group-hover:bg-primary/20 group-hover:p-2.5"
          >
            <IconAddCircle class=":uno: text-xl text-primary-strong" />
          </div>
          <span class=":uno: text-sm text-foreground-secondary group-hover:text-primary-strong">
            新建项目
          </span>
        </div>
      </div>
    </Transition>
  </div>
</template>
