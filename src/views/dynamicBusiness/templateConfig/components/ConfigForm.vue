<template>
  <div class="config-form">
    <!-- 基础信息 -->
    <el-form
      ref="formRef"
      :model="formData"
      :rules="rules"
      label-width="120px"
      label-position="left"
    >
      <el-divider content-position="left">
        <span class="section-title">基础信息</span>
      </el-divider>

      <el-form-item label="页面名称" prop="pageName" :error="getFieldError('pageName')">
        <el-input
          v-model="formData.pageName"
          placeholder="请输入页面名称（1-50个字符）"
          maxlength="50"
          show-word-limit
          clearable
        />
        <div class="form-item-tip">
          页面的显示名称，将显示在菜单和页面标题中
        </div>
      </el-form-item>

      <el-form-item label="页面图标" prop="pageIcon">
        <IconSelect v-model="formData.pageIcon" clearable style="width: 100%;" />
        <div class="form-item-tip">
          可选，用于左侧菜单展示；不选则按业务类型使用默认图标
        </div>
      </el-form-item>

      <el-form-item label="上级菜单" prop="parentMenuId" :error="getFieldError('parentMenuId')" > 
        <el-tree-select
          v-model="formData.parentMenuId"
          :data="menuTree"
          :props="{ label: 'name', value: 'id', children: 'children' }"
          placeholder="请选择父菜单（可选，不选择则根据业务类型自动选择）"
          clearable
          filterable
          :loading="menusLoading"
          style="width: 100%"
          check-strictly
          :render-after-expand="false"
        />
        <div class="form-item-tip">
          选择父菜单后，新创建的页面将挂载到该菜单下。如果不选择，系统将根据业务类型自动选择父菜单
        </div>
      </el-form-item>

      <!-- Tab配置 -->
      <el-divider content-position="left">
        <span class="section-title">Tab配置</span>
      </el-divider>

      <el-form-item label="Tab列表" prop="tabs" style="margin: 20px 0 40px 0;" :error="getFieldError('tabs')">
        <div ref="tabListRef" class="tab-list">
          <div
            v-for="(tab, index) in formData.tabs"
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
                    v-if="!tab.isReused"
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
                <el-tag v-if="tab.isReused" size="small" type="warning">
                  复用Tab
                </el-tag>
                <el-tag size="small" type="info">
                  模式: {{ tab.pattern }}
                </el-tag>
                <el-tag v-if="tab.leftTreeCategoryTypeCode" size="small" type="success">
                  分类体系: {{ getCategoryTypeName(tab.leftTreeCategoryTypeCode) }}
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


          <el-button
            type="primary"
            :icon="Plus"
            style="width: 48%"
            @click="handleAddTab"
          >
            添加Tab
          </el-button>
          
          <el-button type="primary" :icon="CopyDocument" style="width: 48%; margin-left: 4%;" @click="handleReuseTabData">复用已有tab数据</el-button>
        </div>
          <div v-if="getFieldError('tabs') && formData.tabs.length === 0" class="form-item-error">
          {{ getFieldError('tabs') }}
        </div>
      </el-form-item>

    </el-form>

    <!-- Tab编辑对话框 -->
    <el-dialog
      v-model="tabDialogVisible"
      :title="editingTabIndex === -1 ? '添加Tab' : '编辑Tab'"
      width="600px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="tabFormRef"
        :model="editingTab"
        :rules="tabRules"
        label-width="140px"
      >
        <el-form-item label="Tab名称" prop="name">
          <el-input
            v-model="editingTab.name"
            placeholder="请输入Tab名称（1-20个字符）"
            maxlength="20"
            show-word-limit
          />
        </el-form-item>

        <el-form-item label="分类模式" prop="pattern">
          <el-select
            v-model="editingTab.pattern"
            placeholder="请选择分类模式"
            style="width: 100%"
          >
            <el-option label="简单分类" value="A" />
            <el-option label="分类附带模型" value="B" />
            <el-option label="分类附带详情" value="C" />
          </el-select>
        </el-form-item>

        <el-form-item label="左侧树的分类方法" prop="leftTreeCategoryTypeCode">
          <el-select
            v-model="editingTab.leftTreeCategoryTypeCode"
            placeholder="请选择分类体系（可选）"
            clearable
            filterable
            :loading="categoryTypesLoading"
            style="width: 100%"
          >
            <el-option
              v-for="type in categoryTypes"
              :key="type.value"
              :value="type.value"
              :label="type.label"
              :disabled="isCategoryTypeSelected(type.value)"
            >
              <span style="flex: 1">{{ type.label }}</span>
              <span v-if="isCategoryTypeSelected(type.value)" class="selected-tag">已选择</span>
            </el-option>
          </el-select>
          <div class="form-item-tip">
            左侧树显示的分类体系（来源于 CategoryType / Category 表）。<span v-if="editingTab.isReused && !editingTab.leftTreeCategoryTypeCode" class="text-warning">⚠️ 复用的视图未配置左侧树分类体系，建议手动设置</span>
          </div>
        </el-form-item>

        <el-form-item label="右侧展示哪种业务数据" prop="rightContentBusinessType">
          <el-select
            v-model="editingTab.rightContentBusinessType"
            placeholder="请选择业务数据类型"
            clearable
            filterable
            :loading="businessTypesLoading"
            style="width: 100%"
            @change="handleRightContentBusinessTypeChange"
          >
            <el-option
              v-for="type in businessTypes"
              :key="type.value"
              :label="type.label"
              :value="type.value"
            />
          </el-select>
          <div class="form-item-tip">
            右侧实体列表显示的业务数据类型。<span v-if="editingTab.isReused && !editingTab.rightContentBusinessType" class="text-warning">⚠️ 复用的视图未配置右侧业务对象，建议手动设置</span>
          </div>
        </el-form-item>

        <el-form-item 
          v-if="editingTab.rightContentBusinessType && baseFields.length > 0" 
          label="右侧数据表中显示的字段"
          prop="defaultDisplayFields"
          required
        >
          <div class="base-fields-list" :class="{ 'has-error': (editingTab.defaultDisplayFields?.length || 0) <= 1 }">
            <el-checkbox-group v-model="editingTab.defaultDisplayFields">
              <el-checkbox 
                label="name" 
                value="name"
                :disabled="true"
                :checked="true"
              >
                {{ currentEntityAlias || '实体' }}名称
              </el-checkbox>
              <el-checkbox
                v-for="field in baseFields"
                :key="field.id"
                :label="String(field.id)"
                :value="String(field.id)"
              >
                <span class="base-field-label">
                  {{ getFieldDisplayLabel(field) }}
                  <el-icon
                    class="alias-edit-icon"
                    @click.prevent="handleEditFieldAlias(field)"
                  >
                    <Edit />
                  </el-icon>
                </span>
              </el-checkbox>
            </el-checkbox-group>
          </div>
          <div class="form-item-tip">
            选择列表默认显示的字段，勾选的字段将在初始化时默认显示
          </div>
          <div v-if="(editingTab.defaultDisplayFields?.length || 0) <= 1" class="form-item-error" style="color: #f56c6c; font-size: 12px; margin-top: 4px;">
            <el-icon><component :is="Warning" /></el-icon> 必须选择至少一个除“名称”以外的显示字段。
          </div>
        </el-form-item>
        <el-form-item 
          v-else-if="editingTab.rightContentBusinessType && baseFieldsLoading" 
          label="列表显示字段"
        >
          <el-skeleton :rows="3" animated />
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="tabDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSaveTab">确定</el-button>
      </template>
    </el-dialog>

    <!-- 复用已有Tab数据选择器 -->
    <ExistingViewSelector
      v-model="existingViewSelectorVisible"
      :business-type="formData.businessType"
      :exclude-menu-id="props.excludeMenuId"
      @confirm="handleReuseTabConfirm"
    />

    <!-- 字段别名编辑弹窗 -->
    <el-dialog
      v-model="aliasDialogVisible"
      title="设置字段别名"
      width="480px"
      :close-on-click-modal="false"
    >
      <el-form label-width="80px">
        <el-form-item label="原名称">
          <span>{{ aliasDialogOriginalName || '—' }}</span>
        </el-form-item>
        <el-form-item label="当前别名">
          <span>{{ aliasDialogCurrentAlias || '（未设置）' }}</span>
        </el-form-item>
        <el-form-item label="新别名">
          <el-input
            v-model="aliasDialogNewAlias"
            placeholder="请输入新别名（留空则恢复为原名称）"
            maxlength="20"
            show-word-limit
            clearable
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="handleAliasDialogCancel">取消</el-button>
        <el-button type="primary" @click="handleAliasDialogConfirm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, watch, onMounted, onUnmounted, nextTick } from 'vue'
import { Plus, Rank, CopyDocument, Edit, Warning } from '@element-plus/icons-vue'
import type { FormInstance, FormRules } from 'element-plus'
import { ElMessage } from 'element-plus'
import Sortable from 'sortablejs'
import type { TabConfig } from '@/api/system/pageTemplate'
import { BusinessTypeApi, BusinessTypeBaseFieldApi, type BusinessTypeRespVO, type BusinessTypeBaseFieldRespVO } from '@/api/system/businessType'
import { CategoryTypeApi, type CategoryTypeRespVO } from '@/api/system/categoryType'
import { getBusinessPagesByCode } from '@/api/system/businessPortal'
import { getSimpleMenusList, type MenuVO } from '@/api/system/menu'
import { handleTree } from '@/utils/tree'
import { IconSelect } from '@/components/Icon'
import ExistingViewSelector from './ExistingViewSelector.vue'
import type { AliasOption } from '@/types/view-config'

/**
 * 扩展的Tab配置（包含复用标记、默认显示字段与别名配置）
 */
interface ExtendedTabConfig extends TabConfig {
  /** 是否为复用的Tab */
  isReused?: boolean
  /** 默认显示的字段列表（字段ID字符串数组） */
  defaultDisplayFields?: string[]
  /** 字段别名配置 */
  aliasOption?: AliasOption[]
}

/**
 * 配置表单数据
 */
export interface ConfigFormData {
  /** 页面名称 */
  pageName: string
  /** 业务类型 */
  businessType: string
  /** 页面图标（可选，用于菜单展示） */
  pageIcon?: string
  /** 父菜单ID（可选） */
  parentMenuId?: number | null
  /** Tab配置列表 */
  tabs: ExtendedTabConfig[]
  /** 字段列表 */
  fields: string[]
}

/**
 * 组件属性
 */
interface Props {
  /** 表单数据 */
  modelValue: ConfigFormData
  /** 验证错误 */
  errors?: Record<string, string>
  /** 编辑模式时需要排除的菜单ID（当前页面的 menuId） */
  excludeMenuId?: number | null
}

/**
 * 组件事件
 */
interface Emits {
  /** 更新表单数据 */
  (e: 'update:modelValue', value: ConfigFormData): void
}

const props = defineProps<Props>()
const emit = defineEmits<Emits>()

// 表单引用
const formRef = ref<FormInstance>()
const tabFormRef = ref<FormInstance>()

// Tab列表DOM引用
const tabListRef = ref<HTMLElement>()

// Sortable实例
let sortableInstance: Sortable | null = null

// 表单数据
const formData = reactive<ConfigFormData>({
  pageName: '',
  businessType: '',
  pageIcon: '',
  parentMenuId: null,
  tabs: [],
  fields: []
})

// 标记当前是否正在从 props 同步到本地表单，避免 watch 之间相互触发造成死循环
let isSyncingFromProps = false

// 业务类型选项
const businessTypes = ref<{ label: string; value: string }[]>([])
// 业务类型加载状态
const businessTypesLoading = ref(false)

// 分类类型选项（CategoryType）
const categoryTypes = ref<{ label: string; value: string }[]>([])
// 分类类型加载状态
const categoryTypesLoading = ref(false)

// 菜单树数据
const menuTree = ref<any[]>([])
// 菜单加载状态
const menusLoading = ref(false)


 /**
 * 加载分类类型列表
 */
const loadCategoryTypes = async () => {
  categoryTypesLoading.value = true
  try {
    const list: CategoryTypeRespVO[] = await CategoryTypeApi.getEnabledList()
    categoryTypes.value = (list || []).map((item) => ({
      label: item.name,
      value: item.code
    }))
  } catch (error) {
    console.error('加载分类类型列表失败:', error)
    ElMessage.error('加载分类类型列表失败')
  } finally {
    categoryTypesLoading.value = false
  }
}

/**
 * 加载业务类型列表
 */
const loadBusinessTypes = async () => {
  businessTypesLoading.value = true
  try {
    const list = await BusinessTypeApi.getSimpleList()
    businessTypes.value = list.map(item => ({
      label: item.name,
      value: item.code
    }))
  } catch (error) {
    console.error('加载业务类型列表失败:', error)
    ElMessage.error('加载业务类型列表失败')
  } finally {
    businessTypesLoading.value = false
  }
}

/**
 * 加载菜单列表
 */
const loadMenus = async () => {
  menusLoading.value = true
  try {
    const res = await getSimpleMenusList()
    const menuList: MenuVO[] = res || []
    // 转换为树形结构
    menuTree.value = handleTree(menuList, 'id', 'parentId')
  } catch (error) {
    console.error('加载菜单列表失败:', error)
    ElMessage.error('加载菜单列表失败')
  } finally {
    menusLoading.value = false
  }
}

// 可用字段选项（已废弃，现在使用业务类型的基础字段）
// const availableFields = [
//   { label: '名称', value: 'name' },
//   { label: '编号', value: 'code' },
//   { label: '型号', value: 'model' },
//   { label: '状态', value: 'status' },
//   { label: '位置', value: 'location' },
//   { label: '描述', value: 'description' },
//   { label: '创建时间', value: 'createTime' },
//   { label: '更新时间', value: 'updateTime' }
// ]

// 表单验证规则
const rules: FormRules = {
  pageName: [
    { required: true, message: '请输入页面名称', trigger: 'blur' },
    { min: 1, max: 50, message: '页面名称长度为1-50个字符', trigger: 'blur' }
  ],
  businessType: [
    { required: true, message: '请选择业务类型', trigger: 'change' }
  ],
  // parentMenuId: [
  //   { required: true, message: '请选择', trigger: 'change' }
  // ],
  tabs: [
    {
      validator: (_rule, value, callback) => {
        if (!value || value.length === 0) {
          callback(new Error('至少配置1个Tab'))
        } else {
          // 检查Tab名称唯一性
          const names = value.map((tab: TabConfig) => tab.name)
          const duplicates = names.filter((name: string, index: number) => names.indexOf(name) !== index)
          if (duplicates.length > 0) {
            callback(new Error(`Tab名称重复: ${duplicates.join(', ')}`))
          } else {
            callback()
          }
        }
      },
      trigger: 'change'
    }
  ],
  // TODO: 字段配置校验已暂停，后期恢复
  // fields: [
  //   {
  //     validator: (rule, value, callback) => {
  //       if (!value || value.length === 0) {
  //         callback(new Error('至少选择1个显示字段'))
  //       } else {
  //         callback()
  //       }
  //     },
  //     trigger: 'change'
  //   }
  // ]
}

// Tab对话框显示状态
const tabDialogVisible = ref(false)

// 复用已有Tab数据选择器显示状态
const existingViewSelectorVisible = ref(false)

// 正在编辑的Tab索引（-1表示新增）
const editingTabIndex = ref(-1)

// 正在编辑的Tab数据
const editingTab = reactive<ExtendedTabConfig>({
  id: '',
  name: '',
  pattern: 'A',
  leftTreeCategoryTypeCode: '',
  rightContentBusinessType: '', // 新增：右侧内容业务类型
  displayOrder: 0,
  defaultDisplayFields: [], // 默认显示的字段列表
  aliasOption: [] // 字段别名配置
})

// 基础字段列表
const baseFields = ref<BusinessTypeBaseFieldRespVO[]>([])
// 基础字段加载状态
const baseFieldsLoading = ref(false)
// 当前业务的别名
const currentEntityAlias = ref<string>('')

// 字段别名编辑弹窗状态
const aliasDialogVisible = ref(false)
const aliasDialogField = ref<BusinessTypeBaseFieldRespVO | null>(null)
const aliasDialogOriginalName = ref('')
const aliasDialogCurrentAlias = ref('')
const aliasDialogNewAlias = ref('')

// Tab表单验证规则
const tabRules: FormRules = {
  name: [
    { required: true, message: '请输入Tab名称', trigger: 'blur' },
    { min: 1, max: 20, message: 'Tab名称长度为1-20个字符', trigger: 'blur' }
  ],
  pattern: [
    { required: true, message: '请选择架构模式', trigger: 'change' }
  ],
  leftTreeCategoryTypeCode: [
    { required: false, message: '请选择左侧树分类体系', trigger: 'change' }
  ],
  rightContentBusinessType: [
    { required: true, message: '请选择右侧业务对象', trigger: 'change' }
  ],
  defaultDisplayFields: [
    {
      validator: (_rule, value, callback) => {
        // value 包含强制的 name；因此要求至少还有 1 个额外字段
        if (!value || !Array.isArray(value) || value.length <= 1) {
          callback(new Error('必须选择至少一个除“名称”以外的显示字段'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ],
}

// 监听 modelValue 变化，规范化 tabs 数据，确保每个 Tab 都有必填字段
watch(
  () => props.modelValue,
  (val) => {
    if (!val) return

    const normalizedTabs: ExtendedTabConfig[] = (val.tabs || []).map((tab, index) => {
      const t = tab as ExtendedTabConfig
      return {
        // 先铺开后端/父组件传入的数据
        ...t,
        // 必填：右侧业务对象，旧数据没有时给默认空字符串，后续在表单里强制用户补齐
        rightContentBusinessType: t.rightContentBusinessType ?? '',
        // 默认显示字段列表，旧数据可能不存在
        defaultDisplayFields: t.defaultDisplayFields || [],
        // 显示顺序兜底
        displayOrder: t.displayOrder ?? index
      }
    })

    // 标记为 props -> 本地 的同步过程，防止触发下面 formData 的 watch 时又反向 emit
    isSyncingFromProps = true
    Object.assign(formData, {
      ...val,
      tabs: normalizedTabs
    })
    // 在当前 tick 结束后再恢复标记，确保本次同步产生的变更不会触发反向 emit
    nextTick(() => {
      isSyncingFromProps = false
    })
  },
  { immediate: true, deep: true }
)

// 监听 formData 变化
watch(
  formData,
  (val) => {
    // 如果当前是由 props 同步过来的更新，则不再向父组件反向同步，避免死循环
    if (isSyncingFromProps) return
    emit('update:modelValue', { ...val })
  },
  { deep: true }
)

// 监听 tabs 变化，重新初始化拖拽
watch(
  () => formData.tabs.length,
  () => {
    if (formData.tabs.length > 0) {
      initSortable()
    }
  }
)

/**
 * 获取字段错误信息
 */
const getFieldError = (fieldName: string): string => {
  if (!props.errors) {
    return ''
  }
  
  // 优先返回精确匹配的错误
  if (props.errors[fieldName]) {
    return props.errors[fieldName]
  }
  
  // 支持嵌套字段，如 tabs[0].name -> tabs
  if (fieldName.includes('[')) {
    const baseField = fieldName.split('[')[0]
    return props.errors[baseField] || ''
  }
  
  // 检查是否有以该字段开头的嵌套错误（如 tabs[0].name 会匹配 tabs）
  const matchingKeys = Object.keys(props.errors).filter(key => 
    key.startsWith(fieldName + '[') || key === fieldName
  )
  
  if (matchingKeys.length > 0) {
    // 返回第一个匹配的错误
    return props.errors[matchingKeys[0]]
  }
  
  return ''
}

// 组件挂载后初始化拖拽和加载业务类型
onMounted(() => {
  // 加载分类类型列表
  loadCategoryTypes()
  // 加载业务类型列表
  loadBusinessTypes()
  // 加载菜单列表
  loadMenus()
  
  if (formData.tabs.length > 0) {
    initSortable()
  }
})

// 组件卸载时销毁Sortable实例
onUnmounted(() => {
  if (sortableInstance) {
    sortableInstance.destroy()
    sortableInstance = null
  }
})

/**
 * 处理添加Tab
 */
const handleAddTab = () => {
  editingTabIndex.value = -1
  Object.assign(editingTab, {
    id: `tab-${Date.now()}`,
    name: '',
    pattern: 'A',
    leftTreeCategoryTypeCode: '',
    rightContentBusinessType: '', // 新增：右侧内容业务类型
    displayOrder: formData.tabs.length,
    defaultDisplayFields: [], // 默认显示的字段列表（字段ID）
    aliasOption: [] // 清空别名配置
  })
  baseFields.value = []
  tabDialogVisible.value = true
}

/**
 * 处理编辑Tab
 */
const handleEditTab = async (index: number) => {
  // 边界检查
  if (!formData.tabs || formData.tabs.length === 0) {
    ElMessage.warning('没有可编辑的Tab')
    return
  }

  if (index < 0 || index >= formData.tabs.length) {
    ElMessage.error('Tab索引无效')
    return
  }

  // 检查是否为复用的Tab
  const tab = formData.tabs[index]
  if (tab.isReused) {
    ElMessage.warning('复用的Tab不能编辑')
    return
  }

  editingTabIndex.value = index
  console.log('formData.tabs[index]',   formData.tabs[index])
  const existingFields = (formData.tabs[index] as ExtendedTabConfig).defaultDisplayFields || []
  // 确保 "name" 字段在列表中（因为提交时会过滤掉，所以编辑时需要重新添加）
  const fieldsWithName = existingFields.includes('name') ? existingFields : ['name', ...existingFields]
  
  Object.assign(editingTab, {
    ...formData.tabs[index],
    defaultDisplayFields: fieldsWithName
  })
  
  // 如果已有右侧业务对象，加载基础字段（会同时加载别名）
  if (editingTab.rightContentBusinessType) {
    await loadBaseFields(editingTab.rightContentBusinessType)
  } else {
    baseFields.value = []
    currentEntityAlias.value = ''
  }
  
  tabDialogVisible.value = true
}

/**
 * 处理删除Tab
 */
const handleDeleteTab = (index: number) => {
  // 边界检查
  if (!formData.tabs || formData.tabs.length === 0) {
    ElMessage.warning('没有可删除的Tab')
    return
  }

  if (index < 0 || index >= formData.tabs.length) {
    ElMessage.error('Tab索引无效')
    return
  }

  // 检查是否是最后一个Tab
  if (formData.tabs.length === 1) {
    ElMessage.warning('至少需要保留一个Tab')
    return
  }

  // 删除Tab
  formData.tabs.splice(index, 1)
  
  // 更新显示顺序
  updateDisplayOrder()

  ElMessage.success('Tab删除成功')
}

/**
 * 更新Tab的显示顺序
 */
const updateDisplayOrder = () => {
  formData.tabs.forEach((tab, i) => {
    tab.displayOrder = i
  })
}

/**
 * 初始化拖拽排序
 */
const initSortable = async () => {
  await nextTick()
  
  if (!tabListRef.value) return

  // 如果已存在实例，先销毁
  if (sortableInstance) {
    sortableInstance.destroy()
    sortableInstance = null
  }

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

      // 移动Tab
      const movedTab = formData.tabs.splice(oldIndex, 1)[0]
      formData.tabs.splice(newIndex, 0, movedTab)

      // 更新显示顺序
      updateDisplayOrder()

      ElMessage.success('Tab顺序已更新')
    }
  })
}

/**
 * 获取分类类型名称
 */
const getCategoryTypeName = (code: string): string => {
  const type = categoryTypes.value.find(item => item.value === code)
  return type ? type.label : code
}

/**
 * 判断分类体系是否已被其他Tab选择（需要同时匹配分类体系和模式）
 */
const isCategoryTypeSelected = (categoryTypeCode: string): boolean => {
  if (!categoryTypeCode) return false
  
  // 检查所有已存在的Tab（排除当前正在编辑的Tab）
  return formData.tabs.some((tab, index) => {
    // 如果是编辑模式，排除当前正在编辑的Tab
    if (editingTabIndex.value !== -1 && index === editingTabIndex.value) {
      return false
    }
    // 检查该Tab是否选择了该分类体系，并且模式相同
    return tab.leftTreeCategoryTypeCode === categoryTypeCode && tab.pattern === editingTab.pattern
  })
}

/**
 * 判断业务类型是否已被其他Tab选择（需要同时匹配业务类型和模式）
 */
const isBusinessTypeSelected = (businessType: string): boolean => {
  if (!businessType) return false
  
  // 检查所有已存在的Tab（排除当前正在编辑的Tab）
  return formData.tabs.some((tab, index) => {
    // 如果是编辑模式，排除当前正在编辑的Tab
    if (editingTabIndex.value !== -1 && index === editingTabIndex.value) {
      return false
    }
    // 检查该Tab是否选择了该业务类型，并且模式相同
    return tab.rightContentBusinessType === businessType && tab.pattern === editingTab.pattern
  })
}

/**
 * 加载业务类型的基础字段
 */
const loadBaseFields = async (businessTypeCode: string) => {
  if (!businessTypeCode) {
    baseFields.value = []
    currentEntityAlias.value = ''
    return
  }

  baseFieldsLoading.value = true
  try {
    // 并行加载基础字段和业务别名
    const [list, businessInfo] = await Promise.all([
      BusinessTypeBaseFieldApi.listByBusinessTypeCode(businessTypeCode),
      getBusinessPagesByCode(businessTypeCode).catch(() => null)
    ])
    
    baseFields.value = Array.isArray(list) ? list : []
    currentEntityAlias.value = businessInfo?.alias || ''
    
    // 如果当前没有默认显示字段，且基础字段有数据，默认选中所有字段（使用字段ID）
    // 同时确保 "name" 字段默认勾选
    if (!editingTab.defaultDisplayFields || editingTab.defaultDisplayFields.length === 0) {
      editingTab.defaultDisplayFields = ['name', ...baseFields.value.map(field => String(field.id))]
    } else if (!editingTab.defaultDisplayFields.includes('name')) {
      // 如果已有字段但没有 "name"，添加 "name"
      editingTab.defaultDisplayFields = ['name', ...editingTab.defaultDisplayFields]
    }
  } catch (error) {
    console.error('加载基础字段失败:', error)
    ElMessage.error('加载基础字段失败')
    baseFields.value = []
    currentEntityAlias.value = ''
  } finally {
    baseFieldsLoading.value = false
  }
}

/**
 * 获取某个基础字段在当前Tab下的别名
 */
const getFieldAlias = (field: BusinessTypeBaseFieldRespVO): string => {
  const options = editingTab.aliasOption || []
  const matched = options.find(
    (opt) => String(opt.fieldId) === String(field.id) && opt.fieldCode === field.fieldCode
  )
  return matched?.alias || ''
}

/**
 * 获取列表显示字段在配置表单中的展示文案
 * - 如果存在别名，则显示「别名（原字段名）」
 * - 否则仅显示原字段名
 */
const getFieldDisplayLabel = (field: BusinessTypeBaseFieldRespVO): string => {
  const alias = getFieldAlias(field)
  if (alias) {
    return `${alias}`
  }
  return field.fieldName
}

/**
 * 在「列表显示字段」中为单个字段设置/修改别名
 * 仅修改当前正在编辑的 Tab（不直接落库，最终由应用模板统一提交）
 */
const handleEditFieldAlias = (field: BusinessTypeBaseFieldRespVO) => {
  aliasDialogField.value = field
  const currentAlias = getFieldAlias(field)
  aliasDialogOriginalName.value = field.fieldName || ''
  aliasDialogCurrentAlias.value = currentAlias || ''
  aliasDialogNewAlias.value = currentAlias || ''
  aliasDialogVisible.value = true
}

/**
 * 确认保存别名（弹窗）
 */
const handleAliasDialogConfirm = () => {
  const field = aliasDialogField.value
  if (!field) {
    aliasDialogVisible.value = false
    return
  }

  const newAlias = (aliasDialogNewAlias.value || '').trim()
  if (!editingTab.aliasOption) {
    editingTab.aliasOption = []
  }

  const idx = editingTab.aliasOption.findIndex(
    (opt) => String(opt.fieldId) === String(field.id) && opt.fieldCode === field.fieldCode
  )

  if (newAlias) {
    if (idx !== -1) {
      editingTab.aliasOption[idx] = {
        ...editingTab.aliasOption[idx],
        alias: newAlias
      }
    } else {
      editingTab.aliasOption.push({
        fieldCode: field.fieldCode,
        fieldId: field.id,
        fieldType: (field as any).dataType || 'string',
        alias: newAlias
      })
    }
  } else if (idx !== -1) {
    // 没有别名则删除已有配置
    editingTab.aliasOption.splice(idx, 1)
  }


  aliasDialogVisible.value = false
}

/**
 * 取消别名编辑（弹窗）
 */
const handleAliasDialogCancel = () => {
  aliasDialogVisible.value = false
}

/**
 * 处理右侧业务对象变化
 */
const handleRightContentBusinessTypeChange = async (businessTypeCode: string) => {
  // 清空之前的字段选择
  editingTab.defaultDisplayFields = []
  baseFields.value = []
  currentEntityAlias.value = ''
  
  if (businessTypeCode) {
    await loadBaseFields(businessTypeCode)
  }
}

// 监听 defaultDisplayFields，确保 "name" 字段始终在数组中且不能被移除
watch(
  () => editingTab.defaultDisplayFields,
  (fields) => {
    if (!fields) return
    // 如果 "name" 不在数组中，自动添加（防止用户通过其他方式取消勾选）
    if (!fields.includes('name')) {
      editingTab.defaultDisplayFields = ['name', ...fields]
    }
  },
  { deep: true, immediate: true }
)

/**
 * 处理保存Tab
 */
const handleSaveTab = async () => {
  if (!tabFormRef.value) return

  try {
    await tabFormRef.value.validate()

    // 创建保存的数据副本，排除 "name" 字段
    const saveData = {
      ...editingTab,
      defaultDisplayFields: editingTab.defaultDisplayFields
        ? editingTab.defaultDisplayFields.filter((field: string) => field !== 'name')
        : []
    }

    if (editingTabIndex.value === -1) {
      // 新增Tab
      formData.tabs.push(saveData)
    } else {
      // 编辑Tab
      Object.assign(formData.tabs[editingTabIndex.value], saveData)
    }

    tabDialogVisible.value = false
    ElMessage.success(editingTabIndex.value === -1 ? 'Tab添加成功，请点击应用模板保存！' : 'Tab编辑成功，请点击应用模板保存！')
  } catch (error) {
    console.error('Tab表单验证失败:', error)
  }
}

/**
 * 处理复用已有Tab数据
 */
const handleReuseTabData = () => {
  existingViewSelectorVisible.value = true
}

/**
 * 处理复用Tab确认
 */
const handleReuseTabConfirm = (views: any[]) => {
  if (!views || views.length === 0) {
    ElMessage.warning('请至少选择一个视图')
    return
  }

  // 将选中的视图转换为Tab配置
  views.forEach((view) => {
    // 修复：只使用视图级别的业务类型，不使用页面 businessType 作为兜底
    // 例如：当前页面是 Task，但区域视图的 leftTreeCategoryTypeCode 是 region_category
    // 如果使用 Task 作为兜底，会导致区域视图的左侧树业务类型错误
    // 如果视图没有配置业务类型，应该留空，让用户在配置表单中手动设置
    const newTab: ExtendedTabConfig = {
      id: `tab-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      name: view.viewName,
      pattern: view.pattern,
      leftTreeCategoryTypeCode: view.leftTreeCategoryTypeCode || undefined,
      rightContentBusinessType: view.rightContentBusinessType || props.modelValue.businessType, // 修复：只使用视图级别的业务类型，不兜底--(1.27晚，whq注释,加了个props.modelValue.businessType，是为了能够在绑定关联数据时，将这些右侧数据为绑定业务的分类视角收集起来，不然左侧分类没法选)
      displayOrder: formData.tabs.length,
      topLevelCategoryId: view.topLevelCategoryId,
      categorySystemName: view.categorySystemName,
      defaultDisplayFields: (view as any).defaultDisplayFields || undefined, // 保留默认显示字段配置
      isReused: true // 标记为复用的Tab
    }
    formData.tabs.push(newTab)
  })

  // 更新显示顺序
  updateDisplayOrder()

  ElMessage.success(`成功添加 ${views.length} 个复用Tab`)
}

/**
 * 验证表单
 */
const validate = async (): Promise<boolean> => {
  if (!formRef.value) return false

  try {
    await formRef.value.validate()
    return true
  } catch (error) {
    console.warn('[ConfigForm] 表单校验失败:', error)
    return false
  }
}

/**
 * 重置表单
 */
const resetFields = () => {
  formRef.value?.resetFields()
}

// 暴露方法给父组件
defineExpose({
  validate,
  resetFields
})
</script>

<style scoped lang="scss">
.config-form {
  padding: 16px;
  background: #fff;
  border-radius: 4px;

  .section-title {
    font-size: 16px;
    font-weight: 600;
    color: #303133;
  }

  .tab-list {
    width: 100%;

    .tab-item {
      margin-bottom: 12px;
      padding: 12px;
      background: #f5f7fa;
      border-radius: 4px;
      border: 1px solid #e4e7ed;

      &:hover {
        border-color: #409eff;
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
            flex: 1;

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
        }
      }
    }

    // Sortable拖拽样式
    .sortable-ghost {
      opacity: 0.5;
      background: #f0f0f0;
    }

    .sortable-chosen {
      cursor: move;
    }

    .sortable-drag {
      opacity: 0.8;
    }
  }

  .field-list {
    width: 100%;

    :deep(.el-checkbox-group) {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    :deep(.el-checkbox) {
      margin-right: 0;
    }
  }

  .base-fields-list {
    width: 100%;
    max-height: 300px;
    overflow-y: auto;
    padding: 12px;
    border: 1px solid #dcdfe6;
    border-radius: 4px;
    background: #fafafa;

    :deep(.el-checkbox-group) {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 0;
    }

    :deep(.el-checkbox) {
      margin-right: 0;
      width: 50%;
      box-sizing: border-box;
      padding-right: 12px;
    }
  }

  .form-item-tip {
    margin-top: 4px;
    font-size: 12px;
    color: #909399;

    .text-warning {
      color: #e6a23c;
      font-weight: 500;
    }
  }

  .form-item-error {
    margin-top: 4px;
    font-size: 12px;
    color: #f56c6c;
    line-height: 1.5;
  }

  // 已选择标签样式
  :deep(.el-select-dropdown__item) {
    display: flex;
    justify-content: space-between;
    align-items: center;

    .selected-tag {
      font-size: 12px;
      color: #909399;
        margin-left: 8px;
    }

    &.is-disabled {
      .selected-tag {
        font-size: 10px;
        color: #c0c4cc;
        margin-left: 8px;
      }
    }
  }

  .base-field-label {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }

  .alias-edit-icon {
    cursor: pointer;
    font-size: 14px;
    color: #909399;

    &:hover {
      color: #409EFF;
    }
  }
}
</style>

