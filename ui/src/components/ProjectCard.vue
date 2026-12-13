<script lang="ts" setup>
import { ProjectStatusPhaseEnum, type Project } from '@/api/generated';
import { VAvatar, VButton, VCard, VSpace, VStatusDot } from '@halo-dev/components';
import { computed, ref } from 'vue';
import ProjectEditModal from './ProjectEditModal.vue';

const props = withDefaults(
  defineProps<{
    project: Project;
  }>(),
  {}
);

function handleOpen() {
  window.open(`/${props.project.spec.directory}`, '_blank');
}

const editModalVisible = ref(false);

const errorMessage = computed(() => {
  if (props.project.status?.phase === ProjectStatusPhaseEnum.Ready) {
    return;
  }

  const condition = props.project.status?.conditions?.[0];

  if (!condition) {
    return;
  }

  return condition.message;
});
</script>

<template>
  <ProjectEditModal v-if="editModalVisible" :project="project" @close="editModalVisible = false" />

  <VCard hoverable full-height body-class="static-pages-project-card-body">
    <div class=":uno: flex flex-1 flex-col gap-4">
      <div class=":uno: flex flex-none gap-4 items-center">
        <VAvatar :src="project.spec.icon" :alt="project.spec.title" size="xs" />

        <RouterLink
          :to="{
            name: 'StaticPageProjectDetail',
            params: { name: project.metadata.name },
          }"
          class=":uno: text-base text-foreground font-semibold line-clamp-1 hover:text-foreground-secondary hover:underline"
        >
          {{ project.spec.title }}
        </RouterLink>

        <VStatusDot
          v-if="!!project.metadata.deletionTimestamp"
          animate
          state="warning"
          label="正在删除"
        />

        <VStatusDot v-if="errorMessage" animate state="warning" :label="errorMessage" />
      </div>
      <ul class=":uno: text-sm text-foreground-secondary flex flex-1 flex-col gap-2">
        <li>{{ project.spec.description }}</li>
        <li class=":uno: line-clamp-1">/{{ project.spec.directory }}</li>
      </ul>
      <div class=":uno: flex flex-none justify-end">
        <VSpace>
          <VButton
            size="sm"
            @click="
              $router.push({
                name: 'StaticPageProjectDetail',
                params: { name: project.metadata.name },
              })
            "
          >
            详情
          </VButton>
          <VButton size="sm" @click="handleOpen">访问</VButton>
          <VButton size="sm" @click="editModalVisible = true">设置</VButton>
        </VSpace>
      </div>
    </div>
  </VCard>
</template>
