<template>
  <div class="business-management-container">
    <!-- Tab 切换 -->
    <el-tabs v-model="activeTab" class="business-tabs">
      <el-tab-pane label="创建新业务" name="create">
        <div class="create-business-content">
          <!-- 标题 -->
          <div class="title">创建新业务</div>

          <!-- 业务名称 -->
          <div class="form-item">
            <label class="label">业务名称:</label>
            <el-input
              v-model="formData.businessName"
              placeholder="例如：区域管理"
              class="business-name-input"
            />
          </div>

          <!-- 选择管理方式 -->
          <div class="form-item">
            <div class="question-label">选择管理方式</div>
            
            <div class="radio-options">
              <!-- 列表管理选项 -->
              <div 
                class="radio-option-item" 
                :class="{ active: formData.manageType === 'list' }"
                @click="formData.manageType = 'list'"
              >
                <el-radio
                  v-model="formData.manageType"
                  label="list"
                  class="radio-btn"
                  @change="handleManageTypeChange"
                  @click.stop
                >
                  <span class="radio-text">列表管理</span>
                </el-radio>
                <div class="example-text">
                  简单列表，无分类，适合日志、事件等简单数据
                </div>
                <!-- 预留位置用于代码块或图片 -->
                <div class="code-image-slot">
                  <slot name="yes-content">
                    <!-- 简单列表预览 -->
                    <div class="flat-list-preview">
                      <div class="preview-item flat-item">
                        <i class="ep:document"></i>
                        <span>数据项一</span>
                      </div>
                      <div class="preview-item flat-item">
                        <i class="ep:document"></i>
                        <span>数据项二</span>
                      </div>
                      <div class="preview-item flat-item">
                        <i class="ep:document"></i>
                        <span>数据项三</span>
                      </div>
                      <div class="preview-item flat-item">
                        <i class="ep:document"></i>
                        <span>数据项四</span>
                      </div>
                      <div class="preview-item flat-item">
                        <i class="ep:document"></i>
                        <span>数据项五</span>
                      </div>
                    </div>
              </slot>
            </div>
          </div>

          <!-- 分类管理选项 -->
          <div 
            class="radio-option-item" 
            :class="{ active: formData.manageType === 'category' }"
            @click="formData.manageType = 'category'"
          >
            <el-radio
              v-model="formData.manageType"
              label="category"
              class="radio-btn"
              @change="handleManageTypeChange"
              @click.stop
            >
              <span class="radio-text">分类管理（推荐）</span>
            </el-radio>
            <div class="example-text">
              左侧分类树 + 右侧数据，极速分类（分类 ↔ 模型），适合设备管理等场景
            </div>
            <!-- 预留位置用于代码块或图片 -->
            <div class="code-image-slot">
              <slot name="category-content">
                <!-- 带分类的树形结构示例 - 左右布局 -->
                <div class="classification-preview">
                  <!-- 左侧分类树 -->
                  <div class="category-tree">
                    <div class="preview-item category">
                      <i class="ep:folder-opened"></i>
                      <span>消防设备</span>
                    </div>
                    <div class="preview-item subcategory active">
                      <i class="ep:arrow-right"></i>
                      <i class="ep:folder"></i>
                      <span>灭火器</span>
                    </div>
                    <div class="preview-item subcategory">
                      <i class="ep:arrow-right"></i>
                      <i class="ep:folder"></i>
                      <span>消防栓</span>
                    </div>
                    <div class="preview-item category">
                      <i class="ep:folder-opened"></i>
                      <span>安全设备</span>
                    </div>
                    <div class="preview-item subcategory">
                      <i class="ep:arrow-right"></i>
                      <i class="ep:folder"></i>
                      <span>监控摄像头</span>
                    </div>
                  </div>
                  <!-- 右侧筛选列表 - 表格形式 -->
                  <div class="filtered-list">
                    <div class="list-header">
                      <span class="filter-label">灭火器</span>
                      <span class="item-count">(3项)</span>
                    </div>
                    <table class="preview-table">
                      <thead>
                        <tr>
                          <th>设备名称</th>
                          <th>状态</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td>
                            <i class="ep:document"></i>
                            <span>干粉灭火器-A01</span>
                          </td>
                          <td>
                            <span class="status-badge normal">正常</span>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <i class="ep:document"></i>
                            <span>泡沫灭火器-B02</span>
                          </td>
                          <td>
                            <span class="status-badge normal">正常</span>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <i class="ep:document"></i>
                            <span>二氧化碳灭火器-C03</span>
                          </td>
                          <td>
                            <span class="status-badge warning">待检</span>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </slot>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部按钮 -->
      <div class="footer-buttons">
        <el-button 
          type="primary" 
          :loading="submitLoading" 
          @click="handleCreate"
        >
          创建
        </el-button>
      </div>
        </div>
      </el-tab-pane>

      <!-- 页面管理 Tab -->
      <el-tab-pane label="页面管理" name="manage">
        <div class="page-management-content">
          <div class="title">数据管理页面列表</div>
          <div class="page-list-description">
            管理已创建的数据管理页面，可以修改页面的架构模式（Pattern）
          </div>
          
          <!-- 页面列表表格 -->
          <el-table
            v-loading="pageListLoading"
            :data="pageConfigList"
            border
            stripe
            class="page-list-table"
          >
            <el-table-column prop="menuName" label="页面名称" min-width="150" />
            <el-table-column prop="menuPath" label="菜单路径" min-width="200" />
            <el-table-column label="当前模式" width="120" align="center">
              <template #default="{ row }">
                <el-tag :type="getPatternTagType(row.pattern) as any">
                  {{ getPatternLabel(row.pattern) }}
                </el-tag>
              </template>
            </el-table-column>
            <el-table-column label="操作" width="150" align="center">
              <template #default="{ row }">
                <el-button
                  type="primary"
                  link
                  @click="handleEditPattern(row)"
                >
                  修改模式
                </el-button>
              </template>
            </el-table-column>
          </el-table>

          <!-- 空状态 -->
          <el-empty
            v-if="!pageListLoading && pageConfigList.length === 0"
            description="暂无数据管理页面"
          />
        </div>
      </el-tab-pane>
    </el-tabs>

    <!-- Pattern 修改对话框 -->
    <el-dialog
      v-model="patternDialogVisible"
      title="修改页面模式"
      width="500px"
      :close-on-click-modal="false"
    >
      <div class="pattern-dialog-content">
        <div class="current-info">
          <span class="info-label">当前页面：</span>
          <span class="info-value">{{ editingPage?.menuName }}</span>
        </div>
        <div class="pattern-select">
          <span class="select-label">选择模式：</span>
          <el-radio-group v-model="selectedPattern" class="pattern-radio-group">
            <el-radio label="A" class="pattern-radio">
              <span class="pattern-name">模式A - 标准分类管理</span>
              <span class="pattern-desc">手动一个个分类</span>
            </el-radio>
            <el-radio label="B" class="pattern-radio">
              <span class="pattern-name">模式B - 极速分类管理</span>
              <span class="pattern-desc">通过模型批量分类</span>
            </el-radio>
            <el-radio label="C" class="pattern-radio">
              <span class="pattern-name">模式C - 分类即实体</span>
              <span class="pattern-desc">分类本身就是数据</span>
            </el-radio>
            <el-radio label="D" class="pattern-radio">
              <span class="pattern-name">模式D - 业务关联</span>
              <span class="pattern-desc">关联其他业务数据</span>
            </el-radio>
          </el-radio-group>
        </div>
      </div>
      <template #footer>
        <el-button @click="patternDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="patternSaving" @click="handleSavePattern">
          保存
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, nextTick, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useMessage } from '@/hooks/web/useMessage'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { useUserStoreWithOut } from '@/store/modules/user'
import * as MenuApi from '@/api/system/menu'
import * as DynamicTableApi from '@/api/system/dynamicTable'
import { TemplateModelApi, type BusinessTypeCreateReqVO } from '@/api/template'
import { PageConfigApi, PAGE_TYPE_DATA_MANAGEMENT } from '@/api/system/pageConfig'
import type { PageConfigRespVO, DataManagementConfig } from '@/api/system/pageConfig'
import type { ArchitecturePattern } from '@/types/pattern-config'
import { getPatternDefaults, updatePagePatternConfig } from '@/config/pattern-config-map'
import { CommonStatusEnum, SystemMenuTypeEnum } from '@/utils/constants'
import { ElLoading } from 'element-plus'
import * as CategoryApi from '@/api/system/category'
import { pinyin } from 'pinyin-pro'

const { wsCache } = useCache()
const message = useMessage()
const router = useRouter()
const permissionStore = usePermissionStoreWithOut()
const userStore = useUserStoreWithOut()

// 表单数据
const formData = reactive({
  businessName: '',
  manageType: '' as 'list' | 'category' | '' // list: 列表管理, category: 分类管理
})

// 提交加载状态
const submitLoading = ref(false)

// 管理方式变化事件
const handleManageTypeChange = () => {
  // 可以在这里处理管理方式变化逻辑
  console.log('管理方式变化:', formData.manageType)
}

// ==================== Tab 切换 ====================
const activeTab = ref('create')

// ==================== 页面管理相关状态 ====================
interface PageConfigItem {
  id: number
  menuId: number
  menuName: string
  menuPath: string
  pattern: ArchitecturePattern
  pageType: string
}

const pageListLoading = ref(false)
const pageConfigList = ref<PageConfigItem[]>([])
const patternDialogVisible = ref(false)
const editingPage = ref<PageConfigItem | null>(null)
const selectedPattern = ref<ArchitecturePattern>('B')
const patternSaving = ref(false)

// 获取 Pattern 标签类型
const getPatternTagType = (pattern: ArchitecturePattern): string => {
  const typeMap: Record<ArchitecturePattern, string> = {
    A: 'info',
    B: 'success',
    C: 'warning',
    D: 'danger'
  }
  return typeMap[pattern] || 'info'
}

// 获取 Pattern 标签文本
const getPatternLabel = (pattern: ArchitecturePattern): string => {
  const labelMap: Record<ArchitecturePattern, string> = {
    A: '模式A - 标准分类',
    B: '模式B - 极速分类',
    C: '模式C - 分类即实体',
    D: '模式D - 业务关联'
  }
  return labelMap[pattern] || `模式${pattern}`
}

// 加载页面配置列表
const loadPageConfigList = async () => {
  pageListLoading.value = true
  try {
    // 优化：并行加载页面配置和菜单列表，而不是串行等待
const [configsRaw, menuList] = await Promise.all([
      PageConfigApi.getPageConfigListByPageType(PAGE_TYPE_DATA_MANAGEMENT),
      MenuApi.getMenuList({})
    ])
    
    const menus = Array.isArray(menuList) ? menuList : menuList?.list || []
    const menuMap = new Map(menus.map((m: any) => [m.id, m]))
    
    // 组装页面配置列表
const configs = Array.isArray(configsRaw) ? (configsRaw as PageConfigRespVO[]) : []

    pageConfigList.value = configs.map((config: PageConfigRespVO) => {
      const menu = (menuMap.get(config.menuId) as any) || {}
      const dmConfig = config.config as DataManagementConfig
      return {
        id: config.id,
        menuId: config.menuId,
        menuName: menu?.name || `菜单ID: ${config.menuId}`,
        menuPath: menu?.path || '-',
        pattern: dmConfig?.pattern || 'B',
        pageType: config.pageType
      }
    })
  } catch (error) {
    console.error('加载页面配置列表失败:', error)
    message.error('加载页面配置列表失败')
  } finally {
    pageListLoading.value = false
  }
}

// 编辑 Pattern
const handleEditPattern = (row: PageConfigItem) => {
  editingPage.value = row
  selectedPattern.value = row.pattern
  patternDialogVisible.value = true
}

// 保存 Pattern
const handleSavePattern = async () => {
  if (!editingPage.value) return
  
  patternSaving.value = true
  try {
    await updatePagePatternConfig(editingPage.value.menuId, selectedPattern.value)
    message.success('模式修改成功')
    patternDialogVisible.value = false
    // 刷新列表
    await loadPageConfigList()
  } catch (error: any) {
    console.error('保存 Pattern 失败:', error)
    message.error(error?.msg || error?.message || '保存失败')
  } finally {
    patternSaving.value = false
  }
}

// 监听 Tab 切换，切换到页面管理时加载数据
watch(activeTab, (newTab) => {
  if (newTab === 'manage') {
    loadPageConfigList()
  }
})

// 创建按钮
const handleCreate = async () => {
  // 表单验证
  if (!formData.businessName.trim()) {
    message.warning('请输入业务名称')
    return
  }
  if (!formData.manageType) {
    message.warning('请选择管理方式')
    return
  }

  await handleNext()
}

// 中文转拼音简码（简单实现）
const chineseToCode = (chinese: string): string => {
  const map: Record<string, string> = {
    '区域': 'region',
    '设备': 'equipment', 
    '任务': 'task',
    '人员': 'person',
    '物资': 'material',
    '巡检': 'inspection',
    '维修': 'maintenance',
    '告警': 'alarm',
    '消防': 'fire',
    '安全': 'safety'
  }
  // 先尝试直接匹配
  if (map[chinese]) return map[chinese]
  // 尝试部分匹配
  for (const [key, value] of Object.entries(map)) {
    if (chinese.includes(key)) return value
  }
  // 默认使用拼音首字母 + 时间戳后4位
  const timestamp = Date.now().toString().slice(-4)
  // 简单处理：取中文的拼音首字母（这里简化为使用时间戳）
  return 'custom_' + timestamp
}

// 确定按钮 - 创建业务
const handleNext = async () => {
  submitLoading.value = true
  let loadingInstance: ReturnType<typeof ElLoading.service> | null = null
  try {
    loadingInstance = ElLoading.service({
      lock: true,
      text: '正在创建业务，请稍候...',
      background: 'rgba(0, 0, 0, 0.35)'
    })

    // 1. 创建业务类型
    // 先获取业务类型列表以计算排序值
    let maxSort = 0
    try {
      const businessTypeList = await TemplateModelApi.getBusinessTypeList()
      const list = Array.isArray(businessTypeList) ? businessTypeList : []
      if (list.length > 0) {
        const sortList = list
          .map((item: any) => Number(item.sort))
          .filter((v: any) => !Number.isNaN(v))
        if (sortList.length > 0) {
          maxSort = Math.max(...sortList) + 1
        } else {
          maxSort = 1
        }
      } else {
        maxSort = 1
      }
    } catch (error: any) {
      // 如果获取列表失败，使用默认值
      console.warn('获取业务类型列表失败，使用默认排序值:', error)
      maxSort = 1
    }

    const dictValue = chineseToCode(formData.businessName)

    // 准备备注信息
    const remark = formData.manageType === 'list' ? '列表管理' : '分类管理（极速分类）'
    
    // 创建业务类型
    const businessTypeData: BusinessTypeCreateReqVO = {
      label: formData.businessName.trim(),
      value: dictValue,
      sort: maxSort,
      status: CommonStatusEnum.ENABLE,
      remark: remark
    }
    
    // 创建业务类型，如果失败则停止执行
    try {
      await TemplateModelApi.createBusinessType(businessTypeData)
      loadingInstance?.setText('正在创建菜单...')
    } catch (error: any) {
      console.error('业务类型创建失败:', error)
      message.error(error?.msg || error?.message || '业务类型创建失败，请重试')
      return
    }

    // 2. 创建菜单
    // 使用统一的 /dynamicBusiness 目录作为父菜单（与其他动态业务页面保持一致）
    let dynamicBusinessDirId = 0 // 动态业务目录ID
    let menuPathWithoutQuery = ''
    
    // 2.1 查找或创建 /dynamicBusiness 目录
    try {
      loadingInstance?.setText('正在查找动态业务目录...')
      let menuList = await MenuApi.getMenuList({})
      let menus = Array.isArray(menuList) ? menuList : menuList?.list || []
      // 查找 /dynamicBusiness 目录（parentId: 0, path: /dynamicBusiness）
      let dynamicBusinessDir = menus.find((menu: any) => 
        menu.path === '/dynamicBusiness' && 
        menu.type === SystemMenuTypeEnum.DIR &&
        menu.parentId === 0
      )
      
      if (dynamicBusinessDir) {
        dynamicBusinessDirId = dynamicBusinessDir.id
      } else {
        // 如果不存在，创建 /dynamicBusiness 目录
        loadingInstance?.setText('正在创建动态业务目录...')
        const createDirResult = await MenuApi.createMenu({
          name: '动态业务',
          permission: '',
          type: SystemMenuTypeEnum.DIR,
          sort: 8,
          parentId: 0,
          path: '/dynamicBusiness',
          icon: 'ep:cellphone',
          component: '',
          componentName: '',
          status: CommonStatusEnum.ENABLE,
          visible: true,
          keepAlive: false,
          alwaysShow: true
        } as unknown as MenuApi.MenuVO)
        
        // 增强目录ID提取逻辑：支持多种可能的数据结构
        const extractDirId = (result: any): number | null => {
          const possiblePaths = [
            result?.id,
            result?.data?.id,
            result?.menuId,
            result?.data?.menuId,
            result?.result?.id,
            result?.result?.menuId,
            result?.body?.id,
            result?.body?.menuId
          ]
          
          for (const id of possiblePaths) {
            if (id != null && typeof id === 'number' && id > 0) {
              return id
            }
          }
          
          return null
        }
        
        const createdDirId = extractDirId(createDirResult)
        
        if (!createdDirId) {
          // ❌ 不使用兜底查询：列表查询无法保证正确性
          throw new Error('创建动态业务目录失败：后端未返回目录ID，请检查后端接口实现。如果后端接口正常，请检查返回数据结构是否符合预期。')
        }
        
        // ✅ 直接使用后端返回的目录ID
        dynamicBusinessDirId = createdDirId
        console.log('[创建业务] ✅ 从创建接口返回值获取目录ID:', createdDirId)
      }
    } catch (error: any) {
      console.error('查找/创建动态业务目录失败:', error)
      message.error(error?.msg || error?.message || '查找/创建动态业务目录失败，请重试')
      return
    }
    
    // 2.2 创建业务菜单（在 /dynamicBusiness 目录下）
    // 子菜单的 path 格式：${dictValue}?query=${dictValue}&showCategoryTree=...
    // 例如：equipment?query=equipment&showCategoryTree=1
    // 父路径是 /dynamicBusiness，子路径是 equipment，最终路由是 /dynamicBusiness/equipment
    menuPathWithoutQuery = dictValue
    const showCategoryTree = formData.manageType === 'category' ? '1' : '0'
    const menuPath = `${menuPathWithoutQuery}?query=${dictValue}&showCategoryTree=${showCategoryTree}`
    
    // 统一使用 classIndex 组件
    const componentName = 'classIndex'
    
    // 创建业务菜单，如果失败则停止执行
    let newMenuId: number | null = null
    try {
      loadingInstance?.setText('正在创建业务菜单...')
      const createMenuResult = await MenuApi.createMenu({
        alwaysShow: true,
        // component 路径应该去掉开头的 /，以便匹配 glob 导入的路径
        component: `dynamicBusiness/business/${componentName}`,
        componentName: `DynamicBusiness${dictValue.charAt(0).toUpperCase() + dictValue.slice(1)}`,
        icon: "ep:chat-line-round",
        keepAlive: true,
        name: formData.businessName.trim(),
        parentId: dynamicBusinessDirId, // 使用 /dynamicBusiness 目录ID作为父ID
        path: menuPath, // path 格式：dynamicBusiness${dictValue}?query=...，路由生成时会自动解析
        permission: "",
        sort: 1, // 目录下的第一个菜单，排序为1
        status: CommonStatusEnum.ENABLE,
        type: SystemMenuTypeEnum.MENU,
        visible: true
      } as unknown as MenuApi.MenuVO)
      
      // 增强 menuId 提取逻辑：支持多种可能的数据结构
      const extractMenuId = (result: any): number | null => {
        const possiblePaths = [
          result?.id,
          result?.data?.id,
          result?.menuId,
          result?.data?.menuId,
          result?.result?.id,
          result?.result?.menuId,
          result?.body?.id,
          result?.body?.menuId
        ]
        
        for (const id of possiblePaths) {
          if (id != null && typeof id === 'number' && id > 0) {
            return id
          }
        }
        
        return null
      }
      
      const createdMenuId = extractMenuId(createMenuResult)
      
      if (!createdMenuId) {
        // ❌ 不使用兜底查询：列表查询无法保证正确性（路径可能重复、并发问题、缓存问题等）
        // 如果后端接口正常，应该总是返回 menuId
        throw new Error('创建业务菜单失败：后端未返回 menuId，请检查后端接口实现。如果后端接口正常，请检查返回数据结构是否符合预期。')
      }
      
      // ✅ 直接使用后端返回的 menuId（最可靠的方式）
      newMenuId = createdMenuId
      console.log('[创建业务] ✅ 从创建接口返回值获取 menuId:', {
        menuId: newMenuId,
        menuName: formData.businessName.trim(),
        menuPath
      })
      
      // 验证 menuId 是否有效
      if (!newMenuId || newMenuId <= 0) {
        throw new Error(`创建业务菜单失败：menuId 无效 (${newMenuId})`)
      }
      
      loadingInstance?.setText('正在创建页面配置...')
    } catch (error: any) {
      console.error('[创建业务] ❌ 菜单创建失败:', error)
      message.error(error?.msg || error?.message || '菜单创建失败，请重试')
      return
    }

    // 2.3 创建页面配置（仅数据管理页面需要）
    // 验证 menuId 是否存在，如果不存在则抛出错误
    if (!newMenuId || newMenuId <= 0) {
      throw new Error('创建页面配置失败：menuId 无效，无法保存页面配置')
    }
    
    try {
        // 确定 pattern 配置
        // 列表管理 -> 模式A（无分类）
        // 分类管理 -> 模式B（极速分类）
        const pattern: ArchitecturePattern = formData.manageType === 'list' ? 'A' : 'B'
        
        // 获取模式默认配置
        const patternDefaults = getPatternDefaults(pattern)
        
        // 创建页面配置
        // 注意：模板引擎期望的 PageConfig 包含 views 数组、默认视图等字段
        const viewName = formData.businessName?.trim() || '默认视图'
        const configData: any = {
          pageName: formData.businessName?.trim() || dictValue,
          // 页面级基础模式配置
          pattern: patternDefaults.pattern,
          leftTreeType: patternDefaults.leftTreeType,
          rightContentType: patternDefaults.rightContentType,
          dragBehavior: patternDefaults.dragBehavior,
          addChildBehavior: patternDefaults.addChildBehavior,
          showModelManage: patternDefaults.showModelManage,
          showDeviceTypeSelect: patternDefaults.showDeviceTypeSelect,
          categoryDrawerEntityMode: patternDefaults.categoryDrawerEntityMode,
          // 视图配置（至少一个默认视图，供模板引擎解析）
          views: [
            {
              id: 'default-view',
              name: viewName,
              // 视图不显式指定 pattern，继承页面的 pattern
              pattern: null,
              // 视图的左侧树业务类型，默认继承页面业务类型
              leftTreeBusinessType: null,
              // 分类体系相关配置（使用视图名称作为分类体系名称）
              categorySystemName: formData.manageType === 'category' ? viewName : undefined,
              topLevelCategoryId: undefined, // 将在下面创建
              isDefault: true
            }
          ],
          defaultView: 'default-view',
          // 布局配置（左树右表）
          layout: {
            type: 'left-tree-right-list',
            leftWidth: '300px',
            rightWidth: 'auto'
          }
        }
        
        // 如果是分类管理，创建第一级别分类（作为分类体系根节点）
        // 使用视图名称作为分类体系名称
        if (formData.manageType === 'category' && viewName) {
          loadingInstance?.setText('正在创建分类体系...')
          const categorySystemName = viewName
          // 生成分类代码（从名称生成，使用拼音）
          const categoryCode = String(pinyin(categorySystemName, { toneType: 'none', type: 'all' }))
            .replace(/\s+/g, '_')
            .toLowerCase()
          
          // 创建第一级别分类（parentId = null，作为根分类）
          const categoryPayload: any = {
            name: categorySystemName,
            code: categoryCode,
            businessTypeCode: dictValue,
            parentId: null, // 根分类
            status: CommonStatusEnum.ENABLE,
            sort: 0,
            description: `${categorySystemName}分类体系`
          }
          
          const createdCategory = await CategoryApi.createCategory(categoryPayload)
          const topLevelCategoryId = createdCategory?.id || createdCategory?.data?.id
          
          if (!topLevelCategoryId) {
            throw new Error('创建分类体系失败：未返回分类ID')
          }
          
          // 更新视图配置中的 topLevelCategoryId
          if (configData.views && configData.views.length > 0) {
            configData.views[0].topLevelCategoryId = topLevelCategoryId
          }
          
          console.log('[创建业务] 第一级别分类创建成功:', {
            categorySystemName,
            categoryCode,
            topLevelCategoryId,
            businessTypeCode: dictValue
          })
        }
        
        await PageConfigApi.savePageConfig({
          menuId: newMenuId,
          pageType: PAGE_TYPE_DATA_MANAGEMENT,
          config: configData
        })
        console.log('[创建业务] ✅ 页面配置创建成功:', {
          menuId: newMenuId,
          pageName: formData.businessName.trim(),
          pattern,
          topLevelCategoryId: configData.views?.[0]?.topLevelCategoryId
        })
      } catch (error: any) {
        console.error('[创建业务] ❌ 创建页面配置失败:', error)
        
        // ⚠️ 页面配置创建失败是严重问题，回滚菜单创建
        if (newMenuId) {
          try {
            console.warn('[创建业务] 开始回滚菜单创建...')
            await MenuApi.deleteMenu(newMenuId)
            console.log('[创建业务] ✅ 菜单回滚成功')
          } catch (rollbackError: any) {
            console.error('[创建业务] ❌ 菜单回滚失败:', rollbackError)
            // 即使回滚失败，也要告知用户
            message.error('创建页面配置失败，且无法回滚菜单创建，请联系管理员')
          }
        }
        
        message.error(`创建页面配置失败: ${error?.msg || error?.message || '未知错误'}，已回滚菜单创建`)
        return // 阻止后续流程
      }

    // 3. 创建业务类型配置
    try {
      // 生成专用表名，格式：biz_{code}
      const tableName = `biz_${dictValue}`
      
      // 判断是否需要显示分类树
      const showCategoryTreeValue = formData.manageType === 'category' ? 1 : 0
      
      await DynamicTableApi.createBusinessTypeConfig({
        businessTypeCode: dictValue,
        name: formData.businessName.trim(), 
        storageType: 'DEDICATED',
        dedicatedTableName: tableName,
        description: formData.businessName.trim() + ' - 动态业务',
        status: 1,
        showCategoryTree: showCategoryTreeValue // 1-显示分类树，0-不显示
      })
      loadingInstance?.setText('正在刷新菜单...')
    } catch (error: any) {
      console.error('创建业务类型配置失败:', error)
      message.warning('业务类型配置创建失败: ' + (error?.msg || error?.message || '未知错误'))
      // 不阻止后续流程，继续执行
      loadingInstance?.setText('正在刷新菜单...')
    }

    // 4. 刷新菜单并跳转
    loadingInstance?.setText('正在刷新菜单...')
    
    // 删除菜单缓存
    wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
    wsCache.delete(CACHE_KEY.USER)
    
    // 重新获取用户信息（会更新菜单）
    await userStore.setUserInfoAction()
    
    // 等待后端数据同步完成（确保新创建的菜单已经同步到后端）
    await new Promise(resolve => setTimeout(resolve, 500))
    
    // 验证菜单数据是否包含新创建的菜单
    const roleRouters = wsCache.get(CACHE_KEY.ROLE_ROUTERS)
    if (!roleRouters || !Array.isArray(roleRouters)) {
      console.warn('菜单数据未找到，等待后重试...')
      await new Promise(resolve => setTimeout(resolve, 500))
      await userStore.setUserInfoAction()
    }
    
    // 重新生成路由
    await permissionStore.generateRoutes()
    
    // 等待 Vue 更新完成
    await nextTick()
    
    // 动态添加路由
    const routes = permissionStore.getAddRouters
    routes.forEach((route) => {
      router.addRoute(route as any)
    })
    
    // 等待路由注册完成
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 300))
    
    // 构建完整的路径
    // 现在结构是：/dynamicBusiness/${dictValue}
    // 父路径是 /dynamicBusiness，子路径是 ${dictValue}（如 equipment），拼接后是 /dynamicBusiness/equipment
    const fullPath = `/dynamicBusiness/${menuPathWithoutQuery}`
    const queryParams = { query: dictValue }
    
    // 验证路由是否已注册的函数
    const checkRouteExists = (targetPath: string): boolean => {
      const allRoutes = router.getRoutes()
      // 检查路由是否存在（支持多种匹配方式）
      const found = allRoutes.some(route => {
        const routePath = typeof route.path === 'string' ? route.path : ''
        // 精确匹配或包含匹配
        return routePath === targetPath || 
               routePath === fullPath ||
               routePath.includes(menuPathWithoutQuery) ||
               (route.children && route.children.some(child => {
                 const childPath = typeof child.path === 'string' ? child.path : ''
                 return childPath === menuPathWithoutQuery || childPath.includes(menuPathWithoutQuery)
               }))
      })
      return found
    }
    
    // 等待并重试路由验证（最多重试5次，每次等待500ms）
    let routeExists = false
    let retryCount = 0
    const maxRetries = 5
    
    while (!routeExists && retryCount < maxRetries) {
      routeExists = checkRouteExists(fullPath)
      if (!routeExists) {
        retryCount++
        console.log(`路由未找到，等待后重试 (${retryCount}/${maxRetries})...`)
        await new Promise(resolve => setTimeout(resolve, 500))
        
        // 如果路由不存在，重新生成路由
        if (retryCount < maxRetries) {
          await permissionStore.generateRoutes()
          await nextTick()
          const routes = permissionStore.getAddRouters
          routes.forEach((route) => {
            router.addRoute(route as any)
          })
          await nextTick()
        }
      }
    }
    
    // 调试：打印所有路由
    console.log('所有已注册的路由:', router.getRoutes().map(r => ({ 
      path: r.path, 
      name: r.name,
      children: r.children?.map(c => ({ path: c.path, name: c.name }))
    })))
    console.log('准备跳转到:', fullPath, '参数:', queryParams)
    console.log('路由是否存在:', routeExists)
    
    // 跳转到新创建的菜单
    loadingInstance?.setText('正在跳转...')
    
    if (!routeExists) {
      console.warn('路由未找到，刷新页面...')
      message.warning('路由未找到，正在刷新页面...')
      loadingInstance?.close()
      setTimeout(() => {
        location.reload()
      }, 1000)
      return
    }
    
    // 再次等待，确保路由系统完全准备好
    await new Promise(resolve => setTimeout(resolve, 500))
    
    message.success('业务创建成功，正在跳转...')
    
    // 执行跳转
    try {
      await router.push({
        path: fullPath,
        query: queryParams
      })
      console.log('跳转成功')
    } catch (err: any) {
      console.error('路由跳转失败:', err)
      // 检查路由是否已经注册
      const allRoutes = router.getRoutes()
      const targetRoute = allRoutes.find(r => {
        const routePath = typeof r.path === 'string' ? r.path : ''
        return routePath === fullPath || routePath.includes(fullPath)
      })
      
      console.log('查找路由结果:', targetRoute ? '找到' : '未找到')
      if (!targetRoute) {
        message.warning('路由未找到，正在刷新页面...')
        setTimeout(() => {
          location.reload()
        }, 1500)
      } else {
        // 路由存在，再次尝试跳转
        setTimeout(async () => {
          try {
            await router.push({
              path: fullPath,
              query: queryParams
            })
          } catch (e) {
            console.error('二次跳转失败:', e)
            message.warning('跳转失败，正在刷新页面...')
            setTimeout(() => {
              location.reload()
            }, 1000)
          }
        }, 500)
      }
    }
  } catch (error: any) {
    console.error('创建业务失败:', error)
    message.error(error?.msg || '创建业务失败，请重试')
  } finally {
    loadingInstance?.close()
    submitLoading.value = false
  }
}

// 定义事件
const emit = defineEmits<{
  cancel: []
  next: [formData: typeof formData]
}>()
</script>

<style lang="scss" scoped>
.create-business-content {
  max-width: 1200px;
  // margin: 0 auto;
  padding: 40px;
  // border: 2px dashed #d9d9d9;
  border-radius: 8px;
  background-color: #fff;

  .title {
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 15px;
    color: #333;
  }

  .form-item {
    margin-bottom: 15px;

    .label {
      display: inline-block;
      font-size: 14px;
      color: #333;
      margin-bottom: 10px;
      margin-right: 10px;
    }

    .business-name-input {
      display: inline-block;
      width: 400px;
    }

    .question-label {
      font-size: 14px;
      color: #333;
      margin-bottom: 10px;
    }

    .radio-options {
      display: flex;
      gap: 30px;
      align-items: stretch;

      .radio-option-item {
        flex: 1;
        display: flex;
        flex-direction: column;
        padding: 20px;
        border: 1px solid #e0e0e0;
        border-radius: 8px;
        background-color: #fafafa;
        transition: all 0.3s;
        cursor: pointer;
        user-select: none;

        &:hover {
          border-color: #409eff;
          box-shadow: 0 2px 8px rgba(64, 158, 255, 0.1);
        }

        &.active {
          border-color: #409eff;
          background-color: #ecf5ff;
        }

        .radio-btn {
          margin-bottom: 10px;
          
          :deep(.el-radio__label) {
            font-size: 14px;
            color: #333;
          }

          .radio-text {
            font-weight: 500;
          }
        }

        .example-text {
          font-size: 12px;
          color: #666;
          margin-top: 8px;
          line-height: 1.6;
        }
        
        .code-image-slot {
          margin-top: 15px;
          flex: 1;
          min-height: 200px;
          padding: 12px;
          background-color: #fff;
          border-radius: 6px;
          border: 1px solid #e8e8e8;
          display: flex;
          flex-direction: column;
          
          // 带分类的树形结构样式 - 左右布局
          .classification-preview {
            display: flex;
            flex: 1;
            gap: 12px;
            align-items: flex-start;
            
            // 左侧分类树
            .category-tree {
              flex: 0 0 45%;
              border-right: 1px solid #e8e8e8;
              padding-right: 12px;
              
              .preview-item {
                display: flex;
                align-items: center;
                padding: 6px 8px;
                font-size: 12px;
                color: #606266;
                transition: all 0.2s;
                border-radius: 4px;
                cursor: pointer;
                
                &:hover {
                  background-color: #f5f7fa;
                }
                
                i {
                  margin-right: 6px;
                  font-size: 14px;
                  color: #409eff;
                }
                
                &.category {
                  font-weight: 500;
                  color: #303133;
                  margin-top: 4px;
                  
                  &:first-child {
                    margin-top: 0;
                  }
                  
                  i {
                    color: #409eff;
                  }
                  
                  .data-badge {
                    margin-left: auto;
                    padding: 2px 6px;
                    background-color: #f0f9ff;
                    color: #409eff;
                    border-radius: 3px;
                    font-size: 10px;
                    font-weight: normal;
                  }
                }
                
                &.subcategory {
                  padding-left: 24px;
                  color: #606266;
                  
                  i.ep\:arrow-right {
                    color: #c0c4cc;
                    font-size: 12px;
                    margin-right: 4px;
                  }
                  
                  &.active {
                    background-color: #ecf5ff;
                    color: #409eff;
                    
                    i {
                      color: #409eff;
                    }
                  }
                  
                  .data-badge {
                    margin-left: auto;
                    padding: 2px 6px;
                    background-color: #f0f9ff;
                    color: #409eff;
                    border-radius: 3px;
                    font-size: 10px;
                    font-weight: normal;
                  }
                }
              }
            }
            
            // 右侧筛选列表
            .filtered-list {
              flex: 1;
              
              .list-header {
                display: flex;
                align-items: center;
                padding: 6px 8px;
                margin-bottom: 8px;
                font-size: 12px;
                font-weight: 500;
                color: #303133;
                border-bottom: 1px solid #e8e8e8;
                
                .filter-label {
                  color: #409eff;
                  margin-right: 6px;
                }
                
                .item-count {
                  color: #909399;
                  font-weight: normal;
                }
              }
              
              .preview-table {
                width: 100%;
                border-collapse: collapse;
                font-size: 12px;
                
                thead {
                  background-color: #f5f7fa;
                  
                  th {
                    padding: 8px;
                    text-align: left;
                    font-weight: 500;
                    color: #303133;
                    border-bottom: 1px solid #e8e8e8;
                    font-size: 12px;
                    
                    &:first-child {
                      padding-left: 8px;
                    }
                    
                    &:last-child {
                      padding-right: 8px;
                    }
                  }
                }
                
                tbody {
                  tr {
                    transition: all 0.2s;
                    
                    &:hover {
                      background-color: #f5f7fa;
                    }
                    
                    td {
                      padding: 8px;
                      color: #606266;
                      border-bottom: 1px solid #f0f0f0;
                      
                      &:first-child {
                        padding-left: 8px;
                        display: flex;
                        align-items: center;
                        
                        i {
                          margin-right: 6px;
                          font-size: 14px;
                          color: #909399;
                        }
                      }
                      
                      &:last-child {
                        padding-right: 8px;
                      }
                    }
                    
                    &:last-child td {
                      border-bottom: none;
                    }
                  }
                }
                
                .status-badge {
                  display: inline-block;
                  padding: 2px 8px;
                  border-radius: 3px;
                  font-size: 11px;
                  
                  &.normal {
                    background-color: #f0f9ff;
                    color: #409eff;
                  }
                  
                  &.warning {
                    background-color: #fef0f0;
                    color: #f56c6c;
                  }
                }
                
                // 详情预览样式（数据本身就是分类）
                .detail-preview {
                  padding: 6px !important;
                  
                  .detail-item {
                    display: flex;
                    align-items: center;
                    padding: 4px 0 !important;
                    font-size: 9px !important;
                    border-bottom: 1px solid #f0f0f0;
                    
                    &:last-child {
                      border-bottom: none;
                    }
                    
                    .detail-label {
                      color: #c0c4cc !important;
                      width: 80px;
                      flex-shrink: 0;
                      font-size: 9px !important;
                      line-height: 1.4;
                    }
                    
                    .detail-value {
                      color: #909399 !important;
                      font-weight: normal !important;
                      font-size: 9px !important;
                      line-height: 1.4;
                    }
                  }
                }
              }
            }
          }
          
          // 不带分类的扁平列表样式
          .flat-list-preview {
            flex: 1;
            display: flex;
            flex-direction: column;
            
            .preview-item {
              display: flex;
              align-items: center;
              padding: 8px 10px;
              font-size: 12px;
              color: #606266;
              border-bottom: 1px solid #f0f0f0;
              transition: all 0.2s;
              
              &:last-child {
                border-bottom: none;
              }
              
              &:hover {
                background-color: #f5f7fa;
              }
              
              i {
                margin-right: 8px;
                font-size: 14px;
                color: #909399;
              }
            }
          }
        }
      }
    }
  }

  .footer-buttons {
    display: flex;
    justify-content: flex-end;
    gap: 10px;
    margin-top: 20px;
    padding-top: 20px;
    border-top: 1px solid #e0e0e0;
  }

  // 功能模板选择样式
  .template-options {
    flex-wrap: wrap;
    
    .template-item {
      flex: 0 0 calc(50% - 15px);
      min-height: 100px;
      position: relative;
      
      .template-badge {
        position: absolute;
        top: 10px;
        right: 10px;
        padding: 2px 8px;
        background-color: #f0f0f0;
        color: #909399;
        border-radius: 4px;
        font-size: 11px;
        
        &.recommended {
          background-color: #ecf5ff;
          color: #409eff;
        }
      }
    }
  }
}

// 业务管理容器样式
.business-management-container {
  width: 100%;
  min-height: 100vh;
  padding: 20px;
  background-color: #fff;

  .business-tabs {
    max-width: 1200px;
  }
}

// 页面管理内容样式
.page-management-content {
  padding: 20px 0;

  .title {
    font-size: 20px;
    font-weight: 600;
    margin-bottom: 10px;
    color: #333;
  }

  .page-list-description {
    font-size: 14px;
    color: #909399;
    margin-bottom: 20px;
  }

  .page-list-table {
    width: 100%;
  }
}

// Pattern 对话框样式
.pattern-dialog-content {
  .current-info {
    margin-bottom: 20px;
    padding: 12px;
    background-color: #f5f7fa;
    border-radius: 4px;

    .info-label {
      color: #909399;
      margin-right: 8px;
    }

    .info-value {
      color: #303133;
      font-weight: 500;
    }
  }

  .pattern-select {
    .select-label {
      display: block;
      margin-bottom: 12px;
      color: #606266;
      font-weight: 500;
    }

    .pattern-radio-group {
      display: flex;
      flex-direction: column;
      gap: 12px;

      .pattern-radio {
        display: flex;
        align-items: flex-start;
        padding: 12px;
        border: 1px solid #e4e7ed;
        border-radius: 4px;
        margin-right: 0;
        transition: all 0.2s;

        &:hover {
          border-color: #409eff;
        }

        &.is-checked {
          border-color: #409eff;
          background-color: #ecf5ff;
        }

        :deep(.el-radio__label) {
          display: flex;
          flex-direction: column;
          padding-left: 8px;
        }

        .pattern-name {
          font-size: 14px;
          color: #303133;
          font-weight: 500;
        }

        .pattern-desc {
          font-size: 12px;
          color: #909399;
          margin-top: 4px;
        }
      }
    }
  }
}
</style>

