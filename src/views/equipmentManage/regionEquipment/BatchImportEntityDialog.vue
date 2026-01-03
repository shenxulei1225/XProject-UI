<template>
  <el-dialog
    v-model="dialogVisible"
    title="批量导入实体"
    width="800px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <el-steps :active="currentStep" finish-status="success" align-center>
      <el-step title="选择设备型号" />
      <el-step title="下载模板" />
      <el-step title="上传数据" />
      <el-step title="导入结果" />
    </el-steps>

    <div class="step-content">
      <!-- 第一步：选择设备型号 -->
      <div v-if="currentStep === 0" class="step-panel">
        <div class="step-title">请选择要导入的设备型号</div>
        <el-popover
          v-model:visible="modelTreePopoverVisible"
          placement="bottom-start"
          :width="400"
          trigger="click"
          popper-class="model-tree-popover"
        >
          <template #reference>
            <el-input
              :model-value="selectedModelName"
              placeholder="请选择设备型号"
              readonly
              class="model-tree-input"
              size="large"
              clearable
              @clear="handleClearModel"
            >
              <template #suffix>
                <el-icon class="el-input__icon">
                  <ArrowDown />
                </el-icon>
              </template>
            </el-input>
          </template>
          <el-tree
            v-if="modelTreeData.length > 0"
            :data="modelTreeData"
            :props="{ children: 'children', label: 'name' }"
            node-key="id"
            :default-expand-all="true"
            :expand-on-click-node="false"
            class="model-select-tree"
            @node-click="handleModelTreeNodeClick"
          >
            <template #default="{ node, data }">
              <div 
                class="tree-node-content" 
                :class="{ 
                  'is-model': data.isModel,
                  'is-selected': selectedModelId === data.id
                }"
              >
                <span class="node-label">
                  <i class="iconfont" v-if="data.isModel" style="color: var(--el-color-primary);font-size: 14px;margin-right: 4px;">&#xe615;</i>
                  {{ node.label }}
                </span>
              </div>
            </template>
          </el-tree>
          <el-empty v-else description="暂无设备型号数据" />
        </el-popover>
        <div v-if="selectedModelId" class="model-info">
          <el-descriptions :column="1" border size="small" style="margin-top: 16px">
            <el-descriptions-item label="设备型号名称">
              {{ selectedModel?.name }}
            </el-descriptions-item>
            <el-descriptions-item label="描述" v-if="selectedModel?.description">
              {{ selectedModel.description }}
            </el-descriptions-item>
          </el-descriptions>
        </div>
      </div>

      <!-- 第二步：下载模板 -->
      <div v-if="currentStep === 1" class="step-panel">
        <div class="step-title">下载导入模板</div>
        <div class="download-tip">
          <el-alert
            type="info"
            :closable="false"
            show-icon
            style="margin-bottom: 16px"
          >
            <template #default>
              <div>请先下载模板文件，按照模板格式填写数据后再上传</div>
            </template>
          </el-alert>
        </div>
        <div class="download-section">
          <el-button
            type="primary"
            size="large"
            :icon="Download"
            :loading="downloadLoading"
            @click="handleDownloadTemplate"
          >
            下载模板表
          </el-button>
          <!-- <div class="download-tip-text">
            <el-text type="info" size="small">
              模板包含以下字段：{{ fieldNamesText }}
            </el-text>
          </div> -->
        </div>
      </div>

      <!-- 第三步：上传数据 -->
      <div v-if="currentStep === 2" class="step-panel">
        <div class="step-title">上传数据文件</div>
        <el-upload
          ref="uploadRef"
          v-model:file-list="fileList"
          :auto-upload="false"
          :limit="1"
          :on-exceed="handleExceed"
          :on-remove="handleFileRemove"
          accept=".xlsx, .xls"
          drag
          class="upload-area"
        >
          <el-icon class="el-icon--upload"><upload-filled /></el-icon>
          <div class="el-upload__text">
            将文件拖到此处，或<em>点击上传</em>
          </div>
          <template #tip>
            <div class="el-upload__tip">
              仅允许上传 xls、xlsx 格式文件，文件大小不超过 10MB
            </div>
          </template>
        </el-upload>
      </div>

      <!-- 第四步：导入结果 -->
      <div v-if="currentStep === 3" class="step-panel">
        <div class="step-title">导入结果</div>
        <div v-if="uploadResult" class="result-content">
          <el-alert
            :type="uploadResult.success ? 'success' : 'error'"
            :closable="false"
            show-icon
            :title="uploadResult.success ? '导入成功' : '导入失败'"
            style="margin-bottom: 16px"
          >
            <template #default>
              <div v-if="uploadResult.success">
                <div v-if="uploadResult.data">
                  <div v-if="uploadResult.data.successCount !== undefined">
                    成功导入：{{ uploadResult.data.successCount }} 条
                  </div>
                  <div v-if="uploadResult.data.failCount !== undefined">
                    失败：{{ uploadResult.data.failCount }} 条
                  </div>
                  <div v-if="uploadResult.data.failMessages && uploadResult.data.failMessages.length > 0">
                    <el-collapse style="margin-top: 12px">
                      <el-collapse-item title="失败详情" name="1">
                        <div
                          v-for="(msg, index) in uploadResult.data.failMessages"
                          :key="index"
                          style="color: #f56c6c; margin-bottom: 8px"
                        >
                          {{ msg }}
                        </div>
                      </el-collapse-item>
                    </el-collapse>
                  </div>
                </div>
                <div v-else>
                  {{ uploadResult.message || '导入成功' }}
                </div>
              </div>
              <div v-else>
                {{ uploadResult.message || '导入失败，请检查文件格式和内容' }}
              </div>
            </template>
          </el-alert>
        </div>
        <div v-else class="result-loading">
          <el-icon class="is-loading"><Loading /></el-icon>
          <span style="margin-left: 8px">正在处理，请稍候...</span>
        </div>
      </div>
    </div>

    <template #footer>
      <div class="dialog-footer">
        <!-- <el-button @click="handleClose">关闭</el-button> -->
        <el-button
          v-if="currentStep === 0"
          type="primary"
          :disabled="!selectedModelId"
          @click="handleNext"
        >
          下一步
        </el-button>
        <el-button
          v-if="currentStep === 1"
          @click="handlePrev"
        >
          上一步
        </el-button>
        <el-button
          v-if="currentStep === 1"
          type="primary"
          @click="handleNext"
        >
          {{ templateDownloaded ? '下一步' : '已有模板，下一步' }}
        </el-button>
        <el-button
          v-if="currentStep === 2"
          @click="handlePrev"
        >
          上一步
        </el-button>
        <el-button
          v-if="currentStep === 2"
          type="primary"
          :disabled="fileList.length === 0"
          :loading="uploading"
          @click="handleUpload"
        >
          开始导入
        </el-button>
        <el-button
          v-if="currentStep === 3"
          type="primary"
          @click="handleClose"
        >
          完成
        </el-button>
      </div>
    </template>
  </el-dialog>
</template>

<script setup>
import { ref, computed, watch } from 'vue'
import { ElMessage } from 'element-plus'
import { Download, UploadFilled, Loading, ArrowDown } from '@element-plus/icons-vue'
import * as BusinessModelApi from '@/api/businessModels'
import * as BusinessEntityApi from '@/api/businessEntities'
import * as CategoryApi from '@/api/system/category'
import * as XLSX from 'xlsx'

const props = defineProps({
  modelList: {
    type: Array,
    default: () => []
  }
})

const emit = defineEmits(['success'])

const dialogVisible = ref(false)
const currentStep = ref(0)
const selectedModelId = ref(null)
const selectedModel = ref(null)
const modelFields = ref([])
const downloadLoading = ref(false)
const templateDownloaded = ref(false)
const downloadedModelId = ref(null)
const fileList = ref([])
const uploading = ref(false)
const uploadResult = ref(null)
const uploadRef = ref(null)
const modelTreeData = ref([])
const modelTreePopoverVisible = ref(false)
const internalModelList = ref([])

// 优先使用内部加载的模型列表，如果没有则使用父组件传递的
const modelList = computed(() => {
  return internalModelList.value.length > 0 ? internalModelList.value : (props.modelList || [])
})

// 获取选中的模型名称
const selectedModelName = computed(() => {
  if (!selectedModelId.value) return ''
  const findModelInTree = (nodes) => {
    for (const node of nodes) {
      if (node.isModel && node.id === selectedModelId.value) {
        return node
      }
      if (node.children && node.children.length > 0) {
        const found = findModelInTree(node.children)
        if (found) return found
      }
    }
    return null
  }
  const model = findModelInTree(modelTreeData.value)
  return model ? model.name : ''
})

// 计算字段名称文本
const fieldNamesText = computed(() => {
  if (modelFields.value.length === 0) return '暂无字段'
  return modelFields.value.map(field => field.field?.name || '').filter(Boolean).join('、')
})

// 规范化树节点数据，将 null 的 children 转换为 undefined
const normalizeTreeData = (nodes) => {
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

// 将模型数据添加到分类树中
const addModelsToCategoryTree = (treeData, models) => {
  // 创建一个映射，key 是 categoryId，value 是该分类下的模型列表
  const categoryModelMap = new Map()
  
  models.forEach(model => {
    if (model.categoryId) {
      if (!categoryModelMap.has(model.categoryId)) {
        categoryModelMap.set(model.categoryId, [])
      }
      categoryModelMap.get(model.categoryId).push({
        ...model,
        id: model.id, // 使用模型的实际ID
        name: model.name,
        isModel: true, // 标记为模型节点
        disabled: false, // 模型节点可选
        children: undefined // 模型节点没有子节点
      })
    }
  })
  
  // 递归处理树节点，将模型添加到对应分类的 children 中
  const processNode = (node) => {
    const processedNode = { 
      ...node,
      disabled: true // 分类节点默认禁用，只能选择模型
    }
    
    // 如果该分类有模型，添加到 children 中
    if (categoryModelMap.has(node.id)) {
      const models = categoryModelMap.get(node.id)
      if (!processedNode.children) {
        processedNode.children = []
      }
      // 将模型添加到 children 的开头
      processedNode.children = [...models, ...processedNode.children]
    }
    
    // 递归处理子节点
    if (processedNode.children && processedNode.children.length > 0) {
      processedNode.children = processedNode.children.map((child) => {
        // 如果是模型节点，直接返回
        if (child.isModel) {
          return child
        }
        // 否则递归处理
        return processNode(child)
      })
    }
    
    return processedNode
  }
  
  return treeData.map(node => processNode(node))
}

// 加载模型列表（用于设备型号选择器）
const loadModelList = async () => {
  try {
    // 设备型号选择器始终使用 businessTypeCode = 3 来加载模型列表
    // 因为设备型号属于分类（businessTypeCode = 3），而不是区域（businessTypeCode = 4）
    const modelTreeBusinessTypeCode = 3
    
    const params = {
      businessTypeCode: modelTreeBusinessTypeCode
    }
    const res = await BusinessModelApi.getBusinessModelList(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    internalModelList.value = list
  } catch (error) {
    console.error('获取模型列表失败', error)
    internalModelList.value = []
  }
}

// 加载分类树
const loadCategoryTree = async () => {
  try {
    // 设备型号选择器始终加载分类树（businessTypeCode = 3），因为设备型号属于分类
    // 无论当前是区域树（businessTypeCode = 4）还是分类树（businessTypeCode = 3），设备型号都显示在分类树下
    const modelTreeBusinessTypeCode = 3
    
    const params = {
      businessTypeCode: modelTreeBusinessTypeCode
    }
    const res = await CategoryApi.getCategoryTree(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []
    // 规范化数据，确保 children 不会是 null
    let treeData = normalizeTreeData(list)
    
    // 将模型数据添加到对应分类下（设备型号选择器始终显示分类树结构）
    if (modelList.value.length > 0) {
      treeData = addModelsToCategoryTree(treeData, modelList.value)
    }
    
    modelTreeData.value = treeData
  } catch (error) {
    console.error('获取分类树失败', error)
    modelTreeData.value = []
  }
}

// 处理树节点点击
const handleModelTreeNodeClick = async (data) => {
  // 只处理模型节点
  if (!data.isModel) return
  
  selectedModelId.value = data.id
  modelTreePopoverVisible.value = false
  
  // 加载模型字段
  await handleModelChange(data.id)
}

// 清除选中的模型
const handleClearModel = () => {
  selectedModelId.value = null
  selectedModel.value = null
  modelFields.value = []
  templateDownloaded.value = false
  downloadedModelId.value = null
}

// 打开弹窗
const open = async () => {
  dialogVisible.value = true
  resetForm()
  // 先加载模型列表，再加载分类树（分类树需要模型数据来填充）
  await loadModelList()
  await loadCategoryTree()
}

// 重置表单
const resetForm = () => {
  currentStep.value = 0
  selectedModelId.value = null
  selectedModel.value = null
  modelFields.value = []
  templateDownloaded.value = false
  downloadedModelId.value = null
  fileList.value = []
  uploadResult.value = null
  modelTreePopoverVisible.value = false
  if (uploadRef.value) {
    uploadRef.value.clearFiles()
  }
}

// 关闭弹窗
const handleClose = () => {
  dialogVisible.value = false
  resetForm()
}

// 设备型号变化
const handleModelChange = async (modelId) => {
  if (!modelId) {
    selectedModel.value = null
    modelFields.value = []
    templateDownloaded.value = false
    downloadedModelId.value = null
    return
  }

  // 如果切换了设备型号，重置下载状态
  if (downloadedModelId.value !== modelId) {
    templateDownloaded.value = false
  }

  // 查找选中的模型（从树形数据中查找）
  const findModelInTree = (nodes) => {
    for (const node of nodes) {
      if (node.isModel && node.id === modelId) {
        return node
      }
      if (node.children && node.children.length > 0) {
        const found = findModelInTree(node.children)
        if (found) return found
      }
    }
    return null
  }
  selectedModel.value = findModelInTree(modelTreeData.value) || modelList.value.find(m => m.id === modelId) || null

  // 加载模型字段
  try {
    const fieldsRes = await BusinessModelApi.getModelFields(modelId)
    const fields = (Array.isArray(fieldsRes) && fieldsRes) || fieldsRes?.list || fieldsRes?.records || fieldsRes?.data || []
    modelFields.value = fields
  } catch (error) {
    console.error('获取模型字段失败', error)
    ElMessage.error('获取模型字段失败')
    modelFields.value = []
  }
}

// 下载模板
const handleDownloadTemplate = async () => {
  if (!selectedModelId.value) {
    ElMessage.warning('请先选择设备型号')
    return
  }

  if (modelFields.value.length === 0) {
    ElMessage.warning('该设备型号暂无字段，无法生成模板')
    return
  }

  downloadLoading.value = true
  try {
    // 创建工作簿
    const wb = XLSX.utils.book_new()

    // 准备表头数据
    const headers = ['实体名称']
    const fieldHeaders = []

    // 添加字段列
    modelFields.value.forEach(field => {
      const fieldName = field.field?.name || ''
      const fieldUnit = field.field?.unit || ''
      const header = fieldUnit ? `${fieldName}(${fieldUnit})` : fieldName
      fieldHeaders.push(header)
    })

    headers.push(...fieldHeaders)

    // 创建数据（只有表头，没有数据行）
    const data = [headers]

    // 创建工作表
    const ws = XLSX.utils.aoa_to_sheet(data)

    // 设置列宽
    const colWidths = headers.map(() => ({ wch: 15 }))
    ws['!cols'] = colWidths

    // 将工作表添加到工作簿
    XLSX.utils.book_append_sheet(wb, ws, '导入模板')

    // 生成Excel文件并下载
    const fileName = `${selectedModel.value?.name || '实体'}_导入模板.xlsx`
    XLSX.writeFile(wb, fileName)

    // 标记模板已下载，并记录对应的设备型号ID
    templateDownloaded.value = true
    downloadedModelId.value = selectedModelId.value
    ElMessage.success('模板下载成功')
  } catch (error) {
    console.error('生成模板失败', error)
    ElMessage.error('生成模板失败')
  } finally {
    downloadLoading.value = false
  }
}

// 下一步
const handleNext = () => {
  if (currentStep.value === 0 && !selectedModelId.value) {
    ElMessage.warning('请先选择设备型号')
    return
  }
  if (currentStep.value === 1) {
    // 可以检查是否已下载模板（可选）
  }
  currentStep.value++
}

// 上一步
const handlePrev = () => {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

// 文件超出限制
const handleExceed = () => {
  ElMessage.warning('最多只能上传一个文件')
}

// 移除文件
const handleFileRemove = () => {
  fileList.value = []
}

// 上传文件
const handleUpload = async () => {
  if (fileList.value.length === 0) {
    ElMessage.warning('请先选择要上传的文件')
    return
  }

  if (!selectedModelId.value) {
    ElMessage.warning('请先选择设备型号')
    return
  }

  uploading.value = true
  currentStep.value = 3
  uploadResult.value = null

  try {
    // TODO: 调用实际上传接口
    // 接口暂时没有，这里先模拟
    await new Promise(resolve => setTimeout(resolve, 1500))

    // 模拟成功响应
    uploadResult.value = {
      success: true,
      message: '导入成功',
      data: {
        successCount: 10,
        failCount: 0,
        failMessages: []
      }
    }

    // 实际接口调用示例（待接口准备好后替换）：
    // const formData = new FormData()
    // formData.append('file', fileList.value[0].raw)
    // formData.append('modelId', selectedModelId.value)
    // const res = await BusinessEntityApi.batchImportEntity(formData)
    // uploadResult.value = {
    //   success: res.code === 0,
    //   message: res.msg || '导入完成',
    //   data: res.data
    // }

    if (uploadResult.value.success) {
      emit('success')
    }
  } catch (error) {
    console.error('上传失败', error)
    uploadResult.value = {
      success: false,
      message: error.message || '上传失败，请稍后重试'
    }
  } finally {
    uploading.value = false
  }
}

watch(
  () => props.modelList,
  () => {
    // 如果父组件传递了模型列表，但内部列表为空，则重新加载分类树
    if (dialogVisible.value && internalModelList.value.length === 0 && props.modelList && props.modelList.length > 0) {
      loadCategoryTree()
    }
  },
  { deep: true }
)

defineExpose({
  open
})
</script>

<style scoped lang="scss">
.step-content {
  margin-top: 32px;
  min-height: 300px;
}

.step-panel {
  padding: 20px;
}

.step-title {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
  margin-bottom: 20px;
}

.model-info {
  margin-top: 16px;
}

.download-section {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 16px;
  padding: 40px 0;
}

.download-tip-text {
  margin-top: 8px;
  text-align: center;
}

.upload-area {
  margin-top: 20px;

  :deep(.el-upload) {
    width: 100%;
  }

  :deep(.el-upload-dragger) {
    width: 100%;
    padding: 40px;
  }
}

.result-content {
  padding: 20px 0;
}

.result-loading {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
  color: #909399;
}

.dialog-footer {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}

.model-tree-input {
  width: 100%;
}

.model-select-tree {
  max-height: 400px;
  overflow-y: auto;
  
  .tree-node-content {
    display: flex;
    align-items: center;
    justify-content: space-between;
    width: 100%;
    padding-right: 8px;
    flex: 1;
    
    .node-label {
      flex: 1;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      display: flex;
      align-items: center;
    }
    
    &.is-model {
      .node-label {
        color: var(--el-color-primary);
      }
    }
    
    &.is-selected {
      background-color: #f0f9ff;
      border-radius: 4px;
    }
  }
}

:deep(.el-tree-node__content) {
  &:hover {
    background-color: #f5f7fa;
  }
  
  .tree-node-content.is-selected {
    background-color: #f0f9ff;
  }
}
</style>

<style>
.model-tree-popover {
  padding: 8px;
}
</style>

