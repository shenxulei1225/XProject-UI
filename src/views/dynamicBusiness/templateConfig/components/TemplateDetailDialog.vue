<template>
  <el-dialog
    v-model="dialogVisible"
    :title="template?.templateName"
    width="800px"
    :close-on-click-modal="false"
  >
    <div v-if="template" class="template-detail">
      <!-- 基本信息 -->
      <el-descriptions :column="2" border>
        <el-descriptions-item label="模板名称">
          {{ template.templateName }}
        </el-descriptions-item>
        <el-descriptions-item label="模板版本">
          {{ template.templateVersion }}
        </el-descriptions-item>
        <el-descriptions-item label="页面类型">
          {{ template.pageType }}
        </el-descriptions-item>
        <el-descriptions-item label="作者">
          {{ template.author }}
        </el-descriptions-item>
        <el-descriptions-item label="创建时间" :span="2">
          {{ template.createTime }}
        </el-descriptions-item>
      </el-descriptions>

      <!-- 模板描述 -->
      <div class="detail-section">
        <h3>模板描述</h3>
        <p>{{ template.pageDescription }}</p>
      </div>

      <!-- 标签 -->
      <div class="detail-section">
        <h3>适用场景</h3>
        <div class="tags-container">
          <el-tag
            v-for="tag in template.tags"
            :key="tag"
            type="success"
            effect="plain"
            size="large"
          >
            {{ tag }}
          </el-tag>
        </div>
      </div>

      <!-- Tab 结构 -->
      <div v-if="tabStructure.length > 0" class="detail-section">
        <h3>Tab 结构</h3>
        <el-table :data="tabStructure" border>
          <el-table-column prop="name" label="Tab 名称" />
          <el-table-column prop="pattern" label="架构模式" width="100" />
          <el-table-column prop="businessType" label="业务类型" />
        </el-table>
      </div>

      <!-- 字段列表 -->
      <div v-if="fieldList.length > 0" class="detail-section">
        <h3>字段列表</h3>
        <div class="field-list">
          <el-tag
            v-for="field in fieldList"
            :key="field"
            type="info"
            effect="plain"
          >
            {{ field }}
          </el-tag>
        </div>
      </div>

      <!-- 配置预览 -->
      <div class="detail-section">
        <h3>配置预览</h3>
        <el-collapse>
          <el-collapse-item title="查看完整配置" name="config">
            <pre class="config-preview">{{ JSON.stringify(template.config, null, 2) }}</pre>
          </el-collapse-item>
        </el-collapse>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <el-button @click="handleClose">取消</el-button>
        <el-button type="primary" @click="handleUseTemplate">
          使用此模板
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { PageTemplate } from '@/api/system/pageTemplate'

/**
 * 组件属性
 */
interface Props {
  /** 是否显示对话框 */
  visible: boolean
  /** 模板数据 */
  template: PageTemplate | null
}

/**
 * 组件事件
 */
interface Emits {
  /** 更新显示状态 */
  (e: 'update:visible', value: boolean): void
  /** 使用模板 */
  (e: 'use-template', template: PageTemplate): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 对话框显示状态
const dialogVisible = ref(false)

// 监听 visible 变化
watch(
  () => props.visible,
  (val) => {
    dialogVisible.value = val
  },
  { immediate: true }
)

// 监听 dialogVisible 变化
watch(dialogVisible, (val) => {
  emit('update:visible', val)
})

/**
 * Tab 结构
 */
const tabStructure = computed(() => {
  if (!props.template?.config?.views) {
    return []
  }
  return props.template.config.views.map((view: any) => ({
    name: view.name,
    pattern: view.pattern || '-',
    businessType: view.leftTreeBusinessType || '默认'
  }))
})

/**
 * 字段列表
 */
const fieldList = computed(() => {
  if (!props.template?.config?.fields) {
    return []
  }
  return props.template.config.fields
})

/**
 * 关闭对话框
 */
const handleClose = () => {
  dialogVisible.value = false
}

/**
 * 使用模板
 */
const handleUseTemplate = () => {
  if (props.template) {
    emit('use-template', props.template)
    dialogVisible.value = false
  }
}
</script>

<style scoped lang="scss">
.template-detail {
  .detail-section {
    margin-top: 24px;

    h3 {
      font-size: 16px;
      font-weight: 600;
      color: var(--el-text-color-primary);
      margin-bottom: 12px;
    }

    p {
      font-size: 14px;
      color: var(--el-text-color-regular);
      line-height: 1.6;
    }
  }

  .tags-container {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
  }

  .field-list {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .config-preview {
    background-color: var(--el-fill-color-light);
    padding: 16px;
    border-radius: 4px;
    font-size: 12px;
    line-height: 1.5;
    overflow-x: auto;
    max-height: 400px;
  }
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
