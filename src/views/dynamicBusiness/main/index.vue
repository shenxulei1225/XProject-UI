<template>
  <div class="create-business-container">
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

      <!-- 管理对象是否需要分类 -->
      <div v-if="currentStep === 1" class="form-item">
        <div class="question-label">管理对象是否需要分类?</div>
        
        <div class="radio-options">
          <!-- 需要选项 -->
          <div 
            class="radio-option-item" 
            :class="{ active: formData.needClassification === 'yes' }"
            @click="formData.needClassification = 'yes'"
          >
            <el-radio
              v-model="formData.needClassification"
              label="yes"
              class="radio-btn"
              @change="handleRadioChange"
              @click.stop
            >
              <span class="radio-text">需要 (推荐)</span>
            </el-radio>
            <div class="example-text">
              示例:数据需要分类，例如：设备按"消防设备 > 灭火器"进行分类管理
            </div>
            <!-- 预留位置用于代码块或图片 -->
            <div class="code-image-slot">
              <slot name="yes-content">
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

          <!-- 不需要选项 -->
          <div 
            class="radio-option-item" 
            :class="{ active: formData.needClassification === 'no' }"
            @click="formData.needClassification = 'no'"
          >
            <el-radio
              v-model="formData.needClassification"
              label="no"
              class="radio-btn"
              @change="handleRadioChange"
              @click.stop
            >
              <span class="radio-text">不需要</span>
            </el-radio>
            <div class="example-text">
              示例:简单的列表,无需分类
            </div>
            <!-- 预留位置用于代码块或图片 -->
            <div class="code-image-slot">
              <slot name="no-content">
                <!-- 不带分类的扁平列表示例 -->
                <div class="flat-list-preview">
                  <div class="preview-item flat-item">
                    <i class="ep:document"></i>
                    <span>设备一</span>
                  </div>
                  <div class="preview-item flat-item">
                    <i class="ep:document"></i>
                    <span>设备二</span>
                  </div>
                  <div class="preview-item flat-item">
                    <i class="ep:document"></i>
                    <span>设备三</span>
                  </div>
                  <div class="preview-item flat-item">
                    <i class="ep:document"></i>
                    <span>设备四</span>
                  </div>
                  <div class="preview-item flat-item">
                    <i class="ep:document"></i>
                    <span>设备五</span>
                  </div>
                </div>
              </slot>
            </div>
          </div>
        </div>
      </div>

      <!-- 分类类型选择（仅在选择了需要分类时显示） -->
      <div v-if="currentStep === 2 && formData.needClassification === 'yes'" class="form-item">
        <div class="question-label">请选择分类类型</div>
        
        <div class="radio-options">
          <!-- 纯分类选项 -->
          <div 
            class="radio-option-item" 
            :class="{ active: formData.classificationType === 'pure' }"
            @click="formData.classificationType = 'pure'"
          >
            <el-radio
              v-model="formData.classificationType"
              label="pure"
              class="radio-btn"
              @change="handleClassificationTypeChange"
              @click.stop
            >
              <span class="radio-text">纯分类</span>
            </el-radio>
            <div class="example-text">
              示例:设备管理，左侧分类右侧设备数据
            </div>
            <!-- 预览效果 -->
            <div class="code-image-slot">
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
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>

          <!-- 数据本身就是分类选项 -->
          <div 
            class="radio-option-item" 
            :class="{ active: formData.classificationType === 'data' }"
            @click="formData.classificationType = 'data'"
          >
            <el-radio
              v-model="formData.classificationType"
              label="data"
              class="radio-btn"
              @change="handleClassificationTypeChange"
              @click.stop
            >
              <span class="radio-text">数据本身就是分类</span>
            </el-radio>
            <div class="example-text">
              示例:区域管理，分类本身需要记录一些数据
            </div>
            <!-- 预览效果 -->
            <div class="code-image-slot">
              <div class="classification-preview">
                <!-- 左侧分类树（数据本身就是分类） -->
                <div class="category-tree">
                  <div class="preview-item category active">
                    <i class="ep:folder-opened"></i>
                    <span>华东区</span>
                    <!-- <span class="data-badge">有数据</span> -->
                  </div>
                  <div class="preview-item subcategory">
                    <i class="ep:arrow-right"></i>
                    <i class="ep:folder"></i>
                    <span>上海市</span>
                    <!-- <span class="data-badge">有数据</span> -->
                  </div>
                  <div class="preview-item subcategory">
                    <i class="ep:arrow-right"></i>
                    <i class="ep:folder"></i>
                    <span>江苏省</span>
                    <!-- <span class="data-badge">有数据</span> -->
                  </div>
                  <div class="preview-item category">
                    <i class="ep:folder-opened"></i>
                    <span>华南区</span>
                    <!-- <span class="data-badge">有数据</span> -->
                  </div>
                </div>
                <!-- 右侧详情展示 -->
                <div class="filtered-list">
                  <div class="list-header">
                    <span class="filter-label">华东区</span>
                    <span class="item-count">详情</span>
                  </div>
                  <div class="detail-preview" style="padding: 6px;">
                    <div class="detail-item" style="padding: 4px 0; font-size: 9px;">
                      <span class="detail-label" style="color: #c0c4cc; font-size: 9px;">区域代码:</span>
                      <span class="detail-value" style="color: #909399; font-size: 9px; font-weight: normal;">HD001</span>
                    </div>
                    <div class="detail-item" style="padding: 4px 0; font-size: 9px;">
                      <span class="detail-label" style="color: #c0c4cc; font-size: 9px;">负责人:</span>
                      <span class="detail-value" style="color: #909399; font-size: 9px; font-weight: normal;">张三</span>
                    </div>
                    <div class="detail-item" style="padding: 4px 0; font-size: 9px;">
                      <span class="detail-label" style="color: #c0c4cc; font-size: 9px;">联系电话:</span>
                      <span class="detail-value" style="color: #909399; font-size: 9px; font-weight: normal;">138****8888</span>
                    </div>
                    <div class="detail-item" style="padding: 4px 0; font-size: 9px;">
                      <span class="detail-label" style="color: #c0c4cc; font-size: 9px;">区域面积:</span>
                      <span class="detail-value" style="color: #909399; font-size: 9px; font-weight: normal;">5000 km²</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部按钮 -->
      <div class="footer-buttons">
        <el-button v-if="currentStep > 1" @click="prevStep">上一步</el-button>
        <el-button 
          type="primary" 
          :loading="submitLoading" 
          @click="next"
        >
          {{ currentStep === 1 ? '下一步' : '确定' }}
        </el-button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { reactive, ref, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import { useMessage } from '@/hooks/web/useMessage'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { useUserStoreWithOut } from '@/store/modules/user'
import * as MenuApi from '@/api/system/menu'
import * as DynamicTableApi from '@/api/system/dynamicTable'
import { TemplateModelApi, type BusinessTypeCreateReqVO } from '@/api/template'
import { CommonStatusEnum, SystemMenuTypeEnum } from '@/utils/constants'
import { ElLoading } from 'element-plus'

const { wsCache } = useCache()
const message = useMessage()
const router = useRouter()
const permissionStore = usePermissionStoreWithOut()
const userStore = useUserStoreWithOut()

// 当前步骤：1-选择是否需要分类，2-选择分类类型
const currentStep = ref(1)

// 表单数据
const formData = reactive({
  businessName: '',
  needClassification: '' as 'yes' | 'no' | '',
  classificationType: '' as 'pure' | 'data' | '' // pure: 纯分类, data: 数据本身就是分类
})

// 提交加载状态
const submitLoading = ref(false)

// 单选按钮变化事件
const handleRadioChange = () => {
  // 如果选择了不需要分类，重置分类类型
  if (formData.needClassification === 'no') {
    formData.classificationType = ''
  }
}

// 分类类型变化事件
const handleClassificationTypeChange = () => {
  // 可以在这里处理变化逻辑
}

// 上一步
const prevStep = () => {
  if (currentStep.value > 1) {
    currentStep.value--
  }
}

// 下一步/确定
const next = async () => {
  // 第一步验证
  if (currentStep.value === 1) {
    if (!formData.businessName.trim()) {
      message.warning('请输入业务名称')
      return
    }
    if (!formData.needClassification) {
      message.warning('请选择管理对象是否需要分类')
      return
    }
    
    // 如果选择了需要分类，进入第二步
    if (formData.needClassification === 'yes') {
      currentStep.value = 2
      return
    }
    // 如果选择了不需要分类，直接提交
    await handleNext()
    return
  }
  
  // 第二步验证（仅在需要分类时）
  if (currentStep.value === 2) {
    if (formData.needClassification === 'yes' && !formData.classificationType) {
      message.warning('请选择分类类型')
      return
    }
    // 提交
    await handleNext()
  }
}

// 取消按钮
// const handleCancel = () => {
//   // 重置表单
//   formData.businessName = ''
//   formData.needClassification = ''
//   // 触发取消事件
//   emit('cancel')
// }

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
  // 默认使用时间戳
  return 'biz_' + Date.now()
}

// 确定按钮 - 创建业务
const handleNext = async () => {
  // 表单验证
  if (!formData.businessName.trim()) {
    message.warning('请输入业务名称')
    return
  }
  if (!formData.needClassification) {
    message.warning('请选择管理对象是否需要分类')
    return
  }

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
    let remark = ''
    if (formData.needClassification === 'yes') {
      remark = formData.classificationType === 'pure' ? '需要分类-纯分类' : '需要分类-数据本身就是分类'
    } else {
      remark = '不需要分类'
    }
    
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
    // 业务目录创建在根目录下（和首页并列）
    let businessDirId = 0 // 业务目录ID
    let menuPathWithoutQuery = ''
    
    // 2.1 创建业务目录（在根目录下）
    // 目录路径必须以 "/" 开头，符合 Vue Router 的要求
    const businessDirPath = `/${dictValue}` // 业务目录路径，例如：/region, /equipment 等
    try {
      loadingInstance?.setText('正在创建业务目录...')
      // 检查目录是否已存在
      let menuList = await MenuApi.getMenuList({})
      let menus = Array.isArray(menuList) ? menuList : menuList?.list || []
      let existingDir = menus.find((menu: any) => 
        menu.path === businessDirPath && 
        menu.type === SystemMenuTypeEnum.DIR &&
        menu.parentId === 0 // 根目录下的目录
      )
      
      if (existingDir) {
        businessDirId = existingDir.id
      } else {
        // 创建业务目录（parentId = 0 表示根目录）
        await MenuApi.createMenu({
          name: formData.businessName.trim(),
          permission: '',
          type: SystemMenuTypeEnum.DIR,
          sort: Number(maxSort) || 0,
          parentId: 0, // 根目录
          path: businessDirPath, // 路径以 "/" 开头
          icon: 'ep:folder-opened',
          component: '',
          componentName: '',
          status: CommonStatusEnum.ENABLE,
          visible: true,
          keepAlive: false,
          alwaysShow: true
        } as unknown as MenuApi.MenuVO)
        
        // 重新查询菜单列表以获取新创建的目录ID
        menuList = await MenuApi.getMenuList({})
        menus = Array.isArray(menuList) ? menuList : menuList?.list || []
        const newDir = menus.find((menu: any) => 
          menu.path === businessDirPath && 
          menu.type === SystemMenuTypeEnum.DIR &&
          menu.parentId === 0 // 根目录下的目录
        )
        if (newDir) {
          businessDirId = newDir.id
        }
      }
    } catch (error: any) {
      console.error('创建业务目录失败:', error)
      message.error(error?.msg || error?.message || '创建业务目录失败，请重试')
      return
    }
    
    // 2.2 创建业务菜单（在业务目录下）
    // 子菜单的 path 应该是相对路径（不带 /），且不包含 query 参数（query 会在路由生成时解析到 meta.query）
    // 但这里需要完整路径，因为业务目录路径已经包含 "/"
    menuPathWithoutQuery = `${dictValue}Index`
    // const menuPath = `${menuPathWithoutQuery}?query=${dictValue}&showCategoryTree=${showCategoryTree}`
    const menuPath = `${menuPathWithoutQuery}?query=${dictValue}&showCategoryTree=${formData.needClassification === 'yes' ? '1' : '0'}`
    
    // 根据分类类型确定 component
    let componentName = ''
    if (formData.needClassification === 'yes') {
      // 需要分类
      if (formData.classificationType === 'pure') {
        // 纯分类
        componentName = 'classIndex'
      } else if (formData.classificationType === 'data') {
        // 分类本身就是数据
        componentName = 'easyIndex'
      }
    } else {
      // 无需分类
      componentName = 'classIndex'
    }
    
    // 创建业务菜单，如果失败则停止执行
    try {
      loadingInstance?.setText('正在创建业务菜单...')
      await MenuApi.createMenu({
        alwaysShow: true,
        // component 路径应该去掉开头的 /，以便匹配 glob 导入的路径
        component: `dynamicBusiness/business/${componentName}`,
        componentName: `dynamicBusiness${dictValue}`,
        icon: "ep:chat-line-round",
        keepAlive: true,
        name: formData.businessName.trim(),
        parentId: businessDirId, // 使用业务目录ID作为父ID
        path: menuPath, // path 可以包含 query，路由生成时会自动解析
        permission: "",
        sort: 1, // 目录下的第一个菜单，排序为1
        status: CommonStatusEnum.ENABLE,
        type: SystemMenuTypeEnum.MENU,
        visible: true
      } as unknown as MenuApi.MenuVO)
      loadingInstance?.setText('正在创建业务配置...')
    } catch (error: any) {
      console.error('菜单创建失败:', error)
      message.error(error?.msg || error?.message || '菜单创建失败，请重试')
      return
    }

    // 3. 创建业务类型配置
    try {
      // 生成专用表名，格式：biz_{code}_{timestamp}
      // const tableName = `biz_${dictValue}_${Date.now()}`
      const tableName = `biz_${dictValue}`
      
      // 判断是否需要显示分类树：需要分类时显示，无需分类时不显示
      const showCategoryTree = formData.needClassification === 'yes'
      
      await DynamicTableApi.createBusinessTypeConfig({
        businessTypeCode: dictValue,
        name: formData.businessName.trim(), 
        storageType: 'DEDICATED',
        dedicatedTableName: tableName,
        description: formData.businessName.trim() + ' - 动态业务',
        status: 1,
        showCategoryTree: showCategoryTree ? 1 : 0 // 添加配置项：1-显示分类树，0-不显示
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
    // 业务目录路径：/${dictValue} (例如 /region)
    // 业务菜单路径：${menuPathWithoutQuery} (例如 regionIndex)
    // 完整路径应该是：/${dictValue}/${menuPathWithoutQuery} (例如 /region/regionIndex)
    const fullPath = `/${dictValue}/${menuPathWithoutQuery}`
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
      message.warning('跳转失败，正在刷新页面...')
      setTimeout(() => {
        location.reload()
      }, 1500)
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
.create-business-container {
  width: 100%;
  min-height: 100vh;
  padding: 20px;
  background-color: #fff;
}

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
}
</style>

