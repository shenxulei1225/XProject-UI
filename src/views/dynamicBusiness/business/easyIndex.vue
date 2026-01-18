<template>
  <div class="easy-layout">
    <!-- 左侧实体树 -->
    <el-card class="panel left" shadow="never">
      <template #header>
        <div class="panel-header">
          <span class="panel-title">数据</span>
          <div>
            
            
            <el-button type="primary"  size="small" @click="handleCreateEntity" style="margin-left: 10px;">
              <el-icon class="mr-4px"><Plus /></el-icon>
              添加数据
            </el-button>
            <el-button type="primary"  size="small" @click="handleModelManage" >
              模型管理
            </el-button>
          </div>
        </div>
      </template>
      <div v-loading="entityTreeLoading" class="entity-tree-wrapper">
        <el-tree
          v-if="entityTree && entityTree.length > 0"
          :data="entityTree"
          :props="{ children: 'children', label: 'name' }"
          :default-expand-all="entityTreeExpanded"
          :highlight-current="true"
          :expand-on-click-node="false"
          node-key="id"
          @node-click="handleEntityNodeClick"
        >
          <template #default="{ node, data }">
            <div class="tree-node-content">
              <span class="tree-node-main">
                <span class="node-label">{{ node.label }}</span>
                <el-tag v-if="data.modelName" type="info" size="small" style="margin-left: 8px;">
                  {{ data.modelName }}
                </el-tag>
              </span>
              <span class="tree-node-actions">
                <el-tooltip content="新增子数据" placement="top">
                  <el-button
                    text
                    link
                    circle
                    size="small"
                    @click.stop="handleAddChildEntity(data)"
                  >
                    <el-icon><Plus /></el-icon>
                  </el-button>
                </el-tooltip>
                <el-tooltip content="编辑" placement="top">
                  <el-button
                    text
                    link
                    circle
                    size="small"
                    @click.stop="handleEditEntity(data)"
                  >
                    <el-icon><Edit /></el-icon>
                  </el-button>
                </el-tooltip>
                <el-tooltip content="删除" placement="top">
                  <el-button
                    text
                    link
                    circle
                    size="small"
                    type="danger"
                    @click.stop="handleDeleteEntity(data)"
                  >
                    <el-icon><Delete /></el-icon>
                  </el-button>
                </el-tooltip>
              </span>
            </div>
          </template>
        </el-tree>
        <el-empty
          v-else
          class="empty-block"
          description="暂无数据"
          :image-size="110"
        >
          <span class="empty-tip">点击新增按钮添加第一条数据</span>
        </el-empty>
      </div>
      <!-- <div class="left-notice-wrapper">
        <div class="notice">
          <el-icon class="mr-4px"><Opportunity /></el-icon>
          <div class="notice-text">
            <div>分类用于组织和筛选设备，如：消防设备 &gt; 灭火器 &gt; 干粉灭火器</div>
            <div>首次添加设备时，系统会引导您选择或创建设备类型（Model）</div>
            <div>设备类型定义了设备需要记录哪些信息（如型号、位置等）</div>
          </div>
        </div>
      </div> -->
    </el-card>

    <!-- 右侧实体详情 -->
    <el-card class="panel right" shadow="never">
      <template #header>
        <div class="panel-header">
          <span class="panel-title">数据详情</span>
        </div>
      </template>

      <div v-if="entityDetail" class="detail-wrapper" v-loading="entityDetailLoading">
        <div class="detail-header">
          <div class="detail-title">
            <span class="detail-name">{{ entityDetail.name || '未命名实体' }}</span>
            <el-tag
              v-if="entityDetail.modelName"
              type="info"
              size="small"
              class="ml-8"
            >
              {{ entityDetail.modelName }}
            </el-tag>
          </div>
          <el-tag
            v-if="entityDetail.status !== undefined && entityDetail.status !== null"
            :type="entityDetail.status === 1 ? 'success' : 'info'"
            size="small"
          >
            {{ entityDetail.status === 1 ? '启用' : '禁用' }}
          </el-tag>
        </div>

        <div class="basic-info-wrapper">
          <el-descriptions
            :column="2"
            border
            size="small"
            class="basic-info"
          >
            <el-descriptions-item label="名称">
              {{ entityDetail.name || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="模型">
              {{ entityDetail.modelName || entityDetail.entityModelId || '未关联模型' }}
            </el-descriptions-item>
            <!-- <el-descriptions-item label="业务类型编码">
              {{ entityDetail.businessTypeCode || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="编号">
              {{ entityDetail.id || '-' }}
            </el-descriptions-item> -->
            <el-descriptions-item
              v-for="(value, fieldId) in getParsedCustomFields(entityDetail.customFields)"
              :key="fieldId"
              :label="getFieldName(entityDetail, fieldId)"
            >
              {{ formatFieldValue(value) }}
              <span v-if="getFieldUnit(entityDetail, fieldId)" class="field-unit">
                {{ getFieldUnit(entityDetail, fieldId) }}
              </span>
            </el-descriptions-item>
          </el-descriptions>
          <div class="basic-info-actions">
            <el-button
              size="small"
              type="primary"
              @click="handleEditEntity(selectedEntity)"
            >
              <el-icon class="mr-4px"><Edit /></el-icon>
              编辑
            </el-button>
            <el-button
              size="small"
              type="danger"
              @click="handleDeleteEntity(selectedEntity)"
            >
              <el-icon class="mr-4px"><Delete /></el-icon>
              删除
            </el-button>
          </div>
        </div>
      </div>

      <div v-else class="empty-state">
        <el-empty
          description="开始管理您的数据"
          :image-size="140"
          class="device-empty"
        />
        <div class="hint-title">您可以：</div>
        <ul class="hint-list">
          <li>点击左侧某个实体查看详情</li>
          <li>点击左侧「+添加数据」先创建数据</li>
        </ul>
      </div>
    </el-card>
  </div>
  <!-- 设备类型选择弹窗 -->
  <DeviceTypeSelectDialog
    ref="deviceTypeSelectDialogRef"
    :business-type-code="currentBusinessType"
    @select="handleDeviceTypeSelect"
  
  />
  <!-- 业务实体创建/编辑抽屉-->
  <easyEntityDrawer 
    ref="businessEntityDrawerRef"
    :default-business-type-code="currentBusinessType"
    :show-category="false"
    @success="handleEntitySaveSuccess"
    :isEasyIndex="true"
  />
  <!-- 模型管理抽屉（用于自定义模型） -->
  <ModelManageDrawer
    ref="modelManageDrawerRef"
    :current-business-type="currentBusinessType"
     @close="handleModelManageDrawerClose"
  />
</template>

<script setup lang="ts">
import { ref, onMounted, computed, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Plus, Edit, Delete } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import DeviceTypeSelectDialog from './DeviceTypeSelectDialog.vue'
import easyEntityDrawer  from './easyEntityDrawer.vue'
import ModelManageDrawer from './ModelManageDrawer.vue'
import * as CategoryApi from '@/api/system/category'
import * as BusinessModelApi from '@/api/businessModels'
import * as BusinessEntityApi from '@/api/businessEntities'

// 当前业务类型（从路由 query 中获取）
const route = useRoute()
const currentBusinessType = computed(() => {
  // 优先从 route.query 获取（标准方式）
  if (route.query.query) {
    return String(route.query.query)
  }
  // 兼容旧的 meta.query 方式
  return (route.meta as any)?.query?.query || ''
})

// 选择设备类型弹窗引用
const deviceTypeSelectDialogRef = ref<any>(null)
// 业务实体抽屉引用
const businessEntityDrawerRef = ref<any>(null)
// 模型管理抽屉引用
const modelManageDrawerRef = ref<any>(null)
// 当前选中的模型 ID
const selectedModelId = ref<string | number | null>(null)
// 当前待创建实体的父 ID（用于新增子数据时）
const pendingParentId = ref<string | number | null>(null)

// 实体树相关
const entityTree = ref<any[]>([])
const entityTreeLoading = ref(false)
const entityTreeExpanded = ref(true)
// 当前选中的树节点实体（基础信息）
const selectedEntity = ref<any>(null)
// 右侧实体详情
const entityDetail = ref<any>(null)
const entityDetailLoading = ref(false)

// 解析 customFields JSON 字符串
const getParsedCustomFields = (customFieldsStr: any) => {
  if (!customFieldsStr) return {}
  try {
    return typeof customFieldsStr === 'string' ? JSON.parse(customFieldsStr) : customFieldsStr
  } catch (error) {
    console.error('解析 customFields 失败', error)
    return {}
  }
}

// 获取字段名称
const getFieldName = (entity: any, fieldId: string | number) => {
  if (!entity || !entity.fieldMap) {
    console.log(`字段${fieldId} - entity 或 fieldMap 不存在`, { entity, fieldId })
    return `字段${fieldId}`
  }
  
  // 尝试多种格式的 key
  const keyStr = String(fieldId)
  const keyNum = Number(fieldId)
  
  // 优先尝试字符串格式
  if (entity.fieldMap[keyStr]) {
    const fieldInfo = entity.fieldMap[keyStr]
    const name = typeof fieldInfo === 'string' ? fieldInfo : (fieldInfo.name || `字段${fieldId}`)
    console.log(`找到字段名称 (字符串key): ${fieldId} -> ${name}`)
    return name
  }
  
  // 尝试数字格式
  if (!isNaN(keyNum) && entity.fieldMap[keyNum]) {
    const fieldInfo = entity.fieldMap[keyNum]
    const name = typeof fieldInfo === 'string' ? fieldInfo : (fieldInfo.name || `字段${fieldId}`)
    console.log(`找到字段名称 (数字key): ${fieldId} -> ${name}`)
    return name
  }
  
  // 如果都没有找到，输出调试信息
  console.log(`未找到字段名称: ${fieldId}`, {
    fieldId,
    keyStr,
    keyNum,
    fieldMapKeys: Object.keys(entity.fieldMap),
    fieldMap: entity.fieldMap
  })
  
  // 如果都没有找到，返回字段ID
  return `字段${fieldId}`
}

// 获取字段单位
const getFieldUnit = (entity: any, fieldId: string | number) => {
  if (!entity || !entity.fieldMap) {
    return ''
  }
  
  // 尝试多种格式的 key
  const keyStr = String(fieldId)
  const keyNum = Number(fieldId)
  
  let fieldInfo: any = null
  // 优先尝试字符串格式
  if (entity.fieldMap[keyStr]) {
    fieldInfo = entity.fieldMap[keyStr]
  } else if (!isNaN(keyNum) && entity.fieldMap[keyNum]) {
    // 尝试数字格式
    fieldInfo = entity.fieldMap[keyNum]
  }
  
  if (fieldInfo && typeof fieldInfo === 'object' && fieldInfo.unit) {
    const unit = fieldInfo.unit
    // 如果是对象，优先使用 label，否则使用 value
    if (typeof unit === 'object') {
      return unit.label || unit.value || unit.name || ''
    }
    // 如果是字符串，直接返回
    return unit
  }
  
  return ''
}

// 格式化字段值
const formatFieldValue = (value: any) => {
  if (value === null || value === undefined) return '-'

  // 如果是日期时间字符串（ISO 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
    try {
      const date = new Date(value)
      // 格式化为 YYYY-MM-DD HH:mm:ss
      const year = date.getFullYear()
      const month = String(date.getMonth() + 1).padStart(2, '0')
      const day = String(date.getDate()).padStart(2, '0')
      const hours = String(date.getHours()).padStart(2, '0')
      const minutes = String(date.getMinutes()).padStart(2, '0')
      const seconds = String(date.getSeconds()).padStart(2, '0')
      return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
    } catch (error) {
      return value
    }
  }

  // 如果是日期字符串（YYYY-MM-DD 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }

  return String(value)
}

// 打开模型管理抽屉
const handleModelManage = () => {
  if (!currentBusinessType.value) {
    ElMessage.warning('业务类型未设置，无法打开模型管理')
    return
  }
  if (modelManageDrawerRef.value && modelManageDrawerRef.value.open) {
    modelManageDrawerRef.value.open(currentBusinessType.value)
  }
}

// 创建实体
const handleCreateEntity = () => {
  console.log('点击添加实体按钮')
  // 顶级实体，不存在父 ID
  pendingParentId.value = null
  if (deviceTypeSelectDialogRef.value) {
    console.log('打开设备类型选择弹窗')
    deviceTypeSelectDialogRef.value.open()
  } else {
    console.error('deviceTypeSelectDialogRef 未找到')
  }
}

// 选择模板
const handleDeviceTypeSelect = (type: string) => {
  console.log('选择的设备类型:', type)
  // 新建模型时直接打开模型管理抽屉
  if (type === 'custom' && modelManageDrawerRef.value) {
    // 先关闭选择弹窗
    if (deviceTypeSelectDialogRef.value?.close) {
      deviceTypeSelectDialogRef.value.close()
    }
    modelManageDrawerRef.value.open(currentBusinessType.value)
    return
  }
  // 选择已有模型时，关闭选择弹窗并打开实体抽屉加载模型字段
  if (deviceTypeSelectDialogRef.value?.close) {
    deviceTypeSelectDialogRef.value.close()
  }
  selectedModelId.value = type
  const parentId = pendingParentId.value ?? undefined
  businessEntityDrawerRef.value &&
    businessEntityDrawerRef.value.open(currentBusinessType.value, parentId, type)
  // 打开实体抽屉后，重置父 ID 状态
  pendingParentId.value = null
}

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

// 加载实体树
const loadEntityTree = async () => {
  entityTreeLoading.value = true
  try {
    // 检查业务类型是否有值
    if (!currentBusinessType.value) {
      console.warn('业务类型未设置，无法加载实体树')
      entityTree.value = []
      return
    }

    // 根据业务类型加载实体列表
    const params = {
      businessTypeCode: currentBusinessType.value
    }
    const res = await CategoryApi.getCategoryTree(params)
    const list = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []

    if (list.length === 0) {
      entityTree.value = []
      return
    }

    // // 为每个实体补充模型名称（用于树节点显示）
    // const entitiesWithModel = await Promise.all(
    //   list.map(async (entity) => {
    //     let modelName = ''

    //     if (entity.modelId) {
    //       try {
    //         const modelRes = await BusinessModelApi.getBusinessModel(entity.modelId)
    //         const model = (Array.isArray(modelRes) && modelRes) || modelRes?.data || modelRes || {}
    //         modelName = model.name || ''
    //       } catch (error) {
    //         console.error(`加载实体 ${entity.id} 的模型信息失败`, error)
    //       }
    //     }

    //     return { ...entity, modelName }
    //   })
    // )

    // 将平铺的实体列表转换为树形结构
    // const treeData = handleTree(entitiesWithModel, 'id', 'parentId', 'children')
    const treeData = list
    
    // 规范化数据，确保 children 不会是 null
    entityTree.value = normalizeTreeData(treeData)
  } catch (error) {
    console.error('获取实体树失败', error)
    ElMessage.error('加载实体树失败，请检查网络连接或联系管理员')
    entityTree.value = []
  } finally {
    entityTreeLoading.value = false
  }
}
// 处理模型管理抽屉关闭事件，刷新设备类型选择弹窗的数据
const handleModelManageDrawerClose = () => {
  // 刷新设备类型选择弹窗的数据
  if (deviceTypeSelectDialogRef.value && typeof deviceTypeSelectDialogRef.value.refresh === 'function') {
    deviceTypeSelectDialogRef.value.refresh()
  }
}
// 加载右侧实体详情
const loadEntityDetail = async (data: any) => {
  if (!data) {
    entityDetail.value = null
    return
  }
  
  // 如果分类没有 entityId，则无法加载实体详情
  if (!data.entityId) {
    ElMessage.warning('该分类未关联实体，无法查看详情')
    entityDetail.value = null
    return
  }
  
  entityDetailLoading.value = true
  try {
    // 使用分类的 entityId 调用实体详情接口
    const res = await BusinessEntityApi.getBusinessEntity({ 
      businessTypeCode: currentBusinessType.value,
      id: data.entityId 
    })
    const baseEntity = (res && (res as any).data) || res || {}

    let modelName = ''
    let fieldMap: Record<string, any> = {}

    // 如果存在 modelId，加载模型信息和字段信息
    if (baseEntity.modelId) {
      try {
        // 加载模型信息获取模型名称
        const modelRes = await BusinessModelApi.getBusinessModel(baseEntity.modelId)
        const model = (Array.isArray(modelRes) && modelRes) || modelRes?.data || modelRes || {}
        modelName = model.name || ''

        // 加载模型字段信息构建 fieldMap
        const fieldsRes = await BusinessModelApi.getModelFields(baseEntity.modelId)
        const fields =
          (Array.isArray(fieldsRes) && fieldsRes) ||
          fieldsRes?.list ||
          fieldsRes?.records ||
          fieldsRes?.data ||
          []
        
        fields.forEach((fieldConfig: any) => {
          if (fieldConfig.field && fieldConfig.field.id) {
            const fieldId = fieldConfig.field.id
            // 同时存储为字符串和数字格式，确保能匹配
            fieldMap[String(fieldId)] = {
              name: fieldConfig.field.name || '',
              unit: fieldConfig.field.unit || ''
            }
            fieldMap[fieldId] = {
              name: fieldConfig.field.name || '',
              unit: fieldConfig.field.unit || ''
            }
          }
        })
        
        console.log('构建的 fieldMap:', fieldMap)
        console.log('customFields:', baseEntity.customFields)
      } catch (error) {
        console.error('加载模型信息失败', error)
      }
    }

    entityDetail.value = {
      ...baseEntity,
      modelName,
      fieldMap
    }
    
    console.log('最终 entityDetail:', entityDetail.value)
    console.log('entityDetail.fieldMap:', entityDetail.value.fieldMap)
  } catch (error) {
    console.error('获取实体详情失败', error)
    ElMessage.error('加载实体详情失败，请稍后重试')
    entityDetail.value = null
  } finally {
    entityDetailLoading.value = false
  }
}

// 新增子实体（在选中节点下添加）
const handleAddChildEntity = (data: any) => {
  if (!data || !data.id) return
  // 记录父实体 ID，后续在选择模型后打开实体抽屉时使用
  pendingParentId.value = data.id
  // 新增子数据时流程与 handleCreateEntity 一致：先选择模型再打开实体抽屉
  if (deviceTypeSelectDialogRef.value && deviceTypeSelectDialogRef.value.open) {
    deviceTypeSelectDialogRef.value.open()
  }
}

// 编辑实体
const handleEditEntity = (data: any) => {
  if (!data || !data.id) return
  // 确保传递 businessTypeCode
  const editData = {
    ...data,
    businessTypeCode: data.businessTypeCode || currentBusinessType.value
  }
  if (businessEntityDrawerRef.value && businessEntityDrawerRef.value.openForEdit) {
    businessEntityDrawerRef.value.openForEdit(editData)
  }
}

// 删除实体
const handleDeleteEntity = async (data: any) => {
  if (!data || !data.id) return
  try {
    await ElMessageBox.confirm(
      `确认删除「${data.name || ''}」及其子数据吗？此操作不可恢复！`,
      '删除确认',
      {
        type: 'warning',
        confirmButtonText: '确定',
        cancelButtonText: '取消'
      }
    )
    // await CategoryApi.deleteCategory({businessTypeCode: currentBusinessType.value, id: data.entityId })
    await CategoryApi.deleteCategory({businessTypeCode: currentBusinessType.value, id: data.id })
    ElMessage.success('删除成功')

    // 如果当前详情是被删除的实体，则清空右侧详情
    if (selectedEntity.value && selectedEntity.value.id === data.id) {
      selectedEntity.value = null
      entityDetail.value = null
    }

    // 重新加载实体树
    await loadEntityTree()
  } catch (error: any) {
    // 用户取消不提示错误
    if (error === 'cancel' || error === 'close' || error?.action === 'cancel') {
      return
    }
    console.error('删除实体失败', error)
    ElMessage.error('删除失败，请稍后重试')
  }
}

// 实体节点点击事件
const handleEntityNodeClick = async (data: any) => {
  // 保存分类数据，确保包含 businessTypeCode
  selectedEntity.value = {
    ...data,
    businessTypeCode: data.businessTypeCode || currentBusinessType.value
  }
  console.log('选中的分类:', selectedEntity.value)
  await loadEntityDetail(data)
}

// 实体保存成功回调
const handleEntitySaveSuccess = async () => {
  // 刷新实体树
  await loadEntityTree()
}

// 初始化
onMounted(async () => {
  // 调试：打印路由信息
  console.log('路由信息:', {
    path: route.path,
    fullPath: route.fullPath,
    meta: route.meta,
    query: route.query
  })
  
  // 检查业务类型是否有值
  if (!currentBusinessType.value) {
    console.warn('业务类型未设置，无法加载数据。当前路由 meta:', route.meta)
    ElMessage.warning('业务类型未设置，请检查路由参数')
    return
  }

  console.log('初始化，业务类型:', currentBusinessType.value)
  
  // 加载实体树
  await loadEntityTree()
})


</script>

<style scoped lang="scss">
.easy-layout {
  display: grid;
  grid-template-columns: 40% 60%;
  gap: 16px;
  padding: 16px;
  background: #f5f7fa;
  /* 修复：使用正确的高度计算 */
  height: calc(100vh - var(--top-tool-height, 50px) - var(--tags-view-height, 35px) - var(--app-content-padding, 10px) * 2);
  box-sizing: border-box;
  overflow: hidden; /* 防止整个布局滚动 */
}

.panel {
  height: 100%;
  display: flex;
  flex-direction: column; /* 使用 flex 布局 */
  overflow: hidden; /* 防止面板本身滚动 */
  
  :deep(.el-card__header) {
    flex-shrink: 0; /* 防止头部被压缩 */
  }
  
  :deep(.el-card__body) {
    flex: 1;
    min-height: 0; /* 重要：让 flex 子元素可以收缩 */
    overflow: hidden;
    padding: 0; /* 移除默认padding */
  }
}

.panel-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 44px;
}

.panel-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.entity-tree-wrapper {
  padding: 12px; /* 添加内边距 */
  height: 100%; /* 占满父容器 */
  overflow-y: auto; /* 允许滚动 */
  overflow-x: hidden;
}

.empty-block {
  padding: 40px 12px;
}

.empty-tip {
  color: #909399;
  font-size: 13px;
}

/* 树节点样式 */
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
      overflow: hidden;
    }
    .tree-node-actions {
      display: none;
      align-items: center;
      gap: 4px;
      flex-shrink: 0;
    }
  }

  &:hover {
    .tree-node-actions {
      display: inline-flex;
    }
  }
}

.node-label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.empty-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  color: #606266;
  gap: 12px;
  padding: 16px 24px;
  box-sizing: border-box;
}

.device-empty {
  margin-bottom: 12px;
}

.hint-title {
  font-weight: 600;
  color: #303133;
}

.hint-list {
  list-style: none;
  padding: 0;
  margin: 0;
  color: #606266;
  line-height: 1.8;
}

.hint-list li::before {
  content: '•';
  color: #409eff;
  margin-right: 6px;
}

.detail-wrapper {
  height: 100%;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 12px 16px 16px;
  box-sizing: border-box;
}

.basic-info-wrapper {
  display: flex;
  flex-direction: column;
  flex: 1;
}

.detail-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.detail-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.detail-name {
  max-width: 260px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.basic-info {
  flex-shrink: 0;
}

.basic-info-actions {
  margin-top: 18px;
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}

.custom-fields-section {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.section-title {
  font-size: 14px;
  font-weight: 600;
  margin-bottom: 8px;
  color: #303133;
}

.custom-fields-list {
  flex: 1;
  overflow-y: auto;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  padding: 8px 12px;
}

.custom-field-row {
  font-size: 13px;
  line-height: 1.6;
  color: #606266;
}

.field-label {
  color: #909399;
  margin-right: 4px;
}

.field-unit {
  color: #909399;
  margin-left: 2px;
}

.no-custom-fields {
  margin-top: 8px;
  font-size: 13px;
  color: #909399;
}

.ml-8 {
  margin-left: 8px;
}

.notice {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  background: #f8fafc;
  border: 1px solid #e4e7ed;
  border-radius: 8px;
  padding: 10px 12px;
  margin-top: 8px;
  max-width: 620px;
}

.notice-text {
  text-align: left;
  color: #606266;
  line-height: 1.6;
  font-size: 13px;
}

.left-notice-wrapper {
  padding: 0 16px 16px;
}
</style>