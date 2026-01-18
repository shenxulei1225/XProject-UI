<template>
  <div class="template-config-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>页面模板配置</span>
          <el-button type="primary" @click="showTemplateSelector">
            创建新页面
          </el-button>
        </div>
      </template>

      <el-empty v-if="!configuratorVisible" description='点击"创建新页面"按钮开始配置' />
    </el-card>

    <!-- 模板选择器 -->
    <TemplateSelector
      v-model:visible="selectorVisible"
      @select="handleTemplateSelect"
    />

    <!-- 模板配置器 -->
    <TemplateConfigurator
      v-model:visible="configuratorVisible"
      :template="selectedTemplate"
      :parent-menu-id="parentMenuId"
      :business-type="businessType"
      :config-id="configId"
      @success="handleConfigSuccess"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import type { PageTemplate } from '@/api/system/pageTemplate'
import TemplateSelector from './components/TemplateSelector.vue'
import TemplateConfigurator from './components/TemplateConfigurator.vue'

const route = useRoute()
const router = useRouter()

// 从 URL 参数获取父菜单ID、业务类型和配置ID
const parentMenuId = ref<number | null>(null)
const businessType = ref<string>('')
const configId = ref<number | null>(null)
const isEditMode = ref(false)

// 模板选择器显示状态
const selectorVisible = ref(false)

// 模板配置器显示状态
const configuratorVisible = ref(false)

// 选中的模板
const selectedTemplate = ref<PageTemplate | null>(null)

// 组件挂载时检查 URL 参数
onMounted(async () => {
  const parentMenuIdParam = route.query.parentMenuId
  const businessTypeParam = route.query.businessType
  const configIdParam = route.query.configId
  const fromParam = route.query.from

  if (parentMenuIdParam) {
    parentMenuId.value = Number(parentMenuIdParam)
  }

  if (businessTypeParam) {
    businessType.value = String(businessTypeParam)
  }

  // 编辑模式：通过 configId 加载现有配置
  if (configIdParam) {
    configId.value = Number(configIdParam)
    isEditMode.value = true
    await loadPageConfig(Number(configIdParam))
  } else if (fromParam === 'portal' && parentMenuId.value) {
    // 创建模式：从 portal 页面跳转过来的，自动打开模板选择器
    selectorVisible.value = true
  } else if (fromParam === 'pages' && parentMenuId.value) {
    // 创建模式：从 pages 页面跳转过来的，自动打开模板选择器
    selectorVisible.value = true
  }
})

/**
 * 加载页面配置（编辑模式）
 */
async function loadPageConfig(id: number) {
  try {
    const { PageConfigApi } = await import('@/api/system/pageConfig')
    const config = await PageConfigApi.getPageConfig(id)
    
    // TODO: 根据配置加载模板和表单数据
    // 这里需要根据实际的配置结构来加载
    ElMessage.info('编辑模式功能开发中...')
    
    // 临时：直接打开配置器（需要后续实现加载逻辑）
    configuratorVisible.value = true
  } catch (error: any) {
    console.error('[templateConfig] 加载页面配置失败:', error)
    ElMessage.error(error.message || '加载页面配置失败')
  }
}

/**
 * 显示模板选择器
 */
const showTemplateSelector = () => {
  selectorVisible.value = true
}

/**
 * 处理模板选择
 */
const handleTemplateSelect = (template: PageTemplate) => {
  selectedTemplate.value = template
  selectorVisible.value = false
  configuratorVisible.value = true
}

/**
 * 处理配置成功
 */
const handleConfigSuccess = (data: { menuId: number; path: string; continue?: boolean }) => {
  configuratorVisible.value = false
  
  if (isEditMode.value) {
    // 编辑模式：返回来源页面
    ElMessage.success('页面配置更新成功')
    const fromParam = route.query.from
    if (fromParam === 'pages') {
      // 从 pages 页面来的，返回 pages 页面
      const businessCode = route.query.businessCode as string
      if (businessCode) {
        router.push(`/dynamicBusiness/${businessCode}/pages`)
      } else {
        router.push('/dynamicBusiness/portal')
      }
    } else {
      router.push('/dynamicBusiness/portal')
    }
  } else {
    // 创建模式
    // 如果选择继续添加，重新打开模板选择器
    if (data.continue) {
      ElMessage.success('页面创建成功，继续添加新页面')
      selectorVisible.value = true
    } else {
      ElMessage.success('页面创建成功')
      // 跳转到新创建的页面或返回来源页面
      const fromParam = route.query.from
      if (fromParam === 'pages') {
        // 从 pages 页面来的，返回 pages 页面
        const businessCode = route.query.businessCode as string
        if (businessCode) {
          router.push(`/dynamicBusiness/${businessCode}/pages`)
        } else {
          router.push('/dynamicBusiness/portal')
        }
      } else {
        router.push(data.path)
      }
    }
  }
}
</script>

<style scoped lang="scss">
.template-config-page {
  padding: 20px;

  .card-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
  }
}
</style>
