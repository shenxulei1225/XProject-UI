<template>
  <div v-if="normalizedAttachments.length" class="event-attachments">
    <div v-if="imageAttachments.length" class="event-attachments__images">
      <el-image v-for="(img, idx) in imageAttachments" :key="img.url" :src="img.url"
        :preview-src-list="imagePreviewUrls" :initial-index="idx" fit="cover" preview-teleported
        class="event-attachments__image" />
    </div>
    <div v-if="fileAttachments.length" class="event-attachments__files">
      <el-link v-for="file in fileAttachments" :key="file.url" :href="file.url" target="_blank" type="primary"
        :underline="false" class="event-attachments__file">
        {{ file.name || file.url }}
      </el-link>
    </div>
  </div>
  <span v-else>-</span>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { useEventAttachments } from '../composables/useEventAttachments'

defineOptions({ name: 'EventAttachments' })

interface Props {
  eventDetail: any
}

const props = defineProps<Props>()

const { normalizedAttachments, imageAttachments, fileAttachments, imagePreviewUrls } = useEventAttachments(
  computed(() => props.eventDetail)
)
</script>

<style lang="scss" scoped>
.event-attachments {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.event-attachments__images {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.event-attachments__image {
  width: 72px;
  height: 72px;
  border-radius: 6px;
  overflow: hidden;
  border: 1px solid #ebeef5;
}

.event-attachments__files {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.event-attachments__file {
  display: block;
  max-width: 100%;
  word-break: break-all;
}
</style>

