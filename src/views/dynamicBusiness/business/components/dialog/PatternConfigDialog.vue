<template>
  <!-- Pattern 配置对话框 -->
  <el-dialog
    v-model="visible"
    title="页面配置"
    width="500px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <el-form ref="formRef" :model="formData" :rules="rules" label-width="100px">
      <el-form-item label="架构模式" prop="pattern">
        <el-radio-group v-model="formData.pattern">
          <el-radio-button value="A">
            <div class="pattern-option">
              <span class="pattern-name">模式A</span>
              <span class="pattern-desc">分类-实体</span>
            </div>
          </el-radio-button>
          <el-radio-button value="B">
            <div class="pattern-option">
              <span class="pattern-name">模式B</span>
              <span class="pattern-desc">分类-模型-实体</span>
            </div>
          </el-radio-button>
          <el-radio-button value="C">
            <div class="pattern-option">
              <span class="pattern-name">模式C</span>
              <span class="pattern-desc">分类即实体</span>
            </div>
          </el-radio-button>
          <el-radio-button value="D">
            <div class="pattern-option">
              <span class="pattern-name">模式D</span>
              <span class="pattern-desc">实体-实体</span>
            </div>
          </el-radio-button>
        </el-radio-group>
      </el-form-item>

      <el-form-item label="模式说明">
        <el-alert :title="patternDescription" type="info" :closable="false" />
      </el-form-item>
    </el-form>

    <template #footer>
      <el-button @click="handleClose">取消</el-button>
      <el-button type="primary" :loading="loading" @click="handleSubmit">
        确定
      </el-button>
    </template>
  </el-dialog>
</template>

<script setup lang="ts">
/**
 * Pattern 配置对话框
 * 
 * 用于修改页面的架构模式配置
 */
import { ref, reactive, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import type { ArchitecturePattern } from '@/types/pattern-config'

const props = defineProps<{
  /** 当前 Pattern */
  currentPattern?: ArchitecturePattern
  /** 菜单ID */
  menuId?: number
}>()

const emit = defineEmits<{
  (e: 'update:modelValue', visible: boolean): void
  (e: 'success', pattern: ArchitecturePattern): void
}>()

const visible = defineModel<boolean>({ default: false })

const formRef = ref<FormInstance>()
const loading = ref(false)

const formData = reactive({
  pattern: 'B' as ArchitecturePattern
})

const rules: FormRules = {
  pattern: [{ required: true, message: '请选择架构模式', trigger: 'change' }]
}

// 模式描述
const patternDescriptions: Record<ArchitecturePattern, string> = {
  A: '分类-实体模式：左侧显示分类树，右侧显示该分类下的实体列表。适用于简单的分类管理场景。',
  B: '分类-模型-实体模式：左侧显示分类树（包含模型节点），右侧显示实体列表。支持模型绑定和拖拽。',
  C: '分类即实体模式：分类本身就是实体，选中分类后显示分类详情。适用于分类即数据的场景。',
  D: '实体-实体模式：左侧显示实体树，右侧显示关联实体列表。适用于实体间关联管理。'
}

const patternDescription = computed(() => {
  return patternDescriptions[formData.pattern] || ''
})

// 监听 currentPattern 变化
watch(() => props.currentPattern, (val) => {
  if (val) {
    formData.pattern = val
  }
}, { immediate: true })

// 关闭
const handleClose = () => {
  visible.value = false
  formRef.value?.resetFields()
}

// 提交
const handleSubmit = async () => {
  if (!formRef.value) return
  if (!props.menuId) {
    ElMessage.warning('菜单ID未设置，无法保存配置')
    return
  }
  
  await formRef.value.validate()
  
  loading.value = true
  try {
    const { updatePagePatternConfig } = await import('@/config/pattern-config-map')
    await updatePagePatternConfig(props.menuId, formData.pattern)
    
    ElMessage.success('配置更新成功')
    emit('success', formData.pattern)
    handleClose()
  } catch (error) {
    console.error('更新配置失败', error)
    ElMessage.error('更新配置失败')
  } finally {
    loading.value = false
  }
}
</script>

<style scoped lang="scss">
.pattern-option {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 4px 0;

  .pattern-name {
    font-weight: 500;
  }

  .pattern-desc {
    font-size: 12px;
    color: #909399;
  }
}

:deep(.el-radio-group) {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

:deep(.el-radio-button) {
  .el-radio-button__inner {
    padding: 8px 16px;
    height: auto;
  }
}
</style>
