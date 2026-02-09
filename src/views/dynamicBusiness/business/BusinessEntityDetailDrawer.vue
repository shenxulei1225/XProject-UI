<template>
  <el-drawer
    v-model="visible"
    :title="drawerTitle"
    direction="rtl"
    size="50%"
    class="entity-detail-drawer"
  >
    <div v-loading="loading" style="padding: 12px 20px 0" class="detail-content">
      <div v-if="entityData" class="detail-container">
        <!-- 实体名称 - 单独一行，大字体 -->
        <div class="entity-name">{{ entityData.name || '-' }}</div>
        
        <!-- 分类 - 单独一行 -->
        <div v-if="props.showCategoryTree" class="entity-category">
          <span class="category-label">分类：</span>
          <span class="category-value">
            <template v-if="categoryToModelPath">
              <template v-if="categoryToModelPath.includes(' > ')">
                <span>{{ categoryToModelPath.split(' > ')[0] }}</span>
                <span style="margin: 0 4px;">></span>
                <el-tag type="primary" size="small" style="margin-left: 0;">
                  <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
                  {{ categoryToModelPath.split(' > ')[1] }}
                </el-tag>
              </template>
              <template v-else>
                <el-tag type="primary" size="small">
                  <i class="iconfont" style="color: var(--el-color-primary);font-size: 12px;margin-right: 4px;">&#xe615;</i>
                  {{ categoryToModelPath }}
                </el-tag>
              </template>
            </template>
            <span v-else style="color: #909399;">{{ entityData.categoryName || '-' }}</span>
          </span>
        </div>
        
        <!-- 字段信息 - 两列布局 -->
        <div class="fields-section" v-if="allDisplayFields.length > 0">
          <el-row :gutter="16">
            <el-col :span="12" v-for="item in allDisplayFields" :key="item.key" class="detail-item">
              <div class="detail-field">
                <span class="field-label">{{ item.label }}：</span>
                <span class="field-value">
                  <el-tag v-if="item.key === 'status'" :type="entityData.status === 1 ? 'success' : 'info'">
                    {{ entityData.status === 1 ? '启用' : '禁用' }}
                  </el-tag>
                  <template
                    v-else-if="
                      item.field &&
                      getFieldValue(item.field) !== null &&
                      getFieldValue(item.field) !== undefined
                    "
                  >
                    {{ formatFieldValue(item.modelField || item.field, getFieldValue(item.field)) }}
                    <span v-if="getFieldUnit(item.field)" class="unit-text">{{ getFieldUnit(item.field) }}</span>
                  </template>
                  <span v-else>-</span>
                </span>
              </div>
            </el-col>
          </el-row>
        </div>
        
        <!-- 关联业务实体 - Tab展示 -->
        <div v-if="relatedBusinessTypes.length > 0" class="related-entities-section">
          <!-- <el-divider /> -->
          <el-tabs v-model="activeRelatedTab"  @tab-change="handleTabChange">
            <el-tab-pane
              v-for="businessType in relatedBusinessTypes"
              :key="businessType.businessTypeCode"
              :label="`关联的${businessType.businessTypeName}`"
              :name="businessType.businessTypeName"
            >
            

              <div v-loading="businessType.loading" class="related-entities-list">                <template v-if="businessType.entities && businessType.entities.length > 0">
                  <div
                    v-for="relatedEntity in businessType.entities"
                    :key="relatedEntity.id"
                    class="related-entity-card"
                  >
                    <!-- 实体名称 -->
                    <div class="related-entity-header">
                      <div class="related-entity-name">{{ relatedEntity.name || '-' }}</div>
                    </div>
                    
                    <!-- 实体信息 -->
                    <div class="related-entity-body">
                      <div class="related-entity-row" v-if="relatedEntity.categoryName">
                        <span class="row-label">分类：</span>
                        <span class="row-value">{{ relatedEntity.categoryName }}</span>
                      </div>
                      
                      <!-- 显示实体字段 - 两列布局 -->
                      <template v-if="relatedEntity.modelFields && relatedEntity.modelFields.length > 0">
                        <el-row :gutter="16">
                          <el-col :span="12" v-for="field in relatedEntity.modelFields" :key="field.field.id" class="related-entity-field-item">
                            <div class="related-entity-row">
                              <span class="row-label">{{ field.field.name }}：</span>
                              <span class="row-value">
                                <template v-if="getRelatedEntityFieldValue(relatedEntity, field.field.id) !== null && getRelatedEntityFieldValue(relatedEntity, field.field.id) !== undefined">
                                  {{ formatRelatedEntityFieldValue(field, getRelatedEntityFieldValue(relatedEntity, field.field.id)) }}
                                  <span v-if="getFieldUnit(field.field)" class="unit-text">{{ getFieldUnit(field.field) }}</span>
                                </template>
                                <span v-else>-</span>
                              </span>
                            </div>
                          </el-col>
                        </el-row>
                      </template>
                    </div>
                  </div>
                </template>
                <!-- <el-empty 
                  v-else-if="!businessType.loading" 
                  description="暂无关联实体" 
                /> -->
              </div>
            </el-tab-pane>
          </el-tabs>
        </div>
      </div>
    </div>

    <template #footer>
      <div style="padding: 10px 20px">
        <el-button @click="visible = false">关 闭</el-button>
      </div>
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import { ref, computed, triggerRef } from 'vue'
import { useMessage } from '@/hooks/web/useMessage'
import * as BusinessEntityApi from '@/api/businessEntities'
import * as BusinessModelApi from '@/api/businessModels'
import * as CategoryApi from '@/api/categories'

defineOptions({ name: 'BusinessEntityDetailDrawer' })

interface ModelField {
  field: {
    id: number
    name: string
    type: string
    options?: any  // 选项列表（枚举类型等使用）
    enumOptions?: any  // 兼容旧字段名
    unit?: string | { label?: string; value?: string; name?: string }
  }
  required?: boolean
  defaultValue?: any
  validationRules?: string
  targetBusinessType?: string
  targetModelCode?: string
  displayFieldCode?: string
  targetNameFieldCode?: string
}

const message = useMessage()

// 实体名字缓存（用于关联字段显示）
const entityNameCache = ref<Record<string, string>>({})
// 正在加载的实体ID集合（避免重复加载）
const loadingEntityIds = new Set<string>()

const props = withDefaults(
  defineProps<{
    // 是否显示分类字段/分类树
    showCategoryTree?: boolean
    // 实体别名（用于显示标题）
    entityAlias?: string
  }>(),
  {
    showCategoryTree: true,
    entityAlias: ''
  }
)

const drawerTitle = computed(() => {
  const alias = props.entityAlias || '实体'
  return `${alias}详情`
})

const visible = ref(false)
const loading = ref(false)
const entityData = ref<any>(null)
const modelFields = ref<ModelField[]>([])
const activeRelatedTab = ref('')
const categoryToModelPath = ref<string>('')
const categoryToModelPaths = ref<string[]>([])

// 计算自定义字段列表（不包括状态）
const customFields = computed(() => {
  if (!entityData.value) return []
  
  const fields: any[] = []
  
  // 模型字段
  modelFields.value.forEach((modelField) => {
    fields.push({
      key: `field_${modelField.field.id}`,
      label: modelField.field.name,
      field: modelField.field,
      modelField: modelField // 保存完整的modelField对象，用于获取关联字段配置
    })
  })
  
  return fields
})

// 计算所有要显示的字段（包括状态）
const allDisplayFields = computed(() => {
  const fields: any[] = []
  
  // 添加自定义字段
  fields.push(...customFields.value)
  
  // // 添加状态字段
  // if (entityData.value && entityData.value.status !== undefined) {
  //   fields.push({
  //     key: 'status',
  //     label: '状态',
  //     value: entityData.value.status
  //   })
  // }
  
  return fields
})

// 根据字段定义从 customFields 中获取值，兼容 id / id字符串 / code 作为 key 的情况
const getCustomFieldValueByField = (customFieldsObj: any, field: any) => {
  if (!customFieldsObj || !field) return null

  const fieldId = field.id
  const fieldCode = field.code

  // 优先使用数字 id
  if (fieldId !== undefined && customFieldsObj[fieldId] !== undefined) {
    return customFieldsObj[fieldId]
  }

  // 其次尝试 id 的字符串形式
  if (fieldId !== undefined) {
    const idStr = String(fieldId)
    if (customFieldsObj[idStr] !== undefined) {
      return customFieldsObj[idStr]
    }
  }

  // 最后尝试使用字段编码 code
  if (fieldCode !== undefined && customFieldsObj[fieldCode] !== undefined) {
    return customFieldsObj[fieldCode]
  }

  return null
}

// 获取字段值
const getFieldValue = (field: any) => {
  if (!entityData.value || !entityData.value.customFields || !field) return null
  const customFields =
    typeof entityData.value.customFields === 'string'
      ? JSON.parse(entityData.value.customFields)
      : entityData.value.customFields
  return getCustomFieldValueByField(customFields, field)
}

// 获取字段单位
const getFieldUnit = (field: any) => {
  const unit = field?.unit
  if (!unit) return ''
  
  // 如果是对象，优先使用 label，否则使用 value
  if (typeof unit === 'object') {
    return unit.label || unit.value || unit.name || ''
  }
  
  // 如果是字符串，直接返回
  return unit
}

// 获取枚举选项
const getEnumOptions = (field: any) => {
  if (field.type !== 'ENUM') return []
  
  // 优先使用 options 字段（新字段名），兼容 enumOptions（旧字段名）
  const optionsData = field.options || field.enumOptions
  
  if (optionsData && Array.isArray(optionsData)) {
    return optionsData
  }
  
  if (typeof optionsData === 'string') {
    try {
      return JSON.parse(optionsData)
    } catch (e) {
      console.error('解析枚举选项失败', e)
    }
  }
  
  return []
}

// 加载关联实体的名字到缓存
const loadEntityNames = async (
  entityIds: (string | number)[],
  targetBusinessType: string,
  displayFieldCode?: string
) => {
  if (!entityIds || entityIds.length === 0 || !targetBusinessType) {
    return
  }

  // 过滤掉已经缓存过的实体ID和正在加载的实体ID
  const uncachedIds = entityIds.filter(id => {
    const cacheKey = `${targetBusinessType}_${id}`
    return !entityNameCache.value[cacheKey] && !loadingEntityIds.has(cacheKey)
  })

  if (uncachedIds.length === 0) {
    return
  }

  // 标记这些实体ID为正在加载
  uncachedIds.forEach(id => {
    const cacheKey = `${targetBusinessType}_${id}`
    loadingEntityIds.add(cacheKey)
  })

  try {
    // 构建查询参数
    const params: any = {
      businessTypeCode: targetBusinessType,
      status: 1 // 只获取启用状态的实体
    }

    // 批量获取实体列表
    const res = await BusinessEntityApi.getBusinessEntityList(params)
    const entities = (Array.isArray(res) && res) || res?.list || res?.records || res?.data || []

    // 将实体名字存入缓存
    entities.forEach((entity: any) => {
      const cacheKey = `${targetBusinessType}_${entity.id}`
      let displayName = entity.name // 默认使用 name 字段

      // 如果指定了展示字段，尝试从 customFields 中获取
      if (displayFieldCode && entity.customFields) {
        try {
          const customFields = typeof entity.customFields === 'string' 
            ? JSON.parse(entity.customFields) 
            : entity.customFields
          // 尝试通过字段编码查找值
          const displayValue = Object.values(customFields).find((v: any) => v !== null && v !== undefined)
          if (displayValue) {
            displayName = String(displayValue)
          }
        } catch (error) {
          console.error('解析 customFields 失败:', error)
        }
      }

      entityNameCache.value[cacheKey] = displayName
      // 从正在加载集合中移除
      loadingEntityIds.delete(cacheKey)
    })
    
    // 触发响应式更新（在循环外部调用一次即可）
    triggerRef(entityNameCache)
    
    // 对于未找到的实体ID，也需要从正在加载集合中移除（避免永久标记为加载中）
    const foundIds = new Set(entities.map((e: any) => String(e.id)))
    uncachedIds.forEach(id => {
      const cacheKey = `${targetBusinessType}_${id}`
      if (!foundIds.has(String(id))) {
        // 如果实体不在返回列表中，从正在加载集合中移除，但不设置缓存
        loadingEntityIds.delete(cacheKey)
      }
    })
  } catch (error) {
    console.error('加载关联实体名字失败:', error)
    // 发生错误时，也要从正在加载集合中移除
    uncachedIds.forEach(id => {
      const cacheKey = `${targetBusinessType}_${id}`
      loadingEntityIds.delete(cacheKey)
    })
  }
}

// 格式化字段值
const formatFieldValue = (fieldOrModelField: any, value: any) => {
  if (value === null || value === undefined) return '-'
  
  // 处理field对象（可能是field对象或modelField对象）
  const field = fieldOrModelField?.field || fieldOrModelField
  const modelField = fieldOrModelField?.field ? fieldOrModelField : null
  
  // 如果是关联字段（ENTITY_REF），显示实体名字
  if (field?.type === 'ENTITY_REF' && modelField?.targetBusinessType && value) {
    const targetBusinessType = modelField.targetBusinessType
    const cacheKey = `${targetBusinessType}_${value}`
    const entityName = entityNameCache.value[cacheKey]
    // 如果缓存中有名字，返回名字；否则返回ID（应该在数据加载时批量加载）
    return entityName || String(value)
  }
  
  // 布尔类型
  if (field?.type === 'BOOLEAN') {
    return value ? '是' : '否'
  }
  
  // 枚举类型
  if (field?.type === 'ENUM') {
    const enumOptions = getEnumOptions(field)
    const option = enumOptions.find((opt: any) => opt.value === value)
    return option ? option.label : value
  }
  
  // 日期时间字符串（ISO 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
    try {
      const date = new Date(value)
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
  
  // 日期字符串（YYYY-MM-DD 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }
  
  return String(value)
}

// 批量加载字段中的关联实体名字
const loadEntityNamesForFields = async (fields: ModelField[], customFields: any) => {
  if (!fields || !customFields) return
  
  try {
    const customFieldsObj =
      typeof customFields === 'string' ? JSON.parse(customFields) : customFields
    
    // 收集所有关联字段的值
    const entityRefValueMap = new Map<string, {
      entityIds: Set<string | number>
      targetBusinessType: string
      targetModelCode?: string
      displayFieldCode?: string
    }>()
    
    fields.forEach((modelField) => {
      if (modelField.field?.type === 'ENTITY_REF' && modelField.targetBusinessType) {
        const value = getCustomFieldValueByField(customFieldsObj, modelField.field)
        if (value !== null && value !== undefined) {
          const key = `${modelField.targetBusinessType}_${modelField.targetModelCode || ''}_${
            modelField.displayFieldCode || modelField.targetNameFieldCode || ''
          }`
          if (!entityRefValueMap.has(key)) {
            entityRefValueMap.set(key, {
              entityIds: new Set(),
              targetBusinessType: modelField.targetBusinessType,
              targetModelCode: modelField.targetModelCode,
              displayFieldCode: modelField.displayFieldCode || modelField.targetNameFieldCode
            })
          }
          entityRefValueMap.get(key)!.entityIds.add(value)
        }
      }
    })
    
    // 批量加载实体名字
    const loadPromises = Array.from(entityRefValueMap.entries()).map(([_, config]) => {
      const entityIds = Array.from(config.entityIds)
      return loadEntityNames(entityIds, config.targetBusinessType, config.displayFieldCode)
    })
    
    await Promise.all(loadPromises)
  } catch (error) {
    console.error('批量加载关联实体名字失败:', error)
  }
}

// 加载关联实体的详细信息
const loadRelatedEntityDetail = async (entity: any) => {
  try {
    // 加载实体详情
    const detail = await BusinessEntityApi.getBusinessEntity({
      id: entity.id,
      businessTypeCode: entity.businessTypeCode
    })
    const data = (Array.isArray(detail) && detail) || detail?.data || detail
    
    // 加载模型字段信息
    let modelFields: any[] = []
    if (data?.modelId) {
      try {
        const fieldsRes = await BusinessModelApi.getModelFields(data.modelId)
        modelFields = (Array.isArray(fieldsRes) && fieldsRes) ||
          fieldsRes?.list ||
          fieldsRes?.records ||
          fieldsRes?.data ||
          []
      } catch (error) {
        console.error('加载关联实体字段信息失败', error)
      }
    }
    
    // 合并原有实体信息和详情，保留原有信息
    return {
      ...entity,
      ...data,
      modelFields
    }
  } catch (error) {
    console.error('加载关联实体详情失败', error)
    // 如果加载失败，返回原有实体信息，但添加空字段数组
    return {
      ...entity,
      modelFields: []
    }
  }
}

// 关联的业务类型
const relatedBusinessTypes = ref<any[]>([])
const currentEntityId = ref<number | null>(null)
const currentBusinessTypeCode = ref<string>('')

// 加载指定业务类型的关联实体
const loadEntitiesForBusinessType = async (businessType: any) => {
  console.log('loadEntitiesForBusinessType', businessType)
  if (!currentEntityId.value || businessType.loading || businessType.entities !== undefined) {
    return
  }
  
  businessType.loading = true
  try {
    // 从实体数据的 customFields 中获取 REF_Multi 字段的值（实体ID数组）
    if (!entityData.value || !entityData.value.customFields) {
      businessType.entities = null
      return
    }
    
    const customFields = typeof entityData.value.customFields === 'string' 
      ? JSON.parse(entityData.value.customFields) 
      : entityData.value.customFields
    
    // 获取当前业务类型对应的 REF_Multi 字段
    const refMultiField = businessType.refMultiField
    if (!refMultiField) {
      businessType.entities = null
      return
    }
    
    // 获取字段的 code 或 id
    // customFields 中可能使用字段的 code（如 REL_EQUIPMENT）或 id 作为 key
    // 兼容两种字段结构：
    // 1. ModelField 结构：refMultiField.field.code/id
    // 2. 字段对象本身：refMultiField.code/id
    const fieldCode = refMultiField.field?.code || refMultiField.code
    const fieldId = refMultiField.field?.id || refMultiField.id
    
    // 优先使用 code 从 customFields 中获取值（因为通常使用 code 作为 key）
    // 如果 code 不存在或对应的值不存在，则使用 id 作为后备
    let entityIds: any[] | null = null
    if (fieldCode && customFields[fieldCode] !== undefined) {
      entityIds = customFields[fieldCode]
    } else if (fieldId && customFields[fieldId] !== undefined) {
      entityIds = customFields[fieldId]
    }
    
    // 如果字段值为空或不是数组，返回空列表
    if (!entityIds || !Array.isArray(entityIds) || entityIds.length === 0) {
      businessType.entities = null
      return
    }
    
    console.log('从 REF_Multi 字段获取的实体ID列表:', entityIds)
    
    // 获取目标业务类型编码
    const targetBusinessTypeCode = businessType.targetBusinessType || businessType.businessTypeCode
    
    // 批量加载关联实体的详细信息
    const detailPromises = entityIds.map((entityId: number) => {
      return loadRelatedEntityDetail({ businessTypeCode: targetBusinessTypeCode, id: entityId })
    })
    const entityDetails = await Promise.all(detailPromises)
    console.log('获得的实体entityDetails', entityDetails)
    
    // 批量加载关联实体的名字（针对关联实体中的关联字段）
    for (const entityDetail of entityDetails) {
      if (entityDetail.modelFields && entityDetail.customFields) {
        await loadEntityNamesForFields(entityDetail.modelFields, entityDetail.customFields)
      }
    }
    
    // 更新业务类型的实体列表
    businessType.entities = entityDetails.length > 0 ? entityDetails : null
    console.log('更新后的业务类型的实体列表businessType.entities', businessType.entities)
  } catch (error) {
    console.error(`加载业务类型 ${businessType.businessTypeCode} 的关联实体失败`, error)
    businessType.entities = null
  } finally {
    businessType.loading = false
  }
}

// Tab切换处理
const handleTabChange = (tabName: string) => {
  const businessType = relatedBusinessTypes.value.find(
    (bt: any) => bt.businessTypeCode === tabName || bt.businessTypeName === tabName
  )
  if (businessType && businessType.entities === undefined) {
    loadEntitiesForBusinessType(businessType)
  }
}

// 加载关联业务类型和实体
const loadRelatedEntities = async (entityId: number, businessTypeCode: string) => {
  relatedBusinessTypes.value = []
  activeRelatedTab.value = ''
  currentEntityId.value = entityId
  currentBusinessTypeCode.value = businessTypeCode
  
  try {
    // 优先使用实体详情数据中的 fields（如果存在），否则使用 modelFields
    let fieldsToCheck: any[] = []
    
    // 检查实体详情数据中是否包含 fields 数组
    if (entityData.value && entityData.value.fields && Array.isArray(entityData.value.fields)) {
      // 使用实体详情数据中的 fields
      fieldsToCheck = entityData.value.fields
      console.log('使用实体详情数据中的 fields:', fieldsToCheck)
    } else if (modelFields.value && modelFields.value.length > 0) {
      // 使用 modelFields，需要转换为与实体详情数据中 fields 相同的格式
      fieldsToCheck = modelFields.value.map((field: ModelField) => ({
        ...field.field,
        targetBusinessType: field.targetBusinessType || (field.field as any)?.targetBusinessType,
        targetBusinessTypeName: (field.field as any)?.targetBusinessTypeName || ''
      }))
      console.log('使用 modelFields 转换后的字段:', fieldsToCheck)
    }
    
    if (fieldsToCheck.length === 0) {
      return
    }
    
    // 筛选出 REF_Multi 类型的字段
    const refMultiFields = fieldsToCheck.filter((field: any) => {
      return field?.type === 'REF_Multi' && field?.targetBusinessType
    })
    
    if (refMultiFields.length === 0) {
      return
    }
    
    console.log('找到的 REF_Multi 字段:', refMultiFields)
    
    // 根据 REF_Multi 字段构建关联业务类型列表
    relatedBusinessTypes.value = refMultiFields.map((field: any) => {
      return {
        refMultiField: field, // 保存字段信息，用于后续获取实体ID
        targetBusinessType: field.targetBusinessType,
        businessTypeCode: field.targetBusinessType,
        businessTypeName: field.targetBusinessTypeName || field.targetBusinessType,
        loading: false,
        entities: undefined // undefined表示还未加载，null表示已加载但无数据
      }
    })
    
    // 设置默认激活的tab
    if (relatedBusinessTypes.value.length > 0) {
      activeRelatedTab.value = relatedBusinessTypes.value[0].businessTypeName
      // 加载第一个tab的关联实体
      loadEntitiesForBusinessType(relatedBusinessTypes.value[0])
    }
  } catch (error) {
    console.error('加载关联业务类型失败', error)
    // 不显示错误提示，因为关联实体是可选功能
  }
}

// 获取关联实体的字段值
const getRelatedEntityFieldValue = (entity: any, fieldId: number) => {
  if (!entity || !entity.customFields) return null
  const customFields = typeof entity.customFields === 'string'
    ? JSON.parse(entity.customFields)
    : entity.customFields
  return customFields[fieldId] ?? null
}

// 格式化关联实体字段值
const formatRelatedEntityFieldValue = (fieldOrModelField: any, value: any) => {
  if (value === null || value === undefined) return '-'
  
  // 处理field对象（可能是field对象或modelField对象）
  const field = fieldOrModelField?.field || fieldOrModelField
  const modelField = fieldOrModelField?.field ? fieldOrModelField : null
  
  // 如果是关联字段（ENTITY_REF），显示实体名字
  if (field?.type === 'ENTITY_REF' && modelField?.targetBusinessType && value) {
    const targetBusinessType = modelField.targetBusinessType
    const cacheKey = `${targetBusinessType}_${value}`
    const entityName = entityNameCache.value[cacheKey]
    // 如果缓存中有名字，返回名字；否则返回ID（应该在数据加载时批量加载）
    return entityName || String(value)
  }
  
  // 布尔类型
  if (field?.type === 'BOOLEAN') {
    return value ? '是' : '否'
  }
  
  // 枚举类型
  if (field?.type === 'ENUM') {
    const enumOptions = getEnumOptions(field)
    const option = enumOptions.find((opt: any) => opt.value === value)
    return option ? option.label : value
  }
  
  // 日期时间字符串（ISO 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)) {
    try {
      const date = new Date(value)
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
  
  // 日期字符串（YYYY-MM-DD 格式）
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return value
  }
  
  return String(value)
}

// 打开详情抽屉
const open = async (entity: any) => {
  visible.value = true
  loading.value = true
  entityData.value = null
  modelFields.value = []
  relatedBusinessTypes.value = []
  activeRelatedTab.value = ''
  currentEntityId.value = null
  currentBusinessTypeCode.value = ''
  
  try {
    // 加载实体详情
    const detail = await BusinessEntityApi.getBusinessEntity({
      id: entity.id,
      businessTypeCode: entity.businessTypeCode
    })
    const data = (Array.isArray(detail) && detail) || detail?.data || detail
    
    // 加载模型信息
    let modelName = ''
    categoryToModelPath.value = ''
    categoryToModelPaths.value = []
    if (data.modelId) {
      try {
        const modelRes = await BusinessModelApi.getBusinessModel(data.modelId)
        const model = (Array.isArray(modelRes) && modelRes) || modelRes?.data || modelRes || {}
        modelName = model.name || ''
        
        // 获取模型的分类ID列表
        const categoryIds = model.categoryIds || (model.categoryId ? [model.categoryId] : [])
        
        // 如果模型绑定了分类，获取所有分类到模型的路径
        if (categoryIds.length > 0 && modelName && data.businessTypeCode) {
          try {
            const pathPromises = categoryIds.map(async (categoryId: number | string) => {
              try {
                const pathRes = await CategoryApi.getCategoryPath(Number(categoryId), data.businessTypeCode)
                // 处理API返回格式：返回的是分类路径节点数组，最后一个节点的treePath就是完整路径
                let categoryPath = ''
                if (Array.isArray(pathRes) && pathRes.length > 0) {
                  // 取最后一个节点的treePath属性
                  const lastNode = pathRes[pathRes.length - 1]
                  categoryPath = lastNode?.treePath || ''
                  // 将路径分隔符从 "/" 替换为 " > "，以匹配classIndex.vue的显示格式
                  // if (categoryPath) {
                  //   categoryPath = categoryPath.replace(/\//g, ' > ')
                  // }
                } else if (typeof pathRes === 'string') {
                  categoryPath = pathRes
                } else if (pathRes && typeof pathRes === 'object') {
                  // 兼容其他可能的返回格式
                  categoryPath = pathRes.data?.treePath || pathRes.treePath || pathRes.path || pathRes.data || ''
                  if (typeof categoryPath === 'string' && categoryPath.includes('/')) {
                    categoryPath = categoryPath.replace(/\//g, ' > ')
                  }
                }
                
                if (categoryPath && typeof categoryPath === 'string' && categoryPath.trim()) {
                  return `${categoryPath} > ${modelName}`
                }
                return modelName
              } catch (error) {
                console.error(`获取分类路径失败 (categoryId: ${categoryId}):`, error)
                return modelName
              }
            })
            const paths = await Promise.all(pathPromises)
            categoryToModelPaths.value = paths.filter(path => path)
            categoryToModelPath.value = categoryToModelPaths.value[0] || ''
          } catch (error) {
            console.error('获取分类路径失败:', error)
            categoryToModelPaths.value = modelName ? [modelName] : []
            categoryToModelPath.value = modelName
          }
        } else {
          categoryToModelPaths.value = modelName ? [modelName] : []
          categoryToModelPath.value = modelName
        }
        
        // 加载字段配置
        const fieldsRes = await BusinessModelApi.getModelFields(data.modelId)
        const fields = (Array.isArray(fieldsRes) && fieldsRes) ||
          fieldsRes?.list ||
          fieldsRes?.records ||
          fieldsRes?.data ||
          []
        modelFields.value = fields
        
        // 批量加载关联实体的名字
        await loadEntityNamesForFields(fields, data.customFields)
      } catch (error) {
        console.error('加载模型信息失败', error)
      }
    }
    
    entityData.value = {
      ...data,
      modelName
    }
    
    // 加载关联业务类型（异步加载，不影响主数据展示）
    if (data.id && data.businessTypeCode) {
      loadRelatedEntities(data.id, data.businessTypeCode)
    }
  } catch (error) {
    console.error('加载实体详情失败', error)
    message.error('加载实体详情失败')
    // 使用传入的实体数据作为后备
    entityData.value = {
      ...entity,
      modelName: entity.modelName || ''
    }
  } finally {
    loading.value = false
  }
}

defineExpose({ open })
</script>

<style scoped>


.detail-content {
  height: 100%;
  overflow-y: auto;
}

.detail-container {
  width: 100%;
}

/* 实体名称 - 大字体，单独一行 */
.entity-name {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  margin-bottom: 16px;
  line-height: 1.5;
  word-break: break-all;
}

/* 分类 - 单独一行 */
.entity-category {
  margin-bottom: 20px;
  padding-bottom: 16px;
  border-bottom: 1px solid #ebeef5;
  display: flex;
}

.category-label {
  font-size: 14px;
  color: #909399;
  margin-right: 8px;
}

.category-value {
  font-size: 14px;
  color: #303133;
  display: flex;
}

/* 字段区域 */
.fields-section {
  margin-bottom: 20px;
}

.detail-item {
  margin-bottom: 12px;
}

.detail-field {
  display: flex;
  align-items: center;
  line-height: 1.5;
}

.field-label {
  font-size: 14px;
  color: #909399;
  margin-right: 8px;
  white-space: nowrap;
}

.field-value {
  font-size: 14px;
  color: #303133;
  word-break: break-all;
  flex: 1;
}

.unit-text {
  font-size: 14px;
  color: #909399;
  margin-left: 4px;
}

/* 关联实体区域 */
.related-entities-section {
  margin-top: 20px;
}

.related-entities-list {
  padding: 12px 0;
  max-height: 500px;
  overflow-y: auto;
}

.related-entity-card {
  margin-bottom: 16px;
  padding: 16px;
  border: 1px solid #ebeef5;
  border-radius: 4px;
  background-color: #fafafa;
}

.related-entity-header {
  margin-bottom: 12px;
  padding-bottom: 12px;
  border-bottom: 1px solid #ebeef5;
}

.related-entity-name {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
  line-height: 1.5;
}

.related-entity-body {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.related-entity-row {
  display: flex;
  align-items: flex-start;
  line-height: 1.5;
  font-size: 14px;
}

.related-entity-field-item {
  margin-bottom: 12px;
}

.row-label {
  color: #909399;
  margin-right: 8px;
  white-space: nowrap;
  min-width: 80px;
}

.row-value {
  color: #303133;
  word-break: break-all;
  flex: 1;
}
</style>


<style>
.entity-detail-drawer {
  .el-drawer__header {
    margin-bottom: 0px;
  }
}
</style>