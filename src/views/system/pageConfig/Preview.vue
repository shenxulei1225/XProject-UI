<template>
  <div class="page-config-preview">
    <TemplateRenderer
      v-if="processedConfig"
      :config="pageConfig"
      :pattern-config="patternConfig"
      :business-type="(state.rawConfig as any)?.config?.businessType || ''"
      :loading="loading"
      :error="error"
      @refresh="refresh"
    />
    <el-empty v-else-if="!loading && !error" description="未找到页面配置" />
  </div>
</template>

<script setup lang="ts">
import { computed, reactive } from 'vue'
import { useRoute } from 'vue-router'
import { ElEmpty } from 'element-plus'
import TemplateRenderer from '@/engine/components/TemplateRenderer.vue'
import { PageConfigApi } from '@/api/system/pageConfig'
import { TemplateEngine } from '@/engine/TemplateEngine'
import { useTemplateEngine } from '@/engine/hooks/useTemplateEngine'

const route = useRoute()
const configId = computed(() => Number(route.params.configId))

const loading = computed(() => state.loading)
const error = computed(() => state.error)

const state = reactive({
  rawConfig: null as any,
  loading: false,
  error: null as any
})

const templateEngine = new TemplateEngine()

const loadConfig = async () => {
  if (!configId.value) return
  state.loading = true
  state.error = null
  try {
    const resp = await PageConfigApi.getPageConfig(configId.value)
    state.rawConfig = resp
  } catch (e: any) {
    console.error('[PageConfigPreview] 加载配置失败:', e)
    state.error = e?.message || '加载配置失败'
  } finally {
    state.loading = false
  }
}

await loadConfig()

const processedConfig = computed(() => {
  if (!state.rawConfig) return null
  try {
    return templateEngine.process(state.rawConfig as any)
  } catch (e) {
    console.error('[PageConfigPreview] 处理配置失败:', e)
    return null
  }
})

const { pageConfig } = useTemplateEngine(processedConfig)

const patternConfig = computed(() => processedConfig.value?.patternConfig || null)

const refresh = async () => {
  await loadConfig()
}
</script>

<style scoped>
.page-config-preview {
  width: 100%;
  height: 100%;
}
</style>

