<template>
  <TemplateRenderer
    :config="pageConfig"
    :loading="loading || menuIdInitializing"
    :error="error"
    @refresh="refresh"
  />
</template>

<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import TemplateRenderer from '@/engine/components/TemplateRenderer.vue'
import { useTemplateEngine } from '@/engine/hooks/useTemplateEngine'
import { getBusinessList } from '@/api/system/businessPortal'

// 兼容入口：后端菜单仍可能配置 component = "dynamicBusiness/business/classIndex"
// 在此完成 menuId 解析与模板加载
const route = useRoute()

// 业务类型（用于兼容通过业务类型反查 menuId）
const businessType = computed(() => {
  if (route.params.code) return String(route.params.code)
  if (route.query.query) return String(route.query.query)
  return (route.meta as any)?.query?.query || ''
})

// menuId 解析
const menuId = ref<number>(0)
const menuIdInitializing = ref(false)

const findMenuIdByBusinessType = async (code: string): Promise<number | undefined> => {
  if (!code) return undefined
  try {
    const businessList = await getBusinessList()
    const business = businessList.find((b: any) => b.code === code)
    return business?.menuId ? Number(business.menuId) : undefined
  } catch (error) {
    console.error('[classIndex] 查找业务 menuId 失败:', error)
    return undefined
  }
}

const initMenuId = async () => {
  menuIdInitializing.value = true
  try {
    const metaId = (route.meta as any)?.id
    if (metaId) {
      menuId.value = Number(metaId)
      return
    }
    if (businessType.value) {
      const found = await findMenuIdByBusinessType(businessType.value)
      if (found) {
        menuId.value = found
        return
      }
    }
    menuId.value = 0
  } finally {
    menuIdInitializing.value = false
  }
}

watch([() => route.meta, () => route.params.code, businessType], () => {
  initMenuId()
}, { immediate: false })

onMounted(() => {
  initMenuId()
})

// 加载模板配置
const { pageConfig, loading, error, refresh } = useTemplateEngine(menuId)
</script>
