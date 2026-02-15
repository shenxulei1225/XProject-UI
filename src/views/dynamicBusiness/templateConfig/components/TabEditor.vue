<template>
  <div class="tab-editor">
    <!-- Tab列表 -->
    <div ref="tabListRef" class="tab-list">
      <div
        v-for="(tab, index) in tabs"
        :key="tab.id"
        class="tab-item"
        :data-id="tab.id"
      >
        <div class="tab-item-content">
          <div class="tab-item-header">
            <div class="tab-item-left">
              <el-icon class="drag-handle">
                <Rank />
              </el-icon>
              <span class="tab-item-title">Tab {{ index + 1 }}: {{ tab.name }}</span>
            </div>
            <div class="tab-item-actions">
              <el-button
                type="primary"
                link
                size="small"
                @click="handleEditTab(index)"
              >
                编辑
              </el-button>
              <el-button
                type="danger"
                link
                size="small"
                @click="handleDeleteTab(index)"
              >
                删除
              </el-button>
            </div>
          </div>
          <div class="tab-item-info">
            <el-tag size="small" type="info">
              模式: {{ tab.pattern }}
            </el-tag>

            <el-tag v-if="tab.leftTreeCategoryTypeCode" size="small" type="warning">
              分类类型: {{ tab.leftTreeCategoryTypeCode }}
            </el-tag>
            <el-tag size="small" type="primary">
              显示顺序: {{ tab.displayOrder + 1 }}
            </el-tag>
            <el-tag v-if="index === 0" size="small" type="warning">
              默认Tab
            </el-tag>
          </div>
        </div>
      </div>
    </div>

    <!-- 添加Tab按钮 -->
    <el-button
      type="primary"
      :icon="Plus"
      style="width: 100%; margin-top: 12px"
      @click="handleAddTab"
    >
      添加Tab
    </el-button>

    <!-- Tab编辑对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="editingIndex === -1 ? '添加Tab' : '编辑Tab'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="formRef"
        :model="editingTab"
        :rules="rules"
        label-width="120px"
      >
        <el-form-item label="Tab名称" prop="name">
          <el-input
            v-model="editingTab.name"
            placeholder="请输入Tab名称（1-20个字符）"
            maxlength="20"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="架构模式" prop="pattern">
          <el-select
            v-model="editingTab.pattern"
            placeholder="请选择架构模式"
            style="width: 100%"
          >
            <el-option label="模式A - 纯分类树" value="A" />
            <el-option label="模式B - 分类+模型混合树" value="B" />
            <el-option label="模式C - 分类即实体" value="C" />
            <el-option label="模式D - 自定义模式" value="D" />
          </el-select>
        </el-form-item>

        <el-form-item label="业务类型" prop="leftTreeBusinessType">
          <el-select
            v-model="editingTab.leftTreeBusinessType"
            placeholder="请选择业务类型（可选）"
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="type in businessTypeOptions"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>
          <div class="form-item-tip">
            用于模型、实体相关的业务维度。
          </div>
        </el-form-item>

        <el-form-item label="左树分类类型" prop="leftTreeCategoryTypeCode">
          <el-select
            v-model="editingTab.leftTreeCategoryTypeCode"
            placeholder="请选择分类类型（解耦后使用）"
            clearable
            style="width: 100%"
          >
            <el-option
              v-for="type in categoryTypeOptions"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>
          <div class="form-item-tip">
            用于左侧树的分类加载。如果不选择，加载左树时将报错（严格模式）。
          </div>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveTab">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted, nextTick, onBeforeUnmount } from 'vue'
import { Plus, Rank } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import Sortable from 'sortablejs'
import type { TabConfig } from '@/api/system/pageTemplate'
import { BusinessTypeApi } from '@/api/system/businessType'
import { CategoryTypeApi } from '@/api/system/categoryType'

/**
 * 组件属性
 */
interface Props {
  /** Tab列表 */
  modelValue: TabConfig[]
}

/**
 * 组件事件
 */
interface Emits {
  /** 更新Tab列表 */
  (e: 'update:modelValue', value: TabConfig[]): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 选项数据源
const businessTypeOptions = ref<Array<{ label: string; value: string }>>([])
const categoryTypeOptions = ref<Array<{ label: string; value: string }>>([])

/**
 * 加载选项数据
 */
const loadOptions = async () => {
  try {
    const [bizList, catList] = await Promise.all([
      BusinessTypeApi.getList(),
      CategoryTypeApi.getEnabledList()
    ])
    
    businessTypeOptions.value = bizList.map(item => ({
      label: item.label,
      value: item.value
    }))
    
    categoryTypeOptions.value = catList.map(item => ({
      label: item.name,
      value: item.code
    }))
  } catch (error) {
    console.error('[TabEditor] 加载选项失败:', error)
    ElMessage.error('加载业务或分类类型选项失败')
  }
}

// Tab列表
const tabs = ref<TabConfig[]>([])

// Tab列表DOM引用
const tabListRef = ref<HTMLElement>()

// Sortable实例
let sortableInstance: Sortable | null = null

// 对话框显示状态
const dialogVisible = ref(false)

// 正在编辑的Tab索引（-1表示新增）
const editingIndex = ref(-1)

// 表单引用
const formRef = ref<FormInstance>()

// 正在编辑的Tab数据
const editingTab = reactive<TabConfig>({
  id: '',
  name: '',
  pattern: 'A',
  leftTreeBusinessType: '',
  leftTreeCategoryTypeCode: '',
  displayOrder: 0
})

// 表单验证规则
const rules: FormRules = {
  name: [
    { required: true, message: '请输入Tab名称', trigger: 'blur' },
    { min: 1, max: 20, message: 'Tab名称长度为1-20个字符', trigger: 'blur' },
    {
      validator: (rule, value, callback) => {
        // 检查Tab名称唯一性（排除当前编辑的Tab）
        const existingNames = tabs.value
          .filter((_, index) => index !== editingIndex.value)
          .map(tab => tab.name)
        
        if (existingNames.includes(value)) {
          callback(new Error('Tab名称已存在'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ],
  pattern: [
    { required: true, message: '请选择架构模式', trigger: 'change' }
  ]
}

// 监听 modelValue 变化
watch(
  () => props.modelValue,
  (val) => {
    tabs.value = [...val]
  },
  { immediate: true, deep: true }
)

// 监听 tabs 变化
watch(
  tabs,
  (val) => {
    emit('update:modelValue', [...val])
  },
  { deep: true }
)

/**
 * 初始化拖拽排序
 */
const initSortable = () => {
  if (!tabListRef.value) return

  sortableInstance = Sortable.create(tabListRef.value, {
    animation: 150,
    handle: '.drag-handle',
    ghostClass: 'sortable-ghost',
    chosenClass: 'sortable-chosen',
    dragClass: 'sortable-drag',
    onEnd: (evt) => {
      const { oldIndex, newIndex } = evt
      if (oldIndex === undefined || newIndex === undefined) return
      if (oldIndex === newIndex) return

      // 更新Tab顺序
      const movedTab = tabs.value.splice(oldIndex, 1)[0]
      tabs.value.splice(newIndex, 0, movedTab)

      // 更新displayOrder
      tabs.value.forEach((tab, index) => {
        tab.displayOrder = index
      })

      ElMessage.success('Tab顺序已更新')
    }
  })
}

/**
 * 处理添加Tab
 */
const handleAddTab = () => {
  editingIndex.value = -1
  Object.assign(editingTab, {
    id: `tab-${Date.now()}`,
    name: '',
    pattern: 'A',
    leftTreeBusinessType: '',
    displayOrder: tabs.value.length
  })
  dialogVisible.value = true
}

/**
 * 处理编辑Tab
 */
const handleEditTab = (index: number) => {
  editingIndex.value = index
  Object.assign(editingTab, tabs.value[index])
  dialogVisible.value = true
}

/**
 * 处理删除Tab
 */
const handleDeleteTab = (index: number) => {
  if (tabs.value.length === 1) {
    ElMessage.warning('至少保留一个Tab')
    return
  }

  tabs.value.splice(index, 1)
  
  // 更新显示顺序
  tabs.value.forEach((tab, i) => {
    tab.displayOrder = i
  })

  ElMessage.success('Tab删除成功')
}

/**
 * 处理保存Tab
 */
const handleSaveTab = async () => {
  if (!formRef.value) return

  try {
    await formRef.value.validate()

    if (editingIndex.value === -1) {
      // 新增Tab
      tabs.value.push({ ...editingTab })
      ElMessage.success('Tab添加成功')
    } else {
      // 编辑Tab
      Object.assign(tabs.value[editingIndex.value], editingTab)
      ElMessage.success('Tab编辑成功')
    }

    dialogVisible.value = false
  } catch (error) {
    console.error('Tab表单验证失败:', error)
  }
}

// 组件挂载后初始化拖拽和加载选项
onMounted(() => {
  loadOptions()
  nextTick(() => {
    initSortable()
  })
})

// 组件卸载时销毁Sortable实例
onBeforeUnmount(() => {
  if (sortableInstance) {
    sortableInstance.destroy()
    sortableInstance = null
  }
})
</script>

<script lang="ts">
import { onBeforeUnmount } from 'vue'
</script>

<style scoped lang="scss">
.tab-editor {
  width: 100%;

  .tab-list {
    width: 100%;

    .tab-item {
      margin-bottom: 12px;
      padding: 12px;
      background: #f5f7fa;
      border-radius: 4px;
      border: 1px solid #e4e7ed;
      cursor: move;
      transition: all 0.3s;

      &:hover {
        border-color: #409eff;
        box-shadow: 0 2px 8px rgba(64, 158, 255, 0.2);
      }

      .tab-item-content {
        .tab-item-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 8px;

          .tab-item-left {
            display: flex;
            align-items: center;
            gap: 8px;

            .drag-handle {
              cursor: move;
              color: #909399;
              font-size: 16px;

              &:hover {
                color: #409eff;
              }
            }

            .tab-item-title {
              font-size: 14px;
              font-weight: 500;
              color: #303133;
            }
          }

          .tab-item-actions {
            display: flex;
            gap: 8px;
          }
        }

        .tab-item-info {
          display: flex;
          gap: 8px;
          flex-wrap: wrap;
          padding-left: 24px;
        }
      }
    }

    // Sortable拖拽样式
    .sortable-ghost {
      opacity: 0.4;
      background: #409eff;
    }

    .sortable-chosen {
      border-color: #409eff;
    }

    .sortable-drag {
      opacity: 0.8;
    }
  }

  .form-item-tip {
    margin-top: 4px;
    font-size: 12px;
    color: #909399;
  }
}
</style>
