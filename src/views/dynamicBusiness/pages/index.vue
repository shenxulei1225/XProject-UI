<template>
  <div class="pages-management">
    <!-- 关联关系配置抽屉 -->
    <BusinessRelationDrawer ref="relationDrawerRef" />
    <div class="page-header">
      <el-button
        type="primary"
        @click="handleBack"
        style="margin-right: 16px;"
      >
        <el-icon><ArrowLeft /></el-icon>
        返回
      </el-button>
      <h2>{{ businessInfo?.name || '页面配置' }} - 页面列表</h2>
      <div class="header-actions">
        <!-- <el-button
          type="primary"
          :icon="Plus"
          @click="handleAddPage"
          :disabled="!businessInfo?.menuId"
          style="margin-right: 12px;"
        >
          新建页面
        </el-button> -->
        <el-button
          type="primary"
          :icon="Link"
          @click="handleOpenRelationDrawer"
          style="margin-right: 12px;"
        >
          关联业务
        </el-button>
        <el-button
            type="danger"
            :icon="WarnTriangleFilled"
            :loading="deletingBusiness"
            @click="handleDeleteBusiness"
            :disabled="!businessInfo"
          >
            删除业务
          </el-button>
      </div>
    </div>

    <div class="page-content" v-loading="loading">

      <!-- 页面卡片 -->
      <div class="pages-grid">
        <div
          v-for="page in pagesForCard"
          :key="page.pageConfigId ?? page.id ?? page.name"
          class="page-card"
          role="button"
          tabindex="0"
          @click="handleEditPage(page as any)"
        >
          <div class="page-card-header">
            <div class="page-card-title">{{ page.name }}

              <span class="subtitle-text" style="font-size: 12px; color: #909399;">{{ page.pattern || '未知模式' }}</span>
            </div>
          </div>
          <div
            class="page-card-thumbnail"
          >
            <img :src="multiTabPreview" alt="预览图" />
          </div>

          <div class="page-card-footer" @click.stop>

            <div class="action-btn jumpBtn" @click="handleJumpPage(page as any)">
              <el-icon><Link /></el-icon>
              跳转
            </div>
            <span class="action-divider" aria-hidden="true"></span>
            <div class="action-btn editBtn" @click="handleEditPage(page as any)">
              <el-icon><Edit /></el-icon>
              编辑
            </div>
            <span class="action-divider" aria-hidden="true"></span>
            <div class="action-btn deleteBtn" @click="handleDeletePage(page as any)">
              <el-icon><Delete /></el-icon>
              删除
            </div>
           
          </div>
        </div>

        <div
          class="page-card add-card"
          role="button"
          tabindex="0"
          :class="{ 'is-disabled': !businessInfo?.menuId }"
          :aria-disabled="!businessInfo?.menuId"
          @click="handleAddPage"
        >
          <div class="add-card-content">
            <div class="add-card-icon">
              <el-icon><Plus /></el-icon>
            </div>
            <div class="add-card-title">新建页面</div>
            <div class="add-card-subtitle">创建一个新的功能页面</div>
          </div>
        </div>

       
      </div>

      <!-- 业务设置 -->
        <!-- <el-card class="business-settings-card" style="margin-bottom: 20px;">
          <template #header>
            <span>业务设置
              <span style="font-size: 12px; color: #909399; margin-left: 10px;">在此修改当前业务的基础信息，包括名称和图标。</span>
            </span>
          </template>
        <el-form :model="businessForm" label-width="100px" style="display: flex; align-items: center;">
          <el-form-item label="业务名称">
            <el-input
              v-model="businessForm.name"
              placeholder="请输入业务名称"
              style="width: 300px;"
            />
          </el-form-item>
          <el-form-item label="设置图标">
            <IconSelect v-model="businessForm.icon" clearable style="width: 300px;" />
          </el-form-item>
          <el-form-item>
            <el-button type="primary" @click="handleSaveSettings">
              保存设置
            </el-button>
          </el-form-item>
        </el-form>
      </el-card> -->

      <!-- 关联关系配置 -->
      <!-- <el-card class="relation-config-card" style="margin-bottom: 20px;">
        <template #header>
          <span>关联关系配置
            <span style="font-size: 12px; color: #909399; margin-left: 10px;">管理当前业务与其他业务的关联关系</span>
          </span>
          <el-button
            type="primary"
            @click="handleAddRelation"
            :disabled="!businessInfo?.code"
            style="margin-left: 16px;"
            size="small"
          >
            <el-icon><Plus /></el-icon>
            添加关联
          </el-button>
        </template>

        <el-table
          :data="relationList"
          style="width: 100%"
          v-loading="relationLoading"
        >
          <el-table-column prop="targetBusinessTypeName" label="目标业务类型" min-width="150">
            <template #default="{ row }">
              {{ (row as any).targetBusinessTypeName || row.targetBusinessTypeCode }}
            </template>
          </el-table-column>
          <el-table-column prop="relationName" label="关联名称" min-width="120">
            <template #default="{ row }">
              {{ (row as any).relationName || '默认关联' }}
            </template>
          </el-table-column>
          <el-table-column prop="modelRelationCount" label="Model双向关联数" width="150" align="center">
            <template #default="{ row }">
              {{ (row as any).modelRelationCount || 0 }}
            </template>
          </el-table-column>
          <el-table-column prop="autoCreateField" label="自动创建双向字段" width="140" align="center">
            <template #default="{ row }">
              <el-tag :type="(row as any).autoCreateField ? 'success' : 'info'" size="small">
                {{ (row as any).autoCreateField ? '是' : '否' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column label="操作" width="100" fixed="right">
            <template #default="{ row }">
              <el-button
                type="danger"
                link
                :loading="deletingRelation"
                @click="handleDeleteRelation(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card> -->

      <!-- 功能页面列表 -->
      <!-- <el-card class="pages-list-card">
        <template #header>
          <span>功能页面列表</span>
          <el-button
          type="primary"
          @click="handleAddPage"
          style="margin-left: 16px;"
          size="small"
        >
          <el-icon><Plus /></el-icon>
          添加页面
        </el-button>
        </template>
        <el-table
          :data="pageList"
          style="width: 100%"
          v-loading="loading"
        >
          <el-table-column prop="name" label="页面名称" width="200" />
          <el-table-column prop="pattern" label="模式" width="100">
            <template #default="{ row }">
              <el-tag size="small">{{ row.pattern || '未知' }}</el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="createTime" label="创建时间" width="180" />
          <el-table-column label="操作" width="200" fixed="right">
            <template #default="{ row }">
              <el-button
                type="primary"
                link
                @click="handleEditPage(row)"
              >
                编辑
              </el-button>
              <el-button
                type="danger"
                link
                :loading="deletingPage"
                @click="handleDeletePage(row)"
              >
                删除
              </el-button>
            </template>
          </el-table-column>
        </el-table>
      </el-card> -->

      <!-- 危险操作 -->
      <!-- <el-card class="danger-zone-card" style="margin-top: 20px;">
        <template #header>
          <span style="color: #f56c6c;">危险操作</span>
        </template>
        <div class="danger-zone-content">
          <p class="danger-warning">
            警告：删除业务将同时删除所有功能页面和菜单
          </p>
          <el-button
            type="danger"
            :loading="deletingBusiness"
            @click="handleDeleteBusiness"
            :disabled="!businessInfo"
          >
            删除业务
          </el-button>
        </div>
      </el-card> -->
    </div>

    <!-- 添加关联关系对话框 -->
    <el-dialog
      v-model="addRelationDialogVisible"
      title="添加关联关系"
      width="500px"
      :close-on-click-modal="false"
    >
      <el-form
        ref="addRelationFormRef"
        :model="addRelationFormData"
        :rules="addRelationFormRules"
        label-width="120px"
      >
        <el-form-item label="目标业务类型" prop="targetBusinessTypeCode">
          <el-select
            v-model="addRelationFormData.targetBusinessTypeCode"
            placeholder="请选择目标业务类型"
            style="width: 100%"
            filterable
            @change="handleTargetChange"
          >
            <el-option
              v-for="target in availableTargets"
              :key="(target as any).businessTypeCode"
              :label="`${(target as any).businessTypeName} (${(target as any).businessTypeCode})`"
              :value="(target as any).businessTypeCode"
            >
              <div style="display: flex; justify-content: space-between">
                <span>{{ (target as any).businessTypeName }}</span>
                <span style="color: #909399; font-size: 12px">
                  {{ (target as any).modelCount }} 个Model
                </span>
              </div>
            </el-option>
          </el-select>
        </el-form-item>

        <el-form-item label="关联名称" prop="relationName">
          <el-input
            v-model="addRelationFormData.relationName"
            placeholder="留空则自动生成"
            clearable
          />
        </el-form-item>

        <el-form-item label="默认字段名称" prop="defaultFieldName">
          <el-input
            v-model="addRelationFormData.defaultFieldName"
            placeholder="留空则自动生成"
            clearable
          />
        </el-form-item>

        <el-form-item label="自动创建字段">
          <el-switch v-model="addRelationFormData.autoCreateField" />
          <span style="margin-left: 10px; color: #909399; font-size: 12px">
            是否自动创建双向关联字段（为源 Model 和目标 Model 都创建关联字段）
          </span>
        </el-form-item>
      </el-form>

      <template #footer>
        <el-button @click="addRelationDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="addRelationLoading" @click="handleSubmitAddRelation">
          确定
        </el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, watch, reactive, computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ArrowLeft, Plus, WarnTriangleFilled, Edit, Delete, Link } from '@element-plus/icons-vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { IconSelect } from '@/components/Icon'
import { usePageManage } from './hooks/usePageManage'
import type { BusinessPortalUpdateReqVO } from '@/api/system/businessPortal'
import { BusinessTypeRelationApi, type BusinessTypeRelationRespVO, type BusinessTypeRelationCreateReqVO, type AvailableTarget } from '@/api/system/businessType'
import { useMessage } from '@/hooks/web/useMessage'
import { useUserStoreWithOut } from '@/store/modules/user'
import { usePermissionStoreWithOut } from '@/store/modules/permission'
import { CACHE_KEY, useCache } from '@/hooks/web/useCache'
import multiTabPreview from '@/assets/imgs/MultiTabDataManagementPage.png'
import BusinessRelationDrawer from '../list/BusinessRelationDrawer.vue'

// 页面信息类型定义
interface PageInfo {
  id: number
  name: string
  path: string
  menuId: number
  pageConfigId?: number
  pattern?: string
  createTime?: string
}

const route = useRoute()
const router = useRouter()
const userStore = useUserStoreWithOut()
const permissionStore = usePermissionStoreWithOut()
const message = useMessage()

const { loading, businessInfo, pageList, loadBusinessPages, deletePage, deleteBusinessType, updateBusinessSettings } = usePageManage()

// 卡片展示用：避免 pageList 的类型推断导致模板报错
const pagesForCard = computed(() => (pageList.value || []) as any[])




// 删除操作的加载状态
const deletingPage = ref(false)
const deletingBusiness = ref(false)

// 关联关系配置抽屉
const relationDrawerRef = ref<InstanceType<typeof BusinessRelationDrawer> | null>(null)
const handleOpenRelationDrawer = () => {
  if (!businessInfo.value) {
    ElMessage.warning('业务信息不存在，无法配置关联关系')
    return
  }
  const businessType = {
    value: businessInfo.value.code,
    label: businessInfo.value.name
  }
  relationDrawerRef.value?.open(businessType)
}

// 关联关系相关状态
const relationList = ref<BusinessTypeRelationRespVO[]>([])
const relationLoading = ref(false)
const addRelationLoading = ref(false)
const addRelationDialogVisible = ref(false)
const deletingRelation = ref(false)
const availableTargets = ref<AvailableTarget[]>([])

const businessForm = ref({
  name: '',
  icon: ''
})

// 关联关系表单相关
const addRelationFormRef = ref()
const addRelationFormData = reactive<BusinessTypeRelationCreateReqVO>({
  sourceBusinessTypeCode: '',
  targetBusinessTypeCode: '',
  relationName: '',
  defaultFieldName: '',
  autoCreateField: true
})

const addRelationFormRules = {
  targetBusinessTypeCode: [
    { required: true, message: '请选择目标业务类型', trigger: 'change' }
  ]
}

/**
 * 返回业务管理Portal页面
 */
const handleBack = () => {
  router.push('/dynamicBusiness/portal')
}

/**
 * 添加页面
 */
const handleAddPage = () => {
  console.log('[index.vue] handleAddPage called. businessInfo.value?.menuId:', businessInfo.value?.menuId) // 新增日志
  if (!businessInfo.value?.menuId) {
    ElMessage.warning('该业务还没有创建菜单，无法添加页面')
    return
  }
  router.push({
    path: '/dynamicBusiness/templateConfig',
    query: {
      parentMenuId: businessInfo.value?.menuId,
      businessType: businessInfo.value?.code,
      businessCode: businessInfo.value?.code,
      from: 'pages'
    }
  })
}

/**
 * 跳转至页面（使用 page.path）
 */
const handleJumpPage = (page: PageInfo) => {
  const path = page?.path?.trim()
  if (!path) {
    ElMessage.warning('该页面未配置 path，无法跳转')
    return
  }
  router.push(path)
}

/**
 * 编辑页面
 */
const handleEditPage = (page: PageInfo) => {
  if (!page.pageConfigId) {
    ElMessage.warning('该页面没有配置ID，无法编辑')
    return
  }
  router.push({
    path: '/dynamicBusiness/templateConfig',
    query: {
      configId: page.pageConfigId,
      businessCode: businessInfo.value?.code,
      from: 'pages'
    }
  })
}

/**
 * 删除页面
 */
const handleDeletePage = async (page: PageInfo) => {
  if (!page.pageConfigId) {
    ElMessage.warning('该页面没有配置ID，无法删除')
    return
  }

  deletingPage.value = true
  try {
    await deletePage(page.pageConfigId, page.name)
  } finally {
    deletingPage.value = false
  }
}

/**
 * 保存业务设置
 */
const handleSaveSettings = async () => {
  if (!businessInfo.value) {
    ElMessage.error('业务信息不存在')
    return
  }

  try {
    const updateData: BusinessPortalUpdateReqVO = {
      name: businessForm.value.name.trim(),
      icon: businessForm.value.icon?.trim() || undefined
    }

    // 验证业务名称
    if (!updateData.name) {
      ElMessage.error('业务名称不能为空')
      return
    }

    if (updateData.name.length > 50) {
      ElMessage.error('业务名称不能超过50个字符')
      return
    }

    await updateBusinessSettings(businessInfo.value.id, updateData)
    ElMessage.success('业务设置保存成功')

    // 更新本地业务信息
    if (businessInfo.value) {
      businessInfo.value.name = updateData.name
      businessInfo.value.icon = updateData.icon
    }

    // 清除用户缓存，强制重新获取菜单数据
    const { wsCache } = useCache()
    wsCache.delete(CACHE_KEY.USER)
    wsCache.delete(CACHE_KEY.ROLE_ROUTERS)
    
    // 重新请求菜单数据，更新本地菜单列表
    await userStore.setUserInfoAction()
    await permissionStore.generateRoutes()
    
    // 动态添加路由
    const routes = permissionStore.getAddRouters
    routes.forEach((route) => {
      router.addRoute(route as any)
    })
  } catch (error) {
    // 错误已在Hook中处理
  } finally {
    // 保存后重新加载业务页面，确保获取最新的菜单信息
    if (businessInfo.value?.code) {
      await loadBusinessPages(businessInfo.value.code)
      // 重新加载关联关系数据
      await loadRelationList()
      await loadAvailableTargets()
    }
  }
}

/**
 * 删除业务
 */
const handleDeleteBusiness = async () => {
  if (!businessInfo.value) {
    return
  }

  deletingBusiness.value = true
  try {
    const success = await deleteBusinessType(businessInfo.value.id, businessInfo.value.name)
    if (success) {
      router.push('/dynamicBusiness/portal')
    }
  } finally {
    deletingBusiness.value = false
  }
}

/**
 * 加载关联关系列表
 */
const loadRelationList = async () => {
  if (!businessInfo.value?.code) return

  relationLoading.value = true
  try {
    const data = await BusinessTypeRelationApi.getRelationsBySourceCode(businessInfo.value.code)
    relationList.value = Array.isArray(data) ? data : []
  } catch (error: any) {
    console.error('加载关联关系列表失败:', error)
    message.error('加载关联关系列表失败：' + (error?.message || '未知错误'))
    relationList.value = []
  } finally {
    relationLoading.value = false
  }
}

/**
 * 加载可关联的目标业务类型列表
 */
const loadAvailableTargets = async () => {
  if (!businessInfo.value?.code) return

  try {
    const data = await BusinessTypeRelationApi.getAvailableTargets(businessInfo.value.code)
    availableTargets.value = Array.isArray(data) ? data : []
  } catch (error: any) {
    console.error('加载可关联目标列表失败:', error)
    message.error('加载可关联目标列表失败：' + (error?.message || '未知错误'))
    availableTargets.value = []
  }
}

/**
 * 打开添加关联对话框
 */
const handleAddRelation = () => {
  resetAddRelationForm()
  addRelationFormData.sourceBusinessTypeCode = businessInfo.value?.code || ''
  addRelationDialogVisible.value = true
}

/**
 * 目标业务类型变化
 */
const handleTargetChange = (_targetCode: string) => {
  // 根据目标业务类型编码获取目标业务类型名称
  // const target = availableTargets.value.find(t => (t as any).businessTypeCode === targetCode)

  // if (target && !addRelationFormData.relationName) {
  //   // 自动生成关联名称
  //   addRelationFormData.relationName = `关联${(target as any).businessTypeName}`
  // }
  // if (target && !addRelationFormData.defaultFieldName) {
  //   // 自动生成默认字段名称
  //   addRelationFormData.defaultFieldName = `关联${(target as any).businessTypeName}`
  // }
}

/**
 * 提交添加关联关系
 */
const handleSubmitAddRelation = async () => {
  if (!addRelationFormRef.value) return

  try {
    await addRelationFormRef.value.validate()
  } catch {
    return
  }

  addRelationLoading.value = true
  try {
    const createData: BusinessTypeRelationCreateReqVO = {
      sourceBusinessTypeCode: addRelationFormData.sourceBusinessTypeCode,
      targetBusinessTypeCode: addRelationFormData.targetBusinessTypeCode,
      relationName: addRelationFormData.relationName || undefined,
      defaultFieldName: addRelationFormData.defaultFieldName || undefined,
      autoCreateField: addRelationFormData.autoCreateField !== false
    }

    await BusinessTypeRelationApi.create(createData)
    message.success('添加关联关系成功')
    addRelationDialogVisible.value = false
    resetAddRelationForm()
    await loadRelationList()
    await loadAvailableTargets()
  } catch (error: any) {
    console.error('添加关联关系失败:', error)
    message.error('添加关联关系失败：' + (error?.message || '未知错误'))
  } finally {
    addRelationLoading.value = false
  }
}

/**
 * 删除关联关系
 */
const handleDeleteRelation = async (row: BusinessTypeRelationRespVO) => {
  try {
    await ElMessageBox.confirm(
      `确定要删除与"${(row as any).targetBusinessTypeName}"的关联关系吗？删除后，所有展开的 Model 双向关联也会被删除，相关的字段分配记录会被级联删除。`,
      '确认删除',
      {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        type: 'warning'
      }
    )

    deletingRelation.value = true
    try {
      await BusinessTypeRelationApi.delete(row.id)
      message.success('删除关联关系成功')
      await loadRelationList()
      await loadAvailableTargets()
    } catch (error: any) {
      console.error('删除关联关系失败:', error)
      message.error('删除关联关系失败：' + (error?.message || '未知错误'))
    } finally {
      deletingRelation.value = false
    }
  } catch {
    // 用户取消
  }
}

/**
 * 重置添加关联表单
 */
const resetAddRelationForm = () => {
  addRelationFormData.targetBusinessTypeCode = ''
  addRelationFormData.relationName = ''
  addRelationFormData.defaultFieldName = ''
  addRelationFormData.autoCreateField = true
  addRelationFormRef.value?.resetFields()
}

/**
 * 初始化
 */
onMounted(async () => {
  const businessCode = route.params.code as string
  if (!businessCode) {
    ElMessage.error('业务代码参数缺失')
    router.push('/dynamicBusiness/portal')
    return
  }

  await loadBusinessPages(businessCode)

  console.log('[index.vue] onMounted after loadBusinessPages. businessInfo.value:', businessInfo.value); // 新增日志
  console.log('[index.vue] onMounted after loadBusinessPages. businessInfo.value?.menuId:', businessInfo.value?.menuId); // 新增日志

  // 初始化表单
  if (businessInfo.value) {
    businessForm.value.name = businessInfo.value.name
    businessForm.value.icon = businessInfo.value.icon || ''
  }

  // 加载关联关系数据
  await loadRelationList()
  await loadAvailableTargets()
})

// 监听 businessInfo 的变化，同步更新 businessForm
watch(
  () => businessInfo.value,
  (newVal) => {
    console.log('[index.vue] watch businessInfo triggered. newVal:', newVal); // 新增日志
    console.log('[index.vue] watch businessInfo triggered. newVal?.menuId:', newVal?.menuId); // 新增日志
    if (newVal) {
      businessForm.value.name = newVal.name
      businessForm.value.icon = newVal.icon || ''
    }
  },
  { deep: true, immediate: true }
)
</script>

<style scoped lang="scss">
.pages-management {
  padding: 20px;

  .page-header {
    display: flex;
    align-items: center;
    margin-bottom: 20px;

    h2 {
      flex: 1;
      margin: 0;
      font-size: 20px;
      font-weight: 500;
      color: #303133;
    }

    .header-actions {
      display: flex;
      align-items: center;
    }
  }

  .page-content {
    .pages-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(360px, 1fr));
      gap: 16px;
      align-items: stretch;

      .empty-state {
        grid-column: 1 / -1;
        display: flex;
        justify-content: center;
        align-items: center;
        min-height: 260px;
      }
    }

    .page-card {
      width: 100%;
      min-height: 320px;
      border: 1px solid #e4e7ed;
      border-radius: 12px;
      background: #fff;
      overflow: hidden;
      cursor: pointer;
      transition: all 0.25s ease;
      display: flex;
      flex-direction: column;

      &:hover {
        border-color: #c7c9ff;
        // box-shadow: 0 6px 18px rgba(0, 0, 0, 0.08);
        // transform: translateY(-1px);
      }

      &:focus-visible {
        outline: 2px solid rgba(64, 158, 255, 0.5);
        outline-offset: 2px;
      }

      .page-card-header {
        height: 55px; /* 固定高度 */
        flex: none; /* 不再伸缩 */
        padding: 18px 16px 12px;
        display: flex;
        flex-direction: column;
        justify-content: flex-start;
        // background: linear-gradient(135deg, #e7d6ff 0%, #d9d6ff 45%, #d5e3ff 100%);
        background-color: #fff;
      }

      .page-card-thumbnail {
        flex: 1;
        display: flex;
        justify-content: center;
        align-items: center;
        overflow: hidden;
        background-color: #f7f8fb;
        position: relative;
        padding: 8px;

        img {
          width: 100%;
          height: 100%;
          object-fit: contain;
          transition: transform 0.3s ease;
        }

        &:hover img {
          transform: scale(1.4);
        }
      }

      .page-card-title {
        font-size: 18px;
        font-weight: 600;
        color: var(--el-color-primary);
        // text-shadow: 0 1px 2px rgba(0, 0, 0, 0.12);
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }

      .page-card-subtitle {
        margin-top: 6px;
        font-size: 12px;
        color: var(--el-color-primary);
        display: flex;
        align-items: center;
        gap: 6px;
        min-width: 0;

        .subtitle-text {
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
          min-width: 0;
        }

        .subtitle-dot {
          flex: 0 0 auto;
          opacity: 0.9;
        }
      }

      .page-card-footer {
        height: 36px;
        // padding: 0 10px;
        display: flex;
        align-items: center;
        // justify-content: flex-end;
        justify-content: center;
        // gap: 8px;
        background: #fff;
        border-top: 1px solid #f0f2f5;
        
        .action-divider {
          width: 1px;
          height: 14px;
          background: rgba(95, 107, 122, 0.35);
          flex: 0 0 auto;
        }

        .action-btn {
          height: 100%;
          width: 100%;
          // border-radius-bottom-left: 10px;
          color: #5f6b7a;
          // background: rgba(64, 158, 255, 0.10);
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 6px;
          font-size: 13px;
          font-weight: 500;
          letter-spacing: 0.2px;
          user-select: none;
          transition: background-color 0.18s ease, color 0.18s ease;

          :deep(.el-icon) {
            font-size: 15px;
          }

          &:hover {
            background: rgba(64, 158, 255, 0.12);
            color: #303133;
          }
        }
        .jumpBtn {
          border-bottom-left-radius: 10px;
        }
        .deleteBtn{
          border-bottom-right-radius: 10px;
          &:hover {
            background: rgba(245, 108, 108, 0.12);
            color: #f56c6c;
          }
        }
      }

      &.add-card {
        border: 1px dashed #dcdfe6;
        background: #fcfdff;
        color: #606266;
        align-items: center;
        justify-content: center;
        text-align: center;

        &:hover {
          border-color: var(--el-color-primary);
          background: #f4f7ff;
          color: var(--el-color-primary);
        }

        &.is-disabled {
          cursor: not-allowed;
          color: #c0c4cc;
          border-color: #e4e7ed;
          background: #fafafa;

          &:hover {
            border-color: #e4e7ed;
            color: #c0c4cc;
            background: #fafafa;
          }
        }

        .add-card-content {
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 6px;
        }

        .add-card-icon {
          width: 52px;
          height: 52px;
          border-radius: 50%;
          background: #eef3ff;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          color: var(--el-color-primary);

          :deep(.el-icon) {
            font-size: 24px;
          }
        }

        .add-card-title {
          font-size: 15px;
          font-weight: 600;
          color: #303133;
          line-height: 1.2;
        }

        .add-card-subtitle {
          font-size: 12px;
          color: #909399;
          line-height: 1.2;
        }
      }
    }

    .business-settings-card {
      .el-form-item {
        margin-bottom: 16px;
      }
    }

    .relation-config-card {
      .el-table {
        margin-top: 16px;
      }
    }

    .pages-list-card {
      .el-table {
        margin-top: 16px;
      }
    }

    .danger-zone-card {
      border-color: #f56c6c;

      .danger-zone-content {
        .danger-warning {
          color: #f56c6c;
          margin-bottom: 16px;
          font-size: 14px;
        }
      }
    }
  }
}
</style>
