<template>
  <el-drawer
    v-model="dialogVisible"
    title="模型管理"
    direction="rtl"
    size="80%"
    class="model-manage-drawer"
  >
    <div class="model-manage-content">
      <!-- 左侧：模板模型树 -->
      <div class="model-tree-section">
        <div class="section-header">
          <h3 class="section-title">模板模型树</h3>
          <el-button type="primary" size="small" @click="handleRefreshTree">
            <el-icon><Refresh /></el-icon>
            刷新
          </el-button>
        </div>
        <div class="tree-container">
          <el-tree
            v-if="modelTree.length > 0"
            ref="modelTreeRef"
            :data="modelTree"
            :props="{ children: 'children', label: 'name' }"
            :default-expand-all="true"
            :highlight-current="true"
            node-key="id"
            @node-click="handleTreeNodeClick"
          >
            <template #default="{ node, data }">
              <div class="tree-node-content">
                <span class="tree-node-main">
                  <el-icon v-if="data.isTemplate" class="template-icon">
                    <Document />
                  </el-icon>
                  <el-icon v-else class="model-icon">
                    <Box />
                  </el-icon>
                  <span class="node-label">{{ node.label }}</span>
                  <el-tag v-if="data.isTemplate" type="success" size="small" class="template-tag">
                    模板
                  </el-tag>
                  <el-tag v-else type="info" size="small" class="model-tag">
                    模型
                  </el-tag>
                </span>
                <div class="tree-node-actions" @click.stop>
                  <el-button
                    v-if="data.isTemplate"
                    type="primary"
                    link
                    size="small"
                    @click.stop="handleCreateChildModel(data)"
                    title="创建子模型"
                  >
                    <el-icon><Plus /></el-icon>
                  </el-button>
                  <el-button
                    type="primary"
                    link
                    size="small"
                    @click.stop="handleEditModel(data)"
                    title="编辑"
                  >
                    <el-icon><Edit /></el-icon>
                  </el-button>
                  <el-button
                    type="danger"
                    link
                    size="small"
                    @click.stop="handleDeleteModel(data)"
                    title="删除"
                  >
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </div>
              </div>
            </template>
          </el-tree>
          <el-empty v-else description="暂无模板模型数据" :image-size="80" />
        </div>
      </div>

      <!-- 右侧：新增/编辑表单 -->
      <div class="model-form-section">
        <div class="section-header">
          <h3 class="section-title">{{ formTitle }}</h3>
        </div>
        <div class="form-container">
          <TemplateModelForm
            ref="templateModelFormRef"
            :current-business-type="currentBusinessType"
            @success="handleFormSuccess"
          />
          <!-- 如果没有选中节点，显示提示 -->
          <div v-if="!selectedNode && formType === 'create'" class="form-placeholder">
            <el-empty description="请从左侧选择模板或模型进行编辑，或直接创建新的模板/模型" :image-size="100" />
          </div>
        </div>
      </div>
    </div>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Refresh, Document, Box, Plus, Edit, Delete } from '@element-plus/icons-vue'
import { TemplateModelApi } from '@/api/template'
import TemplateModelForm from './TemplateModelForm.vue'
import { useMessage } from '@/hooks/web/useMessage'

defineOptions({ name: 'ModelManageDrawer' })

const props = defineProps<{
  currentBusinessType?: string | number
}>()

const message = useMessage()

const dialogVisible = ref(false)
const modelTree = ref<any[]>([])
const modelTreeRef = ref<any>(null)
const templateModelFormRef = ref<any>(null)
const selectedNode = ref<any>(null)
const formType = ref<'create' | 'update' | 'createChild'>('create')

// 表单标题
const formTitle = computed(() => {
  if (formType.value === 'createChild') {
    return '创建子模型'
  } else if (formType.value === 'update') {
    return '编辑模型/模板'
  } else {
    return '新增模板/模型'
  }
})

// 规范化树节点数据，将 null 的 children 转换为 undefined
const normalizeTreeData = (nodes: any[]): any[] => {
  if (!Array.isArray(nodes)) {
    return []
  }
  return nodes.map(node => {
    const normalizedNode = { ...node }
    // 将 null 的 children 转换为 undefined，空数组保持不变
    if (normalizedNode.children === null) {
      normalizedNode.children = undefined
    } else if (Array.isArray(normalizedNode.children) && normalizedNode.children.length > 0) {
      // 递归处理子节点
      normalizedNode.children = normalizeTreeData(normalizedNode.children)
    }
    return normalizedNode
  })
}

// 加载模板模型树
const loadModelTree = async () => {
  try {
    if (!props.currentBusinessType) {
      console.warn('业务类型未设置，无法加载模板模型树')
      modelTree.value = []
      return
    }
    
    const businessCode = String(props.currentBusinessType)
    const res = await TemplateModelApi.getModelTree(businessCode)
    const treeData = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    modelTree.value = normalizeTreeData(treeData)
  } catch (error) {
    console.error('获取模板模型树失败', error)
    message.error('加载模板模型树失败')
    modelTree.value = []
  }
}

// 刷新树
const handleRefreshTree = async () => {
  await loadModelTree()
  message.success('刷新成功')
}

// 树节点点击
const handleTreeNodeClick = async (data: any) => {
  selectedNode.value = data
  
  // 如果是模板，可以创建子模型；如果是模型，可以编辑
  if (data.isTemplate) {
    // 模板：可以创建子模型或编辑
    // 默认加载编辑表单
    await loadModelForEdit(data.id)
  } else {
    // 模型：只能编辑
    await loadModelForEdit(data.id)
  }
}

// 加载模型数据用于编辑
const loadModelForEdit = async (id: number) => {
  if (templateModelFormRef.value) {
    formType.value = 'update'
    templateModelFormRef.value.open('update', id, undefined, false)
  }
}

// 创建子模型
const handleCreateChildModel = async (data: any) => {
  if (templateModelFormRef.value && data.id) {
    formType.value = 'createChild'
    templateModelFormRef.value.open('createChild', data.id, undefined, false)
  }
}

// 编辑模型
const handleEditModel = async (data: any) => {
  await loadModelForEdit(data.id)
}

// 删除模型
const handleDeleteModel = async (data: any) => {
  try {
    const typeText = data.isTemplate ? '模板' : '模型'
    await ElMessageBox.confirm(
      `确定要删除${typeText}"${data.name}"吗？`,
      '提示',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )
    await TemplateModelApi.deleteModel(data.id)
    message.success('删除成功')
    await loadModelTree()
    // 清空选中状态
    selectedNode.value = null
    // 重置表单
    if (templateModelFormRef.value) {
      formType.value = 'create'
    }
  } catch (error: any) {
    if (error !== 'cancel') {
      console.error('删除失败', error)
      message.error('删除失败')
    }
  }
}

// 表单提交成功回调
const handleFormSuccess = async () => {
  // 刷新树
  await loadModelTree()
  // 重置表单类型
  formType.value = 'create'
}

// 打开抽屉
const open = async (businessType?: string | number) => {
  dialogVisible.value = true
  // 重置状态
  selectedNode.value = null
  formType.value = 'create'
  // 加载树数据
  await loadModelTree()
  // 打开新增表单
  if (templateModelFormRef.value) {
    const businessTypeCode = businessType || props.currentBusinessType
    templateModelFormRef.value.open('create', undefined, String(businessTypeCode), false)
  }
}

defineExpose({ open })
</script>

<style scoped lang="scss">
.model-manage-content {
  display: flex;
  height: 100%;
  gap: 16px;
}

.model-tree-section {
  width: 350px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  border-right: 1px solid #e4e7ed;
  padding-right: 16px;
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  
  .section-title {
    font-size: 16px;
    font-weight: 500;
    color: #303133;
    margin: 0;
  }
}

.tree-container {
  flex: 1;
  overflow-y: auto;
  padding: 8px;
}

// 树节点样式
:deep(.el-tree-node__content) {
  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding-right: 8px;
    
    .tree-node-main {
      display: flex;
      align-items: center;
      flex: 1;
      min-width: 0;
      gap: 8px;
      
      .template-icon,
      .model-icon {
        font-size: 16px;
        color: #409eff;
      }
      
      .node-label {
        flex: 1;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      
      .template-tag,
      .model-tag {
        margin-left: 8px;
        flex-shrink: 0;
      }
    }
    
    .tree-node-actions {
      display: flex;
      align-items: center;
      gap: 4px;
      opacity: 0;
      transition: opacity 0.2s ease;
      flex-shrink: 0;
      margin-left: 8px;
      
      .el-button {
        padding: 4px;
      }
    }
  }
  
  &:hover .tree-node-content .tree-node-actions {
    opacity: 1;
  }
}

.model-form-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.form-container {
  flex: 1;
  overflow-y: auto;
  position: relative;
}

.form-placeholder {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 100%;
}
</style>

<style>
.model-manage-drawer {
  .el-drawer__header {
    margin-bottom: 0 !important;
  }
  
  .el-drawer__body {
    padding: 20px;
    overflow: hidden;
  }
}
</style>
